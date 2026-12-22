import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DoorOpen, Radio } from 'lucide-react';
import { getNpcsInZone, getTrainersInZone } from '../data/entities';
import { buildInteriorLayout, type InteriorLayout, type InteriorTile } from '../data/interiors';
import { ZONE_BY_ID } from '../data/sfWorld';
import type { QwenSvgAngle } from '../engine/qwenSvgRuntime';
import { getRoamingWildFurriesInZone, type RoamingWildFurry } from '../engine/worldEngine';
import type { Direction, GameState } from '../types/core';
import {
  OVERWORLD_TILE_PX,
  renderBuildingFacade,
  renderOverworldTileArt,
  renderZoneProp,
} from './overworldTileArt';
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

const TILE_PX = OVERWORLD_TILE_PX;
const INK = '#1d211f';

function dirToAngle(dir: Direction): QwenSvgAngle {
  if (dir === 'UP') return 'back';
  if (dir === 'LEFT') return 'left';
  if (dir === 'RIGHT') return 'right';
  return 'front';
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
        fill="#232826"
        stroke={tile === 'WALL' ? '#c94a29' : tile === 'RUG_EXIT' ? '#d49a2a' : '#5a635e'}
        strokeWidth="0.9"
      />
    );
  }

  const floorColors: Record<InteriorLayout['floorTheme'], [string, string, string]> = {
    CLINIC: ['#f3f8f4', '#e4efe7', '#2c6e49'],
    MART: ['#f5efe0', '#eae0c8', '#9c4221'],
    LAB: ['#efeade', '#e2dcd0', '#1d6f8a'],
    DEN: ['#f5ebd6', '#eadbc0', '#8c5e3a'],
    GYM_CRAG: ['#dcd5c7', '#cfc7b7', '#5c554c'],
    GYM_TIDE: ['#e0eff4', '#cfe5ec', '#1d6f8a'],
    GYM_VOLT: ['#f5eed3', '#ebe1be', '#b57b14'],
    GYM_FLORA: ['#e6f2e4', '#d5e8d2', '#2c6e49'],
    GYM_TOXIN: ['#e7e1dc', '#d9d0c9', '#5a4e4f'],
    GYM_MIND: ['#ede6de', '#e2d8cd', '#8c3b4a'],
    GYM_EMBER: ['#f2dfd0', '#e8ceb9', '#c94a29'],
    GYM_APEX: ['#eae0c8', '#dfd2b3', '#8c3b4a'],
    SPECIAL: ['#f5efe0', '#e9e1cc', '#4b524e'],
  };
  const [f1, f2, wallTop] = floorColors[theme];
  const baseFloor = (x + y) % 2 === 0 ? f1 : f2;

  switch (tile) {
    case 'WALL':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={y === 0 ? '#232826' : wallTop} />
          {y === 1 && <rect x={px} y={py + 24} width={TILE_PX} height="8" fill={INK} opacity="0.24" />}
        </g>
      );
    case 'RUG_EXIT':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 2} y={py + 4} width={TILE_PX - 4} height={TILE_PX - 8} rx="3" fill="#c94a29" stroke="#d49a2a" strokeWidth="1.8" />
          <text x={px + 16} y={py + 19} textAnchor="middle" fill="#fbf7ec" fontFamily="monospace" fontWeight="900" fontSize="8">
            EXIT
          </text>
        </g>
      );
    case 'COUNTER':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px} y={py + 3} width={TILE_PX} height={TILE_PX - 6} rx="2" fill="#fbf7ec" stroke={INK} strokeWidth="1.8" />
          <rect x={px + 1} y={py + 4} width={TILE_PX - 2} height="6" fill="#d49a2a" opacity="0.7" />
        </g>
      );
    case 'HEAL_MACHINE':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 3} y={py + 3} width={TILE_PX - 6} height={TILE_PX - 6} rx="4" fill="#fbf7ec" stroke={INK} strokeWidth="1.8" />
          <path d={`M${px + 16},${py + 9} L${px + 16},${py + 23} M${px + 9},${py + 16} L${px + 23},${py + 16}`} stroke="#c94a29" strokeWidth="4" strokeLinecap="round" />
        </g>
      );
    case 'PC_TERMINAL':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 4} y={py + 3} width={TILE_PX - 8} height={TILE_PX - 6} rx="3" fill="#232826" stroke={INK} strokeWidth="1.8" />
          <rect x={px + 7} y={py + 6} width={TILE_PX - 14} height="12" rx="1" fill="#1d6f8a">
            <animate attributeName="opacity" values="0.75;1;0.75" dur="2.1s" repeatCount="indefinite" />
          </rect>
          <text x={px + 16} y={py + 25} textAnchor="middle" fill="#d49a2a" fontFamily="monospace" fontWeight="900" fontSize="6.5">
            LOFT
          </text>
        </g>
      );
    case 'SHELF':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 2} y={py + 3} width={TILE_PX - 4} height={TILE_PX - 6} rx="2" fill="#8c5e3a" stroke={INK} strokeWidth="1.6" />
          <rect x={px + 5} y={py + 7} width="6" height="6" rx="1" fill="#c94a29" />
          <rect x={px + 14} y={py + 7} width="6" height="6" rx="1" fill="#1d6f8a" />
          <rect x={px + 7} y={py + 17} width="6" height="6" rx="1" fill="#2c6e49" />
          <rect x={px + 18} y={py + 17} width="6" height="6" rx="1" fill="#d49a2a" />
        </g>
      );
    case 'BED':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 2} y={py + 2} width={TILE_PX - 4} height={TILE_PX - 4} rx="4" fill="#c94a29" stroke={INK} strokeWidth="1.8" />
          <rect x={px + 4} y={py + 5} width={TILE_PX - 8} height="9" rx="2" fill="#fbf7ec" />
        </g>
      );
    case 'SHORKIE_COUCH':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 2} y={py + 4} width={TILE_PX - 4} height={TILE_PX - 8} rx="5" fill="#1d6f8a" stroke={INK} strokeWidth="1.6" />
          <rect x={px + 6} y={py + 8} width={TILE_PX - 12} height="5" rx="2" fill="#e5b3c4" />
          <rect x={px + 7} y={py + 14} width={TILE_PX - 14} height="5" rx="2" fill="#fbf7ec" />
        </g>
      );
    case 'CAMP_BENCH':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 2} y={py + 4} width={TILE_PX - 4} height={TILE_PX - 8} rx="3" fill="#9c6639" stroke={INK} strokeWidth="1.8" />
          <rect x={px + 6} y={py + 9} width="9" height="12" rx="1" fill="#fbf7ec" stroke={INK} strokeWidth="1.2" />
          <rect x={px + 18} y={py + 10} width="8" height="11" rx="1" fill="#d49a2a" />
        </g>
      );
    case 'STARTER_TABLE': {
      // Cozy botanical rug cushions behind the 3 living starters (zero spheres, zero collars!)
      const cushionCol = x <= 6 ? '#2c6e49' : x >= 10 ? '#1d6f8a' : '#c94a29';
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <ellipse cx={px + 16} cy={py + 18} rx="13" ry="9" fill={cushionCol} stroke="#d49a2a" strokeWidth="2" />
        </g>
      );
    }
    case 'GYM_STAGE':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill="#e8be5e" stroke="#9c4221" strokeWidth="1.4" />
          <rect x={px + 5} y={py + 5} width={TILE_PX - 10} height={TILE_PX - 10} fill="#f5e1a4" opacity="0.7" />
        </g>
      );
    case 'GYM_ACCENT':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <circle cx={px + 16} cy={py + 16} r="10" fill={wallTop} stroke="#d49a2a" strokeWidth="2.2" />
        </g>
      );
    case 'PLANT':
      return (
        <g key={key}>
          <rect x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />
          <rect x={px + 10} y={py + 19} width="12" height="10" rx="2" fill="#9c4221" stroke={INK} strokeWidth="1.4" />
          <circle cx={px + 16} cy={py + 13} r="9" fill="#2c6e49" stroke={INK} strokeWidth="1.6" />
        </g>
      );
    default:
      return <rect key={key} x={px} y={py} width={TILE_PX} height={TILE_PX} fill={baseFloor} />;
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
  const [isWide, setIsWide] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 900 : true
  );

  useEffect(() => {
    const onResize = () => setIsWide(window.innerWidth >= 900);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  useEffect(() => {
    setIsWalking(true);
    const t = window.setTimeout(() => setIsWalking(false), 260);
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

  const fullW = interiorLayout ? interiorLayout.width : zone.width;
  const fullH = interiorLayout ? interiorLayout.height : zone.height;
  const playerX = interior ? interior.playerX : state.playerX;
  const playerY = interior ? interior.playerY : state.playerY;
  const playerAngle = dirToAngle(interior ? interior.facing : state.facing);

  // Smooth clamped scrolling camera window!
  const viewCols = interiorLayout ? interiorLayout.width : Math.min(fullW, isWide ? 22 : 15);
  const viewRows = interiorLayout ? interiorLayout.height : Math.min(fullH, isWide ? 14 : 10);
  const camX = interiorLayout
    ? 0
    : Math.max(0, Math.min(fullW - viewCols, playerX - Math.floor(viewCols / 2)));
  const camY = interiorLayout
    ? 0
    : Math.max(0, Math.min(fullH - viewRows, playerY - Math.floor(viewRows / 2)));

  const viewW = viewCols * TILE_PX;
  const viewH = viewRows * TILE_PX;

  const activeQuestNpcIds = new Set(
    (state.activeQuests ?? [])
      .filter((q) => q.status === 'ACTIVE' || q.status === 'READY_TO_CLAIM')
      .map((q) => (q.status === 'READY_TO_CLAIM' ? q.giverNpcId : q.targetNpcId))
      .filter(Boolean) as string[]
  );

  const handleClickMap = (e: React.MouseEvent<HTMLDivElement>) => {
    const el = containerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const tx = Math.max(
      0,
      Math.min(fullW - 1, camX + Math.floor(((e.clientX - rect.left) / rect.width) * viewCols))
    );
    const ty = Math.max(
      0,
      Math.min(fullH - 1, camY + Math.floor(((e.clientY - rect.top) / rect.height) * viewRows))
    );
    onTapTile(tx, ty);
  };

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

  const inView = (x: number, y: number) =>
    x >= camX - 1 && x <= camX + viewCols && y >= camY - 1 && y <= camY + viewRows;

  return (
    <div className="space-y-2">
      {interior && interiorLayout ? (
        <div className="rpg-parchment rounded-lg px-3 py-1.5 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="text-xs font-black text-[#1d211f] truncate">{interior.buildingName}</div>
            <div className="text-[11px] font-semibold text-[#545047] truncate">{interiorLayout.subtitle}</div>
          </div>
          <button
            type="button"
            onClick={onExitInterior}
            className="px-2.5 py-1 rounded bg-[#c94a29] hover:bg-[#b53f21] text-[#fbf7ec] font-black text-[10px] border-2 border-[#1d211f] flex items-center gap-1 shrink-0"
          >
            <DoorOpen className="w-3.5 h-3.5" /> EXIT
          </button>
        </div>
      ) : (
        <div className="relative rounded-lg overflow-hidden gb-bezel h-12">
          <QwenSvgView locationId={zone.id} className="w-full h-full" />
          <div className="absolute right-2 top-1/2 -translate-y-1/2 px-2.5 py-0.5 rounded bg-[#232826]/90 border border-[#d49a2a] text-[10px] font-bold text-[#f5efe0] pointer-events-none">
            {zone.width}x{zone.height} map · Tap to walk
          </div>
        </div>
      )}

      <div
        role="region"
        aria-label={interior ? `${interior.buildingName} Interior` : 'San Francisco Bay Area Overworld'}
        className="relative w-full flex items-center justify-center rounded-lg gb-bezel overflow-hidden bg-[#232826]"
      >
        <div
          ref={containerRef}
          onClick={handleClickMap}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          style={{
            aspectRatio: `${viewCols} / ${viewRows}`,
            width: interior || isWide ? `min(100%, calc(58vh * ${viewCols} / ${viewRows}))` : '100%',
          }}
          className="relative cursor-pointer select-none mx-auto"
        >
          <svg
            viewBox={`${camX * TILE_PX} ${camY * TILE_PX} ${viewW} ${viewH}`}
            preserveAspectRatio="none"
            className="w-full h-full block"
          >
          {interiorLayout
            ? interiorLayout.tiles.map((row, y) =>
                row.map((tile, x) =>
                  renderInteriorTile(tile, x, y, interiorLayout.floorTheme, wireframe)
                )
              )
            : zone.tiles.map((row, y) => {
                if (y < camY - 1 || y > camY + viewRows) return null;
                return row.map((rawTile, x) => {
                  if (x < camX - 1 || x > camX + viewCols) return null;
                  let tile = rawTile;
                  const key = `${zone.id}:${x}:${y}`;
                  if (tile === 'CUT_VINE' && state.cutVines.includes(key)) tile = 'PATH';
                  if (tile === 'BOULDER' && state.pushedBoulders[key]) tile = 'FLOOR_CAVE';
                  if (tile === 'SWITCH_DOOR' && state.switchStates[zone.id]) tile = 'PATH';
                  return renderOverworldTileArt(
                    tile,
                    x,
                    y,
                    zone.tiles,
                    zone.id,
                    zone.biome,
                    Boolean(state.switchStates[zone.id]),
                    wireframe
                  );
                });
              })}

          {/* Pushed boulders */}
          {!interiorLayout &&
            Object.entries(state.pushedBoulders).map(([bKey, pos]) => {
              if (!bKey.startsWith(`${zone.id}:`) || !inView(pos.x, pos.y)) return null;
              return renderOverworldTileArt(
                'BOULDER',
                pos.x,
                pos.y,
                zone.tiles,
                zone.id,
                zone.biome,
                false,
                wireframe
              );
            })}

          {/* SF Bay Landmarks & Props */}
          {!interiorLayout &&
            (zone.props ?? []).map((p) => (inView(p.x, p.y) ? renderZoneProp(p, wireframe) : null))}

          {/* Whole-Building Architectural Facades with Non-Truncated Signage */}
          {!interiorLayout && zone.buildings.map((b) => renderBuildingFacade(b, wireframe))}

          {/* Tap-to-Walk Ripple */}
          {tapTarget && (
            <circle
              cx={tapTarget.x * TILE_PX + 16}
              cy={tapTarget.y * TILE_PX + 16}
              r="10"
              fill="none"
              stroke="#d49a2a"
              strokeWidth="2.6"
            >
              <animate attributeName="r" values="6;14;6" dur="0.7s" repeatCount="indefinite" />
            </circle>
          )}

          {/* Active Mesh Quest Portal */}
          {!interiorLayout && hasActiveConvergenceEvent && (
            <g>
              <circle cx={Math.floor(zone.width / 2) * TILE_PX} cy={Math.floor(zone.height / 2) * TILE_PX} r="22" fill="none" stroke="#c94a29" strokeWidth="3.5">
                <animate attributeName="r" values="14;28;14" dur="1.3s" repeatCount="indefinite" />
              </circle>
              <circle cx={Math.floor(zone.width / 2) * TILE_PX} cy={Math.floor(zone.height / 2) * TILE_PX} r="13" fill="rgba(29,111,138,0.28)" stroke="#d49a2a" strokeWidth="2.2" />
            </g>
          )}

          {/* Dark Tunnel Mask */}
          {!interiorLayout && zone.isDark && !state.unlockedHms.includes('FLARE') && (
            <>
              <defs>
                <radialGradient
                  id="dark-tunnel-mask"
                  cx={(playerX * TILE_PX + 16 - camX * TILE_PX) / viewW}
                  cy={(playerY * TILE_PX + 16 - camY * TILE_PX) / viewH}
                  r="0.25"
                >
                  <stop offset="0%" stopColor="#232826" stopOpacity="0" />
                  <stop offset="100%" stopColor="#232826" stopOpacity="0.94" />
                </radialGradient>
              </defs>
              <rect x={camX * TILE_PX} y={camY * TILE_PX} width={viewW} height={viewH} fill="url(#dark-tunnel-mask)" />
            </>
          )}
        </svg>

        {/* Entity Overlay aligned with Camera Offset */}
        <div className="absolute inset-0 pointer-events-none">
          {interiorLayout
            ? interiorLayout.actors.map((act) => {
                if (act.role === 'STARTER_PAL') {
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
                        left: `${((act.x - camX) / viewCols) * 100}%`,
                        top: `${((act.y - camY) / viewRows) * 100}%`,
                        width: `${(1 / viewCols) * 100}%`,
                        height: `${(1 / viewRows) * 100}%`,
                      }}
                      className="absolute pointer-events-auto cursor-pointer flex items-center justify-center z-10"
                      title={`Say hi to ${act.name}`}
                    >
                      {needsChoice && starterSpId === 4 && (
                        <div className="absolute -bottom-5 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#d49a2a] border-2 border-[#1d211f] rounded-full px-2 py-0.5 text-[8px] font-black text-[#1d211f] shadow">
                          TAP A STARTER PAL
                        </div>
                      )}
                      {!alreadyPickedThis ? (
                        <QwenSvgView
                          speciesId={starterSpId}
                          angle="front"
                          wireframe={wireframe}
                          animState={needsChoice ? 'walk' : 'idle'}
                          className="w-[155%] h-[155%] drop-shadow-[0_2px_4px_rgba(29,33,31,0.55)]"
                        />
                      ) : (
                        <div className="text-[7px] font-black text-[#fbf7ec] bg-[#2c6e49] px-1.5 py-0.5 rounded border border-[#1d211f]">
                          JOINED
                        </div>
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
                      left: `${((act.x - camX) / viewCols) * 100}%`,
                      top: `${((act.y - camY) / viewRows) * 100}%`,
                      width: `${(1 / viewCols) * 100}%`,
                      height: `${(1 / viewRows) * 100}%`,
                    }}
                    className="absolute pointer-events-auto cursor-pointer flex items-center justify-center"
                  >
                    <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#fbf7ec] border border-[#1d211f] rounded px-1 text-[7.5px] font-black text-[#1d211f] leading-tight shadow">
                      {act.name.startsWith('Prof.') ? act.name : act.name.split(' ')[0]}
                    </div>
                    {act.role === 'SHORKIE_PLUSH' ? (
                      <QwenSvgView speciesId={130} angle="front" wireframe={wireframe} className="w-[130%] h-[130%]" />
                    ) : (
                      <QwenSvgView
                        actorId={act.spriteSheetId}
                        angle={dirToAngle(act.facing)}
                        wireframe={wireframe}
                        className="w-[130%] h-[130%]"
                      />
                    )}
                  </div>
                );
              })
            : (
              <>
                {roamingWilds
                  .filter((w) => inView(w.x, w.y))
                  .map((wild) => (
                    <div
                      key={wild.id}
                      onClick={(ev) => {
                        ev.stopPropagation();
                        if (onEncounterWild) onEncounterWild(wild);
                        else onTapTile(wild.x, wild.y);
                      }}
                      style={{
                        left: `${((wild.x - camX) / viewCols) * 100}%`,
                        top: `${((wild.y - camY) / viewRows) * 100}%`,
                        width: `${(1 / viewCols) * 100}%`,
                        height: `${(1 / viewRows) * 100}%`,
                      }}
                      className="absolute pointer-events-auto cursor-pointer flex items-center justify-center z-10"
                      title={`Vibe-check Wild Furry (Lv.${wild.level})`}
                    >
                      <div className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap bg-[#2c6e49] border border-[#fbf7ec] rounded px-1 text-[7px] font-black text-[#fbf7ec] leading-tight shadow">
                        Lv.{wild.level}
                      </div>
                      <QwenSvgView
                        speciesId={wild.speciesId}
                        angle="front"
                        wireframe={wireframe}
                        animState="walk"
                        className="w-[145%] h-[145%] drop-shadow-[0_2px_3px_rgba(29,33,31,0.5)]"
                      />
                    </div>
                  ))}

                {npcs
                  .filter((n) => inView(n.x, n.y))
                  .map((npc) => {
                    const hasQuest = activeQuestNpcIds.has(npc.id);
                    return (
                      <div
                        key={npc.id}
                        onClick={(ev) => {
                          ev.stopPropagation();
                          onSelectNpc(npc.id);
                        }}
                        style={{
                          left: `${((npc.x - camX) / viewCols) * 100}%`,
                          top: `${((npc.y - camY) / viewRows) * 100}%`,
                          width: `${(1 / viewCols) * 100}%`,
                          height: `${(1 / viewRows) * 100}%`,
                        }}
                        className="absolute pointer-events-auto cursor-pointer flex items-center justify-center"
                        title={`Talk to ${npc.name}`}
                      >
                        {(npc.isUnique || npc.role !== 'CITIZEN' || hasQuest) && (
                          <div
                            className={`absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap border border-[#1d211f] rounded px-1 text-[7px] font-black leading-tight ${
                              hasQuest
                                ? 'bg-[#d49a2a] text-[#1d211f]'
                                : 'bg-[#fbf7ec] text-[#1d211f]'
                            }`}
                          >
                            {hasQuest ? '! ' : ''}
                            {npc.name.startsWith('Prof.') ? npc.name : npc.name.split(' ')[0]}
                          </div>
                        )}
                        <QwenSvgView
                          actorId={npc.spriteSheetId}
                          angle={dirToAngle(npc.facing)}
                          wireframe={wireframe}
                          animState="idle"
                          className="w-[130%] h-[130%]"
                        />
                      </div>
                    );
                  })}

                {trainers
                  .filter((tr) => inView(tr.x, tr.y))
                  .map((tr) => {
                    const defeated = state.defeatedTrainers.includes(tr.id);
                    return (
                      <div
                        key={tr.id}
                        style={{
                          left: `${((tr.x - camX) / viewCols) * 100}%`,
                          top: `${((tr.y - camY) / viewRows) * 100}%`,
                          width: `${(1 / viewCols) * 100}%`,
                          height: `${(1 / viewRows) * 100}%`,
                        }}
                        className="absolute flex items-center justify-center"
                      >
                        {!defeated && (
                          <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap px-1 rounded bg-[#c94a29] border border-[#fbf7ec] text-[6.8px] font-black text-[#fbf7ec] shadow">
                            SPAR
                          </span>
                        )}
                        <QwenSvgView
                          actorId={tr.spriteSheetId}
                          angle={dirToAngle(tr.facing)}
                          wireframe={wireframe}
                          animState="idle"
                          className="w-[130%] h-[130%]"
                        />
                      </div>
                    );
                  })}
              </>
            )}

          {/* Player Actor */}
          <div
            style={{
              left: `${((playerX - camX) / viewCols) * 100}%`,
              top: `${((playerY - camY) / viewRows) * 100}%`,
              width: `${(1 / viewCols) * 100}%`,
              height: `${(1 / viewRows) * 100}%`,
            }}
            className={`absolute flex items-center justify-center transition-all duration-100 ${
              state.usingBike && !interior ? 'ring-2 ring-[#d49a2a] rounded-md' : ''
            }`}
          >
            <QwenSvgView
              actorId="player"
              angle={playerAngle}
              wireframe={wireframe}
              animState={isWalking ? 'walk' : 'idle'}
              className="w-[138%] h-[138%] drop-shadow-[0_2px_4px_rgba(29,33,31,0.65)]"
            />
          </div>
        </div>

          {/* Live Mesh Quest Corner Badge */}
          {!interior && hasActiveConvergenceEvent && (
            <div className="absolute bottom-2 right-2 px-2 py-0.5 rounded bg-[#c94a29] border-2 border-[#d49a2a] text-[9.5px] font-black text-[#fbf7ec] flex items-center gap-1 pointer-events-none shadow">
              <Radio className="w-3 h-3" /> MESH QUEST
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
