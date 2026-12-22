import React, { useEffect, useRef, useState } from 'react';
import { audioEngine } from '../audio/voiceAndChipEngine';
import { SPECIES_BY_ID } from '../data/species';
import {
  applyQwenSvgLipSync,
  setQwenSvgAngle,
  setQwenSvgAnimState,
  setQwenSvgWireframe,
  type QwenSvgAngle,
  type QwenSvgAnimState,
} from '../engine/qwenSvgRuntime';

const svgMarkupCache = new Map<string, string>();

interface QwenSvgViewProps {
  speciesId?: number;
  portraitId?: string;
  actorId?: string;
  itemId?: string;
  locationId?: string;
  angle?: QwenSvgAngle;
  wireframe?: boolean;
  animState?: QwenSvgAnimState;
  lipSyncRms?: number;
  flipX?: boolean;
  className?: string;
  playCryOnClick?: boolean;
}

export const QwenSvgView: React.FC<QwenSvgViewProps> = ({
  speciesId,
  portraitId,
  actorId,
  itemId,
  locationId,
  angle = 'front',
  wireframe = false,
  animState = 'idle',
  lipSyncRms = 0,
  flipX = false,
  className = 'w-28 h-28',
  playCryOnClick = false,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [markup, setMarkup] = useState<string>('');

  const rawBase = import.meta.env.BASE_URL || './';
  const assetBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const assetUrl = speciesId
    ? `${assetBase}assets/svg/furries/${SPECIES_BY_ID[speciesId]?.slug ?? '004_cinderpup'}.svg`
    : actorId
    ? `${assetBase}assets/svg/actors/${actorId}.svg`
    : itemId
    ? `${assetBase}assets/svg/items/${itemId}.svg`
    : locationId
    ? `${assetBase}assets/svg/locations/${locationId}.svg`
    : `${assetBase}assets/svg/portraits/${portraitId ?? 'primal_overmind'}.svg`;

  useEffect(() => {
    let active = true;
    const cached = svgMarkupCache.get(assetUrl);
    if (cached) {
      setMarkup(cached);
      return;
    }
    fetch(assetUrl)
      .then((r) => (r.ok ? r.text() : ''))
      .then((txt) => {
        if (!active || !txt) return;
        svgMarkupCache.set(assetUrl, txt);
        setMarkup(txt);
      })
      .catch(() => {
        if (active) setMarkup('');
      });
    return () => {
      active = false;
    };
  }, [assetUrl]);

  useEffect(() => {
    const svg = containerRef.current?.querySelector('svg') ?? null;
    if (!svg) return;
    setQwenSvgAnimState(svg, animState);
    setQwenSvgAngle(svg, angle);
    setQwenSvgWireframe(svg, wireframe);
  }, [animState, angle, wireframe, markup]);

  useEffect(() => {
    const svg = containerRef.current?.querySelector('svg') ?? null;
    applyQwenSvgLipSync(svg, lipSyncRms);
  }, [lipSyncRms, markup]);

  const handleClick = () => {
    if (!playCryOnClick) return;
    if (markup && speciesId) {
      audioEngine.playSpeciesCry(markup);
    } else if (speciesId && SPECIES_BY_ID[speciesId]) {
      audioEngine.playSpeciesCry(SPECIES_BY_ID[speciesId].crySpec);
    }
  };

  return (
    <div
      ref={containerRef}
      onClick={playCryOnClick ? handleClick : undefined}
      title={playCryOnClick ? 'Tap to play Qwen-SVG CodeAudio 8-bit cry' : undefined}
      className={`${className} inline-flex items-center justify-center select-none transition-transform [&>svg]:w-full [&>svg]:h-full ${
        playCryOnClick ? 'cursor-pointer' : ''
      } ${flipX ? '-scale-x-100' : ''}`}
      dangerouslySetInnerHTML={{
        __html:
          markup ||
          `<svg viewBox="0 0 128 128"><rect width="128" height="128" rx="12" fill="#0f172a"/><text x="64" y="68" text-anchor="middle" fill="#38bdf8" font-family="monospace" font-size="11">SVG</text></svg>`,
      }}
    />
  );
};
