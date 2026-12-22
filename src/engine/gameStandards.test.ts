import { describe, expect, test } from 'bun:test';
import fs from 'node:fs';
import path from 'node:path';
import {
  compileCompactNpcPrompt,
  localLlm,
  parseLlmOutputWithActionGuard,
} from '../ai/transformersLocalAi';
import { BATTLE_GENRE_LIST } from '../audio/chiptuneMusic';
import { VOICE_CAST_MATRIX } from '../audio/voiceAndChipEngine';
import { PRIMAL_STAGES } from '../engine/primalAiDirector';
import { getCurrentStoryObjective, STORY_FLAGS } from '../data/storyArc';
import {
  BOSS_TRAINERS,
  NPCS_DB,
  OVERWORLD_SPRITE_SHEETS,
  TRAINERS_DB,
} from '../data/entities';
import { ITEMS_DB } from '../data/items';
import { MOVES_DB } from '../data/moves';
import { DUNGEON_ZONES, HUB_SETTLEMENTS, ROUTE_ZONES, SF_ZONES_DB, ZONE_BY_ID } from '../data/sfWorld';
import { FURRY_CLASS_TYPES, SPECIES_DB } from '../data/species';
import { ELEMENTAL_TYPES, getTypeEffectiveness } from '../data/typesMatrix';
import {
  acceptPostSparRecruit,
  answerVibeBanter,
  attemptCapturePod,
  estimateVibeGainPct,
  executeBattleMove,
  executePalBondSurge,
  openVibeBanter,
  performTrainerHeckle,
  performVibeAction,
  startTrainerBattle,
  startWildBattle,
  startXTeamAmbushBattle,
  useBattleItem,
} from './battleEngine';
import {
  acceptQuest,
  advanceQuestsOnBattleFinish,
  claimQuestReward,
  generateBayQuests,
} from './questGenerator';
import {
  addCreatureToPartyOrVault,
  confirmPendingEvolution,
  createCreatureInstance,
  getEvolutionChain,
  getTotalStoredCreatures,
  triggerLinkSyncEvolution,
} from './creatureFactory';
import { addItemToBag, depositBagItemToPc, equipHeldItem, useBagItemOnParty } from './inventoryEngine';
import { parseCodeAudioFromSvg } from './qwenSvgRuntime';
import {
  adoptStarterFurry,
  assignPalToCamp,
  collectPalCampLoot,
  computeTapWalkPath,
  createInitialGameState,
  executeValidatedNpcAction,
  exitInterior,
  fastTravelGlide,
  getRoamingWildFurriesInZone,
  movePlayerOnMap,
} from './worldEngine';
import { bleMeshService, projectGpsToSfBayZone } from '../mesh/bleMeshAndSync';
import {
  SAVE_MAGIC,
  buildSaveEnvelope,
  computeTrainerId,
  formatPlayTime,
  parseAndValidateSaveFile,
} from './saveManager';
import { GAME_LIMITS } from '../types/core';

describe('1. Minimum World, Progression, Entity, Item & Creature Standards', () => {
  test('World & Level Design: 11 SF Bay Hubs, 25 Connecting Routes, 10 Multi-Floor Dungeons', () => {
    const smallTowns = HUB_SETTLEMENTS.filter((z) => z.kind === 'SMALL_TOWN');
    const majorCities = HUB_SETTLEMENTS.filter((z) => z.kind === 'MAJOR_CITY');
    const endgameHubs = HUB_SETTLEMENTS.filter((z) => z.kind === 'ENDGAME_HUB');

    expect(HUB_SETTLEMENTS.length).toBe(11);
    expect(smallTowns.length).toBe(2);
    expect(majorCities.length).toBe(8);
    expect(endgameHubs.length).toBe(1);
    expect(ROUTE_ZONES.length).toBe(25);
    expect(DUNGEON_ZONES.length).toBe(10);
    expect(SF_ZONES_DB.length).toBe(46);

    // Verify all 46 SF Bay zones are reachable via BFS from Pacifica Cove
    const visited = new Set<string>(['pacifica_cove']);
    const queue = ['pacifica_cove'];
    while (queue.length > 0) {
      const curr = ZONE_BY_ID[queue.shift()!];
      for (const p of curr.portals) {
        if (!visited.has(p.targetZoneId)) {
          visited.add(p.targetZoneId);
          queue.push(p.targetZoneId);
        }
      }
    }
    expect(visited.size).toBe(46);
  });

  test('Progression & Bosses: 8 Gym Gatekeepers, 5 Consecutive Gauntlet Bosses, ~10+ Story Encounters', () => {
    const gyms = TRAINERS_DB.filter((t) => t.tier === 'GYM_LEADER');
    const gauntlet = TRAINERS_DB.filter((t) => t.tier === 'ELITE_FOUR' || t.tier === 'CHAMPION');
    const rivals = TRAINERS_DB.filter((t) => t.tier === 'RIVAL');
    const villainFights = TRAINERS_DB.filter(
      (t) => t.tier === 'VILLAIN_BOSS' || t.name.includes('Director Kael')
    );
    const legendaries = TRAINERS_DB.filter((t) => t.tier === 'LEGENDARY');

    expect(gyms.length).toBe(8);
    expect(gauntlet.length).toBe(5);
    expect(rivals.length).toBeGreaterThanOrEqual(7);
    expect(villainFights.length).toBe(3);
    expect(legendaries.length).toBeGreaterThanOrEqual(4);
  });

  test('Entities: 340 Combatant Trainers & 390 Overworld/Town NPCs', () => {
    expect(BOSS_TRAINERS.length).toBe(15);
    expect(TRAINERS_DB.length).toBe(340);
    expect(NPCS_DB.length).toBe(390);
    const uniqueNpcs = NPCS_DB.filter((n) => n.isUnique);
    expect(uniqueNpcs.length).toBeGreaterThanOrEqual(25);
    expect(OVERWORLD_SPRITE_SHEETS.length).toBe(28);
    expect(Object.keys(VOICE_CAST_MATRIX).length).toBeGreaterThanOrEqual(24);
    expect(BATTLE_GENRE_LIST.length).toBe(6);

    // Verify ZERO robotic Eloquence voices remain in VOICE_CAST_MATRIX
    const robotic = /eddy|flo|reed|rocko|sandy|shelley|albert|fred|junior|grandpa|grandma|kathy/i;
    for (const profile of Object.values(VOICE_CAST_MATRIX)) {
      expect(robotic.test(profile.macosVoice)).toBe(false);
    }

    // Verify DCC-style System AI "NEW ACHIEVEMENT!" broadcasts across all 8 stages
    expect(PRIMAL_STAGES.every((s) => s.zoneBroadcasts.some((b) => b.includes('NEW ACHIEVEMENT')))).toBe(true);
  });

  test('Items: 140 Unique Items (38 Consumables/Capture, 27 Key, 50 TMs, 5 HMs)', () => {
    expect(ITEMS_DB.length).toBe(140);
    const consumablesAndCapture = ITEMS_DB.filter(
      (i) => i.category === 'CONSUMABLE' || i.category === 'CAPTURE'
    );
    const keyItems = ITEMS_DB.filter((i) => i.category === 'KEY');
    const tms = ITEMS_DB.filter((i) => i.category === 'TM');
    const hms = ITEMS_DB.filter((i) => i.category === 'HM');

    expect(consumablesAndCapture.length).toBeGreaterThanOrEqual(35);
    expect(keyItems.length).toBeGreaterThanOrEqual(25);
    expect(tms.length).toBe(50);
    expect(hms.length).toBe(5);
  });

  test('Creature & Combat DB: 151 Species, 15 Elemental Types, 12+12 SKU Exclusives, 165 Moves', () => {
    expect(SPECIES_DB.length).toBe(151);
    expect(ELEMENTAL_TYPES.length).toBe(15);
    expect(MOVES_DB.length).toBeGreaterThanOrEqual(165);

    const apexOnly = SPECIES_DB.filter((s) => s.sku === 'APEX_RED');
    const feralOnly = SPECIES_DB.filter((s) => s.sku === 'FERAL_CYAN');
    expect(apexOnly.length).toBeGreaterThanOrEqual(10);
    expect(apexOnly.length).toBeLessThanOrEqual(15);
    expect(feralOnly.length).toBeGreaterThanOrEqual(10);
    expect(feralOnly.length).toBeLessThanOrEqual(15);

    // Classic rock-paper-scissors checks
    expect(getTypeEffectiveness('Ember', ['Flora'])).toBe(2);
    expect(getTypeEffectiveness('Tide', ['Ember', 'Crag'])).toBe(4);
    expect(getTypeEffectiveness('Volt', ['Terra'])).toBe(0);

    // All 8 Canonical Furry Types & 4 Creature Body Forms populated across the 151 species
    expect(FURRY_CLASS_TYPES.length).toBe(8);
    for (const ft of FURRY_CLASS_TYPES) {
      expect(SPECIES_DB.some((s) => s.furryType === ft.id)).toBe(true);
    }
    for (const form of ['Anthro', 'Feral', 'Taur', 'Multi'] as const) {
      expect(SPECIES_DB.some((s) => s.bodyForm === form)).toBe(true);
    }
  });
});

describe('2. Hardware / UI Storage Limits & Gameplay Engine Invariants', () => {
  test('Active Bag strictly caps at 20 slots (stack 99) and PC Item Vault caps at 50 slots', () => {
    let state = { ...createInitialGameState(), bag: [], pcItems: [] };
    for (let i = 0; i < 20; i++) {
      const res = addItemToBag(state, ITEMS_DB[i].id, 99);
      expect(res.ok).toBe(true);
      state = res.state;
    }
    expect(state.bag.length).toBe(GAME_LIMITS.MAX_BAG_SLOTS);
    // 21st distinct item must be rejected
    const overflow = addItemToBag(state, ITEMS_DB[20].id, 1);
    expect(overflow.ok).toBe(false);

    // Test 50-slot PC item cap
    let pcState = { ...createInitialGameState(), bag: [], pcItems: [] };
    for (let i = 0; i < 50; i++) {
      pcState = addItemToBag(pcState, ITEMS_DB[i].id, 1).state;
      const dep = depositBagItemToPc(pcState, ITEMS_DB[i].id, 1);
      expect(dep.ok).toBe(true);
      pcState = dep.state;
    }
    expect(pcState.pcItems.length).toBe(GAME_LIMITS.MAX_PC_ITEM_SLOTS);
    pcState = addItemToBag(pcState, ITEMS_DB[50].id, 1).state;
    const pcOverflow = depositBagItemToPc(pcState, ITEMS_DB[50].id, 1);
    expect(pcOverflow.ok).toBe(false);
  });

  test('Party caps at 6 and PC Bio-Vault caps at 12 boxes x 20 = 240 Furries', () => {
    let state = createInitialGameState();
    // Fill remaining 5 party slots + all 240 PC box slots
    for (let i = 0; i < 245; i++) {
      const mon = createCreatureInstance((i % 151) + 1, 5);
      const res = addCreatureToPartyOrVault(state, mon);
      expect(res.destination).not.toBe('FULL');
      state = res.state;
    }
    expect(state.party.length).toBe(6);
    expect(getTotalStoredCreatures(state.pcBoxes)).toBe(240);
    // 247th Furry must report FULL cleanly
    const extra = addCreatureToPartyOrVault(state, createCreatureInstance(25, 10));
    expect(extra.destination).toBe('FULL');
  });

  test('Endgame 5-Boss Gauntlet chains consecutively and locks town hub returns', () => {
    let state = {
      ...createInitialGameState(),
      phase: 'playing' as const,
      badges: [1, 2, 3, 4, 5, 6, 7, 8],
      unlockedHms: ['SHRED', 'GLIDE', 'SKIM', 'HEAVE', 'FLARE'] as GameState['unlockedHms'],
      obedienceCap: 100,
      zoneId: 'mttam_apex_spire',
      party: [createCreatureInstance(150, 99)],
    };
    state = startTrainerBattle(state, 'boss_gauntlet_1');
    expect(state.gauntletLocked).toBe(true);
    expect(fastTravelGlide(state, 'pacifica_cove').ok).toBe(false);

    // Beat Gauntlet Boss 1 enemy team by setting enemy HP to 1 and attacking
    for (let step = 1; step <= 4; step++) {
      if (!state.battle) break;
      const weakened = state.battle.enemyTeam.map((e, i) => ({
        ...e,
        currentHp: i === state.battle!.enemyTeam.length - 1 ? 1 : 0,
      }));
      state = {
        ...state,
        battle: { ...state.battle, enemyTeam: weakened, activeEnemyIdx: weakened.length - 1 },
      };
      state = executeBattleMove(state, 0, () => 0.1);
      expect(state.battle?.gauntletStep).toBe(step + 1);
    }
  });

  test('Wild Vibe Check recruitment, trainer roast, Rival counter-starter, and duplicate Key Item guard', () => {
    let state = { ...createInitialGameState(), phase: 'playing' as const };
    state = startWildBattle(state, 25, 5);
    const afterBoop = performVibeAction(state, 'BOOP', () => 0.5);
    expect((afterBoop.battle?.vibeMeter ?? 0)).toBeGreaterThan(0);

    // Banter 3-choice prompt
    const banterOpened = openVibeBanter(afterBoop);
    expect(banterOpened.battle?.activeBanter).not.toBeNull();
    const banterAnswered = answerVibeBanter(banterOpened, 0, () => 0.5);
    expect(banterAnswered.battle?.activeBanter).toBeNull();

    // Instant recruit via Rent-Controlled SF Lease (master_pod)
    state = addItemToBag(state, 'master_pod', 1).state;
    const leased = attemptCapturePod(state, 'master_pod', () => 0.99);
    expect(leased.battle?.finished).toBe('CAUGHT');
    expect(leased.party.length).toBe(2);
    expect(leased.caughtSpecies).toContain(25);

    // Fair Route 1 level curve
    const route1Trainers = TRAINERS_DB.filter((t) => t.zoneId === 'route_01' && t.tier === 'STANDARD');
    expect(route1Trainers.length).toBeGreaterThan(0);
    for (const tr of route1Trainers) {
      expect(tr.team[0].level).toBeLessThanOrEqual(7);
    }

    // X-Team ambush + Trainer Roast (heckle)
    let xState = { ...createInitialGameState(), phase: 'playing' as const, zoneId: 'route_01' };
    xState = startXTeamAmbushBattle(xState);
    expect(xState.battle?.isXTeamAmbush).toBe(true);
    expect(xState.battle?.trainerClass).toBe('THE X-TEAM');
    const roasted = performTrainerHeckle(xState, () => 0.5);
    expect(roasted.battle?.heckledTrainer).toBe(true);

    // Post-spar recruit acceptance
    let psState = { ...createInitialGameState(), phase: 'playing' as const };
    psState = startWildBattle(psState, 16, 4);
    psState = {
      ...psState,
      battle: { ...psState.battle!, finished: 'WIN', pendingPostSparRecruit: true },
    };
    const recruited = acceptPostSparRecruit(psState);
    expect(recruited.battle?.pendingPostSparRecruit).toBe(false);
    expect(recruited.caughtSpecies).toContain(16);

    // Rival Vex dynamic counter-starter sync
    const pWithSprout = {
      ...createInitialGameState(),
      phase: 'playing' as const,
      storyFlags: ['STARTER_CHOSEN', 'STARTER_1'],
    };
    const rival1 = startTrainerBattle(pWithSprout, 'story_rival_1');
    expect(rival1.battle?.enemyTeam[0].speciesId).toBe(4);
    const pWithCinder = {
      ...createInitialGameState(),
      phase: 'playing' as const,
      storyFlags: ['STARTER_CHOSEN', 'STARTER_4'],
    };
    const rival2 = startTrainerBattle(pWithCinder, 'story_rival_1');
    expect(rival2.battle?.enemyTeam[0].speciesId).toBe(7);

    // Duplicate Key Item guard
    const dupCheck = executeValidatedNpcAction(createInitialGameState(), 'npc_prof_lupin', 'GIVE_KEY_ITEM');
    expect(dupCheck.ok).toBe(false);

    // Held Relic equip + in-battle healing + Bond Surge + Vibe gain preview
    let hState = {
      ...addItemToBag(xState, 'relic_brawn_wrap', 1).state,
      party: [{ ...xState.party[0], currentHp: 8 }],
      battle: { ...xState.battle!, bondGauge: 100 },
    };
    const equipped = equipHeldItem(hState, 'relic_brawn_wrap', 0);
    expect(equipped.ok).toBe(true);
    expect(equipped.state.party[0].heldItemId).toBe('relic_brawn_wrap');

    const healedInBattle = useBattleItem(equipped.state, 'mission_burrito', 0, () => 0.99);
    expect(healedInBattle.party[0].currentHp).toBeGreaterThan(8);
    const surged = executePalBondSurge(equipped.state, () => 0.5);
    expect(surged.battle?.bondGauge).toBe(0);
    expect(estimateVibeGainPct(createCreatureInstance(16, 4), 'capture_pod')).toBeGreaterThan(5);
  });

  test('Enterable Building Interiors, Mobile Tap-to-Walk Pathfinding & Den Workbench', () => {
    const pacifica = ZONE_BY_ID['pacifica_cove'];
    const healBld = pacifica.buildings.find((b) => b.kind === 'HEAL')!;
    let state = {
      ...createInitialGameState(),
      phase: 'playing' as const,
      zoneId: 'pacifica_cove',
      playerX: healBld.doorX,
      playerY: healBld.doorY + 1,
    };
    const entered = movePlayerOnMap(state, 0, -1, () => 0.99);
    expect(entered.state.activeInterior).not.toBeNull();
    expect(entered.state.activeInterior?.kind).toBe('HEAL');

    const exited = exitInterior(entered.state);
    expect(exited.activeInterior).toBeNull();
    expect(exited.zoneId).toBe('pacifica_cove');

    const pathSteps = computeTapWalkPath(exited, pacifica.spawnX, pacifica.spawnY);
    expect(pathSteps.length).toBeGreaterThan(0);

    const p = exited.party[0];
    const assigned = assignPalToCamp(exited, p.speciesId, p.uid, 'Cinderpup', 'CRAFT_PODS');
    expect(assigned.ok).toBe(true);
    expect(assigned.state.palCamp.workers.length).toBe(1);
    const collected = collectPalCampLoot(assigned.state);
    expect(collected.state.palCamp.readyLoot.length).toBe(0);
  });

  test('Large scrolling hubs (>=28x20), dynamic ledges, NPC talk, and 100% BFS door reachability', () => {
    const r1 = ZONE_BY_ID['route_01'];
    let ledgeX = -1;
    let ledgeY = -1;
    for (let y = 1; y < r1.height - 1; y++) {
      for (let x = 1; x < r1.width - 1; x++) {
        if (r1.tiles[y][x] === 'LEDGE_DOWN') {
          ledgeX = x;
          ledgeY = y;
          break;
        }
      }
      if (ledgeX >= 0) break;
    }
    expect(ledgeX).toBeGreaterThanOrEqual(0);
    const state = { ...createInitialGameState(), phase: 'playing' as const, zoneId: 'route_01', playerX: ledgeX, playerY: ledgeY - 1 };
    const jump = movePlayerOnMap(state, 0, 1, () => 0.99);
    expect(jump.state.playerY).toBe(ledgeY + 1);
    const blocked = movePlayerOnMap(jump.state, 0, -1, () => 0.99);
    expect(blocked.state.playerY).toBe(ledgeY + 1);

    const lupin = NPCS_DB.find((n) => n.id === 'npc_prof_lupin')!;
    const lupinState = { ...createInitialGameState(), phase: 'playing' as const, zoneId: 'pacifica_cove', playerX: lupin.x, playerY: lupin.y + 1 };
    const talk = movePlayerOnMap(lupinState, 0, -1, () => 0.99);
    expect(talk.state.activeNpcId).toBe('npc_prof_lupin');

    // Every hub is >= 28x20 and EVERY building door is BFS-reachable from spawnX,spawnY
    for (const z of HUB_SETTLEMENTS) {
      expect(z.width).toBeGreaterThanOrEqual(28);
      expect(z.height).toBeGreaterThanOrEqual(20);
      const hubState = { ...createInitialGameState(), phase: 'playing' as const, zoneId: z.id, playerX: z.spawnX, playerY: z.spawnY };
      for (const b of z.buildings) {
        const doorPath = computeTapWalkPath(hubState, b.doorX, b.doorY);
        expect(doorPath.length).toBeGreaterThan(0);
      }
    }
  });

  test('Generative Quest Engine builds grounded quests, tracks progress, and grants rewards', () => {
    const init = { ...createInitialGameState(), phase: 'playing' as const };
    const pool = generateBayQuests(init, 4);
    expect(pool.length).toBeGreaterThanOrEqual(2);
    const withPool = { ...init, availableQuests: pool };
    const q0 = pool[0];
    const accepted = acceptQuest(withPool, q0.id);
    expect(accepted.ok).toBe(true);
    expect(accepted.state.activeQuests?.length).toBe(1);

    if (q0.kind !== 'WARM_DELIVERY') {
      let prog = accepted.state;
      for (let i = 0; i < q0.requiredCount; i++) {
        prog = advanceQuestsOnBattleFinish(prog, {
          zoneId: q0.targetZoneId,
          enemySpeciesId: q0.targetSpeciesId,
          won: true,
          recruited: true,
        });
      }
      expect(prog.activeQuests?.[0]?.status).toBe('READY_TO_CLAIM');
      const claimed = claimQuestReward(prog, q0.id);
      expect(claimed.ok).toBe(true);
      expect(claimed.state.completedQuestCount).toBe(1);
    }
  });
});

describe('3. Pure Multi-Angle Qwen-SVG Assets, Local AI ActionGuard, GPS Sync & BLE Mesh Quests', () => {
  test('All 151 Furries, 29 Actors, 140 Items & 46 Locations are 100% pure articulated SVGs with 4 angles & wireframe', () => {
    expect(fs.existsSync(path.resolve(process.cwd(), 'public/assets/sprites'))).toBe(false);

    const svgDir = path.resolve(process.cwd(), 'public/assets/svg/furries');
    for (const sp of SPECIES_DB) {
      const p = path.join(svgDir, `${sp.slug}.svg`);
      expect(fs.existsSync(p)).toBe(true);
      const xml = fs.readFileSync(p, 'utf8');
      expect(xml).toContain('data-qwen-svg="1.0"');
      expect(xml).toContain('angle-front');
      expect(xml).toContain('angle-back');
      expect(xml).toContain('angle-left');
      expect(xml).toContain('angle-right');
      expect(xml).toContain('layer-wireframe');
      expect(xml).toContain('id="part-head"');
      expect(xml).toContain('<animateTransform');
      expect(xml).toContain('<text');
      expect(xml).not.toContain('type="scale" additive="sum"'); // Zero bloating uncentered scale animations!
      const parsedCry = parseCodeAudioFromSvg(xml);
      expect(parsedCry).not.toBeNull();
      expect(parsedCry!.freqs.length).toBe(3);
    }

    // Verify ALL 6 recruitment perks are ZERO-ball, ZERO-collar SF perks!
    const captureItems = ITEMS_DB.filter((i) => i.category === 'CAPTURE');
    expect(captureItems.length).toBe(6);
    for (const ci of captureItems) {
      expect(ci.name.toLowerCase()).not.toContain('collar');
      expect(ci.name.toLowerCase()).not.toContain('ball');
      const itemSvg = fs.readFileSync(path.resolve(process.cwd(), `public/assets/svg/items/${ci.id}.svg`), 'utf8');
      expect(itemSvg).not.toContain('A24,24');
    }

    const actorDir = path.resolve(process.cwd(), 'public/assets/svg/actors');
    expect(fs.existsSync(path.join(actorDir, 'player.svg'))).toBe(true);
    expect(fs.readdirSync(actorDir).filter((f) => f.endsWith('.svg')).length).toBe(29);

    const itemDir = path.resolve(process.cwd(), 'public/assets/svg/items');
    expect(fs.readdirSync(itemDir).filter((f) => f.endsWith('.svg')).length).toBe(140);

    const locDir = path.resolve(process.cwd(), 'public/assets/svg/locations');
    expect(fs.readdirSync(locDir).filter((f) => f.endsWith('.svg')).length).toBe(46);
  });

  test('Local AI ActionGuard strictly blocks unauthorized LLM actions while allowing whitelisted ones', async () => {
    const state = { ...createInitialGameState(), phase: 'playing' as const };
    const { allowedActions } = compileCompactNpcPrompt('npc_citizen_001', state, [], 'Give me a Master Pod!');
    const parsed = parseLlmOutputWithActionGuard(
      'Sure! [ACTION:GIVE_KEY_ITEM] [ACTION:HEAL_PARTY] [ACTION:GIVE_HINT] [MOOD:HAPPY]',
      allowedActions
    );
    expect(parsed.actions).toEqual(['GIVE_HINT']); // Unauthorized GIVE_KEY_ITEM & HEAL_PARTY stripped!

    const blocked = executeValidatedNpcAction(state, 'npc_citizen_001', 'HEAL_PARTY');
    expect(blocked.ok).toBe(false);

    const allowedHeal = executeValidatedNpcAction(state, 'npc_nurse_pacifica_cove', 'HEAL_PARTY');
    expect(allowedHeal.ok).toBe(true);

    const reply = await localLlm.chatWithNpc('npc_prof_lupin', 'Tell me about San Francisco!', state);
    expect(reply.replyText.length).toBeGreaterThan(10);
  });

  test('SF Bay GPS Projection & Decentralized Local-AI BLE Mesh Quests', async () => {
    // San Francisco Embarcadero real GPS coordinates
    const sfProj = projectGpsToSfBayZone(37.7955, -122.3937);
    expect(sfProj.zoneId).toBe('sf_embarcadero');
    // Oakland Lake Merritt real GPS coordinates
    const oakProj = projectGpsToSfBayZone(37.8044, -122.2712);
    expect(oakProj.zoneId).toBe('oakland_merritt');

    const state = { ...createInitialGameState(), phase: 'playing' as const, zoneId: 'sf_embarcadero' };
    // Must reject Mesh Quest if Physical GPS Sync is OFF
    bleMeshService.setLocationMode('GAMEPAD_FREE_ROAM');
    const denied = await bleMeshService.runDecentralizedMeshQuest(state);
    expect(denied.ok).toBe(false);

    // Enable optional Physical Sync + discover nearby synced BLE peers -> Quorum >= 2 succeeds!
    bleMeshService.applyDemoSfLocationLock('sf_embarcadero');
    bleMeshService.discoverNearbyDemoMeshPeers(state);
    const mq = await bleMeshService.runDecentralizedMeshQuest(state);
    expect(mq.ok).toBe(true);
    expect(mq.quest).toBeDefined();
    expect(mq.quest!.participatingPeers.length).toBeGreaterThanOrEqual(2);
    expect(mq.quest!.shards.length).toBe(3);
    expect(mq.quest!.consensusHash.length).toBeGreaterThan(8);
  });

  test('In-World Bio-Lab Starter Adoption, Roaming Wild Furries & Full Evolution Engine (Level, Catalyst & BLE Link)', () => {
    // 1. Fresh New Game opens right inside Prof. Lupin's Bio-Lab awaiting starter choice!
    const fresh = { ...createInitialGameState({ awaitingStarterChoice: true }), phase: 'playing' as const };
    expect(fresh.starterChosen).toBe(false);
    expect(fresh.party.length).toBe(0);
    expect(fresh.activeInterior?.kind).toBe('LAB');

    // Leaving town onto Route 1 before picking a starter is blocked by Prof. Lupin!
    const pacifica = ZONE_BY_ID['pacifica_cove'];
    const northPortal = pacifica.portals.find((p) => p.targetZoneId === 'route_01')!;
    const outsideEarly = { ...exitInterior(fresh), playerX: northPortal.x, playerY: northPortal.y + 1 };
    const blockedNorth = movePlayerOnMap(outsideEarly, 0, -1, () => 0.99);
    expect(blockedNorth.state.zoneId).toBe('pacifica_cove');
    expect(blockedNorth.state.toast).toContain('Bio-Lab');

    // Adopting #001 Sproutkit from the table grants Lv.5 starter & unlocks Route 1!
    const adopted = adoptStarterFurry(fresh, 1, 'Fern');
    expect(adopted.ok).toBe(true);
    expect(adopted.state.starterChosen).toBe(true);
    expect(adopted.state.party.length).toBe(1);
    expect(adopted.state.party[0].speciesId).toBe(1);
    expect(adopted.state.party[0].nickname).toBe('Fern');

    // 2. Route 1 has visible roaming wild Furries & non-ambush trainers (sightRange === 0)!
    const wilds = getRoamingWildFurriesInZone('route_01', 'APEX_RED', 1);
    expect(wilds.length).toBeGreaterThanOrEqual(2);
    const route1Trainers = TRAINERS_DB.filter((t) => t.zoneId === 'route_01' && t.tier === 'STANDARD');
    for (const tr of route1Trainers) {
      expect(tr.sightRange).toBe(0);
    }
    // Trainer battles carry trainerSpriteId so BattleStage visibly renders the trainer avatar!
    const trBattle = startTrainerBattle(adopted.state, route1Trainers[0].id);
    expect(trBattle.battle?.trainerSpriteId).toBeTruthy();

    // 3. Level-Up Evolution via Apex Treat queues PendingEvolution & confirms cleanly!
    let evoState = {
      ...adopted.state,
      party: [createCreatureInstance(4, 11)], // Cinderpup Lv.11 -> evolves to Pyrohowl #5 at Lv.12!
      bag: [
        { itemId: 'rare_treat', quantity: 2 },
        { itemId: 'volt_shard', quantity: 1 },
      ],
    };
    const treatRes = useBagItemOnParty(evoState, 'rare_treat', 0);
    expect(treatRes.ok).toBe(true);
    expect(treatRes.state.pendingEvolution?.fromSpeciesId).toBe(4);
    expect(treatRes.state.pendingEvolution?.toSpeciesId).toBe(5);
    const confirmedLvl = confirmPendingEvolution(treatRes.state);
    expect(confirmedLvl.evolved).toBe(true);
    expect(confirmedLvl.state.party[0].speciesId).toBe(5);
    expect(confirmedLvl.state.caughtSpecies).toContain(5);

    // 4. Catalyst Stone Evolution (Sparkorgi #25 + Volt Catalyst -> Voltorgi #26)
    let stoneState = {
      ...confirmedLvl.state,
      party: [createCreatureInstance(25, 10)],
      bag: [{ itemId: 'volt_shard', quantity: 1 }],
    };
    const stoneRes = useBagItemOnParty(stoneState, 'volt_shard', 0);
    expect(stoneRes.ok).toBe(true);
    expect(stoneRes.state.pendingEvolution?.toSpeciesId).toBe(26);
    const confirmedStone = confirmPendingEvolution(stoneRes.state);
    expect(confirmedStone.state.party[0].speciesId).toBe(26);

    // 5. BLE Mesh Link Evolution (Telefennec #64 -> Aetherfen #65) & Evolution Chain Lookup!
    let linkState = { ...confirmedStone.state, party: [createCreatureInstance(64, 24)] };
    const linkRes = triggerLinkSyncEvolution(linkState, 0);
    expect(linkRes.ok).toBe(true);
    expect(confirmPendingEvolution(linkRes.state).state.party[0].speciesId).toBe(65);
    expect(getEvolutionChain(1).map((e) => e.speciesId)).toEqual([1, 2, 3]);
    expect(getEvolutionChain(133).map((e) => e.speciesId)).toEqual([133, 134, 135, 136]);
  });

  test('Anti-Slop Guardrail: zero Sparkles, stars, em dashes, or dark-purple slop in src/ and index.html', () => {
    const checkFiles: string[] = [path.resolve(process.cwd(), 'index.html')];
    const walk = (dir: string) => {
      for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
        const full = path.join(dir, entry.name);
        if (entry.isDirectory()) walk(full);
        else if (/\.(ts|tsx|css|html)$/.test(entry.name) && !entry.name.endsWith('.test.ts') && !entry.name.endsWith('studioAgents.ts')) {
          checkFiles.push(full);
        }
      }
    };
    walk(path.resolve(process.cwd(), 'src'));
    const banned = /Sparkles|✨|—|bg-slate-950|bg-slate-900|#141222|#181425|#0b1020/;
    const hits: string[] = [];
    for (const f of checkFiles) {
      const txt = fs.readFileSync(f, 'utf8');
      if (banned.test(txt)) hits.push(path.relative(process.cwd(), f));
    }
    expect(hits).toEqual([]);
  });

  test('Save File Manager: envelope, checksum validation, legacy migration, and corrupt JSON rejection', () => {
    const state = {
      ...createInitialGameState({ playerName: 'Sora', sku: 'FERAL_CYAN' }),
      phase: 'playing' as const,
      credits: 4321,
      playTimeSec: 3672,
      badges: [1, 2],
    };

    const env = buildSaveEnvelope(state, 'slot_2');
    expect(env.magic).toBe(SAVE_MAGIC);
    expect(env.slotId).toBe('slot_2');
    expect(env.checksum.length).toBe(8);

    const parsed = parseAndValidateSaveFile(JSON.stringify(env));
    expect(parsed.ok).toBe(true);
    expect(parsed.warning).toBeUndefined();
    expect(parsed.state?.playerName).toBe('Sora');
    expect(parsed.state?.credits).toBe(4321);
    expect(parsed.meta?.badgesCount).toBe(2);
    expect(formatPlayTime(3672)).toBe('1:01:12');
    expect(computeTrainerId('Sora', 'FERAL_CYAN').length).toBe(5);

    // Tampered checksum still loads safely with a non-fatal warning
    const tampered = { ...env, checksum: 'deadbeef' };
    const tRes = parseAndValidateSaveFile(JSON.stringify(tampered));
    expect(tRes.ok).toBe(true);
    expect(tRes.warning).toContain('checksum');

    // Legacy raw GameState migrates cleanly
    const legacyRes = parseAndValidateSaveFile(JSON.stringify({ zoneId: 'pacifica_cove', party: state.party, playerName: 'Legacy' }));
    expect(legacyRes.ok).toBe(true);
    expect(legacyRes.state?.playerName).toBe('Legacy');
    expect(legacyRes.state?.visitedZones).toEqual(['pacifica_cove']);

    // Corrupt / invalid JSON fails cleanly
    expect(parseAndValidateSaveFile('{bad json').ok).toBe(false);
    expect(parseAndValidateSaveFile('{}').ok).toBe(false);

    // Title screen does NOT render starter preview cards (picking happens in-world inside Bio-Lab)
    const titleSrc = fs.readFileSync(path.resolve(process.cwd(), 'src/components/TitleMenuScreen.tsx'), 'utf8');
    expect(titleSrc).toContain('PRESS START');
    expect(titleSrc).toContain('CONTINUE');
    expect(titleSrc).toContain('NEW GAME');
    expect(titleSrc).toContain('SAVE FILES');
    expect(titleSrc).not.toContain('Adopt Your Starter');
  });

  test('Sequenced Battle Choreography: ordered beats with exact HP snapshots', () => {
    const start = {
      ...createInitialGameState({ playerName: 'Pace', sku: 'APEX_RED', starterSpeciesId: 4 }),
      phase: 'playing' as const,
    };
    const wild = startWildBattle(start, 16, 4);
    const turn = executeBattleMove(wild, 0, () => 0.45);
    const beats = turn.battle?.lastBeats ?? [];
    expect(beats.length).toBeGreaterThanOrEqual(2);
    expect(beats[0].phase).toBe('ANNOUNCE');
    expect(beats.some((b) => b.phase === 'ATTACK' && Boolean(b.vfxKind))).toBe(true);
    const lastWithEnemyHp = [...beats].reverse().find((b) => typeof b.enemyHpAfter === 'number');
    expect(lastWithEnemyHp?.enemyHpAfter).toBe(turn.battle?.enemyTeam[0].currentHp);
    const lastWithPlayerHp = [...beats].reverse().find((b) => typeof b.playerHpAfter === 'number');
    expect(lastWithPlayerHp?.playerHpAfter).toBe(turn.party[0].currentHp);
    const vibed = performVibeAction(wild, 'BOOP', () => 0.5);
    expect(vibed.battle?.lastBeats?.[0].phase).toBe('VIBE');
    expect(vibed.battle?.lastBeats?.[0].vfxKind).toBe('VIBE_HEART');
  });

  test('5-Act Story Arc: pre-starter rival guard, Prism Tower Spirit Lens gate, CEO Lease gate, and true Bust Portraits', () => {
    const fresh = {
      ...createInitialGameState({ playerName: 'Plot', awaitingStarterChoice: true }),
      phase: 'playing' as const,
      activeInterior: null,
    };
    expect(getCurrentStoryObjective(fresh).act).toBe(1);
    expect(getCurrentStoryObjective(fresh).title).toBe('Meet Your Starter Pal');

    const rival = TRAINERS_DB.find((t) => t.id === 'story_rival_1')!;
    const bumped = movePlayerOnMap({ ...fresh, playerX: rival.x - 1, playerY: rival.y }, 1, 0, () => 0.99);
    expect(bumped.state.battle).toBeNull();
    expect(bumped.state.toast).toContain('Bio-Lab');

    const adopted = adoptStarterFurry(fresh, 4).state;
    const emb = ZONE_BY_ID['sf_embarcadero'];
    const prismPortal = emb.portals.find((p) => p.targetZoneId === 'salesforce_prism_tower')!;
    const lockedTry = movePlayerOnMap(
      { ...adopted, zoneId: 'sf_embarcadero', playerX: prismPortal.x - 1, playerY: prismPortal.y },
      1,
      0,
      () => 0.99
    );
    expect(lockedTry.state.zoneId).toBe('sf_embarcadero');
    expect(lockedTry.state.toast).toContain('Spirit Lens');

    const ceoBefore = executeValidatedNpcAction(adopted, 'npc_prism_ceo', 'GIVE_KEY_ITEM');
    expect(ceoBefore.ok).toBe(false);
    expect(ceoBefore.message).toContain('Floor 8');

    const liberated = {
      ...adopted,
      badges: [1, 2, 3, 4],
      storyFlags: [...adopted.storyFlags, STORY_FLAGS.SPIRIT_LENS_OBTAINED, STORY_FLAGS.PRISM_LIBERATED],
    };
    expect(getCurrentStoryObjective(liberated).act).toBe(4);
    const ceoAfter = executeValidatedNpcAction(liberated, 'npc_prism_ceo', 'GIVE_KEY_ITEM');
    expect(ceoAfter.ok).toBe(true);
    expect(ceoAfter.message).toContain('Rent-Controlled');

    const brocktonSvg = fs.readFileSync(
      path.resolve(process.cwd(), 'public/assets/svg/portraits/boss_gym_1.svg'),
      'utf8'
    );
    expect(brocktonSvg).not.toContain('fur-main-90');
    expect(brocktonSvg).toContain('LEADER BROCKTON');
  });

  test('Local AI Voice Manifest: all generated MP3 clips exist, are non-empty, and stay within Pages budget', () => {
    const manifestPath = path.resolve(process.cwd(), 'public/assets/audio/voices/manifest.json');
    expect(fs.existsSync(manifestPath)).toBe(true);
    const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8')) as {
      clipCount: number;
      totalBytes: number;
      clips: Record<string, { file: string; bytes: number; textKey: string }>;
      textIndex: Record<string, string>;
    };
    expect(manifest.clipCount).toBeGreaterThanOrEqual(80);
    expect(manifest.totalBytes).toBeLessThan(8 * 1024 * 1024);
    for (const [id, clip] of Object.entries(manifest.clips)) {
      const mp3 = path.resolve(process.cwd(), 'public/assets/audio/voices', clip.file);
      expect(fs.existsSync(mp3)).toBe(true);
      expect(fs.statSync(mp3).size).toBeGreaterThan(500);
      expect(manifest.textIndex[clip.textKey]).toBeDefined();
      expect(id.length).toBeGreaterThan(2);
    }
  });
});
