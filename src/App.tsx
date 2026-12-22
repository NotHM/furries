import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Crown,
  Radio,
  Settings,
  Sparkles,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { chiptuneMusic } from './audio/chiptuneMusic';
import { audioEngine, type VoicePlaybackStatus } from './audio/voiceAndChipEngine';
import { BattleStage } from './components/BattleStage';
import { BleMeshChatModal } from './components/BleMeshChatModal';
import { EvolutionModal } from './components/EvolutionModal';
import { MobileGamepadControls } from './components/MobileGamepadControls';
import { NpcChatModal } from './components/NpcChatModal';
import { QwenSvgView } from './components/QwenSvgView';
import { SfBayOverworldCanvas } from './components/SfBayOverworldCanvas';
import { SfBayWorldMapModal } from './components/SfBayWorldMapModal';
import { StarterAdoptionModal } from './components/StarterAdoptionModal';
import { StorageBagAndDexModals } from './components/StorageBagAndDexModals';
import { getNpcsInZone } from './data/entities';
import { SPECIES_BY_ID } from './data/species';
import { ZONE_BY_ID } from './data/sfWorld';
import {
  attemptBattleRun,
  attemptCapturePod,
  closeFinishedBattle,
  executeBattleMove,
  executePalBondSurge,
  startWildBattle,
  switchBattleCreature,
  useBattleItem,
} from './engine/battleEngine';
import {
  cancelPendingEvolution,
  confirmPendingEvolution,
  depositPartyCreatureToBox,
  triggerLinkSyncEvolution,
  withdrawBoxCreatureToParty,
} from './engine/creatureFactory';
import {
  addItemToBag,
  buyShopItem,
  depositBagItemToPc,
  useBagItemOnParty,
  withdrawPcItemToBag,
} from './engine/inventoryEngine';
import {
  adoptStarterFurry,
  assignPalToCamp,
  collectPalCampLoot,
  computeTapWalkPath,
  createInitialGameState,
  executeValidatedNpcAction,
  exitInterior,
  fastTravelGlide,
  interactInteriorActor,
  movePlayerOnMap,
  removePalFromCamp,
  type RoamingWildFurry,
} from './engine/worldEngine';
import {
  bleMeshService,
  type MeshQuestState,
  type MeshUiState,
} from './mesh/bleMeshAndSync';
import type { GameState, NpcAllowedAction, SkuEdition } from './types/core';

type ActiveOverlay =
  | null
  | 'MAP'
  | 'MESH'
  | 'BAG'
  | 'PC_VAULT'
  | 'SHOP'
  | 'FURRIDEX'
  | 'SETTINGS';

const SAVE_STORAGE_KEY = 'furries_sfbay_save_v2';

const DEFAULT_SKU: SkuEdition =
  (import.meta.env.VITE_SKU as SkuEdition) === 'FERAL_CYAN' ? 'FERAL_CYAN' : 'APEX_RED';

export function App() {
  const [skuChoice, setSkuChoice] = useState<SkuEdition>(DEFAULT_SKU);
  const [nameInput, setNameInput] = useState('Alex');
  const [globalWireframe, setGlobalWireframe] = useState(false);
  const [starterModalFocus, setStarterModalFocus] = useState<1 | 4 | 7 | null>(null);

  const [state, setState] = useState<GameState>(() => {
    const autostart =
      typeof window !== 'undefined' &&
      new URLSearchParams(window.location.search).get('autostart') === '1';
    if (!autostart && typeof window !== 'undefined' && window.localStorage) {
      try {
        const raw = window.localStorage.getItem(SAVE_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as GameState;
          if (parsed && parsed.zoneId && Array.isArray(parsed.party) && parsed.party.length > 0) {
            return {
              ...createInitialGameState({ sku: parsed.sku ?? DEFAULT_SKU }),
              ...parsed,
              phase: 'title',
            };
          }
        }
      } catch {
        // ignore corrupt save
      }
    }
    const init = createInitialGameState({ sku: DEFAULT_SKU, starterSpeciesId: 4 });
    return autostart ? { ...init, phase: 'playing' } : init;
  });

  const [overlay, setOverlay] = useState<ActiveOverlay>(null);
  const [meshState, setMeshState] = useState<MeshUiState>(() => bleMeshService.getState());
  const [voiceStatus, setVoiceStatus] = useState<VoicePlaybackStatus>({
    isSpeaking: false,
    speaker: '',
    engineLabel: 'Ready',
    rmsLevel: 0,
  });

  // Mobile-First Tap-to-Walk Step Queue
  const [tapTarget, setTapTarget] = useState<{ x: number; y: number } | null>(null);
  const walkQueueRef = useRef<Array<[number, number]>>([]);
  const walkTimerRef = useRef<number | null>(null);
  const stateRef = useRef(state);
  stateRef.current = state;

  const stopAutoWalk = useCallback(() => {
    walkQueueRef.current = [];
    setTapTarget(null);
    if (walkTimerRef.current !== null) {
      window.clearTimeout(walkTimerRef.current);
      walkTimerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.dataset.state = state.phase;
    }
  }, [state.phase]);

  // Persist save automatically
  useEffect(() => {
    if (state.phase === 'title') return;
    try {
      const json = JSON.stringify(state);
      window.localStorage?.setItem(SAVE_STORAGE_KEY, json);
      const w = window as unknown as {
        __TAURI__?: { core?: { invoke: (c: string, a: Record<string, unknown>) => Promise<void> } };
      };
      void w.__TAURI__?.core?.invoke('save_game_slot', { slotId: 'autosave', stateJson: json });
    } catch {
      // ignore
    }
  }, [state]);

  // Subscribe to BLE Mesh + Voice state
  useEffect(() => {
    const unsubMesh = bleMeshService.subscribe(setMeshState);
    const unsubVoice = audioEngine.subscribe(setVoiceStatus);
    bleMeshService.setZoneSyncHandler((mappedZoneId) => {
      setState((prev) => {
        if (prev.phase !== 'playing' || prev.battle || prev.gauntletLocked || prev.zoneId === mappedZoneId) {
          return prev;
        }
        return {
          ...prev,
          activeInterior: null,
          zoneId: mappedZoneId,
          floor: 1,
          playerX: 9,
          playerY: 7,
          toast: `GPS Physical Sync aligned avatar to ${ZONE_BY_ID[mappedZoneId]?.name ?? mappedZoneId}!`,
        };
      });
    });
    return () => {
      unsubMesh();
      unsubVoice();
    };
  }, []);

  useEffect(() => {
    if (state.phase === 'playing') {
      bleMeshService.startPresenceLoop(state);
    }
  }, [state.phase, state.zoneId, state.badges.length]);

  const currentZone = ZONE_BY_ID[state.zoneId];

  const nearbyNpc = useMemo(() => {
    if (state.activeInterior) return undefined;
    const npcs = getNpcsInZone(state.zoneId);
    if (!npcs.length) return undefined;
    const fx = state.playerX + (state.facing === 'LEFT' ? -1 : state.facing === 'RIGHT' ? 1 : 0);
    const fy = state.playerY + (state.facing === 'UP' ? -1 : state.facing === 'DOWN' ? 1 : 0);
    const facingHit = npcs.find((n) => n.x === fx && n.y === fy);
    if (facingHit) return facingHit;
    const sorted = [...npcs].sort(
      (a, b) =>
        Math.abs(a.x - state.playerX) +
        Math.abs(a.y - state.playerY) -
        (Math.abs(b.x - state.playerX) + Math.abs(b.y - state.playerY))
    );
    return sorted[0];
  }, [state.zoneId, state.playerX, state.playerY, state.facing, state.activeInterior]);

  const handleMove = useCallback((dx: number, dy: number) => {
    setState((prev) => {
      const res = movePlayerOnMap(prev, dx, dy);
      audioEngine.playSfx(res.sfx);
      if (res.uiSignal === 'OPEN_SHOP') setOverlay('SHOP');
      if (res.uiSignal === 'OPEN_PC' || res.uiSignal === 'OPEN_CAMP') setOverlay('PC_VAULT');
      if (res.uiSignal === 'OPEN_STARTER_MODAL') setStarterModalFocus(res.starterFocusId ?? 4);
      if (res.state.battle || res.state.activeNpcId || res.state.zoneId !== prev.zoneId || res.state.activeInterior !== prev.activeInterior) {
        walkQueueRef.current = [];
        setTapTarget(null);
      }
      return res.state;
    });
  }, []);

  const stepWalkQueue = useCallback(() => {
    const nextStep = walkQueueRef.current.shift();
    if (!nextStep) {
      setTapTarget(null);
      walkTimerRef.current = null;
      return;
    }
    const cur = stateRef.current;
    if (cur.battle || cur.activeNpcId || cur.phase !== 'playing') {
      stopAutoWalk();
      return;
    }
    handleMove(nextStep[0], nextStep[1]);
    if (walkQueueRef.current.length > 0) {
      walkTimerRef.current = window.setTimeout(stepWalkQueue, 125);
    } else {
      setTapTarget(null);
      walkTimerRef.current = null;
    }
  }, [handleMove, stopAutoWalk]);

  const handleTapTile = useCallback(
    (tx: number, ty: number) => {
      stopAutoWalk();
      const cur = stateRef.current;
      if (cur.battle || cur.activeNpcId || cur.phase !== 'playing') return;
      const path = computeTapWalkPath(cur, tx, ty);
      if (path.length === 0) {
        // Fallback single directional nudge toward tapped point
        const px = cur.activeInterior ? cur.activeInterior.playerX : cur.playerX;
        const py = cur.activeInterior ? cur.activeInterior.playerY : cur.playerY;
        const dx = tx - px;
        const dy = ty - py;
        if (dx !== 0 || dy !== 0) {
          if (Math.abs(dx) >= Math.abs(dy)) handleMove(Math.sign(dx), 0);
          else handleMove(0, Math.sign(dy));
        }
        return;
      }
      setTapTarget({ x: tx, y: ty });
      walkQueueRef.current = path;
      stepWalkQueue();
    },
    [handleMove, stepWalkQueue, stopAutoWalk]
  );

  // Desktop keyboard support stays silently available behind the mobile-first UI
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (state.phase !== 'playing') return;
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      if (e.key === 'Escape') {
        stopAutoWalk();
        setOverlay(null);
        setState((prev) => ({ ...prev, activeNpcId: null }));
        return;
      }
      if (overlay || state.activeNpcId || state.battle) return;

      if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        e.preventDefault();
        stopAutoWalk();
        handleMove(0, -1);
      } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        e.preventDefault();
        stopAutoWalk();
        handleMove(0, 1);
      } else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        e.preventDefault();
        stopAutoWalk();
        handleMove(-1, 0);
      } else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        e.preventDefault();
        stopAutoWalk();
        handleMove(1, 0);
      } else if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (nearbyNpc) setState((prev) => ({ ...prev, activeNpcId: nearbyNpc.id }));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [state.phase, state.battle, state.activeNpcId, overlay, nearbyNpc, handleMove, stopAutoWalk]);

  const startNewGame = () => {
    // Classic RPG Opening: wake up inside Prof. Lupin's Bio-Lab to inspect & pick your Starter Furry Pal in-world!
    const fresh = createInitialGameState({
      playerName: nameInput,
      sku: skuChoice,
      awaitingStarterChoice: true,
    });
    setStarterModalFocus(null);
    setState({
      ...fresh,
      phase: 'playing',
    });
    audioEngine.playSfx('victory');
    chiptuneMusic.startOverworldMusic();
    void audioEngine.speakNpcLine(
      fresh.primalAi.broadcastTicker,
      'Primal System AI',
      'primal_ai_overmind',
      1
    );
  };

  const handleAdoptStarter = (speciesId: 1 | 4 | 7, nickname?: string) => {
    setStarterModalFocus(null);
    setState((prev) => {
      const res = adoptStarterFurry(prev, speciesId, nickname);
      return res.state;
    });
    audioEngine.playSfx('victory');
    const sp = SPECIES_BY_ID[speciesId];
    if (sp) {
      window.setTimeout(() => audioEngine.playSpeciesCry(sp.crySpec), 240);
    }
  };

  const handleEncounterWild = (wild: RoamingWildFurry) => {
    stopAutoWalk();
    setState((prev) => {
      if (prev.party.length === 0 || prev.starterChosen === false) {
        return {
          ...prev,
          toast: "Prof. Lupin: Visit my Bio-Lab and adopt your Starter Bond Collar before battling wild Furries!",
        };
      }
      audioEngine.playSfx('encounter');
      return startWildBattle(prev, wild.speciesId, wild.level);
    });
  };

  const continueSavedGame = () => {
    setState((prev) => ({ ...prev, phase: 'playing' }));
    audioEngine.playSfx('portal');
    chiptuneMusic.startOverworldMusic();
  };

  const handleNpcAction = (npcId: string, action: NpcAllowedAction) => {
    setState((prev) => {
      const res = executeValidatedNpcAction(prev, npcId, action);
      if (res.uiSignal === 'OPEN_SHOP') setOverlay('SHOP');
      if (res.uiSignal === 'OPEN_PC') setOverlay('PC_VAULT');
      if (res.uiSignal === 'OPEN_STARTER_MODAL') setStarterModalFocus(4);
      if (res.ok) audioEngine.playSfx('puzzle');
      return {
        ...res.state,
        activeNpcId: res.uiSignal ? null : prev.activeNpcId,
        toast: res.message,
      };
    });
  };

  const handleInteractInteriorActor = (actorId: string) => {
    stopAutoWalk();
    setState((prev) => {
      const res = interactInteriorActor(prev, actorId);
      audioEngine.playSfx(res.sfx);
      if (res.uiSignal === 'OPEN_SHOP') setOverlay('SHOP');
      if (res.uiSignal === 'OPEN_PC' || res.uiSignal === 'OPEN_CAMP') setOverlay('PC_VAULT');
      if (res.uiSignal === 'OPEN_STARTER_MODAL') setStarterModalFocus(res.starterFocusId ?? 4);
      return res.state;
    });
  };

  const handleStartMeshQuestBattle = (quest: MeshQuestState) => {
    setOverlay(null);
    setState((prev) => {
      if (prev.party.length === 0 || prev.starterChosen === false) {
        return {
          ...prev,
          toast: 'Adopt your Starter Furry Pal in Prof. Lupin’s Bio-Lab before challenging a Mesh Quest boss!',
        };
      }
      audioEngine.playSfx('encounter');
      const bState = startWildBattle(prev, quest.bossSpeciesId, quest.bossLevel);
      return {
        ...bState,
        toast: `⚡ MESH QUEST BOSS: ${quest.title}!`,
      };
    });
  };

  const handleClaimMeshQuestReward = (quest: MeshQuestState) => {
    bleMeshService.markActiveQuestClaimed();
    audioEngine.playSfx('catch');
    setState((prev) => {
      const res = addItemToBag(prev, quest.exclusiveRewardId, 1);
      return {
        ...res.state,
        credits: prev.credits + 2500,
        toast: `⚡ MESH QUEST REWARD CLAIMED: ${quest.exclusiveRewardName} (+2,500 CR)!`,
      };
    });
  };

  const settings = audioEngine.getSettings();
  const campLootTotal = (state.palCamp?.readyLoot ?? []).reduce((s, l) => s + l.quantity, 0);

  // ================= AUTHENTIC 8-BIT CARTRIDGE TITLE SCREEN =================
  if (state.phase === 'title') {
    const hasSave = state.stepsTaken > 0 || state.badges.length > 0;
    const starters = [1, 4, 7].map((id) => SPECIES_BY_ID[id]);

    return (
      <div className="min-h-full w-full flex flex-col items-center justify-center p-3 bg-[#141222]">
        <div className="w-full max-w-[440px] rpg-parchment rounded-2xl p-4 space-y-4">
          <div className="text-center space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[10px] font-black tracking-widest px-2.5 py-0.5 rounded-full bg-[#181425] text-amber-300">
              <Radio className="w-3 h-3 text-rose-400" /> SAN FRANCISCO BAY • 8-BIT EDITION
            </div>
            <h1 className="text-3xl font-black tracking-wider text-[#181425]">
              FURRIES
            </h1>
            <p className="text-[11px] font-bold text-stone-700 leading-snug">
              Aliens flash-terraformed SF into Furries & dungeons overnight. Catch 151 Pals, build your Den Camp, roast the X-Team, and survive an unhinged System AI.
            </p>
          </div>

          {/* Cartridge Edition Selector */}
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => setSkuChoice('APEX_RED')}
              className={`p-2 rounded-lg border-2 text-left transition ${
                skuChoice === 'APEX_RED'
                  ? 'bg-rose-600 border-[#181425] text-white shadow'
                  : 'bg-[#ede4c8] border-stone-400 text-stone-700'
              }`}
            >
              <div className="font-black text-xs">APEX RED</div>
              <div className="text-[9px] font-bold opacity-90">Pyromane • Scythemantis</div>
            </button>
            <button
              onClick={() => setSkuChoice('FERAL_CYAN')}
              className={`p-2 rounded-lg border-2 text-left transition ${
                skuChoice === 'FERAL_CYAN'
                  ? 'bg-sky-600 border-[#181425] text-white shadow'
                  : 'bg-[#ede4c8] border-stone-400 text-stone-700'
              }`}
            >
              <div className="font-black text-xs">FERAL CYAN</div>
              <div className="text-[9px] font-bold opacity-90">Kitsunova • Magmalynx</div>
            </button>
          </div>

          {/* Preview Showcase of the 3 Bio-Lab Starters (Adopted IN-WORLD inside Prof. Lupin's Lab!) */}
          <div className="space-y-1.5">
            <div className="text-[10px] font-black text-stone-700 uppercase text-center">
              Adopt Your Starter Furry Inside Prof. Lupin’s SF Bio-Lab!
            </div>
            <div className="grid grid-cols-3 gap-2">
              {starters.map((sp) => (
                <div
                  key={sp.id}
                  className="p-2 rounded-lg border-2 bg-[#fff9eb] border-[#181425]/80 flex flex-col items-center shadow-sm"
                >
                  <QwenSvgView speciesId={sp.id} angle="front" className="w-16 h-16" playCryOnClick />
                  <div className="text-[11px] font-black text-[#181425] mt-1">{sp.name}</div>
                  <div className="text-[9px] font-bold text-stone-600">{sp.types.join('/')}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Chosen Name Input */}
          <div className="flex items-center gap-2">
            <label className="text-[11px] font-black text-[#181425] shrink-0">Chosen Name:</label>
            <input
              type="text"
              maxLength={14}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="flex-1 bg-white border-2 border-[#181425] rounded-lg px-2.5 py-1.5 text-xs font-bold text-[#181425]"
            />
          </div>

          <div className="space-y-2">
            <button
              data-start="true"
              onClick={startNewGame}
              className="w-full py-3 rounded-xl bg-amber-400 hover:bg-amber-300 border-2 border-[#181425] text-[#181425] font-black text-sm tracking-wider shadow"
            >
              START SF BAY ADVENTURE ▸
            </button>
            {hasSave && (
              <button
                onClick={continueSavedGame}
                className="w-full py-2 rounded-xl bg-[#181425] hover:bg-[#2a2442] text-amber-300 font-bold text-xs"
              >
                CONTINUE ({state.playerName} • {ZONE_BY_ID[state.zoneId]?.name} • {state.badges.length}/8 Badges)
              </button>
            )}
          </div>
        </div>
      </div>
    );
  }

  // ================= FULL-BLEED MOBILE-FIRST PLAY VIEWPORT =================
  return (
    <div className="min-h-full w-full flex flex-col items-center bg-[#141222] overflow-y-auto px-2 py-2 relative">
      {settings.crtScanlines && <div className="crt-overlay fixed inset-0 z-40" />}

      <div className="w-full max-w-[460px] flex flex-col gap-2">
        {/* Compact Sleek Cartridge Top HUD */}
        <header className="gb-bezel rounded-xl px-2.5 py-1.5 space-y-1">
          <div className="flex items-center justify-between gap-2 text-xs">
            <div className="min-w-0">
              <div className="font-black text-amber-300 truncate flex items-center gap-1.5">
                <span>{state.activeInterior ? state.activeInterior.buildingName : currentZone?.name}</span>
                {!state.activeInterior && currentZone && currentZone.floors > 1 && (
                  <span className="text-[9px] px-1 rounded bg-purple-900 text-purple-200">
                    F{state.floor}/{currentZone.floors}
                  </span>
                )}
              </div>
              <div className="text-[10px] text-stone-400 truncate">
                {currentZone?.sfLandmark}
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#12101d] border border-amber-400/50 text-amber-300">
                🏅 {state.badges.length}/8
              </span>
              <span className="text-[10px] font-black px-1.5 py-0.5 rounded bg-[#12101d] border border-emerald-400/50 text-emerald-300">
                {state.credits} CR
              </span>
              {voiceStatus.isSpeaking && (
                <button
                  onClick={() => audioEngine.stopVoiceover()}
                  aria-label="Stop Voiceover"
                  className="p-1 rounded bg-rose-600 text-white"
                >
                  <VolumeX className="w-3.5 h-3.5" />
                </button>
              )}
              <button
                onClick={() => setOverlay('SETTINGS')}
                aria-label="Audio, Voice and AI Settings"
                className="p-1 rounded bg-[#2a2442] hover:bg-[#383157] text-amber-200"
              >
                <Settings className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Compact 1-Line DCC System AI Broadcast Strip */}
          <div
            className={`px-2 py-0.5 rounded bg-[#26111c] border border-rose-500/40 flex items-center gap-1.5 text-[10px] ${
              state.primalAi.instabilityStage >= 6 ? 'primal-glitch-high' : ''
            }`}
          >
            <span className="font-black text-rose-400 shrink-0">AI:</span>
            <span className="text-amber-100 truncate flex-1">{state.primalAi.broadcastTicker}</span>
            <button
              onClick={() =>
                audioEngine.speakNpcLine(
                  state.primalAi.broadcastTicker,
                  'Primal System AI',
                  'primal_ai_overmind',
                  state.primalAi.instabilityStage
                )
              }
              aria-label="Hear System AI Broadcast"
              className="text-amber-300 hover:text-amber-100 shrink-0"
            >
              <Volume2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </header>

        {/* Active Mesh Quest Banner */}
        {meshState.activeQuest && !state.battle && (
          <button
            onClick={() => setOverlay('MESH')}
            className="w-full px-2.5 py-1.5 rounded-lg bg-rose-700 border-2 border-amber-300 text-[11px] font-black text-white flex items-center justify-between shadow"
          >
            <span className="flex items-center gap-1.5 truncate">
              <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
              MESH QUEST: {meshState.activeQuest.title}
            </span>
            <span className="text-[10px] bg-amber-300 text-[#181425] px-1.5 py-0.5 rounded font-black">
              JOIN ▸
            </span>
          </button>
        )}

        {/* In-World Starter Adoption Callout Banner inside Prof. Lupin's Lab */}
        {!state.battle && (!state.starterChosen || state.party.length === 0) && (
          <button
            type="button"
            onClick={() => setStarterModalFocus(4)}
            className="w-full px-3 py-2 rounded-lg bg-amber-400 hover:bg-amber-300 border-2 border-[#181425] text-[#181425] font-black text-xs flex items-center justify-between shadow animate-pulse"
          >
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              Pick Your Starter Furry Pal on Prof. Lupin’s Table!
            </span>
            <span className="px-1.5 py-0.5 rounded bg-[#181425] text-amber-300 text-[10px]">
              CHOOSE ▸
            </span>
          </button>
        )}

        {/* Classic Parchment Toast Notification */}
        {state.toast && !state.battle && (
          <div className="rpg-parchment rounded-lg px-2.5 py-1.5 text-[11px] font-bold leading-snug">
            ▸ {state.toast}
          </div>
        )}

        {state.phase === 'champion' && !state.battle && (
          <div className="px-3 py-1.5 rounded-lg bg-amber-400 border-2 border-[#181425] text-xs text-[#181425] font-black flex items-center gap-2">
            <Crown className="w-4 h-4" />
            SF BAY CHAMPION! Explore Caldecott Floor 3 to face Terra-Rex #150!
          </div>
        )}

        {/* Main Screen: Classic 8-Bit Battle Stage OR Full-Bleed Mobile Overworld & Interiors */}
        {state.battle ? (
          <BattleStage
            state={state}
            wireframe={globalWireframe}
            onUseMove={(idx) => {
              audioEngine.playSfx('hit');
              setState((prev) => executeBattleMove(prev, idx));
            }}
            onUseBattleItem={(itemId) => {
              audioEngine.playSfx('puzzle');
              setState((prev) => useBattleItem(prev, itemId));
            }}
            onBondSurge={() => {
              audioEngine.playSfx('victory');
              setState((prev) => executePalBondSurge(prev));
            }}
            onThrowPod={(podId) => {
              audioEngine.playSfx('catch');
              setState((prev) => attemptCapturePod(prev, podId));
            }}
            onSwitchFurry={(pIdx) => setState((prev) => switchBattleCreature(prev, pIdx))}
            onRun={() => setState((prev) => attemptBattleRun(prev))}
            onFinishClose={() => setState((prev) => closeFinishedBattle(prev))}
          />
        ) : (
          <>
            <SfBayOverworldCanvas
              state={state}
              wireframe={globalWireframe}
              tapTarget={tapTarget}
              hasActiveConvergenceEvent={Boolean(
                meshState.activeQuest && meshState.activeQuest.zoneId === state.zoneId
              )}
              onStepDirection={(dx, dy) => {
                stopAutoWalk();
                handleMove(dx, dy);
              }}
              onTapTile={handleTapTile}
              onSelectNpc={(npcId) => {
                stopAutoWalk();
                setState((prev) => ({ ...prev, activeNpcId: npcId }));
              }}
              onEncounterWild={handleEncounterWild}
              onInteractInteriorActor={handleInteractInteriorActor}
              onExitInterior={() => {
                stopAutoWalk();
                audioEngine.playSfx('portal');
                setState((prev) => exitInterior(prev));
              }}
            />

            {/* Compact Active Party Strip (Tap any Pal to hear cry!) */}
            <div className="grid grid-cols-6 gap-1">
              {Array.from({ length: 6 }, (_, idx) => {
                const mon = state.party[idx];
                if (!mon) {
                  return (
                    <div
                      key={idx}
                      className="h-10 rounded-lg bg-[#1c192b] border border-[#2f2a47] flex items-center justify-center text-[8px] text-stone-600 font-bold"
                    >
                      EMPTY
                    </div>
                  );
                }
                const sp = SPECIES_BY_ID[mon.speciesId];
                const hpPct = Math.round((mon.currentHp / mon.maxHp) * 100);
                return (
                  <button
                    key={mon.uid}
                    onClick={() => audioEngine.playSpeciesCry(sp.crySpec)}
                    className="p-1 rounded-lg bg-[#252038] border border-amber-300/40 text-left flex flex-col justify-between"
                  >
                    <div className="text-[8.5px] font-black text-amber-200 truncate">{sp.name}</div>
                    <div className="w-full h-1.5 bg-[#12101d] rounded overflow-hidden mt-0.5">
                      <div
                        className={`h-full ${hpPct > 50 ? 'bg-emerald-400' : hpPct > 22 ? 'bg-amber-400' : 'bg-rose-500'}`}
                        style={{ width: `${hpPct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Pure Mobile-First Bottom Dock (Zero Plastic D-Pad!) */}
            <MobileGamepadControls
              onOpenChat={() => {
                if (nearbyNpc) setState((prev) => ({ ...prev, activeNpcId: nearbyNpc.id }));
              }}
              onOpenMesh={() => {
                audioEngine.playSfx('meshPing');
                setOverlay('MESH');
              }}
              onOpenMap={() => setOverlay('MAP')}
              onOpenBag={() => setOverlay('BAG')}
              onOpenVault={() => setOverlay('PC_VAULT')}
              onOpenDex={() => setOverlay('FURRIDEX')}
              onCollectCampLoot={() => {
                audioEngine.playSfx('puzzle');
                setState((prev) => {
                  const res = collectPalCampLoot(prev);
                  return { ...res.state, toast: res.message };
                });
              }}
              onExitInterior={() => {
                stopAutoWalk();
                audioEngine.playSfx('portal');
                setState((prev) => exitInterior(prev));
              }}
              isInsideBuilding={Boolean(state.activeInterior)}
              nearbyNpcName={nearbyNpc?.name}
              meshPeerCount={meshState.peers.length}
              campLootCount={campLootTotal}
            />
          </>
        )}
      </div>

      {/* MODALS */}
      {state.activeNpcId && (
        <NpcChatModal
          npcId={state.activeNpcId}
          state={state}
          wireframe={globalWireframe}
          onClose={() => setState((prev) => ({ ...prev, activeNpcId: null }))}
          onExecuteAction={handleNpcAction}
        />
      )}

      {overlay === 'MAP' && (
        <SfBayWorldMapModal
          state={state}
          meshState={meshState}
          onClose={() => setOverlay(null)}
          onGlideToHub={(hubId) => {
            setState((prev) => {
              const res = fastTravelGlide(prev, hubId);
              return { ...res.state, toast: res.message };
            });
            setOverlay(null);
          }}
          onTravelDebugOrPortal={(zoneId) => {
            if (state.gauntletLocked) {
              setState((prev) => ({ ...prev, toast: 'Cannot leave Mt. Tamalpais during 5-Boss Gauntlet!' }));
              return;
            }
            setState((prev) => ({
              ...prev,
              activeInterior: null,
              zoneId,
              floor: 1,
              playerX: 9,
              playerY: 7,
              toast: `Traveled to ${ZONE_BY_ID[zoneId]?.name ?? zoneId}!`,
            }));
            setOverlay(null);
          }}
        />
      )}

      {overlay === 'MESH' && (
        <BleMeshChatModal
          state={state}
          meshState={meshState}
          onClose={() => setOverlay(null)}
          onStartMeshQuestBattle={handleStartMeshQuestBattle}
          onClaimMeshQuestReward={handleClaimMeshQuestReward}
        />
      )}

      {(overlay === 'BAG' ||
        overlay === 'PC_VAULT' ||
        overlay === 'SHOP' ||
        overlay === 'FURRIDEX' ||
        overlay === 'SETTINGS') && (
        <StorageBagAndDexModals
          tab={overlay}
          state={state}
          globalWireframe={globalWireframe}
          onToggleGlobalWireframe={setGlobalWireframe}
          onClose={() => setOverlay(null)}
          onUseBagItem={(itemId, partyIdx) =>
            setState((prev) => {
              const res = useBagItemOnParty(prev, itemId, partyIdx);
              if (res.state.pendingEvolution) setOverlay(null);
              return { ...res.state, toast: res.message };
            })
          }
          onTriggerLinkEvolve={(partyIdx) => {
            setState((prev) => {
              const res = triggerLinkSyncEvolution(prev, partyIdx);
              if (res.ok) setOverlay(null);
              return { ...res.state, toast: res.message };
            });
          }}
          onDepositItem={(itemId) =>
            setState((prev) => {
              const res = depositBagItemToPc(prev, itemId, 1);
              return { ...res.state, toast: res.message };
            })
          }
          onWithdrawItem={(itemId) =>
            setState((prev) => {
              const res = withdrawPcItemToBag(prev, itemId, 1);
              return { ...res.state, toast: res.message };
            })
          }
          onDepositFurry={(partyIdx, boxIdx) =>
            setState((prev) => {
              const res = depositPartyCreatureToBox(prev, partyIdx, boxIdx);
              return { ...res.state, toast: res.message };
            })
          }
          onWithdrawFurry={(boxIdx, slotIdx) =>
            setState((prev) => {
              const res = withdrawBoxCreatureToParty(prev, boxIdx, slotIdx);
              return { ...res.state, toast: res.message };
            })
          }
          onAssignPalCamp={(speciesId, uid, name, task) =>
            setState((prev) => {
              const res = assignPalToCamp(prev, speciesId, uid, name, task);
              if (res.ok) audioEngine.playSfx('puzzle');
              return { ...res.state, toast: res.message };
            })
          }
          onRemovePalCamp={(uid) => setState((prev) => removePalFromCamp(prev, uid))}
          onCollectCampLoot={() => {
            audioEngine.playSfx('puzzle');
            setState((prev) => {
              const res = collectPalCampLoot(prev);
              return { ...res.state, toast: res.message };
            });
          }}
          onBuyItem={(itemId) =>
            setState((prev) => {
              const res = buyShopItem(prev, itemId, 1);
              if (res.ok) audioEngine.playSfx('puzzle');
              return { ...res.state, toast: res.message };
            })
          }
        />
      )}
      {/* IN-WORLD STARTER FURRY ADOPTION CEREMONY MODAL (Prof. Lupin's Bio-Lab!) */}
      {starterModalFocus !== null && (
        <StarterAdoptionModal
          initialStarterId={starterModalFocus}
          wireframe={globalWireframe}
          onAdopt={handleAdoptStarter}
          onClose={() => setStarterModalFocus(null)}
        />
      )}

      {/* CELEBRATORY 8-BIT EVOLUTION CUTSCENE MODAL */}
      {!state.battle && (
        <EvolutionModal
          state={state}
          wireframe={globalWireframe}
          onConfirmEvolve={() => {
            const res = confirmPendingEvolution(stateRef.current);
            if (res.evolved) {
              setState(res.state);
            }
            return {
              evolved: res.evolved,
              fromName: res.fromName,
              toName: res.toName,
              learnedMoveName: res.learnedMoveName,
            };
          }}
          onCancelEvolve={() => setState((prev) => cancelPendingEvolution(prev))}
        />
      )}
    </div>
  );
}

export default App;
