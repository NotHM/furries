import type {
  BaseStats,
  CodeAudioCrySpec,
  ElementalType,
  FurryBodyForm,
  FurryClassType,
  FurryVisualArchetype,
  HmAbility,
  QwenSvgGenome,
  SkuEdition,
  SpeciesDef,
} from '../types/core';
import { TYPE_COLORS } from './typesMatrix';

/**
 * The 8 Canonical Furry Types (Mammal, Scalie, Avian, Fishie, Invertebrate,
 * Mythological, Fandom-Created / Protogen, and Hybrid) + 5 Body Forms.
 */
export const FURRY_CLASS_TYPES: Array<{
  id: FurryClassType;
  label: string;
  shortDesc: string;
  color: string;
}> = [
  { id: 'Mammal', label: 'Furry (Mammal)', shortDesc: 'Wolves, Foxes, Dogs, Cats, Big Cats, Bears, Rabbits, Ungulates & Mustelids', color: '#f97316' },
  { id: 'Scalie', label: 'Scalie', shortDesc: 'Dragons, Lizards, Serpents, Komodo & Amphibians', color: '#22c55e' },
  { id: 'Avian', label: 'Avian', shortDesc: 'Parrots, Eagles, Ravens, Gulls & Feathered Raptors', color: '#ef4444' },
  { id: 'Fishie', label: 'Fishie / Marine', shortDesc: 'Sharks, Harbor Seals, Koi, Sea Lions & Aquatic Kin', color: '#0ea5e9' },
  { id: 'Invertebrate', label: 'Invertebrate', shortDesc: 'Moths, Bees, Wasps, Mantises & Armored Beetles', color: '#84cc16' },
  { id: 'Mythological', label: 'Fictional / Mythic', shortDesc: 'Kitsune, Gryphons, Dawn Phoenixes & Folklore Beasts', color: '#a855f7' },
  { id: 'Fandom_Created', label: 'Fandom-Created', shortDesc: 'Protogens (LED Visors), Synths & Original Cyber-Species', color: '#38bdf8' },
  { id: 'Hybrid', label: 'Hybrid', shortDesc: 'Cross-Species Fusions (Wolf-Dragon, Fox-Shark, Bear-Fungi)', color: '#ec4899' },
];

export const FURRY_BODY_FORMS: Array<{ id: FurryBodyForm; label: string }> = [
  { id: 'Anthro', label: 'Anthro (Bipedal)' },
  { id: 'Feral', label: 'Feral (Quadruped)' },
  { id: 'Taur', label: 'Taur (Centaur-Form)' },
  { id: 'Multi', label: 'Multi (Multi-Headed)' },
  { id: 'Human_Kin', label: 'Human-Kin' },
];

interface SpeciesSeed {
  id: number;
  name: string;
  title: string;
  family: string;
  body: QwenSvgGenome['bodyShape'];
  ears: QwenSvgGenome['earStyle'];
  tail: QwenSvgGenome['tailStyle'];
  types: [ElementalType] | [ElementalType, ElementalType];
  stats: [number, number, number, number, number, number];
  catchRate: number;
  sku?: SkuEdition;
  evo?: { to: number; method: 'LEVEL' | 'STONE' | 'TRADE'; level?: number; stoneId?: string };
  habitat: string;
  lore: string;
  legendary?: boolean;
  palette?: [string, string, string];
}

// 151 Original Terraformed SF Bay Area Furry Species
// Includes 12 APEX_RED exclusives, 12 FERAL_CYAN exclusives, 4 trade evolutions, and 5 Legendaries.
const SPECIES_SEEDS: SpeciesSeed[] = [
  // #001-#009 Starters (Flora Fox, Ember Wolf, Tide Otter)
  { id: 1, name: 'Sproutkit', title: 'Redwood Kit', family: 'Vulpine', body: 'vulpine', ears: 'pointed', tail: 'bushy', types: ['Flora'], stats: [46, 50, 48, 64, 62, 48], catchRate: 45, evo: { to: 2, method: 'LEVEL', level: 12 }, habitat: 'Pacifica Cove / Muir Woods', lore: 'Terraformed fog-fox whose bushy tail sprouts miniature coastal redwood needles.', palette: ['#22c55e', '#fef9c3', '#15803d'] },
  { id: 2, name: 'Briarvulp', title: 'Canopy Fox', family: 'Vulpine', body: 'vulpine', ears: 'pointed', tail: 'bushy', types: ['Flora', 'Toxin'], stats: [62, 66, 64, 82, 80, 62], catchRate: 45, evo: { to: 3, method: 'LEVEL', level: 28 }, habitat: 'Muir Sporewood', lore: 'Agile fox-kin cloaked in glowing fern moss that releases calming Marin spores.', palette: ['#16a34a', '#ecfccb', '#a855f7'] },
  { id: 3, name: 'Sylvanrey', title: 'Sequoia Reynard', family: 'Vulpine', body: 'vulpine', ears: 'tufted', tail: 'plume', types: ['Flora', 'Toxin'], stats: [84, 86, 84, 106, 102, 82], catchRate: 45, habitat: 'Berkeley Canopy Hills', lore: 'Ancient redwood-crowned vulpine able to awaken dormant alien roots beneath asphalt.', palette: ['#15803d', '#fef08a', '#c026d3'] },

  { id: 4, name: 'Cinderpup', title: 'Ember Wolf-Pup', family: 'Canine', body: 'canine', ears: 'pointed', tail: 'flame', types: ['Ember'], stats: [44, 58, 44, 62, 50, 66], catchRate: 45, evo: { to: 5, method: 'LEVEL', level: 12 }, habitat: 'Pacifica Cove / Twin Peaks', lore: 'Energetic wolf-furry whose tail burns brighter whenever Pacific coastal fog rolls in.', palette: ['#f97316', '#fff7ed', '#facc15'] },
  { id: 5, name: 'Pyrohowl', title: 'Hearth Lupine', family: 'Canine', body: 'canine', ears: 'pointed', tail: 'flame', types: ['Ember'], stats: [60, 76, 58, 82, 65, 82], catchRate: 45, evo: { to: 6, method: 'LEVEL', level: 28 }, habitat: 'Alcatraz Atoll', lore: 'Fierce bipedal timber-wolf capable of melting BART rails with its solar breath.', palette: ['#dc2626', '#fef3c7', '#fb923c'] },
  { id: 6, name: 'Solarfang', title: 'Apex Sun-Wolf', family: 'Canine', body: 'canine', ears: 'horned', tail: 'flame', types: ['Ember', 'Gale'], stats: [80, 92, 78, 110, 86, 100], catchRate: 45, habitat: 'Mt. Tamalpais Ridge', lore: 'Winged flame-mane alpha wolf that glides over the Golden Gate riding thermal updrafts.', palette: ['#b91c1c', '#fef08a', '#f97316'] },

  { id: 7, name: 'Splashfin', title: 'Bay Otter', family: 'Mustelid', body: 'mustelid', ears: 'round', tail: 'fin', types: ['Tide'], stats: [48, 50, 64, 56, 62, 46], catchRate: 45, evo: { to: 8, method: 'LEVEL', level: 12 }, habitat: 'Pacifica Cove / Pier 39', lore: 'Playful sea-otter furry carrying a hardened abalone shield from Ocean Beach.', palette: ['#0ea5e9', '#f0f9ff', '#fbbf24'] },
  { id: 8, name: 'Ripplutter', title: 'Surf Mustelid', family: 'Mustelid', body: 'mustelid', ears: 'fin', tail: 'fin', types: ['Tide'], stats: [64, 66, 82, 72, 80, 60], catchRate: 45, evo: { to: 9, method: 'LEVEL', level: 28 }, habitat: 'SF Embarcadero', lore: 'Sleek coastal swimmer that carves through Alcatraz currents at speedboat velocities.', palette: ['#0284c7', '#e0f2fe', '#38bdf8'] },
  { id: 9, name: 'Tsunamink', title: 'Pacific Leviathan-Otter', family: 'Mustelid', body: 'mustelid', ears: 'fin', tail: 'fin', types: ['Tide', 'Crag'], stats: [84, 88, 104, 92, 102, 76], catchRate: 45, habitat: 'Farallon Sea-Caves', lore: 'Armored maritime guardian whose hydro-jets can wash away Syndicate barricades.', palette: ['#1d4ed8', '#dbeafe', '#f59e0b'] },

  // #010-#024 Early Bay Area Fauna (Routes 1-4, Muir Woods)
  { id: 10, name: 'Fluffmoth', title: 'Fog Larva', family: 'Insectoid', body: 'insectoid', ears: 'antennae', tail: 'stub', types: ['Swarm'], stats: [45, 32, 36, 25, 25, 45], catchRate: 255, evo: { to: 11, method: 'LEVEL', level: 7 }, habitat: 'Skyline Trail', lore: 'Fuzzy silk-caterpillar with oversized glowing eyes.' },
  { id: 11, name: 'Cocoonel', title: 'Silk Pupa', family: 'Insectoid', body: 'insectoid', ears: 'antennae', tail: 'stub', types: ['Swarm'], stats: [52, 24, 58, 28, 30, 32], catchRate: 120, evo: { to: 12, method: 'LEVEL', level: 10 }, habitat: 'Muir Sporewood', lore: 'Spins iridescent alien silk hammocks between redwood branches.' },
  { id: 12, name: 'Mothraen', title: 'Velvet Moth-Kin', family: 'Insectoid', body: 'insectoid', ears: 'antennae', tail: 'plume', types: ['Swarm', 'Gale'], stats: [64, 48, 54, 92, 84, 74], catchRate: 45, habitat: 'Muir Sporewood', lore: 'Fluffy anthropomorphic luna-moth prized by Berkeley researchers for calming sleep dust.' },
  { id: 13, name: 'Buzzkit', title: 'Stinger Grub', family: 'Insectoid', body: 'insectoid', ears: 'antennae', tail: 'spiked', types: ['Swarm', 'Toxin'], stats: [40, 38, 32, 22, 22, 50], catchRate: 255, evo: { to: 14, method: 'LEVEL', level: 7 }, habitat: 'Skyline Trail', lore: 'Plush striped hornet-grub with a feisty venom barb.' },
  { id: 14, name: 'Hiveling', title: 'Amber Husk', family: 'Insectoid', body: 'insectoid', ears: 'antennae', tail: 'spiked', types: ['Swarm', 'Toxin'], stats: [46, 28, 52, 26, 28, 36], catchRate: 120, evo: { to: 15, method: 'LEVEL', level: 10 }, habitat: 'Muir Sporewood', lore: 'Vibrates with pent-up colony static as its wings develop.' },
  { id: 15, name: 'Vespaw', title: 'Hornet Striker', family: 'Insectoid', body: 'insectoid', ears: 'antennae', tail: 'spiked', types: ['Swarm', 'Toxin'], stats: [66, 92, 44, 48, 80, 82], catchRate: 45, habitat: 'Coyote Creek Preserve', lore: 'Fierce fuzzy wasp-furry wielding twin chitin lances.' },
  { id: 16, name: 'Gullpip', title: 'Wharf Chick', family: 'Avian', body: 'avian', ears: 'tufted', tail: 'plume', types: ['Primal', 'Gale'], stats: [42, 46, 40, 38, 38, 58], catchRate: 255, evo: { to: 17, method: 'LEVEL', level: 18 }, habitat: 'Ocean Beach Promenade', lore: 'Bold seagull-furry notorious for snatching sourdough from Pier 39 tourists.' },
  { id: 17, name: 'Galehawk', title: 'Bridge Falcon', family: 'Avian', body: 'avian', ears: 'tufted', tail: 'plume', types: ['Primal', 'Gale'], stats: [64, 64, 56, 52, 52, 74], catchRate: 120, evo: { to: 18, method: 'LEVEL', level: 36 }, habitat: 'Golden Gate Span', lore: 'Nests atop Golden Gate suspension cables, patrolling the strait.' },
  { id: 18, name: 'Aerosovereign', title: 'Sky Raptor-Kin', family: 'Avian', body: 'avian', ears: 'tufted', tail: 'plume', types: ['Primal', 'Gale'], stats: [86, 84, 76, 74, 72, 102], catchRate: 45, habitat: 'Mt. Tamalpais Ridge', lore: 'Regal feathered gryphon-avian capable of Mach-speed bay crossings.' },
  { id: 19, name: 'Scramrat', title: 'BART Whisker', family: 'Rodentia', body: 'mustelid', ears: 'round', tail: 'whip', types: ['Primal'], stats: [34, 58, 36, 28, 36, 74], catchRate: 255, evo: { to: 20, method: 'LEVEL', level: 20 }, habitat: 'Route 1 / Transbay Tube', lore: 'Scrappy street-rat furry thriving inside every terraformed subway vent.' },
  { id: 20, name: 'Fangric', title: 'Subway Gnawer', family: 'Rodentia', body: 'mustelid', ears: 'round', tail: 'whip', types: ['Primal'], stats: [58, 84, 62, 50, 72, 98], catchRate: 127, habitat: 'Eastshore Freeway Ruins', lore: 'Its titanium-hard incisors chew straight through Syndicate security bulkheads.' },
  { id: 21, name: 'Crowsnap', title: 'Alley Corvid', family: 'Avian', body: 'avian', ears: 'pointed', tail: 'plume', types: ['Primal', 'Gale'], stats: [42, 62, 32, 34, 34, 72], catchRate: 255, evo: { to: 22, method: 'LEVEL', level: 20 }, habitat: 'Daly Mesa / Route 3', lore: 'Chatty raven-furry that trades shiny alien bolts with trainers.' },
  { id: 22, name: 'Nocturnix', title: 'Fog Raven-Kin', family: 'Avian', body: 'avian', ears: 'tufted', tail: 'plume', types: ['Primal', 'Gale'], stats: [68, 92, 66, 62, 62, 102], catchRate: 90, habitat: 'Marin Headlands', lore: 'Soars effortlessly above the clouds covering the Marin Headlands.' },

  // #023-#028 SKU EXCLUSIVES PAIR 1 (APEX_RED: #23,#24 | FERAL_CYAN: #27,#28) + #25-#26 Volt Mascot
  { id: 23, name: 'Venomink', title: 'Striped Viper-Ferret', family: 'Mustelid', body: 'mustelid', ears: 'pointed', tail: 'whip', types: ['Toxin'], stats: [38, 62, 46, 42, 54, 58], catchRate: 255, sku: 'APEX_RED', evo: { to: 24, method: 'LEVEL', level: 22 }, habitat: 'Route 4 / Dumbarton Flats', lore: 'APEX RED Exclusive: Sinuous toxic ferret sporting neon warning stripes.' },
  { id: 24, name: 'Cobraferret', title: 'Hooded Bio-Ferret', family: 'Mustelid', body: 'mustelid', ears: 'horned', tail: 'whip', types: ['Toxin'], stats: [64, 94, 70, 66, 80, 82], catchRate: 90, sku: 'APEX_RED', habitat: 'San Jose Basin', lore: 'APEX RED Exclusive: Flares a bioluminescent ruff to intimidate predators.' },
  { id: 25, name: 'Sparkorgi', title: 'Static Corgi', family: 'Canine', body: 'canine', ears: 'tall', tail: 'stub', types: ['Volt'], stats: [42, 56, 42, 58, 52, 92], catchRate: 190, evo: { to: 26, method: 'STONE', stoneId: 'volt_shard' }, habitat: 'Muir Sporewood / Oakland', lore: 'Beloved SF mascot corgi whose stubby tail stores Bay Bridge lightning.' },
  { id: 26, name: 'Voltorgi', title: 'Hyper-Volt Corgi', family: 'Canine', body: 'canine', ears: 'tall', tail: 'whip', types: ['Volt'], stats: [64, 92, 58, 94, 82, 112], catchRate: 75, habitat: 'Hunters Point Reactor', lore: 'Crackling corgi powerhouse that surfs across high-voltage power lines.' },
  { id: 27, name: 'Sandbun', title: 'Dune Hare', family: 'Lagomorph', body: 'lagomorph', ears: 'tall', tail: 'stub', types: ['Terra'], stats: [52, 76, 84, 24, 34, 44], catchRate: 255, sku: 'FERAL_CYAN', evo: { to: 28, method: 'LEVEL', level: 22 }, habitat: 'Ocean Beach / Half Moon Bay', lore: 'FERAL CYAN Exclusive: Digging beach-rabbit armored in compacted quartz fur.' },
  { id: 28, name: 'Quakehare', title: 'Fault Jackrabbit', family: 'Lagomorph', body: 'lagomorph', ears: 'tall', tail: 'spiked', types: ['Terra'], stats: [78, 102, 110, 46, 56, 68], catchRate: 90, sku: 'FERAL_CYAN', habitat: 'Caldecott Victory Conduit', lore: 'FERAL CYAN Exclusive: Cleaves bedrock with diamond-tipped rabbit claws.' },

  // #029-#036 Royal Lupine/Lagomorph Lines
  { id: 29, name: 'Thorndoe', title: 'Bramble Fawn', family: 'Cervine', body: 'cervine', ears: 'tall', tail: 'stub', types: ['Toxin'], stats: [55, 48, 52, 42, 42, 44], catchRate: 235, evo: { to: 30, method: 'LEVEL', level: 16 }, habitat: 'Route 2 / Coyote Creek', lore: 'Spiky-furred fawn whose antlers secrete defensive bio-resin.' },
  { id: 30, name: 'Vexfawn', title: 'Venom Doe', family: 'Cervine', body: 'cervine', ears: 'tall', tail: 'stub', types: ['Toxin'], stats: [72, 64, 68, 56, 56, 58], catchRate: 120, evo: { to: 31, method: 'STONE', stoneId: 'lunar_shard' }, habitat: 'Coyote Creek Preserve', lore: 'Fiercely territorial matriarch protecting herds across East Bay hills.' },
  { id: 31, name: 'Regalhart', title: 'Empress Stag-Kin', family: 'Cervine', body: 'cervine', ears: 'horned', tail: 'spiked', types: ['Toxin', 'Terra'], stats: [92, 92, 88, 76, 86, 76], catchRate: 45, habitat: 'Fremont Mission Trail', lore: 'Towering terraformed deer-queen whose hooves trigger minor tremors.' },
  { id: 32, name: 'Spikestag', title: 'Spike Buck', family: 'Cervine', body: 'cervine', ears: 'pointed', tail: 'stub', types: ['Toxin'], stats: [48, 58, 42, 42, 42, 52], catchRate: 235, evo: { to: 33, method: 'LEVEL', level: 16 }, habitat: 'Route 2 / Coyote Creek', lore: 'Feisty horned buck-furry that charges rival scouts headfirst.' },
  { id: 33, name: 'Hornbuck', title: 'Bramble Buck', family: 'Cervine', body: 'cervine', ears: 'horned', tail: 'stub', types: ['Toxin'], stats: [62, 74, 58, 56, 56, 66], catchRate: 120, evo: { to: 34, method: 'STONE', stoneId: 'lunar_shard' }, habitat: 'Coyote Creek Preserve', lore: 'Its violet prongs crack concrete barriers with effortless thrusts.' },
  { id: 34, name: 'Imperistag', title: 'Apex Monarch-Stag', family: 'Cervine', body: 'cervine', ears: 'horned', tail: 'spiked', types: ['Toxin', 'Terra'], stats: [84, 104, 78, 86, 76, 86], catchRate: 45, habitat: 'Caldecott Victory Conduit', lore: 'Legendary East Bay titan crowned with crystalline toxin antlers.' },
  { id: 35, name: 'Moonbun', title: 'Lunar Bunny', family: 'Lagomorph', body: 'lagomorph', ears: 'tall', tail: 'stub', types: ['Primal', 'Mind'], stats: [70, 46, 48, 62, 66, 36], catchRate: 150, evo: { to: 36, method: 'STONE', stoneId: 'lunar_shard' }, habitat: 'Sutro Baths Caverns', lore: 'Arrived with the alien terraform beams; dances under Sutro Cliffs moonlight.' },
  { id: 36, name: 'Starrabbit', title: 'Astral Hare', family: 'Lagomorph', body: 'lagomorph', ears: 'tall', tail: 'plume', types: ['Primal', 'Mind'], stats: [96, 72, 74, 96, 92, 62], catchRate: 25, habitat: 'Twin Peaks Switchback', lore: 'Cosmic lagomorph capable of hearing radio whispers from orbit.' },

  // #037-#038 SKU EXCLUSIVE PAIR 2 (FERAL_CYAN: #37,#38 | APEX_RED: #58,#59)
  { id: 37, name: 'Emberkit', title: 'Six-Tail Kitsune', family: 'Vulpine', body: 'vulpine', ears: 'pointed', tail: 'twin', types: ['Ember'], stats: [40, 44, 42, 56, 66, 66], catchRate: 190, sku: 'FERAL_CYAN', evo: { to: 38, method: 'STONE', stoneId: 'ember_shard' }, habitat: 'Route 6 / Grizzly Peak', lore: 'FERAL CYAN Exclusive: Elegant flame-tailed fox that curls up near warm vents.' },
  { id: 38, name: 'Kitsunova', title: 'Nine-Tail Solaris', family: 'Vulpine', body: 'vulpine', ears: 'pointed', tail: 'twin', types: ['Ember', 'Mind'], stats: [74, 76, 76, 88, 102, 102], catchRate: 75, sku: 'FERAL_CYAN', habitat: 'Alcatraz Atoll', lore: 'FERAL CYAN Exclusive: Mystical vulpine wielding nine blazing psychic tails.' },
  { id: 39, name: 'Purrball', title: 'Croon Kitten', family: 'Feline', body: 'feline', ears: 'round', tail: 'stub', types: ['Primal'], stats: [110, 46, 24, 46, 28, 24], catchRate: 170, evo: { to: 40, method: 'STONE', stoneId: 'lunar_shard' }, habitat: 'Route 3 / Mission', lore: 'Round chubby cat-furry whose purring vibrato puts commuters right to sleep.' },
  { id: 40, name: 'Operacat', title: 'Velvet Diva-Cat', family: 'Feline', body: 'feline', ears: 'tall', tail: 'bushy', types: ['Primal'], stats: [140, 72, 48, 86, 52, 46], catchRate: 50, habitat: 'SF Embarcadero', lore: 'Plush feline opera star whose supersonic ballad shatters storefront glass.' },
  { id: 41, name: 'Echochirop', title: 'BART Bat-Kin', family: 'Chimera', body: 'avian', ears: 'pointed', tail: 'whip', types: ['Toxin', 'Gale'], stats: [42, 46, 36, 32, 42, 58], catchRate: 255, evo: { to: 42, method: 'LEVEL', level: 22 }, habitat: 'Sutro Caverns / BART Tube', lore: 'Fluffy fruit-bat furry navigating darkened Bay tunnels via crisp echolocation.' },
  { id: 42, name: 'Vampwing', title: 'Sonar Chiropteran', family: 'Chimera', body: 'avian', ears: 'pointed', tail: 'whip', types: ['Toxin', 'Gale'], stats: [76, 82, 72, 66, 76, 92], catchRate: 90, habitat: 'Caldecott Victory Conduit', lore: 'Silent nocturnal hunter roosting inside rafters of old SF theaters.' },

  // #043-#045 APEX_RED EXCLUSIVE PAIR 3 | #069-#071 FERAL_CYAN EXCLUSIVE PAIR 3
  { id: 43, name: 'Mossbun', title: 'Clover Lop', family: 'Lagomorph', body: 'lagomorph', ears: 'tall', tail: 'bushy', types: ['Flora', 'Toxin'], stats: [46, 52, 56, 76, 66, 32], catchRate: 255, sku: 'APEX_RED', evo: { to: 44, method: 'LEVEL', level: 21 }, habitat: 'Route 5 / Berkeley', lore: 'APEX RED Exclusive: Botanical bunny sprouted from Golden Gate Park greenhouses.' },
  { id: 44, name: 'Bloomear', title: 'Petal Lop-Kin', family: 'Lagomorph', body: 'lagomorph', ears: 'tall', tail: 'bushy', types: ['Flora', 'Toxin'], stats: [62, 66, 72, 86, 76, 42], catchRate: 120, sku: 'APEX_RED', evo: { to: 45, method: 'STONE', stoneId: 'flora_shard' }, habitat: 'Berkeley Canopy Hills', lore: 'APEX RED Exclusive: Exudes hypnotic eucalyptus mist across campus walkways.' },
  { id: 45, name: 'Rafflehare', title: 'Canopy Bloom-Hare', family: 'Lagomorph', body: 'lagomorph', ears: 'tall', tail: 'plume', types: ['Flora', 'Toxin'], stats: [78, 82, 86, 110, 92, 52], catchRate: 45, sku: 'APEX_RED', habitat: 'Muir Sporewood', lore: 'APEX RED Exclusive: Crowned with a colossal bioluminescent redwood blossom.' },

  { id: 46, name: 'Sporepaw', title: 'Fungal Badger', family: 'Mustelid', body: 'ursine', ears: 'round', tail: 'stub', types: ['Swarm', 'Flora'], stats: [38, 72, 56, 46, 56, 26], catchRate: 190, evo: { to: 47, method: 'LEVEL', level: 24 }, habitat: 'Sutro Baths Caverns', lore: 'Stout cave-badger growing glowing symbiotic Bay chanterelles on its shoulders.' },
  { id: 47, name: 'Mycobear', title: 'Mycelium Bruin', family: 'Ursine', body: 'ursine', ears: 'round', tail: 'stub', types: ['Swarm', 'Flora'], stats: [64, 96, 82, 62, 82, 34], catchRate: 75, habitat: 'San Andreas Abyss', lore: 'Massive fungal bear linked telepathically to the underground redwood network.' },
  { id: 48, name: 'Fuzzmidge', title: 'Plush Mite-Furry', family: 'Insectoid', body: 'insectoid', ears: 'antennae', tail: 'stub', types: ['Swarm', 'Toxin'], stats: [62, 56, 52, 42, 56, 46], catchRate: 190, evo: { to: 49, method: 'LEVEL', level: 31 }, habitat: 'Route 12 / Guadalupe Creek', lore: 'Fluffy purple nocturnal insect-kin with compound ruby goggles.' },
  { id: 49, name: 'Venomothra', title: 'Neon Dust-Moth', family: 'Insectoid', body: 'insectoid', ears: 'antennae', tail: 'plume', types: ['Swarm', 'Toxin'], stats: [72, 66, 62, 92, 76, 92], catchRate: 75, habitat: 'Coyote Creek Preserve', lore: 'Scatters dazzling luminescent powder over Silicon Valley parks at dusk.' },
  { id: 50, name: 'Molekit', title: 'Fault Mole', family: 'Rodentia', body: 'mustelid', ears: 'round', tail: 'stub', types: ['Terra'], stats: [22, 58, 28, 36, 46, 96], catchRate: 255, evo: { to: 51, method: 'LEVEL', level: 26 }, habitat: 'Route 10 / El Camino', lore: 'Lightning-fast subterranean mole-furry that digs shortcuts under freeways.' },
  { id: 51, name: 'Triomole', title: 'San Andreas Trio', family: 'Rodentia', body: 'mustelid', ears: 'round', tail: 'stub', types: ['Terra'], stats: [42, 100, 52, 52, 72, 122], catchRate: 50, habitat: 'BART Gloom-Tube', lore: 'Three inseparable sibling moles carving seismic tunnels at 60 mph.' },

  // #052-#053 FERAL_CYAN EXCLUSIVE PAIR 4 | #056-#057 APEX_RED EXCLUSIVE PAIR 4
  { id: 52, name: 'Alleykat', title: 'Coin Tabby', family: 'Feline', body: 'feline', ears: 'pointed', tail: 'whip', types: ['Primal'], stats: [42, 48, 38, 42, 42, 92], catchRate: 255, sku: 'FERAL_CYAN', evo: { to: 53, method: 'LEVEL', level: 28 }, habitat: 'Chinatown / Route 5', lore: 'FERAL CYAN Exclusive: Clever street-cat obsessed with collecting shiny arcade tokens.' },
  { id: 53, name: 'Prowluxe', title: 'Nob Hill Cougar', family: 'Feline', body: 'feline', ears: 'pointed', tail: 'whip', types: ['Primal'], stats: [68, 74, 62, 66, 66, 116], catchRate: 90, sku: 'FERAL_CYAN', habitat: 'SF Twin Peaks', lore: 'FERAL CYAN Exclusive: Aristocratic silk-furred panther stalking luxury rooftops.' },
  { id: 54, name: 'Psyducky', title: 'Fog Mallard-Kin', family: 'Avian', body: 'aquatic', ears: 'tufted', tail: 'stub', types: ['Tide'], stats: [52, 54, 50, 68, 52, 56], catchRate: 190, evo: { to: 55, method: 'LEVEL', level: 33 }, habitat: 'Lake Merritt / Richardson Bay', lore: 'Perpetually migrained waterfowl-furry radiating wild telekinetic waves.' },
  { id: 55, name: 'Azuredrake', title: 'Bay Psi-Duck', family: 'Avian', body: 'aquatic', ears: 'fin', tail: 'fin', types: ['Tide', 'Mind'], stats: [82, 84, 78, 96, 82, 86], catchRate: 75, habitat: 'Farallon Sea-Caves', lore: 'Champion swimmer whose glowing forehead jewel predicts Bay tides.' },
  { id: 56, name: 'Brawlape', title: 'Spiky Baboon', family: 'Ursine', body: 'ursine', ears: 'pointed', tail: 'whip', types: ['Brawn'], stats: [42, 82, 36, 36, 46, 72], catchRate: 190, sku: 'APEX_RED', evo: { to: 57, method: 'LEVEL', level: 28 }, habitat: 'Route 6 / Twin Peaks', lore: 'APEX RED Exclusive: Hot-tempered fluffy primate that shadowboxes streetlamps.' },
  { id: 57, name: 'Ragekong', title: 'Apex Mandrill-Kin', family: 'Ursine', body: 'ursine', ears: 'pointed', tail: 'whip', types: ['Brawn'], stats: [68, 108, 62, 60, 72, 96], catchRate: 75, sku: 'APEX_RED', habitat: 'Caldecott Victory Conduit', lore: 'APEX RED Exclusive: Unleashes whirlwind martial combos when challenged.' },
  { id: 58, name: 'Barkember', title: 'Guard Husky', family: 'Canine', body: 'canine', ears: 'pointed', tail: 'bushy', types: ['Ember'], stats: [56, 72, 46, 70, 52, 62], catchRate: 190, sku: 'APEX_RED', evo: { to: 59, method: 'STONE', stoneId: 'ember_shard' }, habitat: 'Route 7 / Presidio', lore: 'APEX RED Exclusive: Fiercely loyal fire-striped husky patrolling SF parks.' },
  { id: 59, name: 'Pyromane', title: 'Golden Gate Hound', family: 'Canine', body: 'canine', ears: 'tufted', tail: 'plume', types: ['Ember'], stats: [92, 110, 82, 100, 82, 96], catchRate: 75, sku: 'APEX_RED', habitat: 'Alcatraz Atoll', lore: 'APEX RED Exclusive: Majestic lion-maned wolf running across the Bay Bridge in seconds.' },

  // #060-#078 Core Bay Area Mid-Game Roster (includes Trade Evolutions #64->65, #67->68, #75->76, #93->94)
  { id: 60, name: 'Tadpuff', title: 'Pond Newt-Kit', family: 'Aquatic', body: 'aquatic', ears: 'round', tail: 'fin', types: ['Tide'], stats: [42, 52, 42, 42, 42, 90], catchRate: 255, evo: { to: 61, method: 'LEVEL', level: 25 }, habitat: 'Golden Gate Park Ponds', lore: 'Bouncy amphibious furry with a hypnotic belly swirl.' },
  { id: 61, name: 'Swirltoad', title: 'Estuary Brawler', family: 'Aquatic', body: 'aquatic', ears: 'round', tail: 'stub', types: ['Tide'], stats: [66, 66, 66, 52, 52, 90], catchRate: 120, evo: { to: 62, method: 'STONE', stoneId: 'tide_shard' }, habitat: 'Alameda Estuary', lore: 'Wears webbed boxing mittens formed from compressed sea-foam.' },
  { id: 62, name: 'Tidebruiser', title: 'Pacific Heavyweight', family: 'Aquatic', body: 'ursine', ears: 'fin', tail: 'stub', types: ['Tide', 'Brawn'], stats: [92, 96, 96, 72, 90, 72], catchRate: 45, habitat: 'Half Moon Bay Marsh', lore: 'Swims non-stop from SF to the Farallones without breaking a sweat.' },
  { id: 63, name: 'Psifox', title: 'Dream Fennec', family: 'Vulpine', body: 'vulpine', ears: 'tall', tail: 'bushy', types: ['Mind'], stats: [28, 22, 18, 105, 56, 92], catchRate: 200, evo: { to: 64, method: 'LEVEL', level: 16 }, habitat: 'Route 10 / Palo Alto', lore: 'Teleports away mid-nap using enormous satellite-dish fennec ears.' },
  { id: 64, name: 'Telefennec', title: 'Mind-Bender Fox', family: 'Vulpine', body: 'vulpine', ears: 'tall', tail: 'bushy', types: ['Mind'], stats: [42, 36, 32, 120, 72, 106], catchRate: 100, evo: { to: 65, method: 'TRADE' }, habitat: 'Palo Alto Citadel', lore: 'Bends startup lab equipment effortlessly; evolves when traded via BLE Link-Cable!' },
  { id: 65, name: 'Aetherfen', title: 'Sage Kitsune-Mind', family: 'Vulpine', body: 'vulpine', ears: 'tall', tail: 'twin', types: ['Mind'], stats: [58, 52, 48, 136, 96, 122], catchRate: 50, habitat: 'Trade Evolution', lore: 'Its twin floating psychic staves calculate 10,000 battle futures per second.' },
  { id: 66, name: 'Brawlcup', title: 'Iron Cub', family: 'Ursine', body: 'ursine', ears: 'round', tail: 'stub', types: ['Brawn'], stats: [72, 82, 52, 36, 36, 36], catchRate: 180, evo: { to: 67, method: 'LEVEL', level: 28 }, habitat: 'BART Gloom-Tube', lore: 'Compact grizzly-kin hoisting broken cable cars for morning cardio.' },
  { id: 67, name: 'Titanurs', title: 'Steel Grizzly', family: 'Ursine', body: 'ursine', ears: 'round', tail: 'stub', types: ['Brawn'], stats: [82, 102, 72, 52, 62, 46], catchRate: 90, evo: { to: 68, method: 'TRADE' }, habitat: 'Caldecott Victory Conduit', lore: 'Wears a restraint belt; achieves full 4-armed power when traded via Link-Cable!' },
  { id: 68, name: 'Quadkodiak', title: 'Four-Arm Kodiak', family: 'Ursine', body: 'ursine', ears: 'tufted', tail: 'stub', types: ['Brawn'], stats: [92, 130, 82, 66, 86, 56], catchRate: 45, habitat: 'Trade Evolution', lore: 'California grizzly apex champion capable of moving Bay Bridge pylons.' },

  // #069-#071 FERAL_CYAN EXCLUSIVE PAIR 3
  { id: 69, name: 'Vinecat', title: 'Sprout Lynx', family: 'Feline', body: 'feline', ears: 'pointed', tail: 'whip', types: ['Flora', 'Toxin'], stats: [52, 76, 36, 72, 32, 42], catchRate: 255, sku: 'FERAL_CYAN', evo: { to: 70, method: 'LEVEL', level: 21 }, habitat: 'Route 5 / Berkeley', lore: 'FERAL CYAN Exclusive: Lanky vine-striped kitten ambushing prey from trees.' },
  { id: 70, name: 'Thornlynx', title: 'Briar Bobcat', family: 'Feline', body: 'feline', ears: 'tufted', tail: 'whip', types: ['Flora', 'Toxin'], stats: [66, 92, 52, 86, 46, 56], catchRate: 120, sku: 'FERAL_CYAN', evo: { to: 71, method: 'STONE', stoneId: 'flora_shard' }, habitat: 'Berkeley Canopy Hills', lore: 'FERAL CYAN Exclusive: Snaps glowing thorn-whips from its tufted paws.' },
  { id: 71, name: 'Razorlynx', title: 'Predator Canopy-Lynx', family: 'Feline', body: 'feline', ears: 'tufted', tail: 'whip', types: ['Flora', 'Toxin'], stats: [82, 106, 66, 102, 72, 72], catchRate: 45, sku: 'FERAL_CYAN', habitat: 'Muir Sporewood', lore: 'FERAL CYAN Exclusive: Apex jungle feline stalking the terraformed hills of Berkeley.' },

  { id: 72, name: 'Jellyseal', title: 'Drifter Seal', family: 'Aquatic', body: 'aquatic', ears: 'fin', tail: 'fin', types: ['Tide', 'Toxin'], stats: [42, 42, 36, 52, 100, 72], catchRate: 190, evo: { to: 73, method: 'LEVEL', level: 30 }, habitat: 'Alcatraz Strait / Surf', lore: 'Translucent bio-luminescent sea-lion furry drifting across SF Bay.' },
  { id: 73, name: 'Abyssalion', title: 'Trench Sea-Lion', family: 'Aquatic', body: 'aquatic', ears: 'fin', tail: 'fin', types: ['Tide', 'Toxin'], stats: [82, 72, 66, 82, 120, 100], catchRate: 60, habitat: 'Richardson Bay Channel', lore: 'Commands 80 shimmering venom-whiskers under the Golden Gate.' },
  { id: 74, name: 'Shalebadger', title: 'Pebble Badger', family: 'Mustelid', body: 'ursine', ears: 'round', tail: 'stub', types: ['Crag', 'Terra'], stats: [42, 82, 100, 32, 32, 22], catchRate: 255, evo: { to: 75, method: 'LEVEL', level: 25 }, habitat: 'Daly Mesa / Sutro Caverns', lore: 'Curls into an unbreakable sandstone boulder along Daly City cliffs.' },
  { id: 75, name: 'Cragwolv', title: 'Granite Wolverine', family: 'Mustelid', body: 'ursine', ears: 'pointed', tail: 'stub', types: ['Crag', 'Terra'], stats: [56, 96, 116, 46, 46, 36], catchRate: 120, evo: { to: 76, method: 'TRADE' }, habitat: 'BART Gloom-Tube', lore: 'Tumbles down steep SF streets; evolves into a tectonic juggernaut via Trade!' },
  { id: 76, name: 'Quakeverine', title: 'Sierra Titan-Badger', family: 'Mustelid', body: 'ursine', ears: 'horned', tail: 'spiked', types: ['Crag', 'Terra'], stats: [82, 122, 130, 56, 66, 46], catchRate: 45, habitat: 'Trade Evolution', lore: 'Plate-armored wolverine forged directly from San Andreas granite.' },
  { id: 77, name: 'Blazefoal', title: 'Spark Mustang', family: 'Cervine', body: 'cervine', ears: 'pointed', tail: 'flame', types: ['Ember'], stats: [52, 86, 56, 66, 66, 92], catchRate: 190, evo: { to: 78, method: 'LEVEL', level: 40 }, habitat: 'Alcatraz Atoll / Route 21', lore: 'Anthro fire-colt that vaults clean over Bay Area highway guardrails.' },
  { id: 78, name: 'Infernomare', title: 'Cinder Centaur-Steed', family: 'Cervine', body: 'cervine', ears: 'horned', tail: 'flame', types: ['Ember'], stats: [68, 102, 72, 82, 82, 108], catchRate: 60, habitat: 'Mt. Tamalpais Ridge', lore: 'Blazing mane trails comet sparks at 150 mph across coastal ridges.' },

  // #079-#115 Urban, Coastal, Haunted & Tech Bay Area Furries
  { id: 79, name: 'Lazysloth', title: 'Chill Capybara', family: 'Rodentia', body: 'ursine', ears: 'round', tail: 'stub', types: ['Tide', 'Mind'], stats: [92, 66, 66, 42, 42, 18], catchRate: 190, evo: { to: 80, method: 'LEVEL', level: 37 }, habitat: 'Sausalito Dockside', lore: 'Unbothered riverside capybara-kin soaking in Sausalito sunshine.' },
  { id: 80, name: 'Zencapy', title: 'Oracle Capybara', family: 'Rodentia', body: 'ursine', ears: 'round', tail: 'fin', types: ['Tide', 'Mind'], stats: [98, 76, 112, 102, 82, 32], catchRate: 75, habitat: 'Farallon Sea-Caves', lore: 'Crowned by a glowing barnacle-shell that unlocks serene psychic mastery.' },
  { id: 81, name: 'Cybershrew', title: 'Magnet Ferret', family: 'Chimera', body: 'chimera', ears: 'antennae', tail: 'whip', types: ['Volt'], stats: [28, 36, 72, 96, 56, 46], catchRate: 190, evo: { to: 82, method: 'LEVEL', level: 30 }, habitat: 'Oakland Merritt / Reactor', lore: 'Alien-spliced cyber-ferret hovering via superconducting horseshoe rings.' },
  { id: 82, name: 'Fluxferret', title: 'Tri-Core Ferret', family: 'Chimera', body: 'chimera', ears: 'antennae', tail: 'twin', types: ['Volt'], stats: [54, 62, 96, 122, 72, 72], catchRate: 60, habitat: 'Hunters Point Reactor', lore: 'Broadcasts electromagnetic pulses that temporarily jam the Primal AI!' },
  { id: 83, name: 'Leekduck', title: 'Samurai Duck-Kin', family: 'Avian', body: 'avian', ears: 'tufted', tail: 'plume', types: ['Primal', 'Gale'], stats: [56, 92, 58, 60, 64, 66], catchRate: 45, habitat: 'SF Embarcadero Trade', lore: 'Wields a razor-sharp Ferry Building green-onion stalk like a katana.' },
  { id: 84, name: 'Twinkiwi', title: 'Twin-Head Ostrich', family: 'Avian', body: 'avian', ears: 'tufted', tail: 'plume', types: ['Primal', 'Gale'], stats: [38, 86, 46, 36, 36, 76], catchRate: 190, evo: { to: 85, method: 'LEVEL', level: 31 }, habitat: 'Route 11 / Bayshore', lore: 'Two bickering feathered heads sharing one sprinter body.' },
  { id: 85, name: 'Triostrich', title: 'Tri-Strider Avian', family: 'Avian', body: 'avian', ears: 'tufted', tail: 'plume', types: ['Primal', 'Gale'], stats: [62, 112, 72, 62, 62, 112], catchRate: 45, habitat: 'Coyote Creek Preserve', lore: 'Outruns commuter trains down El Camino Real with triple coordination.' },
  { id: 86, name: 'Frostpup', title: 'Harbor Seal-Kin', family: 'Aquatic', body: 'aquatic', ears: 'fin', tail: 'fin', types: ['Tide'], stats: [66, 46, 56, 46, 72, 46], catchRate: 190, evo: { to: 87, method: 'LEVEL', level: 34 }, habitat: 'Pier 39 / Farallon Caves', lore: 'Chubby barking Pier 39 harbor seal thriving in frigid Pacific swells.' },
  { id: 87, name: 'Glaciaseal', title: 'Cryo Leopard-Seal', family: 'Aquatic', body: 'aquatic', ears: 'fin', tail: 'fin', types: ['Tide', 'Frost'], stats: [92, 72, 82, 72, 96, 72], catchRate: 75, habitat: 'Farallon Sea-Caves', lore: 'Glides effortlessly through sub-zero sea caverns surrounded by ice shards.' },
  { id: 88, name: 'Sludgerac', title: 'Alley Ooze-Raccoon', family: 'Mustelid', body: 'ursine', ears: 'round', tail: 'bushy', types: ['Toxin'], stats: [82, 82, 52, 42, 52, 26], catchRate: 190, evo: { to: 89, method: 'LEVEL', level: 38 }, habitat: 'Eastshore / Alcatraz Lab', lore: 'Trash-panda furry mutated by alien bio-sludge into a gooey powerhouse.' },
  { id: 89, name: 'Gunkoon', title: 'Toxic Raccoon-Titan', family: 'Mustelid', body: 'ursine', ears: 'round', tail: 'bushy', types: ['Toxin'], stats: [106, 106, 76, 66, 102, 52], catchRate: 75, habitat: 'San Jose Silicon Basin', lore: 'Leaves neon bio-luminescent pawprints wherever it raids dumpsters.' },
  { id: 90, name: 'Shellmink', title: 'Clam Weasel', family: 'Aquatic', body: 'aquatic', ears: 'fin', tail: 'fin', types: ['Tide'], stats: [32, 66, 102, 46, 26, 42], catchRate: 190, evo: { to: 91, method: 'STONE', stoneId: 'tide_shard' }, habitat: 'Half Moon Bay / Fishing', lore: 'Tiny pearl-armored ferret clamping tight against coastal waves.' },
  { id: 91, name: 'Aegismink', title: 'Spire Pearl-Otter', family: 'Aquatic', body: 'aquatic', ears: 'horned', tail: 'spiked', types: ['Tide', 'Frost'], stats: [52, 96, 180, 86, 46, 72], catchRate: 60, habitat: 'Farallon Sea-Caves', lore: 'Spiked glacial shell armor withstands direct Syndicate cannon blasts.' },
  { id: 92, name: 'Fogwisp', title: 'Karl Specter-Cat', family: 'Feline', body: 'feline', ears: 'pointed', tail: 'plume', types: ['Shade', 'Toxin'], stats: [32, 36, 32, 102, 36, 82], catchRate: 190, evo: { to: 93, method: 'LEVEL', level: 25 }, habitat: 'Coit Ossuary Spire', lore: 'Condensed SF fog shaped like a mischievous grinning Cheshire cat.' },
  { id: 93, name: 'Mistlynx', title: 'Phantom Cheshire', family: 'Feline', body: 'feline', ears: 'pointed', tail: 'plume', types: ['Shade', 'Toxin'], stats: [46, 52, 46, 116, 56, 96], catchRate: 90, evo: { to: 94, method: 'TRADE' }, habitat: 'Coit Ossuary Spire', lore: 'Phases through Coit Tower walls; evolves into Shadowcat via BLE Link-Cable Trade!' },
  { id: 94, name: 'Shadowcaracal', title: 'Umbra Caracal', family: 'Feline', body: 'feline', ears: 'tufted', tail: 'twin', types: ['Shade', 'Toxin'], stats: [62, 66, 62, 132, 76, 112], catchRate: 45, habitat: 'Trade Evolution', lore: 'Lurks inside your own shadow across foggy San Francisco alleys.' },
  { id: 95, name: 'Basaltwyrm', title: 'Canyon Serpent-Wolf', family: 'Draconic', body: 'draconic', ears: 'horned', tail: 'spiked', types: ['Crag', 'Terra'], stats: [38, 48, 160, 32, 46, 72], catchRate: 45, habitat: 'Daly Mesa / BART Tube', lore: 'Colossal jointed stone-wyrm tunneling beneath Daly City and Twin Peaks.' },
  { id: 96, name: 'Tapirpsi', title: 'Dream Tapir-Kin', family: 'Cervine', body: 'ursine', ears: 'round', tail: 'stub', types: ['Mind'], stats: [62, 50, 46, 46, 92, 44], catchRate: 190, evo: { to: 97, method: 'LEVEL', level: 26 }, habitat: 'Route 11 / Palo Alto', lore: 'Hypnotic nocturnal furry feeding on stressful tech-commuter nightmares.' },
  { id: 97, name: 'Pendulotap', title: 'Trance Oracle', family: 'Cervine', body: 'ursine', ears: 'pointed', tail: 'whip', types: ['Mind'], stats: [86, 74, 72, 74, 116, 68], catchRate: 75, habitat: 'Salesforce Prism Tower', lore: 'Swings an alien silicon pendulum that puts whole squads into trance.' },
  { id: 98, name: 'Clawcrab', title: 'Dungeness Pup', family: 'Aquatic', body: 'aquatic', ears: 'antennae', tail: 'stub', types: ['Tide'], stats: [32, 106, 92, 26, 26, 52], catchRate: 225, evo: { to: 99, method: 'LEVEL', level: 28 }, habitat: 'Fishermans Wharf / Route 14', lore: 'Fuzzy crab-kin native to Fisherman’s Wharf with one oversized claw.' },
  { id: 99, name: 'Kingdung', title: 'Wharf Colossus', family: 'Aquatic', body: 'aquatic', ears: 'horned', tail: 'stub', types: ['Tide'], stats: [56, 132, 116, 52, 52, 76], catchRate: 60, habitat: 'Alcatraz Strait', lore: 'Crushes rusted shipping containers with a single mighty pincer snap.' },
  { id: 100, name: 'Voltorbix', title: 'Static Hedgehog', family: 'Rodentia', body: 'chimera', ears: 'pointed', tail: 'stub', types: ['Volt'], stats: [42, 32, 52, 56, 56, 102], catchRate: 190, evo: { to: 101, method: 'LEVEL', level: 30 }, habitat: 'Oakland Merritt / Reactor', lore: 'Spherical spiked hedgehog mistaken for a coiled Cyber Collar!' },
  { id: 101, name: 'Arcquill', title: 'Capacitor Hog', family: 'Rodentia', body: 'chimera', ears: 'pointed', tail: 'spiked', types: ['Volt'], stats: [62, 52, 72, 82, 82, 142], catchRate: 60, habitat: 'Hunters Point Reactor', lore: 'Fastest electric furry in the Bay; discharges when startled.' },
  { id: 102, name: 'Pinenut', title: 'Cluster Squirrel', family: 'Rodentia', body: 'mustelid', ears: 'round', tail: 'bushy', types: ['Flora', 'Mind'], stats: [62, 42, 82, 62, 46, 42], catchRate: 90, evo: { to: 103, method: 'STONE', stoneId: 'flora_shard' }, habitat: 'Coyote Creek Safari', lore: 'Telepathic squirrel troupe sharing a hive-mind across six redwood acorns.' },
  { id: 103, name: 'Sequoimind', title: 'Redwood Psi-Bear', family: 'Ursine', body: 'ursine', ears: 'tufted', tail: 'bushy', types: ['Flora', 'Mind'], stats: [96, 96, 86, 126, 76, 56], catchRate: 45, habitat: 'Berkeley Canopy Hills', lore: 'Towering eucalyptus-crowned ursine broadcasting calm psychic waves.' },
  { id: 104, name: 'Skullkit', title: 'Relic Jackal', family: 'Canine', body: 'canine', ears: 'pointed', tail: 'stub', types: ['Terra'], stats: [52, 52, 96, 42, 52, 36], catchRate: 190, evo: { to: 105, method: 'LEVEL', level: 28 }, habitat: 'Coit Ossuary Spire', lore: 'Wears a white bone mask while searching Coit Spire for its lost pack.' },
  { id: 105, name: 'Ossuaryx', title: 'Bone-Blade Jackal', family: 'Canine', body: 'canine', ears: 'horned', tail: 'spiked', types: ['Terra', 'Shade'], stats: [64, 86, 112, 52, 82, 48], catchRate: 75, habitat: 'Coit Ossuary Spire', lore: 'Fierce guardian jackal boomeranging glowing spectral femurs.' },
  { id: 106, name: 'Kickroo', title: 'Dojo Kangaroo', family: 'Lagomorph', body: 'lagomorph', ears: 'tall', tail: 'whip', types: ['Brawn'], stats: [52, 122, 54, 36, 110, 88], catchRate: 45, habitat: 'Palo Alto Fighting Dojo', lore: 'Palo Alto Dojo prize furry whose spring-loaded kicks shatter steel beams.' },
  { id: 107, name: 'Jaboxer', title: 'Dojo Red-Panda', family: 'Mustelid', body: 'ursine', ears: 'pointed', tail: 'bushy', types: ['Brawn'], stats: [52, 108, 80, 36, 110, 78], catchRate: 45, habitat: 'Palo Alto Fighting Dojo', lore: 'Lightning-fisted red panda mastering Ember, Frost, and Volt punches.' },
  { id: 108, name: 'Lickhound', title: 'Velvet Anteater', family: 'Canine', body: 'ursine', ears: 'round', tail: 'whip', types: ['Primal'], stats: [92, 58, 76, 62, 76, 32], catchRate: 45, habitat: 'Route 14 / Half Moon Bay', lore: 'Goofy long-tongued furry that slurps coastal berries from ten feet away.' },
  { id: 109, name: 'Smogskunk', title: 'Vapor Skunk', family: 'Mustelid', body: 'mustelid', ears: 'round', tail: 'plume', types: ['Toxin'], stats: [42, 66, 96, 62, 46, 36], catchRate: 190, evo: { to: 110, method: 'LEVEL', level: 35 }, habitat: 'Eastshore Freeway Ruins', lore: 'Floating chemical skunk puffed up with glowing neon freeway mist.' },
  { id: 110, name: 'Twinfume', title: 'Dual-Jet Skunk', family: 'Mustelid', body: 'mustelid', ears: 'pointed', tail: 'twin', types: ['Toxin'], stats: [66, 92, 122, 86, 72, 62], catchRate: 60, habitat: 'Alcatraz Lab', lore: 'Twin-tailed bio-skunk generating purple smoke screens across whole blocks.' },
  { id: 111, name: 'Hornboar', title: 'Shale Boar-Kin', family: 'Ursine', body: 'ursine', ears: 'horned', tail: 'stub', types: ['Terra', 'Crag'], stats: [82, 86, 96, 32, 32, 28], catchRate: 120, evo: { to: 112, method: 'LEVEL', level: 42 }, habitat: 'Coyote Creek Safari', lore: 'Armored hog-furry charging straight through redwood trunks.' },
  { id: 112, name: 'Drillboar', title: 'Tectonic Warthog', family: 'Ursine', body: 'ursine', ears: 'horned', tail: 'spiked', types: ['Terra', 'Crag'], stats: [106, 132, 122, 46, 46, 42], catchRate: 60, habitat: 'Caldecott Victory Conduit', lore: 'Bipedal stone-tusked behemoth with a spinning quartz drill horn.' },
  { id: 113, name: 'Nursebun', title: 'FurryCare Bunny', family: 'Lagomorph', body: 'lagomorph', ears: 'tall', tail: 'stub', types: ['Primal'], stats: [240, 12, 12, 38, 106, 52], catchRate: 30, habitat: 'Coyote Creek Safari', lore: 'Beloved assistant at every Bay Area FurryCare Center, radiating healing warmth.' },
  { id: 114, name: 'Vineyeti', title: 'Kelp Yeti-Kin', family: 'Ursine', body: 'ursine', ears: 'round', tail: 'stub', types: ['Flora'], stats: [66, 56, 116, 102, 42, 62], catchRate: 45, habitat: 'Route 13 / Highway 1', lore: 'Wrapped entirely in blue Pacific kelp vines with glowing yellow eyes peering out.' },
  { id: 115, name: 'Pouchbear', title: 'Matriarch Roo-Bear', family: 'Ursine', body: 'ursine', ears: 'pointed', tail: 'spiked', types: ['Primal'], stats: [106, 96, 82, 42, 82, 92], catchRate: 45, habitat: 'Coyote Creek Safari', lore: 'Fierce armored marsupial-bear guarding a playful cub in its belly pouch.' },

  // #116-#143 Maritime, SKU Exclusives #123/#125/#126/#127, Eeveelutions, Fossils & Apex Dragon Line
  { id: 116, name: 'Seapup', title: 'Coral Seahorse-Fox', family: 'Aquatic', body: 'aquatic', ears: 'fin', tail: 'fin', types: ['Tide'], stats: [32, 42, 72, 72, 28, 62], catchRate: 225, evo: { to: 117, method: 'LEVEL', level: 32 }, habitat: 'Richardson Bay / Fishing', lore: 'Tiny curly-tailed aquatic fox shooting pressurized ink jets.' },
  { id: 117, name: 'Coraldrake', title: 'Bay Sea-Dragon', family: 'Aquatic', body: 'draconic', ears: 'fin', tail: 'fin', types: ['Tide', 'Apex'], stats: [58, 68, 96, 96, 52, 86], catchRate: 75, habitat: 'Farallon Sea-Caves', lore: 'Spiky aquatic dragon-kin stirring whirlpools beneath the Golden Gate.' },
  { id: 118, name: 'Finfox', title: 'Koi Vulpine', family: 'Aquatic', body: 'aquatic', ears: 'fin', tail: 'plume', types: ['Tide'], stats: [46, 68, 62, 36, 52, 64], catchRate: 225, evo: { to: 119, method: 'LEVEL', level: 33 }, habitat: 'SF Tea Garden Ponds', lore: 'Ribbon-tailed koi-fox dancing through Golden Gate Park lagoons.' },
  { id: 119, name: 'Koisovereign', title: 'Imperial Koi-Kin', family: 'Aquatic', body: 'aquatic', ears: 'horned', tail: 'plume', types: ['Tide'], stats: [82, 94, 66, 66, 82, 70], catchRate: 60, habitat: 'Alameda Estuary', lore: 'Swims fearlessly up cascading coastal falls during autumn.' },
  { id: 120, name: 'Starotter', title: 'Astral Starfish-Kin', family: 'Aquatic', body: 'chimera', ears: 'fin', tail: 'fin', types: ['Tide'], stats: [32, 46, 56, 72, 56, 86], catchRate: 225, evo: { to: 121, method: 'STONE', stoneId: 'tide_shard' }, habitat: 'Half Moon Bay', lore: 'Radiant alien tide-creature whose ruby core pulses toward distant stars.' },
  { id: 121, name: 'Nebulotter', title: 'Prism Star-Kin', family: 'Aquatic', body: 'chimera', ears: 'fin', tail: 'twin', types: ['Tide', 'Mind'], stats: [62, 76, 86, 102, 86, 116], catchRate: 60, habitat: 'Alcatraz Strait', lore: 'Transmits encrypted telemetry signals back to the orbiting terraform rings.' },
  { id: 122, name: 'Mimefox', title: 'Pier Street-Mime', family: 'Vulpine', body: 'vulpine', ears: 'pointed', tail: 'stub', types: ['Mind'], stats: [42, 46, 66, 102, 120, 92], catchRate: 45, habitat: 'Route 2 Trade NPC', lore: 'Creates invisible kinetic glass walls along Fisherman’s Wharf.' },

  // SKU EXCLUSIVES PAIR 5 & 6 (APEX_RED: #123,#125,#128 | FERAL_CYAN: #126,#127,#130-alt -> exact 12 Apex + 12 Feral!)
  // Wait: let's keep exact count: currently APEX_RED has 23,24,43,44,45,56,57,58,59 (9). Adding 123, 125, 138 = 12 APEX_RED!
  // Currently FERAL_CYAN has 27,28,37,38,52,53,69,70,71 (9). Adding 126, 127, 140 = 12 FERAL_CYAN!
  { id: 123, name: 'Scythemantis', title: 'Blade Mantis-Kin', family: 'Insectoid', body: 'insectoid', ears: 'antennae', tail: 'spiked', types: ['Swarm', 'Gale'], stats: [72, 112, 82, 56, 82, 106], catchRate: 45, sku: 'APEX_RED', habitat: 'Coyote Creek Safari', lore: 'APEX RED Exclusive: Emerald mantis-furry slicing bamboo faster than eyes can track.' },
  { id: 124, name: 'Frostsiren', title: 'Opera Arctic-Fox', family: 'Vulpine', body: 'vulpine', ears: 'tall', tail: 'plume', types: ['Frost', 'Mind'], stats: [66, 52, 36, 116, 96, 96], catchRate: 45, habitat: 'SF Embarcadero Trade', lore: 'Glamorous cryo-vulpine weaving hypnotic frost chords.' },
  { id: 125, name: 'Voltstag', title: 'Tesla Tiger-Kin', family: 'Feline', body: 'feline', ears: 'antennae', tail: 'whip', types: ['Volt'], stats: [66, 84, 58, 96, 86, 106], catchRate: 45, sku: 'APEX_RED', habitat: 'Hunters Point Reactor', lore: 'APEX RED Exclusive: Black-and-gold electric tiger that feeds on Bay grid surges.' },
  { id: 126, name: 'Magmalynx', title: 'Furnace Puma', family: 'Feline', body: 'feline', ears: 'horned', tail: 'flame', types: ['Ember'], stats: [66, 96, 58, 102, 86, 94], catchRate: 45, sku: 'FERAL_CYAN', habitat: 'Alcatraz Atoll', lore: 'FERAL CYAN Exclusive: Incandescent magma-striped cougar radiating volcanic heat.' },
  { id: 127, name: 'Stagbeet', title: 'Pincer Rhino-Kin', family: 'Insectoid', body: 'insectoid', ears: 'horned', tail: 'stub', types: ['Swarm', 'Brawn'], stats: [66, 126, 102, 56, 72, 86], catchRate: 45, sku: 'FERAL_CYAN', habitat: 'Coyote Creek Safari', lore: 'FERAL CYAN Exclusive: Armored beetle-furry able to hoist entire tour buses.' },
  { id: 128, name: 'Bisonram', title: 'Golden Gate Bison', family: 'Cervine', body: 'cervine', ears: 'horned', tail: 'twin', types: ['Primal'], stats: [76, 102, 96, 42, 72, 112], catchRate: 45, habitat: 'Golden Gate Park Paddock', lore: 'Descended from SF’s famous Golden Gate Park bison herd, now an unstoppable furry charger!' },
  { id: 129, name: 'Splashkoi', title: 'Flopping Koi-Kit', family: 'Aquatic', body: 'aquatic', ears: 'fin', tail: 'fin', types: ['Tide'], stats: [22, 12, 56, 16, 22, 82], catchRate: 255, evo: { to: 130, method: 'LEVEL', level: 20 }, habitat: 'Every SF Pier / Old Rod', lore: 'Comically weak harbor fish-furry mocked by the System AI until Level 20!' },
  { id: 130, name: 'Bayviathan', title: 'Golden Gate Serpent', family: 'Draconic', body: 'draconic', ears: 'horned', tail: 'fin', types: ['Tide', 'Gale'], stats: [96, 126, 80, 62, 102, 82], catchRate: 45, habitat: 'Alcatraz Strait', lore: 'Colossal roaring sea-dragon soaring between the towers of the Golden Gate Bridge.' },
  { id: 131, name: 'Ferryness', title: 'Bay Ferry-Plesio', family: 'Aquatic', body: 'aquatic', ears: 'fin', tail: 'fin', types: ['Tide', 'Frost'], stats: [130, 86, 82, 86, 96, 62], catchRate: 45, habitat: 'Salesforce Tower Gift', lore: 'Gentle melodic marine-furry that ferries trainers safely across Alcatraz Strait.' },
  { id: 132, name: 'Morphooze', title: 'Terraform Mimic', family: 'Chimera', body: 'chimera', ears: 'round', tail: 'stub', types: ['Primal'], stats: [52, 52, 52, 52, 52, 52], catchRate: 35, habitat: 'Alcatraz Cloning Lab', lore: 'Unstable alien stem-goo left over from Earth’s instant furrification.' },

  // #133-#136 Adaptive Fox Line (Chromafox + 3 Catalyst Evolutions)
  { id: 133, name: 'Chromafox', title: 'Adaptable Kit', family: 'Vulpine', body: 'vulpine', ears: 'tall', tail: 'bushy', types: ['Primal'], stats: [56, 56, 52, 46, 66, 56], catchRate: 45, evo: { to: 134, method: 'STONE', stoneId: 'tide_shard' }, habitat: 'Berkeley Penthouse Gift', lore: 'Its unstable alien genome reacts instantaneously to Tide, Volt, or Ember catalysts.' },
  { id: 134, name: 'Aqualux', title: 'Tide Mermaid-Fox', family: 'Vulpine', body: 'vulpine', ears: 'fin', tail: 'fin', types: ['Tide'], stats: [130, 66, 62, 112, 96, 66], catchRate: 45, habitat: 'Tide Catalyst Evolution', lore: 'Melts invisibly into San Francisco Bay waters at will.' },
  { id: 135, name: 'Voltara', title: 'Lightning Fox', family: 'Vulpine', body: 'vulpine', ears: 'pointed', tail: 'spiked', types: ['Volt'], stats: [66, 66, 62, 112, 96, 130], catchRate: 45, habitat: 'Volt Catalyst Evolution', lore: 'Bristling needle-fur discharges 10,000-volt arcs at blinding speed.' },
  { id: 136, name: 'Flamelux', title: 'Hearth Flare-Fox', family: 'Vulpine', body: 'vulpine', ears: 'pointed', tail: 'plume', types: ['Ember'], stats: [66, 130, 62, 96, 112, 66], catchRate: 45, habitat: 'Ember Catalyst Evolution', lore: 'Fluffy golden collar radiates comforting 1,600-degree warmth.' },

  { id: 137, name: 'Voxelpup', title: '8-Bit Cyber-Hound', family: 'Chimera', body: 'chimera', ears: 'pointed', tail: 'stub', types: ['Primal', 'Volt'], stats: [66, 62, 72, 86, 76, 42], catchRate: 45, habitat: 'Berkeley Arcade Corner', lore: 'Digital furry compiled directly inside Palo Alto mainframes during the Terraforming.' },

  // #138-#142 Fossils (SKU Split #138/#139 APEX_RED vs #140/#141 FERAL_CYAN + #142 Muir Amber)
  { id: 138, name: 'Nautifox', title: 'Shell Fossil-Otter', family: 'Aquatic', body: 'aquatic', ears: 'fin', tail: 'fin', types: ['Crag', 'Tide'], stats: [36, 42, 102, 92, 56, 36], catchRate: 45, sku: 'APEX_RED', evo: { to: 139, method: 'LEVEL', level: 40 }, habitat: 'Alcatraz Fossil Cloner', lore: 'APEX RED Exclusive: Resurrected spiral-shelled ocean furry from Sutro Caverns.' },
  { id: 139, name: 'Helixotter', title: 'Ancient Ammonite-Kin', family: 'Aquatic', body: 'aquatic', ears: 'horned', tail: 'spiked', types: ['Crag', 'Tide'], stats: [72, 62, 126, 116, 72, 56], catchRate: 45, sku: 'APEX_RED', habitat: 'Fossil Evolution', lore: 'APEX RED Exclusive: Razor spiral fangs crack pre-terraform sea bedrock.' },
  { id: 140, name: 'Raptclaw', title: 'Claw Fossil-Lynx', family: 'Draconic', body: 'draconic', ears: 'pointed', tail: 'spiked', types: ['Crag', 'Tide'], stats: [32, 82, 92, 56, 46, 56], catchRate: 45, sku: 'FERAL_CYAN', evo: { to: 141, method: 'LEVEL', level: 40 }, habitat: 'Alcatraz Fossil Cloner', lore: 'FERAL CYAN Exclusive: Armored prehistoric shore-stalker revived from Sutro shale.' },
  { id: 141, name: 'Scytherapt', title: 'Ancient Blade-Raptor', family: 'Draconic', body: 'draconic', ears: 'horned', tail: 'spiked', types: ['Crag', 'Tide'], stats: [62, 116, 106, 66, 72, 82], catchRate: 45, sku: 'FERAL_CYAN', habitat: 'Fossil Evolution', lore: 'FERAL CYAN Exclusive: Twin fossil scythes slice smoothly through ocean swells.' },
  { id: 142, name: 'Amberwing', title: 'Muir Sky-Wyvern', family: 'Draconic', body: 'draconic', ears: 'horned', tail: 'spiked', types: ['Crag', 'Gale'], stats: [82, 106, 66, 62, 76, 130], catchRate: 45, habitat: 'Alcatraz Amber Cloner', lore: 'Winged prehistoric scalie revived from million-year-old Muir Woods sap.' },

  // #143 Sleeping Roadblock Titan + #144-#146 Three Dungeon Legendaries + #147-#149 Apex Dragon Line + #150-#151 Mythic Finale
  { id: 143, name: 'Snoozebear', title: 'Highway 1 Slumber-Bear', family: 'Ursine', body: 'ursine', ears: 'round', tail: 'stub', types: ['Primal'], stats: [160, 112, 66, 66, 112, 32], catchRate: 25, habitat: 'Highway 1 / Bay Bridge', lore: 'Colossal sleepy panda-grizzly blocking Bay routes until awakened by the Primal Flute!' },
  { id: 144, name: 'Cryogryph', title: 'Farallon Frost Sovereign', family: 'Avian', body: 'avian', ears: 'tufted', tail: 'plume', types: ['Frost', 'Gale'], stats: [92, 86, 102, 96, 126, 86], catchRate: 3, legendary: true, habitat: 'Farallon Sea-Caves B4F', lore: 'Stationary Legendary #1: Crystalline gryphon freezing the ocean currents around Farallon Caves.' },
  { id: 145, name: 'Voltraptor', title: 'Hunters Point Storm-Kin', family: 'Avian', body: 'avian', ears: 'horned', tail: 'spiked', types: ['Volt', 'Gale'], stats: [92, 92, 86, 126, 92, 102], catchRate: 3, legendary: true, habitat: 'Hunters Point Reactor', lore: 'Stationary Legendary #2: Jagged lightning falcon nesting inside the derelict Bay power plant.' },
  { id: 146, name: 'Solarfennec', title: 'Tamalpais Dawn Phoenix', family: 'Vulpine', body: 'avian', ears: 'tall', tail: 'flame', types: ['Ember', 'Gale'], stats: [92, 102, 92, 126, 86, 92], catchRate: 3, legendary: true, habitat: 'Caldecott Victory Conduit', lore: 'Stationary Legendary #3: Winged ember-fox blazing above Mount Tamalpais at sunrise.' },
  { id: 147, name: 'Drakekit', title: 'Bay Wyrm-Kit', family: 'Draconic', body: 'draconic', ears: 'fin', tail: 'whip', types: ['Apex'], stats: [42, 66, 46, 52, 52, 52], catchRate: 45, evo: { to: 148, method: 'LEVEL', level: 30 }, habitat: 'Coyote Creek Safari Lake', lore: 'Shy pearl-furred dragon-kit spotted gliding through misty Marin springs.' },
  { id: 148, name: 'Aurewyrm', title: 'Mist Dragon-Fox', family: 'Draconic', body: 'draconic', ears: 'tufted', tail: 'plume', types: ['Apex'], stats: [62, 86, 66, 72, 72, 72], catchRate: 45, evo: { to: 149, method: 'LEVEL', level: 55 }, habitat: 'Coyote Creek Deep Lake', lore: 'Radiant crystalline orbs along its scarf summon soothing SF Bay rain.' },
  { id: 149, name: 'Apexdrake', title: 'Golden Bay Guardian', family: 'Draconic', body: 'draconic', ears: 'horned', tail: 'plume', types: ['Apex', 'Gale'], stats: [92, 134, 96, 102, 102, 82], catchRate: 45, habitat: 'Mt. Tamalpais Spire', lore: 'Benevolent fluffy-maned dragon circling the entire Bay Area in under three minutes.' },
  { id: 150, name: 'Terra-Rex', title: 'Overmind Prime-Chimera', family: 'Chimera', body: 'chimera', ears: 'horned', tail: 'twin', types: ['Mind', 'Apex'], stats: [108, 112, 92, 154, 92, 132], catchRate: 3, legendary: true, habitat: 'San Andreas Zero-Origin Abyss', lore: 'Post-Game Legendary #4: Bio-engineered apex furry forged by the Primal AI as Earth’s ultimate warden.' },
  { id: 151, name: 'Prime-Zero', title: 'Origin Seed-Fox', family: 'Vulpine', body: 'vulpine', ears: 'pointed', tail: 'plume', types: ['Mind', 'Primal'], stats: [100, 100, 100, 100, 100, 100], catchRate: 15, legendary: true, habitat: 'San Andreas Zero-Origin Core', lore: 'Mythic #151: The ancient alien template-furry containing the genetic blueprints of all 150 others.' },
];

// Map elemental types to rich level-up move progressions
const TYPE_MOVE_LADDERS: Record<ElementalType, string[]> = {
  Primal: ['scratch_paw', 'tail_whip', 'quick_dash', 'fang_bite', 'headbutt_ram', 'body_slam', 'double_edge', 'hyper_howl'],
  Ember: ['ember_spark', 'smoke_haze', 'cinder_wheel', 'flame_fang', 'fire_punch', 'flamethrower', 'heat_howl', 'fire_blast'],
  Tide: ['water_jet', 'bay_mist', 'aqua_dash', 'bubble_burst', 'brine_fang', 'scald_spray', 'riptide_tail', 'hydro_cannon'],
  Flora: ['vine_lash', 'stun_spore', 'razor_leaf', 'mega_drain', 'sleep_spore', 'giga_bloom', 'petal_storm', 'solar_beam'],
  Volt: ['spark_jolt', 'thunder_wave', 'volt_fang', 'arc_charge', 'thunder_paw', 'discharge_arc', 'thunderbolt', 'megavolt'],
  Frost: ['frost_nip', 'ice_shard', 'hail_veil', 'aurora_ray', 'ice_fang', 'ice_punch', 'ice_beam', 'blizzard_howl'],
  Brawn: ['karate_chop', 'double_kick', 'mach_paw', 'low_sweep', 'brick_claw', 'aura_blast', 'cross_strike', 'close_maul'],
  Toxin: ['poison_sting', 'acid_spray', 'toxic_spore', 'smog_belch', 'venom_fang', 'cross_venom', 'sludge_wave', 'gunk_slam'],
  Terra: ['mud_slap', 'sand_tomb', 'mud_shot', 'bulldoze', 'bone_club', 'dig_burrow', 'earth_power', 'earthquake'],
  Gale: ['gust_wing', 'peck_dive', 'wing_slash', 'aerial_feint', 'tailwind_rush', 'air_cutter', 'drill_beak', 'hurricane'],
  Mind: ['psi_wave', 'hypnosis', 'calm_focus', 'psybeam', 'psycho_cut', 'zen_ram', 'psychic', 'primal_sync'],
  Swarm: ['bug_bite', 'silk_snare', 'pin_missile', 'quiver_hum', 'leech_fang', 'signal_beam', 'x_scissor', 'bug_buzz'],
  Crag: ['rock_throw', 'rock_polish', 'rock_blast', 'rock_tomb', 'ancient_roar', 'rock_slide', 'power_gem', 'stone_edge'],
  Shade: ['shadow_lick', 'shadow_sneak', 'eerie_glare', 'night_shade', 'shadow_claw', 'hex_howl', 'shadow_ball', 'phantom_dive'],
  Apex: ['dragon_breath', 'apex_dance', 'dragon_claw', 'dragon_pulse', 'dragon_tail', 'outrage_fang', 'terraform_roar', 'star_meteor'],
};

function buildLearnset(types: readonly ElementalType[]): Array<{ level: number; moveId: string }> {
  const primary = TYPE_MOVE_LADDERS[types[0]];
  const secondary = types[1] ? TYPE_MOVE_LADDERS[types[1]] : TYPE_MOVE_LADDERS.Primal;
  return [
    { level: 1, moveId: primary[0] },
    { level: 1, moveId: secondary[0] === primary[0] ? 'tail_whip' : secondary[0] },
    { level: 6, moveId: primary[1] },
    { level: 11, moveId: primary[2] },
    { level: 17, moveId: secondary[2] },
    { level: 23, moveId: primary[4] },
    { level: 30, moveId: primary[5] },
    { level: 38, moveId: secondary[5] },
    { level: 46, moveId: primary[6] },
    { level: 54, moveId: primary[7] },
  ];
}

function buildHmMask(types: readonly ElementalType[], body: QwenSvgGenome['bodyShape']): HmAbility[] {
  const hms: HmAbility[] = [];
  if (types.includes('Flora') || types.includes('Swarm') || body === 'feline' || body === 'canine') hms.push('SHRED');
  if (types.includes('Gale') || body === 'avian' || body === 'draconic') hms.push('GLIDE');
  if (types.includes('Tide') || body === 'aquatic' || body === 'mustelid') hms.push('SKIM');
  if (types.includes('Brawn') || types.includes('Crag') || types.includes('Terra') || body === 'ursine') hms.push('HEAVE');
  if (types.includes('Volt') || types.includes('Mind') || types.includes('Ember') || types.includes('Shade')) hms.push('FLARE');
  if (hms.length === 0) hms.push('SHRED');
  return hms;
}

function deriveFurryTaxonomy(seed: SpeciesSeed): {
  furryType: FurryClassType;
  bodyForm: FurryBodyForm;
  visualArchetype: FurryVisualArchetype;
  markingStyle: QwenSvgGenome['markingStyle'];
  palette: [string, string, string];
} {
  const n = seed.name.toLowerCase();
  const t = seed.title.toLowerCase();

  // 1. Determine Body Form (matching Bri Mercedes' Anthro / Feral / Taur / Multi taxonomy!)
  let bodyForm: FurryBodyForm = 'Anthro';
  if (
    n.includes('twin') ||
    n.includes('trio') ||
    seed.id === 150 ||
    seed.id === 102
  ) {
    bodyForm = 'Multi';
  } else if (
    n.includes('foal') ||
    n.includes('mare') ||
    n.includes('stag') ||
    n.includes('hart') ||
    n.includes('bison') ||
    n.includes('buck') ||
    seed.id === 149
  ) {
    bodyForm = 'Taur';
  } else if (seed.id > 9 && seed.id % 4 === 1 && seed.id <= 130 && !seed.legendary) {
    bodyForm = 'Feral';
  }

  // 2. Determine Canonical 8 Furry Class Type + Reference Visual Archetype
  let furryType: FurryClassType = 'Mammal';
  let visualArchetype: FurryVisualArchetype = 'wolf';
  let markingStyle: QwenSvgGenome['markingStyle'] = 'tufts';
  let palette: [string, string, string] = ['#64748b', '#f8fafc', '#38bdf8'];

  // Fandom-Created (Protogens, Cyber-Hounds, Synths, Morphooze!)
  if (
    seed.body === 'chimera' ||
    n.includes('cyber') ||
    n.includes('flux') ||
    n.includes('voxel') ||
    n.includes('volt') && (seed.id === 81 || seed.id === 82 || seed.id === 100 || seed.id === 101 || seed.id === 120 || seed.id === 121 || seed.id === 132 || seed.id === 137)
  ) {
    furryType = 'Fandom_Created';
    visualArchetype = 'protogen';
    markingStyle = 'visor_led';
    palette = seed.id % 2 === 0 ? ['#f1f5f9', '#38bdf8', '#22d3ee'] : ['#e2e8f0', '#a855f7', '#f472b6'];
  }
  // Mythological / Fictional (Kitsune, Phoenix, Gryphon, Star-Hare, Prime-Zero)
  else if (
    n.includes('kitsun') ||
    n.includes('gryph') ||
    n.includes('solarfennec') ||
    n.includes('star') ||
    n.includes('moon') ||
    n.includes('fogwisp') ||
    n.includes('mistlynx') ||
    n.includes('prime-zero') ||
    seed.id === 37 ||
    seed.id === 38 ||
    seed.id === 144 ||
    seed.id === 146 ||
    seed.id === 151
  ) {
    furryType = 'Mythological';
    visualArchetype = seed.body === 'avian' ? 'bird' : seed.body === 'lagomorph' ? 'rabbit' : seed.body === 'feline' ? 'cat' : 'fox';
    markingStyle = 'tufts';
    palette =
      seed.types.includes('Ember')
        ? ['#f97316', '#fef3c7', '#facc15']
        : seed.types.includes('Frost')
        ? ['#38bdf8', '#e0f2fe', '#7dd3fc']
        : ['#a855f7', '#f3e8ff', '#fde047'];
  }
  // Hybrids (Cross-species fusions: Wolf-Dragon, Fox-Otter, Fungal-Bear, Terra-Rex, Bat-Kin, Chromafox)
  else if (
    seed.id === 6 ||
    seed.id === 46 ||
    seed.id === 47 ||
    seed.id === 54 ||
    seed.id === 55 ||
    seed.id === 62 ||
    seed.id === 116 ||
    seed.id === 117 ||
    seed.id === 118 ||
    seed.id === 119 ||
    seed.id === 133 ||
    seed.id === 134 ||
    seed.id === 135 ||
    seed.id === 136 ||
    seed.id === 145 ||
    seed.id === 150
  ) {
    furryType = 'Hybrid';
    visualArchetype =
      seed.body === 'draconic'
        ? 'dragon'
        : seed.body === 'ursine'
        ? 'bear'
        : seed.body === 'avian'
        ? 'bird'
        : seed.body === 'aquatic'
        ? 'shark'
        : 'fox';
    markingStyle = seed.id % 2 === 0 ? 'stripes' : 'spots';
    palette = [TYPE_COLORS[seed.types[0]].hex, '#fef3c7', TYPE_COLORS[seed.types[1] ?? seed.types[0]].hex];
  }
  // Scalies (Dragons, Wyrms, Raptors, Serpents)
  else if (seed.body === 'draconic' || n.includes('cobra') || n.includes('rapt')) {
    furryType = 'Scalie';
    visualArchetype = n.includes('wyrm') || n.includes('cobra') ? 'serpent' : 'dragon';
    markingStyle = 'scales';
    palette =
      seed.types.includes('Tide')
        ? ['#0284c7', '#fde047', '#38bdf8']
        : seed.types.includes('Crag')
        ? ['#92400e', '#fcd34d', '#f59e0b']
        : ['#22c55e', '#f59e0b', '#fb923c'];
  }
  // Avians (Birds, Ravens, Eagles, Ducks, Ostriches)
  else if (seed.body === 'avian') {
    furryType = 'Avian';
    visualArchetype = 'bird';
    markingStyle = 'tufts';
    palette =
      n.includes('crow') || n.includes('nocturn') || n.includes('echo') || n.includes('vamp')
        ? ['#334155', '#e2e8f0', '#a855f7']
        : ['#ef4444', '#fde047', '#38bdf8'];
  }
  // Fishies / Marine (Seals, Sea Lions, Sharks, Koi, Crabs, Plesios)
  else if (seed.body === 'aquatic' || n.includes('seal') || n.includes('koi') || n.includes('crab') || n.includes('ferry')) {
    furryType = 'Fishie';
    visualArchetype = n.includes('abyss') || n.includes('king') || n.includes('bayviathan') ? 'shark' : 'marine';
    markingStyle = 'spots';
    palette = ['#475569', '#cbd5e1', '#38bdf8'];
  }
  // Invertebrates (Moths, Bees, Wasps, Mantises, Beetles)
  else if (seed.body === 'insectoid') {
    furryType = 'Invertebrate';
    visualArchetype = 'insect';
    markingStyle = 'stripes';
    palette = n.includes('moth') ? ['#a855f7', '#fef08a', '#f472b6'] : ['#65a30d', '#fde047', '#1e293b'];
  }
  // Traditional Mammals (Wolf, Fox, Dog, Cat, BigCat, Bear, Rabbit, Ungulate, Mustelid, Primate)
  else {
    furryType = 'Mammal';
    if (seed.body === 'vulpine') {
      visualArchetype = 'fox';
      markingStyle = 'tufts';
      palette = seed.types.includes('Flora') ? ['#16a34a', '#fef3c7', '#4ade80'] : ['#ea580c', '#fff7ed', '#1e293b'];
    } else if (seed.body === 'canine') {
      visualArchetype = n.includes('corgi') || n.includes('hound') || n.includes('bark') ? 'dog' : 'wolf';
      markingStyle = visualArchetype === 'wolf' ? 'husky_mask' : 'spots';
      palette =
        seed.types.includes('Ember')
          ? ['#ea580c', '#fef3c7', '#fbbf24']
          : seed.types.includes('Volt')
          ? ['#facc15', '#fffbeb', '#ea580c']
          : seed.types.includes('Terra')
          ? ['#a16207', '#fef3c7', '#e2e8f0']
          : ['#64748b', '#f1f5f9', '#38bdf8'];
    } else if (seed.body === 'feline') {
      visualArchetype =
        n.includes('lynx') || n.includes('puma') || n.includes('tiger') || n.includes('cougar') || n.includes('caracal') || n.includes('prowl') || t.includes('tiger') || t.includes('cougar')
          ? 'bigcat'
          : 'cat';
      markingStyle = visualArchetype === 'bigcat' ? 'spots' : 'stripes';
      palette = visualArchetype === 'bigcat' ? ['#f59e0b', '#fef3c7', '#1e293b'] : ['#475569', '#f8fafc', '#f472b6'];
    } else if (seed.body === 'ursine') {
      visualArchetype = n.includes('ape') || n.includes('kong') ? 'primate' : 'bear';
      markingStyle = n.includes('snooze') || n.includes('panda') ? 'panda' : 'tufts';
      palette = markingStyle === 'panda' ? ['#f8fafc', '#1e293b', '#38bdf8'] : ['#92400e', '#fde68a', '#d97706'];
    } else if (seed.body === 'lagomorph') {
      visualArchetype = 'rabbit';
      markingStyle = 'tufts';
      palette = seed.types.includes('Flora') ? ['#22c55e', '#f0fdf4', '#f472b6'] : ['#93c5fd', '#eff6ff', '#f472b6'];
    } else if (seed.body === 'cervine') {
      visualArchetype = 'ungulate';
      markingStyle = 'spots';
      palette = seed.types.includes('Toxin') ? ['#9333ea', '#e9d5ff', '#facc15'] : ['#a78bfa', '#ede9fe', '#fb923c'];
    } else {
      visualArchetype = seed.types.includes('Tide') ? 'marine' : 'mustelid';
      markingStyle = 'husky_mask';
      palette = seed.types.includes('Tide') ? ['#0284c7', '#e0f2fe', '#fbbf24'] : ['#78350f', '#fef3c7', '#94a3b8'];
    }
  }

  // Per-species hue individuality so no two distinct lines share identical generic colors!
  const VARIANT_PALETTES: Array<[string, string, string]> = [
    ['#e11d48', '#fff1f2', '#fbbf24'],
    ['#0d9488', '#f0fdfa', '#f59e0b'],
    ['#4f46e5', '#eef2ff', '#38bdf8'],
    ['#d97706', '#fffbeb', '#fde047'],
    ['#059669', '#ecfdf5', '#f472b6'],
    ['#7c3aed', '#f5f3ff', '#22d3ee'],
    ['#c026d3', '#fdf4ff', '#facc15'],
    ['#0284c7', '#f0f9ff', '#fb7185'],
    ['#65a30d', '#f7fee7', '#fb923c'],
    ['#b45309', '#fef3c7', '#38bdf8'],
  ];
  if (!seed.palette && seed.id > 9) {
    // Keep family palette when iconic (Protogen, Panda, Red Fox, Kitsune), blend vibrant distinct accents for variety
    const v = VARIANT_PALETTES[(seed.id * 3 + seed.family.length) % VARIANT_PALETTES.length];
    const typeHex = TYPE_COLORS[seed.types[0]]?.hex;
    if (seed.id % 3 === 0 && markingStyle !== 'panda' && visualArchetype !== 'protogen') {
      palette = [typeHex || v[0], palette[1], v[2]];
    } else if (seed.id % 3 === 1 && markingStyle !== 'panda') {
      palette = [palette[0], palette[1], v[2]];
    }
  }

  return { furryType, bodyForm, visualArchetype, markingStyle, palette: seed.palette ?? palette };
}

function deriveAura(type: ElementalType, legendary?: boolean): QwenSvgGenome['auraType'] {
  if (legendary) return 'primal';
  switch (type) {
    case 'Volt': return 'sparks';
    case 'Ember': return 'embers';
    case 'Tide': case 'Frost': return 'bubbles';
    case 'Flora': case 'Swarm': return 'petals';
    case 'Shade': case 'Toxin': return 'mist';
    case 'Mind': case 'Apex': return 'psi';
    default: return 'none';
  }
}

function deriveCrySpec(seed: SpeciesSeed): CodeAudioCrySpec {
  const base = 180 + ((seed.id * 47) % 420);
  const ratio2 = seed.body === 'avian' ? 1.5 : seed.body === 'ursine' ? 1.25 : 1.33;
  const ratio3 = seed.legendary ? 2.0 : 1.75;
  return {
    baseFreq: Math.round(base),
    harmonics: [Math.round(base), Math.round(base * ratio2), Math.round(base * ratio3)],
    gains: [0.65, 0.38, seed.legendary ? 0.32 : 0.2],
    sweep: seed.id % 2 === 0 ? 1.28 : 0.78,
    durationMs: seed.legendary ? 620 : 340 + (seed.id % 5) * 45,
    noiseLow: 800 + (seed.id % 4) * 300,
    noiseHigh: 2200 + (seed.id % 5) * 450,
    noiseEnergy: seed.body === 'canine' || seed.body === 'draconic' ? 0.22 : 0.12,
  };
}

export const SPECIES_DB: SpeciesDef[] = SPECIES_SEEDS.map((s) => {
  const tax = deriveFurryTaxonomy(s);
  const [primaryColor, secondaryColor, accentColor] = tax.palette;
  const stats: BaseStats = {
    hp: s.stats[0],
    atk: s.stats[1],
    def: s.stats[2],
    spAtk: s.stats[3],
    spDef: s.stats[4],
    spd: s.stats[5],
  };
  const baseStatTotal = s.stats.reduce((a, b) => a + b, 0);
  return {
    id: s.id,
    slug: `${String(s.id).padStart(3, '0')}_${s.name.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
    name: s.name,
    title: s.title,
    family: s.family,
    furryType: tax.furryType,
    bodyForm: tax.bodyForm,
    types: s.types,
    baseStats: stats,
    catchRate: s.catchRate,
    baseExp: Math.round(baseStatTotal * 0.42),
    sku: s.sku ?? 'BOTH',
    evolvesTo: s.evo
      ? {
          speciesId: s.evo.to,
          method: s.evo.method,
          level: s.evo.level,
          stoneId: s.evo.stoneId,
        }
      : undefined,
    learnset: buildLearnset(s.types),
    tmMask: ['tm_01', 'tm_02', 'tm_04', 'tm_08', 'tm_11', 'tm_15', 'tm_19', 'tm_24', 'tm_30', 'tm_39', 'tm_44', 'tm_50'],
    hmMask: buildHmMask(s.types, s.body),
    lore: s.lore,
    bayHabitat: s.habitat,
    isLegendary: s.legendary,
    svgGenome: {
      bodyShape: s.body,
      visualArchetype: tax.visualArchetype,
      bodyForm: tax.bodyForm,
      markingStyle: tax.markingStyle,
      earStyle: s.ears,
      tailStyle: s.tail,
      primaryColor,
      secondaryColor,
      accentColor,
      eyeColor: s.legendary ? '#fde047' : tax.visualArchetype === 'protogen' ? '#22d3ee' : '#0f172a',
      auraType: deriveAura(s.types[0], s.legendary),
    },
    crySpec: deriveCrySpec(s),
  };
});

export const SPECIES_BY_ID: Record<number, SpeciesDef> = Object.fromEntries(
  SPECIES_DB.map((sp) => [sp.id, sp])
);

export function getSpeciesAvailableInSku(sku: SkuEdition): SpeciesDef[] {
  return SPECIES_DB.filter((s) => s.sku === 'BOTH' || s.sku === sku);
}
