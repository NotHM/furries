import type { BattleState } from '../types/core';

/**
 * 4-Channel NES / Game Boy 8-Bit Chiptune Music Sequencer
 *
 * Synthesizes catchy, multi-genre 8-bit music in real time via WebAudio:
 *  - Channel 1: Pulse 1 Lead Melody (filtered square wave with retro vibrato/envelope)
 *  - Channel 2: Pulse 2 Harmony / Arpeggio Counter-melody
 *  - Channel 3: Triangle Bassline (808 sub-drop / octave synth / slap funk)
 *  - Channel 4: Noise + Pitch-Drop Drums (Kick, Snare/Clap, Crispy Hi-Hat)
 *
 * Includes 6 distinct popular-style battle genres + SF Bay Overworld theme,
 * automatic tier selection, live Jukebox genre switching, and smooth -15dB
 * ducking whenever human-like local TTS voices speak.
 */

export type BattleMusicGenreId =
  | 'synthwave_drive'
  | 'eurobeat_drift'
  | 'funk_disco'
  | 'metal_shred'
  | 'hiphop_hyphy'
  | 'epic_boss_orchestra';

export type MusicTrackId = 'bay_overworld' | BattleMusicGenreId;

export interface ChiptuneTrackMeta {
  id: MusicTrackId;
  title: string;
  genreLabel: string;
  vibeNote: string;
  bpm: number;
  isBattleTrack: boolean;
}

interface TrackPattern extends ChiptuneTrackMeta {
  /** MIDI note numbers (0 = rest) across 32 sixteenth-note steps (2 bars) */
  lead: number[];
  harmony: number[];
  bass: number[];
  /** K = kick, S = snare, H = hat, B = kick+hat, X = snare+hat, . = rest */
  drums: string;
  leadWave: OscillatorType;
  harmonyWave: OscillatorType;
}

function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

export const CHIPTUNE_TRACKS: Record<MusicTrackId, TrackPattern> = {
  bay_overworld: {
    id: 'bay_overworld',
    title: 'Fog & Redwood Breeze',
    genreLabel: '8-Bit Adventure',
    vibeNote: 'Upbeat SF Bay exploration chiptune',
    bpm: 118,
    isBattleTrack: false,
    leadWave: 'square',
    harmonyWave: 'triangle',
    lead: [
      72, 0, 76, 0, 79, 0, 76, 79, 81, 0, 79, 0, 76, 0, 72, 0,
      74, 0, 77, 0, 81, 0, 79, 77, 76, 0, 74, 0, 72, 0, 0, 0,
    ],
    harmony: [
      64, 67, 64, 67, 64, 67, 64, 67, 65, 69, 65, 69, 64, 67, 64, 67,
      62, 65, 62, 65, 67, 71, 67, 71, 64, 67, 64, 67, 60, 64, 67, 0,
    ],
    bass: [
      48, 0, 55, 0, 48, 0, 55, 0, 53, 0, 60, 0, 48, 0, 55, 0,
      50, 0, 57, 0, 55, 0, 62, 0, 48, 0, 55, 0, 48, 0, 55, 0,
    ],
    drums: 'K.H.S.H.K.H.S.H.K.H.S.H.K.H.S.HH',
  },

  synthwave_drive: {
    id: 'synthwave_drive',
    title: 'Neon Bay Synthwave',
    genreLabel: '80s Synthwave',
    vibeNote: 'Driving retro-pop hook & pulsing octave bass (inspired by 80s synth anthems)',
    bpm: 166,
    isBattleTrack: true,
    leadWave: 'square',
    harmonyWave: 'sawtooth',
    // Catchy F# minor / A major 80s synthwave anthem hook!
    lead: [
      78, 0, 78, 0, 81, 0, 78, 0, 76, 0, 73, 0, 76, 0, 0, 0,
      74, 0, 74, 0, 78, 0, 76, 0, 73, 0, 71, 0, 73, 0, 76, 0,
    ],
    harmony: [
      66, 69, 73, 69, 66, 69, 73, 69, 64, 68, 71, 68, 64, 68, 71, 68,
      62, 66, 69, 66, 62, 66, 69, 66, 61, 64, 68, 64, 61, 64, 68, 71,
    ],
    bass: [
      42, 54, 42, 54, 42, 54, 42, 54, 40, 52, 40, 52, 40, 52, 40, 52,
      38, 50, 38, 50, 38, 50, 38, 50, 45, 57, 45, 57, 40, 52, 40, 52,
    ],
    drums: 'B.H.X.H.B.H.X.H.B.H.X.H.B.H.X.HH',
  },

  eurobeat_drift: {
    id: 'eurobeat_drift',
    title: 'Golden Gate Eurobeat',
    genreLabel: 'Arcade Eurobeat',
    vibeNote: 'High-speed drift brass stabs & frantic neon arpeggios',
    bpm: 156,
    isBattleTrack: true,
    leadWave: 'sawtooth',
    harmonyWave: 'square',
    // High-energy C minor Eurobeat synth brass riff!
    lead: [
      79, 79, 0, 82, 0, 84, 0, 82, 79, 0, 77, 79, 0, 75, 74, 72,
      79, 79, 0, 82, 0, 86, 0, 84, 82, 0, 79, 82, 84, 0, 86, 0,
    ],
    harmony: [
      60, 63, 67, 72, 60, 63, 67, 72, 58, 62, 65, 70, 58, 62, 65, 70,
      56, 60, 63, 68, 56, 60, 63, 68, 55, 59, 62, 67, 55, 59, 62, 67,
    ],
    bass: [
      36, 48, 36, 48, 36, 48, 36, 48, 46, 58, 46, 58, 46, 58, 46, 58,
      44, 56, 44, 56, 44, 56, 44, 56, 43, 55, 43, 55, 43, 55, 46, 55,
    ],
    drums: 'BHBHXHBHBHBHXHBHBHBHXHBHBHBHXXHH',
  },

  funk_disco: {
    id: 'funk_disco',
    title: 'Embarcadero 8-Bit Funk',
    genreLabel: 'Funk / Disco',
    vibeNote: 'Groovy syncopated slap bass & catchy disco-pop chords',
    bpm: 120,
    isBattleTrack: true,
    leadWave: 'square',
    harmonyWave: 'square',
    // Bouncy E minor7 / A9 disco-funk jam!
    lead: [
      76, 0, 79, 81, 0, 79, 76, 0, 74, 76, 0, 71, 0, 74, 76, 0,
      81, 0, 79, 76, 0, 74, 71, 0, 74, 0, 76, 0, 79, 81, 79, 0,
    ],
    harmony: [
      0, 0, 67, 0, 0, 67, 0, 64, 0, 0, 66, 0, 0, 66, 0, 62,
      0, 0, 69, 0, 0, 69, 0, 64, 0, 67, 0, 67, 0, 71, 0, 0,
    ],
    bass: [
      40, 0, 40, 52, 0, 43, 45, 47, 45, 0, 45, 57, 0, 47, 45, 43,
      40, 0, 40, 52, 0, 43, 45, 47, 47, 0, 50, 0, 52, 0, 47, 43,
    ],
    drums: 'B.H.X.H.B.HBX.H.B.H.X.H.B.HBX.HH',
  },

  metal_shred: {
    id: 'metal_shred',
    title: 'Alcatraz Power Metal',
    genreLabel: 'Power Metal',
    vibeNote: 'Neoclassical E harmonic-minor shredding & double-kick assault',
    bpm: 164,
    isBattleTrack: true,
    leadWave: 'sawtooth',
    harmonyWave: 'square',
    // Fast neoclassical harmonic-minor shred!
    lead: [
      76, 79, 83, 79, 76, 79, 83, 84, 83, 79, 78, 76, 75, 76, 78, 79,
      81, 84, 88, 84, 81, 84, 83, 79, 78, 76, 75, 71, 75, 78, 83, 0,
    ],
    harmony: [
      64, 67, 71, 67, 64, 67, 71, 72, 71, 67, 66, 64, 63, 64, 66, 67,
      69, 72, 76, 72, 69, 72, 71, 67, 66, 64, 63, 59, 63, 66, 71, 0,
    ],
    bass: [
      40, 40, 40, 40, 40, 40, 43, 45, 47, 47, 47, 47, 39, 39, 42, 47,
      45, 45, 45, 45, 48, 48, 47, 43, 42, 42, 39, 39, 47, 47, 47, 40,
    ],
    drums: 'KKHKKSHKKKHKKSHKKKHKKSHKKKHKXXKK',
  },

  hiphop_hyphy: {
    id: 'hiphop_hyphy',
    title: 'Oakland Bay Hyphy',
    genreLabel: 'Bay Area Hyphy',
    vibeNote: 'Booming 808 triangle drops, crisp claps & hypnotic West Coast synth',
    bpm: 104,
    isBattleTrack: true,
    leadWave: 'square',
    harmonyWave: 'triangle',
    // West Coast / Oakland hyphy bounce in D minor!
    lead: [
      74, 0, 0, 74, 77, 0, 81, 0, 79, 0, 77, 0, 74, 0, 72, 0,
      74, 0, 0, 74, 82, 0, 81, 0, 79, 0, 77, 79, 77, 0, 74, 0,
    ],
    harmony: [
      62, 0, 65, 0, 0, 0, 69, 0, 0, 67, 0, 65, 0, 0, 60, 0,
      62, 0, 65, 0, 0, 0, 70, 0, 0, 69, 0, 67, 65, 0, 62, 0,
    ],
    bass: [
      38, 0, 0, 38, 0, 0, 38, 0, 41, 0, 0, 43, 0, 0, 36, 0,
      38, 0, 0, 38, 0, 0, 46, 0, 45, 0, 0, 43, 0, 41, 38, 0,
    ],
    drums: 'B.HHX.H.B.BBX.HHB.HHX.H.B.HBXHHH',
  },

  epic_boss_orchestra: {
    id: 'epic_boss_orchestra',
    title: 'Mt. Tam Primal Boss',
    genreLabel: 'Epic Boss Anthem',
    vibeNote: 'Baroque-rock harpsichord arps & dramatic champion final-boss theme',
    bpm: 148,
    isBattleTrack: true,
    leadWave: 'square',
    harmonyWave: 'sawtooth',
    // Dramatic D minor / A7 boss duel!
    lead: [
      74, 0, 77, 81, 86, 0, 85, 86, 88, 0, 86, 84, 82, 0, 81, 0,
      79, 0, 81, 82, 81, 0, 79, 77, 76, 0, 77, 79, 81, 0, 85, 0,
    ],
    harmony: [
      62, 65, 69, 74, 62, 65, 69, 74, 60, 64, 67, 72, 58, 62, 65, 70,
      55, 58, 62, 67, 57, 61, 64, 69, 57, 61, 64, 69, 61, 64, 69, 73,
    ],
    bass: [
      38, 50, 38, 50, 38, 50, 38, 50, 36, 48, 36, 48, 34, 46, 34, 46,
      43, 55, 43, 55, 45, 57, 45, 57, 45, 57, 45, 57, 45, 43, 41, 40,
    ],
    drums: 'B.HKX.H.B.KKX.H.B.HKX.H.B.KKX.XX',
  },
};

export const BATTLE_GENRE_LIST: ChiptuneTrackMeta[] = (
  Object.values(CHIPTUNE_TRACKS) as ChiptuneTrackMeta[]
).filter((t) => t.isBattleTrack);

export function selectBattleGenreForKind(kind: BattleState['kind']): BattleMusicGenreId {
  switch (kind) {
    case 'GAUNTLET':
    case 'LEGENDARY':
      return 'epic_boss_orchestra';
    case 'GYM':
      return 'metal_shred';
    case 'X_TEAM':
      return 'eurobeat_drift';
    case 'STORY':
      return 'eurobeat_drift';
    case 'TRAINER':
      return Math.random() < 0.5 ? 'hiphop_hyphy' : 'eurobeat_drift';
    case 'WILD':
    default:
      return Math.random() < 0.5 ? 'synthwave_drive' : 'funk_disco';
  }
}

class ChiptuneMusicSequencer {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private timerId: number | null = null;
  private currentTrack: MusicTrackId = 'bay_overworld';
  private preferredBattleGenre: BattleMusicGenreId | 'AUTO' = 'AUTO';
  private stepIndex = 0;
  private enabled = true;
  private ducked = false;
  private volume = 0.28;
  private noiseBuffer: AudioBuffer | null = null;
  private listeners = new Set<(track: MusicTrackId) => void>();

  public subscribe(fn: (track: MusicTrackId) => void): () => void {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  private emit(): void {
    this.listeners.forEach((fn) => fn(this.currentTrack));
  }

  public getCurrentTrack(): ChiptuneTrackMeta {
    return CHIPTUNE_TRACKS[this.currentTrack];
  }

  public getPreferredBattleGenre(): BattleMusicGenreId | 'AUTO' {
    return this.preferredBattleGenre;
  }

  public setPreferredBattleGenre(genre: BattleMusicGenreId | 'AUTO'): void {
    this.preferredBattleGenre = genre;
    if (genre !== 'AUTO' && CHIPTUNE_TRACKS[this.currentTrack].isBattleTrack) {
      this.playTrack(genre);
    }
  }

  public setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.stop();
    } else {
      this.playTrack(this.currentTrack);
    }
  }

  public setDucked(ducked: boolean): void {
    this.ducked = ducked;
    if (this.masterGain && this.ctx) {
      const target = ducked ? this.volume * 0.18 : this.volume;
      this.masterGain.gain.setTargetAtTime(target, this.ctx.currentTime, 0.08);
    }
  }

  public startBattleMusic(kind: BattleState['kind']): BattleMusicGenreId {
    const chosen =
      this.preferredBattleGenre === 'AUTO'
        ? selectBattleGenreForKind(kind)
        : this.preferredBattleGenre;
    this.playTrack(chosen);
    return chosen;
  }

  public startOverworldMusic(): void {
    this.playTrack('bay_overworld');
  }

  public playTrack(trackId: MusicTrackId): void {
    const changed = this.currentTrack !== trackId;
    this.currentTrack = trackId;
    if (changed) this.stepIndex = 0;
    this.emit();

    if (!this.enabled || typeof window === 'undefined') return;
    this.ensureContext();
    this.restartTimer();
  }

  public stop(): void {
    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      this.ctx = new Ctx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.ducked ? this.volume * 0.18 : this.volume;

      // Retro NES warmth lowpass filter so square/sawtooth sound musical, never piercing
      const warmthFilter = this.ctx.createBiquadFilter();
      warmthFilter.type = 'lowpass';
      warmthFilter.frequency.value = 3900;
      this.masterGain.connect(warmthFilter);
      warmthFilter.connect(this.ctx.destination);

      // Prebuild short white-noise buffer for 8-bit snare & hi-hat
      const len = Math.floor(this.ctx.sampleRate * 0.18);
      this.noiseBuffer = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = this.noiseBuffer.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private restartTimer(): void {
    this.stop();
    const track = CHIPTUNE_TRACKS[this.currentTrack];
    const stepMs = Math.max(70, Math.round((60 / track.bpm / 4) * 1000));
    this.timerId = window.setInterval(() => {
      this.tickStep();
    }, stepMs);
  }

  private tickStep(): void {
    if (!this.enabled || !this.ctx || !this.masterGain || this.ctx.state !== 'running') return;
    const track = CHIPTUNE_TRACKS[this.currentTrack];
    const i = this.stepIndex % 32;
    this.stepIndex = (this.stepIndex + 1) % 32;
    const now = this.ctx.currentTime;
    const stepSec = 60 / track.bpm / 4;

    // Channel 1: Pulse 1 Lead
    const leadNote = track.lead[i];
    if (leadNote > 0) {
      this.playTone(midiToHz(leadNote), track.leadWave, now, stepSec * 1.45, 0.24);
    }

    // Channel 2: Pulse 2 Harmony / Arpeggio
    const harmNote = track.harmony[i];
    if (harmNote > 0) {
      this.playTone(midiToHz(harmNote), track.harmonyWave, now, stepSec * 0.88, 0.11);
    }

    // Channel 3: Triangle Bassline
    const bassNote = track.bass[i];
    if (bassNote > 0) {
      this.playTone(midiToHz(bassNote), 'triangle', now, stepSec * 1.2, 0.34);
    }

    // Channel 4: 8-bit Percussion
    const d = track.drums[i] ?? '.';
    if (d === 'K' || d === 'B') this.playKick(now);
    if (d === 'S' || d === 'X') this.playSnare(now);
    if (d === 'H' || d === 'B' || d === 'X') this.playHat(now);
  }

  private playTone(
    freq: number,
    type: OscillatorType,
    startTime: number,
    duration: number,
    gainVal: number
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);
    g.gain.setValueAtTime(0.001, startTime);
    g.gain.linearRampToValueAtTime(gainVal, startTime + 0.01);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.015);
  }

  private playKick(startTime: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(145, startTime);
    osc.frequency.exponentialRampToValueAtTime(38, startTime + 0.095);
    g.gain.setValueAtTime(0.42, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.11);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.12);
  }

  private playSnare(startTime: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 1850;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.24, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.095);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(startTime);
    src.stop(startTime + 0.1);
  }

  private playHat(startTime: number): void {
    if (!this.ctx || !this.masterGain || !this.noiseBuffer) return;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6500;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.09, startTime);
    g.gain.exponentialRampToValueAtTime(0.001, startTime + 0.035);
    src.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    src.start(startTime);
    src.stop(startTime + 0.04);
  }
}

export const chiptuneMusic = new ChiptuneMusicSequencer();
