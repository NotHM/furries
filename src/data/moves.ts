import type { ElementalType, HmAbility, MoveCategory, MoveDef, StatusCondition } from '../types/core';

interface CompactMoveSeed {
  id: string;
  name: string;
  type: ElementalType;
  cat: MoveCategory;
  pwr: number;
  acc: number;
  pp: number;
  pri?: number;
  st?: [StatusCondition, number];
  stage?: ['SELF' | 'FOE', 'atk' | 'def' | 'spAtk' | 'spDef' | 'spd', number, number];
  drain?: number;
  recoil?: number;
  multi?: [number, number];
  hm?: HmAbility;
  desc: string;
}

// Exactly 165 balanced moves spanning all 15 elemental types (Physical, Special, Status + 5 HMs)
const MOVE_SEEDS: CompactMoveSeed[] = [
  // PRIMAL (24 moves)
  { id: 'scratch_paw', name: 'Scratch Paw', type: 'Primal', cat: 'Physical', pwr: 40, acc: 100, pp: 35, desc: 'Rakes the foe with sharp claws.' },
  { id: 'tackle_pounce', name: 'Tackle Pounce', type: 'Primal', cat: 'Physical', pwr: 40, acc: 100, pp: 35, desc: 'Full-body pounce at close range.' },
  { id: 'quick_dash', name: 'Quick Dash', type: 'Primal', cat: 'Physical', pwr: 40, acc: 100, pp: 30, pri: 1, desc: 'Strikes first in a blur of fur.' },
  { id: 'tail_whip', name: 'Tail Wag', type: 'Primal', cat: 'Status', pwr: 0, acc: 100, pp: 30, stage: ['FOE', 'def', -1, 1], desc: 'Lowers foe defense with a sly tail flick.' },
  { id: 'feral_growl', name: 'Feral Growl', type: 'Primal', cat: 'Status', pwr: 0, acc: 100, pp: 40, stage: ['FOE', 'atk', -1, 1], desc: 'Intimidating growl lowers foe attack.' },
  { id: 'fury_swipes', name: 'Fury Swipes', type: 'Primal', cat: 'Physical', pwr: 18, acc: 85, pp: 15, multi: [2, 5], desc: 'Rapid flurry of 2 to 5 claw strikes.' },
  { id: 'fang_bite', name: 'Fang Bite', type: 'Primal', cat: 'Physical', pwr: 60, acc: 100, pp: 25, desc: 'Crushing jaw snap with vicious fangs.' },
  { id: 'headbutt_ram', name: 'Headbutt Ram', type: 'Primal', cat: 'Physical', pwr: 70, acc: 100, pp: 15, desc: 'Heavy skull charge that rattles opponents.' },
  { id: 'body_slam', name: 'Body Slam', type: 'Primal', cat: 'Physical', pwr: 85, acc: 100, pp: 15, st: ['PAR', 0.3], desc: 'Crushing slam that may paralyze.' },
  { id: 'hyper_fang', name: 'Hyper Fang', type: 'Primal', cat: 'Physical', pwr: 80, acc: 90, pp: 15, desc: 'Deep rending bite with glowing incisors.' },
  { id: 'slash_claw', name: 'Slash Claw', type: 'Primal', cat: 'Physical', pwr: 75, acc: 100, pp: 20, desc: 'High-crit sweeping claw slash.' },
  { id: 'take_down', name: 'Take Down', type: 'Primal', cat: 'Physical', pwr: 90, acc: 85, pp: 20, recoil: 0.25, desc: 'Reckless charge causing 25% recoil.' },
  { id: 'double_edge', name: 'Double-Edge', type: 'Primal', cat: 'Physical', pwr: 115, acc: 100, pp: 15, recoil: 0.33, desc: 'All-out impact with heavy recoil.' },
  { id: 'hyper_howl', name: 'Hyper Beam', type: 'Primal', cat: 'Special', pwr: 145, acc: 90, pp: 5, desc: 'Devastating terraformed energy blast.' },
  { id: 'swords_stance', name: 'Alpha Stance', type: 'Primal', cat: 'Status', pwr: 0, acc: 100, pp: 20, stage: ['SELF', 'atk', 2, 1], desc: 'Sharply raises user attack by 2 stages.' },
  { id: 'harden_coat', name: 'Bristle Coat', type: 'Primal', cat: 'Status', pwr: 0, acc: 100, pp: 30, stage: ['SELF', 'def', 1, 1], desc: 'Stiffens fur plates to raise defense.' },
  { id: 'focus_scent', name: 'Track Scent', type: 'Primal', cat: 'Status', pwr: 0, acc: 100, pp: 30, stage: ['SELF', 'atk', 1, 1], desc: 'Locks onto prey, boosting attack.' },
  { id: 'lullaby_purr', name: 'Lullaby Purr', type: 'Primal', cat: 'Status', pwr: 0, acc: 65, pp: 15, st: ['SLP', 1], desc: 'Soothing purr puts the foe to sleep.' },
  { id: 'recover_nap', name: 'Catnap', type: 'Primal', cat: 'Status', pwr: 0, acc: 100, pp: 10, drain: 0.5, desc: 'Restores half of max HP immediately.' },
  { id: 'sonic_bark', name: 'Sonic Bark', type: 'Primal', cat: 'Special', pwr: 55, acc: 100, pp: 25, desc: 'Shockwave bark echoing through SF streets.' },
  { id: 'swift_stars', name: 'Starlight Dart', type: 'Primal', cat: 'Special', pwr: 60, acc: 100, pp: 20, desc: 'Homing alien star-bolts that never miss.' },
  { id: 'tri_pulse', name: 'Tri-Pulse', type: 'Primal', cat: 'Special', pwr: 80, acc: 100, pp: 10, st: ['PAR', 0.2], desc: 'Three-beam strike with status chance.' },
  { id: 'hm_shred', name: 'Shred', type: 'Primal', cat: 'Physical', pwr: 55, acc: 95, pp: 30, hm: 'SHRED', desc: 'HM01: Slices alien vines on the overworld and foes in battle.' },
  { id: 'hm_heave', name: 'Heave', type: 'Primal', cat: 'Physical', pwr: 80, acc: 100, pp: 15, hm: 'HEAVE', desc: 'HM04: Pushes heavy Bay boulders and slams foes.' },

  // EMBER (12 moves)
  { id: 'ember_spark', name: 'Ember Spark', type: 'Ember', cat: 'Special', pwr: 40, acc: 100, pp: 25, st: ['BRN', 0.1], desc: 'Shoots glowing cinders that may burn.' },
  { id: 'flame_fang', name: 'Flame Fang', type: 'Ember', cat: 'Physical', pwr: 65, acc: 95, pp: 15, st: ['BRN', 0.15], desc: 'Fiery bite searing the target.' },
  { id: 'cinder_wheel', name: 'Cinder Wheel', type: 'Ember', cat: 'Physical', pwr: 60, acc: 100, pp: 25, st: ['BRN', 0.1], desc: 'Cloaks fur in fire and rolls forward.' },
  { id: 'flamethrower', name: 'Flamethrower', type: 'Ember', cat: 'Special', pwr: 90, acc: 100, pp: 15, st: ['BRN', 0.1], desc: 'Intense torrent of scorching flame.' },
  { id: 'fire_spin', name: 'Ember Vortex', type: 'Ember', cat: 'Special', pwr: 45, acc: 85, pp: 15, st: ['BRN', 0.2], desc: 'Traps the foe inside a spiral of fire.' },
  { id: 'fire_punch', name: 'Blaze Paw', type: 'Ember', cat: 'Physical', pwr: 75, acc: 100, pp: 15, st: ['BRN', 0.1], desc: 'Fiery knuckle strike with burn chance.' },
  { id: 'fire_blast', name: 'Solar Nova', type: 'Ember', cat: 'Special', pwr: 115, acc: 85, pp: 5, st: ['BRN', 0.25], desc: 'Massive five-point inferno detonation.' },
  { id: 'will_o_flare', name: 'Will-o-Flare', type: 'Ember', cat: 'Status', pwr: 0, acc: 85, pp: 15, st: ['BRN', 1], desc: 'Sinister embers guarantee a burn.' },
  { id: 'magma_pounce', name: 'Magma Pounce', type: 'Ember', cat: 'Physical', pwr: 95, acc: 90, pp: 10, st: ['BRN', 0.2], desc: 'Alcatraz volcanic leap of molten fury.' },
  { id: 'heat_howl', name: 'Heat Howl', type: 'Ember', cat: 'Special', pwr: 100, acc: 90, pp: 10, st: ['BRN', 0.1], desc: 'Superheated bay wind scorches foes.' },
  { id: 'smoke_haze', name: 'Smoke Haze', type: 'Ember', cat: 'Status', pwr: 0, acc: 100, pp: 20, stage: ['FOE', 'atk', -1, 1], desc: 'Choking haze lowers enemy precision.' },
  { id: 'flare_blitz', name: 'Wildfire Rush', type: 'Ember', cat: 'Physical', pwr: 120, acc: 100, pp: 10, recoil: 0.3, st: ['BRN', 0.1], desc: 'Blazing tackle with severe recoil.' },

  // TIDE (12 moves)
  { id: 'water_jet', name: 'Water Jet', type: 'Tide', cat: 'Special', pwr: 40, acc: 100, pp: 25, desc: 'Blasts pressurized Pacific seawater.' },
  { id: 'bubble_burst', name: 'Bubble Burst', type: 'Tide', cat: 'Special', pwr: 65, acc: 100, pp: 20, stage: ['FOE', 'spd', -1, 0.2], desc: 'Pressurized bubbles may slow the foe.' },
  { id: 'aqua_dash', name: 'Aqua Dash', type: 'Tide', cat: 'Physical', pwr: 45, acc: 100, pp: 20, pri: 1, desc: 'High-speed tidal lunge that hits first.' },
  { id: 'hm_skim', name: 'Skim', type: 'Tide', cat: 'Special', pwr: 90, acc: 100, pp: 15, hm: 'SKIM', desc: 'HM03: Rides Bay currents and crashes a tidal wave.' },
  { id: 'hydro_cannon', name: 'Hydro Pump', type: 'Tide', cat: 'Special', pwr: 115, acc: 80, pp: 5, desc: 'Colossal Golden Gate deluge blast.' },
  { id: 'crab_clamp', name: 'Pier Clamp', type: 'Tide', cat: 'Physical', pwr: 70, acc: 90, pp: 15, desc: 'Bone-crunching maritime grip.' },
  { id: 'riptide_tail', name: 'Riptide Tail', type: 'Tide', cat: 'Physical', pwr: 90, acc: 90, pp: 10, desc: 'Whips a churning undertow wave.' },
  { id: 'bay_mist', name: 'SF Fog Bank', type: 'Tide', cat: 'Status', pwr: 0, acc: 100, pp: 20, stage: ['SELF', 'def', 2, 1], desc: 'Dense Karl fog raises defense sharply.' },
  { id: 'brine_fang', name: 'Brine Fang', type: 'Tide', cat: 'Physical', pwr: 75, acc: 100, pp: 15, desc: 'Saltwater chomp stinging weakened foes.' },
  { id: 'scald_spray', name: 'Thermal Spray', type: 'Tide', cat: 'Special', pwr: 80, acc: 100, pp: 15, st: ['BRN', 0.3], desc: 'Boiling ocean vent jet that may burn.' },
  { id: 'waterfall_dive', name: 'Tidal Surge', type: 'Tide', cat: 'Physical', pwr: 80, acc: 100, pp: 15, desc: 'Surging rush up coastal cliffs.' },
  { id: 'whirlpool_trap', name: 'Strait Vortex', type: 'Tide', cat: 'Special', pwr: 55, acc: 90, pp: 15, desc: 'Pulls foes into Alcatraz Strait eddies.' },

  // FLORA (12 moves)
  { id: 'vine_lash', name: 'Vine Lash', type: 'Flora', cat: 'Physical', pwr: 45, acc: 100, pp: 25, desc: 'Whips the foe with terraformed tendrils.' },
  { id: 'razor_leaf', name: 'Redwood Blade', type: 'Flora', cat: 'Physical', pwr: 55, acc: 95, pp: 25, desc: 'Launches razor-sharp Muir needles.' },
  { id: 'mega_drain', name: 'Sap Drain', type: 'Flora', cat: 'Special', pwr: 55, acc: 100, pp: 15, drain: 0.5, desc: 'Absorbs half the damage dealt as HP.' },
  { id: 'giga_bloom', name: 'Giga Drain', type: 'Flora', cat: 'Special', pwr: 80, acc: 100, pp: 10, drain: 0.5, desc: 'Heavy nutrient siphon restoring HP.' },
  { id: 'solar_beam', name: 'Solar Beam', type: 'Flora', cat: 'Special', pwr: 120, acc: 100, pp: 10, desc: 'Unleashes concentrated Bay sunlight.' },
  { id: 'sleep_spore', name: 'Sleep Spore', type: 'Flora', cat: 'Status', pwr: 0, acc: 75, pp: 15, st: ['SLP', 1], desc: 'Drifting Berkeley pollen induces sleep.' },
  { id: 'stun_spore', name: 'Stun Spore', type: 'Flora', cat: 'Status', pwr: 0, acc: 75, pp: 30, st: ['PAR', 1], desc: 'Paralyzing moss powder slows the foe.' },
  { id: 'petal_storm', name: 'Petal Storm', type: 'Flora', cat: 'Special', pwr: 100, acc: 95, pp: 10, desc: 'Swirling tempest of glowing blossoms.' },
  { id: 'briar_slam', name: 'Briar Slam', type: 'Flora', cat: 'Physical', pwr: 90, acc: 95, pp: 15, desc: 'Thorny redwood smash.' },
  { id: 'growth_bloom', name: 'Canopy Growth', type: 'Flora', cat: 'Status', pwr: 0, acc: 100, pp: 20, stage: ['SELF', 'spAtk', 2, 1], desc: 'Surges alien chlorophyll, boosting Sp.Atk.' },
  { id: 'seed_barrage', name: 'Acorn Barrage', type: 'Flora', cat: 'Physical', pwr: 25, acc: 100, pp: 25, multi: [2, 5], desc: 'Fires 2 to 5 explosive redwood seeds.' },
  { id: 'energy_vine', name: 'Verdant Pulse', type: 'Flora', cat: 'Special', pwr: 85, acc: 100, pp: 10, stage: ['FOE', 'spDef', -1, 0.2], desc: 'Pulse of living roots lowers Sp.Def.' },

  // VOLT (11 moves)
  { id: 'spark_jolt', name: 'Spark Jolt', type: 'Volt', cat: 'Special', pwr: 40, acc: 100, pp: 30, st: ['PAR', 0.1], desc: 'Snaps a static bolt from charged fur.' },
  { id: 'thunder_wave', name: 'Static Lock', type: 'Volt', cat: 'Status', pwr: 0, acc: 90, pp: 20, st: ['PAR', 1], desc: 'Locks foe muscles with a jolt.' },
  { id: 'thunderbolt', name: 'Thunderbolt', type: 'Volt', cat: 'Special', pwr: 90, acc: 100, pp: 15, st: ['PAR', 0.1], desc: 'High-voltage Oakland grid strike.' },
  { id: 'volt_fang', name: 'Volt Fang', type: 'Volt', cat: 'Physical', pwr: 65, acc: 95, pp: 15, st: ['PAR', 0.15], desc: 'Electrified bite with stun chance.' },
  { id: 'thunder_paw', name: 'Shock Paw', type: 'Volt', cat: 'Physical', pwr: 75, acc: 100, pp: 15, st: ['PAR', 0.1], desc: 'Charged uppercut crackling with volts.' },
  { id: 'megavolt', name: 'Bay Thunder', type: 'Volt', cat: 'Special', pwr: 115, acc: 75, pp: 10, st: ['PAR', 0.3], desc: 'Sky-splitting bolt from Sutro Tower.' },
  { id: 'volt_dash', name: 'Volt Tackle', type: 'Volt', cat: 'Physical', pwr: 115, acc: 100, pp: 10, recoil: 0.28, st: ['PAR', 0.1], desc: 'Blinding electric charge with recoil.' },
  { id: 'arc_charge', name: 'Overclock', type: 'Volt', cat: 'Status', pwr: 0, acc: 100, pp: 20, stage: ['SELF', 'spd', 2, 1], desc: 'Overclocks neural fur, raising Speed +2.' },
  { id: 'discharge_arc', name: 'Arc Surge', type: 'Volt', cat: 'Special', pwr: 80, acc: 100, pp: 15, st: ['PAR', 0.3], desc: 'Radiates plasma arcs across the arena.' },
  { id: 'hm_flare', name: 'Flare', type: 'Volt', cat: 'Status', pwr: 0, acc: 100, pp: 20, hm: 'FLARE', stage: ['FOE', 'atk', -1, 1], desc: 'HM05: Illuminates dark BART tunnels & blinds foes.' },
  { id: 'plasma_claw', name: 'Plasma Claw', type: 'Volt', cat: 'Physical', pwr: 85, acc: 95, pp: 15, desc: 'Superheated cyber-claw slice.' },

  // FROST (10 moves)
  { id: 'frost_nip', name: 'Frost Nip', type: 'Frost', cat: 'Special', pwr: 40, acc: 100, pp: 25, st: ['FRZ', 0.1], desc: 'Chilly Pacific gust that may freeze.' },
  { id: 'ice_shard', name: 'Ice Shard', type: 'Frost', cat: 'Physical', pwr: 40, acc: 100, pp: 30, pri: 1, desc: 'Hurls instant icicles before foes move.' },
  { id: 'aurora_ray', name: 'Aurora Ray', type: 'Frost', cat: 'Special', pwr: 65, acc: 100, pp: 20, stage: ['FOE', 'atk', -1, 0.2], desc: 'Prismatic cold beam sapping strength.' },
  { id: 'ice_fang', name: 'Glacier Fang', type: 'Frost', cat: 'Physical', pwr: 65, acc: 95, pp: 15, st: ['FRZ', 0.1], desc: 'Sub-zero bite chilling bone.' },
  { id: 'ice_punch', name: 'Frost Paw', type: 'Frost', cat: 'Physical', pwr: 75, acc: 100, pp: 15, st: ['FRZ', 0.1], desc: 'Rime-encrusted knuckle strike.' },
  { id: 'ice_beam', name: 'Cryo Beam', type: 'Frost', cat: 'Special', pwr: 90, acc: 100, pp: 10, st: ['FRZ', 0.1], desc: 'Relentless Farallon cryo-ray.' },
  { id: 'blizzard_howl', name: 'Blizzard Howl', type: 'Frost', cat: 'Special', pwr: 115, acc: 75, pp: 5, st: ['FRZ', 0.15], desc: 'Howling whiteout buries the battlefield.' },
  { id: 'hail_veil', name: 'Rime Veil', type: 'Frost', cat: 'Status', pwr: 0, acc: 100, pp: 20, stage: ['SELF', 'spDef', 2, 1], desc: 'Crystalline fur sheen boosts Sp.Def +2.' },
  { id: 'icicle_spear', name: 'Icicle Barrage', type: 'Frost', cat: 'Physical', pwr: 25, acc: 100, pp: 25, multi: [2, 5], desc: 'Fires 2 to 5 razor ice spikes.' },
  { id: 'avalanche_ram', name: 'Frost Crash', type: 'Frost', cat: 'Physical', pwr: 90, acc: 90, pp: 10, desc: 'Crushing glacial slam.' },

  // BRAWN (11 moves)
  { id: 'karate_chop', name: 'Dojo Chop', type: 'Brawn', cat: 'Physical', pwr: 50, acc: 100, pp: 25, desc: 'Clean Palo Alto Dojo hand-edge strike.' },
  { id: 'double_kick', name: 'Double Kick', type: 'Brawn', cat: 'Physical', pwr: 30, acc: 100, pp: 30, multi: [2, 2], desc: 'Two rapid hind-leg kicks.' },
  { id: 'mach_paw', name: 'Mach Paw', type: 'Brawn', cat: 'Physical', pwr: 40, acc: 100, pp: 30, pri: 1, desc: 'Blindingly fast priority jab.' },
  { id: 'low_sweep', name: 'Ankle Sweep', type: 'Brawn', cat: 'Physical', pwr: 65, acc: 100, pp: 20, stage: ['FOE', 'spd', -1, 1], desc: 'Sweeps legs and lowers foe Speed.' },
  { id: 'brick_claw', name: 'Barrier Break', type: 'Brawn', cat: 'Physical', pwr: 75, acc: 100, pp: 15, desc: 'Shatters shields and stone.' },
  { id: 'submission', name: 'Grapple Slam', type: 'Brawn', cat: 'Physical', pwr: 85, acc: 85, pp: 20, recoil: 0.2, desc: 'Fierce wrestling throw with slight recoil.' },
  { id: 'cross_strike', name: 'Cross Claw', type: 'Brawn', cat: 'Physical', pwr: 100, acc: 80, pp: 5, desc: 'Twin-arm high-impact strike.' },
  { id: 'high_jump_kick', name: 'Vault Kick', type: 'Brawn', cat: 'Physical', pwr: 120, acc: 85, pp: 10, recoil: 0.15, desc: 'Sky-high leaping kick.' },
  { id: 'aura_blast', name: 'Chi Burst', type: 'Brawn', cat: 'Special', pwr: 80, acc: 100, pp: 20, desc: 'Unerring wave of focused fighting spirit.' },
  { id: 'bulk_flex', name: 'Apex Flex', type: 'Brawn', cat: 'Status', pwr: 0, acc: 100, pp: 20, stage: ['SELF', 'atk', 1, 1], desc: 'Tenses muscle fibers to boost Attack.' },
  { id: 'close_maul', name: 'Close Maul', type: 'Brawn', cat: 'Physical', pwr: 115, acc: 100, pp: 5, stage: ['SELF', 'def', -1, 1], desc: 'Relentless barrage lowering user Defense.' },

  // TOXIN (10 moves)
  { id: 'poison_sting', name: 'Venom Quill', type: 'Toxin', cat: 'Physical', pwr: 35, acc: 100, pp: 35, st: ['PSN', 0.3], desc: 'Barbed quill with high poison chance.' },
  { id: 'acid_spray', name: 'Acid Mist', type: 'Toxin', cat: 'Special', pwr: 45, acc: 100, pp: 25, stage: ['FOE', 'spDef', -1, 0.3], desc: 'Corrosive mist melting defenses.' },
  { id: 'toxic_spore', name: 'Toxic Cloud', type: 'Toxin', cat: 'Status', pwr: 0, acc: 90, pp: 10, st: ['PSN', 1], desc: 'Silicon Basin bio-toxin poisons reliably.' },
  { id: 'sludge_wave', name: 'Sludge Bomb', type: 'Toxin', cat: 'Special', pwr: 90, acc: 100, pp: 10, st: ['PSN', 0.3], desc: 'Hurls volatile bio-sludge.' },
  { id: 'venom_fang', name: 'Venom Fang', type: 'Toxin', cat: 'Physical', pwr: 70, acc: 100, pp: 15, st: ['PSN', 0.3], desc: 'Deep toxic puncture wound.' },
  { id: 'smog_belch', name: 'Smog Surge', type: 'Toxin', cat: 'Special', pwr: 65, acc: 95, pp: 20, st: ['PSN', 0.2], desc: 'Freeway exhaust cloud.' },
  { id: 'acid_armor', name: 'Bio-Gel Coat', type: 'Toxin', cat: 'Status', pwr: 0, acc: 100, pp: 20, stage: ['SELF', 'def', 2, 1], desc: 'Liquefies armor to boost Defense +2.' },
  { id: 'gunk_slam', name: 'Sludge Shot', type: 'Toxin', cat: 'Physical', pwr: 115, acc: 80, pp: 5, st: ['PSN', 0.3], desc: 'Flings heavy toxic slag.' },
  { id: 'cross_venom', name: 'Cross Venom', type: 'Toxin', cat: 'Physical', pwr: 75, acc: 100, pp: 20, st: ['PSN', 0.15], desc: 'Twin venomous X-slash.' },
  { id: 'venoshock', name: 'Toxin Spike', type: 'Toxin', cat: 'Special', pwr: 80, acc: 100, pp: 15, desc: 'Resonates painfully with poisoned foes.' },

  // TERRA (10 moves)
  { id: 'mud_slap', name: 'Bay Mud Slap', type: 'Terra', cat: 'Special', pwr: 35, acc: 100, pp: 25, stage: ['FOE', 'atk', -1, 0.3], desc: 'Flings estuary mud into eyes.' },
  { id: 'dig_burrow', name: 'Burrow Strike', type: 'Terra', cat: 'Physical', pwr: 80, acc: 100, pp: 10, desc: 'Tunnels beneath and strikes from below.' },
  { id: 'bone_club', name: 'Fossil Club', type: 'Terra', cat: 'Physical', pwr: 65, acc: 90, pp: 20, desc: 'Swings a heavy excavated bone.' },
  { id: 'bulldoze', name: 'Fault Tremor', type: 'Terra', cat: 'Physical', pwr: 60, acc: 100, pp: 20, stage: ['FOE', 'spd', -1, 1], desc: 'San Andreas shockwave lowers Speed.' },
  { id: 'earthquake', name: 'San Andreas', type: 'Terra', cat: 'Physical', pwr: 100, acc: 100, pp: 10, desc: 'Tectonic Bay Area earthquake.' },
  { id: 'earth_power', name: 'Fault Erupt', type: 'Terra', cat: 'Special', pwr: 90, acc: 100, pp: 10, stage: ['FOE', 'spDef', -1, 0.15], desc: 'Ruptures the crust beneath the foe.' },
  { id: 'sand_tomb', name: 'Dune Trap', type: 'Terra', cat: 'Physical', pwr: 50, acc: 90, pp: 15, desc: 'Swirling Ocean Beach sand vortex.' },
  { id: 'drill_claw', name: 'Drill Claw', type: 'Terra', cat: 'Physical', pwr: 80, acc: 95, pp: 10, desc: 'Spinning corkscrew claw thrust.' },
  { id: 'mud_shot', name: 'Silt Cannon', type: 'Terra', cat: 'Special', pwr: 55, acc: 95, pp: 15, stage: ['FOE', 'spd', -1, 1], desc: 'Hurls dense marsh silt.' },
  { id: 'fissure_rend', name: 'Rift Shatter', type: 'Terra', cat: 'Physical', pwr: 120, acc: 75, pp: 5, desc: 'Cracks tectonic bedrock wide open.' },

  // GALE (10 moves)
  { id: 'gust_wing', name: 'Bay Gust', type: 'Gale', cat: 'Special', pwr: 40, acc: 100, pp: 35, desc: 'Whips up sharp Marin winds.' },
  { id: 'wing_slash', name: 'Wing Slash', type: 'Gale', cat: 'Physical', pwr: 60, acc: 100, pp: 35, desc: 'Clean feathered strike.' },
  { id: 'peck_dive', name: 'Talon Peck', type: 'Gale', cat: 'Physical', pwr: 40, acc: 100, pp: 35, desc: 'Rapid aerial jab.' },
  { id: 'drill_beak', name: 'Spiral Dive', type: 'Gale', cat: 'Physical', pwr: 80, acc: 100, pp: 20, desc: 'Corkscrew swoop at high velocity.' },
  { id: 'hm_glide', name: 'Glide', type: 'Gale', cat: 'Physical', pwr: 90, acc: 95, pp: 15, hm: 'GLIDE', desc: 'HM02: Fast-travel across visited SF Bay hubs & strike from above.' },
  { id: 'air_cutter', name: 'Golden Wind', type: 'Gale', cat: 'Special', pwr: 75, acc: 95, pp: 15, desc: 'Slicing crosswind off Golden Gate.' },
  { id: 'hurricane', name: 'Pacific Gale', type: 'Gale', cat: 'Special', pwr: 110, acc: 75, pp: 10, desc: 'Fierce coastal cyclone.' },
  { id: 'tailwind_rush', name: 'Tailwind', type: 'Gale', cat: 'Status', pwr: 0, acc: 100, pp: 15, stage: ['SELF', 'spd', 2, 1], desc: 'Riding thermals boosts Speed +2.' },
  { id: 'brave_swoop', name: 'Apex Swoop', type: 'Gale', cat: 'Physical', pwr: 115, acc: 100, pp: 10, recoil: 0.3, desc: 'Fearless plummet with heavy recoil.' },
  { id: 'aerial_feint', name: 'Aero Feint', type: 'Gale', cat: 'Physical', pwr: 60, acc: 100, pp: 20, desc: 'Acrobatic strike that never misses.' },

  // MIND (11 moves)
  { id: 'psi_wave', name: 'Psi Ripple', type: 'Mind', cat: 'Special', pwr: 50, acc: 100, pp: 25, desc: 'Telekinetic pulse jostling thoughts.' },
  { id: 'psybeam', name: 'Prism Beam', type: 'Mind', cat: 'Special', pwr: 65, acc: 100, pp: 20, desc: 'Peculiar Stanford-grade psi ray.' },
  { id: 'psychic', name: 'Mind Crush', type: 'Mind', cat: 'Special', pwr: 90, acc: 100, pp: 10, stage: ['FOE', 'spDef', -1, 0.2], desc: 'Overwhelming telekinetic force.' },
  { id: 'hypnosis', name: 'Neural Trance', type: 'Mind', cat: 'Status', pwr: 0, acc: 65, pp: 20, st: ['SLP', 1], desc: 'Induces hypnotic slumber.' },
  { id: 'calm_focus', name: 'Calm Mind', type: 'Mind', cat: 'Status', pwr: 0, acc: 100, pp: 20, stage: ['SELF', 'spAtk', 1, 1], desc: 'Centers mind to raise Sp.Atk.' },
  { id: 'amnesia_wall', name: 'Mind Shield', type: 'Mind', cat: 'Status', pwr: 0, acc: 100, pp: 20, stage: ['SELF', 'spDef', 2, 1], desc: 'Blocks mental noise, raising Sp.Def +2.' },
  { id: 'psycho_cut', name: 'Psi Blade', type: 'Mind', cat: 'Physical', pwr: 70, acc: 100, pp: 20, desc: 'Manifested blade of raw thought.' },
  { id: 'zen_ram', name: 'Zen Pounce', type: 'Mind', cat: 'Physical', pwr: 80, acc: 90, pp: 15, desc: 'Telekinetic headlong lunge.' },
  { id: 'agility_warp', name: 'Blink Warp', type: 'Mind', cat: 'Status', pwr: 0, acc: 100, pp: 30, stage: ['SELF', 'spd', 2, 1], desc: 'Micro-teleportation raises Speed +2.' },
  { id: 'dream_sip', name: 'Dream Siphon', type: 'Mind', cat: 'Special', pwr: 85, acc: 100, pp: 15, drain: 0.5, desc: 'Drains psychic vitality as HP.' },
  { id: 'primal_sync', name: 'Overmind Sync', type: 'Mind', cat: 'Special', pwr: 115, acc: 90, pp: 5, desc: 'Taps directly into alien orbital telemetry.' },

  // SWARM (9 moves)
  { id: 'bug_bite', name: 'Nibble Swarm', type: 'Swarm', cat: 'Physical', pwr: 55, acc: 100, pp: 25, desc: 'Rapid mandibles bite down.' },
  { id: 'pin_missile', name: 'Pin Volley', type: 'Swarm', cat: 'Physical', pwr: 25, acc: 95, pp: 20, multi: [2, 5], desc: 'Fires 2 to 5 glowing needles.' },
  { id: 'leech_fang', name: 'Drain Fang', type: 'Swarm', cat: 'Physical', pwr: 70, acc: 100, pp: 10, drain: 0.5, desc: 'Siphons half the damage back as HP.' },
  { id: 'signal_beam', name: 'Beacon Ray', type: 'Swarm', cat: 'Special', pwr: 75, acc: 100, pp: 15, desc: 'Bioluminescent flashbeam.' },
  { id: 'x_scissor', name: 'X-Scissor', type: 'Swarm', cat: 'Physical', pwr: 80, acc: 100, pp: 15, desc: 'Scything cross-slash.' },
  { id: 'bug_buzz', name: 'Resonance Buzz', type: 'Swarm', cat: 'Special', pwr: 90, acc: 100, pp: 10, stage: ['FOE', 'spDef', -1, 0.15], desc: 'Harmonic wing vibrations shred Sp.Def.' },
  { id: 'silk_snare', name: 'Silk Snare', type: 'Swarm', cat: 'Status', pwr: 0, acc: 95, pp: 40, stage: ['FOE', 'spd', -2, 1], desc: 'Sticky web drops foe Speed by 2.' },
  { id: 'megahorn', name: 'Apex Antler', type: 'Swarm', cat: 'Physical', pwr: 115, acc: 85, pp: 10, desc: 'Brutal chitinous gore.' },
  { id: 'quiver_hum', name: 'Wing Hum', type: 'Swarm', cat: 'Status', pwr: 0, acc: 100, pp: 20, stage: ['SELF', 'spAtk', 1, 1], desc: 'Energizing dance boosts Sp.Atk.' },

  // CRAG (9 moves)
  { id: 'rock_throw', name: 'Cliff Toss', type: 'Crag', cat: 'Physical', pwr: 50, acc: 90, pp: 20, desc: 'Hurls Daly Mesa shale stones.' },
  { id: 'rock_tomb', name: 'Boulder Drop', type: 'Crag', cat: 'Physical', pwr: 60, acc: 95, pp: 15, stage: ['FOE', 'spd', -1, 1], desc: 'Pins foe under rocks, lowering Speed.' },
  { id: 'rock_slide', name: 'Landslide', type: 'Crag', cat: 'Physical', pwr: 75, acc: 90, pp: 10, desc: 'Cascading boulders crush the foe.' },
  { id: 'stone_edge', name: 'Granite Edge', type: 'Crag', cat: 'Physical', pwr: 100, acc: 80, pp: 5, desc: 'High-crit jagged Sierra stone pillars.' },
  { id: 'power_gem', name: 'Quartz Ray', type: 'Crag', cat: 'Special', pwr: 80, acc: 100, pp: 20, desc: 'Refracted alien crystal beam.' },
  { id: 'rock_polish', name: 'Polish Hide', type: 'Crag', cat: 'Status', pwr: 0, acc: 100, pp: 20, stage: ['SELF', 'spd', 2, 1], desc: 'Sheds rough grit to boost Speed +2.' },
  { id: 'head_smash', name: 'Meteor Skull', type: 'Crag', cat: 'Physical', pwr: 130, acc: 80, pp: 5, recoil: 0.35, desc: 'Monumental stone crash with heavy recoil.' },
  { id: 'ancient_roar', name: 'Relic Pulse', type: 'Crag', cat: 'Special', pwr: 60, acc: 100, pp: 10, stage: ['SELF', 'atk', 1, 0.2], desc: 'Pre-terraform mineral surge.' },
  { id: 'rock_blast', name: 'Gravel Burst', type: 'Crag', cat: 'Physical', pwr: 25, acc: 90, pp: 15, multi: [2, 5], desc: 'Pelts 2 to 5 dense granite shards.' },

  // SHADE (8 moves)
  { id: 'shadow_lick', name: 'Spectral Lick', type: 'Shade', cat: 'Physical', pwr: 35, acc: 100, pp: 30, st: ['PAR', 0.3], desc: 'Eerie chill may paralyze.' },
  { id: 'shadow_sneak', name: 'Fog Sneak', type: 'Shade', cat: 'Physical', pwr: 40, acc: 100, pp: 30, pri: 1, desc: 'Strikes first from the foe shadow.' },
  { id: 'night_shade', name: 'Coit Shade', type: 'Shade', cat: 'Special', pwr: 65, acc: 100, pp: 15, desc: 'Mirage of Coit Tower spirits.' },
  { id: 'shadow_claw', name: 'Shadow Claw', type: 'Shade', cat: 'Physical', pwr: 70, acc: 100, pp: 15, desc: 'Slashes with condensed darkness.' },
  { id: 'shadow_ball', name: 'Umbra Sphere', type: 'Shade', cat: 'Special', pwr: 80, acc: 100, pp: 15, stage: ['FOE', 'spDef', -1, 0.2], desc: 'Hurls a dense orb of shadowy fog.' },
  { id: 'hex_howl', name: 'Wraith Howl', type: 'Shade', cat: 'Special', pwr: 75, acc: 100, pp: 10, desc: 'Chilling resonance haunting the arena.' },
  { id: 'phantom_dive', name: 'Phantom Warp', type: 'Shade', cat: 'Physical', pwr: 95, acc: 100, pp: 10, desc: 'Phases through dimensions to ambush.' },
  { id: 'eerie_glare', name: 'Spooky Glare', type: 'Shade', cat: 'Status', pwr: 0, acc: 100, pp: 15, stage: ['FOE', 'spd', -2, 1], desc: 'Terrifying gaze slashes foe Speed.' },

  // APEX (8 moves)
  { id: 'dragon_breath', name: 'Apex Breath', type: 'Apex', cat: 'Special', pwr: 60, acc: 100, pp: 20, st: ['PAR', 0.25], desc: 'Primal vapor that may paralyze.' },
  { id: 'dragon_claw', name: 'Apex Claw', type: 'Apex', cat: 'Physical', pwr: 80, acc: 100, pp: 15, desc: 'Rends steel with draconic talons.' },
  { id: 'dragon_pulse', name: 'Primal Pulse', type: 'Apex', cat: 'Special', pwr: 85, acc: 100, pp: 10, desc: 'Shockwave of pure terraforming energy.' },
  { id: 'dragon_tail', name: 'Titan Tail', type: 'Apex', cat: 'Physical', pwr: 90, acc: 90, pp: 10, desc: 'Sweeping tail slam of immense mass.' },
  { id: 'outrage_fang', name: 'Feral Outrage', type: 'Apex', cat: 'Physical', pwr: 115, acc: 100, pp: 10, desc: 'Unleashes unchecked primal fury.' },
  { id: 'apex_dance', name: 'Primal Dance', type: 'Apex', cat: 'Status', pwr: 0, acc: 100, pp: 20, stage: ['SELF', 'atk', 1, 1], desc: 'Ancestral cadence raises Attack & poise.' },
  { id: 'star_meteor', name: 'Orbital Meteor', type: 'Apex', cat: 'Special', pwr: 130, acc: 90, pp: 5, stage: ['SELF', 'spAtk', -1, 1], desc: 'Calls alien terraforming debris from orbit.' },
  { id: 'terraform_roar', name: 'Terraform Roar', type: 'Apex', cat: 'Special', pwr: 105, acc: 95, pp: 5, desc: 'Signature roar reshaping reality itself.' },
];

export const MOVES_DB: MoveDef[] = MOVE_SEEDS.map((m, i) => ({
  id: m.id,
  index: i + 1,
  name: m.name,
  type: m.type,
  category: m.cat,
  power: m.pwr,
  accuracy: m.acc,
  pp: m.pp,
  priority: m.pri ?? 0,
  statusEffect: m.st ? { status: m.st[0], chance: m.st[1] } : undefined,
  statStage: m.stage
    ? { target: m.stage[0], stat: m.stage[1], delta: m.stage[2], chance: m.stage[3] }
    : undefined,
  drainRatio: m.drain,
  recoilRatio: m.recoil,
  multiHit: m.multi,
  hmAbility: m.hm,
  description: m.desc,
}));

export const MOVE_BY_ID: Record<string, MoveDef> = Object.fromEntries(
  MOVES_DB.map((m) => [m.id, m])
);
