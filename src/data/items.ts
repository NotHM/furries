import type { ItemDef } from '../types/core';

// 50 single-use TM move mappings (mapped cleanly to MOVES_DB IDs)
export const TM_MOVE_IDS: string[] = [
  'scratch_paw', 'quick_dash', 'swords_stance', 'body_slam', 'take_down',
  'double_edge', 'hyper_howl', 'sonic_bark', 'swift_stars', 'tri_pulse',
  'ember_spark', 'flamethrower', 'fire_blast', 'will_o_flare', 'water_jet',
  'bubble_burst', 'hydro_cannon', 'scald_spray', 'razor_leaf', 'mega_drain',
  'giga_bloom', 'solar_beam', 'sleep_spore', 'spark_jolt', 'thunder_wave',
  'thunderbolt', 'megavolt', 'discharge_arc', 'ice_shard', 'ice_beam',
  'blizzard_howl', 'karate_chop', 'brick_claw', 'aura_blast', 'toxic_spore',
  'sludge_wave', 'dig_burrow', 'bulldoze', 'earthquake', 'earth_power',
  'air_cutter', 'hurricane', 'psybeam', 'psychic', 'calm_focus',
  'x_scissor', 'bug_buzz', 'rock_slide', 'stone_edge', 'shadow_ball',
];

const CONSUMABLES_AND_CAPTURE: Omit<ItemDef, 'index'>[] = [
  // 6 Zero-Ball SF Recruitment Perks (NO trapping orbs, NO collars!)
  {
    id: 'capture_pod',
    name: 'Squad Invite Flyer',
    category: 'CAPTURE',
    price: 200,
    captureMultiplier: 1.0,
    vibeBoost: 35,
    description: 'Hand-drawn SF punk zine ("Join My Pack, Zero Orbs, Free Wi-Fi!"). +35% Vibe.',
  },
  {
    id: 'great_pod',
    name: 'Artisanal Treat Box',
    category: 'CAPTURE',
    price: 600,
    captureMultiplier: 1.5,
    vibeBoost: 55,
    vibeFavoriteArchetypes: ['FOODIE', 'COZY_SOFTIE'],
    description: 'Ferry Building bento: salmon jerky, kelp chips & mini muffins. +55% Vibe (+75% Foodies/Softies).',
  },
  {
    id: 'ultra_pod',
    name: 'VIP Con Lanyard',
    category: 'CAPTURE',
    price: 1200,
    captureMultiplier: 2.0,
    vibeBoost: 75,
    vibeFavoriteArchetypes: ['DRAMA_QUEEN', 'TECH_GREMLIN'],
    description: 'Holographic SF Fur-Con skip-the-line pass. +75% Vibe (+95% Drama/Tech).',
  },
  {
    id: 'master_pod',
    name: 'Rent-Controlled SF Lease',
    category: 'CAPTURE',
    price: 0,
    captureMultiplier: 255,
    vibeBoost: 100,
    instantRecruit: true,
    description: 'Mythical $800/mo 2BR in Pac Heights with in-unit laundry. Instant 100% Vibe even on Legends!',
  },
  {
    id: 'safari_pod',
    name: 'Trail Mix & Boop Pass',
    category: 'CAPTURE',
    price: 300,
    captureMultiplier: 1.6,
    vibeBoost: 50,
    vibeFavoriteArchetypes: ['SCRAPPY_BRAWLER', 'FOODIE'],
    description: 'Coyote Creek trail fuel for tough sparring pals. +50% Vibe (+70% Brawlers/Foodies).',
  },
  {
    id: 'primal_net',
    name: 'Kelp-Silk Bandana',
    category: 'CAPTURE',
    price: 900,
    captureMultiplier: 2.2,
    vibeBoost: 65,
    vibeFavoriteArchetypes: ['COZY_SOFTIE', 'DRAMA_QUEEN'],
    description: 'Aesthetic Pacific kelp scarf for maximum Bay clout. +65% Vibe (+90% Softies/Drama).',
  },

  // 7 HP Healing Consumables (100% SF Bay Area parody staples)
  { id: 'potion', name: 'Blue Bottle Cold Brew', category: 'CONSUMABLE', price: 300, healHp: 25, description: 'Overpriced Hayes Valley iced coffee restoring 25 HP.' },
  { id: 'super_potion', name: 'Double-Shot Matcha', category: 'CONSUMABLE', price: 700, healHp: 60, description: 'Whisked twice with oat milk. Restores 60 HP.' },
  { id: 'hyper_potion', name: 'Quad-Espresso Fog Lifter', category: 'CONSUMABLE', price: 1200, healHp: 150, description: 'Four shots straight. Restores 150 HP and vibrates paws.' },
  { id: 'max_potion', name: 'Tartine Sourdough Feast', category: 'CONSUMABLE', price: 2500, healHp: 9999, description: 'You waited 90 minutes in line. Fully restores HP!' },
  { id: 'full_restore', name: 'Big Sur Wellness Retreat', category: 'CONSUMABLE', price: 3000, healHp: 9999, curesStatus: 'ALL', description: 'Ocean air & cedar sauna. Restores full HP and cures all statuses.' },
  { id: 'mission_burrito', name: 'Mission Burrito', category: 'CONSUMABLE', price: 450, healHp: 55, vibeBoost: 40, vibeFavoriteArchetypes: ['FOODIE', 'SCRAPPY_BRAWLER'], description: 'Foil-wrapped SF staple: 55 HP or share for +40% Vibe (+60% Foodies!).' },
  { id: 'boba_elixir', name: 'Castro Oat Matcha', category: 'CONSUMABLE', price: 650, healHp: 85, vibeBoost: 45, vibeFavoriteArchetypes: ['TECH_GREMLIN', 'DRAMA_QUEEN'], description: 'Iced matcha boba: 85 HP or share for +45% Vibe (+65% Tech/Drama!).' },

  // 7 Status Cures (SF comedy edition)
  { id: 'antidote', name: 'Activated Charcoal Shot', category: 'CONSUMABLE', price: 150, curesStatus: 'PSN', description: 'Tastes like chalkboard, cures Poison instantly.' },
  { id: 'burn_salve', name: 'Aloe & Fog Balm', category: 'CONSUMABLE', price: 250, curesStatus: 'BRN', description: 'Chilled Marin mist salve that heals a Burn.' },
  { id: 'thaw_spray', name: 'Mission Tamale Heatpack', category: 'CONSUMABLE', price: 250, curesStatus: 'FRZ', description: 'Steaming corn-husk wrap that defrosts any Frozen Pal.' },
  { id: 'wake_chime', name: 'BART Brakes Audio', category: 'CONSUMABLE', price: 250, curesStatus: 'SLP', description: 'Screeching tunnel replay. Wakes a Sleeping Pal in 0.2s.' },
  { id: 'ground_strap', name: 'ESD Tech Wristband', category: 'CONSUMABLE', price: 250, curesStatus: 'PAR', description: 'Grouchy IT essential that discharges Paralysis.' },
  { id: 'full_cure', name: 'Whole-Bay Electrolyte IV', category: 'CONSUMABLE', price: 600, curesStatus: 'ALL', description: 'Suspiciously glowing wellness bag. Cures any status.' },
  { id: 'sourdough_loaf', name: 'Wharf Sourdough', category: 'CONSUMABLE', price: 500, healHp: 40, curesStatus: 'ALL', vibeBoost: 38, vibeFavoriteArchetypes: ['FOODIE', 'COZY_SOFTIE'], description: 'Warm SF loaf: 40 HP & cures statuses, or share for +38% Vibe!' },

  // 2 Revives
  { id: 'revive_kit', name: 'Nap-Mat Revival Kit', category: 'CONSUMABLE', price: 1500, revive: true, healHp: 50, description: 'Cozy emergency pillow. Revives a fainted Pal to half HP.' },
  { id: 'max_revive', name: 'Full-Night Sleep Pass', category: 'CONSUMABLE', price: 4000, revive: true, healHp: 9999, description: 'Eight uninterrupted hours. Revives a fainted Pal to full HP.' },

  // 3 Repels
  { id: 'repel_spray', name: 'Tech-Bro Axe Spray', category: 'CONSUMABLE', price: 350, repelSteps: 100, description: 'Wild Furries cross the street to avoid you for 100 steps.' },
  { id: 'super_repel', name: 'Crypto Pitch Deck', category: 'CONSUMABLE', price: 500, repelSteps: 200, description: 'Mentioning "Web3 synergy" clears tall grass for 200 steps.' },
  { id: 'max_repel', name: 'Uninvited Podcast Mic', category: 'CONSUMABLE', price: 700, repelSteps: 300, description: 'Every wild Furry flees in terror for 300 steps.' },

  // 6 Battle Stat Boosters & Dungeon Escape
  { id: 'x_claw', name: 'Claw Protein Shake', category: 'CONSUMABLE', price: 500, statBoost: 'atk', description: 'Raises Attack stage +2 in active battle.' },
  { id: 'x_hide', name: 'Thick Denim Vest', category: 'CONSUMABLE', price: 550, statBoost: 'def', description: 'Raises Defense stage +2 in active battle.' },
  { id: 'x_mind', name: 'Lion’s Mane Gummy', category: 'CONSUMABLE', price: 550, statBoost: 'spAtk', description: 'Raises Sp.Atk stage +2 in active battle.' },
  { id: 'x_ward', name: 'Noise-Canceling Pods', category: 'CONSUMABLE', price: 550, statBoost: 'spDef', description: 'Raises Sp.Def stage +2 in active battle.' },
  { id: 'x_dash', name: 'Zoomies Energy Shot', category: 'CONSUMABLE', price: 500, statBoost: 'spd', description: 'Raises Speed stage +2 in active battle.' },
  { id: 'escape_rope', name: 'Waymo Emergency Pickup', category: 'CONSUMABLE', price: 550, description: 'Autonomous SUV extracts your squad out of any Bay dungeon.' },

  // 5 Evolution Catalysts + 2 PP/Level items (= 38 total consumables/perks)
  { id: 'ember_shard', name: 'Ember Catalyst', category: 'CONSUMABLE', price: 2100, evolutionStone: true, description: 'Evolves certain Ember-aligned Furries.' },
  { id: 'tide_shard', name: 'Tide Catalyst', category: 'CONSUMABLE', price: 2100, evolutionStone: true, description: 'Evolves certain Tide-aligned Furries.' },
  { id: 'volt_shard', name: 'Volt Catalyst', category: 'CONSUMABLE', price: 2100, evolutionStone: true, description: 'Evolves certain Volt-aligned Furries.' },
  { id: 'flora_shard', name: 'Flora Catalyst', category: 'CONSUMABLE', price: 2100, evolutionStone: true, description: 'Evolves certain Flora-aligned Furries.' },
  { id: 'lunar_shard', name: 'Lunar Catalyst', category: 'CONSUMABLE', price: 2500, evolutionStone: true, description: 'Alien moon crystal evolving rare Furries.' },
  { id: 'pp_ether', name: 'Primal Ether', category: 'CONSUMABLE', price: 1200, ppRestore: 10, description: 'Restores 10 PP to a selected move.' },
  { id: 'rare_treat', name: 'Suspicious Protein Cookie', category: 'CONSUMABLE', price: 4800, rareLevelUp: true, description: 'Definitely lab-tested. Raises a Furry level by +1 immediately!' },
];

const KEY_ITEMS: Omit<ItemDef, 'index'>[] = [
  { id: 'key_furridex', name: 'Furridex 8-Bit', category: 'KEY', price: 0, keyItem: true, description: 'Field guide cataloguing all 151 terraformed SF Bay Furries.' },
  { id: 'key_bay_map', name: 'SF Bay Topo Map', category: 'KEY', price: 0, keyItem: true, description: 'Stylized map of all 11 hubs, 25 routes & 10 dungeons.' },
  { id: 'key_hover_bike', name: 'Clipper Bike', category: 'KEY', price: 0, keyItem: true, description: 'Doubles overworld travel speed on Bay routes.' },
  { id: 'key_old_rod', name: 'Pier 39 Old Rod', category: 'KEY', price: 0, keyItem: true, description: 'Fishes common Tide Furries from shallow Bay waters.' },
  { id: 'key_good_rod', name: 'Marin Good Rod', category: 'KEY', price: 0, keyItem: true, description: 'Fishes mid-tier Furries along Sausalito & Half Moon Bay.' },
  { id: 'key_super_rod', name: 'Farallon Super Rod', category: 'KEY', price: 0, keyItem: true, description: 'Reels in rare deep-bay Furries.' },
  { id: 'key_claw_fossil', name: 'Sutro Claw Fossil', category: 'KEY', price: 0, keyItem: true, description: 'Ancient raptor-furry fossil clonable on Alcatraz Atoll.' },
  { id: 'key_shell_fossil', name: 'Sutro Shell Fossil', category: 'KEY', price: 0, keyItem: true, description: 'Armored marine-furry fossil clonable on Alcatraz Atoll.' },
  { id: 'key_relic_amber', name: 'Muir Amber', category: 'KEY', price: 0, keyItem: true, description: 'Pre-terraform winged DNA trapped in redwood sap.' },
  { id: 'key_spirit_lens', name: 'Coit Spirit Lens', category: 'KEY', price: 0, keyItem: true, description: 'Reveals phased Shade Furries inside Coit Ossuary Spire.' },
  { id: 'key_primal_flute', name: 'Primal Flute', category: 'KEY', price: 0, keyItem: true, description: 'Wakes giant sleeping Furries blocking Highway 1 & Bay Bridge.' },
  { id: 'key_ark_pass', name: 'Terra-Ark Ticket', category: 'KEY', price: 0, keyItem: true, description: 'Boarding pass for the S.S. Jeremiah Terra-Ark at Pier 45.' },
  { id: 'key_vault_key', name: 'X-Team Keycard', category: 'KEY', price: 0, keyItem: true, description: 'Unlocks B4 in the Chinatown X-Team Under-Vault. Smells like cold brew and bad pitches.' },
  { id: 'key_card_key', name: 'Prism Admin Badge', category: 'KEY', price: 0, keyItem: true, description: 'Opens X-Team laser barriers inside Salesforce Prism Tower.' },
  { id: 'key_alcatraz_key', name: 'Cellblock Key', category: 'KEY', price: 0, keyItem: true, description: 'Unlocks the sealed Ember Arena on Alcatraz Atoll.' },
  { id: 'key_ble_coupler', name: 'BLE Mesh Coupler', category: 'KEY', price: 0, keyItem: true, description: 'Enables multi-hop Bluetooth Mesh Chat & P2P Link-Cable trades.' },
  { id: 'key_cable_pass', name: 'Cable Car Pass', category: 'KEY', price: 0, keyItem: true, description: 'Grants shortcut transit across SF hills.' },
  { id: 'key_safari_pass', name: 'Coyote Creek Pass', category: 'KEY', price: 0, keyItem: true, description: 'Admission token for San Jose Safari Preserve.' },
  { id: 'key_primal_chip_1', name: 'Shale Badge', category: 'KEY', price: 0, keyItem: true, description: 'Badge 1 proof: Daly Mesa Climbing Gym.' },
  { id: 'key_primal_chip_2', name: 'Riptide Badge', category: 'KEY', price: 0, keyItem: true, description: 'Badge 2 proof: SF Embarcadero Tide Arena.' },
  { id: 'key_primal_chip_3', name: 'Dynamo Badge', category: 'KEY', price: 0, keyItem: true, description: 'Badge 3 proof: Oakland Merritt Volt Arena.' },
  { id: 'key_primal_chip_4', name: 'Sequoia Badge', category: 'KEY', price: 0, keyItem: true, description: 'Badge 4 proof: Berkeley Canopy Flora Collective.' },
  { id: 'key_primal_chip_5', name: 'Bio-Venom Badge', category: 'KEY', price: 0, keyItem: true, description: 'Badge 5 proof: San Jose Silicon Toxin Arena.' },
  { id: 'key_primal_chip_6', name: 'Psi-Prism Badge', category: 'KEY', price: 0, keyItem: true, description: 'Badge 6 proof: Palo Alto Citadel Mind Arena.' },
  { id: 'key_primal_chip_7', name: 'Cinder Badge', category: 'KEY', price: 0, keyItem: true, description: 'Badge 7 proof: Alcatraz Atoll Sauna Arena.' },
  { id: 'key_primal_chip_8', name: 'Apex Badge', category: 'KEY', price: 0, keyItem: true, description: 'Badge 8 proof: SF Twin Peaks X-Team Citadel.' },
  { id: 'key_overmind_log', name: 'Overmind Blackbox', category: 'KEY', price: 0, keyItem: true, description: 'Encrypted alien log charting the Primal AI degradation.' },
];

const TM_ITEMS: Omit<ItemDef, 'index'>[] = TM_MOVE_IDS.map((moveId, idx) => {
  const num = String(idx + 1).padStart(2, '0');
  return {
    id: `tm_${num}`,
    name: `TM${num} (${moveId.replace(/_/g, ' ').toUpperCase()})`,
    category: 'TM',
    price: 1500 + (idx % 5) * 500,
    teachesMoveId: moveId,
    reusable: false,
    description: `Single-use Skill Disc teaching ${moveId.replace(/_/g, ' ')}.`,
  };
});

const HM_ITEMS: Omit<ItemDef, 'index'>[] = [
  { id: 'hm_01', name: 'HM01 Shred', category: 'HM', price: 0, teachesMoveId: 'hm_shred', hmAbility: 'SHRED', reusable: true, keyItem: true, description: 'Reusable HM: Slices blocking 12-inch alien ferns.' },
  { id: 'hm_02', name: 'HM02 Glide', category: 'HM', price: 0, teachesMoveId: 'hm_glide', hmAbility: 'GLIDE', reusable: true, keyItem: true, description: 'Reusable HM: Fast-travel to any visited Bay Area hub.' },
  { id: 'hm_03', name: 'HM03 Skim', category: 'HM', price: 0, teachesMoveId: 'hm_skim', hmAbility: 'SKIM', reusable: true, keyItem: true, description: 'Reusable HM: Cross Bay waters to Alcatraz & Islands.' },
  { id: 'hm_04', name: 'HM04 Heave', category: 'HM', price: 0, teachesMoveId: 'hm_heave', hmAbility: 'HEAVE', reusable: true, keyItem: true, description: 'Reusable HM: Push boulders onto dungeon pressure plates.' },
  { id: 'hm_05', name: 'HM05 Flare', category: 'HM', price: 0, teachesMoveId: 'hm_flare', hmAbility: 'FLARE', reusable: true, keyItem: true, description: 'Reusable HM: Lights dark tunnels like Transbay BART.' },
];

const RELICS_AND_BERRIES: Omit<ItemDef, 'index'>[] = [
  { id: 'berry_fog', name: 'Pacifica Fog Berry', category: 'RELIC', price: 200, healHp: 20, vibeBoost: 28, vibeFavoriteArchetypes: ['COZY_SOFTIE'], description: 'Tart coastal berry: 20 HP or share for +28% Vibe.' },
  { id: 'berry_redwood', name: 'Muir Cone Berry', category: 'RELIC', price: 300, healHp: 35, vibeBoost: 32, vibeFavoriteArchetypes: ['COZY_SOFTIE', 'FOODIE'], description: 'Resinous redwood berry: 35 HP or share for +32% Vibe.' },
  { id: 'berry_golden', name: 'Golden Gate Berry', category: 'RELIC', price: 500, curesStatus: 'ALL', vibeBoost: 40, vibeFavoriteArchetypes: ['DRAMA_QUEEN'], description: 'Sweet bridge-mist berry: cures statuses or +40% Vibe.' },
  { id: 'relic_fog_charm', name: 'Karl Fog Charm', category: 'RELIC', price: 1800, heldPowerTypes: ['Tide', 'Gale'], heldPowerMult: 1.15, description: 'Held Relic: Boosts Tide & Gale move power by +15%.' },
  { id: 'relic_ember_fang', name: 'Alcatraz Coal Fang', category: 'RELIC', price: 1800, heldPowerTypes: ['Ember'], heldPowerMult: 1.15, description: 'Held Relic: Boosts Ember move power by +15%.' },
  { id: 'relic_volt_coil', name: 'Oakland Volt Coil', category: 'RELIC', price: 1800, heldPowerTypes: ['Volt'], heldPowerMult: 1.15, description: 'Held Relic: Boosts Volt move power by +15%.' },
  { id: 'relic_canopy_leaf', name: 'Berkeley Canopy Pin', category: 'RELIC', price: 1800, heldPowerTypes: ['Flora'], heldPowerMult: 1.15, description: 'Held Relic: Boosts Flora move power by +15%.' },
  { id: 'relic_psi_lens', name: 'Sand Hill Psi Prism', category: 'RELIC', price: 1800, heldPowerTypes: ['Mind'], heldPowerMult: 1.15, description: 'Held Relic: Boosts Mind move power by +15%.' },
  { id: 'relic_crag_plate', name: 'Daly Shale Plate', category: 'RELIC', price: 1800, heldPowerTypes: ['Crag', 'Terra'], heldPowerMult: 1.15, description: 'Held Relic: Boosts Crag & Terra move power by +15%.' },
  { id: 'relic_shade_bell', name: 'Coit Spirit Bell', category: 'RELIC', price: 1800, heldPowerTypes: ['Shade'], heldPowerMult: 1.15, description: 'Held Relic: Boosts Shade move power by +15%.' },
  { id: 'relic_brawn_wrap', name: 'Striped Coding Socks', category: 'RELIC', price: 1800, heldPowerTypes: ['Brawn'], heldPowerMult: 1.18, description: 'Pastel knee-highs. Held Relic: +18% Brawn power & fluent Rust vibes.' },
  { id: 'relic_toxin_vial', name: 'Basin Bio-Vial', category: 'RELIC', price: 1800, heldPowerTypes: ['Toxin'], heldPowerMult: 1.15, description: 'Held Relic: Boosts Toxin move power by +15%.' },
  { id: 'relic_frost_scale', name: 'Shorkie Plush', category: 'RELIC', price: 1800, heldPowerTypes: ['Frost'], heldPowerMult: 1.18, description: 'Cozy blue-pink-white shark plush. Held Relic: +18% Frost power.' },
  { id: 'relic_swarm_wing', name: 'Coyote Chitin Wing', category: 'RELIC', price: 1800, heldPowerTypes: ['Swarm'], heldPowerMult: 1.15, description: 'Held Relic: Boosts Swarm move power by +15%.' },
  { id: 'relic_apex_crest', name: 'Tamalpais Apex Crest', category: 'RELIC', price: 3200, heldPowerTypes: ['Apex', 'Primal'], heldPowerMult: 1.2, description: 'Held Relic: Boosts Apex & Primal move power by +20%.' },
  { id: 'relic_xp_link', name: 'Telemetry EXP Link', category: 'RELIC', price: 4500, heldExpShare: true, description: 'Held Relic: Shares 40% battle EXP with bench Furry Pals.' },
  { id: 'relic_lucky_tag', name: 'Con Lanyard Badge', category: 'RELIC', price: 3500, heldCreditMult: 1.25, description: 'SF Fur-Con badge. +25% battle credits, +10 start Vibe & waives Awoo fine.' },
  { id: 'relic_nugget', name: 'Gold Rush Nugget', category: 'RELIC', price: 5000, description: 'Pure 1849 gold sold at any Bay Bodega for high credits.' },
  { id: 'relic_alien_cell', name: 'RAM Crisps', category: 'RELIC', price: 7500, vibeBoost: 65, vibeFavoriteArchetypes: ['TECH_GREMLIN'], description: 'Overclocked DDR5 snacks. Share with Tech Gremlins for +85% Vibe!' },
  { id: 'relic_mesh_antenna', name: 'Mesh Booster Fin', category: 'RELIC', price: 2400, heldCreditMult: 1.1, description: 'Clips onto your Furridex for +10% credits & Quest resonance.' },
];

export const ITEMS_DB: ItemDef[] = [
  ...CONSUMABLES_AND_CAPTURE,
  ...KEY_ITEMS,
  ...TM_ITEMS,
  ...HM_ITEMS,
  ...RELICS_AND_BERRIES,
].map((item, idx) => ({
  ...item,
  index: idx + 1,
}));

export const ITEM_BY_ID: Record<string, ItemDef> = Object.fromEntries(
  ITEMS_DB.map((item) => [item.id, item])
);
