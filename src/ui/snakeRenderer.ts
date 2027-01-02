import { clothingFit, type SnakeClothing } from '../inventory/snakeClothing.js';
import { SnakeClothingTextures } from './spriteRecipes/snakeClothingRecipe.js';
import { SnakeReactionView } from './presentation/snakeReactionView.js';
import type { SnakeReactions } from './presentation/snakeReactions.js';
import { appleFrame, drawTube } from './presentation/dimensional.js';
import { townWell } from '../status/townWell.js';
import { drawVenue } from '../disco/venue.js';
import { danceOffset, type DanceFrame } from '../disco/performance.js';
import { bankFrame } from '../bank/branch.js';
import { drawRealty } from '../realty/art.js';
import type { Deed } from '../realty/property.js';
import { altar } from '../cult/church.js';
import { fixturePower, roomFixtures } from './worldLights.js';
import { SurfaceMap, surfaceSamples } from './surfaceMap.js';
import { RoomLighting, SAMPLES, objectShadows, type LightNeighbor } from './roomLighting.js';
import {
  roomDecorationAt,
  roomDecorationSignature,
  structureBarrierMarks,
  structureBarrierMaterial,
} from './presentation/roomDecoration.js';
import { animalThreatColor, enemyThreatColor } from './presentation/entityThreat.js';
import { applePresentationId, appleRenderSlots } from './presentation/appleRenderSlots.js';
import {
  actorWorldTextureSize,
  enemyVisualIdentity,
  ensureActorWorldTextures,
} from './presentation/actorWorldVisuals.js';
import { villageDressingAt, type VillageDressing } from '../world/village.js';
import { getManualMovementBounds } from '../world/manualMovementPolicy.js';
import type { TownBuildingKind } from '../world/town.js';
import { roomRoads, townRoadCells } from '../world/townRoads.js';
import type { ComputerLocation } from '../computers/computerWorld.js';
import Phaser from 'phaser';
import { MasonryExpiry, type MasonryBlock } from './masonryExpiry.js';
import { paletteConfig, darkenColor } from '../config/palette.js';
import { positiveMod } from '../world/generation/worldHash.js';
import type { GridConfig } from '../config/gameConfig.js';
import type { Vector2Like } from '../core/math.js';
import type { RoomSnapshot } from '../world/types.js';
import { isChasmTile } from '../world/chasms.js';
import { blendSurveyGroundColor } from './surveyGroundColor.js';
import type { AppleSnapshot } from '../apples/types.js';
import { RuntimeSpriteFactory } from './runtimeSpriteFactory.js';
import { getBiomeDefinition } from '../world/biomes.js';
import { getEmoticonDefinition } from '../emoticons/emoticonCatalog.js';
import {
  snakeSpriteRecipe,
  type SnakeSpritePalette,
  type SnakeSpriteVariant,
} from './spriteRecipes/snakeRecipe.js';
import {
  appleSpriteRecipe,
  type AppleSpritePalette,
  type AppleSpriteVariant,
} from './spriteRecipes/appleRecipe.js';
import {
  snakeHatRecipe,
  type SnakeHatPalette,
  type SnakeHatStyle,
  type SnakeHatVariant,
} from './spriteRecipes/snakeHatRecipe.js';
import {
  enemySpriteRecipe,
  type EnemySpritePalette,
  type EnemySpriteVariant,
} from './spriteRecipes/enemyRecipe.js';
import {
  furnitureSpriteRecipe,
  furnitureVariantForTile,
  type FurnitureSpritePalette,
  type FurnitureSpriteVariant,
} from './spriteRecipes/furnitureRecipe.js';
import {
  ANIMAL_PALETTES,
  animalSpriteRecipe,
  animalSpriteVariantFor,
  type AnimalSpritePalette,
  type AnimalSpriteVariant,
} from './spriteRecipes/animalRecipe.js';
import {
  ambientCanopyRecipe,
  vegetationSpriteRecipe,
  type VegetationSpritePalette,
  type VegetationSpriteVariant,
} from './spriteRecipes/vegetationRecipe.js';
import type { EnemyInstance, BulletInstance } from '../systems/enemies.js';
import { firearmDirections, getAdvancedFirearm } from '../systems/firearmCatalog.js';
import { traceProjectileCells } from '../systems/projectileGeometry.js';
import {
  heldWeaponRecipe,
  heldWeaponVariant,
  type HeldWeaponVariant,
} from './spriteRecipes/heldWeaponRecipe.js';
import { advancedProjectileAppearance } from './presentation/projectileAppearance.js';
import type { AnimalInstance } from '../animals/types.js';
import type { BombInstance, FootballInstance } from '../game/snakeGame.js';
import type { ResolvedAtmosphereView } from '../world/atmosphereTypes.js';
import type { Dlss5InterpolatedSprite } from './presentation/dlss5/dlss5PresentationProcessor.js';
import type { WorldRenderScene } from './presentation/worldRenderScene.js';

type PowerupKind = NonNullable<RoomSnapshot['powerup']>['kind'];

interface RetainedPresentationTarget {
  object: Phaser.GameObjects.Image;
  offsetX: number;
  offsetY: number;
}

const LADDER_OUTLINE_ALPHA = 0.8;
const LADDER_OUTLINE_WIDTH = 1;
const APPLE_OUTLINE_ALPHA = 0.85;
const APPLE_OUTLINE_WIDTH = 1;
const APPLE_LAYER_DEPTH = 20;
const SNAKE_LAYER_DEPTH = 22;
const ANIMAL_LAYER_DEPTH = 18;
const ENEMY_LAYER_DEPTH = 23;
const BULLET_LAYER_DEPTH = 26;
const FURNITURE_LAYER_DEPTH = 21;
const VEGETATION_LAYER_DEPTH = 19;
const POWERUP_LAYER_DEPTH = 20.5;
const MOSAIC_COAST_WALL_COLORS = {
  stucco: 0xf6eedc,
  stuccoAlt: 0xe8dcc6,
  outline: 0x382818,
  castShadow: 0x5b4633,
  terracottaCap: 0xb65a38,
  crack: 0x6a5746,
};

const EMPTY_ENEMIES: readonly EnemyInstance[] = [];

const TOWN_SIGN_STYLES: Partial<
  Record<
    TownBuildingKind,
    { palette: [number, number]; ink: number; background?: number; icon: readonly string[] }
  >
> = {
  dlcStore: {
    palette: [0x552586, 0xffd34e],
    background: 0x552586,
    ink: 0xffd34e,
    icon: ['...X...', '..XXXX.', '.X.X...', '..XXX..', '...X.X.', '.XXXX..', '...X...'],
  },
  generalStore: {
    palette: [0x607a4b, 0xe1d3a5],
    ink: 0x79502e,
    icon: ['..XXX..', '.XXXXX.', 'XX.X.XX', 'XXXXXXX', 'XX.X.XX', '.XXXXX.', '..XXX..'],
  },
  weaponShop: {
    palette: [0x794338, 0xffefce],
    ink: 0x29253a,
    icon: ['......X', '.....XX', 'X...XX.', '.X.XX..', '..XX...', '.X..X..', 'X......'],
  },
  gardenCenter: {
    palette: [0x387248, 0xffefce],
    ink: 0x29253a,
    icon: ['....XXX', '...XXXX', '...XXX.', 'XX.X...', 'XXX....', '..XX...', '...X...'],
  },
  barberShop: {
    palette: [0x497692, 0xffefce],
    ink: 0x29253a,
    icon: ['XX...XX', '.X...X.', '..X.X..', '...X...', '.XX.XX.', 'X.X.X.X', '.X...X.'],
  },
  butcherShop: {
    palette: [0xa84c42, 0xf0d5ae],
    ink: 0x555e62,
    icon: ['XXXXXX.', 'XXXXXX.', 'XXXXXX.', '..XX...', '..XX...', '..XX...', '..XX...'],
  },
  potionMaker: {
    palette: [0x795d91, 0xd6bbd8],
    ink: 0x76489a,
    icon: ['..XXX..', '...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', 'XXXXXXX', '.XXXXX.'],
  },
  mapper: {
    palette: [0x9b7e4a, 0xe2d0a3],
    ink: 0x855e31,
    icon: ['XX.XX.X', 'XXXXXXX', 'X.X.X.X', 'X.XXX.X', 'X.X.X.X', 'XXXXXXX', 'X.XX.XX'],
  },
  disco: {
    palette: [0x4a215c, 0xff65cd],
    ink: 0x411356,
    icon: ['....X..', '....XX.', '....X.X', '....X..', '.XXXX..', 'XXXXX..', '.XXX...'],
  },
  abandonedArcade: {
    palette: [0x24293a, 0x61e9cb],
    ink: 0x134654,
    icon: ['..X.X..', '...X...', '.XXXXX.', 'XX.X.XX', 'XXXXXXX', 'X.....X', '.X...X.'],
  },
  gym: {
    palette: [0x244254, 0x91e7da],
    ink: 0x214858,
    icon: ['.......', '.X...X.', 'XX...XX', 'XXXXXXX', 'XX...XX', '.X...X.', '.......'],
  },
  wizardShop: {
    palette: [0x4c628b, 0xb3bdd2],
    ink: 0x5e478b,
    icon: ['...X...', '..XX...', '..XXX..', '.XXXX..', '.XXXXX.', 'XXXXXXX', 'XXXXXXX'],
  },
  tavern: {
    palette: [0x945834, 0xe3c08a],
    ink: 0x895321,
    icon: ['.XXXX..', 'XXXXXX.', 'X.XX.XX', 'X.XX.XX', 'X.XX.X.', 'XXXXX..', '.XXX...'],
  },
  inn: {
    palette: [0x945834, 0xe3c08a],
    ink: 0x79502e,
    icon: ['X......', 'X.XX...', 'XXXXXX.', 'XXXXXXX', 'XXXXXXX', 'X.....X', 'X.....X'],
  },
  townHall: {
    palette: [0x647279, 0xe6d7b5],
    ink: 0x55636c,
    icon: ['...X...', '..XXX..', '.XXXXX.', 'XXXXXXX', '.X.X.X.', '.X.X.X.', 'XXXXXXX'],
  },
};

interface SnakeRenderOptions {
  dance?: DanceFrame;
  wallSenseRadius?: number;
  snakeColor?: number;
  poweredUp?: boolean;
  ghostly?: boolean;
  direction?: Vector2Like;
  dimensional?: boolean;
  snakeRenderStyle?: 'sprite' | 'retro-grid';
  clothing?: SnakeClothing;
  equippedWeaponId?: string | null;
  characterMode?: 'snake' | 'raccoon';
  hiddenAppleTile?: Vector2Like;
  appleSnapshots?: readonly AppleSnapshot[];
  otherPlayers?: readonly {
    presentationBody?: readonly Vector2Like[];
    id: string;
    name?: string;
    activeEmoticon?: string | null;
    body: readonly Vector2Like[];
    direction: Vector2Like;
    color?: number;
    appearance?: import('../players/playerTypes.js').PlayerAppearance;
    clothing?: SnakeClothing;
    equippedWeaponId?: string | null;
  }[];
  localPlayerName?: string;
  snakePalette?: SnakeSpritePalette;
  cowboyHat?: boolean;
  activeHat?: SnakeHatStyle | null;
  activeEmoticon?: string | null;
  enemies?: readonly EnemyInstance[];
  followers?: readonly EnemyInstance[];
  bullets?: readonly BulletInstance[];
  footballs?: readonly FootballInstance[];
  bombs?: readonly BombInstance[];
  animals?: readonly AnimalInstance[];
  alchemyStation?: { roomId: string; x: number; y: number } | null;
  computer?: ComputerLocation;
  atmosphere?: ResolvedAtmosphereView;
  surfaces?: Record<string, string>;
  dynamicLighting?: boolean;
  thermalBody?: {
    current: number;
    max: number;
    hazard: 'hot' | 'cold' | null;
    active: boolean;
  };
  lightningStrike?: {
    x: number;
    y: number;
    radius: number;
    ticksRemaining: number;
    phase: 'warning' | 'strike';
  } | null;
  /** Wall lethal-step hold (SnakeGame.getWallCollisionHold); null hides the bar. */
  wallCollisionHold?: { fractionRemaining: number } | null;
  renderTimeMs?: number;
  arcaneAction?: {
    sequence: number;
    kind: 'firebolt' | 'drink';
    itemId?: string;
    direction?: Vector2Like;
    roomId: string;
  };
  townDoorBanner?: {
    x: number;
    y: number;
    label: string;
    detail: string;
    alpha: number;
    closed: boolean;
  };
  renderRooms?: readonly RoomRenderEntry[];
  renderScale?: number;
  surveyBackgroundColor?: (roomId: string) => number;
  presentationScene?: WorldRenderScene;
}

export interface RoomRenderEntry {
  room: RoomSnapshot;
  roomId: string;
  offset: Vector2Like;
  apple?: AppleSnapshot | null;
  appleSnapshots?: readonly AppleSnapshot[];
  enemies?: readonly EnemyInstance[];
  followers?: readonly EnemyInstance[];
  bullets?: readonly BulletInstance[];
  footballs?: readonly FootballInstance[];
  bombs?: readonly BombInstance[];
  animals?: readonly AnimalInstance[];
}

interface RoomScenerySprite {
  x: number;
  y: number;
  texture: string;
  depth: number;
  size: number;
  alpha: number;
  tint?: number;
  canopy?: boolean;
}

interface StaticRoomLayer {
  surface?: {
    field: SurfaceMap;
    texture: Phaser.Textures.CanvasTexture;
    image: Phaser.GameObjects.Image;
    buffer: ImageData;
  };
  lightField?: RoomLighting;
  lighting?: {
    field: RoomLighting;
    texture: Phaser.Textures.CanvasTexture;
    image: Phaser.GameObjects.Image;
    buffer: ImageData;
  };
  signature: string;
  // Replica rooms are replaced, never mutated in place, so the computed
  // signature can be reused while the same room object (and survey
  // neighbors) is drawn again. markStaticRoomDirty clears this.
  sourceRoom?: RoomSnapshot;
  sourceNeighborKey?: string;
  floors: Phaser.GameObjects.RenderTexture;
  walls: Phaser.GameObjects.RenderTexture;
  scenery: readonly RoomScenerySprite[];
  sceneryContainers?: Map<number, Phaser.GameObjects.Container>;
}

interface RoomPlacement {
  room: RoomSnapshot;
  offset: Vector2Like;
}

export interface RenderDiagnostics {
  staticCacheStatus: 'cached' | 'rebuilt' | 'dirty' | 'disabled';
  staticTileCount: number;
  dynamicObjectCount: number;
  treeTileCount: number;
  detailedTreeTileCount: number;
  cheapForestTileCount: number;
}

export class SnakeRenderer {
  getPlayerPresentation() {
    return [...this.otherSnakeSprites].map(([id, retained]) => ({
      id,
      textures: retained.sprites
        .filter((sprite) => sprite.visible)
        .map((sprite) => sprite.texture.key),
      hat: retained.hat.visible ? retained.hat.texture.key : null,
    }));
  }

  private readonly playerNameplates = new Map<string, Phaser.GameObjects.Text>();
  private readonly spriteFactory: RuntimeSpriteFactory;
  private readonly overlayGraphics: Phaser.GameObjects.Graphics;
  private localShadowField?: RoomLighting;
  private readonly lightGlowGraphics: Phaser.GameObjects.Graphics;
  private dlss5LightGlowFx: Phaser.FX.Glow | null = null;
  private readonly otherSnakeSprites = new Map<
    string,
    {
      sprites: Phaser.GameObjects.Image[];
      hat: Phaser.GameObjects.Image;
      weapon: Phaser.GameObjects.Image;
    }
  >();
  private readonly snakeSprites: Phaser.GameObjects.Image[] = [];
  private shadows?: ReturnType<typeof objectShadows>;
  private readonly shadowSprites: Phaser.GameObjects.Image[] = [];
  private shadowCount = 0;
  private residentShadowStart = 0;
  private readonly snakeLayer: Phaser.GameObjects.Container;
  private readonly hatSprite: Phaser.GameObjects.Image;
  private readonly heldWeaponSprite: Phaser.GameObjects.Image;
  private readonly heldWeaponTextureKeys: Record<HeldWeaponVariant, string>;
  deed?: Deed;
  private wallGraphics: Phaser.GameObjects.Graphics;
  private readonly shadowGraphics: Phaser.GameObjects.Graphics;
  private readonly baseTintGraphics: Phaser.GameObjects.Graphics;
  private readonly staticRoomLayers = new Map<string, StaticRoomLayer>();
  private readonly defaultSnakeTextureKeys: Record<SnakeSpriteVariant, string>;
  private readonly appleTextureKeys: Record<AppleSpriteVariant, string>;
  private readonly clothingTextures = new SnakeClothingTextures();
  private readonly reactionView = new SnakeReactionView();

  animateSnake(state: SnakeReactions): void {
    this.clothingTextures.animate(this.scene.time?.now ?? performance.now());
    this.reactionView.draw(state, this.snakeSprites, this.hatSprite, this.snakeLayer);
  }

  private tube?: Phaser.GameObjects.Graphics;
  private readonly spinning = new Set<Phaser.GameObjects.Image>();
  spinApples(now: number): void {
    for (const sprite of this.spinning) {
      if (sprite.visible) sprite.setTexture(appleFrame(this.scene, now));
    }
  }

  private readonly appleSprites: Phaser.GameObjects.Image[] = [];
  private readonly hatTextureKeys: Record<SnakeHatVariant, string>;
  private readonly hatTextureCache: Partial<
    Record<SnakeHatStyle, Record<SnakeHatVariant, string>>
  > = {};
  private readonly emoticonBubbleGraphics: Phaser.GameObjects.Graphics;
  private readonly emoticonBubbleText: Phaser.GameObjects.Text;
  private readonly animalTextureKeys: Record<AnimalSpriteVariant, string>;
  private readonly animalSprites: Phaser.GameObjects.Image[] = [];
  private readonly enemyTextureKeys: Record<EnemySpriteVariant, string>;
  private readonly enemySprites: Phaser.GameObjects.Image[] = [];
  private readonly bulletSprites: Phaser.GameObjects.Image[] = [];
  private readonly footballSprites: Phaser.GameObjects.Image[] = [];
  private readonly bombSprites: Phaser.GameObjects.Image[] = [];
  private readonly furnitureTextureKeys: Record<FurnitureSpriteVariant, string>;
  private readonly furnitureSprites: Phaser.GameObjects.Image[] = [];
  private readonly vegetationTextureKeys: Record<VegetationSpriteVariant, string>;
  private readonly vegetationSprites: Phaser.GameObjects.Image[] = [];
  private readonly ambientCanopyTextureKeys: Record<'broad' | 'conifer' | 'round', string>;
  private readonly powerupTextureKeys: Record<PowerupKind, string>;
  private readonly footballTextureKey: string;
  private readonly bombTextureKey: string;
  private readonly powerupSprites: Phaser.GameObjects.Image[] = [];
  private surveyBackgroundColor?: (roomId: string) => number;
  private readonly surveyColorsThisDraw = new Map<string, number>();
  private staticCacheHits = 0;
  private staticCacheRebuilds = 0;
  private staticCacheEvictions = 0;
  private renderScale = 1;
  private lastArcaneSequence = -1;
  private arcanePresentationStart = Number.NEGATIVE_INFINITY;
  /** Rebuilt in place every render; render() must not hand out a second map. */
  private readonly roomPlacements = new Map<string, RoomPlacement>();
  private readonly presentationSprites = new Map<string, WorldRenderScene['sprites'][number]>();
  private activePresentationSprites: ReadonlyMap<string, WorldRenderScene['sprites'][number]> =
    this.presentationSprites;
  private cachedSnakePalette: SnakeSpritePalette | null = null;
  private cachedSnakePaletteSource: string | null = null;
  private lastRenderScale = -1;
  private townDoorBannerText?: Phaser.GameObjects.Text;
  private readonly retainedPresentationTargets = new Map<string, RetainedPresentationTarget[]>();
  // Tracks masonry block creation timestamps for crumbling animation
  private readonly masonryExpiry = new MasonryExpiry();
  private renderDiagnostics: RenderDiagnostics = {
    staticCacheStatus: 'disabled',
    staticTileCount: 0,
    dynamicObjectCount: 0,
    treeTileCount: 0,
    detailedTreeTileCount: 0,
    cheapForestTileCount: 0,
  };

  constructor(
    private readonly scene: Phaser.Scene,
    private graphics: Phaser.GameObjects.Graphics,
    wallGraphics: Phaser.GameObjects.Graphics,
    private readonly grid: GridConfig,
  ) {
    this.wallGraphics = wallGraphics;
    this.shadowGraphics = this.scene.add.graphics();
    this.baseTintGraphics = this.scene.add.graphics();
    this.overlayGraphics = this.scene.add.graphics().setDepth(BULLET_LAYER_DEPTH + 0.75);
    this.lightGlowGraphics = this.scene.add
      .graphics()
      .setDepth(BULLET_LAYER_DEPTH + 0.72)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.spriteFactory = new RuntimeSpriteFactory(scene);
    this.defaultSnakeTextureKeys = this.spriteFactory.ensureRecipe(
      snakeSpriteRecipe,
      this.grid.cell,
      this.buildSnakePalette(),
    );
    this.appleTextureKeys = this.spriteFactory.ensureRecipe(
      appleSpriteRecipe,
      this.grid.cell,
      this.buildApplePalette(),
    );
    this.appleSprites.push(this.createAppleSprite());
    this.hatTextureKeys = this.spriteFactory.ensureRecipe(
      snakeHatRecipe,
      this.grid.cell,
      this.buildHatPalette(),
    );
    this.enemyTextureKeys = this.spriteFactory.ensureRecipe(
      enemySpriteRecipe,
      this.grid.cell,
      this.buildEnemyPalette(),
    );
    this.furnitureTextureKeys = this.spriteFactory.ensureRecipe(
      furnitureSpriteRecipe,
      this.grid.cell,
      this.buildFurniturePalette(),
    );
    this.vegetationTextureKeys = this.spriteFactory.ensureRecipe(
      vegetationSpriteRecipe,
      this.grid.cell,
      this.buildVegetationPalette(),
    );
    this.ambientCanopyTextureKeys = this.spriteFactory.ensureRecipe(
      ambientCanopyRecipe,
      this.grid.cell * 3,
      undefined,
    );
    this.animalTextureKeys = this.spriteFactory.ensureRecipe(
      animalSpriteRecipe,
      this.grid.cell,
      this.buildAnimalPalette(),
    );
    this.powerupTextureKeys = this.ensurePowerupOrbTextures();
    this.footballTextureKey = this.ensureDynamicOrbTexture(
      'football',
      0x8b4a24,
      0xf3eee2,
      'football',
    );
    this.bombTextureKey = this.ensureDynamicOrbTexture('bomb', 0x20232a, 0xffd166, 'bomb');
    this.powerupSprites.push(this.createPowerupSprite());
    this.snakeLayer = this.scene.add.container(0, 0).setDepth(SNAKE_LAYER_DEPTH);
    this.hatSprite = this.scene.add
      .image(0, 0, this.hatTextureKeys['hat-up'])
      .setDepth(SNAKE_LAYER_DEPTH + 1)
      .setVisible(false)
      .setOrigin(0.5, 0.5);
    this.heldWeaponTextureKeys = this.spriteFactory.ensureRecipe(heldWeaponRecipe, 32, null);
    this.heldWeaponSprite = this.scene.add
      .image(0, 0, this.heldWeaponTextureKeys.revolver)
      .setDepth(SNAKE_LAYER_DEPTH + 1)
      .setVisible(false);
    this.emoticonBubbleGraphics = this.scene.add
      .graphics()
      .setDepth(SNAKE_LAYER_DEPTH + 2)
      .setBlendMode(Phaser.BlendModes.NORMAL);
    this.emoticonBubbleText = this.scene.add
      .text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#fff4a8',
        stroke: '#1b1024',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(SNAKE_LAYER_DEPTH + 3)
      .setVisible(false);
  }

  getWorldPosition(position: Vector2Like, currentRoomId: string): { x: number; y: number } {
    const [roomX, roomY] = this.parseRoomCoordinates(currentRoomId);
    const localX = position.x - roomX * this.grid.cols;
    const localY = position.y - roomY * this.grid.rows;

    return {
      x: localX * this.grid.cell,
      y: localY * this.grid.cell,
    };
  }

  render(
    room: RoomSnapshot,
    snakeBody: readonly Vector2Like[],
    currentRoomId: string,
    appleInfo?: AppleSnapshot | null,
    options: SnakeRenderOptions = {},
  ): void {
    this.snakeLayer.setVisible(true);
    this.spinning.clear();
    this.tube?.clear();
    this.clothingTextures.beginFrame();
    this.reactionView.clear();
    this.graphics.clear();
    this.shadowGraphics.clear();
    this.baseTintGraphics.clear();
    if (this.baseTintGraphics.depth !== this.graphics.depth - 0.02) {
      // Above cached floors (-0.01), below the retro body drawn on graphics.
      this.shadowGraphics.setDepth(this.graphics.depth - 0.005);
      this.baseTintGraphics.setDepth(this.graphics.depth - 0.02);
    }
    this.graphics.clearMask();
    this.overlayGraphics.clear();
    this.overlayGraphics.clearMask();
    this.lightGlowGraphics.clear();
    this.lightGlowGraphics.clearMask();

    this.wallGraphics.clear();

    const opts = options ?? {};
    this.surveyBackgroundColor = opts.surveyBackgroundColor;
    this.surveyColorsThisDraw.clear();
    this.renderScale = Phaser.Math.Clamp(opts.renderScale ?? 1, 0.05, 4);
    // Scale setters flush render state; only pay when the scale actually moved.
    if (this.lastRenderScale !== this.renderScale) {
      this.lastRenderScale = this.renderScale;
      this.graphics.setScale(this.renderScale);
      this.shadowGraphics.setScale(this.renderScale);
      this.baseTintGraphics.setScale(this.renderScale);
      this.wallGraphics.setScale(this.renderScale);
      this.overlayGraphics.setScale(this.renderScale);
      this.lightGlowGraphics.setScale(this.renderScale);
    }
    // Rebuild the presentation lookup in place: a fresh Map per frame churned
    // the GC on the DLSS5/first-person path for no gain.
    this.presentationSprites.clear();
    for (const sprite of opts.presentationScene?.sprites ?? []) {
      this.presentationSprites.set(sprite.id, sprite);
    }
    this.retainedPresentationTargets.clear();
    const renderRooms =
      opts.renderRooms && opts.renderRooms.length > 0
        ? opts.renderRooms
        : [
            {
              room,
              roomId: currentRoomId,
              offset: { x: 0, y: 0 },
              apple: appleInfo ?? null,
              appleSnapshots: opts.appleSnapshots,
              enemies: opts.enemies ?? [],
              followers: opts.followers ?? [],
              bullets: opts.bullets ?? [],
              footballs: opts.footballs ?? [],
              bombs: opts.bombs ?? [],
              animals: opts.animals ?? [],
            },
          ];
    // Room placements are keyed by room id; update the retained map in place
    // instead of allocating a fresh one (and 1-9 placement objects) per draw.
    this.roomPlacements.clear();
    for (const entry of renderRooms) {
      this.roomPlacements.set(entry.roomId, { room: entry.room, offset: entry.offset });
    }
    const roomPlacements = this.roomPlacements;
    for (const [roomId, layer] of this.staticRoomLayers) {
      if (!roomPlacements.has(roomId)) {
        if (layer.floors.visible) layer.floors.setVisible(false);
        if (layer.walls.visible) layer.walls.setVisible(false);
        layer.surface?.image.setVisible(false);
        layer.lighting?.image.setVisible(false);
        layer.sceneryContainers?.forEach((container) => {
          if (container.visible) container.setVisible(false);
        });
      }
    }
    this.beginRenderDiagnostics(room, snakeBody, appleInfo ?? null, opts);

    this.drawTownDoorBanner(opts.townDoorBanner);
    const lighting = opts.dynamicLighting === false ? undefined : opts.atmosphere;
    this.localShadowField = undefined;
    this.shadows = lighting ? objectShadows(room, lighting) : undefined;
    this.shadowCount = 0;
    this.drawAtmosphereBaseTint(opts.atmosphere);
    let furnitureIndex = 0;
    let vegetationIndex = 0;
    const head = snakeBody[0];
    const vegetationViewer = head
      ? this.getRenderTilePosition(head, currentRoomId, room, roomPlacements)
      : null;
    let appleIndex = 0;
    let powerupIndex = 0;
    let enemyIndex = 0;
    let bulletIndex = 0;
    let animalIndex = 0;
    let footballIndex = 0;
    let bombIndex = 0;
    // Prepare every visible field before either side of a seam samples it.
    if (lighting && renderRooms.length > 1)
      for (const entry of renderRooms) {
        const layer = this.drawCachedRoom(entry.room, entry.offset);
        layer.lightField ??= new RoomLighting(entry.room);
      }
    for (const entry of renderRooms) {
      const layer =
        lighting && renderRooms.length > 1
          ? (this.staticRoomLayers.get(entry.roomId) ??
            this.drawCachedRoom(entry.room, entry.offset))
          : this.drawCachedRoom(entry.room, entry.offset);
      this.drawSurface(layer, entry.room, opts.surfaces?.[entry.roomId]);
      this.drawRoomLighting(layer, entry.room, lighting, opts.renderTimeMs ?? 0);
      if (
        lighting &&
        renderRooms.length === 1 &&
        this.shadows?.snake.alpha === 0.1 &&
        lighting.darkness.darknessAlpha > 0.08
      )
        this.localShadowField = layer.lightField;
      this.withRoomOffset(entry.offset, () => {
        if (entry.room.bank) this.drawBank(entry.room.bank);
        if (entry.room.town || entry.room.layer)
          drawRealty(entry.room, this.deed, this.wallGraphics, this.grid.cell);
        drawVenue(
          this.wallGraphics,
          entry.room,
          this.grid.cell,
          opts.renderTimeMs ?? 0,
          opts.dance,
        );
        this.drawChurch(entry.room, opts.renderTimeMs ?? 0);
        this.drawCaveLakeRewards(entry.room);
        this.drawMasonryBlocks(entry.room, (roomId, lx, ly) =>
          this.getMasonryBlockAge(roomId, lx, ly),
        );
        this.drawTemperatureReliefs(entry.room);
        this.drawMosaicCoastExposureOverlay(entry.room, opts.renderTimeMs ?? 0);
        this.drawAtmosphereGroundJuice(entry.room, opts.atmosphere, opts.renderTimeMs ?? 0);
        this.drawAtmosphereParticles(entry.room, opts.atmosphere, false, opts.renderTimeMs ?? 0);
        this.drawTreasure(entry.room);
        this.drawArcaneShrine(entry.room);
      });
      if (opts.renderRooms && !vegetationViewer) {
        this.drawRetainedScenery(layer, entry.offset);
      } else {
        layer.sceneryContainers?.forEach((container) => {
          if (container.visible) container.setVisible(false);
        });
        for (const item of layer.scenery) {
          const sprite =
            item.depth === FURNITURE_LAYER_DEPTH
              ? this.ensureFurnitureSprite(furnitureIndex++)
              : this.ensureVegetationSprite(vegetationIndex++);
          this.applyScenerySprite(sprite, item, entry.offset, this.renderScale, vegetationViewer);
        }
      }
      if (opts.computer?.roomId === entry.roomId) {
        const computer = opts.computer;
        this.ensureFurnitureSprite(furnitureIndex)
          .setTexture(this.furnitureTextureKeys.computer)
          .setDepth(FURNITURE_LAYER_DEPTH + 0.1)
          .setPosition(
            this.scaledPx((entry.offset.x + computer.x + 0.5) * this.grid.cell),
            this.scaledPx((entry.offset.y + computer.y + 0.5) * this.grid.cell),
          )
          .setDisplaySize(this.scaledPx(this.grid.cell), this.scaledPx(this.grid.cell))
          .setVisible(true);
        furnitureIndex += 1;
      }
      appleIndex = this.drawApple(
        entry.room,
        entry.apple ?? undefined,
        entry.offset,
        appleIndex,
        entry.roomId === currentRoomId ? opts.hiddenAppleTile : undefined,
        entry.appleSnapshots,
      );
      powerupIndex = this.drawPowerup(entry.room, entry.offset, powerupIndex);
      this.drawAlchemyStation(
        opts.alchemyStation?.roomId === entry.roomId ? opts.alchemyStation : null,
        entry.offset,
      );
      enemyIndex = this.drawEnemies(entry.enemies ?? EMPTY_ENEMIES, entry.offset, enemyIndex);
      enemyIndex = this.drawEnemies(entry.followers ?? EMPTY_ENEMIES, entry.offset, enemyIndex);
      animalIndex = this.drawAnimals(entry.animals ?? [], entry.offset, animalIndex);
      bulletIndex = this.drawBullets(entry.bullets ?? [], entry.offset, bulletIndex);
      footballIndex = this.drawFootballs(entry.footballs ?? [], entry.offset, footballIndex);
      bombIndex = this.drawBombs(entry.bombs ?? [], entry.offset, bombIndex);
      this.withRoomOffset(entry.offset, () => {
        this.drawAtmosphereParticles(entry.room, opts.atmosphere, true, opts.renderTimeMs ?? 0);
      });
    }
    this.hideUnusedSprites(this.furnitureSprites, furnitureIndex);
    this.hideUnusedSprites(this.vegetationSprites, vegetationIndex);
    this.hideUnusedSprites(this.appleSprites, appleIndex);
    this.hideUnusedSprites(this.enemySprites, enemyIndex);
    this.hideUnusedSprites(this.bulletSprites, bulletIndex);
    this.hideUnusedSprites(this.footballSprites, footballIndex);
    this.hideUnusedSprites(this.bombSprites, bombIndex);
    this.hideUnusedSprites(this.animalSprites, animalIndex);
    this.hideUnusedSprites(this.powerupSprites, powerupIndex);
    this.highlightWalls(room, snakeBody, currentRoomId, opts.wallSenseRadius ?? 0, roomPlacements);
    const dancing = opts.dance;
    const posed = dancing
      ? snakeBody.map((v, i) => {
          const offset = danceOffset(dancing, i);
          return { x: v.x + offset.x, y: v.y + offset.y };
        })
      : snakeBody;
    if (opts.characterMode === 'raccoon') {
      this.drawRaccoonPlayer(
        room,
        posed,
        currentRoomId,
        opts.direction ?? { x: 1, y: 0 },
        opts.poweredUp ?? false,
        opts.ghostly ?? false,
        roomPlacements,
      );
    } else if (opts.dimensional) {
      this.snakeSprites.forEach((sprite) => sprite.setVisible(false));
      this.hatSprite.setVisible(false);
      if (!this.tube) {
        this.tube = this.scene.add.graphics();
        this.snakeLayer.add(this.tube);
      }
      const points = posed.map((segment, index) => {
        const tile = this.getRenderTilePosition(segment, currentRoomId, room, roomPlacements);
        if (!tile) return null;
        return this.getPresentationTilePosition('snake:' + index) ?? tile;
      });
      drawTube(
        this.tube.setAlpha(opts.ghostly ? 0.4 : 1),
        points,
        this.scaledPx(this.grid.cell),
        opts.direction ?? { x: 1, y: 0 },
      );
    } else if (opts.snakeRenderStyle === 'retro-grid') {
      this.drawRetroGridSnake(
        room,
        posed,
        currentRoomId,
        opts.direction ?? { x: 1, y: 0 },
        opts.poweredUp ?? false,
        opts.activeHat ?? (opts.cowboyHat ? 'cowboy' : null),
        opts.thermalBody,
        opts.ghostly ?? false,
        roomPlacements,
      );
    } else {
      this.drawSnake(
        room,
        snakeBody,
        currentRoomId,
        opts.direction ?? { x: 1, y: 0 },
        opts.snakeColor,
        opts.poweredUp ?? false,
        opts.snakePalette,
        opts.activeHat ?? (opts.cowboyHat ? 'cowboy' : null),
        opts.thermalBody,
        opts.ghostly ?? false,
        roomPlacements,
        undefined,
        'snake',
        dancing ? posed : undefined,
        opts.clothing,
      );
    }
    const action = opts.arcaneAction;
    const headPosition = snakeBody[0];
    this.drawHeldWeapon(
      this.heldWeaponSprite,
      opts.renderRooms || opts.ghostly ? null : opts.equippedWeaponId,
      headPosition,
      opts.direction ?? { x: 1, y: 0 },
      room,
      currentRoomId,
      'snake',
      roomPlacements,
    );
    if (action && (action.roomId !== currentRoomId || opts.renderRooms || !headPosition)) {
      this.lastArcaneSequence = action.sequence;
      this.arcanePresentationStart = Number.NEGATIVE_INFINITY;
    } else if (action && headPosition) {
      const now = opts.renderTimeMs ?? this.scene.time.now;
      if (action.sequence !== this.lastArcaneSequence) {
        this.lastArcaneSequence = action.sequence;
        this.arcanePresentationStart = now;
      }
      const elapsed = now - this.arcanePresentationStart;
      const duration = action.kind === 'drink' ? 350 : 220;
      if (elapsed >= 0 && elapsed < duration) {
        const head = this.getRenderTilePosition(headPosition, currentRoomId, room, roomPlacements);
        if (head)
          this.drawArcanePresentation(
            (head.x + 0.5) * this.grid.cell,
            (head.y + 0.5) * this.grid.cell,
            action.kind,
            elapsed / duration,
            action.direction,
            action.itemId,
          );
      }
    }
    this.drawOtherPlayers(room, currentRoomId, opts.otherPlayers ?? [], roomPlacements);
    this.drawPlayerNameplates(
      room,
      currentRoomId,
      [{ id: 'local', name: opts.localPlayerName, body: snakeBody }, ...(opts.otherPlayers ?? [])],
      roomPlacements,
    );

    this.drawLightningStrikeMarker(opts.lightningStrike ?? null, opts.renderTimeMs ?? 0);
    this.drawSkyEventFlash(opts.atmosphere, opts.renderTimeMs ?? 0);
    this.drawLightningFlash(opts.atmosphere, opts.renderTimeMs ?? 0);
    this.drawEmoticonThoughtBubble(
      snakeBody,
      opts.activeEmoticon ?? null,
      opts.direction ?? { x: 1, y: 0 },
      opts.ghostly ?? false,
      room,
      currentRoomId,
      roomPlacements,
    );
    this.drawWallCollisionHoldBar(
      snakeBody,
      opts.wallCollisionHold ?? null,
      room,
      currentRoomId,
      roomPlacements,
    );
    this.residentShadowStart = this.shadowCount;
    this.hideUnusedSprites(this.shadowSprites, this.shadowCount);
  }

  private hideUnusedSprites(sprites: readonly Phaser.GameObjects.Image[], used: number): void {
    for (let index = used; index < sprites.length; index++) {
      const sprite = sprites[index];
      if (sprite?.visible) sprite.setVisible(false);
    }
  }

  hide(): void {
    this.shadows = undefined;
    this.hideUnusedSprites(this.shadowSprites, 0);
    this.townDoorBannerText?.setVisible(false);
    for (const label of this.playerNameplates.values()) label.setVisible(false);
    this.shadowGraphics.clear();
    this.baseTintGraphics.clear();
    for (const layer of this.staticRoomLayers.values()) {
      layer.floors.setVisible(false);
      layer.walls.setVisible(false);
      layer.surface?.image.setVisible(false);
      layer.lighting?.image.setVisible(false);
      layer.sceneryContainers?.forEach((container) => container.setVisible(false));
    }
    this.graphics.clear();
    this.graphics.clearMask();
    this.overlayGraphics.clear();
    this.overlayGraphics.clearMask();
    this.lightGlowGraphics.clear();
    this.lightGlowGraphics.clearMask();
    this.wallGraphics.clear();

    this.otherSnakeSprites.forEach((retained) => {
      retained.sprites.forEach((sprite) => sprite.setVisible(false));
      retained.hat.setVisible(false);
      retained.weapon.setVisible(false);
    });
    this.snakeLayer.setVisible(false);
    this.hatSprite.setVisible(false);
    this.heldWeaponSprite.setVisible(false);
    this.emoticonBubbleGraphics.clear();
    this.emoticonBubbleText.setVisible(false);
    this.furnitureSprites.forEach((sprite) => sprite.setVisible(false));
    this.vegetationSprites.forEach((sprite) => sprite.setVisible(false));
    this.appleSprites.forEach((sprite) => sprite.setVisible(false));
    this.enemySprites.forEach((sprite) => sprite.setVisible(false));
    this.bulletSprites.forEach((sprite) => sprite.setVisible(false));
    this.footballSprites.forEach((sprite) => sprite.setVisible(false));
    this.bombSprites.forEach((sprite) => sprite.setVisible(false));
    this.animalSprites.forEach((sprite) => sprite.setVisible(false));
    this.powerupSprites.forEach((sprite) => sprite.setVisible(false));
  }

  markStaticRoomDirty(roomId: string): void {
    const layer = this.staticRoomLayers.get(roomId);
    if (layer) {
      layer.signature = '';
      layer.sourceRoom = undefined;
    }
  }

  setDlss5EmissiveBloom(active: boolean): void {
    const postFx = this.lightGlowGraphics.postFX;
    if (!active) {
      if (this.dlss5LightGlowFx) {
        (
          postFx as Phaser.GameObjects.Components.FX & {
            remove(fx: Phaser.FX.Glow): Phaser.GameObjects.Components.FX;
          }
        ).remove(this.dlss5LightGlowFx);
        this.dlss5LightGlowFx = null;
      }
      return;
    }
    if (this.dlss5LightGlowFx || this.scene.game.renderer.type !== Phaser.WEBGL) {
      return;
    }
    this.dlss5LightGlowFx = postFx.addGlow(0x9ad1ff, 0.85, 0.18, false, 0.08, 8);
  }

  private withRoomOffset(offset: Vector2Like, draw: () => void): void {
    const x = offset.x * this.grid.cell;
    const y = offset.y * this.grid.cell;
    this.graphics.save();
    this.wallGraphics.save();
    try {
      this.graphics.translateCanvas(x, y);
      this.wallGraphics.translateCanvas(x, y);
      draw();
    } finally {
      this.wallGraphics.restore();
      this.graphics.restore();
    }
  }

  private scaledPx(value: number): number {
    return value * this.renderScale;
  }

  private getRenderSurfaceWidthPx(): number {
    return (this.grid.cols * this.grid.cell) / this.renderScale;
  }

  private getRenderSurfaceHeightPx(): number {
    return (this.grid.rows * this.grid.cell) / this.renderScale;
  }

  private drawAtmosphereBaseTint(view?: ResolvedAtmosphereView): void {
    if (!view || view.tint.alpha <= 0) {
      return;
    }
    const width = this.getRenderSurfaceWidthPx();
    const height = this.getRenderSurfaceHeightPx();
    this.baseTintGraphics.fillStyle(view.tint.color, view.tint.alpha).fillRect(0, 0, width, height);
  }

  private drawSurface(layer: StaticRoomLayer, room: RoomSnapshot, code?: string) {
    if (!code) {
      layer.surface?.image.setVisible(false);
      return;
    }
    if (!layer.surface) {
      const field = new SurfaceMap(room);
      const manager = this.scene.textures;
      const key = 'surface-' + Phaser.Utils.String.UUID();
      const texture = manager.createCanvas(key, field.width, field.height);
      if (!texture) return;
      texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      const image = this.scene.add.image(0, 0, key).setOrigin(0);
      image.once('destroy', () => {
        if (manager.exists(key)) manager.remove(key);
      });
      layer.surface = {
        field,
        texture,
        image,
        buffer: texture.getContext().createImageData(field.width, field.height),
      };
    }
    const { field, texture, image, buffer } = layer.surface;
    if (field.update(code, buffer.data)) {
      texture.getContext().putImageData(buffer, 0, 0);
      texture.refresh();
    }
    const scale = (this.grid.cell * this.renderScale) / surfaceSamples;
    if (image.x !== layer.floors.x || image.y !== layer.floors.y)
      image.setPosition(layer.floors.x, layer.floors.y);
    if (image.depth !== layer.floors.depth + 0.002) image.setDepth(layer.floors.depth + 0.002);
    if (image.scaleX !== scale) image.setScale(scale);
    if (!image.visible) image.setVisible(true);
  }

  private drawRoomLighting(
    layer: StaticRoomLayer,
    room: RoomSnapshot,
    view: ResolvedAtmosphereView | undefined,
    ms: number,
  ): void {
    if (!view) {
      layer.lighting?.image.setVisible(false);
      return;
    }
    if (!layer.lighting) {
      const field = (layer.lightField ??= new RoomLighting(room));
      const key = 'sun-' + Phaser.Utils.String.UUID();
      const manager = this.scene.textures;
      const texture = manager.createCanvas(key, field.width, field.height);
      if (!texture) return;
      texture.setFilter(Phaser.Textures.FilterMode.LINEAR);
      const image = this.scene.add
        .image(0, 0, key)
        .setOrigin(0)
        .setDepth(BULLET_LAYER_DEPTH + 0.7);
      image.once('destroy', () => {
        if (manager.exists(key)) manager.remove(key);
      });
      layer.lighting = {
        field,
        texture,
        image,
        buffer: texture.getContext().createImageData(field.width, field.height),
      };
    }
    const { field, texture, image, buffer } = layer.lighting;
    const peers: LightNeighbor[] = [];
    const origin = this.roomPlacements.get(room.id)?.offset;
    if (origin && !room.layer && !room.cave && this.roomPlacements.size > 1) {
      for (const [id, p] of this.roomPlacements) {
        if (id === room.id || p.room.layer || p.room.cave) continue;
        const other = this.staticRoomLayers.get(id)?.lightField;
        const x = p.offset.x - origin.x,
          y = p.offset.y - origin.y;
        if (other && Math.abs(x) <= this.grid.cols && Math.abs(y) <= this.grid.rows)
          peers.push({ field: other, x, y });
      }
    }
    if (field.update(view, ms, peers)) {
      buffer.data.set(field.rgba);
      texture.getContext().putImageData(buffer, 0, 0);
      texture.refresh();
    }
    image
      .setPosition(layer.floors.x, layer.floors.y)
      .setScale((this.grid.cell * this.renderScale) / SAMPLES)
      .setVisible(true);
    const c = this.grid.cell,
      g = this.lightGlowGraphics;
    for (const f of field.fixtures) {
      const strength = fixturePower(f, view);
      const x = Math.round((f.x + 0.5) * c + layer.floors.x / this.renderScale);
      const y = Math.round((f.y + 0.5) * c + layer.floors.y / this.renderScale);
      const u = Math.max(1, Math.round(c / 12));
      if (strength <= 0) continue;
      if (f.art === 'window') {
        for (const dx of [-3, 1])
          for (const dy of [-2, 1])
            g.fillStyle(f.color, 0.65 * strength).fillRect(x + dx * u, y + dy * u, u * 2, u * 2);
      } else if (f.art === 'sign' || f.art === 'ember') {
        g.fillStyle(f.color, 0.85)
          .fillRect(x - u * 4, y, u * 6, u)
          .fillRect(x + u, y - u * 2, u * 3, u * 2);
      } else if (f.art === 'crystal') {
        g.fillStyle(f.color, 0.9).fillTriangle(
          x,
          y - u * 4,
          x - u * 2,
          y + u * 2,
          x + u * 2,
          y + u * 2,
        );
      } else if (f.art) g.fillStyle(f.color, 0.82 * strength).fillRect(x - u, y - u, u * 2, u * 2);
      if (view.darkness.darknessAlpha > 0.06)
        g.fillStyle(f.color, 0.09 * strength)
          .fillCircle(x, y, c * 0.43)
          .fillStyle(f.color, 0.14 * strength)
          .fillCircle(x, y, c * 0.22);
    }
    for (const light of view.darkness.lightSources) {
      if (light.roomId === room.id && view.darkness.darknessAlpha > 0)
        this.drawWarmLightCore(
          {
            ...light,
            x: light.x + layer.floors.x / (this.grid.cell * this.renderScale),
            y: light.y + layer.floors.y / (this.grid.cell * this.renderScale),
          },
          ms,
        );
    }
  }

  private drawWarmLightCore(
    light: ResolvedAtmosphereView['darkness']['lightSources'][number],
    renderTimeMs: number,
  ): void {
    const radiusPx = light.radiusTiles * this.grid.cell;
    if (radiusPx <= 0 || light.intensity <= 0) {
      return;
    }
    const cx = light.x * this.grid.cell + this.grid.cell / 2;
    const cy = light.y * this.grid.cell + this.grid.cell / 2;
    const flicker = light.flicker ? 0.92 + Math.sin(renderTimeMs / 150 + light.y * 1.3) * 0.08 : 1;
    const warmAlpha = Math.min(0.14, light.intensity * flicker * 0.12);
    this.lightGlowGraphics
      .fillStyle(light.color, warmAlpha)
      .fillCircle(cx, cy, Math.min(this.grid.cell * 0.27, radiusPx * 0.26));
    this.lightGlowGraphics
      .fillStyle(light.color, warmAlpha * 0.35)
      .fillCircle(cx, cy, Math.min(this.grid.cell * 0.43, radiusPx * 0.42));
  }

  private drawAtmosphereGroundJuice(
    room: RoomSnapshot,
    view: ResolvedAtmosphereView | undefined,
    renderTimeMs: number,
  ): void {
    if (!view || view.activeJuice.length === 0) {
      return;
    }
    const cell = this.grid.cell;
    const roomHash = this.hashString(`${room.id}:${view.state.weatherSeed}`);
    if (view.activeJuice.includes('pond-ripples') || view.activeJuice.includes('moon-reflection')) {
      this.graphics.lineStyle(Math.max(1, Math.floor(cell * 0.08)), 0xc9f6ff, 0.28);
      const layout = room.layout;
      for (let y = 0; y < layout.length; y++) {
        const row = layout[y];
        for (let x = 0; x < row.length; x++) {
          const tile = row[x];
          if (
            (tile === '~' || tile === 'O') &&
            !isChasmTile(room, x, y) &&
            (x * 11 + y * 7 + roomHash) % 5 === 0
          ) {
            const pulse = 0.75 + Math.sin(renderTimeMs / 420 + x * 0.7 + y * 0.4) * 0.25;
            this.graphics.strokeEllipse(
              x * cell + cell / 2,
              y * cell + cell / 2,
              cell * (0.45 + pulse * 0.22),
              cell * (0.18 + pulse * 0.12),
            );
          }
        }
      }
    }
    if (
      view.activeJuice.includes('lantern-reflections') ||
      view.activeJuice.includes('neon-reflections') ||
      view.activeJuice.includes('oil-sheen')
    ) {
      const color = view.activeJuice.includes('neon-reflections') ? 0xff4fd8 : 0xffd48a;
      this.graphics.lineStyle(1, color, 0.22);
      for (let i = 0; i < 18; i++) {
        const x = ((roomHash + i * 17) % this.grid.cols) * cell + cell * 0.2;
        const y = ((roomHash + i * 29) % this.grid.rows) * cell + cell * 0.72;
        this.graphics.lineBetween(x, y, x + cell * 0.6, y + cell * 0.1);
      }
    }
    if (view.activeJuice.includes('glass-glare') || view.activeJuice.includes('prism-haze')) {
      this.graphics.lineStyle(1, 0xfff5c7, 0.18);
      for (let i = 0; i < 14; i++) {
        const x = ((roomHash + i * 23) % this.grid.cols) * cell;
        const y = ((roomHash + i * 31) % this.grid.rows) * cell;
        this.graphics.lineBetween(
          x + cell * 0.15,
          y + cell * 0.15,
          x + cell * 0.85,
          y + cell * 0.85,
        );
      }
    }
  }

  private drawAtmosphereParticles(
    room: RoomSnapshot,
    view: ResolvedAtmosphereView | undefined,
    foreground: boolean,
    renderTimeMs: number,
  ): void {
    if (!view || view.particles.density <= 0 || view.particles.alpha <= 0) {
      return;
    }
    const visual = view.localVisual;
    // Atmospheric scattering is part of the light field in both views.
    if (visual === 'fog' || visual === 'mist' || visual === 'steam' || visual === 'whiteout')
      return;
    if (foreground !== (visual === 'heatHaze' || visual === 'dryLightning')) return;
    const width = this.grid.cols * this.grid.cell;
    const height = this.grid.rows * this.grid.cell;
    const count = Math.floor(18 + view.particles.density * 150);
    const seed = this.hashString(`${room.id}:${view.state.weatherSeed}:${visual}`);
    const time = Math.max(0, renderTimeMs) * 0.001 * view.particles.speed;
    this.graphics.lineStyle(1, view.particles.color, view.particles.alpha);
    this.graphics.fillStyle(view.particles.color, view.particles.alpha);

    if (visual === 'heatHaze') {
      const lines = 11;
      this.graphics.lineStyle(1, 0xffc078, Math.min(0.2, view.particles.alpha));
      for (let i = 0; i < lines; i++) {
        const y = ((i + 1) / (lines + 1)) * height;
        const phase = time * 2.2 + i * 0.9;
        this.graphics.beginPath();
        this.graphics.moveTo(0, y);
        for (let x = 0; x <= width; x += this.grid.cell) {
          this.graphics.lineTo(x, y + Math.sin(phase + x * 0.018) * this.grid.cell * 0.18);
        }
        this.graphics.stroke();
      }
      return;
    }

    if (visual === 'dryLightning') {
      if ((view.state.weatherSeed + Math.floor(renderTimeMs / 180)) % 17 <= 1) {
        const x = ((seed % this.grid.cols) + 0.5) * this.grid.cell;
        this.graphics.lineStyle(2, 0xfff3a6, 0.45);
        this.graphics.beginPath();
        this.graphics.moveTo(x, 0);
        this.graphics.lineTo(x - this.grid.cell * 0.5, height * 0.28);
        this.graphics.lineTo(x + this.grid.cell * 0.35, height * 0.5);
        this.graphics.lineTo(x - this.grid.cell * 0.2, height * 0.72);
        this.graphics.stroke();
      }
      return;
    }

    if (
      visual === 'thunder' &&
      (view.state.weatherSeed + Math.floor(renderTimeMs / 180)) % 17 <= 1
    ) {
      const x = ((seed % this.grid.cols) + 0.5) * this.grid.cell;
      this.graphics.lineStyle(2, 0xfff3a6, 0.45);
      this.graphics.beginPath();
      this.graphics.moveTo(x, 0);
      this.graphics.lineTo(x - this.grid.cell * 0.5, height * 0.28);
      this.graphics.lineTo(x + this.grid.cell * 0.35, height * 0.5);
      this.graphics.lineTo(x - this.grid.cell * 0.2, height * 0.72);
      this.graphics.stroke();
      this.graphics.lineStyle(1, view.particles.color, view.particles.alpha);
    }

    for (let i = 0; i < count; i++) {
      const baseX = this.hashNumber(seed + i * 37) % width;
      const baseY = this.hashNumber(seed + i * 53) % height;
      const gust = Math.sin(time * 1.8 + i * 0.73) * this.grid.cell * 0.35;
      let x = baseX + 0.5;
      let y = baseY + 0.5;
      if (
        visual === 'rain' ||
        visual === 'heavyRain' ||
        visual === 'monsoon' ||
        visual === 'neonRain' ||
        visual === 'oilRain' ||
        visual === 'thunder'
      ) {
        const len =
          this.grid.cell *
          (visual === 'heavyRain' || visual === 'monsoon' || visual === 'thunder' ? 0.65 : 0.45);
        x = positiveMod(baseX - Math.floor(time * this.grid.cell * 9) + i * 3, width);
        y = positiveMod(baseY + Math.floor(time * this.grid.cell * 24), height);
        this.graphics.lineBetween(x, y, x - len * 0.35, y + len);
      } else if (
        visual === 'snow' ||
        visual === 'sleet' ||
        visual === 'ashfall' ||
        visual === 'fallout' ||
        visual === 'sporeCloud' ||
        visual === 'boneDust' ||
        visual === 'dustStorm' ||
        visual === 'leafFall' ||
        visual === 'petals' ||
        visual === 'fireflies' ||
        visual === 'aurora' ||
        visual === 'seaSpray' ||
        visual === 'caveDrip'
      ) {
        const fallSpeed =
          visual === 'snow' || visual === 'sleet'
            ? 4
            : visual === 'leafFall' || visual === 'petals'
              ? 2.2
              : visual === 'dustStorm'
                ? 10
                : 5;
        x = positiveMod(
          baseX + Math.floor(gust + time * this.grid.cell * (visual === 'dustStorm' ? 8 : 1.6)),
          width,
        );
        y = positiveMod(baseY + Math.floor(time * this.grid.cell * fallSpeed), height);
        const size =
          visual === 'leafFall' || visual === 'petals'
            ? this.grid.cell * 0.18
            : visual === 'fireflies'
              ? this.grid.cell * 0.12
              : this.grid.cell * 0.1;
        this.graphics.fillCircle(x, y, Math.max(1, size));
      }
    }
  }

  private drawLightningFlash(view: ResolvedAtmosphereView | undefined, renderTimeMs: number): void {
    if (!view || !view.gameplay.lightningProfile.enabled) {
      return;
    }
    if ((view.state.weatherSeed + Math.floor(renderTimeMs / 90)) % 37 > 1) {
      return;
    }
    this.overlayGraphics
      .fillStyle(0xfff3a6, 0.12)
      .fillRect(0, 0, this.grid.cols * this.grid.cell, this.grid.rows * this.grid.cell);
  }

  private drawLightningStrikeMarker(
    strike: SnakeRenderOptions['lightningStrike'],
    renderTimeMs: number,
  ): void {
    if (!strike) {
      return;
    }
    const cell = this.grid.cell;
    const cx = strike.x * cell + cell / 2;
    const cy = strike.y * cell + cell / 2;
    const radius = Math.max(cell * 0.55, (strike.radius + 0.65) * cell);
    if (strike.phase === 'strike') {
      this.overlayGraphics.fillStyle(0xfff4a8, 0.22).fillCircle(cx, cy, radius * 1.3);
      this.overlayGraphics.lineStyle(3, 0xffffff, 0.8).strokeCircle(cx, cy, radius);
      this.overlayGraphics.lineStyle(2, 0xfff4a8, 0.95);
      this.overlayGraphics.beginPath();
      this.overlayGraphics.moveTo(cx, 0);
      this.overlayGraphics.lineTo(cx - cell * 0.35, cy - cell * 0.45);
      this.overlayGraphics.lineTo(cx + cell * 0.22, cy - cell * 0.05);
      this.overlayGraphics.lineTo(cx - cell * 0.14, cy + cell * 0.42);
      this.overlayGraphics.stroke();
      return;
    }
    const pulse = 0.55 + Math.sin(renderTimeMs / 90) * 0.25;
    const alpha = 0.34 + pulse * 0.18;
    this.overlayGraphics.lineStyle(2, 0xfff4a8, alpha).strokeCircle(cx, cy, radius);
    this.overlayGraphics.lineStyle(1, 0xffffff, alpha * 0.75);
    this.overlayGraphics.strokeRect(
      strike.x * cell + 2,
      strike.y * cell + 2,
      Math.max(1, cell - 4),
      Math.max(1, cell - 4),
    );
    this.overlayGraphics.fillStyle(0xfff4a8, 0.08 + pulse * 0.08).fillCircle(cx, cy, radius * 0.72);
  }

  private drawSkyEventFlash(view: ResolvedAtmosphereView | undefined, renderTimeMs: number): void {
    const event = view?.state.skyEvent;
    if (!event || event.current === 'none') {
      return;
    }
    const width = this.grid.cols * this.grid.cell;
    const height = this.grid.rows * this.grid.cell;
    if (event.current === 'meteorShower') {
      this.overlayGraphics.lineStyle(2, 0xfff3a8, 0.55);
      for (let i = 0; i < 5; i++) {
        const x = positiveMod(event.seed + i * 131 + Math.floor(renderTimeMs * 0.08), width);
        const y = positiveMod(event.seed + i * 79 + Math.floor(renderTimeMs * 0.035), height / 2);
        this.overlayGraphics.lineBetween(x, y, x - this.grid.cell * 1.4, y + this.grid.cell * 0.65);
      }
      return;
    }
    if (event.current === 'aurora') {
      this.overlayGraphics.lineStyle(3, 0x8ffff2, 0.16 + event.intensity * 0.1);
      for (let i = 0; i < 4; i++) {
        const y = height * 0.18 + i * this.grid.cell * 0.55;
        this.overlayGraphics.beginPath();
        this.overlayGraphics.moveTo(0, y);
        for (let x = 0; x <= width; x += this.grid.cell) {
          this.overlayGraphics.lineTo(
            x,
            y + Math.sin(renderTimeMs / 900 + i + x * 0.018) * this.grid.cell * 0.35,
          );
        }
        this.overlayGraphics.stroke();
      }
      return;
    }
    if (event.current === 'bloodMoon') {
      this.overlayGraphics
        .fillStyle(0x8f1024, 0.06 + event.intensity * 0.04)
        .fillRect(0, 0, width, height);
    }
  }

  markAllStaticRoomsDirty(): void {
    for (const layer of this.staticRoomLayers.values()) {
      this.destroyStaticRoomLayer(layer);
    }
    this.staticRoomLayers.clear();
  }

  getRenderDiagnostics(): RenderDiagnostics {
    return { ...this.renderDiagnostics };
  }

  getStaticCacheCounters(): { hits: number; rebuilds: number; evictions: number; rooms: number } {
    return {
      hits: this.staticCacheHits,
      rebuilds: this.staticCacheRebuilds,
      evictions: this.staticCacheEvictions,
      rooms: this.staticRoomLayers.size,
    };
  }

  private resolveSurveyColor(roomId: string, resolve: (roomId: string) => number): number {
    const cached = this.surveyColorsThisDraw.get(roomId);
    if (cached !== undefined) return cached;
    const color = resolve(roomId);
    this.surveyColorsThisDraw.set(roomId, color);
    return color;
  }

  private surveyNeighborColors(room: RoomSnapshot): readonly [number, number, number, number] {
    const own = room.backgroundColor;
    const resolve = this.surveyBackgroundColor;
    if (!this.isCoordinateRoomId(room.id) || !resolve) return [own, own, own, own];
    const [x = 0, y = 0, z = 0] = room.id.split(',').map(Number);
    return [
      this.resolveSurveyColor(`${x - 1},${y},${z}`, resolve),
      this.resolveSurveyColor(`${x + 1},${y},${z}`, resolve),
      this.resolveSurveyColor(`${x},${y - 1},${z}`, resolve),
      this.resolveSurveyColor(`${x},${y + 1},${z}`, resolve),
    ];
  }

  /**
   * Exact (not hashed) identity of everything baked into a room's static
   * render textures. One pass over the layout rows replaces the former
   * per-draw JSON.stringify plus layout.join('/') double serialization;
   * grid inputs are included because drawGrid is baked into the floor layer.
   */
  private staticRoomSignature(room: RoomSnapshot, neighbors: readonly number[]): string {
    const safeArea = room.village?.safeArea ?? room.goblinCamp?.safeArea;
    return (
      room.biomeId +
      '|' +
      room.backgroundColor +
      '|' +
      room.wallColor +
      '|' +
      room.wallOutlineColor +
      '|' +
      room.layout.join('|') +
      '|' +
      neighbors.join(',') +
      '|' +
      JSON.stringify(room.chasm ?? null) +
      '|' +
      roomRoads(room)
        .map((road) => road.id)
        .join('|') +
      '|' +
      (room.vegetation
        ?.map((v) => `${v.x},${v.y},${v.variant},${v.ambientTree ?? false},${v.canopySize ?? 3}`)
        .join(';') ?? '') +
      '|' +
      JSON.stringify(room.portals) +
      '|' +
      (room.town
        ? room.town.buildings
            .filter((b) => b.roomId === room.id)
            .map((b) => b.id + Number(b.hidden ?? false) + b.kind)
            .join(',')
        : '0') +
      JSON.stringify([
        room.goblinCamp?.fires,
        room.ruins?.map((r) => r.condition),
        room.village?.lanterns,
        room.town?.lanterns,
      ]) +
      '|' +
      (room.village?.archetype ?? '') +
      '|' +
      (safeArea ? JSON.stringify(safeArea) : '') +
      '|' +
      (room.layer?.templateId ?? '') +
      '|' +
      roomDecorationSignature(room) +
      '|' +
      paletteConfig.grid.color +
      ',' +
      paletteConfig.grid.alpha
    );
  }

  private beginRenderDiagnostics(
    room: RoomSnapshot,
    snakeBody: readonly Vector2Like[],
    appleInfo: AppleSnapshot | null,
    options: SnakeRenderOptions,
  ): void {
    this.renderDiagnostics = {
      staticCacheStatus: 'cached',
      staticTileCount: 0,
      dynamicObjectCount:
        options.presentationScene?.sprites.length ??
        snakeBody.length +
          (appleInfo ? 1 : 0) +
          (room.treasure ? 1 : 0) +
          (room.powerup ? 1 : 0) +
          (options.enemies?.length ?? 0) +
          (options.followers?.length ?? 0) +
          (options.bullets?.length ?? 0) +
          (options.footballs?.length ?? 0) +
          (options.animals?.length ?? 0),
      treeTileCount: 0,
      detailedTreeTileCount: 0,
      cheapForestTileCount: 0,
    };
  }

  private destroyStaticRoomLayer(layer: StaticRoomLayer): void {
    layer.surface?.image.destroy();
    layer.lighting?.image.destroy();
    layer.floors.destroy();
    layer.walls.destroy();
    layer.sceneryContainers?.forEach((container) => container.destroy());
  }

  private drawCachedRoom(room: RoomSnapshot, offset: Vector2Like): StaticRoomLayer {
    const neighbors = this.surveyNeighborColors(room);
    let layer = this.staticRoomLayers.get(room.id);
    // Skip the full signature serialization on cache hits: replica rooms are
    // replaced, never mutated in place, so an unchanged room object with the
    // same survey neighbors yields the same baked layers.
    const signature =
      layer?.sourceRoom === room && layer.sourceNeighborKey === neighbors.join(',')
        ? layer.signature
        : this.staticRoomSignature(room, neighbors);
    if (!layer || layer.signature !== signature) {
      if (layer) this.destroyStaticRoomLayer(layer);
      const width = (room.layout[0]?.length ?? this.grid.cols) * this.grid.cell;
      const height = (room.layout.length || this.grid.rows) * this.grid.cell;
      const floors = this.scene.add.renderTexture(0, 0, width, height).setOrigin(0, 0);
      const walls = this.scene.add.renderTexture(0, 0, width, height).setOrigin(0, 0);
      const floorCommands = this.scene.add.graphics().setVisible(false);
      const wallCommands = this.scene.add.graphics().setVisible(false);
      const dynamicGraphics = this.graphics;
      const dynamicWalls = this.wallGraphics;
      try {
        this.graphics = floorCommands;
        this.wallGraphics = wallCommands;
        this.drawRoomFloors(room, neighbors);
        // The grid is static per room; bake it into the floor layer instead of
        // reissuing ~2*(cols+rows) lineBetween calls on every draw.
        this.drawGrid(room);
        this.drawManualMovementBoundary(room);
        this.drawRoomWalls(room);
        this.drawTownBuildingSigns(room);
        if (room.signpost) {
          const { x, y, lit } = room.signpost,
            c = this.grid.cell;
          const rect = (a: number, b: number, w: number, h: number, color: number) =>
            wallCommands
              .fillStyle(color, 1)
              .fillRect((x + a / 12) * c, (y + b / 12) * c, (c * w) / 12, (c * h) / 12);
          rect(4, 1, 3, 11, 0x392a27);
          rect(5, 1, 1, 10, 0xac7342);
          for (const [row, side] of [
            [2, 1],
            [6, 0],
          ]) {
            rect(1 + side, row, 9, 3, 0x633b25);
            rect(1 + side, row, 9, 2, 0xd69c56);
            rect(side ? 11 : 0, row + 1, 1, 1, 0xffcf81);
            rect(5, row + 1, 1, 1, 0x4a3122);
          }
          if (lit) {
            rect(4, -1, 4, 3, 0x50372e);
            rect(5, 0, 2, 2, 0xffe5a4);
          }
        }
        if (room.layer?.templateId === 'gym') {
          const c = this.grid.cell;
          room.layout.forEach((row, y) => {
            for (let x = 0; x < row.length; x++)
              if (row[x] === 'M') {
                const rect = (dx: number, dy: number, w: number, h: number, color: number) =>
                  wallCommands
                    .fillStyle(color, 1)
                    .fillRect((x + dx / 12) * c, (y + dy / 12) * c, (w * c) / 12, (h * c) / 12);
                rect(0, 0, 12, 12, 0x243141);
                rect(0, 5, 12, 2, 0xb9cdd5);
                for (const side of [1, 9]) {
                  rect(side, 2, 2, 8, 0x0f1827);
                  rect(side, 2, 1, 7, 0x65c8bd);
                }
              }
          });
        }
        if (room.town || room.village || roomRoads(room).length) {
          const c = this.grid.cell,
            u = Math.max(1, Math.round(c / 12));
          const fixtures = roomFixtures(room);
          for (const f of fixtures)
            if (f.art === 'post') {
              const x = (f.x + 0.5) * c,
                y = (f.y + 0.5) * c;
              wallCommands
                .fillStyle(0x292539)
                .fillRect(x - u, y, u * 2, u * 5)
                .fillRect(x - u * 2, y + 4 * u, 4 * u, u)
                .fillRect(x - 2 * u, y - 2 * u, 4 * u, 4 * u)
                .fillRect(x - 3 * u, y - 3 * u, 6 * u, u);
              wallCommands.fillStyle(0xc59965).fillRect(x - u, y - u, 2 * u, 2 * u);
            }
        }
        floors.draw(floorCommands);
        walls.draw(wallCommands);
      } finally {
        this.graphics = dynamicGraphics;
        this.wallGraphics = dynamicWalls;
        floorCommands.destroy();
        wallCommands.destroy();
      }
      layer = {
        signature,
        sourceRoom: room,
        sourceNeighborKey: neighbors.join(','),
        floors,
        walls,
        scenery: this.describeRoomScenery(room),
      };
      this.renderDiagnostics.staticCacheStatus = 'rebuilt';
      this.staticCacheRebuilds++;
    } else {
      this.staticCacheHits++;
    }
    this.staticRoomLayers.delete(room.id);
    this.staticRoomLayers.set(room.id, layer);
    const x = offset.x * this.grid.cell * this.renderScale;
    const y = offset.y * this.grid.cell * this.renderScale;
    for (const texture of [layer.floors, layer.walls]) {
      if (texture.x !== x || texture.y !== y) texture.setPosition(x, y);
      if (texture.scaleX !== this.renderScale || texture.scaleY !== this.renderScale) {
        texture.setScale(this.renderScale);
      }
      const depth =
        (texture === layer.floors ? this.graphics.depth : this.wallGraphics.depth) - 0.01;
      if (texture.depth !== depth) texture.setDepth(depth);
      if (!texture.visible) texture.setVisible(true);
    }
    while (this.staticRoomLayers.size > 25) {
      const oldest = this.staticRoomLayers.keys().next().value;
      if (oldest === undefined) break;
      const evicted = this.staticRoomLayers.get(oldest);
      if (evicted) this.destroyStaticRoomLayer(evicted);
      this.staticRoomLayers.delete(oldest);
      this.staticCacheEvictions++;
    }
    return layer;
  }

  private drawVillageDressingTile(
    rectX: number,
    rectY: number,
    dressing: VillageDressing,
    x: number,
    y: number,
  ): void {
    const cell = this.grid.cell;
    const pixel = Math.max(1, Math.floor(cell / 8));
    const alternate = (x + y) % 2 === 0;
    if (dressing === 'lane') {
      this.graphics
        .fillStyle(alternate ? 0x9b9984 : 0x8b8b79, 1)
        .fillRect(rectX, rectY, cell, cell);
      this.graphics
        .lineStyle(1, 0x66685f, 0.5)
        .strokeRect(rectX + 0.5, rectY + 0.5, cell - 1, cell - 1);
    } else if (dressing === 'field') {
      this.graphics.fillStyle(0x795336, 1).fillRect(rectX, rectY, cell, cell);
      for (const offset of [0.2, 0.65]) {
        const cropX = rectX + cell * offset;
        this.graphics.fillStyle(0x503522, 1).fillRect(cropX - pixel, rectY, pixel, cell);
      }
    } else if (dressing === 'boardwalk') {
      this.graphics
        .fillStyle(alternate ? 0xa27c51 : 0x987149, 1)
        .fillRect(rectX, rectY, cell, cell);
      this.graphics
        .fillStyle(0x694b34, 0.8)
        .fillRect(rectX, rectY + cell / 2, cell, pixel)
        .fillRect(rectX, rectY + cell - pixel, cell, pixel);
    } else {
      this.graphics
        .fillStyle(alternate ? 0x526c42 : 0x5c7849, 1)
        .fillRect(rectX, rectY, cell, cell);
      this.graphics
        .fillStyle(0x84a65e, 0.65)
        .fillRect(rectX + cell * 0.25, rectY + cell * 0.3, pixel, pixel * 2)
        .fillRect(rectX + cell * 0.7, rectY + cell * 0.7, pixel, pixel);
    }
  }

  private drawRoomFloors(
    room: RoomSnapshot,
    neighborColors: readonly [number, number, number, number],
  ): void {
    const ladderOutlineColor = darkenColor(
      paletteConfig.ladder.color,
      paletteConfig.ladder.outlineDarkenFactor,
    );
    const biome = getBiomeDefinition(room.biomeId);
    const width = room.layout[0]?.length ?? this.grid.cols;
    const height = room.layout.length;
    const roads = roomRoads(room);
    const roadCells = new Set(roads.flatMap((road) => [...townRoadCells(road, this.grid)]));
    const roadCenter = new Set(roads.flatMap((road) => [...townRoadCells(road, this.grid, 1)]));
    for (let y = 0; y < room.layout.length; y++) {
      for (let x = 0; x < room.layout[y].length; x++) {
        const tile = room.layout[y][x];
        const rectX = x * this.grid.cell;
        const rectY = y * this.grid.cell;
        this.renderDiagnostics.staticTileCount += 1;
        const decoration = roomDecorationAt(room, x, y);
        const villageDressing = villageDressingAt(room.village, x, y, tile);
        if (decoration?.floor !== undefined) {
          this.graphics
            .fillStyle(decoration.floor, 1)
            .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
        } else if (villageDressing) {
          this.drawVillageDressingTile(rectX, rectY, villageDressing, x, y);
        } else if (tile === '.' && roadCells?.has(`${x},${y}`)) {
          const color = (x + y) % 3 === 0 ? 0x68675f : 0x62625b;
          const cell = this.grid.cell;
          this.graphics.fillStyle(color, 1).fillRect(rectX, rectY, cell, cell);
          if ((x + y) % 2 === 0 && roadCenter?.has(`${x},${y}`)) {
            const horizontal = roadCenter.has(`${x - 1},${y}`) || roadCenter.has(`${x + 1},${y}`);
            this.graphics
              .fillStyle(0xc0b991, 0.8)
              .fillRect(
                rectX + cell * (horizontal ? 0.12 : 0.46),
                rectY + cell * (horizontal ? 0.46 : 0.12),
                cell * (horizontal ? 0.76 : 0.08),
                cell * (horizontal ? 0.08 : 0.76),
              );
          }
        } else if (tile === 'H') {
          const portal = room.portals.find((entry) => entry.x === x && entry.y === y);
          const [, , currentZ = '0'] = room.id.split(',');
          const [, , destZ = currentZ] = portal?.destRoomId.split(',') ?? [];
          this.drawLadderTile(
            rectX,
            rectY,
            Number(destZ) >= Number(currentZ) ? 'up' : 'down',
            ladderOutlineColor,
          );
        } else if (tile === 'V') {
          this.drawCaveEntranceTile(rectX, rectY, false);
        } else if (tile === 'X') {
          this.drawCaveExitTile(rectX, rectY);
        } else if (tile === 'Q') {
          this.drawCaveEntranceTile(rectX, rectY, true);
        } else if (isChasmTile(room, x, y)) {
          const cell = this.grid.cell;
          const preview = room.chasm?.preview;
          const below = preview?.layout[y]?.[x];
          const color =
            below === '#'
              ? preview?.wallColor
              : below === '~'
                ? 0x376985
                : preview?.backgroundColor;
          this.graphics.fillStyle(0x090b13, 1).fillRect(rectX, rectY, cell, cell);
          if (color !== undefined)
            this.graphics.fillStyle(color, 0.28).fillRect(rectX, rectY, cell, cell);
          this.graphics.fillStyle(0x08090f, 0.6);
          const rim = Math.max(2, cell * 0.2);
          if (x > 0 && !isChasmTile(room, x - 1, y))
            this.graphics.fillRect(rectX, rectY, rim, cell);
          if (x + 1 < room.layout[y].length && !isChasmTile(room, x + 1, y))
            this.graphics.fillRect(rectX + cell - rim, rectY, rim, cell);
          if (y > 0 && !isChasmTile(room, x, y - 1))
            this.graphics.fillRect(rectX, rectY, cell, rim);
          if (y + 1 < room.layout.length && !isChasmTile(room, x, y + 1))
            this.graphics.fillRect(rectX, rectY + cell - rim, cell, rim);
        } else if (tile === '~') {
          this.drawWaterTile(
            rectX,
            rectY,
            x,
            y,
            room.biomeId === 'sunken-ocean',
            room.biomeId === 'emerald-sound',
          );
        } else if (tile === 'O') {
          if (room.biomeId === 'emerald-sound') {
            this.drawEmeraldTile(rectX, rectY, tile, x, y);
          } else if (room.biomeId === 'jade-peak-province') {
            const base = 0x5bb8d4;
            const deep = 0x3a8fad;
            const foam = 0x9ad4e8;
            this.graphics.fillStyle(base, 1).fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .fillStyle(deep, 0.35)
              .fillRect(
                rectX,
                rectY + this.grid.cell * 0.52,
                this.grid.cell,
                this.grid.cell * 0.48,
              );
            if ((x * 3 + y * 5) % 4 === 0) {
              const waveY = rectY + Math.floor(this.grid.cell * 0.38);
              this.graphics.lineStyle(2, foam, 0.5);
              this.graphics.beginPath();
              this.graphics.moveTo(rectX + 4, waveY);
              this.graphics.lineTo(rectX + this.grid.cell * 0.4, waveY - 2);
              this.graphics.lineTo(rectX + this.grid.cell - 4, waveY + 1);
              this.graphics.stroke();
            }
          } else {
            this.drawBoatTile(rectX, rectY, x, y);
          }
        } else if (
          room.biomeId === 'mosaic-coast' &&
          ['.', 'M', 'a', 't', 'f', 'F', 'b', 'i', 'p', 'r', 'G'].includes(tile)
        ) {
          this.drawMosaicCoastTile(rectX, rectY, tile, x, y);
        } else if (
          room.biomeId === 'liberty-badlands' &&
          ['A', 'E', 'F', 'G', 'L', 'M', 'N', 'O', 'P', 'W'].includes(tile)
        ) {
          this.drawLibertyTile(rectX, rectY, tile, x, y);
        } else if (
          room.biomeId === 'emerald-sound' &&
          ['C', 'E', 'L', 'P', 'T', 'F', 'g'].includes(tile)
        ) {
          this.drawEmeraldTile(rectX, rectY, tile, x, y);
        } else if (tile === 'W') {
          if (room.biomeId === 'emerald-sound') {
            // Rain-slick concrete sidewalk.
            const color = 0x8d949c;
            const outline = darkenColor(color, 0.4);
            this.graphics
              .fillStyle(color, 1)
              .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .fillStyle(darkenColor(color, 0.18), 0.5)
              .fillRect(
                rectX,
                rectY + this.grid.cell * 0.68,
                this.grid.cell,
                this.grid.cell * 0.32,
              );
            this.graphics
              .lineStyle(1, outline, 0.4)
              .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
          } else {
            // Wooden floor for house interior
            const color = 0x6d5845;
            const outline = darkenColor(color, 0.35);
            this.graphics
              .fillStyle(color, 1)
              .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .lineStyle(1, outline, 0.35)
              .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
          }
        } else if (tile === 'T') {
          // Door trim/frame accent
          const color = 0xcfa77a;
          const outline = darkenColor(color, 0.35);
          this.graphics
            .fillStyle(color, 0.9)
            .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
          this.graphics
            .lineStyle(1, outline, 0.6)
            .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
        } else if (tile === 'Z') {
          this.drawArcadeCabinetTile(rectX, rectY);
        } else if (
          tile === 'D' ||
          tile === 'N' ||
          tile === 'U' ||
          tile === 'Y' ||
          tile === 'd' ||
          tile === 't' ||
          tile === 'h' ||
          tile === 'j' ||
          tile === 'u' ||
          tile === 'x' ||
          tile === 'o' ||
          tile === 'M' ||
          tile === 'R' ||
          tile === 'F' ||
          tile === 'P'
        ) {
          this.drawTownSymbolTile(rectX, rectY, tile);
        } else if (tile === 'S') {
          if (room.biomeId === 'jade-peak-province') {
            const color = 0xd4c5a9;
            const outline = darkenColor(color, 0.35);
            this.graphics
              .fillStyle(color, 1)
              .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .lineStyle(1, outline, 0.5)
              .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
          } else {
            const building =
              !room.layer &&
              room.town?.buildings.find(
                (entry) =>
                  entry.roomId === room.id &&
                  entry.enterable &&
                  x >= entry.bounds.left &&
                  x < entry.bounds.left + entry.bounds.width &&
                  y >= entry.bounds.top &&
                  y < entry.bounds.top + entry.bounds.height,
              );
            this.drawMarketCanopyTile(rectX, rectY, x, y, building ? building.kind : undefined);
          }
        } else if (tile === 'A') {
          this.drawMarketCounterTile(rectX, rectY, x, y);
        } else if (tile === 'C' && decoration?.variant !== 'cherryTree') {
          const color = 0x6d5845;
          const outline = darkenColor(color, 0.35);
          this.graphics.fillStyle(color, 1).fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
          this.graphics
            .lineStyle(1, outline, 0.35)
            .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
        } else if (tile === 'K') {
          if (room.biomeId === 'jade-peak-province') {
            const color = 0xff8c42;
            const outline = darkenColor(color, 0.35);
            this.graphics
              .fillStyle(color, 1)
              .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .lineStyle(1, outline, 0.5)
              .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
          } else {
            const color = 0x6d5845;
            const outline = darkenColor(color, 0.35);
            this.graphics
              .fillStyle(color, 1)
              .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .lineStyle(1, outline, 0.35)
              .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
          }
        } else if (tile === 'B') {
          if (room.biomeId === 'jade-peak-province') {
            const color = 0x3a7d44;
            const outline = darkenColor(color, 0.35);
            this.graphics
              .fillStyle(color, 1)
              .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .lineStyle(1, outline, 0.7)
              .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
          } else {
            const color = 0x6d5845;
            const outline = darkenColor(color, 0.35);
            this.graphics
              .fillStyle(color, 1)
              .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .lineStyle(1, outline, 0.35)
              .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
          }
        } else if (tile === 'C' && decoration?.variant === 'cherryTree') {
          // Cherry blossom tree
          this.drawCherryTreeTile(rectX, rectY, x, y);
        } else if (tile === 'P') {
          if (room.biomeId === 'jade-peak-province') {
            const color = 0xf8d5e0;
            const outline = darkenColor(color, 0.35);
            this.graphics
              .fillStyle(color, 0.7)
              .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .lineStyle(1, outline, 0.4)
              .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
          } else {
            const color = 0x6d5845;
            const outline = darkenColor(color, 0.35);
            this.graphics
              .fillStyle(color, 1)
              .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .lineStyle(1, outline, 0.35)
              .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
          }
        } else if (tile === 'L') {
          const color = 0x6d5845;
          const outline = darkenColor(color, 0.35);
          this.graphics.fillStyle(color, 1).fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
          this.graphics
            .lineStyle(1, outline, 0.35)
            .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
        } else if (tile === 'E') {
          if (room.biomeId === 'jade-peak-province') {
            const color = 0xe8e0d4;
            const outline = darkenColor(color, 0.35);
            this.graphics
              .fillStyle(color, 1)
              .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .lineStyle(1, outline, 0.5)
              .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
          } else if (room.town || room.layer?.kind === 'townInterior') {
            const color = room.layer?.kind === 'townInterior' ? 0x6d5845 : 0xb7ab96;
            const outline = darkenColor(color, 0.35);
            this.graphics
              .fillStyle(color, 1)
              .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .lineStyle(1, outline, 0.3)
              .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
          } else {
            const color = room.id === '0,-1,0' ? 0x6d5845 : 0xb7ab96;
            const outline = darkenColor(color, 0.35);
            this.graphics
              .fillStyle(color, 0.75)
              .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .lineStyle(1, outline, 0.6)
              .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
          }
        } else if (tile === 'G') {
          // Quest giver tile uses cozy floor; sprite renders on top.
          const color = 0x6d5845;
          const outline = darkenColor(color, 0.35);
          this.graphics.fillStyle(color, 1).fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
          this.graphics
            .lineStyle(1, outline, 0.35)
            .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
        } else if (tile === 'R') {
          if (room.biomeId === 'jade-peak-province') {
            const color = 0x8b5e3c;
            const outline = darkenColor(color, 0.35);
            this.graphics
              .fillStyle(color, 1)
              .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .lineStyle(1, outline, 0.5)
              .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
          } else {
            this.graphics
              .fillStyle(0xffffff, 1)
              .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .lineStyle(1, 0xcccccc, 0.6)
              .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
          }
        } else if (tile === 'F') {
          if (room.biomeId === 'jade-peak-province') {
            const color = 0x6b4c3b;
            const outline = darkenColor(color, 0.35);
            this.graphics
              .fillStyle(color, 1)
              .fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
            this.graphics
              .lineStyle(1, outline, 0.5)
              .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
          }
        } else {
          this.graphics.fillStyle(
            blendSurveyGroundColor(room.backgroundColor, neighborColors, x, y, width, height),
            1,
          );
          this.graphics.fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
          this.drawBiomeAccent(biome.id, biome.accentColor, x, y, rectX, rectY);
        }
      }
    }
  }

  private drawTownDoorBanner(banner: SnakeRenderOptions['townDoorBanner']): void {
    if (!banner) {
      this.townDoorBannerText?.setVisible(false);
      return;
    }
    if (!this.townDoorBannerText) {
      this.townDoorBannerText = this.scene.add
        .text(0, 0, '', {
          fontFamily: 'monospace',
          fontSize: '11px',
          color: '#fff1d7',
          backgroundColor: '#252b25',
          align: 'center',
          padding: { x: 5, y: 3 },
        })
        .setOrigin(0.5, 1)
        .setDepth(40);
    }
    const label = this.townDoorBannerText;
    const cell = this.grid.cell;
    const x = (banner.x + 0.5) * cell * this.renderScale;
    const y = banner.y * cell * this.renderScale - 3;
    label
      .setText(`${banner.label}\n${banner.detail}`)
      .setColor(banner.closed ? '#f2c59a' : '#e1efcd')
      .setPosition(x, Math.max(label.height + 2, y))
      .setAlpha(banner.alpha)
      .setVisible(true);
    if (banner.closed) {
      this.wallGraphics
        .fillStyle(0x302820, 0.95)
        .fillRect((banner.x + 0.18) * cell, (banner.y + 0.46) * cell, cell * 0.64, cell * 0.17);
    }
  }

  private drawBank(bank: NonNullable<RoomSnapshot['bank']>) {
    const {
      teller: { x, y },
      atm,
    } = bank;
    const frame = bankFrame(bank);
    const c = this.grid.cell,
      g = this.wallGraphics;
    const gold = 0xffcf70,
      green = 0x0c433a,
      marble = 0xe1e4cc;
    const box = (left: number, top: number, w: number, h: number, color: number) =>
      g.fillStyle(color, 1).fillRect(left * c, top * c, w * c, h * c);
    for (let i = -3; i <= 3; i++) {
      const tile = frame.fromCounter(i, 0);
      box(tile.x, tile.y, 1, 1, green);
      for (const d of [0, 0.85])
        box(
          tile.x + (frame.sideways ? d : 0),
          tile.y + (frame.sideways ? 0 : d),
          frame.sideways ? 0.15 : 1,
          frame.sideways ? 1 : 0.15,
          gold,
        );
    }
    for (const side of [-1, 1])
      for (const offset of [2, 4]) {
        const { x: col, y: row } = frame.fromCounter(side * 5, offset);
        box(col + 0.15, row, 0.7, 1, marble);
        box(col + 0.6, row, 0.18, 1, 0x96aea7);
        for (const d of [0, 0.8]) box(col, row + d, 1, 0.2, gold);
      }
    const vault = frame.vault.x - 0.5,
      back = frame.vault.y - 0.4;
    box(vault, back, 2, 1.8, 0x546563);
    g.lineStyle(c * 0.09, gold).strokeCircle((vault + 1) * c, (back + 0.9) * c, c * 0.66);
    box(vault + 0.9, back + 0.4, 0.2, 1, gold);
    box(vault + 0.5, back + 0.8, 1, 0.2, gold);
    const label = (text: string, cx: number, top: number) => {
      const size = 0.105;
      box(cx - text.length * 3 * size - 0.15, top, text.length * 6 * size + 0.3, 1, green);
      const glyphs: Record<string, number[]> = {
        B: [30, 17, 17, 30, 17, 17, 30],
        A: [14, 17, 17, 31, 17, 17, 17],
        N: [17, 25, 25, 21, 19, 19, 17],
        K: [17, 18, 20, 24, 20, 18, 17],
        T: [31, 4, 4, 4, 4, 4, 4],
        M: [17, 27, 21, 21, 17, 17, 17],
      };
      [...text].forEach((ch, i) =>
        glyphs[ch].forEach((row, j) => {
          for (let k = 0; k < 5; k++)
            if (row & (16 >> k))
              box(
                cx + (i * 6 - text.length * 3 + k) * size,
                top + 0.13 + j * size,
                size,
                size,
                gold,
              );
        }),
      );
    };
    label('BANK', x + 0.5, y);
    label('ATM', atm.x + 0.5, atm.y - 0.4);
    box(atm.x + 0.15, atm.y + 0.6, 0.7, 0.25, 0x70fac2);
  }
  private drawChurch(room: RoomSnapshot, ms: number) {
    const site = room.ruins?.find((s) => s.kind === 'church' && s.condition !== 'cleared');
    if (!site) return;
    const { x, y } = altar(site);
    const c = this.grid.cell,
      px = c / 12;
    const gold = 0xffcf70,
      stone = 0x33273e;
    const g = this.graphics;
    // A runner leads to the one usable pedestal. Never paint over a wall.
    for (let row = y + 1; row < site.bounds.top + site.bounds.height - 1; row++) {
      if (room.layout[row]?.[x] !== '.') continue;
      g.fillStyle(site.condition === 'intact' ? 0x853654 : 0x633f57, 0.78).fillRect(
        x * c,
        row * c,
        c,
        c,
      );
      for (const side of [1, 10])
        g.fillStyle(gold, 0.8).fillRect(x * c + side * px, row * c, px, c);
    }
    // Tall gold spire and two leaded windows on the sanctuary's north wall.
    const wall = this.wallGraphics;
    const cx = (x + 0.5) * c,
      top = y * c;
    for (const dx of [-2, 2]) {
      if (room.layout[y - 1]?.[x + dx] !== '#') continue;
      const left = cx + dx * c;
      wall.fillStyle(stone).fillRect(left - 5 * px, top - 12 * px, 10 * px, 12 * px);
      wall
        .fillStyle(gold)
        .fillRect(left - 4 * px, top - 9 * px, 8 * px, 8 * px)
        .fillRect(left - 2 * px, top - 11 * px, 4 * px, 2 * px);
      wall.fillStyle(0x873d96).fillRect(left - 3 * px, top - 8 * px, 6 * px, 6 * px);
      wall
        .fillStyle(0x7be6e0)
        .fillRect(left - px, top - 9 * px, 2 * px, 7 * px)
        .fillRect(left - 3 * px, top - 6 * px, 6 * px, px);
    }
    wall.fillStyle(stone).fillRect(cx - 6 * px, top - 12 * px, c, c);
    wall
      .fillStyle(0x623a75)
      .fillTriangle(cx - 8 * px, top - 10 * px, cx, top - 20 * px, cx + 8 * px, top - 10 * px);
    wall
      .fillStyle(gold)
      .fillRect(cx - px, top - 24 * px, 2 * px, 9 * px)
      .fillRect(cx - 4 * px, top - 21 * px, 8 * px, 2 * px);
    wall
      .fillStyle(0xffedac)
      .fillRect(cx - 2 * px, top - 8 * px, 4 * px, 4 * px)
      .fillRect(cx - 3 * px, top - 4 * px, 6 * px, px);
    if (room.layout[y]?.[x] !== '.') return;
    g.lineStyle(px, gold, 0.85 + Math.sin(ms / 280) * 0.15).strokeRect(x * c, top, c, c);
    for (const side of [-1, 1]) {
      const wick = cx + side * 8 * px;
      g.fillStyle(0xfff4cc).fillRect(wick - px, top + 5 * px, 2 * px, 5 * px);
      g.fillStyle(gold).fillRect(
        wick - px,
        top + (2 + Math.round(Math.sin(ms / 110 + side))) * px,
        2 * px,
        2 * px,
      );
    }
  }

  private drawManualMovementBoundary(room: RoomSnapshot): void {
    const bounds = getManualMovementBounds(room, this.grid);
    if (!bounds) return;
    const { cell, cols, rows } = this.grid;
    const left = Math.max(0, bounds.left) * cell;
    const top = Math.max(0, bounds.top) * cell;
    const right = Math.min(cols, bounds.left + bounds.width) * cell;
    const bottom = Math.min(rows, bounds.top + bounds.height) * cell;
    if (right <= left || bottom <= top) return;
    const fullRoom = left === 0 && top === 0 && right === cols * cell && bottom === rows * cell;
    if (fullRoom) return;
    const widths = [6, 3, 1];
    const alphas = [0.08, 0.2, 0.8];
    for (let i = 0; i < widths.length; i++) {
      this.graphics
        .lineStyle(widths[i], 0xb9edff, alphas[i])
        .strokeRect(left + 0.5, top + 0.5, right - left - 1, bottom - top - 1);
    }
  }

  private drawTownBuildingSigns(room: RoomSnapshot): void {
    if (room.layer || !room.town) return;
    const cell = this.grid.cell;
    const well = townWell(room);
    if (well) {
      const block = (x: number, y: number, w: number, h: number, color: number) =>
        this.wallGraphics
          .fillStyle(color, 1)
          .fillRect(
            (well.x + x / 12) * cell,
            (well.y + y / 12) * cell,
            (w * cell) / 12,
            (h * cell) / 12,
          );
      block(1, 5, 10, 6, 0x343c50);
      block(0, 5, 12, 4, 0xb4b8af);
      block(2, 5, 8, 3, 0x198ac8);
      block(5, 1, 2, 6, 0x95f3ff);
      block(3, 2, 6, 1, 0xc8faff);
      block(2, 3, 1, 2, 0x77d9ff);
      block(9, 3, 1, 2, 0x77d9ff);
    }
    for (const building of room.town.buildings) {
      const style = TOWN_SIGN_STYLES[building.kind];
      if (!style || building.roomId !== room.id || !building.enterable || building.hidden) {
        continue;
      }
      const size = Math.max(1, Math.floor(cell / 7));
      const signSize = size * 7;
      const bounds = building.bounds;
      const x = Math.floor((bounds.left + bounds.width / 2) * cell - signSize / 2);
      const y = Math.floor((bounds.top + bounds.height / 2) * cell - signSize / 2);
      this.wallGraphics.fillStyle(0x3e3026, 1).fillRect(x - 3, y - 3, signSize + 6, signSize + 6);
      this.wallGraphics
        .fillStyle(style.background ?? 0xe4c996, 1)
        .fillRect(x - 1, y - 1, signSize + 2, signSize + 2);
      for (let row = 0; row < style.icon.length; row++) {
        for (let col = 0; col < style.icon[row].length; col++) {
          if (style.icon[row][col] === 'X') {
            this.wallGraphics
              .fillStyle(style.ink, 1)
              .fillRect(x + col * size, y + row * size, size, size);
          }
        }
      }
    }
  }

  private drawRoomWalls(room: RoomSnapshot): void {
    getBiomeDefinition(room.biomeId);
    for (let y = 0; y < room.layout.length; y++) {
      for (let x = 0; x < room.layout[y].length; x++) {
        const tile = room.layout[y][x];
        if (tile !== '#') {
          continue;
        }
        const rectX = x * this.grid.cell;
        const rectY = y * this.grid.cell;
        this.renderDiagnostics.staticTileCount += 1;
        if (room.vegetation?.some((v) => v.ambientTree && v.x === x && v.y === y)) {
          const cell = this.grid.cell;
          const centerX = rectX + cell / 2;
          const centerY = rectY + cell / 2;
          this.wallGraphics.fillStyle(0x4d3828, 1).fillCircle(centerX, centerY, cell * 0.46);
          this.wallGraphics.fillStyle(0x916540, 1).fillCircle(centerX, centerY, cell * 0.34);
          this.wallGraphics.lineStyle(1, 0x68482c, 1).strokeCircle(centerX, centerY, cell * 0.22);
        } else if (room.biomeId === 'elderwood-maze') {
          const cell = this.grid.cell;
          const treeTileX = x;
          const treeTileY = y;
          this.renderDiagnostics.treeTileCount += 1;
          if (!((treeTileX * 11 + treeTileY * 7) % 5 === 0)) {
            const base = (treeTileX + treeTileY) % 2 === 0 ? 0x174f2a : 0x1d5f31;
            const shadow = 0x0b2414;
            const leaf = (treeTileX * 5 + treeTileY * 3) % 4 === 0 ? 0x2f8d45 : 0x26763a;
            this.wallGraphics.fillStyle(base, 1).fillRect(rectX, rectY, cell, cell);
            this.wallGraphics
              .fillStyle(shadow, 0.35)
              .fillRect(rectX, rectY + cell * 0.62, cell, cell * 0.38);
            this.wallGraphics
              .fillStyle(leaf, 0.72)
              .fillRect(rectX + cell * 0.18, rectY + cell * 0.16, cell * 0.64, cell * 0.48);
            this.wallGraphics
              .lineStyle(1, shadow, 0.55)
              .strokeRect(rectX + 0.5, rectY + 0.5, cell - 1, cell - 1);
          } else {
            this.renderDiagnostics.detailedTreeTileCount += 1;
            const base = (treeTileX + treeTileY) % 2 === 0 ? 0x174f2a : 0x1d5f31;
            const shadow = 0x0b2414;
            const leaf = (treeTileX * 5 + treeTileY * 3) % 4 === 0 ? 0x2f8d45 : 0x26763a;
            const trunk = 0x5c3a23;
            this.wallGraphics.fillStyle(base, 1).fillRect(rectX, rectY, cell, cell);
            this.wallGraphics
              .fillStyle(shadow, 0.45)
              .fillRect(rectX, rectY + cell * 0.62, cell, cell * 0.38);
            this.wallGraphics
              .fillStyle(trunk, 0.95)
              .fillRect(rectX + cell * 0.43, rectY + cell * 0.48, cell * 0.14, cell * 0.34);
            this.wallGraphics
              .fillStyle(leaf, 0.95)
              .fillCircle(rectX + cell * 0.5, rectY + cell * 0.38, cell * 0.32);
            this.wallGraphics
              .fillStyle(0x9ddd76, 0.16)
              .fillCircle(rectX + cell * 0.4, rectY + cell * 0.28, cell * 0.12);
            this.wallGraphics
              .lineStyle(1, shadow, 0.8)
              .strokeRect(rectX + 0.5, rectY + 0.5, cell - 1, cell - 1);
          }
        } else if (room.biomeId === 'liberty-badlands') {
          const cell = this.grid.cell;
          const base = (x + y) % 3 === 0 ? 0x244f87 : 0x173b6d;
          const deep = 0x0d2347;
          const highlight = 0xf3eee2;
          const rust = 0xb5362f;
          this.wallGraphics.fillStyle(base, 1).fillRect(rectX, rectY, cell, cell);
          this.wallGraphics
            .fillStyle(deep, 0.42)
            .fillRect(rectX, rectY + cell * 0.62, cell, cell * 0.38);
          if ((x * 2 + y) % 5 === 0) {
            this.wallGraphics
              .fillStyle(highlight, 0.42)
              .fillRect(rectX + 3, rectY + 4, cell - 6, 2);
          }
          if ((x + y * 3) % 4 === 0) {
            this.wallGraphics
              .fillStyle(rust, 0.38)
              .fillRect(rectX + cell - 5, rectY + 3, 2, cell - 6);
          }
          if ((x * 7 + y) % 9 === 0) {
            this.wallGraphics
              .fillStyle(highlight, 0.35)
              .fillCircle(rectX + cell * 0.28, rectY + cell * 0.35, 1.6);
            this.wallGraphics
              .fillStyle(highlight, 0.35)
              .fillCircle(rectX + cell * 0.72, rectY + cell * 0.35, 1.6);
          }
          this.wallGraphics
            .lineStyle(1, 0x07152c, 0.75)
            .strokeRect(rectX + 0.5, rectY + 0.5, cell - 1, cell - 1);
        } else if (room.biomeId === 'mosaic-coast') {
          const cell = this.grid.cell;
          const stucco =
            (x + y) % 4 === 0
              ? MOSAIC_COAST_WALL_COLORS.stucco
              : MOSAIC_COAST_WALL_COLORS.stuccoAlt;
          this.wallGraphics.fillStyle(stucco, 1).fillRect(rectX, rectY, cell, cell);
          this.wallGraphics
            .fillStyle(MOSAIC_COAST_WALL_COLORS.castShadow, 0.55)
            .fillRect(rectX + cell * 0.12, rectY + cell * 0.72, cell * 0.88, cell * 0.28);
          this.wallGraphics
            .fillStyle(MOSAIC_COAST_WALL_COLORS.castShadow, 0.32)
            .fillRect(rectX + cell * 0.74, rectY + cell * 0.12, cell * 0.26, cell * 0.88);
          if ((x * 3 + y * 5) % 7 === 0) {
            this.wallGraphics
              .fillStyle(MOSAIC_COAST_WALL_COLORS.terracottaCap, 0.92)
              .fillRect(rectX, rectY, cell, Math.max(3, cell * 0.15));
          }
          if ((x * 11 + y * 5) % 9 === 0) {
            this.wallGraphics
              .fillStyle(MOSAIC_COAST_WALL_COLORS.crack, 0.65)
              .fillRect(
                rectX + cell * 0.42,
                rectY + cell * 0.28,
                Math.max(1, cell * 0.08),
                cell * 0.4,
              );
          }
          if ((x * 7 + y * 13) % 11 === 0) {
            this.wallGraphics
              .fillStyle(0x17212b, 0.72)
              .fillRect(rectX + cell * 0.28, rectY + cell * 0.34, cell * 0.44, cell * 0.16);
          }
          this.wallGraphics
            .lineStyle(2, MOSAIC_COAST_WALL_COLORS.outline, 0.92)
            .strokeRect(rectX + 0.5, rectY + 0.5, cell - 1, cell - 1);
        } else {
          this.wallGraphics.fillStyle(room.wallColor, 1);
          this.wallGraphics.fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
          this.wallGraphics.lineStyle(2, room.wallOutlineColor, 0.85);
          this.wallGraphics.strokeRect(rectX, rectY, this.grid.cell, this.grid.cell);
        }
        const material = structureBarrierMaterial(room, x, y);
        if (material) {
          for (const mark of structureBarrierMarks(material, this.grid.cell)) {
            this.wallGraphics
              .fillStyle(mark.color, mark.alpha)
              .fillRect(rectX + mark.x, rectY + mark.y, mark.width, mark.height);
          }
        }
      }
    }
  }

  /**
   * Draws masonry building blocks ('%') — temporary walls that crumble over time.
   * @param room The room containing the masonry blocks.
   * @param getBlockAge A function that returns the age in milliseconds of a masonry block at the given position.
   */
  private drawMasonryBlocks(
    room: RoomSnapshot,
    getBlockAge: (roomId: string, localX: number, localY: number) => number | undefined,
  ): void {
    const blockLifetimeMs = 4000; // 4 seconds before crumbling

    for (let y = 0; y < room.layout.length; y++) {
      for (let x = 0; x < room.layout[y].length; x++) {
        const tile = room.layout[y][x];
        if (tile !== '%') {
          continue;
        }
        const rectX = x * this.grid.cell;
        const rectY = y * this.grid.cell;
        const blockAge = getBlockAge(room.id, x, y);
        const ageMs = blockAge ?? 0;
        const lifeRatio = Math.max(0, 1 - ageMs / blockLifetimeMs);

        // Fade out as the block crumbles
        const alpha = Math.max(0.15, lifeRatio);

        // Brick-style rendering with crumbling effect
        const cell = this.grid.cell;
        const brickColor = 0xb8865e;
        const mortarColor = 0x8a6b4c;
        const crackColor = 0x5a4a3a;

        // Base brick fill
        this.wallGraphics.fillStyle(brickColor, alpha).fillRect(rectX, rectY, cell, cell);

        // Mortar lines (brick pattern)
        this.wallGraphics
          .lineStyle(1, mortarColor, alpha * 0.8)
          .strokeRect(rectX + 1, rectY + 1, cell - 2, cell - 2);

        // Horizontal mortar line (brick row divider)
        this.wallGraphics
          .lineStyle(1, mortarColor, alpha * 0.6)
          .fillRect(rectX + 1, rectY + cell / 2 - 0.5, cell - 2, 1);

        // Vertical mortar line (offset for brick pattern)
        const vertOffset = y % 2 === 0 ? cell / 2 : 0;
        this.wallGraphics
          .lineStyle(1, mortarColor, alpha * 0.6)
          .fillRect(rectX + vertOffset - 0.5, rectY + 1, 1, cell - 2);

        // Cracking effect as block ages
        if (lifeRatio < 0.7) {
          const crackIntensity = (0.7 - lifeRatio) / 0.7;
          this.wallGraphics
            .lineStyle(1, crackColor, alpha * crackIntensity * 0.8)
            .lineBetween(
              rectX + cell * 0.2,
              rectY + cell * 0.1,
              rectX + cell * 0.5,
              rectY + cell * 0.5,
            );
          this.wallGraphics
            .lineStyle(1, crackColor, alpha * crackIntensity * 0.6)
            .lineBetween(
              rectX + cell * 0.5,
              rectY + cell * 0.5,
              rectX + cell * 0.8,
              rectY + cell * 0.9,
            );
        }

        // Shrink effect in final moments
        if (lifeRatio < 0.3) {
          const shrinkAmount = ((0.3 - lifeRatio) / 0.3) * cell * 0.15;
          this.wallGraphics
            .lineStyle(1, crackColor, alpha * 0.5)
            .strokeRect(
              rectX + shrinkAmount,
              rectY + shrinkAmount,
              cell - shrinkAmount * 2,
              cell - shrinkAmount * 2,
            );
        }
      }
    }
  }

  /**
   * Gets the age in milliseconds of a masonry block at the given position.
   * Returns undefined if the block doesn't exist or has expired.
   */
  private getMasonryBlockAge(roomId: string, localX: number, localY: number): number | undefined {
    const now = (this.wallGraphics.scene as Phaser.Scene).time?.now ?? performance.now();
    return this.masonryExpiry.age(roomId, localX, localY, now);
  }

  /**
   * Registers a new masonry block at the given position with the current timestamp.
   */
  registerMasonryBlock(roomId: string, localX: number, localY: number): void {
    const now = (this.wallGraphics.scene as Phaser.Scene).time?.now ?? performance.now();
    this.masonryExpiry.register(roomId, localX, localY, now);
  }

  /**
   * Removes a masonry block from tracking (e.g., when it's removed from the room layout).
   */
  unregisterMasonryBlock(roomId: string, localX: number, localY: number): void {
    this.masonryExpiry.remove(roomId, localX, localY);
  }

  private drawCaveEntranceTile(rectX: number, rectY: number, collapsed: boolean): void {
    const cell = this.grid.cell;
    this.graphics.fillStyle(collapsed ? 0x5b5147 : 0x1a101f, 1).fillRect(rectX, rectY, cell, cell);
    this.graphics.lineStyle(2, collapsed ? 0x9b8b73 : 0xb69cff, 0.75);
    this.graphics.strokeRect(rectX + 2, rectY + 2, cell - 4, cell - 4);
    if (!collapsed) {
      this.graphics
        .fillStyle(0x050308, 0.95)
        .fillEllipse(rectX + cell / 2, rectY + cell * 0.58, cell * 0.68, cell * 0.72);
      this.graphics
        .fillStyle(0xd8ccff, 0.35)
        .fillEllipse(rectX + cell / 2, rectY + cell * 0.34, cell * 0.48, cell * 0.18);
    } else {
      this.graphics
        .fillStyle(0x2e2924, 1)
        .fillCircle(rectX + cell * 0.35, rectY + cell * 0.58, cell * 0.18);
      this.graphics.fillCircle(rectX + cell * 0.62, rectY + cell * 0.5, cell * 0.14);
    }
  }

  private drawCaveExitTile(rectX: number, rectY: number): void {
    const cell = this.grid.cell;
    this.graphics.fillStyle(0x2b2435, 1).fillRect(rectX, rectY, cell, cell);
    this.graphics
      .fillStyle(0xfff1aa, 0.55)
      .fillRect(rectX + cell * 0.35, rectY + 3, cell * 0.3, cell - 6);
    this.graphics.lineStyle(2, 0xfff1aa, 0.8).strokeRect(rectX + 4, rectY + 4, cell - 8, cell - 8);
  }

  private drawCaveLakeRewards(room: RoomSnapshot): void {
    const rewards = room.cave?.lakeRewards ?? [];
    const cell = this.grid.cell;
    for (const reward of rewards) {
      const cx = reward.x * cell + cell / 2;
      const cy = reward.y * cell + cell / 2;
      this.graphics.fillStyle(0xfff1aa, 0.92).fillCircle(cx, cy, cell * 0.25);
      this.graphics.lineStyle(2, 0x5a3b10, 0.8).strokeCircle(cx, cy, cell * 0.25);
      this.graphics
        .fillStyle(0xffffff, 0.7)
        .fillCircle(cx - cell * 0.08, cy - cell * 0.08, cell * 0.07);
    }
  }

  private drawWaterTile(
    rectX: number,
    rectY: number,
    tileX: number,
    tileY: number,
    ocean: boolean,
    emerald: boolean,
  ): void {
    const base = ocean ? 0x0b4f7a : emerald ? 0x3c6268 : 0x176b8f;
    const deep = ocean ? 0x07344f : emerald ? 0x27424a : 0x0d4a66;
    const foam = ocean ? 0xa7e8ff : emerald ? 0xa9c4c9 : 0x8bdcff;
    this.graphics.fillStyle(base, 1).fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
    this.graphics
      .fillStyle(deep, 0.42)
      .fillRect(rectX, rectY + this.grid.cell * 0.52, this.grid.cell, this.grid.cell * 0.48);
    if ((tileX * 3 + tileY * 5) % 4 === 0) {
      const y = rectY + Math.floor(this.grid.cell * 0.38);
      this.graphics.lineStyle(2, foam, 0.55);
      this.graphics.beginPath();
      this.graphics.moveTo(rectX + 4, y);
      this.graphics.lineTo(rectX + this.grid.cell * 0.4, y - 2);
      this.graphics.lineTo(rectX + this.grid.cell - 4, y + 1);
      this.graphics.strokePath();
    }
    this.graphics
      .lineStyle(1, deep, 0.45)
      .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
  }

  private drawEmeraldTile(
    rectX: number,
    rectY: number,
    tile: string,
    tileX: number,
    tileY: number,
  ): void {
    const cell = this.grid.cell;
    if (tile === 'C') {
      // Cedar: tiered evergreen with a mossy base.
      this.graphics
        .fillStyle(0x6d5845, 1)
        .fillRect(rectX + cell * 0.42, rectY + cell * 0.78, cell * 0.16, cell * 0.22);
      this.graphics
        .fillStyle(0x1d4a33, 1)
        .fillRect(rectX + cell * 0.14, rectY + cell * 0.5, cell * 0.72, cell * 0.34);
      this.graphics
        .fillStyle(0x256043, 1)
        .fillRect(rectX + cell * 0.24, rectY + cell * 0.24, cell * 0.52, cell * 0.32);
      this.graphics
        .fillStyle(0x2f7a52, 1)
        .fillRect(rectX + cell * 0.36, rectY + cell * 0.08, cell * 0.28, cell * 0.24);
      this.graphics
        .fillStyle(0x8fae7a, 0.8)
        .fillRect(rectX + cell * 0.3, rectY + cell * 0.14, cell * 0.1, cell * 0.08);
      return;
    }
    if (tile === 'O') {
      // Puddle: a rain pool that keeps its own opinion of the sky.
      const base = 0x41585f;
      this.graphics.fillStyle(base, 1).fillRect(rectX, rectY, cell, cell);
      this.graphics
        .fillStyle(0x5d7d84, 0.7)
        .fillRect(rectX + 2, rectY + cell * 0.2, cell - 4, Math.max(2, cell * 0.18));
      this.graphics
        .lineStyle(1, darkenColor(base, 0.45), 0.8)
        .strokeRect(rectX + 0.5, rectY + 0.5, cell - 1, cell - 1);
      return;
    }
    if (tile === 'E') {
      // Granite plaza paving.
      const base = (tileX + tileY) % 2 === 0 ? 0xb9bfc4 : 0xaab1b7;
      this.graphics.fillStyle(base, 1).fillRect(rectX, rectY, cell, cell);
      this.graphics
        .lineStyle(1, darkenColor(base, 0.3), 0.5)
        .strokeRect(rectX + 0.5, rectY + 0.5, cell - 1, cell - 1);
      return;
    }
    if (tile === 'L') {
      // Streetlamp for the drizzle.
      const base = 0x8d949c;
      this.graphics.fillStyle(base, 1).fillRect(rectX, rectY, cell, cell);
      this.graphics
        .fillStyle(0x2c3238, 1)
        .fillRect(rectX + cell * 0.44, rectY + cell * 0.22, cell * 0.12, cell * 0.7);
      this.graphics
        .fillStyle(0xffd98a, 1)
        .fillCircle(rectX + cell * 0.5, rectY + cell * 0.18, Math.max(2, cell * 0.13));
      return;
    }
    if (tile === 'P') {
      // Flower stall / ferns: green tuft with a bloom or two.
      this.graphics
        .fillStyle(0x3c5a3c, 1)
        .fillRect(rectX + 1, rectY + cell * 0.4, cell - 2, cell * 0.56);
      this.graphics
        .fillStyle(0x4c7048, 1)
        .fillRect(rectX + cell * 0.16, rectY + cell * 0.28, cell * 0.68, cell * 0.34);
      this.graphics
        .fillStyle(0xf08ab0, 1)
        .fillCircle(rectX + cell * 0.32, rectY + cell * 0.3, Math.max(2, cell * 0.12));
      this.graphics
        .fillStyle(0xf5d76e, 1)
        .fillCircle(rectX + cell * 0.64, rectY + cell * 0.42, Math.max(2, cell * 0.1));
      return;
    }
    if (tile === 'T') {
      // Monorail rail / skydeck trim: gray with a bright guide rail.
      this.graphics.fillStyle(0x9aa2a8, 1).fillRect(rectX, rectY, cell, cell);
      this.graphics
        .fillStyle(0xd8dde1, 1)
        .fillRect(rectX, rectY + cell * 0.42, cell, Math.max(2, cell * 0.16));
      this.graphics
        .lineStyle(1, 0x5c646b, 0.6)
        .strokeRect(rectX + 0.5, rectY + 0.5, cell - 1, cell - 1);
      return;
    }
    if (tile === 'F') {
      // Paper coffee cup waiting on the sidewalk.
      this.graphics.fillStyle(0x8d949c, 1).fillRect(rectX, rectY, cell, cell);
      this.graphics
        .fillStyle(0xf2ead8, 1)
        .fillCircle(rectX + cell * 0.5, rectY + cell * 0.54, cell * 0.28);
      this.graphics
        .fillStyle(0x6b4a2f, 1)
        .fillCircle(rectX + cell * 0.5, rectY + cell * 0.54, cell * 0.16);
      this.graphics
        .fillStyle(0xf2ead8, 1)
        .fillRect(rectX + cell * 0.32, rectY + cell * 0.2, cell * 0.36, cell * 0.14);
      return;
    }
    if (tile === 'g') {
      // The Gum Wall: a century of regrets, pressed flat.
      const base = 0x9a8f6a;
      this.graphics.fillStyle(base, 1).fillRect(rectX, rectY, cell, cell);
      this.graphics
        .fillStyle(0xb7a86e, 0.9)
        .fillCircle(rectX + cell * 0.3, rectY + cell * 0.35, cell * 0.16);
      this.graphics
        .fillStyle(0x6f7d54, 0.85)
        .fillCircle(rectX + cell * 0.66, rectY + cell * 0.6, cell * 0.14);
      this.graphics
        .fillStyle(0xc9b27e, 0.8)
        .fillCircle(rectX + cell * 0.6, rectY + cell * 0.28, cell * 0.1);
      this.graphics
        .fillStyle(0x8a5a44, 0.7)
        .fillCircle(rectX + cell * 0.4, rectY + cell * 0.72, cell * 0.12);
      this.graphics
        .lineStyle(1, darkenColor(base, 0.45), 0.6)
        .strokeRect(rectX + 0.5, rectY + 0.5, cell - 1, cell - 1);
    }
  }

  private drawCherryTreeTile(rectX: number, rectY: number, tileX: number, tileY: number): void {
    const cell = this.grid.cell;
    const cx = rectX + cell / 2;

    // Ground shadow
    this.graphics
      .fillStyle(0x3a1f1f, 0.3)
      .fillEllipse(cx, rectY + cell * 0.82, cell * 0.55, cell * 0.14);

    // Trunk
    const trunk = 0x6b423a;
    this.graphics
      .fillStyle(trunk, 1)
      .fillRect(rectX + cell * 0.42, rectY + cell * 0.48, cell * 0.16, cell * 0.42);
    // Trunk highlight
    this.graphics
      .fillStyle(0x8b5e4a, 0.6)
      .fillRect(rectX + cell * 0.42, rectY + cell * 0.48, cell * 0.06, cell * 0.42);

    // Canopy - main pink circle
    const canopyHue = (tileX * 3 + tileY * 7) % 3;
    let canopyColor: number;
    let highlightColor: number;
    let shadowColor: number;
    switch (canopyHue) {
      case 0:
        // Soft pink
        canopyColor = 0xffb3c6;
        highlightColor = 0xffd1dc;
        shadowColor = 0xe894a8;
        break;
      case 1:
        // Deep rose
        canopyColor = 0xff8fa8;
        highlightColor = 0xffb3c6;
        shadowColor = 0xd46b82;
        break;
      case 2:
        // Warm blush
        canopyColor = 0xffc8d4;
        highlightColor = 0xffe0e8;
        shadowColor = 0xe8a0b4;
        break;
      default:
        // Fallback (should never happen since (tileX*3+tileY*7)%3 is 0-2)
        canopyColor = 0xffb3c6;
        highlightColor = 0xffd1dc;
        shadowColor = 0xe894a8;
        break;
    }

    // Main canopy
    this.graphics.fillStyle(canopyColor, 0.92).fillCircle(cx, rectY + cell * 0.32, cell * 0.38);
    // Canopy shadow
    this.graphics.fillStyle(shadowColor, 0.55).fillCircle(cx, rectY + cell * 0.42, cell * 0.3);
    // Canopy highlight
    this.graphics
      .fillStyle(highlightColor, 0.5)
      .fillCircle(cx - cell * 0.08, rectY + cell * 0.22, cell * 0.16);
    // Extra canopy blob for organic shape
    this.graphics
      .fillStyle(canopyColor, 0.75)
      .fillCircle(cx + cell * 0.2, rectY + cell * 0.36, cell * 0.18);
    this.graphics
      .fillStyle(canopyColor, 0.7)
      .fillCircle(cx - cell * 0.18, rectY + cell * 0.34, cell * 0.16);

    // White blossom accents
    this.graphics
      .fillStyle(0xffffff, 0.35)
      .fillCircle(cx + cell * 0.1, rectY + cell * 0.24, cell * 0.05);
    this.graphics
      .fillStyle(0xffffff, 0.28)
      .fillCircle(cx - cell * 0.12, rectY + cell * 0.38, cell * 0.04);
    this.graphics
      .fillStyle(0xffffff, 0.22)
      .fillCircle(cx + cell * 0.05, rectY + cell * 0.42, cell * 0.035);
  }

  private drawMarketCanopyTile(
    rectX: number,
    rectY: number,
    tileX: number,
    tileY: number,
    kind?: TownBuildingKind,
  ): void {
    const palette = kind ? TOWN_SIGN_STYLES[kind]?.palette : undefined;
    const primary = palette?.[0] ?? 0xc7433d;
    const secondary = palette?.[1] ?? 0xffe0a3;
    const stripe = (tileX + tileY) % 2 === 0 ? primary : secondary;
    const shadow = darkenColor(stripe, 0.32);
    this.graphics.fillStyle(stripe, 1).fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
    this.graphics
      .fillStyle(shadow, 0.55)
      .fillRect(rectX, rectY + this.grid.cell * 0.62, this.grid.cell, this.grid.cell * 0.38);
    this.graphics
      .lineStyle(1, 0x5b2f24, 0.72)
      .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
  }

  private drawMarketCounterTile(rectX: number, rectY: number, tileX: number, tileY: number): void {
    void tileX;
    void tileY;
    this.graphics.fillStyle(0x7a5232, 1).fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
    this.graphics
      .fillStyle(0xcfa77a, 0.9)
      .fillRect(rectX, rectY, this.grid.cell, Math.max(2, Math.floor(this.grid.cell * 0.32)));
    this.graphics
      .fillStyle(0x3d2412, 0.58)
      .fillRect(rectX + 2, rectY + this.grid.cell - 4, this.grid.cell - 4, 2);
    this.graphics
      .lineStyle(1, 0x3d2412, 0.75)
      .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
  }

  private drawTownSymbolTile(rectX: number, rectY: number, tile: string): void {
    const cell = this.grid.cell;
    const base =
      tile === 'x'
        ? 0x6f4426
        : tile === 'o'
          ? 0x8a603b
          : tile === 'd'
            ? 0x5f3b24
            : tile === 't'
              ? 0x7b3f22
              : tile === 'h' || tile === 'j'
                ? 0x3f2e24
                : tile === 'u'
                  ? 0x252b32
                  : tile === 'U'
                    ? 0x333844
                    : tile === 'Y'
                      ? 0x1f2128
                      : tile === 'D' || tile === 'N'
                        ? 0x8b5f32
                        : tile === 'M'
                          ? 0xc7433d
                          : 0x6d5845;
    const accent =
      tile === 'x'
        ? 0xd6a35f
        : tile === 'o'
          ? 0xe0b06f
          : tile === 'd'
            ? 0xd6a35f
            : tile === 't'
              ? 0xffc36b
              : tile === 'h'
                ? 0x9a7458
                : tile === 'j'
                  ? 0xd2b088
                  : tile === 'u'
                    ? 0x778493
                    : tile === 'U'
                      ? 0x9aa4b2
                      : tile === 'Y'
                        ? 0x79f2b4
                        : tile === 'D' || tile === 'N'
                          ? 0xffe0a3
                          : tile === 'M'
                            ? 0xffe0a3
                            : tile === 'R'
                              ? 0xf4d08b
                              : tile === 'P'
                                ? 0x8fd1ff
                                : 0x9f6b3f;
    const outline = darkenColor(base, 0.42);
    this.graphics.fillStyle(base, 1).fillRect(rectX, rectY, cell, cell);
    this.graphics
      .lineStyle(1, outline, 0.75)
      .strokeRect(rectX + 0.5, rectY + 0.5, cell - 1, cell - 1);

    if (tile === 'd' || tile === 't' || tile === 'h' || tile === 'j') {
      this.graphics
        .fillStyle(accent, 1)
        .fillRect(rectX + cell * 0.24, rectY + cell * 0.12, cell * 0.52, cell * 0.76);
      this.graphics
        .lineStyle(1, outline, 0.9)
        .strokeRect(rectX + cell * 0.24, rectY + cell * 0.12, cell * 0.52, cell * 0.76);
      if (tile === 'h') {
        this.graphics
          .fillStyle(outline, 1)
          .fillRect(rectX + cell * 0.45, rectY + cell * 0.44, cell * 0.16, cell * 0.12);
      } else {
        this.graphics.fillStyle(outline, 1).fillCircle(rectX + cell * 0.62, rectY + cell * 0.5, 2);
      }
      if (tile === 't') {
        this.graphics
          .fillStyle(0xffe0a3, 1)
          .fillRect(rectX + cell * 0.28, rectY + 2, cell * 0.44, 3);
      }
    } else if (tile === 'x' || tile === 'o') {
      const plankAlpha = tile === 'x' ? 0.96 : 0.62;
      const shadow = 0x3d2412;
      const plankInset = tile === 'x' ? cell * 0.12 : cell * 0.2;
      const plankWidth = Math.max(2, cell * 0.18);
      for (let i = 0; i < 3; i += 1) {
        const x = rectX + plankInset + i * cell * 0.24;
        this.graphics
          .fillStyle(i % 2 === 0 ? accent : 0xb77a43, plankAlpha)
          .fillRect(x, rectY + cell * 0.12, plankWidth, cell * 0.76);
        this.graphics
          .lineStyle(1, shadow, tile === 'x' ? 0.55 : 0.35)
          .strokeRect(x + 0.5, rectY + cell * 0.12 + 0.5, plankWidth - 1, cell * 0.76 - 1);
      }
      this.graphics
        .lineStyle(Math.max(2, cell * 0.08), shadow, tile === 'x' ? 0.85 : 0.42)
        .lineBetween(
          rectX + cell * 0.14,
          rectY + cell * 0.32,
          rectX + cell * 0.86,
          rectY + cell * 0.32,
        );
      this.graphics
        .lineStyle(Math.max(2, cell * 0.08), shadow, tile === 'x' ? 0.85 : 0.42)
        .lineBetween(
          rectX + cell * 0.14,
          rectY + cell * 0.68,
          rectX + cell * 0.86,
          rectY + cell * 0.68,
        );
      if (tile === 'o') {
        this.graphics
          .fillStyle(0x1f140c, 0.3)
          .fillRect(rectX + cell * 0.4, rectY + cell * 0.08, cell * 0.2, cell * 0.84);
      }
    } else if (tile === 'D' || tile === 'N') {
      this.graphics
        .fillStyle(accent, 1)
        .fillRect(rectX + cell * 0.22, rectY + cell * 0.18, cell * 0.56, cell * 0.58);
      this.graphics.lineStyle(1, outline, 0.8);
      this.graphics.beginPath();
      this.graphics.moveTo(rectX + cell * 0.3, rectY + cell * 0.36);
      this.graphics.lineTo(rectX + cell * 0.7, rectY + cell * 0.36);
      this.graphics.moveTo(rectX + cell * 0.3, rectY + cell * 0.52);
      this.graphics.lineTo(rectX + cell * 0.62, rectY + cell * 0.52);
      this.graphics.strokePath();
    } else if (tile === 'U' || tile === 'u') {
      for (let i = 0; i < 4; i += 1) {
        const x = rectX + cell * (0.24 + i * 0.14);
        this.graphics
          .fillStyle(accent, tile === 'u' ? 0.55 : 0.85)
          .fillRect(x, rectY + cell * 0.18, Math.max(2, cell * 0.06), cell * 0.64);
      }
    } else if (tile === 'Y') {
      this.graphics.fillStyle(0x05070a, 1).fillRect(rectX + 3, rectY + 3, cell - 6, cell - 6);
      this.graphics
        .lineStyle(2, accent, 0.86)
        .strokeRect(rectX + cell * 0.2, rectY + cell * 0.2, cell * 0.6, cell * 0.6);
      this.graphics
        .fillStyle(accent, 0.42)
        .fillCircle(rectX + cell * 0.5, rectY + cell * 0.5, cell * 0.18);
    } else if (tile === 'M') {
      this.graphics.fillStyle(accent, 1).fillRect(rectX + 2, rectY + 3, cell - 4, cell * 0.28);
      this.graphics
        .fillStyle(0x7a5232, 1)
        .fillRect(rectX + cell * 0.2, rectY + cell * 0.58, cell * 0.6, cell * 0.18);
    } else if (tile === 'R') {
      this.graphics
        .fillStyle(accent, 1)
        .fillCircle(rectX + cell * 0.5, rectY + cell * 0.48, cell * 0.22);
      this.graphics
        .fillStyle(outline, 0.85)
        .fillRect(rectX + cell * 0.46, rectY + cell * 0.62, cell * 0.08, cell * 0.18);
    } else if (tile === 'P') {
      this.graphics
        .fillStyle(accent, 1)
        .fillRect(rectX + cell * 0.25, rectY + cell * 0.22, cell * 0.5, cell * 0.42);
      this.graphics
        .fillStyle(outline, 1)
        .fillRect(rectX + cell * 0.32, rectY + cell * 0.64, cell * 0.36, cell * 0.12);
    } else {
      this.graphics
        .fillStyle(accent, 1)
        .fillRect(rectX + cell * 0.2, rectY + cell * 0.42, cell * 0.6, cell * 0.14);
      this.graphics
        .fillStyle(accent, 1)
        .fillRect(rectX + cell * 0.28, rectY + cell * 0.2, cell * 0.12, cell * 0.6);
      this.graphics
        .fillStyle(accent, 1)
        .fillRect(rectX + cell * 0.6, rectY + cell * 0.2, cell * 0.12, cell * 0.6);
    }
  }

  private drawBoatTile(rectX: number, rectY: number, tileX: number, tileY: number): void {
    const base = (tileX + tileY) % 2 === 0 ? 0x8a5a2f : 0x76502f;
    const edge = darkenColor(base, 0.45);
    const highlight = 0xc79356;
    this.graphics.fillStyle(base, 1).fillRect(rectX, rectY, this.grid.cell, this.grid.cell);
    this.graphics
      .lineStyle(1, edge, 0.65)
      .strokeRect(rectX + 0.5, rectY + 0.5, this.grid.cell - 1, this.grid.cell - 1);
    this.graphics.lineStyle(1, highlight, 0.35);
    this.graphics.beginPath();
    this.graphics.moveTo(rectX + 3, rectY + this.grid.cell * 0.36);
    this.graphics.lineTo(rectX + this.grid.cell - 3, rectY + this.grid.cell * 0.36);
    this.graphics.moveTo(rectX + 3, rectY + this.grid.cell * 0.68);
    this.graphics.lineTo(rectX + this.grid.cell - 3, rectY + this.grid.cell * 0.68);
    this.graphics.strokePath();
  }

  private drawLadderTile(
    rectX: number,
    rectY: number,
    direction: 'up' | 'down',
    outlineColor: number,
  ): void {
    const cell = this.grid.cell;
    const inner = Math.max(4, Math.floor(cell * 0.18));
    const railInset = Math.max(5, Math.floor(cell * 0.24));
    const rungInset = Math.max(4, Math.floor(cell * 0.18));
    const arrowColor = direction === 'up' ? 0xbef7ff : 0xffe0a3;
    const floorColor = direction === 'up' ? 0x17364a : 0x3c2a1d;
    const railColor = direction === 'up' ? 0x78d8ff : 0xffc46b;
    const shadowColor = direction === 'up' ? 0x071822 : 0x21140c;

    this.graphics.fillStyle(floorColor, 1);
    this.graphics.fillRect(rectX, rectY, cell, cell);
    this.graphics.lineStyle(LADDER_OUTLINE_WIDTH, outlineColor, LADDER_OUTLINE_ALPHA);
    this.graphics.strokeRect(rectX + 0.5, rectY + 0.5, cell - 1, cell - 1);

    this.graphics.fillStyle(shadowColor, 0.45);
    this.graphics.fillRect(rectX + inner, rectY + inner, cell - inner * 2, cell - inner * 2);

    const leftRailX = rectX + railInset;
    const rightRailX = rectX + cell - railInset;
    const topY = rectY + inner + 1;
    const bottomY = rectY + cell - inner - 1;

    this.graphics.lineStyle(2, railColor, 0.95);
    this.graphics.beginPath();
    this.graphics.moveTo(leftRailX, topY);
    this.graphics.lineTo(leftRailX, bottomY);
    this.graphics.moveTo(rightRailX, topY);
    this.graphics.lineTo(rightRailX, bottomY);
    this.graphics.strokePath();

    this.graphics.lineStyle(2, arrowColor, 0.9);
    for (
      let y = rectY + rungInset + 3;
      y < rectY + cell - rungInset;
      y += Math.max(5, Math.floor(cell * 0.22))
    ) {
      this.graphics.beginPath();
      this.graphics.moveTo(leftRailX, y);
      this.graphics.lineTo(rightRailX, y);
      this.graphics.strokePath();
    }

    const centerX = rectX + cell / 2;
    const arrowTop = direction === 'up' ? rectY + 4 : rectY + cell - 4;
    const arrowBase = direction === 'up' ? rectY + 10 : rectY + cell - 10;
    this.graphics.fillStyle(arrowColor, 0.95);
    if (direction === 'up') {
      this.graphics.fillTriangle(centerX, arrowTop, centerX - 4, arrowBase, centerX + 4, arrowBase);
    } else {
      this.graphics.fillTriangle(centerX, arrowTop, centerX - 4, arrowBase, centerX + 4, arrowBase);
    }
  }

  private drawBiomeAccent(
    biomeId: string,
    accentColor: number,
    tileX: number,
    tileY: number,
    rectX: number,
    rectY: number,
  ): void {
    switch (biomeId) {
      case 'ember-waste':
        if ((tileX + tileY) % 5 === 0) {
          this.graphics.fillStyle(accentColor, 0.07);
          this.graphics.fillCircle(rectX + this.grid.cell * 0.72, rectY + this.grid.cell * 0.28, 2);
        }
        break;
      case 'moonlit-parish':
        if ((tileX * 2 + tileY) % 6 === 0) {
          this.graphics.lineStyle(1, accentColor, 0.08);
          this.graphics.strokeRect(rectX + 3, rectY + 3, this.grid.cell - 6, this.grid.cell - 6);
        }
        break;
      case 'sable-depths':
        if ((tileX + tileY * 2) % 4 === 0) {
          this.graphics.fillStyle(accentColor, 0.05);
          this.graphics.fillRect(rectX + 2, rectY + this.grid.cell - 4, this.grid.cell - 4, 2);
        }
        break;
      case 'gloam-garden':
        if ((tileX * 3 + tileY) % 7 === 0) {
          this.graphics.fillStyle(accentColor, 0.06);
          this.graphics.fillCircle(rectX + this.grid.cell * 0.35, rectY + this.grid.cell * 0.4, 2);
          this.graphics.fillCircle(
            rectX + this.grid.cell * 0.58,
            rectY + this.grid.cell * 0.62,
            1.5,
          );
        }
        break;
      case 'elderwood-maze':
        if ((tileX + tileY * 3) % 5 === 0) {
          this.graphics.fillStyle(accentColor, 0.08);
          this.graphics.fillCircle(rectX + this.grid.cell * 0.5, rectY + this.grid.cell * 0.5, 2);
        }
        break;
      case 'sunken-ocean':
        if ((tileX + tileY * 2) % 5 === 0) {
          this.graphics.fillStyle(accentColor, 0.12);
          this.graphics.fillRect(rectX + 5, rectY + 9, this.grid.cell - 10, 2);
        }
        break;
      case 'home-hearth':
        if ((tileX + tileY) % 6 === 0) {
          this.graphics.fillStyle(accentColor, 0.04);
          this.graphics.fillRect(rectX + 2, rectY + 2, this.grid.cell - 4, this.grid.cell - 4);
        }
        break;
      case 'liberty-badlands':
        if ((tileX * 3 + tileY * 2) % 6 === 0) {
          this.graphics.fillStyle(0xe6d8c7, 0.08);
          this.graphics.fillRect(rectX + 3, rectY + this.grid.cell - 5, this.grid.cell - 6, 2);
        }
        if ((tileX + tileY * 5) % 17 === 0) {
          this.graphics.fillStyle(accentColor, 0.16);
          this.graphics.fillCircle(rectX + this.grid.cell * 0.68, rectY + this.grid.cell * 0.34, 2);
        }
        break;
      case 'verdigris-basin':
      default:
        if ((tileX + tileY) % 6 === 0) {
          this.graphics.fillStyle(accentColor, 0.05);
          this.graphics.fillRect(rectX + 2, rectY + 2, this.grid.cell - 4, 2);
        }
        break;
    }
  }

  private drawMosaicCoastTile(
    rectX: number,
    rectY: number,
    tile: string,
    tileX: number,
    tileY: number,
  ): void {
    const cell = this.grid.cell;
    const stone = (tileX * 17 + tileY * 7) % 11 === 0 ? 0xeadfc9 : 0xf2e8d6;
    this.graphics.fillStyle(stone, 1).fillRect(rectX, rectY, cell, cell);
    if ((tileX * 5 + tileY * 3) % 13 === 0 || tile === 'r') {
      this.graphics
        .lineStyle(1, 0xb5a58c, tile === 'r' ? 0.28 : 0.14)
        .lineBetween(
          rectX + cell * 0.22,
          rectY + cell * 0.64,
          rectX + cell * 0.78,
          rectY + cell * 0.58,
        );
    }
    if (tile === 'M') {
      const accent =
        (tileX + tileY) % 3 === 0 ? 0x2f8fbd : (tileX + tileY) % 3 === 1 ? 0xf0c15a : 0xf4fbff;
      this.graphics
        .fillStyle(accent, 0.5)
        .fillRect(rectX + cell * 0.24, rectY + cell * 0.24, cell * 0.52, cell * 0.52);
      this.graphics
        .lineStyle(1, 0x2b658a, 0.2)
        .strokeRect(rectX + cell * 0.24, rectY + cell * 0.24, cell * 0.52, cell * 0.52);
      return;
    }
    if (tile === 'a') {
      const stripe = tileX % 2 === 0 ? 0x206fa3 : 0xd96a44;
      this.graphics.fillStyle(stripe, 0.72).fillRect(rectX, rectY + cell * 0.1, cell, cell * 0.42);
      this.graphics
        .fillStyle(0x24445a, 0.13)
        .fillRect(rectX, rectY + cell * 0.54, cell, cell * 0.18);
      return;
    }
    if (tile === 'b' || tile === 'p') {
      this.graphics
        .fillStyle(tile === 'p' ? 0x8b5b3c : 0x486982, tile === 'p' ? 0.62 : 0.34)
        .fillRect(rectX + 2, rectY + cell * 0.22, cell - 4, cell * 0.56);
      this.graphics
        .lineStyle(1, tile === 'p' ? 0x4f301f : 0x24445a, 0.45)
        .strokeRect(rectX + 2.5, rectY + cell * 0.22, cell - 5, cell * 0.56);
      return;
    }
    if (tile === 't') {
      this.graphics
        .fillStyle(0x2d7042, 0.7)
        .fillCircle(rectX + cell / 2, rectY + cell / 2, cell * 0.44);
      this.graphics
        .fillStyle(0xf6a64a, 0.65)
        .fillCircle(rectX + cell * 0.58, rectY + cell * 0.42, Math.max(1.5, cell * 0.08));
      this.graphics
        .fillStyle(0x153622, 0.12)
        .fillRect(rectX, rectY + cell * 0.62, cell, cell * 0.24);
      return;
    }
    if (tile === 'f' || tile === 'F') {
      this.graphics
        .fillStyle(0x5bb8d4, 0.82)
        .fillCircle(rectX + cell / 2, rectY + cell / 2, cell * 0.38);
      this.graphics
        .fillStyle(0xd8f6ff, 0.75)
        .fillCircle(rectX + cell * 0.5, rectY + cell * 0.42, cell * 0.22);
      if (tile === 'F') {
        this.graphics
          .lineStyle(2, 0x315f7d, 0.85)
          .strokeCircle(rectX + cell / 2, rectY + cell / 2, cell * 0.34);
      }
      return;
    }
    if (tile === 'i') {
      this.graphics.fillStyle(0xe8dcc4, 1).fillRect(rectX, rectY, cell, cell);
      this.graphics.fillStyle(0x23384c, 0.16).fillRect(rectX, rectY, cell, cell);
      this.graphics
        .lineStyle(1, 0x9b8366, 0.35)
        .strokeRect(rectX + 0.5, rectY + 0.5, cell - 1, cell - 1);
      return;
    }
    if (tile === 'G') {
      this.graphics
        .fillStyle(0x8b5b3c, 0.75)
        .fillRect(rectX + cell * 0.25, rectY + cell * 0.18, cell * 0.5, cell * 0.64);
    }
  }

  private drawLibertyTile(
    rectX: number,
    rectY: number,
    tile: string,
    tileX: number,
    tileY: number,
  ): void {
    const cell = this.grid.cell;
    switch (tile) {
      case 'A': {
        const base = 0x2f3032;
        this.graphics.fillStyle(base, 1).fillRect(rectX, rectY, cell, cell);
        if ((tileX + tileY) % 4 === 0) {
          this.graphics
            .fillStyle(0xffffff, 0.18)
            .fillRect(rectX + 3, rectY + cell * 0.48, cell - 6, 2);
        }
        break;
      }
      case 'E': {
        const color = 0xd9d2c4;
        const outline = darkenColor(color, 0.28);
        this.graphics.fillStyle(color, 0.92).fillRect(rectX, rectY, cell, cell);
        this.graphics
          .lineStyle(1, outline, 0.36)
          .strokeRect(rectX + 0.5, rectY + 0.5, cell - 1, cell - 1);
        break;
      }
      case 'F': {
        const color = 0x9b2f27;
        const outline = darkenColor(color, 0.35);
        this.graphics.fillStyle(color, 1).fillRect(rectX + 3, rectY + 5, cell - 6, cell - 8);
        this.graphics.fillStyle(0xe7ded0, 0.9).fillRect(rectX + 5, rectY + 7, cell - 10, 3);
        this.graphics
          .lineStyle(1, outline, 0.72)
          .strokeRect(rectX + 3.5, rectY + 5.5, cell - 7, cell - 9);
        break;
      }
      case 'G': {
        this.graphics
          .fillStyle(0xe6d8c7, 0.78)
          .fillCircle(rectX + cell / 2, rectY + cell * 0.46, cell * 0.28);
        this.graphics
          .fillStyle(0x315f7d, 0.95)
          .fillRect(rectX + cell * 0.25, rectY + cell * 0.18, cell * 0.5, cell * 0.24);
        this.graphics
          .fillStyle(0xb5362f, 0.95)
          .fillRect(rectX + cell * 0.3, rectY + cell * 0.55, cell * 0.4, cell * 0.28);
        this.graphics
          .lineStyle(1, 0xf3eee2, 0.8)
          .strokeRect(rectX + cell * 0.3, rectY + cell * 0.55, cell * 0.4, cell * 0.28);
        break;
      }
      case 'L': {
        this.graphics
          .fillStyle(0x6fa8dc, 0.38)
          .fillCircle(rectX + cell / 2, rectY + cell / 2, Math.max(3, cell * 0.22));
        this.graphics
          .fillStyle(0xf6f0df, 0.95)
          .fillCircle(rectX + cell / 2, rectY + cell / 2, Math.max(1.5, cell * 0.08));
        break;
      }
      case 'M': {
        const color = 0xe8e2d4;
        const outline = 0x82786b;
        this.graphics.fillStyle(color, 1).fillRect(rectX + 2, rectY + 2, cell - 4, cell - 4);
        this.graphics
          .lineStyle(1, outline, 0.75)
          .strokeRect(rectX + 2.5, rectY + 2.5, cell - 5, cell - 5);
        this.graphics
          .fillStyle(0x5f8fbf, 0.45)
          .fillRect(rectX + cell * 0.25, rectY + 4, cell * 0.5, 2);
        break;
      }
      case 'N': {
        const base = 0x315f7d;
        this.graphics.fillStyle(base, 1).fillRect(rectX + 2, rectY + 4, cell - 4, cell - 8);
        this.graphics.fillStyle(0xbfe9ff, 0.85).fillRect(rectX + 5, rectY + 7, cell - 10, 2);
        this.graphics
          .lineStyle(1, 0xbfe9ff, 0.55)
          .strokeRect(rectX + 2.5, rectY + 4.5, cell - 5, cell - 9);
        break;
      }
      case 'O': {
        const color = 0x2c6e91;
        this.graphics.fillStyle(color, 0.42).fillRect(rectX, rectY, cell, cell);
        this.graphics
          .lineStyle(1, 0x9ad4e8, 0.5)
          .strokeRect(rectX + 2, rectY + 2, cell - 4, cell - 4);
        break;
      }
      case 'P': {
        const color = tileX % 2 === 0 ? 0xe8e2d4 : 0xb5362f;
        this.graphics.fillStyle(color, 0.55).fillRect(rectX + 5, rectY + 5, cell - 10, cell - 10);
        break;
      }
      case 'W': {
        this.graphics
          .fillStyle(0xf3eee2, 0.9)
          .fillRect(rectX + cell * 0.38, rectY, Math.max(2, cell * 0.24), cell);
        if ((tileX + tileY) % 2 === 0) {
          this.graphics
            .fillStyle(0x5f8fbf, 0.22)
            .fillRect(rectX + cell * 0.42, rectY + 4, Math.max(1, cell * 0.16), 4);
        }
        break;
      }
    }
  }

  private highlightWalls(
    room: RoomSnapshot,
    snakeBody: readonly Vector2Like[],
    currentRoomId: string,
    radius: number,
    roomPlacements?: ReadonlyMap<string, RoomPlacement>,
  ): void {
    if (radius <= 0 || snakeBody.length === 0) {
      return;
    }
    const head = snakeBody[0];
    const renderHead = this.getRenderTilePosition(head, currentRoomId, room, roomPlacements);
    if (!renderHead) {
      return;
    }

    const now = (this.wallGraphics.scene as Phaser.Scene).time?.now ?? performance.now();
    const pulse = 0.8 + 0.2 * Math.sin(now / 240);
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const targetX = renderHead.x + dx;
        const targetY = renderHead.y + dy;
        const targetRoom = this.getRoomAtRenderTile(targetX, targetY, room, roomPlacements);
        if (!targetRoom) {
          continue;
        }
        const tile = targetRoom.room.layout[targetRoom.localY]?.[targetRoom.localX];
        if (tile !== '#' && tile !== '%') {
          continue;
        }
        const distance = Math.abs(dx) + Math.abs(dy);
        if (distance > radius) {
          continue;
        }
        const alpha = Math.max(0.1, (0.28 - 0.05 * distance) * pulse);
        // Masonry blocks get a slightly warmer glow to distinguish them from walls
        const senseColor = tile === '%' ? 0xffb366 : 0x4da3ff;
        this.wallGraphics.fillStyle(senseColor, alpha);
        this.wallGraphics.fillRect(
          targetX * this.grid.cell,
          targetY * this.grid.cell,
          this.grid.cell,
          this.grid.cell,
        );
      }
    }
  }

  private drawGrid(room: RoomSnapshot): void {
    this.graphics.lineStyle(1, paletteConfig.grid.color, paletteConfig.grid.alpha);
    const widthTiles = this.getRoomWidthTiles(room);
    const heightTiles = this.getRoomHeightTiles(room);
    const width = widthTiles * this.grid.cell;
    const height = heightTiles * this.grid.cell;
    for (let x = 0; x <= widthTiles; x++) {
      const px = Math.min(width - 0.5, x * this.grid.cell + 0.5);
      this.graphics.lineBetween(px, 0.5, px, height - 0.5);
    }
    for (let y = 0; y <= heightTiles; y++) {
      const py = Math.min(height - 0.5, y * this.grid.cell + 0.5);
      this.graphics.lineBetween(0.5, py, width - 0.5, py);
    }
  }

  private describeRoomScenery(room: RoomSnapshot): readonly RoomScenerySprite[] {
    const scenery: RoomScenerySprite[] = [];
    for (let y = 0; y < room.layout.length; y++) {
      for (let x = 0; x < room.layout[y].length; x++) {
        const decoration = roomDecorationAt(room, x, y);
        const variant = decoration
          ? decoration.variant
          : furnitureVariantForTile(room.layout[y][x]);
        if (variant) {
          scenery.push({
            x,
            y,
            texture: this.furnitureTextureKeys[variant],
            depth: FURNITURE_LAYER_DEPTH,
            size: 1,
            alpha: 1,
          });
        }
      }
    }
    const tint = getBiomeDefinition(room.biomeId).accentColor ?? 0x888888;
    for (const instance of room.vegetation ?? []) {
      if (instance.ambientTree) {
        if (room.layout[instance.y]?.[instance.x] !== '#') continue;
        const shape =
          room.biomeId === 'wintergreen-forest' || room.biomeId === 'jade-peak-province'
            ? 'conifer'
            : room.biomeId === 'rainforest' || room.biomeId === 'gloam-garden'
              ? 'round'
              : 'broad';
        scenery.push({
          x: instance.x,
          y: instance.y,
          texture: this.ambientCanopyTextureKeys[shape],
          depth: SNAKE_LAYER_DEPTH + 1.5,
          size: instance.canopySize ?? 3,
          alpha: 0.9,
          canopy: true,
        });
      } else {
        scenery.push({
          x: instance.x,
          y: instance.y,
          texture: this.vegetationTextureKeys[instance.variant],
          depth: VEGETATION_LAYER_DEPTH,
          size: 1,
          alpha: 0.55,
          tint,
        });
      }
    }
    return scenery;
  }

  private applyScenerySprite(
    sprite: Phaser.GameObjects.Image,
    item: RoomScenerySprite,
    offset: Vector2Like,
    scale: number,
    viewer: Vector2Like | null,
  ): void {
    const x = offset.x + item.x;
    const y = offset.y + item.y;
    const distance = viewer ? Math.max(Math.abs(viewer.x - x), Math.abs(viewer.y - y)) : Infinity;
    const alpha = item.canopy
      ? Math.min(0.9, Math.max(0.25, 0.25 + (distance - 2) * 0.2))
      : item.alpha;
    if (item.tint === undefined) sprite.clearTint();
    else sprite.setTint(item.tint);
    sprite
      .setTexture(item.texture)
      .setDepth(item.depth)
      .setPosition((x + 0.5) * this.grid.cell * scale, (y + 0.5) * this.grid.cell * scale)
      .setDisplaySize(item.size * this.grid.cell * scale, item.size * this.grid.cell * scale)
      .setAlpha(alpha)
      .setVisible(true);
  }

  /** Airborne scenery has no proximity fade; move retained room groups, not every tree. */
  private drawRetainedScenery(layer: StaticRoomLayer, offset: Vector2Like): void {
    if (!layer.sceneryContainers) {
      layer.sceneryContainers = new Map();
      for (const item of layer.scenery) {
        let container = layer.sceneryContainers.get(item.depth);
        if (!container) {
          container = this.scene.add.container(0, 0).setDepth(item.depth);
          layer.sceneryContainers.set(item.depth, container);
        }
        const sprite = this.scene.add.image(0, 0, item.texture);
        this.applyScenerySprite(sprite, item, { x: 0, y: 0 }, 1, null);
        container.add(sprite);
      }
    }
    for (const container of layer.sceneryContainers.values()) {
      container
        .setPosition(
          offset.x * this.grid.cell * this.renderScale,
          offset.y * this.grid.cell * this.renderScale,
        )
        .setScale(this.renderScale)
        .setVisible(true);
    }
  }

  private drawApple(
    room: RoomSnapshot,
    appleInfo: AppleSnapshot | undefined,
    offset: Vector2Like,
    startIndex: number,
    hiddenTile?: Vector2Like,
    snapshots?: readonly AppleSnapshot[],
  ): number {
    const apples = appleRenderSlots(room, appleInfo, snapshots);
    let index = 0;
    for (const { position: apple, snapshot } of apples) {
      if (hiddenTile?.x === apple.x && hiddenTile?.y === apple.y) continue;
      const appleColor = snapshot?.color ?? paletteConfig.apple.colors.normal;
      const presentationPosition = snapshot
        ? this.getPresentationTilePosition(applePresentationId(snapshot))
        : null;
      const x = (presentationPosition?.x ?? offset.x + apple.x) * this.grid.cell;
      const y = (presentationPosition?.y ?? offset.y + apple.y) * this.grid.cell;
      if (snapshot?.typeId === 'roadRash') {
        this.drawRoadRashAppleTrail(x, y, snapshot);
      }
      const sprite = this.ensureAppleSprite(startIndex + index++);
      const dimensional = snapshot?.typeId === 'dimensional';
      if (dimensional) this.spinning.add(sprite);
      sprite
        .setTexture(
          dimensional
            ? appleFrame(this.scene, this.scene.time.now)
            : this.appleTextureKeys[this.resolveAppleVariant(snapshot)],
        )
        .setPosition(this.scaledPx(x + this.grid.cell / 2), this.scaledPx(y + this.grid.cell / 2))
        .setDisplaySize(this.scaledPx(this.grid.cell), this.scaledPx(this.grid.cell))
        .setTint(appleColor)
        .setVisible(true);
      this.castSpriteShadow(sprite, 'apple', snapshot ? applePresentationId(snapshot) : undefined);
      if (snapshot) {
        this.registerRetainedPresentationTarget(applePresentationId(snapshot), sprite);
      }
      const shieldDirs = this.extractShieldDirs(snapshot);
      if (shieldDirs) {
        const outline = darkenColor(appleColor, paletteConfig.apple.outlineDarkenFactor);
        this.graphics.lineStyle(APPLE_OUTLINE_WIDTH, outline, APPLE_OUTLINE_ALPHA);
        this.drawShieldIndicators(x, y, shieldDirs);
      }
    }
    return startIndex + index;
  }

  private createAppleSprite(): Phaser.GameObjects.Image {
    return this.scene.add
      .image(0, 0, this.appleTextureKeys.normal)
      .setDepth(APPLE_LAYER_DEPTH)
      .setVisible(false)
      .setOrigin(0.5, 0.5);
  }

  private drawRoadRashAppleTrail(x: number, y: number, appleInfo: AppleSnapshot): void {
    const velocity = appleInfo.metadata?.velocity;
    if (!this.isVectorLike(velocity)) {
      return;
    }

    const hotTicksRemaining = Number(appleInfo.metadata?.hotTicksRemaining ?? 0);
    const totalHotTicks = Math.max(1, Number(appleInfo.metadata?.totalHotTicks ?? 1));
    const heat = Phaser.Math.Clamp(hotTicksRemaining / totalHotTicks, 0.15, 1);
    const cell = this.grid.cell;
    const centerX = x + cell / 2;
    const centerY = y + cell / 2;
    const backX = -velocity.x;
    const backY = -velocity.y;
    const sideX = velocity.y;
    const sideY = -velocity.x;

    this.graphics.lineStyle(Math.max(2, Math.floor(cell * 0.12)), 0xfff3a8, 0.45 * heat);
    this.graphics.lineBetween(
      centerX + backX * cell * 0.1,
      centerY + backY * cell * 0.1,
      centerX + backX * cell * 0.82 + sideX * cell * 0.15,
      centerY + backY * cell * 0.82 + sideY * cell * 0.15,
    );
    this.graphics.lineStyle(Math.max(1, Math.floor(cell * 0.08)), 0xff4d1f, 0.72 * heat);
    this.graphics.lineBetween(
      centerX + backX * cell * 0.18,
      centerY + backY * cell * 0.18,
      centerX + backX * cell * 0.95 - sideX * cell * 0.18,
      centerY + backY * cell * 0.95 - sideY * cell * 0.18,
    );
  }

  private isVectorLike(value: unknown): value is Vector2Like {
    if (!value || typeof value !== 'object') {
      return false;
    }
    const candidate = value as Partial<Vector2Like>;
    return typeof candidate.x === 'number' && typeof candidate.y === 'number';
  }

  private ensureAppleSprite(index: number): Phaser.GameObjects.Image {
    while (this.appleSprites.length <= index) {
      this.appleSprites.push(this.createAppleSprite());
    }
    return this.appleSprites[index]!;
  }

  private drawArcaneShrine(room: RoomSnapshot): void {
    const shrine = room.arcaneShrine;
    if (!shrine) return;
    const cell = this.grid.cell;
    const x = (shrine.x + 0.5) * cell,
      y = (shrine.y + 0.5) * cell;
    const g = this.graphics;
    g.fillStyle(0x777b72, 0.95).fillRoundedRect(
      x - cell * 1.45,
      y - cell * 1.45,
      cell * 2.9,
      cell * 2.9,
      cell * 0.2,
    );
    g.lineStyle(1, 0x4e554d, 0.8).strokeRoundedRect(
      x - cell * 1.4,
      y - cell * 1.4,
      cell * 2.8,
      cell * 2.8,
      cell * 0.2,
    );
    for (const dx of [-1, 1])
      for (const dy of [-1, 1]) {
        const px = x + dx * cell,
          py = y + dy * cell;
        g.fillStyle(0x555762, 1).fillRect(
          px - cell * 0.22,
          py - cell * 0.32,
          cell * 0.44,
          cell * 0.64,
        );
        g.fillStyle(0xaaa7b0, 1).fillRect(
          px - cell * 0.27,
          py - cell * 0.36,
          cell * 0.54,
          cell * 0.16,
        );
        g.fillStyle(0xb28aff, 0.85).fillRect(
          px - cell * 0.05,
          py - cell * 0.07,
          cell * 0.1,
          cell * 0.2,
        );
      }
    g.lineStyle(2, 0xb28aff, 0.45).strokeCircle(x, y, cell * 0.78);
    g.fillStyle(0x555762, 1).fillRect(x - cell * 0.36, y + cell * 0.18, cell * 0.72, cell * 0.25);
    g.fillStyle(0x9694a5, 1).fillRect(x - cell * 0.3, y + cell * 0.08, cell * 0.6, cell * 0.15);
    g.fillStyle(0xb28aff, shrine.claimed ? 0.12 : 0.24).fillCircle(x, y - cell * 0.2, cell * 0.43);
    g.fillStyle(0xb28aff, 1).fillTriangle(
      x,
      y - cell * 0.64,
      x + cell * 0.24,
      y - cell * 0.2,
      x - cell * 0.24,
      y - cell * 0.2,
    );
    g.fillTriangle(
      x - cell * 0.24,
      y - cell * 0.2,
      x + cell * 0.24,
      y - cell * 0.2,
      x,
      y + cell * 0.06,
    );
    g.fillStyle(0xe0cbff, 1).fillTriangle(
      x,
      y - cell * 0.64,
      x,
      y + cell * 0.06,
      x - cell * 0.24,
      y - cell * 0.2,
    );
  }

  private drawTreasure(room: RoomSnapshot): void {
    const spot = room.treasure;
    if (!spot) return;
    const x = spot.x * this.grid.cell;
    const y = spot.y * this.grid.cell;
    const cell = this.grid.cell;
    const pad = Math.max(2, Math.floor(cell * 0.08));
    const left = x + pad;
    const top = y + pad;
    const width = cell - pad * 2;
    const height = cell - pad * 2;
    const lidHeight = Math.max(7, Math.floor(height * 0.42));
    const bodyTop = top + Math.floor(height * 0.38);
    const bodyHeight = height - Math.floor(height * 0.38);
    const bandWidth = Math.max(3, Math.floor(width * 0.16));
    const lockSize = Math.max(4, Math.floor(cell * 0.18));

    this.graphics.fillStyle(0x7a4a24, 1);
    this.graphics.fillRoundedRect(left, bodyTop, width, bodyHeight, 3);
    this.graphics.fillStyle(0xb87532, 1);
    this.graphics.fillRoundedRect(left, top, width, lidHeight, 5);

    this.graphics.fillStyle(0xffd166, 1);
    this.graphics.fillRect(x + cell / 2 - bandWidth / 2, top, bandWidth, height);
    this.graphics.fillRect(left, bodyTop - 1, width, Math.max(2, Math.floor(cell * 0.1)));

    this.graphics.fillStyle(0xfff3a8, 1);
    this.graphics.fillRect(x + cell / 2 - lockSize / 2, bodyTop + 2, lockSize, lockSize);

    this.graphics.lineStyle(1, 0x3b2112, 0.95);
    this.graphics.strokeRoundedRect(left + 0.5, top + 0.5, width - 1, height - 1, 4);
    this.graphics.lineStyle(1, 0xffe58a, 0.45);
    this.graphics.strokeRect(left + 2, top + 2, width - 4, Math.max(3, lidHeight - 3));
  }

  private drawTemperatureReliefs(room: RoomSnapshot): void {
    const reliefs = room.temperatureReliefs ?? [];
    for (const relief of reliefs) {
      const x = relief.x * this.grid.cell;
      const y = relief.y * this.grid.cell;
      const color = relief.kind === 'warm' ? 0xffc27a : 0x8fd8ff;
      const outline = darkenColor(color, 0.45);
      this.graphics.fillStyle(color, 0.55);
      this.graphics.fillCircle(
        x + this.grid.cell / 2,
        y + this.grid.cell / 2,
        Math.max(4, this.grid.cell * 0.28),
      );
      this.graphics.lineStyle(1, outline, 0.85);
      this.graphics.strokeCircle(
        x + this.grid.cell / 2,
        y + this.grid.cell / 2,
        Math.max(4, this.grid.cell * 0.28),
      );
      this.graphics.lineStyle(1, color, 0.28);
      this.graphics.strokeCircle(
        x + this.grid.cell / 2,
        y + this.grid.cell / 2,
        Math.max(6, this.grid.cell * 0.4),
      );
    }
  }

  private drawMosaicCoastExposureOverlay(room: RoomSnapshot, renderTimeMs: number): void {
    if (room.biomeId !== 'mosaic-coast' || !room.mosaicCoast) {
      return;
    }
    const cell = this.grid.cell;
    const shimmer = 0.5 + Math.sin(renderTimeMs / 360) * 0.5;
    for (const exposure of room.mosaicCoast.exposure) {
      const x = exposure.x * cell;
      const y = exposure.y * cell;
      switch (exposure.kind) {
        case 'direct-sun':
          if ((exposure.x * 3 + exposure.y * 5) % 5 === 0) {
            this.graphics.fillStyle(0xffd47a, 0.035 + shimmer * 0.025).fillRect(x, y, cell, cell);
          }
          break;
        case 'shade':
          this.graphics.fillStyle(0x42647d, 0.18).fillRect(x, y, cell, cell);
          break;
        case 'cooling':
          this.graphics.fillStyle(0x76dfff, 0.22).fillRect(x, y, cell, cell);
          this.graphics
            .lineStyle(1, 0xc9f6ff, 0.35 + shimmer * 0.18)
            .strokeCircle(x + cell / 2, y + cell / 2, cell * (0.24 + shimmer * 0.08));
          break;
        case 'interior':
          this.graphics.fillStyle(0x203246, 0.2).fillRect(x, y, cell, cell);
          break;
      }
    }

    for (const tree of room.mosaicCoast.canopyTrees) {
      const cx = tree.trunk.x * cell + cell / 2;
      const cy = tree.trunk.y * cell + cell / 2;
      this.graphics.fillStyle(0x174326, 0.95).fillCircle(cx, cy, cell * 0.22);
      this.graphics.lineStyle(2, 0x0e2418, 0.8).strokeCircle(cx, cy, cell * 0.24);
      for (const canopy of tree.canopy) {
        const x = canopy.x * cell;
        const y = canopy.y * cell;
        this.graphics.fillStyle(0x2f7a48, 0.22).fillCircle(x + cell / 2, y + cell / 2, cell * 0.48);
      }
    }

    for (const fountain of room.mosaicCoast.fountains) {
      const cx = fountain.x * cell + cell / 2;
      const cy = fountain.y * cell + cell / 2;
      const radius = Math.max(cell * 0.5, fountain.radius * cell * 0.55);
      this.graphics.lineStyle(2, 0x2c6e91, 0.7).strokeCircle(cx, cy, radius);
      this.graphics
        .lineStyle(1, 0xc9f6ff, 0.42)
        .strokeCircle(cx, cy, radius * (0.6 + shimmer * 0.15));
    }
  }

  private drawPowerup(room: RoomSnapshot, offset: Vector2Like, startIndex: number): number {
    const p = room.powerup;
    if (!p) {
      return startIndex;
    }
    const sprite = this.ensurePowerupSprite(startIndex);
    const now = (this.graphics.scene as Phaser.Scene).time?.now ?? performance.now();
    const pulse = 0.92 + 0.08 * Math.sin(now / 140);
    const bob = Math.sin(now / 210) * this.grid.cell * 0.06;
    sprite
      .setTexture(this.powerupTextureKeys[p.kind])
      .setPosition(
        this.scaledPx((offset.x + p.x) * this.grid.cell + this.grid.cell / 2),
        this.scaledPx((offset.y + p.y) * this.grid.cell + this.grid.cell / 2 + bob),
      )
      .setDisplaySize(
        this.scaledPx(this.grid.cell * 0.86 * pulse),
        this.scaledPx(this.grid.cell * 0.86 * pulse),
      )
      .setAlpha(0.96)
      .setVisible(true);
    return startIndex + 1;
  }

  private drawAlchemyStation(
    station: { x: number; y: number } | null | undefined,
    offset: Vector2Like,
  ): void {
    if (!station) {
      return;
    }
    const cell = this.grid.cell;
    const x = this.scaledPx((offset.x + station.x) * cell);
    const y = this.scaledPx((offset.y + station.y) * cell);
    const size = this.scaledPx(cell);
    const pad = this.scaledPx(cell * 0.16);
    const cx = x + size / 2;
    const cy = y + size / 2;
    const now = (this.graphics.scene as Phaser.Scene).time?.now ?? performance.now();
    const glow = 0.45 + Math.sin(now / 180) * 0.15;
    this.graphics
      .fillStyle(0x3f2a54, 0.95)
      .fillRoundedRect(x + pad, y + pad, size - pad * 2, size - pad * 2, 3)
      .lineStyle(2, 0xd9a7ff, 0.85)
      .strokeRoundedRect(x + pad, y + pad, size - pad * 2, size - pad * 2, 3)
      .fillStyle(0x8cffd2, 0.75 + glow * 0.2)
      .fillCircle(cx, cy - size * 0.04, size * 0.18)
      .lineStyle(1, 0xf8f1ff, glow)
      .strokeCircle(cx, cy - size * 0.04, size * 0.27);
  }

  private ensurePowerupSprite(index: number): Phaser.GameObjects.Image {
    let sprite = this.powerupSprites[index];
    if (sprite) {
      return sprite;
    }
    sprite = this.createPowerupSprite();
    this.powerupSprites[index] = sprite;
    return sprite;
  }

  private createPowerupSprite(): Phaser.GameObjects.Image {
    return this.scene.add
      .image(0, 0, this.powerupTextureKeys.phase)
      .setDepth(POWERUP_LAYER_DEPTH)
      .setVisible(false)
      .setOrigin(0.5, 0.5);
  }

  private drawArcadeCabinetTile(rectX: number, rectY: number): void {
    const cell = this.grid.cell;
    this.graphics.fillStyle(0x17202b, 1).fillRect(rectX, rectY, cell, cell);
    this.graphics
      .fillStyle(0x24142f, 1)
      .fillRoundedRect(rectX + cell * 0.16, rectY + cell * 0.08, cell * 0.68, cell * 0.86, 3);
    this.graphics
      .lineStyle(2, 0x08050c, 0.95)
      .strokeRoundedRect(rectX + cell * 0.16, rectY + cell * 0.08, cell * 0.68, cell * 0.86, 3);
    this.graphics
      .fillStyle(0xb86cff, 0.95)
      .fillRect(rectX + cell * 0.27, rectY + cell * 0.19, cell * 0.46, cell * 0.28);
    this.graphics
      .fillStyle(0x8dff9d, 0.8)
      .fillRect(rectX + cell * 0.32, rectY + cell * 0.24, cell * 0.22, 2);
    this.graphics
      .fillStyle(0xffd166, 1)
      .fillCircle(rectX + cell * 0.38, rectY + cell * 0.63, Math.max(2, cell * 0.07));
    this.graphics
      .fillStyle(0xff5d7a, 1)
      .fillCircle(rectX + cell * 0.62, rectY + cell * 0.65, Math.max(2, cell * 0.06));
  }

  private ensurePowerupOrbTextures(): Record<PowerupKind, string> {
    return {
      phase: this.ensurePowerupOrbTexture('phase', 0x9b5de5, 0xf4ddff),
      smite: this.ensurePowerupOrbTexture('smite', 0xd7263d, 0xffd166),
      gun: this.ensurePowerupOrbTexture('gun', 0xf6bd60, 0xfff3a8),
    };
  }

  private ensurePowerupOrbTexture(kind: PowerupKind, color: number, shine: number): string {
    return this.ensureDynamicOrbTexture(kind, color, shine, kind);
  }

  private ensureDynamicOrbTexture(
    kind: string,
    color: number,
    shine: number,
    shape: 'phase' | 'smite' | 'gun' | 'football' | 'bomb',
  ): string {
    const key = `powerup-orb-${kind}-${this.grid.cell}`;
    if (this.scene.textures.exists(key)) {
      return key;
    }
    const size = Math.max(24, this.grid.cell * 2);
    const center = size / 2;
    const radius = size * 0.34;
    const g = this.scene.add.graphics();
    g.fillStyle(0x000000, 0.24);
    g.fillEllipse(center + size * 0.05, center + size * 0.08, radius * 1.65, radius * 1.25);
    g.fillStyle(darkenColor(color, 0.48), 0.95);
    g.fillCircle(center, center, radius);
    g.fillStyle(color, 1);
    g.fillCircle(center - size * 0.02, center - size * 0.02, radius * 0.78);
    g.fillStyle(shine, 0.88);
    g.fillCircle(center - radius * 0.32, center - radius * 0.36, radius * 0.22);
    g.lineStyle(Math.max(2, Math.floor(size * 0.05)), shine, 0.72);
    g.strokeCircle(center, center, radius * 0.94);
    g.lineStyle(Math.max(1, Math.floor(size * 0.025)), 0xffffff, 0.38);
    g.strokeCircle(center, center, radius * 1.22);
    if (shape === 'football') {
      g.scaleCanvas(1, 0.68);
      g.lineStyle(Math.max(2, Math.floor(size * 0.035)), shine, 0.9);
      g.lineBetween(center - radius * 0.42, center, center + radius * 0.42, center);
      for (let i = -1; i <= 1; i += 1) {
        g.lineBetween(
          center + i * radius * 0.18,
          center - radius * 0.22,
          center + i * radius * 0.18,
          center + radius * 0.22,
        );
      }
    } else if (shape === 'bomb') {
      g.lineStyle(Math.max(2, Math.floor(size * 0.04)), shine, 0.9);
      g.lineBetween(
        center + radius * 0.36,
        center - radius * 0.38,
        center + radius * 0.68,
        center - radius * 0.74,
      );
      g.fillStyle(shine, 0.95);
      g.fillCircle(center + radius * 0.74, center - radius * 0.8, radius * 0.16);
    } else if (shape === 'gun') {
      g.lineStyle(Math.max(2, Math.floor(size * 0.045)), 0x4d3315, 0.82);
      g.lineBetween(
        center - radius * 0.42,
        center + radius * 0.16,
        center + radius * 0.46,
        center - radius * 0.16,
      );
      g.fillStyle(0x4d3315, 0.85);
      g.fillRect(center - radius * 0.05, center + radius * 0.06, radius * 0.2, radius * 0.32);
    } else if (shape === 'smite') {
      g.fillStyle(shine, 0.92);
      g.fillTriangle(
        center + radius * 0.12,
        center - radius * 0.55,
        center - radius * 0.16,
        center + radius * 0.1,
        center + radius * 0.2,
        center + radius * 0.02,
      );
      g.fillTriangle(
        center - radius * 0.06,
        center + radius * 0.5,
        center + radius * 0.2,
        center - radius * 0.08,
        center - radius * 0.18,
        center + radius * 0.02,
      );
    } else {
      g.lineStyle(Math.max(2, Math.floor(size * 0.04)), shine, 0.8);
      g.strokeCircle(center - radius * 0.12, center, radius * 0.34);
      g.strokeCircle(center + radius * 0.2, center, radius * 0.34);
    }
    g.generateTexture(key, size, size);
    g.destroy();
    return key;
  }

  private extractShieldDirs(appleInfo?: AppleSnapshot): Vector2Like[] | undefined {
    if (!appleInfo || appleInfo.typeId !== 'shielded') {
      return undefined;
    }
    const dirs = appleInfo.metadata?.protectedDirs as Vector2Like[] | undefined;
    return dirs?.map((dir) => ({ x: dir.x, y: dir.y }));
  }

  private drawShieldIndicators(originX: number, originY: number, dirs: Vector2Like[]) {
    const size = this.grid.cell;
    const shieldColor = 0xffffff;
    this.graphics.fillStyle(shieldColor, 0.6);
    dirs.forEach((dir) => {
      if (dir.x === 1 && dir.y === 0) {
        this.graphics.fillRect(originX + 1, originY + 2, 3, size - 4);
      } else if (dir.x === -1 && dir.y === 0) {
        this.graphics.fillRect(originX + size - 4, originY + 2, 3, size - 4);
      } else if (dir.x === 0 && dir.y === 1) {
        this.graphics.fillRect(originX + 2, originY + 1, size - 4, 3);
      } else if (dir.x === 0 && dir.y === -1) {
        this.graphics.fillRect(originX + 2, originY + size - 4, size - 4, 3);
      }
    });
  }

  // Reuse the opaque pixels of the actual frame. No texture generation,
  // pixel readback or per-segment ellipse tessellation on the render path.
  private castSpriteShadow(
    source: Phaser.GameObjects.Image | Phaser.GameObjects.Sprite,
    kind: 'snake' | 'apple' | 'actor',
    presentationId?: string,
  ): void {
    if (!this.shadows || !source.visible) return;
    const projection =
      this.localShadowField?.localShadow(
        source.x / (this.grid.cell * this.renderScale),
        source.y / (this.grid.cell * this.renderScale),
        kind === 'actor' ? 0.23 : kind === 'snake' ? 0.11 : 0.075,
      ) ?? this.shadows[kind];
    const index = this.shadowCount++;
    let shadow = this.shadowSprites[index];
    if (!shadow) {
      shadow = this.scene.add.image(0, 0, source.texture.key).setTintFill(0x0b1020);
      this.shadowSprites.push(shadow);
    }
    const dx = projection.dx * this.grid.cell;
    const dy = projection.dy * this.grid.cell;
    if (shadow.frame !== source.frame) shadow.setTexture(source.texture.key, source.frame.name);
    if (kind === 'apple' && source instanceof Phaser.GameObjects.Image && this.spinning.has(source))
      this.spinning.add(shadow);
    if (shadow.depth !== this.shadowGraphics.depth) shadow.setDepth(this.shadowGraphics.depth);
    shadow
      .setPosition(source.x + this.scaledPx(dx), source.y + this.scaledPx(dy))
      .setScale(source.scaleX, source.scaleY)
      .setRotation(source.rotation)
      .setFlip(source.flipX, source.flipY)
      .setAlpha(projection.alpha * source.alpha)
      .setVisible(true);
    if (presentationId)
      this.registerRetainedPresentationTarget(presentationId, shadow, { x: dx, y: dy });
  }

  // Residents animate independently of static room redraws. Follow their
  // final screen positions after camera and movement interpolation.
  syncResidentShadows(
    residents: Iterable<{ sprite: Phaser.GameObjects.Image }>,
    giver?: Phaser.GameObjects.Sprite,
  ): void {
    if (!this.shadows) return;
    this.shadowCount = this.residentShadowStart;
    for (const resident of residents) this.castSpriteShadow(resident.sprite, 'actor');
    if (giver) this.castSpriteShadow(giver, 'actor');
    this.hideUnusedSprites(this.shadowSprites, this.shadowCount);
  }

  drawCarShadow(center: Vector2Like, angle: number, width: number, height: number): void {
    if (!this.shadows) return;
    const { dx, dy, alpha } = this.shadows.car;
    const g = this.shadowGraphics;
    g.save();
    // Translate in world space before rotating the chassis around its center.
    g.translateCanvas(center.x + dx * this.grid.cell, center.y + dy * this.grid.cell);
    g.rotateCanvas(angle);
    g.fillStyle(0x0b1020, alpha);
    g.fillRoundedRect(-width / 2, -height / 2, width, height, 5 / this.renderScale);
    g.restore();
  }

  private drawSnake(
    room: RoomSnapshot,
    snakeBody: readonly Vector2Like[],
    currentRoomId: string,
    direction: Vector2Like,
    overrideColor?: number,
    poweredUp: boolean = false,
    paletteOverride?: SnakeSpritePalette,
    activeHat: SnakeHatStyle | null = null,
    thermalBody?: SnakeRenderOptions['thermalBody'],
    ghostly: boolean = false,
    roomPlacements?: ReadonlyMap<string, RoomPlacement>,
    retained = { sprites: this.snakeSprites, hat: this.hatSprite },
    identity = 'snake',
    presentationBody?: readonly Vector2Like[],
    clothing?: SnakeClothing,
  ): void {
    const now = (this.graphics.scene as Phaser.Scene).time?.now ?? performance.now();
    const pulse = poweredUp ? 0.85 + 0.15 * Math.sin(now / 180) : 1;
    const ghostAlpha = ghostly ? 0.38 + 0.12 * (0.5 + 0.5 * Math.sin(now / 115)) : 1;
    const tintColor = ghostly
      ? 0xb9efff
      : typeof overrideColor === 'number'
        ? overrideColor
        : this.resolveThermalSnakeTint(thermalBody);
    const palette = paletteOverride ?? this.buildSnakePalette();
    const fit = clothing && clothingFit(snakeBody.length);
    const textureKeys = this.spriteFactory.ensureRecipe(snakeSpriteRecipe, this.grid.cell, palette);
    if (retained.sprites === this.snakeSprites && !presentationBody && !ghostly) {
      this.reactionView.bind(
        snakeBody.length,
        this.scaledPx(this.grid.cell),
        direction,
        tintColor,
        palette,
      );
    }
    retained.sprites.forEach((sprite) => sprite.setVisible(false));
    retained.hat.setVisible(false);

    snakeBody.forEach((segment, index) => {
      const renderPosition = this.getRenderTilePosition(
        presentationBody?.[index] ?? segment,
        currentRoomId,
        room,
        roomPlacements,
      );
      if (!renderPosition) {
        return;
      }
      const alpha = Math.max(
        paletteConfig.snake.minAlpha,
        1 - index * paletteConfig.snake.fadeStep,
      );
      const presentationPosition = this.getPresentationTilePosition(`${identity}:${index}`);
      const x = (presentationPosition?.x ?? renderPosition.x) * this.grid.cell;
      const y = (presentationPosition?.y ?? renderPosition.y) * this.grid.cell;
      const sprite = this.ensureSnakeSprite(index, retained.sprites);
      const variant = this.resolveVariant(snakeBody, index, direction);
      const texture =
        clothing && fit
          ? this.clothingTextures.texture(
              this.spriteFactory,
              sprite,
              textureKeys[variant],
              this.grid.cell,
              palette,
              variant,
              clothing,
              fit,
              snakeBody,
              index,
            )
          : textureKeys[variant];
      sprite
        .setTexture(texture)
        .setPosition(this.scaledPx(x + this.grid.cell / 2), this.scaledPx(y + this.grid.cell / 2))
        .setDisplaySize(this.scaledPx(this.grid.cell), this.scaledPx(this.grid.cell))
        .setAlpha(alpha * pulse * ghostAlpha)
        .setTint(tintColor)
        .setVisible(true);
      if (!ghostly) this.castSpriteShadow(sprite, 'snake', `${identity}:${index}`);
      this.registerRetainedPresentationTarget(`${identity}:${index}`, sprite);

      if (activeHat && index === 0) {
        const hatTextures = this.getHatTextureKeys(activeHat);
        const offset = clothing?.helm
          ? { x: direction.x * this.grid.cell * 0.375, y: direction.y * this.grid.cell * 0.375 }
          : { x: 0, y: -this.grid.cell * 0.12 };
        retained.hat
          .setTexture(hatTextures[this.hatVariantFor(direction)])
          .setPosition(
            this.scaledPx(x + this.grid.cell / 2 + offset.x),
            this.scaledPx(y + this.grid.cell / 2 + offset.y),
          )
          .setDisplaySize(this.scaledPx(this.grid.cell), this.scaledPx(this.grid.cell))
          .setAlpha(pulse * ghostAlpha)
          .setVisible(true);
        this.registerRetainedPresentationTarget(`${identity}:0`, retained.hat, offset);
      }
    });
  }

  private drawRaccoonPlayer(
    room: RoomSnapshot,
    snakeBody: readonly Vector2Like[],
    currentRoomId: string,
    direction: Vector2Like,
    poweredUp: boolean,
    ghostly: boolean,
    roomPlacements?: ReadonlyMap<string, RoomPlacement>,
  ): void {
    const head = snakeBody[0];
    const now = (this.graphics.scene as Phaser.Scene).time?.now ?? performance.now();
    const pulse = poweredUp ? 0.85 + 0.15 * Math.sin(now / 180) : 1;
    this.snakeSprites.forEach((sprite) => sprite.setVisible(false));
    this.hatSprite.setVisible(false);
    if (!head) {
      return;
    }
    const renderPosition = this.getRenderTilePosition(head, currentRoomId, room, roomPlacements);
    if (!renderPosition) {
      return;
    }
    const presentationPosition = this.getPresentationTilePosition('snake:0');
    const x = (presentationPosition?.x ?? renderPosition.x) * this.grid.cell;
    const y = (presentationPosition?.y ?? renderPosition.y) * this.grid.cell;
    const ghostAlpha = ghostly ? 0.42 + 0.1 * (0.5 + 0.5 * Math.sin(now / 115)) : 1;
    this.drawRaccoonCell(x, y, direction, pulse * ghostAlpha);
  }

  private drawRaccoonCell(x: number, y: number, direction: Vector2Like, alpha: number): void {
    const cell = this.grid.cell;
    const cx = x + cell / 2;
    const cy = y + cell / 2;
    const facingX = direction.x === 0 ? 0 : Math.sign(direction.x);
    const facingY = direction.y === 0 ? 0 : Math.sign(direction.y);
    const sideX = direction.y !== 0 ? 1 : 0;
    const sideY = direction.x !== 0 ? 1 : 0;
    const outline = 0x171a19;
    const fur = 0x747c78;
    const belly = 0xbec8c2;
    const mask = 0x202728;
    const tail = 0x565f5b;
    const tailBand = 0xd5ddd8;
    const ear = 0x8a938e;
    const eye = 0xfff2c2;
    const nose = 0x0f1212;
    const sparkle = 0x72ffd2;
    const backX = -facingX * cell * 0.24 + (facingY !== 0 ? -sideX * cell * 0.2 : 0);
    const backY = -facingY * cell * 0.24 + (facingX !== 0 ? -sideY * cell * 0.2 : 0);
    const snoutX = facingX * cell * 0.15;
    const snoutY = facingY * cell * 0.15;

    this.graphics.lineStyle(Math.max(1, cell * 0.07), outline, 0.95 * alpha);
    this.graphics.fillStyle(tail, 0.95 * alpha);
    this.graphics.fillEllipse(cx + backX, cy + backY, cell * 0.34, cell * 0.5);
    this.graphics.lineStyle(Math.max(1, cell * 0.045), tailBand, 0.95 * alpha);
    this.graphics.lineBetween(
      cx + backX - cell * 0.09,
      cy + backY - cell * 0.16,
      cx + backX + cell * 0.09,
      cy + backY + cell * 0.16,
    );
    this.graphics.lineBetween(
      cx + backX - cell * 0.1,
      cy + backY + cell * 0.08,
      cx + backX + cell * 0.1,
      cy + backY - cell * 0.08,
    );

    this.graphics.lineStyle(Math.max(1, cell * 0.08), outline, 0.98 * alpha);
    this.graphics.fillStyle(fur, alpha);
    this.graphics.fillEllipse(cx, cy + cell * 0.04, cell * 0.78, cell * 0.68);
    this.graphics.fillStyle(belly, 0.88 * alpha);
    this.graphics.fillEllipse(
      cx - facingX * cell * 0.07,
      cy + cell * 0.12,
      cell * 0.32,
      cell * 0.28,
    );

    this.graphics.fillStyle(ear, alpha);
    this.graphics.fillTriangle(
      cx - cell * 0.28,
      cy - cell * 0.21,
      cx - cell * 0.12,
      cy - cell * 0.43,
      cx - cell * 0.04,
      cy - cell * 0.18,
    );
    this.graphics.fillTriangle(
      cx + cell * 0.28,
      cy - cell * 0.21,
      cx + cell * 0.12,
      cy - cell * 0.43,
      cx + cell * 0.04,
      cy - cell * 0.18,
    );

    this.graphics.fillStyle(mask, 0.98 * alpha);
    this.graphics.fillEllipse(cx + snoutX, cy - cell * 0.07 + snoutY, cell * 0.54, cell * 0.24);
    this.graphics.fillStyle(eye, alpha);
    this.graphics.fillCircle(cx - cell * 0.12 + snoutX, cy - cell * 0.1 + snoutY, cell * 0.045);
    this.graphics.fillCircle(cx + cell * 0.12 + snoutX, cy - cell * 0.1 + snoutY, cell * 0.045);
    this.graphics.fillStyle(nose, alpha);
    this.graphics.fillCircle(
      cx + facingX * cell * 0.23,
      cy - cell * 0.01 + facingY * cell * 0.23,
      cell * 0.055,
    );

    this.graphics.fillStyle(sparkle, 0.72 * alpha);
    this.graphics.fillCircle(cx + cell * 0.24, cy + cell * 0.23, cell * 0.035);
  }

  private drawRetroGridSnake(
    room: RoomSnapshot,
    snakeBody: readonly Vector2Like[],
    currentRoomId: string,
    direction: Vector2Like,
    poweredUp: boolean,
    activeHat: SnakeHatStyle | null,
    thermalBody?: SnakeRenderOptions['thermalBody'],
    ghostly: boolean = false,
    roomPlacements?: ReadonlyMap<string, RoomPlacement>,
    retained = { sprites: this.snakeSprites, hat: this.hatSprite },
    identity = 'snake',
    presentationBody?: readonly Vector2Like[],
  ): void {
    const now = (this.graphics.scene as Phaser.Scene).time?.now ?? performance.now();
    const pulse = poweredUp ? 0.88 + 0.12 * Math.sin(now / 180) : 1;
    const ghostAlpha = ghostly ? 0.4 + 0.12 * (0.5 + 0.5 * Math.sin(now / 115)) : 1;
    const baseColor = ghostly
      ? 0xb9efff
      : this.resolveThermalRetroSnakeColor(0x5dd6a2, thermalBody);
    const shellColor = ghostly
      ? 0x5b9bb2
      : this.resolveThermalRetroSnakeColor(0x266f4f, thermalBody);
    const outlineColor = ghostly
      ? 0xdaf8ff
      : this.resolveThermalRetroSnakeColor(0x1c513a, thermalBody);
    retained.sprites.forEach((sprite) => sprite.setVisible(false));
    retained.hat.setVisible(false);

    snakeBody.forEach((segment, segmentIndex) => {
      const renderPosition = this.getRenderTilePosition(
        presentationBody?.[segmentIndex] ?? segment,
        currentRoomId,
        room,
        roomPlacements,
      );
      if (!renderPosition) {
        return;
      }

      const presentationPosition = this.getPresentationTilePosition(`${identity}:${segmentIndex}`);
      const x = (presentationPosition?.x ?? renderPosition.x) * this.grid.cell;
      const y = (presentationPosition?.y ?? renderPosition.y) * this.grid.cell;
      if (!ghostly && this.shadows) {
        const { dx, dy, alpha } = this.shadows.snake;
        const cell = this.grid.cell;
        this.shadowGraphics
          .fillStyle(0x0b1020, alpha)
          .fillRect(x + dx * cell, y + dy * cell, cell, cell);
      }
      this.graphics.fillStyle(shellColor, 0.96 * pulse * ghostAlpha);
      this.graphics.fillRect(x, y, this.grid.cell, this.grid.cell);
      this.graphics.fillStyle(baseColor, pulse * ghostAlpha);
      this.graphics.fillRect(x + 2, y + 2, this.grid.cell - 4, this.grid.cell - 4);
      this.graphics.lineStyle(1, outlineColor, 0.9 * pulse * ghostAlpha);
      this.graphics.strokeRect(x + 0.5, y + 0.5, this.grid.cell - 1, this.grid.cell - 1);
    });

    const head = presentationBody?.[0] ?? snakeBody[0];
    if (!activeHat || !head) return;

    const headPosition = this.getRenderTilePosition(head, currentRoomId, room, roomPlacements);
    if (!headPosition) {
      return;
    }
    const presentedHeadPosition = this.getPresentationTilePosition(`${identity}:0`) ?? headPosition;

    const hatTextures = this.getHatTextureKeys(activeHat);
    retained.hat
      .setTexture(hatTextures[this.hatVariantFor(direction)])
      .setPosition(
        this.scaledPx(presentedHeadPosition.x * this.grid.cell + this.grid.cell / 2),
        this.scaledPx(
          presentedHeadPosition.y * this.grid.cell + this.grid.cell / 2 - this.grid.cell * 0.12,
        ),
      )
      .setDisplaySize(this.scaledPx(this.grid.cell), this.scaledPx(this.grid.cell))
      .setAlpha(pulse * ghostAlpha)
      .setVisible(true);
  }

  private resolveThermalSnakeTint(thermalBody?: SnakeRenderOptions['thermalBody']): number {
    if (!thermalBody?.active || !thermalBody.hazard || thermalBody.max <= 0) {
      return 0xffffff;
    }
    const ratio = Phaser.Math.Clamp(thermalBody.current / thermalBody.max, 0, 1);
    if (ratio < 0.18) {
      return 0xffffff;
    }
    const target = thermalBody.hazard === 'cold' ? 0x86d8ff : 0xffb066;
    return this.lerpHexColor(0xffffff, target, Math.min(0.72, ratio * 0.78));
  }

  private resolveThermalRetroSnakeColor(
    baseColor: number,
    thermalBody?: SnakeRenderOptions['thermalBody'],
  ): number {
    if (!thermalBody?.active || !thermalBody.hazard || thermalBody.max <= 0) {
      return baseColor;
    }
    const ratio = Phaser.Math.Clamp(thermalBody.current / thermalBody.max, 0, 1);
    if (ratio < 0.18) {
      return baseColor;
    }
    const target = thermalBody.hazard === 'cold' ? 0x79cfff : 0xff9f4f;
    return this.lerpHexColor(baseColor, target, Math.min(0.68, ratio * 0.7));
  }

  private drawPlayerNameplates(
    room: RoomSnapshot,
    roomId: string,
    players: readonly {
      id: string;
      name?: string;
      activeEmoticon?: string | null;
      body: readonly Vector2Like[];
      presentationBody?: readonly Vector2Like[];
    }[],
    placements?: ReadonlyMap<string, RoomPlacement>,
  ): void {
    for (const label of this.playerNameplates.values()) label.setVisible(false);
    for (const player of players) {
      const head = player.presentationBody?.[0] ?? player.body[0];
      const position = head && this.getRenderTilePosition(head, roomId, room, placements);
      if (!player.name || !position) continue;
      let label = this.playerNameplates.get(player.id);
      if (!label) {
        label = this.scene.add
          .text(0, 0, '', {
            fontFamily: 'monospace',
            fontSize: '11px',
            color: '#ffffff',
            backgroundColor: '#142333',
            padding: { x: 3, y: 2 },
          })
          .setOrigin(0.5, 1)
          .setDepth(39);
        this.playerNameplates.set(player.id, label);
      }
      label
        .setText(
          `${player.activeEmoticon ? `${getEmoticonDefinition(player.activeEmoticon)?.symbol ?? ''} ` : ''}${player.name}`,
        )
        .setPosition(
          (position.x + 0.5) * this.grid.cell * this.renderScale,
          (position.y * this.grid.cell - 6) * this.renderScale,
        )
        .setVisible(true);
    }
    // Rosters are tiny (1-8 players), so a flat membership scan replaces the
    // per-draw Set + mapped id array allocation with zero garbage.
    for (const [id, label] of this.playerNameplates)
      if (!players.some((player) => player.id === id)) {
        label.destroy();
        this.playerNameplates.delete(id);
      }
  }

  private drawHeldWeapon(
    sprite: Phaser.GameObjects.Image,
    weaponId: string | null | undefined,
    headPosition: Vector2Like | undefined,
    facing: Vector2Like,
    room: RoomSnapshot,
    currentRoomId: string,
    identity: string,
    roomPlacements?: ReadonlyMap<string, RoomPlacement>,
  ): void {
    const weapon = heldWeaponVariant(weaponId);
    const head = headPosition
      ? this.getRenderTilePosition(headPosition, currentRoomId, room, roomPlacements)
      : undefined;
    if (!weapon || !head) {
      sprite.setVisible(false);
      return;
    }
    const position = this.getPresentationTilePosition(`${identity}:0`) ?? head;
    const offset = {
      x: -facing.y * this.grid.cell * 0.34,
      y: facing.x * this.grid.cell * 0.34,
    };
    sprite
      .setTexture(this.heldWeaponTextureKeys[weapon])
      .setPosition(
        this.scaledPx((position.x + 0.5) * this.grid.cell + offset.x),
        this.scaledPx((position.y + 0.5) * this.grid.cell + offset.y),
      )
      .setDisplaySize(this.scaledPx(this.grid.cell), this.scaledPx(this.grid.cell))
      .setRotation(Math.atan2(facing.y, facing.x))
      .setVisible(true);
    this.registerRetainedPresentationTarget(`${identity}:0`, sprite, offset);
  }

  private drawOtherPlayers(
    room: RoomSnapshot,
    currentRoomId: string,
    players: NonNullable<SnakeRenderOptions['otherPlayers']>,
    roomPlacements?: ReadonlyMap<string, RoomPlacement>,
  ): void {
    // Rosters are tiny (0-7 other players); a flat scan keeps the per-draw
    // path allocation-free in the common single-player case.
    for (const [id, retained] of this.otherSnakeSprites) {
      if (players.some((player) => player.id === id)) continue;
      retained.sprites.forEach((sprite) => sprite.destroy());
      retained.hat.destroy();
      retained.weapon.destroy();
      this.otherSnakeSprites.delete(id);
    }
    for (const player of players) {
      let retained = this.otherSnakeSprites.get(player.id);
      if (!retained) {
        retained = {
          sprites: [],
          hat: this.scene.add
            .image(0, 0, this.hatTextureKeys['hat-up'])
            .setDepth(SNAKE_LAYER_DEPTH + 1)
            .setVisible(false),
          weapon: this.scene.add
            .image(0, 0, this.heldWeaponTextureKeys.revolver)
            .setDepth(SNAKE_LAYER_DEPTH + 1)
            .setVisible(false),
        };
        this.otherSnakeSprites.set(player.id, retained);
      }
      this.drawHeldWeapon(
        retained.weapon,
        player.equippedWeaponId,
        player.presentationBody?.[0] ?? player.body[0],
        player.direction,
        room,
        currentRoomId,
        `player:${player.id}`,
        roomPlacements,
      );
      if (player.appearance?.renderStyle === 'retro-grid') {
        this.drawRetroGridSnake(
          room,
          player.body,
          currentRoomId,
          player.direction,
          false,
          player.appearance.activeHat,
          undefined,
          false,
          roomPlacements,
          retained,
          `player:${player.id}`,
          player.presentationBody,
        );
        continue;
      }
      this.drawSnake(
        room,
        player.body,
        currentRoomId,
        player.direction,
        undefined,
        false,
        player.appearance?.palette,
        player.appearance?.activeHat ?? null,
        undefined,
        false,
        roomPlacements,
        retained,
        `player:${player.id}`,
        player.presentationBody,
        player.clothing,
      );
    }
  }

  /**
   * Per-draw palette builds used to recompute five colors (and a darkened
   * variant) from static config on every frame; the texture factory caches
   * by palette key, so the rebuilt object only costed churn. Reuse the last
   * palette while its source colors are unchanged.
   */
  private buildSnakePalette(): SnakeSpritePalette {
    const source = `${paletteConfig.snake.bodyColor}|${paletteConfig.snake.bellyColor}|${paletteConfig.snake.patternColor}|${paletteConfig.snake.outlineDarkenFactor}|${paletteConfig.snake.eyeColor}`;
    if (this.cachedSnakePalette && this.cachedSnakePaletteSource === source) {
      return this.cachedSnakePalette;
    }
    const palette: SnakeSpritePalette = {
      baseColor: this.toCssColor(paletteConfig.snake.bodyColor),
      bellyColor: this.toCssColor(paletteConfig.snake.bellyColor),
      patternColor: this.toCssColor(paletteConfig.snake.patternColor),
      outlineColor: this.toCssColor(
        darkenColor(paletteConfig.snake.bodyColor, paletteConfig.snake.outlineDarkenFactor),
      ),
      eyeColor: this.toCssColor(paletteConfig.snake.eyeColor),
    };
    this.cachedSnakePalette = palette;
    this.cachedSnakePaletteSource = source;
    return palette;
  }

  private buildRivalSnakePalette(): SnakeSpritePalette {
    return {
      baseColor: '#d96a1f',
      bellyColor: '#ffb35f',
      patternColor: '#7a2f11',
      outlineColor: '#3b1308',
      eyeColor: '#fff0c7',
    };
  }

  private buildApplePalette(): AppleSpritePalette {
    return {
      fillColor: '#ffffff',
      accentColor: '#ffd9d9',
      outlineColor: '#5c241d',
      leafColor: '#9af7aa',
      stemColor: '#714c2a',
      sparkleColor: '#fff5c2',
    };
  }

  private buildHatPalette(): SnakeHatPalette {
    return {
      style: 'cowboy',
      fillColor: '#8b5a2b',
      bandColor: '#d5b06f',
      outlineColor: '#3d2412',
    };
  }

  private buildHatPaletteFor(style: SnakeHatStyle): SnakeHatPalette {
    if (style === 'market-cap') {
      return {
        style,
        fillColor: '#315f7d',
        bandColor: '#f0f6ff',
        outlineColor: '#102b3a',
        accentColor: '#ffcf5a',
      };
    }
    if (style === 'ember-cowl') {
      return {
        style,
        fillColor: '#4b1d28',
        bandColor: '#8f2f1f',
        outlineColor: '#1a0c12',
        accentColor: '#ffb36b',
      };
    }
    if (style === 'pearl-crown') {
      return {
        style,
        fillColor: '#f4d36a',
        bandColor: '#fff5c8',
        outlineColor: '#6a4b15',
        accentColor: '#bff7ff',
      };
    }
    if (style === 'dragon-helm') {
      return {
        style,
        fillColor: '#7ec8e3',
        bandColor: '#c41e3a',
        outlineColor: '#1a2b3c',
        accentColor: '#ff6b35',
      };
    }
    if (style === 'master-broth') {
      return {
        style,
        fillColor: '#ffffff',
        bandColor: '#4a90d9',
        outlineColor: '#2c3e50',
      };
    }
    if (style === 'unicorn-horn') {
      return {
        style,
        fillColor: '#ffffff', // white horn
        bandColor: '#f5f0ff', // light body color
        outlineColor: '#b89fd4', // soft purple outline
        accentColor: '#ffb3e6', // pink mane
      };
    }
    if (style === 'demon-horns') {
      return {
        style,
        fillColor: '#d83a24',
        bandColor: '#ff7a1a',
        outlineColor: '#160507',
        accentColor: '#ffb029',
      };
    }
    return this.buildHatPalette();
  }

  private getHatTextureKeys(style: SnakeHatStyle): Record<SnakeHatVariant, string> {
    const cached = this.hatTextureCache[style];
    if (cached) {
      return cached;
    }
    const keys = this.spriteFactory.ensureRecipe(
      snakeHatRecipe,
      this.grid.cell,
      this.buildHatPaletteFor(style),
    );
    this.hatTextureCache[style] = keys;
    return keys;
  }

  private buildEnemyPalette(): EnemySpritePalette {
    return {
      bodyColor: '#ff8f5a',
      accentColor: '#ffd0a6',
      outlineColor: '#6a2c1a',
      eyeColor: '#fff8ef',
      bulletColor: '#fff3a8',
      bulletOutlineColor: '#8b5a2b',
    };
  }

  private buildVegetationPalette(): VegetationSpritePalette {
    return { biomeAccentColor: 0xffffff, paletteSize: this.grid.cell };
  }

  private buildFurniturePalette(): FurnitureSpritePalette {
    return {
      couch: { fill: '#ffb26b', accent: '#ffd8a8', outline: '#7c4a27' },
      kitchen: { fill: '#5ac8c0', accent: '#c7fff7', outline: '#24504d' },
      bed: { fill: '#ffb3c1', accent: '#fff0f4', outline: '#6e4350' },
      plant: { fill: '#62d96b', accent: '#9a6b3d', outline: '#29472d' },
      lamp: { fill: '#ffe58a', accent: '#fff6c7', outline: '#6c5a25' },
      garden: { fill: '#7a5430', accent: '#68c06a', outline: '#3f2e1d' },
      gardenReady: { fill: '#7a5430', accent: '#f04444', outline: '#3f2e1d' },
    };
  }

  private buildAnimalPalette(): AnimalSpritePalette {
    return ANIMAL_PALETTES.rabbit;
  }

  private toCssColor(hex: number): string {
    return `#${hex.toString(16).padStart(6, '0')}`;
  }

  private lerpHexColor(from: number, to: number, amount: number): number {
    const t = Phaser.Math.Clamp(amount, 0, 1);
    const fr = (from >> 16) & 0xff;
    const fg = (from >> 8) & 0xff;
    const fb = from & 0xff;
    const tr = (to >> 16) & 0xff;
    const tg = (to >> 8) & 0xff;
    const tb = to & 0xff;
    const r = Math.round(Phaser.Math.Linear(fr, tr, t));
    const g = Math.round(Phaser.Math.Linear(fg, tg, t));
    const b = Math.round(Phaser.Math.Linear(fb, tb, t));
    return (r << 16) | (g << 8) | b;
  }

  private ensureSnakeSprite(index: number, sprites = this.snakeSprites): Phaser.GameObjects.Image {
    let sprite = sprites[index];
    if (sprite) {
      return sprite;
    }

    sprite = this.scene.add
      .image(0, 0, this.defaultSnakeTextureKeys['body-horizontal'])
      .setVisible(false)
      .setOrigin(0.5, 0.5);
    this.snakeLayer.add(sprite);
    sprites[index] = sprite;
    return sprite;
  }

  private resolveVariant(
    snakeBody: readonly Vector2Like[],
    index: number,
    direction: Vector2Like,
  ): SnakeSpriteVariant {
    if (snakeBody.length <= 1) {
      return this.headVariantFor(direction);
    }

    if (index === 0) {
      return this.headVariantFor(direction);
    }

    if (index === snakeBody.length - 1) {
      const previous = snakeBody[index - 1];
      const current = snakeBody[index];
      return this.tailVariantFor({
        x: current.x - previous.x,
        y: current.y - previous.y,
      });
    }

    const previous = snakeBody[index - 1];
    const current = snakeBody[index];
    const next = snakeBody[index + 1];
    const toPrevious = {
      x: previous.x - current.x,
      y: previous.y - current.y,
    };
    const toNext = {
      x: next.x - current.x,
      y: next.y - current.y,
    };

    if (toPrevious.x === -toNext.x && toPrevious.y === -toNext.y) {
      return toPrevious.x !== 0 ? 'body-horizontal' : 'body-vertical';
    }

    return this.turnVariantFor(toPrevious, toNext);
  }

  private headVariantFor(direction: Vector2Like): SnakeSpriteVariant {
    if (direction.x > 0) return 'head-right';
    if (direction.x < 0) return 'head-left';
    if (direction.y > 0) return 'head-down';
    return 'head-up';
  }

  private tailVariantFor(direction: Vector2Like): SnakeSpriteVariant {
    if (direction.x > 0) return 'tail-right';
    if (direction.x < 0) return 'tail-left';
    if (direction.y > 0) return 'tail-down';
    return 'tail-up';
  }

  private turnVariantFor(a: Vector2Like, b: Vector2Like): SnakeSpriteVariant {
    const hasUp = a.y < 0 || b.y < 0;
    const hasRight = a.x > 0 || b.x > 0;
    const hasDown = a.y > 0 || b.y > 0;
    const hasLeft = a.x < 0 || b.x < 0;

    if (hasUp && hasRight) return 'turn-up-right';
    if (hasRight && hasDown) return 'turn-right-down';
    if (hasDown && hasLeft) return 'turn-down-left';
    return 'turn-left-up';
  }

  private hatVariantFor(direction: Vector2Like): SnakeHatVariant {
    if (direction.x > 0) return 'hat-right';
    if (direction.x < 0) return 'hat-left';
    if (direction.y > 0) return 'hat-down';
    return 'hat-up';
  }

  private resolveAppleVariant(appleInfo?: AppleSnapshot): AppleSpriteVariant {
    switch (appleInfo?.typeId) {
      case 'shielded':
        return 'shielded';
      case 'gold':
      case 'pearl':
        return 'gold';
      case 'skittish':
        return 'skittish';
      case 'roadRash':
        return 'roadRash';
      default:
        return 'normal';
    }
  }

  private drawEnemies(
    enemies: readonly EnemyInstance[],
    offset: Vector2Like,
    startIndex: number,
  ): number {
    let spriteIndex = startIndex;
    enemies.forEach((enemy) => {
      if (enemy.presentAsActor) return;
      if (
        (enemy.encounterKind === 'rival-snake' || enemy.encounterKind === 'roaming-snake') &&
        enemy.body?.length
      ) {
        spriteIndex = this.drawEnemySnake(enemy, spriteIndex, offset);
        return;
      }

      const segments =
        enemy.encounterKind === 'rival-snake' && enemy.body?.length ? enemy.body : [enemy.position];
      const identity = enemyVisualIdentity(enemy);
      this.drawEnemyArcaneAction(enemy, offset);
      const threatColor = enemyThreatColor(enemy);
      const identitySize = identity
        ? actorWorldTextureSize(identity, this.grid.cell)
        : this.grid.cell;
      const humanoidTextures = identity
        ? ensureActorWorldTextures(this.spriteFactory, identity, this.grid.cell, threatColor)
        : undefined;
      const textureKeys = humanoidTextures
        ? undefined
        : this.spriteFactory.ensureRecipe(enemySpriteRecipe, this.grid.cell, {
            ...this.paletteForEnemy(enemy),
            threatColor,
          });
      segments.forEach((segment, segmentIndex) => {
        const sprite = this.ensureEnemySprite(spriteIndex);
        spriteIndex += 1;
        const variant =
          segmentIndex === 0
            ? this.resolveEnemyVariant(enemy)
            : ('enemy-down' as EnemySpriteVariant);
        const size = identity
          ? identitySize
          : enemy.encounterKind === 'rival-snake'
            ? this.grid.cell * 0.82
            : this.grid.cell;
        const presentationPosition = this.getPresentationTilePosition(
          `enemy:${enemy.id}:${segmentIndex}`,
        );
        sprite
          .setTexture(
            humanoidTextures
              ? humanoidTextures[this.scene.time.now % 4500 < 180 ? 'blink' : 'idle']
              : textureKeys![variant],
          )
          .setPosition(
            this.scaledPx(
              (presentationPosition?.x ?? offset.x + segment.x) * this.grid.cell +
                this.grid.cell / 2,
            ),
            this.scaledPx(
              (presentationPosition?.y ?? offset.y + segment.y) * this.grid.cell +
                this.grid.cell / 2,
            ),
          )
          .setDisplaySize(this.scaledPx(size), this.scaledPx(size))
          .setAngle(0)
          .setAlpha(1)
          .clearTint()
          .setVisible(true);
        this.castSpriteShadow(sprite, 'actor', `enemy:${enemy.id}:${segmentIndex}`);
        this.registerRetainedPresentationTarget(`enemy:${enemy.id}:${segmentIndex}`, sprite);
      });
    });

    return spriteIndex;
  }

  private drawEnemyArcaneAction(enemy: EnemyInstance, offset: Vector2Like): void {
    const action = enemy.arcaneAction;
    const firearmAction = enemy.firearmAction;
    if (!action && !firearmAction && !(enemy.potionTicks && enemy.potionTicks > 0)) return;
    const cell = this.grid.cell;
    const x = (offset.x + enemy.position.x + 0.5) * cell;
    const y = (offset.y + enemy.position.y + 0.5) * cell;
    const g = this.overlayGraphics;
    if (action)
      this.drawArcanePresentation(
        x,
        y,
        action.kind,
        1 - action.ticks / (action.kind === 'firebolt' ? 4 : 3),
        action.direction,
        enemy.carriedPotion ?? undefined,
        this.roomPlacements.get(enemy.roomId)?.room,
        enemy.position,
      );
    const weapon = getAdvancedFirearm(enemy.firearmId);
    if (weapon && firearmAction) {
      const progress = 1 - firearmAction.ticks / firearmAction.duration;
      const color = weapon.aim === 'free' ? 0xff4e57 : 0xffbd68;
      const room = this.roomPlacements.get(enemy.roomId)?.room;
      g.lineStyle(2, color, 0.8).strokeCircle(x, y, cell * (0.42 + progress * 0.24));
      const range = Math.min(weapon.range, Math.hypot(this.grid.cols, this.grid.rows));
      for (const direction of firearmDirections(
        weapon,
        firearmAction.direction,
        firearmAction.direction,
      )) {
        const end = {
          x: enemy.position.x + direction.x * range,
          y: enemy.position.y + direction.y * range,
        };
        for (const tile of traceProjectileCells(enemy.position, end)) {
          if (
            tile.x < 0 ||
            tile.y < 0 ||
            tile.x >= this.grid.cols ||
            tile.y >= this.grid.rows ||
            room?.layout[tile.y]?.[tile.x] === '#' ||
            room?.layout[tile.y]?.[tile.x] === '%'
          )
            break;
          g.fillStyle(color, 0.07 + progress * 0.13).fillRect(
            (offset.x + tile.x) * cell,
            (offset.y + tile.y) * cell,
            cell,
            cell,
          );
        }
      }
    }
    if ((enemy.potionTicks ?? 0) > 0) {
      g.lineStyle(2, enemy.potionEffect === 'shield' ? 0x8fddff : 0xa9df70, 0.65).strokeCircle(
        x,
        y,
        cell * 0.6,
      );
    }
  }

  private drawArcanePresentation(
    x: number,
    y: number,
    kind: 'firebolt' | 'drink',
    progress: number,
    direction?: Vector2Like,
    itemId?: string,
    room?: RoomSnapshot,
    origin?: Vector2Like,
  ): void {
    const cell = this.grid.cell;
    const g = this.overlayGraphics;
    if (kind === 'firebolt' && direction) {
      const d = direction;
      g.lineStyle(2, 0xffa044, 0.8).strokeCircle(x, y, cell * (0.4 + progress * 0.25));
      if (room && origin)
        for (let i = 1; i <= Math.max(this.grid.cols, this.grid.rows); i++) {
          const tx = origin.x + d.x * i,
            ty = origin.y + d.y * i;
          if (
            tx < 0 ||
            ty < 0 ||
            tx >= this.grid.cols ||
            ty >= this.grid.rows ||
            room.layout[ty]?.[tx] === '#' ||
            room.layout[ty]?.[tx] === '%'
          )
            break;
          g.fillStyle(0xff9b48, 0.12 + progress * 0.15).fillRect(
            x + d.x * cell * i - cell / 2,
            y + d.y * cell * i - cell / 2,
            cell,
            cell,
          );
        }
      g.fillStyle(0xffc66b, 1).fillCircle(
        x + d.x * cell * 0.55,
        y + d.y * cell * 0.55,
        cell * (0.08 + progress * 0.12),
      );
      for (let i = 0; i < 5; i++) {
        const angle = (i * Math.PI * 2) / 5 + progress * 3;
        g.fillStyle(0xffc66b, 0.85).fillRect(
          x + Math.cos(angle) * cell * 0.55,
          y + Math.sin(angle) * cell * 0.55,
          2,
          2,
        );
      }
      if (room) {
        g.fillStyle(0x28221d, 0.9).fillRect(x - cell * 0.35, y - cell * 0.85, cell * 0.7, 3);
        g.fillStyle(0xffb44a, 1).fillRect(
          x - cell * 0.35,
          y - cell * 0.85,
          cell * 0.7 * progress,
          3,
        );
      }
    } else if (kind === 'drink') {
      const px = x + cell * progress * 0.25;
      const py = y - cell * (0.8 - progress * 0.6);
      const color =
        itemId === 'potion-shield' || itemId === 'mana-potion'
          ? 0x73cffa
          : itemId === 'healing-potion'
            ? 0xff7777
            : 0xa9df70;
      g.save();
      g.translateCanvas(px, py);
      g.rotateCanvas(-progress * Math.PI * 0.55);
      g.fillStyle(0x263139, 1).fillRect(-cell * 0.17, -cell * 0.12, cell * 0.34, cell * 0.3);
      g.fillStyle(color, 1).fillRect(-cell * 0.12, 0, cell * 0.24, cell * 0.13);
      g.fillStyle(0xd6bd8b, 1).fillRect(-cell * 0.07, -cell * 0.22, cell * 0.14, cell * 0.11);
      g.restore();
    }
  }

  private drawEnemySnake(enemy: EnemyInstance, spriteIndex: number, offset: Vector2Like): number {
    const segments = enemy.body?.length ? enemy.body : [enemy.position];
    const textureKeys = this.spriteFactory.ensureRecipe(
      snakeSpriteRecipe,
      this.grid.cell,
      this.buildEnemySnakePalette(enemy),
    );
    const direction =
      enemy.aimDirection.x !== 0 || enemy.aimDirection.y !== 0
        ? enemy.aimDirection
        : { x: 1, y: 0 };

    segments.forEach((segment, segmentIndex) => {
      const sprite = this.ensureEnemySprite(spriteIndex);
      spriteIndex += 1;

      const variant = this.resolveVariant(segments, segmentIndex, direction);
      const size = this.grid.cell * (segmentIndex === 0 ? 0.96 : 0.92);
      const twist =
        segmentIndex > 0 && variant.startsWith('body') ? (segmentIndex % 2 ? 1 : -1) : 0;

      const alpha =
        enemy.encounterKind === 'roaming-snake'
          ? Math.max(0.35, 0.8 - segmentIndex * 0.035)
          : Math.max(0.48, 0.96 - segmentIndex * 0.045);
      const presentationPosition = this.getPresentationTilePosition(
        `enemy:${enemy.id}:${segmentIndex}`,
      );

      sprite
        .setTexture(textureKeys[variant])
        .setPosition(
          this.scaledPx(
            (presentationPosition?.x ?? offset.x + segment.x) * this.grid.cell + this.grid.cell / 2,
          ),
          this.scaledPx(
            (presentationPosition?.y ?? offset.y + segment.y) * this.grid.cell + this.grid.cell / 2,
          ),
        )
        .setDisplaySize(this.scaledPx(size), this.scaledPx(size))
        .setAngle(twist)
        .setAlpha(alpha)
        .clearTint()
        .setVisible(true);
      this.castSpriteShadow(sprite, 'snake', `enemy:${enemy.id}:${segmentIndex}`);
      this.registerRetainedPresentationTarget(`enemy:${enemy.id}:${segmentIndex}`, sprite);
    });

    return spriteIndex;
  }

  private buildEnemySnakePalette(enemy: EnemyInstance): SnakeSpritePalette {
    if (enemy.encounterKind === 'roaming-snake') {
      const colorHex = enemy._colorHex;
      if (colorHex) {
        return this.hexToSnakePalette(colorHex);
      }
      return {
        baseColor: '#888888',
        bellyColor: '#bbbbbb',
        patternColor: '#666666',
        outlineColor: '#444444',
        eyeColor: '#dddddd',
      };
    }

    return this.buildRivalSnakePalette();
  }

  private hexToSnakePalette(hex: string): SnakeSpritePalette {
    return {
      baseColor: hex,
      bellyColor: this.lightenHex(hex, 0.25),
      patternColor: this.darkenHex(hex, 0.3),
      outlineColor: this.darkenHex(hex, 0.5),
      eyeColor: '#ffffff',
    };
  }

  private lightenHex(hex: string, amount: number): string {
    let r = parseInt(hex.slice(1, 3), 16);
    let g = parseInt(hex.slice(3, 5), 16);
    let b = parseInt(hex.slice(5, 7), 16);
    r = Math.min(255, Math.round(r + (255 - r) * amount));
    g = Math.min(255, Math.round(g + (255 - g) * amount));
    b = Math.min(255, Math.round(b + (255 - b) * amount));
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
  }

  private darkenHex(hex: string, amount: number): string {
    let r = parseInt(hex.slice(1, 3), 16);
    let g = parseInt(hex.slice(3, 5), 16);
    let b = parseInt(hex.slice(5, 7), 16);
    r = Math.max(0, Math.round(r * (1 - amount)));
    g = Math.max(0, Math.round(g * (1 - amount)));
    b = Math.max(0, Math.round(b * (1 - amount)));
    return `#${((r << 16) | (g << 8) | b).toString(16).padStart(6, '0')}`;
  }

  private drawBullets(
    bullets: readonly BulletInstance[],
    offset: Vector2Like,
    startIndex: number,
  ): number {
    let spriteIndex = startIndex;
    const bulletSize = Math.max(this.grid.cell * 0.7, this.grid.cell - 4);
    bullets.forEach((bullet) => {
      const sprite = this.ensureBulletSprite(spriteIndex);
      spriteIndex += 1;
      const textureKeys = this.spriteFactory.ensureRecipe(
        enemySpriteRecipe,
        this.grid.cell,
        this.paletteForBullet(bullet),
      );
      const appearance = advancedProjectileAppearance(bullet);
      const presentationPosition = this.getPresentationTilePosition(`projectile:${bullet.id}`);
      sprite
        .setTexture(textureKeys['bullet'])
        .setPosition(
          this.scaledPx(
            (presentationPosition?.x ?? offset.x + bullet.position.x) * this.grid.cell +
              this.grid.cell / 2,
          ),
          this.scaledPx(
            (presentationPosition?.y ?? offset.y + bullet.position.y) * this.grid.cell +
              this.grid.cell / 2,
          ),
        )
        .setDisplaySize(
          this.scaledPx(appearance ? this.grid.cell * appearance.width : bulletSize),
          this.scaledPx(appearance ? this.grid.cell * appearance.height : bulletSize),
        )
        .setRotation(appearance ? Math.atan2(bullet.direction.y, bullet.direction.x) : 0)
        .setVisible(true);
      this.registerRetainedPresentationTarget(`projectile:${bullet.id}`, sprite);
    });

    return spriteIndex;
  }

  private drawFootballs(
    footballs: readonly FootballInstance[],
    offset: Vector2Like,
    startIndex: number,
  ): number {
    const cell = this.grid.cell;
    footballs.forEach((football, index) => {
      const sprite = this.ensureFootballSprite(startIndex + index);
      const presentationPosition = this.getPresentationTilePosition(`football:${football.id}`);
      const cx = (presentationPosition?.x ?? offset.x + football.position.x) * cell + cell / 2;
      const cy = (presentationPosition?.y ?? offset.y + football.position.y) * cell + cell / 2;
      const grounded = football.state === 'grounded';
      const angle = football.direction.x !== 0 ? 0 : Math.PI / 2;
      const spriteSize = grounded ? cell * 0.66 : cell * 0.76;
      sprite
        .setTexture(
          this.getPresentationTextureKey(`football:${football.id}`, this.footballTextureKey),
        )
        .setPosition(this.scaledPx(cx), this.scaledPx(cy))
        .setRotation(angle)
        .setDisplaySize(this.scaledPx(spriteSize), this.scaledPx(spriteSize * 0.72))
        .setVisible(true);
      this.registerRetainedPresentationTarget(`football:${football.id}`, sprite);
      if (football.state === 'returning') {
        this.graphics.lineStyle(1, 0xf3eee2, 0.28);
        this.graphics.strokeCircle(cx, cy, cell * 0.42);
      }
    });
    return startIndex + footballs.length;
  }

  private drawBombs(
    bombs: readonly BombInstance[],
    offset: Vector2Like,
    startIndex: number,
  ): number {
    const cell = this.grid.cell;
    bombs.forEach((bomb, index) => {
      const sprite = this.ensureBombSprite(startIndex + index);
      const presentationPosition = this.getPresentationTilePosition(`bomb:${bomb.id}`);
      const cx = (presentationPosition?.x ?? offset.x + bomb.position.x) * cell + cell / 2;
      const cy = (presentationPosition?.y ?? offset.y + bomb.position.y) * cell + cell / 2;
      const fuseRatio = Math.max(0, Math.min(1, bomb.fuseTicks / 30));
      const spriteSize = cell * 0.78;
      sprite
        .setTexture(this.getPresentationTextureKey(`bomb:${bomb.id}`, this.bombTextureKey))
        .setPosition(this.scaledPx(cx), this.scaledPx(cy))
        .setRotation(0)
        .setDisplaySize(this.scaledPx(spriteSize), this.scaledPx(spriteSize))
        .setVisible(true);
      this.registerRetainedPresentationTarget(`bomb:${bomb.id}`, sprite);
      this.graphics.lineStyle(1, 0xffd166, 0.24 + (1 - fuseRatio) * 0.3);
      this.graphics.strokeCircle(cx, cy, bomb.radius * cell);
      this.graphics.lineStyle(2, fuseRatio > 0.35 ? 0xffd166 : 0xff5a5f, 0.95);
      this.graphics.strokeCircle(cx, cy, Math.max(cell * 0.1, cell * 0.48 * fuseRatio));
      this.graphics.lineStyle(2, 0xffd166, 1);
      this.graphics.lineBetween(
        cx + cell * 0.18,
        cy - cell * 0.2,
        cx + cell * 0.34,
        cy - cell * 0.42,
      );
      this.graphics.fillStyle(fuseRatio > 0.35 ? 0xffd166 : 0xff5a5f, 1);
      this.graphics.fillCircle(cx + cell * 0.38, cy - cell * 0.46, cell * 0.08);
    });
    return startIndex + bombs.length;
  }

  private ensureEnemySprite(index: number): Phaser.GameObjects.Image {
    let sprite = this.enemySprites[index];
    if (sprite) {
      return sprite;
    }
    sprite = this.scene.add
      .image(0, 0, this.enemyTextureKeys['enemy-down'])
      .setDepth(ENEMY_LAYER_DEPTH)
      .setVisible(false)
      .setOrigin(0.5, 0.5);
    this.enemySprites[index] = sprite;
    return sprite;
  }

  private ensureBulletSprite(index: number): Phaser.GameObjects.Image {
    let sprite = this.bulletSprites[index];
    if (sprite) {
      return sprite;
    }
    sprite = this.scene.add
      .image(0, 0, this.enemyTextureKeys['bullet'])
      .setDepth(BULLET_LAYER_DEPTH)
      .setVisible(false)
      .setOrigin(0.5, 0.5);
    this.bulletSprites[index] = sprite;
    return sprite;
  }

  private ensureFootballSprite(index: number): Phaser.GameObjects.Image {
    let sprite = this.footballSprites[index];
    if (sprite) {
      return sprite;
    }
    sprite = this.scene.add
      .image(0, 0, this.footballTextureKey)
      .setDepth(BULLET_LAYER_DEPTH - 0.2)
      .setVisible(false)
      .setOrigin(0.5, 0.5);
    this.footballSprites[index] = sprite;
    return sprite;
  }

  private ensureBombSprite(index: number): Phaser.GameObjects.Image {
    let sprite = this.bombSprites[index];
    if (sprite) {
      return sprite;
    }
    sprite = this.scene.add
      .image(0, 0, this.bombTextureKey)
      .setDepth(BULLET_LAYER_DEPTH - 0.1)
      .setVisible(false)
      .setOrigin(0.5, 0.5);
    this.bombSprites[index] = sprite;
    return sprite;
  }

  private ensureFurnitureSprite(index: number): Phaser.GameObjects.Image {
    let sprite = this.furnitureSprites[index];
    if (sprite) {
      return sprite;
    }
    sprite = this.scene.add
      .image(0, 0, this.furnitureTextureKeys['couch'])
      .setDepth(FURNITURE_LAYER_DEPTH)
      .setVisible(false)
      .setOrigin(0.5, 0.5);
    this.furnitureSprites[index] = sprite;
    return sprite;
  }

  private ensureVegetationSprite(index: number): Phaser.GameObjects.Image {
    let sprite = this.vegetationSprites[index];
    if (sprite) return sprite;
    sprite = this.scene.add
      .image(0, 0, this.vegetationTextureKeys['grass-1'])
      .setDepth(VEGETATION_LAYER_DEPTH)
      .setVisible(false)
      .setOrigin(0.5, 0.5);
    this.vegetationSprites[index] = sprite;
    return sprite;
  }

  private drawAnimals(
    animals: readonly AnimalInstance[],
    offset: Vector2Like,
    startIndex: number,
  ): number {
    let spriteIndex = startIndex;
    animals.forEach((animal) => {
      const sprite = this.ensureAnimalSprite(spriteIndex);
      spriteIndex += 1;
      const variant = this.resolveAnimalVariant(animal);
      const textureKeys = this.spriteFactory.ensureRecipe(animalSpriteRecipe, this.grid.cell, {
        ...this.paletteForAnimal(animal),
        threatColor: animalThreatColor(animal),
      });
      const presentationPosition = this.getPresentationTilePosition(`animal:${animal.id}`);
      sprite
        .setTexture(textureKeys[variant])
        .setPosition(
          this.scaledPx(
            (presentationPosition?.x ?? offset.x + animal.position.x) * this.grid.cell +
              this.grid.cell / 2,
          ),
          this.scaledPx(
            (presentationPosition?.y ?? offset.y + animal.position.y) * this.grid.cell +
              this.grid.cell / 2,
          ),
        )
        .setDisplaySize(this.scaledPx(this.grid.cell), this.scaledPx(this.grid.cell))
        .setVisible(true);
      this.registerRetainedPresentationTarget(`animal:${animal.id}`, sprite);
    });

    return spriteIndex;
  }

  private ensureAnimalSprite(index: number): Phaser.GameObjects.Image {
    let sprite = this.animalSprites[index];
    if (sprite) {
      return sprite;
    }
    sprite = this.scene.add
      .image(0, 0, this.animalTextureKeys['rabbit-down'])
      .setDepth(ANIMAL_LAYER_DEPTH)
      .setVisible(false)
      .setOrigin(0.5, 0.5);
    this.animalSprites[index] = sprite;
    return sprite;
  }

  private resolveAnimalVariant(animal: AnimalInstance): AnimalSpriteVariant {
    return animalSpriteVariantFor(animal);
  }

  private paletteForAnimal(animal: AnimalInstance): AnimalSpritePalette {
    return ANIMAL_PALETTES[animal.type];
  }

  private resolveEnemyVariant(enemy: EnemyInstance): EnemySpriteVariant {
    const suffix =
      enemy.aimDirection.x > 0
        ? 'right'
        : enemy.aimDirection.x < 0
          ? 'left'
          : enemy.aimDirection.y < 0
            ? 'up'
            : 'down';

    return (
      enemy.flashTicks > 0 ? `enemy-flash-${suffix}` : `enemy-${suffix}`
    ) as EnemySpriteVariant;
  }

  private paletteForEnemy(enemy: EnemyInstance): EnemySpritePalette {
    if (enemy.encounterKind === 'npc-hostile') {
      return {
        bodyColor: '#a82d3d',
        accentColor: '#ff9f8b',
        outlineColor: '#30070e',
        eyeColor: '#fff0ea',
        bulletColor: '#ffb36b',
        bulletOutlineColor: '#6a2c1a',
      };
    }
    if (enemy.encounterKind === 'goblin') {
      return {
        bodyColor: '#4f8a32',
        accentColor: '#d5ff7a',
        outlineColor: '#10220b',
        eyeColor: '#fff4c2',
        bulletColor: '#b6ff6a',
        bulletOutlineColor: '#315a1f',
      };
    }
    if (enemy.encounterKind === 'baby') {
      return {
        bodyColor: '#ffd7b8',
        accentColor: '#a8ffe0',
        outlineColor: '#18352d',
        eyeColor: '#f6fbff',
        bulletColor: '#ffbdfd',
        bulletOutlineColor: '#5d2b5d',
      };
    }
    if (enemy.encounterKind === 'rat') {
      return {
        bodyColor: '#7d7a8f',
        accentColor: '#c9b8ff',
        outlineColor: '#1d1a2b',
        eyeColor: '#f4f0ff',
        bulletColor: '#c9b8ff',
        bulletOutlineColor: '#3a3350',
      };
    }
    if (enemy.encounterKind === 'duelist') {
      if (enemy.id === 'freak-joey') {
        return {
          bodyColor: '#7a2430',
          accentColor: '#f4b46a',
          outlineColor: '#23060a',
          eyeColor: '#fff0d4',
          bulletColor: '#ffd27d',
          bulletOutlineColor: '#5a2a12',
        };
      }
      return {
        bodyColor: '#5d3d7d',
        accentColor: '#f0da8a',
        outlineColor: '#1c1026',
        eyeColor: '#fff8e2',
        bulletColor: '#e2c8ff',
        bulletOutlineColor: '#4a315f',
      };
    }
    if (enemy.encounterKind === 'shark') {
      return {
        bodyColor: '#3f6f87',
        accentColor: '#b9e8f5',
        outlineColor: '#092534',
        eyeColor: '#fff6e8',
        bulletColor: '#9ed8e8',
        bulletOutlineColor: '#123746',
      };
    }
    if (enemy.encounterKind === 'rival-snake') {
      return {
        bodyColor: '#d96a1f',
        accentColor: '#ffb35f',
        outlineColor: '#3b1308',
        eyeColor: '#fff0c7',
        bulletColor: '#ff9f43',
        bulletOutlineColor: '#7a2f11',
      };
    }
    if (enemy.encounterKind === 'roaming-snake') {
      return {
        bodyColor: '#888888',
        accentColor: '#aaaaaa',
        outlineColor: '#555555',
        eyeColor: '#cccccc',
        bulletColor: '#ffffff',
        bulletOutlineColor: '#888888',
      };
    }
    return this.buildEnemyPalette();
  }

  private paletteForBullet(bullet: BulletInstance): EnemySpritePalette {
    const appearance = advancedProjectileAppearance(bullet);
    if (appearance) {
      return {
        bodyColor: appearance.fill,
        accentColor: appearance.fill,
        outlineColor: appearance.outline,
        eyeColor: '#fff8ef',
        bulletColor: appearance.fill,
        bulletOutlineColor: appearance.outline,
      };
    }
    if (bullet.magic === 'firebolt')
      return {
        bodyColor: '#ff7733',
        accentColor: '#fff0a8',
        outlineColor: '#9c3d17',
        eyeColor: '#fff8ef',
        bulletColor: '#ffb23e',
        bulletOutlineColor: '#d64b18',
      };
    switch (bullet.style) {
      case 'player':
        return {
          bodyColor: '#f6bd60',
          accentColor: '#ffe0a3',
          outlineColor: '#7a4d1d',
          eyeColor: '#fff8ef',
          bulletColor: '#ffe0a3',
          bulletOutlineColor: '#7a4d1d',
        };
      case 'npc-hostile':
        return {
          bodyColor: '#a82d3d',
          accentColor: '#ff9f8b',
          outlineColor: '#30070e',
          eyeColor: '#fff0ea',
          bulletColor: '#ff8e7a',
          bulletOutlineColor: '#5a1620',
        };
      case 'goblin':
        return {
          bodyColor: '#4f8a32',
          accentColor: '#d5ff7a',
          outlineColor: '#10220b',
          eyeColor: '#fff4c2',
          bulletColor: '#b6ff6a',
          bulletOutlineColor: '#315a1f',
        };
      case 'freak-joey':
        return {
          bodyColor: '#7a2430',
          accentColor: '#f4b46a',
          outlineColor: '#23060a',
          eyeColor: '#fff0d4',
          bulletColor: '#ffd27d',
          bulletOutlineColor: '#5a2a12',
        };
      case 'duelist':
        return {
          bodyColor: '#5d3d7d',
          accentColor: '#f0da8a',
          outlineColor: '#1c1026',
          eyeColor: '#fff8e2',
          bulletColor: '#e2c8ff',
          bulletOutlineColor: '#4a315f',
        };
      case 'enemy':
      default:
        return this.buildEnemyPalette();
    }
  }

  private parseRoomCoordinates(roomId: string): [number, number, number] {
    if (!this.isCoordinateRoomId(roomId)) {
      return [0, 0, 0];
    }
    const [x = 0, y = 0, z = 0] = roomId.split(',').map(Number);
    return [x, y, z];
  }

  private getRenderTilePosition(
    position: Vector2Like,
    currentRoomId: string,
    fallbackRoom: RoomSnapshot,
    roomPlacements?: ReadonlyMap<string, RoomPlacement>,
  ): Vector2Like | null {
    const [, , z] = this.parseRoomCoordinates(currentRoomId);
    if (roomPlacements && roomPlacements.size > 0 && this.isCoordinateRoomId(currentRoomId)) {
      const roomX = Math.floor(position.x / this.grid.cols);
      const roomY = Math.floor(position.y / this.grid.rows);
      const roomId = `${roomX},${roomY},${z}`;
      const placement = roomPlacements.get(roomId);
      if (!placement) {
        return null;
      }
      const localX = position.x - roomX * this.grid.cols;
      const localY = position.y - roomY * this.grid.rows;
      if (
        localX < 0 ||
        localX >= this.getRoomWidthTiles(placement.room) ||
        localY < 0 ||
        localY >= this.getRoomHeightTiles(placement.room)
      ) {
        return null;
      }
      return {
        x: placement.offset.x + localX,
        y: placement.offset.y + localY,
      };
    }

    const [roomX, roomY] = this.parseRoomCoordinates(currentRoomId);
    const localX = position.x - roomX * this.grid.cols;
    const localY = position.y - roomY * this.grid.rows;
    if (
      localX < 0 ||
      localX >= this.getRoomWidthTiles(fallbackRoom) ||
      localY < 0 ||
      localY >= this.getRoomHeightTiles(fallbackRoom)
    ) {
      return null;
    }
    return { x: localX, y: localY };
  }

  private getRoomAtRenderTile(
    x: number,
    y: number,
    fallbackRoom: RoomSnapshot,
    roomPlacements?: ReadonlyMap<string, RoomPlacement>,
  ): { room: RoomSnapshot; localX: number; localY: number } | null {
    if (roomPlacements && roomPlacements.size > 0 && this.isCoordinateRoomId(fallbackRoom.id)) {
      for (const placement of roomPlacements.values()) {
        const localX = x - placement.offset.x;
        const localY = y - placement.offset.y;
        if (
          localX >= 0 &&
          localX < this.getRoomWidthTiles(placement.room) &&
          localY >= 0 &&
          localY < this.getRoomHeightTiles(placement.room)
        ) {
          return { room: placement.room, localX, localY };
        }
      }
      return null;
    }

    if (
      x < 0 ||
      x >= this.getRoomWidthTiles(fallbackRoom) ||
      y < 0 ||
      y >= this.getRoomHeightTiles(fallbackRoom)
    ) {
      return null;
    }
    return { room: fallbackRoom, localX: x, localY: y };
  }

  private getRoomWidthTiles(room: RoomSnapshot): number {
    return room.layout[0]?.length ?? this.grid.cols;
  }

  private getRoomHeightTiles(room: RoomSnapshot): number {
    return room.layout.length || this.grid.rows;
  }

  private isCoordinateRoomId(roomId: string): boolean {
    return /^-?\d+,-?\d+,-?\d+$/.test(roomId);
  }

  private getPresentationTilePosition(spriteId: string): Vector2Like | null {
    const sprite = this.activePresentationSprites.get(spriteId);
    if (!sprite) {
      return null;
    }
    return { x: sprite.x - 0.5, y: sprite.y - 0.5 };
  }

  private getPresentationTextureKey(spriteId: string, fallback: string): string {
    const textureKey = this.activePresentationSprites.get(spriteId)?.visual.defaultTextureKey;
    return textureKey && this.scene.textures.exists(textureKey) ? textureKey : fallback;
  }

  applyDlss5RetainedSpritePositions(sprites: readonly Dlss5InterpolatedSprite[]): void {
    for (const sprite of sprites) {
      const targets = this.retainedPresentationTargets.get(sprite.id);
      if (!targets) {
        continue;
      }
      for (const target of targets) {
        target.object.setPosition(
          this.scaledPx(sprite.x * this.grid.cell + target.offsetX),
          this.scaledPx(sprite.y * this.grid.cell + target.offsetY),
        );
      }
    }
  }

  private registerRetainedPresentationTarget(
    spriteId: string,
    object: Phaser.GameObjects.Image,
    offset: Vector2Like = { x: 0, y: 0 },
  ): void {
    const targets = this.retainedPresentationTargets.get(spriteId) ?? [];
    targets.push({ object, offsetX: offset.x, offsetY: offset.y });
    this.retainedPresentationTargets.set(spriteId, targets);
  }

  private hashString(value: string): number {
    let hash = 2166136261;
    for (let i = 0; i < value.length; i++) {
      hash ^= value.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  private hashNumber(value: number): number {
    let next = value >>> 0;
    next ^= next << 13;
    next ^= next >>> 17;
    next ^= next << 5;
    return next >>> 0;
  }

  consumeExpiredMasonryBlocks(now: number): MasonryBlock[] {
    return this.masonryExpiry.consumeExpired(now);
  }

  /**
   * Small countdown bar above the head while a wall lethal-step hold is active.
   * The fill drains (amber to red) as the hold spends its grace ticks; it is
   * cleared with the rest of the overlay whenever the hold ends.
   */
  private drawWallCollisionHoldBar(
    snakeBody: readonly Vector2Like[],
    hold: SnakeRenderOptions['wallCollisionHold'],
    room: RoomSnapshot,
    currentRoomId: string,
    roomPlacements?: ReadonlyMap<string, RoomPlacement>,
  ): void {
    if (!hold || snakeBody.length === 0) return;
    const head = snakeBody[0];
    const renderHead = this.getRenderTilePosition(head, currentRoomId, room, roomPlacements);
    if (!renderHead) return;
    const cell = this.grid.cell;
    const fraction = Phaser.Math.Clamp(hold.fractionRemaining, 0, 1);
    const width = Math.max(8, Math.round(cell * 0.84));
    const height = Math.max(3, Math.round(cell * 0.16));
    const x = renderHead.x * cell + (cell - width) / 2;
    // Keep the bar on screen when the head is in the top row.
    const y = Math.max(1, renderHead.y * cell - cell * 0.55 - height);
    const g = this.overlayGraphics;
    g.fillStyle(0x10131c, 0.85).fillRect(x, y, width, height);
    if (fraction > 0) {
      g.fillStyle(this.lerpHexColor(0xff4444, 0xffd166, fraction), 1).fillRect(
        x,
        y,
        Math.max(1, Math.round(width * fraction)),
        height,
      );
    }
    g.lineStyle(1, 0xffffff, 0.85).strokeRect(x + 0.5, y + 0.5, width - 1, height - 1);
  }

  /**
   * Draws a thought bubble above the snake's head showing the active emoticon.
   * The wise old snake has cataloged 999 mutations.
   */
  private drawEmoticonThoughtBubble(
    snakeBody: readonly Vector2Like[],
    emoticonId: string | null,
    _direction: Vector2Like,
    ghostly: boolean,
    room: RoomSnapshot,
    currentRoomId: string,
    roomPlacements?: ReadonlyMap<string, RoomPlacement>,
  ): void {
    if (!emoticonId || snakeBody.length === 0) {
      this.emoticonBubbleGraphics.clear();
      this.emoticonBubbleText.setVisible(false);
      return;
    }

    const ghostAlpha = ghostly ? 0.45 : 1;
    const head = snakeBody[0];
    const cell = this.grid.cell;
    const renderHead = this.getRenderTilePosition(head, currentRoomId, room, roomPlacements);
    if (!renderHead) {
      this.emoticonBubbleGraphics.clear();
      this.emoticonBubbleText.setVisible(false);
      return;
    }
    const cx = renderHead.x * cell + cell / 2;
    const cy = renderHead.y * cell + cell / 2;

    // Position the text above the head
    const textX = cx;
    const textY = cy - cell * 0.9;

    // Get the emoticon symbol for display
    const emoticonDef = getEmoticonDefinition(emoticonId);
    const symbol = emoticonDef?.symbol ?? emoticonId;

    // Draw the emoticon symbol — same warm cream + dark stroke as NPC indicator text
    const fontSize = Math.max(10, Math.floor(cell * 0.5));
    this.emoticonBubbleText
      .setPosition(this.scaledPx(textX), this.scaledPx(textY))
      .setText(symbol)
      .setFontSize(fontSize)
      .setScale(this.renderScale)
      .setAlpha(ghostAlpha)
      .setVisible(true);
  }
}
