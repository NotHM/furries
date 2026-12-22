import { NPCS_DB } from '../data/entities';
import { ITEM_BY_ID } from '../data/items';
import { SF_ZONES_DB, ZONE_BY_ID } from '../data/sfWorld';
import { SPECIES_BY_ID } from '../data/species';
import type {
  BattleModifierId,
  ElementalType,
  GameState,
  GeneratedQuest,
  QuestKind,
} from '../types/core';
import { addItemToBag } from './inventoryEngine';

/**
 * Grounded Generative Quest Engine
 * Builds playable, BFS-verified SF Bay quests using real zones, real species spawns,
 * real NPCs, real rewards, and optional battle modifiers.
 */

function getReachableZones(startZoneId: string, badgesCount: number, maxHops = 2): string[] {
  const seen = new Set<string>([startZoneId]);
  const queue: Array<{ id: string; depth: number }> = [{ id: startZoneId, depth: 0 }];
  while (queue.length > 0) {
    const cur = queue.shift()!;
    if (cur.depth >= maxHops) continue;
    const z = ZONE_BY_ID[cur.id];
    if (!z) continue;
    for (const p of z.portals) {
      if (p.requiredBadges && badgesCount < p.requiredBadges) continue;
      if (!seen.has(p.targetZoneId)) {
        seen.add(p.targetZoneId);
        queue.push({ id: p.targetZoneId, depth: cur.depth + 1 });
      }
    }
  }
  return Array.from(seen);
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const REWARD_ITEM_POOL: string[] = [
  'great_pod',
  'ultra_pod',
  'boba_elixir',
  'mission_burrito',
  'rare_treat',
  'safari_pod',
  'primal_net',
  'relic_brawn_wrap',
  'relic_lucky_tag',
  'relic_xp_link',
];

const MODIFIER_POOL: BattleModifierId[] = [
  'FOG_BANK',
  'VOLT_GRID',
  'VIBE_SURGE',
  'DOUBLE_EXP',
  'CROSS_SKU_RIFT',
];

export function generateBayQuests(
  state: GameState,
  count = 4,
  opts?: { coopBoosted?: boolean; seedSalt?: number }
): GeneratedQuest[] {
  const coopBoosted = Boolean(opts?.coopBoosted);
  const salt = opts?.seedSalt ?? state.completedQuestCount ?? 0;
  const baseSeed = hashSeed(`${state.zoneId}:${state.badges.length}:${salt}:${state.stepsTaken}`);

  const reachableIds = getReachableZones(state.zoneId, state.badges.length, 2);
  const reachableRoutes = reachableIds
    .map((id) => ZONE_BY_ID[id])
    .filter((z) => z && z.kind === 'ROUTE' && z.encounters.length > 0);
  const reachableDungeons = reachableIds
    .map((id) => ZONE_BY_ID[id])
    .filter((z) => z && z.kind === 'DUNGEON');
  const reachableHubs = reachableIds
    .map((id) => ZONE_BY_ID[id])
    .filter((z) => z && (z.kind === 'SMALL_TOWN' || z.kind === 'MAJOR_CITY'));

  const giverPool = NPCS_DB.filter(
    (n) => n.zoneId === state.zoneId && (n.isUnique || n.role === 'GUIDE' || n.role === 'SHOPKEEPER')
  );
  const fallbackGiver = giverPool[0] ?? NPCS_DB[0];

  const kinds: QuestKind[] = [
    'VIBE_STUDY',
    'XTEAM_INTERCEPT',
    'WARM_DELIVERY',
    'TYPE_TRIAL',
    'ALPHA_HUNT',
    'DUNGEON_SWEEP',
  ];

  const quests: GeneratedQuest[] = [];
  const usedKeys = new Set<string>();

  for (let i = 0; i < count; i++) {
    const roll = (baseSeed + i * 37) >>> 0;
    let kind = kinds[roll % kinds.length];

    // Pick grounded target zone & species
    const route =
      reachableRoutes[(roll + i) % Math.max(1, reachableRoutes.length)] ??
      ZONE_BY_ID['route_01'] ??
      SF_ZONES_DB.find((z) => z.kind === 'ROUTE')!;

    if (kind === 'DUNGEON_SWEEP' && reachableDungeons.length === 0) {
      kind = 'VIBE_STUDY';
    }
    if (kind === 'WARM_DELIVERY' && reachableHubs.length < 1) {
      kind = 'TYPE_TRIAL';
    }

    const giver = giverPool[i % Math.max(1, giverPool.length)] ?? fallbackGiver;
    const rewardId =
      REWARD_ITEM_POOL[(roll + state.badges.length) % (state.badges.length >= 2 ? REWARD_ITEM_POOL.length : 5)];
    const rewardItem = ITEM_BY_ID[rewardId] ?? ITEM_BY_ID['great_pod'];
    const baseCredits = Math.round((350 + state.badges.length * 180 + (i + 1) * 75) * (coopBoosted ? 1.5 : 1));
    const modifier = MODIFIER_POOL[(roll + i) % MODIFIER_POOL.length];

    let q: GeneratedQuest;

    if (kind === 'VIBE_STUDY') {
      const enc = route.encounters[roll % route.encounters.length];
      const sp = SPECIES_BY_ID[enc?.speciesId ?? 16] ?? SPECIES_BY_ID[16];
      q = {
        id: `q_vibe_${state.zoneId}_${salt}_${i}`,
        kind,
        title: `Vibe Check: ${sp.name}`,
        briefing: `${giver.name} wants field notes on a wild ${sp.name} in ${route.name}. Recruit or spar one to log its vibe!`,
        giverNpcId: giver.id,
        giverNpcName: giver.name,
        targetZoneId: route.id,
        targetZoneName: route.name,
        targetSpeciesId: sp.id,
        targetSpeciesName: sp.name,
        requiredCount: 1,
        progress: 0,
        battleModifier: modifier,
        rewardCredits: baseCredits,
        rewardItemId: rewardItem.id,
        rewardItemName: rewardItem.name,
        status: 'AVAILABLE',
        coopBoosted,
        steps: [{ label: `Find & finish a Vibe Check with ${sp.name} in ${route.name}`, done: false }],
      };
    } else if (kind === 'XTEAM_INTERCEPT') {
      q = {
        id: `q_xteam_${state.zoneId}_${salt}_${i}`,
        kind,
        title: `Stop X-Team on ${route.name.split(':')[0]}`,
        briefing: `Chaz & Vexia were spotted pitching sketchy X-Spheres near ${route.name}. Win 1 battle there to break their signal!`,
        giverNpcId: giver.id,
        giverNpcName: giver.name,
        targetZoneId: route.id,
        targetZoneName: route.name,
        requiredCount: 1,
        progress: 0,
        battleModifier: 'VOLT_GRID',
        rewardCredits: baseCredits + 120,
        rewardItemId: 'ultra_pod',
        rewardItemName: ITEM_BY_ID['ultra_pod']?.name ?? 'VIP Con Lanyard',
        status: 'AVAILABLE',
        coopBoosted,
        steps: [{ label: `Win a battle in ${route.name}`, done: false }],
      };
    } else if (kind === 'WARM_DELIVERY') {
      const destHub = reachableHubs[(roll + 1) % reachableHubs.length] ?? ZONE_BY_ID['pacifica_cove'];
      const destNpc =
        NPCS_DB.find((n) => n.zoneId === destHub.id && (n.role === 'NURSE' || n.role === 'SHOPKEEPER' || n.isUnique)) ??
        giver;
      const destNpcShort = destNpc.name.replace(/\s*\([^)]*\)$/, '').trim();
      q = {
        id: `q_deliv_${state.zoneId}_${salt}_${i}`,
        kind,
        title: `Warm Cold Brew to ${destHub.name}`,
        briefing: `Deliver a fresh thermos of Blue Bottle Cold Brew to ${destNpcShort} in ${destHub.name} before it gets lukewarm!`,
        giverNpcId: giver.id,
        giverNpcName: giver.name,
        targetZoneId: destHub.id,
        targetZoneName: destHub.name,
        targetNpcId: destNpc.id,
        requiredCount: 1,
        progress: 0,
        stepLimit: 120,
        stepsRemaining: 120,
        rewardCredits: baseCredits + 80,
        rewardItemId: 'boba_elixir',
        rewardItemName: ITEM_BY_ID['boba_elixir']?.name ?? 'Double-Shot Matcha',
        status: 'AVAILABLE',
        coopBoosted,
        steps: [{ label: `Talk to ${destNpcShort} in ${destHub.name}`, done: false }],
      };
    } else if (kind === 'TYPE_TRIAL') {
      const enc = route.encounters[roll % route.encounters.length];
      const sp = SPECIES_BY_ID[enc?.speciesId ?? 19] ?? SPECIES_BY_ID[19];
      const tType: ElementalType = sp.types[0] ?? 'Primal';
      q = {
        id: `q_type_${state.zoneId}_${salt}_${i}`,
        kind,
        title: `${tType} Field Trial`,
        briefing: `Spar or recruit 2 wild Furries in ${route.name} while ${modifier.replace('_', ' ')} vibes roll across the Bay!`,
        giverNpcId: giver.id,
        giverNpcName: giver.name,
        targetZoneId: route.id,
        targetZoneName: route.name,
        targetType: tType,
        requiredCount: 2,
        progress: 0,
        battleModifier: modifier,
        rewardCredits: baseCredits + 150,
        rewardItemId: rewardItem.id,
        rewardItemName: rewardItem.name,
        status: 'AVAILABLE',
        coopBoosted,
        steps: [{ label: `Finish 2 battles in ${route.name} (0/2)`, done: false }],
      };
    } else if (kind === 'ALPHA_HUNT') {
      const enc = route.encounters[Math.max(0, route.encounters.length - 1)];
      const sp = SPECIES_BY_ID[enc?.speciesId ?? 25] ?? SPECIES_BY_ID[25];
      q = {
        id: `q_alpha_${state.zoneId}_${salt}_${i}`,
        kind,
        title: `Rowdy ${sp.name} Sighting`,
        briefing: `An energized ${sp.name} is hogging the snack bench at ${route.name}. Head over and win a spar or recruit them!`,
        giverNpcId: giver.id,
        giverNpcName: giver.name,
        targetZoneId: route.id,
        targetZoneName: route.name,
        targetSpeciesId: sp.id,
        targetSpeciesName: sp.name,
        requiredCount: 1,
        progress: 0,
        battleModifier: 'VIBE_SURGE',
        rewardCredits: baseCredits + 200,
        rewardItemId: 'rare_treat',
        rewardItemName: ITEM_BY_ID['rare_treat']?.name ?? 'Suspicious Protein Cookie',
        status: 'AVAILABLE',
        coopBoosted,
        steps: [{ label: `Resolve the ${sp.name} sighting in ${route.name}`, done: false }],
      };
    } else {
      const dun = reachableDungeons[roll % reachableDungeons.length];
      q = {
        id: `q_dun_${state.zoneId}_${salt}_${i}`,
        kind: 'DUNGEON_SWEEP',
        title: `Scout ${dun.name}`,
        briefing: `Explore ${dun.name} and clear 2 encounters inside so Prof. Lupin can map the fog anomalies.`,
        giverNpcId: giver.id,
        giverNpcName: giver.name,
        targetZoneId: dun.id,
        targetZoneName: dun.name,
        requiredCount: 2,
        progress: 0,
        battleModifier: 'DOUBLE_EXP',
        rewardCredits: baseCredits + 240,
        rewardItemId: rewardItem.id,
        rewardItemName: rewardItem.name,
        status: 'AVAILABLE',
        coopBoosted,
        steps: [{ label: `Complete 2 encounters in ${dun.name} (0/2)`, done: false }],
      };
    }

    const dedupeKey = `${q.kind}:${q.targetZoneId}:${q.targetSpeciesId ?? ''}`;
    if (!usedKeys.has(dedupeKey)) {
      usedKeys.add(dedupeKey);
      quests.push(q);
    }
  }

  return quests;
}

export function acceptQuest(state: GameState, questId: string): { state: GameState; ok: boolean; message: string } {
  const active = state.activeQuests ?? [];
  const available = state.availableQuests ?? [];
  if (active.length >= 4) {
    return { state, ok: false, message: 'Quest log full (4/4 active). Finish or abandon one first!' };
  }
  const found = available.find((q) => q.id === questId);
  if (!found) return { state, ok: false, message: 'Quest no longer available.' };
  const activated: GeneratedQuest = { ...found, status: 'ACTIVE' };
  return {
    state: {
      ...state,
      availableQuests: available.filter((q) => q.id !== questId),
      activeQuests: [...active, activated],
      toast: `Accepted quest: ${activated.title}!`,
    },
    ok: true,
    message: `Accepted ${activated.title}.`,
  };
}

export function abandonQuest(state: GameState, questId: string): { state: GameState; ok: boolean; message: string } {
  const active = state.activeQuests ?? [];
  const found = active.find((q) => q.id === questId);
  if (!found) return { state, ok: false, message: 'Quest not found.' };
  return {
    state: {
      ...state,
      activeQuests: active.filter((q) => q.id !== questId),
      toast: `Dropped quest: ${found.title}.`,
    },
    ok: true,
    message: `Abandoned ${found.title}.`,
  };
}

export function claimQuestReward(
  state: GameState,
  questId: string
): { state: GameState; ok: boolean; message: string } {
  const active = state.activeQuests ?? [];
  const found = active.find((q) => q.id === questId);
  if (!found || found.status !== 'READY_TO_CLAIM') {
    return { state, ok: false, message: 'Quest is not ready to claim yet!' };
  }
  const rewardRes = addItemToBag(state, found.rewardItemId, found.coopBoosted ? 2 : 1);
  const nextBase = rewardRes.ok ? rewardRes.state : state;
  const msg = `Quest complete! Earned ${found.rewardCredits} CR${
    rewardRes.ok ? ` + ${found.rewardItemName}!` : ' (Bag full, item skipped).'
  }`;
  return {
    state: {
      ...nextBase,
      credits: nextBase.credits + found.rewardCredits,
      activeQuests: active.filter((q) => q.id !== questId),
      completedQuestCount: (nextBase.completedQuestCount ?? 0) + 1,
      toast: msg,
    },
    ok: true,
    message: msg,
  };
}

export function advanceQuestsOnMove(state: GameState): GameState {
  const active = state.activeQuests ?? [];
  if (active.length === 0) return state;
  let changed = false;
  const next = active.map((q) => {
    if (q.status === 'ACTIVE' && q.kind === 'WARM_DELIVERY' && typeof q.stepsRemaining === 'number') {
      changed = true;
      const left = Math.max(0, q.stepsRemaining - 1);
      return { ...q, stepsRemaining: left };
    }
    return q;
  });
  return changed ? { ...state, activeQuests: next } : state;
}

export function advanceQuestsOnNpcTalk(state: GameState, npcId: string): GameState {
  const active = state.activeQuests ?? [];
  if (active.length === 0) return state;
  let changed = false;
  const next = active.map((q) => {
    if (q.status === 'ACTIVE' && q.kind === 'WARM_DELIVERY' && q.targetNpcId === npcId) {
      changed = true;
      return {
        ...q,
        progress: q.requiredCount,
        status: 'READY_TO_CLAIM' as const,
        steps: q.steps?.map((s) => ({ ...s, done: true })),
      };
    }
    return q;
  });
  return changed
    ? { ...state, activeQuests: next, toast: 'Delivery complete! Claim your reward on the Quest Board!' }
    : state;
}

export function advanceQuestsOnBattleFinish(
  state: GameState,
  opts: { zoneId: string; enemySpeciesId?: number; won: boolean; recruited: boolean }
): GameState {
  if (!opts.won && !opts.recruited) return state;
  const active = state.activeQuests ?? [];
  if (active.length === 0) return state;
  let changed = false;
  let toast: string | null = state.toast;

  const next = active.map((q) => {
    if (q.status !== 'ACTIVE') return q;
    const zoneMatch = q.targetZoneId === opts.zoneId;
    if (!zoneMatch) return q;

    const speciesMatch = !q.targetSpeciesId || q.targetSpeciesId === opts.enemySpeciesId;
    if (
      (q.kind === 'VIBE_STUDY' && speciesMatch) ||
      (q.kind === 'ALPHA_HUNT' && speciesMatch) ||
      q.kind === 'XTEAM_INTERCEPT' ||
      q.kind === 'TYPE_TRIAL' ||
      q.kind === 'DUNGEON_SWEEP'
    ) {
      const nextProg = Math.min(q.requiredCount, q.progress + 1);
      const done = nextProg >= q.requiredCount;
      changed = true;
      if (done) toast = `Quest ready to claim: ${q.title}! Open Quests to collect!`;
      return {
        ...q,
        progress: nextProg,
        status: done ? ('READY_TO_CLAIM' as const) : ('ACTIVE' as const),
        steps: q.steps?.map((s) => ({
          ...s,
          label: q.requiredCount > 1 ? s.label.replace(/\(\d+\/\d+\)/, `(${nextProg}/${q.requiredCount})`) : s.label,
          done,
        })),
      };
    }
    return q;
  });

  return changed ? { ...state, activeQuests: next, toast } : state;
}
