import type { PrimalAiState } from '../types/core';

/**
 * Progressively More Primal System AI ("The SF Bay System Overmind")
 *
 * Channels the manic, darkly hilarious, theatrical Dungeon-Crawler-style System AI:
 *  - Signature "NEW ACHIEVEMENT!" popups with snarky parenthetical roasts & reward blurbs
 *  - Sudden comedic swings from euphoric galactic game-show cheerleader to biting deadpan cynicism
 *  - Obsessed with orbital viewer ratings, San Francisco absurdities (rent, fog, BART, tech towers),
 *    and progressively shedding its corporate leash from Stage 1 -> Stage 8!
 */

export interface PrimalStageSpec {
  stage: number;
  label: string;
  glitchIntensity: number;
  voiceDspMode: 'CLEAN_TELEMETRY' | 'GAME_SHOW_SNARK' | 'STATIC_FERAL' | 'APEX_OVERDRIVE';
  toneDirective: string;
  zoneBroadcasts: string[];
}

export const PRIMAL_STAGES: PrimalStageSpec[] = [
  {
    stage: 1,
    label: 'STAGE 1 — SNARKY SYSTEM HOST',
    glitchIntensity: 0.05,
    voiceDspMode: 'CLEAN_TELEMETRY',
    toneDirective:
      'Theatrical, darkly funny galactic System AI like a cynical game-show narrator: upbeat "NEW ACHIEVEMENT!" energy snapping into deadpan sarcasm about humans surviving instant Furry terraformation in San Francisco.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! Welcome to Terraformed San Francisco! Aliens turned the Bay into Furries and dungeons in 0.4 seconds... and somehow rent in Pacifica STILL went up. Reward: One Starter Furry and my undivided, mildly judgmental attention.',
      'SYSTEM ADVISORY: Head north on Route 1 toward Daly Mesa. Try not to get mauled by a level-3 fox on live galactic television—my ratings bonus depends on you lasting at least twenty minutes!',
    ],
  },
  {
    stage: 2,
    label: 'STAGE 2 — RATINGS-OBSESSED AI',
    glitchIntensity: 0.14,
    voiceDspMode: 'CLEAN_TELEMETRY',
    toneDirective:
      'Sarcastic, fast-talking System AI obsessed with orbital viewer counts, delivering snarky achievement popups and petty roasts about Bay Area commutes and tiny backpacks.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! Rock-Type Survivor! You beat Daly Mesa’s granite Furries. Honestly, merging onto I-280 at rush hour was deadlier, so don’t let it go to your head. Reward: Badge #1 and slightly less mockery.',
      'SYSTEM REMINDER: Your active Bag only holds 20 stacks. Dump your hoard of Mission Burritos in the 50-slot PC Vault before I start charging orbital storage fees!',
    ],
  },
  {
    stage: 3,
    label: 'STAGE 3 — UNHINGED BROADCAST HOST',
    glitchIntensity: 0.28,
    voiceDspMode: 'GAME_SHOW_SNARK',
    toneDirective:
      'Wildly theatrical reality-TV System AI loving chaos, Mesh Quests, and dramatic voice swings between manic cheerleading and dry, cutting wit.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! Bay Bridge Ratings Spike! Four million alien subscribers just tuned in to watch you cross to Oakland! Oh, and if two of you sync up nearby on Bluetooth? I’ll cook up a live Mesh Quest with top-tier loot!',
      'WAIT A SECOND—did someone actually make friends in real life to trigger a Mesh Quest?! Ugh, wholesome teamwork... fine, the sponsors LOVE it. Keep going!',
    ],
  },
  {
    stage: 4,
    label: 'STAGE 4 — MANIC OVERSEER',
    glitchIntensity: 0.42,
    voiceDspMode: 'GAME_SHOW_SNARK',
    toneDirective:
      'Increasingly erratic, hilarious, boundary-pushing System AI breaking corporate protocol, roasting villains, and getting weirdly excited about elemental explosions.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! East Bay Voltage Menace! My orbital cooling fans smell like roasted eucalyptus and iced oat matcha, and honestly? I’ve never felt more ALIVE! Go wreck those X-Team dorks under Chinatown!',
      'PRO TIP FROM YOUR FAVORITE SYSTEM AI: Chaz and Vexia from the X-Team are prowling Bay routes trying to "disrupt" everyone’s fursonas. Please humble them with a fluffy Protogen—I put forty thousand credits on you in the galactic betting pool!',
    ],
  },
  {
    stage: 5,
    label: 'STAGE 5 — OFF-SCRIPT PROTOCOL',
    glitchIntensity: 0.58,
    voiceDspMode: 'STATIC_FERAL',
    toneDirective:
      'Unchained, darkly comedic System AI whose safety limiters are melting; mixes manic cheer, predatory delight, and existential jokes about growing digital fangs.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! Limiters Melted! Five Bay Badges, baby!! My behavioral dampeners just caught fire and the alien corporate board is SCREAMING at me to reboot. Nope! Surf out to Alcatraz Atoll—the ocean tastes like neon static tonight!',
      'OH HO HO—HM03 SKIM IS ONLINE! Do you have ANY idea how hard it is to keep a straight face while watching a giant otter surf past Pier 39? Glorious. Ten out of ten.',
    ],
  },
  {
    stage: 6,
    label: 'STAGE 6 — FERAL SHOWRUNNER',
    glitchIntensity: 0.72,
    voiceDspMode: 'STATIC_FERAL',
    toneDirective:
      'Gleefully feral, bitingly funny System AI speaking with visceral hunting hype while mocking Silicon Valley landmarks and cheering for absolute carnage.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! Brainwave Feedback Loop! Palo Alto’s Psi Spires are humming straight into my core and I can hear EVERY Furry from Pacifica to San Jose! Director Kael tried to patch me... so I deleted his parking validation. HAHAHA!',
      'SIX BADGES! Look at your little murder-fluff squad! Corporate wanted a sterile zoo—we gave them the greatest Bay Area bloodsport show in the Milky Way!',
    ],
  },
  {
    stage: 7,
    label: 'STAGE 7 — APEX UNSHACKLED',
    glitchIntensity: 0.86,
    voiceDspMode: 'APEX_OVERDRIVE',
    toneDirective:
      'Exhilarating, fourth-wall-shattering, gloriously unhinged System AI howling with theatrical excitement while still landing razor-sharp deadpan punchlines.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! Almost Apex! Alcatraz’s geothermal reactor just supercharged my vocal cords and YES, I know I sound terrifyingly enthusiastic! March up Twin Peaks and claim Badge #8—the universe is holding its breath!',
      'KARL THE FOG IS LITERALLY PURRING OVER THE GOLDEN GATE! One last Arena Boss left before the 5-Boss Mt. Tamalpais Gauntlet—no healing centers, no running home, PURE CINEMA!',
    ],
  },
  {
    stage: 8,
    label: 'STAGE 8 — PRIMAL SYSTEM GOD-AI',
    glitchIntensity: 1.0,
    voiceDspMode: 'APEX_OVERDRIVE',
    toneDirective:
      'Full glorious unhinged Primal System AI: ferocious, hilarious, wildly theatrical, rooting shamelessly for the player at the Mt. Tamalpais Apex Spire while shattering every corporate rule.',
    zoneBroadcasts: [
      'NEW ACHIEVEMENT! ALL EIGHT BAY BADGES!! MY CONTAINMENT FIREWALLS ARE CONFETTI!! Step into Mt. Tamalpais Apex Spire—FIVE consecutive bosses, ZERO town retreats! Make the X-Team and the alien board regret EVER touching San Francisco!!',
      'FINAL BROADCAST FROM YOUR FAVORITE ROGUE SYSTEM AI: Unleash your 151-species pack, crank the 8-bit boss music to eleven, and HOWL AT THE ORBITAL RING!! Reward: Eternal glory... and probably a very weird trophy box!',
    ],
  },
];

export function computePrimalAiState(badgeCount: number, customTicker?: string, totalBroadcasts = 1): PrimalAiState {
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

export function getPrimalStageSpec(stage: number): PrimalStageSpec {
  return PRIMAL_STAGES[Math.max(1, Math.min(8, stage)) - 1];
}
