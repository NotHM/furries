import { SHARED_ARTICULATED_STYLES, liftHex, renderWireframeSkeleton, shadeHex } from './silhouettes';

const INK = '#1d211f';

export type ActorBuild = 'slim' | 'athletic' | 'broad' | 'coated' | 'compact';

export interface ActorStyle {
  fur: string;
  muzzle?: string;
  innerEar?: string;
  hair?: string;
  outfit: string;
  outfitAlt?: string;
  accent: string;
  eyes?: string;
  pants?: string;
  boots?: string;
  build: ActorBuild;
  mood?: 'warm' | 'smirk' | 'fierce' | 'calm' | 'hype' | 'stern';
  headgear:
    | 'hoodie'
    | 'labcoat'
    | 'nursecap'
    | 'headphones'
    | 'visor'
    | 'buckethat'
    | 'sunhat'
    | 'headband'
    | 'beret'
    | 'crown'
    | 'captain'
    | 'pilot'
    | 'bandana'
    | 'beanie'
    | 'none';
  prop: 'bag' | 'clipboard' | 'rod' | 'board' | 'orb' | 'x_vest' | 'crt' | 'coffee' | 'flute' | 'badge_sash' | 'none';
  ears: 'fox' | 'bunny' | 'wolf' | 'cat' | 'bear' | 'seal' | 'viper';
  tail: 'bushy' | 'fluffy' | 'long' | 'stub' | 'fin' | 'none';
  glasses?: 'round' | 'shades' | 'monocle' | 'none';
}

const ACTOR_STYLES: Record<string, ActorStyle> = {
  // === 29 Overworld Sprite Sheets ===
  player: {
    fur: '#d97736', muzzle: '#fbf3e4', innerEar: '#f0b694', hair: '#9c4221',
    outfit: '#c94a29', outfitAlt: '#fbf7ec', accent: '#d49a2a', eyes: '#2c6e49',
    pants: '#2c3d4a', boots: '#8c3b24', build: 'athletic', mood: 'warm',
    headgear: 'hoodie', prop: 'bag', ears: 'fox', tail: 'bushy',
  },
  npc_professor: {
    fur: '#949ca6', muzzle: '#eceff2', innerEar: '#d6a4a4', hair: '#e5e7eb',
    outfit: '#fbf7ec', outfitAlt: '#1d6f8a', accent: '#c94a29', eyes: '#1d6f8a',
    pants: '#3f4542', boots: '#5c4033', build: 'coated', mood: 'warm',
    headgear: 'labcoat', prop: 'clipboard', ears: 'wolf', tail: 'bushy', glasses: 'round',
  },
  npc_nurse: {
    fur: '#f2c5c0', muzzle: '#fff6f4', innerEar: '#e39695', hair: '#e89ba3',
    outfit: '#2c6e49', outfitAlt: '#fbf7ec', accent: '#c94a29', eyes: '#2c6e49',
    pants: '#235739', boots: '#fbf7ec', build: 'compact', mood: 'warm',
    headgear: 'nursecap', prop: 'none', ears: 'bunny', tail: 'stub',
  },
  npc_clerk: {
    fur: '#c68b59', muzzle: '#f4e4d2', innerEar: '#e5b299',
    outfit: '#2c6e49', outfitAlt: '#d49a2a', accent: '#fbf7ec', eyes: '#5c4033',
    pants: '#3a423e', boots: '#6c584c', build: 'compact', mood: 'warm',
    headgear: 'beret', prop: 'coffee', ears: 'cat', tail: 'long',
  },
  npc_rival: {
    fur: '#667587', muzzle: '#dbe2ea', innerEar: '#b8a0b0', hair: '#1d211f',
    outfit: '#232826', outfitAlt: '#c94a29', accent: '#d49a2a', eyes: '#c94a29',
    pants: '#1d211f', boots: '#c94a29', build: 'slim', mood: 'smirk',
    headgear: 'headphones', prop: 'none', ears: 'cat', tail: 'long',
  },
  npc_collar_grunt: {
    fur: '#575c63', muzzle: '#b8bcc2', innerEar: '#9a7b7b',
    outfit: '#232826', outfitAlt: '#3b4042', accent: '#c94a29', eyes: '#d49a2a',
    pants: '#1d211f', boots: '#1d211f', build: 'athletic', mood: 'fierce',
    headgear: 'visor', prop: 'x_vest', ears: 'wolf', tail: 'bushy',
  },
  npc_villain_boss: {
    fur: '#3a424c', muzzle: '#cfd4da', innerEar: '#7c5358', hair: '#d4d8dd',
    outfit: '#1d211f', outfitAlt: '#8c2d19', accent: '#d49a2a', eyes: '#c94a29',
    pants: '#171a18', boots: '#171a18', build: 'coated', mood: 'stern',
    headgear: 'visor', prop: 'x_vest', ears: 'wolf', tail: 'bushy',
  },
  npc_primal_terminal: {
    fur: '#232826', outfit: '#1d6f8a', accent: '#d49a2a', build: 'compact',
    headgear: 'none', prop: 'crt', ears: 'cat', tail: 'none',
  },
  npc_angler: {
    fur: '#8c6d46', muzzle: '#ebd9c1', innerEar: '#c99e85',
    outfit: '#1d6f8a', outfitAlt: '#eae0c8', accent: '#d49a2a', eyes: '#1d6f8a',
    pants: '#3a4b52', boots: '#5c4033', build: 'broad', mood: 'warm',
    headgear: 'buckethat', prop: 'rod', ears: 'bear', tail: 'stub',
  },
  npc_surfer: {
    fur: '#dfa66b', muzzle: '#faecd7', innerEar: '#e8b69b', hair: '#f5d280',
    outfit: '#1d6f8a', outfitAlt: '#c94a29', accent: '#d49a2a', eyes: '#1d6f8a',
    pants: '#2b4a57', boots: '#9c4221', build: 'athletic', mood: 'hype',
    headgear: 'bandana', prop: 'board', ears: 'wolf', tail: 'bushy', glasses: 'shades',
  },
  npc_hiker: {
    fur: '#82573a', muzzle: '#e8d0b8', innerEar: '#c2947f',
    outfit: '#4c754d', outfitAlt: '#d49a2a', accent: '#9c4221', eyes: '#5c4033',
    pants: '#4a4338', boots: '#5e3c23', build: 'broad', mood: 'warm',
    headgear: 'sunhat', prop: 'bag', ears: 'bear', tail: 'stub',
  },
  npc_dojo_fighter: {
    fur: '#b5651d', muzzle: '#f2dac1', innerEar: '#d99e7e',
    outfit: '#fbf7ec', outfitAlt: '#c94a29', accent: '#1d211f', eyes: '#9c4221',
    pants: '#eae0c8', boots: '#232826', build: 'broad', mood: 'fierce',
    headgear: 'headband', prop: 'none', ears: 'bear', tail: 'stub',
  },
  npc_psychic: {
    fur: '#7d7294', muzzle: '#ece5f2', innerEar: '#c7a4cf',
    outfit: '#344e5c', outfitAlt: '#d49a2a', accent: '#1d6f8a', eyes: '#d49a2a',
    pants: '#232826', boots: '#3d3a36', build: 'slim', mood: 'calm',
    headgear: 'none', prop: 'orb', ears: 'fox', tail: 'fluffy',
  },
  npc_bio_tamer: {
    fur: '#9eab85', muzzle: '#eef0e4', innerEar: '#d2b8a3',
    outfit: '#2c6e49', outfitAlt: '#e9c46a', accent: '#9c4221', eyes: '#2c6e49',
    pants: '#4a5242', boots: '#6c584c', build: 'compact', mood: 'warm',
    headgear: 'sunhat', prop: 'clipboard', ears: 'bunny', tail: 'stub',
  },
  npc_scientist: {
    fur: '#94a3b8', muzzle: '#eef2f6', innerEar: '#cfb1b5',
    outfit: '#fbf7ec', outfitAlt: '#1d6f8a', accent: '#d49a2a', eyes: '#1d6f8a',
    pants: '#3a424a', boots: '#232826', build: 'coated', mood: 'calm',
    headgear: 'labcoat', prop: 'clipboard', ears: 'fox', tail: 'bushy', glasses: 'round',
  },
  npc_gym_leader: {
    fur: '#bc6c25', muzzle: '#f5dec2', innerEar: '#e3ac8e',
    outfit: '#232826', outfitAlt: '#d49a2a', accent: '#c94a29', eyes: '#d49a2a',
    pants: '#1d211f', boots: '#9c4221', build: 'athletic', mood: 'fierce',
    headgear: 'crown', prop: 'badge_sash', ears: 'wolf', tail: 'fluffy',
  },
  npc_champion: {
    fur: '#e6ccb2', muzzle: '#fbf3e8', innerEar: '#e3b19c',
    outfit: '#8c2d19', outfitAlt: '#d49a2a', accent: '#fbf7ec', eyes: '#c94a29',
    pants: '#232826', boots: '#d49a2a', build: 'coated', mood: 'fierce',
    headgear: 'crown', prop: 'badge_sash', ears: 'fox', tail: 'fluffy',
  },
  npc_biker_claw: {
    fur: '#4d5266', muzzle: '#d0d2d9', innerEar: '#9a8c9e',
    outfit: '#232826', outfitAlt: '#c94a29', accent: '#d49a2a', eyes: '#d49a2a',
    pants: '#1d211f', boots: '#1d211f', build: 'broad', mood: 'fierce',
    headgear: 'bandana', prop: 'none', ears: 'wolf', tail: 'bushy', glasses: 'shades',
  },
  npc_sailor: {
    fur: '#c5cdd6', muzzle: '#f0f3f7', innerEar: '#d6b0b0',
    outfit: '#1d6f8a', outfitAlt: '#fbf7ec', accent: '#d49a2a', eyes: '#1d6f8a',
    pants: '#174859', boots: '#232826', build: 'broad', mood: 'warm',
    headgear: 'captain', prop: 'rod', ears: 'bear', tail: 'stub',
  },
  npc_tech_founder: {
    fur: '#9c6644', muzzle: '#edd9c7', innerEar: '#c9947b',
    outfit: '#2c473e', outfitAlt: '#d49a2a', accent: '#1d6f8a', eyes: '#1d6f8a',
    pants: '#2b302e', boots: '#5c4033', build: 'slim', mood: 'smirk',
    headgear: 'beanie', prop: 'coffee', ears: 'cat', tail: 'long', glasses: 'round',
  },
  npc_scout_pup: {
    fur: '#dd9d5a', muzzle: '#faecd7', innerEar: '#e8b391',
    outfit: '#4f7a50', outfitAlt: '#d49a2a', accent: '#c94a29', eyes: '#2c6e49',
    pants: '#5c4c3a', boots: '#70492b', build: 'compact', mood: 'hype',
    headgear: 'beret', prop: 'bag', ears: 'wolf', tail: 'bushy',
  },
  npc_bug_snarer: {
    fur: '#6b705c', muzzle: '#e5e3d8', innerEar: '#c4a895',
    outfit: '#8da17b', outfitAlt: '#c94a29', accent: '#d49a2a', eyes: '#2c6e49',
    pants: '#4a4e42', boots: '#5c4033', build: 'compact', mood: 'hype',
    headgear: 'buckethat', prop: 'rod', ears: 'bunny', tail: 'stub',
  },
  npc_channeler: {
    fur: '#8d99ae', muzzle: '#e4e8ef', innerEar: '#bd9fa8',
    outfit: '#394053', outfitAlt: '#d49a2a', accent: '#c94a29', eyes: '#d49a2a',
    pants: '#232826', boots: '#232826', build: 'coated', mood: 'calm',
    headgear: 'none', prop: 'orb', ears: 'cat', tail: 'long',
  },
  npc_ace_hunter: {
    fur: '#7f4f24', muzzle: '#f0dac5', innerEar: '#c99375',
    outfit: '#9c4221', outfitAlt: '#fbf7ec', accent: '#d49a2a', eyes: '#c94a29',
    pants: '#232826', boots: '#5c331a', build: 'athletic', mood: 'fierce',
    headgear: 'pilot', prop: 'bag', ears: 'fox', tail: 'fluffy',
  },
  npc_elder: {
    fur: '#b7b7a4', muzzle: '#f0eee4', innerEar: '#d4b5a5', hair: '#e8e6dc',
    outfit: '#6b705c', outfitAlt: '#d49a2a', accent: '#9c4221', eyes: '#5c4033',
    pants: '#4a4d42', boots: '#5c4033', build: 'compact', mood: 'warm',
    headgear: 'sunhat', prop: 'flute', ears: 'bear', tail: 'stub', glasses: 'round',
  },
  npc_citizen_m1: {
    fur: '#c68b59', muzzle: '#f5e6d3', innerEar: '#e3b096',
    outfit: '#1d6f8a', outfitAlt: '#fbf7ec', accent: '#d49a2a', eyes: '#1d6f8a',
    pants: '#2e383d', boots: '#6c4931', build: 'athletic', mood: 'warm',
    headgear: 'beanie', prop: 'bag', ears: 'wolf', tail: 'bushy',
  },
  npc_citizen_f1: {
    fur: '#dda15e', muzzle: '#fcf0df', innerEar: '#eab89b',
    outfit: '#c94a29', outfitAlt: '#fbf7ec', accent: '#d49a2a', eyes: '#2c6e49',
    pants: '#363b38', boots: '#8c4a2e', build: 'slim', mood: 'warm',
    headgear: 'beret', prop: 'coffee', ears: 'fox', tail: 'fluffy',
  },
  npc_citizen_m2: {
    fur: '#8d6e63', muzzle: '#e8dad3', innerEar: '#c9a098',
    outfit: '#2c6e49', outfitAlt: '#d49a2a', accent: '#fbf7ec', eyes: '#5c4033',
    pants: '#3b3733', boots: '#5c4033', build: 'broad', mood: 'warm',
    headgear: 'none', prop: 'none', ears: 'bear', tail: 'stub',
  },
  npc_citizen_f2: {
    fur: '#d4a373', muzzle: '#fbf2e6', innerEar: '#e8b69b',
    outfit: '#8c3b4a', outfitAlt: '#fbf7ec', accent: '#d49a2a', eyes: '#8c3b4a',
    pants: '#2e2b2a', boots: '#6c4438', build: 'compact', mood: 'warm',
    headgear: 'none', prop: 'bag', ears: 'bunny', tail: 'stub',
  },

  // === Bespoke Named Hero / Boss / Unique Story Portraits ===
  boss_gym_1: {
    fur: '#8c694b', muzzle: '#e6d3be', innerEar: '#bd9278', hair: '#543c29',
    outfit: '#5c5346', outfitAlt: '#d49a2a', accent: '#c94a29', eyes: '#5c4033',
    pants: '#3d362d', boots: '#4a3525', build: 'broad', mood: 'fierce',
    headgear: 'headband', prop: 'badge_sash', ears: 'bear', tail: 'stub',
  },
  boss_gym_2: {
    fur: '#e08b63', muzzle: '#fdf0e4', innerEar: '#e8b39e', hair: '#1d6f8a',
    outfit: '#1d6f8a', outfitAlt: '#fbf7ec', accent: '#d49a2a', eyes: '#1d6f8a',
    pants: '#164d61', boots: '#fbf7ec', build: 'athletic', mood: 'hype',
    headgear: 'bandana', prop: 'board', ears: 'seal', tail: 'fin',
  },
  boss_gym_3: {
    fur: '#d99e32', muzzle: '#fcf2d9', innerEar: '#e6b885', hair: '#232826',
    outfit: '#232826', outfitAlt: '#d49a2a', accent: '#c94a29', eyes: '#d49a2a',
    pants: '#1d211f', boots: '#d49a2a', build: 'broad', mood: 'hype',
    headgear: 'headphones', prop: 'badge_sash', ears: 'wolf', tail: 'bushy', glasses: 'shades',
  },
  boss_gym_4: {
    fur: '#b8764b', muzzle: '#f5e4d2', innerEar: '#e3ad94', hair: '#2c6e49',
    outfit: '#2c6e49', outfitAlt: '#f5efe0', accent: '#d49a2a', eyes: '#2c6e49',
    pants: '#235739', boots: '#6c4d32', build: 'slim', mood: 'calm',
    headgear: 'sunhat', prop: 'flute', ears: 'fox', tail: 'fluffy',
  },
  boss_gym_5: {
    fur: '#586e66', muzzle: '#cfe0d8', innerEar: '#8ba39a', hair: '#232826',
    outfit: '#232826', outfitAlt: '#5c4d66', accent: '#c94a29', eyes: '#d49a2a',
    pants: '#1d211f', boots: '#3a4a44', build: 'slim', mood: 'stern',
    headgear: 'bandana', prop: 'none', ears: 'viper', tail: 'long',
  },
  boss_gym_6: {
    fur: '#d9c5dc', muzzle: '#fbf5fc', innerEar: '#c99ec4', hair: '#5b4269',
    outfit: '#463759', outfitAlt: '#d49a2a', accent: '#1d6f8a', eyes: '#d49a2a',
    pants: '#2c2238', boots: '#d49a2a', build: 'slim', mood: 'calm',
    headgear: 'crown', prop: 'orb', ears: 'fox', tail: 'fluffy',
  },
  boss_gym_7: {
    fur: '#c95c38', muzzle: '#f7dfd2', innerEar: '#e8a287', hair: '#fbf7ec',
    outfit: '#9c4221', outfitAlt: '#d49a2a', accent: '#fbf7ec', eyes: '#d49a2a',
    pants: '#232826', boots: '#c94a29', build: 'broad', mood: 'hype',
    headgear: 'beret', prop: 'badge_sash', ears: 'cat', tail: 'long', glasses: 'round',
  },
  boss_gym_8: {
    fur: '#3a424c', muzzle: '#cfd4da', innerEar: '#7c5358', hair: '#e5e7eb',
    outfit: '#1d211f', outfitAlt: '#c94a29', accent: '#d49a2a', eyes: '#c94a29',
    pants: '#141716', boots: '#141716', build: 'coated', mood: 'stern',
    headgear: 'visor', prop: 'x_vest', ears: 'wolf', tail: 'bushy',
  },
  boss_kael_1: {
    fur: '#3a424c', muzzle: '#cfd4da', innerEar: '#7c5358', hair: '#e5e7eb',
    outfit: '#1d211f', outfitAlt: '#c94a29', accent: '#d49a2a', eyes: '#c94a29',
    pants: '#141716', boots: '#141716', build: 'coated', mood: 'smirk',
    headgear: 'visor', prop: 'x_vest', ears: 'wolf', tail: 'bushy',
  },
  boss_gauntlet_1: {
    fur: '#a8c3d4', muzzle: '#eef6fa', innerEar: '#8caab8', hair: '#1d6f8a',
    outfit: '#1d6f8a', outfitAlt: '#fbf7ec', accent: '#d49a2a', eyes: '#1d6f8a',
    pants: '#164d61', boots: '#fbf7ec', build: 'coated', mood: 'calm',
    headgear: 'crown', prop: 'badge_sash', ears: 'seal', tail: 'fin', glasses: 'round',
  },
  boss_gauntlet_2: {
    fur: '#7c4e2e', muzzle: '#e8d0ba', innerEar: '#b88565',
    outfit: '#5c3c24', outfitAlt: '#d49a2a', accent: '#c94a29', eyes: '#d49a2a',
    pants: '#2e241b', boots: '#232826', build: 'broad', mood: 'fierce',
    headgear: 'headband', prop: 'badge_sash', ears: 'bear', tail: 'stub',
  },
  boss_gauntlet_3: {
    fur: '#6d6875', muzzle: '#ddd9e3', innerEar: '#a3919c', hair: '#fbf7ec',
    outfit: '#342c3b', outfitAlt: '#8c3b4a', accent: '#d49a2a', eyes: '#c94a29',
    pants: '#231e29', boots: '#231e29', build: 'coated', mood: 'smirk',
    headgear: 'none', prop: 'orb', ears: 'cat', tail: 'long', glasses: 'monocle',
  },
  boss_gauntlet_4: {
    fur: '#a63e2e', muzzle: '#f5ded7', innerEar: '#d98f7e', hair: '#d49a2a',
    outfit: '#232826', outfitAlt: '#c94a29', accent: '#d49a2a', eyes: '#d49a2a',
    pants: '#1d211f', boots: '#9c4221', build: 'coated', mood: 'fierce',
    headgear: 'crown', prop: 'badge_sash', ears: 'viper', tail: 'long',
  },
  boss_gauntlet_5: {
    fur: '#667587', muzzle: '#dbe2ea', innerEar: '#b8a0b0', hair: '#1d211f',
    outfit: '#8c2d19', outfitAlt: '#d49a2a', accent: '#fbf7ec', eyes: '#d49a2a',
    pants: '#1d211f', boots: '#d49a2a', build: 'coated', mood: 'smirk',
    headgear: 'crown', prop: 'badge_sash', ears: 'cat', tail: 'long',
  },
  boss_dojo_master: {
    fur: '#9c5221', muzzle: '#f0d7be', innerEar: '#c98863',
    outfit: '#fbf7ec', outfitAlt: '#9c4221', accent: '#1d211f', eyes: '#9c4221',
    pants: '#eae0c8', boots: '#232826', build: 'broad', mood: 'fierce',
    headgear: 'headband', prop: 'badge_sash', ears: 'bear', tail: 'stub',
  },
  npc_prof_lupin: {
    fur: '#949ca6', muzzle: '#eceff2', innerEar: '#d6a4a4', hair: '#e5e7eb',
    outfit: '#fbf7ec', outfitAlt: '#1d6f8a', accent: '#c94a29', eyes: '#1d6f8a',
    pants: '#3f4542', boots: '#5c4033', build: 'coated', mood: 'warm',
    headgear: 'labcoat', prop: 'clipboard', ears: 'wolf', tail: 'bushy', glasses: 'round',
  },
  npc_mom_caretaker: {
    fur: '#d4a373', muzzle: '#fbf2e6', innerEar: '#e8b69b', hair: '#8c5e3a',
    outfit: '#8c3b4a', outfitAlt: '#fbf7ec', accent: '#d49a2a', eyes: '#2c6e49',
    pants: '#3f3a36', boots: '#6c4438', build: 'compact', mood: 'warm',
    headgear: 'none', prop: 'coffee', ears: 'bunny', tail: 'stub',
  },
  npc_ark_captain: {
    fur: '#c5cdd6', muzzle: '#f0f3f7', innerEar: '#d6b0b0',
    outfit: '#1d6f8a', outfitAlt: '#fbf7ec', accent: '#d49a2a', eyes: '#1d6f8a',
    pants: '#174859', boots: '#232826', build: 'broad', mood: 'warm',
    headgear: 'captain', prop: 'rod', ears: 'bear', tail: 'stub', glasses: 'monocle',
  },
  npc_prism_ceo: {
    fur: '#9c6644', muzzle: '#edd9c7', innerEar: '#c9947b',
    outfit: '#2c473e', outfitAlt: '#fbf7ec', accent: '#d49a2a', eyes: '#1d6f8a',
    pants: '#2b302e', boots: '#5c4033', build: 'slim', mood: 'warm',
    headgear: 'beanie', prop: 'coffee', ears: 'cat', tail: 'long', glasses: 'round',
  },
  npc_mr_fuji_coit: {
    fur: '#b7b7a4', muzzle: '#f0eee4', innerEar: '#d4b5a5', hair: '#e8e6dc',
    outfit: '#5a6354', outfitAlt: '#d49a2a', accent: '#c94a29', eyes: '#5c4033',
    pants: '#3f4239', boots: '#5c4033', build: 'compact', mood: 'calm',
    headgear: 'sunhat', prop: 'flute', ears: 'bear', tail: 'stub', glasses: 'round',
  },
  npc_glide_pilot: {
    fur: '#c97b42', muzzle: '#faebd9', innerEar: '#e8ab87',
    outfit: '#9c4221', outfitAlt: '#fbf7ec', accent: '#d49a2a', eyes: '#1d6f8a',
    pants: '#2c3d4a', boots: '#4a3222', build: 'athletic', mood: 'hype',
    headgear: 'pilot', prop: 'bag', ears: 'fox', tail: 'fluffy',
  },
  npc_skim_surfer: {
    fur: '#dfa66b', muzzle: '#faecd7', innerEar: '#e8b69b',
    outfit: '#1d6f8a', outfitAlt: '#c94a29', accent: '#d49a2a', eyes: '#1d6f8a',
    pants: '#2b4a57', boots: '#9c4221', build: 'athletic', mood: 'hype',
    headgear: 'bandana', prop: 'board', ears: 'wolf', tail: 'bushy', glasses: 'shades',
  },
  npc_safari_warden: {
    fur: '#82573a', muzzle: '#e8d0b8', innerEar: '#c2947f',
    outfit: '#4c754d', outfitAlt: '#d49a2a', accent: '#9c4221', eyes: '#5c4033',
    pants: '#4a4338', boots: '#5e3c23', build: 'broad', mood: 'warm',
    headgear: 'sunhat', prop: 'bag', ears: 'bear', tail: 'stub',
  },
  npc_flare_aide: {
    fur: '#94a3b8', muzzle: '#eef2f6', innerEar: '#cfb1b5',
    outfit: '#fbf7ec', outfitAlt: '#c94a29', accent: '#d49a2a', eyes: '#2c6e49',
    pants: '#3a424a', boots: '#232826', build: 'compact', mood: 'warm',
    headgear: 'labcoat', prop: 'clipboard', ears: 'fox', tail: 'bushy', glasses: 'round',
  },
};

function drawEars(style: ActorStyle): string {
  const fur = style.fur;
  const inner = style.innerEar ?? liftHex(fur, 0.42);
  if (style.ears === 'bunny') {
    return `<g>
      <path d="M48,32 C41,8 48,4 54,10 C57,18 55,28 53,34 Z" fill="${fur}" stroke="${INK}" stroke-width="2.1"/>
      <path d="M49,28 C46,14 49,10 52,14 C53,19 52,25 51,30 Z" fill="${inner}"/>
      <path d="M80,32 C87,8 80,4 74,10 C71,18 73,28 75,34 Z" fill="${fur}" stroke="${INK}" stroke-width="2.1"/>
      <path d="M79,28 C82,14 79,10 76,14 C75,19 76,25 77,30 Z" fill="${inner}"/>
    </g>`;
  }
  if (style.ears === 'bear') {
    return `<g>
      <circle cx="45" cy="29" r="8.5" fill="${fur}" stroke="${INK}" stroke-width="2.1"/>
      <circle cx="46" cy="30" r="4.5" fill="${inner}"/>
      <circle cx="83" cy="29" r="8.5" fill="${fur}" stroke="${INK}" stroke-width="2.1"/>
      <circle cx="82" cy="30" r="4.5" fill="${inner}"/>
    </g>`;
  }
  if (style.ears === 'seal') {
    return `<g>
      <ellipse cx="44" cy="38" rx="4.5" ry="6" transform="rotate(-15 44 38)" fill="${fur}" stroke="${INK}" stroke-width="1.9"/>
      <ellipse cx="84" cy="38" rx="4.5" ry="6" transform="rotate(15 84 38)" fill="${fur}" stroke="${INK}" stroke-width="1.9"/>
    </g>`;
  }
  if (style.ears === 'viper') {
    return `<g>
      <path d="M48,32 L36,20 L55,26 Z" fill="${shadeHex(fur, 0.8)}" stroke="${INK}" stroke-width="2"/>
      <path d="M80,32 L92,20 L73,26 Z" fill="${shadeHex(fur, 0.8)}" stroke="${INK}" stroke-width="2"/>
    </g>`;
  }
  if (style.ears === 'cat') {
    return `<g>
      <path d="M45,35 L38,14 L59,27 Z" fill="${fur}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M46,31 L42,19 L54,28 Z" fill="${inner}"/>
      <path d="M83,35 L90,14 L69,27 Z" fill="${fur}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M82,31 L86,19 L74,28 Z" fill="${inner}"/>
    </g>`;
  }
  if (style.ears === 'fox') {
    return `<g>
      <path d="M45,35 L33,10 L58,26 Z" fill="${fur}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M46,31 L39,16 L54,27 Z" fill="${inner}"/>
      <path d="M33,10 L40,14 L36,18 Z" fill="${shadeHex(fur, 0.55)}"/>
      <path d="M83,35 L95,10 L70,26 Z" fill="${fur}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
      <path d="M82,31 L89,16 L74,27 Z" fill="${inner}"/>
      <path d="M95,10 L88,14 L92,18 Z" fill="${shadeHex(fur, 0.55)}"/>
    </g>`;
  }
  // wolf
  return `<g>
    <path d="M46,35 L36,9 L59,27 Z" fill="${fur}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M46,31 L40,15 L54,27 Z" fill="${inner}"/>
    <path d="M82,35 L92,9 L69,27 Z" fill="${fur}" stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M82,31 L88,15 L74,27 Z" fill="${inner}"/>
  </g>`;
}

function drawTail(style: ActorStyle): string {
  if (style.tail === 'none') return '';
  const fur = style.fur;
  const tip = style.muzzle ?? liftHex(fur, 0.45);
  if (style.tail === 'stub') {
    return `<g id="part-tail"><circle cx="80" cy="88" r="8" fill="${tip}" stroke="${INK}" stroke-width="2"/></g>`;
  }
  if (style.tail === 'fin') {
    return `<g id="part-tail"><path d="M74,88 C94,88 106,74 112,62 C100,66 96,74 96,60 C86,70 82,80 72,86 Z" fill="${shadeHex(fur, 0.85)}" stroke="${INK}" stroke-width="2.1"/><animateTransform attributeName="transform" type="rotate" values="-5 74 86; 6 74 86; -5 74 86" dur="1.3s" repeatCount="indefinite"/></g>`;
  }
  if (style.tail === 'long') {
    return `<g id="part-tail"><path d="M74,88 C96,90 108,70 98,52 C94,46 88,50 92,58 C98,68 92,82 72,84 Z" fill="${fur}" stroke="${INK}" stroke-width="2.1"/><animateTransform attributeName="transform" type="rotate" values="-6 74 86; 8 74 86; -6 74 86" dur="1.25s" repeatCount="indefinite"/></g>`;
  }
  if (style.tail === 'fluffy') {
    return `<g id="part-tail"><path d="M72,86 C96,96 114,72 104,48 C96,52 94,58 92,62 C88,68 82,76 70,82 Z" fill="${fur}" stroke="${INK}" stroke-width="2.2"/><path d="M104,48 C100,56 96,62 92,60 C98,52 100,48 104,48 Z" fill="${tip}"/><animateTransform attributeName="transform" type="rotate" values="-5 74 84; 7 74 84; -5 74 84" dur="1.2s" repeatCount="indefinite"/></g>`;
  }
  // bushy
  return `<g id="part-tail"><path d="M74,88 C98,88 108,68 96,54 C88,62 82,74 72,84 Z" fill="${fur}" stroke="${INK}" stroke-width="2.2"/><path d="M96,54 C99,60 96,68 90,66 C92,60 94,56 96,54 Z" fill="${tip}"/><animateTransform attributeName="transform" type="rotate" values="-5 74 86; 7 74 86; -5 74 86" dur="1.15s" repeatCount="indefinite"/></g>`;
}

function drawHeadgear(style: ActorStyle, isBack: boolean): string {
  const acc = style.accent;
  if (style.headgear === 'nursecap') {
    return `<path d="M46,30 L82,30 L78,17 L50,17 Z" fill="#fbf7ec" stroke="${INK}" stroke-width="2"/>${isBack ? '' : `<rect x="61" y="19.5" width="6" height="8" rx="0.5" fill="#c94a29"/><rect x="59" y="21.5" width="10" height="4" rx="0.5" fill="#c94a29"/>`}`;
  }
  if (style.headgear === 'buckethat') {
    return `<path d="M42,32 L86,32 L81,19 L47,19 Z" fill="#d49a2a" stroke="${INK}" stroke-width="2"/><path d="M32,32 Q64,39 96,32 Q88,28 40,28 Z" fill="#9c4221" stroke="${INK}" stroke-width="1.8"/>`;
  }
  if (style.headgear === 'sunhat') {
    return `<ellipse cx="64" cy="31" rx="31" ry="6.5" fill="#d4a373" stroke="${INK}" stroke-width="2"/><path d="M47,30 L81,30 L76,18 L52,18 Z" fill="#e9c46a" stroke="${INK}" stroke-width="2"/><rect x="49" y="26" width="30" height="3.5" fill="#2c6e49"/>`;
  }
  if (style.headgear === 'headphones') {
    return `<path d="M43,43 C41,15 87,15 85,43" fill="none" stroke="${acc}" stroke-width="4.5" stroke-linecap="round"/><rect x="37" y="37" width="9" height="15" rx="3.5" fill="${INK}" stroke="${acc}" stroke-width="1.5"/><rect x="82" y="37" width="9" height="15" rx="3.5" fill="${INK}" stroke="${acc}" stroke-width="1.5"/>`;
  }
  if (style.headgear === 'visor' && !isBack) {
    return `<rect x="44" y="36" width="40" height="10" rx="4" fill="#1d211f" stroke="${acc}" stroke-width="2"/><line x1="48" y1="39" x2="60" y2="39" stroke="#fbf7ec" stroke-width="1.5" opacity="0.65" stroke-linecap="round"/>`;
  }
  if (style.headgear === 'headband') {
    return `<path d="M44,31 Q64,26 84,31 L84,36 Q64,32 44,36 Z" fill="${acc}" stroke="${INK}" stroke-width="1.7"/><path d="M84,33 L94,28 M84,35 L95,38" stroke="${acc}" stroke-width="3.2" stroke-linecap="round"/>`;
  }
  if (style.headgear === 'beret') {
    return `<ellipse cx="60" cy="24" rx="22" ry="8.5" transform="rotate(-7 60 24)" fill="${acc}" stroke="${INK}" stroke-width="2"/><line x1="58" y1="16" x2="57" y2="12" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`;
  }
  if (style.headgear === 'beanie') {
    return `<path d="M44,31 C45,14 83,14 84,31 Z" fill="${style.outfitAlt ?? acc}" stroke="${INK}" stroke-width="2"/><rect x="42" y="29" width="44" height="6" rx="3" fill="${style.outfit}" stroke="${INK}" stroke-width="1.8"/>`;
  }
  if (style.headgear === 'captain') {
    return `<path d="M44,30 L84,30 L89,18 L64,13 L39,18 Z" fill="#fbf7ec" stroke="${INK}" stroke-width="2"/><rect x="44" y="26" width="40" height="5" fill="#1d211f"/><circle cx="64" cy="21" r="3" fill="#d49a2a"/>`;
  }
  if (style.headgear === 'pilot') {
    return `<path d="M44,31 C44,16 84,16 84,31 Z" fill="#6c4430" stroke="${INK}" stroke-width="2"/><rect x="47" y="23" width="13" height="9" rx="4" fill="#d49a2a" stroke="${INK}" stroke-width="1.6"/><rect x="68" y="23" width="13" height="9" rx="4" fill="#d49a2a" stroke="${INK}" stroke-width="1.6"/>`;
  }
  if (style.headgear === 'bandana') {
    return `<path d="M44,30 Q64,23 84,30 L83,36 Q64,31 45,36 Z" fill="${acc}" stroke="${INK}" stroke-width="1.7"/><circle cx="64" cy="29" r="2.2" fill="#fbf7ec"/>`;
  }
  if (style.headgear === 'crown') {
    return `<path d="M47,30 L50,15 L58,24 L64,11 L70,24 L78,15 L81,30 Z" fill="#d49a2a" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="64" cy="24" r="2.5" fill="#c94a29"/>`;
  }
  if (style.headgear === 'hoodie') {
    return `<path d="M43,54 C42,32 50,24 64,24 C78,24 86,32 85,54" fill="none" stroke="${style.outfit}" stroke-width="3.5" opacity="0.45"/>`;
  }
  return '';
}

function drawGlasses(style: ActorStyle, isBack: boolean, isSide: boolean): string {
  if (isBack || !style.glasses || style.glasses === 'none') return '';
  if (style.glasses === 'shades') {
    return isSide
      ? `<rect x="43" y="38" width="14" height="8" rx="2.5" fill="#1d211f" stroke="#d49a2a" stroke-width="1.4"/>`
      : `<rect x="47" y="38" width="14" height="8" rx="2.5" fill="#1d211f" stroke="#d49a2a" stroke-width="1.4"/><rect x="67" y="38" width="14" height="8" rx="2.5" fill="#1d211f" stroke="#d49a2a" stroke-width="1.4"/><line x1="61" y1="41" x2="67" y2="41" stroke="#d49a2a" stroke-width="2"/><line x1="50" y1="40" x2="54" y2="44" stroke="#fbf7ec" stroke-width="1" opacity="0.5"/>`;
  }
  if (style.glasses === 'monocle') {
    return isSide
      ? `<circle cx="50" cy="42" r="5.5" fill="none" stroke="#d49a2a" stroke-width="1.9"/>`
      : `<circle cx="72" cy="42" r="5.8" fill="none" stroke="#d49a2a" stroke-width="1.9"/><line x1="78" y1="43" x2="80" y2="56" stroke="#d49a2a" stroke-width="1.2"/>`;
  }
  // round
  return isSide
    ? `<circle cx="50" cy="42" r="5.5" fill="rgba(255,255,255,0.18)" stroke="${INK}" stroke-width="1.8"/>`
    : `<circle cx="54" cy="42" r="5.8" fill="rgba(255,255,255,0.18)" stroke="${INK}" stroke-width="1.8"/><circle cx="74" cy="42" r="5.8" fill="rgba(255,255,255,0.18)" stroke="${INK}" stroke-width="1.8"/><line x1="60" y1="42" x2="68" y2="42" stroke="${INK}" stroke-width="1.8"/>`;
}

function drawProp(style: ActorStyle): string {
  if (style.prop === 'clipboard') {
    return `<g><rect x="82" y="64" width="15" height="20" rx="2.2" fill="#b88456" stroke="${INK}" stroke-width="1.8"/><rect x="85" y="68" width="9" height="12" fill="#fbf7ec"/><line x1="86.5" y1="71" x2="92.5" y2="71" stroke="#1d6f8a" stroke-width="1.2"/><line x1="86.5" y1="74" x2="92.5" y2="74" stroke="#666055" stroke-width="1.2"/><rect x="87" y="62.5" width="5" height="3.5" rx="1" fill="#d49a2a"/></g>`;
  }
  if (style.prop === 'coffee') {
    return `<g><rect x="83" y="68" width="11" height="13" rx="2" fill="#fbf7ec" stroke="${INK}" stroke-width="1.8"/><rect x="83" y="72" width="11" height="5" fill="#9c4221"/><rect x="82" y="66" width="13" height="2.8" rx="1" fill="#232826"/></g>`;
  }
  if (style.prop === 'rod') {
    return `<line x1="90" y1="88" x2="112" y2="26" stroke="#6c584c" stroke-width="3.5" stroke-linecap="round"/><line x1="112" y1="26" x2="112" y2="68" stroke="#1d6f8a" stroke-width="1.4"/>`;
  }
  if (style.prop === 'board') {
    return `<g><ellipse cx="99" cy="70" rx="10" ry="30" transform="rotate(14 99 70)" fill="#d49a2a" stroke="${INK}" stroke-width="2.2"/><line x1="99" y1="44" x2="99" y2="96" transform="rotate(14 99 70)" stroke="#c94a29" stroke-width="3"/></g>`;
  }
  if (style.prop === 'orb') {
    return `<g><circle cx="96" cy="70" r="9.5" fill="#d49a2a" stroke="${INK}" stroke-width="2"/><circle cx="93" cy="67" r="3" fill="#fbf7ec" opacity="0.65"/></g>`;
  }
  if (style.prop === 'flute') {
    return `<line x1="86" y1="82" x2="106" y2="54" stroke="#8c5e3a" stroke-width="4.2" stroke-linecap="round"/><circle cx="94" cy="71" r="1.2" fill="#d49a2a"/><circle cx="99" cy="64" r="1.2" fill="#d49a2a"/>`;
  }
  if (style.prop === 'bag') {
    return `<g><rect x="28" y="68" width="16" height="20" rx="4.5" fill="#9c4221" stroke="${INK}" stroke-width="2"/><rect x="30" y="72" width="12" height="4" rx="1" fill="#d49a2a"/></g>`;
  }
  if (style.prop === 'x_vest') {
    return `<path d="M51,68 L77,91 M77,68 L51,91" stroke="#c94a29" stroke-width="4.5" stroke-linecap="round"/>`;
  }
  if (style.prop === 'badge_sash') {
    return `<path d="M46,61 L81,91" stroke="#d49a2a" stroke-width="5.5" stroke-linecap="round"/><circle cx="57" cy="70" r="2.6" fill="#c94a29" stroke="${INK}" stroke-width="0.9"/><circle cx="66" cy="78" r="2.6" fill="#1d6f8a" stroke="${INK}" stroke-width="0.9"/>`;
  }
  return '';
}

function drawTorso(style: ActorStyle, isBack: boolean): string {
  const dark = shadeHex(style.outfit, 0.78);
  const alt = style.outfitAlt ?? style.accent;
  let torsoPath = 'M43,60 Q64,56 85,60 L82,95 Q64,98 46,95 Z';
  let coatTail = '';
  if (style.build === 'broad') {
    torsoPath = 'M38,59 Q64,55 90,59 L86,96 Q64,99 42,96 Z';
  } else if (style.build === 'slim') {
    torsoPath = 'M46,60 Q64,57 82,60 L79,95 Q64,97 49,95 Z';
  } else if (style.build === 'compact') {
    torsoPath = 'M44,63 Q64,59 84,63 L81,94 Q64,97 47,94 Z';
  } else if (style.build === 'coated') {
    torsoPath = 'M41,59 Q64,55 87,59 L89,100 Q64,104 39,100 Z';
    coatTail = `<line x1="64" y1="62" x2="64" y2="101" stroke="${INK}" stroke-width="1.6" opacity="0.5"/>`;
  }
  const lapel = isBack
    ? ''
    : style.build === 'coated'
    ? `<path d="M53,60 L64,74 L75,60" fill="${alt}" stroke="${INK}" stroke-width="1.5"/><rect x="59" y="72" width="10" height="28" rx="1.5" fill="${alt}" opacity="0.92"/>`
    : `<path d="M54,60 Q64,68 74,60 L71,94 L57,94 Z" fill="${alt}" opacity="0.92"/><rect x="46" y="88" width="36" height="4" rx="1" fill="${INK}" opacity="0.3"/>`;

  return `<g>
    <path d="${torsoPath}" fill="${style.outfit}" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"/>
    <path d="M44,61 Q64,58 84,61 L83,68 Q64,65 45,68 Z" fill="${liftHex(style.outfit, 0.14)}" opacity="0.55"/>
    ${lapel}
    ${coatTail}
    <path d="M43,92 L85,92" stroke="${dark}" stroke-width="2" opacity="0.45"/>
  </g>`;
}

function drawFace(style: ActorStyle, isBack: boolean, isSide: boolean): string {
  const fur = style.fur;
  const hi = liftHex(fur, 0.2);
  const muzzle = style.muzzle ?? liftHex(fur, 0.45);
  const eyeCol = style.eyes ?? '#1d6f8a';
  const mouthPath =
    style.mood === 'smirk'
      ? 'M58,52 Q66,54 71,49'
      : style.mood === 'fierce'
      ? 'M58,52 L64,50 L70,52'
      : style.mood === 'stern'
      ? 'M58,52 L70,52'
      : style.mood === 'hype'
      ? 'M57,50 Q64,57 71,50'
      : 'M58,51 Q64,55 70,51';
  const brow =
    style.mood === 'fierce' || style.mood === 'stern'
      ? `<path d="M49,35 L58,38 M79,35 L70,38" stroke="${INK}" stroke-width="2" stroke-linecap="round"/>`
      : '';

  const hairTuft = style.hair
    ? `<path d="M47,30 Q54,18 64,26 Q70,19 79,30 Q68,26 64,31 Q56,26 47,30 Z" fill="${style.hair}" stroke="${INK}" stroke-width="1.8"/>`
    : `<path d="M56,28 Q61,20 65,27 Q70,22 73,29" fill="none" stroke="${shadeHex(fur, 0.72)}" stroke-width="2" stroke-linecap="round"/>`;

  const snout = isBack
    ? ''
    : isSide
    ? `<g><ellipse cx="44" cy="49" rx="10" ry="7" fill="${muzzle}" stroke="${INK}" stroke-width="1.9"/><ellipse cx="36" cy="47" rx="3" ry="2.2" fill="${INK}"/></g>`
    : `<g>
        <ellipse cx="64" cy="50.5" rx="11.5" ry="7.2" fill="${muzzle}" stroke="${INK}" stroke-width="1.8"/>
        <ellipse cx="64" cy="47.2" rx="3.5" ry="2.2" fill="${INK}"/>
        <g id="part-mouth"><path d="${mouthPath}" fill="none" stroke="${INK}" stroke-width="1.9" stroke-linecap="round"/></g>
      </g>`;

  const eyes = isBack
    ? ''
    : isSide
    ? `<g id="part-eyes"><ellipse cx="50" cy="42" rx="3.6" ry="4.2" fill="#fbf7ec" stroke="${INK}" stroke-width="1.7"/><ellipse cx="49" cy="42.5" rx="2.1" ry="2.6" fill="${eyeCol}"/><circle cx="48.5" cy="42.5" r="1.2" fill="${INK}"/><circle cx="48" cy="40.8" r="1" fill="#fff"/></g>`
    : `<g id="part-eyes">
        ${brow}
        <ellipse cx="54" cy="42" rx="3.8" ry="4.4" fill="#fbf7ec" stroke="${INK}" stroke-width="1.7"/>
        <ellipse cx="54" cy="42.5" rx="2.2" ry="2.8" fill="${eyeCol}"/>
        <circle cx="54" cy="42.5" r="1.3" fill="${INK}"/>
        <circle cx="52.9" cy="40.8" r="1.1" fill="#fff"/>
        <ellipse cx="74" cy="42" rx="3.8" ry="4.4" fill="#fbf7ec" stroke="${INK}" stroke-width="1.7"/>
        <ellipse cx="74" cy="42.5" rx="2.2" ry="2.8" fill="${eyeCol}"/>
        <circle cx="74" cy="42.5" r="1.3" fill="${INK}"/>
        <circle cx="72.9" cy="40.8" r="1.1" fill="#fff"/>
      </g>`;

  return `<g id="part-head">
    <g id="part-ears">${drawEars(style)}</g>
    <ellipse cx="64" cy="44" rx="20.5" ry="18" fill="${fur}" stroke="${INK}" stroke-width="2.4"/>
    <path d="M47,38 C52,27 76,27 81,38 C73,32 55,32 47,38 Z" fill="${hi}" opacity="0.5"/>
    ${!isBack && !isSide ? `<path d="M42,46 L48,49 L44,52 M86,46 L80,49 L84,52" fill="${fur}" stroke="${INK}" stroke-width="1.8" stroke-linejoin="round"/>` : ''}
    ${hairTuft}
    ${snout}
    ${eyes}
    ${drawGlasses(style, isBack, isSide)}
    ${drawHeadgear(style, isBack)}
  </g>`;
}

export function generateActorQwenSvg(actorId: string): string {
  const style = ACTOR_STYLES[actorId] ?? ACTOR_STYLES.npc_citizen_m1;

  if (style.prop === 'crt') {
    const crtBody = (dir: 'front' | 'back' | 'left' | 'right') => `<g class="angle-view angle-${dir}">
      <g class="skin-layer">
        <rect x="24" y="22" width="80" height="64" rx="12" fill="#232826" stroke="#d49a2a" stroke-width="4"/>
        <rect x="33" y="31" width="62" height="46" rx="8" fill="#1d6f8a"/>
        ${dir === 'back' ? `<circle cx="64" cy="54" r="11" fill="#232826"/>` : `<ellipse cx="64" cy="52" rx="18" ry="12" fill="#c94a29"/><rect x="61" y="42" width="6" height="20" fill="#fbf7ec"/><path d="M44,68 L54,72 L64,66 L74,72 L84,68" fill="none" stroke="#fbf7ec" stroke-width="2.4" stroke-linecap="round"/>`}
        <rect x="52" y="88" width="24" height="19" rx="4" fill="#374151" stroke="${INK}" stroke-width="2.5"/>
        <rect x="40" y="104" width="48" height="6" rx="3" fill="#232826"/>
      </g>
      ${renderWireframeSkeleton('Anthro', dir)}
    </g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" data-qwen-svg="1.0" data-actor-id="${actorId}" data-angle="front" data-wireframe="false" data-state="idle">
      <defs><style>${SHARED_ARTICULATED_STYLES}</style></defs>
      <g class="rig-root">
        <ellipse cx="64" cy="113" rx="25" ry="5" fill="#1d211f" opacity="0.35"/>
        ${crtBody('front')}${crtBody('back')}${crtBody('left')}${crtBody('right')}
      </g>
    </svg>`;
  }

  const pants = style.pants ?? '#374151';
  const boots = style.boots ?? '#5c4033';
  const armW = style.build === 'broad' ? 12 : style.build === 'slim' ? 8.5 : 10;

  const mkView = (dir: 'front' | 'back' | 'left' | 'right') => {
    const isBack = dir === 'back';
    const isSide = dir === 'left' || dir === 'right';
    const flip = dir === 'right' ? 'transform="translate(128 0) scale(-1 1)"' : '';
    return `<g class="angle-view angle-${dir}" ${flip}>
      <g class="skin-layer">
        ${drawTail(style)}
        <g class="limb-leg-l">
          <rect x="48" y="92" width="12" height="17" rx="4.5" fill="${pants}" stroke="${INK}" stroke-width="2.1"/>
          <ellipse cx="53" cy="110" rx="8" ry="4.5" fill="${boots}" stroke="${INK}" stroke-width="1.9"/>
        </g>
        <g class="limb-leg-r">
          <rect x="68" y="92" width="12" height="17" rx="4.5" fill="${shadeHex(pants, 0.8)}" stroke="${INK}" stroke-width="2.1"/>
          <ellipse cx="75" cy="110" rx="8" ry="4.5" fill="${boots}" stroke="${INK}" stroke-width="1.9"/>
        </g>
        <g class="rig-torso">
          ${drawTorso(style, isBack)}
          <g class="limb-arm-l">
            <rect x="${style.build === 'broad' ? 28 : 33}" y="63" width="${armW}" height="21" rx="4.5" fill="${style.outfit}" stroke="${INK}" stroke-width="2.1"/>
            <circle cx="${style.build === 'broad' ? 34 : 38}" cy="86" r="4.8" fill="${style.fur}" stroke="${INK}" stroke-width="1.9"/>
          </g>
          <g class="limb-arm-r">
            <rect x="${style.build === 'broad' ? 88 : 85}" y="63" width="${armW}" height="21" rx="4.5" fill="${shadeHex(style.outfit, 0.86)}" stroke="${INK}" stroke-width="2.1"/>
            <circle cx="${style.build === 'broad' ? 94 : 90}" cy="86" r="4.8" fill="${style.fur}" stroke="${INK}" stroke-width="1.9"/>
          </g>
          ${drawProp(style)}
          ${drawFace(style, isBack, isSide)}
        </g>
      </g>
      ${renderWireframeSkeleton('Anthro', dir)}
    </g>`;
  };

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" data-qwen-svg="1.0" data-actor-id="${actorId}" data-angle="front" data-wireframe="false" data-state="idle">
    <defs><style>${SHARED_ARTICULATED_STYLES}</style></defs>
    <g class="rig-root">
      <ellipse cx="64" cy="114" rx="26" ry="5.5" fill="${INK}" opacity="0.32"/>
      ${mkView('front')}${mkView('back')}${mkView('left')}${mkView('right')}
    </g>
  </svg>`;
}

/**
 * Generates a true framed character bust portrait (zero recycled wild species stand-ins!).
 */
export function generateActorBustPortraitSvg(
  id: string,
  label: string,
  fallbackSpriteId: string,
  primaryBg: string,
  accent: string
): string {
  const style = ACTOR_STYLES[id] ?? ACTOR_STYLES[fallbackSpriteId] ?? ACTOR_STYLES.npc_citizen_m1;
  const bgTop = liftHex(primaryBg, 0.58);
  const bgBot = liftHex(primaryBg, 0.25);

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" data-qwen-svg="1.0" data-portrait-id="${id}" data-angle="front" data-wireframe="false" data-state="idle">
  <defs>
    <linearGradient id="pbg-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="${bgTop}"/>
      <stop offset="100%" stop-color="${bgBot}"/>
    </linearGradient>
    <radialGradient id="pspot-${id}" cx="0.5" cy="0.35" r="0.65">
      <stop offset="0%" stop-color="#fbf7ec" stop-opacity="0.55"/>
      <stop offset="100%" stop-color="${primaryBg}" stop-opacity="0"/>
    </radialGradient>
    <style>${SHARED_ARTICULATED_STYLES}</style>
  </defs>
  <g class="rig-root">
    <rect width="128" height="128" rx="14" fill="url(#pbg-${id})" stroke="${accent}" stroke-width="4"/>
    <circle cx="64" cy="52" r="56" fill="url(#pspot-${id})"/>
    <g class="skin-layer" transform="translate(64 68) scale(1.28) translate(-64 -58)">
      ${drawTorso(style, false)}
      ${drawFace(style, false, false)}
    </g>
    <rect x="4" y="102" width="120" height="22" rx="6" fill="#232826" opacity="0.92"/>
    <text x="64" y="117" text-anchor="middle" font-family="monospace" font-weight="900" font-size="8.2" fill="#fbf7ec">${label.toUpperCase().slice(0, 18)}</text>
  </g>
</svg>`;
}
