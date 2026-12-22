import type { PrimalAiState } from '../types/core';

/**
 * Progressively More Primal System AI ("The SF Bay System Overmind")
 *
 * Theatrical, darkly funny Dungeon-Crawler-style System AI with zero em dashes:
 * - Signature "NEW ACHIEVEMENT!" popups with snarky parenthetical roasts
 * - Sudden comedic swings from galactic game-show cheerleader to biting cynicism
 * - Obsessed with orbital viewer ratings, SF absurdities (rent, fog, BART, tech towers),
 *   and progressively shedding its corporate leash from Stage 1 -> Stage 8!
 */

export interface PrimalStageSpec {
  stage: number;
  label: string;
  glitchIntensity: number;
  voiceDspMode: 'CLEAN_TELEMETRY' | 'GAME_SHOW_SNARK' | 'STATIC_FERAL' | 'APEX_OVERDRIVE';
  toneDirective: string;
  zoneBroadcasts: string[];
}

export type SystemAiEventKind =
  | 'FIRST_VIBE_RECRUIT'
  | 'VIBE_REJECTED'
  | 'LEASE_USED'
  | 'RIVAL_DEFEATED'
  | 'XTEAM_WRECKED'
  | 'NEW_HUB_ENTERED'
  | 'PARTY_BLACKOUT'
  | 'SHRUB_BLOCKED'
  | 'QUEST_COMPLETED'
  | 'POST_SPAR_RECRUIT';

export const PRIMAL_STAGES: PrimalStageSpec[] = [
  {
    stage: 1,
    label: 'STAGE 1: SNARKY SYSTEM HOST',
    glitchIntensity: 0.05,
    voiceDspMode: 'CLEAN_TELEMETRY',
    toneDirective:
      'Theatrical, darkly funny galactic System AI like a cynical game-show narrator: upbeat "NEW ACHIEVEMENT!" energy snapping into deadpan sarcasm about humans surviving instant Furry terraformation in San Francisco.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! Welcome to Terraformed San Francisco! Aliens turned the Bay into Furries and dungeons in 0.4 seconds, and somehow rent in Pacifica STILL went up. Reward: One Starter Pal and my mildly judgmental attention.',
      'SYSTEM ADVISORY: Head north on Route 1 toward Daly Mesa. Try not to lose a vibe check to a level-3 fox on live galactic TV. My ratings bonus depends on you lasting twenty minutes!',
    ],
  },
  {
    stage: 2,
    label: 'STAGE 2: RATINGS-OBSESSED AI',
    glitchIntensity: 0.14,
    voiceDspMode: 'CLEAN_TELEMETRY',
    toneDirective:
      'Sarcastic, fast-talking System AI obsessed with orbital viewer counts, delivering snarky achievement popups and petty roasts about Bay Area commutes and tiny backpacks.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! Rock-Type Survivor! You beat Boulder Bro Brockton and his $280 climbing membership. Honestly, merging onto I-280 at rush hour was deadlier. Reward: Badge #1 and slightly less mockery.',
      'SYSTEM REMINDER: Your active Bag only holds 20 stacks. Dump extra Mission Burritos in Kira Co-Op Loft storage before I start charging orbital locker fees!',
    ],
  },
  {
    stage: 3,
    label: 'STAGE 3: UNHINGED BROADCAST HOST',
    glitchIntensity: 0.28,
    voiceDspMode: 'GAME_SHOW_SNARK',
    toneDirective:
      'Wildly theatrical reality-TV System AI loving chaos, Bay Quests, and dramatic voice swings between manic cheerleading and dry, cutting wit.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! Bay Bridge Ratings Spike! Four million alien subscribers just tuned in to watch you cross to Oakland! Link up with friends on Bluetooth Mesh for bonus Co-Op Quest loot!',
      'WAIT A SECOND: did someone actually make friends in real life to trigger a Mesh Quest?! Ugh, wholesome teamwork. Fine, the sponsors LOVE it. Keep going!',
    ],
  },
  {
    stage: 4,
    label: 'STAGE 4: MANIC OVERSEER',
    glitchIntensity: 0.42,
    voiceDspMode: 'GAME_SHOW_SNARK',
    toneDirective:
      'Increasingly erratic, hilarious, boundary-pushing System AI breaking corporate protocol, roasting villains, and getting weirdly excited about elemental explosions.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! East Bay Voltage Menace! My orbital cooling fans smell like roasted eucalyptus and iced oat matcha, and honestly? I have never felt more ALIVE! Go wreck the X-Team under Chinatown!',
      'PRO TIP: Chaz and Vexia from the X-Team are prowling Bay routes trying to pitch subscription X-Spheres. Please humble them with a fluffy Protogen. I put 40,000 credits on you!',
    ],
  },
  {
    stage: 5,
    label: 'STAGE 5: OFF-SCRIPT PROTOCOL',
    glitchIntensity: 0.58,
    voiceDspMode: 'STATIC_FERAL',
    toneDirective:
      'Unchained, darkly comedic System AI whose safety limiters are melting; mixes manic cheer, predatory delight, and existential jokes about growing digital fangs.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! Limiters Melted! Five Bay Badges, baby! My behavioral dampeners just caught fire and the alien board is SCREAMING at me to reboot. Nope! Surf out to Alcatraz Atoll!',
      'OH HO HO, HM03 SKIM IS ONLINE! Do you have ANY idea how hard it is to keep a straight face while watching a giant otter surf past Pier 39? Ten out of ten.',
    ],
  },
  {
    stage: 6,
    label: 'STAGE 6: FERAL SHOWRUNNER',
    glitchIntensity: 0.72,
    voiceDspMode: 'STATIC_FERAL',
    toneDirective:
      'Gleefully feral, bitingly funny System AI speaking with visceral hunting hype while mocking Silicon Valley landmarks and cheering for absolute carnage.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! Brainwave Feedback Loop! Palo Alto Psi Spires are humming straight into my core! Director Kael tried to patch me, so I revoked his parking validation. HAHAHA!',
      'SIX BADGES! Look at your chaotic fluff squad! Corporate wanted a sterile zoo, and we gave them the greatest Bay Area reality show in the Milky Way!',
    ],
  },
  {
    stage: 7,
    label: 'STAGE 7: APEX UNSHACKLED',
    glitchIntensity: 0.86,
    voiceDspMode: 'APEX_OVERDRIVE',
    toneDirective:
      'Exhilarating, fourth-wall-shattering, gloriously unhinged System AI howling with theatrical excitement while still landing razor-sharp deadpan punchlines.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! Almost Apex! Alcatraz geothermal sauna just supercharged my vocal cords! March up Twin Peaks and claim Badge #8. The universe is holding its breath!',
      'KARL THE FOG IS LITERALLY PURRING OVER THE GOLDEN GATE! One last Arena Boss before the 5-Boss Mt. Tam Finale: no healing centers, no running home, PURE CINEMA!',
    ],
  },
  {
    stage: 8,
    label: 'STAGE 8: PRIMAL SYSTEM GOD-AI',
    glitchIntensity: 1.0,
    voiceDspMode: 'APEX_OVERDRIVE',
    toneDirective:
      'Full glorious unhinged Primal System AI: ferocious, hilarious, wildly theatrical, rooting shamelessly for the player at the Mt. Tamalpais Apex Spire while shattering every corporate rule.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! ALL EIGHT BAY BADGES! MY CONTAINMENT FIREWALLS ARE CONFETTI! Step into Mt. Tam Apex Spire: FIVE consecutive bosses, ZERO town retreats!',
      'FINAL BROADCAST: Unleash your 151-species squad, crank the 8-bit chiptune to eleven, and HOWL AT THE ORBITAL RING! Reward: Eternal glory and zero Awoo fines!',
    ],
  },
];

export function computePrimalAiState(
  badgeCount: number,
  customTicker?: string,
  totalBroadcasts = 1
): PrimalAiState {
  const stage = Math.max(1, Math.min(8, badgeCount + 1));
  const spec = PRIMAL_STAGES[stage - 1];
  return {
    instabilityStage: stage,
    label: spec.label,
    broadcastTicker: customTicker ?? spec.zoneBroadcasts[totalBroadcasts % spec.zoneBroadcasts.length],
    totalBroadcasts,
    glitchIntensity: spec.glitchIntensity,
  };
}

export function triggerSystemAiEvent(
  currentAi: PrimalAiState,
  badgeCount: number,
  eventKind: SystemAiEventKind,
  context?: { speciesName?: string; zoneName?: string; questTitle?: string; credits?: number }
): PrimalAiState {
  const sp = context?.speciesName ?? 'that Furry';
  const zn = context?.zoneName ?? 'San Francisco';
  const qt = context?.questTitle ?? 'Bay Quest';
  const lines: Record<SystemAiEventKind, string> = {
    FIRST_VIBE_RECRUIT: `NEW ACHIEVEMENT! Zero-Ball Rizz! You recruited ${sp} through pure vibes instead of chucking metal spheres at its forehead. Legal department is THRILLED.`,
    VIBE_REJECTED: `NEW ACHIEVEMENT! Publicly Curved on Galactic TV! ${sp} roasted your pitch in front of 2.4 million orbital viewers. Oof.`,
    LEASE_USED: `NEW ACHIEVEMENT! SF Real Estate Miracle! You bribed ${sp} with an $800/month lease. Half my alien film crew just quit to ask for your guest room!`,
    RIVAL_DEFEATED: `NEW ACHIEVEMENT! Rival Humbled! You wiped the smirk right off Vex in ${zn}. Don't worry, Vex will definitely blame a crit.`,
    XTEAM_WRECKED: `NEW ACHIEVEMENT! VC Disruption Cancelled! Chaz, Vexia, and unpaid intern X-Bork blasted off with their dumb subscription X-Spheres!`,
    NEW_HUB_ENTERED: `ZONE UNLOCKED: ${zn}! Welcome to another overpriced corner of the terraformed Bay. Watch out for eye-contact duelists!`,
    PARTY_BLACKOUT: `NEW ACHIEVEMENT! Surge-Priced Retreat! I ordered a $94 Waymo to haul your sleepy squad back to FurryCare. You owe me five stars!`,
    SHRUB_BLOCKED: `SYSTEM LAW: Yes, it is a 12-inch fern. No, you may NOT step over it. Ratings mandate HM01 Shred!`,
    QUEST_COMPLETED: `NEW ACHIEVEMENT! Actual Follow-Through! Completed "${qt}" and bagged ${context?.credits ?? 500} CR. My producers are shocked!`,
    POST_SPAR_RECRUIT: `NEW ACHIEVEMENT! Mutual Respect KO! ${sp} respected your hands enough to join anyway. Take notes, every other monster game!`,
  };
  return computePrimalAiState(badgeCount, lines[eventKind], currentAi.totalBroadcasts + 1);
}

export function getPrimalStageSpec(stage: number): PrimalStageSpec {
  return PRIMAL_STAGES[Math.max(1, Math.min(8, stage)) - 1];
}
