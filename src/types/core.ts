export const GAME_LIMITS = {
  MAX_PARTY_SIZE: 6,
  MAX_MOVES_PER_CREATURE: 4,
  MAX_BAG_SLOTS: 20,
  MAX_ITEM_STACK: 99,
  MAX_PC_ITEM_SLOTS: 50,
  PC_BOX_COUNT: 12,
  PC_BOX_CAPACITY: 20,
  PC_TOTAL_CREATURE_CAPACITY: 240,
  TOTAL_BADGES: 8,
  ENDGAME_GAUNTLET_BOSSES: 5,
} as const;

export type SkuEdition = 'APEX_RED' | 'FERAL_CYAN';

export type ElementalType =
  | 'Primal'
  | 'Ember'
  | 'Tide'
  | 'Flora'
  | 'Volt'
  | 'Frost'
  | 'Brawn'
  | 'Toxin'
  | 'Terra'
  | 'Gale'
  | 'Mind'
  | 'Swarm'
  | 'Crag'
  | 'Shade'
  | 'Apex';

export type MoveCategory = 'Physical' | 'Special' | 'Status';

export type StatusCondition = 'NONE' | 'BRN' | 'FRZ' | 'PAR' | 'PSN' | 'SLP';

export type HmAbility = 'SHRED' | 'GLIDE' | 'SKIM' | 'HEAVE' | 'FLARE';

export type ItemCategory =
  | 'CONSUMABLE'
  | 'CAPTURE'
  | 'KEY'
  | 'TM'
  | 'HM'
  | 'RELIC';

export type ZoneKind =
  | 'SMALL_TOWN'
  | 'MAJOR_CITY'
  | 'ENDGAME_HUB'
  | 'ROUTE'
  | 'DUNGEON';

export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export interface BaseStats {
  hp: number;
  atk: number;
  def: number;
  spAtk: number;
  spDef: number;
  spd: number;
}

export type FurryClassType =
  | 'Mammal'
  | 'Scalie'
  | 'Avian'
  | 'Fishie'
  | 'Invertebrate'
  | 'Mythological'
  | 'Fandom_Created'
  | 'Hybrid';

export type FurryBodyForm = 'Anthro' | 'Feral' | 'Taur' | 'Multi' | 'Human_Kin';

export type FurryVisualArchetype =
  | 'wolf'
  | 'fox'
  | 'dog'
  | 'dragon'
  | 'cat'
  | 'bigcat'
  | 'bear'
  | 'rabbit'
  | 'ungulate'
  | 'bird'
  | 'marine'
  | 'protogen'
  | 'shark'
  | 'mustelid'
  | 'insect'
  | 'serpent'
  | 'primate';

export interface QwenSvgGenome {
  bodyShape: 'canine' | 'feline' | 'vulpine' | 'ursine' | 'avian' | 'draconic' | 'lagomorph' | 'mustelid' | 'cervine' | 'aquatic' | 'insectoid' | 'chimera';
  visualArchetype: FurryVisualArchetype;
  bodyForm: FurryBodyForm;
  markingStyle: 'none' | 'spots' | 'stripes' | 'husky_mask' | 'panda' | 'visor_led' | 'scales' | 'tufts';
  earStyle: 'pointed' | 'tall' | 'round' | 'tufted' | 'fin' | 'horned' | 'antennae';
  tailStyle: 'bushy' | 'flame' | 'whip' | 'fin' | 'plume' | 'stub' | 'twin' | 'spiked';
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  eyeColor: string;
  auraType: 'none' | 'sparks' | 'embers' | 'bubbles' | 'petals' | 'mist' | 'psi' | 'primal';
}

export interface CodeAudioCrySpec {
  baseFreq: number;
  harmonics: [number, number, number];
  gains: [number, number, number];
  sweep: number;
  durationMs: number;
  noiseLow: number;
  noiseHigh: number;
  noiseEnergy: number;
}

export interface SpeciesDef {
  id: number; // 1..151
  slug: string;
  name: string;
  title: string;
  family: string;
  furryType: FurryClassType; // 1 of the 8 canonical Furry species types
  bodyForm: FurryBodyForm;   // Anthro, Feral, Taur, Multi, Human_Kin
  types: [ElementalType] | [ElementalType, ElementalType];
  baseStats: BaseStats;
  catchRate: number; // 3..255
  baseExp: number;
  sku: 'BOTH' | SkuEdition;
  evolvesTo?: {
    speciesId: number;
    method: 'LEVEL' | 'STONE' | 'TRADE';
    level?: number;
    stoneId?: string;
  };
  learnset: Array<{ level: number; moveId: string }>;
  tmMask: string[];
  hmMask: HmAbility[];
  lore: string;
  bayHabitat: string;
  isLegendary?: boolean;
  svgGenome: QwenSvgGenome;
  crySpec: CodeAudioCrySpec;
}

export interface MoveDef {
  id: string;
  index: number; // 1..165
  name: string;
  type: ElementalType;
  category: MoveCategory;
  power: number;
  accuracy: number;
  pp: number;
  priority: number;
  statusEffect?: {
    status: StatusCondition;
    chance: number; // 0..1
  };
  statStage?: {
    target: 'SELF' | 'FOE';
    stat: 'atk' | 'def' | 'spAtk' | 'spDef' | 'spd';
    delta: number;
    chance: number;
  };
  drainRatio?: number;
  recoilRatio?: number;
  multiHit?: [number, number];
  hmAbility?: HmAbility;
  description: string;
}

export type VibeArchetype =
  | 'FOODIE'
  | 'DRAMA_QUEEN'
  | 'TECH_GREMLIN'
  | 'COZY_SOFTIE'
  | 'SCRAPPY_BRAWLER'
  | 'DIVA_APEX';

export type VibeMood = 'GUARDED' | 'CURIOUS' | 'HYPED' | 'VIBED' | 'ANNOYED';

export interface VibeBanterOption {
  label: string;
  vibeDelta: number;
  flusterEnemy?: boolean;
  responseLine: string;
}

export interface VibeBanterPrompt {
  id: string;
  archetype: VibeArchetype;
  prompt: string;
  options: [VibeBanterOption, VibeBanterOption, VibeBanterOption];
}

export type BattleModifierId =
  | 'FOG_BANK'
  | 'VOLT_GRID'
  | 'VIBE_SURGE'
  | 'DOUBLE_EXP'
  | 'CROSS_SKU_RIFT';

export type QuestKind =
  | 'VIBE_STUDY'
  | 'XTEAM_INTERCEPT'
  | 'WARM_DELIVERY'
  | 'TYPE_TRIAL'
  | 'ALPHA_HUNT'
  | 'DUNGEON_SWEEP';

export interface QuestStep {
  label: string;
  done: boolean;
}

export interface GeneratedQuest {
  id: string;
  kind: QuestKind;
  title: string;
  briefing: string;
  giverNpcId: string;
  giverNpcName: string;
  targetZoneId: string;
  targetZoneName: string;
  targetSpeciesId?: number;
  targetSpeciesName?: string;
  targetType?: ElementalType;
  targetNpcId?: string;
  targetFloor?: number;
  requiredCount: number;
  progress: number;
  stepLimit?: number;
  stepsRemaining?: number;
  battleModifier?: BattleModifierId;
  rewardCredits: number;
  rewardItemId: string;
  rewardItemName: string;
  status: 'AVAILABLE' | 'ACTIVE' | 'READY_TO_CLAIM' | 'COMPLETED';
  coopBoosted?: boolean;
  steps?: QuestStep[];
}

export type BuildingArchStyle =
  | 'VICTORIAN'
  | 'FERRY_CLOCK'
  | 'REDWOOD_LODGE'
  | 'GLASS_TOWER'
  | 'STONE_FORTRESS'
  | 'HOUSEBOAT'
  | 'DOJO'
  | 'BODEGA'
  | 'CLINIC'
  | 'GYM_ARENA'
  | 'LAB_DOME'
  | 'COLISEUM';

export type ZonePropKind =
  | 'LAMP'
  | 'BENCH'
  | 'CABLE_CAR'
  | 'FLOWERBED'
  | 'PIER_PILING'
  | 'STEAM_VENT'
  | 'REDWOOD_STUMP'
  | 'BILLBOARD'
  | 'FOUNTAIN'
  | 'TIDE_ROCK'
  | 'TORII_ARCH'
  | 'CRANE'
  | 'LIGHTHOUSE'
  | 'SUTRO_TOWER'
  | 'CAMPANILE';

export interface ZoneProp {
  id: string;
  kind: ZonePropKind;
  x: number;
  y: number;
  label?: string;
}

export interface ItemDef {
  id: string;
  index: number; // 1..140
  name: string;
  category: ItemCategory;
  price: number;
  description: string;
  healHp?: number;
  revive?: boolean;
  curesStatus?: StatusCondition | 'ALL';
  captureMultiplier?: number;
  vibeBoost?: number;
  vibeFavoriteArchetypes?: VibeArchetype[];
  instantRecruit?: boolean;
  heldPowerTypes?: ElementalType[];
  heldPowerMult?: number;
  heldCreditMult?: number;
  heldExpShare?: boolean;
  repelSteps?: number;
  statBoost?: 'atk' | 'def' | 'spAtk' | 'spDef' | 'spd';
  teachesMoveId?: string;
  hmAbility?: HmAbility;
  reusable?: boolean;
  keyItem?: boolean;
  evolutionStone?: boolean;
  ppRestore?: number;
  rareLevelUp?: boolean;
}

export interface InventorySlot {
  itemId: string;
  quantity: number; // 1..99
}

export interface CreatureInstance {
  uid: string;
  speciesId: number;
  nickname?: string;
  level: number;
  exp: number;
  nextLevelExp: number;
  currentHp: number;
  maxHp: number;
  stats: BaseStats;
  moves: Array<{ moveId: string; currentPp: number; maxPp: number }>;
  status: StatusCondition;
  isTraded: boolean;
  originalTrainer: string;
  caughtZone: string;
  caughtWith: string;
  heldItemId?: string;
}

export type TileKind =
  | 'GRASS'
  | 'TALL_GRASS'
  | 'PATH'
  | 'WATER'
  | 'WALL'
  | 'TREE'
  | 'BUILDING'
  | 'DOOR_HEAL'
  | 'DOOR_MART'
  | 'DOOR_GYM'
  | 'DOOR_LAB'
  | 'DOOR_PC'
  | 'DOOR_SPECIAL'
  | 'WARP_EXIT'
  | 'LEDGE_DOWN'
  | 'LEDGE_RIGHT'
  | 'CUT_VINE'
  | 'BOULDER'
  | 'SWITCH_PLATE'
  | 'SWITCH_DOOR'
  | 'WARP_PAD'
  | 'DARK_FLOOR'
  | 'SAND'
  | 'BRIDGE'
  | 'FLOOR_CAVE'
  | 'FLOOR_TECH'
  | 'STAIRS_UP'
  | 'STAIRS_DOWN'
  | 'GAUNTLET_GATE';

export interface ZonePortal {
  x: number;
  y: number;
  targetZoneId: string;
  targetX: number;
  targetY: number;
  label: string;
  requiredBadges?: number;
  requiredHm?: HmAbility;
}

export interface WarpPadLink {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export interface WildEncounterEntry {
  speciesId: number;
  minLevel: number;
  maxLevel: number;
  weight: number;
  method: 'GRASS' | 'SURF' | 'ROD';
  skuOnly?: SkuEdition;
}

export interface ZoneBuilding {
  id: string;
  name: string;
  kind: 'HEAL' | 'MART' | 'GYM' | 'LAB' | 'HOME' | 'SPECIAL' | 'GAUNTLET';
  archStyle?: BuildingArchStyle;
  x: number;
  y: number;
  width: number;
  height: number;
  doorX: number;
  doorY: number;
  interiorsCount: number;
}

export interface ZoneDef {
  id: string;
  name: string;
  sfLandmark: string;
  kind: ZoneKind;
  region: 'SF_PENINSULA' | 'PACIFICA_COAST' | 'EAST_BAY' | 'SOUTH_BAY' | 'MARIN_NORTH' | 'BAY_ISLANDS';
  biome: 'TOWN' | 'CITY' | 'COAST' | 'FOREST' | 'BRIDGE' | 'CAVE' | 'TECH' | 'COLISEUM';
  bayCoords: { x: number; y: number }; // 0..100 normalized SF Bay map coordinates
  width: number;
  height: number;
  spawnX: number;
  spawnY: number;
  floors: number;
  isDark?: boolean;
  gymBadgeIndex?: number; // 1..8
  badgeName?: string;
  unlocksHm?: HmAbility;
  obedienceCap?: number;
  buildings: ZoneBuilding[];
  portals: ZonePortal[];
  warpPads: WarpPadLink[];
  props: ZoneProp[];
  puzzles: Array<'BOULDER_SWITCH' | 'WARP_PADS' | 'SWITCH_DOORS' | 'DARK_MAZE' | 'ONE_WAY_LEDGES' | 'CUT_VINES' | 'SURF_CURRENTS'>;
  encounters: WildEncounterEntry[];
  ambientLore: string;
  tiles: TileKind[][];
}

export type NpcAllowedAction =
  | 'HEAL_PARTY'
  | 'OPEN_SHOP'
  | 'OPEN_PC_VAULT'
  | 'START_BATTLE'
  | 'OFFER_TRADE'
  | 'GIVE_HINT'
  | 'RENAME_FURRY'
  | 'DELETE_MOVE'
  | 'RELEARN_MOVE'
  | 'CLONE_FOSSIL'
  | 'GRANT_STARTER'
  | 'GIVE_KEY_ITEM';

export interface NpcProfile {
  id: string;
  name: string;
  role: 'CITIZEN' | 'NURSE' | 'SHOPKEEPER' | 'GUIDE' | 'UNIQUE_STORY' | 'UTILITY' | 'TRADE_NPC' | 'PRIMAL_TERMINAL';
  archetypeId: string;
  isUnique: boolean;
  zoneId: string;
  x: number;
  y: number;
  facing: Direction;
  spriteSheetId: string; // 28 reusable 8-bit sheets
  voiceProfileId: string; // 24 multi-speaker voice profiles
  traits: [string, string, string];
  greeting: string;
  localKnowledge: string;
  allowedActions: NpcAllowedAction[];
  tradeOffer?: { wantsSpeciesId: number; givesSpeciesId: number; givesLevel: number };
  shopInventory?: string[];
  keyItemRewardId?: string;
  portraitSvgId?: string;
}

export interface TrainerTeamMember {
  speciesId: number;
  level: number;
}

export interface TrainerProfile {
  id: string;
  name: string;
  archetypeClass: string;
  tier: 'STANDARD' | 'GYM_LEADER' | 'ELITE_FOUR' | 'CHAMPION' | 'RIVAL' | 'VILLAIN_BOSS' | 'MINI_BOSS' | 'LEGENDARY';
  zoneId: string;
  floor: number;
  x: number;
  y: number;
  facing: Direction;
  sightRange: number;
  spriteSheetId: string;
  voiceProfileId: string;
  traits: [string, string, string];
  introLine: string;
  defeatLine: string;
  rewardCredits: number;
  badgeIndex?: number;
  gauntletOrder?: number; // 1..5
  storyMilestone?: number;
  team: TrainerTeamMember[];
  portraitSvgId?: string;
}

export type BattleVfxKind =
  | 'SLASH'
  | 'PROJECTILE'
  | 'BEAM'
  | 'WAVE'
  | 'BURST'
  | 'BUFF'
  | 'DEBUFF'
  | 'VIBE_HEART'
  | 'STATUS_ICON';

export interface BattleBeat {
  actor: 'PLAYER' | 'ENEMY' | 'ITEM' | 'CAPTURE' | 'SYSTEM';
  phase?: 'ANNOUNCE' | 'ATTACK' | 'VFX' | 'RESULT' | 'STATUS' | 'HEAL' | 'VIBE' | 'FAINT' | 'EXP' | 'SWITCH' | 'SYSTEM';
  text: string;
  damage?: number;
  heal?: number;
  crit?: boolean;
  effectiveness?: number;
  targetSide?: 'PLAYER' | 'ENEMY';
  moveName?: string;
  moveType?: ElementalType;
  moveCategory?: MoveCategory;
  vfxKind?: BattleVfxKind;
  playerHpAfter?: number;
  enemyHpAfter?: number;
  vibeAfter?: number;
  bondAfter?: number;
  durationMs?: number;
  voiceClipId?: string;
}

export interface BattleState {
  kind: 'WILD' | 'TRAINER' | 'GYM' | 'GAUNTLET' | 'STORY' | 'LEGENDARY' | 'X_TEAM';
  trainerId?: string;
  trainerName?: string;
  trainerClass?: string;
  trainerSpriteId?: string;
  isXTeamAmbush?: boolean;
  enemyTeam: CreatureInstance[];
  activeEnemyIdx: number;
  activePlayerIdx: number;
  playerStages: Record<'atk' | 'def' | 'spAtk' | 'spDef' | 'spd', number>;
  enemyStages: Record<'atk' | 'def' | 'spAtk' | 'spDef' | 'spd', number>;
  bondGauge: number; // 0..100 Partner Bond Surge meter
  vibeMeter: number; // 0..100 Zero-Ball Vibe Check recruitment meter
  vibeArchetype?: VibeArchetype;
  vibeMood?: VibeMood;
  activeBanter?: VibeBanterPrompt | null;
  enemyQuip?: string | null;
  pendingPostSparRecruit?: boolean;
  heckledTrainer?: boolean;
  activeModifier?: BattleModifierId | null;
  questId?: string;
  turn: number;
  log: string[];
  lastBeats?: BattleBeat[];
  playerAnim: 'idle' | 'attack' | 'hit' | 'faint';
  enemyAnim: 'idle' | 'attack' | 'hit' | 'faint' | 'vibed';
  canRun: boolean;
  gauntletStep?: number; // 1..5
  finished?: 'WIN' | 'LOSE' | 'CAUGHT' | 'RAN';
  rewardCredits?: number;
}

export interface PendingEvolution {
  partyIndex: number;
  creatureUid: string;
  fromSpeciesId: number;
  toSpeciesId: number;
  trigger: 'LEVEL' | 'CATALYST' | 'TRADE';
  catalystItemId?: string;
}

export type InteriorKind = ZoneBuilding['kind'];

export interface ActiveInteriorState {
  buildingId: string;
  buildingName: string;
  kind: InteriorKind;
  parentZoneId: string;
  returnX: number;
  returnY: number;
  playerX: number;
  playerY: number;
  facing: Direction;
}

export type PalCampTask = 'CRAFT_PODS' | 'FORAGE_SNACKS' | 'BREW_MATCHA';

export interface PalCampSlot {
  creatureUid: string;
  speciesId: number;
  name: string;
  task: PalCampTask;
  progress: number; // 0..100
}

export interface PalCampState {
  workers: PalCampSlot[]; // up to 3 caught Pals working your SF Den camp
  readyLoot: Array<{ itemId: string; quantity: number }>;
}

export interface NpcChatMessage {
  id: string;
  sender: 'PLAYER' | 'NPC' | 'PRIMAL_AI' | 'SYSTEM';
  text: string;
  mood?: string;
  actionsTriggered?: string[];
  timestamp: number;
}

export interface BleMeshPeer {
  peerId: string;
  callsign: string;
  sfZone: string;
  rssi: number;
  hops: number;
  transport: 'BLE_GATT' | 'BLE_COREBLUETOOTH' | 'LAN_MESH_UDP' | 'SIMULATED_RELAY';
  lastSeenMs: number;
  sku?: SkuEdition;
}

export interface BleMeshMessage {
  packetId: string;
  senderId: string;
  callsign: string;
  sfZone: string;
  channel: 'PUBLIC_BAY_MESH' | 'SQUAD_ENCRYPTED' | 'TRADE_SIGNAL' | 'BATTLE_PING';
  ttl: number;
  hops: number;
  encrypted: boolean;
  verified: boolean;
  text: string;
  timestampMs: number;
  tradeOffer?: {
    speciesId: number;
    speciesName: string;
    level: number;
    sku: SkuEdition;
  };
}

export interface PrimalAiState {
  instabilityStage: number; // 1..8
  label: string;
  broadcastTicker: string;
  totalBroadcasts: number;
  glitchIntensity: number; // 0..1
}

export interface GameState {
  phase: 'title' | 'playing' | 'gameover' | 'champion';
  playerName: string;
  sku: SkuEdition;
  credits: number;
  playTimeSec: number;
  stepsTaken: number;
  repelStepsRemaining: number;
  zoneId: string;
  floor: number;
  playerX: number;
  playerY: number;
  facing: Direction;
  usingBike: boolean;
  isSurfing: boolean;
  flashLitZones: string[];
  badges: number[]; // 1..8
  unlockedHms: HmAbility[];
  obedienceCap: number;
  party: CreatureInstance[]; // max 6
  pcBoxes: CreatureInstance[][]; // 12 boxes x max 20 = 240
  activePcBox: number;
  bag: InventorySlot[]; // max 20 slots, qty <= 99
  pcItems: InventorySlot[]; // max 50 slots, qty <= 99
  seenSpecies: number[];
  caughtSpecies: number[];
  defeatedTrainers: string[];
  cutVines: string[]; // "zoneId:x:y"
  pushedBoulders: Record<string, { x: number; y: number }>;
  switchStates: Record<string, boolean>;
  storyFlags: string[];
  gauntletLocked: boolean;
  gauntletProgress: number; // 0..5
  lastHealZoneId: string;
  visitedZones: string[];
  freeRoamMapJump?: boolean;
  activeQuests: GeneratedQuest[];
  availableQuests: GeneratedQuest[];
  completedQuestCount: number;
  activeInterior: ActiveInteriorState | null;
  palCamp: PalCampState;
  xTeamDefeats: number;
  primalAi: PrimalAiState;
  battle: BattleState | null;
  pendingEvolution?: PendingEvolution | null;
  starterChosen?: boolean;
  activeNpcId: string | null;
  npcMemoryCount: Record<string, number>;
  toast: string | null;
}
