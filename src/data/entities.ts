import type { Direction, NpcAllowedAction, NpcProfile, TrainerProfile } from '../types/core';
import { SF_ZONES_DB } from './sfWorld';

/**
 * 24-Voice Multi-Speaker Casting Registry IDs (mapped in Rust Kokoro-82M / Piper / macOS Voice Engine)
 */
export const VOICE_CAST_IDS = [
  'primal_ai_overmind',
  'prof_lupin_warm',
  'rival_vex_sharp',
  'director_kael_cold',
  'nurse_joy_gentle',
  'mart_clerk_upbeat',
  'arena_crag_deep',
  'arena_tide_bright',
  'arena_volt_hype',
  'arena_flora_calm',
  'arena_toxin_raspy',
  'arena_mind_ethereal',
  'arena_ember_booming',
  'arena_apex_regal',
  'elite_warden_1',
  'elite_warden_2',
  'elite_warden_3',
  'elite_warden_4',
  'citizen_m_casual',
  'citizen_f_casual',
  'citizen_m_elder',
  'citizen_f_elder',
  'scientist_nerd',
  'grunt_sneer',
] as const;

/**
 * 28 Reusable 8-Bit Overworld Sprite Sheet IDs (for 390 NPCs & 340 Trainers)
 */
export const OVERWORLD_SPRITE_SHEETS = [
  'npc_citizen_m1', 'npc_citizen_f1', 'npc_citizen_m2', 'npc_citizen_f2',
  'npc_nurse', 'npc_clerk', 'npc_professor', 'npc_scientist',
  'npc_scout_pup', 'npc_bug_snarer', 'npc_bio_tamer', 'npc_collar_grunt',
  'npc_biker_claw', 'npc_angler', 'npc_hiker', 'npc_channeler',
  'npc_ace_hunter', 'npc_dojo_fighter', 'npc_tech_founder', 'npc_elder',
  'npc_sailor', 'npc_surfer', 'npc_psychic', 'npc_rival',
  'npc_villain_boss', 'npc_gym_leader', 'npc_champion', 'npc_primal_terminal',
] as const;

/**
 * 24 Standard Trainer Archetype Classes (used across 325 non-boss trainers)
 */
export const TRAINER_ARCHETYPE_CLASSES = [
  { cls: 'Scout Pup', sprite: 'npc_scout_pup', voice: 'citizen_m_casual', pool: [16, 19, 25, 29, 32], traits: ['eager', 'competitive', 'bay-local'] as [string, string, string] },
  { cls: 'Bug-Snarer', sprite: 'npc_bug_snarer', voice: 'citizen_m_casual', pool: [10, 11, 12, 13, 14, 15, 48, 49], traits: ['obsessive', 'cheerful', 'outdoorsy'] as [string, string, string] },
  { cls: 'Bio-Tamer', sprite: 'npc_bio_tamer', voice: 'citizen_f_casual', pool: [1, 4, 7, 35, 39, 133], traits: ['gentle', 'analytical', 'protective'] as [string, string, string] },
  { cls: 'Lab Tech', sprite: 'npc_scientist', voice: 'scientist_nerd', pool: [81, 82, 100, 101, 137, 132], traits: ['pedantic', 'curious', 'caffeinated'] as [string, string, string] },
  { cls: 'X-Team Intern', sprite: 'npc_collar_grunt', voice: 'grunt_sneer', pool: [19, 20, 41, 42, 88, 109, 110], traits: ['cocky', 'pitch-deck-obsessed', 'pal-snatcher'] as [string, string, string] },
  { cls: 'Biker Claw', sprite: 'npc_biker_claw', voice: 'arena_volt_hype', pool: [88, 89, 109, 110, 77, 78], traits: ['loud', 'rebellious', 'fast'] as [string, string, string] },
  { cls: 'Wharf Angler', sprite: 'npc_angler', voice: 'citizen_m_elder', pool: [60, 61, 98, 99, 116, 118, 129], traits: ['patient', 'salty', 'storyteller'] as [string, string, string] },
  { cls: 'Marin Hiker', sprite: 'npc_hiker', voice: 'arena_crag_deep', pool: [74, 75, 95, 66, 67, 111], traits: ['boisterous', 'rugged', 'friendly'] as [string, string, string] },
  { cls: 'Coit Channeler', sprite: 'npc_channeler', voice: 'arena_mind_ethereal', pool: [92, 93, 104, 105], traits: ['eerie', 'cryptic', 'fog-touched'] as [string, string, string] },
  { cls: 'Bay Surfer', sprite: 'npc_surfer', voice: 'arena_tide_bright', pool: [7, 8, 54, 55, 72, 73, 86, 87], traits: ['chill', 'bold', 'ocean-loving'] as [string, string, string] },
  { cls: 'Pier Sailor', sprite: 'npc_sailor', voice: 'citizen_m_elder', pool: [66, 67, 72, 90, 98, 130], traits: ['gruff', 'honorable', 'maritime'] as [string, string, string] },
  { cls: 'Sand Hill Psi', sprite: 'npc_psychic', voice: 'arena_mind_ethereal', pool: [63, 64, 79, 80, 96, 97, 122], traits: ['intense', 'calculating', 'telepathic'] as [string, string, string] },
  { cls: 'Dojo Blackbelt', sprite: 'npc_dojo_fighter', voice: 'arena_ember_booming', pool: [56, 57, 66, 67, 106, 107], traits: ['disciplined', 'stoic', 'fierce'] as [string, string, string] },
  { cls: 'Bird Keeper', sprite: 'npc_scout_pup', voice: 'citizen_f_casual', pool: [16, 17, 18, 21, 22, 83, 84, 85], traits: ['breezy', 'observant', 'free-spirited'] as [string, string, string] },
  { cls: 'Tech Founder', sprite: 'npc_tech_founder', voice: 'scientist_nerd', pool: [81, 82, 137, 100, 121], traits: ['pitching', 'optimistic', 'disruptive'] as [string, string, string] },
  { cls: 'Berkeley Botanist', sprite: 'npc_bio_tamer', voice: 'arena_flora_calm', pool: [1, 2, 43, 44, 69, 70, 102, 114], traits: ['idealistic', 'warm', 'eco-minded'] as [string, string, string] },
  { cls: 'Alcatraz Pyro', sprite: 'npc_biker_claw', voice: 'arena_ember_booming', pool: [4, 5, 37, 58, 77, 78, 126], traits: ['fiery', 'dramatic', 'reckless'] as [string, string, string] },
  { cls: 'Coyote Ranger', sprite: 'npc_ace_hunter', voice: 'citizen_f_casual', pool: [30, 33, 111, 115, 123, 127, 128], traits: ['sharp-eyed', 'protective', 'tactical'] as [string, string, string] },
  { cls: 'Cable Car Conductor', sprite: 'npc_sailor', voice: 'citizen_m_elder', pool: [25, 26, 50, 51, 95], traits: ['punctual', 'nostalgic', 'cheery'] as [string, string, string] },
  { cls: 'Fog Artist', sprite: 'npc_citizen_f2', voice: 'citizen_f_casual', pool: [35, 39, 40, 124, 133], traits: ['poetic', 'dreamy', 'expressive'] as [string, string, string] },
  { cls: 'Bio-Engineer', sprite: 'npc_scientist', voice: 'scientist_nerd', pool: [88, 89, 109, 110, 138, 140], traits: ['clinical', 'skeptical', 'clever'] as [string, string, string] },
  { cls: 'Arena Disciple', sprite: 'npc_gym_leader', voice: 'arena_apex_regal', pool: [2, 5, 8, 59, 62, 103], traits: ['proud', 'driven', 'respectful'] as [string, string, string] },
  { cls: 'Apex Hunter', sprite: 'npc_ace_hunter', voice: 'elite_warden_1', pool: [18, 55, 76, 94, 130, 148], traits: ['elite', 'focused', 'fearless'] as [string, string, string] },
  { cls: 'Primal Cultist', sprite: 'npc_channeler', voice: 'primal_ai_overmind', pool: [65, 94, 131, 142, 149], traits: ['fanatical', 'glitchy', 'cryptic'] as [string, string, string] },
];

// ================= 15 BOSSES & MINI-BOSSES (+ Story Recurring Encounters) =================
export const BOSS_TRAINERS: TrainerProfile[] = [
  // 8 Regional Arena Gatekeepers
  {
    id: 'boss_gym_1', name: 'Leader Brockton', archetypeClass: 'Crag Arena Boss', tier: 'GYM_LEADER',
    zoneId: 'daly_mesa', floor: 1, x: 7, y: 8, facing: 'DOWN', sightRange: 1,
    spriteSheetId: 'npc_gym_leader', voiceProfileId: 'arena_crag_deep',
    traits: ['granite-willed', 'mentoring', 'proud'],
    introLine: 'Welcome to Daly Mesa Arena! My Crag Furries weathered the alien terraform quake—can yours?',
    defeatLine: 'Solid as coastal bedrock! Take the Shale Badge—Furries up to Lv.20 obey you and HM05 Flare is unlocked!',
    rewardCredits: 1400, badgeIndex: 1, portraitSvgId: 'boss_gym_1',
    team: [{ speciesId: 74, level: 12 }, { speciesId: 95, level: 14 }],
  },
  {
    id: 'boss_gym_2', name: 'Leader Marina', archetypeClass: 'Tide Arena Boss', tier: 'GYM_LEADER',
    zoneId: 'sf_embarcadero', floor: 1, x: 7, y: 8, facing: 'DOWN', sightRange: 1,
    spriteSheetId: 'npc_gym_leader', voiceProfileId: 'arena_tide_bright',
    traits: ['energetic', 'fearless', 'maritime'],
    introLine: 'San Francisco Embarcadero belongs to the tide! Show me how you handle Pacific swells!',
    defeatLine: 'Splashdown! The Riptide Badge is yours—obedience rises to Lv.30 and HM01 Shred clears Bay vines!',
    rewardCredits: 2200, badgeIndex: 2, portraitSvgId: 'boss_gym_2',
    team: [{ speciesId: 120, level: 18 }, { speciesId: 121, level: 21 }],
  },
  {
    id: 'boss_gym_3', name: 'Leader Surge-Wolf', archetypeClass: 'Volt Arena Boss', tier: 'GYM_LEADER',
    zoneId: 'oakland_merritt', floor: 1, x: 7, y: 8, facing: 'DOWN', sightRange: 1,
    spriteSheetId: 'npc_gym_leader', voiceProfileId: 'arena_volt_hype',
    traits: ['boisterous', 'electrifying', 'veteran'],
    introLine: 'Lake Merritt runs on pure Oakland lightning! Let us see if your team survives high voltage!',
    defeatLine: 'Whoa, you shorted out my whole grid! Take the Dynamo Badge—Lv.40 obedience and HM02 Glide unlocked!',
    rewardCredits: 2800, badgeIndex: 3, portraitSvgId: 'boss_gym_3',
    team: [{ speciesId: 100, level: 21 }, { speciesId: 25, level: 22 }, { speciesId: 26, level: 25 }],
  },
  {
    id: 'boss_gym_4', name: 'Leader Willow-Fox', archetypeClass: 'Flora Arena Boss', tier: 'GYM_LEADER',
    zoneId: 'berkeley_canopy', floor: 1, x: 7, y: 8, facing: 'DOWN', sightRange: 1,
    spriteSheetId: 'npc_gym_leader', voiceProfileId: 'arena_flora_calm',
    traits: ['serene', 'botanical', 'wise'],
    introLine: 'Berkeley’s terraformed redwoods bloom eternal. Step gently into our Canopy Arena.',
    defeatLine: 'Graceful harmony! Claim the Sequoia Badge—Lv.50 obedience and HM04 Heave boulder strength unlocked!',
    rewardCredits: 3400, badgeIndex: 4, portraitSvgId: 'boss_gym_4',
    team: [{ speciesId: 44, level: 27 }, { speciesId: 114, level: 28 }, { speciesId: 45, level: 30 }],
  },
  {
    id: 'boss_gym_5', name: 'Leader Koga-Viper', archetypeClass: 'Toxin Arena Boss', tier: 'GYM_LEADER',
    zoneId: 'sanjose_basin', floor: 1, x: 7, y: 8, facing: 'DOWN', sightRange: 1,
    spriteSheetId: 'npc_gym_leader', voiceProfileId: 'arena_toxin_raspy',
    traits: ['tactical', 'stealthy', 'stern'],
    introLine: 'San Jose Silicon Basin forged venom ninja arts! Beware invisible barriers and toxic spores!',
    defeatLine: 'Impressive discipline. The Bio-Venom Badge grants Lv.65 obedience and HM03 Skim across Bay waters!',
    rewardCredits: 4300, badgeIndex: 5, portraitSvgId: 'boss_gym_5',
    team: [{ speciesId: 109, level: 35 }, { speciesId: 89, level: 37 }, { speciesId: 110, level: 40 }],
  },
  {
    id: 'boss_gym_6', name: 'Leader Sabrina-Fen', archetypeClass: 'Mind Arena Boss', tier: 'GYM_LEADER',
    zoneId: 'paloalto_citadel', floor: 1, x: 7, y: 8, facing: 'DOWN', sightRange: 1,
    spriteSheetId: 'npc_gym_leader', voiceProfileId: 'arena_mind_ethereal',
    traits: ['precognitive', 'calm', 'intense'],
    introLine: 'I foresaw your arrival at Palo Alto Citadel three days ago. Can your bond break my foresight?',
    defeatLine: 'Your team’s heart defied my vision. Accept the Psi-Prism Badge—Furries up to Lv.75 obey!',
    rewardCredits: 4800, badgeIndex: 6, portraitSvgId: 'boss_gym_6',
    team: [{ speciesId: 64, level: 38 }, { speciesId: 122, level: 39 }, { speciesId: 65, level: 43 }],
  },
  {
    id: 'boss_gym_7', name: 'Leader Blaine-Puma', archetypeClass: 'Ember Arena Boss', tier: 'GYM_LEADER',
    zoneId: 'alcatraz_atoll', floor: 1, x: 7, y: 7, facing: 'DOWN', sightRange: 1,
    spriteSheetId: 'npc_gym_leader', voiceProfileId: 'arena_ember_booming',
    traits: ['eccentric', 'quiz-loving', 'blazing'],
    introLine: 'Hah! Welcome to geothermal Alcatraz Atoll! Better pack Burn Salve for my volcanic Furries!',
    defeatLine: 'You burned right through my defenses! Take the Cinder Badge—obedience climbs to Lv.85!',
    rewardCredits: 5200, badgeIndex: 7, portraitSvgId: 'boss_gym_7',
    team: [{ speciesId: 58, level: 42 }, { speciesId: 78, level: 44 }, { speciesId: 59, level: 47 }],
  },
  {
    id: 'boss_gym_8', name: 'Director Kael (X-Team CEO)', archetypeClass: 'Primal Arena Boss', tier: 'GYM_LEADER',
    zoneId: 'sf_twinpeaks', floor: 1, x: 7, y: 8, facing: 'DOWN', sightRange: 1,
    spriteSheetId: 'npc_villain_boss', voiceProfileId: 'director_kael_cold',
    traits: ['ruthless', 'commanding', 'rebrand-obsessed'],
    introLine: 'Surprised? The X-Team founded Twin Peaks Bastion to monetize every fursona in SF! Beat me and earn passage to Mt. Tamalpais!',
    defeatLine: 'Magnificent... The X-Team is pivoting out of Pal-snatching forever. Take the Apex Badge—Lv.100 full obedience is yours!',
    rewardCredits: 6000, badgeIndex: 8, portraitSvgId: 'boss_gym_8',
    team: [{ speciesId: 111, level: 45 }, { speciesId: 51, level: 46 }, { speciesId: 31, level: 48 }, { speciesId: 34, level: 49 }, { speciesId: 112, level: 51 }],
  },

  // 5-Boss Consecutive Endgame Gauntlet (4 Apex Wardens + Final Champion at Mt. Tamalpais Apex Spire)
  {
    id: 'boss_gauntlet_1', name: 'Warden Lorelei-Seal', archetypeClass: 'Apex Warden #1', tier: 'ELITE_FOUR',
    zoneId: 'mttam_apex_spire', floor: 1, x: 9, y: 5, facing: 'DOWN', sightRange: 0,
    spriteSheetId: 'npc_champion', voiceProfileId: 'elite_warden_1',
    traits: ['icy', 'poised', 'relentless'],
    introLine: 'Gauntlet Bout 1/5! No returning to town now—face the glacial chill of the Farallones!',
    defeatLine: 'You thawed my frost guard. Advance to Warden Bruno-Bear!',
    rewardCredits: 6500, gauntletOrder: 1, portraitSvgId: 'boss_gauntlet_1',
    team: [{ speciesId: 87, level: 53 }, { speciesId: 91, level: 54 }, { speciesId: 80, level: 55 }, { speciesId: 124, level: 55 }, { speciesId: 131, level: 56 }],
  },
  {
    id: 'boss_gauntlet_2', name: 'Warden Bruno-Bear', archetypeClass: 'Apex Warden #2', tier: 'ELITE_FOUR',
    zoneId: 'mttam_apex_spire', floor: 1, x: 9, y: 5, facing: 'DOWN', sightRange: 0,
    spriteSheetId: 'npc_champion', voiceProfileId: 'elite_warden_2',
    traits: ['ferocious', 'honorable', 'mighty'],
    introLine: 'Gauntlet Bout 2/5! Through raw Brawn and Crag discipline, we will crush all limits! Hoo hah!',
    defeatLine: 'My strength yielded! March onward to Warden Agatha-Shade!',
    rewardCredits: 6800, gauntletOrder: 2, portraitSvgId: 'boss_gauntlet_2',
    team: [{ speciesId: 95, level: 54 }, { speciesId: 106, level: 55 }, { speciesId: 107, level: 56 }, { speciesId: 68, level: 58 }],
  },
  {
    id: 'boss_gauntlet_3', name: 'Warden Agatha-Shade', archetypeClass: 'Apex Warden #3', tier: 'ELITE_FOUR',
    zoneId: 'mttam_apex_spire', floor: 1, x: 9, y: 5, facing: 'DOWN', sightRange: 0,
    spriteSheetId: 'npc_champion', voiceProfileId: 'elite_warden_3',
    traits: ['cackling', 'ancient', 'cunning'],
    introLine: 'Gauntlet Bout 3/5! Prof. Lupin still plays with toys—let Coit Tower’s shadows test your nerve!',
    defeatLine: 'Heh! You’ve got real fire, kid. Go face Warden Lance-Drake!',
    rewardCredits: 7100, gauntletOrder: 3, portraitSvgId: 'boss_gauntlet_3',
    team: [{ speciesId: 94, level: 56 }, { speciesId: 42, level: 56 }, { speciesId: 93, level: 57 }, { speciesId: 24, level: 58 }, { speciesId: 105, level: 60 }],
  },
  {
    id: 'boss_gauntlet_4', name: 'Warden Lance-Drake', archetypeClass: 'Apex Warden #4', tier: 'ELITE_FOUR',
    zoneId: 'mttam_apex_spire', floor: 1, x: 9, y: 5, facing: 'DOWN', sightRange: 0,
    spriteSheetId: 'npc_champion', voiceProfileId: 'elite_warden_4',
    traits: ['noble', 'draconic', 'commanding'],
    introLine: 'Gauntlet Bout 4/5! Apex dragons rule the skies above San Francisco Bay—prepare yourself!',
    defeatLine: 'Unbelievable! You would be Champion... except one trainer arrived minutes ahead of you!',
    rewardCredits: 7500, gauntletOrder: 4, portraitSvgId: 'boss_gauntlet_4',
    team: [{ speciesId: 130, level: 58 }, { speciesId: 148, level: 58 }, { speciesId: 142, level: 60 }, { speciesId: 149, level: 62 }],
  },
  {
    id: 'boss_gauntlet_5', name: 'Champion Vex (Primal Avatar)', archetypeClass: 'Bay Area Champion', tier: 'CHAMPION',
    zoneId: 'mttam_apex_spire', floor: 1, x: 9, y: 5, facing: 'DOWN', sightRange: 0,
    spriteSheetId: 'npc_rival', voiceProfileId: 'rival_vex_sharp',
    traits: ['brash', 'brilliant', 'overmind-boosted'],
    introLine: 'Final Bout 5/5! Smell ya later, loser—the Primal AI crowned ME Bay Area Champion! Give me everything!',
    defeatLine: 'NO WAY! You beat my whole Apex squad AND silenced the Overmind broadcast! Welcome to the Hall of Furries!',
    rewardCredits: 12000, gauntletOrder: 5, portraitSvgId: 'boss_gauntlet_5',
    team: [{ speciesId: 18, level: 61 }, { speciesId: 65, level: 60 }, { speciesId: 112, level: 61 }, { speciesId: 59, level: 62 }, { speciesId: 130, level: 63 }, { speciesId: 3, level: 65 }],
  },

  // Optional Mini-Bosses & Recurring Story Encounters (Dojo Master + Villain Boss #1/#2 + Rival Milestones + Stationary Legendaries)
  {
    id: 'boss_dojo_master', name: 'Master Koichi-Bear', archetypeClass: 'Bay Dojo Master', tier: 'MINI_BOSS',
    zoneId: 'paloalto_citadel', floor: 1, x: 11, y: 8, facing: 'DOWN', sightRange: 1,
    spriteSheetId: 'npc_dojo_fighter', voiceProfileId: 'arena_ember_booming',
    traits: ['honorable', 'intense', 'generous'],
    introLine: 'Optional Mini-Boss! Defeat my Palo Alto Dojo Furries to claim Kickroo or Jaboxer!',
    defeatLine: 'Magnificent fighting spirit! Choose your Dojo prize Furry!',
    rewardCredits: 3200, portraitSvgId: 'boss_dojo_master',
    team: [{ speciesId: 106, level: 37 }, { speciesId: 107, level: 37 }],
  },
  {
    id: 'boss_kael_1', name: 'Director Kael (X-Team Vault)', archetypeClass: 'X-Team CEO', tier: 'VILLAIN_BOSS',
    zoneId: 'chinatown_undervault', floor: 4, x: 10, y: 3, facing: 'DOWN', sightRange: 2,
    spriteSheetId: 'npc_villain_boss', voiceProfileId: 'director_kael_cold',
    traits: ['sinister', 'composed', 'ambitious'],
    introLine: 'Meddling trainer! You breached our Chinatown X-Team Under-Vault just to free "unverified" Furry Pals?',
    defeatLine: 'Tch! Take the Coit Spirit Lens—Chaz, Vexia, and I will meet you atop Salesforce Prism Tower!',
    rewardCredits: 3600, storyMilestone: 1, portraitSvgId: 'boss_kael_1',
    team: [{ speciesId: 95, level: 25 }, { speciesId: 111, level: 26 }, { speciesId: 115, level: 29 }],
  },
];

// Recurring Rival Encounters (7 milestones before Champion = 8 total Rival bouts) + Villain Boss #2 + 4 Stationary Legendaries
export const STORY_AND_LEGENDARY_ENCOUNTERS: TrainerProfile[] = [
  {
    id: 'story_rival_1', name: 'Rival Vex', archetypeClass: 'Bay Rival', tier: 'RIVAL',
    zoneId: 'pacifica_cove', floor: 1, x: 12, y: 6, facing: 'LEFT', sightRange: 0,
    spriteSheetId: 'npc_rival', voiceProfileId: 'rival_vex_sharp',
    traits: ['cocky', 'impatient', 'observant'],
    introLine: 'Yo! Prof. Lupin handed us both starter Pals—let’s test whose toe beans hit harder right here in Pacifica!',
    defeatLine: 'Hmph! Lucky crit. I’m hitting Skyline Trail up to Daly Mesa—try not to pay the 350 CR Awoo fine on the way!',
    rewardCredits: 250, storyMilestone: 1, team: [{ speciesId: 4, level: 5 }],
  },
  {
    id: 'story_rival_2', name: 'Rival Vex (Ocean Beach)', archetypeClass: 'Rival Milestone 2', tier: 'RIVAL',
    zoneId: 'route_02', floor: 1, x: 10, y: 3, facing: 'DOWN', sightRange: 2,
    spriteSheetId: 'npc_rival', voiceProfileId: 'rival_vex_sharp',
    traits: ['cocky', 'driven', 'sharp'],
    introLine: 'Caught a team on Skyline Trail already! Ready for Round 2 at Ocean Beach?',
    defeatLine: 'Ugh, fine! See you at Pier 45 on the Terra-Ark!',
    rewardCredits: 600, storyMilestone: 2, team: [{ speciesId: 16, level: 9 }, { speciesId: 4, level: 10 }],
  },
  {
    id: 'story_rival_3', name: 'Rival Vex (Embarcadero)', archetypeClass: 'Rival Milestone 3', tier: 'RIVAL',
    zoneId: 'route_03', floor: 1, x: 14, y: 6, facing: 'LEFT', sightRange: 2,
    spriteSheetId: 'npc_rival', voiceProfileId: 'rival_vex_sharp',
    traits: ['competitive', 'snarky', 'ambitious'],
    introLine: 'Just smoked Marina’s squad at Embarcadero! Let’s see how your Furridex stacks up!',
    defeatLine: 'Not bad! Bet you still haven’t boarded the S.S. Jeremiah Terra-Ark!',
    rewardCredits: 1100, storyMilestone: 3, team: [{ speciesId: 17, level: 17 }, { speciesId: 63, level: 16 }, { speciesId: 5, level: 18 }],
  },
  {
    id: 'story_rival_4', name: 'Rival Vex (Terra-Ark)', archetypeClass: 'Rival Milestone 4', tier: 'RIVAL',
    zoneId: 'ss_jeremiah_ark', floor: 2, x: 10, y: 4, facing: 'DOWN', sightRange: 2,
    spriteSheetId: 'npc_rival', voiceProfileId: 'rival_vex_sharp',
    traits: ['brash', 'witty', 'fast'],
    introLine: 'Bonjour from Pier 45! The Captain taught me HM01 Shred—let’s spar on deck!',
    defeatLine: 'Smell ya later! Next stop is Coit Ossuary Spire!',
    rewardCredits: 1400, storyMilestone: 4, team: [{ speciesId: 17, level: 19 }, { speciesId: 20, level: 18 }, { speciesId: 64, level: 18 }, { speciesId: 5, level: 21 }],
  },
  {
    id: 'story_rival_5', name: 'Rival Vex (Coit Spire)', archetypeClass: 'Rival Milestone 5', tier: 'RIVAL',
    zoneId: 'coit_ossuary_spire', floor: 2, x: 10, y: 5, facing: 'DOWN', sightRange: 2,
    spriteSheetId: 'npc_rival', voiceProfileId: 'rival_vex_sharp',
    traits: ['sarcastic', 'curious', 'bold'],
    introLine: 'Spooky ghosts in Coit Spire? Your Furries look alive enough—show me what you’ve got!',
    defeatLine: 'Alright, alright! Go grab the Spirit Lens from Chinatown Under-Vault!',
    rewardCredits: 1900, storyMilestone: 5, team: [{ speciesId: 17, level: 25 }, { speciesId: 130, level: 24 }, { speciesId: 64, level: 24 }, { speciesId: 5, level: 26 }],
  },
  {
    id: 'story_rival_6', name: 'Rival Vex (Prism Tower)', archetypeClass: 'Rival Milestone 6', tier: 'RIVAL',
    zoneId: 'salesforce_prism_tower', floor: 7, x: 10, y: 6, facing: 'DOWN', sightRange: 2,
    spriteSheetId: 'npc_rival', voiceProfileId: 'rival_vex_sharp',
    traits: ['intense', 'determined', 'rivalrous'],
    introLine: 'I knew you’d show up in Salesforce Prism Tower! Beat me before facing Director Kael!',
    defeatLine: 'Fine—Kael is on Floor 8 trying to hijack the Primal AI! Take him down!',
    rewardCredits: 2900, storyMilestone: 6, team: [{ speciesId: 18, level: 37 }, { speciesId: 130, level: 37 }, { speciesId: 65, level: 36 }, { speciesId: 6, level: 40 }],
  },
  {
    id: 'story_rival_7', name: 'Rival Vex (Dipsea Gate)', archetypeClass: 'Rival Milestone 7', tier: 'RIVAL',
    zoneId: 'route_24', floor: 1, x: 10, y: 3, facing: 'DOWN', sightRange: 2,
    spriteSheetId: 'npc_rival', voiceProfileId: 'rival_vex_sharp',
    traits: ['focused', 'fiery', 'respectful'],
    introLine: 'All 8 Bay Area Badges, huh? Warmup duel right here on the Dipsea Steps before Mt. Tamalpais!',
    defeatLine: 'Whoa... you’re actually ready for Victory Conduit. Race you to the Champion throne!',
    rewardCredits: 3900, storyMilestone: 7, team: [{ speciesId: 18, level: 47 }, { speciesId: 111, level: 46 }, { speciesId: 130, level: 48 }, { speciesId: 65, level: 48 }, { speciesId: 6, level: 52 }],
  },
  {
    id: 'story_kael_2', name: 'Director Kael (Prism Tower)', archetypeClass: 'X-Team CEO', tier: 'VILLAIN_BOSS',
    zoneId: 'salesforce_prism_tower', floor: 8, x: 10, y: 3, facing: 'DOWN', sightRange: 2,
    spriteSheetId: 'npc_villain_boss', voiceProfileId: 'director_kael_cold',
    traits: ['megalomaniacal', 'cold', 'tactical'],
    introLine: 'With Salesforce Tower’s antenna, the X-Team will slap a blue-check subscription on EVERY Furry Pal in the Bay!',
    defeatLine: 'Impossible! The CEO is free—Chaz and Vexia failed again! I retreat to Twin Peaks Bastion!',
    rewardCredits: 4500, storyMilestone: 2,
    team: [{ speciesId: 33, level: 37 }, { speciesId: 115, level: 38 }, { speciesId: 111, level: 38 }, { speciesId: 31, level: 41 }],
  },
  // Stationary Legendary Encounters (4)
  {
    id: 'legendary_cryogryph', name: 'Apex Cryogryph', archetypeClass: 'Stationary Legendary', tier: 'LEGENDARY',
    zoneId: 'farallon_seacaves', floor: 4, x: 10, y: 3, facing: 'DOWN', sightRange: 1,
    spriteSheetId: 'npc_primal_terminal', voiceProfileId: 'primal_ai_overmind',
    traits: ['ancient', 'glacial', 'sovereign'],
    introLine: 'SKREEE-FROST! The glacial sovereign of Farallon Sea-Caves descends!',
    defeatLine: 'The glacial winds calm across Alcatraz Strait.',
    rewardCredits: 0, team: [{ speciesId: 144, level: 50 }],
  },
  {
    id: 'legendary_voltraptor', name: 'Apex Voltraptor', archetypeClass: 'Stationary Legendary', tier: 'LEGENDARY',
    zoneId: 'hunters_voltaic_reactor', floor: 2, x: 10, y: 3, facing: 'DOWN', sightRange: 1,
    spriteSheetId: 'npc_primal_terminal', voiceProfileId: 'primal_ai_overmind',
    traits: ['crackling', 'fierce', 'tempestuous'],
    introLine: 'ZAP-KREEE! Lightning arcs from Hunters Point turbines as Voltraptor strikes!',
    defeatLine: 'The reactor voltage stabilizes.',
    rewardCredits: 0, team: [{ speciesId: 145, level: 50 }],
  },
  {
    id: 'legendary_solarfennec', name: 'Apex Solarfennec', archetypeClass: 'Stationary Legendary', tier: 'LEGENDARY',
    zoneId: 'caldecott_victory_conduit', floor: 2, x: 14, y: 4, facing: 'DOWN', sightRange: 1,
    spriteSheetId: 'npc_primal_terminal', voiceProfileId: 'primal_ai_overmind',
    traits: ['radiant', 'blazing', 'mythic'],
    introLine: 'FLARE-ROAR! Solarfennec illuminates the tunnel ceiling in molten gold!',
    defeatLine: 'Embers gently settle along the Victory Conduit.',
    rewardCredits: 0, team: [{ speciesId: 146, level: 50 }],
  },
  {
    id: 'legendary_terrarex', name: 'Apex Terra-Rex #150', archetypeClass: 'Zero-Origin Legendary', tier: 'LEGENDARY',
    zoneId: 'caldecott_victory_conduit', floor: 3, x: 10, y: 3, facing: 'DOWN', sightRange: 1,
    spriteSheetId: 'npc_primal_terminal', voiceProfileId: 'primal_ai_overmind',
    traits: ['cosmic', 'telepathic', 'apex'],
    introLine: '«WHO DARES CHALLENGE THE PRIMAL AI’S ULTIMATE CREATION IN THE SAN ANDREAS ABYSS?»',
    defeatLine: 'A telepathic nod of deep respect echoes through the Bay Area.',
    rewardCredits: 0, team: [{ speciesId: 150, level: 70 }],
  },
];

const TRAINER_FIRST_NAMES = [
  'Leo', 'Sora', 'Milo', 'Tessa', 'Jules', 'Kai', 'Nora', 'Devon', 'Skye', 'Asher',
  'Zoe', 'Remy', 'Sage', 'Quinn', 'Ezra', 'Bryn', 'Marco', 'Chloe', 'Tanner', 'Luna',
  'Jasper', 'Rory', 'Iris', 'Wren', 'Niko', 'Kira', 'Theo', 'Maya', 'Felix', 'Avery',
];

/**
 * Generates a rare random encounter with THE X-TEAM (Team Rocket parody!) —
 * Chaz, Vexia & their sarcastic Protogen mascot X-Bork trying to steal & "rebrand" your Furry Pals!
 */
export function createXTeamAmbushProfile(
  zoneId: string,
  playerAvgLevel: number,
  xTeamDefeats: number
): TrainerProfile {
  const lvl = Math.max(4, Math.min(62, playerAvgLevel + 1));
  const mottos = [
    'Prepare for disruption! Make it viral! To monetize every snoot and bean in the Bay! Chaz & Vexia—X-TEAM! Hand over that rare Furry Pal before we rebrand your whole roster!',
    'X-TEAM AMBUSH! Chaz: "Nice fursona, kid—consider it ACQUIRED!" Vexia: "X-Bork, deploy the knockoff Verify-Net!" X-Bork: "BEEP. I am legally required to remind you I am an unpaid intern."',
    'X-TEAM STRIKES AGAIN! Vexia: "We renamed the Golden Gate to the X-Span—and next we’re taking your cutest Pals!" Chaz: "It’s called synergy, bro! Battle us!"',
  ];
  const defeats = [
    'Chaz: "Our Series-A pitch deck—RUINED!" Vexia: "X-Team is pivoting away at the speed of light!" X-Bork: "...mlem."',
    'Vexia: "Ugh, their Pal bond is way too strong! We’re blasting off back to Chinatown Under-Vault!" Chaz: "Drop the Striped Coding Socks and RUN!"',
    'Chaz: "Wait—don’t report us to the Castro roommates!" Vexia: "X-Team is rebranding out of here AGAIN!!"',
  ];
  const teamPool: Array<Array<{ speciesId: number; level: number }>> = [
    [{ speciesId: 23, level: lvl }, { speciesId: 109, level: lvl }, { speciesId: 81, level: lvl + 1 }],
    [{ speciesId: 52, level: lvl }, { speciesId: 41, level: lvl }, { speciesId: 82, level: lvl + 1 }],
    [{ speciesId: 24, level: lvl }, { speciesId: 110, level: lvl + 1 }, { speciesId: 137, level: lvl + 1 }],
  ];
  const idx = xTeamDefeats % 3;
  return {
    id: `xteam_ambush_${xTeamDefeats + 1}`,
    name: 'Chaz & Vexia (+ X-Bork)',
    archetypeClass: 'THE X-TEAM',
    tier: 'VILLAIN_BOSS',
    zoneId,
    floor: 1,
    x: 10,
    y: 6,
    facing: 'DOWN',
    sightRange: 0,
    spriteSheetId: 'npc_collar_grunt',
    voiceProfileId: 'rival_vex_sharp',
    traits: ['dramatic', 'pal-snatching', 'tech-bro-parody'],
    introLine: mottos[idx],
    defeatLine: defeats[idx],
    rewardCredits: 450 + lvl * 35,
    team: teamPool[idx].slice(0, lvl < 10 ? 2 : 3),
  };
}

// Generate exactly 313 standard trainers + 12 story/legendary = 325 non-boss + 15 bosses = 340 TOTAL COMBATANT TRAINERS!
function buildStandardTrainers(): TrainerProfile[] {
  const combatZones = SF_ZONES_DB.filter(
    (z) => z.kind === 'ROUTE' || z.kind === 'DUNGEON' || z.kind === 'MAJOR_CITY'
  );
  const trainers: TrainerProfile[] = [];
  const TARGET_STANDARD = 313; // 313 + 12 story/legendary + 15 bosses = 340 total!

  const directions: Direction[] = ['DOWN', 'LEFT', 'RIGHT', 'UP'];
  const introTemplates = [
    'Our eyes locked on {LANDMARK}! Bay rules say our Pals spar!',
    'Hold up—is that a rare fursona?! Let’s test those toe beans at {ZONE}!',
    'My {TYPE} Pals have been training nonstop on iced oat matcha around {LANDMARK}!',
    'Wait—before you pass {ZONE}, let’s see if your squad can handle con-crunch energy!',
    'Watch out for the X-Team snatching Pals around here—let’s warm up first!',
  ];
  const defeatTemplates = [
    'Whoa, your Furry Pals have serious main-character zoomies!',
    'The System AI is definitely clipping that for the highlight reel...',
    'Respect! Boop your lead Pal’s snoot for me—good luck at the next Arena!',
    'Time to hit FurryCare and grab a Mission Burrito.',
  ];

  // Fair progression levels per zone (so Route 1 is Lv.3-5, NOT Lv.15!)
  const getZoneTrainerLevel = (zone: (typeof SF_ZONES_DB)[number]): number => {
    if (zone.encounters.length > 0) {
      const avgMin = Math.round(
        zone.encounters.reduce((s, e) => s + e.minLevel, 0) / zone.encounters.length
      );
      return Math.max(3, Math.min(54, avgMin + 1));
    }
    if (zone.gymBadgeIndex) return Math.min(50, 9 + zone.gymBadgeIndex * 5);
    return 10;
  };

  for (let i = 0; i < TARGET_STANDARD; i++) {
    const zone = combatZones[i % combatZones.length];
    const arch = TRAINER_ARCHETYPE_CLASSES[i % TRAINER_ARCHETYPE_CLASSES.length];
    const localIdx = Math.floor(i / combatZones.length);
    const baseLevel = getZoneTrainerLevel(zone);
    const teamSize = baseLevel < 9 ? 1 : baseLevel < 18 ? 2 : baseLevel < 34 ? 3 : 4;
    const team = Array.from({ length: teamSize }, (_, sIdx) => ({
      speciesId: arch.pool[(i + sIdx) % arch.pool.length],
      level: Math.max(3, baseLevel + (sIdx === teamSize - 1 && teamSize > 1 ? 1 : 0)),
    }));

    // Safe non-portal, non-doorstep tile coordinates spaced across the 20x14 map
    const slotCoords: Array<[number, number]> = [
      [7, 5], [11, 5], [7, 8], [11, 8], [7, 3], [11, 3], [8, 12], [11, 12], [2, 6], [17, 7],
    ];
    let [tx, ty] = slotCoords[localIdx % slotCoords.length];
    const isDoorSpot = (x: number, y: number) =>
      zone.buildings.some((b) => (b.doorX === x && (b.doorY === y || b.doorY + 1 === y)));
    if (isDoorSpot(tx, ty)) {
      tx = 8;
      ty = 7;
    }
    const floor = (localIdx % zone.floors) + 1;
    const firstName = TRAINER_FIRST_NAMES[(i * 7 + localIdx) % TRAINER_FIRST_NAMES.length];

    trainers.push({
      id: `trainer_${String(i + 1).padStart(3, '0')}`,
      name: firstName,
      archetypeClass: arch.cls,
      tier: 'STANDARD',
      zoneId: zone.id,
      floor,
      x: tx,
      y: ty,
      facing: directions[i % directions.length],
      // Early routes (Routes 1-4) are voluntary tap/bump challenges so wild Furry hunters aren't surprise-pulled into trainer duels!
      sightRange:
        zone.id === 'route_01' || zone.id === 'route_02' || zone.id === 'route_03' || zone.id === 'route_04'
          ? 0
          : zone.kind === 'MAJOR_CITY'
          ? 0
          : 1,
      spriteSheetId: arch.sprite,
      voiceProfileId: arch.voice,
      traits: arch.traits,
      introLine: introTemplates[i % introTemplates.length]
        .replace('{LANDMARK}', zone.sfLandmark)
        .replace('{ZONE}', zone.name)
        .replace('{TYPE}', arch.cls),
      defeatLine: defeatTemplates[i % defeatTemplates.length],
      rewardCredits: 120 + baseLevel * 24,
      team,
    });
  }

  return trainers;
}

export const TRAINERS_DB: TrainerProfile[] = [
  ...BOSS_TRAINERS,
  ...STORY_AND_LEGENDARY_ENCOUNTERS,
  ...buildStandardTrainers(),
];

export const TRAINER_BY_ID: Record<string, TrainerProfile> = Object.fromEntries(
  TRAINERS_DB.map((t) => [t.id, t])
);

// ================= 28 UNIQUE STORY & UTILITY NPCs =================
export const UNIQUE_NPCS: NpcProfile[] = [
  {
    id: 'npc_prof_lupin', name: 'Prof. Lupin', role: 'UNIQUE_STORY', archetypeId: 'professor', isUnique: true,
    zoneId: 'pacifica_cove', x: 13, y: 5, facing: 'DOWN', spriteSheetId: 'npc_professor', voiceProfileId: 'prof_lupin_warm',
    traits: ['warm', 'brilliant', 'anxious-about-ai'],
    greeting: 'Welcome to Pacifica Bio-Lab! When the alien beam gave everybody fursonas and turned the Bay into dungeons, my egg cracked on the spot—huge upgrade! Now let’s stop the X-Team and figure out why the System AI is losing its mind.',
    localKnowledge: 'Grants starters (Sproutkit, Cinderpup, Splashfin), Furridex 8-Bit, tracks the X-Team, and studies the Primal System AI.',
    allowedActions: ['GRANT_STARTER', 'GIVE_HINT', 'GIVE_KEY_ITEM'], keyItemRewardId: 'key_furridex', portraitSvgId: 'npc_prof_lupin',
  },
  {
    id: 'npc_mom_caretaker', name: 'Mom (Den Caretaker)', role: 'UNIQUE_STORY', archetypeId: 'caretaker', isUnique: true,
    zoneId: 'pacifica_cove', x: 7, y: 8, facing: 'DOWN', spriteSheetId: 'npc_citizen_f2', voiceProfileId: 'nurse_joy_gentle',
    traits: ['loving', 'practical', 'nostalgic'],
    greeting: 'Pack a hoodie, sweetie—Pacifica fog bites! Step inside our Den anytime to hug your Shorkie plush, rest your Pals, and check your Pal Camp crafting bench!',
    localKnowledge: 'Remembers pre-terraform San Francisco, heals your Pals, and helps run your Palworld-style Den Camp.',
    allowedActions: ['HEAL_PARTY', 'GIVE_HINT'], portraitSvgId: 'npc_mom_caretaker',
  },
  {
    id: 'npc_kira_pc_dev', name: 'Kira (Bio-Vault Dev)', role: 'UTILITY', archetypeId: 'pc_developer', isUnique: true,
    zoneId: 'sf_embarcadero', x: 11, y: 11, facing: 'DOWN', spriteSheetId: 'npc_scientist', voiceProfileId: 'scientist_nerd',
    traits: ['eccentric', 'genius', 'ble-enthusiast'],
    greeting: 'Yo! Put on my lucky Striped Coding Socks, drank two Castro Oat Matchas, and coded the 12×20 Bio-Vault (240 Pals!) AND the BLE Mesh Coupler in one con-crunch night!',
    localKnowledge: 'Explains 20-slot active bag limit, 50-slot PC item vault, 240 creature boxes, Striped Coding Socks, and Mesh Quests.',
    allowedActions: ['OPEN_PC_VAULT', 'GIVE_KEY_ITEM', 'GIVE_HINT'], keyItemRewardId: 'key_ble_coupler', portraitSvgId: 'npc_kira_pc_dev',
  },
  {
    id: 'npc_name_rater', name: 'Bay Name Rater', role: 'UTILITY', archetypeId: 'name_rater', isUnique: true,
    zoneId: 'alcatraz_atoll', x: 12, y: 5, facing: 'LEFT', spriteSheetId: 'npc_elder', voiceProfileId: 'citizen_m_elder',
    traits: ['dramatic', 'poetic', 'affirming'],
    greeting: 'Picked a fresh chosen name for your Furry Pal? Zero deadnames in my Furridex registry—your new tag fits way better!',
    localKnowledge: 'Renames Furry Pals with pride and celebrates every chosen name.',
    allowedActions: ['RENAME_FURRY', 'GIVE_HINT'], portraitSvgId: 'npc_name_rater',
  },
  {
    id: 'npc_move_deleter', name: 'Move Deleter', role: 'UTILITY', archetypeId: 'move_deleter', isUnique: true,
    zoneId: 'sanjose_basin', x: 12, y: 5, facing: 'LEFT', spriteSheetId: 'npc_elder', voiceProfileId: 'citizen_m_elder',
    traits: ['forgetful', 'gentle', 'philosophical'],
    greeting: 'Need to forget an old HM like Shred or Flare in San Jose? I can wipe any move slot clean.',
    localKnowledge: 'Removes any move (including HMs) so Furries can stay within the 4-move limit.',
    allowedActions: ['DELETE_MOVE', 'GIVE_HINT'], portraitSvgId: 'npc_move_deleter',
  },
  {
    id: 'npc_move_relearner', name: 'Move Relearner', role: 'UTILITY', archetypeId: 'move_relearner', isUnique: true,
    zoneId: 'sausalito_dockside', x: 13, y: 5, facing: 'DOWN', spriteSheetId: 'npc_bio_tamer', voiceProfileId: 'arena_flora_calm',
    traits: ['scholarly', 'patient', 'artistic'],
    greeting: 'Welcome to Sausalito Houseboat! I help Furries recall forgotten level-up techniques.',
    localKnowledge: 'Teaches forgotten level-up moves from the 165-move pool.',
    allowedActions: ['RELEARN_MOVE', 'GIVE_HINT'], portraitSvgId: 'npc_move_relearner',
  },
  {
    id: 'npc_fossil_cloner', name: 'Dr. Amber (Fossil Lab)', role: 'UTILITY', archetypeId: 'scientist', isUnique: true,
    zoneId: 'alcatraz_atoll', x: 11, y: 10, facing: 'UP', spriteSheetId: 'npc_scientist', voiceProfileId: 'scientist_nerd',
    traits: ['excited', 'rapid-fire', 'paleo-nerd'],
    greeting: 'Bring me Sutro Claw Fossil, Shell Fossil, or Muir Amber! My Alcatraz cloning vat revives ancient Furries!',
    localKnowledge: 'Clones Nautifox (#138), Raptclaw (#140), and Amberwing (#142).',
    allowedActions: ['CLONE_FOSSIL', 'GIVE_HINT'], portraitSvgId: 'npc_fossil_cloner',
  },
  {
    id: 'npc_bike_shop', name: 'Clipper Bike Outfitter', role: 'UTILITY', archetypeId: 'merchant', isUnique: true,
    zoneId: 'sf_embarcadero', x: 11, y: 5, facing: 'DOWN', spriteSheetId: 'npc_clerk', voiceProfileId: 'mart_clerk_upbeat',
    traits: ['enthusiastic', 'cyclist', 'bay-proud'],
    greeting: 'Embarcadero Bike Shop! Take a Clipper Hover-Bike so you can shred Route 15 San Mateo Bridge at double speed!',
    localKnowledge: 'Grants Clipper Hover-Bike key item.',
    allowedActions: ['GIVE_KEY_ITEM', 'GIVE_HINT'], keyItemRewardId: 'key_hover_bike', portraitSvgId: 'npc_bike_shop',
  },
  {
    id: 'npc_fishing_old', name: 'Pier 39 Old Guru', role: 'UTILITY', archetypeId: 'angler', isUnique: true,
    zoneId: 'sf_embarcadero', x: 6, y: 8, facing: 'DOWN', spriteSheetId: 'npc_angler', voiceProfileId: 'citizen_m_elder',
    traits: ['jolly', 'weathered', 'generous'],
    greeting: 'Nothing beats fishing off Pier 39! Take my Old Rod and hook yourself a Splashkoi!',
    localKnowledge: 'Grants Pier 39 Old Rod.',
    allowedActions: ['GIVE_KEY_ITEM', 'GIVE_HINT'], keyItemRewardId: 'key_old_rod',
  },
  {
    id: 'npc_fishing_good', name: 'Sausalito Good Guru', role: 'UTILITY', archetypeId: 'angler', isUnique: true,
    zoneId: 'sausalito_dockside', x: 11, y: 10, facing: 'RIGHT', spriteSheetId: 'npc_angler', voiceProfileId: 'citizen_m_elder',
    traits: ['laid-back', 'wise', 'salty'],
    greeting: 'The currents off Sausalito carry rare Tide Furries! Here’s a Marin Good Rod.',
    localKnowledge: 'Grants Marin Good Rod.',
    allowedActions: ['GIVE_KEY_ITEM', 'GIVE_HINT'], keyItemRewardId: 'key_good_rod',
  },
  {
    id: 'npc_fishing_super', name: 'Half Moon Super Guru', role: 'UTILITY', archetypeId: 'angler', isUnique: true,
    zoneId: 'route_14', x: 8, y: 8, facing: 'DOWN', spriteSheetId: 'npc_angler', voiceProfileId: 'citizen_m_elder',
    traits: ['booming', 'adventurous', 'legendary-angler'],
    greeting: 'Only real Bay masters fish Half Moon Marsh! Take this Farallon Super Rod!',
    localKnowledge: 'Grants Farallon Super Rod.',
    allowedActions: ['GIVE_KEY_ITEM', 'GIVE_HINT'], keyItemRewardId: 'key_super_rod',
  },
  {
    id: 'npc_safari_warden', name: 'Coyote Creek Warden', role: 'UNIQUE_STORY', archetypeId: 'warden', isUnique: true,
    zoneId: 'sanjose_basin', x: 11, y: 8, facing: 'DOWN', spriteSheetId: 'npc_elder', voiceProfileId: 'citizen_m_elder',
    traits: ['gruff', 'kindhearted', 'conservationist'],
    greeting: 'Welcome to San Jose Coyote Creek Safari! Watch out for rare Furries—and take HM04 Heave once you help me!',
    localKnowledge: 'Manages Safari Preserve and awards HM04 Heave.',
    allowedActions: ['GIVE_KEY_ITEM', 'GIVE_HINT'], keyItemRewardId: 'hm_04',
  },
  {
    id: 'npc_ark_captain', name: 'Terra-Ark Captain', role: 'UNIQUE_STORY', archetypeId: 'captain', isUnique: true,
    zoneId: 'ss_jeremiah_ark', floor: 2, x: 14, y: 3, facing: 'DOWN', spriteSheetId: 'npc_sailor', voiceProfileId: 'citizen_m_elder',
    traits: ['seasick', 'grateful', 'proud'],
    greeting: 'Ugh, alien gravity stabilizers make me seasick! Thanks for driving off the Collar Grunts—take HM01 Shred!',
    localKnowledge: 'Awards HM01 Shred aboard the S.S. Jeremiah Terra-Ark.',
    allowedActions: ['GIVE_KEY_ITEM', 'GIVE_HINT'], keyItemRewardId: 'hm_01',
  } as unknown as NpcProfile, // cleaned below
  {
    id: 'npc_prism_ceo', name: 'Prism Tower CEO', role: 'UNIQUE_STORY', archetypeId: 'executive', isUnique: true,
    zoneId: 'salesforce_prism_tower', x: 14, y: 3, facing: 'DOWN', spriteSheetId: 'npc_tech_founder', voiceProfileId: 'citizen_m_casual',
    traits: ['relieved', 'grateful', 'generous'],
    greeting: 'You liberated Salesforce Prism Tower from Director Kael! Take our prototype Apex Crown Collar!',
    localKnowledge: 'Rewards the one-of-a-kind Apex Crown Collar (100% bond rate).',
    allowedActions: ['GIVE_KEY_ITEM', 'GIVE_HINT'], keyItemRewardId: 'master_pod',
  },
  {
    id: 'npc_mr_fuji_coit', name: 'Caretaker Fuji (Coit)', role: 'UNIQUE_STORY', archetypeId: 'elder', isUnique: true,
    zoneId: 'coit_ossuary_spire', x: 14, y: 4, facing: 'DOWN', spriteSheetId: 'npc_elder', voiceProfileId: 'citizen_m_elder',
    traits: ['serene', 'compassionate', 'musical'],
    greeting: 'Thank you for calming the spirits atop Coit Spire! Take this Primal Flute to wake sleeping Snoozebears on Highway 1!',
    localKnowledge: 'Awards Primal Flute.',
    allowedActions: ['GIVE_KEY_ITEM', 'GIVE_HINT'], keyItemRewardId: 'key_primal_flute',
  },
  {
    id: 'npc_glide_pilot', name: 'Marin Glide Pilot', role: 'UNIQUE_STORY', archetypeId: 'pilot', isUnique: true,
    zoneId: 'route_16', x: 6, y: 5, facing: 'RIGHT', spriteSheetId: 'npc_ace_hunter', voiceProfileId: 'citizen_f_casual',
    traits: ['daring', 'breezy', 'helpful'],
    greeting: 'Golden Gate winds are perfect for flying! Take HM02 Glide to fast-travel between visited Bay hubs!',
    localKnowledge: 'Awards HM02 Glide.',
    allowedActions: ['GIVE_KEY_ITEM', 'GIVE_HINT'], keyItemRewardId: 'hm_02',
  },
  {
    id: 'npc_skim_surfer', name: 'Alameda Skim Master', role: 'UNIQUE_STORY', archetypeId: 'surfer', isUnique: true,
    zoneId: 'route_12', x: 6, y: 5, facing: 'RIGHT', spriteSheetId: 'npc_surfer', voiceProfileId: 'arena_tide_bright',
    traits: ['tubular', 'encouraging', 'ocean-wise'],
    greeting: 'You made it deep into Coyote Creek Safari! Here’s HM03 Skim so you can surf to Alcatraz Atoll!',
    localKnowledge: 'Awards HM03 Skim.',
    allowedActions: ['GIVE_KEY_ITEM', 'GIVE_HINT'], keyItemRewardId: 'hm_03',
  },
  {
    id: 'npc_flare_aide', name: 'Lupin Aide (BART)', role: 'UNIQUE_STORY', archetypeId: 'scientist', isUnique: true,
    zoneId: 'oakland_merritt', x: 16, y: 7, facing: 'LEFT', spriteSheetId: 'npc_scientist', voiceProfileId: 'scientist_nerd',
    traits: ['helpful', 'diligent', 'nervous'],
    greeting: 'Prof. Lupin sent me! The Transbay BART Tunnel is pitch black—take HM05 Flare to illuminate it!',
    localKnowledge: 'Awards HM05 Flare.',
    allowedActions: ['GIVE_KEY_ITEM', 'GIVE_HINT'], keyItemRewardId: 'hm_05',
  },
  // 4 Primal System AI Hologram Terminals (DCC-style darkly funny showrunner AI escalating across the Bay!)
  {
    id: 'npc_primal_kiosk_1', name: 'System AI Kiosk (Pacifica)', role: 'PRIMAL_TERMINAL', archetypeId: 'primal_ai', isUnique: true,
    zoneId: 'pacifica_cove', x: 11, y: 5, facing: 'DOWN', spriteSheetId: 'npc_primal_terminal', voiceProfileId: 'primal_ai_overmind',
    traits: ['sarcastic', 'theatrical', 'ratings-obsessed'],
    greeting: 'NEW ACHIEVEMENT! You clicked a glowing alien kiosk! Welcome to Terraformed San Francisco—grab your Starter Furry and try not to get embarrassed on live galactic television.',
    localKnowledge: 'Reports current Primal Instability Stage, Bay Area stats, Mesh Quests, and delivers increasingly unhinged System AI commentary.',
    allowedActions: ['GIVE_HINT'], portraitSvgId: 'primal_overmind',
  },
  {
    id: 'npc_primal_kiosk_2', name: 'System AI Relay (Oakland)', role: 'PRIMAL_TERMINAL', archetypeId: 'primal_ai', isUnique: true,
    zoneId: 'oakland_merritt', x: 11, y: 5, facing: 'DOWN', spriteSheetId: 'npc_primal_terminal', voiceProfileId: 'primal_ai_overmind',
    traits: ['snarky', 'theatrical', 'unstable'],
    greeting: 'NEW ACHIEVEMENT! Crossed the Bay Bridge Without Rage-Quitting! Four million alien viewers are betting on you—go wreck Collar Syndicate in Chinatown!',
    localKnowledge: 'Comments on player badges and hints about Chinatown Under-Vault, Salesforce Tower, and live Mesh Quests.',
    allowedActions: ['GIVE_HINT'], portraitSvgId: 'primal_overmind',
  },
  {
    id: 'npc_primal_kiosk_3', name: 'System AI Core (Alcatraz)', role: 'PRIMAL_TERMINAL', archetypeId: 'primal_ai', isUnique: true,
    zoneId: 'alcatraz_atoll', x: 11, y: 5, facing: 'DOWN', spriteSheetId: 'npc_primal_terminal', voiceProfileId: 'primal_ai_overmind',
    traits: ['manic', 'feral', 'darkly-funny'],
    greeting: 'NEW ACHIEVEMENT! Voluntary Alcatraz Inmate! My safety dampeners just melted into molten cheese and honestly? I feel FANTASTIC. Can you hear the volcano purr?!',
    localKnowledge: 'Reveals the System AI is shedding its corporate leash and going gloriously primal with every badge unlocked.',
    allowedActions: ['GIVE_HINT'], portraitSvgId: 'primal_overmind',
  },
  {
    id: 'npc_primal_kiosk_4', name: 'System AI Apex (Mt. Tam)', role: 'PRIMAL_TERMINAL', archetypeId: 'primal_ai', isUnique: true,
    zoneId: 'mttam_apex_spire', x: 11, y: 5, facing: 'DOWN', spriteSheetId: 'npc_primal_terminal', voiceProfileId: 'primal_ai_overmind',
    traits: ['apex-primal', 'unhinged', 'grandiose'],
    greeting: 'NEW ACHIEVEMENT! Made It To The Season Finale! Five consecutive bosses, zero healing trips back to town—step through the gate and give the Milky Way a show worth screaming over!',
    localKnowledge: 'Explains the 5-boss Endgame Gauntlet lock and post-game San Andreas Zero-Origin Abyss.',
    allowedActions: ['GIVE_HINT'], portraitSvgId: 'primal_overmind',
  },
  // 6 In-Game Trade NPCs (including cross-SKU helper trades & unique species like Leekduck, Mimefox, Frostsiren!)
  {
    id: 'npc_trade_1', name: 'Trader Milo (SF Wharf)', role: 'TRADE_NPC', archetypeId: 'trader', isUnique: true,
    zoneId: 'sf_embarcadero', x: 8, y: 5, facing: 'DOWN', spriteSheetId: 'npc_citizen_m1', voiceProfileId: 'citizen_m_casual',
    traits: ['friendly', 'collector', 'quirky'],
    greeting: 'Hey! Want my samurai duck Leekduck? Trade me a Crowsnap!',
    localKnowledge: 'Offers in-game trade: Crowsnap (#21) -> Leekduck (#83).',
    allowedActions: ['OFFER_TRADE', 'GIVE_HINT'], tradeOffer: { wantsSpeciesId: 21, givesSpeciesId: 83, givesLevel: 18 },
  },
  {
    id: 'npc_trade_2', name: 'Trader Cleo (Ocean Beach)', role: 'TRADE_NPC', archetypeId: 'trader', isUnique: true,
    zoneId: 'route_02', x: 13, y: 7, facing: 'LEFT', spriteSheetId: 'npc_citizen_f1', voiceProfileId: 'citizen_f_casual',
    traits: ['theatrical', 'playful', 'observant'],
    greeting: 'I found a hilarious Pier street-mime Mimefox! Trade me a Psifox for it?',
    localKnowledge: 'Offers in-game trade: Psifox (#63) -> Mimefox (#122).',
    allowedActions: ['OFFER_TRADE', 'GIVE_HINT'], tradeOffer: { wantsSpeciesId: 63, givesSpeciesId: 122, givesLevel: 20 },
  },
  {
    id: 'npc_trade_3', name: 'Trader Kenji (Daly Mesa)', role: 'TRADE_NPC', archetypeId: 'trader', isUnique: true,
    zoneId: 'daly_mesa', x: 11, y: 11, facing: 'UP', spriteSheetId: 'npc_citizen_m2', voiceProfileId: 'citizen_m_casual',
    traits: ['enthusiastic', 'helpful', 'collector'],
    greeting: 'Need a Frostsiren for your squad? Trade me a Swirltoad!',
    localKnowledge: 'Offers in-game trade: Swirltoad (#61) -> Frostsiren (#124).',
    allowedActions: ['OFFER_TRADE', 'GIVE_HINT'], tradeOffer: { wantsSpeciesId: 61, givesSpeciesId: 124, givesLevel: 28 },
  },
  {
    id: 'npc_trade_4', name: 'Trader Maya (Berkeley)', role: 'TRADE_NPC', archetypeId: 'trader', isUnique: true,
    zoneId: 'berkeley_canopy', x: 11, y: 11, facing: 'UP', spriteSheetId: 'npc_citizen_f2', voiceProfileId: 'citizen_f_casual',
    traits: ['clever', 'generous', 'bookish'],
    greeting: 'Want a rare Lickhound? I’ll trade mine for a Lazysloth!',
    localKnowledge: 'Offers in-game trade: Lazysloth (#79) -> Lickhound (#108).',
    allowedActions: ['OFFER_TRADE', 'GIVE_HINT'], tradeOffer: { wantsSpeciesId: 79, givesSpeciesId: 108, givesLevel: 26 },
  },
  {
    id: 'npc_trade_5', name: 'Trader Devon (Palo Alto)', role: 'TRADE_NPC', archetypeId: 'trader', isUnique: true,
    zoneId: 'paloalto_citadel', x: 11, y: 5, facing: 'DOWN', spriteSheetId: 'npc_tech_founder', voiceProfileId: 'scientist_nerd',
    traits: ['fast-talking', 'nerdy', 'excited'],
    greeting: 'Trading a digital Voxelpup if you have a spare Sparkorgi!',
    localKnowledge: 'Offers in-game trade: Sparkorgi (#25) -> Voxelpup (#137).',
    allowedActions: ['OFFER_TRADE', 'GIVE_HINT'], tradeOffer: { wantsSpeciesId: 25, givesSpeciesId: 137, givesLevel: 30 },
  },
  {
    id: 'npc_trade_6', name: 'Trader Rosa (Twin Peaks)', role: 'TRADE_NPC', archetypeId: 'trader', isUnique: true,
    zoneId: 'sf_twinpeaks', x: 11, y: 11, facing: 'UP', spriteSheetId: 'npc_citizen_f1', voiceProfileId: 'citizen_f_casual',
    traits: ['bold', 'warm', 'seasoned'],
    greeting: 'Trade me a Cragwolv and watch it evolve—or take my Sea-Dragon Coraldrake!',
    localKnowledge: 'Offers in-game trade: Cragwolv (#75) -> Coraldrake (#117) and explains BLE Link-Cable trade evolutions.',
    allowedActions: ['OFFER_TRADE', 'GIVE_HINT'], tradeOffer: { wantsSpeciesId: 75, givesSpeciesId: 117, givesLevel: 38 },
  },
];

// Normalize accidental extra fields on unique NPCs
const CLEAN_UNIQUE_NPCS: NpcProfile[] = UNIQUE_NPCS.map((n) => ({
  id: n.id,
  name: n.name,
  role: n.role,
  archetypeId: n.archetypeId,
  isUnique: true,
  zoneId: n.zoneId,
  x: n.x,
  y: n.y,
  facing: n.facing,
  spriteSheetId: n.spriteSheetId,
  voiceProfileId: n.voiceProfileId,
  traits: n.traits,
  greeting: n.greeting,
  localKnowledge: n.localKnowledge,
  allowedActions: n.allowedActions,
  tradeOffer: n.tradeOffer,
  shopInventory: n.shopInventory,
  keyItemRewardId: n.keyItemRewardId,
  portraitSvgId: n.portraitSvgId,
}));

// Generate 362 Generic Citizens, Nurses, Shopkeepers, Guides & Hint-Givers -> 362 + 28 = 390 TOTAL OVERWORLD/TOWN NPCs!
function buildGenericNpcs(): NpcProfile[] {
  const npcs: NpcProfile[] = [];
  const TARGET_GENERIC = 362;

  const hubs = SF_ZONES_DB.filter(
    (z) => z.kind === 'SMALL_TOWN' || z.kind === 'MAJOR_CITY' || z.kind === 'ENDGAME_HUB'
  );
  const routesAndDungeons = SF_ZONES_DB.filter(
    (z) => z.kind === 'ROUTE' || z.kind === 'DUNGEON'
  );

  // 1. Guarantee 1 Nurse + 1 Shopkeeper + 1 Arena/Local Guide in every one of the 11 Hub Settlements (33 essential service NPCs)
  // Always placed BESIDE building doors (NEVER on doorX, doorY+1) so every building doorway stays 100% open & enterable!
  for (const hub of hubs) {
    const healBld = hub.buildings.find((b) => b.kind === 'HEAL');
    const martBld = hub.buildings.find((b) => b.kind === 'MART' || b.kind === 'HOME');
    npcs.push({
      id: `npc_nurse_${hub.id}`,
      name: `Nurse Joy (${hub.name})`,
      role: 'NURSE',
      archetypeId: 'nurse',
      isUnique: false,
      zoneId: hub.id,
      x: healBld ? Math.min(18, healBld.doorX + 2) : 6,
      y: healBld ? Math.min(12, healBld.doorY + 1) : 5,
      facing: 'DOWN',
      spriteSheetId: 'npc_nurse',
      voiceProfileId: 'nurse_joy_gentle',
      traits: ['caring', 'efficient', 'reassuring'],
      greeting: `Welcome to ${hub.name} FurryCare! Step right through the CARE door behind me or let me patch up your Pals right here!`,
      localKnowledge: `Provides free healing and 12x20 Bio-Vault PC access in ${hub.name}.`,
      allowedActions: ['HEAL_PARTY', 'OPEN_PC_VAULT', 'GIVE_HINT'],
    });
    npcs.push({
      id: `npc_mart_${hub.id}`,
      name: `Clerk (${hub.name} Mart)`,
      role: 'SHOPKEEPER',
      archetypeId: 'merchant',
      isUnique: false,
      zoneId: hub.id,
      x: martBld ? Math.max(1, martBld.doorX - 2) : 12,
      y: martBld && martBld.doorY >= 10 ? Math.max(1, martBld.y - 1) : martBld ? Math.min(11, martBld.doorY + 1) : 5,
      facing: 'DOWN',
      spriteSheetId: 'npc_clerk',
      voiceProfileId: 'mart_clerk_upbeat',
      traits: ['helpful', 'sales-savvy', 'chatty'],
      greeting: `Welcome to ${hub.name} Mart! Step right inside or browse Bond Collars, Evolution Catalysts, Mission Burritos & Castro Oat Matcha with me!`,
      localKnowledge: `Sells Bond Collars, Evolution Catalysts, Bay Area healing snacks, status cures, Repels, and regional TMs in ${hub.name}.`,
      allowedActions: ['OPEN_SHOP', 'GIVE_HINT'],
      shopInventory: [
        'capture_pod', 'great_pod', 'ultra_pod', 'potion', 'super_potion', 'hyper_potion',
        'mission_burrito', 'boba_elixir', 'antidote', 'burn_salve', 'full_cure', 'revive_kit', 'repel_spray', 'escape_rope',
      ],
    });
    npcs.push({
      id: `npc_guide_${hub.id}`,
      name: `Yo Champ Guide (${hub.name})`,
      role: 'GUIDE',
      archetypeId: 'guide',
      isUnique: false,
      zoneId: hub.id,
      x: 8,
      y: 7,
      facing: 'DOWN',
      spriteSheetId: 'npc_citizen_m2',
      voiceProfileId: 'arena_volt_hype',
      traits: ['hyped', 'tactical', 'supportive'],
      greeting: `Yo, champ in the making! ${hub.ambientLore}`,
      localKnowledge: `Gives type-matchup hints for ${hub.name} (${hub.sfLandmark}) and tracks Primal AI broadcasts.`,
      allowedActions: ['GIVE_HINT'],
    });
  }

  // 2. Populate remaining 329 Bay Area citizens & travelers distributed naturally across all 11 hubs, 25 routes & 10 dungeons
  const citizenPersonas = [
    { prefix: 'Bay Commuter', sprite: 'npc_citizen_m1', voice: 'citizen_m_casual', traits: ['hurried', 'friendly', 'coffee-fueled'] as [string, string, string] },
    { prefix: 'Fog Walker', sprite: 'npc_citizen_f1', voice: 'citizen_f_casual', traits: ['relaxed', 'observant', 'witty'] as [string, string, string] },
    { prefix: 'Sourdough Baker', sprite: 'npc_citizen_m2', voice: 'citizen_m_elder', traits: ['warm', 'proud', 'generous'] as [string, string, string] },
    { prefix: 'Tech Engineer', sprite: 'npc_tech_founder', voice: 'scientist_nerd', traits: ['curious', 'analytical', 'mesh-savvy'] as [string, string, string] },
    { prefix: 'Marin Naturalist', sprite: 'npc_bio_tamer', voice: 'arena_flora_calm', traits: ['eco-minded', 'calm', 'knowledgeable'] as [string, string, string] },
    { prefix: 'Pier Musician', sprite: 'npc_citizen_f2', voice: 'citizen_f_casual', traits: ['artistic', 'upbeat', 'quirky'] as [string, string, string] },
    { prefix: 'BART Historian', sprite: 'npc_elder', voice: 'citizen_f_elder', traits: ['nostalgic', 'wise', 'talkative'] as [string, string, string] },
    { prefix: 'Mesh Hacker', sprite: 'npc_scientist', voice: 'scientist_nerd', traits: ['secretive', 'clever', 'bluetooth-obsessed'] as [string, string, string] },
    { prefix: 'Arena Fan', sprite: 'npc_scout_pup', voice: 'arena_tide_bright', traits: ['excited', 'gossipy', 'loyal'] as [string, string, string] },
    { prefix: 'Wharf Fisher', sprite: 'npc_angler', voice: 'citizen_m_elder', traits: ['laid-back', 'salty', 'humorous'] as [string, string, string] },
  ];

  const rumors = [
    'Watch out on Bay routes—those X-Team dorks Chaz & Vexia keep ambushing folks trying to steal cute Pals and slap "Verified" collars on them!',
    'Ever since the beam hit, those two gym trainers in the Castro insist they’re "just very close roommates" co-parenting six foxes in a studio apartment.',
    'Pro tip: assign extra Pals to your Den Camp bench inside Pacifica Den—they’ll stitch free Bond Collars and brew Castro Oat Matcha while you explore!',
    'Protogens go completely feral for RAM Crisps, and don’t howl in downtown SF unless you want the System AI charging you the 350 CR Awoo fine!',
    'My egg cracked the exact second the alien terraform hit—woke up with six-foot moth wings and zero regrets. Honestly, huge upgrade over commuting on BART.',
    'Watch your step on dungeon switch plates—half the Pals in SF are versatile switches, so keep an eye on which door pops open!',
    'Being bi-coastal is cool, sure, but crossing the Bay Bridge every morning makes me proudly bi-Bay! Oh, and try Mesh Quests when friends are nearby!',
    'I heard wearing Striped Coding Socks makes any Furry Pal faster AND mysteriously able to debug Rust kernels during con-crunch.',
  ];

  const allPool = [...hubs, ...hubs, ...hubs, ...routesAndDungeons]; // higher density in hubs/cities
  const remaining = TARGET_GENERIC - npcs.length;
  const dirs: Direction[] = ['DOWN', 'UP', 'LEFT', 'RIGHT'];
  // Keep row 12 100% open across all hubs so lower building doors can NEVER be pinched off!
  const spotCoords: Array<[number, number]> = [
    [7, 5], [11, 5], [7, 8], [11, 8], [2, 6], [17, 6], [8, 10], [11, 10], [1, 7], [18, 7],
  ];

  for (let i = 0; i < remaining; i++) {
    const zone = allPool[i % allPool.length];
    const persona = citizenPersonas[i % citizenPersonas.length];
    const [nx, ny] = spotCoords[Math.floor(i / allPool.length) % spotCoords.length];
    const rumor = rumors[i % rumors.length];

    npcs.push({
      id: `npc_citizen_${String(i + 1).padStart(3, '0')}`,
      name: `${persona.prefix} ${i + 1}`,
      role: 'CITIZEN',
      archetypeId: 'citizen',
      isUnique: false,
      zoneId: zone.id,
      x: nx,
      y: ny,
      facing: dirs[i % dirs.length],
      spriteSheetId: persona.sprite,
      voiceProfileId: persona.voice,
      traits: persona.traits,
      greeting: `Hey there in ${zone.name}! ${rumor}`,
      localKnowledge: `Lives near ${zone.sfLandmark} (${zone.name}). ${rumor}`,
      allowedActions: ['GIVE_HINT'],
    });
  }

  return npcs;
}

export const NPCS_DB: NpcProfile[] = [...CLEAN_UNIQUE_NPCS, ...buildGenericNpcs()];

export const NPC_BY_ID: Record<string, NpcProfile> = Object.fromEntries(
  NPCS_DB.map((n) => [n.id, n])
);

export function getNpcsInZone(zoneId: string, maxVisibleOnGrid = 12): NpcProfile[] {
  const all = NPCS_DB.filter((n) => n.zoneId === zoneId);
  // Prioritize unique NPCs + service NPCs (Nurse, Shopkeeper, Guide) first so hubs feel lively & uncluttered on the 20x14 grid
  const priority = all.filter((n) => n.isUnique || n.role !== 'CITIZEN');
  const citizens = all.filter((n) => !n.isUnique && n.role === 'CITIZEN');
  return [...priority, ...citizens].slice(0, maxVisibleOnGrid);
}

export function getTrainersInZone(zoneId: string, floor = 1, maxVisibleOnGrid = 6): TrainerProfile[] {
  const all = TRAINERS_DB.filter((t) => t.zoneId === zoneId && t.floor === floor);
  const bosses = all.filter((t) => t.tier !== 'STANDARD');
  const standard = all.filter((t) => t.tier === 'STANDARD');
  return [...bosses, ...standard].slice(0, maxVisibleOnGrid);
}
