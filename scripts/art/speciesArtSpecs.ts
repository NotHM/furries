import type { SpeciesDef } from '../../src/types/core';

export type SilhouetteId =
  | 'plant_quad'
  | 'flame_biped'
  | 'shell_brawler'
  | 'grub_worm'
  | 'silk_cocoon'
  | 'luna_moth'
  | 'songbird'
  | 'raptor_hawk'
  | 'alley_rat'
  | 'volt_corgi'
  | 'cobra_coil'
  | 'pangolin_hare'
  | 'fog_wisp'
  | 'rock_wyrm'
  | 'multi_trio'
  | 'pincer_crab'
  | 'floating_cyber'
  | 'volt_orb'
  | 'round_crooner'
  | 'belly_bear'
  | 'sea_serpent'
  | 'mimic_blob'
  | 'psi_levitate'
  | 'brawler_quad'
  | 'skull_jackal'
  | 'fossil_ancient'
  | 'legendary_apex';

export type EyeMood = 'bright' | 'fierce' | 'sleepy' | 'derpy' | 'visor' | 'mystic';

export interface SpeciesArtSpec {
  silhouette: SilhouetteId;
  eyeMood: EyeMood;
  props: string[];
  scaleMod: number; // 0.85 .. 1.1
  hasWings?: boolean;
  isLegendaryStyle?: boolean;
}

const SILHOUETTE_OVERRIDES: Record<number, Partial<SpeciesArtSpec>> = {
  // Starters: Iconic distinct silhouettes
  1: { silhouette: 'plant_quad', eyeMood: 'bright', props: ['redwood_bulb'] },
  2: { silhouette: 'plant_quad', eyeMood: 'bright', props: ['redwood_bud', 'fern_leaves'], scaleMod: 1.02 },
  3: { silhouette: 'plant_quad', eyeMood: 'fierce', props: ['redwood_bloom', 'fern_leaves'], scaleMod: 1.08 },
  4: { silhouette: 'flame_biped', eyeMood: 'bright', props: ['flame_tail'] },
  5: { silhouette: 'flame_biped', eyeMood: 'fierce', props: ['flame_tail', 'cheek_tuft'], scaleMod: 1.02 },
  6: { silhouette: 'flame_biped', eyeMood: 'fierce', props: ['flame_tail', 'dragon_wings', 'horn_crest'], hasWings: true, scaleMod: 1.08 },
  7: { silhouette: 'shell_brawler', eyeMood: 'bright', props: ['abalone_shell'] },
  8: { silhouette: 'shell_brawler', eyeMood: 'fierce', props: ['abalone_shell', 'ear_fins'], scaleMod: 1.02 },
  9: { silhouette: 'shell_brawler', eyeMood: 'fierce', props: ['abalone_shell', 'hydro_spouts'], scaleMod: 1.08 },

  // Early route bugs & birds
  10: { silhouette: 'grub_worm', eyeMood: 'bright', props: ['antenna_heart'] },
  11: { silhouette: 'silk_cocoon', eyeMood: 'sleepy', props: ['silk_hang'] },
  12: { silhouette: 'luna_moth', eyeMood: 'bright', props: ['moth_wings'], hasWings: true },
  13: { silhouette: 'grub_worm', eyeMood: 'fierce', props: ['stinger_horn'] },
  14: { silhouette: 'silk_cocoon', eyeMood: 'fierce', props: ['amber_shell'] },
  15: { silhouette: 'luna_moth', eyeMood: 'fierce', props: ['twin_lances', 'wasp_wings'], hasWings: true },
  16: { silhouette: 'songbird', eyeMood: 'bright', props: ['head_tuft'] },
  17: { silhouette: 'raptor_hawk', eyeMood: 'fierce', props: ['crest_plume'], hasWings: true },
  18: { silhouette: 'raptor_hawk', eyeMood: 'fierce', props: ['royal_plume', 'wind_ribbon'], hasWings: true, scaleMod: 1.08 },
  19: { silhouette: 'alley_rat', eyeMood: 'bright', props: ['big_incisors'] },
  20: { silhouette: 'alley_rat', eyeMood: 'fierce', props: ['big_incisors', 'whiskers'], scaleMod: 1.04 },
  21: { silhouette: 'songbird', eyeMood: 'fierce', props: ['corvid_crest'] },
  22: { silhouette: 'raptor_hawk', eyeMood: 'fierce', props: ['razor_crest'], hasWings: true },

  // Coiled cobra-ferret, electric corgi mascot, armored dune hare
  23: { silhouette: 'cobra_coil', eyeMood: 'fierce', props: ['rattle_tail'] },
  24: { silhouette: 'cobra_coil', eyeMood: 'fierce', props: ['cobra_hood'], scaleMod: 1.06 },
  25: { silhouette: 'volt_corgi', eyeMood: 'bright', props: ['cheek_sparks', 'bolt_tail'] },
  26: { silhouette: 'volt_corgi', eyeMood: 'fierce', props: ['cheek_sparks', 'long_bolt_tail'], scaleMod: 1.05 },
  27: { silhouette: 'pangolin_hare', eyeMood: 'bright', props: ['plate_armor'] },
  28: { silhouette: 'pangolin_hare', eyeMood: 'fierce', props: ['plate_armor', 'back_spikes'], scaleMod: 1.05 },

  // Fairy/singing round silhouettes
  35: { silhouette: 'round_crooner', eyeMood: 'bright', props: ['moon_curl', 'tiny_wings'] },
  36: { silhouette: 'round_crooner', eyeMood: 'mystic', props: ['star_halo', 'tiny_wings'], scaleMod: 1.05 },
  39: { silhouette: 'round_crooner', eyeMood: 'bright', props: ['mic_prop', 'tuft_curl'] },
  40: { silhouette: 'round_crooner', eyeMood: 'bright', props: ['diva_bow', 'rabbit_ears'], scaleMod: 1.06 },
  41: { silhouette: 'luna_moth', eyeMood: 'fierce', props: ['bat_wings'], hasWings: true },
  42: { silhouette: 'luna_moth', eyeMood: 'fierce', props: ['bat_wings', 'fangs'], hasWings: true },

  // Fungal bears, moths, moles
  46: { silhouette: 'pincer_crab', eyeMood: 'derpy', props: ['mushroom_caps'] },
  47: { silhouette: 'belly_bear', eyeMood: 'mystic', props: ['big_mushroom_cap'] },
  48: { silhouette: 'round_crooner', eyeMood: 'bright', props: ['compound_eyes', 'antennae'] },
  49: { silhouette: 'luna_moth', eyeMood: 'mystic', props: ['neon_moth_wings'], hasWings: true },
  50: { silhouette: 'multi_trio', eyeMood: 'bright', props: ['dirt_mound', 'solo_mole'] },
  51: { silhouette: 'multi_trio', eyeMood: 'fierce', props: ['dirt_mound', 'triple_heads'] },

  // Duck, fighting, dogs
  54: { silhouette: 'round_crooner', eyeMood: 'derpy', props: ['duck_bill', 'psi_swirl'] },
  55: { silhouette: 'shell_brawler', eyeMood: 'fierce', props: ['forehead_gem'] },
  56: { silhouette: 'brawler_quad', eyeMood: 'fierce', props: ['angry_vein'] },
  57: { silhouette: 'brawler_quad', eyeMood: 'fierce', props: ['wrist_wraps'], scaleMod: 1.05 },
  63: { silhouette: 'psi_levitate', eyeMood: 'sleepy', props: ['psi_aura'] },
  64: { silhouette: 'psi_levitate', eyeMood: 'mystic', props: ['single_spoon', 'psi_aura'] },
  65: { silhouette: 'psi_levitate', eyeMood: 'mystic', props: ['twin_spoons', 'psi_aura'], scaleMod: 1.06 },
  66: { silhouette: 'brawler_quad', eyeMood: 'fierce', props: ['head_ridges'] },
  67: { silhouette: 'brawler_quad', eyeMood: 'fierce', props: ['champ_belt'], scaleMod: 1.04 },
  68: { silhouette: 'brawler_quad', eyeMood: 'fierce', props: ['four_arms', 'champ_belt'], scaleMod: 1.08 },

  // Boulder/wyrm, cyber, samurai duck, multi-head birds
  74: { silhouette: 'rock_wyrm', eyeMood: 'fierce', props: ['floating_fists'] },
  75: { silhouette: 'rock_wyrm', eyeMood: 'fierce', props: ['boulder_body'] },
  76: { silhouette: 'rock_wyrm', eyeMood: 'fierce', props: ['armor_plates'], scaleMod: 1.06 },
  81: { silhouette: 'floating_cyber', eyeMood: 'visor', props: ['orbit_magnets'] },
  82: { silhouette: 'floating_cyber', eyeMood: 'visor', props: ['tri_cores', 'orbit_magnets'] },
  83: { silhouette: 'songbird', eyeMood: 'fierce', props: ['leek_katana'] },
  84: { silhouette: 'multi_trio', eyeMood: 'bright', props: ['twin_bird_heads'] },
  85: { silhouette: 'multi_trio', eyeMood: 'fierce', props: ['triple_bird_heads'] },
  88: { silhouette: 'mimic_blob', eyeMood: 'derpy', props: ['ooze_drips'] },
  89: { silhouette: 'mimic_blob', eyeMood: 'fierce', props: ['ooze_drips', 'toxic_bubbles'], scaleMod: 1.06 },
  90: { silhouette: 'pincer_crab', eyeMood: 'derpy', props: ['clam_shell'] },
  91: { silhouette: 'pincer_crab', eyeMood: 'fierce', props: ['spiked_shell'], scaleMod: 1.05 },

  // Ghosts!
  92: { silhouette: 'fog_wisp', eyeMood: 'fierce', props: ['fog_halo'] },
  93: { silhouette: 'fog_wisp', eyeMood: 'fierce', props: ['floating_claws'] },
  94: { silhouette: 'fog_wisp', eyeMood: 'fierce', props: ['grin_teeth', 'shadow_spikes'], scaleMod: 1.06 },
  95: { silhouette: 'rock_wyrm', eyeMood: 'fierce', props: ['serpent_boulders'], scaleMod: 1.08 },
  98: { silhouette: 'pincer_crab', eyeMood: 'bright', props: ['big_claw'] },
  99: { silhouette: 'pincer_crab', eyeMood: 'fierce', props: ['giant_claw', 'crown_spikes'], scaleMod: 1.06 },
  100: { silhouette: 'volt_orb', eyeMood: 'fierce', props: ['spark_ring'] },
  101: { silhouette: 'volt_orb', eyeMood: 'fierce', props: ['spark_ring', 'smirk_brow'], scaleMod: 1.04 },
  102: { silhouette: 'multi_trio', eyeMood: 'bright', props: ['acorn_cluster'] },
  103: { silhouette: 'plant_quad', eyeMood: 'derpy', props: ['palm_fronds', 'triple_nuts'], scaleMod: 1.08 },

  // Skull jackal, dojo fighters, giant round bear
  104: { silhouette: 'skull_jackal', eyeMood: 'bright', props: ['bone_club'] },
  105: { silhouette: 'skull_jackal', eyeMood: 'fierce', props: ['bone_club', 'spectral_aura'], scaleMod: 1.04 },
  106: { silhouette: 'brawler_quad', eyeMood: 'fierce', props: ['spring_legs'] },
  107: { silhouette: 'brawler_quad', eyeMood: 'fierce', props: ['boxing_gloves'] },
  109: { silhouette: 'fog_wisp', eyeMood: 'derpy', props: ['vapor_puffs'] },
  110: { silhouette: 'multi_trio', eyeMood: 'derpy', props: ['twin_vapor'] },
  113: { silhouette: 'round_crooner', eyeMood: 'bright', props: ['nurse_cap', 'egg_pouch'] },
  114: { silhouette: 'mimic_blob', eyeMood: 'bright', props: ['kelp_vines'] },

  // Marine, Koi, Sea-Serpent, Mimic Blob, Cyber Porygon, Fossils, Legendaries
  120: { silhouette: 'floating_cyber', eyeMood: 'mystic', props: ['star_points', 'gem_core'] },
  121: { silhouette: 'floating_cyber', eyeMood: 'mystic', props: ['double_star', 'gem_core'] },
  123: { silhouette: 'luna_moth', eyeMood: 'fierce', props: ['scythe_blades'], hasWings: true },
  129: { silhouette: 'sea_serpent', eyeMood: 'derpy', props: ['whiskers', 'koi_crown'] },
  130: { silhouette: 'sea_serpent', eyeMood: 'fierce', props: ['crest_fin', 'whiskers'], scaleMod: 1.1 },
  131: { silhouette: 'sea_serpent', eyeMood: 'bright', props: ['abalone_shell', 'horn_nub'] },
  132: { silhouette: 'mimic_blob', eyeMood: 'derpy', props: ['jelly_shine'] },
  137: { silhouette: 'floating_cyber', eyeMood: 'visor', props: ['voxel_facets'] },
  138: { silhouette: 'fossil_ancient', eyeMood: 'bright', props: ['spiral_shell'] },
  139: { silhouette: 'fossil_ancient', eyeMood: 'fierce', props: ['spiked_spiral'] },
  140: { silhouette: 'fossil_ancient', eyeMood: 'fierce', props: ['shell_dome'] },
  141: { silhouette: 'fossil_ancient', eyeMood: 'fierce', props: ['scythe_blades'] },
  142: { silhouette: 'fossil_ancient', eyeMood: 'fierce', props: ['bat_wings'], hasWings: true, scaleMod: 1.06 },
  143: { silhouette: 'belly_bear', eyeMood: 'sleepy', props: ['zzz_puff'], scaleMod: 1.1 },

  // 5 Iconic Legendaries
  144: { silhouette: 'legendary_apex', eyeMood: 'mystic', props: ['ice_wings', 'ice_crest'], hasWings: true, isLegendaryStyle: true, scaleMod: 1.08 },
  145: { silhouette: 'legendary_apex', eyeMood: 'fierce', props: ['volt_wings', 'spike_crest'], hasWings: true, isLegendaryStyle: true, scaleMod: 1.08 },
  146: { silhouette: 'legendary_apex', eyeMood: 'fierce', props: ['fire_wings', 'flame_crest'], hasWings: true, isLegendaryStyle: true, scaleMod: 1.08 },
  147: { silhouette: 'sea_serpent', eyeMood: 'bright', props: ['wing_ears', 'pearl_orb'] },
  148: { silhouette: 'sea_serpent', eyeMood: 'mystic', props: ['wing_ears', 'pearl_orb', 'neck_orb'] },
  149: { silhouette: 'flame_biped', eyeMood: 'bright', props: ['dragon_wings', 'antennae'], hasWings: true, scaleMod: 1.08 },
  150: { silhouette: 'legendary_apex', eyeMood: 'fierce', props: ['psi_tail', 'armored_brow'], isLegendaryStyle: true, scaleMod: 1.1 },
  151: { silhouette: 'psi_levitate', eyeMood: 'mystic', props: ['long_ribbon_tail', 'cosmic_aura'], isLegendaryStyle: true, scaleMod: 0.96 },
};

export function getSpeciesArtSpec(sp: SpeciesDef): SpeciesArtSpec {
  const override = SILHOUETTE_OVERRIDES[sp.id];
  const arch = sp.svgGenome.visualArchetype;
  const n = sp.name.toLowerCase();

  let silhouette: SilhouetteId = 'flame_biped';
  if (override?.silhouette) {
    silhouette = override.silhouette;
  } else if (arch === 'protogen') {
    silhouette = 'floating_cyber';
  } else if (arch === 'bird') {
    silhouette = sp.baseStats.atk >= 65 ? 'raptor_hawk' : 'songbird';
  } else if (arch === 'insect') {
    silhouette = n.includes('cocoon') || n.includes('hive') ? 'silk_cocoon' : n.includes('moth') || n.includes('vesp') || n.includes('scythe') ? 'luna_moth' : 'grub_worm';
  } else if (arch === 'serpent') {
    silhouette = 'cobra_coil';
  } else if (arch === 'dragon') {
    silhouette = sp.isLegendary ? 'legendary_apex' : 'flame_biped';
  } else if (arch === 'bear' || arch === 'primate') {
    silhouette = sp.types.includes('Brawn') ? 'brawler_quad' : 'belly_bear';
  } else if (arch === 'rabbit') {
    silhouette = sp.types.includes('Terra') ? 'pangolin_hare' : 'round_crooner';
  } else if (arch === 'shark' || arch === 'marine') {
    silhouette = sp.types.includes('Tide') && sp.baseStats.def >= 85 ? 'shell_brawler' : 'sea_serpent';
  } else if (arch === 'fox' || arch === 'cat' || arch === 'bigcat') {
    silhouette = sp.types.includes('Mind') ? 'psi_levitate' : sp.types.includes('Shade') ? 'fog_wisp' : 'volt_corgi';
  } else if (arch === 'dog' || arch === 'wolf') {
    silhouette = sp.types.includes('Volt') ? 'volt_corgi' : 'flame_biped';
  } else if (arch === 'ungulate') {
    silhouette = 'plant_quad';
  } else if (arch === 'mustelid') {
    silhouette = sp.types.includes('Crag') ? 'rock_wyrm' : 'alley_rat';
  }

  return {
    silhouette,
    eyeMood: override?.eyeMood ?? (arch === 'protogen' ? 'visor' : sp.isLegendary ? 'mystic' : 'bright'),
    props: override?.props ?? [],
    scaleMod: override?.scaleMod ?? 1.0,
    hasWings: override?.hasWings ?? (sp.types.includes('Gale') || arch === 'bird' || arch === 'insect'),
    isLegendaryStyle: override?.isLegendaryStyle ?? Boolean(sp.isLegendary),
  };
}
