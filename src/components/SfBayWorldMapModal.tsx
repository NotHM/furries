import React from 'react';
import { Compass, MapPin, Navigation, Radio, X } from 'lucide-react';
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

export const SfBayWorldMapModal: React.FC<SfBayWorldMapModalProps> = ({
  state,
  meshState,
  onClose,
  onGlideToHub,
  onTravelDebugOrPortal,
}) => {
  const currentZone = SF_ZONES_DB.find((z) => z.id === state.zoneId);
  const canGlide = state.unlockedHms.includes('GLIDE') && !state.gauntletLocked;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/90 flex items-center justify-center p-2">
      <div className="retro-frame w-full max-w-2xl max-h-[92vh] overflow-y-auto rounded-xl p-3 space-y-3">
        <div className="flex items-center justify-between border-b border-sky-500/30 pb-2">
          <div className="flex items-center gap-2">
            <Compass className="w-5 h-5 text-orange-400" />
            <div>
              <h2 className="text-sm font-black tracking-wider text-sky-300">
                8-BIT SAN FRANCISCO BAY AREA TOPO MAP
              </h2>
              <p className="text-[11px] text-slate-400">
                11 Hubs • 25 Connecting Bay Routes • 10 Multi-Floor Dungeons
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close Map"
            className="p-1.5 rounded bg-slate-800 hover:bg-slate-700 text-slate-200"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 8-Bit Stylized SF Bay Area SVG Geography */}
        <div className="relative rounded-lg border-2 border-sky-600/50 bg-[#082f49] overflow-hidden">
          <svg viewBox="0 0 100 100" className="w-full h-64 sm:h-72 pixelated">
            {/* Pacific Ocean & SF Bay Water */}
            <rect width="100" height="100" fill="#075985" />
            {/* Marin County / Mt. Tamalpais North Landmass */}
            <polygon points="8,4 44,4 42,26 30,32 14,28" fill="#14532d" stroke="#22c55e" strokeWidth="0.6" />
            {/* SF Peninsula + Pacifica + Palo Alto */}
            <polygon points="16,42 40,42 44,58 58,76 62,92 26,90 18,68" fill="#166534" stroke="#4ade80" strokeWidth="0.6" />
            {/* East Bay (Berkeley, Oakland, Fremont) & South Bay (San Jose) */}
            <polygon points="54,18 92,18 94,96 62,96 58,76 54,48" fill="#15803d" stroke="#4ade80" strokeWidth="0.6" />
            {/* Alcatraz & Treasure Island */}
            <rect x="40" y="33" width="4" height="3" fill="#b45309" stroke="#fde047" strokeWidth="0.4" />
            <rect x="46" y="36" width="4" height="3" fill="#64748b" stroke="#cbd5e1" strokeWidth="0.4" />
            {/* Golden Gate Bridge (International Orange!) */}
            <line x1="31" y1="31" x2="31" y2="42" stroke="#ea580c" strokeWidth="1.6" />
            {/* SF-Oakland Bay Bridge */}
            <line x1="39" y1="45" x2="57" y2="45" stroke="#94a3b8" strokeWidth="1.2" />
            {/* San Mateo & Dumbarton Bridges */}
            <line x1="42" y1="63" x2="58" y2="63" stroke="#94a3b8" strokeWidth="0.9" />
            <line x1="55" y1="72" x2="65" y2="70" stroke="#94a3b8" strokeWidth="0.9" />

            {/* Region Labels */}
            <text x="5" y="16" fill="#7dd3fc" fontSize="3.1" fontFamily="monospace" fontWeight="bold">PACIFIC</text>
            <text x="41" y="55" fill="#bae6fd" fontSize="2.7" fontFamily="monospace">SF BAY</text>
            <text x="68" y="25" fill="#bbf7d0" fontSize="3" fontFamily="monospace">EAST BAY</text>
            <text x="68" y="88" fill="#bbf7d0" fontSize="3" fontFamily="monospace">SOUTH BAY</text>
            <text x="15" y="9" fill="#fde047" fontSize="2.9" fontFamily="monospace">MARIN / MT. TAM</text>

            {/* Plot all 46 Zones */}
            {SF_ZONES_DB.map((z) => {
              const isHere = z.id === state.zoneId;
              const isHub = z.kind === 'SMALL_TOWN' || z.kind === 'MAJOR_CITY' || z.kind === 'ENDGAME_HUB';
              const isDungeon = z.kind === 'DUNGEON';
              const r = isHere ? 2.8 : isHub ? 2.1 : isDungeon ? 1.6 : 1.1;
              const fill = isHere
                ? '#facc15'
                : z.kind === 'ENDGAME_HUB'
                ? '#f43f5e'
                : isHub
                ? '#38bdf8'
                : isDungeon
                ? '#c084fc'
                : '#cbd5e1';

              return (
                <g
                  key={z.id}
                  onClick={() => (isHub && canGlide ? onGlideToHub(z.id) : onTravelDebugOrPortal(z.id))}
                  className="cursor-pointer"
                >
                  <circle cx={z.bayCoords.x} cy={z.bayCoords.y} r={r} fill={fill} stroke="#020617" strokeWidth="0.5" />
                  {isHere && (
                    <circle cx={z.bayCoords.x} cy={z.bayCoords.y} r="4.5" fill="none" stroke="#fde047" strokeWidth="0.7">
                      <animate attributeName="r" values="3;5.5;3" dur="1.1s" repeatCount="indefinite" />
                    </circle>
                  )}
                  {isHub && (
                    <text
                      x={z.bayCoords.x}
                      y={z.bayCoords.y - 2.6}
                      textAnchor="middle"
                      fill="#ffffff"
                      fontSize="2.4"
                      fontFamily="monospace"
                      fontWeight="bold"
                      stroke="#020617"
                      strokeWidth="0.4"
                      paintOrder="stroke"
                    >
                      {z.name.replace('SF ', '').slice(0, 11)}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>

        {/* Current Zone + Pure SVG Landmark Card + Physical GPS / BLE Mesh Status */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
          <div className="p-2.5 rounded bg-slate-900 border border-slate-700 space-y-1.5">
            {currentZone && (
              <QwenSvgView
                locationId={currentZone.id}
                className="w-full h-14 rounded overflow-hidden border border-sky-500/40"
              />
            )}
            <div className="flex items-center gap-1.5 text-amber-300 font-bold">
              <MapPin className="w-3.5 h-3.5" />
              <span>{currentZone?.name}</span>
            </div>
            <div className="text-[11px] text-slate-300">{currentZone?.sfLandmark}</div>
            <div className="text-[10px] text-slate-400">{currentZone?.ambientLore}</div>
          </div>

          <div className="p-2.5 rounded bg-slate-900 border border-slate-700 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-bold text-sky-300 flex items-center gap-1">
                <Navigation className="w-3.5 h-3.5" /> Travel Mode
              </span>
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-900/70 text-emerald-300">
                {meshState.location.mode === 'PHYSICAL_GPS_SYNC' ? 'GPS SYNC ON' : 'GAMEPAD FREE-ROAM'}
              </span>
            </div>
            <div className="text-[11px] text-slate-300">
              {meshState.location.mode === 'PHYSICAL_GPS_SYNC'
                ? meshState.location.distanceNote || 'GPS synced to SF Bay coordinates'
                : 'Preferred mode: explore freely with Gamepad, D-Pad, or tap any Bay hub below!'}
            </div>
            <div className="text-[10px] text-pink-300 flex items-center gap-1">
              <Radio className="w-3 h-3" /> BLE Mesh Peers Nearby: {meshState.peers.length}
            </div>
          </div>
        </div>

        {/* Quick Hub Jump / HM02 Glide Grid */}
        <div>
          <div className="text-[11px] font-bold text-slate-300 mb-1.5">
            BAY AREA HUBS & LANDMARKS (Tap any hub to travel / HM02 Glide):
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
            {SF_ZONES_DB.filter(
              (z) => z.kind === 'SMALL_TOWN' || z.kind === 'MAJOR_CITY' || z.kind === 'ENDGAME_HUB'
            ).map((hub) => {
              const conquered = hub.gymBadgeIndex ? state.badges.includes(hub.gymBadgeIndex) : false;
              return (
                <button
                  key={hub.id}
                  onClick={() => (canGlide ? onGlideToHub(hub.id) : onTravelDebugOrPortal(hub.id))}
                  className={`text-left p-2 rounded border text-[11px] transition ${
                    hub.id === state.zoneId
                      ? 'bg-sky-900/60 border-amber-400 text-amber-200'
                      : 'bg-slate-900 hover:bg-slate-800 border-slate-700 text-slate-200'
                  }`}
                >
                  <div className="font-bold truncate">{hub.name}</div>
                  <div className="text-[10px] text-slate-400 flex justify-between">
                    <span>
                      {hub.gymBadgeIndex
                        ? `Badge ${hub.gymBadgeIndex}${conquered ? ' ✓' : ''}`
                        : hub.kind === 'ENDGAME_HUB'
                        ? '5-Boss Gauntlet'
                        : 'Town'}
                    </span>
                    <span className="text-sky-400">{canGlide ? 'GLIDE' : 'GO'}</span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
