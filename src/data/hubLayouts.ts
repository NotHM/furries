import type { BuildingArchStyle, TileKind, ZoneBuilding, ZoneProp } from '../types/core';

export interface HubLayoutDef {
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  baseFloor: TileKind;
  borderTile: TileKind;
  roadTile: TileKind;
  buildings: ZoneBuilding[];
  props: ZoneProp[];
  /** Applies neighborhood-specific terrain features (water, sand, boardwalks, redwoods, plazas) before buildings/roads finalize */
  paintTerrain: (tiles: TileKind[][], w: number, h: number) => void;
}

function makeBuilding(
  id: string,
  name: string,
  kind: ZoneBuilding['kind'],
  archStyle: BuildingArchStyle,
  x: number,
  y: number,
  width: number,
  height: number,
  interiorsCount = 1
): ZoneBuilding {
  return {
    id,
    name,
    kind,
    archStyle,
    x,
    y,
    width,
    height,
    doorX: x + Math.floor(width / 2),
    doorY: y + height - 1,
    interiorsCount,
  };
}

function fillRect(tiles: TileKind[][], x1: number, y1: number, x2: number, y2: number, tile: TileKind) {
  const h = tiles.length;
  const w = tiles[0].length;
  for (let y = Math.max(1, y1); y <= Math.min(h - 2, y2); y++) {
    for (let x = Math.max(1, x1); x <= Math.min(w - 2, x2); x++) {
      tiles[y][x] = tile;
    }
  }
}

export function stampHubLayoutIntoGrid(layout: HubLayoutDef): {
  tiles: TileKind[][];
  buildings: ZoneBuilding[];
  props: ZoneProp[];
} {
  const { width: W, height: H } = layout;
  const midX = Math.floor(W / 2) - 1;
  const midY = Math.floor(H / 2) - 1;

  const tiles: TileKind[][] = Array.from({ length: H }, (_, y) =>
    Array.from({ length: W }, (_, x) =>
      x === 0 || x === W - 1 || y === 0 || y === H - 1 ? layout.borderTile : layout.baseFloor
    )
  );

  layout.paintTerrain(tiles, W, H);

  // Guaranteed central arterial roads linking all 4 borders cleanly
  for (let x = 1; x < W - 1; x++) {
    tiles[midY][x] = layout.roadTile;
    tiles[midY + 1][x] = layout.roadTile;
  }
  for (let y = 1; y < H - 1; y++) {
    tiles[y][midX] = layout.roadTile;
    tiles[y][midX + 1] = layout.roadTile;
  }

  // Stamp buildings and connect every front door straight to the central crossroad
  for (const b of layout.buildings) {
    for (let yy = b.y; yy < b.y + b.height; yy++) {
      for (let xx = b.x; xx < b.x + b.width; xx++) {
        if (yy > 0 && yy < H - 1 && xx > 0 && xx < W - 1) {
          tiles[yy][xx] = 'BUILDING';
        }
      }
    }
    const doorTile: TileKind =
      b.kind === 'HEAL'
        ? 'DOOR_HEAL'
        : b.kind === 'MART'
        ? 'DOOR_MART'
        : b.kind === 'GYM'
        ? 'DOOR_GYM'
        : b.kind === 'LAB'
        ? 'DOOR_LAB'
        : b.kind === 'GAUNTLET'
        ? 'GAUNTLET_GATE'
        : 'DOOR_SPECIAL';
    tiles[b.doorY][b.doorX] = doorTile;

    // Carve clean walkway from directly south of the door straight to the central avenue
    const stepY = b.doorY + 1;
    if (stepY < H - 1) {
      const targetTile: TileKind = tiles[stepY][b.doorX] === 'WATER' ? 'BRIDGE' : layout.roadTile;
      tiles[stepY][b.doorX] = targetTile;
      const yMin = Math.min(stepY, midY);
      const yMax = Math.max(stepY, midY);
      for (let yy = yMin; yy <= yMax; yy++) {
        if (tiles[yy][b.doorX] === 'BUILDING') continue;
        tiles[yy][b.doorX] = tiles[yy][b.doorX] === 'WATER' ? 'BRIDGE' : layout.roadTile;
      }
    }
  }

  // Keep spawn tile and surrounding step walkable
  if (tiles[layout.spawnY][layout.spawnX] === 'WATER' || tiles[layout.spawnY][layout.spawnX] === 'BUILDING') {
    tiles[layout.spawnY][layout.spawnX] = layout.roadTile;
  }

  return { tiles, buildings: layout.buildings, props: layout.props };
}

export const HUB_LAYOUTS: Record<string, HubLayoutDef> = {
  // ===== 2 SMALL TOWNS (28x20) =====
  pacifica_cove: {
    width: 28,
    height: 20,
    spawnX: 13,
    spawnY: 11,
    baseFloor: 'GRASS',
    borderTile: 'TREE',
    roadTile: 'PATH',
    paintTerrain: (t, w, h) => {
      // Sandy Pacific beach on western flank + coastal surf
      fillRect(t, 1, 1, 4, h - 2, 'SAND');
      fillRect(t, 1, 1, 1, h - 2, 'WATER');
      // Pacifica fishing pier jutting out over coastal inlet on the southeast
      fillRect(t, 18, 12, 26, 17, 'WATER');
      fillRect(t, 17, 14, 25, 15, 'BRIDGE');
      fillRect(t, 17, 12, 17, 17, 'SAND');
      // Small redwood windbreak grove
      t[2][10] = 'TREE';
      t[3][10] = 'TREE';
      t[2][11] = 'TREE';
      t[15][10] = 'TREE';
      t[16][10] = 'TREE';
    },
    buildings: [
      makeBuilding('pacifica_cove_heal', 'FurryCare Cabin', 'HEAL', 'CLINIC', 6, 4, 5, 3, 1),
      makeBuilding('pacifica_cove_lab', 'Prof. Lupin Bio-Lab', 'LAB', 'LAB_DOME', 18, 3, 6, 4, 1),
      makeBuilding('pacifica_cove_home', 'Player Den', 'HOME', 'VICTORIAN', 6, 12, 5, 3, 1),
    ],
    props: [
      { id: 'pc_lh', kind: 'LIGHTHOUSE', x: 2, y: 2, label: 'Point Reef Light' },
      { id: 'pc_p1', kind: 'PIER_PILING', x: 20, y: 13 },
      { id: 'pc_p2', kind: 'PIER_PILING', x: 23, y: 13 },
      { id: 'pc_tr1', kind: 'TIDE_ROCK', x: 3, y: 15 },
      { id: 'pc_fl1', kind: 'FLOWERBED', x: 11, y: 7 },
      { id: 'pc_fl2', kind: 'FLOWERBED', x: 16, y: 7 },
      { id: 'pc_bn1', kind: 'BENCH', x: 11, y: 12 },
      { id: 'pc_lm1', kind: 'LAMP', x: 12, y: 8 },
      { id: 'pc_lm2', kind: 'LAMP', x: 15, y: 8 },
      { id: 'pc_bb1', kind: 'BILLBOARD', x: 16, y: 11, label: 'Pacifica Pier' },
    ],
  },

  sausalito_dockside: {
    width: 28,
    height: 20,
    spawnX: 13,
    spawnY: 9,
    baseFloor: 'GRASS',
    borderTile: 'TREE',
    roadTile: 'PATH',
    paintTerrain: (t, w, h) => {
      // Marin houseboat harbor lagoon covering the southern bayfront
      fillRect(t, 1, 11, w - 2, h - 2, 'WATER');
      fillRect(t, 4, 11, w - 5, 11, 'BRIDGE');
      fillRect(t, 4, 15, 23, 16, 'BRIDGE');
      fillRect(t, 6, 10, 7, 17, 'BRIDGE');
      fillRect(t, 20, 10, 21, 17, 'BRIDGE');
      fillRect(t, 13, 10, 14, h - 2, 'BRIDGE');
      fillRect(t, 1, 1, 3, 10, 'SAND');
      t[2][10] = 'TREE';
      t[2][17] = 'TREE';
    },
    buildings: [
      makeBuilding('sausalito_dockside_heal', 'Houseboat FurryCare', 'HEAL', 'HOUSEBOAT', 5, 3, 5, 3, 1),
      makeBuilding('sausalito_dockside_lab', 'Move Houseboat', 'LAB', 'HOUSEBOAT', 18, 3, 6, 3, 1),
      makeBuilding('sausalito_dockside_mart', 'Wharf Bodega', 'MART', 'BODEGA', 18, 12, 5, 3, 1),
    ],
    props: [
      { id: 'sd_p1', kind: 'PIER_PILING', x: 4, y: 13 },
      { id: 'sd_p2', kind: 'PIER_PILING', x: 10, y: 13 },
      { id: 'sd_p3', kind: 'PIER_PILING', x: 16, y: 13 },
      { id: 'sd_bn1', kind: 'BENCH', x: 9, y: 8 },
      { id: 'sd_fl1', kind: 'FLOWERBED', x: 16, y: 7 },
      { id: 'sd_lm1', kind: 'LAMP', x: 12, y: 10 },
      { id: 'sd_lm2', kind: 'LAMP', x: 15, y: 10 },
      { id: 'sd_lh', kind: 'LIGHTHOUSE', x: 24, y: 16, label: 'Marin Beacon' },
    ],
  },

  // ===== 8 MAJOR CITIES (36x26) =====
  daly_mesa: {
    width: 36,
    height: 26,
    spawnX: 17,
    spawnY: 14,
    baseFloor: 'GRASS',
    borderTile: 'TREE',
    roadTile: 'PATH',
    paintTerrain: (t) => {
      // Fog-carved Daly City coastal bluffs & sandstone ridge
      fillRect(t, 1, 1, 11, 6, 'FLOOR_CAVE');
      fillRect(t, 1, 1, 3, 24, 'SAND');
      fillRect(t, 24, 17, 34, 24, 'FLOOR_CAVE');
      fillRect(t, 13, 16, 22, 19, 'PATH');
      t[17][28] = 'BOULDER';
      t[18][29] = 'BOULDER';
      t[21][26] = 'BOULDER';
    },
    buildings: [
      makeBuilding('daly_mesa_heal', 'Daly FurryCare', 'HEAL', 'CLINIC', 6, 5, 5, 3, 1),
      makeBuilding('daly_mesa_mart', 'Fog Ridge Bodega', 'MART', 'BODEGA', 24, 5, 5, 3, 1),
      makeBuilding('daly_mesa_gym', 'Shale Crag Arena', 'GYM', 'STONE_FORTRESS', 6, 16, 6, 4, 2),
      makeBuilding('daly_mesa_special', 'Bay Fossil Museum', 'SPECIAL', 'VICTORIAN', 23, 15, 6, 3, 2),
    ],
    props: [
      { id: 'dm_fn', kind: 'FOUNTAIN', x: 17, y: 10, label: 'Mesa Fog Fountain' },
      { id: 'dm_tr1', kind: 'TIDE_ROCK', x: 2, y: 11 },
      { id: 'dm_tr2', kind: 'TIDE_ROCK', x: 2, y: 18 },
      { id: 'dm_lm1', kind: 'LAMP', x: 15, y: 11 },
      { id: 'dm_lm2', kind: 'LAMP', x: 20, y: 11 },
      { id: 'dm_bn1', kind: 'BENCH', x: 15, y: 15 },
      { id: 'dm_bn2', kind: 'BENCH', x: 20, y: 15 },
      { id: 'dm_fl1', kind: 'FLOWERBED', x: 12, y: 7 },
      { id: 'dm_bb1', kind: 'BILLBOARD', x: 22, y: 9, label: 'Badge 1: Shale' },
    ],
  },

  sf_embarcadero: {
    width: 36,
    height: 26,
    spawnX: 17,
    spawnY: 14,
    baseFloor: 'FLOOR_TECH',
    borderTile: 'TREE',
    roadTile: 'PATH',
    paintTerrain: (t) => {
      // Embarcadero waterfront boardwalk & Ferry Building plaza!
      fillRect(t, 1, 1, 34, 2, 'WATER');
      fillRect(t, 1, 3, 34, 4, 'BRIDGE');
      fillRect(t, 31, 1, 34, 24, 'WATER');
      fillRect(t, 30, 1, 30, 24, 'BRIDGE');
      fillRect(t, 17, 1, 18, 4, 'BRIDGE');
      fillRect(t, 30, 12, 34, 13, 'BRIDGE');
      fillRect(t, 13, 9, 22, 16, 'PATH');
      // Grass pocket by Pier 39
      fillRect(t, 2, 19, 12, 24, 'GRASS');
    },
    buildings: [
      makeBuilding('sf_embarcadero_heal', 'Embarcadero Clinic', 'HEAL', 'CLINIC', 5, 6, 5, 3, 1),
      makeBuilding('sf_embarcadero_mart', 'Ferry Bldg Clockmart', 'MART', 'FERRY_CLOCK', 21, 5, 6, 4, 1),
      makeBuilding('sf_embarcadero_gym', 'Pier 39 Tide Arena', 'GYM', 'GYM_ARENA', 5, 16, 6, 4, 2),
      makeBuilding('sf_embarcadero_special', 'Kira Vault & Bikes', 'SPECIAL', 'GLASS_TOWER', 22, 16, 6, 4, 2),
    ],
    props: [
      { id: 'em_cc', kind: 'CABLE_CAR', x: 14, y: 12, label: 'F-Line Trolley' },
      { id: 'em_fn', kind: 'FOUNTAIN', x: 20, y: 10, label: 'Ferry Plaza' },
      { id: 'em_p1', kind: 'PIER_PILING', x: 32, y: 5 },
      { id: 'em_p2', kind: 'PIER_PILING', x: 32, y: 18 },
      { id: 'em_lm1', kind: 'LAMP', x: 15, y: 9 },
      { id: 'em_lm2', kind: 'LAMP', x: 20, y: 15 },
      { id: 'em_bn1', kind: 'BENCH', x: 12, y: 15 },
      { id: 'em_bb1', kind: 'BILLBOARD', x: 12, y: 8, label: 'Pier 39 Wharf' },
    ],
  },

  oakland_merritt: {
    width: 36,
    height: 26,
    spawnX: 17,
    spawnY: 14,
    baseFloor: 'GRASS',
    borderTile: 'TREE',
    roadTile: 'PATH',
    paintTerrain: (t) => {
      // Shimmering Lake Merritt lagoon in the southeast + wooden necklace footbridge!
      fillRect(t, 21, 16, 33, 23, 'WATER');
      fillRect(t, 20, 15, 34, 15, 'BRIDGE');
      fillRect(t, 25, 15, 26, 24, 'BRIDGE');
      fillRect(t, 12, 10, 22, 14, 'PATH');
      // Port crane apron on the west side
      fillRect(t, 2, 15, 11, 22, 'FLOOR_TECH');
    },
    buildings: [
      makeBuilding('oakland_merritt_heal', 'Merritt FurryCare', 'HEAL', 'CLINIC', 5, 5, 5, 3, 1),
      makeBuilding('oakland_merritt_mart', 'Lakeshore Bodega', 'MART', 'BODEGA', 24, 5, 5, 3, 1),
      makeBuilding('oakland_merritt_gym', 'Oakland Volt Arena', 'GYM', 'GYM_ARENA', 4, 16, 6, 4, 2),
      makeBuilding('oakland_merritt_special', 'Port Crane Terminal', 'SPECIAL', 'GLASS_TOWER', 21, 9, 5, 3, 2),
    ],
    props: [
      { id: 'om_cr1', kind: 'CRANE', x: 3, y: 21, label: 'Port Crane #7' },
      { id: 'om_cr2', kind: 'CRANE', x: 12, y: 21 },
      { id: 'om_fn', kind: 'FOUNTAIN', x: 27, y: 19, label: 'Lake Merritt' },
      { id: 'om_lm1', kind: 'LAMP', x: 15, y: 11 },
      { id: 'om_lm2', kind: 'LAMP', x: 20, y: 11 },
      { id: 'om_bn1', kind: 'BENCH', x: 23, y: 14 },
      { id: 'om_fl1', kind: 'FLOWERBED', x: 13, y: 7 },
    ],
  },

  berkeley_canopy: {
    width: 36,
    height: 26,
    spawnX: 17,
    spawnY: 14,
    baseFloor: 'GRASS',
    borderTile: 'TREE',
    roadTile: 'PATH',
    paintTerrain: (t) => {
      // Towering campus redwood clusters + Telegraph greenbelt
      [[2, 2], [3, 2], [2, 3], [12, 3], [13, 3], [32, 2], [33, 2], [32, 3], [3, 22], [4, 22], [13, 22], [32, 22], [33, 21]].forEach(
        ([x, y]) => {
          t[y][x] = 'TREE';
        }
      );
      fillRect(t, 14, 10, 21, 15, 'PATH');
    },
    buildings: [
      makeBuilding('berkeley_canopy_heal', 'Canopy FurryCare', 'HEAL', 'REDWOOD_LODGE', 5, 5, 5, 3, 1),
      makeBuilding('berkeley_canopy_mart', 'Telegraph Mega-Mart', 'MART', 'BODEGA', 23, 5, 6, 3, 1),
      makeBuilding('berkeley_canopy_gym', 'Sequoia Flora Arena', 'GYM', 'REDWOOD_LODGE', 5, 16, 6, 4, 2),
      makeBuilding('berkeley_canopy_special', 'Campanile Arcade', 'SPECIAL', 'VICTORIAN', 23, 16, 6, 4, 2),
    ],
    props: [
      { id: 'bc_cp', kind: 'CAMPANILE', x: 17, y: 8, label: 'UC Campanile' },
      { id: 'bc_st1', kind: 'REDWOOD_STUMP', x: 11, y: 7 },
      { id: 'bc_st2', kind: 'REDWOOD_STUMP', x: 24, y: 21 },
      { id: 'bc_fl1', kind: 'FLOWERBED', x: 13, y: 15 },
      { id: 'bc_fl2', kind: 'FLOWERBED', x: 21, y: 15 },
      { id: 'bc_bn1', kind: 'BENCH', x: 15, y: 10 },
      { id: 'bc_lm1', kind: 'LAMP', x: 15, y: 16 },
      { id: 'bc_lm2', kind: 'LAMP', x: 20, y: 16 },
    ],
  },

  sanjose_basin: {
    width: 36,
    height: 26,
    spawnX: 17,
    spawnY: 14,
    baseFloor: 'GRASS',
    borderTile: 'TREE',
    roadTile: 'PATH',
    paintTerrain: (t) => {
      // Coyote Creek meandering along west flank + South Bay Silicon campus courtyard
      fillRect(t, 1, 15, 3, 24, 'WATER');
      fillRect(t, 4, 15, 5, 24, 'SAND');
      fillRect(t, 20, 4, 33, 11, 'FLOOR_TECH');
      fillRect(t, 14, 10, 21, 15, 'PATH');
    },
    buildings: [
      makeBuilding('sanjose_basin_heal', 'Basin FurryCare', 'HEAL', 'CLINIC', 6, 5, 5, 3, 1),
      makeBuilding('sanjose_basin_mart', 'Silicon Supply Mart', 'MART', 'GLASS_TOWER', 24, 5, 5, 3, 1),
      makeBuilding('sanjose_basin_gym', 'Bio-Venom Arena', 'GYM', 'GYM_ARENA', 7, 16, 6, 4, 2),
      makeBuilding('sanjose_basin_special', 'Coyote Safari Gate', 'SPECIAL', 'REDWOOD_LODGE', 23, 16, 6, 4, 2),
    ],
    props: [
      { id: 'sj_bb', kind: 'BILLBOARD', x: 22, y: 10, label: 'Coyote Safari' },
      { id: 'sj_fl1', kind: 'FLOWERBED', x: 13, y: 7 },
      { id: 'sj_fl2', kind: 'FLOWERBED', x: 15, y: 19 },
      { id: 'sj_tr1', kind: 'REDWOOD_STUMP', x: 29, y: 21 },
      { id: 'sj_lm1', kind: 'LAMP', x: 15, y: 11 },
      { id: 'sj_lm2', kind: 'LAMP', x: 20, y: 11 },
      { id: 'sj_bn1', kind: 'BENCH', x: 21, y: 15 },
    ],
  },

  paloalto_citadel: {
    width: 36,
    height: 26,
    spawnX: 17,
    spawnY: 14,
    baseFloor: 'FLOOR_TECH',
    borderTile: 'TREE',
    roadTile: 'PATH',
    paintTerrain: (t) => {
      // Sleek Sand Hill glass campus with serene dojo garden on SE corner
      fillRect(t, 21, 15, 33, 23, 'GRASS');
      fillRect(t, 29, 17, 32, 21, 'WATER');
      fillRect(t, 13, 9, 22, 16, 'PATH');
      fillRect(t, 2, 2, 11, 4, 'GRASS');
    },
    buildings: [
      makeBuilding('paloalto_citadel_heal', 'Citadel FurryCare', 'HEAL', 'GLASS_TOWER', 5, 5, 5, 3, 1),
      makeBuilding('paloalto_citadel_mart', 'University Ave Mart', 'MART', 'GLASS_TOWER', 23, 5, 5, 3, 1),
      makeBuilding('paloalto_citadel_gym', 'Psi-Prism Arena', 'GYM', 'GLASS_TOWER', 5, 16, 6, 4, 2),
      makeBuilding('paloalto_citadel_special', 'Bay Fighting Dojo', 'SPECIAL', 'DOJO', 22, 16, 6, 4, 2),
    ],
    props: [
      { id: 'pa_to', kind: 'TORII_ARCH', x: 25, y: 20, label: 'Dojo Courtyard' },
      { id: 'pa_fn', kind: 'FOUNTAIN', x: 17, y: 9, label: 'Sand Hill Plaza' },
      { id: 'pa_lm1', kind: 'LAMP', x: 15, y: 10 },
      { id: 'pa_lm2', kind: 'LAMP', x: 20, y: 10 },
      { id: 'pa_bn1', kind: 'BENCH', x: 14, y: 15 },
      { id: 'pa_fl1', kind: 'FLOWERBED', x: 11, y: 7 },
    ],
  },

  alcatraz_atoll: {
    width: 36,
    height: 26,
    spawnX: 17,
    spawnY: 14,
    baseFloor: 'FLOOR_CAVE',
    borderTile: 'WATER',
    roadTile: 'PATH',
    paintTerrain: (t, w, h) => {
      // Dramatic volcanic island surrounded by icy bay water + causeway bridges!
      fillRect(t, 1, 1, w - 2, 2, 'WATER');
      fillRect(t, 1, h - 3, w - 2, h - 2, 'WATER');
      fillRect(t, 1, 1, 2, h - 2, 'WATER');
      fillRect(t, w - 3, 1, w - 2, h - 2, 'WATER');
      // Causeways to portals
      fillRect(t, 17, 1, 18, 3, 'BRIDGE');
      fillRect(t, 17, h - 4, 18, h - 2, 'BRIDGE');
      fillRect(t, 1, 12, 3, 13, 'BRIDGE');
      fillRect(t, w - 4, 12, w - 2, 13, 'BRIDGE');
      // Geothermal basalt shelf
      fillRect(t, 4, 4, 31, 21, 'FLOOR_CAVE');
    },
    buildings: [
      makeBuilding('alcatraz_atoll_heal', 'Atoll Med-Bunker', 'HEAL', 'STONE_FORTRESS', 6, 5, 5, 3, 1),
      makeBuilding('alcatraz_atoll_mart', 'Cellblock Bodega', 'MART', 'STONE_FORTRESS', 24, 5, 5, 3, 1),
      makeBuilding('alcatraz_atoll_gym', 'Alcatraz Ember Arena', 'GYM', 'STONE_FORTRESS', 6, 16, 6, 4, 2),
      makeBuilding('alcatraz_atoll_special', 'Fossil Cloning Lab', 'SPECIAL', 'LAB_DOME', 23, 16, 6, 4, 2),
    ],
    props: [
      { id: 'al_lh', kind: 'LIGHTHOUSE', x: 14, y: 5, label: 'The Rock Light' },
      { id: 'al_sv1', kind: 'STEAM_VENT', x: 11, y: 18 },
      { id: 'al_sv2', kind: 'STEAM_VENT', x: 20, y: 19 },
      { id: 'al_sv3', kind: 'STEAM_VENT', x: 29, y: 10 },
      { id: 'al_tr1', kind: 'TIDE_ROCK', x: 2, y: 4 },
      { id: 'al_tr2', kind: 'TIDE_ROCK', x: 33, y: 21 },
      { id: 'al_lm1', kind: 'LAMP', x: 15, y: 10 },
      { id: 'al_lm2', kind: 'LAMP', x: 20, y: 10 },
    ],
  },

  sf_twinpeaks: {
    width: 36,
    height: 26,
    spawnX: 17,
    spawnY: 14,
    baseFloor: 'GRASS',
    borderTile: 'TREE',
    roadTile: 'PATH',
    paintTerrain: (t) => {
      // Sweeping Twin Peaks figure-8 overlook terrace + Castro Painted Ladies row
      fillRect(t, 12, 8, 23, 17, 'PATH');
      fillRect(t, 4, 3, 14, 10, 'GRASS');
      fillRect(t, 21, 3, 31, 10, 'GRASS');
      fillRect(t, 1, 19, 4, 24, 'FLOOR_CAVE');
      fillRect(t, 31, 19, 34, 24, 'FLOOR_CAVE');
    },
    buildings: [
      makeBuilding('sf_twinpeaks_heal', 'Twin Peaks Clinic', 'HEAL', 'VICTORIAN', 5, 5, 5, 3, 1),
      makeBuilding('sf_twinpeaks_mart', 'Noe Valley Bodega', 'MART', 'VICTORIAN', 24, 5, 5, 3, 1),
      makeBuilding('sf_twinpeaks_gym', 'Apex Summit Arena', 'GYM', 'STONE_FORTRESS', 5, 16, 6, 4, 2),
      makeBuilding('sf_twinpeaks_special', 'Castro Matcha Hub', 'SPECIAL', 'VICTORIAN', 23, 16, 6, 4, 2),
    ],
    props: [
      { id: 'tp_st', kind: 'SUTRO_TOWER', x: 17, y: 6, label: 'Sutro Tower' },
      { id: 'tp_cc', kind: 'CABLE_CAR', x: 12, y: 13, label: 'Castro Line' },
      { id: 'tp_fl1', kind: 'FLOWERBED', x: 11, y: 8 },
      { id: 'tp_fl2', kind: 'FLOWERBED', x: 24, y: 8 },
      { id: 'tp_bn1', kind: 'BENCH', x: 15, y: 16 },
      { id: 'tp_bn2', kind: 'BENCH', x: 20, y: 16 },
      { id: 'tp_lm1', kind: 'LAMP', x: 15, y: 10 },
      { id: 'tp_lm2', kind: 'LAMP', x: 20, y: 10 },
    ],
  },

  // ===== 1 ENDGAME HUB (36x26) =====
  mttam_apex_spire: {
    width: 36,
    height: 26,
    spawnX: 17,
    spawnY: 16,
    baseFloor: 'FLOOR_CAVE',
    borderTile: 'WALL',
    roadTile: 'PATH',
    paintTerrain: (t) => {
      // Ceremonial summit coliseum terrace overlooking Marin clouds
      fillRect(t, 3, 3, 32, 22, 'FLOOR_CAVE');
      fillRect(t, 13, 8, 22, 19, 'PATH');
      fillRect(t, 2, 2, 4, 23, 'WALL');
      fillRect(t, 31, 2, 33, 23, 'WALL');
    },
    buildings: [
      makeBuilding('mttam_apex_spire_heal', 'Coliseum Med-Bay', 'HEAL', 'CLINIC', 6, 15, 5, 3, 1),
      makeBuilding('mttam_apex_spire_mart', 'Apex Supply Desk', 'MART', 'BODEGA', 24, 15, 5, 3, 1),
      makeBuilding('mttam_apex_spire_gauntlet', '5-Boss Primal Gauntlet', 'GAUNTLET', 'COLISEUM', 14, 3, 8, 4, 5),
    ],
    props: [
      { id: 'mt_to1', kind: 'TORII_ARCH', x: 14, y: 10 },
      { id: 'mt_to2', kind: 'TORII_ARCH', x: 21, y: 10 },
      { id: 'mt_sv1', kind: 'STEAM_VENT', x: 10, y: 7 },
      { id: 'mt_sv2', kind: 'STEAM_VENT', x: 25, y: 7 },
      { id: 'mt_lm1', kind: 'LAMP', x: 15, y: 14 },
      { id: 'mt_lm2', kind: 'LAMP', x: 20, y: 14 },
      { id: 'mt_fn', kind: 'FOUNTAIN', x: 17, y: 20, label: 'Apex Overlook' },
    ],
  },
};
