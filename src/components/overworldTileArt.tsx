import React from 'react';
import type { BuildingArchStyle, TileKind, ZoneBuilding, ZoneProp } from '../types/core';

export const OVERWORLD_TILE_PX = 32;
const INK = '#1d211f';

function getZoneGrassPalette(zoneId: string, biome: string): [string, string, string] {
  if (zoneId === 'pacifica_cove' || biome === 'COAST') return ['#5f9e6f', '#4e8b5f', '#a7d6a5'];
  if (zoneId === 'berkeley_canopy' || biome === 'FOREST') return ['#467f52', '#396b44', '#8cc991'];
  if (zoneId === 'oakland_merritt') return ['#639a73', '#528761', '#b4d8b3'];
  if (zoneId === 'sf_twinpeaks') return ['#7ca159', '#6b8f4b', '#c6df9c'];
  if (zoneId === 'sanjose_basin') return ['#8ea757', '#7b9349', '#d2e29d'];
  return ['#5c9866', '#4d8557', '#9dd19f'];
}

export function renderOverworldTileArt(
  tile: TileKind,
  x: number,
  y: number,
  tiles: TileKind[][],
  zoneId: string,
  biome: string,
  switchActive: boolean,
  wireframe: boolean
): React.ReactNode {
  const T = OVERWORLD_TILE_PX;
  const px = x * T;
  const py = y * T;
  const key = `t-${x}-${y}`;

  if (wireframe) {
    const strokeCol =
      tile === 'TALL_GRASS'
        ? '#2c6e49'
        : tile === 'WATER'
        ? '#1d6f8a'
        : tile === 'BUILDING' || tile === 'WALL' || tile === 'TREE'
        ? '#c94a29'
        : tile.startsWith('DOOR_') || tile === 'GAUNTLET_GATE'
        ? '#d49a2a'
        : '#5a635e';
    return (
      <g key={key}>
        <rect x={px} y={py} width={T} height={T} fill="#232826" stroke={strokeCol} strokeWidth="0.9" />
        {(tile === 'BUILDING' || tile === 'WALL' || tile === 'BOULDER') && (
          <line x1={px} y1={py} x2={px + T} y2={py + T} stroke={strokeCol} strokeWidth="0.7" opacity="0.65" />
        )}
      </g>
    );
  }

  const [gLight, gDark, gHi] = getZoneGrassPalette(zoneId, biome);
  const midY = Math.floor(tiles.length / 2) - 1;
  const midX = Math.floor((tiles[0]?.length ?? 20) / 2) - 1;

  // Castro rainbow crosswalk stripe on Twin Peaks main avenue
  if (zoneId === 'sf_twinpeaks' && tile === 'PATH' && y === midY && x >= midX - 2 && x <= midX + 3) {
    const stripes = ['#c94a29', '#d97706', '#d49a2a', '#2c6e49', '#1d6f8a', '#6d4c7d'];
    return (
      <g key={key}>
        <rect x={px} y={py} width={T} height={T} fill="#434a47" />
        {stripes.map((c, idx) => (
          <rect key={c} x={px} y={py + idx * 5.2} width={T} height="4.4" fill={c} opacity="0.9" />
        ))}
      </g>
    );
  }

  switch (tile) {
    case 'GRASS':
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill={(x + y) % 2 === 0 ? gLight : gDark} />
          {(x * 7 + y * 11) % 5 === 0 && (
            <path
              d={`M${px + 7},${py + 21} l2,-5 l2,5 M${px + 20},${py + 12} l2,-4 l2,4`}
              stroke={gHi}
              strokeWidth="1.4"
              fill="none"
              opacity="0.65"
            />
          )}
        </g>
      );
    case 'TALL_GRASS':
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill="#2c6e49" />
          <path
            d={`M${px + 5},${py + 28} Q${px + 8},${py + 11} ${px + 4},${py + 5} M${px + 13},${py + 28} Q${px + 17},${py + 8} ${px + 14},${py + 4} M${px + 22},${py + 28} Q${px + 25},${py + 11} ${px + 27},${py + 6}`}
            stroke="#82c287"
            strokeWidth="2.8"
            strokeLinecap="round"
            fill="none"
          />
          <path
            d={`M${px + 9},${py + 28} L${px + 10},${py + 12} M${px + 19},${py + 28} L${px + 20},${py + 11}`}
            stroke="#d4ebd1"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      );
    case 'PATH':
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill={biome === 'CITY' ? '#ddd4be' : '#e6dac0'} />
          <rect x={px + 4} y={py + 6} width="6" height="3.5" rx="1" fill="#cbbda0" opacity="0.65" />
          <rect x={px + 18} y={py + 20} width="7" height="3.5" rx="1" fill="#cbbda0" opacity="0.55" />
        </g>
      );
    case 'SAND':
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill="#f0dfa8" />
          <circle cx={px + 8} cy={py + 10} r="1.4" fill="#c79e54" opacity="0.5" />
          <circle cx={px + 22} cy={py + 21} r="1.5" fill="#c79e54" opacity="0.5" />
        </g>
      );
    case 'WATER': {
      // 4-bit shoreline foam bitmasking wherever water meets non-water!
      const isLand = (nx: number, ny: number) => {
        const t = tiles[ny]?.[nx];
        return Boolean(t && t !== 'WATER');
      };
      const nLand = isLand(x, y - 1);
      const sLand = isLand(x, y + 1);
      const wLand = isLand(x - 1, y);
      const eLand = isLand(x + 1, y);
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill="#1d6f8a" />
          <path
            d={`M${px + 3},${py + 11} Q${px + 10},${py + 7} ${px + 16},${py + 11} T${px + 29},${py + 11}`}
            stroke="#c6e4ed"
            strokeWidth="1.8"
            fill="none"
            opacity="0.68"
          >
            <animateTransform attributeName="transform" type="translate" values="-2 0; 2 0; -2 0" dur="2.5s" repeatCount="indefinite" />
          </path>
          <path d={`M${px + 5},${py + 22} Q${px + 14},${py + 19} ${px + 22},${py + 22}`} stroke="#e6f4f7" strokeWidth="1.4" fill="none" opacity="0.45" />
          {nLand && <rect x={px} y={py} width={T} height="4" fill="#e6f4f7" opacity="0.82" />}
          {sLand && <rect x={px} y={py + T - 4} width={T} height="4" fill="#e6f4f7" opacity="0.82" />}
          {wLand && <rect x={px} y={py} width="4" height={T} fill="#e6f4f7" opacity="0.82" />}
          {eLand && <rect x={px + T - 4} y={py} width="4" height={T} fill="#e6f4f7" opacity="0.82" />}
        </g>
      );
    }
    case 'BRIDGE':
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill="#9c6639" />
          <rect x={px} y={py} width={T} height="5" fill="#c94a29" />
          <rect x={px} y={py + T - 5} width={T} height="5" fill="#c94a29" />
          <line x1={px + 8} y1={py + 5} x2={px + 8} y2={py + T - 5} stroke="#6b4226" strokeWidth="1.8" />
          <line x1={px + 16} y1={py + 5} x2={px + 16} y2={py + T - 5} stroke="#6b4226" strokeWidth="1.8" />
          <line x1={px + 24} y1={py + 5} x2={px + 24} y2={py + T - 5} stroke="#6b4226" strokeWidth="1.8" />
        </g>
      );
    case 'TREE':
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill={gDark} />
          <ellipse cx={px + 16} cy={py + 28} rx="10" ry="3.2" fill={INK} opacity="0.24" />
          <rect x={px + 13} y={py + 20} width="6" height="9" fill="#6b4226" stroke={INK} strokeWidth="0.8" />
          <polygon points={`${px + 16},${py + 2} ${px + 29},${py + 16} ${px + 3},${py + 16}`} fill="#2c6e49" stroke={INK} strokeWidth="1.2" />
          <polygon points={`${px + 16},${py + 9} ${px + 28},${py + 23} ${px + 4},${py + 23}`} fill="#3b8259" stroke={INK} strokeWidth="1.2" />
        </g>
      );
    case 'WALL':
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill="#625c53" stroke="#36322d" strokeWidth="1" />
          <line x1={px} y1={py + 16} x2={px + T} y2={py + 16} stroke="#36322d" strokeWidth="1.3" />
          <line x1={px + 16} y1={py} x2={px + 16} y2={py + 16} stroke="#36322d" strokeWidth="1.3" />
          <line x1={px + 8} y1={py + 16} x2={px + 8} y2={py + T} stroke="#36322d" strokeWidth="1.3" />
        </g>
      );
    case 'BUILDING':
      // Base footprint tile (whole-building facade is drawn in dedicated layer above)
      return <rect key={key} x={px} y={py} width={T} height={T} fill="#eae0c8" />;
    case 'DOOR_HEAL':
    case 'DOOR_MART':
    case 'DOOR_GYM':
    case 'DOOR_LAB':
    case 'DOOR_SPECIAL':
    case 'GAUNTLET_GATE':
      // Drawn inside facade overlay; keep base path clean so footsteps blend in
      return <rect key={key} x={px} y={py} width={T} height={T} fill="#eae0c8" />;
    case 'WARP_PAD':
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill="#3d3932" />
          <circle cx={px + 16} cy={py + 16} r="11" fill="none" stroke="#1d6f8a" strokeWidth="2.4" strokeDasharray="5 3">
            <animateTransform attributeName="transform" type="rotate" from={`0 ${px + 16} ${py + 16}`} to={`360 ${px + 16} ${py + 16}`} dur="3s" repeatCount="indefinite" />
          </circle>
          <circle cx={px + 16} cy={py + 16} r="4.5" fill="#d49a2a" stroke={INK} strokeWidth="1" />
        </g>
      );
    case 'WARP_EXIT':
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill="#e6dac0" />
          <rect x={px + 5} y={py + 5} width={T - 10} height={T - 10} rx="4" fill="#d49a2a" stroke={INK} strokeWidth="1.2" opacity="0.9">
            <animate attributeName="opacity" values="0.65;1;0.65" dur="1.6s" repeatCount="indefinite" />
          </rect>
        </g>
      );
    case 'BOULDER':
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill="#6e685e" />
          <polygon
            points={`${px + 8},${py + 6} ${px + 24},${py + 6} ${px + 28},${py + 18} ${px + 22},${py + 27} ${px + 8},${py + 26} ${px + 4},${py + 15}`}
            fill="#b5ad9e"
            stroke={INK}
            strokeWidth="1.8"
          />
        </g>
      );
    case 'CUT_VINE':
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill={gDark} />
          <path d={`M${px + 4},${py + 27} C${px + 10},${py + 6} ${px + 22},${py + 26} ${px + 28},${py + 5}`} stroke="#82c287" strokeWidth="3.8" fill="none" strokeLinecap="round" />
          <circle cx={px + 12} cy={py + 13} r="3" fill="#c94a29" />
        </g>
      );
    case 'SWITCH_PLATE':
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill="#4d4841" />
          <rect x={px + 5} y={py + 5} width={T - 10} height={T - 10} rx="4" fill={switchActive ? '#2c6e49' : '#d49a2a'} stroke={INK} strokeWidth="1.8" />
        </g>
      );
    case 'SWITCH_DOOR':
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill="#7d2b2b" stroke={INK} strokeWidth="1.2" />
          <line x1={px + 5} y1={py + 5} x2={px + 27} y2={py + 27} stroke="#fbf7ec" strokeWidth="2.6" />
          <line x1={px + 27} y1={py + 5} x2={px + 5} y2={py + 27} stroke="#fbf7ec" strokeWidth="2.6" />
        </g>
      );
    case 'LEDGE_DOWN':
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill={gLight} />
          <rect x={px} y={py + 21} width={T} height="11" fill="#7a5438" stroke={INK} strokeWidth="0.9" />
          <polygon points={`${px + 16},${py + 20} ${px + 9},${py + 11} ${px + 23},${py + 11}`} fill="#d49a2a" stroke={INK} strokeWidth="1" />
        </g>
      );
    case 'STAIRS_UP':
    case 'STAIRS_DOWN':
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill="#3d3932" />
          <rect x={px + 4} y={py + 5} width="24" height="5" fill="#d49a2a" />
          <rect x={px + 7} y={py + 13} width="18" height="5" fill="#b88424" />
          <rect x={px + 10} y={py + 21} width="12" height="5" fill="#9c6f1d" />
        </g>
      );
    case 'FLOOR_CAVE':
      return <rect key={key} x={px} y={py} width={T} height={T} fill={(x + y) % 2 === 0 ? '#787166' : '#6c655b'} />;
    case 'DARK_FLOOR':
      return <rect key={key} x={px} y={py} width={T} height={T} fill="#2e2b26" />;
    case 'FLOOR_TECH':
    default:
      return (
        <g key={key}>
          <rect x={px} y={py} width={T} height={T} fill={(x + y) % 2 === 0 ? '#e3dfd3' : '#d8d3c5'} stroke="#c4beb0" strokeWidth="0.7" />
          <circle cx={px + 16} cy={py + 16} r="1.4" fill="#1d6f8a" opacity="0.35" />
        </g>
      );
  }
}

export function renderBuildingFacade(b: ZoneBuilding, wireframe: boolean): React.ReactNode {
  const T = OVERWORLD_TILE_PX;
  const x = b.x * T;
  const y = b.y * T;
  const w = b.width * T;
  const h = b.height * T;
  const dx = b.doorX * T;
  const dy = b.doorY * T;

  if (wireframe) {
    return (
      <g key={b.id}>
        <rect x={x + 2} y={y + 2} width={w - 4} height={h - 4} fill="none" stroke="#c94a29" strokeWidth="1.6" />
        <text x={x + w / 2} y={y + h / 2} textAnchor="middle" fill="#fbf7ec" fontFamily="monospace" fontSize="8" fontWeight="900">
          {b.name}
        </text>
      </g>
    );
  }

  const style: BuildingArchStyle =
    b.archStyle ??
    (b.kind === 'HEAL'
      ? 'CLINIC'
      : b.kind === 'MART'
      ? 'BODEGA'
      : b.kind === 'LAB'
      ? 'LAB_DOME'
      : b.kind === 'GYM'
      ? 'GYM_ARENA'
      : b.kind === 'GAUNTLET'
      ? 'COLISEUM'
      : 'VICTORIAN');

  const palettes: Record<BuildingArchStyle, { wall: string; roof: string; trim: string; win: string }> = {
    VICTORIAN: { wall: '#f5efe0', roof: '#c94a29', trim: '#d49a2a', win: '#88b8c9' },
    FERRY_CLOCK: { wall: '#fbf7ec', roof: '#8c7a62', trim: '#1d6f8a', win: '#64a6bd' },
    REDWOOD_LODGE: { wall: '#c79968', roof: '#2c6e49', trim: '#6b4226', win: '#f5efe0' },
    GLASS_TOWER: { wall: '#d8eaf0', roof: '#1d6f8a', trim: '#232826', win: '#64a6bd' },
    STONE_FORTRESS: { wall: '#b8afa0', roof: '#5c554c', trim: '#9c4221', win: '#d49a2a' },
    HOUSEBOAT: { wall: '#eae0c8', roof: '#1d6f8a', trim: '#c94a29', win: '#96cbd9' },
    DOJO: { wall: '#fbf7ec', roof: '#9c4221', trim: '#1d211f', win: '#d49a2a' },
    BODEGA: { wall: '#f5efe0', roof: '#1d6f8a', trim: '#d49a2a', win: '#c6e4ed' },
    CLINIC: { wall: '#fbf7ec', roof: '#c94a29', trim: '#2c6e49', win: '#96cbd9' },
    GYM_ARENA: { wall: '#eae0c8', roof: '#9c4221', trim: '#d49a2a', win: '#d49a2a' },
    LAB_DOME: { wall: '#f2f0e6', roof: '#2c6e49', trim: '#1d6f8a', win: '#88b8c9' },
    COLISEUM: { wall: '#dcd3c0', roof: '#8c3b4a', trim: '#d49a2a', win: '#f5efe0' },
  };
  const pal = palettes[style];
  const doorLabel =
    b.kind === 'HEAL'
      ? 'CARE'
      : b.kind === 'MART'
      ? 'SHOP'
      : b.kind === 'GYM'
      ? 'GYM'
      : b.kind === 'LAB'
      ? 'LAB'
      : b.kind === 'GAUNTLET'
      ? 'APEX'
      : 'IN';

  // Build crisp non-overlapping plaque width based on label length
  const plaqueText = b.name;
  const plaqueW = Math.max(w - 6, Math.min(w + 54, plaqueText.length * 5.6 + 14));
  const plaqueX = x + w / 2 - plaqueW / 2;

  return (
    <g key={b.id}>
      {/* Contact shadow */}
      <rect x={x + 2} y={y + 6} width={w} height={h - 2} rx="4" fill={INK} opacity="0.2" />
      {/* Main building body */}
      <rect x={x + 2} y={y + 12} width={w - 4} height={h - 14} rx="2" fill={pal.wall} stroke={INK} strokeWidth="2.2" />
      {/* Roof silhouette tailored per archStyle */}
      {style === 'FERRY_CLOCK' ? (
        <>
          <rect x={x} y={y + 4} width={w} height="22" rx="2" fill={pal.roof} stroke={INK} strokeWidth="2" />
          <rect x={x + w / 2 - 14} y={y - 20} width="28" height="30" rx="2" fill={pal.wall} stroke={INK} strokeWidth="2" />
          <circle cx={x + w / 2} cy={y - 8} r="7" fill="#fbf7ec" stroke={INK} strokeWidth="1.6" />
          <line x1={x + w / 2} y1={y - 8} x2={x + w / 2} y2={y - 12} stroke={INK} strokeWidth="1.4" />
          <line x1={x + w / 2} y1={y - 8} x2={x + w / 2 + 4} y2={y - 7} stroke={INK} strokeWidth="1.4" />
        </>
      ) : style === 'LAB_DOME' ? (
        <>
          <path d={`M${x + 6},${y + 24} C${x + 12},${y - 14} ${x + w - 12},${y - 14} ${x + w - 6},${y + 24} Z`} fill={pal.roof} stroke={INK} strokeWidth="2.2" />
          <rect x={x + 2} y={y + 20} width={w - 4} height="8" fill={pal.trim} stroke={INK} strokeWidth="1.5" />
        </>
      ) : style === 'DOJO' ? (
        <polygon points={`${x - 6},${y + 26} ${x + 12},${y + 2} ${x + w - 12},${y + 2} ${x + w + 6},${y + 26}`} fill={pal.roof} stroke={INK} strokeWidth="2.2" />
      ) : style === 'COLISEUM' ? (
        <>
          <rect x={x} y={y + 2} width={w} height="24" rx="4" fill={pal.roof} stroke={INK} strokeWidth="2.4" />
          <ellipse cx={x + w / 2} cy={y + 6} rx={w / 2 - 10} ry="8" fill="#d49a2a" stroke={INK} strokeWidth="1.8" />
        </>
      ) : (
        <>
          <polygon points={`${x - 2},${y + 26} ${x + 10},${y + 2} ${x + w - 10},${y + 2} ${x + w + 2},${y + 26}`} fill={pal.roof} stroke={INK} strokeWidth="2.2" />
          <rect x={x + 2} y={y + 24} width={w - 4} height="5" fill={pal.trim} />
        </>
      )}

      {/* Windows along the facade */}
      {Array.from({ length: Math.max(2, b.width - 1) }).map((_, idx) => {
        const wx = x + 12 + idx * 28;
        if (wx + 16 > x + w - 8) return null;
        if (Math.abs(wx + 8 - (dx + 16)) < 16) return null;
        return (
          <rect
            key={`${b.id}-w-${idx}`}
            x={wx}
            y={y + h - 34}
            width="16"
            height="15"
            rx="2"
            fill={pal.win}
            stroke={INK}
            strokeWidth="1.6"
          />
        );
      })}

      {/* Doorway */}
      <rect x={dx + 3} y={dy + 2} width={T - 6} height={T - 2} rx="3" fill="#232826" stroke={pal.trim} strokeWidth="2.4" />
      <text x={dx + T / 2} y={dy + 19} textAnchor="middle" fill="#fbf7ec" fontFamily="monospace" fontWeight="900" fontSize="7.5">
        {doorLabel}
      </text>

      {/* Non-truncated overhead signboard plaque */}
      <rect x={plaqueX} y={y - 16} width={plaqueW} height="15" rx="4" fill="#fbf7ec" stroke={INK} strokeWidth="1.6" />
      <text x={x + w / 2} y={y - 5.5} textAnchor="middle" fill={INK} fontFamily="monospace" fontWeight="900" fontSize="8">
        {plaqueText}
      </text>
    </g>
  );
}

export function renderZoneProp(prop: ZoneProp, wireframe: boolean): React.ReactNode {
  const T = OVERWORLD_TILE_PX;
  const cx = prop.x * T + T / 2;
  const cy = prop.y * T + T / 2;
  if (wireframe) return null;

  switch (prop.kind) {
    case 'LAMP':
      return (
        <g key={prop.id}>
          <rect x={cx - 2} y={cy - 10} width="4" height="22" fill="#3b423f" stroke={INK} strokeWidth="1" />
          <circle cx={cx} cy={cy - 12} r="5" fill="#f5e6a3" stroke={INK} strokeWidth="1.4" />
        </g>
      );
    case 'BENCH':
      return (
        <g key={prop.id}>
          <rect x={cx - 12} y={cy - 4} width="24" height="9" rx="2" fill="#9c6639" stroke={INK} strokeWidth="1.5" />
          <rect x={cx - 10} y={cy + 5} width="4" height="5" fill="#3b423f" />
          <rect x={cx + 6} y={cy + 5} width="4" height="5" fill="#3b423f" />
        </g>
      );
    case 'FLOWERBED':
      return (
        <g key={prop.id}>
          <rect x={cx - 12} y={cy - 8} width="24" height="16" rx="4" fill="#2c6e49" stroke={INK} strokeWidth="1.4" />
          <circle cx={cx - 5} cy={cy - 1} r="3.2" fill="#c94a29" />
          <circle cx={cx + 4} cy={cy + 2} r="3.2" fill="#d49a2a" />
          <circle cx={cx + 6} cy={cy - 4} r="2.6" fill="#fbf7ec" />
        </g>
      );
    case 'CABLE_CAR':
      return (
        <g key={prop.id}>
          <rect x={cx - 22} y={cy - 12} width="44" height="20" rx="4" fill="#c94a29" stroke={INK} strokeWidth="2" />
          <rect x={cx - 18} y={cy - 8} width="10" height="8" rx="1" fill="#d8eaf0" stroke={INK} strokeWidth="1" />
          <rect x={cx - 5} y={cy - 8} width="10" height="8" rx="1" fill="#d8eaf0" stroke={INK} strokeWidth="1" />
          <rect x={cx + 8} y={cy - 8} width="10" height="8" rx="1" fill="#d8eaf0" stroke={INK} strokeWidth="1" />
          <rect x={cx - 20} y={cy + 2} width="40" height="4" fill="#d49a2a" />
        </g>
      );
    case 'FOUNTAIN':
      return (
        <g key={prop.id}>
          <ellipse cx={cx} cy={cy} rx="18" ry="13" fill="#eae0c8" stroke={INK} strokeWidth="2" />
          <ellipse cx={cx} cy={cy} rx="13" ry="9" fill="#1d6f8a" />
          <circle cx={cx} cy={cy - 2} r="4.5" fill="#c6e4ed">
            <animate attributeName="r" values="3.5;5.5;3.5" dur="1.8s" repeatCount="indefinite" />
          </circle>
        </g>
      );
    case 'SUTRO_TOWER':
      return (
        <g key={prop.id}>
          <path d={`M${cx - 14},${cy + 14} L${cx},${cy - 54} L${cx + 14},${cy + 14} M${cx - 9},${cy - 12} L${cx + 9},${cy - 12} M${cx - 6},${cy - 28} L${cx + 6},${cy - 28}`} stroke="#c94a29" strokeWidth="3" fill="none" />
          <rect x={cx - 12} y={cy - 16} width="24" height="5" fill="#fbf7ec" stroke={INK} strokeWidth="1.2" />
        </g>
      );
    case 'CAMPANILE':
      return (
        <g key={prop.id}>
          <rect x={cx - 8} y={cy - 44} width="16" height="54" fill="#eae0c8" stroke={INK} strokeWidth="2" />
          <polygon points={`${cx - 10},${cy - 44} ${cx},${cy - 58} ${cx + 10},${cy - 44}`} fill="#8c7a62" stroke={INK} strokeWidth="1.6" />
          <circle cx={cx} cy={cy - 34} r="4" fill="#d49a2a" stroke={INK} strokeWidth="1" />
        </g>
      );
    case 'LIGHTHOUSE':
      return (
        <g key={prop.id}>
          <polygon points={`${cx - 10},${cy + 12} ${cx - 5},${cy - 26} ${cx + 5},${cy - 26} ${cx + 10},${cy + 12}`} fill="#fbf7ec" stroke={INK} strokeWidth="2" />
          <rect x={cx - 8} y={cy - 10} width="16" height="6" fill="#c94a29" />
          <circle cx={cx} cy={cy - 30} r="6" fill="#d49a2a" stroke={INK} strokeWidth="1.6" />
        </g>
      );
    case 'CRANE':
      return (
        <g key={prop.id}>
          <path d={`M${cx - 10},${cy + 12} L${cx - 6},${cy - 34} L${cx + 28},${cy - 34} M${cx + 10},${cy + 12} L${cx + 6},${cy - 34}`} stroke="#c94a29" strokeWidth="3.5" fill="none" />
          <line x1={cx + 22} y1={cy - 34} x2={cx + 22} y2={cy - 8} stroke={INK} strokeWidth="1.8" />
        </g>
      );
    case 'TORII_ARCH':
      return (
        <g key={prop.id}>
          <rect x={cx - 18} y={cy - 18} width="36" height="6" rx="2" fill="#c94a29" stroke={INK} strokeWidth="1.6" />
          <rect x={cx - 12} y={cy - 12} width="5" height="24" fill="#9c4221" stroke={INK} strokeWidth="1.2" />
          <rect x={cx + 7} y={cy - 12} width="5" height="24" fill="#9c4221" stroke={INK} strokeWidth="1.2" />
        </g>
      );
    case 'BILLBOARD':
      return (
        <g key={prop.id}>
          <rect x={cx - 2} y={cy - 2} width="4" height="14" fill="#3b423f" />
          <rect x={cx - 29} y={cy - 18} width="58" height="16" rx="3" fill="#fbf7ec" stroke={INK} strokeWidth="1.6" />
          <text x={cx} y={cy - 7} textAnchor="middle" fill="#c94a29" fontFamily="monospace" fontWeight="900" fontSize="6.4">
            {prop.label?.slice(0, 14) ?? 'SF BAY'}
          </text>
        </g>
      );
    case 'STEAM_VENT':
      return (
        <g key={prop.id}>
          <ellipse cx={cx} cy={cy + 4} rx="10" ry="5" fill="#4d4841" stroke={INK} strokeWidth="1.5" />
          <circle cx={cx} cy={cy - 6} r="6" fill="#f5efe0" opacity="0.55">
            <animate attributeName="cy" values={`${cy};${cy - 14};${cy}`} dur="2.1s" repeatCount="indefinite" />
          </circle>
        </g>
      );
    case 'REDWOOD_STUMP':
      return (
        <g key={prop.id}>
          <ellipse cx={cx} cy={cy + 2} rx="12" ry="8" fill="#8c5e3a" stroke={INK} strokeWidth="1.6" />
          <ellipse cx={cx} cy={cy} rx="9" ry="5" fill="#c79968" stroke="#6b4226" strokeWidth="1" />
        </g>
      );
    case 'PIER_PILING':
      return <rect key={prop.id} x={cx - 4} y={cy - 8} width="8" height="20" rx="2" fill="#6b4226" stroke={INK} strokeWidth="1.4" />;
    case 'TIDE_ROCK':
    default:
      return (
        <polygon
          key={prop.id}
          points={`${cx - 10},${cy + 8} ${cx - 4},${cy - 8} ${cx + 8},${cy - 6} ${cx + 12},${cy + 8}`}
          fill="#8c867c"
          stroke={INK}
          strokeWidth="1.6"
        />
      );
  }
}
