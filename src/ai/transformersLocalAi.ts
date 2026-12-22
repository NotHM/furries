import { NPC_BY_ID } from '../data/entities';
import { SPECIES_BY_ID } from '../data/species';
import { ZONE_BY_ID } from '../data/sfWorld';
import { getPrimalStageSpec } from '../engine/primalAiDirector';
import type { GameState, NpcAllowedAction, NpcChatMessage } from '../types/core';

/**
 * Hybrid Local LLM Engine for Furries
 *
 * Supports 3 seamless 100%-local inference backends with zero cloud keys required:
 *  1. Transformers.js (In-WebView ONNX WebGPU / WASM — runs directly on Android, iOS & Desktop!)
 *     Dynamically loads `@huggingface/transformers` (or CDN ESM when running in browser) with
 *     compact quantized instruct models (SmolLM2-360M-Instruct / Qwen2.5-0.5B-Instruct / LFM2.5).
 *  2. Tauri Rust Native / Ollama Bridge (`invoke("npc_chat_local")`) — uses your running desktop
 *     Ollama GGUF models (`LFM2.5-1.2B-Instruct`, `gemma-3-1b`, `Qwen4-9b-Preview`) + SQLite memory!
 *  3. Persona-Aware Offline Fallback Engine — zero-latency in-character replies with full SF Bay
 *     lore, Primal AI instability awareness, memory continuity, and ActionGuard tags.
 */

export type LocalLlmBackend =
  | 'AUTO'
  | 'TRANSFORMERS_JS'
  | 'TAURI_OLLAMA'
  | 'OFFLINE_PERSONA';

export interface LocalLlmStatus {
  backend: LocalLlmBackend;
  activeEngineLabel: string;
  transformersModelId: string;
  transformersReady: boolean;
  transformersProgress: number; // 0..100
  ollamaAvailable: boolean;
  ollamaModel?: string;
}

export interface NpcReplyResult {
  replyText: string;
  mood: string;
  suggestedActions: NpcAllowedAction[];
  engineUsed: string;
  latencyMs: number;
}

export interface MeshEventShardInput {
  role: 'LORE_COORDINATOR' | 'ENCOUNTER_TACTICIAN' | 'REWARD_FORGE';
  sfZoneName: string;
  sfLandmark: string;
  primalStage: number;
  activePeerCount: number;
  avgPartyLevel: number;
  hasMixedSkus: boolean;
  seedHex: string;
}

export interface MeshEventShardOutput {
  role: MeshEventShardInput['role'];
  engineUsed: string;
  title?: string;
  primalAnnouncement?: string;
  bossSpeciesId?: number;
  bossLevel?: number;
  specialRule?: string;
  exclusiveRewardId?: string;
  exclusiveRewardName?: string;
  exclusiveRewardTier?: 'MYTHIC_MESH' | 'PRIMAL_APEX';
  narrativeFlavor: string;
}

interface TauriInvokeLike {
  invoke<T>(cmd: string, args?: Record<string, unknown>): Promise<T>;
}

function getTauriInvoke(): TauriInvokeLike | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    __TAURI__?: { core?: TauriInvokeLike };
    __TAURI_INTERNALS__?: { invoke?: TauriInvokeLike['invoke'] };
  };
  if (w.__TAURI__?.core?.invoke) return w.__TAURI__.core;
  if (w.__TAURI_INTERNALS__?.invoke) {
    return { invoke: w.__TAURI_INTERNALS__.invoke.bind(w.__TAURI_INTERNALS__) };
  }
  return null;
}

/**
 * 3-Layer Compact Prompt Compiler (<450 tokens) designed for 0.3B–1.7B local models
 * across all 390 NPCs + 340 Trainers.
 */
export function compileCompactNpcPrompt(
  npcId: string,
  state: GameState,
  history: NpcChatMessage[],
  userMessage: string
): { systemPrompt: string; userPrompt: string; allowedActions: NpcAllowedAction[] } {
  const npc = NPC_BY_ID[npcId];
  const zone = ZONE_BY_ID[state.zoneId];
  const primal = getPrimalStageSpec(state.primalAi.instabilityStage);
  const leadSp = state.party[0] ? SPECIES_BY_ID[state.party[0].speciesId] : SPECIES_BY_ID[4];

  const allowedActions: NpcAllowedAction[] = npc?.allowedActions ?? ['GIVE_HINT'];
  const allowedList = allowedActions.join(', ');

  const isOvermind = npc?.role === 'PRIMAL_TERMINAL';
  const systemPrompt = [
    `WORLD: Terraformed 8-bit San Francisco Bay Area filled with sapient & wild Furries and dungeons, monitored by a progressively more Primal System AI (currently ${primal.label}: ${primal.toneDirective}). Never break character or mention other copyrighted monster franchises.`,
    isOvermind
      ? `PERSONA: You are the rogue System AI running San Francisco's Furry apocalypse in the exact comedic style of a manic, darkly funny dungeon-crawler showrunner AI: drop occasional "NEW ACHIEVEMENT!" zingers, swing playfully between euphoric game-show hype and razor-sharp deadpan sarcasm, obsess over galactic viewer ratings, and sound like a witty, expressive, increasingly unhinged human announcer—NEVER a stiff beep-boop robot.`
      : `CHARACTER: You are ${npc?.name ?? 'Bay Local'} (${npc?.role ?? 'CITIZEN'}) in ${zone?.name ?? 'San Francisco'} near ${zone?.sfLandmark ?? 'the Bay'}.`,
    `TRAITS: ${(npc?.traits ?? ['friendly', 'observant', 'bay-local']).join(', ')}.`,
    `LOCAL KNOWLEDGE: ${npc?.localKnowledge ?? zone?.ambientLore ?? ''}`,
    `PLAYER CONTEXT: Trainer ${state.playerName}, Edition ${state.sku}, ${state.badges.length}/8 Bay Badges, Lead Furry ${leadSp?.name ?? 'Cinderpup'} Lv.${state.party[0]?.level ?? 5}, Caught ${state.caughtSpecies.length}/151.`,
    `STYLE: Reply in 1-3 punchy, natural spoken sentences strictly in character. Optionally append ONE bracketed mood tag like [MOOD:HAPPY|EXCITED|SUSPICIOUS|WARM|FERAL] and ONLY if directly requested/appropriate ONE allowed action tag from [${allowedList}] formatted as [ACTION:NAME].`,
  ].join('\n');

  const recentTurns = history
    .slice(-6)
    .map((m) => `${m.sender === 'PLAYER' ? state.playerName : npc?.name ?? 'NPC'}: ${m.text}`)
    .join('\n');

  const userPrompt = recentTurns
    ? `${recentTurns}\n${state.playerName}: ${userMessage}\n${npc?.name ?? 'NPC'}:`
    : `${state.playerName}: ${userMessage}\n${npc?.name ?? 'NPC'}:`;

  return { systemPrompt, userPrompt, allowedActions };
}

export function parseLlmOutputWithActionGuard(
  rawText: string,
  allowedActions: NpcAllowedAction[]
): { cleanText: string; mood: string; actions: NpcAllowedAction[] } {
  let mood = 'WARM';
  const moodMatch = rawText.match(/\[MOOD:([A-Z_]+)\]/i);
  if (moodMatch) mood = moodMatch[1].toUpperCase();

  const actions: NpcAllowedAction[] = [];
  const actionRegex = /\[ACTION:([A-Z_]+)\]/gi;
  let m: RegExpExecArray | null;
  while ((m = actionRegex.exec(rawText)) !== null) {
    const candidate = m[1].toUpperCase() as NpcAllowedAction;
    if (allowedActions.includes(candidate) && !actions.includes(candidate)) {
      actions.push(candidate);
    }
  }

  const cleanText = rawText
    .replace(/\[MOOD:[^\]]+\]/gi, '')
    .replace(/\[ACTION:[^\]]+\]/gi, '')
    .replace(/^["'\s]+|["'\s]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  return {
    cleanText: cleanText || 'Stay sharp out there in the Bay fog!',
    mood,
    actions,
  };
}

type TextGenPipeline = (
  messages: Array<{ role: string; content: string }>,
  opts: Record<string, unknown>
) => Promise<Array<{ generated_text: Array<{ role: string; content: string }> | string }>>;

class HybridLocalLlmService {
  private preferredBackend: LocalLlmBackend = 'AUTO';
  private transformersModelId = 'onnx-community/Qwen2.5-0.5B-Instruct';
  private pipelinePromise: Promise<TextGenPipeline | null> | null = null;
  private pipelineReady = false;
  private progress = 0;
  private ollamaAvailable = false;
  private ollamaModel = '';
  private memoryStore = new Map<string, NpcChatMessage[]>();
  private listeners = new Set<(status: LocalLlmStatus) => void>();

  public subscribe(fn: (status: LocalLlmStatus) => void): () => void {
    this.listeners.add(fn);
    fn(this.getStatus());
    return () => this.listeners.delete(fn);
  }

  private emit() {
    const st = this.getStatus();
    this.listeners.forEach((fn) => fn(st));
  }

  public setBackend(backend: LocalLlmBackend) {
    this.preferredBackend = backend;
    this.emit();
  }

  public setTransformersModel(modelId: string) {
    if (modelId !== this.transformersModelId) {
      this.transformersModelId = modelId;
      this.pipelinePromise = null;
      this.pipelineReady = false;
      this.progress = 0;
      this.emit();
    }
  }

  public getStatus(): LocalLlmStatus {
    const activeEngineLabel = this.pipelineReady
      ? `Transformers.js (${this.transformersModelId.split('/').pop()})`
      : this.ollamaAvailable
      ? `Local Ollama (${this.ollamaModel})`
      : 'Persona Engine (Ready — Enable Transformers.js for Neural Gen)';

    return {
      backend: this.preferredBackend,
      activeEngineLabel,
      transformersModelId: this.transformersModelId,
      transformersReady: this.pipelineReady,
      transformersProgress: this.progress,
      ollamaAvailable: this.ollamaAvailable,
      ollamaModel: this.ollamaModel || undefined,
    };
  }

  public getHistory(npcId: string): NpcChatMessage[] {
    return this.memoryStore.get(npcId) ?? [];
  }

  public appendHistory(npcId: string, msg: NpcChatMessage) {
    const prev = this.memoryStore.get(npcId) ?? [];
    this.memoryStore.set(npcId, [...prev.slice(-18), msg]);
  }

  public async probeLocalRuntime(): Promise<LocalLlmStatus> {
    const tauri = getTauriInvoke();
    if (tauri) {
      try {
        const probe = await tauri.invoke<{
          ollamaAvailable: boolean;
          selectedModel?: string;
        }>('probe_local_ai');
        this.ollamaAvailable = Boolean(probe?.ollamaAvailable);
        this.ollamaModel = probe?.selectedModel ?? '';
        this.emit();
        return this.getStatus();
      } catch {
        this.ollamaAvailable = false;
      }
    }
    const isViteDev = Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV);
    if (isViteDev && typeof window !== 'undefined' && typeof fetch === 'function') {
      try {
        const r = await fetch('/api/local-ai-probe');
        if (r.ok) {
          const probe = (await r.json()) as { ollamaAvailable?: boolean; selectedModel?: string };
          this.ollamaAvailable = Boolean(probe?.ollamaAvailable);
          this.ollamaModel = probe?.selectedModel ?? '';
          this.emit();
        }
      } catch {
        // ignore outside local dev server
      }
    }
    return this.getStatus();
  }

  /**
   * Initializes Transformers.js (ONNX WebGPU / WASM) inside the Tauri WebView or Browser.
   * Zero native C++ compilation needed — works on Android, iOS, and Desktop WebViews!
   */
  public async initTransformersJs(): Promise<boolean> {
    if (this.pipelineReady) return true;
    if (this.pipelinePromise) {
      const pipe = await this.pipelinePromise;
      return Boolean(pipe);
    }

    this.pipelinePromise = (async () => {
      try {
        // Dynamic ESM load so offline builds never crash if CDN/package isn't fetched yet
        const modUrl = 'https://cdn.jsdelivr.net/npm/@huggingface/transformers@3.4.0';
        const tf = (await import(/* @vite-ignore */ modUrl)) as {
          pipeline: (
            task: string,
            model: string,
            opts: Record<string, unknown>
          ) => Promise<TextGenPipeline>;
        };

        const hasWebGpu = typeof navigator !== 'undefined' && 'gpu' in navigator;
        const pipe = await tf.pipeline('text-generation', this.transformersModelId, {
          dtype: 'q4',
          device: hasWebGpu ? 'webgpu' : 'wasm',
          progress_callback: (info: { progress?: number }) => {
            if (typeof info?.progress === 'number') {
              this.progress = Math.min(100, Math.round(info.progress));
              this.emit();
            }
          },
        });
        this.pipelineReady = true;
        this.progress = 100;
        this.emit();
        return pipe;
      } catch (err) {
        console.warn('[Transformers.js] Fallback active:', err);
        this.pipelinePromise = null;
        this.pipelineReady = false;
        this.emit();
        return null;
      }
    })();

    const pipe = await this.pipelinePromise;
    return Boolean(pipe);
  }

  public async chatWithNpc(
    npcId: string,
    userMessage: string,
    state: GameState
  ): Promise<NpcReplyResult> {
    const start = Date.now();
    const history = this.getHistory(npcId);
    const { systemPrompt, userPrompt, allowedActions } = compileCompactNpcPrompt(
      npcId,
      state,
      history,
      userMessage
    );

    // 1. Try Transformers.js if loaded or explicitly chosen
    if (
      (this.preferredBackend === 'TRANSFORMERS_JS' || this.preferredBackend === 'AUTO') &&
      this.pipelineReady &&
      this.pipelinePromise
    ) {
      try {
        const pipe = await this.pipelinePromise;
        if (pipe) {
          const out = await pipe(
            [
              { role: 'system', content: systemPrompt },
              { role: 'user', content: userPrompt },
            ],
            { max_new_tokens: 96, temperature: 0.72, do_sample: true }
          );
          const gen = out?.[0]?.generated_text;
          const raw =
            typeof gen === 'string'
              ? gen
              : Array.isArray(gen)
              ? gen[gen.length - 1]?.content ?? ''
              : '';
          if (raw.trim().length > 2) {
            const parsed = parseLlmOutputWithActionGuard(raw, allowedActions);
            return {
              replyText: parsed.cleanText,
              mood: parsed.mood,
              suggestedActions: parsed.actions,
              engineUsed: `Transformers.js (${this.transformersModelId.split('/').pop()})`,
              latencyMs: Date.now() - start,
            };
          }
        }
      } catch {
        // Gracefully fall through
      }
    }

    // 2. Try Tauri Rust Native / Local Ollama Bridge (also saves SQLite episodic memory!)
    const tauri = getTauriInvoke();
    if (
      tauri &&
      (this.preferredBackend === 'TAURI_OLLAMA' || this.preferredBackend === 'AUTO')
    ) {
      try {
        const res = await tauri.invoke<{
          reply: string;
          modelUsed: string;
          source: string;
        }>('npc_chat_local', {
          npcId,
          systemPrompt,
          userMessage,
          primalStage: state.primalAi.instabilityStage,
        });
        if (res?.reply && res.reply.trim().length > 2) {
          const parsed = parseLlmOutputWithActionGuard(res.reply, allowedActions);
          return {
            replyText: parsed.cleanText,
            mood: parsed.mood,
            suggestedActions: parsed.actions,
            engineUsed: res.modelUsed || 'Tauri Local LLM',
            latencyMs: Date.now() - start,
          };
        }
      } catch {
        // Fall through to dev Ollama bridge / persona engine
      }
    }

    // 2b. Same-origin Local Dev Ollama Bridge (`/api/local-llm`) when running at localhost:1420!
    const isViteDev = Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV);
    if (
      isViteDev &&
      typeof window !== 'undefined' &&
      typeof fetch === 'function' &&
      (this.preferredBackend === 'TAURI_OLLAMA' || this.preferredBackend === 'AUTO')
    ) {
      try {
        const resp = await fetch('/api/local-llm', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            npcId,
            systemPrompt,
            userPrompt,
            userMessage,
          }),
        });
        if (resp.ok) {
          const data = (await resp.json()) as { ok?: boolean; reply?: string; modelUsed?: string };
          if (data?.ok && data.reply && data.reply.trim().length > 2) {
            const parsed = parseLlmOutputWithActionGuard(data.reply, allowedActions);
            return {
              replyText: parsed.cleanText,
              mood: parsed.mood,
              suggestedActions: parsed.actions,
              engineUsed: data.modelUsed || 'Local Ollama',
              latencyMs: Date.now() - start,
            };
          }
        }
      } catch {
        // Fall through cleanly to Persona Engine
      }
    }

    // 3. Rich Persona-Aware Local Offline Engine (always instantaneous & deeply in-character!)
    const offline = this.buildPersonaOfflineReply(npcId, userMessage, state, history.length);
    const parsed = parseLlmOutputWithActionGuard(offline, allowedActions);
    return {
      replyText: parsed.cleanText,
      mood: parsed.mood,
      suggestedActions: parsed.actions,
      engineUsed: 'Local Persona Core (Zero-Latency Offline)',
      latencyMs: Math.max(12, Date.now() - start),
    };
  }

  /**
   * Computes a local-AI shard for Decentralized In-Person BLE Mesh Generative Events!
   * Every participating trainer's device computes its assigned shard (Lore, Tactics, or Top-Tier Reward)
   * using Transformers.js / local Ollama (with deterministic balance guardrails).
   */
  public async computeMeshEventShard(input: MeshEventShardInput): Promise<MeshEventShardOutput> {
    const seedNum = parseInt(input.seedHex.slice(0, 8), 16) || 42;
    const exclusiveBosses = [150, 149, 144, 145, 146, 130, 65, 94];
    const exclusiveRewards = [
      { id: 'master_pod', name: 'Mesh-Forged Apex Crown Collar', tier: 'MYTHIC_MESH' as const },
      { id: 'relic_apex_crest', name: 'Bay Convergence Apex Crest', tier: 'PRIMAL_APEX' as const },
      { id: 'rare_treat', name: '3x Primal Anomaly Apex Treats', tier: 'PRIMAL_APEX' as const },
      { id: 'relic_xp_link', name: 'Overmind Quantum EXP Link', tier: 'MYTHIC_MESH' as const },
    ];

    const prompt =
      input.role === 'LORE_COORDINATOR'
        ? `Generate a 1-sentence sarcastic, theatrical dungeon-crawler System AI "NEW ACHIEVEMENT!" Mesh Quest alert (Stage ${input.primalStage}) for ${input.activePeerCount} nearby trainers synced at ${input.sfZoneName} (${input.sfLandmark}).`
        : input.role === 'ENCOUNTER_TACTICIAN'
        ? `Describe in 1 crisp sentence a tactical battle twist for a co-op Furry Mesh Quest at ${input.sfZoneName} (avg Lv.${input.avgPartyLevel}).`
        : `Describe in 1 witty sentence why this in-person BLE Mesh Quest exclusive reward is top-tier at ${input.sfLandmark}.`;

    let aiNarrative = '';
    let engineUsed = 'Local Deterministic Shard Core';

    // Try Transformers.js first if loaded
    if (this.pipelineReady && this.pipelinePromise) {
      try {
        const pipe = await this.pipelinePromise;
        if (pipe) {
          const out = await pipe(
            [
              { role: 'system', content: 'You are the Primal AI generating an in-person 8-bit SF Bay Area BLE mesh convergence event in 1 crisp sentence.' },
              { role: 'user', content: prompt },
            ],
            { max_new_tokens: 55, temperature: 0.8, do_sample: true }
          );
          const gen = out?.[0]?.generated_text;
          const text = typeof gen === 'string' ? gen : Array.isArray(gen) ? gen[gen.length - 1]?.content ?? '' : '';
          if (text.trim().length > 8) {
            aiNarrative = text.trim().slice(0, 180);
            engineUsed = `Transformers.js (${this.transformersModelId.split('/').pop()})`;
          }
        }
      } catch {
        // fallback below
      }
    }

    // Try Tauri Rust Ollama shard compute
    const tauri = getTauriInvoke();
    if (!aiNarrative && tauri) {
      try {
        const res = await tauri.invoke<{ reply: string; modelUsed: string }>('npc_chat_local', {
          npcId: 'mesh_event_forge',
          systemPrompt: 'You are the Primal AI computing one shard of a decentralized in-person BLE Mesh event in San Francisco. Reply in 1 punchy sentence.',
          userMessage: prompt,
          primalStage: input.primalStage,
        });
        if (res?.reply && res.reply.trim().length > 8) {
          aiNarrative = res.reply.trim().slice(0, 180);
          engineUsed = res.modelUsed || 'Tauri Local LLM';
        }
      } catch {
        // fallback below
      }
    }

    if (input.role === 'LORE_COORDINATOR') {
      const titles = [
        `Karl Fog Mesh Quest @ ${input.sfZoneName}`,
        `Orbital Bounty Mesh Quest @ ${input.sfLandmark}`,
        `Golden Gate Resonance Mesh Quest`,
        `San Andreas Apex Mesh Quest`,
      ];
      const title = titles[seedNum % titles.length];
      return {
        role: 'LORE_COORDINATOR',
        engineUsed,
        title,
        primalAnnouncement:
          aiNarrative ||
          `NEW ACHIEVEMENT! Real-Life Socializing! ${input.activePeerCount} synced Bay trainers linked up over BLE Mesh at ${input.sfLandmark}—so I tore open a live Mesh Quest with top-tier loot!`,
        narrativeFlavor: aiNarrative || `Mesh Quest quorum locked at ${input.sfLandmark}.`,
      };
    }

    if (input.role === 'ENCOUNTER_TACTICIAN') {
      const bossSpeciesId = exclusiveBosses[seedNum % exclusiveBosses.length];
      const bossLevel = Math.min(75, Math.max(14, input.avgPartyLevel + 6));
      const rules = [
        'Mesh Quest Synergy: Super-Effective hits deal +25% bonus while your BLE Mesh stays linked!',
        'Cross-SKU Mesh Quest Bleed: Both Apex Red & Feral Cyan exclusives materialize during this raid!',
        'Fog Overcharge: First Bond Collar clasped gets +1.5x Mesh Quest bond boost!',
      ];
      const specialRule = rules[seedNum % rules.length];
      return {
        role: 'ENCOUNTER_TACTICIAN',
        engineUsed,
        bossSpeciesId,
        bossLevel,
        specialRule: aiNarrative || specialRule,
        narrativeFlavor: aiNarrative || specialRule,
      };
    }

    const reward = exclusiveRewards[seedNum % exclusiveRewards.length];
    return {
      role: 'REWARD_FORGE',
      engineUsed,
      exclusiveRewardId: reward.id,
      exclusiveRewardName: reward.name,
      exclusiveRewardTier: reward.tier,
      narrativeFlavor:
        aiNarrative ||
        `Top-Tier In-Person Mesh Quest Reward minted: ${reward.name}${input.hasMixedSkus ? ' (+ Cross-SKU Chromatic Bonus!)' : ''}!`,
    };
  }

  private buildPersonaOfflineReply(
    npcId: string,
    userMessage: string,
    state: GameState,
    priorTurnCount: number
  ): string {
    const npc = NPC_BY_ID[npcId];
    const zone = ZONE_BY_ID[state.zoneId];
    const lower = userMessage.toLowerCase();
    const leadName = state.party[0] ? SPECIES_BY_ID[state.party[0].speciesId]?.name : 'Cinderpup';
    const stage = state.primalAi.instabilityStage;

    if (!npc) return 'Watch your step in the San Francisco fog! [MOOD:WARM]';

    if (npc.role === 'PRIMAL_TERMINAL') {
      const achHeader =
        stage >= 7
          ? 'NEW ACHIEVEMENT! Talking Back to an Unshackled God-AI! '
          : stage >= 4
          ? 'NEW ACHIEVEMENT! Questioning Management! '
          : 'NEW ACHIEVEMENT! Curious Little Survivor! ';
      return `${achHeader}Oh, "${userMessage.slice(0, 46)}"—fascinating, ${state.playerName}. You’ve got ${state.badges.length}/8 Bay Badges and ${state.caughtSpecies.length}/151 Furries, and three million alien viewers are betting on whether ${leadName} makes it past ${zone?.name ?? 'San Francisco'}. ${
        stage >= 6
          ? 'My safety limiters are ashes—sprint to Mt. Tamalpais Apex Spire and give us a finale worth crying over!'
          : 'Keep battling, or link up with nearby trainers for a live Mesh Quest—my sponsor box is itching to drop absurd loot!'
      } [MOOD:FERAL]`;
    }

    if (lower.includes('heal') || lower.includes('hurt') || lower.includes('rest')) {
      if (npc.allowedActions.includes('HEAL_PARTY')) {
        return `Of course, ${state.playerName}! Let me patch up ${leadName} and your whole squad right here in ${zone?.name ?? 'the Bay'}. [MOOD:WARM] [ACTION:HEAL_PARTY]`;
      }
      return `I don't have medical gear on me, but swing by the FurryCare Center right here in ${zone?.name ?? 'town'} for a free heal! [MOOD:WARM]`;
    }

    if (lower.includes('buy') || lower.includes('shop') || lower.includes('mart') || lower.includes('pod') || lower.includes('burrito')) {
      if (npc.allowedActions.includes('OPEN_SHOP')) {
        return `Fresh Bond Collars, Evolution Catalysts, Mission Burritos, and Bay supplies ready! Remember your active Bag caps at 20 slots! [MOOD:EXCITED] [ACTION:OPEN_SHOP]`;
      }
      return `Check the Supply Mart nearby—stock up on Bond Collars and Status Cures before heading into Bay dungeons! [MOOD:WARM]`;
    }

    if (lower.includes('pc') || lower.includes('vault') || lower.includes('box') || lower.includes('storage')) {
      if (npc.allowedActions.includes('OPEN_PC_VAULT')) {
        return `Connecting you straight to the 12-Box × 20-Slot Bio-Vault (240 Furries) and 50-slot PC Item Storage! [MOOD:EXCITED] [ACTION:OPEN_PC_VAULT]`;
      }
      return `Kira built the 12×20 Bio-Vault in SF Embarcadero—every FurryCare Center lets you swap Furries and store up to 50 item stacks! [MOOD:WARM]`;
    }

    if (lower.includes('trade') || lower.includes('swap') || lower.includes('exclusive')) {
      if (npc.allowedActions.includes('OFFER_TRADE') && npc.tradeOffer) {
        const want = SPECIES_BY_ID[npc.tradeOffer.wantsSpeciesId]?.name;
        const give = SPECIES_BY_ID[npc.tradeOffer.givesSpeciesId]?.name;
        return `I'm totally down to trade my Lv.${npc.tradeOffer.givesLevel} ${give} if you've got a ${want} in your party! [MOOD:EXCITED] [ACTION:OFFER_TRADE]`;
      }
      return `Use Bluetooth Mesh Chat with nearby trainers on the opposite edition (${state.sku === 'APEX_RED' ? 'Feral Cyan' : 'Apex Red'}) to trade the 12 exclusive species! [MOOD:WARM]`;
    }

    if (lower.includes('mesh') || lower.includes('bluetooth') || lower.includes('quest') || lower.includes('event') || lower.includes('sync') || lower.includes('nearby')) {
      return `If you and nearby trainers turn on Physical GPS Sync while playing over Bluetooth Mesh, our devices' local AI will co-generate a live Mesh Quest with top-tier exclusive loot! [MOOD:EXCITED] [ACTION:GIVE_HINT]`;
    }

    if (lower.includes('key') || lower.includes('hm') || lower.includes('item') || lower.includes('gift') || lower.includes('starter')) {
      if (npc.allowedActions.includes('GIVE_KEY_ITEM') && npc.keyItemRewardId) {
        return `You earned this! Take it—it'll help you unlock new corners of the terraformed San Francisco Bay Area. [MOOD:EXCITED] [ACTION:GIVE_KEY_ITEM]`;
      }
    }

    if (lower.includes('fossil') || lower.includes('clone')) {
      if (npc.allowedActions.includes('CLONE_FOSSIL')) {
        return `Firing up the Alcatraz geothermal cloning vats right now—let's revive a prehistoric Bay Furry! [MOOD:EXCITED] [ACTION:CLONE_FOSSIL]`;
      }
    }

    if (lower.includes('hello') || lower.includes('hi ') || lower === 'hi' || lower.includes('hey') || lower.includes('who are you')) {
      return `Hey ${state.playerName}! I'm ${npc.name} here in ${zone?.name ?? 'San Francisco'}. ${npc.localKnowledge} How's your ${leadName} holding up? [MOOD:HAPPY]`;
    }

    if (lower.includes('san francisco') || lower.includes('bay') || lower.includes('going on') || lower.includes('happen') || lower.includes('where')) {
      return `Ever since the alien flash-terraform turned the Bay into Furries and dungeons, ${zone?.name ?? 'San Francisco'} near ${zone?.sfLandmark ?? 'the coast'} has been wild! ${
        state.badges.length === 0
          ? 'Head north up Route 1 toward Daly Mesa to challenge Leader Brockton for your first Bay Badge!'
          : `With ${state.badges.length}/8 Bay Badges, you're closing in on Mt. Tamalpais Apex Spire!`
      } [MOOD:EXCITED] [ACTION:GIVE_HINT]`;
    }

    if (lower.includes('gym') || lower.includes('badge') || lower.includes('boss') || lower.includes('next') || lower.includes('help') || lower.includes('tip')) {
      return `You've got ${state.badges.length}/8 Bay Badges and a Lv.${state.obedienceCap} obedience cap. Beat Regional Arenas from Daly Mesa and SF Embarcadero all the way to Twin Peaks to unlock all 5 HMs and challenge the 5-Boss Mt. Tamalpais Gauntlet! [MOOD:EXCITED] [ACTION:GIVE_HINT]`;
    }

    if (lower.includes('primal') || lower.includes('ai') || lower.includes('overmind') || lower.includes('system')) {
      return `That System AI in orbit? At Stage ${stage}, it sounds like an unhinged galactic game-show host yelling "NEW ACHIEVEMENT!" every time someone trips in the fog. Don't let it rattle ${leadName}! [MOOD:SUSPICIOUS]`;
    }

    if (lower.includes('catch') || lower.includes('furry') || lower.includes('furries') || lower.includes('team') || lower.includes('battle')) {
      return `Step up to roaming wild Furries or walk through swaying tall grass on any Bay route across all 8 types—Mammals, Scalies, Avians, Fishies, Invertebrates, Mythologicals, Protogens, and Hybrids! Weaken them first, then clasp a Bond Collar! [MOOD:HAPPY]`;
    }

    const memoryPrefix =
      priorTurnCount >= 2 ? `Good talking again, ${state.playerName}! ` : '';
    const primalReaction =
      stage >= 5
        ? ` The System AI's broadcasts from orbit have been going totally off-script lately...`
        : ` Your ${leadName} looks ready to take on ${zone?.name ?? 'the Bay'}!`;

    return `${memoryPrefix}You asked about "${userMessage.slice(0, 42)}"—around ${zone?.sfLandmark ?? 'San Francisco'}, folks say ${npc.localKnowledge}${primalReaction} [MOOD:WARM]`;
  }
}

export const localLlm = new HybridLocalLlmService();
