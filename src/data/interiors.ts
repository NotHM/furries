import type { ActiveInteriorState, Direction, InteriorKind } from '../types/core';
import { getNpcsInZone, getTrainersInZone } from './entities';
import { ZONE_BY_ID } from './sfWorld';

/**
 * Spacious 18x14 Enterable 8-Bit Building Interiors!
 * Walking into any FurryCare Clinic, Bodega, Bio-Lab, Player Den,
 * Regional Arena, or Special Facility seamlessly enters an interactive SVG room.
 * Prof. Lupin's Lab displays 3 living, animated starter Furries (no balls, no collars!).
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
  speciesSlug?: string;
  x: number;
  y: number;
  facing: Direction;
  role:
    | 'NPC'
    | 'GYM_BOSS'
    | 'HEAL_DESK'
    | 'SHOP_DESK'
    | 'PC_DESK'
    | 'CAMP_BENCH'
    | 'SHORKIE_PLUSH'
    | 'STARTER_PAL';
  npcId?: string;
  trainerId?: string;
}

export interface InteriorLayout {
  width: 18;
  height: 14;
  floorTheme:
    | 'CLINIC'
    | 'MART'
    | 'LAB'
    | 'DEN'
    | 'GYM_CRAG'
    | 'GYM_TIDE'
    | 'GYM_VOLT'
    | 'GYM_FLORA'
    | 'GYM_TOXIN'
    | 'GYM_MIND'
    | 'GYM_EMBER'
    | 'GYM_APEX'
    | 'SPECIAL';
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
  const W = 18;
  const H = 14;
  const tiles: InteriorTile[][] = Array.from({ length: H }, (_, y) =>
    Array.from({ length: W }, (_, x) =>
      y === 0 || y === 1 || x === 0 || x === W - 1 || (y === H - 1 && x !== 8 && x !== 9)
        ? 'WALL'
        : 'FLOOR'
    )
  );
  tiles[H - 1][8] = 'RUG_EXIT';
  tiles[H - 1][9] = 'RUG_EXIT';

  const actors: InteriorActor[] = [];
  const zoneNpcs = getNpcsInZone(interior.parentZoneId, 20);
  const zoneTrainers = getTrainersInZone(interior.parentZoneId, 1);
  const zone = ZONE_BY_ID[interior.parentZoneId];
  const kind: InteriorKind = interior.kind;

  if (kind === 'HEAL') {
    for (let x = 5; x <= 12; x++) tiles[4][x] = 'COUNTER';
    tiles[3][8] = 'HEAL_MACHINE';
    tiles[3][9] = 'HEAL_MACHINE';
    tiles[2][14] = 'PC_TERMINAL';
    tiles[2][2] = 'PLANT';
    tiles[2][15] = 'PLANT';
    tiles[9][2] = 'SHORKIE_COUCH';
    tiles[9][3] = 'SHORKIE_COUCH';
    tiles[10][2] = 'SHORKIE_COUCH';
    tiles[9][14] = 'SHORKIE_COUCH';
    tiles[9][15] = 'SHORKIE_COUCH';

    const nurse = zoneNpcs.find((n) => n.role === 'NURSE');
    actors.push({
      id: nurse?.id ?? 'interior_nurse',
      name: nurse?.name ?? 'Nurse Joy-Clone',
      spriteSheetId: 'npc_nurse',
      x: 8,
      y: 3,
      facing: 'DOWN',
      role: 'HEAL_DESK',
      npcId: nurse?.id,
    });
    actors.push({
      id: 'interior_pc_vault',
      name: 'Kira Co-Op Loft PC',
      spriteSheetId: 'npc_primal_terminal',
      x: 14,
      y: 3,
      facing: 'DOWN',
      role: 'PC_DESK',
    });
    return {
      width: W,
      height: H,
      floorTheme: 'CLINIC',
      tiles,
      actors,
      subtitle: 'Tap Nurse Joy-Clone for free heals, or open Kira’s 12x20 Co-Op Loft PC!',
    };
  }

  if (kind === 'MART') {
    for (let x = 1; x <= 5; x++) tiles[5][x] = 'COUNTER';
    tiles[4][5] = 'COUNTER';
    for (let x = 9; x <= 14; x++) {
      tiles[3][x] = 'SHELF';
      tiles[6][x] = 'SHELF';
      tiles[9][x] = 'SHELF';
    }
    tiles[2][16] = 'PLANT';
    tiles[11][2] = 'PLANT';

    const clerk = zoneNpcs.find((n) => n.role === 'SHOPKEEPER');
    actors.push({
      id: clerk?.id ?? 'interior_clerk',
      name: clerk?.name ?? 'Bodega Clerk',
      spriteSheetId: 'npc_clerk',
      x: 3,
      y: 4,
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
        x: 11,
        y: 8,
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
      subtitle: 'Squad Invite Flyers, Treat Boxes, Cold Brews, Matcha & Striped Coding Socks!',
    };
  }

  if (kind === 'LAB') {
    // Spacious bio-lab with shelves along back wall, observation rugs, and 3 living starter Furries!
    for (let x = 2; x <= 5; x++) tiles[2][x] = 'SHELF';
    for (let x = 12; x <= 15; x++) tiles[2][x] = 'SHELF';
    tiles[3][14] = 'PC_TERMINAL';
    tiles[4][2] = 'PLANT';
    tiles[4][15] = 'PLANT';
    tiles[10][2] = 'PLANT';
    tiles[10][15] = 'PLANT';
    // Raised lounge rug / cushion pads behind starters
    tiles[4][6] = 'STARTER_TABLE';
    tiles[4][8] = 'STARTER_TABLE';
    tiles[4][10] = 'STARTER_TABLE';

    const prof = zoneNpcs.find((n) => n.id === 'npc_prof_lupin') ?? zoneNpcs.find((n) => n.isUnique);
    actors.push({
      id: prof?.id ?? 'npc_prof_lupin',
      name: prof?.name ?? 'Prof. Lupin',
      spriteSheetId: prof?.spriteSheetId ?? 'npc_professor',
      x: 8,
      y: 2,
      facing: 'DOWN',
      role: 'NPC',
      npcId: prof?.id ?? 'npc_prof_lupin',
    });

    // 3 Living Animated Starter Furries hanging out in the Bio-Lab (no balls, no collars!)
    actors.push(
      {
        id: 'starter_pal_sproutkit',
        name: 'Sproutkit (Flora)',
        spriteSheetId: 'sproutkit',
        speciesSlug: 'sproutkit',
        x: 6,
        y: 5,
        facing: 'DOWN',
        role: 'STARTER_PAL',
      },
      {
        id: 'starter_pal_cinderpup',
        name: 'Cinderpup (Ember)',
        spriteSheetId: 'cinderpup',
        speciesSlug: 'cinderpup',
        x: 8,
        y: 5,
        facing: 'DOWN',
        role: 'STARTER_PAL',
      },
      {
        id: 'starter_pal_splashfin',
        name: 'Splashfin (Tide)',
        spriteSheetId: 'splashfin',
        speciesSlug: 'splashfin',
        x: 10,
        y: 5,
        facing: 'DOWN',
        role: 'STARTER_PAL',
      }
    );

    const kiosk = zoneNpcs.find((n) => n.role === 'PRIMAL_TERMINAL');
    if (kiosk) {
      actors.push({
        id: kiosk.id,
        name: kiosk.name,
        spriteSheetId: 'npc_primal_terminal',
        x: 14,
        y: 4,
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
      subtitle: 'Prof. Lupin’s SF Bio-Lab: Say hi to Sproutkit, Cinderpup & Splashfin hanging out right here!',
    };
  }

  if (kind === 'HOME') {
    tiles[2][2] = 'BED';
    tiles[2][3] = 'BED';
    tiles[3][2] = 'BED';
    tiles[3][3] = 'BED';
    tiles[2][13] = 'SHORKIE_COUCH';
    tiles[2][14] = 'SHORKIE_COUCH';
    tiles[2][15] = 'SHORKIE_COUCH';
    tiles[7][13] = 'CAMP_BENCH';
    tiles[7][14] = 'CAMP_BENCH';
    tiles[2][8] = 'PC_TERMINAL';
    tiles[2][9] = 'PC_TERMINAL';
    tiles[10][2] = 'PLANT';
    tiles[10][15] = 'PLANT';

    const mom = zoneNpcs.find((n) => n.id === 'npc_mom_caretaker');
    actors.push({
      id: mom?.id ?? 'npc_mom_caretaker',
      name: mom?.name ?? 'Mom (Den Caretaker)',
      spriteSheetId: 'npc_citizen_f2',
      x: 5,
      y: 7,
      facing: 'RIGHT',
      role: 'NPC',
      npcId: mom?.id ?? 'npc_mom_caretaker',
    });
    actors.push({
      id: 'interior_shorkie',
      name: 'Shorkie Plush',
      spriteSheetId: 'npc_surfer',
      x: 14,
      y: 3,
      facing: 'DOWN',
      role: 'SHORKIE_PLUSH',
    });
    actors.push({
      id: 'interior_camp_bench',
      name: 'Den Workbench',
      spriteSheetId: 'npc_scientist',
      x: 13,
      y: 8,
      facing: 'LEFT',
      role: 'CAMP_BENCH',
    });
    return {
      width: W,
      height: H,
      floorTheme: 'DEN',
      tiles,
      actors,
      subtitle: 'Cozy Pacifica Den: Hug Shorkie Plush, chat with Mom, or manage your Den Camp bench!',
    };
  }

  if (kind === 'GYM' || kind === 'GAUNTLET') {
    for (let x = 6; x <= 11; x++) tiles[2][x] = 'GYM_STAGE';
    for (let x = 6; x <= 11; x++) tiles[3][x] = 'GYM_STAGE';
    for (let y = 5; y <= 10; y += 2) {
      tiles[y][3] = 'GYM_ACCENT';
      tiles[y][14] = 'GYM_ACCENT';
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
        x: 8,
        y: 3,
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
        x: 5,
        y: 10,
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
          ? 'Mt. Tamalpais Apex Coliseum: 5 consecutive bosses, zero retreat!'
          : `${zone?.name ?? 'Bay'} Regional Arena: Walk up to the dais to challenge the Arena Boss!`,
    };
  }

  // SPECIAL Facility
  for (let x = 6; x <= 11; x++) tiles[4][x] = 'COUNTER';
  tiles[2][14] = 'PC_TERMINAL';
  tiles[8][3] = 'SHORKIE_COUCH';
  tiles[8][4] = 'SHORKIE_COUCH';
  tiles[8][14] = 'PLANT';
  tiles[2][2] = 'PLANT';
  const uniqueHere =
    zoneNpcs.find((n) => n.isUnique && n.role !== 'PRIMAL_TERMINAL' && n.id !== 'npc_prof_lupin') ??
    zoneNpcs[0];
  if (uniqueHere) {
    actors.push({
      id: uniqueHere.id,
      name: uniqueHere.name,
      spriteSheetId: uniqueHere.spriteSheetId,
      x: 8,
      y: 3,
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
    subtitle: `${interior.buildingName}: Chat with local specialists inside!`,
  };
}
