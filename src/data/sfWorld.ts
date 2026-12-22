import type {
  HmAbility,
  TileKind,
  WarpPadLink,
  WildEncounterEntry,
  ZoneBuilding,
  ZoneDef,
  ZoneKind,
  ZonePortal,
  ZoneProp,
} from '../types/core';
import { HUB_LAYOUTS, stampHubLayoutIntoGrid } from './hubLayouts';

/**
 * 8-Bit Terraformed San Francisco Bay Area World Database
 * - 11 Hand-Authored Scrolling Hub Settlements:
 *     - 2 Small Towns (28x20: Pacifica Cove, Sausalito Dockside)
 *     - 8 Major Cities / Islands (36x26)
 *     - 1 Endgame Tournament Hub (36x26: Mt. Tamalpais Apex Spire)
 * - 25 Numbered Connecting Bay Area Routes (32x22)
 * - 10 Multi-Floor Dungeons & Landmarks (34x24)
 */

interface ZoneBlueprint {
  id: string;
  name: string;
  sfLandmark: string;
  kind: ZoneKind;
  region: ZoneDef['region'];
  biome: ZoneDef['biome'];
  bayCoords: { x: number; y: number };
  floors: number;
  isDark?: boolean;
  gymBadgeIndex?: number;
  badgeName?: string;
  unlocksHm?: HmAbility;
  obedienceCap?: number;
  puzzles?: ZoneDef['puzzles'];
  ambientLore: string;
  neighbors: Array<{ dir: 'N' | 'S' | 'E' | 'W'; targetId: string; label: string; requiredBadges?: number; requiredHm?: HmAbility }>;
  encounterIds?: number[];
  levelRange?: [number, number];
}

const BLUEPRINTS: ZoneBlueprint[] = [
  // ================= 2 SMALL TOWNS =================
  {
    id: 'pacifica_cove',
    name: 'Pacifica Cove',
    sfLandmark: 'Pacifica Pier & Coastal Fog Hamlet',
    kind: 'SMALL_TOWN',
    region: 'PACIFICA_COAST',
    biome: 'TOWN',
    bayCoords: { x: 24, y: 67 },
    floors: 1,
    ambientLore: 'Your coastal starting hamlet south of San Francisco. Prof. Lupin runs the Pacifica Bio-Lab monitoring the terraformed Bay.',
    neighbors: [
      { dir: 'N', targetId: 'route_01', label: 'Route 1: Skyline Trail' },
      { dir: 'S', targetId: 'route_13', label: 'Route 13: Highway 1 Bluffs' },
    ],
  },
  {
    id: 'sausalito_dockside',
    name: 'Sausalito Dockside',
    sfLandmark: 'Sausalito Floating Houseboats',
    kind: 'SMALL_TOWN',
    region: 'MARIN_NORTH',
    biome: 'TOWN',
    bayCoords: { x: 30, y: 28 },
    floors: 1,
    ambientLore: 'Quiet mid-game Marin bayside town of floating houseboats and FurryCare healers overlooking the Golden Gate.',
    neighbors: [
      { dir: 'S', targetId: 'route_16', label: 'Route 16: Golden Gate Span' },
      { dir: 'W', targetId: 'route_17', label: 'Route 17: Marin Headlands' },
      { dir: 'E', targetId: 'route_18', label: 'Route 18: Richardson Bay' },
      { dir: 'N', targetId: 'route_24', label: 'Route 24: Dipsea Steps' },
    ],
  },

  // ================= 8 MAJOR CITIES / ISLANDS =================
  {
    id: 'daly_mesa',
    name: 'Daly Mesa',
    sfLandmark: 'Daly City Fog Cliffs & Relic Museum',
    kind: 'MAJOR_CITY',
    region: 'SF_PENINSULA',
    biome: 'CITY',
    bayCoords: { x: 27, y: 58 },
    floors: 1,
    gymBadgeIndex: 1,
    badgeName: 'Shale Badge',
    unlocksHm: 'FLARE',
    obedienceCap: 20,
    ambientLore: 'Badge 1 City perched on fog-carved cliffs. Home to Leader Brockton and the Bay Fossil Museum.',
    neighbors: [
      { dir: 'S', targetId: 'route_01', label: 'Route 1: Skyline Trail' },
      { dir: 'N', targetId: 'route_02', label: 'Route 2: Ocean Beach' },
      { dir: 'W', targetId: 'sutro_caverns', label: 'Sutro Baths Caverns' },
      { dir: 'E', targetId: 'route_10', label: 'Route 10: El Camino Real' },
    ],
  },
  {
    id: 'sf_embarcadero',
    name: 'SF Embarcadero',
    sfLandmark: 'Ferry Building, Pier 39 & Wharf',
    kind: 'MAJOR_CITY',
    region: 'SF_PENINSULA',
    biome: 'CITY',
    bayCoords: { x: 38, y: 45 },
    floors: 1,
    gymBadgeIndex: 2,
    badgeName: 'Riptide Badge',
    unlocksHm: 'SHRED',
    obedienceCap: 30,
    ambientLore: 'Badge 2 Harbor Metropolis. Features Leader Marina, the Ferry Bldg Clockmart, Kira’s Co-Op Loft, Pier 45 Terra-Ark, and Salesforce Tower.',
    neighbors: [
      { dir: 'W', targetId: 'route_03', label: 'Route 3: Presidio Cliffway' },
      { dir: 'E', targetId: 'route_04', label: 'Route 4: Bay Bridge Span' },
      { dir: 'N', targetId: 'ss_jeremiah_ark', label: 'S.S. Jeremiah Terra-Ark' },
      { dir: 'S', targetId: 'salesforce_prism_tower', label: 'Salesforce Prism Tower' },
    ],
  },
  {
    id: 'oakland_merritt',
    name: 'Oakland Merritt',
    sfLandmark: 'Lake Merritt & Port Cranes',
    kind: 'MAJOR_CITY',
    region: 'EAST_BAY',
    biome: 'CITY',
    bayCoords: { x: 58, y: 46 },
    floors: 1,
    gymBadgeIndex: 3,
    badgeName: 'Dynamo Badge',
    unlocksHm: 'GLIDE',
    obedienceCap: 40,
    ambientLore: 'Badge 3 Electric Harbor Hub. Leader Surge-Wolf electrifies Merritt Arena beside the Transbay BART Gloom-Tube.',
    neighbors: [
      { dir: 'W', targetId: 'route_04', label: 'Route 4: Bay Bridge Span' },
      { dir: 'N', targetId: 'route_05', label: 'Route 5: Telegraph Ave' },
      { dir: 'S', targetId: 'route_07', label: 'Route 7: Eastshore Ruins' },
      { dir: 'E', targetId: 'bart_gloom_tube', label: 'Transbay BART Tube' },
    ],
  },
  {
    id: 'berkeley_canopy',
    name: 'Berkeley Canopy',
    sfLandmark: 'UC Campanile & Telegraph Mega-Mart',
    kind: 'MAJOR_CITY',
    region: 'EAST_BAY',
    biome: 'CITY',
    bayCoords: { x: 60, y: 34 },
    floors: 1,
    gymBadgeIndex: 4,
    badgeName: 'Sequoia Badge',
    unlocksHm: 'HEAVE',
    obedienceCap: 50,
    ambientLore: 'Badge 4 Botanical Campus City. Houses Leader Willow-Fox, Telegraph Mega-Mart, Campanile Arcade, and the Chinatown Under-Vault portal.',
    neighbors: [
      { dir: 'S', targetId: 'route_05', label: 'Route 5: Telegraph Ave' },
      { dir: 'E', targetId: 'route_06', label: 'Route 6: Grizzly Peak' },
      { dir: 'N', targetId: 'coit_ossuary_spire', label: 'Coit Ossuary Spire' },
      { dir: 'W', targetId: 'chinatown_undervault', label: 'Chinatown Under-Vault' },
    ],
  },
  {
    id: 'sanjose_basin',
    name: 'San Jose Basin',
    sfLandmark: 'Silicon Valley & Coyote Creek Safari',
    kind: 'MAJOR_CITY',
    region: 'SOUTH_BAY',
    biome: 'CITY',
    bayCoords: { x: 74, y: 84 },
    floors: 1,
    gymBadgeIndex: 5,
    badgeName: 'Bio-Venom Badge',
    unlocksHm: 'SKIM',
    obedienceCap: 65,
    ambientLore: 'Badge 5 South Bay Bio-Hub. Home to Leader Koga-Viper, Coyote Creek Safari Preserve, and the Move Deleter.',
    neighbors: [
      { dir: 'W', targetId: 'route_11', label: 'Route 11: Bayshore Trail' },
      { dir: 'S', targetId: 'route_12', label: 'Route 12: Guadalupe Creek' },
      { dir: 'N', targetId: 'route_21', label: 'Route 21: Fremont Mission' },
      { dir: 'E', targetId: 'route_14', label: 'Route 14: Half Moon Marsh' },
    ],
  },
  {
    id: 'paloalto_citadel',
    name: 'Palo Alto Citadel',
    sfLandmark: 'Sand Hill Psi Spire & Bay Fighting Dojo',
    kind: 'MAJOR_CITY',
    region: 'SOUTH_BAY',
    biome: 'CITY',
    bayCoords: { x: 54, y: 74 },
    floors: 1,
    gymBadgeIndex: 6,
    badgeName: 'Psi-Prism Badge',
    obedienceCap: 75,
    ambientLore: 'Badge 6 Psychic Tech Hub. Features Leader Sabrina-Fen and the optional Bay Fighting Dojo mini-boss.',
    neighbors: [
      { dir: 'N', targetId: 'route_10', label: 'Route 10: El Camino Real' },
      { dir: 'E', targetId: 'route_09', label: 'Route 9: Dumbarton Flats' },
      { dir: 'S', targetId: 'route_11', label: 'Route 11: Bayshore Trail' },
      { dir: 'W', targetId: 'route_15', label: 'Route 15: San Mateo Bridge' },
    ],
  },
  {
    id: 'alcatraz_atoll',
    name: 'Alcatraz Atoll',
    sfLandmark: 'Volcanic Alcatraz Island & Fossil Cloning Lab',
    kind: 'MAJOR_CITY',
    region: 'BAY_ISLANDS',
    biome: 'COAST',
    bayCoords: { x: 42, y: 34 },
    floors: 1,
    gymBadgeIndex: 7,
    badgeName: 'Cinder Badge',
    obedienceCap: 85,
    ambientLore: 'Badge 7 Island Fortress heated by geothermal vents. Houses Leader Blaine-Puma, Fossil Cloner, and Name Rater.',
    neighbors: [
      { dir: 'N', targetId: 'route_19', label: 'Route 19: Alcatraz Strait' },
      { dir: 'E', targetId: 'route_20', label: 'Route 20: Treasure Island' },
      { dir: 'W', targetId: 'farallon_seacaves', label: 'Farallon Sea-Caves' },
    ],
  },
  {
    id: 'sf_twinpeaks',
    name: 'SF Twin Peaks',
    sfLandmark: 'Twin Peaks Overlook & Sutro Tower Bastion',
    kind: 'MAJOR_CITY',
    region: 'SF_PENINSULA',
    biome: 'CITY',
    bayCoords: { x: 31, y: 50 },
    floors: 1,
    gymBadgeIndex: 8,
    badgeName: 'Apex Badge',
    obedienceCap: 100,
    ambientLore: 'Badge 8 Summit Citadel beneath Sutro Tower. Director Kael’s final secret Arena tests trainers before Mount Tamalpais.',
    neighbors: [
      { dir: 'E', targetId: 'route_22', label: 'Route 22: Twin Peaks Ascent' },
      { dir: 'S', targetId: 'hunters_voltaic_reactor', label: 'Hunters Point Reactor' },
      { dir: 'N', targetId: 'route_16', label: 'Route 16: Golden Gate Span' },
      { dir: 'W', targetId: 'route_03', label: 'Route 3: Presidio Cliffway' },
    ],
  },

  // ================= 1 ENDGAME HUB =================
  {
    id: 'mttam_apex_spire',
    name: 'Mt. Tam Apex Spire',
    sfLandmark: 'Mount Tamalpais Orbital Coliseum',
    kind: 'ENDGAME_HUB',
    region: 'MARIN_NORTH',
    biome: 'COLISEUM',
    bayCoords: { x: 24, y: 12 },
    floors: 1,
    ambientLore: 'Endgame Tournament Hub crowning Mount Tamalpais. Heal, stock up, and enter the 5-boss consecutive Primal Gauntlet with no return!',
    neighbors: [
      { dir: 'S', targetId: 'caldecott_victory_conduit', label: 'Caldecott Victory Conduit' },
      { dir: 'E', targetId: 'route_25', label: 'Route 25: Tamalpais Ridge' },
    ],
  },

  // ================= 25 CONNECTING BAY AREA ROUTES =================
  {
    id: 'route_01', name: 'Route 1: Skyline Trail', sfLandmark: 'Skyline Blvd Coastal Ridge',
    kind: 'ROUTE', region: 'PACIFICA_COAST', biome: 'FOREST', bayCoords: { x: 25, y: 63 }, floors: 1,
    puzzles: ['ONE_WAY_LEDGES'], encounterIds: [16, 19, 10, 13], levelRange: [2, 5],
    ambientLore: 'Winding fog-draped coastal trail connecting Pacifica Cove to Daly Mesa with jumpable one-way ledges.',
    neighbors: [{ dir: 'S', targetId: 'pacifica_cove', label: 'Pacifica Cove' }, { dir: 'N', targetId: 'daly_mesa', label: 'Daly Mesa' }],
  },
  {
    id: 'route_02', name: 'Route 2: Ocean Beach', sfLandmark: 'Great Highway & Golden Gate Park Edge',
    kind: 'ROUTE', region: 'SF_PENINSULA', biome: 'COAST', bayCoords: { x: 24, y: 52 }, floors: 1,
    puzzles: ['CUT_VINES', 'ONE_WAY_LEDGES'], encounterIds: [16, 19, 25, 29, 32, 27], levelRange: [4, 8],
    ambientLore: 'Breezy coastal stretch linking Daly Mesa to Muir Sporewood and the Presidio.',
    neighbors: [{ dir: 'S', targetId: 'daly_mesa', label: 'Daly Mesa' }, { dir: 'N', targetId: 'muir_sporewood', label: 'Muir Sporewood' }, { dir: 'E', targetId: 'route_03', label: 'Route 3: Presidio Cliffway' }],
  },
  {
    id: 'route_03', name: 'Route 3: Presidio Cliffway', sfLandmark: 'Golden Gate Park to Presidio',
    kind: 'ROUTE', region: 'SF_PENINSULA', biome: 'FOREST', bayCoords: { x: 31, y: 45 }, floors: 1,
    puzzles: ['ONE_WAY_LEDGES'], encounterIds: [21, 39, 56, 23, 27, 128], levelRange: [7, 12],
    ambientLore: 'Cypress-lined bluff trail teeming with Scout Pups and wild Furries.',
    neighbors: [{ dir: 'W', targetId: 'route_02', label: 'Route 2: Ocean Beach' }, { dir: 'E', targetId: 'sf_embarcadero', label: 'SF Embarcadero' }, { dir: 'N', targetId: 'route_16', label: 'Route 16: Golden Gate Span' }, { dir: 'S', targetId: 'sf_twinpeaks', label: 'SF Twin Peaks' }],
  },
  {
    id: 'route_04', name: 'Route 4: Bay Bridge Span', sfLandmark: 'SF and Oakland Bay Bridge',
    kind: 'ROUTE', region: 'BAY_ISLANDS', biome: 'BRIDGE', bayCoords: { x: 48, y: 45 }, floors: 1,
    puzzles: ['ONE_WAY_LEDGES'], encounterIds: [23, 27, 21, 81, 100], levelRange: [11, 16],
    ambientLore: 'Double-deck terraformed suspension bridge connecting SF Embarcadero to Treasure Island and Oakland.',
    neighbors: [{ dir: 'W', targetId: 'sf_embarcadero', label: 'SF Embarcadero' }, { dir: 'E', targetId: 'oakland_merritt', label: 'Oakland Merritt' }, { dir: 'N', targetId: 'route_20', label: 'Route 20: Treasure Island' }],
  },
  {
    id: 'route_05', name: 'Route 5: Telegraph Ave', sfLandmark: 'Telegraph Avenue Corridor',
    kind: 'ROUTE', region: 'EAST_BAY', biome: 'CITY', bayCoords: { x: 59, y: 40 }, floors: 1,
    puzzles: ['CUT_VINES'], encounterIds: [43, 69, 52, 56, 16, 25], levelRange: [14, 19],
    ambientLore: 'Bustling East Bay avenue overgrown with luminous alien redwood vines.',
    neighbors: [{ dir: 'S', targetId: 'oakland_merritt', label: 'Oakland Merritt' }, { dir: 'N', targetId: 'berkeley_canopy', label: 'Berkeley Canopy' }],
  },
  {
    id: 'route_06', name: 'Route 6: Grizzly Peak', sfLandmark: 'Grizzly Peak Scenic Overlook',
    kind: 'ROUTE', region: 'EAST_BAY', biome: 'FOREST', bayCoords: { x: 68, y: 34 }, floors: 1,
    puzzles: ['ONE_WAY_LEDGES'], encounterIds: [37, 58, 56, 22, 74], levelRange: [17, 23],
    ambientLore: 'Panoramic hillside ridge overlooking the entire SF skyline, frequented by Ember & Brawn Furries.',
    neighbors: [{ dir: 'W', targetId: 'berkeley_canopy', label: 'Berkeley Canopy' }, { dir: 'S', targetId: 'bart_gloom_tube', label: 'Transbay BART Tube' }],
  },
  {
    id: 'route_07', name: 'Route 7: Eastshore Ruins', sfLandmark: 'I-880 Terraformed Overpass',
    kind: 'ROUTE', region: 'EAST_BAY', biome: 'TECH', bayCoords: { x: 61, y: 55 }, floors: 1,
    puzzles: ['CUT_VINES'], encounterIds: [20, 88, 109, 58, 37, 81], levelRange: [18, 24],
    ambientLore: 'Cracked freeway columns reclaimed by bio-luminescent lichen and roaming Biker Claws.',
    neighbors: [{ dir: 'N', targetId: 'oakland_merritt', label: 'Oakland Merritt' }, { dir: 'W', targetId: 'route_08', label: 'Route 8: Alameda Estuary' }, { dir: 'S', targetId: 'route_21', label: 'Route 21: Fremont Mission' }],
  },
  {
    id: 'route_08', name: 'Route 8: Alameda Estuary', sfLandmark: 'Alameda Island Channel',
    kind: 'ROUTE', region: 'EAST_BAY', biome: 'COAST', bayCoords: { x: 52, y: 55 }, floors: 1,
    puzzles: ['SURF_CURRENTS'], encounterIds: [54, 60, 72, 118, 129], levelRange: [19, 25],
    ambientLore: 'Brackish coastal waterway teeming with Tide Furries and Bay anglers.',
    neighbors: [{ dir: 'E', targetId: 'route_07', label: 'Route 7: Eastshore Ruins' }, { dir: 'S', targetId: 'route_15', label: 'Route 15: San Mateo Bridge' }],
  },
  {
    id: 'route_09', name: 'Route 9: Dumbarton Flats', sfLandmark: 'Dumbarton Salt Ponds & Bridge',
    kind: 'ROUTE', region: 'SOUTH_BAY', biome: 'COAST', bayCoords: { x: 63, y: 70 }, floors: 1,
    puzzles: ['CUT_VINES'], encounterIds: [23, 27, 98, 100, 72], levelRange: [22, 28],
    ambientLore: 'Pink alien-mineral salt marshes linking Fremont hills to Palo Alto Citadel.',
    neighbors: [{ dir: 'W', targetId: 'paloalto_citadel', label: 'Palo Alto Citadel' }, { dir: 'N', targetId: 'route_21', label: 'Route 21: Fremont Mission' }],
  },
  {
    id: 'route_10', name: 'Route 10: El Camino Real', sfLandmark: 'Historic Peninsula Highway',
    kind: 'ROUTE', region: 'SF_PENINSULA', biome: 'CITY', bayCoords: { x: 40, y: 65 }, floors: 1,
    puzzles: ['ONE_WAY_LEDGES'], encounterIds: [50, 63, 17, 52, 56], levelRange: [18, 25],
    ambientLore: 'Long Peninsula corridor connecting Daly Mesa straight down into Palo Alto Citadel.',
    neighbors: [{ dir: 'N', targetId: 'daly_mesa', label: 'Daly Mesa' }, { dir: 'S', targetId: 'paloalto_citadel', label: 'Palo Alto Citadel' }, { dir: 'E', targetId: 'route_15', label: 'Route 15: San Mateo Bridge' }],
  },
  {
    id: 'route_11', name: 'Route 11: Bayshore Trail', sfLandmark: 'Bayshore Wetland Bikeway',
    kind: 'ROUTE', region: 'SOUTH_BAY', biome: 'FOREST', bayCoords: { x: 64, y: 79 }, floors: 1,
    puzzles: ['ONE_WAY_LEDGES'], encounterIds: [84, 96, 48, 24, 28], levelRange: [24, 30],
    ambientLore: 'Wind-swept tech-campus wetlands patrolled by Psychics and Bug-Snarers.',
    neighbors: [{ dir: 'W', targetId: 'paloalto_citadel', label: 'Palo Alto Citadel' }, { dir: 'E', targetId: 'sanjose_basin', label: 'San Jose Basin' }],
  },
  {
    id: 'route_12', name: 'Route 12: Guadalupe Creek', sfLandmark: 'Guadalupe River & Coyote Safari',
    kind: 'ROUTE', region: 'SOUTH_BAY', biome: 'FOREST', bayCoords: { x: 74, y: 92 }, floors: 1,
    puzzles: ['CUT_VINES'], encounterIds: [102, 111, 113, 115, 123, 127, 147], levelRange: [26, 33],
    ambientLore: 'Lush South Bay Safari preserve bursting with rare Furries and SKU exclusives!',
    neighbors: [{ dir: 'N', targetId: 'sanjose_basin', label: 'San Jose Basin' }],
  },
  {
    id: 'route_13', name: 'Route 13: Highway 1 Bluffs', sfLandmark: 'Devil’s Slide Coastal Road',
    kind: 'ROUTE', region: 'PACIFICA_COAST', biome: 'COAST', bayCoords: { x: 22, y: 76 }, floors: 1,
    puzzles: ['ONE_WAY_LEDGES'], encounterIds: [114, 143, 17, 72, 120], levelRange: [24, 31],
    ambientLore: 'Dramatic ocean cliff highway where a giant Snoozebear naps in the middle of the asphalt.',
    neighbors: [{ dir: 'N', targetId: 'pacifica_cove', label: 'Pacifica Cove' }, { dir: 'S', targetId: 'route_14', label: 'Route 14: Half Moon Marsh' }],
  },
  {
    id: 'route_14', name: 'Route 14: Half Moon Marsh', sfLandmark: 'Half Moon Bay Pumpkin Marsh',
    kind: 'ROUTE', region: 'PACIFICA_COAST', biome: 'COAST', bayCoords: { x: 36, y: 86 }, floors: 1,
    puzzles: ['CUT_VINES', 'SURF_CURRENTS'], encounterIds: [90, 98, 108, 120, 61, 49], levelRange: [26, 33],
    ambientLore: 'Misty coastal marsh linking Highway 1 inland across the Santa Cruz ridge to San Jose.',
    neighbors: [{ dir: 'W', targetId: 'route_13', label: 'Route 13: Highway 1 Bluffs' }, { dir: 'E', targetId: 'sanjose_basin', label: 'San Jose Basin' }],
  },
  {
    id: 'route_15', name: 'Route 15: San Mateo Bridge', sfLandmark: 'San Mateo to Hayward Causeway',
    kind: 'ROUTE', region: 'BAY_ISLANDS', biome: 'BRIDGE', bayCoords: { x: 48, y: 63 }, floors: 1,
    puzzles: ['ONE_WAY_LEDGES'], encounterIds: [22, 85, 101, 20, 110], levelRange: [25, 32],
    ambientLore: 'High-speed cycling causeway favored by Bay Area Biker Claws.',
    neighbors: [{ dir: 'N', targetId: 'route_08', label: 'Route 8: Alameda Estuary' }, { dir: 'W', targetId: 'route_10', label: 'Route 10: El Camino Real' }, { dir: 'S', targetId: 'paloalto_citadel', label: 'Palo Alto Citadel' }],
  },
  {
    id: 'route_16', name: 'Route 16: Golden Gate Span', sfLandmark: 'Golden Gate Bridge Crossing',
    kind: 'ROUTE', region: 'MARIN_NORTH', biome: 'BRIDGE', bayCoords: { x: 31, y: 36 }, floors: 1,
    puzzles: ['ONE_WAY_LEDGES'], encounterIds: [17, 22, 82, 58, 37], levelRange: [28, 35],
    ambientLore: 'Iconic international-orange suspension bridge spanning the foggy strait between SF and Marin.',
    neighbors: [{ dir: 'S', targetId: 'route_03', label: 'Route 3: Presidio Cliffway' }, { dir: 'N', targetId: 'sausalito_dockside', label: 'Sausalito Dockside' }, { dir: 'E', targetId: 'sf_twinpeaks', label: 'SF Twin Peaks' }],
  },
  {
    id: 'route_17', name: 'Route 17: Marin Headlands', sfLandmark: 'Hawk Hill & Battery Spencer',
    kind: 'ROUTE', region: 'MARIN_NORTH', biome: 'FOREST', bayCoords: { x: 20, y: 31 }, floors: 1,
    puzzles: ['ONE_WAY_LEDGES', 'CUT_VINES'], encounterIds: [18, 22, 78, 59, 38], levelRange: [30, 37],
    ambientLore: 'Wind-carved cliffs overlooking the Golden Gate where soaring Avian Furries train.',
    neighbors: [{ dir: 'E', targetId: 'sausalito_dockside', label: 'Sausalito Dockside' }, { dir: 'N', targetId: 'route_23', label: 'Route 23: Stinson Shore' }],
  },
  {
    id: 'route_18', name: 'Route 18: Richardson Bay', sfLandmark: 'Tiburon & Angel Island Strait',
    kind: 'ROUTE', region: 'BAY_ISLANDS', biome: 'COAST', bayCoords: { x: 38, y: 28 }, floors: 1,
    puzzles: ['SURF_CURRENTS'], encounterIds: [72, 73, 79, 86, 116], levelRange: [30, 37],
    ambientLore: 'Calm northern bay waters requiring HM03 Skim to reach Alcatraz Strait.',
    neighbors: [{ dir: 'W', targetId: 'sausalito_dockside', label: 'Sausalito Dockside' }, { dir: 'S', targetId: 'route_19', label: 'Route 19: Alcatraz Strait' }],
  },
  {
    id: 'route_19', name: 'Route 19: Alcatraz Strait', sfLandmark: 'Swift Tidal Currents to The Rock',
    kind: 'ROUTE', region: 'BAY_ISLANDS', biome: 'COAST', bayCoords: { x: 42, y: 31 }, floors: 1,
    puzzles: ['SURF_CURRENTS'], encounterIds: [73, 87, 99, 121, 130], levelRange: [33, 40],
    ambientLore: 'Turbulent icy currents swirling around volcanic Alcatraz Atoll.',
    neighbors: [{ dir: 'N', targetId: 'route_18', label: 'Route 18: Richardson Bay' }, { dir: 'S', targetId: 'alcatraz_atoll', label: 'Alcatraz Atoll' }],
  },
  {
    id: 'route_20', name: 'Route 20: Treasure Island', sfLandmark: 'Treasure Island Mid-Bay Causeway',
    kind: 'ROUTE', region: 'BAY_ISLANDS', biome: 'COAST', bayCoords: { x: 48, y: 37 }, floors: 1,
    puzzles: ['SURF_CURRENTS'], encounterIds: [80, 117, 125, 126, 82], levelRange: [34, 41],
    ambientLore: 'Half-submerged island ruins linking Alcatraz Atoll back to the Bay Bridge.',
    neighbors: [{ dir: 'W', targetId: 'alcatraz_atoll', label: 'Alcatraz Atoll' }, { dir: 'S', targetId: 'route_04', label: 'Route 4: Bay Bridge Span' }],
  },
  {
    id: 'route_21', name: 'Route 21: Fremont Mission', sfLandmark: 'Mission Peak Foothills',
    kind: 'ROUTE', region: 'EAST_BAY', biome: 'FOREST', bayCoords: { x: 69, y: 66 }, floors: 1,
    puzzles: ['BOULDER_SWITCH', 'ONE_WAY_LEDGES'], encounterIds: [31, 34, 77, 112, 57], levelRange: [32, 39],
    ambientLore: 'Steep East Bay foothills populated by powerful stag and boar Furries.',
    neighbors: [{ dir: 'N', targetId: 'route_07', label: 'Route 7: Eastshore Ruins' }, { dir: 'W', targetId: 'route_09', label: 'Route 9: Dumbarton Flats' }, { dir: 'S', targetId: 'sanjose_basin', label: 'San Jose Basin' }],
  },
  {
    id: 'route_22', name: 'Route 22: Twin Peaks Ascent', sfLandmark: 'Twin Peaks Figure-8 Switchbacks',
    kind: 'ROUTE', region: 'SF_PENINSULA', biome: 'FOREST', bayCoords: { x: 35, y: 50 }, floors: 1,
    puzzles: ['ONE_WAY_LEDGES'], encounterIds: [36, 53, 59, 38, 128], levelRange: [36, 43],
    ambientLore: 'Fog-whipped switchback roads climbing up to SF Twin Peaks Bastion.',
    neighbors: [{ dir: 'W', targetId: 'sf_twinpeaks', label: 'SF Twin Peaks' }, { dir: 'E', targetId: 'sf_embarcadero', label: 'SF Embarcadero' }],
  },
  {
    id: 'route_23', name: 'Route 23: Stinson Shore', sfLandmark: 'Stinson Beach & Bolinas Lagoon',
    kind: 'ROUTE', region: 'MARIN_NORTH', biome: 'COAST', bayCoords: { x: 18, y: 22 }, floors: 1,
    puzzles: ['SURF_CURRENTS'], encounterIds: [87, 91, 131, 148, 73], levelRange: [38, 45],
    ambientLore: 'Remote Pacific beach curving north toward the base of Mount Tamalpais.',
    neighbors: [{ dir: 'S', targetId: 'route_17', label: 'Route 17: Marin Headlands' }, { dir: 'E', targetId: 'route_24', label: 'Route 24: Dipsea Steps' }],
  },
  {
    id: 'route_24', name: 'Route 24: Dipsea Steps', sfLandmark: '676 Redwood Stairs to Tamalpais',
    kind: 'ROUTE', region: 'MARIN_NORTH', biome: 'FOREST', bayCoords: { x: 27, y: 21 }, floors: 1,
    puzzles: ['ONE_WAY_LEDGES', 'CUT_VINES'], encounterIds: [3, 45, 71, 103, 148], levelRange: [40, 47],
    ambientLore: 'Steep redwood staircases climbing from Sausalito straight toward Victory Conduit.',
    neighbors: [{ dir: 'S', targetId: 'sausalito_dockside', label: 'Sausalito Dockside' }, { dir: 'W', targetId: 'route_23', label: 'Route 23: Stinson Shore' }, { dir: 'N', targetId: 'caldecott_victory_conduit', label: 'Caldecott Victory Conduit', requiredBadges: 8 }],
  },
  {
    id: 'route_25', name: 'Route 25: Tamalpais Ridge', sfLandmark: 'East Peak Fire Road',
    kind: 'ROUTE', region: 'MARIN_NORTH', biome: 'FOREST', bayCoords: { x: 32, y: 12 }, floors: 1,
    puzzles: ['BOULDER_SWITCH'], encounterIds: [18, 78, 112, 142, 149], levelRange: [44, 52],
    ambientLore: 'Cloud-piercing summit ridge overlooking all 9 Bay Area counties and the San Andreas Abyss.',
    neighbors: [{ dir: 'W', targetId: 'mttam_apex_spire', label: 'Mt. Tam Apex Spire' }],
  },

  // ================= 10 MULTI-FLOOR DUNGEONS =================
  {
    id: 'muir_sporewood', name: 'Muir Sporewood', sfLandmark: 'Terraformed Muir Woods Redwoods',
    kind: 'DUNGEON', region: 'SF_PENINSULA', biome: 'FOREST', bayCoords: { x: 22, y: 45 }, floors: 1,
    puzzles: ['CUT_VINES'], encounterIds: [10, 11, 13, 14, 25, 1], levelRange: [4, 9],
    ambientLore: 'Towering glowing redwood canopy maze teeming with Swarm Furries and wild Sparkorgi.',
    neighbors: [{ dir: 'S', targetId: 'route_02', label: 'Route 2: Ocean Beach' }],
  },
  {
    id: 'sutro_caverns', name: 'Sutro Baths Caverns', sfLandmark: 'Flooded Cliffside Ruins & Tunnels',
    kind: 'DUNGEON', region: 'SF_PENINSULA', biome: 'CAVE', bayCoords: { x: 18, y: 56 }, floors: 2,
    puzzles: ['BOULDER_SWITCH'], encounterIds: [41, 46, 74, 35, 95], levelRange: [8, 14],
    ambientLore: '2-floor sea-cave beneath Sutro Baths hiding alien lunar crystals and the Sutro Fossils.',
    neighbors: [{ dir: 'E', targetId: 'daly_mesa', label: 'Daly Mesa' }],
  },
  {
    id: 'ss_jeremiah_ark', name: 'S.S. Jeremiah Terra-Ark', sfLandmark: 'Pier 45 Crashed Alien Barge',
    kind: 'DUNGEON', region: 'SF_PENINSULA', biome: 'TECH', bayCoords: { x: 38, y: 40 }, floors: 2,
    puzzles: ['SWITCH_DOORS'], encounterIds: [19, 81, 100, 129], levelRange: [15, 21],
    ambientLore: '2-deck docked Liberty-ship fused with alien plating; Captain awards HM01 Shred after the Rival bout.',
    neighbors: [{ dir: 'S', targetId: 'sf_embarcadero', label: 'SF Embarcadero' }],
  },
  {
    id: 'bart_gloom_tube', name: 'Transbay BART Tube', sfLandmark: 'Dark Submerged Rail Tunnel',
    kind: 'DUNGEON', region: 'EAST_BAY', biome: 'CAVE', bayCoords: { x: 66, y: 46 }, floors: 2,
    isDark: true, puzzles: ['DARK_MAZE', 'BOULDER_SWITCH'], encounterIds: [41, 51, 66, 74, 95], levelRange: [17, 23],
    ambientLore: '2-floor pitch-black Transbay rail tunnel requiring HM05 Flare to navigate safely.',
    neighbors: [{ dir: 'W', targetId: 'oakland_merritt', label: 'Oakland Merritt' }, { dir: 'N', targetId: 'route_06', label: 'Route 6: Grizzly Peak' }],
  },
  {
    id: 'coit_ossuary_spire', name: 'Coit Ossuary Spire', sfLandmark: 'Haunted Art-Deco Telegraph Hill Tower',
    kind: 'DUNGEON', region: 'EAST_BAY', biome: 'CAVE', bayCoords: { x: 56, y: 26 }, floors: 5,
    puzzles: ['WARP_PADS'], encounterIds: [92, 93, 104, 105], levelRange: [22, 29],
    ambientLore: '5-floor fog-shrouded spire haunted by Shade Furries; requires Coit Spirit Lens at the summit.',
    neighbors: [{ dir: 'S', targetId: 'berkeley_canopy', label: 'Berkeley Canopy' }],
  },
  {
    id: 'chinatown_undervault', name: 'Chinatown Under-Vault', sfLandmark: 'X-Team Hidden Arcade Base',
    kind: 'DUNGEON', region: 'EAST_BAY', biome: 'TECH', bayCoords: { x: 52, y: 34 }, floors: 4,
    puzzles: ['WARP_PADS', 'SWITCH_DOORS'], encounterIds: [20, 42, 52, 88, 109], levelRange: [24, 32],
    ambientLore: '4-floor subterranean X-Team hideout protected by directional warp tiles and laser doors.',
    neighbors: [{ dir: 'E', targetId: 'berkeley_canopy', label: 'Berkeley Canopy' }],
  },
  {
    id: 'salesforce_prism_tower', name: 'Salesforce Prism Tower', sfLandmark: '61-Story Terraformed Glass Spire',
    kind: 'DUNGEON', region: 'SF_PENINSULA', biome: 'TECH', bayCoords: { x: 40, y: 50 }, floors: 8,
    puzzles: ['WARP_PADS', 'SWITCH_DOORS'], encounterIds: [82, 97, 137, 110, 64], levelRange: [29, 38],
    ambientLore: '8-floor corporate tower seized by Director Kael to hijack the System AI antenna.',
    neighbors: [{ dir: 'N', targetId: 'sf_embarcadero', label: 'SF Embarcadero' }],
  },
  {
    id: 'farallon_seacaves', name: 'Farallon Sea-Caves', sfLandmark: 'Icy Pacific Island Caverns',
    kind: 'DUNGEON', region: 'BAY_ISLANDS', biome: 'CAVE', bayCoords: { x: 10, y: 38 }, floors: 4,
    puzzles: ['BOULDER_SWITCH', 'SURF_CURRENTS'], encounterIds: [86, 87, 91, 80, 117, 144], levelRange: [35, 44],
    ambientLore: '4-floor glacial cavern requiring HM04 Heave boulder drops to reach Legendary #144 Cryogryph!',
    neighbors: [{ dir: 'E', targetId: 'alcatraz_atoll', label: 'Alcatraz Atoll' }],
  },
  {
    id: 'hunters_voltaic_reactor', name: 'Hunters Point Reactor', sfLandmark: 'Derelict Bay Power Plant',
    kind: 'DUNGEON', region: 'SF_PENINSULA', biome: 'TECH', bayCoords: { x: 42, y: 58 }, floors: 2,
    puzzles: ['SWITCH_DOORS'], encounterIds: [26, 81, 82, 100, 101, 125, 145], levelRange: [36, 46],
    ambientLore: 'Optional 2-floor high-voltage dungeon humming with alien coils and housing Legendary #145 Voltraptor!',
    neighbors: [{ dir: 'N', targetId: 'sf_twinpeaks', label: 'SF Twin Peaks' }],
  },
  {
    id: 'caldecott_victory_conduit', name: 'Caldecott Victory Conduit', sfLandmark: 'Endgame Boulder-Switch Tunnel',
    kind: 'DUNGEON', region: 'MARIN_NORTH', biome: 'CAVE', bayCoords: { x: 24, y: 17 }, floors: 3,
    puzzles: ['BOULDER_SWITCH', 'SWITCH_DOORS', 'WARP_PADS'], encounterIds: [42, 67, 75, 112, 105, 146, 150, 151], levelRange: [44, 56],
    ambientLore: '3-floor final boulder-switch gauntlet leading to Mt. Tamalpais Apex Spire, plus the San Andreas Abyss wing!',
    neighbors: [
      { dir: 'S', targetId: 'route_24', label: 'Route 24: Dipsea Steps' },
      { dir: 'N', targetId: 'mttam_apex_spire', label: 'Mt. Tam Apex Spire' },
    ],
  },
];

function getZoneDimensions(bp: ZoneBlueprint): { width: number; height: number } {
  if (HUB_LAYOUTS[bp.id]) {
    return { width: HUB_LAYOUTS[bp.id].width, height: HUB_LAYOUTS[bp.id].height };
  }
  if (bp.kind === 'ROUTE') return { width: 32, height: 22 };
  if (bp.kind === 'DUNGEON') return { width: 34, height: 24 };
  return { width: 28, height: 20 };
}

const DIM_BY_ID: Record<string, { width: number; height: number }> = Object.fromEntries(
  BLUEPRINTS.map((bp) => [bp.id, getZoneDimensions(bp)])
);

function buildZoneGeometry(bp: ZoneBlueprint): {
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  tiles: TileKind[][];
  buildings: ZoneBuilding[];
  portals: ZonePortal[];
  warpPads: WarpPadLink[];
  props: ZoneProp[];
} {
  const hub = HUB_LAYOUTS[bp.id];
  const { width: W, height: H } = getZoneDimensions(bp);
  const midX = Math.floor(W / 2) - 1;
  const midY = Math.floor(H / 2) - 1;

  let tiles: TileKind[][];
  let buildings: ZoneBuilding[] = [];
  let props: ZoneProp[] = [];
  let spawnX = midX;
  let spawnY = midY + 1;
  const warpPads: WarpPadLink[] = [];

  if (hub) {
    const stamped = stampHubLayoutIntoGrid(hub);
    tiles = stamped.tiles;
    buildings = stamped.buildings;
    props = stamped.props;
    spawnX = hub.spawnX;
    spawnY = hub.spawnY;
  } else {
    const baseFloor: TileKind =
      bp.biome === 'CAVE'
        ? bp.isDark
          ? 'DARK_FLOOR'
          : 'FLOOR_CAVE'
        : bp.biome === 'TECH'
        ? 'FLOOR_TECH'
        : bp.biome === 'BRIDGE'
        ? 'BRIDGE'
        : bp.biome === 'COAST'
        ? 'SAND'
        : 'GRASS';

    const borderTile: TileKind =
      bp.biome === 'CAVE' || bp.biome === 'TECH' || bp.biome === 'COLISEUM'
        ? 'WALL'
        : bp.biome === 'COAST' || bp.biome === 'BRIDGE'
        ? 'WATER'
        : 'TREE';

    tiles = Array.from({ length: H }, (_, y) =>
      Array.from({ length: W }, (_, x) =>
        x === 0 || x === W - 1 || y === 0 || y === H - 1 ? borderTile : baseFloor
      )
    );

    const roadTile: TileKind =
      bp.biome === 'BRIDGE'
        ? 'BRIDGE'
        : bp.biome === 'CAVE'
        ? 'FLOOR_CAVE'
        : bp.biome === 'TECH'
        ? 'FLOOR_TECH'
        : 'PATH';

    for (let x = 1; x < W - 1; x++) {
      tiles[midY][x] = roadTile;
      tiles[midY + 1][x] = roadTile;
    }
    for (let y = 1; y < H - 1; y++) {
      tiles[y][midX] = roadTile;
      tiles[y][midX + 1] = roadTile;
    }

    let zHash = 0;
    for (let i = 0; i < bp.id.length; i++) zHash = (zHash * 31 + bp.id.charCodeAt(i)) >>> 0;

    if (bp.kind === 'ROUTE') {
      const variant = zHash % 4;
      if (bp.biome === 'BRIDGE') {
        for (let y = 1; y < H - 1; y++) {
          for (let x = 1; x < W - 1; x++) {
            tiles[y][x] = y >= midY - 2 && y <= midY + 3 ? 'BRIDGE' : 'WATER';
          }
        }
        for (let y = 1; y < H - 1; y++) {
          tiles[y][midX] = 'BRIDGE';
          tiles[y][midX + 1] = 'BRIDGE';
        }
        for (let x = 4; x <= 10; x++) tiles[midY - 2][x] = 'TALL_GRASS';
        for (let x = W - 11; x <= W - 5; x++) tiles[midY + 3][x] = 'TALL_GRASS';
        props.push(
          { id: `${bp.id}_p1`, kind: 'PIER_PILING', x: 6, y: midY - 4 },
          { id: `${bp.id}_p2`, kind: 'PIER_PILING', x: W - 7, y: midY - 4 },
          { id: `${bp.id}_lm`, kind: 'LAMP', x: midX - 2, y: midY - 2 },
          { id: `${bp.id}_lm2`, kind: 'LAMP', x: midX + 3, y: midY + 3 }
        );
      } else if (variant === 0) {
        for (let y = 3; y <= 8; y++) for (let x = 3; x <= 12; x++) tiles[y][x] = 'TALL_GRASS';
        for (let y = 13; y <= 18; y++) for (let x = 19; x <= 28; x++) tiles[y][x] = 'TALL_GRASS';
        tiles[5][5] = 'TREE';
        tiles[6][6] = 'TREE';
        tiles[15][24] = 'TREE';
        props.push(
          { id: `${bp.id}_st1`, kind: 'REDWOOD_STUMP', x: 18, y: 5 },
          { id: `${bp.id}_fl1`, kind: 'FLOWERBED', x: 10, y: 14 },
          { id: `${bp.id}_bn1`, kind: 'BENCH', x: midX + 2, y: midY - 2 }
        );
      } else if (variant === 1) {
        for (let y = 3; y <= 8; y++) for (let x = 19; x <= 28; x++) tiles[y][x] = 'TALL_GRASS';
        for (let y = 14; y <= 19; y++) for (let x = 3; x <= 11; x++) tiles[y][x] = 'TALL_GRASS';
        for (let y = 2; y <= 7; y++) for (let x = 2; x <= 6; x++) tiles[y][x] = 'SAND';
        props.push(
          { id: `${bp.id}_tr1`, kind: 'TIDE_ROCK', x: 4, y: 4 },
          { id: `${bp.id}_bb1`, kind: 'BILLBOARD', x: midX - 2, y: midY - 2, label: bp.name }
        );
      } else if (variant === 2) {
        for (let y = 3; y <= 7; y++) for (let x = 5; x <= 13; x++) tiles[y][x] = 'TALL_GRASS';
        for (let y = 13; y <= 18; y++) for (let x = 18; x <= 27; x++) tiles[y][x] = 'TALL_GRASS';
        [[21, 3], [22, 4], [25, 5], [7, 15], [8, 16]].forEach(([tx, ty]) => {
          tiles[ty][tx] = 'TREE';
        });
        props.push(
          { id: `${bp.id}_st1`, kind: 'REDWOOD_STUMP', x: 23, y: 7 },
          { id: `${bp.id}_fl1`, kind: 'FLOWERBED', x: 11, y: 13 }
        );
      } else {
        // Scenic creek crossing with wooden footbridge
        for (let y = 14; y <= 20; y++) for (let x = 3; x <= 12; x++) tiles[y][x] = 'WATER';
        for (let x = 6; x <= 8; x++) tiles[16][x] = 'BRIDGE';
        for (let y = 3; y <= 8; y++) for (let x = 3; x <= 11; x++) tiles[y][x] = 'TALL_GRASS';
        for (let y = 3; y <= 7; y++) for (let x = 20; x <= 28; x++) tiles[y][x] = 'TALL_GRASS';
        props.push(
          { id: `${bp.id}_p1`, kind: 'PIER_PILING', x: 5, y: 15 },
          { id: `${bp.id}_tr1`, kind: 'TIDE_ROCK', x: 11, y: 17 }
        );
      }

      if (bp.puzzles?.includes('ONE_WAY_LEDGES')) {
        const ledgeY = Math.max(4, midY - 4);
        for (let x = midX + 3; x <= Math.min(W - 4, midX + 9); x++) {
          tiles[ledgeY][x] = 'LEDGE_DOWN';
        }
      }
      if (bp.puzzles?.includes('CUT_VINES')) {
        tiles[midY - 3][midX + 5] = 'CUT_VINE';
        tiles[midY + 4][midX - 5] = 'CUT_VINE';
      }
      if (bp.puzzles?.includes('SURF_CURRENTS')) {
        for (let y = 14; y <= 19; y++) for (let x = 3; x <= 11; x++) tiles[y][x] = 'WATER';
      }
      if (bp.puzzles?.includes('BOULDER_SWITCH')) {
        tiles[5][midX + 5] = 'BOULDER';
        tiles[5][midX + 8] = 'SWITCH_PLATE';
      }
    } else if (bp.kind === 'DUNGEON') {
      const pillarTile: TileKind = bp.biome === 'FOREST' ? 'TREE' : 'WALL';
      const dVar = zHash % 3;
      if (dVar === 0) {
        [[6, 4], [6, 18], [26, 4], [26, 18], [11, 8], [21, 15]].forEach(([px, py]) => {
          tiles[py][px] = pillarTile;
        });
      } else if (dVar === 1) {
        for (let y = 15; y <= 20; y++) for (let x = 3; x <= 10; x++) tiles[y][x] = 'WATER';
        for (let x = 4; x <= 9; x++) tiles[6][x] = pillarTile;
      } else {
        for (let x = 6; x <= 12; x++) tiles[7][x] = pillarTile;
        for (let x = 20; x <= 26; x++) tiles[15][x] = pillarTile;
      }

      for (let y = 3; y <= 7; y++) {
        for (let x = 3; x <= 10; x++) {
          if (tiles[y][x] !== pillarTile) tiles[y][x] = 'TALL_GRASS';
        }
      }
      for (let y = 15; y <= 19; y++) {
        for (let x = 22; x <= 29; x++) {
          if (tiles[y][x] !== pillarTile && tiles[y][x] !== 'WATER') tiles[y][x] = 'TALL_GRASS';
        }
      }

      if (bp.puzzles?.includes('BOULDER_SWITCH')) {
        tiles[5][21] = 'BOULDER';
        tiles[5][24] = 'SWITCH_PLATE';
        tiles[8][24] = 'SWITCH_DOOR';
      }
      if (bp.puzzles?.includes('WARP_PADS')) {
        tiles[6][21] = 'WARP_PAD';
        tiles[17][7] = 'WARP_PAD';
        tiles[17][25] = 'WARP_PAD';
        warpPads.push(
          { fromX: 21, fromY: 6, toX: 7, toY: 17 },
          { fromX: 7, fromY: 17, toX: 25, toY: 17 },
          { fromX: 25, fromY: 17, toX: 21, toY: 6 }
        );
      }
      if (bp.puzzles?.includes('SWITCH_DOORS')) {
        tiles[15][19] = 'SWITCH_PLATE';
        tiles[15][22] = 'SWITCH_DOOR';
      }
      if (bp.floors > 1) {
        tiles[3][W - 4] = 'STAIRS_UP';
        tiles[H - 4][W - 4] = 'STAIRS_DOWN';
      }
      props.push(
        { id: `${bp.id}_sv`, kind: bp.biome === 'CAVE' ? 'STEAM_VENT' : 'LAMP', x: 13, y: 5 },
        { id: `${bp.id}_lm`, kind: 'LAMP', x: midX - 2, y: midY - 2 }
      );
    }
  }

  // Stamp directional border portals dynamically aligned with target zone midpoints!
  const portals: ZonePortal[] = [];
  for (const nb of bp.neighbors) {
    const targetDim = DIM_BY_ID[nb.targetId] ?? { width: 32, height: 22 };
    const tMidX = Math.floor(targetDim.width / 2) - 1;
    const tMidY = Math.floor(targetDim.height / 2) - 1;
    let px = midX;
    let py = 0;
    let tx = tMidX;
    let ty = targetDim.height - 2;
    if (nb.dir === 'N') {
      px = midX;
      py = 0;
      tx = tMidX;
      ty = targetDim.height - 2;
      tiles[0][midX] = 'WARP_EXIT';
      tiles[0][midX + 1] = 'WARP_EXIT';
    } else if (nb.dir === 'S') {
      px = midX;
      py = H - 1;
      tx = tMidX;
      ty = 1;
      tiles[H - 1][midX] = 'WARP_EXIT';
      tiles[H - 1][midX + 1] = 'WARP_EXIT';
    } else if (nb.dir === 'W') {
      px = 0;
      py = midY;
      tx = targetDim.width - 2;
      ty = tMidY;
      tiles[midY][0] = 'WARP_EXIT';
      tiles[midY + 1][0] = 'WARP_EXIT';
    } else {
      px = W - 1;
      py = midY;
      tx = 1;
      ty = tMidY;
      tiles[midY][W - 1] = 'WARP_EXIT';
      tiles[midY + 1][W - 1] = 'WARP_EXIT';
    }

    portals.push({
      x: px,
      y: py,
      targetZoneId: nb.targetId,
      targetX: tx,
      targetY: ty,
      label: nb.label,
      requiredBadges: nb.requiredBadges,
      requiredHm: nb.requiredHm,
    });
    if (nb.dir === 'N' || nb.dir === 'S') {
      portals.push({
        x: px + 1,
        y: py,
        targetZoneId: nb.targetId,
        targetX: tx,
        targetY: ty,
        label: nb.label,
        requiredBadges: nb.requiredBadges,
        requiredHm: nb.requiredHm,
      });
    } else {
      portals.push({
        x: px,
        y: py + 1,
        targetZoneId: nb.targetId,
        targetX: tx,
        targetY: ty,
        label: nb.label,
        requiredBadges: nb.requiredBadges,
        requiredHm: nb.requiredHm,
      });
    }
  }

  return { width: W, height: H, spawnX, spawnY, tiles, buildings, portals, warpPads, props };
}

function buildEncounters(bp: ZoneBlueprint): WildEncounterEntry[] {
  const ids = bp.encounterIds ?? [];
  const [minL, maxL] = bp.levelRange ?? [3, 6];
  const list: WildEncounterEntry[] = ids.map((speciesId, idx) => ({
    speciesId,
    minLevel: minL,
    maxLevel: maxL,
    weight: Math.max(10, 40 - idx * 5),
    method: bp.puzzles?.includes('SURF_CURRENTS') && idx % 2 === 1 ? 'SURF' : 'GRASS',
  }));
  if (bp.biome === 'COAST' || bp.kind === 'MAJOR_CITY' || bp.kind === 'SMALL_TOWN') {
    list.push(
      { speciesId: 129, minLevel: Math.max(5, minL), maxLevel: Math.max(10, maxL), weight: 45, method: 'ROD' },
      { speciesId: 60, minLevel: Math.max(8, minL), maxLevel: Math.max(15, maxL), weight: 30, method: 'ROD' },
      { speciesId: 118, minLevel: Math.max(12, minL), maxLevel: Math.max(20, maxL), weight: 25, method: 'ROD' }
    );
  }
  return list;
}

export const SF_ZONES_DB: ZoneDef[] = BLUEPRINTS.map((bp) => {
  const built = buildZoneGeometry(bp);
  return {
    id: bp.id,
    name: bp.name,
    sfLandmark: bp.sfLandmark,
    kind: bp.kind,
    region: bp.region,
    biome: bp.biome,
    bayCoords: bp.bayCoords,
    width: built.width,
    height: built.height,
    spawnX: built.spawnX,
    spawnY: built.spawnY,
    floors: bp.floors,
    isDark: bp.isDark,
    gymBadgeIndex: bp.gymBadgeIndex,
    badgeName: bp.badgeName,
    unlocksHm: bp.unlocksHm,
    obedienceCap: bp.obedienceCap,
    buildings: built.buildings,
    portals: built.portals,
    warpPads: built.warpPads,
    props: built.props,
    puzzles: bp.puzzles ?? [],
    encounters: buildEncounters(bp),
    ambientLore: bp.ambientLore,
    tiles: built.tiles,
  };
});

export const ZONE_BY_ID: Record<string, ZoneDef> = Object.fromEntries(
  SF_ZONES_DB.map((z) => [z.id, z])
);

export const HUB_SETTLEMENTS = SF_ZONES_DB.filter(
  (z) => z.kind === 'SMALL_TOWN' || z.kind === 'MAJOR_CITY' || z.kind === 'ENDGAME_HUB'
);
export const ROUTE_ZONES = SF_ZONES_DB.filter((z) => z.kind === 'ROUTE');
export const DUNGEON_ZONES = SF_ZONES_DB.filter((z) => z.kind === 'DUNGEON');
