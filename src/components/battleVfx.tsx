import React from 'react';
import type { BattleVfxKind, ElementalType } from '../types/core';

interface BattleVfxLayerProps {
  vfxKind?: BattleVfxKind;
  moveType?: ElementalType;
  targetSide?: 'PLAYER' | 'ENEMY';
  vfxKey: string;
}

const ELEMENT_HEX: Record<ElementalType, [string, string]> = {
  Primal: ['#c94a29', '#f5efe0'],
  Ember: ['#c94a29', '#f5c542'],
  Tide: ['#1d6f8a', '#9ee0f5'],
  Flora: ['#2c6e49', '#9de09a'],
  Volt: ['#d49a2a', '#fff59e'],
  Frost: ['#5da9c4', '#eefbff'],
  Brawn: ['#9c4221', '#f5d2b0'],
  Toxin: ['#6a4c7a', '#c9a6de'],
  Terra: ['#8c5e3a', '#e3c099'],
  Gale: ['#5a8fa1', '#eef7fa'],
  Mind: ['#8c3b4a', '#f2b8c6'],
  Swarm: ['#6b8e3e', '#d8f09c'],
  Crag: ['#75685c', '#d9cfc5'],
  Shade: ['#3b3842', '#9d8fb8'],
  Apex: ['#d49a2a', '#fbf7ec'],
};

/**
 * Pure SVG Elemental Move VFX Overlay for Sequenced Battles.
 * Renders crisp, readable claw slashes, traveling projectiles, sweeping beams,
 * tide/sound waves, buff/debuff arrows, and vibe hearts without external assets.
 */
export const BattleVfxLayer: React.FC<BattleVfxLayerProps> = ({
  vfxKind,
  moveType = 'Primal',
  targetSide = 'ENEMY',
  vfxKey,
}) => {
  if (!vfxKind) return null;
  const [primary, secondary] = ELEMENT_HEX[moveType] ?? ELEMENT_HEX.Primal;
  const isToEnemy = targetSide === 'ENEMY';
  const tx = isToEnemy ? 450 : 165;
  const ty = isToEnemy ? 128 : 265;
  const sx = isToEnemy ? 190 : 445;
  const sy = isToEnemy ? 255 : 132;

  return (
    <svg
      key={vfxKey}
      viewBox="0 0 640 400"
      className="absolute inset-0 w-full h-full pointer-events-none z-20"
      aria-hidden="true"
    >
      {vfxKind === 'SLASH' && (
        <g transform={`translate(${tx} ${ty})`} className="vfx-slash">
          <path d="M-48,-40 L48,44" stroke={primary} strokeWidth="9" strokeLinecap="round" />
          <path d="M-32,-50 L60,30" stroke={secondary} strokeWidth="6" strokeLinecap="round" />
          <path d="M-56,-22 L30,52" stroke={primary} strokeWidth="6" strokeLinecap="round" />
          <circle cx="0" cy="0" r="14" fill="#fbf7ec" opacity="0.85" />
        </g>
      )}

      {vfxKind === 'BURST' && (
        <g transform={`translate(${tx} ${ty})`} className="vfx-burst">
          <polygon
            points="0,-64 16,-18 64,-16 24,14 38,60 0,32 -38,60 -24,14 -64,-16 -16,-18"
            fill={secondary}
            stroke={primary}
            strokeWidth="5"
          />
          <circle cx="0" cy="0" r="22" fill={primary} opacity="0.7" />
        </g>
      )}

      {vfxKind === 'PROJECTILE' && (
        <g>
          <g className={isToEnemy ? 'vfx-proj-p2e' : 'vfx-proj-e2p'}>
            <circle cx={sx} cy={sy} r="20" fill={primary} opacity="0.92" stroke="#1d211f" strokeWidth="3" />
            <circle cx={sx} cy={sy} r="10" fill={secondary} />
            <circle cx={sx - (isToEnemy ? 20 : -20)} cy={sy + (isToEnemy ? 12 : -12)} r="10" fill={primary} opacity="0.45" />
          </g>
        </g>
      )}

      {vfxKind === 'BEAM' && (
        <g className="vfx-beam">
          <line x1={sx} y1={sy} x2={tx} y2={ty} stroke={primary} strokeWidth="30" strokeLinecap="round" opacity="0.88" />
          <line x1={sx} y1={sy} x2={tx} y2={ty} stroke={secondary} strokeWidth="14" strokeLinecap="round" />
          <circle cx={tx} cy={ty} r="36" fill={secondary} opacity="0.8" />
        </g>
      )}

      {vfxKind === 'WAVE' && (
        <g transform={`translate(${tx} ${ty})`} className="vfx-ring">
          <circle cx="0" cy="0" r="24" fill="none" stroke={primary} strokeWidth="8" />
          <circle cx="0" cy="0" r="46" fill="none" stroke={secondary} strokeWidth="5" opacity="0.85" />
          <circle cx="0" cy="0" r="68" fill="none" stroke={primary} strokeWidth="3" opacity="0.6" />
        </g>
      )}

      {(vfxKind === 'BUFF' || vfxKind === 'DEBUFF') && (
        <g transform={`translate(${tx} ${ty})`} className={vfxKind === 'BUFF' ? 'vfx-buff' : 'vfx-debuff'}>
          {[-34, 0, 34].map((ox) => (
            <path
              key={ox}
              d={
                vfxKind === 'BUFF'
                  ? `M${ox},24 L${ox},-20 M${ox - 10},-8 L${ox},-22 L${ox + 10},-8`
                  : `M${ox},-24 L${ox},20 M${ox - 10},8 L${ox},22 L${ox + 10},8`
              }
              fill="none"
              stroke={vfxKind === 'BUFF' ? '#d49a2a' : '#1d6f8a'}
              strokeWidth="6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          ))}
        </g>
      )}

      {vfxKind === 'VIBE_HEART' && (
        <g transform={`translate(${tx} ${ty - 20})`} className="vfx-burst">
          <path
            d="M0,18 C-30,-4 -42,-36 -18,-44 C-6,-48 0,-34 0,-28 C0,-34 6,-48 18,-44 C42,-36 30,-4 0,18 Z"
            fill="#c94a29"
            stroke="#fbf7ec"
            strokeWidth="4"
          />
          <circle cx="-38" cy="-16" r="6" fill="#d49a2a" />
          <circle cx="38" cy="-12" r="5" fill="#d49a2a" />
        </g>
      )}

      {vfxKind === 'STATUS_ICON' && (
        <g transform={`translate(${tx} ${ty})`} className="vfx-ring">
          <circle cx="0" cy="0" r="36" fill="none" stroke={primary} strokeWidth="6" strokeDasharray="10 8" />
        </g>
      )}
    </svg>
  );
};
