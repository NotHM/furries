import { ITEM_BY_ID } from '../data/items';
import { MOVE_BY_ID } from '../data/moves';
import { SPECIES_BY_ID } from '../data/species';
import { BOSS_TRAINERS, TRAINER_BY_ID, createXTeamAmbushProfile } from '../data/entities';
import { STORY_FLAGS } from '../data/storyArc';
import { getTypeEffectiveness } from '../data/typesMatrix';
import {
  OPENING_WILD_QUIPS,
  RECRUIT_JOIN_LINES,
  TRAINER_CLAPBACK_LINES,
  TRAINER_ROAST_LINES,
  getSpeciesVibeArchetype,
  pickBanterPrompt,
  pickRandomLine,
} from '../data/vibeCheckData';
import {
  BattleBeat,
  BattleModifierId,
  BattleState,
  BattleVfxKind,
  CreatureInstance,
  GAME_LIMITS,
  GameState,
  HmAbility,
  MoveDef,
  VibeArchetype,
  VibeMood,
} from '../types/core';
import {
  addCreatureToPartyOrVault,
  awardExperience,
  createCreatureInstance,
  healFullParty,
} from './creatureFactory';
import { addItemToBag, removeItemFromContainer } from './inventoryEngine';
import { computePrimalAiState, triggerSystemAiEvent } from './primalAiDirector';

const OBEDIENCE_CAPS = [10, 20, 30, 40, 50, 65, 75, 85, 100];
const BADGE_HM_UNLOCKS: Record<number, HmAbility> = {
  1: 'FLARE',
  2: 'SHRED',
  3: 'GLIDE',
  4: 'HEAVE',
  5: 'SKIM',
};

function classifyMoveVfx(move: MoveDef): BattleVfxKind {
  if (move.category === 'Status') {
    if (move.statStage) return move.statStage.target === 'SELF' ? 'BUFF' : 'DEBUFF';
    return 'STATUS_ICON';
  }
  if (move.category === 'Special') {
    if (move.type === 'Tide' || move.type === 'Gale' || move.type === 'Mind') return 'WAVE';
    if (move.power >= 80) return 'BEAM';
    return 'PROJECTILE';
  }
  return move.power >= 75 ? 'BURST' : 'SLASH';
}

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

function moodFromVibe(vibe: number): VibeMood {
  if (vibe >= 100) return 'VIBED';
  if (vibe >= 70) return 'HYPED';
  if (vibe >= 35) return 'CURIOUS';
  if (vibe <= 10) return 'ANNOYED';
  return 'GUARDED';
}

function partyHasRelic(state: GameState, itemId: string): boolean {
  return (
    state.bag.some((s) => s.itemId === itemId && s.quantity > 0) ||
    state.party.some((p) => p.heldItemId === itemId)
  );
}

/**
 * Computes exact Vibe boost for an SF Recruitment Perk or sharable Bay snack.
 * Replaces old Gen-1 Pokeball catch-rate RNG!
 */
export function estimateVibeGainPct(
  target: CreatureInstance,
  itemId = 'capture_pod',
  archetype?: VibeArchetype,
  modifier?: BattleModifierId | null
): number {
  const item = ITEM_BY_ID[itemId];
  if (!item) return 0;
  if (item.instantRecruit || (item.captureMultiplier ?? 0) >= 255) return 100;
  const arch = archetype ?? getSpeciesVibeArchetype(target.speciesId);
  let gain = item.vibeBoost ?? Math.round((item.captureMultiplier ?? 1) * 35);
  if (item.vibeFavoriteArchetypes?.includes(arch)) {
    gain += arch === 'TECH_GREMLIN' && item.id === 'relic_alien_cell' ? 25 : 20;
  }
  const hpRatio = target.currentHp / Math.max(1, target.maxHp);
  if (arch === 'DIVA_APEX' && hpRatio > 0.6) {
    gain = Math.round(gain * 0.45);
  } else if (arch === 'SCRAPPY_BRAWLER' && hpRatio < 0.65) {
    gain += 12;
  } else if (target.status === 'SLP' || target.status === 'FRZ') {
    gain += 10;
  }
  if (modifier === 'VIBE_SURGE' || modifier === 'CROSS_SKU_RIFT') {
    gain = Math.round(gain * 1.4);
  }
  return Math.max(8, Math.min(100, gain));
}

/** Backwards-compatible alias returning live Vibe gain preview (0..100). */
export function estimateCaptureChancePct(
  target: CreatureInstance,
  podItemId = 'capture_pod'
): number {
  return estimateVibeGainPct(target, podItemId);
}

function getRivalCounterStarter(storyFlags: string[], stage: 0 | 1 | 2): number {
  const playerPicked = storyFlags.includes('STARTER_1')
    ? 1
    : storyFlags.includes('STARTER_7')
    ? 7
    : 4;
  // Counter map matches Prof. Lupin's adoption line: 1->4, 4->7, 7->1
  const counterBase = playerPicked === 1 ? 4 : playerPicked === 7 ? 1 : 7;
  return counterBase + stage;
}

function formatEnemyPrefix(battle: BattleState, speciesName: string): string {
  if (battle.kind === 'WILD' || battle.kind === 'LEGENDARY') return `Foe ${speciesName}`;
  const owner = battle.trainerName ? battle.trainerName.split(' (')[0] : 'Rival';
  return `${owner}'s ${speciesName}`;
}

export function startWildBattle(
  state: GameState,
  speciesId: number,
  level: number,
  opts?: { modifier?: BattleModifierId | null; questId?: string; isAlpha?: boolean }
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
  const arch = getSpeciesVibeArchetype(speciesId);
  const startVibe =
    (arch === 'DIVA_APEX' ? 10 : arch === 'COZY_SOFTIE' ? 28 : 20) +
    (partyHasRelic(state, 'relic_lucky_tag') ? 10 : 0);
  const quip = pickRandomLine(OPENING_WILD_QUIPS[arch]);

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
      vibeMeter: Math.min(45, startVibe),
      vibeArchetype: arch,
      vibeMood: moodFromVibe(startVibe),
      activeBanter: null,
      enemyQuip: quip,
      pendingPostSparRecruit: false,
      activeModifier: opts?.modifier ?? null,
      questId: opts?.questId,
      turn: 1,
      log: [
        `${opts?.isAlpha ? 'ALPHA ' : ''}Wild ${sp?.name ?? 'Furry'} (Lv.${level}) stepped out of the tall grass!`,
        'Zero trapping spheres here: win them over with VIBE checks or spar first!',
      ],
      lastBeats: [],
      playerAnim: 'idle',
      enemyAnim: 'idle',
      canRun: true,
    },
  };
}

export function startXTeamAmbushBattle(
  state: GameState,
  opts?: { modifier?: BattleModifierId | null; questId?: string }
): GameState {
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
      vibeMeter: 0,
      activeModifier: opts?.modifier ?? null,
      questId: opts?.questId,
      turn: 1,
      log: [`RARE X-TEAM AMBUSH! ${xTeam.introLine}`],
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

  // Dynamically sync Rival Vex's starter to the true counter-starter Prof. Lupin announced!
  const enemyTeam = tr.team.map((m, idx) => {
    let spId = m.speciesId;
    if ((tr.tier === 'RIVAL' || tr.id === 'boss_gauntlet_5') && idx === tr.team.length - 1) {
      const stage: 0 | 1 | 2 = [1, 4, 7].includes(m.speciesId)
        ? 0
        : [2, 5, 8].includes(m.speciesId)
        ? 1
        : [3, 6, 9].includes(m.speciesId)
        ? 2
        : 0;
      if ([1, 2, 3, 4, 5, 6, 7, 8, 9].includes(m.speciesId)) {
        spId = getRivalCounterStarter(state.storyFlags, stage);
      }
    }
    return createCreatureInstance(spId, m.level, {
      originalTrainer: tr.name,
      caughtZone: tr.zoneId,
    });
  });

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

  const cleanClass = tr.archetypeClass.trim();
  const displayName = tr.name.toLowerCase().includes(cleanClass.toLowerCase()) ||
    (cleanClass.toLowerCase().includes('rival') && tr.name.toLowerCase().includes('rival'))
    ? tr.name
    : `${cleanClass} ${tr.name}`;

  const isLegend = kind === 'LEGENDARY';
  const arch = isLegend ? getSpeciesVibeArchetype(enemyTeam[0].speciesId) : undefined;
  const startVibe = isLegend ? 10 + (partyHasRelic(state, 'relic_lucky_tag') ? 10 : 0) : 0;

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
      vibeMeter: startVibe,
      vibeArchetype: arch,
      vibeMood: isLegend ? moodFromVibe(startVibe) : undefined,
      enemyQuip: isLegend && arch ? pickRandomLine(OPENING_WILD_QUIPS[arch]) : null,
      activeBanter: null,
      pendingPostSparRecruit: false,
      heckledTrainer: false,
      turn: 1,
      log: [`${displayName}: "${tr.introLine}"`],
      lastBeats: [],
      playerAnim: 'idle',
      enemyAnim: 'idle',
      canRun: isLegend,
      gauntletStep: tr.gauntletOrder,
      rewardCredits: tr.rewardCredits,
    },
  };
}

export function calcMoveDamage(
  attacker: CreatureInstance,
  defender: CreatureInstance,
  move: MoveDef,
  atkStages: BattleState['playerStages'],
  defStages: BattleState['enemyStages'],
  rng: () => number,
  modifier?: BattleModifierId | null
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

  // Held Relic power bonus!
  let relicMult = 1.0;
  if (attacker.heldItemId) {
    const held = ITEM_BY_ID[attacker.heldItemId];
    if (held?.heldPowerMult && (!held.heldPowerTypes || held.heldPowerTypes.includes(move.type))) {
      relicMult = held.heldPowerMult;
    }
  }

  // Active Quest Battle Modifier bonus!
  let modMult = 1.0;
  if (modifier === 'VOLT_GRID' && move.type === 'Volt') modMult = 1.25;
  if (modifier === 'FOG_BANK' && move.type === 'Tide') modMult = 1.2;
  if (modifier === 'CROSS_SKU_RIFT') modMult = 1.15;

  const crit = rng() < 0.0625;
  const critMult = crit ? 1.5 : 1.0;
  const variance = 0.85 + rng() * 0.15;
  const hits = move.multiHit
    ? move.multiHit[0] + Math.floor(rng() * (move.multiHit[1] - move.multiHit[0] + 1))
    : 1;

  const base =
    (((2 * attacker.level) / 5 + 2) * move.power * (atkStat / Math.max(1, defStat))) / 50 + 2;
  const damage = Math.max(
    1,
    Math.floor(base * stab * effectiveness * relicMult * modMult * critMult * variance * hits)
  );
  return { damage, effectiveness, crit };
}

function getCreditBonusMultiplier(party: CreatureInstance[]): number {
  let mult = 1.0;
  for (const mon of party) {
    if (mon.heldItemId) {
      const held = ITEM_BY_ID[mon.heldItemId];
      if (held?.heldCreditMult && held.heldCreditMult > mult) mult = held.heldCreditMult;
    }
  }
  return mult;
}

function resolvePostVictory(state: GameState, battle: BattleState): GameState {
  let next = { ...state };
  const logs = [...battle.log];
  const creditMult = getCreditBonusMultiplier(next.party);

  if (battle.isXTeamAmbush) {
    const payout = Math.round((battle.rewardCredits ?? 600) * creditMult);
    const bonusItemId =
      next.xTeamDefeats % 3 === 0
        ? 'great_pod'
        : next.xTeamDefeats % 3 === 1
        ? 'relic_brawn_wrap'
        : 'relic_alien_cell';
    const lootRes = addItemToBag(next, bonusItemId, bonusItemId === 'great_pod' ? 2 : 1);
    next = {
      ...lootRes.state,
      credits: lootRes.state.credits + payout,
      xTeamDefeats: next.xTeamDefeats + 1,
      primalAi: triggerSystemAiEvent(next.primalAi, next.badges.length, 'XTEAM_WRECKED'),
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
    const payout = Math.round((tr.rewardCredits ?? 0) * creditMult);
    next.credits += payout;
    logs.push(`${tr.name} defeated! "${tr.defeatLine}" (+${payout} CR)`);

    if (tr.tier === 'RIVAL') {
      next.primalAi = triggerSystemAiEvent(next.primalAi, next.badges.length, 'RIVAL_DEFEATED', {
        zoneName: next.zoneId,
      });
      if (tr.id === 'story_rival_1' && !next.storyFlags.includes(STORY_FLAGS.RIVAL_1_DONE)) {
        next.storyFlags = [...next.storyFlags, STORY_FLAGS.RIVAL_1_DONE];
      }
    }

    // Canonical Plot Milestone Flags!
    if (tr.id === 'boss_kael_1' && !next.storyFlags.includes(STORY_FLAGS.SPIRIT_LENS_OBTAINED)) {
      next.storyFlags = [...next.storyFlags, STORY_FLAGS.SPIRIT_LENS_OBTAINED];
      const lensRes = addItemToBag(next, 'key_spirit_lens', 1);
      if (lensRes.ok) next = lensRes.state;
      logs.push('STORY MILESTONE! Seized the Spirit Lens! Salesforce Prism Tower is now unlocked!');
    }
    if (tr.id === 'story_kael_2' && !next.storyFlags.includes(STORY_FLAGS.PRISM_LIBERATED)) {
      next.storyFlags = [...next.storyFlags, STORY_FLAGS.PRISM_LIBERATED];
      logs.push('ACT IV UNLOCKED! Salesforce Prism Tower liberated! Visit the CEO for your SF Lease!');
    }
    if (tr.id === 'boss_gym_8' && !next.storyFlags.includes(STORY_FLAGS.TWIN_PEAKS_CLEARED)) {
      next.storyFlags = [...next.storyFlags, STORY_FLAGS.TWIN_PEAKS_CLEARED];
    }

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
                  `Gauntlet Bout ${tr.gauntletOrder}/5 cleared! No retreat to town. Next Apex Boss approaches!`,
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
        storyFlags: next.storyFlags.includes(STORY_FLAGS.CHAMPION_CROWNED)
          ? next.storyFlags
          : [...next.storyFlags, STORY_FLAGS.CHAMPION_CROWNED],
        primalAi: computePrimalAiState(
          8,
          'NEW ACHIEVEMENT! SF BAY CHAMPION! ALL 5 GAUNTLET BOSSES CRUSHED! SAN ANDREAS ZERO-ORIGIN ABYSS UNLOCKED!',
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
  for (const [side, mon] of [
    ['PLAYER', party[battle.activePlayerIdx]] as const,
    ['ENEMY', battle.enemyTeam[battle.activeEnemyIdx]] as const,
  ]) {
    if (mon.currentHp > 0 && (mon.status === 'BRN' || mon.status === 'PSN')) {
      const tick = Math.max(1, Math.floor(mon.maxHp / 8));
      mon.currentHp = Math.max(0, mon.currentHp - tick);
      const spName = SPECIES_BY_ID[mon.speciesId].name;
      const label = side === 'ENEMY' ? formatEnemyPrefix(battle, spName) : mon.nickname || spName;
      const msg = `${label} took ${tick} ${mon.status} damage!`;
      battle.log.push(msg);
      beats.push({
        actor: 'SYSTEM',
        phase: 'STATUS',
        text: msg,
        damage: tick,
        targetSide: side,
        vfxKind: 'STATUS_ICON',
        playerHpAfter: party[battle.activePlayerIdx].currentHp,
        enemyHpAfter: battle.enemyTeam[battle.activeEnemyIdx].currentHp,
        durationMs: 520,
      });
    }
  }

  battle.lastBeats = beats;

  // Handle enemy faint
  if (battle.enemyTeam[battle.activeEnemyIdx].currentHp <= 0) {
    const faintedEnemy = battle.enemyTeam[battle.activeEnemyIdx];
    const enemySp = SPECIES_BY_ID[faintedEnemy.speciesId];
    battle.enemyAnim = 'faint';
    battle.log.push(`${formatEnemyPrefix(battle, enemySp.name)} fainted!`);

    const expMult = battle.activeModifier === 'DOUBLE_EXP' ? 2.0 : 1.0;
    const expGain = Math.max(22, Math.floor(((enemySp.baseExp * faintedEnemy.level) / 3.8) * expMult));
    const expRes = awardExperience(party[battle.activePlayerIdx], expGain, { deferEvolution: true });
    party[battle.activePlayerIdx] = expRes.creature;
    battle.log.push(`Gained ${expGain} EXP!`, ...expRes.messages);

    // Bench EXP Share if any party Pal holds Telemetry EXP Link
    const hasExpLink = party.some((p) => p.heldItemId && ITEM_BY_ID[p.heldItemId]?.heldExpShare);
    if (hasExpLink) {
      const share = Math.max(8, Math.floor(expGain * 0.4));
      for (let i = 0; i < party.length; i++) {
        if (i !== battle.activePlayerIdx && party[i].currentHp > 0) {
          party[i] = awardExperience(party[i], share, { deferEvolution: true }).creature;
        }
      }
      battle.log.push(`EXP Link shared +${share} EXP with bench Pals!`);
    }

    const nextPendingEvo = expRes.readyEvolution
      ? {
          partyIndex: battle.activePlayerIdx,
          creatureUid: expRes.creature.uid,
          fromSpeciesId: expRes.readyEvolution.fromSpeciesId,
          toSpeciesId: expRes.readyEvolution.toSpeciesId,
          trigger: 'LEVEL' as const,
        }
      : state.pendingEvolution;

    // Post-Spar Respect Recruitment! If wild/legendary dropped to 0 HP with Vibe >= 60, offer invite!
    const isWildRecruitable = battle.kind === 'WILD' || battle.kind === 'LEGENDARY';
    if (isWildRecruitable && battle.vibeMeter >= 60) {
      battle.pendingPostSparRecruit = true;
      battle.enemyQuip = `"Whoa, you have got hands! Mind if I tag along after a burrito?"`;
      battle.log.push(`WAIT! ${enemySp.name} respects your hands (${battle.vibeMeter}% Vibe). Invite to squad?`);
      return { ...state, party, pendingEvolution: nextPendingEvo, battle };
    }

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
        playerX: 14,
        playerY: 11,
        floor: 1,
        gauntletLocked: false,
        gauntletProgress: 0,
        primalAi: triggerSystemAiEvent(state.primalAi, state.badges.length, 'PARTY_BLACKOUT'),
        battle: {
          ...battle,
          log: [...battle.log, 'All Pals fainted! A surge-priced Waymo hauled your squad to FurryCare.'],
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

  const atkRawName = atk.nickname || SPECIES_BY_ID[atk.speciesId].name;
  const defRawName = def.nickname || SPECIES_BY_ID[def.speciesId].name;
  const atkName = side === 'ENEMY' ? formatEnemyPrefix(battle, atkRawName) : atkRawName;
  const defName = side === 'PLAYER' ? formatEnemyPrefix(battle, defRawName) : defRawName;

  if (side === 'PLAYER' && atk.isTraded && atk.level > obedienceCap && rng() < 0.35) {
    const msg = `${atkName} got distracted grooming its beans! (Needs Badge cap Lv.${obedienceCap})`;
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
  const prePlayerHp = party[battle.activePlayerIdx].currentHp;
  const preEnemyHp = battle.enemyTeam[battle.activeEnemyIdx].currentHp;
  const vfxKind = classifyMoveVfx(mv);
  battle.log.push(useMsg);

  // Beat 1: Move announcement (HP frozen at pre-hit values so the player sees their move coming!)
  beats.push({
    actor: side,
    phase: 'ANNOUNCE',
    text: useMsg,
    moveName: mv.name,
    moveType: mv.type,
    moveCategory: mv.category,
    targetSide,
    playerHpAfter: prePlayerHp,
    enemyHpAfter: preEnemyHp,
    vibeAfter: battle.vibeMeter,
    bondAfter: battle.bondGauge,
    durationMs: 520,
  });

  const accMod = battle.activeModifier === 'FOG_BANK' ? -10 : 0;
  if (rng() * 100 > Math.max(40, mv.accuracy + accMod)) {
    const missMsg = `${atkName}'s ${mv.name} missed!`;
    battle.log.push(missMsg);
    beats.push({
      actor: side,
      phase: 'RESULT',
      text: missMsg,
      playerHpAfter: prePlayerHp,
      enemyHpAfter: preEnemyHp,
      durationMs: 580,
    });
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
    const res = calcMoveDamage(atk, def, mv, atkStages, defStages, rng, battle.activeModifier);
    if (res.effectiveness === 0) {
      const msg = `It doesn't affect ${defName}...`;
      battle.log.push(msg);
      beats.push({
        actor: side,
        phase: 'RESULT',
        text: msg,
        damage: 0,
        effectiveness: 0,
        targetSide,
        playerHpAfter: prePlayerHp,
        enemyHpAfter: preEnemyHp,
        durationMs: 620,
      });
    } else {
      def.currentHp = Math.max(0, def.currentHp - res.damage);

      // Beat 2: Elemental VFX + Hit-Stop + Damage popup + HP drain on ONLY the struck target!
      beats.push({
        actor: side,
        phase: 'ATTACK',
        text: `${defName} took ${res.damage} damage!`,
        damage: res.damage,
        crit: res.crit,
        effectiveness: res.effectiveness,
        moveName: mv.name,
        moveType: mv.type,
        moveCategory: mv.category,
        vfxKind,
        targetSide,
        playerHpAfter: party[battle.activePlayerIdx].currentHp,
        enemyHpAfter: battle.enemyTeam[battle.activeEnemyIdx].currentHp,
        vibeAfter: battle.vibeMeter,
        bondAfter: battle.bondGauge,
        durationMs: 680,
      });

      const resultNotes: string[] = [];
      if (res.crit) {
        battle.log.push('A critical hit!');
        resultNotes.push('A critical hit!');
      }
      if (res.effectiveness >= 2) {
        battle.log.push('It is super effective!');
        resultNotes.push('It is super effective!');
      } else if (res.effectiveness < 1) {
        battle.log.push('It is not very effective...');
        resultNotes.push('It is not very effective...');
      }

      // Combat synergy with Vibe Check!
      if (side === 'PLAYER' && (battle.kind === 'WILD' || battle.kind === 'LEGENDARY') && def.currentHp > 0) {
        const arch = battle.vibeArchetype ?? getSpeciesVibeArchetype(def.speciesId);
        const hpRatio = def.currentHp / Math.max(1, def.maxHp);
        if (arch === 'SCRAPPY_BRAWLER' || arch === 'DIVA_APEX') {
          const boost = res.crit || res.effectiveness >= 2 ? 18 : 10;
          battle.vibeMeter = Math.min(99, battle.vibeMeter + boost);
          battle.enemyQuip = '"Okay, respect! That hit actually stung."';
        } else if (arch === 'DRAMA_QUEEN' && (res.crit || res.effectiveness >= 2)) {
          battle.vibeMeter = Math.min(99, battle.vibeMeter + 16);
          battle.enemyQuip = '"Oh the DRAMA! Nice shot!"';
        } else if (arch === 'COZY_SOFTIE' && hpRatio < 0.4) {
          battle.vibeMeter = Math.max(0, battle.vibeMeter - 12);
          battle.enemyQuip = '"Ow! Chill out, we could have just talked!"';
        }
        battle.vibeMood = moodFromVibe(battle.vibeMeter);
      }

      // Beat 3: Optional Crit / Effectiveness reaction beat!
      if (resultNotes.length > 0) {
        beats.push({
          actor: side,
          phase: 'RESULT',
          text: resultNotes.join(' '),
          crit: res.crit,
          effectiveness: res.effectiveness,
          targetSide,
          playerHpAfter: party[battle.activePlayerIdx].currentHp,
          enemyHpAfter: battle.enemyTeam[battle.activeEnemyIdx].currentHp,
          vibeAfter: battle.vibeMeter,
          bondAfter: battle.bondGauge,
          durationMs: 620,
        });
      }

      if (mv.drainRatio) {
        const heal = Math.max(1, Math.floor(res.damage * mv.drainRatio));
        atk.currentHp = Math.min(atk.maxHp, atk.currentHp + heal);
        const drainMsg = `${atkName} drained ${heal} HP!`;
        battle.log.push(drainMsg);
        beats.push({
          actor: side,
          phase: 'HEAL',
          text: drainMsg,
          heal,
          targetSide: side,
          playerHpAfter: party[battle.activePlayerIdx].currentHp,
          enemyHpAfter: battle.enemyTeam[battle.activeEnemyIdx].currentHp,
          durationMs: 500,
        });
      }
      if (mv.recoilRatio) {
        const rec = Math.max(1, Math.floor(res.damage * mv.recoilRatio));
        atk.currentHp = Math.max(0, atk.currentHp - rec);
        const recMsg = `${atkName} took ${rec} recoil damage!`;
        battle.log.push(recMsg);
        beats.push({
          actor: side,
          phase: 'STATUS',
          text: recMsg,
          damage: rec,
          targetSide: side,
          playerHpAfter: party[battle.activePlayerIdx].currentHp,
          enemyHpAfter: battle.enemyTeam[battle.activeEnemyIdx].currentHp,
          durationMs: 500,
        });
      }
    }
  } else if (mv.drainRatio) {
    const heal = Math.max(1, Math.floor(atk.maxHp * mv.drainRatio));
    atk.currentHp = Math.min(atk.maxHp, atk.currentHp + heal);
    const healMsg = `${atkName} recovered ${heal} HP!`;
    battle.log.push(healMsg);
    beats.push({
      actor: side,
      phase: 'HEAL',
      text: healMsg,
      heal,
      vfxKind: 'BUFF',
      targetSide: side,
      playerHpAfter: party[battle.activePlayerIdx].currentHp,
      enemyHpAfter: battle.enemyTeam[battle.activeEnemyIdx].currentHp,
      durationMs: 620,
    });
  } else {
    beats.push({
      actor: side,
      phase: 'VFX',
      text: `${atkName} shifted the tempo!`,
      moveType: mv.type,
      moveCategory: mv.category,
      vfxKind,
      targetSide: mv.statStage?.target === 'SELF' ? side : targetSide,
      playerHpAfter: prePlayerHp,
      enemyHpAfter: preEnemyHp,
      durationMs: 560,
    });
  }

  if (mv.statusEffect && def.currentHp > 0 && def.status === 'NONE' && rng() < mv.statusEffect.chance) {
    def.status = mv.statusEffect.status;
    const stMsg = `${defName} was afflicted with ${mv.statusEffect.status}!`;
    battle.log.push(stMsg);
    beats.push({
      actor: side,
      phase: 'STATUS',
      text: stMsg,
      vfxKind: 'STATUS_ICON',
      targetSide,
      playerHpAfter: party[battle.activePlayerIdx].currentHp,
      enemyHpAfter: battle.enemyTeam[battle.activeEnemyIdx].currentHp,
      durationMs: 520,
    });
  }

  if (mv.statStage && rng() < mv.statStage.chance) {
    const stageTargetSide = mv.statStage.target === 'SELF' ? side : targetSide;
    const targetStages = mv.statStage.target === 'SELF' ? atkStages : defStages;
    const key = mv.statStage.stat;
    targetStages[key] = Math.max(-6, Math.min(6, targetStages[key] + mv.statStage.delta));
    const sMsg = `${mv.statStage.target === 'SELF' ? atkName : defName}'s ${key.toUpperCase()} ${mv.statStage.delta > 0 ? 'rose' : 'fell'}!`;
    battle.log.push(sMsg);
    beats.push({
      actor: side,
      phase: 'STATUS',
      text: sMsg,
      vfxKind: mv.statStage.delta > 0 ? 'BUFF' : 'DEBUFF',
      targetSide: stageTargetSide,
      playerHpAfter: party[battle.activePlayerIdx].currentHp,
      enemyHpAfter: battle.enemyTeam[battle.activeEnemyIdx].currentHp,
      durationMs: 500,
    });
  }
}

function finalizeSuccessfulRecruit(
  state: GameState,
  battle: BattleState,
  usedItemId: string,
  customLine?: string,
  wasLease = false,
  wasPostSpar = false
): GameState {
  const target = battle.enemyTeam[battle.activeEnemyIdx];
  const sp = SPECIES_BY_ID[target.speciesId];
  const arch = battle.vibeArchetype ?? getSpeciesVibeArchetype(target.speciesId);
  const joinLine = customLine ?? pickRandomLine(RECRUIT_JOIN_LINES[arch]);

  const recruited: CreatureInstance = {
    ...target,
    currentHp: Math.max(1, target.currentHp),
    originalTrainer: state.playerName,
    caughtZone: state.zoneId,
    caughtWith: usedItemId,
    isTraded: false,
  };
  const routed = addCreatureToPartyOrVault(state, recruited);
  if (routed.destination === 'FULL') {
    return {
      ...state,
      battle: {
        ...battle,
        pendingPostSparRecruit: false,
        log: ['All 6 squad slots and all 240 Co-Op Loft studios (12x20) are FULL!'],
      },
    };
  }

  const destLabel =
    routed.destination === 'PARTY'
      ? 'joined your active squad!'
      : `moved into Kira's Co-Op Loft Floor ${(routed.boxIndex ?? 0) + 1}!`;

  const aiEvent = wasLease
    ? 'LEASE_USED'
    : wasPostSpar
    ? 'POST_SPAR_RECRUIT'
    : 'FIRST_VIBE_RECRUIT';

  return {
    ...routed.state,
    primalAi: triggerSystemAiEvent(routed.state.primalAi, routed.state.badges.length, aiEvent, {
      speciesName: sp.name,
    }),
    battle: {
      ...battle,
      vibeMeter: 100,
      vibeMood: 'VIBED',
      activeBanter: null,
      pendingPostSparRecruit: false,
      enemyQuip: joinLine,
      enemyAnim: 'vibed',
      finished: 'CAUGHT',
      lastBeats: [{ actor: 'CAPTURE', text: `VIBE MATCH! ${sp.name} ${destLabel}` }],
      log: [joinLine, `VIBE CHECK PASSED! ${sp.name} ${destLabel}`],
    },
  };
}

export function executeBattleMove(
  state: GameState,
  moveSlotIndex: number,
  rng: () => number = Math.random
): GameState {
  if (!state.battle || state.battle.finished || state.battle.pendingPostSparRecruit) return state;
  const battle: BattleState = {
    ...state.battle,
    activeBanter: null,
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
 * Free social Vibe Check actions (zero balls, zero items consumed):
 * - BOOP: Gentle compliment / icebreaker (best on Cozy Softies & Foodies)
 * - FLEX: Show off pose & cry (best on Scrappy Brawlers & Drama Queens, stronger when weakened)
 */
export function performVibeAction(
  state: GameState,
  action: 'BOOP' | 'FLEX',
  rng: () => number = Math.random
): GameState {
  if (!state.battle || state.battle.finished || state.battle.pendingPostSparRecruit) return state;
  if (state.battle.kind !== 'WILD' && state.battle.kind !== 'LEGENDARY') return state;

  const battle: BattleState = {
    ...state.battle,
    activeBanter: null,
    enemyTeam: state.battle.enemyTeam.map((e) => ({ ...e, moves: e.moves.map((m) => ({ ...m })) })),
    playerStages: { ...state.battle.playerStages },
    enemyStages: { ...state.battle.enemyStages },
    bondGauge: Math.min(100, (state.battle.bondGauge ?? 0) + 12),
    log: [],
    lastBeats: [],
    turn: state.battle.turn + 1,
    playerAnim: 'idle',
    enemyAnim: 'idle',
  };
  const party = state.party.map((p) => ({ ...p, moves: p.moves.map((m) => ({ ...m })) }));
  const target = battle.enemyTeam[battle.activeEnemyIdx];
  const sp = SPECIES_BY_ID[target.speciesId];
  const arch = battle.vibeArchetype ?? getSpeciesVibeArchetype(target.speciesId);
  const hpRatio = target.currentHp / Math.max(1, target.maxHp);

  let delta = 22;
  let quip = '';
  let logLine = '';

  if (action === 'BOOP') {
    if (arch === 'COZY_SOFTIE') {
      delta = 38;
      quip = '"Eep! Okay that snoot boop was 10/10."';
      logLine = `Gentle boop landed! ${sp.name} loved it (+${delta}% Vibe)!`;
    } else if (arch === 'FOODIE') {
      delta = 26;
      quip = '"Cute boop! Got a burrito to match it?"';
      logLine = `${sp.name} wiggled happily at the compliment (+${delta}% Vibe).`;
    } else if (arch === 'SCRAPPY_BRAWLER' && hpRatio > 0.75) {
      delta = -8;
      quip = '"Save the headpats until you can take a punch!"';
      logLine = `${sp.name} swatted away the boop (${delta}% Vibe). Spar first!`;
    } else if (arch === 'DIVA_APEX' && hpRatio > 0.65) {
      delta = 4;
      quip = '"Bold to boop a legend at full HP. Try sparring or banter."';
      logLine = `${sp.name} squinted down at you (+${delta}% Vibe).`;
    } else {
      delta = 22;
      quip = '"Huh. Nice change of pace from flying metal spheres."';
      logLine = `You hyped up ${sp.name} (+${delta}% Vibe).`;
    }
  } else {
    // FLEX / RESPECT SPAR
    if (arch === 'SCRAPPY_BRAWLER') {
      delta = hpRatio < 0.65 ? 44 : 26;
      quip = hpRatio < 0.65 ? '"NOW that is main-character energy! Respect!"' : '"Not bad pose, kid. Land a hit too!"';
      logLine = `You hit a fierce flex pose! ${sp.name} grinned (+${delta}% Vibe)!`;
    } else if (arch === 'DRAMA_QUEEN') {
      delta = 36;
      quip = '"Ooh, choreography! I appreciate the effort."';
      logLine = `${sp.name} applauded your dramatic pose (+${delta}% Vibe)!`;
    } else if (arch === 'DIVA_APEX') {
      delta = hpRatio <= 0.6 ? 34 : 10;
      quip = hpRatio <= 0.6 ? '"Impressive poise, challenger."' : '"Show me combat skill before flexing."';
      logLine = `You flexed at ${sp.name} (+${delta}% Vibe).`;
    } else if (arch === 'FOODIE') {
      delta = 14;
      quip = '"Cool muscles. Still cannot eat them."';
      logLine = `${sp.name} shrugged at your flex (+${delta}% Vibe).`;
    } else {
      delta = 20;
      quip = '"Okay, solid silhouette!"';
      logLine = `${sp.name} nodded at your flex (+${delta}% Vibe).`;
    }
  }

  if (delta > 0 && (battle.activeModifier === 'VIBE_SURGE' || battle.activeModifier === 'CROSS_SKU_RIFT')) {
    delta = Math.round(delta * 1.4);
  }

  battle.vibeMeter = Math.max(0, Math.min(100, battle.vibeMeter + delta));
  battle.vibeMood = moodFromVibe(battle.vibeMeter);
  battle.enemyQuip = quip;
  battle.log.push(logLine);
  const beats: BattleBeat[] = [
    {
      actor: 'PLAYER',
      phase: 'VIBE',
      text: logLine,
      vfxKind: 'VIBE_HEART',
      targetSide: 'ENEMY',
      vibeAfter: battle.vibeMeter,
      bondAfter: battle.bondGauge,
      playerHpAfter: party[battle.activePlayerIdx].currentHp,
      enemyHpAfter: target.currentHp,
      durationMs: 720,
    },
  ];

  if (battle.vibeMeter >= 100) {
    return finalizeSuccessfulRecruit({ ...state, party }, battle, 'vibe_check');
  }

  // Enemy responds unless stunned by a great read!
  const eMoveSlot = target.moves[Math.floor(rng() * target.moves.length)] ?? target.moves[0];
  const eMove = MOVE_BY_ID[eMoveSlot.moveId] ?? MOVE_BY_ID['tackle_pounce'];
  runSingleSideAttack('ENEMY', party, battle, state.obedienceCap, eMove, eMoveSlot, beats, rng);

  const out = finalizeTurnChecks(state, party, battle, beats);
  if (delta < 0 && out.battle) {
    out.primalAi = triggerSystemAiEvent(out.primalAi, out.badges.length, 'VIBE_REJECTED', {
      speciesName: sp.name,
    });
  }
  return out;
}

export function openVibeBanter(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  if (!state.battle || state.battle.finished || state.battle.pendingPostSparRecruit) return state;
  if (state.battle.kind !== 'WILD' && state.battle.kind !== 'LEGENDARY') return state;
  const target = state.battle.enemyTeam[state.battle.activeEnemyIdx];
  const arch = state.battle.vibeArchetype ?? getSpeciesVibeArchetype(target.speciesId);
  const prompt = pickBanterPrompt(arch, rng);
  return {
    ...state,
    battle: {
      ...state.battle,
      activeBanter: prompt,
      enemyQuip: prompt.prompt,
    },
  };
}

export function answerVibeBanter(
  state: GameState,
  optionIdx: number,
  rng: () => number = Math.random
): GameState {
  if (!state.battle || state.battle.finished || !state.battle.activeBanter) return state;
  const prompt = state.battle.activeBanter;
  const opt = prompt.options[optionIdx] ?? prompt.options[0];
  const target = state.battle.enemyTeam[state.battle.activeEnemyIdx];
  const sp = SPECIES_BY_ID[target.speciesId];

  let delta = opt.vibeDelta;
  if (delta > 0 && (state.battle.activeModifier === 'VIBE_SURGE' || state.battle.activeModifier === 'CROSS_SKU_RIFT')) {
    delta = Math.round(delta * 1.35);
  }

  const battle: BattleState = {
    ...state.battle,
    activeBanter: null,
    enemyTeam: state.battle.enemyTeam.map((e) => ({ ...e, moves: e.moves.map((m) => ({ ...m })) })),
    playerStages: { ...state.battle.playerStages },
    enemyStages: { ...state.battle.enemyStages },
    vibeMeter: Math.max(0, Math.min(100, state.battle.vibeMeter + delta)),
    enemyQuip: opt.responseLine,
    log: [opt.responseLine, `${delta >= 0 ? `+${delta}%` : `${delta}%`} Vibe with ${sp.name}!`],
    lastBeats: [],
    turn: state.battle.turn + 1,
    playerAnim: 'idle',
    enemyAnim: 'idle',
  };
  battle.vibeMood = moodFromVibe(battle.vibeMeter);
  const party = state.party.map((p) => ({ ...p, moves: p.moves.map((m) => ({ ...m })) }));

  if (battle.vibeMeter >= 100) {
    return finalizeSuccessfulRecruit({ ...state, party }, battle, 'vibe_banter');
  }

  const beats: BattleBeat[] = [{ actor: 'CAPTURE', text: opt.responseLine }];
  if (!opt.flusterEnemy) {
    const eMoveSlot = target.moves[Math.floor(rng() * target.moves.length)] ?? target.moves[0];
    const eMove = MOVE_BY_ID[eMoveSlot.moveId] ?? MOVE_BY_ID['tackle_pounce'];
    runSingleSideAttack('ENEMY', party, battle, state.obedienceCap, eMove, eMoveSlot, beats, rng);
  } else {
    battle.log.push(`${sp.name} is flustered and skipped attacking!`);
  }

  const out = finalizeTurnChecks(state, party, battle, beats);
  if (delta < 0) {
    out.primalAi = triggerSystemAiEvent(out.primalAi, out.badges.length, 'VIBE_REJECTED', {
      speciesName: sp.name,
    });
  }
  return out;
}

/**
 * Share an SF Recruitment Perk (Squad Flyer, Treat Box, VIP Lanyard, SF Lease)
 * OR a sharable SF Bay snack (Mission Burrito, Oat Matcha, RAM Crisps, Berries)!
 */
export function offerVibePerk(
  state: GameState,
  itemId: string,
  rng: () => number = Math.random
): GameState {
  if (!state.battle || state.battle.finished || state.battle.pendingPostSparRecruit) return state;
  if (state.battle.kind !== 'WILD' && state.battle.kind !== 'LEGENDARY') {
    return {
      ...state,
      battle: {
        ...state.battle,
        log: [`${state.battle.trainerName ?? 'That trainer'}'s Pal is already spoken for! Try the ROAST tab instead.`],
      },
    };
  }

  const item = ITEM_BY_ID[itemId];
  if (!item || (!item.vibeBoost && !item.captureMultiplier && !item.instantRecruit)) return state;
  const rm = removeItemFromContainer(state.bag, itemId, 1);
  if (!rm.ok) {
    return {
      ...state,
      battle: { ...state.battle, log: [`Out of ${item.name}!`] },
    };
  }

  const target = state.battle.enemyTeam[state.battle.activeEnemyIdx];
  const sp = SPECIES_BY_ID[target.speciesId];
  const arch = state.battle.vibeArchetype ?? getSpeciesVibeArchetype(target.speciesId);
  const gain = estimateVibeGainPct(target, itemId, arch, state.battle.activeModifier);
  const isFav = Boolean(item.vibeFavoriteArchetypes?.includes(arch));
  const nextVibe = item.instantRecruit ? 100 : Math.min(100, state.battle.vibeMeter + gain);

  const battle: BattleState = {
    ...state.battle,
    activeBanter: null,
    enemyTeam: state.battle.enemyTeam.map((e) => ({ ...e, moves: e.moves.map((m) => ({ ...m })) })),
    playerStages: { ...state.battle.playerStages },
    enemyStages: { ...state.battle.enemyStages },
    vibeMeter: nextVibe,
    vibeMood: moodFromVibe(nextVibe),
    log: [
      item.instantRecruit
        ? `You waved the mythical Rent-Controlled SF Lease! ${sp.name} grabbed a pen instantaneously!`
        : `Offered ${item.name}${isFav ? ' (FAVORITE!)' : ''}! +${gain}% Vibe (${nextVibe}% total).`,
    ],
    enemyQuip: item.instantRecruit
      ? '"Wait. IN-UNIT LAUNDRY in Pac Heights?! I am yours forever!"'
      : isFav
      ? '"Oh stop, you actually brought my favorite?!"'
      : '"Ooh, thoughtful! No trapping sphere either!"',
    lastBeats: [],
    turn: state.battle.turn + 1,
    playerAnim: 'idle',
    enemyAnim: 'idle',
  };

  if (nextVibe >= 100) {
    return finalizeSuccessfulRecruit(
      { ...state, bag: rm.slots },
      battle,
      item.id,
      undefined,
      Boolean(item.instantRecruit)
    );
  }

  const party = state.party.map((p) => ({ ...p, moves: p.moves.map((m) => ({ ...m })) }));
  const beats: BattleBeat[] = [{ actor: 'CAPTURE', text: battle.log[0] }];
  const eMoveSlot = target.moves[Math.floor(rng() * target.moves.length)] ?? target.moves[0];
  const eMove = MOVE_BY_ID[eMoveSlot.moveId] ?? MOVE_BY_ID['tackle_pounce'];
  runSingleSideAttack('ENEMY', party, battle, state.obedienceCap, eMove, eMoveSlot, beats, rng);

  return finalizeTurnChecks({ ...state, bag: rm.slots }, party, battle, beats);
}

/** Backwards-compatible wrapper pointing to Vibe Check perk sharing. */
export function attemptCapturePod(
  state: GameState,
  podItemId: string,
  rng: () => number = Math.random
): GameState {
  return offerVibePerk(state, podItemId, rng);
}

export function acceptPostSparRecruit(state: GameState): GameState {
  if (!state.battle?.pendingPostSparRecruit) return state;
  const target = state.battle.enemyTeam[state.battle.activeEnemyIdx];
  const sp = SPECIES_BY_ID[target.speciesId];
  return finalizeSuccessfulRecruit(
    state,
    state.battle,
    'post_spar_respect',
    `"Hands respected! I am joining your squad, ${state.playerName}!"`,
    false,
    true
  );
}

export function declinePostSparRecruit(state: GameState): GameState {
  if (!state.battle?.pendingPostSparRecruit) return state;
  const target = state.battle.enemyTeam[state.battle.activeEnemyIdx];
  const sp = SPECIES_BY_ID[target.speciesId];
  return {
    ...state,
    battle: {
      ...state.battle,
      pendingPostSparRecruit: false,
      finished: 'WIN',
      log: [...state.battle.log, `You fist-bumped ${sp.name} and let it head back to the Bay fog.`],
    },
  };
}

/**
 * Comedy ROAST / HECKLE action for Trainer / Gym / Story / X-Team battles (replaces dead OWNED tab!)
 */
export function performTrainerHeckle(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  if (!state.battle || state.battle.finished) return state;
  if (state.battle.kind === 'WILD' || state.battle.kind === 'LEGENDARY') return state;
  if (state.battle.heckledTrainer) {
    return {
      ...state,
      battle: { ...state.battle, log: [...state.battle.log, 'You already roasted them this duel! Keep battling!'] },
    };
  }
  const roast = pickRandomLine(TRAINER_ROAST_LINES, rng);
  const clap = pickRandomLine(TRAINER_CLAPBACK_LINES, rng);
  const battle: BattleState = {
    ...state.battle,
    heckledTrainer: true,
    bondGauge: Math.min(100, (state.battle.bondGauge ?? 0) + 22),
    log: [roast, `${state.battle.trainerName ?? 'Trainer'}: ${clap} (+22% Bond!)`],
    lastBeats: [{ actor: 'SYSTEM', text: '+22% Bond Surge from roast!' }],
    turn: state.battle.turn + 1,
  };
  return { ...state, battle };
}

export function executePalBondSurge(
  state: GameState,
  rng: () => number = Math.random
): GameState {
  if (!state.battle || state.battle.finished || (state.battle.bondGauge ?? 0) < 100) return state;
  const battle: BattleState = {
    ...state.battle,
    activeBanter: null,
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
      text: `PAL BOND SURGE! ${pName} unleashed Max Zoomies for ${dmg} dmg & healed +${heal} HP!`,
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
    activeBanter: null,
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
    const msg = `Fed ${tName} ${item.name}! (+${delta} HP)`;
    battle.log.push(msg);
    beats.push({ actor: 'ITEM', text: msg, heal: delta, targetSide: 'PLAYER' });
  } else if (item.curesStatus) {
    target.status = 'NONE';
    const msg = `Used ${item.name}. ${tName} is feeling fresh!`;
    battle.log.push(msg);
    beats.push({ actor: 'ITEM', text: msg, targetSide: 'PLAYER' });
  } else if (item.statBoost) {
    battle.playerStages[item.statBoost] = Math.min(6, battle.playerStages[item.statBoost] + 2);
    const msg = `Used ${item.name}! ${tName}'s ${item.statBoost.toUpperCase()} sharply rose!`;
    battle.log.push(msg);
    beats.push({ actor: 'ITEM', text: msg, targetSide: 'PLAYER' });
  }

  const enemyMon = battle.enemyTeam[battle.activeEnemyIdx];
  if (enemyMon && enemyMon.currentHp > 0) {
    const eMoveSlot = enemyMon.moves[Math.floor(rng() * enemyMon.moves.length)] ?? enemyMon.moves[0];
    const eMove = MOVE_BY_ID[eMoveSlot.moveId] ?? MOVE_BY_ID['tackle_pounce'];
    runSingleSideAttack('ENEMY', party, battle, state.obedienceCap, eMove, eMoveSlot, beats, rng);
  }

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
      activeBanter: null,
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
      activeBanter: null,
      finished: 'RAN',
      log: ['You gave a respectful wave and slipped cleanly into the San Francisco fog!'],
    },
  };
}

export function closeFinishedBattle(state: GameState): GameState {
  if (!state.battle?.finished) return state;
  return { ...state, battle: null };
}
