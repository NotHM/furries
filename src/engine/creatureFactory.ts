import { MOVE_BY_ID } from '../data/moves';
import { SPECIES_BY_ID } from '../data/species';
import {
  BaseStats,
  CreatureInstance,
  GAME_LIMITS,
  GameState,
  HmAbility,
} from '../types/core';

let uidSeq = 1;

export function expForLevel(level: number): number {
  return Math.max(0, Math.floor(level * level * level * 0.85));
}

export function calcStatsForLevel(base: BaseStats, level: number): BaseStats {
  const hp = Math.floor(((base.hp * 2 + 12) * level) / 100) + level + 10;
  const calc = (b: number) => Math.floor(((b * 2 + 10) * level) / 100) + 5;
  return {
    hp,
    atk: calc(base.atk),
    def: calc(base.def),
    spAtk: calc(base.spAtk),
    spDef: calc(base.spDef),
    spd: calc(base.spd),
  };
}

export function createCreatureInstance(
  speciesId: number,
  level: number,
  opts?: {
    originalTrainer?: string;
    caughtZone?: string;
    caughtWith?: string;
    isTraded?: boolean;
    nickname?: string;
  }
): CreatureInstance {
  const sp = SPECIES_BY_ID[speciesId] ?? SPECIES_BY_ID[1];
  const clampedLevel = Math.max(1, Math.min(100, Math.floor(level)));
  const stats = calcStatsForLevel(sp.baseStats, clampedLevel);

  const eligibleMoves = sp.learnset
    .filter((m) => m.level <= clampedLevel)
    .slice(-GAME_LIMITS.MAX_MOVES_PER_CREATURE);

  const moves = (eligibleMoves.length > 0 ? eligibleMoves : [{ level: 1, moveId: 'tackle_pounce' }]).map(
    (entry) => {
      const m = MOVE_BY_ID[entry.moveId] ?? MOVE_BY_ID['tackle_pounce'];
      return { moveId: m.id, currentPp: m.pp, maxPp: m.pp };
    }
  );

  return {
    uid: `furry_${speciesId}_${Date.now()}_${uidSeq++}`,
    speciesId: sp.id,
    nickname: opts?.nickname,
    level: clampedLevel,
    exp: expForLevel(clampedLevel),
    nextLevelExp: expForLevel(Math.min(100, clampedLevel + 1)),
    currentHp: stats.hp,
    maxHp: stats.hp,
    stats,
    moves,
    status: 'NONE',
    isTraded: Boolean(opts?.isTraded),
    originalTrainer: opts?.originalTrainer ?? 'Trainer',
    caughtZone: opts?.caughtZone ?? 'pacifica_cove',
    caughtWith: opts?.caughtWith ?? 'capture_pod',
  };
}

export function healCreature(c: CreatureInstance): CreatureInstance {
  return {
    ...c,
    currentHp: c.maxHp,
    status: 'NONE',
    moves: c.moves.map((m) => ({ ...m, currentPp: m.maxPp })),
  };
}

export function healFullParty(party: CreatureInstance[]): CreatureInstance[] {
  return party.map(healCreature);
}

export function teachMoveToCreature(
  c: CreatureInstance,
  moveId: string,
  replaceSlotIndex?: number
): { creature: CreatureInstance; learned: boolean; message: string } {
  const move = MOVE_BY_ID[moveId];
  if (!move) {
    return { creature: c, learned: false, message: 'Unknown move.' };
  }
  if (c.moves.some((m) => m.moveId === moveId)) {
    return { creature: c, learned: false, message: `${c.nickname || SPECIES_BY_ID[c.speciesId].name} already knows ${move.name}!` };
  }
  const newMove = { moveId: move.id, currentPp: move.pp, maxPp: move.pp };
  if (c.moves.length < GAME_LIMITS.MAX_MOVES_PER_CREATURE) {
    return {
      creature: { ...c, moves: [...c.moves, newMove] },
      learned: true,
      message: `${c.nickname || SPECIES_BY_ID[c.speciesId].name} learned ${move.name}!`,
    };
  }
  const slot = replaceSlotIndex !== undefined
    ? Math.max(0, Math.min(GAME_LIMITS.MAX_MOVES_PER_CREATURE - 1, replaceSlotIndex))
    : 0;
  const oldMove = MOVE_BY_ID[c.moves[slot].moveId];
  const nextMoves = [...c.moves];
  nextMoves[slot] = newMove;
  return {
    creature: { ...c, moves: nextMoves },
    learned: true,
    message: `Forgot ${oldMove?.name ?? 'old move'} and learned ${move.name}!`,
  };
}

export function deleteMoveFromCreature(
  c: CreatureInstance,
  slotIndex: number
): { creature: CreatureInstance; ok: boolean; message: string } {
  if (c.moves.length <= 1) {
    return { creature: c, ok: false, message: 'A Furry must keep at least 1 move!' };
  }
  if (slotIndex < 0 || slotIndex >= c.moves.length) {
    return { creature: c, ok: false, message: 'Invalid move slot.' };
  }
  const removed = MOVE_BY_ID[c.moves[slotIndex].moveId];
  return {
    creature: { ...c, moves: c.moves.filter((_, idx) => idx !== slotIndex) },
    ok: true,
    message: `Move Deleter wiped ${removed?.name ?? 'move'}!`,
  };
}

export function getEligibleEvolution(
  c: CreatureInstance,
  opts?: { catalystItemId?: string; isTrade?: boolean }
): { toSpeciesId: number; trigger: 'LEVEL' | 'CATALYST' | 'TRADE' } | null {
  const sp = SPECIES_BY_ID[c.speciesId];
  if (!sp) return null;

  if (opts?.catalystItemId) {
    // Chromafox (#133) branches into Aqualux (#134), Voltara (#135), or Flamelux (#136)!
    if (c.speciesId === 133) {
      if (opts.catalystItemId === 'tide_shard') return { toSpeciesId: 134, trigger: 'CATALYST' };
      if (opts.catalystItemId === 'volt_shard') return { toSpeciesId: 135, trigger: 'CATALYST' };
      if (opts.catalystItemId === 'ember_shard') return { toSpeciesId: 136, trigger: 'CATALYST' };
      return null;
    }
    if (sp.evolvesTo?.method === 'STONE' && sp.evolvesTo.stoneId === opts.catalystItemId) {
      return { toSpeciesId: sp.evolvesTo.speciesId, trigger: 'CATALYST' };
    }
    return null;
  }

  if (opts?.isTrade) {
    if (sp.evolvesTo?.method === 'TRADE') {
      return { toSpeciesId: sp.evolvesTo.speciesId, trigger: 'TRADE' };
    }
    return null;
  }

  if (sp.evolvesTo?.method === 'LEVEL' && sp.evolvesTo.level && c.level >= sp.evolvesTo.level) {
    return { toSpeciesId: sp.evolvesTo.speciesId, trigger: 'LEVEL' };
  }
  return null;
}

export function getEvolutionChain(
  speciesId: number
): Array<{ speciesId: number; requirement?: string }> {
  // Walk backwards to root species
  const all = Object.values(SPECIES_BY_ID);
  let rootId = speciesId;
  for (let guard = 0; guard < 4; guard++) {
    const parent = all.find(
      (s) =>
        s.evolvesTo?.speciesId === rootId ||
        (s.id === 133 && (rootId === 134 || rootId === 135 || rootId === 136))
    );
    if (!parent) break;
    rootId = parent.id;
  }

  if (rootId === 133) {
    return [
      { speciesId: 133 },
      { speciesId: 134, requirement: 'Tide Catalyst' },
      { speciesId: 135, requirement: 'Volt Catalyst' },
      { speciesId: 136, requirement: 'Ember Catalyst' },
    ];
  }

  const chain: Array<{ speciesId: number; requirement?: string }> = [{ speciesId: rootId }];
  let cur = SPECIES_BY_ID[rootId];
  for (let guard = 0; guard < 4 && cur?.evolvesTo; guard++) {
    const req =
      cur.evolvesTo.method === 'LEVEL'
        ? `Lv.${cur.evolvesTo.level}`
        : cur.evolvesTo.method === 'TRADE'
        ? 'BLE Mesh Link'
        : cur.evolvesTo.stoneId?.replace('_shard', ' Catalyst').replace(/^\w/, (ch) => ch.toUpperCase());
    chain.push({ speciesId: cur.evolvesTo.speciesId, requirement: req });
    cur = SPECIES_BY_ID[cur.evolvesTo.speciesId];
  }
  return chain;
}

export function evolveCreature(
  c: CreatureInstance,
  targetSpeciesId: number
): { creature: CreatureInstance; evolvedName: string; learnedMoveName?: string } {
  const nextSp = SPECIES_BY_ID[targetSpeciesId];
  if (!nextSp) return { creature: c, evolvedName: SPECIES_BY_ID[c.speciesId].name };
  const nextStats = calcStatsForLevel(nextSp.baseStats, c.level);
  const hpDiff = Math.max(0, nextStats.hp - c.maxHp);
  let evolved: CreatureInstance = {
    ...c,
    speciesId: nextSp.id,
    stats: nextStats,
    maxHp: nextStats.hp,
    currentHp: Math.min(nextStats.hp, c.currentHp + hpDiff),
  };

  // Teach any iconic evolution-level move from the evolved species' learnset!
  let learnedMoveName: string | undefined;
  const evoMove = nextSp.learnset
    .filter((m) => m.level <= evolved.level)
    .reverse()
    .find((m) => !evolved.moves.some((em) => em.moveId === m.moveId));
  if (evoMove) {
    const taught = teachMoveToCreature(evolved, evoMove.moveId, evolved.moves.length >= GAME_LIMITS.MAX_MOVES_PER_CREATURE ? 0 : undefined);
    if (taught.learned) {
      evolved = taught.creature;
      learnedMoveName = MOVE_BY_ID[evoMove.moveId]?.name;
    }
  }

  return {
    creature: evolved,
    evolvedName: nextSp.name,
    learnedMoveName,
  };
}

export function confirmPendingEvolution(state: GameState): {
  state: GameState;
  evolved: boolean;
  fromName: string;
  toName: string;
  learnedMoveName?: string;
} {
  const pending = state.pendingEvolution;
  if (!pending) return { state, evolved: false, fromName: '', toName: '' };
  const target = state.party[pending.partyIndex];
  if (!target || target.uid !== pending.creatureUid) {
    return { state: { ...state, pendingEvolution: null }, evolved: false, fromName: '', toName: '' };
  }
  const fromName = target.nickname || SPECIES_BY_ID[target.speciesId]?.name || 'Furry';
  const evo = evolveCreature(target, pending.toSpeciesId);
  const nextParty = state.party.map((c, idx) => (idx === pending.partyIndex ? evo.creature : c));
  const seenSpecies = state.seenSpecies.includes(pending.toSpeciesId)
    ? state.seenSpecies
    : [...state.seenSpecies, pending.toSpeciesId];
  const caughtSpecies = state.caughtSpecies.includes(pending.toSpeciesId)
    ? state.caughtSpecies
    : [...state.caughtSpecies, pending.toSpeciesId];

  // Keep Pal Camp sprite synced if this Furry is assigned to Den Camp!
  const nextWorkers = (state.palCamp?.workers ?? []).map((w) =>
    w.creatureUid === target.uid
      ? { ...w, speciesId: pending.toSpeciesId, name: target.nickname || evo.evolvedName }
      : w
  );

  return {
    state: {
      ...state,
      party: nextParty,
      seenSpecies,
      caughtSpecies,
      palCamp: state.palCamp ? { ...state.palCamp, workers: nextWorkers } : state.palCamp,
      pendingEvolution: null,
      toast: `✨ ${fromName} evolved into ${evo.evolvedName}!${
        evo.learnedMoveName ? ` Learned ${evo.learnedMoveName}!` : ''
      }`,
    },
    evolved: true,
    fromName,
    toName: evo.evolvedName,
    learnedMoveName: evo.learnedMoveName,
  };
}

export function cancelPendingEvolution(state: GameState): GameState {
  if (!state.pendingEvolution) return state;
  const sp = SPECIES_BY_ID[state.pendingEvolution.fromSpeciesId];
  return {
    ...state,
    pendingEvolution: null,
    toast: `${sp?.name ?? 'Your Furry'} held off evolving for now!`,
  };
}

export function triggerLinkSyncEvolution(
  state: GameState,
  partyIndex: number
): { state: GameState; ok: boolean; message: string } {
  const target = state.party[partyIndex];
  if (!target) return { state, ok: false, message: 'No Furry in that party slot.' };
  const elig = getEligibleEvolution(target, { isTrade: true });
  if (!elig) {
    const sp = SPECIES_BY_ID[target.speciesId];
    return { state, ok: false, message: `${sp?.name ?? 'This Furry'} does not evolve via BLE Mesh Link.` };
  }
  return {
    state: {
      ...state,
      pendingEvolution: {
        partyIndex,
        creatureUid: target.uid,
        fromSpeciesId: target.speciesId,
        toSpeciesId: elig.toSpeciesId,
        trigger: 'TRADE',
      },
    },
    ok: true,
    message: `BLE Mesh Link resonating! ${SPECIES_BY_ID[target.speciesId].name} is evolving!`,
  };
}

export function awardExperience(
  c: CreatureInstance,
  gainedExp: number,
  opts?: { deferEvolution?: boolean }
): {
  creature: CreatureInstance;
  messages: string[];
  evolvedTo?: number;
  readyEvolution?: { fromSpeciesId: number; toSpeciesId: number };
} {
  let curr = { ...c, exp: c.exp + Math.max(1, Math.floor(gainedExp)) };
  const messages: string[] = [];
  let evolvedTo: number | undefined;
  let readyEvolution: { fromSpeciesId: number; toSpeciesId: number } | undefined;

  while (curr.level < 100 && curr.exp >= curr.nextLevelExp) {
    curr.level += 1;
    const sp = SPECIES_BY_ID[curr.speciesId];
    const nextStats = calcStatsForLevel(sp.baseStats, curr.level);
    const hpGain = Math.max(1, nextStats.hp - curr.maxHp);
    curr = {
      ...curr,
      stats: nextStats,
      maxHp: nextStats.hp,
      currentHp: Math.min(nextStats.hp, curr.currentHp + hpGain),
      nextLevelExp: expForLevel(Math.min(100, curr.level + 1)),
    };
    messages.push(`${curr.nickname || sp.name} grew to Lv.${curr.level}!`);

    // Learn any move at exact level
    const newEntry = sp.learnset.find((m) => m.level === curr.level);
    if (newEntry && !curr.moves.some((mv) => mv.moveId === newEntry.moveId)) {
      const taught = teachMoveToCreature(curr, newEntry.moveId);
      curr = taught.creature;
      if (taught.learned) messages.push(taught.message);
    }

    // Check level evolution
    if (sp.evolvesTo && sp.evolvesTo.method === 'LEVEL' && sp.evolvesTo.level && curr.level >= sp.evolvesTo.level) {
      if (opts?.deferEvolution) {
        readyEvolution = { fromSpeciesId: sp.id, toSpeciesId: sp.evolvesTo.speciesId };
        messages.push(`✨ ${curr.nickname || sp.name} is glowing with evolution energy!`);
      } else {
        const evo = evolveCreature(curr, sp.evolvesTo.speciesId);
        curr = evo.creature;
        evolvedTo = sp.evolvesTo.speciesId;
        messages.push(`What?! ${sp.name} evolved into ${evo.evolvedName}!`);
      }
    }
  }

  return { creature: curr, messages, evolvedTo, readyEvolution };
}

export function partyHasHmAbility(party: CreatureInstance[], unlockedHms: HmAbility[], hm: HmAbility): boolean {
  if (!unlockedHms.includes(hm)) return false;
  return party.some((c) => {
    const sp = SPECIES_BY_ID[c.speciesId];
    const hasMove = c.moves.some((m) => MOVE_BY_ID[m.moveId]?.hmAbility === hm);
    return hasMove || sp?.hmMask.includes(hm);
  });
}

export function getTotalStoredCreatures(pcBoxes: CreatureInstance[][]): number {
  return pcBoxes.reduce((sum, box) => sum + box.length, 0);
}

/**
 * Adds a newly acquired Furry to active party (cap 6) or overflows cleanly into the 12x20 Bio-Vault (cap 240).
 */
export function addCreatureToPartyOrVault(
  state: GameState,
  creature: CreatureInstance
): { state: GameState; destination: 'PARTY' | 'PC_BOX' | 'FULL'; boxIndex?: number } {
  const seenSpecies = state.seenSpecies.includes(creature.speciesId)
    ? state.seenSpecies
    : [...state.seenSpecies, creature.speciesId];
  const caughtSpecies = state.caughtSpecies.includes(creature.speciesId)
    ? state.caughtSpecies
    : [...state.caughtSpecies, creature.speciesId];

  if (state.party.length < GAME_LIMITS.MAX_PARTY_SIZE) {
    return {
      state: {
        ...state,
        party: [...state.party, creature],
        seenSpecies,
        caughtSpecies,
      },
      destination: 'PARTY',
    };
  }

  // Try active PC box first, then scan all 12 boxes (20 each = 240 total)
  const boxOrder = [
    state.activePcBox,
    ...Array.from({ length: GAME_LIMITS.PC_BOX_COUNT }, (_, i) => i).filter((i) => i !== state.activePcBox),
  ];

  for (const bIdx of boxOrder) {
    if (state.pcBoxes[bIdx].length < GAME_LIMITS.PC_BOX_CAPACITY) {
      const nextBoxes = state.pcBoxes.map((box, idx) => (idx === bIdx ? [...box, creature] : box));
      return {
        state: {
          ...state,
          pcBoxes: nextBoxes,
          seenSpecies,
          caughtSpecies,
        },
        destination: 'PC_BOX',
        boxIndex: bIdx,
      };
    }
  }

  return { state, destination: 'FULL' };
}

export function depositPartyCreatureToBox(
  state: GameState,
  partyIndex: number,
  boxIndex: number
): { state: GameState; ok: boolean; message: string } {
  if (state.party.length <= 1) {
    return { state, ok: false, message: 'You must keep at least 1 Furry in your active party!' };
  }
  if (partyIndex < 0 || partyIndex >= state.party.length) {
    return { state, ok: false, message: 'Invalid party slot.' };
  }
  if (boxIndex < 0 || boxIndex >= GAME_LIMITS.PC_BOX_COUNT) {
    return { state, ok: false, message: 'Invalid PC Bio-Vault box.' };
  }
  if (state.pcBoxes[boxIndex].length >= GAME_LIMITS.PC_BOX_CAPACITY) {
    return { state, ok: false, message: `Box ${boxIndex + 1} is full (${GAME_LIMITS.PC_BOX_CAPACITY}/${GAME_LIMITS.PC_BOX_CAPACITY})!` };
  }
  const creature = state.party[partyIndex];
  const nextParty = state.party.filter((_, i) => i !== partyIndex);
  const nextBoxes = state.pcBoxes.map((b, i) => (i === boxIndex ? [...b, creature] : b));
  return {
    state: { ...state, party: nextParty, pcBoxes: nextBoxes },
    ok: true,
    message: `Deposited ${creature.nickname || SPECIES_BY_ID[creature.speciesId].name} into Box ${boxIndex + 1}.`,
  };
}

export function withdrawBoxCreatureToParty(
  state: GameState,
  boxIndex: number,
  slotIndex: number
): { state: GameState; ok: boolean; message: string } {
  if (state.party.length >= GAME_LIMITS.MAX_PARTY_SIZE) {
    return { state, ok: false, message: `Party is full (${GAME_LIMITS.MAX_PARTY_SIZE}/${GAME_LIMITS.MAX_PARTY_SIZE})!` };
  }
  const box = state.pcBoxes[boxIndex];
  if (!box || slotIndex < 0 || slotIndex >= box.length) {
    return { state, ok: false, message: 'Invalid Bio-Vault slot.' };
  }
  const creature = box[slotIndex];
  const nextBoxes = state.pcBoxes.map((b, i) =>
    i === boxIndex ? b.filter((_, s) => s !== slotIndex) : b
  );
  return {
    state: { ...state, party: [...state.party, creature], pcBoxes: nextBoxes },
    ok: true,
    message: `Withdrew ${creature.nickname || SPECIES_BY_ID[creature.speciesId].name} to your party!`,
  };
}
