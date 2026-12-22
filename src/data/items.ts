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
  // 6 Bond Collar Capture Gear (Zero Pokéball orbs — iconic Furry Bond Collars!)
  { id: 'capture_pod', name: 'Bond Collar', category: 'CAPTURE', price: 200, captureMultiplier: 1.0, description: 'Soft crimson leather collar with a brass paw-tag. Clasp it on a wild Furry to invite them into your squad!' },
  { id: 'great_pod', name: 'Velvet Collar', category: 'CAPTURE', price: 600, captureMultiplier: 1.5, description: 'Plush sapphire velvet collar with a silver star charm (1.5x bond rate).' },
  { id: 'ultra_pod', name: 'Cyber Collar', category: 'CAPTURE', price: 1200, captureMultiplier: 2.0, description: 'Sleek obsidian LED-trimmed collar with a golden chime buckle (2.0x bond rate).' },
  { id: 'master_pod', name: 'Apex Crown Collar', category: 'CAPTURE', price: 0, captureMultiplier: 255, description: 'Royal amethyst crown collar forged in SF that bonds with any wild Furry without fail!' },
  { id: 'safari_pod', name: 'Coyote Leather Collar', category: 'CAPTURE', price: 300, captureMultiplier: 1.6, description: 'Hand-stitched trail collar calibrated for San Jose Coyote Creek Preserve (1.6x bond rate).' },
  { id: 'primal_net', name: 'Primal Ribbon Collar', category: 'CAPTURE', price: 900, captureMultiplier: 2.2, description: 'Iridescent kelp-silk ribbon collar adored by Tide & Swarm Furries (2.2x bond rate).' },

  // 7 HP Healing Consumables (Bay Area themed)
  { id: 'potion', name: 'Bio-Potion', category: 'CONSUMABLE', price: 300, healHp: 25, description: 'Restores 25 HP to one Furry.' },
  { id: 'super_potion', name: 'Super Potion', category: 'CONSUMABLE', price: 700, healHp: 60, description: 'Restores 60 HP to one Furry.' },
  { id: 'hyper_potion', name: 'Hyper Potion', category: 'CONSUMABLE', price: 1200, healHp: 150, description: 'Restores 150 HP to one Furry.' },
  { id: 'max_potion', name: 'Max Potion', category: 'CONSUMABLE', price: 2500, healHp: 9999, description: 'Fully restores a Furry HP bar.' },
  { id: 'full_restore', name: 'Full Restore', category: 'CONSUMABLE', price: 3000, healHp: 9999, curesStatus: 'ALL', description: 'Fully restores HP and cures all status ailments.' },
  { id: 'mission_burrito', name: 'Mission Burrito', category: 'CONSUMABLE', price: 450, healHp: 55, description: 'Foil-wrapped SF staple restoring 55 HP. Extra guac, zero regrets.' },
  { id: 'boba_elixir', name: 'Castro Oat Matcha', category: 'CONSUMABLE', price: 650, healHp: 85, description: 'Iced oat-milk matcha boba from the Castro. Restores 85 HP & instant zoomies.' },

  // 7 Status Cures
  { id: 'antidote', name: 'Antidote', category: 'CONSUMABLE', price: 150, curesStatus: 'PSN', description: 'Cures Poison status.' },
  { id: 'burn_salve', name: 'Burn Salve', category: 'CONSUMABLE', price: 250, curesStatus: 'BRN', description: 'Cools and heals a Burn.' },
  { id: 'thaw_spray', name: 'Thaw Spray', category: 'CONSUMABLE', price: 250, curesStatus: 'FRZ', description: 'Defrosts a Frozen Furry.' },
  { id: 'wake_chime', name: 'Wake Chime', category: 'CONSUMABLE', price: 250, curesStatus: 'SLP', description: 'Wakes a Sleeping Furry.' },
  { id: 'ground_strap', name: 'Static Ground', category: 'CONSUMABLE', price: 250, curesStatus: 'PAR', description: 'Discharges Paralysis.' },
  { id: 'full_cure', name: 'Full Cure', category: 'CONSUMABLE', price: 600, curesStatus: 'ALL', description: 'Cures any status condition.' },
  { id: 'sourdough_loaf', name: 'Wharf Sourdough', category: 'CONSUMABLE', price: 500, healHp: 40, curesStatus: 'ALL', description: 'Warm SF loaf healing 40 HP & all statuses.' },

  // 2 Revives
  { id: 'revive_kit', name: 'Revive Kit', category: 'CONSUMABLE', price: 1500, revive: true, healHp: 50, description: 'Revives a fainted Furry to half HP.' },
  { id: 'max_revive', name: 'Max Revive', category: 'CONSUMABLE', price: 4000, revive: true, healHp: 9999, description: 'Revives a fainted Furry to full HP.' },

  // 3 Repels
  { id: 'repel_spray', name: 'Fog Repel', category: 'CONSUMABLE', price: 350, repelSteps: 100, description: 'Wards off weaker wild Furries for 100 steps.' },
  { id: 'super_repel', name: 'Super Repel', category: 'CONSUMABLE', price: 500, repelSteps: 200, description: 'Wards off weaker wild Furries for 200 steps.' },
  { id: 'max_repel', name: 'Max Repel', category: 'CONSUMABLE', price: 700, repelSteps: 300, description: 'Wards off weaker wild Furries for 300 steps.' },

  // 6 Battle Stat Boosters
  { id: 'x_claw', name: 'X-Claw', category: 'CONSUMABLE', price: 500, statBoost: 'atk', description: 'Raises Attack stage in active battle.' },
  { id: 'x_hide', name: 'X-Hide', category: 'CONSUMABLE', price: 550, statBoost: 'def', description: 'Raises Defense stage in active battle.' },
  { id: 'x_mind', name: 'X-Mind', category: 'CONSUMABLE', price: 550, statBoost: 'spAtk', description: 'Raises Sp.Atk stage in active battle.' },
  { id: 'x_ward', name: 'X-Ward', category: 'CONSUMABLE', price: 550, statBoost: 'spDef', description: 'Raises Sp.Def stage in active battle.' },
  { id: 'x_dash', name: 'X-Dash', category: 'CONSUMABLE', price: 500, statBoost: 'spd', description: 'Raises Speed stage in active battle.' },
  { id: 'escape_rope', name: 'Escape Tether', category: 'CONSUMABLE', price: 550, description: 'Instantly extracts you from a Bay dungeon.' },

  // 5 Evolution Catalysts + 2 PP/Level items (= 38 total consumables/capture gear)
  { id: 'ember_shard', name: 'Ember Catalyst', category: 'CONSUMABLE', price: 2100, evolutionStone: true, description: 'Evolves certain Ember-aligned Furries.' },
  { id: 'tide_shard', name: 'Tide Catalyst', category: 'CONSUMABLE', price: 2100, evolutionStone: true, description: 'Evolves certain Tide-aligned Furries.' },
  { id: 'volt_shard', name: 'Volt Catalyst', category: 'CONSUMABLE', price: 2100, evolutionStone: true, description: 'Evolves certain Volt-aligned Furries.' },
  { id: 'flora_shard', name: 'Flora Catalyst', category: 'CONSUMABLE', price: 2100, evolutionStone: true, description: 'Evolves certain Flora-aligned Furries.' },
  { id: 'lunar_shard', name: 'Lunar Catalyst', category: 'CONSUMABLE', price: 2500, evolutionStone: true, description: 'Alien moon crystal evolving rare Furries.' },
  { id: 'pp_ether', name: 'Primal Ether', category: 'CONSUMABLE', price: 1200, ppRestore: 10, description: 'Restores 10 PP to a selected move.' },
  { id: 'rare_treat', name: 'Apex Treat', category: 'CONSUMABLE', price: 4800, rareLevelUp: true, description: 'Raises a Furry level by +1 immediately.' },
];

const KEY_ITEMS: Omit<ItemDef, 'index'>[] = [
  { id: 'key_furridex', name: 'Furridex 8-Bit', category: 'KEY', price: 0, keyItem: true, description: 'Records all 151 terraformed SF Bay Furry species.' },
  { id: 'key_bay_map', name: 'SF Bay Topo Map', category: 'KEY', price: 0, keyItem: true, description: '8-bit satellite map of all 11 hubs, 25 routes & 10 dungeons.' },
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
  { id: 'key_primal_chip_1', name: 'Mesa Telemetry Chip', category: 'KEY', price: 0, keyItem: true, description: 'Badge 1 proof: Daly Mesa Crag Arena.' },
  { id: 'key_primal_chip_2', name: 'Tide Telemetry Chip', category: 'KEY', price: 0, keyItem: true, description: 'Badge 2 proof: SF Embarcadero Tide Arena.' },
  { id: 'key_primal_chip_3', name: 'Volt Telemetry Chip', category: 'KEY', price: 0, keyItem: true, description: 'Badge 3 proof: Oakland Merritt Volt Arena.' },
  { id: 'key_primal_chip_4', name: 'Canopy Telemetry Chip', category: 'KEY', price: 0, keyItem: true, description: 'Badge 4 proof: Berkeley Canopy Flora Arena.' },
  { id: 'key_primal_chip_5', name: 'Basin Telemetry Chip', category: 'KEY', price: 0, keyItem: true, description: 'Badge 5 proof: San Jose Silicon Toxin Arena.' },
  { id: 'key_primal_chip_6', name: 'Psi Telemetry Chip', category: 'KEY', price: 0, keyItem: true, description: 'Badge 6 proof: Palo Alto Citadel Mind Arena.' },
  { id: 'key_primal_chip_7', name: 'Atoll Telemetry Chip', category: 'KEY', price: 0, keyItem: true, description: 'Badge 7 proof: Alcatraz Atoll Ember Arena.' },
  { id: 'key_primal_chip_8', name: 'Apex Telemetry Chip', category: 'KEY', price: 0, keyItem: true, description: 'Badge 8 proof: SF Twin Peaks Primal Arena.' },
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
    description: `Single-use Skill Machine teaching ${moveId.replace(/_/g, ' ')}.`,
  };
});

const HM_ITEMS: Omit<ItemDef, 'index'>[] = [
  { id: 'hm_01', name: 'HM01 Shred', category: 'HM', price: 0, teachesMoveId: 'hm_shred', hmAbility: 'SHRED', reusable: true, keyItem: true, description: 'Reusable HM: Slices blocking alien vines.' },
  { id: 'hm_02', name: 'HM02 Glide', category: 'HM', price: 0, teachesMoveId: 'hm_glide', hmAbility: 'GLIDE', reusable: true, keyItem: true, description: 'Reusable HM: Fast-travel to any visited Bay Area hub.' },
  { id: 'hm_03', name: 'HM03 Skim', category: 'HM', price: 0, teachesMoveId: 'hm_skim', hmAbility: 'SKIM', reusable: true, keyItem: true, description: 'Reusable HM: Cross Bay waters to Alcatraz & Islands.' },
  { id: 'hm_04', name: 'HM04 Heave', category: 'HM', price: 0, teachesMoveId: 'hm_heave', hmAbility: 'HEAVE', reusable: true, keyItem: true, description: 'Reusable HM: Push boulders onto dungeon pressure plates.' },
  { id: 'hm_05', name: 'HM05 Flare', category: 'HM', price: 0, teachesMoveId: 'hm_flare', hmAbility: 'FLARE', reusable: true, keyItem: true, description: 'Reusable HM: Lights dark tunnels like Transbay BART.' },
];

const RELICS_AND_BERRIES: Omit<ItemDef, 'index'>[] = [
  { id: 'berry_fog', name: 'Pacifica Fog Berry', category: 'RELIC', price: 200, healHp: 20, description: 'Tart coastal berry restoring 20 HP.' },
  { id: 'berry_redwood', name: 'Muir Cone Berry', category: 'RELIC', price: 300, healHp: 35, description: 'Resinous redwood berry restoring 35 HP.' },
  { id: 'berry_golden', name: 'Golden Gate Berry', category: 'RELIC', price: 500, curesStatus: 'ALL', description: 'Sweet bridge-mist berry curing all statuses.' },
  { id: 'relic_fog_charm', name: 'Karl Fog Charm', category: 'RELIC', price: 1800, description: 'Boosts Tide & Gale move power by 10%.' },
  { id: 'relic_ember_fang', name: 'Alcatraz Coal Fang', category: 'RELIC', price: 1800, description: 'Boosts Ember move power by 10%.' },
  { id: 'relic_volt_coil', name: 'Oakland Volt Coil', category: 'RELIC', price: 1800, description: 'Boosts Volt move power by 10%.' },
  { id: 'relic_canopy_leaf', name: 'Berkeley Canopy Pin', category: 'RELIC', price: 1800, description: 'Boosts Flora move power by 10%.' },
  { id: 'relic_psi_lens', name: 'Sand Hill Psi Prism', category: 'RELIC', price: 1800, description: 'Boosts Mind move power by 10%.' },
  { id: 'relic_crag_plate', name: 'Daly Shale Plate', category: 'RELIC', price: 1800, description: 'Boosts Crag & Terra move power by 10%.' },
  { id: 'relic_shade_bell', name: 'Coit Spirit Bell', category: 'RELIC', price: 1800, description: 'Boosts Shade move power by 10%.' },
  { id: 'relic_brawn_wrap', name: 'Striped Coding Socks', category: 'RELIC', price: 1800, description: 'Pastel knee-high stripes. Boosts Speed & Brawn; makes Protogens fluent in Rust.' },
  { id: 'relic_toxin_vial', name: 'Basin Bio-Vial', category: 'RELIC', price: 1800, description: 'Boosts Toxin move power by 10%.' },
  { id: 'relic_frost_scale', name: 'Shorkie Plush', category: 'RELIC', price: 1800, description: 'Suspiciously comforting blue-pink-white shark plushie. Boosts Frost & cozy vibes.' },
  { id: 'relic_swarm_wing', name: 'Coyote Chitin Wing', category: 'RELIC', price: 1800, description: 'Boosts Swarm move power by 10%.' },
  { id: 'relic_apex_crest', name: 'Tamalpais Apex Crest', category: 'RELIC', price: 3200, description: 'Boosts Apex & Primal moves by 15%.' },
  { id: 'relic_xp_link', name: 'Telemetry EXP Link', category: 'RELIC', price: 4500, description: 'Shares 35% battle EXP with bench Furry Pals.' },
  { id: 'relic_lucky_tag', name: 'Con Lanyard Badge', category: 'RELIC', price: 3500, description: 'Holographic SF Fur-Con badge. +25% battle credits & waives the 350 CR Awoo fine.' },
  { id: 'relic_nugget', name: 'Gold Rush Nugget', category: 'RELIC', price: 5000, description: 'Pure 1849 gold sold at any Bay Mart for high credits.' },
  { id: 'relic_alien_cell', name: 'RAM Crisps', category: 'RELIC', price: 7500, description: 'Overclocked DDR5 snacks. Protogens go feral for these; high Bay Mart trade value.' },
  { id: 'relic_mesh_antenna', name: 'Mesh Booster Fin', category: 'RELIC', price: 2400, description: 'Clips onto your Furridex to boost BLE Mesh Quest resonance.' },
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
