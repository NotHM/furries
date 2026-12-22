import React from 'react';
import { Compass, Lock, MapPin, Navigation, Radio, X } from 'lucide-react';
import { SF_ZONES_DB } from '../data/sfWorld';
import type { MeshUiState } from '../mesh/bleMeshAndSync';
import type { GameState } from '../types/core';
import { QwenSvgView } from './QwenSvgView';

interface SfBayWorldMapModalProps {
  state: GameState;
  meshState: MeshUiState;
  onClose: () => void;
  onGlideToHub: (hubId: string) => void;
  onTravelDebugOrPortal: (zoneId: string) => void;
}

/** Per-hub custom label offsets so zero city titles collide on the Bay chart! */
const LABEL_OFFSETS: Record<string, { dx: number; dy: number; anchor: 'start' | 'middle' | 'end' }> = {
  mttam_apex_spire: { dx: 0, dy: -3.2, anchor: 'middle' },
  sausalito_dockside: { dx: -3.2, dy: 0.8, anchor: 'end' },
  alcatraz_atoll: { dx: 0, dy: -3.2, anchor: 'middle' },
  berkeley_canopy: { dx: 3.4, dy: 0.6, anchor: 'start' },
  oakland_merritt: { dx: 3.4, dy: 1.0, anchor: 'start' },
  sf_embarcadero: { dx: 0, dy: 4.5, anchor: 'middle' },
  sf_twinpeaks: { dx: -3.4, dy: 0.6, anchor: 'end' },
  daly_mesa: { dx: -3.2, dy: 1.2, anchor: 'end' },
  pacifica_cove: { dx: -3.2, dy: 1.2, anchor: 'end' },
  paloalto_citadel: { dx: -3.2, dy: 1.2, anchor: 'end' },
  sanjose_basin: { dx: 0, dy: -3.2, anchor: 'middle' },
};

export const SfBayWorldMapModal: React.FC<SfBayWorldMapModalProps> = ({
  state,
  meshState,
  onClose,
  onGlideToHub,
  onTravelDebugOrPortal,
}) => {
  const currentZone = SF_ZONES_DB.find((z) => z.id === state.zoneId);
  const visited = state.visitedZones ?? ['pacifica_cove'];
  const canGlide = state.unlockedHms.includes('GLIDE') && !state.gauntletLocked;
  const freeRoam = Boolean(state.freeRoamMapJump);
  const questZones = new Set((state.activeQuests ?? []).map((q) => q.targetZoneId));

  const tryTravel = (zoneId: string, isHub: boolean) => {
    if (zoneId === state.zoneId) return;
    if (state.gauntletLocked) return;
    if (freeRoam) {
      onTravelDebugOrPortal(zoneId);
      return;
    }
    if (isHub && canGlide && visited.includes(zoneId)) {
      onGlideToHub(zoneId);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-[#1d211f]/80 flex items-center justify-center p-2.5">
      <div className="rpg-parchment w-full max-w-3xl max-h-[92vh] overflow-y-auto rounded-xl overflow-hidden flex flex-col">
        <div className="px-4 py-2.5 bg-[#232826] border-b-2 border-[#1d211f] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[#f5efe0]">
            <Compass className="w-5 h-5 text-[#d49a2a]" />
            <div>
              <h2 className="text-sm font-black tracking-wide">SF BAY AREA NAUTICAL &amp; TRAIL CHART</h2>
              <p className="text-[10px] text-[#eae0c8]">
                11 Hubs · 25 Routes · 10 Dungeons · {visited.length}/46 Discovered
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Map"
            className="p-1.5 rounded bg-[#c94a29] hover:bg-[#b53f21] text-[#fbf7ec] border border-[#1d211f]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-3.5 space-y-3 bg-[#efe4cb]">
          {/* Daylight Nautical Chart SVG */}
          <div className="relative rounded-lg border-2 border-[#1d211f] bg-[#64a6bd] overflow-hidden shadow-inner">
            <svg viewBox="0 0 100 100" className="w-full h-72 sm:h-80">
              <rect width="100" height="100" fill="#6ca9bf" />
              {/* Marin County */}
              <polygon points="6,3 45,3 43,27 29,33 13,29" fill="#b7cfa6" stroke="#2c6e49" strokeWidth="0.7" />
              {/* SF Peninsula */}
              <polygon points="16,41 40,41 45,58 58,76 62,92 26,90 17,68" fill="#c7d9b8" stroke="#2c6e49" strokeWidth="0.7" />
              {/* East Bay & South Bay */}
              <polygon points="54,18 94,18 95,97 62,97 58,76 54,48" fill="#b7cfa6" stroke="#2c6e49" strokeWidth="0.7" />
              {/* Alcatraz & Treasure Island */}
              <rect x="40" y="33" width="4" height="3" fill="#b8afa0" stroke="#1d211f" strokeWidth="0.4" />
              <rect x="46" y="36" width="4" height="3" fill="#d8d3c5" stroke="#1d211f" strokeWidth="0.4" />
              {/* Bridges */}
              <line x1="31" y1="31" x2="31" y2="42" stroke="#c94a29" strokeWidth="1.8" />
              <line x1="39" y1="45" x2="57" y2="45" stroke="#6b705c" strokeWidth="1.2" />
              <line x1="42" y1="63" x2="58" y2="63" stroke="#6b705c" strokeWidth="0.9" />
              <line x1="55" y1="72" x2="65" y2="70" stroke="#6b705c" strokeWidth="0.9" />

              {/* Region Labels */}
              <text x="5" y="16" fill="#e6f4f7" fontSize="2.9" fontFamily="monospace" fontWeight="900">PACIFIC</text>
              <text x="41" y="54" fill="#e6f4f7" fontSize="2.5" fontFamily="monospace" fontWeight="900">SF BAY</text>
              <text x="72" y="25" fill="#2c6e49" fontSize="2.9" fontFamily="monospace" fontWeight="900">EAST BAY</text>
              <text x="70" y="92" fill="#2c6e49" fontSize="2.9" fontFamily="monospace" fontWeight="900">SOUTH BAY</text>
              <text x="14" y="8" fill="#1d211f" fontSize="2.6" fontFamily="monospace" fontWeight="900">MARIN / MT. TAM</text>

              {SF_ZONES_DB.map((z) => {
                const isHere = z.id === state.zoneId;
                const isHub = z.kind === 'SMALL_TOWN' || z.kind === 'MAJOR_CITY' || z.kind === 'ENDGAME_HUB';
                const isDungeon = z.kind === 'DUNGEON';
                const isVisited = visited.includes(z.id);
                const hasQuest = questZones.has(z.id);
                const r = isHere ? 2.7 : isHub ? 2.0 : isDungeon ? 1.5 : 1.05;
                const fill = isHere
                  ? '#d49a2a'
                  : z.kind === 'ENDGAME_HUB'
                  ? '#c94a29'
                  : isHub
                  ? isVisited
                    ? '#1d6f8a'
                    : '#8c867c'
                  : isDungeon
                  ? '#9c4221'
                  : '#fbf7ec';
                const offset = LABEL_OFFSETS[z.id] ?? { dx: 0, dy: -2.8, anchor: 'middle' as const };

                return (
                  <g
                    key={z.id}
                    onClick={() => tryTravel(z.id, isHub)}
                    className={freeRoam || (isHub && canGlide && isVisited) ? 'cursor-pointer' : 'cursor-default'}
                  >
                    <circle cx={z.bayCoords.x} cy={z.bayCoords.y} r={r} fill={fill} stroke="#1d211f" strokeWidth="0.55" />
                    {isHere && (
                      <circle cx={z.bayCoords.x} cy={z.bayCoords.y} r="4.3" fill="none" stroke="#c94a29" strokeWidth="0.7">
                        <animate attributeName="r" values="3;5.2;3" dur="1.2s" repeatCount="indefinite" />
                      </circle>
                    )}
                    {hasQuest && (
                      <circle cx={z.bayCoords.x + 2.2} cy={z.bayCoords.y - 2.2} r="1.4" fill="#d49a2a" stroke="#1d211f" strokeWidth="0.35" />
                    )}
                    {isHub && (
                      <text
                        x={z.bayCoords.x + offset.dx}
                        y={z.bayCoords.y + offset.dy}
                        textAnchor={offset.anchor}
                        fill="#1d211f"
                        fontSize="2.35"
                        fontFamily="monospace"
                        fontWeight="900"
                        stroke="#fbf7ec"
                        strokeWidth="0.65"
                        paintOrder="stroke"
                      >
                        {z.name.replace('SF ', '').replace(' Apex Spire', '').replace(' Dockside', '')}
                      </text>
                    )}
                  </g>
                );
              })}
            </svg>
          </div>

          {/* Current Zone Card & Travel Mode */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
            <div className="p-2.5 rounded-lg bg-[#fbf7ec] border-2 border-[#1d211f] space-y-1.5">
              {currentZone && (
                <QwenSvgView
                  locationId={currentZone.id}
                  className="w-full h-14 rounded overflow-hidden border border-[#1d211f]"
                />
              )}
              <div className="flex items-center gap-1.5 text-[#c94a29] font-black">
                <MapPin className="w-3.5 h-3.5" />
                <span>{currentZone?.name}</span>
              </div>
              <div className="text-[11px] font-bold text-[#1d211f]">{currentZone?.sfLandmark}</div>
              <div className="text-[10px] font-semibold text-[#545047]">{currentZone?.ambientLore}</div>
            </div>

            <div className="p-2.5 rounded-lg bg-[#fbf7ec] border-2 border-[#1d211f] space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-black text-[#1d6f8a] flex items-center gap-1">
                  <Navigation className="w-3.5 h-3.5" /> Fast Travel
                </span>
                <span className="px-1.5 py-0.5 rounded text-[9px] font-black bg-[#eae0c8] border border-[#1d211f] text-[#1d211f]">
                  {freeRoam ? 'FREE-ROAM ON' : canGlide ? 'HM02 GLIDE' : 'WALKING'}
                </span>
              </div>
              <div className="text-[11px] font-semibold text-[#3f3b33]">
                {freeRoam
                  ? 'Free-Roam Map Jump is enabled in Settings. Tap any hub to jump directly.'
                  : canGlide
                  ? 'HM02 Glide unlocked! Tap any previously visited Bay hub below to fly over.'
                  : 'Explore routes on foot to discover hubs! Unlock Badge 3 (HM02 Glide) or toggle Free-Roam Map Jump in Settings.'}
              </div>
              <div className="text-[10px] font-bold text-[#2c6e49] flex items-center gap-1">
                <Radio className="w-3 h-3" /> BLE Mesh Peers Nearby: {meshState.peers.length}
              </div>
            </div>
          </div>

          {/* Hub Directory */}
          <div>
            <div className="text-[11px] font-black text-[#1d211f] mb-1.5">
              SF BAY HUBS (Orange dot = active quest target)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
              {SF_ZONES_DB.filter(
                (z) => z.kind === 'SMALL_TOWN' || z.kind === 'MAJOR_CITY' || z.kind === 'ENDGAME_HUB'
              ).map((hub) => {
                const conquered = hub.gymBadgeIndex ? state.badges.includes(hub.gymBadgeIndex) : false;
                const isVisited = visited.includes(hub.id);
                const unlocked = freeRoam || (canGlide && isVisited);
                const isHere = hub.id === state.zoneId;
                return (
                  <button
                    key={hub.id}
                    type="button"
                    disabled={!unlocked || isHere}
                    onClick={() => tryTravel(hub.id, true)}
                    className={`text-left p-2 rounded-lg border-2 text-[11px] transition ${
                      isHere
                        ? 'bg-[#d49a2a] border-[#1d211f] text-[#1d211f]'
                        : unlocked
                        ? 'bg-[#fbf7ec] hover:bg-[#e5d9bc] border-[#1d211f] text-[#1d211f]'
                        : 'bg-[#dfd5be] border-[#8c8475] text-[#666055] opacity-80 cursor-not-allowed'
                    }`}
                  >
                    <div className="font-black truncate flex items-center justify-between gap-1">
                      <span className="truncate">{hub.name}</span>
                      {questZones.has(hub.id) && (
                        <span className="w-2 h-2 rounded-full bg-[#c94a29] shrink-0" />
                      )}
                    </div>
                    <div className="text-[10px] font-bold flex justify-between mt-0.5">
                      <span>
                        {hub.gymBadgeIndex
                          ? `Badge ${hub.gymBadgeIndex}${conquered ? ' ✓' : ''}`
                          : hub.kind === 'ENDGAME_HUB'
                          ? '5-Boss'
                          : 'Town'}
                      </span>
                      <span className="flex items-center gap-0.5">
                        {isHere ? (
                          'HERE'
                        ) : unlocked ? (
                          freeRoam ? 'JUMP' : 'GLIDE'
                        ) : (
                          <>
                            <Lock className="w-2.5 h-2.5" /> {isVisited ? 'HM02' : 'NEW'}
                          </>
                        )}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
