/**
 * Game Config
 */
import type { Vector2Like } from '../core/math.js';
import type { AtmosphereConfig } from '../world/atmosphereTypes.js';
import {
  DEFAULT_RACCOON_MODE_CONFIG,
  type CharacterMode,
  type RaccoonModeConfig,
} from '../player/raccoonMode.js';
import { defaultRoamingSnakeConfig, type RoamingSnakeConfig } from './roamingSnakeConfig.js';

export interface GridConfig {
  cols: number;
  rows: number;
  cell: number;
}

export interface RngConfig {
  seed?: string;
}

export interface SpawnGuardConfig {
  enabled: boolean;
  safeCells: Vector2Like[];
}

export interface ObstacleSizeConfig {
  min: number;
  max: number;
}

export interface ObstacleConfig {
  count: ObstacleSizeConfig;
  width: ObstacleSizeConfig;
  height: ObstacleSizeConfig;
  margin: number;
}

export interface LadderConfig {
  enabled: boolean;
  chance: number;
  verticalOffset: number;
}

export interface WorldConfig {
  originRoomId: string;
  spawnGuard: SpawnGuardConfig;
  obstacles: ObstacleConfig;
  /** Debug override for comparing the same seed with legacy geography. Defaults to enabled for new worlds. */
  terrainFormationsEnabled?: boolean;
  ladder: LadderConfig;
}

export interface AppleSpawnWeightConfig {
  base: number;
  scoreThreshold?: number;
  lifetimeScoreThreshold?: number;
  /**
   * When true, the apple skips spawn filters: score/lifetime thresholds,
   * the water-only allowlist, and weather/seasonal weight modifiers.
   * Its weight is always its raw `base`.
   */
  unfiltered?: boolean;
}

export interface AppleTypeConfig {
  id: string;
  label: string;
  color: number;
  outlineDarkenFactor: number;
  spawn: AppleSpawnWeightConfig;
  behavior:
    | 'normal'
    | 'dimensional'
    | 'shielded'
    | 'gold'
    | 'skittish'
    | 'roadRash'
    | 'mochi'
    | 'wasabi'
    | 'yuzu'
    | 'koi'
    | 'amacha'
    | 'caffeinated'
    | 'lavender'
    | 'coldBeer'
    | 'coldBrew'
    | 'salmonRoe'
    | 'cedarBalm'
    | 'love'
    | 'treat'
    | 'frost'
    | 'winterberry'
    | 'heatwave'
    // Buffoonery apples
    | 'spud'
    | 'yodel'
    | 'noFilter'
    // Evolved/Mutation apples
    | 'spicyEnergy'
    | 'frostMochi'
    | 'caffeinatedShield'
    | 'coldCaffeinated'
    | 'lavenderCalm'
    | 'loveShield'
    | 'tripleThreat'
    | 'frostWasabi'
    | 'yuzuEnergy'
    | 'mochiShield'
    | 'winterberryFrost'
    | 'goldSpicy'
    | 'treatMochi'
    | 'heatwaveFrost'
    | 'ultimateFusion'
    // Archaeological apples
    | 'amber'
    | 'fossil'
    | 'relic'
    // Dream World apples
    | 'dream'
    | 'dream-gravity'
    | 'dream-phase'
    | 'dream-speed'
    | 'nightmare'
    | 'nightmare-hunter'
    | 'lucid'
    | 'lucid-master';
}

export interface AppleSystemConfig {
  types: AppleTypeConfig[];
  skittishMoveChance: number;
}

export interface QuestSystemConfig {
  initialQuestCount: number;
  initialQuestIds?: string[];
  maxActiveQuests: number;
  questOfferChance: number;
}

export interface FeatureSystemConfig {
  enabled: string[];
}

export interface SnakeConfig {
  initialBody: Vector2Like[];
  initialDirection: Vector2Like;
  spawnBuffer: Vector2Like[];
}

export interface RainbowColorConfig {
  enabled: boolean;
  colors: string[];
  segmentIndex: number;
  speed: number;
}

export interface TrackingConfig {
  enabled: boolean;
  detectionRadius: number;
  moveSpeedBonus: number;
  minDistance: number;
  maxDistance: number;
  changeThreshold: number;
}

export interface FreakerDennisConfig {
  rainbowPalette: RainbowColorConfig;
  tracking: TrackingConfig;
  difficulty: {
    health: number;
    pullRadius: number;
    pullStrength: number;
    spawnChance: number;
    damageResistance: number;
  };
}

export interface MinecraftConfig {
  enabled: boolean;
}

export interface CharacterConfig {
  mode: CharacterMode;
  raccoon: RaccoonModeConfig;
}

export interface GameConfig {
  grid: GridConfig;
  snake: SnakeConfig;
  rng: RngConfig;
  world: WorldConfig;
  apples: AppleSystemConfig;
  quests: QuestSystemConfig;
  features: FeatureSystemConfig;
  character: CharacterConfig;
  minecraft?: MinecraftConfig;
  atmosphere?: AtmosphereConfig;
  freakerDennis?: FreakerDennisConfig;
  roamingSnakes?: RoamingSnakeConfig;
}

export type PowerupKind = 'phase' | 'smite' | 'gun';

export const defaultAtmosphereConfig: AtmosphereConfig = {
  enabled: true,
  phaseDurationMs: 120_000,
  daysPerSeason: 7,
  minWeatherPhases: 2,
  maxWeatherPhases: 2,
  weatherIntensityMin: 0.35,
  weatherIntensityMax: 1,
  lightningEnabled: true,
  visualParticlesEnabled: true,
  dayNightTintEnabled: true,
  gameplayModifiersEnabled: true,
};

const initialSnakeBody: Vector2Like[] = [
  { x: 5, y: 12 },
  { x: 4, y: 12 },
  { x: 3, y: 12 },
];

const spawnBuffer: Vector2Like[] = [
  { x: 6, y: 12 },
  { x: 7, y: 12 },
];

export const defaultGameConfig: GameConfig = {
  grid: { cols: 32, rows: 24, cell: 24 },
  snake: {
    initialBody: initialSnakeBody,
    initialDirection: { x: 1, y: 0 },
    spawnBuffer,
  },
  rng: {},
  world: {
    originRoomId: '0,0,0',
    spawnGuard: {
      enabled: true,
      safeCells: [...initialSnakeBody, ...spawnBuffer],
    },
    obstacles: {
      count: { min: 2, max: 5 },
      width: { min: 3, max: 8 },
      height: { min: 2, max: 5 },
      margin: 7,
    },
    ladder: {
      enabled: true,
      chance: 0.3,
      verticalOffset: 1,
    },
  },
  apples: {
    types: [
      {
        id: 'normal',
        label: 'Standard Apple',
        color: 0xff6b6b,
        outlineDarkenFactor: 0.45,
        spawn: { base: 1 },
        behavior: 'normal',
      },
      {
        id: 'dimensional',
        label: '3D Apple',
        color: 0xffffff,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.02, lifetimeScoreThreshold: 100 },
        behavior: 'dimensional',
      },
      {
        id: 'shielded',
        label: 'Shielded Apple',
        color: 0xff3f3f,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.4, scoreThreshold: 10 },
        behavior: 'shielded',
      },
      {
        id: 'gold',
        label: 'Golden Apple',
        color: 0xffd700,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.35, scoreThreshold: 10 },
        behavior: 'gold',
      },
      {
        id: 'pearl',
        label: 'Pearl Apple',
        color: 0x9df7ff,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0 },
        behavior: 'gold',
      },
      {
        id: 'skittish',
        label: 'Skittish Apple',
        color: 0xff8578,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.35, scoreThreshold: 15 },
        behavior: 'skittish',
      },
      {
        id: 'roadRash',
        label: 'Road Rash Apple',
        color: 0xff4d1f,
        outlineDarkenFactor: 0.58,
        spawn: { base: 0.2, scoreThreshold: 12 },
        behavior: 'roadRash',
      },
      {
        id: 'mochi',
        label: 'Mochi Apple',
        color: 0xf5d5e8,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.15, scoreThreshold: 20 },
        behavior: 'mochi',
      },
      {
        id: 'wasabi',
        label: 'Wasabi Apple',
        color: 0x9acd32,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.1, scoreThreshold: 30 },
        behavior: 'wasabi',
      },
      {
        id: 'yuzu',
        label: 'Yuzu Apple',
        color: 0xf0e68c,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.12, scoreThreshold: 25 },
        behavior: 'yuzu',
      },
      {
        id: 'koi',
        label: 'Koi Apple',
        color: 0xff6b35,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0 },
        behavior: 'koi',
      },
      {
        id: 'amacha',
        label: 'Amacha Apple',
        color: 0x8b4513,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0 },
        behavior: 'amacha',
      },
      {
        id: 'caffeinated',
        label: 'Caffeinated Apple',
        color: 0xc47a3a,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.18, scoreThreshold: 12 },
        behavior: 'caffeinated',
      },
      {
        id: 'cold-beer',
        label: 'Cold Beer Apple',
        color: 0xf5a623,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.25, scoreThreshold: 8 },
        behavior: 'coldBeer',
      },
      {
        id: 'cold-brew',
        label: 'Cold Brew Apple',
        color: 0x4a2c17,
        outlineDarkenFactor: 0.35,
        spawn: { base: 0.12, scoreThreshold: 15 },
        behavior: 'coldBrew',
      },
      {
        id: 'salmon-roe',
        label: 'Salmon Roe Apple',
        color: 0xff7f50,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.08, scoreThreshold: 30 },
        behavior: 'salmonRoe',
      },
      {
        id: 'cedar-balm',
        label: 'Cedar Apple',
        color: 0x2e8b57,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.15, scoreThreshold: 10 },
        behavior: 'cedarBalm',
      },
      {
        id: 'love',
        label: 'Love Apple',
        color: 0xff69b4,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.02, scoreThreshold: 50 },
        behavior: 'love',
      },
      {
        id: 'treat',
        label: 'Treat',
        color: 0xffb7ff,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.005, scoreThreshold: 100 },
        behavior: 'treat',
      },
      // Buffoonery apples — the wise old snake considers both "dangerous but delicious."
      {
        id: 'spud',
        label: 'Demoted Spud',
        color: 0xc8965a,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.02, scoreThreshold: 30 },
        behavior: 'spud',
      },
      {
        id: 'yodel',
        label: 'Alpine Yodel',
        color: 0x7ec8e3,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.01, scoreThreshold: 45 },
        behavior: 'yodel',
      },
      // "No Filter" — after the 2018 film A Woman With No Filter (Una mujer
      // sin filtro): she says it before anyone is ready, so this apple is
      // `unfiltered` and ignores the score gate below and other spawn filters.
      {
        id: 'no-filter',
        label: 'No Filter Apple',
        color: 0xff1493,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.01, scoreThreshold: 35, unfiltered: true },
        behavior: 'noFilter',
      },
      // Dream World Apples
      {
        id: 'dream',
        label: 'Dream Apple',
        color: 0xb19cd9,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0, scoreThreshold: 0 },
        behavior: 'dream',
      },
      {
        id: 'dream-gravity',
        label: 'Gravity Apple',
        color: 0x87ceeb,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0, scoreThreshold: 0 },
        behavior: 'dream',
      },
      {
        id: 'dream-phase',
        label: 'Phase Apple',
        color: 0xe6e6fa,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0, scoreThreshold: 0 },
        behavior: 'dream',
      },
      {
        id: 'dream-speed',
        label: 'Swift Dream Apple',
        color: 0x98fb98,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0, scoreThreshold: 0 },
        behavior: 'dream',
      },
      {
        id: 'nightmare',
        label: 'Nightmare Apple',
        color: 0x8b0000,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0, scoreThreshold: 0 },
        behavior: 'nightmare',
      },
      {
        id: 'nightmare-hunter',
        label: 'Hunter Apple',
        color: 0x4a0000,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0, scoreThreshold: 0 },
        behavior: 'nightmare',
      },
      {
        id: 'lucid',
        label: 'Lucid Apple',
        color: 0xffd700,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0, scoreThreshold: 0 },
        behavior: 'lucid',
      },
      {
        id: 'lucid-master',
        label: 'Master Lucid Apple',
        color: 0xffaa00,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0, scoreThreshold: 0 },
        behavior: 'lucid',
      },
      // Archaeological Apples
      {
        id: 'amber',
        label: 'Amber Apple',
        color: 0xffbf00,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.08, scoreThreshold: 20 },
        behavior: 'amber',
      },
      {
        id: 'fossil',
        label: 'Fossil Apple',
        color: 0xd2b48c,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.06, scoreThreshold: 30 },
        behavior: 'fossil',
      },
      {
        id: 'relic',
        label: 'Relic Apple',
        color: 0x9370db,
        outlineDarkenFactor: 0.45,
        spawn: { base: 0.03, scoreThreshold: 50 },
        behavior: 'relic',
      },
    ],
    skittishMoveChance: 0.225,
  },
  quests: {
    initialQuestCount: 0,
    initialQuestIds: [],
    maxActiveQuests: 12,
    questOfferChance: 0,
  },
  features: {
    enabled: [
      'coreScore',
      'wrapWall',
      'bonusApple',
      'hungerTimer',
      'religionChoice',
      'killstreakArsenal',
      'starforgedVanguard',
      'coordinates',
      'minecraft',
      'radio',
      'lindseyBirthday25',
    ],
  },
  character: {
    mode: 'snake',
    raccoon: DEFAULT_RACCOON_MODE_CONFIG,
  },
  atmosphere: defaultAtmosphereConfig,
  freakerDennis: {
    rainbowPalette: {
      enabled: true,
      colors: ['#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#0000FF', '#4B0082', '#9400D3'],
      segmentIndex: 0,
      speed: 0.1,
    },
    tracking: {
      enabled: true,
      detectionRadius: 12,
      moveSpeedBonus: 1.5,
      minDistance: 3,
      maxDistance: 15,
      changeThreshold: 0.7,
    },
    difficulty: {
      health: 150,
      pullRadius: 10,
      pullStrength: 0.6,
      spawnChance: 0.03,
      damageResistance: 0.2,
    },
  },
  roamingSnakes: defaultRoamingSnakeConfig,
};
