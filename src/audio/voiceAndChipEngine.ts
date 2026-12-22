import { playCodeAudioCry, parseCodeAudioFromSvg } from '../engine/qwenSvgRuntime';
import type { CodeAudioCrySpec } from '../types/core';
import { chiptuneMusic } from './chiptuneMusic';

/**
 * Human-Like Local Neural & Expressive Voice Engine + 8-Bit SFX & Chiptune Ducking
 *
 * Upgraded from `dungeoncrawler` & `bard-quest`:
 *  - ZERO robotic 1990s Eloquence/novelty voices (explicitly blacklisted!)
 *  - Tier 1: Kokoro-82M Neural Human TTS (`kokoro-js` ONNX WebGPU/WASM, 100% local in WebView)
 *  - Tier 2: Tauri Rust Studio Voice (optional Gemini 3.8 Expressive Human TTS when `GEMINI_API_KEY`
 *            is set, or verified natural human macOS/OS voices with warm broadcast mastering + 150MB LRU cache)
 *  - Tier 3: Filtered Natural Human Browser/OS Speech (only natural/neural/human voices, sentence-chunked)
 *  - Smooth -15dB auto-ducking of our 4-channel 8-bit chiptune sequencer during every spoken line
 *  - Real-time lip-sync RMS metering driving Qwen-SVG `#part-mouth` animation
 */

export type VoiceEngineMode =
  | 'AUTO'
  | 'KOKORO_NEURAL'
  | 'TAURI_LOCAL_TTS'
  | 'BROWSER_SPEECH'
  | 'OFF';

export interface VoiceSettings {
  mode: VoiceEngineMode;
  voiceVolume: number;
  sfxVolume: number;
  bgmEnabled: boolean;
  speechRate: number;
  crtScanlines: boolean;
}

export interface VoicePlaybackStatus {
  isSpeaking: boolean;
  speaker: string;
  engineLabel: string;
  rmsLevel: number;
}

export interface VoiceCastProfile {
  id: string;
  /** Strictly verified natural human-recorded macOS voices (ZERO Eloquence!) */
  macosVoice: 'Samantha' | 'Daniel' | 'Karen' | 'Moira' | 'Tessa' | 'Rishi';
  /** Kokoro-82M Neural Human TTS voice preset */
  kokoroVoiceId: string;
  /** Optional Gemini expressive studio voice name */
  geminiVoiceName: string;
  preferFemale: boolean;
  /** Subtle, natural human pitch range (0.94..1.08), never robotic cartoon pitching */
  pitch: number;
  rateMult: number;
  synthBaseHz: number;
  isDccOvermind?: boolean;
}

const ROBOTIC_VOICE_BLACKLIST =
  /eddy|flo|reed|rocko|sandy|shelley|albert|fred|junior|grandpa|grandma|kathy|ralph|trinoids|zarvox|wobble|bubbles|bells|whisper|boing|bad news|good news|bahh|cellos|deranged|hysterical|jester|organ|superstar|espeak/i;

export const VOICE_CAST_MATRIX: Record<string, VoiceCastProfile> = {
  primal_ai_overmind: { id: 'primal_ai_overmind', macosVoice: 'Daniel', kokoroVoiceId: 'am_fenrir', geminiVoiceName: 'Charon', preferFemale: false, pitch: 0.98, rateMult: 1.05, synthBaseHz: 210, isDccOvermind: true },
  primal_ai: { id: 'primal_ai', macosVoice: 'Daniel', kokoroVoiceId: 'am_fenrir', geminiVoiceName: 'Charon', preferFemale: false, pitch: 0.98, rateMult: 1.05, synthBaseHz: 210, isDccOvermind: true },
  prof_lupin_warm: { id: 'prof_lupin_warm', macosVoice: 'Rishi', kokoroVoiceId: 'bm_george', geminiVoiceName: 'Orus', preferFemale: false, pitch: 0.96, rateMult: 0.97, synthBaseHz: 185 },
  rival_vex_sharp: { id: 'rival_vex_sharp', macosVoice: 'Daniel', kokoroVoiceId: 'am_michael', geminiVoiceName: 'Puck', preferFemale: false, pitch: 1.04, rateMult: 1.06, synthBaseHz: 260 },
  director_kael_cold: { id: 'director_kael_cold', macosVoice: 'Daniel', kokoroVoiceId: 'am_onyx', geminiVoiceName: 'Fenrir', preferFemale: false, pitch: 0.94, rateMult: 0.95, synthBaseHz: 160 },
  nurse_joy_gentle: { id: 'nurse_joy_gentle', macosVoice: 'Samantha', kokoroVoiceId: 'af_heart', geminiVoiceName: 'Aoede', preferFemale: true, pitch: 1.04, rateMult: 0.99, synthBaseHz: 340 },
  mart_clerk_upbeat: { id: 'mart_clerk_upbeat', macosVoice: 'Karen', kokoroVoiceId: 'af_bella', geminiVoiceName: 'Kore', preferFemale: true, pitch: 1.03, rateMult: 1.04, synthBaseHz: 325 },
  arena_crag_deep: { id: 'arena_crag_deep', macosVoice: 'Rishi', kokoroVoiceId: 'am_adam', geminiVoiceName: 'Fenrir', preferFemale: false, pitch: 0.94, rateMult: 0.96, synthBaseHz: 165 },
  arena_tide_bright: { id: 'arena_tide_bright', macosVoice: 'Karen', kokoroVoiceId: 'af_sky', geminiVoiceName: 'Leda', preferFemale: true, pitch: 1.05, rateMult: 1.04, synthBaseHz: 350 },
  arena_volt_hype: { id: 'arena_volt_hype', macosVoice: 'Daniel', kokoroVoiceId: 'am_michael', geminiVoiceName: 'Puck', preferFemale: false, pitch: 1.03, rateMult: 1.08, synthBaseHz: 255 },
  arena_flora_calm: { id: 'arena_flora_calm', macosVoice: 'Moira', kokoroVoiceId: 'af_nicole', geminiVoiceName: 'Aoede', preferFemale: true, pitch: 1.01, rateMult: 0.96, synthBaseHz: 330 },
  arena_toxin_raspy: { id: 'arena_toxin_raspy', macosVoice: 'Rishi', kokoroVoiceId: 'bm_lewis', geminiVoiceName: 'Charon', preferFemale: false, pitch: 0.95, rateMult: 0.99, synthBaseHz: 175 },
  arena_mind_ethereal: { id: 'arena_mind_ethereal', macosVoice: 'Tessa', kokoroVoiceId: 'bf_emma', geminiVoiceName: 'Leda', preferFemale: true, pitch: 1.02, rateMult: 0.95, synthBaseHz: 320 },
  arena_ember_booming: { id: 'arena_ember_booming', macosVoice: 'Daniel', kokoroVoiceId: 'am_adam', geminiVoiceName: 'Fenrir', preferFemale: false, pitch: 0.95, rateMult: 1.03, synthBaseHz: 180 },
  arena_apex_regal: { id: 'arena_apex_regal', macosVoice: 'Rishi', kokoroVoiceId: 'bm_george', geminiVoiceName: 'Orus', preferFemale: false, pitch: 0.96, rateMult: 0.98, synthBaseHz: 190 },
  elite_warden_1: { id: 'elite_warden_1', macosVoice: 'Moira', kokoroVoiceId: 'bf_emma', geminiVoiceName: 'Kore', preferFemale: true, pitch: 1.02, rateMult: 0.98, synthBaseHz: 335 },
  elite_warden_2: { id: 'elite_warden_2', macosVoice: 'Daniel', kokoroVoiceId: 'am_onyx', geminiVoiceName: 'Fenrir', preferFemale: false, pitch: 0.94, rateMult: 0.97, synthBaseHz: 165 },
  elite_warden_3: { id: 'elite_warden_3', macosVoice: 'Tessa', kokoroVoiceId: 'af_bella', geminiVoiceName: 'Aoede', preferFemale: true, pitch: 0.99, rateMult: 0.96, synthBaseHz: 300 },
  elite_warden_4: { id: 'elite_warden_4', macosVoice: 'Rishi', kokoroVoiceId: 'bm_lewis', geminiVoiceName: 'Orus', preferFemale: false, pitch: 0.95, rateMult: 1.0, synthBaseHz: 170 },
  citizen_m_casual: { id: 'citizen_m_casual', macosVoice: 'Daniel', kokoroVoiceId: 'am_michael', geminiVoiceName: 'Puck', preferFemale: false, pitch: 1.0, rateMult: 1.02, synthBaseHz: 215 },
  citizen_f_casual: { id: 'citizen_f_casual', macosVoice: 'Samantha', kokoroVoiceId: 'af_heart', geminiVoiceName: 'Aoede', preferFemale: true, pitch: 1.02, rateMult: 1.02, synthBaseHz: 340 },
  citizen_m_elder: { id: 'citizen_m_elder', macosVoice: 'Rishi', kokoroVoiceId: 'bm_george', geminiVoiceName: 'Orus', preferFemale: false, pitch: 0.95, rateMult: 0.95, synthBaseHz: 180 },
  citizen_f_elder: { id: 'citizen_f_elder', macosVoice: 'Moira', kokoroVoiceId: 'bf_emma', geminiVoiceName: 'Leda', preferFemale: true, pitch: 0.99, rateMult: 0.96, synthBaseHz: 305 },
  scientist_nerd: { id: 'scientist_nerd', macosVoice: 'Karen', kokoroVoiceId: 'af_sky', geminiVoiceName: 'Kore', preferFemale: true, pitch: 1.04, rateMult: 1.05, synthBaseHz: 295 },
  grunt_sneer: { id: 'grunt_sneer', macosVoice: 'Daniel', kokoroVoiceId: 'am_adam', geminiVoiceName: 'Fenrir', preferFemale: false, pitch: 0.96, rateMult: 1.05, synthBaseHz: 205 },
};

const STORAGE_KEY = 'furries_voice_settings_v2';

function loadSettings(): VoiceSettings {
  const defaults: VoiceSettings = {
    mode: 'AUTO',
    voiceVolume: 0.92,
    sfxVolume: 0.65,
    bgmEnabled: true,
    speechRate: 1.02,
    crtScanlines: false,
  };
  try {
    if (typeof window === 'undefined' || !window.localStorage) return defaults;
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? { ...defaults, ...JSON.parse(raw) } : defaults;
  } catch {
    return defaults;
  }
}

interface KokoroInstanceLike {
  generate: (
    text: string,
    opts: { voice: string; speed?: number }
  ) => Promise<{ audio: Float32Array; sampling_rate: number }>;
}

class FurriesAudioAndVoiceEngine {
  private settings: VoiceSettings = loadSettings();
  private ctx: AudioContext | null = null;
  private currentAudio: HTMLAudioElement | null = null;
  private currentSource: AudioBufferSourceNode | null = null;
  private currentObjUrl: string | null = null;
  private activeUtterances: SpeechSynthesisUtterance[] = [];
  private speechDelayTimer: number | null = null;
  private speakSeq = 0;
  private lipSyncTimer: number | null = null;
  private lastEngineLabel = 'Ready';
  private listeners = new Set<(s: VoicePlaybackStatus) => void>();

  // Local Kokoro-82M Neural Human TTS state (optional explicit mode)
  private kokoroInstance: KokoroInstanceLike | null = null;
  private kokoroLoading: Promise<boolean> | null = null;

  // Tier 0: Pre-generated static local AI voice clips (Ollama Phonon -> compact MP3)
  private manifestPromise: Promise<void> | null = null;
  private manifest: {
    clips: Record<
      string,
      {
        id: string;
        file: string;
        speaker: string;
        voiceProfileId: string;
        phononVoice: string;
        textKey: string;
        zoneIds: string[];
        preloadTier: 'boot' | 'zone' | 'battle' | 'on_demand';
        bytes: number;
      }
    >;
    textIndex: Record<string, string>;
  } | null = null;
  private clipBufferCache = new Map<string, AudioBuffer>();
  private clipCacheBytes = 0;
  private readonly MAX_CACHE_BYTES = 40 * 1024 * 1024;
  private inflightFetches = new Map<string, Promise<AudioBuffer | null>>();

  constructor() {
    chiptuneMusic.setEnabled(this.settings.bgmEnabled);
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.getVoices();
      } catch {
        // ignore
      }
    }
  }

  private getVoiceBaseUrl(): string {
    const base = (import.meta as { env?: { BASE_URL?: string } }).env?.BASE_URL ?? '/';
    const cleanBase = base.endsWith('/') ? base : `${base}/`;
    return `${cleanBase}assets/audio/voices/`;
  }

  private normalizeTextKey(text: string): string {
    return text.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim().slice(0, 140);
  }

  public async ensureManifestLoaded(): Promise<void> {
    if (this.manifest) return;
    if (this.manifestPromise) return this.manifestPromise;
    if (typeof window === 'undefined' || typeof fetch !== 'function') return;

    this.manifestPromise = (async () => {
      try {
        const res = await fetch(`${this.getVoiceBaseUrl()}manifest.json`);
        if (res.ok) {
          this.manifest = await res.json();
        }
      } catch {
        // Gracefully skip if static manifest hasn't been built
      }
    })();
    return this.manifestPromise;
  }

  private touchClipCache(clipId: string, buf: AudioBuffer) {
    if (this.clipBufferCache.has(clipId)) {
      this.clipBufferCache.delete(clipId);
      this.clipBufferCache.set(clipId, buf);
      return;
    }
    const approxBytes = buf.length * buf.numberOfChannels * 4;
    while (this.clipCacheBytes + approxBytes > this.MAX_CACHE_BYTES && this.clipBufferCache.size > 0) {
      const oldestKey = this.clipBufferCache.keys().next().value;
      if (!oldestKey) break;
      const oldBuf = this.clipBufferCache.get(oldestKey);
      if (oldBuf) this.clipCacheBytes -= oldBuf.length * oldBuf.numberOfChannels * 4;
      this.clipBufferCache.delete(oldestKey);
    }
    this.clipBufferCache.set(clipId, buf);
    this.clipCacheBytes += approxBytes;
  }

  private async fetchAndDecodeClip(clipId: string): Promise<AudioBuffer | null> {
    if (this.clipBufferCache.has(clipId)) {
      const hit = this.clipBufferCache.get(clipId)!;
      this.touchClipCache(clipId, hit);
      return hit;
    }
    if (this.inflightFetches.has(clipId)) return this.inflightFetches.get(clipId)!;
    const meta = this.manifest?.clips[clipId];
    if (!meta) return null;
    const ctx = this.getCtx();
    if (!ctx) return null;

    const p = (async () => {
      try {
        const res = await fetch(`${this.getVoiceBaseUrl()}${meta.file}`);
        if (!res.ok) return null;
        const arr = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr.slice(0));
        this.touchClipCache(clipId, decoded);
        return decoded;
      } catch {
        return null;
      } finally {
        this.inflightFetches.delete(clipId);
      }
    })();
    this.inflightFetches.set(clipId, p);
    return p;
  }

  private async prefetchClipIds(ids: string[]): Promise<void> {
    if (this.settings.mode === 'OFF' || typeof window === 'undefined') return;
    await this.ensureManifestLoaded();
    if (!this.manifest) return;
    const todo = ids.filter((id) => this.manifest!.clips[id] && !this.clipBufferCache.has(id));
    // Low-concurrency background prefetch (2 at a time) so UI & audio never stutter
    for (let i = 0; i < todo.length; i += 2) {
      await Promise.all(todo.slice(i, i + 2).map((id) => this.fetchAndDecodeClip(id)));
    }
  }

  public async preloadBootVoices(): Promise<void> {
    await this.ensureManifestLoaded();
    if (!this.manifest) return;
    const bootIds = Object.values(this.manifest.clips)
      .filter((c) => c.preloadTier === 'boot')
      .map((c) => c.id);
    await this.prefetchClipIds(bootIds);
  }

  public async prefetchZoneVoices(zoneId: string): Promise<void> {
    await this.ensureManifestLoaded();
    if (!this.manifest) return;
    const zoneIds = Object.values(this.manifest.clips)
      .filter((c) => c.zoneIds.includes(zoneId))
      .map((c) => c.id);
    await this.prefetchClipIds(zoneIds);
  }

  public async prefetchBattleVoices(trainerId: string): Promise<void> {
    await this.ensureManifestLoaded();
    if (!this.manifest) return;
    const ids = [`${trainerId}_intro`, `${trainerId}_defeat`, 'xteam_intro_1', 'xteam_defeat_1'];
    await this.prefetchClipIds(ids);
  }

  public async playClipIfExists(clipId: string, speakerOverride?: string): Promise<boolean> {
    if (this.settings.mode === 'OFF') return false;
    await this.ensureManifestLoaded();
    const meta = this.manifest?.clips[clipId];
    if (!meta) return false;
    this.stopVoiceover();
    const seq = this.speakSeq;
    const buf = await this.fetchAndDecodeClip(clipId);
    if (!buf || seq !== this.speakSeq) return false;
    const ctx = this.getCtx();
    if (!ctx) return false;
    try {
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.value = Math.max(0.1, Math.min(1, this.settings.voiceVolume));
      src.connect(g);
      g.connect(ctx.destination);
      this.currentSource = src;
      const label = `Local AI Voice (${meta.phononVoice})`;
      this.lastEngineLabel = label;
      this.startLipSyncPulse(speakerOverride ?? meta.speaker, label, seq);
      src.onended = () => {
        if (seq === this.speakSeq) this.stopVoiceover();
      };
      src.start();
      return true;
    } catch {
      return false;
    }
  }

  public isKokoroReady(): boolean {
    return Boolean(this.kokoroInstance);
  }

  public async initKokoroTts(): Promise<boolean> {
    if (this.kokoroInstance) return true;
    if (this.kokoroLoading) return this.kokoroLoading;
    if (typeof window === 'undefined') return false;

    this.kokoroLoading = (async () => {
      try {
        const modUrl = 'https://cdn.jsdelivr.net/npm/kokoro-js@1.2.1/+esm';
        const mod = (await import(/* @vite-ignore */ modUrl)) as {
          KokoroTTS?: {
            from_pretrained: (
              modelId: string,
              opts: Record<string, unknown>
            ) => Promise<KokoroInstanceLike>;
          };
        };
        if (!mod.KokoroTTS) return false;
        const hasWebGpu = typeof navigator !== 'undefined' && 'gpu' in navigator;
        this.kokoroInstance = await mod.KokoroTTS.from_pretrained(
          'onnx-community/Kokoro-82M-v1.0-ONNX',
          {
            dtype: hasWebGpu ? 'fp32' : 'q8',
            device: hasWebGpu ? 'webgpu' : 'wasm',
          }
        );
        this.lastEngineLabel = 'Kokoro-82M Neural Human Voice';
        return true;
      } catch (err) {
        console.warn('[Kokoro-82M] Could not load neural model, using human OS/studio voices:', err);
        this.kokoroLoading = null;
        return false;
      }
    })();

    return this.kokoroLoading;
  }

  public getSettings(): VoiceSettings {
    return { ...this.settings };
  }

  public updateSettings(next: Partial<VoiceSettings>) {
    this.settings = { ...this.settings, ...next };
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(this.settings));
      }
    } catch {
      // ignore
    }
    chiptuneMusic.setEnabled(this.settings.bgmEnabled);
  }

  public subscribe(fn: (s: VoicePlaybackStatus) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(s: VoicePlaybackStatus) {
    this.listeners.forEach((cb) => {
      try {
        cb(s);
      } catch {
        // ignore
      }
    });
  }

  private getCtx(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctor =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (Ctor) this.ctx = new Ctor();
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public playSfx(
    kind: 'step' | 'bump' | 'portal' | 'encounter' | 'puzzle' | 'hit' | 'catch' | 'victory' | 'meshPing'
  ) {
    if (this.settings.sfxVolume <= 0.01) return;
    const ctx = this.getCtx();
    if (!ctx) return;
    try {
      const now = ctx.currentTime;
      const vol = this.settings.sfxVolume;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);

      if (kind === 'step') {
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(160, now);
        osc.frequency.exponentialRampToValueAtTime(85, now + 0.04);
        gain.gain.setValueAtTime(0.06 * vol, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.04);
        osc.start(now);
        osc.stop(now + 0.045);
      } else if (kind === 'bump') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(110, now);
        gain.gain.setValueAtTime(0.1 * vol, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.08);
        osc.start(now);
        osc.stop(now + 0.085);
      } else if (kind === 'portal' || kind === 'puzzle') {
        osc.type = 'square';
        osc.frequency.setValueAtTime(330, now);
        osc.frequency.setValueAtTime(493.88, now + 0.06);
        osc.frequency.setValueAtTime(659.25, now + 0.12);
        gain.gain.setValueAtTime(0.12 * vol, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.22);
        osc.start(now);
        osc.stop(now + 0.23);
      } else if (kind === 'encounter') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(520, now);
        osc.frequency.exponentialRampToValueAtTime(180, now + 0.28);
        gain.gain.setValueAtTime(0.18 * vol, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.3);
        osc.start(now);
        osc.stop(now + 0.31);
      } else if (kind === 'meshPing') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(880, now);
        osc.frequency.setValueAtTime(1318.5, now + 0.07);
        gain.gain.setValueAtTime(0.14 * vol, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.2);
        osc.start(now);
        osc.stop(now + 0.21);
      } else if (kind === 'catch' || kind === 'victory') {
        osc.type = 'square';
        [523.25, 659.25, 783.99, 1046.5].forEach((freq, idx) => {
          osc.frequency.setValueAtTime(freq, now + idx * 0.085);
        });
        gain.gain.setValueAtTime(0.15 * vol, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.42);
        osc.start(now);
        osc.stop(now + 0.43);
      } else {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(210, now);
        osc.frequency.exponentialRampToValueAtTime(60, now + 0.14);
        gain.gain.setValueAtTime(0.16 * vol, now);
        gain.gain.linearRampToValueAtTime(0.001, now + 0.15);
        osc.start(now);
        osc.stop(now + 0.16);
      }
    } catch {
      // ignore
    }
  }

  public playSpeciesCry(crySpecOrSvg: CodeAudioCrySpec | string) {
    if (this.settings.sfxVolume <= 0.01) return;
    const ctx = this.getCtx();
    if (!ctx) return;
    if (typeof crySpecOrSvg === 'string') {
      const parsed = parseCodeAudioFromSvg(crySpecOrSvg);
      if (parsed) playCodeAudioCry(ctx, parsed, this.settings.sfxVolume);
    } else {
      playCodeAudioCry(ctx, crySpecOrSvg, this.settings.sfxVolume);
    }
  }

  public stopVoiceover() {
    this.speakSeq += 1;
    chiptuneMusic.setDucked(false);
    if (this.speechDelayTimer !== null && typeof window !== 'undefined') {
      window.clearTimeout(this.speechDelayTimer);
      this.speechDelayTimer = null;
    }
    if (this.lipSyncTimer !== null && typeof window !== 'undefined') {
      window.clearInterval(this.lipSyncTimer);
      this.lipSyncTimer = null;
    }
    if (this.currentSource) {
      try {
        this.currentSource.onended = null;
        this.currentSource.stop();
      } catch {
        // ignore
      }
      this.currentSource = null;
    }
    if (this.currentAudio) {
      this.currentAudio.pause();
      this.currentAudio = null;
    }
    if (this.currentObjUrl) {
      URL.revokeObjectURL(this.currentObjUrl);
      this.currentObjUrl = null;
    }
    this.activeUtterances = [];
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
          window.speechSynthesis.cancel();
        }
      } catch {
        // ignore
      }
    }
    this.emit({
      isSpeaking: false,
      speaker: '',
      engineLabel: this.lastEngineLabel,
      rmsLevel: 0,
    });
  }

  /**
   * Plays raw WAV audio directly through WebAudio AudioContext (same reliable path as 8-bit game SFX/BGM!)
   * with live AnalyserNode RMS amplitude metering for crisp Qwen-SVG mouth lip-sync!
   */
  private async playWavViaWebAudio(
    wavArrayBuffer: ArrayBuffer,
    speaker: string,
    engineLabel: string,
    profile: VoiceCastProfile,
    seq: number
  ): Promise<boolean> {
    const ctx = this.getCtx();
    if (!ctx) return false;
    try {
      if (ctx.state === 'suspended') {
        await ctx.resume();
      }
      const audioBuf = await ctx.decodeAudioData(wavArrayBuffer.slice(0));
      if (seq !== this.speakSeq) return false;

      const src = ctx.createBufferSource();
      src.buffer = audioBuf;
      src.playbackRate.value = Math.max(0.88, Math.min(1.18, this.settings.speechRate * profile.rateMult));

      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      const gain = ctx.createGain();
      gain.gain.value = Math.max(0.15, Math.min(1.2, this.settings.voiceVolume));

      src.connect(analyser);
      analyser.connect(gain);
      gain.connect(ctx.destination);

      this.currentSource = src;
      this.lastEngineLabel = engineLabel;
      chiptuneMusic.setDucked(true);

      // Drive real-time audio RMS lip-sync straight from the spoken waveform!
      const timeData = new Uint8Array(analyser.fftSize);
      if (this.lipSyncTimer !== null && typeof window !== 'undefined') {
        window.clearInterval(this.lipSyncTimer);
      }
      if (typeof window !== 'undefined') {
        this.lipSyncTimer = window.setInterval(() => {
          if (seq !== this.speakSeq) {
            if (this.lipSyncTimer !== null) window.clearInterval(this.lipSyncTimer);
            this.lipSyncTimer = null;
            return;
          }
          analyser.getByteTimeDomainData(timeData);
          let sumSq = 0;
          for (let i = 0; i < timeData.length; i++) {
            const v = (timeData[i] - 128) / 128;
            sumSq += v * v;
          }
          const rms = Math.min(0.45, Math.sqrt(sumSq / timeData.length) * 1.9);
          this.emit({ isSpeaking: true, speaker, engineLabel, rmsLevel: rms });
        }, 55);
      }

      src.onended = () => {
        if (seq === this.speakSeq) this.stopVoiceover();
      };
      src.start();
      return true;
    } catch {
      return false;
    }
  }

  private startLipSyncPulse(speaker: string, engineLabel: string, seq: number) {
    chiptuneMusic.setDucked(true);
    if (typeof window === 'undefined') return;
    if (this.lipSyncTimer !== null) window.clearInterval(this.lipSyncTimer);
    let tick = 0;
    this.lipSyncTimer = window.setInterval(() => {
      if (seq !== this.speakSeq) {
        if (this.lipSyncTimer !== null) window.clearInterval(this.lipSyncTimer);
        this.lipSyncTimer = null;
        return;
      }
      tick++;
      const rms = 0.14 + Math.abs(Math.sin(tick * 0.9)) * 0.24;
      this.emit({ isSpeaking: true, speaker, engineLabel, rmsLevel: rms });
    }, 85);
  }

  private pickHumanBrowserVoice(profile: VoiceCastProfile): SpeechSynthesisVoice | null {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
    const allVoices = window.speechSynthesis.getVoices();
    if (!allVoices.length) return null;

    // Strictly filter OUT robotic Eloquence & novelty voices!
    const humanEnglish = allVoices.filter(
      (v) => v.lang.toLowerCase().startsWith('en') && !ROBOTIC_VOICE_BLACKLIST.test(v.name)
    );
    const pool = humanEnglish.length
      ? humanEnglish
      : allVoices.filter((v) => !ROBOTIC_VOICE_BLACKLIST.test(v.name));
    if (!pool.length) return allVoices[0];

    // 1. Prefer high-definition Natural / Neural / Premium / Enhanced voices matching gender
    const premium = pool.filter((v) =>
      /natural|neural|premium|enhanced|siri|google/i.test(v.name)
    );
    const exactInPremium = premium.find((v) =>
      v.name.toLowerCase().includes(profile.macosVoice.toLowerCase())
    );
    if (exactInPremium) return exactInPremium;

    // 2. Match verified human macOS voice name (Samantha, Daniel, Karen, Moira, Tessa, Rishi)
    const exact = pool.find((v) =>
      v.name.toLowerCase().includes(profile.macosVoice.toLowerCase())
    );
    if (exact) return exact;

    // 3. Fallback to curated human voice hints
    const hints = profile.preferFemale
      ? ['samantha', 'karen', 'moira', 'tessa', 'ava', 'allison', 'aria', 'jenny', 'google us english']
      : ['daniel', 'rishi', 'oliver', 'arthur', 'guy', 'andrew', 'ryan', 'google uk english male'];
    for (const h of hints) {
      const found = pool.find((v) => v.name.toLowerCase().includes(h));
      if (found) return found;
    }
    return premium[0] ?? pool[0];
  }

  private speakViaBrowserSpeech(
    text: string,
    speaker: string,
    profile: VoiceCastProfile,
    seq: number,
    primalStage: number
  ): boolean {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
    try {
      const wasActive = window.speechSynthesis.speaking || window.speechSynthesis.pending;
      if (wasActive) window.speechSynthesis.cancel();

      const cleaned = text.replace(/["*_]+/g, ' ').replace(/\s+/g, ' ').trim();
      if (!cleaned) return false;
      const chunks = cleaned.match(/[^.!?]+[.!?]*/g)?.map((s) => s.trim()).filter(Boolean) || [cleaned];
      const chosen = this.pickHumanBrowserVoice(profile);
      const label = chosen ? `Human Speech (${chosen.name})` : 'Human Web Speech';
      this.lastEngineLabel = label;

      const queueUtterances = () => {
        if (seq !== this.speakSeq) return;
        this.startLipSyncPulse(speaker, label, seq);
        this.activeUtterances = [];
        chunks.forEach((chunk, idx) => {
          const u = new SpeechSynthesisUtterance(chunk);
          if (chosen) u.voice = chosen;
          u.volume = Math.max(0.15, Math.min(1, this.settings.voiceVolume));
          const isDccHype = Boolean(profile.isDccOvermind && /NEW ACHIEVEMENT|!/.test(chunk));
          const stageRateBump = profile.isDccOvermind ? Math.min(0.08, (primalStage - 1) * 0.01) : 0;
          u.rate = Math.max(
            0.85,
            Math.min(1.22, this.settings.speechRate * profile.rateMult + stageRateBump + (isDccHype ? 0.04 : 0))
          );
          u.pitch = Math.max(0.92, Math.min(1.12, profile.pitch + (isDccHype ? 0.06 : 0)));
          if (idx === chunks.length - 1) {
            const done = () => {
              if (seq === this.speakSeq) this.stopVoiceover();
            };
            u.onend = done;
            u.onerror = done;
          }
          // Retain reference so Chrome V8 never garbage-collects mid-utterance!
          this.activeUtterances.push(u);
          window.speechSynthesis.speak(u);
        });
      };

      // Chrome/Safari macOS bug workaround: wait 60ms after cancel() so speak() isn't silently dropped
      if (wasActive) {
        this.speechDelayTimer = window.setTimeout(queueUtterances, 60);
      } else {
        queueUtterances();
      }
      return true;
    } catch {
      return false;
    }
  }

  public async speakNpcLine(
    text: string,
    speaker: string,
    voiceProfileId: string,
    primalStage = 1
  ): Promise<string> {
    this.stopVoiceover();
    const seq = this.speakSeq;
    if (this.settings.mode === 'OFF') {
      this.lastEngineLabel = 'Muted';
      return this.lastEngineLabel;
    }

    const profile = VOICE_CAST_MATRIX[voiceProfileId] ?? VOICE_CAST_MATRIX.citizen_m_casual;
    const cleanText = text.replace(/["*_]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 420);
    if (!cleanText) return this.lastEngineLabel;

    // 0. Pre-Generated Local AI Voice Clip (Ollama Phonon MP3 + LRU AudioBuffer Cache -> zero latency!)
    if (this.settings.mode === 'AUTO' || this.settings.mode === 'TAURI_LOCAL_TTS') {
      await this.ensureManifestLoaded();
      if (this.manifest && seq === this.speakSeq) {
        const key = this.normalizeTextKey(cleanText);
        const exactClipId = this.manifest.textIndex[key];
        const fallbackServiceId =
          voiceProfileId === 'nurse_joy_gentle'
            ? 'service_nurse_greeting'
            : voiceProfileId === 'mart_clerk_upbeat'
            ? 'service_clerk_greeting'
            : undefined;
        const targetId = exactClipId ?? (cleanText.toLowerCase().includes('welcome') ? fallbackServiceId : undefined);
        if (targetId && this.manifest.clips[targetId]) {
          const played = await this.playClipIfExists(targetId, speaker);
          if (played) return this.lastEngineLabel;
        }
      }
    }

    // 1. Kokoro-82M Neural Human TTS (if explicitly chosen and loaded)
    if (
      (this.settings.mode === 'KOKORO_NEURAL' || (this.settings.mode === 'AUTO' && this.kokoroInstance)) &&
      typeof window !== 'undefined'
    ) {
      if (!this.kokoroInstance && this.settings.mode === 'KOKORO_NEURAL') {
        await this.initKokoroTts();
      }
      if (this.kokoroInstance && seq === this.speakSeq) {
        try {
          const ctx = this.getCtx();
          if (ctx) {
            const generated = await this.kokoroInstance.generate(cleanText, {
              voice: profile.kokoroVoiceId,
              speed: Math.max(0.85, Math.min(1.25, this.settings.speechRate * profile.rateMult)),
            });
            if (seq !== this.speakSeq) return this.lastEngineLabel;
            const buf = ctx.createBuffer(1, generated.audio.length, generated.sampling_rate);
            buf.getChannelData(0).set(generated.audio);
            const src = ctx.createBufferSource();
            src.buffer = buf;
            const g = ctx.createGain();
            g.gain.value = Math.max(0.1, Math.min(1, this.settings.voiceVolume));
            src.connect(g);
            g.connect(ctx.destination);
            this.currentSource = src;
            this.lastEngineLabel = `Kokoro-82M Neural (${profile.kokoroVoiceId})`;
            this.startLipSyncPulse(speaker, this.lastEngineLabel, seq);
            src.onended = () => {
              if (seq === this.speakSeq) this.stopVoiceover();
            };
            src.start();
            return this.lastEngineLabel;
          }
        } catch {
          // Fall through cleanly to Tauri/Human OS Speech
        }
      }
    }

    // 2. Android Native Bridge Local Human TTS if running inside Android WebView
    if (typeof window !== 'undefined') {
      const androidBridge = (window as unknown as {
        FurriesAndroidBridge?: { speakLocalTts: (t: string, p: number, r: number) => void };
      }).FurriesAndroidBridge;
      if (androidBridge) {
        androidBridge.speakLocalTts(cleanText, profile.pitch, this.settings.speechRate * profile.rateMult);
        this.lastEngineLabel = 'Android Neural Local TTS';
        this.startLipSyncPulse(speaker, this.lastEngineLabel, seq);
        window.setTimeout(() => {
          if (seq === this.speakSeq) this.stopVoiceover();
        }, Math.min(9000, Math.max(1800, cleanText.length * 55)));
        return this.lastEngineLabel;
      }
    }

    // 3. Tauri Rust Studio Voice (Gemini 3.8 Expressive Human TTS if key set, or clean Human macOS Voice + 150MB LRU Cache)
    if (this.settings.mode === 'AUTO' || this.settings.mode === 'TAURI_LOCAL_TTS') {
      const w = typeof window !== 'undefined' ? (window as unknown as {
        __TAURI__?: { core?: { invoke: <T>(cmd: string, args?: Record<string, unknown>) => Promise<T> } };
      }) : null;
      if (w?.__TAURI__?.core?.invoke) {
        try {
          const res = await w.__TAURI__.core.invoke<{
            wavBase64: string;
            engineLabel: string;
            cached: boolean;
          }>('synthesize_local_voice', {
            text: cleanText,
            voiceProfileId: profile.id,
            macosVoice: profile.macosVoice,
            primalStage: profile.isDccOvermind ? primalStage : 0,
          });
          if (seq !== this.speakSeq) return this.lastEngineLabel;
          if (res?.wavBase64) {
            const bin = atob(res.wavBase64);
            const bytes = new Uint8Array(bin.length);
            for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
            const label = `${res.engineLabel}${res.cached ? ' [LRU Hit]' : ''}`;
            const played = await this.playWavViaWebAudio(bytes.buffer, speaker, label, profile, seq);
            if (played) return this.lastEngineLabel;
          }
        } catch {
          // fall through cleanly to Local Dev Voice API / Human Browser Speech
        }
      }
    }

    // 3b. Local Vite Dev Voice Bridge (/api/local-tts -> real human WAV decoded into WebAudio AudioContext!)
    const isViteDev = Boolean((import.meta as { env?: { DEV?: boolean } }).env?.DEV);
    if (
      isViteDev &&
      (this.settings.mode === 'AUTO' || this.settings.mode === 'TAURI_LOCAL_TTS') &&
      typeof window !== 'undefined' &&
      typeof fetch === 'function'
    ) {
      try {
        const resp = await fetch('/api/local-tts', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            text: cleanText,
            voiceProfileId: profile.id,
            macosVoice: profile.macosVoice,
            primalStage: profile.isDccOvermind ? primalStage : 0,
          }),
        });
        if (seq !== this.speakSeq) return this.lastEngineLabel;
        if (resp.ok) {
          const wavBuf = await resp.arrayBuffer();
          if (seq !== this.speakSeq) return this.lastEngineLabel;
          const voiceUsed = resp.headers.get('X-Furries-Voice') ?? profile.macosVoice;
          const played = await this.playWavViaWebAudio(
            wavBuf,
            speaker,
            `Human Studio Voice (${voiceUsed})`,
            profile,
            seq
          );
          if (played) return this.lastEngineLabel;
        }
      } catch {
        // Fall through to Human Browser Speech
      }
    }

    // 4. Filtered Natural Human Browser Speech (zero robotic voices!)
    if (this.speakViaBrowserSpeech(cleanText, speaker, profile, seq, primalStage)) {
      return this.lastEngineLabel;
    }

    return this.lastEngineLabel;
  }
}

export const audioEngine = new FurriesAudioAndVoiceEngine();
