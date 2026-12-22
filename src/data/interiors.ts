import type { ActiveInteriorState, Direction, InteriorKind } from '../types/core';
import { getNpcsInZone, getTrainersInZone } from './entities';
import { ZONE_BY_ID } from './sfWorld';

/**
 * Bespoke 12x10 Enterable 8-Bit Building Interiors!
 * Walking into ANY FurryCare Clinic, Bay Supply Mart, Bio-Lab, Player Den,
 * Regional Gym Arena, or Special Facility seamlessly enters an interactive SVG room.
 */

export type InteriorTile =
  | 'WALL'
  | 'FLOOR'
  | 'RUG_EXIT'
  | 'COUNTER'
  | 'HEAL_MACHINE'
  | 'PC_TERMINAL'
  | 'SHELF'
  | 'BED'
  | 'SHORKIE_COUCH'
  | 'CAMP_BENCH'
  | 'STARTER_TABLE'
  | 'GYM_STAGE'
  | 'GYM_ACCENT'
  | 'PLANT';

export interface InteriorActor {
  id: string;
  name: string;
  spriteSheetId: string;
  x: number;
  y: number;
  facing: Direction;
  role: 'NPC' | 'GYM_BOSS' | 'HEAL_DESK' | 'SHOP_DESK' | 'PC_DESK' | 'CAMP_BENCH' | 'SHORKIE_PLUSH' | 'STARTER_COLLAR';
  npcId?: string;
  trainerId?: string;
}

export interface InteriorLayout {
  width: 12;
  height: 10;
  floorTheme: 'CLINIC' | 'MART' | 'LAB' | 'DEN' | 'GYM_CRAG' | 'GYM_TIDE' | 'GYM_VOLT' | 'GYM_FLORA' | 'GYM_TOXIN' | 'GYM_MIND' | 'GYM_EMBER' | 'GYM_APEX' | 'SPECIAL';
  tiles: InteriorTile[][];
  actors: InteriorActor[];
  subtitle: string;
}

const GYM_THEMES: Record<string, InteriorLayout['floorTheme']> = {
  daly_mesa: 'GYM_CRAG',
  sf_embarcadero: 'GYM_TIDE',
  oakland_merritt: 'GYM_VOLT',
  berkeley_canopy: 'GYM_FLORA',
  sanjose_basin: 'GYM_TOXIN',
  paloalto_citadel: 'GYM_MIND',
  alcatraz_atoll: 'GYM_EMBER',
  sf_twinpeaks: 'GYM_APEX',
};

export function buildInteriorLayout(interior: ActiveInteriorState): InteriorLayout {
  const W = 12;
  const H = 10;
  const tiles: InteriorTile[][] = Array.from({ length: H }, (_, y) =>
    Array.from({ length: W }, (_, x) =>
      y === 0 || y === 1 || x === 0 || x === W - 1 || (y === H - 1 && x !== 5 && x !== 6)
        ? 'WALL'
        : 'FLOOR'
    )
  );
  // Red EXIT welcome mat at bottom center
  tiles[H - 1][5] = 'RUG_EXIT';
  tiles[H - 1][6] = 'RUG_EXIT';

  const actors: InteriorActor[] = [];
  const zoneNpcs = getNpcsInZone(interior.parentZoneId);
  const zoneTrainers = getTrainersInZone(interior.parentZoneId, 1);
  const zone = ZONE_BY_ID[interior.parentZoneId];

  const kind: InteriorKind = interior.kind;

  if (kind === 'HEAL') {
    for (let x = 3; x <= 7; x++) tiles[3][x] = 'COUNTER';
    tiles[2][5] = 'HEAL_MACHINE';
    tiles[2][9] = 'PC_TERMINAL';
    tiles[2][1] = 'PLANT';
    tiles[2][10] = 'PLANT';
    tiles[7][2] = 'SHORKIE_COUCH';
    tiles[7][3] = 'SHORKIE_COUCH';

    const nurse = zoneNpcs.find((n) => n.role === 'NURSE');
    actors.push({
      id: nurse?.id ?? 'interior_nurse',
      name: nurse?.name ?? 'Nurse Joy',
      spriteSheetId: 'npc_nurse',
      x: 5,
      y: 2,
      facing: 'DOWN',
      role: 'HEAL_DESK',
      npcId: nurse?.id,
    });
    actors.push({
      id: 'interior_pc_vault',
      name: 'Kira Bio-Vault PC',
      spriteSheetId: 'npc_primal_terminal',
      x: 9,
      y: 2,
      facing: 'DOWN',
      role: 'PC_DESK',
    });
    return {
      width: W,
      height: H,
      floorTheme: 'CLINIC',
      tiles,
      actors,
      subtitle: 'Tap Nurse Joy to heal your Pals, or use Kira’s 12×20 Bio-Vault PC!',
    };
  }

  if (kind === 'MART') {
    for (let x = 1; x <= 3; x++) tiles[4][x] = 'COUNTER';
    tiles[3][3] = 'COUNTER';
    tiles[3][7] = 'SHELF';
    tiles[3][8] = 'SHELF';
    tiles[3][9] = 'SHELF';
    tiles[6][7] = 'SHELF';
    tiles[6][8] = 'SHELF';
    tiles[6][9] = 'SHELF';
    tiles[2][10] = 'PLANT';

    const clerk = zoneNpcs.find((n) => n.role === 'SHOPKEEPER');
    actors.push({
      id: clerk?.id ?? 'interior_clerk',
      name: clerk?.name ?? 'Bay Mart Clerk',
      spriteSheetId: 'npc_clerk',
      x: 2,
      y: 3,
      facing: 'RIGHT',
      role: 'SHOP_DESK',
      npcId: clerk?.id,
    });
    const shopper = zoneNpcs.find((n) => n.role === 'CITIZEN');
    if (shopper) {
      actors.push({
        id: shopper.id,
        name: shopper.name,
        spriteSheetId: shopper.spriteSheetId,
        x: 8,
        y: 5,
        facing: 'UP',
        role: 'NPC',
        npcId: shopper.id,
      });
    }
    return {
      width: W,
      height: H,
      floorTheme: 'MART',
      tiles,
      actors,
      subtitle: 'Bond Collars, Evolution Catalysts, Mission Burritos & Striped Coding Socks!',
    };
  }

  if (kind === 'LAB') {
    tiles[3][4] = 'STARTER_TABLE';
    tiles[3][5] = 'STARTER_TABLE';
    tiles[3][6] = 'STARTER_TABLE';
    tiles[2][1] = 'SHELF';
    tiles[2][2] = 'SHELF';
    tiles[2][9] = 'PC_TERMINAL';
    tiles[2][10] = 'SHELF';
    tiles[6][2] = 'PLANT';
    tiles[6][9] = 'PLANT';

    const prof = zoneNpcs.find((n) => n.id === 'npc_prof_lupin') ?? zoneNpcs.find((n) => n.isUnique);
    actors.push({
      id: prof?.id ?? 'npc_prof_lupin',
      name: prof?.name ?? 'Prof. Lupin',
      spriteSheetId: prof?.spriteSheetId ?? 'npc_professor',
      x: 5,
      y: 2,
      facing: 'DOWN',
      role: 'NPC',
      npcId: prof?.id ?? 'npc_prof_lupin',
    });
    // 3 Clickable Starter Bond Collars right on Prof. Lupin's lab table!
    actors.push(
      {
        id: 'starter_collar_sproutkit',
        name: 'Sproutkit Collar',
        spriteSheetId: 'capture_pod',
        x: 4,
        y: 3,
        facing: 'DOWN',
        role: 'STARTER_COLLAR',
      },
      {
        id: 'starter_collar_cinderpup',
        name: 'Cinderpup Collar',
        spriteSheetId: 'capture_pod',
        x: 5,
        y: 3,
        facing: 'DOWN',
        role: 'STARTER_COLLAR',
      },
      {
        id: 'starter_collar_splashfin',
        name: 'Splashfin Collar',
        spriteSheetId: 'capture_pod',
        x: 6,
        y: 3,
        facing: 'DOWN',
        role: 'STARTER_COLLAR',
      }
    );
    const kiosk = zoneNpcs.find((n) => n.role === 'PRIMAL_TERMINAL');
    if (kiosk) {
      actors.push({
        id: kiosk.id,
        name: kiosk.name,
        spriteSheetId: 'npc_primal_terminal',
        x: 9,
        y: 3,
        facing: 'LEFT',
        role: 'NPC',
        npcId: kiosk.id,
      });
    }
    return {
      width: W,
      height: H,
      floorTheme: 'LAB',
      tiles,
      actors,
      subtitle: 'Prof. Lupin’s SF Bio-Lab — Inspect the 3 Starter Bond Collars on the table!',
    };
  }

  if (kind === 'HOME') {
    tiles[2][1] = 'BED';
    tiles[2][2] = 'BED';
    tiles[2][8] = 'SHORKIE_COUCH';
    tiles[2][9] = 'SHORKIE_COUCH';
    tiles[5][8] = 'CAMP_BENCH';
    tiles[5][9] = 'CAMP_BENCH';
    tiles[2][5] = 'PC_TERMINAL';
    tiles[7][2] = 'PLANT';

    const mom = zoneNpcs.find((n) => n.id === 'npc_mom_caretaker');
    actors.push({
      id: mom?.id ?? 'npc_mom_caretaker',
      name: mom?.name ?? 'Mom (Den Caretaker)',
      spriteSheetId: 'npc_citizen_f2',
      x: 3,
      y: 5,
      facing: 'RIGHT',
      role: 'NPC',
      npcId: mom?.id ?? 'npc_mom_caretaker',
    });
    actors.push({
      id: 'interior_shorkie',
      name: 'Shorkie Plush',
      spriteSheetId: 'npc_surfer',
      x: 8,
      y: 2,
      facing: 'DOWN',
      role: 'SHORKIE_PLUSH',
    });
    actors.push({
      id: 'interior_camp_bench',
      name: 'Pal Camp Workbench',
      spriteSheetId: 'npc_scientist',
      x: 9,
      y: 5,
      facing: 'LEFT',
      role: 'CAMP_BENCH',
    });
    return {
      width: W,
      height: H,
      floorTheme: 'DEN',
      tiles,
      actors,
      subtitle: 'Cozy Pacifica Den — Hug Shorkie Plush, chat with Mom, or manage your Pal Camp!',
    };
  }

  if (kind === 'GYM' || kind === 'GAUNTLET') {
    // Dramatic Arena lane with glowing side pillars & boss dais!
    for (let x = 4; x <= 7; x++) tiles[2][x] = 'GYM_STAGE';
    for (let y = 4; y <= 7; y += 2) {
      tiles[y][2] = 'GYM_ACCENT';
      tiles[y][9] = 'GYM_ACCENT';
    }
    const boss =
      kind === 'GAUNTLET'
        ? zoneTrainers.find((t) => t.tier === 'ELITE_FOUR')
        : zoneTrainers.find((t) => t.tier === 'GYM_LEADER');
    const guide = zoneNpcs.find((n) => n.role === 'GUIDE');
    if (boss) {
      actors.push({
        id: boss.id,
        name: boss.name,
        spriteSheetId: boss.spriteSheetId,
        x: 5,
        y: 2,
        facing: 'DOWN',
        role: 'GYM_BOSS',
        trainerId: boss.id,
      });
    }
    if (guide) {
      actors.push({
        id: guide.id,
        name: guide.name,
        spriteSheetId: guide.spriteSheetId,
        x: 3,
        y: 7,
        facing: 'RIGHT',
        role: 'NPC',
        npcId: guide.id,
      });
    }
    return {
      width: W,
      height: H,
      floorTheme: GYM_THEMES[interior.parentZoneId] ?? 'GYM_APEX',
      tiles,
      actors,
      subtitle:
        kind === 'GAUNTLET'
          ? 'Mt. Tamalpais Apex Coliseum — 5 consecutive bosses, zero retreat!'
          : `${zone?.name ?? 'Bay'} Regional Arena — Walk up to the dais to challenge the Arena Boss!`,
    };
  }

  // SPECIAL Facility (Bike shop, Kira's Vault Lab, Fossil Lab, Castro Matcha Lounge, etc.)
  tiles[3][4] = 'COUNTER';
  tiles[3][5] = 'COUNTER';
  tiles[3][6] = 'COUNTER';
  tiles[2][9] = 'PC_TERMINAL';
  tiles[6][2] = 'SHORKIE_COUCH';
  tiles[6][9] = 'PLANT';
  const uniqueHere = zoneNpcs.find(
    (n) => n.isUnique && n.role !== 'PRIMAL_TERMINAL' && n.id !== 'npc_prof_lupin'
  ) ?? zoneNpcs[0];
  if (uniqueHere) {
    actors.push({
      id: uniqueHere.id,
      name: uniqueHere.name,
      spriteSheetId: uniqueHere.spriteSheetId,
      x: 5,
      y: 2,
      facing: 'DOWN',
      role: 'NPC',
      npcId: uniqueHere.id,
    });
  }
  return {
    width: W,
    height: H,
    floorTheme: 'SPECIAL',
    tiles,
    actors,
    subtitle: `${interior.buildingName} — Talk to local specialists inside!`,
  };
}
