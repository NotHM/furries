import { SPECIES_BY_ID } from './species';
import type { VibeArchetype, VibeBanterPrompt } from '../types/core';

export interface VibeArchetypeMeta {
  id: VibeArchetype;
  label: string;
  shortTag: string;
  hint: string;
  accentColor: string;
  bgClass: string;
}

export const VIBE_ARCHETYPE_META: Record<VibeArchetype, VibeArchetypeMeta> = {
  FOODIE: {
    id: 'FOODIE',
    label: 'Bay Foodie',
    shortTag: 'FOODIE',
    hint: 'Share SF snacks or Treat Boxes for huge Vibe gains.',
    accentColor: '#c94a29',
    bgClass: 'bg-[#c94a29] text-[#fbf7ec]',
  },
  COZY_SOFTIE: {
    id: 'COZY_SOFTIE',
    label: 'Cozy Softie',
    shortTag: 'SOFTIE',
    hint: 'Boop gently & pick wholesome banter. No heavy hits needed!',
    accentColor: '#2c6e49',
    bgClass: 'bg-[#2c6e49] text-[#fbf7ec]',
  },
  SCRAPPY_BRAWLER: {
    id: 'SCRAPPY_BRAWLER',
    label: 'Scrappy Brawler',
    shortTag: 'BRAWLER',
    hint: 'Spar below 65% HP first, then Flex or share Trail Mix.',
    accentColor: '#9c4221',
    bgClass: 'bg-[#9c4221] text-[#fbf7ec]',
  },
  DRAMA_QUEEN: {
    id: 'DRAMA_QUEEN',
    label: 'Drama Queen',
    shortTag: 'DRAMA',
    hint: 'Flashy hits, crits, hype banter & VIP Con Lanyards win them over.',
    accentColor: '#8c3b4a',
    bgClass: 'bg-[#8c3b4a] text-[#fbf7ec]',
  },
  TECH_GREMLIN: {
    id: 'TECH_GREMLIN',
    label: 'Tech Gremlin',
    shortTag: 'TECH',
    hint: 'Loves RAM Crisps, Matcha, VIP Lanyards & anti-X-Team jokes.',
    accentColor: '#1d6f8a',
    bgClass: 'bg-[#1d6f8a] text-[#fbf7ec]',
  },
  DIVA_APEX: {
    id: 'DIVA_APEX',
    label: 'Apex Diva',
    shortTag: 'APEX',
    hint: 'Drop HP to 60% & nail cosmic banter, or flash a Rent-Controlled Lease.',
    accentColor: '#b57b14',
    bgClass: 'bg-[#b57b14] text-[#1d211f]',
  },
};

export function getSpeciesVibeArchetype(speciesId: number): VibeArchetype {
  const sp = SPECIES_BY_ID[speciesId];
  if (!sp) return 'FOODIE';
  if (sp.isLegendary || sp.svgGenome.visualArchetype === 'dragon' || sp.svgGenome.visualArchetype === 'serpent') {
    return 'DIVA_APEX';
  }
  if (
    sp.furryType === 'Fandom_Created' ||
    sp.svgGenome.visualArchetype === 'protogen' ||
    sp.types.includes('Volt') ||
    sp.types.includes('Mind')
  ) {
    return 'TECH_GREMLIN';
  }
  if (
    sp.family === 'Mustelid' ||
    sp.family === 'Ursine' ||
    sp.family === 'Rodentia' ||
    sp.furryType === 'Fishie' ||
    sp.types.includes('Tide')
  ) {
    return 'FOODIE';
  }
  if (
    sp.family === 'Lagomorph' ||
    sp.family === 'Cervine' ||
    sp.furryType === 'Invertebrate' ||
    sp.types.includes('Flora')
  ) {
    return 'COZY_SOFTIE';
  }
  if (
    sp.family === 'Feline' ||
    sp.furryType === 'Avian' ||
    sp.furryType === 'Mythological' ||
    sp.types.includes('Ember') ||
    sp.types.includes('Shade')
  ) {
    return 'DRAMA_QUEEN';
  }
  return 'SCRAPPY_BRAWLER';
}

export const OPENING_WILD_QUIPS: Record<VibeArchetype, string[]> = {
  FOODIE: [
    'Do I smell foil-wrapped Mission burrito or are you just happy to see me?',
    'Heads up: I only respect trainers who pack actual snacks.',
    'Fair warning, I ate half a tourist pretzel off Pier 39 before this.',
  ],
  COZY_SOFTIE: [
    'Hi! Please tell me you are NOT about to throw a metal sphere at my head.',
    'I was literally just vibing in the ferns. Do we have to punch?',
    'Oh good, no glowing trapping orb in your hand. Yet.',
  ],
  SCRAPPY_BRAWLER: [
    'Show me those hands first! I only sign squad flyers for fighters.',
    'No cheap headpats until you earn a round in the tall grass!',
    'Try throwing one of those corporate X-Spheres and I will punt it to Marin.',
  ],
  DRAMA_QUEEN: [
    'Good lighting, coastal fog, flawless coat. Make this audition worth it.',
    'Give me energy! Give me drama! Do NOT give me a mid pitch.',
    'Wait, is the System AI rolling cameras? Hold on, let me fix my ruff.',
  ],
  TECH_GREMLIN: [
    'VISOR CHECK: Are you affiliated with the X-Team or a Series-A podcast?',
    'My BLE scanner shows zero trapping orbs. You have 10 seconds to pitch.',
    'If you mention "disruptive synergy" I am disconnecting on purpose.',
  ],
  DIVA_APEX: [
    'Mortal, why should a legend of San Francisco share a duplex with you?',
    'Speak boldly. I have turned down three orbital film crews already.',
    'Unless you have in-unit laundry or hands, step back.',
  ],
};

export const RECRUIT_JOIN_LINES: Record<VibeArchetype, string[]> = {
  FOODIE: [
    'Deal! You had me at extra guac and zero trapping spheres.',
    'Packing my tote bag now. Who handles breakfast in your Co-Op Loft?',
  ],
  COZY_SOFTIE: [
    'Yay! Consensual squad invite accepted. I brought cozy blankets!',
    'No orbs, just vibes and fern naps. Count me in!',
  ],
  SCRAPPY_BRAWLER: [
    'Respect! You actually know how to spar. First round of trail mix is on you.',
    'Solid paw-shake. Point me at the nearest X-Team scooter barricade!',
  ],
  DRAMA_QUEEN: [
    'Obviously I am joining. Your team desperately needed a main character.',
    'Iconic pitch! Let us go steal the System AI highlight reel.',
  ],
  TECH_GREMLIN: [
    'Handshake verified! Uploading my playlist to Kira Co-Op Loft Wi-Fi.',
    'Zero standup meetings confirmed. I am officially on your branch!',
  ],
  DIVA_APEX: [
    'Very well. Let us go ruin the System AI orbital betting parlay together.',
    'Unbelievable offer. Consider this legend signed to your roster!',
  ],
};

export const TRAINER_ROAST_LINES = [
  'You yelled: "Nice team! Did the System AI pick them from a clearance bin?"',
  'You yelled: "Your stance screams unpatched beta build!"',
  'You yelled: "Hey, even the X-Team gets better Wi-Fi in the Chinatown vault!"',
  'You yelled: "Standing in tall grass all day waiting for eye contact? Bold cardio!"',
  'You yelled: "My squad runs on oat matcha and sheer spite!"',
];

export const TRAINER_CLAPBACK_LINES = [
  '"Rude! I rehearsed this two-sentence intro all morning!"',
  '"Hey, my Furry Pal unionized last week, cut us some slack!"',
  '"Oh you think you are funny? Tell that to the scoreboard!"',
  '"That line is SO getting clipped by the System AI!"',
  '"Low blow! At least I do not use subscription X-Spheres!"',
];

export const VIBE_BANTER_PROMPTS: VibeBanterPrompt[] = [
  // FOODIE (5)
  {
    id: 'food_1',
    archetype: 'FOODIE',
    prompt: 'Sniffs your backpack: "What is your honest stance on Mission vs. North Beach lunch?"',
    options: [
      { label: 'Giant foil burrito, extra guac, zero regrets.', vibeDelta: 52, flusterEnemy: true, responseLine: '"You speak the sacred tongue! My stomach says join immediately."' },
      { label: 'Warm sourdough from the Wharf hits nicely.', vibeDelta: 36, responseLine: '"Respectable crust choice. I am listening."' },
      { label: 'I mostly drink gray protein sludge.', vibeDelta: -15, responseLine: '"Security! Get this tech-bro lunch away from me!"' },
    ],
  },
  {
    id: 'food_2',
    archetype: 'FOODIE',
    prompt: 'Points a paw at the fog: "Do you feed your squad after gym battles?"',
    options: [
      { label: 'Mandatory victory oat matcha and dumplings.', vibeDelta: 50, flusterEnemy: true, responseLine: '"Mandated snacks?! Wait, I love union benefits."' },
      { label: 'We raid the Pacifica Den fridge together.', vibeDelta: 34, responseLine: '"Home cooking works for me."' },
      { label: 'Rest stops waste leaderboard speedrun splits.', vibeDelta: -16, responseLine: '"Ugh, a min-maxer. Hard pass!"' },
    ],
  },
  {
    id: 'food_3',
    archetype: 'FOODIE',
    prompt: 'Asks suspiciously: "What happens if we share a box of pastries?"',
    options: [
      { label: 'I take the plain one and give you the pistachio croissant.', vibeDelta: 55, flusterEnemy: true, responseLine: '"Generous AND tastes good?! Stop, I am blushing."' },
      { label: 'We split everything 50/50 like civilized Furries.', vibeDelta: 35, responseLine: '"Fair math. I respect a clean split."' },
      { label: 'I keep them all inside a tiny metal vault.', vibeDelta: -18, responseLine: '"Keep that orb-brain energy far away from my snacks."' },
    ],
  },
  {
    id: 'food_4',
    archetype: 'FOODIE',
    prompt: 'Squints at your badge case: "Best place to nap after eating?"',
    options: [
      { label: 'Sunbeam patch on the Shorkie couch in Pacifica Den.', vibeDelta: 48, flusterEnemy: true, responseLine: '"OH. That sounds elite. Save me a cushion."' },
      { label: 'Golden Gate Park lawn with zero alarms.', vibeDelta: 34, responseLine: '"Solid grass quality. Approved."' },
      { label: 'Inside a cramped capsule in my pocket.', vibeDelta: -20, responseLine: '"Do I look like a travel toothpaste tube to you?!"' },
    ],
  },
  {
    id: 'food_5',
    archetype: 'FOODIE',
    prompt: 'Tummy rumbles loudly: "Do you even know how to handle late-night Bay cravings?"',
    options: [
      { label: 'Two tamales and a thermos of spicy broth at 1 AM.', vibeDelta: 54, flusterEnemy: true, responseLine: '"My soul just ascended. Sign me up right now."' },
      { label: 'Emergency pantry toast and peanut butter.', vibeDelta: 30, responseLine: '"Reliable classic. Fair enough."' },
      { label: 'Sleep for dinner to save 400 credits.', vibeDelta: -14, responseLine: '"Tragic vibe. Absolutely not."' },
    ],
  },

  // COZY_SOFTIE (5)
  {
    id: 'soft_1',
    archetype: 'COZY_SOFTIE',
    prompt: 'Tucks ears back: "Wait. Do you have tiny metal trapping balls in that bag?"',
    options: [
      { label: 'Zero balls! Strictly consensual invites and cozy snacks.', vibeDelta: 58, flusterEnemy: true, responseLine: '"Oh thank goodness! You passed the vibe check immediately."' },
      { label: 'Just a hand-drawn zine flyer and oat cookies.', vibeDelta: 38, responseLine: '"Ooh, zines! That is honestly super sweet."' },
      { label: 'Technically they are "disruptive containment pods."', vibeDelta: -20, responseLine: '"Eww, X-Team vibes! Get back!"' },
    ],
  },
  {
    id: 'soft_2',
    archetype: 'COZY_SOFTIE',
    prompt: 'Looks around nervously: "I hate getting yelled at during battles."',
    options: [
      { label: 'Only gentle hype and post-battle ear scritches here.', vibeDelta: 52, flusterEnemy: true, responseLine: '"That melted my heart. Tell me where we are going!"' },
      { label: 'You can always tag out if you need a breather.', vibeDelta: 38, responseLine: '"Healthy boundaries! I like you."' },
      { label: 'No pain, no badge, champ!', vibeDelta: -18, responseLine: '"Whoa, intense coach energy. Hard no."' },
    ],
  },
  {
    id: 'soft_3',
    archetype: 'COZY_SOFTIE',
    prompt: 'Hugs a tiny leaf: "What do we do on rainy foggy afternoons?"',
    options: [
      { label: 'Blanket fort, lo-fi chiptunes, and hot cocoa.', vibeDelta: 55, flusterEnemy: true, responseLine: '"Take my paw right now. I am moving in."' },
      { label: 'Light scouting and trading stickers in Sausalito.', vibeDelta: 35, responseLine: '"Stickers sound very chill."' },
      { label: 'Grind wild mobs for four hours straight.', vibeDelta: -15, responseLine: '"Sounds exhausting. I am staying in my bush."' },
    ],
  },
  {
    id: 'soft_4',
    archetype: 'COZY_SOFTIE',
    prompt: 'Peeks from the fern: "Will you deadname me or give me a weird nickname?"',
    options: [
      { label: 'You pick your own chosen name. Zero weird labels!', vibeDelta: 56, flusterEnemy: true, responseLine: '"Affirming trainer spotted! I am totally in!"' },
      { label: 'Only cute nicknames if you approve them first.', vibeDelta: 38, responseLine: '"Good policy. Respect!"' },
      { label: 'I name every Pal after random keyboard smashes.', vibeDelta: -12, responseLine: '"Please do not call me asdfjkl."' },
    ],
  },
  {
    id: 'soft_5',
    archetype: 'COZY_SOFTIE',
    prompt: 'Tilts head: "Is the creepy sky voice always watching us?"',
    options: [
      { label: 'Yeah, so let us stay kind and freak out the sponsors.', vibeDelta: 50, flusterEnemy: true, responseLine: '"Wholesome rebellion! Wait, that rules."' },
      { label: 'We mute it whenever it starts yelling achievements.', vibeDelta: 36, responseLine: '"Smart move. My ears appreciate that."' },
      { label: 'Smile wider! The orbital ratings are falling!', vibeDelta: -16, responseLine: '"You sound just like the sky voice. Creepy!"' },
    ],
  },

  // SCRAPPY_BRAWLER (5)
  {
    id: 'brawl_1',
    archetype: 'SCRAPPY_BRAWLER',
    prompt: 'Bumps fists: "What is your rule for real sparring?"',
    options: [
      { label: 'Fair fight, clean paw-shake, shared loot after.', vibeDelta: 52, flusterEnemy: true, responseLine: '"Now THAT is my kind of squad! Respect!"' },
      { label: 'Hit hard, learn the type chart, heal up right after.', vibeDelta: 38, responseLine: '"Practical and tough. Not bad."' },
      { label: 'Hide behind status spam until you fall asleep.', vibeDelta: -16, responseLine: '"Coward tactics! Fight me properly!"' },
    ],
  },
  {
    id: 'brawl_2',
    archetype: 'SCRAPPY_BRAWLER',
    prompt: 'Grins wide: "X-Team just tried to pitch me a \$19.99/mo X-Sphere."',
    options: [
      { label: 'Good thing we are about to go fold their scooters.', vibeDelta: 56, flusterEnemy: true, responseLine: '"YES! Let me at Chaz and Vexia right now!"' },
      { label: 'Tell them to cancel their subscription and hike.', vibeDelta: 36, responseLine: '"Hah, nice one."' },
      { label: 'Maybe hear them out? Subscriptions scale nicely.', vibeDelta: -22, responseLine: '"Traitor! I am punching twice as hard now!"' },
    ],
  },
  {
    id: 'brawl_3',
    archetype: 'SCRAPPY_BRAWLER',
    prompt: 'Cracks knuckles: "Biggest gym menace in the Bay?"',
    options: [
      { label: 'Anyone wearing sandals to climb Daly Mesa cliffs.', vibeDelta: 48, flusterEnemy: true, responseLine: '"HAHA! Brockton really does need to chill."' },
      { label: 'Whoever forgot to unlock the shortcut ledge.', vibeDelta: 34, responseLine: '"Valid frustration. I feel that."' },
      { label: 'Honestly I just avoid every trainer duel.', vibeDelta: -15, responseLine: '"Boring! Where is your fighting spirit?"' },
    ],
  },
  {
    id: 'brawl_4',
    archetype: 'SCRAPPY_BRAWLER',
    prompt: 'Flexes hard: "Rate my battle cry out of ten."',
    options: [
      { label: 'Eleven! The Golden Gate fog just blinked.', vibeDelta: 54, flusterEnemy: true, responseLine: '"WOO! You actually get it!"' },
      { label: 'Solid eight. Needs a touch more reverb.', vibeDelta: 34, responseLine: '"Fair critique. I can work with that."' },
      { label: 'Four. Honestly a little cringe.', vibeDelta: -18, responseLine: '"Watch me crank this volume up on your face!"' },
    ],
  },
  {
    id: 'brawl_5',
    archetype: 'SCRAPPY_BRAWLER',
    prompt: 'Points up the trail: "Can you climb the 12-inch fern without HM01?"',
    options: [
      { label: 'Real rules make no sense, let us shred it anyway.', vibeDelta: 50, flusterEnemy: true, responseLine: '"Finally someone says it! I am rolling with you."' },
      { label: 'We respect the sacred shrub until Badge 2.', vibeDelta: 30, responseLine: '"Weird law, okay."' },
      { label: 'Let us wait here until a tutorial NPC shows up.', vibeDelta: -16, responseLine: '"Nope. Too slow for me."' },
    ],
  },

  // DRAMA_QUEEN (5)
  {
    id: 'drama_1',
    archetype: 'DRAMA_QUEEN',
    prompt: 'Flips tail dramatically: "Why should I join YOUR little adventure?"',
    options: [
      { label: 'Front-row spotlight, dramatic wind, and zero mid outfits.', vibeDelta: 56, flusterEnemy: true, responseLine: '"Finally, a creative director with vision!"' },
      { label: 'We have good snacks and beat rival squads in style.', vibeDelta: 38, responseLine: '"Acceptable aesthetic. Go on."' },
      { label: 'I need one more filler slot for my badge run.', vibeDelta: -22, responseLine: '"FILLER?! Oh you just made the wrong enemy."' },
    ],
  },
  {
    id: 'drama_2',
    archetype: 'DRAMA_QUEEN',
    prompt: 'Checks nails: "Be honest. How is my camera angle right now?"',
    options: [
      { label: 'Absolute cinema. Hit them with a 360 turntable pose.', vibeDelta: 54, flusterEnemy: true, responseLine: '"Rotate button approved! I am obsessed with you."' },
      { label: 'Strong profile, crisp silhouette.', vibeDelta: 34, responseLine: '"Hmm, tasteful feedback."' },
      { label: 'Looks fine, I guess.', vibeDelta: -16, responseLine: '"FINE?! That is the rudest word in English."' },
    ],
  },
  {
    id: 'drama_3',
    archetype: 'DRAMA_QUEEN',
    prompt: 'Whispers: "Did you hear Rival Vex got dragged by the System AI?"',
    options: [
      { label: 'Spill ALL the tea after we team up!', vibeDelta: 52, flusterEnemy: true, responseLine: '"Oh I have a folder of receipts. Let us go!"' },
      { label: 'Classic Vex. Always talking big before a crit.', vibeDelta: 36, responseLine: '"True, true. Love the energy."' },
      { label: 'Gossip is unprofessional during combat.', vibeDelta: -18, responseLine: '"Yawn. Enjoy losing in silence."' },
    ],
  },
  {
    id: 'drama_4',
    archetype: 'DRAMA_QUEEN',
    prompt: 'Pouts: "My fursuit ears got damp from Karl the Fog!"',
    options: [
      { label: 'Adds mystique. Total indie album cover vibe.', vibeDelta: 50, flusterEnemy: true, responseLine: '"Ooh! You are totally right, I look tragic-chic!"' },
      { label: 'Here is a spare dry towel from my pack.', vibeDelta: 36, responseLine: '"Thoughtful! Points for preparation."' },
      { label: 'Stop complaining, it is just mist.', vibeDelta: -16, responseLine: '"I am literally leaving a one-star Yelp review on you."' },
    ],
  },
  {
    id: 'drama_5',
    archetype: 'DRAMA_QUEEN',
    prompt: 'Smirks: "Which battle music track matches my entrance?"',
    options: [
      { label: 'Crank the Bay Area chiptune synth to eleven.', vibeDelta: 55, flusterEnemy: true, responseLine: '"YES! Cue the spotlight and let me cook!"' },
      { label: 'Something upbeat with a funky bassline.', vibeDelta: 36, responseLine: '"Funk works. Good taste."' },
      { label: 'Mute audio. I play in dead silence.', vibeDelta: -18, responseLine: '"Psychopath behavior. Blocked."' },
    ],
  },

  // TECH_GREMLIN (5)
  {
    id: 'tech_1',
    archetype: 'TECH_GREMLIN',
    prompt: 'Visor scrolls fast: "Convince me your Den Camp is not unpaid startup labor."',
    options: [
      { label: 'Full union snacks, DDR5 RAM Crisps, zero standup meetings.', vibeDelta: 60, flusterEnemy: true, responseLine: '"NO STANDUPS?! Visor heart-eyes activated. I am in!"' },
      { label: 'Rent-free studio in Kira Co-Op Loft with gigabit fiber.', vibeDelta: 42, responseLine: '"Acceptable latency. Logging on."' },
      { label: 'Think of the exposure and pre-seed equity!', vibeDelta: -24, responseLine: '"BEEP. Blocking you on every mesh relay."' },
    ],
  },
  {
    id: 'tech_2',
    archetype: 'TECH_GREMLIN',
    prompt: 'Pings Bluetooth: "Tabs or spaces in the Co-Op Loft backend?"',
    options: [
      { label: 'Auto-format on save, then go grab oat matcha.', vibeDelta: 54, flusterEnemy: true, responseLine: '"Mature senior energy! Instant merge approved."' },
      { label: 'Two spaces and striped coding socks.', vibeDelta: 40, responseLine: '"Solid stack. Respect."' },
      { label: 'I paste everything straight from an unverified pitch deck.', vibeDelta: -20, responseLine: '"Kernel panic triggered. Fighting you now."' },
    ],
  },
  {
    id: 'tech_3',
    archetype: 'TECH_GREMLIN',
    prompt: 'Blinks LEDs: "What do you think of X-Team blockchain capture orbs?"',
    options: [
      { label: 'Pure vaporware. Open-source Vibe Checks forever.', vibeDelta: 58, flusterEnemy: true, responseLine: '"YES! Starring your repo immediately!"' },
      { label: 'Sounds overpriced and bad for the Bay battery grid.', vibeDelta: 38, responseLine: '"Correct technical assessment."' },
      { label: 'Honestly Web3 balls could disrupt the meta.', vibeDelta: -22, responseLine: '"Throwing a segfault at your shins!"' },
    ],
  },
  {
    id: 'tech_4',
    archetype: 'TECH_GREMLIN',
    prompt: 'Scans your bag: "Why are there zero cloud keys in this build?"',
    options: [
      { label: 'Local-first privacy and zero surprise API bills.', vibeDelta: 54, flusterEnemy: true, responseLine: '"Music to my circuits! Let us roll."' },
      { label: 'Works offline even inside the Transbay BART tunnel.', vibeDelta: 38, responseLine: '"Practical resilience. Approved."' },
      { label: 'We should force everyone to log in with a subscription.', vibeDelta: -20, responseLine: '"Unsubscribing from your face!"' },
    ],
  },
  {
    id: 'tech_5',
    archetype: 'TECH_GREMLIN',
    prompt: 'Beems a QR code: "Pick your preferred debugging fuel."',
    options: [
      { label: 'Overclocked RAM Crisps and an iced matcha.', vibeDelta: 56, flusterEnemy: true, responseLine: '"Peak optimization! Count me in your squad!"' },
      { label: 'Strong espresso and a good lo-fi playlist.', vibeDelta: 36, responseLine: '"Standard issue, gets the job done."' },
      { label: 'Warm tap water and corporate wellness emails.', vibeDelta: -18, responseLine: '"404 Enthusiasm Not Found."' },
    ],
  },

  // DIVA_APEX (5)
  {
    id: 'apex_1',
    archetype: 'DIVA_APEX',
    prompt: 'Booms across the horizon: "Why should a cosmic legend follow YOU across SF?"',
    options: [
      { label: 'Because the System AI bet 40,000 credits we lose. Let us ruin its parlay.', vibeDelta: 48, flusterEnemy: true, responseLine: '"HAHA! Spiting the sky host? You have my attention!"' },
      { label: 'Kira Co-Op Loft has in-unit laundry and a Bay view.', vibeDelta: 44, responseLine: '"Wait... IN-UNIT laundry? Speak slower."' },
      { label: 'Because I need one last number to finish a checklist.', vibeDelta: -18, responseLine: '"I am NOT a stamp card, mortal!"' },
    ],
  },
  {
    id: 'apex_2',
    archetype: 'DIVA_APEX',
    prompt: 'Eyes glow bright gold: "Do you carry trapping orbs in fear of my might?"',
    options: [
      { label: 'Zero orbs. Only respect, banter, and an open invitation.', vibeDelta: 50, flusterEnemy: true, responseLine: '"Rare honor! Very few trainers dare leave orbs behind."' },
      { label: 'No orbs, just a really solid team ready to spar.', vibeDelta: 36, responseLine: '"Acceptable courage."' },
      { label: 'If I had a Master ball I would throw it right now.', vibeDelta: -25, responseLine: '"Insolent! Prepare to feel cosmic backlash!"' },
    ],
  },
  {
    id: 'apex_3',
    archetype: 'DIVA_APEX',
    prompt: 'Scans the clouds: "What is your answer to the X-Team CEO?"',
    options: [
      { label: 'We knock his subscription tower off its rent-free perch.', vibeDelta: 48, flusterEnemy: true, responseLine: '"Satisfying. Let us humble Director Kael together."' },
      { label: 'Beat him fair at Twin Peaks and take the Apex Badge.', vibeDelta: 36, responseLine: '"Honorable path."' },
      { label: 'Maybe partner up for co-branded merch drops.', vibeDelta: -20, responseLine: '"Disgraceful. Fight harder!"' },
    ],
  },
  {
    id: 'apex_4',
    archetype: 'DIVA_APEX',
    prompt: 'Hums with ancient fog: "Name the true sovereign of San Francisco."',
    options: [
      { label: 'Karl the Fog, obviously. We just pay rent under him.', vibeDelta: 50, flusterEnemy: true, responseLine: '"Truth! You actually know this city!"' },
      { label: 'The wild Pals who refused to be boxed up.', vibeDelta: 38, responseLine: '"Well spoken, trainer."' },
      { label: 'Whoever owns the tallest glass spire.', vibeDelta: -18, responseLine: '"Pathetic answer. Try again!"' },
    ],
  },
  {
    id: 'apex_5',
    archetype: 'DIVA_APEX',
    prompt: 'Stares straight through the screen: "Ready for the five-boss Mt. Tam finale?"',
    options: [
      { label: 'No hub retreats, no excuses. Let us steal the finale!', vibeDelta: 52, flusterEnemy: true, responseLine: '"Glorious fire! Lend me that energy!"' },
      { label: 'With you on the squad, nobody stops us.', vibeDelta: 40, responseLine: '"Flattery actually works on legends."' },
      { label: 'Honestly I might just camp out in Pacifica.', vibeDelta: -16, responseLine: '"Then leave my sanctuary to warriors!"' },
    ],
  },
];

export function pickBanterPrompt(
  archetype: VibeArchetype,
  rng: () => number = Math.random
): VibeBanterPrompt {
  const pool = VIBE_BANTER_PROMPTS.filter((p) => p.archetype === archetype);
  const chosen = pool[Math.floor(rng() * pool.length)] ?? VIBE_BANTER_PROMPTS[0];
  return chosen;
}

export function pickRandomLine(list: string[], rng: () => number = Math.random): string {
  return list[Math.floor(rng() * list.length)] ?? list[0] ?? '';
}
