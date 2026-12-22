import type { CodeAudioCrySpec } from '../types/core';

/**
 * Qwen-SVG Runtime Engine
 *
 * Parses standard Qwen-SVG `<metadata><codeaudio>` descriptors directly from
 * `.svg` markup to synthesize 151 deterministic 8-bit creature cries in WebAudio,
 * drives semantic `<g id="part-mouth">` transforms during live local TTS speech,
 * and controls 4-angle viewing (`front|back|left|right`), articulated limb
 * animation states (`idle|walk|attack|hit|faint|capture`), and skeletal
 * wireframe inspection (`data-wireframe="true"`).
 */

export type QwenSvgAngle = 'front' | 'back' | 'left' | 'right';
export type QwenSvgAnimState = 'idle' | 'walk' | 'attack' | 'hit' | 'faint' | 'vibed' | 'capture';

export interface ParsedCodeAudio {
  sampleRate: number;
  durationMs: number;
  freqs: number[];
  gains: number[];
  sweep: number;
  noiseLow: number;
  noiseHigh: number;
  noiseEnergy: number;
}

export function parseCodeAudioFromSvg(svgMarkup: string): ParsedCodeAudio | null {
  const cosMatch = svgMarkup.match(
    /<cosine\s+freq="([^"]+)"\s+gain="([^"]+)"\s+sweep="([^"]+)"/i
  );
  if (!cosMatch) return null;

  const durMatch = svgMarkup.match(/duration-ms="(\d+)"/i);
  const bandMatch = svgMarkup.match(
    /<band\s+low="([^"]+)"\s+high="([^"]+)"\s+energy="([^"]+)"/i
  );

  const freqs = cosMatch[1].split(',').map((v) => Number(v) || 300);
  const gains = cosMatch[2].split(',').map((v) => Number(v) || 0.3);
  const sweep = Number(cosMatch[3]) || 1.0;

  return {
    sampleRate: 24000,
    durationMs: durMatch ? Number(durMatch[1]) : 360,
    freqs,
    gains,
    sweep,
    noiseLow: bandMatch ? Number(bandMatch[1]) : 900,
    noiseHigh: bandMatch ? Number(bandMatch[2]) : 2200,
    noiseEnergy: bandMatch ? Number(bandMatch[3]) : 0.12,
  };
}

export function playCodeAudioCry(
  ctx: AudioContext,
  spec: ParsedCodeAudio | CodeAudioCrySpec,
  volume = 0.55
): void {
  try {
    const now = ctx.currentTime;
    const durSec = Math.max(0.14, Math.min(0.9, spec.durationMs / 1000));
    const freqs = 'freqs' in spec ? spec.freqs : spec.harmonics;
    const gains = spec.gains;
    const vol = Math.max(0.05, Math.min(1, volume));

    const master = ctx.createGain();
    master.gain.setValueAtTime(0.001, now);
    master.gain.linearRampToValueAtTime(0.26 * vol, now + 0.025);
    master.gain.exponentialRampToValueAtTime(0.002, now + durSec);
    master.connect(ctx.destination);

    // Synthesize C-DCT / quantized cosine harmonic partials
    freqs.forEach((f, idx) => {
      const osc = ctx.createOscillator();
      const partialGain = ctx.createGain();
      osc.type = idx === 0 ? 'square' : idx === 1 ? 'triangle' : 'sawtooth';
      osc.frequency.setValueAtTime(Math.max(60, f), now);
      osc.frequency.exponentialRampToValueAtTime(
        Math.max(60, f * Math.max(0.45, Math.min(2.2, spec.sweep))),
        now + durSec * 0.85
      );
      partialGain.gain.value = (gains[idx] ?? 0.25) * 0.5;
      osc.connect(partialGain);
      partialGain.connect(master);
      osc.start(now);
      osc.stop(now + durSec + 0.02);
    });

    // Synthesize <band> filtered noise energy burst for furry vocal rasp/chirp
    if (spec.noiseEnergy > 0.01) {
      const sampleCount = Math.floor(ctx.sampleRate * durSec);
      const noiseBuf = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < sampleCount; i++) {
        data[i] = (Math.random() * 2 - 1) * spec.noiseEnergy;
      }
      const noiseSrc = ctx.createBufferSource();
      noiseSrc.buffer = noiseBuf;
      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = (spec.noiseLow + spec.noiseHigh) / 2;
      bandpass.Q.value = 1.6;
      noiseSrc.connect(bandpass);
      bandpass.connect(master);
      noiseSrc.start(now);
      noiseSrc.stop(now + durSec);
    }
  } catch {
    // Ignore autoplay restriction before first gesture
  }
}

/**
 * Applies subtle live mouth-open lip-sync scale transform onto an inline Qwen-SVG DOM root.
 */
export function applyQwenSvgLipSync(svgEl: SVGElement | null, rmsLevel: number): void {
  if (!svgEl) return;
  const mouths = svgEl.querySelectorAll('#part-mouth');
  mouths.forEach((mouth) => {
    const scaleY = (1 + Math.min(0.45, rmsLevel * 1.6)).toFixed(2);
    mouth.setAttribute('transform', `translate(64 50) scale(1 ${scaleY}) translate(-64 -50)`);
  });
}

export function setQwenSvgAnimState(
  svgEl: SVGElement | null,
  state: QwenSvgAnimState
): void {
  if (!svgEl) return;
  svgEl.setAttribute('data-state', state);
}

export function setQwenSvgAngle(
  svgEl: SVGElement | null,
  angle: QwenSvgAngle
): void {
  if (!svgEl) return;
  svgEl.setAttribute('data-angle', angle);
}

export function setQwenSvgWireframe(
  svgEl: SVGElement | null,
  enabled: boolean
): void {
  if (!svgEl) return;
  svgEl.setAttribute('data-wireframe', enabled ? 'true' : 'false');
}
