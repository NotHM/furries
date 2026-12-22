import { ITEM_BY_ID } from '../data/items';
import { MOVE_BY_ID } from '../data/moves';
import { SPECIES_BY_ID } from '../data/species';
import { BOSS_TRAINERS, TRAINER_BY_ID, createXTeamAmbushProfile } from '../data/entities';
import { getTypeEffectiveness } from '../data/typesMatrix';
import {
  BattleBeat,
  BattleState,
  CreatureInstance,
  GAME_LIMITS,
  GameState,
  HmAbility,
  MoveDef,
} from '../types/core';
import {
  addCreatureToPartyOrVault,
  awardExperience,
  createCreatureInstance,
  healFullParty,
} from './creatureFactory';
import { addItemToBag, removeItemFromContainer } from './inventoryEngine';
import { computePrimalAiState } from './primalAiDirector';

const OBEDIENCE_CAPS = [10, 20, 30, 40, 50, 65, 75, 85, 100];
const BADGE_HM_UNLOCKS: Record<number, HmAbility> = {
  1: 'FLARE',
  2: 'SHRED',
  3: 'GLIDE',
  4: 'HEAVE',
  5: 'SKIM',
};

function defaultStages() {
  return { atk: 0, def: 0, spAtk: 0, spDef: 0, spd: 0 };
}

function stageMult(stage: number): number {
  const clamped = Math.max(-6, Math.min(6, stage));
  return clamped >= 0 ? (2 + clamped) / 2 : 2 / (2 - clamped);
}

export function getObedienceCapForBadges(badgeCount: number): number {
  return OBEDIENCE_CAPS[Math.max(0, Math.min(8, badgeCount))];
}

/**
 * Palworld-style Live Capture Odds Calculator (returns 0..100 integer %)
 */
export function estimateCaptureChancePct(
  target: CreatureInstance,
  podItemId = 'capture_pod'
): number {
  const pod = ITEM_BY_ID[podItemId];
  const sp = SPECIES_BY_ID[target.speciesId];
  if (!pod?.captureMultiplier || !sp) return 0;
  if (pod.captureMultiplier >= 255) return 100;
  const hpFactor = (3 * target.maxHp - 2 * target.currentHp) / (3 * target.maxHp);
  const statusBonus =
    target.status === 'SLP' || target.status === 'FRZ'
      ? 1.8
      : target.status !== 'NONE'
      ? 1.35
      : 1.0;
  const chance = Math.min(
    0.96,
    Math.max(0.08, (hpFactor * sp.catchRate * pod.captureMultiplier * statusBonus) / 255)
  );
  return Math.round(chance * 100);
}

export function startWildBattle(
  state: GameState,
  speciesId: number,
  level: number
): GameState {
  const wild = createCreatureInstance(speciesId, level, {
    originalTrainer: 'Wild',
    caughtZone: state.zoneId,
  });
  const firstAlive = Math.max(0, state.party.findIndex((c) => c.currentHp > 0));
  const seenSpecies = state.seenSpecies.includes(speciesId)
    ? state.seenSpecies
    : [...state.seenSpecies, speciesId];

  const sp = SPECIES_BY_ID[speciesId];
  return {
    ...state,
    seenSpecies,
    battle: {
      kind: sp?.isLegendary ? 'LEGENDARY' : 'WILD',
      enemyTeam: [wild],
      activeEnemyIdx: 0,
      activePlayerIdx: firstAlive,
      playerStages: defaultStages(),
      enemyStages: defaultStages(),
      bondGauge: 30,
      turn: 1,
      log: [`A wild ${sp?.name ?? 'Furry'} (Lv.${level}) popped out of the Bay grass!`],
      lastBeats: [],
      playerAnim: 'idle',
      enemyAnim: 'idle',
      canRun: true,
    },
  };
}

export function startXTeamAmbushBattle(state: GameState): GameState {
  const avgLvl = Math.max(
    4,
    Math.round(state.party.reduce((s, c) => s + c.level, 0) / Math.max(1, state.party.length))
  );
  const xTeam = createXTeamAmbushProfile(state.zoneId, avgLvl, state.xTeamDefeats);
  const enemyTeam = xTeam.team.map((m) =>
    createCreatureInstance(m.speciesId, m.level, {
      originalTrainer: 'The X-Team',
      caughtZone: state.zoneId,
    })
  );
  const firstAlive = Math.max(0, state.party.findIndex((c) => c.currentHp > 0));
  const newSeen = new Set(state.seenSpecies);
  enemyTeam.forEach((e) => newSeen.add(e.speciesId));

  return {
    ...state,
    seenSpecies: Array.from(newSeen),
    battle: {
      kind: 'X_TEAM',
      isXTeamAmbush: true,
      trainerId: xTeam.id,
      trainerName: xTeam.name,
      trainerClass: xTeam.archetypeClass,
      trainerSpriteId: xTeam.spriteSheetId,
      enemyTeam,
      activeEnemyIdx: 0,
      activePlayerIdx: firstAlive,
      playerStages: defaultStages(),
      enemyStages: defaultStages(),
      bondGauge: 50,
      turn: 1,
      log: [`⚡ RARE X-TEAM AMBUSH! ${xTeam.introLine}`],
      lastBeats: [],
      playerAnim: 'idle',
      enemyAnim: 'idle',
      canRun: false,
      rewardCredits: xTeam.rewardCredits,
    },
  };
}

export function startTrainerBattle(state: GameState, trainerId: string): GameState {
  const tr = TRAINER_BY_ID[trainerId];
  if (!tr) return state;

  const enemyTeam = tr.team.map((m) =>
    createCreatureInstance(m.speciesId, m.level, {
      originalTrainer: tr.name,
      caughtZone: tr.zoneId,
    })
  );
  const firstAlive = Math.max(0, state.party.findIndex((c) => c.currentHp > 0));
  const newSeen = new Set(state.seenSpecies);
  enemyTeam.forEach((e) => newSeen.add(e.speciesId));

  const kind: BattleState['kind'] =
    tr.tier === 'GYM_LEADER'
      ? 'GYM'
      : tr.tier === 'ELITE_FOUR' || tr.tier === 'CHAMPION'
      ? 'GAUNTLET'
      : tr.tier === 'LEGENDARY'
      ? 'LEGENDARY'
      : tr.tier === 'RIVAL' || tr.tier === 'VILLAIN_BOSS' || tr.tier === 'MINI_BOSS'
      ? 'STORY'
      : 'TRAINER';

  const displayName = tr.name.toLowerCase().includes(tr.archetypeClass.toLowerCase())
    ? tr.name
    : `${tr.archetypeClass} ${tr.name}`;

  return {
    ...state,
    seenSpecies: Array.from(newSeen),
    gauntletLocked: kind === 'GAUNTLET' ? true : state.gauntletLocked,
    battle: {
      kind,
      trainerId: tr.id,
      trainerName: tr.name,
      trainerClass: tr.archetypeClass,
      trainerSpriteId: tr.spriteSheetId,
      enemyTeam,
      activeEnemyIdx: 0,
      activePlayerIdx: firstAlive,
      playerStages: defaultStages(),
      enemyStages: defaultStages(),
      bondGauge: 35,
      turn: 1,
      log: [`${displayName}: "${tr.introLine}"`],
      lastBeats: [],
      playerAnim: 'idle',
      enemyAnim: 'idle',
      canRun: kind === 'LEGENDARY',
      gauntletStep: tr.gauntletOrder,
      rewardCredits: tr.rewardCredits,
    },
  };
}

function calcMoveDamage(
  attacker: CreatureInstance,
  defender: CreatureInstance,
  move: MoveDef,
  atkStages: BattleState['playerStages'],
  defStages: BattleState['enemyStages'],
  rng: () => number
): { damage: number; effectiveness: number; crit: boolean } {
  if (move.power <= 0) return { damage: 0, effectiveness: 1, crit: false };
  const atkSp = SPECIES_BY_ID[attacker.speciesId];
  const defSp = SPECIES_BY_ID[defender.speciesId];

  const isPhys = move.category === 'Physical';
  let atkStat = isPhys
    ? attacker.stats.atk * stageMult(atkStages.atk)
    : attacker.stats.spAtk * stageMult(atkStages.spAtk);
  if (isPhys && attacker.status === 'BRN') atkStat *= 0.5;
  const defStat = isPhys
    ? defender.stats.def * stageMult(defStages.def)
    : defender.stats.spDef * stageMult(defStages.spDef);

  const stab = atkSp.types.includes(move.type) ? 1.5 : 1.0;
  const effectiveness = getTypeEffectiveness(move.type, defSp.types);
  if (effectiveness === 0) return { damage: 0, effectiveness: 0, crit: false };

  const crit = rng() < 0.0625;
  const critMult = crit ? 1.5 : 1.0;
  const variance = 0.85 + rng() * 0.15;
  const hits = move.multiHit
    ? move.multiHit[0] + Math.floor(rng() * (move.multiHit[1] - move.multiHit[0] + 1))
    : 1;

  const base =
    (((2 * attacker.level) / 5 + 2) * move.power * (atkStat / Math.max(1, defStat))) / 50 + 2;
  const damage = Math.max(1, Math.floor(base * stab * effectiveness * critMult * variance * hits));
  return { damage, effectiveness, crit };
}

function resolvePostVictory(state: GameState, battle: BattleState): GameState {
  let next = { ...state };
  const logs = [...battle.log];

  // Rare X-Team Ambush Victory Reward!
  if (battle.isXTeamAmbush) {
    const payout = battle.rewardCredits ?? 600;
    const bonusItemId =
      next.xTeamDefeats % 3 === 0
        ? 'great_pod'
        : next.xTeamDefeats % 3 === 1
        ? 'relic_brawn_wrap' // Striped Coding Socks!
        : 'relic_alien_cell'; // RAM Crisps!
    const lootRes = addItemToBag(next, bonusItemId, bonusItemId === 'great_pod' ? 2 : 1);
    next = {
      ...lootRes.state,
      credits: lootRes.state.credits + payout,
      xTeamDefeats: next.xTeamDefeats + 1,
    };
    const itemName = ITEM_BY_ID[bonusItemId]?.name ?? bonusItemId;
    logs.push(
      `THE X-TEAM BLASTS OFF! Chaz & Vexia dropped ${payout} CR and ${itemName}! X-Bork waves goodbye.`
    );
    return {
      ...next,
      battle: { ...battle, log: logs, finished: 'WIN' },
    };
  }

  const tr = battle.trainerId ? TRAINER_BY_ID[battle.trainerId] : undefined;

  if (tr) {
    if (!next.defeatedTrainers.includes(tr.id)) {
      next.defeatedTrainers = [...next.defeatedTrainers, tr.id];
    }
    const payout = tr.rewardCredits ?? 0;
    next.credits += payout;
    logs.push(`${tr.name} defeated! "${tr.defeatLine}" (+${payout} CR)`);

    // Badge Award & Obedience Cap + HM Unlock + Primal AI Escalation
    if (tr.badgeIndex && !next.badges.includes(tr.badgeIndex)) {
      const nextBadges = [...next.badges, tr.badgeIndex].sort((a, b) => a - b);
      const nextCap = getObedienceCapForBadges(nextBadges.length);
      const hm = BADGE_HM_UNLOCKS[tr.badgeIndex];
      const nextHms = hm && !next.unlockedHms.includes(hm) ? [...next.unlockedHms, hm] : next.unlockedHms;
      next = {
        ...next,
        badges: nextBadges,
        obedienceCap: nextCap,
        unlockedHms: nextHms,
        primalAi: computePrimalAiState(
          nextBadges.length,
          undefined,
          next.primalAi.totalBroadcasts + 1
        ),
      };
      logs.push(
        `BADGE #${tr.badgeIndex} EARNED! Obedience cap -> Lv.${nextCap}. System AI escalated to Stage ${next.primalAi.instabilityStage}!`
      );
    }

    // Endgame 5-Boss Consecutive Gauntlet Advancement (NO RETURN TO HUB!)
    if (tr.gauntletOrder && tr.gauntletOrder < GAME_LIMITS.ENDGAME_GAUNTLET_BOSSES) {
      const nextBoss = BOSS_TRAINERS.find((b) => b.gauntletOrder === tr.gauntletOrder! + 1);
      if (nextBoss) {
        next.gauntletProgress = tr.gauntletOrder;
        const chained = startTrainerBattle(next, nextBoss.id);
        return {
          ...chained,
          battle: chained.battle
            ? {
                ...chained.battle,
                log: [
                  `Gauntlet Bout ${tr.gauntletOrder}/5 cleared! No retreat to town—next Apex Boss approaches!`,
                  ...chained.battle.log,
                ],
              }
            : null,
        };
      }
    } else if (tr.gauntletOrder === GAME_LIMITS.ENDGAME_GAUNTLET_BOSSES) {
      return {
        ...next,
        phase: 'champion',
        gauntletLocked: false,
        gauntletProgress: 5,
        primalAi: computePrimalAiState(
          8,
          'NEW ACHIEVEMENT! SF BAY CHAMPION!! ALL 5 GAUNTLET BOSSES CRUSHED! SAN ANDREAS ZERO-ORIGIN ABYSS UNLOCKED!',
          next.primalAi.totalBroadcasts + 1
        ),
        battle: { ...battle, log: logs, finished: 'WIN' },
      };
    }
  }

  return {
    ...next,
    battle: { ...battle, log: logs, finished: 'WIN' },
  };
}

function finalizeTurnChecks(
  state: GameState,
  party: CreatureInstance[],
  battle: BattleState,
  beats: BattleBeat[]
): GameState {
  // End-of-turn Burn / Poison tick
  for (const [side, mon] of [
    ['PLAYER', party[battle.activePlayerIdx]] as const,
    ['ENEMY', battle.enemyTeam[battle.activeEnemyIdx]] as const,
  ]) {
    if (mon.currentHp > 0 && (mon.status === 'BRN' || mon.status === 'PSN')) {
      const tick = Math.max(1, Math.floor(mon.maxHp / 8));
      mon.currentHp = Math.max(0, mon.currentHp - tick);
      const msg = `${mon.nickname || SPECIES_BY_ID[mon.speciesId].name} took ${tick} ${mon.status} damage!`;
      battle.log.push(msg);
      beats.push({ actor: 'SYSTEM', text: msg, damage: tick, targetSide: side });
    }
  }

  battle.lastBeats = beats;

  // Handle enemy faint
  if (battle.enemyTeam[battle.activeEnemyIdx].currentHp <= 0) {
    const faintedEnemy = battle.enemyTeam[battle.activeEnemyIdx];
    const enemySp = SPECIES_BY_ID[faintedEnemy.speciesId];
    battle.enemyAnim = 'faint';
    battle.log.push(`${enemySp.name} fainted!`);

    const expGain = Math.max(22, Math.floor((enemySp.baseExp * faintedEnemy.level) / 3.8));
    const expRes = awardExperience(party[battle.activePlayerIdx], expGain, { deferEvolution: true });
    party[battle.activePlayerIdx] = expRes.creature;
    battle.log.push(`Gained ${expGain} EXP!`, ...expRes.messages);

    const nextPendingEvo = expRes.readyEvolution
      ? {
          partyIndex: battle.activePlayerIdx,
          creatureUid: expRes.creature.uid,
          fromSpeciesId: expRes.readyEvolution.fromSpeciesId,
          toSpeciesId: expRes.readyEvolution.toSpeciesId,
          trigger: 'LEVEL' as const,
        }
      : state.pendingEvolution;

    const nextEnemyIdx = battle.enemyTeam.findIndex((e) => e.currentHp > 0);
    if (nextEnemyIdx === -1) {
      return resolvePostVictory({ ...state, party, pendingEvolution: nextPendingEvo }, battle);
    } else {
      state = { ...state, pendingEvolution: nextPendingEvo };
      battle.activeEnemyIdx = nextEnemyIdx;
      battle.enemyStages = defaultStages();
      const nextSp = SPECIES_BY_ID[battle.enemyTeam[nextEnemyIdx].speciesId];
      battle.log.push(
        `${battle.trainerName ?? 'Foe'} sent out ${nextSp.name} (Lv.${battle.enemyTeam[nextEnemyIdx].level})!`
      );
    }
  }

  // Handle player faint
  if (party[battle.activePlayerIdx].currentHp <= 0) {
    battle.playerAnim = 'faint';
    battle.log.push(
      `${party[battle.activePlayerIdx].nickname || SPECIES_BY_ID[party[battle.activePlayerIdx].speciesId].name} fainted!`
    );
    const nextAlive = party.findIndex((p) => p.currentHp > 0);
    if (nextAlive === -1) {
      const healed = healFullParty(party);
      return {
        ...state,
        party: healed,
        activeInterior: null,
        zoneId: state.lastHealZoneId,
        playerX: 5,
        playerY: 6,
        floor: 1,
        gauntletLocked: false,
        gauntletProgress: 0,
        battle: {
          ...battle,
          log: [...battle.log, 'All Pals fainted! Scurried back to FurryCare Clinic...'],
          finished: 'LOSE',
        },
      };
    } else {
      battle.activePlayerIdx = nextAlive;
      battle.playerStages = defaultStages();
      battle.log.push(
        `Go, ${party[nextAlive].nickname || SPECIES_BY_ID[party[nextAlive].speciesId].name}!`
      );
    }
  }

  return { ...state, party, battle };
}

function runSingleSideAttack(
  side: 'PLAYER' | 'ENEMY',
  party: CreatureInstance[],
  battle: BattleState,
  obedienceCap: number,
  mv: MoveDef,
  mvSlot: { moveId: string; currentPp: number; maxPp: number },
  beats: BattleBeat[],
  rng: () => number
) {
  const atk = side === 'PLAYER' ? party[battle.activePlayerIdx] : battle.enemyTeam[battle.activeEnemyIdx];
  const def = side === 'PLAYER' ? battle.enemyTeam[battle.activeEnemyIdx] : party[battle.activePlayerIdx];
  const atkStages = side === 'PLAYER' ? battle.playerStages : battle.enemyStages;
  const defStages = side === 'PLAYER' ? battle.enemyStages : battle.playerStages;
  const targetSide: 'PLAYER' | 'ENEMY' = side === 'PLAYER' ? 'ENEMY' : 'PLAYER';

  if (atk.currentHp <= 0 || def.currentHp <= 0) return;

  const atkName = atk.nickname || SPECIES_BY_ID[atk.speciesId].name;
  const defName = def.nickname || SPECIES_BY_ID[def.speciesId].name;

  if (side === 'PLAYER' && atk.isTraded && atk.level > obedienceCap && rng() < 0.35) {
    const msg = `${atkName} got distracted grooming its beans! (Needs higher Badge cap Lv.${obedienceCap})`;
    battle.log.push(msg);
    beats.push({ actor: side, text: msg });
    return;
  }

  if (atk.status === 'SLP') {
    if (rng() < 0.4) {
      atk.status = 'NONE';
      battle.log.push(`${atkName} woke up!`);
    } else {
      const msg = `${atkName} is curled up snoring...`;
      battle.log.push(msg);
      beats.push({ actor: side, text: msg });
      return;
    }
  }
  if (atk.status === 'FRZ') {
    if (rng() < 0.3) {
      atk.status = 'NONE';
      battle.log.push(`${atkName} thawed out!`);
    } else {
      const msg = `${atkName} is frozen solid!`;
      battle.log.push(msg);
      beats.push({ actor: side, text: msg });
      return;
    }
  }
  if (atk.status === 'PAR' && rng() < 0.25) {
    const msg = `${atkName} is paralyzed and can't move!`;
    battle.log.push(msg);
    beats.push({ actor: side, text: msg });
    return;
  }

  if (mvSlot.currentPp > 0) mvSlot.currentPp -= 1;
  const useMsg = `${atkName} used ${mv.name}!`;
  battle.log.push(useMsg);

  if (rng() * 100 > mv.accuracy) {
    const missMsg = `${atkName}'s ${mv.name} missed!`;
    battle.log.push(missMsg);
    beats.push({ actor: side, text: missMsg });
    return;
  }

  if (side === 'PLAYER') {
    battle.playerAnim = 'attack';
    battle.enemyAnim = mv.power > 0 ? 'hit' : 'idle';
  } else {
    battle.enemyAnim = 'attack';
    battle.playerAnim = mv.power > 0 ? 'hit' : 'idle';
  }

  if (mv.power > 0) {
    const res = calcMoveDamage(atk, def, mv, atkStages, defStages, rng);
    if (res.effectiveness === 0) {
      const msg = `It doesn't affect ${defName}...`;
      battle.log.push(msg);
      beats.push({ actor: side, text: `${useMsg} ${msg}`, damage: 0, effectiveness: 0, targetSide });
    } else {
      def.currentHp = Math.max(0, def.currentHp - res.damage);
      let extra = '';
      if (res.crit) {
        battle.log.push('A critical hit!');
        extra += ' CRIT!';
      }
      if (res.effectiveness >= 2) {
        battle.log.push("It's super effective!");
        extra += ' SUPER EFFECTIVE!';
      } else if (res.effectiveness < 1) {
        battle.log.push("It's not very effective...");
      }
      beats.push({
        actor: side,
        text: `${useMsg}${extra}`,
        damage: res.damage,
        crit: res.crit,
        effectiveness: res.effectiveness,
        targetSide,
      });

      if (mv.drainRatio) {
        const heal = Math.max(1, Math.floor(res.damage * mv.drainRatio));
        atk.currentHp = Math.min(atk.maxHp, atk.currentHp + heal);
        battle.log.push(`${atkName} drained ${heal} HP!`);
      }
      if (mv.recoilRatio) {
        const rec = Math.max(1, Math.floor(res.damage * mv.recoilRatio));
        atk.currentHp = Math.max(0, atk.currentHp - rec);
        battle.log.push(`${atkName} took ${rec} recoil damage!`);
      }
    }
  } else if (mv.drainRatio) {
    const heal = Math.max(1, Math.floor(atk.maxHp * mv.drainRatio));
    atk.currentHp = Math.min(atk.maxHp, atk.currentHp + heal);
    battle.log.push(`${atkName} recovered ${heal} HP!`);
    beats.push({ actor: side, text: `${atkName} recovered ${heal} HP!`, heal, targetSide: side });
  } else {
    beats.push({ actor: side, text: useMsg });
  }

  if (mv.statusEffect && def.currentHp > 0 && def.status === 'NONE' && rng() < mv.statusEffect.chance) {
    def.status = mv.statusEffect.status;
    battle.log.push(`${defName} was afflicted with ${mv.statusEffect.status}!`);
  }

  if (mv.statStage && rng() < mv.statStage.chance) {
    const targetStages = mv.statStage.target === 'SELF' ? atkStages : defStages;
    const key = mv.statStage.stat;
    targetStages[key] = Math.max(-6, Math.min(6, targetStages[key] + mv.statStage.delta));
    battle.log.push(
      `${mv.statStage.target === 'SELF' ? atkName : defName}'s ${key.toUpperCase()} ${mv.statStage.delta > 0 ? 'rose' : 'fell'}!`
    );
  }
}

export function executeBattleMove(
  state: GameState,
  moveSlotIndex: number,
  rng: () => number = Math.random
): GameState {
  if (!state.battle || state.battle.finished) return state;
  const battle: BattleState = {
    ...state.battle,
    enemyTeam: state.battle.enemyTeam.map((e) => ({ ...e, moves: e.moves.map((m) => ({ ...m })) })),
    playerStages: { ...state.battle.playerStages },
    enemyStages: { ...state.battle.enemyStages },
    bondGauge: Math.min(100, (state.battle.bondGauge ?? 0) + 25),
    log: [],
    lastBeats: [],
    turn: state.battle.turn + 1,
    playerAnim: 'idle',
    enemyAnim: 'idle',
  };
  const party = state.party.map((p) => ({ ...p, moves: p.moves.map((m) => ({ ...m })) }));

  const playerMon = party[battle.activePlayerIdx];
  const enemyMon = battle.enemyTeam[battle.activeEnemyIdx];
  if (!playerMon || !enemyMon || playerMon.currentHp <= 0) return state;

  const pMoveSlot = playerMon.moves[moveSlotIndex] ?? playerMon.moves[0];
  const pMove = MOVE_BY_ID[pMoveSlot.moveId] ?? MOVE_BY_ID['tackle_pounce'];
  const eMoveSlot = enemyMon.moves[Math.floor(rng() * enemyMon.moves.length)] ?? enemyMon.moves[0];
  const eMove = MOVE_BY_ID[eMoveSlot.moveId] ?? MOVE_BY_ID['tackle_pounce'];

  const pSpeed =
    playerMon.stats.spd * stageMult(battle.playerStages.spd) * (playerMon.status === 'PAR' ? 0.5 : 1);
  const eSpeed =
    enemyMon.stats.spd * stageMult(battle.enemyStages.spd) * (enemyMon.status === 'PAR' ? 0.5 : 1);
  const playerFirst =
    pMove.priority !== eMove.priority ? pMove.priority > eMove.priority : pSpeed >= eSpeed;

  const beats: BattleBeat[] = [];
  if (playerFirst) {
    runSingleSideAttack('PLAYER', party, battle, state.obedienceCap, pMove, pMoveSlot, beats, rng);
    if (battle.enemyTeam[battle.activeEnemyIdx].currentHp > 0) {
      runSingleSideAttack('ENEMY', party, battle, state.obedienceCap, eMove, eMoveSlot, beats, rng);
    }
  } else {
    runSingleSideAttack('ENEMY', party, battle, state.obedienceCap, eMove, eMoveSlot, beats, rng);
    if (party[battle.activePlayerIdx].currentHp > 0) {
      runSingleSideAttack('PLAYER', party, battle, state.obedienceCap, pMove, pMoveSlot, beats, rng);
    }
  }

  return finalizeTurnChecks(state, party, battle, beats);
}

/**
 * Palworld-inspired Partner Bond Surge!
 * When Bond Gauge hits 100%, unleash a tag-team snoot-boop combo dealing heavy priority damage + 25% heal!
 */
export function executePalBondSurge(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  if (!state.battle || state.battle.finished || (state.battle.bondGauge ?? 0) < 100) return state;
  const battle: BattleState = {
    ...state.battle,
    enemyTeam: state.battle.enemyTeam.map((e) => ({ ...e, moves: e.moves.map((m) => ({ ...m })) })),
    playerStages: { ...state.battle.playerStages },
    enemyStages: { ...state.battle.enemyStages },
    bondGauge: 0,
    log: [],
    lastBeats: [],
    turn: state.battle.turn + 1,
    playerAnim: 'attack',
    enemyAnim: 'hit',
  };
  const party = state.party.map((p) => ({ ...p, moves: p.moves.map((m) => ({ ...m })) }));
  const playerMon = party[battle.activePlayerIdx];
  const enemyMon = battle.enemyTeam[battle.activeEnemyIdx];
  const pName = playerMon.nickname || SPECIES_BY_ID[playerMon.speciesId].name;

  const dmg = Math.max(12, Math.floor(playerMon.stats.atk * 0.95 + playerMon.level * 1.9));
  const heal = Math.max(6, Math.floor(playerMon.maxHp * 0.25));
  enemyMon.currentHp = Math.max(0, enemyMon.currentHp - dmg);
  playerMon.currentHp = Math.min(playerMon.maxHp, playerMon.currentHp + heal);

  const beats: BattleBeat[] = [
    {
      actor: 'PLAYER',
      text: `✨ PAL BOND SURGE! ${pName} unleashed Max Zoomies for ${dmg} dmg & healed +${heal} HP!`,
      damage: dmg,
      heal,
      crit: true,
      targetSide: 'ENEMY',
    },
  ];
  battle.log.push(beats[0].text);

  if (enemyMon.currentHp > 0) {
    const eMoveSlot = enemyMon.moves[Math.floor(rng() * enemyMon.moves.length)] ?? enemyMon.moves[0];
    const eMove = MOVE_BY_ID[eMoveSlot.moveId] ?? MOVE_BY_ID['tackle_pounce'];
    runSingleSideAttack('ENEMY', party, battle, state.obedienceCap, eMove, eMoveSlot, beats, rng);
  }

  return finalizeTurnChecks(state, party, battle, beats);
}

/**
 * Use Healing / Status / Stat-Boost Items mid-battle (with real enemy response turn!)
 */
export function useBattleItem(
  state: GameState,
  itemId: string,
  partyIndex?: number,
  rng: () => number = Math.random
): GameState {
  if (!state.battle || state.battle.finished) return state;
  const item = ITEM_BY_ID[itemId];
  if (!item || item.category !== 'CONSUMABLE') return state;
  const rm = removeItemFromContainer(state.bag, itemId, 1);
  if (!rm.ok) return state;

  const battle: BattleState = {
    ...state.battle,
    enemyTeam: state.battle.enemyTeam.map((e) => ({ ...e, moves: e.moves.map((m) => ({ ...m })) })),
    playerStages: { ...state.battle.playerStages },
    enemyStages: { ...state.battle.enemyStages },
    bondGauge: Math.min(100, (state.battle.bondGauge ?? 0) + 15),
    log: [],
    lastBeats: [],
    turn: state.battle.turn + 1,
    playerAnim: 'idle',
    enemyAnim: 'idle',
  };
  const party = state.party.map((p) => ({ ...p, moves: p.moves.map((m) => ({ ...m })) }));
  const idx = partyIndex ?? battle.activePlayerIdx;
  const target = party[idx];
  if (!target) return state;
  const tName = target.nickname || SPECIES_BY_ID[target.speciesId].name;
  const beats: BattleBeat[] = [];

  if (item.revive && target.currentHp <= 0) {
    const restored = item.healHp && item.healHp >= 9999 ? target.maxHp : Math.max(1, Math.floor(target.maxHp / 2));
    target.currentHp = restored;
    target.status = 'NONE';
    const msg = `Used ${item.name}! ${tName} bounced back with ${restored} HP!`;
    battle.log.push(msg);
    beats.push({ actor: 'ITEM', text: msg, heal: restored, targetSide: 'PLAYER' });
  } else if (item.healHp && target.currentHp > 0) {
    const before = target.currentHp;
    target.currentHp = Math.min(target.maxHp, target.currentHp + item.healHp);
    if (item.curesStatus === 'ALL') target.status = 'NONE';
    const delta = target.currentHp - before;
    const msg = `Fed ${tName} a ${item.name}! (+${delta} HP)`;
    battle.log.push(msg);
    beats.push({ actor: 'ITEM', text: msg, heal: delta, targetSide: 'PLAYER' });
  } else if (item.curesStatus) {
    target.status = 'NONE';
    const msg = `Used ${item.name} — ${tName} is feeling fresh!`;
    battle.log.push(msg);
    beats.push({ actor: 'ITEM', text: msg, targetSide: 'PLAYER' });
  } else if (item.statBoost) {
    battle.playerStages[item.statBoost] = Math.min(6, battle.playerStages[item.statBoost] + 2);
    const msg = `Used ${item.name}! ${tName}'s ${item.statBoost.toUpperCase()} sharply rose!`;
    battle.log.push(msg);
    beats.push({ actor: 'ITEM', text: msg, targetSide: 'PLAYER' });
  }

  // Enemy counter-attack turn
  const enemyMon = battle.enemyTeam[battle.activeEnemyIdx];
  if (enemyMon && enemyMon.currentHp > 0) {
    const eMoveSlot = enemyMon.moves[Math.floor(rng() * enemyMon.moves.length)] ?? enemyMon.moves[0];
    const eMove = MOVE_BY_ID[eMoveSlot.moveId] ?? MOVE_BY_ID['tackle_pounce'];
    runSingleSideAttack('ENEMY', party, battle, state.obedienceCap, eMove, eMoveSlot, beats, rng);
  }

  return finalizeTurnChecks({ ...state, bag: rm.slots }, party, battle, beats);
}

export function attemptCapturePod(
  state: GameState,
  podItemId: string,
  rng: () => number = Math.random
): GameState {
  if (!state.battle || state.battle.finished) return state;
  if (state.battle.kind !== 'WILD' && state.battle.kind !== 'LEGENDARY') {
    return {
      ...state,
      battle: {
        ...state.battle,
        log: [
          `Can’t clasp a Bond Collar on ${state.battle.trainerName ?? 'another trainer'}’s Pal! (Leave Pal-snatching to the X-Team!)`,
        ],
      },
    };
  }

  const pod = ITEM_BY_ID[podItemId];
  if (!pod?.captureMultiplier) return state;
  const rm = removeItemFromContainer(state.bag, podItemId, 1);
  if (!rm.ok) {
    return {
      ...state,
      battle: { ...state.battle, log: [`Out of ${pod.name}s!`] },
    };
  }

  const target = state.battle.enemyTeam[state.battle.activeEnemyIdx];
  const sp = SPECIES_BY_ID[target.speciesId];
  const catchChance = estimateCaptureChancePct(target, podItemId) / 100;

  if (rng() <= catchChance) {
    const captured: CreatureInstance = {
      ...target,
      originalTrainer: state.playerName,
      caughtZone: state.zoneId,
      caughtWith: pod.id,
      isTraded: false,
    };
    const routed = addCreatureToPartyOrVault({ ...state, bag: rm.slots }, captured);
    if (routed.destination === 'FULL') {
      return {
        ...state,
        bag: rm.slots,
        battle: {
          ...state.battle,
          log: ['All 6 Party slots and all 240 Bio-Vault slots (12×20) are FULL!'],
        },
      };
    }

    const destLabel =
      routed.destination === 'PARTY'
        ? 'joined your active squad!'
        : `was beamed to Bio-Vault Box ${(routed.boxIndex ?? 0) + 1}!`;

    return {
      ...routed.state,
      battle: {
        ...state.battle,
        enemyAnim: 'capture',
        finished: 'CAUGHT',
        lastBeats: [{ actor: 'CAPTURE', text: `Click! Bonded! ${sp.name} ${destLabel}` }],
        log: [`Bonded! ${sp.name} happily clasped the ${pod.name} and ${destLabel}`],
      },
    };
  }

  // Failed bond -> enemy strikes back!
  const battle: BattleState = {
    ...state.battle,
    enemyTeam: state.battle.enemyTeam.map((e) => ({ ...e, moves: e.moves.map((m) => ({ ...m })) })),
    playerStages: { ...state.battle.playerStages },
    enemyStages: { ...state.battle.enemyStages },
    log: [`Aww! ${sp.name} wiggled right out of the ${pod.name}! Try weakening it more!`],
    lastBeats: [],
    turn: state.battle.turn + 1,
    playerAnim: 'idle',
    enemyAnim: 'idle',
  };
  const party = state.party.map((p) => ({ ...p, moves: p.moves.map((m) => ({ ...m })) }));
  const beats: BattleBeat[] = [{ actor: 'CAPTURE', text: `${sp.name} wiggled free!` }];
  const enemyMon = battle.enemyTeam[battle.activeEnemyIdx];
  const eMoveSlot = enemyMon.moves[Math.floor(rng() * enemyMon.moves.length)] ?? enemyMon.moves[0];
  const eMove = MOVE_BY_ID[eMoveSlot.moveId] ?? MOVE_BY_ID['tackle_pounce'];
  runSingleSideAttack('ENEMY', party, battle, state.obedienceCap, eMove, eMoveSlot, beats, rng);

  return finalizeTurnChecks({ ...state, bag: rm.slots }, party, battle, beats);
}

export function switchBattleCreature(state: GameState, partyIndex: number): GameState {
  if (!state.battle || state.battle.finished) return state;
  const candidate = state.party[partyIndex];
  if (!candidate || candidate.currentHp <= 0 || partyIndex === state.battle.activePlayerIdx) {
    return state;
  }
  return {
    ...state,
    battle: {
      ...state.battle,
      activePlayerIdx: partyIndex,
      playerStages: defaultStages(),
      log: [`Tagged in ${candidate.nickname || SPECIES_BY_ID[candidate.speciesId].name}!`],
    },
  };
}

export function attemptBattleRun(state: GameState): GameState {
  if (!state.battle || state.battle.finished) return state;
  if (!state.battle.canRun) {
    return {
      ...state,
      battle: {
        ...state.battle,
        log: [
          state.battle.isXTeamAmbush
            ? 'The X-Team blocked the escape route with an electric scooter barricade!'
            : 'No running from a Trainer or Arena Gauntlet battle!',
        ],
      },
    };
  }
  return {
    ...state,
    battle: {
      ...state.battle,
      finished: 'RAN',
      log: ['Slipped away cleanly into the San Francisco fog!'],
    },
  };
}

export function closeFinishedBattle(state: GameState): GameState {
  if (!state.battle?.finished) return state;
  return { ...state, battle: null };
}
