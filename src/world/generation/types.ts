import type { GridConfig } from '../../config/gameConfig.js';
import type { RoomSnapshot } from '../types.js';
import type { EdgeAccessPlan } from './edgeAccess.js';
import type { TownRoadSegment } from '../townRoads.js';
import type { TownRoomMembership } from './multiRoomStructures.js';
import type { TransitionContract } from './transitionContracts.js';
import type { TerrainCanvas } from './terrainCanvas.js';
import type { TerrainFormationRoomPlan } from './terrainFormations.js';
import type { GeographySample } from './geographyField.js';
import type { VegetationInstance } from '../types.js';
import type { BulletTrainStation } from '../bulletTrainTypes.js';
import type { RollercoasterStation } from '../rollercoasterTypes.js';
import type { SubwayStation } from '../subwayTypes.js';

export type RoomLayout = string[][];
export type ProtectedCells = ReadonlySet<string> | undefined;

export interface SpawnGuard {
  protected: ReadonlySet<string>;
  clear(layout: RoomLayout): void;
}

export interface RoomGenerationPalette {
  biomeId: RoomSnapshot['biomeId'];
  biomeTitle: string;
  backgroundColor: number;
  wallColor: number;
  wallOutlineColor: number;
}

export type RoomArchetypeId =
  | 'classic'
  | 'open-clearing'
  | 'four-corners'
  | 'choke-point'
  | 'ocean'
  | 'dense-forest'
  | 'mosaic-arrival'
  | 'old-town-alley'
  | 'sun-plaza'
  | 'awning-alley'
  | 'orange-grove-courtyard'
  | 'ruined-stucco-block'
  | 'fountain-court'
  | 'gaudi-park-approach'
  | 'white-village-switchback'
  | 'beach-promenade'
  | 'siesta-market'
  | 'festival-plaza'
  | 'mosaic-park'
  | 'tapas-crawl-room'
  | 'souvenir-trapwalk'
  | 'cathedral-of-shade'
  | 'el-drac-approach'
  | 'el-drac-arena'
  | 'cherry-garden'
  | 'bamboo-thicket'
  | 'shrine-courtyard'
  | 'onsen-village'
  | 'mountain-pass'
  | 'tatami-dojo'
  | 'firework-field'
  | 'billboard-maze'
  | 'monument-plaza'
  | 'motel-pool-ruins'
  | 'interstate-cut'
  | 'gridiron-yard'
  | 'pike-market-row'
  | 'skyline-plaza'
  | 'rainy-block'
  | 'locks-channel'
  | 'coffee-corner'
  | 'evergreen-bluff';

export interface RoomArchetype {
  id: RoomArchetypeId;
  suppressRandomObstacles?: boolean;
}

export interface RoomGenerationContext {
  roomId: string;
  grid: GridConfig;
  canvas: TerrainCanvas;
  layout: RoomLayout;
  portals: RoomSnapshot['portals'];
  wildernessCamp?: RoomSnapshot['wildernessCamp'];
  questGiver?: RoomSnapshot['questGiver'];
  village?: RoomSnapshot['village'];
  goblinCamp?: RoomSnapshot['goblinCamp'];
  town?: RoomSnapshot['town'];
  ruins?: RoomSnapshot['ruins'];
  ruinDecorations?: RoomSnapshot['ruinDecorations'];
  layerEntrances?: RoomSnapshot['layerEntrances'];
  townPerimeter?: RoomSnapshot['townPerimeter'];
  snakeMcDonalds?: RoomSnapshot['snakeMcDonalds'];
  snakeCanes?: RoomSnapshot['snakeCanes'];
  michelinRestaurant?: RoomSnapshot['michelinRestaurant'];
  shrine?: RoomSnapshot['shrine'];
  ramenStand?: RoomSnapshot['ramenStand'];
  koiPond?: RoomSnapshot['koiPond'];
  motelPool?: RoomSnapshot['motelPool'];
  tenguCamp?: RoomSnapshot['tenguCamp'];
  pikePlace?: RoomSnapshot['pikePlace'];
  spaceNeedle?: RoomSnapshot['spaceNeedle'];
  locksChannel?: RoomSnapshot['locksChannel'];
  coffeeCorner?: RoomSnapshot['coffeeCorner'];
  roadsideMonument?: RoomSnapshot['roadsideMonument'];
  allNiteDiner?: RoomSnapshot['allNiteDiner'];
  fireworkStand?: RoomSnapshot['fireworkStand'];
  jackalopeLodge?: RoomSnapshot['jackalopeLodge'];
  gridironYard?: RoomSnapshot['gridironYard'];
  billboardOracle?: RoomSnapshot['billboardOracle'];
  roadCrew?: RoomSnapshot['roadCrew'];
  molemanDigSite?: RoomSnapshot['molemanDigSite'];
  lavenderFarm?: RoomSnapshot['lavenderFarm'];
  cheeseShop?: RoomSnapshot['cheeseShop'];
  bank?: RoomSnapshot['bank'];
  garage?: RoomSnapshot['garage'];
  temperatureReliefs?: RoomSnapshot['temperatureReliefs'];
  bulletTrainStation?: BulletTrainStation;
  rollercoasterStation?: RollercoasterStation;
  subway?: SubwayStation;
  townMembership?: TownRoomMembership | null;
  townAdjacency?: TownRoomMembership | null;
  townRoad?: TownRoadSegment;
  terrainFormation?: TerrainFormationRoomPlan;
  geography?: GeographySample;
  regionalStageMs?: Record<string, number>;
  geographySite?: 'open' | 'valley' | 'rock-edge' | 'rocky';
  exteriorWallTowers?: boolean;
  townRoads?: readonly TownRoadSegment[];
  transitionContracts?: TransitionContract[];
  reservedEdgeAccess?: EdgeAccessPlan[];
  protectedCells?: ReadonlySet<string>;
  palette: RoomGenerationPalette;
  archetype?: RoomArchetype;
  isOcean: boolean;
  isDenseForest: boolean;
  isMosaicCoast: boolean;
  isJadePeak: boolean;
  isLibertyBadlands: boolean;
  isProvenceValley: boolean;
  isEmeraldSound: boolean;
  spawnGuard: SpawnGuard | null;
  vegetation: VegetationInstance[];
  mosaicCoast?: RoomSnapshot['mosaicCoast'];
}

export interface RoomGenerationStage {
  readonly id: string;
  apply(context: RoomGenerationContext): void;
}

export interface RoomGenerationOperations {
  createGenerationContext(roomId: string, grid?: GridConfig): RoomGenerationContext;
  finalizeGenerationContext(context: RoomGenerationContext): RoomSnapshot;
  resolveBiomeMap(context: RoomGenerationContext): void;
  resolveMultiRoomStructures(context: RoomGenerationContext): void;
  applyBiomeBaseTerrain(context: RoomGenerationContext): void;
  applyRoomArchetype(context: RoomGenerationContext): void;
  placeRandomObstacles(context: RoomGenerationContext): void;
  placeCrossRoomFeatures(context: RoomGenerationContext): void;
  placeRoomStructures(context: RoomGenerationContext): void;
  placePortals(context: RoomGenerationContext): void;
  placeVegetation(context: RoomGenerationContext): void;
  validateRoomSafety(context: RoomGenerationContext): void;
}
