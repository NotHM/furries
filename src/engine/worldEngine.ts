import { NPC_BY_ID, getNpcsInZone, getTrainersInZone } from '../data/entities';
import { buildInteriorLayout } from '../data/interiors';
import { ITEM_BY_ID } from '../data/items';
import { SPECIES_BY_ID } from '../data/species';
import { ZONE_BY_ID } from '../data/sfWorld';
import {
  Direction,
  GAME_LIMITS,
  GameState,
  NpcAllowedAction,
  PalCampTask,
  SkuEdition,
  TileKind,
} from '../types/core';
import { startTrainerBattle, startWildBattle, startXTeamAmbushBattle } from './battleEngine';
import {
  addCreatureToPartyOrVault,
  createCreatureInstance,
  evolveCreature,
  healFullParty,
  partyHasHmAbility,
} from './creatureFactory';
import { addItemToBag } from './inventoryEngine';
import { computePrimalAiState, triggerSystemAiEvent } from './primalAiDirector';
import { hasSpiritLens, isPrismLiberated } from '../data/storyArc';
import { advanceQuestsOnMove, generateBayQuests } from './questGenerator';

export interface RoamingWildFurry {
  id: string;
  speciesId: number;
  level: number;
  x: number;
  y: number;
}

/**
 * Computes up to 3 visible roaming wild Furries inside tall grass / caves on Routes & Dungeons!
 * Tapping or stepping on one guarantees a WILD catchable encounter (never a surprise trainer!).
 */
export function getRoamingWildFurriesInZone(
  zoneId: string,
  sku: SkuEdition,
  floor = 1
): RoamingWildFurry[] {
  const zone = ZONE_BY_ID[zoneId];
  if (!zone || (zone.kind !== 'ROUTE' && zone.kind !== 'DUNGEON') || zone.encounters.length === 0) {
    return [];
  }
  const pool = zone.encounters.filter((e) => {
    const sp = SPECIES_BY_ID[e.speciesId];
    return Boolean(sp) && (sp.sku === 'BOTH' || sp.sku === sku) && e.method === 'GRASS';
  });
  if (pool.length === 0) return [];

  const trainers = getTrainersInZone(zoneId, floor);
  const npcs = getNpcsInZone(zoneId);
  const candidates: Array<[number, number]> = [];
  for (let y = 2; y < zone.height - 2; y++) {
    for (let x = 2; x < zone.width - 2; x++) {
      const tile = zone.tiles[y][x];
      if (tile !== 'TALL_GRASS' && !(zone.kind === 'DUNGEON' && tile === 'FLOOR_CAVE')) continue;
      if (zone.portals.some((p) => Math.abs(p.x - x) + Math.abs(p.y - y) <= 1)) continue;
      if (trainers.some((t) => t.x === x && t.y === y)) continue;
      if (npcs.some((n) => n.x === x && n.y === y)) continue;
      candidates.push([x, y]);
    }
  }
  if (candidates.length === 0) return [];

  const seed = zoneId.split('').reduce((s, ch) => s + ch.charCodeAt(0), 0) + floor * 17;
  const count = Math.min(3, candidates.length);
  const picked: RoamingWildFurry[] = [];
  const usedCoords = new Set<string>();

  for (let i = 0; i < count; i++) {
    const idx = Math.floor(((i + 0.5) * candidates.length) / count) % candidates.length;
    const [wx, wy] = candidates[idx];
    const key = `${wx},${wy}`;
    if (usedCoords.has(key)) continue;
    usedCoords.add(key);
    const enc = pool[(seed + i) % pool.length];
    const lvl = Math.min(enc.maxLevel, enc.minLevel + ((seed + i) % Math.max(1, enc.maxLevel - enc.minLevel + 1)));
    picked.push({
      id: `wild_${zoneId}_f${floor}_${i}_${enc.speciesId}`,
      speciesId: enc.speciesId,
      level: lvl,
      x: wx,
      y: wy,
    });
  }
  return picked;
}

export function createInitialGameState(opts?: {
  playerName?: string;
  sku?: SkuEdition;
  starterSpeciesId?: number;
  awaitingStarterChoice?: boolean;
}): GameState {
  const playerName = (opts?.playerName?.trim() || 'Alex').slice(0, 14);
  const sku: SkuEdition = opts?.sku ?? 'APEX_RED';
  const awaitingStarter = Boolean(opts?.awaitingStarterChoice);
  const starterId = opts?.starterSpeciesId ?? 4;

  const starter = awaitingStarter
    ? null
    : createCreatureInstance(starterId, 5, {
        originalTrainer: playerName,
        caughtZone: 'pacifica_cove',
        caughtWith: 'capture_pod',
      });

  const initialZone = ZONE_BY_ID['pacifica_cove'];
  const baseState: GameState = {
    phase: 'title',
    playerName,
    sku,
    credits: 3000,
    playTimeSec: 0,
    stepsTaken: 0,
    repelStepsRemaining: 0,
    zoneId: 'pacifica_cove',
    floor: 1,
    playerX: awaitingStarter ? initialZone.spawnX + 6 : initialZone.spawnX,
    playerY: awaitingStarter ? initialZone.spawnY - 4 : initialZone.spawnY,
    facing: awaitingStarter ? 'UP' : 'DOWN',
    usingBike: false,
    isSurfing: false,
    flashLitZones: [],
    visitedZones: ['pacifica_cove'],
    freeRoamMapJump: false,
    badges: [],
    unlockedHms: [],
    obedienceCap: 10,
    party: starter ? [starter] : [],
    pcBoxes: Array.from({ length: GAME_LIMITS.PC_BOX_COUNT }, () => []),
    activePcBox: 0,
    bag: [
      { itemId: 'capture_pod', quantity: 10 },
      { itemId: 'potion', quantity: 5 },
      { itemId: 'mission_burrito', quantity: 2 },
      { itemId: 'boba_elixir', quantity: 1 },
      { itemId: 'rare_treat', quantity: 1 },
      { itemId: 'key_furridex', quantity: 1 },
      { itemId: 'key_bay_map', quantity: 1 },
      { itemId: 'key_ble_coupler', quantity: 1 },
    ],
    pcItems: [
      { itemId: 'potion', quantity: 2 },
      { itemId: 'capture_pod', quantity: 5 },
    ],
    seenSpecies: starter ? [starterId] : [],
    caughtSpecies: starter ? [starterId] : [],
    defeatedTrainers: [],
    cutVines: [],
    pushedBoulders: {},
    switchStates: {},
    storyFlags: awaitingStarter
      ? ['TERRAFORM_DAY_1', 'CLAIMED_npc_prof_lupin_key_furridex']
      : ['TERRAFORM_DAY_1', 'STARTER_CHOSEN', 'CLAIMED_npc_prof_lupin_key_furridex'],
    gauntletLocked: false,
    gauntletProgress: 0,
    lastHealZoneId: 'pacifica_cove',
    activeInterior: awaitingStarter
      ? {
          buildingId: 'pacifica_cove_lab',
          buildingName: "Prof. Lupin's Bio-Lab",
          kind: 'LAB',
          parentZoneId: 'pacifica_cove',
          returnX: 21,
          returnY: 7,
          playerX: 8,
          playerY: 11,
          facing: 'UP',
        }
      : null,
    palCamp: {
      workers: [],
      readyLoot: [
        { itemId: 'capture_pod', quantity: 2 },
        { itemId: 'mission_burrito', quantity: 1 },
      ],
    },
    activeQuests: [],
    availableQuests: [],
    completedQuestCount: 0,
    xTeamDefeats: 0,
    primalAi: computePrimalAiState(0),
    battle: null,
    pendingEvolution: null,
    starterChosen: !awaitingStarter,
    activeNpcId: null,
    npcMemoryCount: {},
    toast: awaitingStarter
      ? "Welcome to Prof. Lupin's Bio-Lab! Tap Sproutkit, Cinderpup, or Splashfin to invite your first squadmate!"
      : null,
  };
  return { ...baseState, availableQuests: generateBayQuests(baseState, 4) };
}

/**
 * In-World Starter Furry Adoption Ceremony (Prof. Lupin's Bio-Lab)!
 */
export function adoptStarterFurry(
  state: GameState,
  speciesId: 1 | 4 | 7,
  nickname?: string
): { state: GameState; ok: boolean; message: string; rivalSpeciesId: number } {
  const rivalCounterMap: Record<1 | 4 | 7, number> = { 1: 4, 4: 7, 7: 1 };
  const rivalSpeciesId = rivalCounterMap[speciesId];
  if (state.starterChosen && state.party.length > 0) {
    return {
      state,
      ok: false,
      message: 'You already adopted your first Furry Pal from Prof. Lupin’s table!',
      rivalSpeciesId,
    };
  }
  const sp = SPECIES_BY_ID[speciesId];
  const trimmedNick = nickname?.trim().slice(0, 14);
  const starter = createCreatureInstance(speciesId, 5, {
    originalTrainer: state.playerName,
    caughtZone: 'pacifica_cove',
    caughtWith: 'capture_pod',
    nickname: trimmedNick && trimmedNick.toLowerCase() !== sp.name.toLowerCase() ? trimmedNick : undefined,
  });
  const rivalSp = SPECIES_BY_ID[rivalSpeciesId];
  const seenSpecies = Array.from(new Set([...state.seenSpecies, speciesId]));
  const caughtSpecies = Array.from(new Set([...state.caughtSpecies, speciesId]));
  const storyFlags = Array.from(new Set([...state.storyFlags, 'STARTER_CHOSEN', `STARTER_${speciesId}`]));
  const msg = `Recruited ${starter.nickname || sp.name} (${sp.types.join('/')}) with a fist-bump! Rival Vex teamed up with ${rivalSp.name}. Step outside to Pacifica Cove & Route 1!`;

  return {
    state: {
      ...state,
      party: [starter, ...state.party].slice(0, GAME_LIMITS.MAX_PARTY_SIZE),
      seenSpecies,
      caughtSpecies,
      storyFlags,
      starterChosen: true,
      primalAi: computePrimalAiState(
        state.badges.length,
        `NEW ACHIEVEMENT! FIRST SQUADMATE (${sp.name.toUpperCase()})! Wild Furries roam Skyline Trail tall grass. Pass their Vibe Check to recruit them!`,
        state.primalAi.totalBroadcasts + 1
      ),
      toast: msg,
    },
    ok: true,
    message: msg,
    rivalSpeciesId,
  };
}

function getEffectiveTile(state: GameState, zoneId: string, x: number, y: number): TileKind {
  const zone = ZONE_BY_ID[zoneId];
  if (!zone || y < 0 || y >= zone.height || x < 0 || x >= zone.width) return 'WALL';

  for (const [bKey, pos] of Object.entries(state.pushedBoulders)) {
    if (bKey.startsWith(`${zoneId}:`) && pos.x === x && pos.y === y) return 'BOULDER';
  }

  let tile = zone.tiles[y][x];
  const cellKey = `${zoneId}:${x}:${y}`;

  if (tile === 'CUT_VINE' && state.cutVines.includes(cellKey)) return 'PATH';
  if (tile === 'BOULDER' && state.pushedBoulders[cellKey]) return 'FLOOR_CAVE';
  if (tile === 'SWITCH_DOOR' && state.switchStates[zoneId]) return 'PATH';
  return tile;
}

/**
 * Advances Palworld-style Den Camp workers by +8% per step; completed jobs queue free Bay loot!
 */
function tickPalCampWorkers(state: GameState): GameState['palCamp'] {
  const camp = state.palCamp ?? { workers: [], readyLoot: [] };
  if (camp.workers.length === 0) return camp;

  const readyLoot = camp.readyLoot.map((l) => ({ ...l }));
  const workers = camp.workers.map((w) => {
    const nextProg = w.progress + 8;
    if (nextProg >= 100) {
      const rewardId =
        w.task === 'CRAFT_PODS'
          ? 'capture_pod'
          : w.task === 'BREW_MATCHA'
          ? 'boba_elixir'
          : 'mission_burrito';
      const existing = readyLoot.find((r) => r.itemId === rewardId);
      if (existing) existing.quantity = Math.min(20, existing.quantity + 1);
      else readyLoot.push({ itemId: rewardId, quantity: 1 });
      return { ...w, progress: nextProg - 100 };
    }
    return { ...w, progress: nextProg };
  });
  return { workers, readyLoot };
}

export function assignPalToCamp(
  state: GameState,
  speciesId: number,
  creatureUid: string,
  name: string,
  task: PalCampTask
): { state: GameState; ok: boolean; message: string } {
  const camp = state.palCamp ?? { workers: [], readyLoot: [] };
  if (camp.workers.some((w) => w.creatureUid === creatureUid)) {
    const updated = camp.workers.map((w) => (w.creatureUid === creatureUid ? { ...w, task } : w));
    return {
      state: { ...state, palCamp: { ...camp, workers: updated } },
      ok: true,
      message: `${name} switched camp job to ${task.replace('_', ' ')}!`,
    };
  }
  if (camp.workers.length >= 3) {
    return { state, ok: false, message: 'Den Camp holds up to 3 active Pal helpers at once!' };
  }
  return {
    state: {
      ...state,
      palCamp: {
        ...camp,
        workers: [...camp.workers, { creatureUid, speciesId, name, task, progress: 0 }],
      },
    },
    ok: true,
    message: `${name} clocked in at your SF Den Camp (${task.replace('_', ' ')})!`,
  };
}

export function removePalFromCamp(state: GameState, creatureUid: string): GameState {
  const camp = state.palCamp ?? { workers: [], readyLoot: [] };
  return {
    ...state,
    palCamp: {
      ...camp,
      workers: camp.workers.filter((w) => w.creatureUid !== creatureUid),
    },
  };
}

export function collectPalCampLoot(state: GameState): { state: GameState; message: string } {
  const camp = state.palCamp ?? { workers: [], readyLoot: [] };
  if (camp.readyLoot.length === 0) {
    return { state, message: 'No camp loot ready yet. Walk around San Francisco while your Pals work!' };
  }
  let next = state;
  const collectedNames: string[] = [];
  const leftovers: Array<{ itemId: string; quantity: number }> = [];
  for (const drop of camp.readyLoot) {
    const res = addItemToBag(next, drop.itemId, drop.quantity);
    if (res.ok) {
      next = res.state;
      collectedNames.push(`${ITEM_BY_ID[drop.itemId]?.name ?? drop.itemId} ×${drop.quantity}`);
    } else {
      leftovers.push(drop);
    }
  }
  return {
    state: { ...next, palCamp: { ...camp, readyLoot: leftovers } },
    message:
      collectedNames.length > 0
        ? `Collected Pal Camp haul: ${collectedNames.join(', ')}!`
        : 'Your 20-slot Bag is full. Stash extras in Kira’s Co-Op Loft first!',
  };
}

export function fastTravelGlide(
  state: GameState,
  targetHubId: string
): { state: GameState; ok: boolean; message: string } {
  if (state.gauntletLocked) {
    return { state, ok: false, message: 'HM02 Glide is disabled during the 5-Boss Endgame Gauntlet! No retreat!' };
  }
  if (!partyHasHmAbility(state.party, state.unlockedHms, 'GLIDE')) {
    return { state, ok: false, message: 'Unlock Badge 3 (Oakland Merritt) & HM02 Glide to fast-travel across the Bay!' };
  }
  const target = ZONE_BY_ID[targetHubId];
  if (!target || (target.kind !== 'SMALL_TOWN' && target.kind !== 'MAJOR_CITY' && target.kind !== 'ENDGAME_HUB')) {
    return { state, ok: false, message: 'Can only Glide to SF Bay Area hub settlements.' };
  }
  const visited = state.visitedZones ?? ['pacifica_cove'];
  return {
    state: {
      ...state,
      activeInterior: null,
      zoneId: target.id,
      floor: 1,
      playerX: target.spawnX,
      playerY: target.spawnY,
      visitedZones: visited.includes(target.id) ? visited : [...visited, target.id],
      isSurfing: false,
      toast: `Glided over SF Bay to ${target.name}!`,
    },
    ok: true,
    message: `Glided to ${target.name}!`,
  };
}

export function exitInterior(state: GameState): GameState {
  if (!state.activeInterior) return state;
  const { returnX, returnY, buildingName } = state.activeInterior;
  return {
    ...state,
    activeInterior: null,
    playerX: returnX,
    playerY: returnY,
    facing: 'DOWN',
    toast: `Stepped back outside ${buildingName}.`,
  };
}

export function interactInteriorActor(
  state: GameState,
  actorId: string
): {
  state: GameState;
  uiSignal?: 'OPEN_SHOP' | 'OPEN_PC' | 'OPEN_CAMP' | 'OPEN_STARTER_MODAL';
  starterFocusId?: 1 | 4 | 7;
  sfx: 'step' | 'puzzle' | 'encounter';
} {
  if (!state.activeInterior) return { state, sfx: 'step' };
  const layout = buildInteriorLayout(state.activeInterior);
  const actor = layout.actors.find((a) => a.id === actorId);
  if (!actor) return { state, sfx: 'step' };

  if (actor.role === 'STARTER_PAL') {
    const focusId: 1 | 4 | 7 = actor.id.includes('sprout') ? 1 : actor.id.includes('splash') ? 7 : 4;
    if (!state.starterChosen || state.party.length === 0) {
      return { state, uiSignal: 'OPEN_STARTER_MODAL', starterFocusId: focusId, sfx: 'puzzle' };
    }
    return {
      state: {
        ...state,
        toast: `Your partner ${
          state.party[0]?.nickname || SPECIES_BY_ID[state.party[0]?.speciesId ?? 4].name
        } is already vibing in your squad!`,
      },
      sfx: 'step',
    };
  }

  if (actor.id === 'npc_prof_lupin' && (!state.starterChosen || state.party.length === 0)) {
    return { state, uiSignal: 'OPEN_STARTER_MODAL', starterFocusId: 4, sfx: 'puzzle' };
  }

  if (actor.role === 'HEAL_DESK') {
    return {
      state: {
        ...state,
        party: healFullParty(state.party),
        lastHealZoneId: state.zoneId,
        toast: `Nurse Joy healed all ${state.party.length} Furry Pals to 100% HP & PP! Beans freshly booped!`,
      },
      sfx: 'puzzle',
    };
  }
  if (actor.role === 'SHOP_DESK') {
    return { state, uiSignal: 'OPEN_SHOP', sfx: 'step' };
  }
  if (actor.role === 'PC_DESK') {
    return { state, uiSignal: 'OPEN_PC', sfx: 'step' };
  }
  if (actor.role === 'CAMP_BENCH') {
    return { state, uiSignal: 'OPEN_CAMP', sfx: 'puzzle' };
  }
  if (actor.role === 'SHORKIE_PLUSH') {
    return {
      state: {
        ...state,
        party: healFullParty(state.party),
        toast: 'You hugged the soft blue-pink-white Shorkie Plush! Cozy vibes +100% & all Pals rested!',
      },
      sfx: 'puzzle',
    };
  }
  if (actor.role === 'GYM_BOSS' && actor.trainerId) {
    if (state.activeInterior.kind === 'GAUNTLET' && state.badges.length < 8) {
      return {
        state: {
          ...state,
          toast: `Collect all 8 SF Bay Badges (${state.badges.length}/8) to unlock the 5-Boss Gauntlet!`,
        },
        sfx: 'step',
      };
    }
    if (state.defeatedTrainers.includes(actor.trainerId)) {
      return {
        state: { ...state, toast: `${actor.name}: "You already conquered this Bay Arena. Go crush Mt. Tam!"` },
        sfx: 'step',
      };
    }
    const next = startTrainerBattle(
      { ...state, gauntletLocked: state.activeInterior.kind === 'GAUNTLET' ? true : state.gauntletLocked },
      actor.trainerId
    );
    return { state: next, sfx: 'encounter' };
  }
  if (actor.npcId) {
    return { state: { ...state, activeNpcId: actor.npcId }, sfx: 'step' };
  }
  return { state, sfx: 'step' };
}

export function movePlayerInsideInterior(
  state: GameState,
  dx: number,
  dy: number
): {
  state: GameState;
  sfx: 'step' | 'bump' | 'portal' | 'encounter' | 'puzzle';
  uiSignal?: 'OPEN_SHOP' | 'OPEN_PC' | 'OPEN_CAMP' | 'OPEN_STARTER_MODAL';
  starterFocusId?: 1 | 4 | 7;
} {
  const interior = state.activeInterior;
  if (!interior || state.battle || state.activeNpcId) return { state, sfx: 'bump' };

  const layout = buildInteriorLayout(interior);
  const facing: Direction = dx < 0 ? 'LEFT' : dx > 0 ? 'RIGHT' : dy < 0 ? 'UP' : 'DOWN';
  const nx = interior.playerX + dx;
  const ny = interior.playerY + dy;

  // Stepping onto or past the bottom red EXIT doormat returns outside!
  if (ny >= layout.height || (ny === layout.height - 1 && (nx === 8 || nx === 9))) {
    return { state: exitInterior(state), sfx: 'portal' };
  }
  if (nx < 0 || nx >= layout.width || ny < 0) {
    return { state: { ...state, activeInterior: { ...interior, facing } }, sfx: 'bump' };
  }

  // Check interior actors directly ahead (including across a counter 1 tile away!)
  const directActor = layout.actors.find((a) => a.x === nx && a.y === ny);
  if (directActor) {
    const res = interactInteriorActor({ ...state, activeInterior: { ...interior, facing } }, directActor.id);
    return { state: res.state, sfx: res.sfx, uiSignal: res.uiSignal };
  }

  const tile = layout.tiles[ny][nx];
  // Stepping into the Starter Bond Collar Table inside Prof. Lupin's Lab opens the Starter Adoption Ceremony!
  if (tile === 'STARTER_TABLE') {
    const focusId: 1 | 4 | 7 = nx <= 7 ? 1 : nx >= 9 ? 7 : 4;
    if (!state.starterChosen || state.party.length === 0) {
      return {
        state: { ...state, activeInterior: { ...interior, facing } },
        uiSignal: 'OPEN_STARTER_MODAL',
        starterFocusId: focusId,
        sfx: 'puzzle',
      };
    }
    return {
      state: {
        ...state,
        activeInterior: { ...interior, facing },
        toast: 'Cozy cushion rug where the starters hang out. Your chosen partner is already by your side!',
      },
      sfx: 'step',
    };
  }
  // Stepping into a counter talks to the Nurse / Clerk directly behind it!
  if (tile === 'COUNTER') {
    const across = layout.actors.find((a) => a.x === nx + dx && a.y === ny + dy);
    if (across) {
      const res = interactInteriorActor({ ...state, activeInterior: { ...interior, facing } }, across.id);
      return { state: res.state, sfx: res.sfx, uiSignal: res.uiSignal, starterFocusId: res.starterFocusId };
    }
    return { state: { ...state, activeInterior: { ...interior, facing } }, sfx: 'bump' };
  }
  if (tile === 'PC_TERMINAL') {
    return { state: { ...state, activeInterior: { ...interior, facing } }, uiSignal: 'OPEN_PC', sfx: 'puzzle' };
  }
  if (tile === 'CAMP_BENCH') {
    return { state: { ...state, activeInterior: { ...interior, facing } }, uiSignal: 'OPEN_CAMP', sfx: 'puzzle' };
  }
  if (tile === 'SHORKIE_COUCH' || tile === 'BED') {
    return {
      state: {
        ...state,
        activeInterior: { ...interior, facing },
        party: healFullParty(state.party),
        toast:
          tile === 'SHORKIE_COUCH'
            ? 'Hugged the Shorkie Plush! Instant euphoria & all Furry Pals restored to 100% HP!'
            : 'Quick catnap on your bed: all Furry Pals healed to full HP & PP!',
      },
      sfx: 'puzzle',
    };
  }
  if (tile !== 'FLOOR' && tile !== 'GYM_STAGE') {
    return { state: { ...state, activeInterior: { ...interior, facing } }, sfx: 'bump' };
  }

  return {
    state: {
      ...state,
      activeInterior: { ...interior, playerX: nx, playerY: ny, facing },
      toast: null,
    },
    sfx: 'step',
  };
}

export function movePlayerOnMap(
  state: GameState,
  dx: number,
  dy: number,
  rng: () => number = Math.random
): {
  state: GameState;
  sfx: 'step' | 'bump' | 'portal' | 'encounter' | 'puzzle';
  uiSignal?: 'OPEN_SHOP' | 'OPEN_PC' | 'OPEN_CAMP' | 'OPEN_STARTER_MODAL';
  starterFocusId?: 1 | 4 | 7;
} {
  if (state.phase !== 'playing' || state.battle || state.activeNpcId) {
    return { state, sfx: 'bump' };
  }

  // If currently inside a building interior, delegate cleanly to interior movement!
  if (state.activeInterior) {
    return movePlayerInsideInterior(state, dx, dy);
  }

  const zone = ZONE_BY_ID[state.zoneId];
  if (!zone) return { state, sfx: 'bump' };

  const facing: Direction = dx < 0 ? 'LEFT' : dx > 0 ? 'RIGHT' : dy < 0 ? 'UP' : 'DOWN';
  let nx = state.playerX + dx;
  let ny = state.playerY + dy;

  // Check zone exit portals first
  const portal = zone.portals.find((p) => p.x === nx && p.y === ny);
  if (portal) {
    if (state.gauntletLocked) {
      return {
        state: { ...state, facing, toast: 'Endgame Gauntlet active. You cannot leave Mt. Tamalpais Apex Spire!' },
        sfx: 'bump',
      };
    }
    if (portal.requiredBadges && state.badges.length < portal.requiredBadges) {
      return {
        state: {
          ...state,
          facing,
          toast: `Gate locked! Collect all ${portal.requiredBadges} Bay Area Badges to enter ${portal.label}.`,
        },
        sfx: 'bump',
      };
    }
    const nextZone = ZONE_BY_ID[portal.targetZoneId];
    if (nextZone) {
      // Classic Starter Furry Guard: don't venture into wild routes without choosing your Starter Pal first!
      if ((nextZone.kind === 'ROUTE' || nextZone.kind === 'DUNGEON') && (state.party.length === 0 || state.starterChosen === false)) {
        return {
          state: {
            ...state,
            facing: 'DOWN',
            toast: "Prof. Lupin: Wait! Wild Furries roam Skyline Trail. Step inside my Bio-Lab to meet your Starter Furry Pal first!",
          },
          sfx: 'bump',
        };
      }
      // Act III -> Act IV Story Gate: Salesforce Prism Tower requires Spirit Lens from Chinatown Under-Vault!
      if (nextZone.id === 'salesforce_prism_tower' && !hasSpiritLens(state)) {
        return {
          state: {
            ...state,
            facing,
            toast: 'X-Team security scan locked! Defeat Director Kael in Chinatown Under-Vault (F4) for the Spirit Lens first.',
          },
          sfx: 'bump',
        };
      }
      const nextHeal =
        nextZone.kind === 'SMALL_TOWN' || nextZone.kind === 'MAJOR_CITY' || nextZone.kind === 'ENDGAME_HUB'
          ? nextZone.id
          : state.lastHealZoneId;
      const visited = state.visitedZones ?? ['pacifica_cove'];
      const isNewHub =
        (nextZone.kind === 'SMALL_TOWN' || nextZone.kind === 'MAJOR_CITY' || nextZone.kind === 'ENDGAME_HUB') &&
        !visited.includes(nextZone.id);
      const nextVisited = visited.includes(nextZone.id) ? visited : [...visited, nextZone.id];
      const nextAi = isNewHub
        ? triggerSystemAiEvent(state.primalAi, state.badges.length, 'NEW_HUB_ENTERED', { zoneName: nextZone.name })
        : state.primalAi;
      return {
        state: {
          ...state,
          zoneId: nextZone.id,
          floor: 1,
          playerX: portal.targetX,
          playerY: portal.targetY,
          facing,
          isSurfing: false,
          visitedZones: nextVisited,
          lastHealZoneId: nextHeal,
          primalAi: nextAi,
          toast: `Entered ${nextZone.name}: ${nextZone.sfLandmark}`,
        },
        sfx: 'portal',
      };
    }
  }

  const tile = getEffectiveTile(state, state.zoneId, nx, ny);

  // ENTERABLE BUILDING DOORS! Walk right inside any FurryCare, Mart, Bio-Lab, Den, Gym, or Facility!
  if (
    tile === 'DOOR_HEAL' ||
    tile === 'DOOR_MART' ||
    tile === 'DOOR_GYM' ||
    tile === 'DOOR_LAB' ||
    tile === 'DOOR_SPECIAL' ||
    tile === 'GAUNTLET_GATE'
  ) {
    const bld = zone.buildings.find((b) => b.doorX === nx && b.doorY === ny);
    const kind =
      bld?.kind ??
      (tile === 'DOOR_HEAL'
        ? 'HEAL'
        : tile === 'DOOR_MART'
        ? 'MART'
        : tile === 'DOOR_GYM'
        ? 'GYM'
        : tile === 'DOOR_LAB'
        ? 'LAB'
        : tile === 'GAUNTLET_GATE'
        ? 'GAUNTLET'
        : 'SPECIAL');
    const buildingName = bld?.name ?? `${zone.name} ${kind}`;
    return {
      state: {
        ...state,
        facing: 'UP',
        activeInterior: {
          buildingId: bld?.id ?? `${zone.id}_${nx}_${ny}`,
          buildingName,
          kind,
          parentZoneId: zone.id,
          returnX: nx,
          returnY: Math.min(zone.height - 2, ny + 1),
          playerX: 8,
          playerY: 11,
          facing: 'UP',
        },
        toast: `Entered ${buildingName}!`,
      },
      sfx: 'portal',
    };
  }

  // One-way ledge hop!
  if (tile === 'LEDGE_DOWN') {
    if (dy === 1 && ny + 1 < zone.height - 1) {
      ny += 1;
    } else {
      return { state: { ...state, facing, toast: 'One-way Bay bluff ledge: hop south only!' }, sfx: 'bump' };
    }
  } else if (tile === 'LEDGE_RIGHT') {
    if (dx === 1 && nx + 1 < zone.width - 1) {
      nx += 1;
    } else {
      return { state: { ...state, facing }, sfx: 'bump' };
    }
  }

  // Cuttable alien vine (HM01 Shred)
  if (tile === 'CUT_VINE') {
    if (partyHasHmAbility(state.party, state.unlockedHms, 'SHRED')) {
      const key = `${state.zoneId}:${nx}:${ny}`;
      return {
        state: {
          ...state,
          facing,
          cutVines: [...state.cutVines, key],
          toast: 'Used HM01 Shred to slice the alien redwood vines!',
        },
        sfx: 'puzzle',
      };
    }
    return {
      state: {
        ...state,
        facing,
        primalAi: triggerSystemAiEvent(state.primalAi, state.badges.length, 'SHRUB_BLOCKED'),
        toast: 'Thick alien vines block the path! Requires Badge 2 + HM01 Shred.',
      },
      sfx: 'bump',
    };
  }

  // Pushable boulder puzzle (HM04 Heave)
  if (tile === 'BOULDER') {
    if (!partyHasHmAbility(state.party, state.unlockedHms, 'HEAVE')) {
      return {
        state: { ...state, facing, toast: 'Heavy granite boulder! Requires Badge 4 + HM04 Heave to push.' },
        sfx: 'bump',
      };
    }
    const pushX = nx + dx;
    const pushY = ny + dy;
    const behind = getEffectiveTile(state, state.zoneId, pushX, pushY);
    if (behind === 'PATH' || behind === 'FLOOR_CAVE' || behind === 'GRASS' || behind === 'SWITCH_PLATE') {
      const origKey =
        Object.entries(state.pushedBoulders).find(
          ([k, p]) => k.startsWith(`${state.zoneId}:`) && p.x === nx && p.y === ny
        )?.[0] ?? `${state.zoneId}:${nx}:${ny}`;
      const nextBoulders = { ...state.pushedBoulders, [origKey]: { x: pushX, y: pushY } };
      const hitSwitch = behind === 'SWITCH_PLATE';
      return {
        state: {
          ...state,
          facing,
          pushedBoulders: nextBoulders,
          switchStates: hitSwitch ? { ...state.switchStates, [state.zoneId]: true } : state.switchStates,
          toast: hitSwitch
            ? 'CLUNK! Boulder locked the switch plate. Dungeon laser doors opened!'
            : 'Pushed boulder with HM04 Heave!',
        },
        sfx: 'puzzle',
      };
    }
    return { state: { ...state, facing }, sfx: 'bump' };
  }

  // Water requires HM03 Skim
  let nextSurfing = false;
  if (tile === 'WATER') {
    if (!partyHasHmAbility(state.party, state.unlockedHms, 'SKIM')) {
      return {
        state: { ...state, facing, toast: 'Deep San Francisco Bay waters! Requires Badge 5 + HM03 Skim.' },
        sfx: 'bump',
      };
    }
    nextSurfing = true;
  }

  // Visible Roaming Wild Furry collision -> guaranteed WILD catchable encounter!
  const roamingWild = getRoamingWildFurriesInZone(state.zoneId, state.sku, state.floor).find(
    (w) => w.x === nx && w.y === ny
  );
  if (roamingWild && state.party.length > 0) {
    return {
      state: startWildBattle(
        { ...state, playerX: nx, playerY: ny, facing, stepsTaken: state.stepsTaken + 1 },
        roamingWild.speciesId,
        roamingWild.level
      ),
      sfx: 'encounter',
    };
  }

  // NPC / Trainer collision check BEFORE solid building/wall checks so walking into ANY visible character always interacts!
  const blockingNpc = getNpcsInZone(state.zoneId).find((n) => n.x === nx && n.y === ny);
  if (blockingNpc) {
    return {
      state: { ...state, facing, activeNpcId: blockingNpc.id },
      sfx: 'step',
    };
  }
  const blockingTrainer = getTrainersInZone(state.zoneId, state.floor).find((t) => t.x === nx && t.y === ny);
  if (blockingTrainer) {
    if (blockingTrainer.id === 'story_rival_1' && (!state.starterChosen || state.party.length === 0)) {
      return {
        state: {
          ...state,
          facing,
          toast: 'Vex: Hey! Go pick your starter Pal from Prof. Lupin inside the Bio-Lab before we spar!',
        },
        sfx: 'bump',
      };
    }
    if (!state.defeatedTrainers.includes(blockingTrainer.id)) {
      return { state: startTrainerBattle({ ...state, facing }, blockingTrainer.id), sfx: 'encounter' };
    }
    return { state: { ...state, facing, toast: `${blockingTrainer.name}: "${blockingTrainer.defeatLine}"` }, sfx: 'step' };
  }

  // Impassable tiles
  if (tile === 'WALL' || tile === 'TREE' || tile === 'BUILDING' || tile === 'SWITCH_DOOR') {
    return {
      state: {
        ...state,
        facing,
        toast: tile === 'SWITCH_DOOR' ? 'Laser barrier locked! Find a versatile floor switch plate.' : state.toast,
      },
      sfx: 'bump',
    };
  }

  // Multi-floor dungeon stairs
  if (tile === 'STAIRS_UP' && zone.floors > 1) {
    const nextFloor = Math.min(zone.floors, state.floor + 1);
    return {
      state: { ...state, floor: nextFloor, facing, toast: `${zone.name} (Floor ${nextFloor}/${zone.floors})` },
      sfx: 'portal',
    };
  }
  if (tile === 'STAIRS_DOWN' && zone.floors > 1) {
    const nextFloor = Math.max(1, state.floor - 1);
    return {
      state: { ...state, floor: nextFloor, facing, toast: `${zone.name} (Floor ${nextFloor}/${zone.floors})` },
      sfx: 'portal',
    };
  }

  // Apply movement + tick Pal Camp workers!
  let nextState: GameState = advanceQuestsOnMove({
    ...state,
    playerX: nx,
    playerY: ny,
    facing,
    isSurfing: nextSurfing,
    stepsTaken: state.stepsTaken + 1,
    repelStepsRemaining: Math.max(0, state.repelStepsRemaining - 1),
    palCamp: tickPalCampWorkers(state),
    toast: null,
  });

  if (tile === 'SWITCH_PLATE') {
    nextState = {
      ...nextState,
      switchStates: { ...nextState.switchStates, [state.zoneId]: !nextState.switchStates[state.zoneId] },
      toast: 'Stepped on floor switch: Dungeon laser doors toggled!',
    };
    return { state: nextState, sfx: 'puzzle' };
  }

  if (tile === 'WARP_PAD') {
    const link = zone.warpPads.find((w) => w.fromX === nx && w.fromY === ny);
    if (link) {
      return {
        state: {
          ...nextState,
          playerX: link.toX,
          playerY: link.toY,
          toast: 'ZAP! Warped across the X-Team teleport pad!',
        },
        sfx: 'portal',
      };
    }
  }

  // Trainer line-of-sight trigger (routes & dungeons)
  const trainersHere = getTrainersInZone(state.zoneId, state.floor);
  for (const tr of trainersHere) {
    if (nextState.defeatedTrainers.includes(tr.id) || tr.sightRange <= 0) continue;
    if (tr.id === 'story_rival_1' && (!nextState.starterChosen || nextState.party.length === 0)) continue;
    const dist = Math.abs(tr.x - nx) + Math.abs(tr.y - ny);
    if (dist <= tr.sightRange && (tr.x === nx || tr.y === ny)) {
      return { state: startTrainerBattle(nextState, tr.id), sfx: 'encounter' };
    }
  }

  // RARE RANDOM X-TEAM AMBUSH! (Chaz & Vexia + X-Bork trying to steal your Pals on Bay routes & dungeons!)
  if (
    (zone.kind === 'ROUTE' || zone.kind === 'DUNGEON') &&
    nextState.stepsTaken >= 6 &&
    (tile === 'PATH' || tile === 'TALL_GRASS' || tile === 'FLOOR_CAVE' || tile === 'BRIDGE') &&
    rng() < 0.045
  ) {
    return { state: startXTeamAmbushBattle(nextState), sfx: 'encounter' };
  }

  // Wild tall grass / surf encounter roll (respecting SKU exclusives & Repel)
  if ((tile === 'TALL_GRASS' || nextSurfing) && zone.encounters.length > 0 && nextState.repelStepsRemaining <= 0) {
    if (rng() < 0.16) {
      const validPool = zone.encounters.filter((e) => {
        const sp = SPECIES_BY_ID[e.speciesId];
        if (!sp) return false;
        if (sp.sku !== 'BOTH' && sp.sku !== nextState.sku) return false;
        return nextSurfing ? e.method === 'SURF' || e.method === 'GRASS' : e.method === 'GRASS';
      });
      if (validPool.length > 0) {
        const totalW = validPool.reduce((s, e) => s + e.weight, 0);
        let roll = rng() * totalW;
        let chosen = validPool[0];
        for (const entry of validPool) {
          roll -= entry.weight;
          if (roll <= 0) {
            chosen = entry;
            break;
          }
        }
        const lvl = chosen.minLevel + Math.floor(rng() * (chosen.maxLevel - chosen.minLevel + 1));
        return { state: startWildBattle(nextState, chosen.speciesId, lvl), sfx: 'encounter' };
      }
    }
  }

  return { state: nextState, sfx: 'step' };
}

/**
 * Mobile-First BFS Tap-to-Walk Pathfinder!
 * Computes a clean step-by-step `[dx, dy]` path to ANY tapped tile, door, or NPC
 * on both the large scrolling Overworld and Building Interiors (18x14).
 */
export function computeTapWalkPath(
  state: GameState,
  targetX: number,
  targetY: number
): Array<[number, number]> {
  const isInterior = Boolean(state.activeInterior);
  const startX = isInterior ? state.activeInterior!.playerX : state.playerX;
  const startY = isInterior ? state.activeInterior!.playerY : state.playerY;
  if (startX === targetX && startY === targetY) return [];

  const layout = isInterior ? buildInteriorLayout(state.activeInterior!) : null;
  const zone = !isInterior ? ZONE_BY_ID[state.zoneId] : null;
  const W = layout ? layout.width : zone ? zone.width : 28;
  const H = layout ? layout.height : zone ? zone.height : 20;

  const isPassable = (x: number, y: number, isGoal: boolean): boolean => {
    if (x < 0 || x >= W || y < 0 || y >= H) return false;
    if (isGoal) return true; // Goal may be an NPC, Door, Exit Mat, or Counter to interact with!
    if (layout) {
      const t = layout.tiles[y][x];
      if (t !== 'FLOOR' && t !== 'GYM_STAGE' && t !== 'RUG_EXIT') return false;
      if (layout.actors.some((a) => a.x === x && a.y === y)) return false;
      return true;
    }
    if (!zone) return false;
    const t = getEffectiveTile(state, state.zoneId, x, y);
    if (
      t === 'WALL' ||
      t === 'TREE' ||
      t === 'BUILDING' ||
      t === 'SWITCH_DOOR' ||
      t === 'BOULDER' ||
      t === 'CUT_VINE' ||
      t === 'LEDGE_DOWN' ||
      t === 'LEDGE_RIGHT'
    ) {
      return false;
    }
    if (t === 'WATER' && !partyHasHmAbility(state.party, state.unlockedHms, 'SKIM')) return false;
    if (getNpcsInZone(state.zoneId).some((n) => n.x === x && n.y === y)) return false;
    return true;
  };

  const visited = new Set<string>([`${startX},${startY}`]);
  const queue: Array<{ x: number; y: number; path: Array<[number, number]> }> = [
    { x: startX, y: startY, path: [] },
  ];
  const dirs: Array<[number, number]> = [
    [0, -1],
    [0, 1],
    [-1, 0],
    [1, 0],
  ];

  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.path.length > 72) continue;
    for (const [dx, dy] of dirs) {
      const nx = cur.x + dx;
      const ny = cur.y + dy;
      const key = `${nx},${ny}`;
      if (visited.has(key)) continue;
      const isGoal = nx === targetX && ny === targetY;
      if (!isPassable(nx, ny, isGoal)) continue;
      const nextPath = [...cur.path, [dx, dy] as [number, number]];
      if (isGoal) return nextPath;
      visited.add(key);
      queue.push({ x: nx, y: ny, path: nextPath });
    }
  }
  return [];
}

/**
 * Deterministic ActionGuard for Local LLM NPC Free-Form Chat:
 */
export function executeValidatedNpcAction(
  state: GameState,
  npcId: string,
  action: NpcAllowedAction
): { state: GameState; ok: boolean; uiSignal?: 'OPEN_SHOP' | 'OPEN_PC' | 'OPEN_STARTER_MODAL'; message: string } {
  const npc = NPC_BY_ID[npcId];
  if (!npc) return { state, ok: false, message: 'Unknown NPC.' };

  if (!npc.allowedActions.includes(action)) {
    return {
      state,
      ok: false,
      message: `ActionGuard blocked unauthorized LLM directive [${action}] for ${npc.name}.`,
    };
  }

  if (action === 'HEAL_PARTY') {
    return {
      state: { ...state, party: healFullParty(state.party), lastHealZoneId: state.zoneId },
      ok: true,
      message: `${npc.name} restored your entire Furry Pal squad to 100% HP & PP!`,
    };
  }

  if (action === 'OPEN_SHOP') {
    return { state, ok: true, uiSignal: 'OPEN_SHOP', message: `Opened ${npc.name}'s Bay Mart.` };
  }

  if (action === 'OPEN_PC_VAULT') {
    return { state, ok: true, uiSignal: 'OPEN_PC', message: 'Connected to 12×20 Bio-Vault & 50-slot PC Storage.' };
  }

  if (action === 'GIVE_KEY_ITEM' && npc.keyItemRewardId) {
    if (npc.id === 'npc_prism_ceo' && !isPrismLiberated(state)) {
      return {
        state,
        ok: false,
        message: 'Prism Tower CEO: Director Kael is still on Floor 8! Defeat him first and the Rent-Controlled SF Lease is all yours!',
      };
    }
    const flag = `CLAIMED_${npc.id}_${npc.keyItemRewardId}`;
    const alreadyOwned =
      state.bag.some((s) => s.itemId === npc.keyItemRewardId) ||
      state.pcItems.some((s) => s.itemId === npc.keyItemRewardId);
    if (state.storyFlags.includes(flag) || alreadyOwned) {
      return {
        state,
        ok: false,
        message: `You already have ${ITEM_BY_ID[npc.keyItemRewardId]?.name ?? 'that item'}!`,
      };
    }
    const added = addItemToBag(state, npc.keyItemRewardId, 1);
    if (!added.ok) return { state, ok: false, message: added.message };
    const item = ITEM_BY_ID[npc.keyItemRewardId];
    const nextHms =
      item?.hmAbility && !added.state.unlockedHms.includes(item.hmAbility)
        ? [...added.state.unlockedHms, item.hmAbility]
        : added.state.unlockedHms;
    return {
      state: {
        ...added.state,
        unlockedHms: nextHms,
        storyFlags: [...added.state.storyFlags, flag],
      },
      ok: true,
      message: `${npc.name} gifted you ${item?.name ?? npc.keyItemRewardId}!`,
    };
  }

  if (action === 'OFFER_TRADE' && npc.tradeOffer) {
    const { wantsSpeciesId, givesSpeciesId, givesLevel } = npc.tradeOffer;
    const pIdx = state.party.findIndex((p) => p.speciesId === wantsSpeciesId);
    if (pIdx === -1) {
      return {
        state,
        ok: false,
        message: `${npc.name} wants a ${SPECIES_BY_ID[wantsSpeciesId]?.name} in your active party to trade!`,
      };
    }
    let received = createCreatureInstance(givesSpeciesId, givesLevel, {
      originalTrainer: npc.name,
      caughtZone: npc.zoneId,
      isTraded: true,
    });
    const sp = SPECIES_BY_ID[received.speciesId];
    let evoNote = '';
    if (sp.evolvesTo?.method === 'TRADE') {
      const evo = evolveCreature(received, sp.evolvesTo.speciesId);
      received = evo.creature;
      evoNote = ` Link-Cable surge evolved it into ${evo.evolvedName}!`;
    }
    const nextParty = state.party.map((c, idx) => (idx === pIdx ? received : c));
    const caughtSpecies = state.caughtSpecies.includes(received.speciesId)
      ? state.caughtSpecies
      : [...state.caughtSpecies, received.speciesId];
    return {
      state: { ...state, party: nextParty, caughtSpecies },
      ok: true,
      message: `Traded with ${npc.name} and received ${SPECIES_BY_ID[received.speciesId].name}!${evoNote}`,
    };
  }

  if (action === 'CLONE_FOSSIL') {
    const fossilSpecies = state.sku === 'APEX_RED' ? 138 : 140;
    const flag = `CLONED_FOSSIL_${fossilSpecies}`;
    if (state.storyFlags.includes(flag)) {
      return { state, ok: false, message: 'Already cloned your Sutro Fossil at Alcatraz Lab!' };
    }
    const revived = createCreatureInstance(fossilSpecies, 30, {
      originalTrainer: state.playerName,
      caughtZone: 'alcatraz_atoll',
    });
    const routed = addCreatureToPartyOrVault(state, revived);
    return {
      state: { ...routed.state, storyFlags: [...routed.state.storyFlags, flag] },
      ok: routed.destination !== 'FULL',
      message: `Dr. Amber revived ancient ${SPECIES_BY_ID[fossilSpecies].name} (Lv.30)!`,
    };
  }

  if (action === 'GRANT_STARTER') {
    if (!state.starterChosen || state.party.length === 0) {
      return {
        state,
        ok: true,
        uiSignal: 'OPEN_STARTER_MODAL',
        message: 'Prof. Lupin waved Sproutkit, Cinderpup & Splashfin over to say hello!',
      };
    }
    return {
      state,
      ok: true,
      message: 'Prof. Lupin: Your starter Furry Pal is already thriving! Try evolving them or bonding with wild Pals on Route 1!',
    };
  }

  if (action === 'GIVE_HINT') {
    return { state, ok: true, message: npc.localKnowledge };
  }

  return { state, ok: true, message: `${npc.name} acknowledged [${action}].` };
}
