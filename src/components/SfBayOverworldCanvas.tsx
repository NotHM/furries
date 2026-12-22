import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DoorOpen, Sparkles } from 'lucide-react';
import { getNpcsInZone, getTrainersInZone } from '../data/entities';
import { buildInteriorLayout, type InteriorLayout, type InteriorTile } from '../data/interiors';
import { ZONE_BY_ID } from '../data/sfWorld';
import type { QwenSvgAngle } from '../engine/qwenSvgRuntime';
import { getRoamingWildFurriesInZone, type RoamingWildFurry } from '../engine/worldEngine';
import type { Direction, GameState, TileKind } from '../types/core';
import { QwenSvgView } from './QwenSvgView';

interface SfBayOverworldCanvasProps {
  state: GameState;
  wireframe?: boolean;
  hasActiveConvergenceEvent: boolean;
  tapTarget?: { x: number; y: number } | null;
  onStepDirection: (dx: number, dy: number) => void;
  onTapTile: (x: number, y: number) => void;
  onSelectNpc: (npcId: string) => void;
  onEncounterWild?: (wild: RoamingWildFurry) => void;
  onInteractInteriorActor: (actorId: string) => void;
  onExitInterior: () => void;
}

const TILE_PX = 24;

function dirToAngle(dir: Direction): QwenSvgAngle {
  if (dir === 'UP') return 'back';
  if (dir === 'LEFT') return 'left';
  if (dir === 'RIGHT') return 'right';
  return 'front';
}

function getZoneGrassPalette(zoneId: string, biome: string): [string, string, string] {
  if (zoneId === 'pacifica_cove' || biome === 'COAST') return ['#2f855a', '#276749', '#68d391'];
  if (zoneId === 'berkeley_canopy' || biome === 'FOREST') return ['#1e6b3a', '#16522c', '#4ade80'];
  if (zoneId === 'oakland_merritt') return ['#3b7a57', '#2f6848', '#86efac'];
  if (zoneId === 'sf_twinpeaks') return ['#4b7a3f', '#3d6633', '#a3e635'];
  if (zoneId === 'sanjose_basin') return ['#62833c', '#516d30', '#bef264'];
  return ['#2d7a46', '#25693b', '#4ade80'];
}

function renderInteriorTile(
  tile: InteriorTile,
  x: number,
  y: number,
  theme: InteriorLayout['floorTheme'],
  wireframe: boolean
): React.ReactNode {
  const px = x * TILE_PX;
  const py = y * TILE_PX;
  const key = `in-${x}-${y}`;

  if (wireframe) {
    return (
      <rect
        key={key}
        x={px}
        y={py}
        width={TILE_PX}
        height={TILE_PX}
        fill="#0b0914"
        stroke={tile === 'WALL' ? '#f97316' : tile === 'RUG_EXIT' ? '#f43f5e' : '#334155'}
        strokeWidth="0.9"
      />
    );
  }

  const floorColors: Record<InteriorLayout['floorTheme'], [string, string, string]> = {
    CLINIC: ['#e6f7f1', '#d2efe5', '#0f766e'],
    MART: ['#efe2c8', '#e5d4b2', '#92400e'],
    LAB: ['#e2e8f0', '#d5dee9', '#334155'],
    DEN: ['#f3e5c7', '#ead6ae', '#78350f'],
    GYM_CRAG: ['#d6d3d1', '#c7c2be', '#57534e'],
    GYM_TIDE: ['#bae6fd', '#93c5fd', '#0369a1'],
    GYM_VOLT: ['#1e293b', '#172033', '#eab308'],
    GYM_FLORA: ['#dcfce7', '#bbf7d0', '#166534'],
    GYM_TOXIN: ['#2e1065', '#230b4f', '#a855f7'],
    GYM_MIND: ['#312e81', '#252269', '#ec4899'],
    GYM_EMBER: ['#451a03', '#361302', '#f97316'],
    GYM_APEX: ['#1f1930', '#181326', '#f43f5e'],
    SPECIAL: ['#e9e4d9', '#ddd6c6', '#475569'],
  };
  const [f1, f2, wallTop] = floorColors[theme];
  const baseFloor = (x + y) % 2 === 0 ? f1 : f2;

  switch (tile) {
    case 'WALL':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={y === 0 ? '#181425' : wallTop} />
          {y === 1 && <rect x={px} y={py + 18} width={TILE_PX} height="6" fill="#181425" opacity="0.3" />}
        </g>
      );
    case 'RUG_EXIT':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 2} y={py + 3} width={TILE_PX - 4} height={TILE_PX - 6} rx="2" fill="#dc2626" stroke="#fde047" strokeWidth="1.5" />
          <text x={px + 12} y={py + 15} textAnchor="middle" fill="#fff" fontFamily="monospace" fontWeight="900" fontSize="6.5">
            EXIT
          </text>
        </g>
      );
    case 'COUNTER':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px} y={py + 2} width={TILE_PX} height={TILE_PX - 4} rx="2" fill="#f8f3e3" stroke="#181425" strokeWidth="1.6" />
          <rect x={px + 1} y={py + 3} width={TILE_PX - 2} height="5" fill="#d97706" opacity="0.65" />
        </g>
      );
    case 'HEAL_MACHINE':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 2} y={py + 2} width={TILE_PX - 4} height={TILE_PX - 4} rx="3" fill="#fff" stroke="#181425" strokeWidth="1.6" />
          <circle cx={px + 8} cy={py + 9} r="2.5" fill="#f43f5e" />
          <circle cx={px + 16} cy={py + 9} r="2.5" fill="#f43f5e" />
          <circle cx={px + 8} cy={py + 16} r="2.5" fill="#38bdf8" />
          <circle cx={px + 16} cy={py + 16} r="2.5" fill="#38bdf8" />
        </g>
      );
    case 'PC_TERMINAL':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 3} y={py + 2} width={TILE_PX - 6} height={TILE_PX - 4} rx="2" fill="#1e293b" stroke="#181425" strokeWidth="1.6" />
          <rect x={px + 5} y={py + 4} width={TILE_PX - 10} height="10" rx="1" fill="#38bdf8">
            <animate attributeName="opacity" values="0.7;1;0.7" dur="2s" repeatCount="indefinite" />
          </rect>
          <text x={px + 12} y={py + 20} textAnchor="middle" fill="#fde047" fontFamily="monospace" fontWeight="900" fontSize="6">
            PC
          </text>
        </g>
      );
    case 'SHELF':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 1} y={py + 2} width={TILE_PX - 2} height={TILE_PX - 4} rx="2" fill="#92400e" stroke="#181425" strokeWidth="1.4" />
          <rect x={px + 4} y={py + 5} width="5" height="5" rx="1" fill="#ef4444" />
          <rect x={px + 11} y={py + 5} width="5" height="5" rx="1" fill="#38bdf8" />
          <rect x={px + 6} y={py + 13} width="5" height="5" rx="1" fill="#22c55e" />
          <rect x={px + 14} y={py + 13} width="5" height="5" rx="1" fill="#facc15" />
        </g>
      );
    case 'BED':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 1} y={py + 2} width={TILE_PX - 2} height={TILE_PX - 4} rx="3" fill="#f43f5e" stroke="#181425" strokeWidth="1.6" />
          <rect x={px + 3} y={py + 4} width={TILE_PX - 6} height="7" rx="2" fill="#fff" />
        </g>
      );
    case 'SHORKIE_COUCH':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 1} y={py + 3} width={TILE_PX - 2} height={TILE_PX - 6} rx="4" fill="#60a5fa" stroke="#181425" strokeWidth="1.5" />
          {/* Subtle blue-pink-white comfort shark plush pillow! */}
          <rect x={px + 4} y={py + 6} width={TILE_PX - 8} height="3.5" rx="1" fill="#f9a8d4" />
          <rect x={px + 5} y={py + 10} width={TILE_PX - 10} height="4" rx="1" fill="#ffffff" />
        </g>
      );
    case 'CAMP_BENCH':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 1} y={py + 2} width={TILE_PX - 2} height={TILE_PX - 4} rx="2" fill="#b45309" stroke="#181425" strokeWidth="1.6" />
          <circle cx={px + 8} cy={py + 12} r="4" fill="#ef4444" stroke="#fff" strokeWidth="1" />
          <rect x={px + 14} y={py + 7} width="6" height="10" rx="1" fill="#fde047" />
        </g>
      );
    case 'STARTER_TABLE': {
      // Velvet-cushioned Starter Bond Collar Display Desk (ZERO red/white Pokéball spheres!)
      const cushionCol = x <= 4 ? '#15803d' : x >= 6 ? '#0284c7' : '#dc2626';
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px} y={py + 3} width={TILE_PX} height={TILE_PX - 6} rx="2" fill="#92400e" stroke="#181425" strokeWidth="1.5" />
          <rect x={px + 3} y={py + 6} width={TILE_PX - 6} height={TILE_PX - 12} rx="2" fill={cushionCol} stroke="#fde047" strokeWidth="1.2" />
        </g>
      );
    }
    case 'GYM_STAGE':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#fde047" stroke="#92400e" strokeWidth="1.2" />
          <rect x={px + 4} y={py + 4} width={TILE_PX - 8} height={TILE_PX - 8} fill="#fef08a" opacity="0.7" />
        </g>
      );
    case 'GYM_ACCENT':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <circle cx={px + 12} cy={py + 12} r="8" fill={wallTop} stroke="#fde047" strokeWidth="2" />
        </g>
      );
    case 'PLANT':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 7} y={py + 14} width="10" height="8" rx="1" fill="#b45309" stroke="#181425" strokeWidth="1.2" />
          <circle cx={px + 12} cy={py + 10} r="7" fill="#22c55e" stroke="#14532d" strokeWidth="1.4" />
        </g>
      );
    default:
      return <rect key={key} x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />;
  }
}

function renderOverworldTile(
  tile: TileKind,
  x: number,
  y: number,
  zoneId: string,
  biome: string,
  switchActive: boolean,
  wireframe: boolean
): React.ReactNode {
  const px = x * TILE_PX;
  const py = y * TILE_PX;
  const key = `${x}-${y}`;

  if (wireframe) {
    const strokeCol =
      tile === 'TALL_GRASS'
        ? '#22c55e'
        : tile === 'WATER'
        ? '#38bdf8'
        : tile === 'BUILDING' || tile === 'WALL' || tile === 'TREE'
        ? '#f97316'
        : tile.startsWith('DOOR_') || tile === 'GAUNTLET_GATE'
        ? '#facc15'
        : '#334155';
    return (
      <g key={key}>
        <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#060b16" stroke={strokeCol} strokeWidth="0.8" />
        {(tile === 'BUILDING' || tile === 'WALL' || tile === 'BOULDER') && (
          <line x1={px} y1={py} x2={px + TILE_PX} y2={py + TILE_PX} stroke={strokeCol} strokeWidth="0.6" opacity="0.65" />
        )}
      </g>
    );
  }

  const [gLight, gDark, gHighlight] = getZoneGrassPalette(zoneId, biome);

  // Iconic SF Castro Rainbow Crosswalk stripe in SF Twin Peaks plaza!
  if (zoneId === 'sf_twinpeaks' && tile === 'PATH' && y === 6 && x >= 8 && x <= 11) {
    const colors = ['#ef4444', '#f97316', '#facc15', '#22c55e', '#3b82f6', '#a855f7'];
    return (
      <g key={key}>
        <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#334155" />
        {colors.map((c, idx) => (
          <rect key={c} x={px} y={py + idx * 4} width={TILE_PX} height="3.5" fill={c} opacity="0.9" />
        ))}
      </g>
    );
  }

  switch (tile) {
    case 'GRASS':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={(x + y) % 2 === 0 ? gLight : gDark} />
          {(x * 7 + y * 3) % 5 === 0 && (
            <path d={`M${px + 5},${py + 16} l2,-4 l2,4 M${px + 15},${py + 10} l2,-3 l2,3`} stroke={gHighlight} strokeWidth="1.2" fill="none" opacity="0.55" />
          )}
        </g>
      );
    case 'TALL_GRASS':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#14532d" />
          <path
            d={`M${px + 4},${py + 21} Q${px + 6},${py + 8} ${px + 3},${py + 4} M${px + 10},${py + 21} Q${px + 13},${py + 6} ${px + 11},${py + 3} M${px + 16},${py + 21} Q${px + 19},${py + 8} ${px + 20},${py + 5}`}
            stroke="#4ade80"
            strokeWidth="2.4"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={`M${px + 7},${py + 21} L${px + 8},${py + 9} M${px + 14},${py + 21} L${px + 15},${py + 8}`}
            stroke="#bbf7d0"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </g>
      );
    case 'PATH':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={biome === 'CITY' ? '#cbd5e1' : '#e5d4b1'} />
          <rect x={px + 3} y={py + 5} width="4" height="2.5" rx="1" fill={biome === 'CITY' ? '#94a3b8' : '#c9b389'} opacity="0.7" />
          <rect x={px + 14} y={py + 15} width="5" height="2.5" rx="1" fill={biome === 'CITY' ? '#94a3b8' : '#c9b389'} opacity="0.6" />
        </g>
      );
    case 'SAND':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#fde68a" />
          <circle cx={px + 6} cy={py + 8} r="1.2" fill="#d97706" opacity="0.45" />
          <circle cx={px + 17} cy={py + 16} r="1.3" fill="#d97706" opacity="0.45" />
        </g>
      );
    case 'WATER':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#0284c7" />
          <path d={`M${px + 2},${py + 8} Q${px + 7},${py + 5} ${px + 12},${py + 8} T${px + 22},${py + 8}`} stroke="#bae6fd" strokeWidth="1.6" fill="none" opacity="0.75">
            <animateTransform attributeName="transform" type="translate" values="-2 0; 2 0; -2 0" dur="2.1s" repeatCount="indefinite" />
          </path>
          <path d={`M${px + 4},${py + 17} Q${px + 10},${py + 14} ${px + 16},${py + 17}`} stroke="#e0f2fe" strokeWidth="1.2" fill="none" opacity="0.55" />
        </g>
      );
    case 'BRIDGE':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#b45309" />
          <rect x={px} y={py} width={TILE_PX} height="4" fill="#ea580c" />
          <rect x={px} y={py + TILE_PX - 4} width={TILE_PX} height="4" fill="#ea580c" />
          <line x1={px + 6} y1={py + 4} x2={px + 6} y2={py + TILE_PX - 4} stroke="#78350f" strokeWidth="1.5" />
          <line x1={px + 18} y1={py + 4} x2={px + 18} y2={py + TILE_PX - 4} stroke="#78350f" strokeWidth="1.5" />
        </g>
      );
    case 'TREE':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={gDark} />
          <rect x={px + 10} y={py + 16} width="4" height="7" fill="#78350f" />
          <polygon points={`${px + 12},${py + 2} ${px + 22},${py + 13} ${px + 2},${py + 13}`} fill="#16a34a" stroke="#052e16" strokeWidth="1.2" />
          <polygon points={`${px + 12},${py + 7} ${px + 21},${py + 18} ${px + 3},${py + 18}`} fill="#15803d" stroke="#052e16" strokeWidth="1.2" />
        </g>
      );
    case 'WALL':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#57534e" stroke="#292524" strokeWidth="1" />
          <line x1={px} y1={py + 12} x2={px + TILE_PX} y2={py + 12} stroke="#292524" strokeWidth="1.2" />
          <line x1={px + 12} y1={py} x2={px + 12} y2={py + 12} stroke="#292524" strokeWidth="1.2" />
        </g>
      );
    case 'BUILDING':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#f8f3e3" stroke="#181425" strokeWidth="1" />
          <rect x={px} y={py} width={TILE_PX} height="8" fill={zoneId === 'pacifica_cove' ? '#0284c7' : zoneId === 'oakland_merritt' ? '#d97706' : '#dc2626'} />
          <rect x={px + 4} y={py + 11} width="6" height="7" rx="1" fill="#38bdf8" stroke="#181425" strokeWidth="0.9" />
          <rect x={px + 14} y={py + 11} width="6" height="7" rx="1" fill="#fde047" stroke="#181425" strokeWidth="0.9" />
        </g>
      );
    case 'DOOR_HEAL':
    case 'DOOR_MART':
    case 'DOOR_GYM':
    case 'DOOR_LAB':
    case 'DOOR_SPECIAL':
    case 'GAUNTLET_GATE': {
      const accent =
        tile === 'DOOR_HEAL'
          ? '#f43f5e'
          : tile === 'DOOR_MART'
          ? '#0284c7'
          : tile === 'DOOR_GYM'
          ? '#d97706'
          : tile === 'GAUNTLET_GATE'
          ? '#be123c'
          : '#7c3aed';
      const label =
        tile === 'DOOR_HEAL'
          ? 'CARE'
          : tile === 'DOOR_MART'
          ? 'MART'
          : tile === 'DOOR_GYM'
          ? 'GYM'
          : tile === 'GAUNTLET_GATE'
          ? 'APEX'
          : tile === 'DOOR_LAB'
          ? 'LAB'
          : 'OPEN';
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#f8f3e3" />
          <rect x={px + 2} y={py + 2} width={TILE_PX - 4} height={TILE_PX - 2} rx="3" fill="#181425" stroke={accent} strokeWidth="2" />
          <text x={px + 12} y={py + 16} textAnchor="middle" fill="#fde047" fontFamily="monospace" fontWeight="900" fontSize="6.5">
            {label}
          </text>
        </g>
      );
    }
    case 'WARP_PAD':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#1e1b4b" />
          <circle cx={px + 12} cy={py + 12} r="8" fill="none" stroke="#38bdf8" strokeWidth="2" strokeDasharray="4 2">
            <animateTransform attributeName="transform" type="rotate" from={`0 ${px + 12} ${py + 12}`} to={`360 ${px + 12} ${py + 12}`} dur="3s" repeatCount="indefinite" />
          </circle>
          <circle cx={px + 12} cy={py + 12} r="3.5" fill="#f472b6" />
        </g>
      );
    case 'WARP_EXIT':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#e5d4b1" />
          <rect x={px + 4} y={py + 4} width={TILE_PX - 8} height={TILE_PX - 8} rx="3" fill="#f59e0b" opacity="0.85">
            <animate attributeName="opacity" values="0.5;1;0.5" dur="1.4s" repeatCount="indefinite" />
          </rect>
        </g>
      );
    case 'BOULDER':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#57534e" />
          <polygon points={`${px + 6},${py + 4} ${px + 18},${py + 4} ${px + 21},${py + 14} ${px + 16},${py + 21} ${px + 6},${py + 20} ${px + 3},${py + 11}`} fill="#a8a29e" stroke="#1c1917" strokeWidth="1.6" />
        </g>
      );
    case 'CUT_VINE':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={gDark} />
          <path d={`M${px + 3},${py + 20} C${px + 8},${py + 4} ${px + 16},${py + 20} ${px + 21},${py + 4}`} stroke="#a3e635" strokeWidth="3" fill="none" strokeLinecap="round" />
          <circle cx={px + 9} cy={py + 10} r="2.2" fill="#f472b6" />
        </g>
      );
    case 'SWITCH_PLATE':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#334155" />
          <rect x={px + 4} y={py + 4} width={TILE_PX - 8} height={TILE_PX - 8} rx="3" fill={switchActive ? '#22c55e' : '#eab308'} stroke="#0f172a" strokeWidth="1.5" />
        </g>
      );
    case 'SWITCH_DOOR':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#7f1d1d" />
          <line x1={px + 3} y1={py + 3} x2={px + 21} y2={py + 21} stroke="#f87171" strokeWidth="2.4" />
          <line x1={px + 21} y1={py + 3} x2={px + 3} y2={py + 21} stroke="#f87171" strokeWidth="2.4" />
        </g>
      );
    case 'LEDGE_DOWN':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={gLight} />
          <rect x={px} y={py + 16} width={TILE_PX} height="8" fill="#78350f" />
          <polygon points={`${px + 12},${py + 15} ${px + 7},${py + 9} ${px + 17},${py + 9}`} fill="#fde047" />
        </g>
      );
    case 'STAIRS_UP':
    case 'STAIRS_DOWN':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#1e293b" />
          <rect x={px + 3} y={py + 4} width="18" height="4" fill="#38bdf8" />
          <rect x={px + 5} y={py + 10} width="14" height="4" fill="#0284c7" />
          <rect x={px + 7} y={py + 16} width="10" height="4" fill="#0369a1" />
        </g>
      );
    case 'FLOOR_CAVE':
      return <rect key={key} x={px} y={py} width={TILE_PX} height={TILE_PX} fill={(x + y) % 2 === 0 ? '#57534e' : '#4b4743'} />;
    case 'DARK_FLOOR':
      return <rect key={key} x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#1c1917" />;
    case 'FLOOR_TECH':
    default:
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#1e293b" stroke="#334155" strokeWidth="0.7" />
          <circle cx={px + 12} cy={py + 12} r="1.4" fill="#38bdf8" opacity="0.45" />
        </g>
      );
  }
}

export const SfBayOverworldCanvas: React.FC<SfBayOverworldCanvasProps> = ({
  state,
  wireframe = false,
  hasActiveConvergenceEvent,
  tapTarget,
  onStepDirection,
  onTapTile,
  onSelectNpc,
  onEncounterWild,
  onInteractInteriorActor,
  onExitInterior,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const touchStartRef = useRef<{ x: number; y: number } | null>(null);
  const [isWalking, setIsWalking] = useState(false);

  useEffect(() => {
    setIsWalking(true);
    const t = window.setTimeout(() => setIsWalking(false), 280);
    return () => window.clearTimeout(t);
  }, [state.stepsTaken, state.activeInterior?.playerX, state.activeInterior?.playerY]);

  const zone = ZONE_BY_ID[state.zoneId];
  const interior = state.activeInterior;
  const interiorLayout = useMemo(
    () => (interior ? buildInteriorLayout(interior) : null),
    [interior?.buildingId, interior?.kind, interior?.parentZoneId]
  );

  const npcs = useMemo(() => (zone && !interior ? getNpcsInZone(zone.id) : []), [zone, interior]);
  const trainers = useMemo(
    () => (zone && !interior ? getTrainersInZone(zone.id, state.floor) : []),
    [zone, interior, state.floor]
  );
  const roamingWilds = useMemo(
    () => (zone && !interior ? getRoamingWildFurriesInZone(zone.id, state.sku, state.floor) : []),
    [zone, interior, state.sku, state.floor]
  );

  if (!zone) return null;

  const gridW = interiorLayout ? interiorLayout.width : 20;
  const gridH = interiorLayout ? interiorLayout.height : 14;
  const viewW = gridW * TILE_PX;
  const viewH = gridH * TILE_PX;

  const handleClickMap = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tx = Math.max(0, Math.min(gridW - 1, Math.floor(((e.clientX - rect.left) / rect.width) * gridW)));
    const ty = Math.max(0, Math.min(gridH - 1, Math.floor(((e.clientY - rect.top) / rect.height) * gridH)));
    onTapTile(tx, ty);
  };

  // Mobile swipe / thumb-drag steering anywhere on the viewport!
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    const t = e.touches[0];
    if (t) touchStartRef.current = { x: t.clientX, y: t.clientY };
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    const start = touchStartRef.current;
    const t = e.touches[0];
    if (!start || !t) return;
    const dx = t.clientX - start.x;
    const dy = t.clientY - start.y;
    if (Math.hypot(dx, dy) >= 28) {
      if (Math.abs(dx) >= Math.abs(dy)) onStepDirection(Math.sign(dx), 0);
      else onStepDirection(0, Math.sign(dy));
      touchStartRef.current = { x: t.clientX, y: t.clientY };
    }
  };

  const playerX = interior ? interior.playerX : state.playerX;
  const playerY = interior ? interior.playerY : state.playerY;
  const playerAngle = dirToAngle(interior ? interior.facing : state.facing);

  return (
    <div className="space-y-1.5">
      {/* Compact Illustrated Location / Interior Header Banner */}
      {interior && interiorLayout ? (
        <div className="rpg-parchment rounded-lg px-2.5 py-1.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-black truncate">{interior.buildingName}</div>
            <div className="text-[10px] font-bold text-stone-700 truncate">{interiorLayout.subtitle}</div>
          </div>
          <button
            type="button"
            onClick={onExitInterior}
            className="px-2.5 py-1 rounded bg-rose-600 hover:bg-rose-500 text-white font-black text-[10px] border-2 border-[#181425] flex items-center gap-1 shrink-0"
          >
            <DoorOpen className="w-3.5 h-3.5" /> EXIT
          </button>
        </div>
      ) : (
        <div className="relative rounded-lg overflow-hidden gb-bezel h-10">
          <QwenSvgView locationId={zone.id} className="w-full h-full" />
          <div className="absolute right-1.5 top-1/2 -translate-y-1/2 px-2 py-0.5 rounded bg-[#181425]/85 border border-amber-300/60 text-[9px] font-bold text-amber-200 pointer-events-none">
            Tap anywhere to walk • Tap doors to enter
          </div>
        </div>
      )}

      {/* Full-Bleed Pure SVG Interactive World / Interior Viewport */}
      <div
        ref={containerRef}
        onClick={handleClickMap}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        role="img"
        aria-label={interior ? `${interior.buildingName} Interior` : 'San Francisco Bay Area 8-bit Overworld'}
        className={`relative w-full ${
          interior ? 'aspect-[12/10]' : 'aspect-[20/14]'
        } rounded-lg gb-bezel overflow-hidden cursor-pointer select-none`}
      >
        {/* Base Pure SVG Tilemap */}
        <svg viewBox={`0 0 ${viewW} ${viewH}`} className="w-full h-full block">
          {interiorLayout
            ? interiorLayout.tiles.map((row, y) =>
                row.map((tile, x) =>
                  renderInteriorTile(tile, x, y, interiorLayout.floorTheme, wireframe)
                )
              )
            : zone.tiles.map((row, y) =>
                row.map((rawTile, x) => {
                  let tile = rawTile;
                  const key = `${zone.id}:${x}:${y}`;
                  if (tile === 'CUT_VINE' && state.cutVines.includes(key)) tile = 'PATH';
                  if (tile === 'BOULDER' && state.pushedBoulders[key]) tile = 'FLOOR_CAVE';
                  if (tile === 'SWITCH_DOOR' && state.switchStates[zone.id]) tile = 'PATH';
                  return renderOverworldTile(
                    tile,
                    x,
                    y,
                    zone.id,
                    zone.biome,
                    Boolean(state.switchStates[zone.id]),
                    wireframe
                  );
                })
              )}

          {/* Dynamically pushed boulders */}
          {!interiorLayout &&
            Object.entries(state.pushedBoulders).map(([bKey, pos]) => {
              if (!bKey.startsWith(`${zone.id}:`)) return null;
              return renderOverworldTile('BOULDER', pos.x, pos.y, zone.id, zone.biome, false, wireframe);
            })}

          {/* Crisp Classic Cartridge Building Signboards */}
          {!interiorLayout &&
            zone.buildings.map((b) => {
              const bx = b.x * TILE_PX;
              const by = b.y * TILE_PX;
              const bw = b.width * TILE_PX;
              return (
                <g key={`${b.name}-${b.x}-${b.y}`}>
                  <rect x={bx + 2} y={by + 1} width={bw - 4} height="12" rx="2" fill="#f8f3e3" stroke="#181425" strokeWidth="1.2" />
                  <text x={bx + bw / 2} y={by + 9.5} textAnchor="middle" fill="#181425" fontFamily="monospace" fontWeight="900" fontSize="6.8">
                    {b.name.slice(0, 15)}
                  </text>
                </g>
              );
            })}

          {/* Tap-to-Walk Destination Ripple */}
          {tapTarget && (
            <circle
              cx={tapTarget.x * TILE_PX + 12}
              cy={tapTarget.y * TILE_PX + 12}
              r="8"
              fill="none"
              stroke="#fde047"
              strokeWidth="2.2"
            >
              <animate attributeName="r" values="5;10;5" dur="0.7s" repeatCount="indefinite" />
            </circle>
          )}

          {/* Active Mesh Quest Rift Portal */}
          {!interiorLayout && hasActiveConvergenceEvent && (
            <g>
              <circle cx={10 * TILE_PX} cy={6.5 * TILE_PX} r="18" fill="none" stroke="#f43f5e" strokeWidth="3">
                <animate attributeName="r" values="12;22;12" dur="1.3s" repeatCount="indefinite" />
              </circle>
              <circle cx={10 * TILE_PX} cy={6.5 * TILE_PX} r="10" fill="rgba(56,189,248,0.22)" stroke="#38bdf8" strokeWidth="2" />
            </g>
          )}

          {/* Dark Tunnel Mask */}
          {!interiorLayout && zone.isDark && !state.unlockedHms.includes('FLARE') && (
            <>
              <defs>
                <radialGradient
                  id="dark-tunnel-mask"
                  cx={(playerX * TILE_PX + 12) / viewW}
                  cy={(playerY * TILE_PX + 12) / viewH}
                  r="0.22"
                >
                  <stop offset="0%" stopColor="#020617" stopOpacity="0" />
                  <stop offset="100%" stopColor="#020617" stopOpacity="0.95" />
                </radialGradient>
              </defs>
              <rect width={viewW} height={viewH} fill="url(#dark-tunnel-mask)" />
            </>
          )}
        </svg>

        {/* Entity Layer: 100% Pure Articulated 4-Angle SVG Actors */}
        <div className="absolute inset-0 pointer-events-none">
          {interiorLayout
            ? interiorLayout.actors.map((act) => {
                if (act.role === 'STARTER_COLLAR') {
                  const starterSpId = act.id.includes('sprout') ? 1 : act.id.includes('splash') ? 7 : 4;
                  const alreadyPickedThis = state.storyFlags.includes(`STARTER_${starterSpId}`);
                  const needsChoice = !state.starterChosen || state.party.length === 0;
                  return (
                    <div
                      key={act.id}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        onInteractInteriorActor(act.id);
                      }}
                      style={{
                        left: `${(act.x / gridW) * 100}%`,
                        top: `${(act.y / gridH) * 100}%`,
                        width: `${(1 / gridW) * 100}%`,
                        height: `${(1 / gridH) * 100}%`,
                      }}
                      className="absolute pointer-events-auto cursor-pointer flex items-center justify-center"
                      title={`Inspect ${act.name}`}
                    >
                      {needsChoice && act.x === 5 && (
                        <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap bg-amber-300 border-2 border-[#181425] rounded-full px-2 py-0.5 text-[7.5px] font-black text-[#181425] shadow-md animate-bounce z-10">
                          TAP A STARTER COLLAR!
                        </div>
                      )}
                      {!alreadyPickedThis ? (
                        <div className={`w-[105%] h-[105%] flex items-center justify-center ${needsChoice ? 'animate-pulse' : 'opacity-80'}`}>
                          <QwenSvgView
                            itemId={starterSpId === 1 ? 'primal_net' : starterSpId === 7 ? 'great_pod' : 'capture_pod'}
                            className="w-full h-full drop-shadow-[0_2px_4px_rgba(250,204,21,0.85)]"
                          />
                        </div>
                      ) : (
                        <div className="text-[7px] font-black text-amber-200 bg-[#181425]/80 px-1 rounded">YOURS</div>
                      )}
                    </div>
                  );
                }

                return (
                  <div
                    key={act.id}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onInteractInteriorActor(act.id);
                    }}
                    style={{
                      left: `${(act.x / gridW) * 100}%`,
                      top: `${(act.y / gridH) * 100}%`,
                      width: `${(1 / gridW) * 100}%`,
                      height: `${(1 / gridH) * 100}%`,
                    }}
                    className="absolute pointer-events-auto cursor-pointer flex items-center justify-center"
                  >
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#f8f3e3] border border-[#181425] rounded px-1 text-[7.5px] font-black text-[#181425] leading-tight shadow">
                      {act.name.split(' ')[0]}
                    </div>
                    {act.role === 'SHORKIE_PLUSH' ? (
                      <QwenSvgView speciesId={130} angle="front" wireframe={wireframe} className="w-[120%] h-[120%]" />
                    ) : (
                      <QwenSvgView
                        actorId={act.spriteSheetId}
                        angle={dirToAngle(act.facing)}
                        wireframe={wireframe}
                        className="w-[125%] h-[125%]"
                      />
                    )}
                  </div>
                );
              })
            : (
              <>
                {/* VISIBLE ROAMING WILD FURRIES (Guaranteed catchable wild encounters!) */}
                {roamingWilds.map((wild) => (
                  <div
                    key={wild.id}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      if (onEncounterWild) onEncounterWild(wild);
                      else onTapTile(wild.x, wild.y);
                    }}
                    style={{
                      left: `${(wild.x / gridW) * 100}%`,
                      top: `${(wild.y / gridH) * 100}%`,
                      width: `${(1 / gridW) * 100}%`,
                      height: `${(1 / gridH) * 100}%`,
                    }}
                    className="absolute pointer-events-auto cursor-pointer flex items-center justify-center z-10"
                    title={`Tap to encounter Wild Furry (Lv.${wild.level})`}
                  >
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap bg-emerald-600 border border-white rounded px-1 text-[6.5px] font-black text-white leading-tight shadow">
                      WILD Lv{wild.level}
                    </div>
                    <QwenSvgView
                      speciesId={wild.speciesId}
                      angle="front"
                      wireframe={wireframe}
                      animState="walk"
                      className="w-[140%] h-[140%] drop-shadow-[0_2px_3px_rgba(0,0,0,0.7)]"
                    />
                  </div>
                ))}

                {npcs.map((npc) => (
                  <div
                    key={npc.id}
                    onClick={(ev) => {
                      ev.stopPropagation();
                      onSelectNpc(npc.id);
                    }}
                    style={{
                      left: `${(npc.x / gridW) * 100}%`,
                      top: `${(npc.y / gridH) * 100}%`,
                      width: `${(1 / gridW) * 100}%`,
                      height: `${(1 / gridH) * 100}%`,
                    }}
                    className="absolute pointer-events-auto cursor-pointer flex items-center justify-center"
                    title={`Talk to ${npc.name}`}
                  >
                    {(npc.isUnique || npc.role !== 'CITIZEN') && (
                      <div className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#f8f3e3] border border-[#181425] rounded px-1 text-[6.8px] font-black text-[#181425] leading-tight">
                        {npc.name.split(' ')[0]}
                      </div>
                    )}
                    <QwenSvgView
                      actorId={npc.spriteSheetId}
                      angle={dirToAngle(npc.facing)}
                      wireframe={wireframe}
                      animState="idle"
                      className="w-[125%] h-[125%]"
                    />
                  </div>
                ))}

                {trainers.map((tr) => {
                  const defeated = state.defeatedTrainers.includes(tr.id);
                  return (
                    <div
                      key={tr.id}
                      style={{
                        left: `${(tr.x / gridW) * 100}%`,
                        top: `${(tr.y / gridH) * 100}%`,
                        width: `${(1 / gridW) * 100}%`,
                        height: `${(1 / gridH) * 100}%`,
                      }}
                      className="absolute flex items-center justify-center"
                    >
                      {!defeated && (
                        <span className="absolute -top-3 left-1/2 -translate-x-1/2 whitespace-nowrap px-1 rounded bg-rose-600 border border-white text-[6px] font-black text-white flex items-center justify-center shadow">
                          ⚔️ DUEL
                        </span>
                      )}
                      <QwenSvgView
                        actorId={tr.spriteSheetId}
                        angle={dirToAngle(tr.facing)}
                        wireframe={wireframe}
                        animState="idle"
                        className="w-[125%] h-[125%]"
                      />
                    </div>
                  );
                })}
              </>
            )}

          {/* Player Articulated 4-Angle SVG Actor */}
          <div
            style={{
              left: `${(playerX / gridW) * 100}%`,
              top: `${(playerY / gridH) * 100}%`,
              width: `${(1 / gridW) * 100}%`,
              height: `${(1 / gridH) * 100}%`,
            }}
            className={`absolute flex items-center justify-center transition-all duration-110 ${
              state.usingBike && !interior ? 'ring-2 ring-amber-400 rounded-md' : ''
            }`}
          >
            <QwenSvgView
              actorId="player"
              angle={playerAngle}
              wireframe={wireframe}
              animState={isWalking ? 'walk' : 'idle'}
              className="w-[132%] h-[132%] drop-shadow-[0_2px_4px_rgba(0,0,0,0.85)]"
            />
          </div>
        </div>

        {/* Live Mesh Quest Corner Badge */}
        {!interior && hasActiveConvergenceEvent && (
          <div className="absolute bottom-1.5 right-1.5 px-2 py-0.5 rounded bg-rose-600 border-2 border-amber-300 text-[9px] font-black text-white flex items-center gap-1 pointer-events-none shadow">
            <Sparkles className="w-3 h-3" /> MESH QUEST
          </div>
        )}
      </div>
    </div>
  );
};
