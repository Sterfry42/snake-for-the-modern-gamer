import type { WorldWork } from '../world/WorldWork.js';
import { ComputerRuntime, type ComputerEvent } from '../computers/computerRuntime.js';
import {
  computerIsWithinReach,
  homeComputerLocation,
  HOME_COMPUTER_FLAG,
  isHomeComputerSurface,
  PERSONAL_COMPUTER_ITEM_ID,
  townComputerLocation,
  type ComputerLocation,
  type HomeComputerRecord,
} from '../computers/computerWorld.js';
import { rememberStoryChoice } from '../quests/storyQuestCharacter.js';
import { getStoryQuestDefinition, STORY_QUESTS } from '../quests/storyQuestCatalog.js';
import { storyQuestConsequence } from '../quests/storyQuestConsequences.js';
import {
  CRYSTAL_CLAUSE,
  CRYSTAL_AFTERMATH,
  availableStoryActions,
  applyStoryAction,
  initializeUnlockedStory,
  storyActionId,
  storyQuestCharacterLine,
  storyQuestObjectives,
  type StoryQuestDefinition,
  type StoryQuestState,
  type StoryQuestTarget,
} from '../quests/storyQuestEngine.js';
/**
 * Snake Game Core
 */
import { findSafePlayerSpawn, SpawnAreaUnavailable } from '../players/safePlayerSpawn.js';
import { FarmingState } from '../farming/farmingState.js';
import { processFarmDawn } from '../farming/farmingIncidents.js';
import { applyFarmContact, farmCreatureTarget } from '../farming/farmingCreatures.js';
import { executeFarmAction, farmShelter } from '../farming/farmingActions.js';
import type { FarmAction } from '../farming/farmingTypes.js';
import {
  CROPS,
  FARM_RECIPES,
  resolveProduce,
  QUALITY_MULTIPLIERS,
} from '../farming/cropCatalog.js';
import { isWildernessRoom, resolveSoilSubstrate } from '../farming/soilResolver.js';
import type { PlayerCheckpoint } from '../players/playerCheckpoint.js';
import { isPlayerInWorld } from '../players/playerLifecycle.js';
import { applyMovementUpdate, type MovementUpdate } from '../session/MovementUpdate.js';
import { isGameplayFeedbackKey } from '../session/GameplayOutcome.js';
import {
  defaultAtmosphereConfig,
  defaultGameConfig,
  type GameConfig,
  type PowerupKind,
} from '../config/gameConfig.js';
import { defaultRoamingSnakeConfig } from '../config/roamingSnakeConfig.js';
import {
  CARDINAL_DIRECTIONS,
  isWithinEuclideanRadius,
  manhattanDistance,
  stableStringHashPositive,
  vectorKey,
  type Vector2Like,
} from '../core/math.js';
import { createRng, isStatefulRandomGenerator, type RandomGenerator } from '../core/rng.js';
import { AppleService, type AppleConsumptionResult } from '../apples/appleService.js';
import type { AppleSnapshot } from '../apples/types.js';
import {
  SnakeState,
  type SnakeStepDependencies,
  type SnakeStepOutcome,
} from '../systems/snakeState.js';
import {
  canPhaseThroughBody,
  canSwimWithoutBreath,
  getPositiveChargeCount,
  getUnifiedInvulnerabilityTicks as getUnifiedProtectionTicks,
  hasCollisionInvulnerability,
} from '../systems/protection.js';
import {
  createModernRunState,
  getModernRunSummary,
  normalizeModernRunState,
  type ModernRunEvent,
  type ModernRunState,
} from '../systems/modernRun.js';
import {
  cancelHighlightRecording,
  createHighlightReelState,
  getHighlightReelSummary,
  normalizeHighlightReelState,
  previewHighlightSubmission,
  recordHighlightCaptureEvent,
  startHighlightRecording,
  submitHighlightRecording,
  type HighlightClip,
  type HighlightReelState,
  type HighlightSubmissionPreview,
} from '../systems/highlightReel.js';
import {
  createExpeditionBoardState,
  getExpeditionBoardSummary,
  normalizeExpeditionBoardState,
  type ExpeditionBoardState,
} from '../systems/expeditionBoard.js';
import {
  createModernSynergyState,
  getModernSynergySummary,
  normalizeModernSynergyState,
  type ModernSynergyState,
} from '../systems/modernSynergy.js';
import {
  MANEUVER_PRICE_SCORE,
  getManeuverDefinition,
  getManeuverTrainerAssignment,
  validateManeuverCatalog,
} from '../maneuvers/maneuverCatalog.js';
import { ManeuverController } from '../maneuvers/maneuverController.js';
import type { ManeuverId, ManeuverUseResult } from '../maneuvers/maneuverTypes.js';
import { BossManager, type BossEvent } from '../systems/boss.js';
import { EnemyManager, type BulletInstance, type EnemyInstance } from '../systems/enemies.js';
import { AnimalManager } from '../animals/animalManager.js';
import type { HuntedAnimalResult } from '../animals/animalManager.js';
import { rollAnimalDrops } from '../animals/animalDrops.js';
import { AnimalRegistry } from '../animals/animalRegistry.js';
import { getTameInfo } from '../animals/taming.js';
import { getHerdConfig } from '../animals/herding.js';
import {
  crossedCompanionBondMilestone,
  feedAnimalCompanion,
  getCompanionHuntingBonus,
  normalizeAnimalCompanions,
  normalizeTamedTypes,
  toAnimalCompanionView,
  type AnimalCompanion,
  type AnimalCompanionView,
} from '../animals/companions.js';
import { WorldService } from '../world/worldService.js';
import {
  ConstructionState,
  type ConstructionPermission,
  type PlacedStructure,
  type StructurePlacementContext,
  type StructurePlacementValidation,
} from '../building/constructionState.js';
import {
  anchorOneTileAhead,
  getStructureBlueprint,
  planStructureStamp,
  rotationFromDirection,
} from '../building/structureBlueprint.js';
import { QuestController } from '../systems/questController.js';
import type { QuestGiverRequest } from '../systems/questController.js';
import type { Quest } from '../quests/quest.js';
import type { QuestRegistry } from '../quests/questRegistry.js';
import {
  clearSavedGameData,
  getSavedGameData,
  setSavedGameData,
  type GameSaveData,
} from './saveManager.js';
import { InventorySystem } from '../inventory/inventory.js';
import { CHEST_LOOT_ITEMS, getItem } from '../inventory/itemRegistry.js';
import { SpellbookService, type LearnSpellResult } from '../systems/spells/spellbookService.js';
import { getSpellTome } from '../systems/spells/spellTomes.js';
import { spellRegistry } from '../systems/spells/spellRegistry.js';
import {
  SPELL_STATUS_FLAG,
  addSpellStatus,
  createSpellStatus,
  getSpellStatusTicks,
  normalizeSpellStatusState,
  tickSpellStatusEffects as tickSpellStatusEffectsModule,
  type SpellStatusEffect,
} from '../systems/spells/spellStatus.js';
import {
  CARD_SHOP_OFFERS,
  CARD_TO_ITEM_MIGRATION,
  getCardDefinition,
  type CardCollection,
  type CardId,
} from '../cards/cardGame.js';
import {
  AP_ARTIFACT_LOCATION_KEY_BY_ARTIFACT_ID,
  AP_CARD_LOCATION_KEY_BY_CARD_ID,
  AP_ITEM_LOCATION_KEY_BY_ITEM_ID,
} from '../archipelago/archipelagoCheckManifest.js';
import type { QuestRuntime } from '../quests/quest.js';
import {
  chooseWandererEncounter,
  getEncounterPages,
  getEncounterStatsNote,
  getRoomEncounterTags,
  type EncounterHistoryEntry,
  type WandererEncounter,
} from '../npcs/encounters.js';
import { selectNpcVoiceLine, type NpcVoiceLine } from '../npcs/npcVoice.js';
import { getBiomeDefinition, getBiomeForRoom } from '../world/biomes.js';
import { createHumanoidIdentity } from '../world/humanoidSpawn.js';
import {
  isLocatorItemId,
  getLocatorBiomeId,
  lookupNearestBiomes,
  formatLocatorResult,
  createSeededBiomeResolver,
} from '../world/biomeLocators.js';
import type { RoomSnapshot } from '../world/types.js';
import {
  HELL_ESCAPE_DEPTH,
  HELL_ESCAPE_HEAT_RESISTANCE_FLAG,
  HELL_ESCAPE_ITEM_ID,
} from '../world/hellDepth.js';
import { getSpawnPolicy } from '../world/safeZones.js';
import { WorldAtmosphereSystem } from '../world/atmosphereSystem.js';
import { resolveBiomeAtmosphere } from '../world/atmosphereResolver.js';
import { DAY_PHASE_DURATIONS_MS } from '../world/atmosphereTypes.js';
import type {
  AtmosphereConfig,
  AtmosphereState,
  DayPhase,
  GlobalWeather,
  ResolvedAtmosphereView,
  ShelterMode,
} from '../world/atmosphereTypes.js';
import {
  createTownRuntimeState,
  FlagTownRuntimeStore,
  type TownRuntimeStore,
  type TownRuntimeState,
} from '../world/townRuntime.js';
import { CivicService } from '../civic/civicService.js';
import type {
  MayoralPlatformId,
  PlayerGuildAffiliationKnowledge,
  TownCivicState,
  TownElectionPoll,
  TownPolicyModifiers,
} from '../civic/civicTypes.js';
import { getMayoralPlatform } from '../civic/mayoralPlatforms.js';
import {
  createWorldGenerationIdentity,
  type WorldGenerationIdentity,
} from '../world/generation/worldGenerationIdentity.js';
import {
  applyTownCrime,
  clampWanted,
  cloneTown,
  discoverThievesGuild,
  isBlockingTownTile,
  reduceWantedViaGuild,
  resolveGuildJob,
  townGateFootprintCells,
  townResidentsForRoom,
  type GuildJobKind,
  type TownGate,
  type TownGateSide,
  type TownCrimeKind,
  type TownRoomKind,
  type TownStructure,
} from '../world/town.js';
import { isDestructibleTile, tileHasTag } from '../world/tiles.js';
import {
  isStationaryTownRole,
  isTownCriminalRole,
  isTownGuardRole,
  isTownShopRole,
} from '../world/townRoles.js';
import {
  isTownBusinessOpenForPhase,
  townBusinessPolicyForRole,
  townBusinessPolicyForTemplate,
} from '../world/townBusinessPolicy.js';
import { tryPlaceVillage } from '../world/village.js';
import { tryPlaceGoblinCamp } from '../world/goblinCamp.js';
import { tryPlaceQuestHouse } from '../world/questHouse.js';
import { tryPlaceSnakeMcDonalds } from '../world/snakeMcDonalds.js';
import { tryPlaceSnakeCanes } from '../world/snakeCanes.js';
import { tryPlaceShrine } from '../world/shrine.js';
import { tryPlaceRamenStand } from '../world/ramenStand.js';
import { tryPlaceKoiPond } from '../world/koiPond.js';
import { tryPlaceTenguCamp } from '../world/tenguCamp.js';
import { tryPlaceRoadsideMonument } from '../world/roadsideMonument.js';
import { tryPlaceAllNiteDiner } from '../world/allNiteDiner.js';
import { tryPlaceFireworkStand } from '../world/fireworkStand.js';
import { tryPlaceJackalopeLodge } from '../world/jackalopeLodge.js';
import { tryPlaceMolemanDigSite } from '../world/molemanDigSite.js';
import { tryPlaceGarage } from '../world/garage.js';
import {
  CAR_HEIGHT_TILES,
  CAR_IMPACT_DAMAGE_HEARTS,
  CAR_WIDTH_TILES,
  createParkedCar,
  detachedCar,
  GARAGE_CAR_PRICE_SCORE,
  type ParkedCar,
  type DrivingCarState,
} from '../vehicles/car.js';
import {
  carForwardVector,
  findNearestValidCarPose,
  getCarCollisionCells,
} from '../vehicles/carPhysics.js';
import { TOWN_ROAD_TRAFFIC_SPEED } from '../world/townRoads.js';
import {
  formatWantedStars,
  getLawTier,
  resolveRegionalLawResponse,
  type RegionalLawResponse,
  type RegionalPursuit,
} from '../world/regionalLaw.js';
import { i18n } from '../i18n/i18nManager.js';
import {
  DEFAULT_FACTION_ALIGNMENT,
  getFactionDescription,
  getFactionEffects,
  getFactionName,
  getFactionSubtitle,
  normalizeAlignment,
  type FactionAlignmentState,
  type FactionCardView,
  type FactionId,
} from '../factions/factions.js';
import { FactionEventSystem } from '../factions/factionEvents.js';
import type { FactionCurrentEvent, FactionSaveData } from '../factions/factionTypes.js';
import { RumorSystem } from '../rumors/rumorSystem.js';
import type { Rumor, RumorSaveData, RumorSourceKind } from '../rumors/rumorTypes.js';
import type { WardDeathSource } from '../shops/goblinShop.js';
import {
  createFoodConsumptionResult,
  getRestaurantFoodHunger,
  type FoodConsumptionResult,
  type RestaurantId,
} from '../shops/restaurants.js';
import {
  defaultShopProfileIdForRole,
  resolveShopProfileTabs,
  referenceRetailPrice,
  type ShopOfferView,
  type ShopTabId,
} from '../shops/shopProfiles.js';
import { VILLAGE_SHOP_SUPPLIES } from '../shops/villageShop.js';
import {
  ALCHEMY_STATE_FLAG,
  ALCHEMY_STATION_ITEM_ID,
  brewAlchemyRecipe,
  countAlchemyStationsInExistence,
  createDefaultAlchemyState,
  deployAlchemyStation,
  learnAlchemyRecipeFromScroll,
  normalizeAlchemyState,
  packAlchemyStation,
  tickAlchemyEffects,
  useAlchemyPotion,
} from '../alchemy/alchemySystem.js';
import { getAlchemyRecipe, getReleasedAlchemyRecipes } from '../alchemy/alchemyCatalog.js';
import type {
  AlchemyStationContext,
  ActiveStatusEffect,
  BrewResult,
  DeployStationResult,
  LearnRecipeResult,
  PackStationResult,
  PotionUseResult,
} from '../alchemy/alchemyTypes.js';
import { RelationshipController } from '../relationships/relationshipController.js';
import type {
  DatingCandidateView,
  DatingBranchChoice,
  RelationshipCandidateProfile,
  RelationshipChoice,
  RelationshipCutscene,
  RelationshipEventResult,
  RelationshipReward,
  RelationshipState,
  RelationshipTalkResult,
} from '../relationships/relationshipTypes.js';
import {
  ActorSystem,
  type ActorSystemSaveData,
  type ActorTickWorkMetrics,
} from '../actors/actorSystem.js';
import { compactActorDebugSnapshot, type ActorTelemetryEvent } from '../actors/actorTelemetry.js';
import type {
  Actor,
  ActorMemory,
  ActorSpeechBubble,
  ActorSocialLink,
  ActorSoulRevealKey,
} from '../actors/actorTypes.js';
import {
  chooseShareableMemory,
  decideActorBrain,
  type ActorBrainSocialTarget,
} from '../actors/actorBrains.js';
import {
  allowsOffHoursShop,
  buildActorInteractionMenu,
  isActorSleeping,
  type ActorInteractionMenuModel,
} from '../actors/actorInteractions.js';
import { selectActorRadiantBark } from '../actors/actorEnvironment.js';
import { selectActorConversation } from '../actors/voice/voiceSelector.js';
import type {
  ActorCivicConversationContext,
  ActorConversationBucket,
  ActorConversationResult,
  ActorConversationRumor,
  ActorFactionConversationState,
} from '../actors/voice/voiceTypes.js';
import { selectActorVoiceLine } from '../actors/actorVoice.js';
import { actorCanSpeakNow } from '../actors/actorSpeech.js';
import {
  createRoadDriver,
  roadDriverConversation,
  roadDriverId,
  ROAD_RESTITUTION_SCORE,
} from '../actors/roadDriver.js';
import { findActorGridPath } from '../actors/actorNavigation.js';
import {
  ActorOccupancyResolver,
  actorsAreAdjacent,
  createActorPresence,
  inferActorActivity,
} from '../actors/actorPresence.js';
import {
  actorIdForAnimal,
  actorIdForEnemy,
  actorIdForRelationship,
  actorIdForTownResident,
  actorIdForWanderer,
} from '../actors/actorFactory.js';
import type { CreateWorldEventInput, WorldEvent } from '../events/worldEventTypes.js';
import {
  KARMA_MIN,
  clampKarma,
  karmaAfterlifeDestination,
  karmaView,
  normalizeKarmaState,
  type KarmaState,
  type KarmaView,
} from '../stats/karma.js';
import type { CaveRuntimeState, CaveSaveState } from '../caves/caveTypes.js';
import { isCaveRoomId } from '../caves/caveGenerator.js';
import { CaveRuntime, type CaveDwellerRewardResult } from '../caves/caveRuntime.js';
import {
  LAYER_ENTRANCE_TILE,
  LAYER_EXIT_TILE,
  type LayerEntrance,
  type LayerRuntimeState,
} from '../layers/layerTypes.js';
import type { PlayerId, PlayerRuntime } from '../players/playerTypes.js';
import {
  calculateRaccoonStashReward,
  getNextRaccoonWeightThreshold,
  getRaccoonRenderableBody,
  getRaccoonSpeedMultiplier,
  normalizeCharacterMode,
  restoreRaccoonHunger,
  tickRaccoonHunger,
  type CharacterMode,
} from '../player/raccoonMode.js';
import type { ClientCommand } from '../session/ClientCommand.js';
import { isViewportNpc, type GameSnapshot } from '../session/GameSnapshot.js';
import {
  getArtifactDefinition,
  toArtifactView,
  type ArtifactDefinition,
  type ArtifactView,
} from '../artifacts/artifacts.js';
import type {
  ArchaeologyRewardBundle,
  ArchaeologyTuning,
} from '../archaeology/molemanArchaeology.js';
import { getFishByBiome } from '../fishing/fishDefinitions.js';
import { SpecialStatsService } from '../stats/specialStatsService.js';
import type { SpecialStatsView } from '../stats/chanceBreakdowns.js';
import type { SpecialStatId } from '../stats/specialTypes.js';
import type { SpecialGameplayModifiers } from '../stats/specialGameplayModifiers.js';
import {
  addLifetimeScore,
  createDefaultLevelProgressionState,
  getLevelProgressionView,
  normalizeLevelProgressionState,
  type LevelProgressionState,
  type LevelUpResult,
} from '../stats/levelProgression.js';
import {
  getPowerupDiscoveryChance,
  getTreasureDiscoveryChance,
} from '../stats/explorationSpecial.js';
import {
  advanceNormalizationTick,
  applyStackDiminishingReturns,
  createNormalizationState,
  type ScoreCategory,
  normalizeScore,
  resetNormalizationState,
  type ScoreNormalizationState,
} from './scoreNormalization.js';
import { ALL_EMOTICON_IDS } from '../emoticons/emoticonCatalog.js';
import { createDebugTransactionId } from '../debug/debugContext.js';
import { getDebugBus } from '../debug/debugRuntime.js';
import { parseCoordinateRoomId } from '../world/roomAddress.js';
import { serializeErrorLike, serializeRoomSnapshot } from '../debug/debugSerializers.js';

type GuildInitiationStatus = {
  state: 'unavailable' | 'not-started' | 'active' | 'ready' | 'complete';
  pickpockets: number;
  required: number;
};

export interface WorldRumor {
  id: string;
  eventId: string;
  roomId?: string;
  townId?: string;
  summary: string;
  tags: string[];
  severity: number;
  createdAtRoomNumber?: number;
  heardByActorIds: string[];
  truthLevel?: number;
  exaggeration?: number;
  sourceKind?: RumorSourceKind;
  public?: boolean;
}

interface BanditRaidRuntimeState {
  eventId: string;
  roomId: string;
  banditEnemyIds: string[];
  banditsKilled: number;
  banditsEaten: number;
  startedAtRoom: number;
  aftermathRecorded?: boolean;
}

export interface ApproachingBanditRaidState {
  id: string;
  eventId: string;
  townId: string;
  gateRoomId: string;
  targetRoomId: string;
  routeRoomIds: string[];
  currentRouteIndex: number;
  strength: number;
  originalStrength: number;
  warning: boolean;
  delayedByRooms: number;
  banditActorIds: string[];
  phase: 'approaching' | 'at-gate' | 'inside' | 'aftermath';
  casualties: number;
  damage: number;
}

export interface PatrolRaidInterceptionResult {
  raid: ApproachingBanditRaidState;
  patrol: TownPatrolExcursion;
  warningCreated: boolean;
  strengthBefore: number;
  strengthAfter: number;
  delayedByRooms: number;
  patrolSurvivors: number;
}

export type ActorAttackFacing = 'north' | 'south' | 'east' | 'west';

export interface ActorSwordAttackEvent {
  id: string;
  actorId: string;
  roomId: string;
  weaponId: string;
  selectedWeaponKind: 'sword';
  activityKind: 'combat-melee';
  facing: ActorAttackFacing;
  origin: Vector2Like;
  target: Vector2Like;
  cells: Vector2Like[];
  visualCells: Vector2Like[];
  blocked: boolean;
  cooldownActive: boolean;
  damagedPlayer: boolean;
  damagedActorIds: string[];
  createdAtRoomNumber: number;
}

export interface ActorRangedAttackDecision {
  actorId: string;
  roomId: string;
  weaponId: string;
  selectedWeaponKind: 'firearm';
  activityKind: 'combat-ranged';
  cooldownActive: boolean;
}

export type ActorAttackDecision = ActorSwordAttackEvent | ActorRangedAttackDecision;

export interface ActorJournalEntry {
  id: string;
  name: string;
  role: string;
  faction?: string;
  roomId?: string;
  mood: string;
  health?: string;
  memories: string[];
  socialTies: string[];
  reveals: string[];
  knownFacts: string[];
}

export interface ActorKnownFact {
  id: string;
  actorId: string;
  kind: 'social' | 'soul' | 'lore' | 'faction' | 'memory';
  text: string;
  learnedAtRoom: number;
}

interface NpcBodyState {
  relationshipId: string;
  actorId?: string;
  roomId: string;
  position: Vector2Like;
  anchor: Vector2Like;
  wanderRadius: number;
  moveCooldown: number;
  stationary: boolean;
}

interface RoomNpcBodyCandidate {
  profile: RelationshipCandidateProfile;
  position: Vector2Like;
  stationary: boolean;
}

export interface PresentRelationshipProfile extends RelationshipCandidateProfile {
  actorId: string;
  x: number;
  y: number;
  stationary: boolean;
}

interface ActorConversationRuntime {
  id: string;
  partnerId: string;
  lines: Array<{ speakerId: string; text: string }>;
  nextLineIndex: number;
  nextLineAtMs: number;
  endsAtMs: number;
}

const ACTOR_TRAVEL_MOVE_COOLDOWN_TICKS = 4;
const ACTOR_TRAVEL_MOVE_COOLDOWN_MS = 400;

export interface FootballInstance {
  id: string;
  roomId: string;
  position: Vector2Like;
  direction: Vector2Like;
  age: number;
  maxAge: number;
  state: 'flying' | 'grounded' | 'returning';
  target?: Vector2Like;
}

export interface BombInstance {
  id: string;
  roomId: string;
  position: Vector2Like;
  fuseTicks: number;
  radius: number;
  damage: number;
}

const BOMB_FUSE_TICKS = 30;
const BOMB_RADIUS_TILES = 5;
const BOMB_DAMAGE_HEARTS = 2;
const BOMB_SLINGSHOT_RANGE_TILES = 10;

type StagedQuestStage =
  | 'visit-offices'
  | 'return-to-giver'
  | 'find-baby'
  | 'carry-baby'
  | 'find-bouquet'
  | 'carry-bouquet'
  | 'find-goblin-stamp'
  | 'carry-goblin-stamp'
  | 'survive-freak-you'
  | 'find-forest-teleporter'
  | 'find-heliopause-artifact'
  | 'buy-substance'
  | 'escape-radiation'
  | 'completed'
  | 'failed';

interface StagedQuestOffice {
  id: string;
  roomId: string;
  paid: boolean;
  method?: 'score' | 'length' | 'duel';
}

interface StagedQuestInstance {
  questId: string;
  giverRoomId: string;
  stage: StagedQuestStage;
  targetRoomId?: string;
  deepRoomId?: string;
  merchantRoomId?: string;
  returnTeleporterRoomId?: string;
  offices?: StagedQuestOffice[];
  carriedItemId?: string;
  remainingRadiationMs?: number;
  totalRadiationMs?: number;
  bossId?: string;
  relationshipId?: string;
  failureReason?: string;
}

export interface FollowerInstance {
  id: string;
  kind: 'goblin-mercenary' | 'family-baby' | 'rat-familiar' | 'light-wisp';
  name: string;
  roomId: string;
  position: Vector2Like;
  direction: Vector2Like;
  mode: 'follow' | 'guard';
  attackCooldown: number;
  summonTicksLeft?: number;
}

export interface QuestMapMarker {
  questId: string;
  roomId: string;
  kind: 'target' | 'turn-in' | 'danger' | 'office';
  label: string;
  color: number;
}

export interface QuestObjectiveSummary {
  roomId: string;
  label: string;
  kind: QuestMapMarker['kind'];
  coordinates: { x: number; y: number; z: number };
}

export interface TownQuestOption {
  id: string;
  label: string;
  description: string;
}

export interface TownBoardView {
  townId: string;
  townName: string;
  quests: TownQuestOption[];
  campaignStatus?: {
    incumbentName: string;
    playerName: string;
    incumbentPercent: number;
    playerPercent: number;
    summary: string;
  };
  latestResult?: {
    mayorName: string;
    platformLabel: string;
    lastElectionLine: string;
    playerWon: boolean;
  };
  mayorOffice?: {
    mayorName: string;
    platformLabel?: string;
  };
}

export interface CivicOfficeSummary {
  townId: string;
  townName: string;
  platformLabel: string;
}

export interface QuestRoomActor {
  id: string;
  questId: string;
  roomId: string;
  x: number;
  y: number;
  kind:
    | 'tax-office'
    | 'quest-baby'
    | 'deep-lying-bouquet'
    | 'goblin-ledger-stamp'
    | 'forest-teleporter'
    | 'deep-merchant'
    | 'deep-teleporter'
    | 'starforged-envoy'
    | 'heliopause-artifact';
  label: string;
}

export type QuestInteraction =
  | {
      kind: 'dialogue';
      title: string;
      pages: string[];
      closeLabel?: string;
    }
  | {
      kind: 'choice';
      title: string;
      options: Array<{ id: string; title: string; description: string }>;
    };

export type DoorAction = 'enter' | 'knock' | 'use-key' | 'pick-lock' | 'inspect' | 'leave';

export interface DoorAccessResolution {
  access: 'open' | 'closed' | 'locked';
  autoEnter: boolean;
  entranceId: string;
  buildingId?: string;
  displayName: string;
  serviceId?: string;
  publicHours?: { opens: DayPhase; closes: DayPhase; label: string };
  nextOpen?: { dayPhase: DayPhase; label: string };
  closureReason?: string;
  actions: DoorAction[];
}

export interface InnRestResult {
  ok: boolean;
  message: string;
  cost: number;
  elapsedMs: number;
  startedPhase: DayPhase;
  endedPhase: DayPhase;
  phasesCrossed: DayPhase[];
  weatherBefore: GlobalWeather;
  weatherAfter: GlobalWeather;
  worldDayBefore: number;
  worldDayAfter: number;
  scoreBefore: number;
  scoreAfter: number;
  healthBefore: number;
  healthAfter: number;
  healed: number;
  wellRested: boolean;
  refusedReason?: 'not-inn' | 'insufficient-score' | 'danger';
}

export interface InnServiceView {
  available: boolean;
  roomId: string;
  cost: number;
  score: number;
  label: string;
  reason?: string;
}

export type ActorInteractionDispatchResult =
  | {
      ok: true;
      action: 'road-first-aid' | 'road-restitution';
      actorId: string;
      message: string;
    }
  | {
      ok: true;
      action: 'tavern-rest';
      actorId: string;
      rest: InnRestResult;
      message: string;
    }
  | {
      ok: true;
      action: `quest:${string}`;
      actorId: string;
      message: string;
    }
  | {
      ok: true;
      action: 'shop';
      actorId: string;
      shop: ActorShopView;
      message: string;
    }
  | {
      ok: true;
      action:
        | `run-for-mayor:${MayoralPlatformId}`
        | 'campaign-shake-hands'
        | 'campaign-button'
        | 'campaign-smear'
        | 'campaign-buy-round'
        | 'mayor-free-beer';
      actorId: string;
      message: string;
      civic: TownCivicState;
    }
  | {
      ok: false;
      action: 'tavern-rest';
      actorId: string;
      rest: InnRestResult;
      message: string;
      reason: NonNullable<InnRestResult['refusedReason']>;
    }
  | {
      ok: false;
      action: 'shop';
      actorId: string;
      shop?: ActorShopView;
      message: string;
      reason: 'missing-actor' | 'closed' | 'unsupported-action';
    }
  | {
      ok: false;
      action:
        | `run-for-mayor:${MayoralPlatformId}`
        | 'campaign-shake-hands'
        | 'campaign-button'
        | 'campaign-smear'
        | 'campaign-buy-round'
        | 'mayor-free-beer';
      actorId: string;
      message: string;
      reason: 'missing-actor' | 'unsupported-action' | 'unavailable' | 'insufficient-score';
    }
  | {
      ok: false;
      action: string;
      actorId: string;
      message: string;
      reason: 'missing-actor' | 'unsupported-action';
    };

export type ActorShopOfferCategory = ShopTabId;

export type ActorShopOfferView = ShopOfferView;

export interface ActorShopView {
  actorId: string;
  role: Actor['role'];
  title: string;
  open: boolean;
  closedReason?: string;
  categories: ActorShopOfferCategory[];
  offers: ActorShopOfferView[];
}

export interface ActorShopPurchaseResult {
  ok: boolean;
  message: string;
  actorId: string;
  offerId: string;
  scoreBefore: number;
  scoreAfter: number;
  offer?: ActorShopOfferView;
  reason?: 'missing-actor' | 'closed' | 'missing-offer' | 'insufficient-score';
}

export interface AlchemyStationInteractionView {
  stationContext: AlchemyStationContext;
  title: string;
  options: Array<{
    id: string;
    title: string;
    enabled: boolean;
    reason?: string;
  }>;
}

export type AlchemyStationInteractionResult =
  | { ok: true; action: 'brew'; recipeId: string; brew: BrewResult; message: string }
  | { ok: true; action: 'pack-up'; stationId: string; pack: PackStationResult; message: string }
  | {
      ok: false;
      action: 'brew' | 'pack-up';
      reason: 'missing-station' | 'missing-recipe' | 'invalid-action' | 'brew-failed';
      message: string;
      brew?: BrewResult;
      pack?: PackStationResult;
    };

export interface TownPatrolMember {
  actorId: string;
  health: number;
  roomId: string;
}

export interface TownPatrolExcursion {
  id: string;
  townId: string;
  homeRoomId: string;
  routeRoomIds: string[];
  currentRouteIndex: number;
  members: TownPatrolMember[];
  retreating: boolean;
}

export interface ArchipelagoLocalRewardCheck {
  kind: 'item' | 'card' | 'artifact';
  id: string;
}

export interface ArchipelagoDurableRewards {
  inventory: Record<string, number>;
  cards: Record<string, number>;
  artifacts: string[];
}

export interface StepResult {
  status: 'alive' | 'dead';
  deathReason?:
    | 'wall'
    | 'self'
    | 'shielded'
    | 'boss'
    | 'bullet'
    | 'temperature'
    | 'lightning'
    | 'bomb'
    | 'water'
    | 'shark'
    | 'predator-collision'
    | 'roaming-snake'
    | 'vehicle'
    | 'starvation';
  apple: {
    eaten: boolean;
    rewards?: AppleConsumptionResult['rewards'];
    worldPosition?: Vector2Like | null;
    current: AppleSnapshot | null;
    stateChanged: boolean;
    typeId?: string;
    consumedSpawnId?: number;
  };
  roomsChanged: Set<string>;
  roomChanged: boolean;
  questOffer?: Quest | null;
  questsCompleted: Quest[];
}

interface StepResultStateOptions {
  roomsChanged: Set<string>;
  roomHasChanged: boolean;
  appleEaten: boolean;
  appleRewards?: AppleConsumptionResult['rewards'];
  appleWorldPosition?: Vector2Like | null;
  appleSnapshot: AppleSnapshot | null;
  appleStateChanged: boolean;
  appleTypeId?: string;
}

export interface LightningStrikeState {
  roomId: string;
  x: number;
  y: number;
  radius: number;
  ticksRemaining: number;
  phase: 'warning' | 'strike';
}

export interface DebugPlayerStepResult {
  stepped: boolean;
  alive: boolean;
  died: boolean;
  deathReason?: string;
  appleEaten: boolean;
  appleTypeId?: string;
  roomsChanged: Set<string>;
}

export interface DeathDebugRoomSnapshot {
  roomId: string;
  biomeId: RoomSnapshot['biomeId'];
  biomeTitle: string;
  layout: string[];
}

export interface DeathDebugSnapshot {
  reason?: StepResult['deathReason'] | string | null;
  roomId: string;
  world: Vector2Like;
  local: Vector2Like;
  tile?: string;
  direction?: Vector2Like;
  selfCollision?: {
    index?: number;
    segment?: Vector2Like;
    checkedBodyLength?: number;
    fullBodyLength?: number;
    appleEaten?: boolean;
    body?: Vector2Like[];
  };
  rooms: DeathDebugRoomSnapshot[];
}

interface CollisionEntityDebug {
  category: string;
  id: string;
  kind?: string;
  label?: string;
  position?: Vector2Like;
  collisionPosition?: Vector2Like;
}

const POST_DEATH_INVULNERABILITY_TICKS = 30;
const HOUSE_ROOM_ID = '0,-1,0';
const LARGE_TOWN_QUEST_IDS = new Set([
  'tax-collector-future-body',
  'green-purchase',
  'find-my-baby',
  'goblin-ledger-debt',
  'freak-you',
  'starforged-heliopause',
  'crystal-clause',
  'crystal-aftermath',
]);
const TOWN_QUEST_EXCLUDED_IDS = new Set([
  'deep-lying-bouquet',
  ...STORY_QUESTS.map((chapter) => chapter.id),
]);

interface MomentumComputedConfig {
  enabled: boolean;
  gainPerTick: number;
  maxStacks: number;
  decayDelay: number;
  decayLoss: number;
  turnRetention: number;
  turnForgiveness: number;
  surgeThreshold: number;
  surgeDuration: number;
  surgeCooldown: number;
  surgeConsume: number;
  surgeInvulnerability: number;
  phaseTicksOnSurge: number;
  scorePerStack: number;
  surgeScore: number;
  trailTicks: number;
  trailScorePerTick: number;
}

interface MomentumRuntimeState {
  stacks: number;
  decayTimer: number;
  surgeTicks: number;
  surgeCooldown: number;
  phasingTicks: number;
  trailTicks: number;
  previousDirection: Vector2Like | null;
  forgivenessTimer: number;
  endlessExtensions: number;
  surgeStartedAtFull: boolean;
}

function createDefaultMomentumConfig(): MomentumComputedConfig {
  return {
    enabled: false,
    gainPerTick: 0,
    maxStacks: 0,
    decayDelay: 0,
    decayLoss: 1,
    turnRetention: 0,
    turnForgiveness: 0,
    surgeThreshold: Number.POSITIVE_INFINITY,
    surgeDuration: 0,
    surgeCooldown: 0,
    surgeConsume: 0,
    surgeInvulnerability: 0,
    phaseTicksOnSurge: 0,
    scorePerStack: 0,
    surgeScore: 0,
    trailTicks: 0,
    trailScorePerTick: 0,
  };
}

function createDefaultMomentumState(): MomentumRuntimeState {
  return {
    stacks: 0,
    decayTimer: 0,
    surgeTicks: 0,
    surgeCooldown: 0,
    phasingTicks: 0,
    trailTicks: 0,
    previousDirection: null,
    forgivenessTimer: 0,
    endlessExtensions: 0,
    surgeStartedAtFull: false,
  };
}

interface PredationComputedConfig {
  enabled: boolean;
  window: number;
  decayHold: number;
  decayStep: number;
  maxStacks: number;
  stackGain: number;
  scorePerStack: number;
  quickEatWindow: number;
  bonusStacksOnQuickEat: number;
  stackGainOnRoomEnter: number;
  scentDuration: number;
  frenzyThreshold: number;
  frenzyDuration: number;
  frenzyScoreBonus: number;
  rend: {
    enabled: boolean;
    gainThreshold: number;
    maxCharges: number;
    growthPerCharge: number;
    scorePerCharge: number;
  };
  apex: {
    enabled: boolean;
    requiredStacks: number;
    score: number;
    growth: number;
    cooldown: number;
  };
}

interface PredationRuntimeState {
  stacks: number;
  timer: number;
  decayHold: number;
  frenzyTicks: number;
  frenzyCooldown: number;
  rendCharges: number;
  apexCooldown: number;
  scentTicks: number;
  ticksSinceLastApple: number;
  lastRoomId: string;
}

function createDefaultPredationConfig(): PredationComputedConfig {
  return {
    enabled: false,
    window: 0,
    decayHold: 0,
    decayStep: 1,
    maxStacks: 0,
    stackGain: 1,
    scorePerStack: 0,
    quickEatWindow: 0,
    bonusStacksOnQuickEat: 0,
    stackGainOnRoomEnter: 0,
    scentDuration: 0,
    frenzyThreshold: Number.POSITIVE_INFINITY,
    frenzyDuration: 0,
    frenzyScoreBonus: 0,
    rend: {
      enabled: false,
      gainThreshold: Number.POSITIVE_INFINITY,
      maxCharges: 0,
      growthPerCharge: 0,
      scorePerCharge: 0,
    },
    apex: {
      enabled: false,
      requiredStacks: Number.POSITIVE_INFINITY,
      score: 0,
      growth: 0,
      cooldown: 0,
    },
  };
}

function createDefaultPredationState(): PredationRuntimeState {
  return {
    stacks: 0,
    timer: 0,
    decayHold: 0,
    frenzyTicks: 0,
    frenzyCooldown: 0,
    rendCharges: 0,
    apexCooldown: 0,
    scentTicks: 0,
    ticksSinceLastApple: Number.POSITIVE_INFINITY,
    lastRoomId: '',
  };
}

function createRunSeed(): string {
  const randomPart =
    typeof globalThis.crypto?.getRandomValues === 'function'
      ? cryptoRandomHex()
      : Math.floor(Math.random() * 0xffffffff)
          .toString(36)
          .padStart(7, '0');
  return `run:${Date.now().toString(36)}:${randomPart}`;
}

function cryptoRandomHex(): string {
  const bytes = new Uint32Array(2);
  globalThis.crypto!.getRandomValues(bytes);
  return [...bytes].map((value) => value.toString(36).padStart(7, '0')).join('');
}

function logRunSeed(seed: string, reason: 'new' | 'reset' | 'load'): void {
  console.info(`[SnakeGame] ${reason} run seed: ${seed}`);
}

/** Interface for SnakeScene methods needed by SnakeGame (avoids circular import). */
interface SnakeSceneContract {
  getSnakeCustomizationState?(): unknown;
  setSnakeCosmeticState?(state: unknown): void;
  getAchievementSaveState?(): unknown;
  getArcadeSnakeSaveData?(): unknown;
  setArcadeSnakeSaveData?(data: unknown): void;
  getActiveVehicleSaveData?(): unknown;
  setActiveVehicleSaveData?(data: unknown): void;
}

// Arcane verb tuning. The wise old snake insists these are "the only numbers
// that matter"; the rest of the registry disagrees.
const ARCANE_PULSE_BLAST_RADIUS = 2;
const MAGIC_MISSILE_RANGE = 10;
const LIGHTNING_STRIKE_RANGE = 8;
const LIGHTNING_STRIKE_CHAINS = 2;
const FROST_NOVA_RADIUS = 4;
const FROST_NOVA_CHILL_TICKS = 5;
const SWIFTSTEP_MAX_TILES = 3;
const MIRROR_IMAGE_WARD_TICKS = 8;
const MIRROR_IMAGE_GHOST_TICKS = 3;
const SHIMMER_CLOAK_GHOST_TICKS = 12;
const HEALING_GLOW_WARD_TICKS = 6;
const MANA_SIP_RESTORE = 25;
const MANA_POTION_RESTORE = 30;
const MANA_CRYSTAL_MAX = 3;
const MANA_CRYSTAL_MAX_BONUS = 5;
const MANA_CRYSTAL_REGEN_BONUS = 0.5;
const LIGHT_WISP_MANA_REGEN = 0.5;
const WIZARD_LESSON_MAX = 3;

export class SnakeGame implements QuestRuntime {
  readonly config: GameConfig;

  private _rng: RandomGenerator;
  private world: WorldService;
  private apples: AppleService;
  private snake: SnakeState;
  public readonly bosses: BossManager;
  get worldSeed(): string {
    return this.worldGenerationIdentity.seed;
  }
  private jasonDamageCallback?: (bossId: string, defeated: boolean, scoreBonus: number) => void;
  private freakTurkeyDamageCallback?: (
    bossId: string,
    defeated: boolean,
    scoreBonus: number,
  ) => void;
  private enemies: EnemyManager;
  private animals: AnimalManager;
  private questController: QuestController;
  private readonly relationshipController: RelationshipController;
  private readonly actors: ActorSystem;
  private readonly rumors: RumorSystem;
  private readonly factionEvents: FactionEventSystem;
  private readonly civic = new CivicService();
  private inventory: InventorySystem;
  private readonly cavesRuntime: CaveRuntime;
  private maneuvers = new ManeuverController();
  private specialStats = new SpecialStatsService();
  private levelProgression: LevelProgressionState = createDefaultLevelProgressionState();
  private levelUpCallback?: (result: LevelUpResult) => void;
  private readonly primaryPlayerId: PlayerId = 'player-1';
  private localPlayerId: PlayerId = this.primaryPlayerId;
  private readonly debugSecondPlayerId: PlayerId = 'debug-player-2';
  private readonly players = new Map<PlayerId, PlayerRuntime>();
  private readonly playerContexts = new Map<
    PlayerId,
    ReturnType<SnakeGame['capturePlayerContext']>
  >();
  private debugSecondSnake: SnakeState | null = null;
  private debugSecondPlayerAlive = false;
  private debugSecondPlayerStepCount = 0;
  private debugSecondPlayerDeathReason: string | undefined;
  private lethalStepHoldKey: string | null = null;
  private lethalStepHoldTicks = 0;
  private lethalStepHoldGraceTicks = 0;
  private visitedRooms: Set<string>;
  private readonly npcBodies = new Map<string, NpcBodyState>();
  private readonly npcBodyIdsByRoom = new Map<string, Set<string>>();
  private readonly npcBodyRooms = new Map<string, string>();

  private storeNpcBody(body: NpcBodyState): void {
    const previousRoom = this.npcBodyRooms.get(body.relationshipId);
    if (previousRoom !== body.roomId && previousRoom)
      this.npcBodyIdsByRoom.get(previousRoom)?.delete(body.relationshipId);
    let ids = this.npcBodyIdsByRoom.get(body.roomId);
    if (!ids) {
      ids = new Set();
      this.npcBodyIdsByRoom.set(body.roomId, ids);
    }
    ids.add(body.relationshipId);
    this.npcBodyRooms.set(body.relationshipId, body.roomId);
    this.npcBodies.set(body.relationshipId, body);
  }

  private removeNpcBody(id: string): void {
    const roomId = this.npcBodyRooms.get(id);
    if (roomId) {
      const ids = this.npcBodyIdsByRoom.get(roomId);
      ids?.delete(id);
      if (ids?.size === 0) this.npcBodyIdsByRoom.delete(roomId);
    }
    this.npcBodyRooms.delete(id);
    this.npcBodies.delete(id);
  }

  private getNpcBodiesInRoom(roomId: string): NpcBodyState[] {
    return [...(this.npcBodyIdsByRoom.get(roomId) ?? [])].flatMap((id) => {
      const body = this.npcBodies.get(id);
      return body?.roomId === roomId ? [body] : [];
    });
  }
  private readonly actorMaterializationDirtyRooms = new Set<string>();
  private readonly actorsTransitionedFromLoadedRoomThisTick = new Set<string>();
  private readonly resolvedWandererEncounters = new Set<string>();
  private readonly wandererHistory = new Map<string, EncounterHistoryEntry>();
  private lastWandererEncounterRoomCount = -999;

  private predationConfig: PredationComputedConfig = createDefaultPredationConfig();
  private predationState: PredationRuntimeState = createDefaultPredationState();

  private momentumConfig: MomentumComputedConfig = createDefaultMomentumConfig();
  private momentumState: MomentumRuntimeState = createDefaultMomentumState();

  private lightningStrike: LightningStrikeState | null = null;

  private powerupState: { kind: PowerupKind; remaining: number; total: number } | null = null;
  private characterMode: CharacterMode;
  private normalizationState: ScoreNormalizationState = createNormalizationState();
  private normalizationTick = 0;
  private raccoonWeight = 0;
  private raccoonHungerTimerMs = 0;
  private raccoonBanditMeter = 0;
  private raccoonStashedTotal = 0;
  private worldGenerationIdentity: WorldGenerationIdentity;
  private readonly atmosphereConfig: AtmosphereConfig;
  private atmosphere: WorldAtmosphereSystem;
  private readonly footballs = new Map<string, FootballInstance[]>();
  private footballIdCounter = 0;
  private readonly bombs = new Map<string, BombInstance[]>();
  private bombIdCounter = 0;
  private readonly construction = new ConstructionState();
  private readonly farming = new FarmingState();
  private constructionPlacement: { blueprintId: string; roomId: string } | null = null;
  private replicaSnapshot: GameSnapshot | null = null;

  constructor(
    config: GameConfig = defaultGameConfig,
    private readonly registry: QuestRegistry,
    private readonly snakeScene: SnakeSceneContract = {},
    rng?: RandomGenerator,
    private readonly runtimeMode: 'authority' | 'client-replica' = 'authority',
  ) {
    validateManeuverCatalog();
    this.config = config;
    this.characterMode = normalizeCharacterMode(config.character?.mode);
    const runSeed = config.rng.seed ?? createRunSeed();
    this.worldGenerationIdentity = createWorldGenerationIdentity(runSeed);
    this._rng = rng ?? createRng(runSeed);
    this.atmosphereConfig = { ...defaultAtmosphereConfig, ...(config.atmosphere ?? {}) };
    this.atmosphere = new WorldAtmosphereSystem(this.atmosphereConfig, runSeed);
    if (!config.rng.seed) {
      logRunSeed(runSeed, 'new');
    }
    this.world = new WorldService(
      config.grid,
      config.world,
      this._rng,
      this.worldGenerationIdentity,
      this.createPickupChanceProvider(),
    );
    this.apples = this.createAppleService();
    this.snake = new SnakeState(config.grid, config.snake, config.world.originRoomId);
    this.bosses = new BossManager(config.grid, this._rng);
    this.enemies = new EnemyManager(config.grid, this._rng);
    this.enemies.setRoamingSnakeConfig(config.roamingSnakes ?? defaultRoamingSnakeConfig);
    this.animals = new AnimalManager(config.grid, this._rng);
    this.questController = new QuestController(registry, {
      initialQuestCount: config.quests.initialQuestCount,
      initialQuestIds: config.quests.initialQuestIds ?? [],
      maxActiveQuests: config.quests.maxActiveQuests,
      questOfferChance: config.quests.questOfferChance,
      rng: this._rng,
    });
    this.relationshipController = new RelationshipController({
      getFlag: (key) => this.getFlag(key),
      setFlag: (key, value) => this.setFlag(key, value),
      rng: this._rng,
    });
    this.actors = new ActorSystem();
    this.actors.setTelemetrySink((event) => this.emitActorTelemetry(event));
    this.rumors = new RumorSystem();
    this.factionEvents = new FactionEventSystem();
    this.inventory = new InventorySystem();
    this.syncPlayerMap();
    this.visitedRooms = new Set([this.snake.currentRoomId]);
    this.cavesRuntime = new CaveRuntime({
      getWorld: () => this.world,
      getSnake: () => this.snake,
      getApples: () => this.apples,
      getEnemies: () => this.enemies,
      getInventory: () => this.inventory,
      getGrid: () => this.config.grid,
      getVisitedRooms: () => this.visitedRooms,
      getFlag: (key) => this.getFlag(key),
      setFlag: (key, value) => this.setFlag(key, value),
      worldToLocal: (roomId, position) => this.worldToLocal(roomId, position),
      setRoomTile: (roomId, localX, localY, tile) => this.setRoomTile(roomId, localX, localY, tile),
    });
    getDebugBus()?.emit({
      type: 'game.started',
      category: 'game',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        roomId: this.snake.currentRoomId,
        runSeed: this.worldSeed,
        characterMode: this.characterMode,
        score: this.getScore(),
        length: this.getSnakeLength(),
      },
    });
  }

  reset(options: { preserveRunSeed?: boolean } = {}): void {
    this.gameplayFeedback.clear();
    this.pendingCombatResults.clear();
    if (this.runtimeMode === 'client-replica')
      throw new Error('Client replica cannot reset a game');
    if (!options.preserveRunSeed && !this.config.rng.seed) {
      this.reseedFreshRun();
    }
    this.playerContexts.clear();
    this.players.clear();
    this.world.clear();
    this.farActorWork = [];
    this.farActorWorkCursor = 0;
    this.nextNearbyActorWorkAtMs =
      this.nextFarActorWorkAtMs =
      this.nextBusinessRecoveryAtMs =
      this.lastFidelityNowMs =
        0;
    this.atmosphere.reset(this.worldGenerationIdentity.seed);
    this.apples.clearAll();
    this.snake.reset(this.config.world.originRoomId);
    this.bosses.clearAll();
    this.enemies.clearAll();
    this.lightningStrike = null;
    this.footballs.clear();
    this.footballIdCounter = 0;
    this.bombs.clear();
    this.bombIdCounter = 0;
    this.animals.clearAll();
    this.construction.clear();
    this.farming.clear();
    this.constructionPlacement = null;
    this.questController.reset(this);
    this.actors.reset();
    this.rumors.load(undefined);
    this.factionEvents.load(undefined);
    this.inventory.clear();
    this.maneuvers.reset();
    this.specialStats.restore();
    this.levelProgression = createDefaultLevelProgressionState();
    this.debugSecondSnake = null;
    this.debugSecondPlayerAlive = false;
    this.debugSecondPlayerStepCount = 0;
    this.syncPlayerMap();
    this.visitedRooms.clear();
    this.npcBodies.clear();
    this.npcBodyIdsByRoom.clear();
    this.npcBodyRooms.clear();
    this.actorMaterializationDirtyRooms.clear();
    this.resolvedWandererEncounters.clear();
    this.wandererHistory.clear();
    this.lastWandererEncounterRoomCount = -999;
    this.visitedRooms.add(this.snake.currentRoomId);
    getDebugBus()?.emit({
      type: 'game.restarted',
      category: 'game',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        roomId: this.snake.currentRoomId,
        runSeed: this.worldSeed,
        preserveRunSeed: Boolean(options.preserveRunSeed),
      },
    });
    this.powerupState = null;
    resetNormalizationState(this.normalizationState);
    this.normalizationTick = 0;
    this.setFlag('timeMs', 0);
    this.setFlag('player.health', 3);
    this.setFlag('player.maxHealth', 3);
    this.setFlag('player.skillMaxHeartBonus', 0);
    this.characterMode = normalizeCharacterMode(this.config.character?.mode);
    this.raccoonWeight = 0;
    this.raccoonHungerTimerMs = 0;
    this.raccoonBanditMeter = 0;
    this.raccoonStashedTotal = 0;
    this.syncRaccoonFlags();
    if (this.isRaccoonMode()) {
      this.snake.keepHeadOnly();
    }
    this.setFlag('ui.healthRevealed', undefined);
    this.setFlag('ui.livesRevealed', undefined);
    this.setFlag('player.bulletInvulnTicks', 0);
    this.setFlag('player.temperatureExposureMs', 0);
    this.setFlag('player.temperatureHotExposureMs', 0);
    this.setFlag('player.temperatureColdExposureMs', 0);
    this.setFlag('player.temperatureThresholdMs', 10000);
    this.setFlag('player.temperatureDamageIntervalMs', 5000);
    this.setFlag('player.temperatureDamageProgressMs', 0);
    this.setFlag('player.temperatureHotDamageProgressMs', 0);
    this.setFlag('player.temperatureColdDamageProgressMs', 0);
    this.setFlag('player.temperatureLastTickMs', 0);
    this.setFlag('player.temperatureHazard', undefined);
    this.setFlag('equipment.gunEnabled', undefined);
    this.setFlag('equipment.libertyFootballCharges', undefined);
    this.setFlag('equipment.itemPhoenixCharges', undefined);
    this.setFlag('equipment.heatResistance', undefined);
    this.setFlag('equipment.coldResistance', undefined);
    this.setFlag('equipment.swimmingEnabled', undefined);
    this.setFlag('equipment.firstPersonView', undefined);
    this.setFlag('equipment.activeTool', undefined);
    this.setFlag('farm.selectedTool', undefined);
    this.setFlag('traversal.buoyancyRemaining', undefined);
    this.setFlag('traversal.buoyancyCapacity', undefined);
    this.setFlag('ui.drowning', undefined);
    this.setFlag('maneuvers.state', this.maneuvers.exportState());
    this.setFlag('maneuvers.ghostSources', undefined);
    this.setFlag('maneuvers.activeGhostSteps', undefined);
    this.setFlag('ui.maneuver', undefined);
    this.setFlag('treasurePicked', 0);
    this.setFlag('powerupsPicked', 0);
    this.setFlag('roomsVisited', 1);
    this.setFlag('house.itemsPurchased', 0);
    this.setFlag('appleStreak', 0);
    this.setFlag('appleStreakMax', 0);
    this.setFlag('lastAppleTimeMs', undefined);
    this.setFlag('modernRun.state', createModernRunState());
    this.setFlag('highlightReel.state', createHighlightReelState());
    this.setFlag('expeditionBoard.state', createExpeditionBoardState());
    this.setFlag('modernSynergy.state', createModernSynergyState());
    this.setFlag('ui.modernRun', undefined);
    this.setFlag('ui.highlightReel', undefined);
    this.setFlag('ui.expeditionBoard', undefined);
    this.setFlag('ui.modernSynergy', undefined);
    this.setFlag('npc.randomEncounter', undefined);
    this.setFlag('npc.randomEncounter.prompted', undefined);
    this.setFlag('npc.randomEncounter.revealAtMs', undefined);
    this.setFlag('ui.wandererReveal', undefined);
    this.setFlag('ui.playerShot', undefined);
    this.setFlag('ui.footballCatch', undefined);
    this.setFlag('ui.footballFumble', undefined);
    this.setFlag('ui.footballPass', undefined);
    this.setFlag('ui.libertyLandmarkReveal', undefined);
    this.setFlag('ui.playerHit', undefined);
    this.setFlag('ui.lightningStrike', undefined);
    this.setFlag('ui.villageReveal', undefined);
    this.setFlag('ui.townReveal', undefined);
    this.setFlag('ui.biomeReveal', undefined);
    this.setFlag('ui.lastBiomeId', undefined);
    this.setFlag('npc.freakJoey.active', undefined);
    this.setFlag('npc.freakJoey.defeated', undefined);
    this.setFlag('quest.staged.instances', undefined);
    this.setFlag('quest.staged.completedNow', undefined);
    this.setFlag('quest.staged.failedNow', undefined);
    this.setFlag('ui.questInteraction', undefined);
    this.setFlag('factions.alignment', undefined);
    this.setFlag('rumors.save', undefined);
    this.setFlag('factions.v2.save', undefined);
    this.setFlag(ALCHEMY_STATE_FLAG, createDefaultAlchemyState());
    this.setFlag('karma.state', undefined);
    this.setFlag('actors.save', undefined);
    this.setFlag('events.save', undefined);
    this.setFlag('caves.save', undefined);
    this.setFlag('caves.active', undefined);
    this.setFlag('caves.timer', undefined);
    this.setFlag('wards.contracts', undefined);
    this.setFlag('wards.usage', undefined);
    this.setFlag('wards.lastTriggered', undefined);
    this.setFlag('artifacts.run', undefined);
    this.setFlag('followers.active', undefined);
    this.setFlag('equipment.refundEveryRooms', undefined);
    this.setFlag('equipment.appleScorePenalty', undefined);
    this.setFlag('equipment.hazardMapSense', undefined);
    this.setFlag('equipment.radiationTimerScalar', undefined);
    this.setFlag('fishing.caughtFish', {});
    this.initializeStartingEmoticon();
    this.setFlag('roomEntryTimeMs', 0);
    const head = this.snake.bodySegments[0];
    if (head) {
      const [roomX, roomY] = this.parseRoomCoordinates(this.snake.currentRoomId);
      this.setFlag('roomEntryLocalPos', {
        x: head.x - roomX * this.config.grid.cols,
        y: head.y - roomY * this.config.grid.rows,
      });
    } else {
      this.setFlag('roomEntryLocalPos', undefined);
    }

    // TODO: Make this configurable
    const startingRoom = this.world.getRoom(this.snake.currentRoomId);
    const startingRoomSpawnPolicy = getSpawnPolicy(startingRoom);
    if (startingRoomSpawnPolicy.bosses === 'allow' && this._rng() < 0.03) {
      // 3% chance to spawn a boss on reset
      this.bosses.spawnBoss(
        this.snake.currentRoomId,
        'freak-dennis',
        this.world.getRoom(this.snake.currentRoomId),
      );
    }
    if (startingRoomSpawnPolicy.bosses === 'allow' && this._rng() < 0.01) {
      // 1% chance to spawn Freaker Dennis on reset
      this.bosses.spawnBoss(
        this.snake.currentRoomId,
        'freaker-dennis',
        this.world.getRoom(this.snake.currentRoomId),
      );
    }
    this.maybeSpawnBiomePhaseBoss(
      this.snake.currentRoomId,
      startingRoom.biomeId,
      startingRoomSpawnPolicy.bosses === 'allow',
      'jason-statham',
    );
    this.maybeSpawnBiomePhaseBoss(
      this.snake.currentRoomId,
      startingRoom.biomeId,
      startingRoomSpawnPolicy.bosses === 'allow',
      'freak-turkey',
    );

    this.resetPredation();
    if (startingRoomSpawnPolicy.apples === 'allow') {
      this.apples.ensureApple(
        this.snake.currentRoomId,
        Array.from(this.snake.bodySegments),
        this.snake.score,
      );
    }
    if (startingRoomSpawnPolicy.enemies === 'allow') {
      this.enemies.ensureEnemy(
        this.snake.currentRoomId,
        startingRoom,
        this.config.snake.initialBody,
        this.getAtmosphereForRoom(startingRoom),
      );
    }
    if (startingRoomSpawnPolicy.animals === 'allow') {
      this.animals.ensureAnimals(
        // TODO: Create test
        this.snake.currentRoomId,
        startingRoom,
        this.config.snake.initialBody,
        this.getAtmosphereForRoom(startingRoom),
      );
    }
    this.applyTownRuntimeToRoom(startingRoom);
    this.stampQuestActorsIntoRoom(startingRoom);
    this.ensureActorsFromRoomContent(startingRoom, true);
    this.materializeActorsForRoom(startingRoom);
    this.emitRoomReadyDebug(this.snake.currentRoomId, 'initial-run-population');
  }

  private reseedFreshRun(): void {
    const runSeed = createRunSeed();
    this.worldGenerationIdentity = createWorldGenerationIdentity(runSeed);
    this._rng = createRng(runSeed);
    this.world = new WorldService(
      this.config.grid,
      this.config.world,
      this._rng,
      this.worldGenerationIdentity,
      this.createPickupChanceProvider(),
    );
    this.apples = this.createAppleService();
    this.enemies = new EnemyManager(this.config.grid, this._rng);
    this.enemies.setRoamingSnakeConfig(this.config.roamingSnakes ?? defaultRoamingSnakeConfig);
    this.animals = new AnimalManager(this.config.grid, this._rng);
    this.atmosphere.reset(runSeed);
    this.questController = new QuestController(this.registry, {
      initialQuestCount: this.config.quests.initialQuestCount,
      initialQuestIds: this.config.quests.initialQuestIds ?? [],
      maxActiveQuests: this.config.quests.maxActiveQuests,
      questOfferChance: this.config.quests.questOfferChance,
      rng: this._rng,
    });
    logRunSeed(runSeed, 'reset');
  }

  private emitRoomReadyDebug(roomId: string, reason: string, transactionId?: string): void {
    const debug = getDebugBus();
    if (!debug) return;
    const room = this.world.getRoom(roomId);
    const apple = this.apples.getSnapshot(roomId);
    debug.emitLazy(
      {
        type: 'room.ready',
        category: 'room',
        verbosity: 'verbose',
        roomId,
        transactionId,
      },
      () => ({
        reason,
        roomId,
        room: serializeRoomSnapshot(room, { seed: this.worldSeed }),
        population: {
          apple: apple
            ? {
                typeId: apple.typeId,
                position: apple.position,
              }
            : null,
          enemies: this.enemies.getEnemiesInRoom(roomId).map((enemy) => ({
            category: 'enemy',
            id: enemy.actorId ?? enemy.id,
            instanceId: enemy.id,
            kind: enemy.encounterKind ?? 'enemy',
            position: enemy.position,
          })),
          bosses: this.bosses.getBossesInRoom(roomId).map((boss) => ({
            category: 'boss',
            id: boss.id,
            kind: boss.kind,
            roomId: boss.roomId,
          })),
          animals: this.animals.getAnimalsInRoom(roomId).map((animal) => ({
            category: 'animal',
            id: animal.id,
            kind: animal.type,
            position: animal.position,
          })),
          actors: this.actors.getActorsInRoom(roomId).map((actor) => ({
            category: 'actor',
            ...compactActorDebugSnapshot(actor),
          })),
        },
      }),
    );
  }

  private emitActorTelemetry(event: ActorTelemetryEvent): void {
    getDebugBus()?.emit({
      type: event.type,
      category:
        event.type === 'actor.tick' || event.type === 'actor.tick_slow' ? 'performance' : 'npc',
      verbosity: 'verbose',
      roomId: event.roomId,
      data: event.data,
    });
  }

  private createAppleService(): AppleService {
    return new AppleService(
      this.config.apples,
      this.config.grid,
      this.world,
      this._rng,
      () => this.specialStats.getCommittedState().stats,
    );
  }

  private createPickupChanceProvider(): {
    getTreasureChance: () => number;
    getPowerupChance: () => number;
  } {
    return {
      getTreasureChance: () =>
        getTreasureDiscoveryChance(this.specialStats.getCommittedState().stats),
      getPowerupChance: () =>
        getPowerupDiscoveryChance(this.specialStats.getCommittedState().stats),
    };
  }

  getLocalPlayerId(): PlayerId {
    return this.localPlayerId;
  }

  getPlayer(playerId: PlayerId): PlayerRuntime | null {
    this.syncPlayerMap();
    return this.players.get(playerId) ?? null;
  }

  getPlayers(): readonly PlayerRuntime[] {
    this.syncPlayerMap();
    return Array.from(this.players.values());
  }

  /** Selects player state for existing synchronous gameplay methods in one shared world. */
  private capturePlayerContext() {
    return {
      snake: this.snake,
      inventory: this.inventory,
      questController: this.questController,
      maneuvers: this.maneuvers,
      specialStats: this.specialStats,
      levelProgression: this.levelProgression,
      localPlayerId: this.localPlayerId,
      visitedRooms: this.visitedRooms,
      lethalStepHoldKey: this.lethalStepHoldKey,
      lethalStepHoldTicks: this.lethalStepHoldTicks,
      lethalStepHoldGraceTicks: this.lethalStepHoldGraceTicks,
      powerupState: this.powerupState,
      predationConfig: this.predationConfig,
      predationState: this.predationState,
      momentumConfig: this.momentumConfig,
      momentumState: this.momentumState,
      normalizationState: this.normalizationState,
      normalizationTick: this.normalizationTick,
      raccoonWeight: this.raccoonWeight,
      raccoonHungerTimerMs: this.raccoonHungerTimerMs,
      raccoonBanditMeter: this.raccoonBanditMeter,
      raccoonStashedTotal: this.raccoonStashedTotal,
      constructionPlacement: this.constructionPlacement,
    };
  }

  runForPlayer<T>(playerId: PlayerId, operation: () => T): T {
    if (playerId === this.localPlayerId) return operation();
    const context = this.playerContexts.get(playerId);
    if (!context) throw new Error(`Unknown player ${playerId}`);
    const previous = this.capturePlayerContext();
    this.playerContexts.set(this.localPlayerId, previous);
    Object.assign(this, context);
    try {
      return operation();
    } finally {
      this.syncPlayerMap();
      this.playerContexts.set(playerId, this.capturePlayerContext());
      Object.assign(this, previous);
    }
  }

  /** Only the authoritative session queue may hold a player context across an await. */
  async runForPlayerAsync<T>(playerId: PlayerId, operation: () => Promise<T>): Promise<T> {
    if (playerId === this.localPlayerId) return operation();
    const context = this.playerContexts.get(playerId);
    if (!context) throw new Error(`Unknown player ${playerId}`);
    const previous = this.capturePlayerContext();
    this.playerContexts.set(this.localPlayerId, previous);
    Object.assign(this, context);
    try {
      return await operation();
    } finally {
      this.syncPlayerMap();
      this.playerContexts.set(playerId, this.capturePlayerContext());
      Object.assign(this, previous);
    }
  }

  addConnectedPlayer(playerId: PlayerId, name: string, saved?: PlayerCheckpoint): PlayerRuntime {
    const existing = this.getPlayer(playerId);
    if (existing) {
      existing.name = name;
      return existing;
    }
    const room = this.world.getRoom(saved?.roomId ?? this.config.world.originRoomId);
    const snake = saved
      ? new SnakeState(this.config.grid, this.config.snake, saved.roomId)
      : this.createConnectedSnake(room, playerId);
    if (saved)
      snake.restoreFromSave(
        saved.body,
        saved.directionQueue.direction,
        saved.roomId,
        saved.body.length,
      );
    const questController = new QuestController(this.registry, {
      ...this.config.quests,
      rng: this._rng,
    });
    this.playerContexts.set(playerId, {
      ...this.capturePlayerContext(),
      snake,
      localPlayerId: playerId,
      inventory: new InventorySystem(),
      questController,
      maneuvers: new ManeuverController(),
      specialStats: new SpecialStatsService(),
      levelProgression: createDefaultLevelProgressionState(),
      visitedRooms: new Set([room.id]),
      lethalStepHoldKey: null,
      lethalStepHoldTicks: 0,
      lethalStepHoldGraceTicks: 0,
      powerupState: null,
      predationConfig: createDefaultPredationConfig(),
      predationState: createDefaultPredationState(),
      momentumConfig: createDefaultMomentumConfig(),
      momentumState: createDefaultMomentumState(),
      normalizationState: createNormalizationState(),
      normalizationTick: 0,
      raccoonWeight: 0,
      raccoonHungerTimerMs: 0,
      raccoonBanditMeter: 0,
      raccoonStashedTotal: 0,
      constructionPlacement: null,
    });
    this.runForPlayer(playerId, () => {
      if (!saved) this.initializeStartingEmoticon();
      this.setFlag('player.health', 3);
      this.setFlag('player.maxHealth', 3);
      if (!saved) this.questController.reset(this);
      if (this.config.features.enabled.includes('wrapWall')) this.enableTeleport(true);
      this.syncPlayerMap();
    });
    const player = this.players.get(playerId)!;
    player.name = name;
    return player;
  }

  capturePlayerCheckpoint(playerId: PlayerId): PlayerCheckpoint {
    return this.runForPlayer(playerId, () => {
      const player = this.getPlayer(playerId)!;
      return {
        id: player.id,
        name: player.name,
        alive: player.alive,
        roomId: this.snake.currentRoomId,
        body: this.snake.bodySegments.map((point) => ({ ...point })),
        directionQueue: this.snake.directionQueue,
        score: this.snake.score,
        flags: { ...this.snake.flags },
        inventory: Object.fromEntries(this.inventory.getAllItems()),
        equipment: Object.fromEntries(this.inventory.getAllEquipped()),
        activeQuests: this.questController.getActive().map((quest) => quest.id),
        completedQuests: this.questController.getCompletedIds(),
        acceptedQuests: this.questController.getAcceptedIds(),
        special: this.specialStats.exportState(),
        level: this.levelProgression,
        visitedRooms: [...this.visitedRooms],
        lifecycle: player.lifecycle,
        cosmetics: player.cosmetics,
      };
    });
  }

  restorePlayerCheckpoint(saved: PlayerCheckpoint): void {
    const player = this.addConnectedPlayer(saved.id, saved.name, saved);
    this.runForPlayer(saved.id, () => {
      for (const key of Object.keys(this.snake.flags)) delete this.snake.flags[key];
      Object.assign(this.snake.flags, saved.flags);
      this.snake.restoreFromSave(
        saved.body,
        saved.directionQueue.direction,
        saved.roomId,
        saved.body.length,
      );
      this.snake.restoreDirectionQueue(saved.directionQueue);
      this.snake.score = saved.score;
      this.inventory.clear();
      for (const [id, count] of Object.entries(saved.inventory)) this.inventory.addItem(id, count);
      for (const id of Object.values(saved.equipment)) {
        const item = getItem(id);
        if (item) this.inventory.equip(item);
      }
      this.specialStats.restore(saved.special);
      this.levelProgression = saved.level;
      this.visitedRooms = new Set(saved.visitedRooms);
      this.maneuvers.restore(saved.flags['maneuvers.state']);
      this.questController.restoreQuestIds(
        {
          active: saved.activeQuests,
          completed: saved.completedQuests,
          accepted: saved.acceptedQuests,
        },
        this,
      );
      player.alive = saved.alive;
      player.lifecycle = saved.lifecycle;
      player.cosmetics = saved.cosmetics;
    });
  }

  captureHostedRooms(): RoomSnapshot[] {
    return [...this.world.snapshot().values()];
  }

  private connectedSpawn(
    room: RoomSnapshot,
    preferredBody: readonly Vector2Like[],
    preferredDirection: Vector2Like,
    excludedPlayerId?: PlayerId,
  ) {
    const blocked = [
      ...this.collectActorOccupancy(room.id),
      ...this.collectEnemyOccupancy(room.id),
      ...this.collectBossOccupancy(room.id),
      ...this.getBombs(room.id).flatMap((bomb) =>
        room.layout.flatMap((row, y) =>
          [...row].flatMap((_, x) => (this.isWithinBombRadius({ x, y }, bomb) ? [{ x, y }] : [])),
        ),
      ),
      ...(this.getApple(room.id) ? [this.getApple(room.id)!.position] : []),
      ...(room.apples ?? []),
      ...(room.treasure ? [room.treasure] : []),
      ...(room.powerup ? [room.powerup] : []),
      ...room.portals.map((portal) => ({ x: portal.x, y: portal.y })),
    ];
    for (let y = 0; y < room.layout.length; y++)
      for (let x = 0; x < room.layout[y].length; x++)
        if (this.isEffectivelySolidCell(room, x, y)) blocked.push({ x, y });
    const spawn = findSafePlayerSpawn({
      room,
      preferredBody,
      preferredDirection,
      blocked,
      players: this.getPlayers()
        .filter(
          (player) =>
            player.id !== excludedPlayerId &&
            player.alive &&
            player.lifecycle?.kind !== 'death' &&
            player.snake.currentRoomId === room.id,
        )
        .map((player) =>
          player.snake.bodySegments.map((point) => this.worldToLocal(room.id, point)),
        ),
    });
    return {
      body: spawn.body.map((point) => this.localToWorld(room.id, point)),
      direction: spawn.direction,
    };
  }

  private createConnectedSnake(room: RoomSnapshot, excludedPlayerId?: PlayerId): SnakeState {
    const snake = new SnakeState(this.config.grid, this.config.snake, room.id);
    const spawn = this.connectedSpawn(
      room,
      this.config.snake.initialBody,
      this.config.snake.initialDirection,
      excludedPlayerId,
    );
    snake.restoreFromSave(spawn.body, spawn.direction, room.id, spawn.body.length);
    return snake;
  }

  restorePlayerParticipation(): void {
    const room = this.getCurrentRoom();
    const spawn = this.connectedSpawn(
      room,
      this.snake.bodySegments.map((point) => this.worldToLocal(room.id, point)),
      this.snake.directionVector,
      this.localPlayerId,
    );
    this.snake.restoreFromSave(spawn.body, spawn.direction, room.id, spawn.body.length);
    this.grantPostDeathInvulnerability();
    this.setFlag('traversal.manualResumePending', undefined);
  }

  respawnConnectedPlayer(playerId: PlayerId): void {
    this.runForPlayer(playerId, () => {
      const flags = { ...this.snake.flags };
      const score = this.snake.score;
      const maxHealth = this.getPlayerHealth().max;
      this.snake = this.createConnectedSnake(
        this.world.getRoom(this.config.world.originRoomId),
        playerId,
      );
      Object.assign(this.snake.flags, flags);
      this.snake.score = score;
      for (const key of [
        'layers.active',
        'caves.active',
        'internal.previousSnapshot',
        'internal.lastRemovedTail',
        'internal.lastDeathPosition',
        'internal.lastCollisionEntity',
        'internal.killedByBossKind',
      ])
        this.setFlag(key, undefined);
      this.maneuvers.reset();
      this.lethalStepHoldKey = null;
      this.lethalStepHoldTicks = 0;
      this.lethalStepHoldGraceTicks = 0;
      this.setFlag('player.health', maxHealth);
      this.setFlag('internal.currentHead', { ...this.snake.head });
      if (this.config.features.enabled.includes('wrapWall')) this.enableTeleport(true);
    });
    const player = this.getPlayer(playerId);
    if (player) player.alive = true;
  }

  removeConnectedPlayer(playerId: PlayerId): void {
    if (playerId === this.localPlayerId) return;
    if (this.playerContexts.has(playerId)) {
      this.runForPlayer(playerId, () => {
        const pursuit = this.getRegionalPursuit();
        if (pursuit) this.clearRegionalPursuit(pursuit);
      });
    }
    this.playerContexts.delete(playerId);
    this.players.delete(playerId);
  }

  handleCommand(command: ClientCommand): void {
    const player = this.getPlayer(command.playerId);
    if (!player) {
      return;
    }

    switch (command.type) {
      case 'setDirection':
        player.snake.setDirection(command.direction.x, command.direction.y);
        return;
      case 'forceDirection':
        player.snake.forceDirection(command.direction.x, command.direction.y);
        return;
      case 'pause':
      case 'resume':
      case 'interact':
      case 'useItem':
      case 'chooseOption':
      case 'saveGame':
      case 'loadGame':
      case 'clearSave':
        return;
    }
  }

  getSnapshot(localPlayerId: PlayerId = this.localPlayerId): GameSnapshot {
    if (this.replicaSnapshot) return structuredClone(this.replicaSnapshot);
    this.syncPlayerMap();
    const room = this.world.getRoom(
      this.players.get(localPlayerId)?.snake.currentRoomId ?? this.snake.currentRoomId,
    );
    const roomId = room.id;
    const players = Object.fromEntries(
      Array.from(this.players.values(), (player) => [
        player.id,
        {
          id: player.id,
          name: player.name,
          roomId: player.snake.currentRoomId,
          body: Array.from(player.snake.bodySegments, (segment) => ({ ...segment })),
          direction: { ...player.snake.directionVector },
          score: player.snake.score,
          alive: player.alive,
          isLocal: player.id === localPlayerId,
          appearance: player.cosmetics?.appearance,
        },
      ]),
    );

    return {
      tick: Number(this.getFlag<number>('timeMs') ?? 0),
      localPlayerId,
      viewport: {
        centerRoomId: roomId,
        rooms: {
          [roomId]: {
            id: roomId,
            room,
            layout: [...room.layout],
            biomeId: room.biomeId,
            biomeTitle: room.biomeTitle,
            backgroundColor: room.backgroundColor,
            wallColor: room.wallColor,
            wallOutlineColor: room.wallOutlineColor,
            portals: room.portals,
            structures: this.placedStructures(roomId),
            farm: this.getFarmCells(roomId),
            caveEntrances: room.caveEntrances,
            layerEntrances: room.layerEntrances,
            apples: this.getApple(roomId),
            enemies: this.getEnemies(roomId),
            followers: this.getFollowers()
              .filter((follower) => follower.roomId === roomId)
              .map((follower) => ({
                id: follower.id,
                roomId: follower.roomId,
                position: follower.position,
                fireCooldown: 0,
                moveCooldown: 0,
                aimDirection: follower.direction,
                flashTicks: 0,
                name: follower.name,
                currentHearts: 1,
                maxHearts: 1,
                encounterKind:
                  follower.kind === 'family-baby'
                    ? ('baby' as const)
                    : follower.kind === 'rat-familiar'
                      ? ('rat' as const)
                      : ('goblin' as const),
              })),
            bullets: this.getEnemyBullets(roomId),
            footballs: this.getFootballs(roomId),
            bombs: this.getBombs(roomId),
            animals: this.getAnimals(roomId),
            npcs: this.actors.getActorsInRoom(roomId).filter(isViewportNpc),
          },
        },
      },
      players,
      ui: {
        messages: this.getSnapshotMessages(),
        activeChoice: this.getNearbyQuestInteraction(),
        inventory: Object.fromEntries(this.inventory.getAllItems()),
        activeQuest: this.questController.getActive()[0]?.id,
        health: this.getPlayerHealth(),
      },
    };
  }

  getServerSimulationGauges(resetRoomCacheCounters = false) {
    const occupied = new Set(
      this.getPlayers()
        .filter((player) => isPlayerInWorld(player))
        .map((player) => player.snake.currentRoomId),
    );
    let activeActors = 0;
    for (const roomId of occupied) activeActors += this.actors.getActorsInRoom(roomId).length;
    const totalActors = this.actors.registry.getSize();
    return {
      cachedRooms: this.world.getCachedRoomCount(),
      knownRooms: this.world.getKnownRoomCount(),
      ...this.world.getRoomCacheDiagnostics(resetRoomCacheCounters),
      materializedRooms: occupied.size,
      totalActors,
      activeActors,
      travelingActors: this.actors.registry.getWorkCount('travel'),
      offscreenActors: Math.max(0, totalActors - activeActors),
    };
  }

  getNetworkRoomView(): NonNullable<GameSnapshot['replication']> {
    const ids = new Set([this.snake.currentRoomId]);
    if (this.isCoordinateRoomId(this.snake.currentRoomId)) {
      const [x, y, z] = this.parseRoomCoordinates(this.snake.currentRoomId);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const id = `${x + dx},${y + dy},${z}`;
          if (this.world.hasCachedRoom(id)) ids.add(id);
        }
    }
    return {
      epoch: this.world.replicationId,
      roomRevisions: Object.fromEntries([...ids].map((id) => [id, this.world.getRoomRevision(id)])),
    };
  }

  getRoomRevisions(): ReadonlyMap<string, number> {
    return this.world.getRoomRevisions();
  }

  /**
   * Local (non-hosted) snapshot replication view. Unlike the hosted
   * neighborhood view, it tracks room revisions against the caller's last
   * published set so per-step snapshots only ship rooms that changed.
   * The player's room always stays in the set: its apple, farming
   * projection, and structure placement must never render stale.
   */
  getLocalRoomReplication(
    publishedRevisions?: ReadonlyMap<string, number> | null,
  ): NonNullable<GameSnapshot['replication']> {
    const roomRevisions: Record<string, number> = {};
    for (const [id, revision] of this.world.getRoomRevisions()) {
      if (publishedRevisions?.get(id) !== revision) roomRevisions[id] = revision;
    }
    const currentRoomId = this.snake.currentRoomId;
    const currentRevision = this.world.getRoomRevision(currentRoomId);
    if (currentRevision > 0) roomRevisions[currentRoomId] = currentRevision;
    return { epoch: this.world.replicationId, roomRevisions };
  }

  private replicaRoomEpoch: number | undefined;
  private readonly replicaRoomRevisions = new Map<string, number>();
  private readonly replicaSelectorSignatures = new Map<string, string>();

  /** Hydrates only a declared replica; callers retain the guarded selector view. */
  getReplicationEpoch(): number {
    return this.world.replicationId;
  }

  hydrateClientMovement(update: MovementUpdate): void {
    if (this.runtimeMode !== 'client-replica')
      throw new Error('An authority cannot hydrate movement');
    if (!this.replicaSnapshot) return;
    const merged = applyMovementUpdate(this.replicaSnapshot, update);
    if (merged === this.replicaSnapshot) return;
    this.replicaSnapshot = merged;
    if (update.player.id !== merged.localPlayerId) return;
    const player = merged.players[merged.localPlayerId];
    this.snake.restoreBodySnapshot({
      body: player.body,
      roomId: player.roomId,
      direction: player.direction,
    });
    this.snake.score = player.score;
  }

  hydrateClientSnapshot(snapshot: GameSnapshot): void {
    if (this.runtimeMode !== 'client-replica')
      throw new Error('An authority cannot hydrate client state');
    const state = snapshot.clientState;
    const player = snapshot.players[snapshot.localPlayerId];
    if (!state || !player) throw new Error('Snapshot is missing replica state');
    if (this.replicaRoomEpoch !== snapshot.replication?.epoch)
      this.replicaSelectorSignatures.clear();
    const changed = (key: string, value: unknown): boolean => {
      const signature = JSON.stringify(value);
      if (this.replicaSelectorSignatures.get(key) === signature) return false;
      this.replicaSelectorSignatures.set(key, signature);
      return true;
    };
    this.replicaSnapshot = structuredClone(snapshot);
    this.localPlayerId = player.id;
    if (changed('worldSeed', state.worldSeed))
      this.worldGenerationIdentity = createWorldGenerationIdentity(state.worldSeed);
    this.characterMode = snapshot.presentation?.characterMode ?? 'snake';
    if (!snapshot.replication) this.world.replaceReplicaRooms(structuredClone(state.worldRooms));
    else {
      if (this.replicaRoomEpoch !== snapshot.replication.epoch) {
        this.world.replaceReplicaRooms([]);
        this.replicaRoomRevisions.clear();
        this.replicaRoomEpoch = snapshot.replication.epoch;
      }
      const revisions = snapshot.replication.roomRevisions;
      const changed = state.worldRooms.filter(
        (room) => this.replicaRoomRevisions.get(room.id) !== revisions[room.id],
      );
      this.world.mergeReplicaRooms(structuredClone(changed));
      for (const room of changed) this.replicaRoomRevisions.set(room.id, revisions[room.id]);
    }
    this.snake.restoreBodySnapshot({
      body: player.body,
      roomId: player.roomId,
      direction: player.direction,
    });
    this.snake.score = player.score;
    for (const key of Object.keys(this.snake.flags)) delete this.snake.flags[key];
    Object.assign(this.snake.flags, structuredClone(state.flags));
    if (changed('inventory', [state.inventory, state.equipment])) {
      this.inventory.clear();
      for (const [id, count] of Object.entries(state.inventory)) this.inventory.addItem(id, count);
      for (const id of Object.values(state.equipment)) if (id) this.inventory.equip(id);
    }
    if (changed('quests', state.quests))
      this.questController.restoreReplicaQuestIds({
        offeredId: state.quests.offeredId,
        active: state.quests.active.map((q) => q.id),
        accepted: state.quests.accepted.map((q) => q.id),
        completed: state.quests.completedIds,
      });
    if (changed('special', state.specialState)) this.specialStats.restore(state.specialState);
    if (changed('level', state.levelProgression))
      this.levelProgression = structuredClone(state.levelProgression);
    if (changed('maneuvers', state.flags['maneuvers.state']))
      this.maneuvers.restore(state.flags['maneuvers.state']);
    if (changed('atmosphere', state.atmosphere)) this.atmosphere.hydrate(state.atmosphere);
    if (changed('farming', state.farming)) this.farming.load(state.farming, this.config.grid);
    if (changed('construction', state.construction))
      this.construction.load({
        claims:
          state.construction.claims ?? (state.construction.claim ? [state.construction.claim] : []),
        structures: state.construction.structures,
      });
    this.constructionPlacement = structuredClone(state.construction.placement);
    this.raccoonWeight = state.raccoon.weight;
    this.raccoonHungerTimerMs = state.raccoon.hungerTimerMs;
    this.raccoonBanditMeter = state.raccoon.banditMeter;
    this.raccoonStashedTotal = state.raccoon.stashedTotal;
    if (changed('actors', state.actors))
      this.actors.registry.loadSaveData({
        version: 1,
        actors: Object.fromEntries(state.actors.map((actor) => [actor.id, structuredClone(actor)])),
        knownActorIds: state.actors.map((actor) => actor.id),
        promotedActorIds: [],
        deadActorIds: [],
      });
    this.visitedRooms = new Set(state.generatedRoomIds);
    this.players.clear();
    this.syncPlayerMap();
  }

  /** Builds presentation data without invoking persistence or scene callbacks. */
  getSceneClientState(
    roomIds?: readonly string[],
    onProfile?: (phase: string, durationMs: number) => void,
  ): import('../session/SceneClientState.js').SceneClientState {
    const measure = <T>(phase: string, project: () => T): T => {
      if (!onProfile) return project();
      const startedAt = performance.now();
      try {
        return project();
      } finally {
        onProfile(phase, performance.now() - startedAt);
      }
    };
    const relationshipStates = measure('relationshipStates', () =>
      this.relationshipController.getAllStates(),
    );
    // Collect markers once for this projection. Otherwise every active/accepted
    // quest repeats the same world and staged-quest scan before the map does it again.
    const questMarkers = measure('questMarkers', () => this.collectQuestMapMarkers());
    const describeQuest = (quest: Quest) => ({
      id: quest.id,
      label: quest.label,
      description: quest.description,
      objectives: this.questObjectiveSummariesFromMarkers(quest.id, questMarkers),
      subtasks: this.getQuestSubtasks(quest.id),
    });
    return {
      worldRooms: measure('worldRooms', () =>
        roomIds
          ? roomIds.flatMap((id) => {
              const room = this.world.peekCachedRoom(id);
              return room ? [room] : [];
            })
          : [...this.world.snapshot().values()],
      ),
      specialState: this.specialStats.exportState(),
      levelProgression: this.levelProgression,
      raccoon: {
        weight: this.raccoonWeight,
        hungerTimerMs: this.raccoonHungerTimerMs,
        banditMeter: this.raccoonBanditMeter,
        stashedTotal: this.raccoonStashedTotal,
      },
      worldSeed: this.worldSeed,
      farming: measure('farming', () =>
        this.farming.projection(roomIds ?? [this.snake.currentRoomId], this.localPlayerId),
      ),
      flags: measure('flags', () =>
        roomIds
          ? Object.fromEntries(
              Object.entries(this.snake.flags).filter(
                ([key]) =>
                  !['actors.save', 'events.save', 'rumors.save', 'factions.v2.save'].includes(key),
              ),
            )
          : { ...this.snake.flags },
      ),
      inventory: Object.fromEntries(this.inventory.getAllItems()),
      equipment: Object.fromEntries(this.inventory.getAllEquipped()),
      quests: measure('quests', () => ({
        offeredId: this.getOfferedQuest()?.id,
        active: this.getActiveQuests().map(describeQuest),
        accepted: this.getAcceptedQuests().map(describeQuest),
        completedIds: this.getCompletedQuestIds(),
        markerQuestId: this.getActiveQuestMarkerQuestId(),
        markers: this.selectQuestMapMarkers(questMarkers),
      })),
      special: this.getSpecialStatsView(),
      specialModifiers: this.getSpecialGameplayModifiers(),
      fishingModifiers: this.getFishingSpecialModifiers(),
      relationships: measure('datingCandidates', () => this.getDatingCandidateViews()),
      relationshipStates: Object.fromEntries(relationshipStates.map((state) => [state.id, state])),
      relationshipActions: measure('relationshipActions', () =>
        Object.fromEntries(
          relationshipStates.map(({ id }) => [
            id,
            this.relationshipController.getAvailableChoices(id),
          ]),
        ),
      ),
      profiles: this.getPresentRelationshipProfilesForRoom(),
      atmosphere: this.getAtmosphereState(),
      atmosphereView: this.getAtmosphereForRoom(),
      construction: measure('construction', () => ({
        placement: this.getStructurePlacement(),
        preview: this.previewStructurePlacement(),
        structures: this.placedStructures(),
        claim: this.getRoomClaim(),
        claims: this.getRoomClaims(),
      })),
      actors: measure('actors', () => this.getActorsInCurrentRoom()),
      town: measure('town', () => this.getCurrentTown()),
      cars: this.getCars(),
      followers: this.getFollowers(),
      animalCompanions: this.getAnimalCompanions(),
      artifacts: this.getArtifactViews(),
      maneuver: this.getManeuverState(),
      temperature: this.getPlayerTemperature(),
      radiation: this.getRadiationTimer(),
      karma: this.getKarmaView(),
      emoticons: this.getEmoticonState(),
      modernRun: normalizeModernRunState(this.getFlag('modernRun.state')),
      highlights: normalizeHighlightReelState(this.getFlag('highlightReel.state')),
      expeditions: normalizeExpeditionBoardState(this.getFlag('expeditionBoard.state')),
      synergies: normalizeModernSynergyState(this.getFlag('modernSynergy.state')),
      alchemy: this.getAlchemyState(),
      generatedRoomIds: roomIds ? [...roomIds] : this.getGeneratedRoomIds(),
    };
  }

  private getSnapshotMessages(): string[] {
    const messages: string[] = [];
    const questInteraction = this.getFlag<{ message?: string }>('ui.questInteraction');
    if (questInteraction?.message) {
      messages.push(questInteraction.message);
    }
    const relationshipEvent = this.getFlag<{ message?: string }>('ui.relationshipEvent');
    if (relationshipEvent?.message) {
      messages.push(relationshipEvent.message);
    }
    const itemReward = this.getFlag<{ message?: string }>('ui.itemReward');
    if (itemReward?.message) {
      messages.push(itemReward.message);
    }
    const modernRun = this.getFlag<{ messages?: string[] }>('ui.modernRun');
    if (modernRun?.messages?.length) {
      messages.push(...modernRun.messages);
    }
    const highlightReel = this.getFlag<{ messages?: string[] }>('ui.highlightReel');
    if (highlightReel?.messages?.length) {
      messages.push(...highlightReel.messages);
    }
    const expeditionBoard = this.getFlag<{ messages?: string[] }>('ui.expeditionBoard');
    if (expeditionBoard?.messages?.length) {
      messages.push(...expeditionBoard.messages);
    }
    const modernSynergy = this.getFlag<{ messages?: string[] }>('ui.modernSynergy');
    if (modernSynergy?.messages?.length) {
      messages.push(...modernSynergy.messages);
    }
    return messages;
  }

  setDebugSecondPlayerEnabled(enabled: boolean): void {
    if (!enabled) {
      this.players.delete(this.debugSecondPlayerId);
      this.debugSecondSnake = null;
      this.debugSecondPlayerAlive = false;
      this.debugSecondPlayerStepCount = 0;
      this.debugSecondPlayerDeathReason = undefined;
      this.syncPlayerMap();
      return;
    }
    if (!this.debugSecondSnake) {
      this.debugSecondSnake = new SnakeState(
        this.config.grid,
        this.config.snake,
        this.snake.currentRoomId,
      );
      this.positionDebugSecondSnake();
    }
    this.debugSecondPlayerAlive = true;
    this.debugSecondPlayerDeathReason = undefined;
    this.syncPlayerMap();
  }

  isDebugSecondPlayerEnabled(): boolean {
    return Boolean(this.debugSecondSnake);
  }

  stepDebugPlayers(): DebugPlayerStepResult {
    const roomsChanged = new Set<string>();
    if (!this.debugSecondSnake || !this.debugSecondPlayerAlive) {
      return {
        stepped: false,
        alive: Boolean(this.debugSecondSnake && this.debugSecondPlayerAlive),
        died: false,
        appleEaten: false,
        roomsChanged,
      };
    }
    const previousRoomId = this.debugSecondSnake.currentRoomId;
    this.steerDebugSecondSnake();
    const outcome = this.debugSecondSnake.step({
      getRoom: (roomId) => this.world.getRoom(roomId),
      ensureApple: (roomId, snake, score) => {
        const { changed } = this.apples.ensureApple(roomId, Array.from(snake), score);
        if (changed) {
          roomsChanged.add(roomId);
        }
      },
      getBossManager: () => this.bosses,
    });
    let appleEaten = false;
    let appleTypeId: string | undefined;
    if (outcome.status === 'dead') {
      this.killDebugSecondPlayer(outcome.reason ?? 'unknown');
    } else if (this.isSnakeHeadCollidingWithOtherSnake(this.debugSecondSnake, this.snake)) {
      this.killDebugSecondPlayer('player');
    } else {
      if (outcome.appleEaten) {
        const consumption = this.consumeAppleForDebugSecondSnake();
        appleEaten = consumption.appleEaten;
        appleTypeId = consumption.appleTypeId;
        for (const roomId of consumption.roomsChanged) {
          roomsChanged.add(roomId);
        }
      }
    }
    void previousRoomId; // room tracking handled by caller
    this.debugSecondPlayerStepCount += 1;
    this.syncPlayerMap();
    return {
      stepped: true,
      alive: this.debugSecondPlayerAlive,
      died: !this.debugSecondPlayerAlive,
      deathReason: this.debugSecondPlayerAlive ? undefined : this.debugSecondPlayerDeathReason,
      appleEaten,
      appleTypeId,
      roomsChanged,
    };
  }

  private syncPlayerMap(): void {
    const previous = this.players.get(this.localPlayerId);
    this.players.set(
      this.localPlayerId,
      Object.assign(previous ?? {}, {
        id: this.localPlayerId,
        name: previous?.name ?? 'Player 1',
        snake: this.snake,
        inventory: this.inventory,
        flags: this.snake.flags,
        alive: previous?.alive ?? true,
      }),
    );
    if (this.debugSecondSnake) {
      this.players.set(this.debugSecondPlayerId, {
        id: this.debugSecondPlayerId,
        name: 'Debug Player 2',
        snake: this.debugSecondSnake,
        flags: this.debugSecondSnake.flags,
        alive: this.debugSecondPlayerAlive,
      });
    }
  }

  private positionDebugSecondSnake(): void {
    if (!this.debugSecondSnake) {
      return;
    }
    const roomId = this.snake.currentRoomId;
    const [roomX, roomY] = this.parseRoomCoordinates(roomId);
    const room = this.world.getRoom(roomId);
    const localAnchor = this.findDebugSecondSnakeSpawn(room);
    const anchor = {
      x: roomX * this.config.grid.cols + localAnchor.x,
      y: roomY * this.config.grid.rows + localAnchor.y,
    };
    this.debugSecondSnake.restoreFromSave(
      [anchor, { x: anchor.x - 1, y: anchor.y }, { x: anchor.x - 2, y: anchor.y }],
      { x: 1, y: 0 },
      roomId,
      3,
    );
  }

  private findDebugSecondSnakeSpawn(room: RoomSnapshot): Vector2Like {
    const [roomX, roomY] = this.parseRoomCoordinates(room.id);
    const localPlayerHead = this.snake.head
      ? {
          x: this.snake.head.x - roomX * this.config.grid.cols,
          y: this.snake.head.y - roomY * this.config.grid.rows,
        }
      : { x: 5, y: 12 };
    const candidates: Vector2Like[] = [
      { x: localPlayerHead.x + 6, y: localPlayerHead.y },
      { x: localPlayerHead.x + 5, y: localPlayerHead.y + 2 },
      { x: localPlayerHead.x + 5, y: localPlayerHead.y - 2 },
      { x: this.config.grid.cols - 6, y: this.config.grid.rows - 6 },
      { x: this.config.grid.cols - 8, y: 6 },
      { x: 8, y: this.config.grid.rows - 6 },
      { x: Math.floor(this.config.grid.cols / 2), y: Math.floor(this.config.grid.rows / 2) },
    ];
    for (const candidate of candidates) {
      if (this.canPlaceDebugSecondSnakeAt(room, candidate)) {
        return candidate;
      }
    }
    for (let y = 3; y < this.config.grid.rows - 3; y += 1) {
      for (let x = 3; x < this.config.grid.cols - 3; x += 1) {
        const candidate = { x, y };
        if (this.canPlaceDebugSecondSnakeAt(room, candidate)) {
          return candidate;
        }
      }
    }
    return { x: localPlayerHead.x, y: localPlayerHead.y };
  }

  private canPlaceDebugSecondSnakeAt(room: RoomSnapshot, localHead: Vector2Like): boolean {
    const body = [
      localHead,
      { x: localHead.x - 1, y: localHead.y },
      { x: localHead.x - 2, y: localHead.y },
    ];
    return body.every((segment) => this.isDebugSecondSnakeLocalTileOpen(room, segment));
  }

  private isDebugSecondSnakeLocalTileOpen(room: RoomSnapshot, local: Vector2Like): boolean {
    if (
      local.x < 0 ||
      local.y < 0 ||
      local.x >= this.config.grid.cols ||
      local.y >= this.config.grid.rows
    ) {
      return false;
    }
    const tile = room.layout[local.y]?.[local.x];
    return Boolean(tile && tile !== '#' && tile !== '~' && !isBlockingTownTile(tile));
  }

  private steerDebugSecondSnake(): void {
    if (!this.debugSecondSnake) {
      return;
    }
    const snake = this.debugSecondSnake;
    const room = this.world.getRoom(snake.currentRoomId);
    const head = snake.bodySegments[0];
    if (!head) {
      return;
    }
    const [roomX, roomY] = this.parseRoomCoordinates(snake.currentRoomId);
    const apple = this.apples.getSnapshot(snake.currentRoomId)?.position;
    const appleWorld = apple
      ? {
          x: roomX * this.config.grid.cols + apple.x,
          y: roomY * this.config.grid.rows + apple.y,
        }
      : null;
    const preferred = appleWorld
      ? [
          { x: Math.sign(appleWorld.x - head.x), y: 0 },
          { x: 0, y: Math.sign(appleWorld.y - head.y) },
        ]
      : [];
    const fallback =
      this.debugSecondPlayerStepCount % 16 < 8
        ? [
            { x: 1, y: 0 },
            { x: 0, y: 1 },
            { x: -1, y: 0 },
            { x: 0, y: -1 },
          ]
        : [
            { x: 0, y: -1 },
            { x: 1, y: 0 },
            { x: 0, y: 1 },
            { x: -1, y: 0 },
          ];
    const directions = [...preferred, ...fallback].filter(
      (direction) => direction.x !== 0 || direction.y !== 0,
    );
    const next = directions.find((direction) =>
      this.isDebugSecondSnakeDirectionOpen(room, snake, direction),
    );
    if (next) {
      snake.setDirection(next.x, next.y);
    }
  }

  private isDebugSecondSnakeDirectionOpen(
    room: RoomSnapshot,
    snake: SnakeState,
    direction: Vector2Like,
  ): boolean {
    const head = snake.bodySegments[0];
    if (!head) {
      return false;
    }
    const [roomX, roomY] = this.parseRoomCoordinates(snake.currentRoomId);
    const next = { x: head.x + direction.x, y: head.y + direction.y };
    const localX = next.x - roomX * this.config.grid.cols;
    const localY = next.y - roomY * this.config.grid.rows;
    if (
      localX < 0 ||
      localY < 0 ||
      localX >= this.config.grid.cols ||
      localY >= this.config.grid.rows
    ) {
      return false;
    }
    const tile = room.layout[localY]?.[localX];
    if (!tile || isBlockingTownTile(tile)) {
      return false;
    }
    return !snake.bodySegments.some((segment) => segment.x === next.x && segment.y === next.y);
  }

  private consumeAppleForDebugSecondSnake(): {
    appleEaten: boolean;
    appleTypeId?: string;
    roomsChanged: Set<string>;
  } {
    const roomsChanged = new Set<string>();
    if (!this.debugSecondSnake) {
      return { appleEaten: false, roomsChanged };
    }
    const head = this.debugSecondSnake.bodySegments[0];
    if (!head) {
      return { appleEaten: false, roomsChanged };
    }
    const roomId = this.debugSecondSnake.currentRoomId;
    const consumption = this.apples.handleConsumption(
      roomId,
      this.debugSecondSnake.directionVector,
      false,
      this.worldToLocal(roomId, head),
    );
    if (!consumption.changed && !consumption.typeId) {
      return { appleEaten: false, roomsChanged };
    }
    if (consumption.fatal) {
      this.killDebugSecondPlayer('shielded');
      return { appleEaten: false, appleTypeId: consumption.typeId, roomsChanged };
    }

    this.debugSecondSnake.addScore(Math.max(0, consumption.rewards.bonusScore));
    this.debugSecondSnake.grow(Math.max(0, consumption.rewards.growth - 1));
    const spawn = this.apples.ensureApple(
      roomId,
      [...Array.from(this.snake.bodySegments), ...Array.from(this.debugSecondSnake.bodySegments)],
      this.debugSecondSnake.score,
    );
    roomsChanged.add(roomId);
    if (spawn.changed) {
      roomsChanged.add(roomId);
    }
    return { appleEaten: true, appleTypeId: consumption.typeId, roomsChanged };
  }

  private killDebugSecondPlayer(reason: string): void {
    this.debugSecondPlayerAlive = false;
    this.debugSecondPlayerDeathReason = reason;
    if (this.debugSecondSnake) {
      this.debugSecondSnake.flags['debug.deathReason'] = reason;
    }
  }

  private isSnakeHeadCollidingWithOtherSnake(
    movingSnake: SnakeState | null,
    otherSnake: SnakeState | null,
  ): boolean {
    const head = movingSnake?.bodySegments[0];
    if (!head || !otherSnake) {
      return false;
    }
    return otherSnake.bodySegments.some((segment) => segment.x === head.x && segment.y === head.y);
  }

  actionStep(paused: boolean, options: { advanceBombs?: boolean } = {}): StepResult {
    const roomsChanged = new Set<string>();
    const previousRoom = this.snake.currentRoomId;
    const previousHead = this.snake.bodySegments[0] ? { ...this.snake.bodySegments[0] } : undefined;
    const appleBeforeStep = this.apples.getSnapshot(this.snake.currentRoomId);
    if (!paused) {
      this.normalizationTick += 1;
      advanceNormalizationTick(this.normalizationState);
    }
    if (paused) {
      return this.createNoopActionStepResult(appleBeforeStep, roomsChanged);
    }
    this.setFlag('traversal.ladderReturnRoomId', undefined);
    if (this.constructionPlacement) {
      return this.createNoopActionStepResult(appleBeforeStep, roomsChanged);
    }

    this.reconcileSwimmingEquipmentFlag();
    this.syncBuoyancyBudget();
    const lethalStep = this.getImminentLethalStep();
    if (lethalStep) {
      if (this.lethalStepHoldKey === lethalStep.key) {
        this.lethalStepHoldTicks += 1;
      } else {
        this.lethalStepHoldKey = lethalStep.key;
        this.lethalStepHoldTicks = 1;
        this.lethalStepHoldGraceTicks = lethalStep.graceTicks;
      }
      if (this.lethalStepHoldTicks <= this.lethalStepHoldGraceTicks) {
        this.snake.commitQueuedDirectionWithoutMoving();
        return this.createNoopActionStepResult(appleBeforeStep, roomsChanged);
      }
      this.lethalStepHoldKey = null;
      this.lethalStepHoldTicks = 0;
      this.lethalStepHoldGraceTicks = 0;
    } else {
      this.lethalStepHoldKey = null;
      this.lethalStepHoldTicks = 0;
      this.lethalStepHoldGraceTicks = 0;
    }

    const preStepDeathReason = this.preSnakeStep(
      previousRoom,
      roomsChanged,
      options.advanceBombs !== false,
    );
    if (preStepDeathReason) {
      return this.createDeathStepResult(preStepDeathReason, {
        roomsChanged,
        roomHasChanged: false,
        appleEaten: false,
        appleSnapshot: appleBeforeStep,
        appleStateChanged: roomsChanged.has(previousRoom),
      });
    }
    if (this.cavesRuntime.tickTimer(roomsChanged)) {
      return this.createAliveStepResult({
        appleEaten: false,
        appleSnapshot: appleBeforeStep,
        appleStateChanged: roomsChanged.has(previousRoom),
        roomsChanged,
        roomHasChanged: true,
      });
    }

    const preSnakeDeath = this.checkPreSnakeBossDeath(appleBeforeStep, roomsChanged, previousRoom);
    if (preSnakeDeath) {
      return preSnakeDeath;
    }

    let outcome = this.snakeStep(roomsChanged);
    const steppedHead = this.snake.bodySegments[0];
    if (outcome.status === 'alive' && previousHead && steppedHead) {
      getDebugBus()?.emit({
        type: 'snake.step',
        category: 'snake',
        verbosity: 'trace',
        roomId: this.snake.currentRoomId,
        data: {
          previousPosition: previousHead,
          newPosition: { x: steppedHead.x, y: steppedHead.y },
          direction: this.snake.directionVector,
          snakeLength: this.getSnakeLength(),
          previousRoomId: previousRoom,
          roomId: this.snake.currentRoomId,
          movementSource: 'simulation-step',
        },
      });
    }
    if (outcome.status === 'alive') {
      this.cavesRuntime.handleHeadTransition(previousRoom, roomsChanged);
      this.handleLayerTransitionAtHead(previousRoom, roomsChanged);
    }

    const roomHasChanged = previousRoom !== this.snake.currentRoomId;
    if (roomHasChanged) {
      this.handlePlayerRoomTransition(previousRoom, this.snake.currentRoomId, {
        mode: 'snake',
        direction: this.snake.directionVector,
      });
    }

    if (
      outcome.status === 'alive' &&
      this.getPlayers().some(
        (player) =>
          player.id !== this.localPlayerId &&
          isPlayerInWorld(player) &&
          player.snake.currentRoomId === this.snake.currentRoomId &&
          this.isSnakeHeadCollidingWithOtherSnake(this.snake, player.snake),
      )
    ) {
      this.markDeathAtCurrentHead('self');
      outcome = { status: 'dead', reason: 'self', appleEaten: false };
    }

    if (outcome.status === 'dead') {
      const killedByAngel = this.getFlag<string>('internal.killedByBossKind') === 'angel';
      const insultedAngelActive = Boolean(this.getFlag<boolean>('boss.insultedAngel'));
      if (
        killedByAngel ||
        insultedAngelActive ||
        !this.tryFortitudePhoenix(outcome, roomsChanged, previousRoom)
      ) {
        return this.createDeathStepResult(outcome.reason, {
          roomsChanged,
          roomHasChanged,
          appleEaten: false,
          appleSnapshot: appleBeforeStep,
          appleStateChanged: roomsChanged.has(previousRoom),
        });
      }
      outcome = { status: 'alive', reason: undefined, appleEaten: false };
    }

    this.handleManeuverOrdinaryStep();

    if (this.tryActivateQuestTeleporterAtHead()) {
      roomsChanged.add(this.snake.currentRoomId);
    }

    const updatedSnake = Array.from(this.snake.bodySegments);
    const currentHead = updatedSnake[0];
    // UI: Turn skid when direction changes
    const previous = this.getFlag<{ direction?: Vector2Like }>('internal.previousSnapshot');
    const currDir = this.snake.directionVector;
    this.handleMomentumStep(previous?.direction ?? currDir, currDir);
    if (
      previous?.direction &&
      (previous.direction.x !== currDir.x || previous.direction.y !== currDir.y) &&
      currentHead
    ) {
      this.setFlag('ui.turnSkid', {
        x: currentHead.x,
        y: currentHead.y,
        roomId: this.snake.currentRoomId,
        dx: currDir.x,
        dy: currDir.y,
      });
    }

    const lastTail = this.getFlag<{ x: number; y: number; roomId?: string }>(
      'internal.lastRemovedTail',
    );
    if (
      lastTail &&
      (this.getFlag<boolean>('geometry.masonryEnabled') ||
        this.getFlag<boolean>('equipment.masonryEnabled'))
    ) {
      this.applyMasonry(lastTail, updatedSnake, roomsChanged);
    }
    this.setFlag('internal.lastRemovedTail', undefined);

    const wallEaten = this.getFlag<{ x: number; y: number; roomId: string }>('geometry.wallEaten');
    if (wallEaten) {
      this.handleWallEaten(wallEaten, roomsChanged);
      this.setFlag('geometry.wallEaten', undefined);
    }

    if (currentHead) {
      this.stepFootballs(currentHead, roomsChanged);
    }

    if (this.getFlag<boolean>('geometry.faultLineEnabled') && currentHead) {
      this.applyFaultLine(currentHead, roomsChanged);
    }

    // UI: Wall graze — spark if moving adjacent to a wall in move direction
    if (currentHead) {
      const dir = this.snake.directionVector;
      const info = this.resolveRoomPosition({ x: currentHead.x, y: currentHead.y });
      if (info) {
        const { roomId, localX, localY } = info;
        const room = this.world.getRoom(roomId);
        let nx = 0,
          ny = 0;
        if (dir.x !== 0) {
          const tx = localX + dir.x;
          if (tx >= 0 && tx < this.config.grid.cols) {
            const t = room.layout[localY]?.[tx];
            if (this.isSolidTile(t)) {
              nx = dir.x;
              ny = 0;
            }
          }
        } else if (dir.y !== 0) {
          const ty = localY + dir.y;
          if (ty >= 0 && ty < this.config.grid.rows) {
            const t = room.layout[ty]?.[localX];
            if (this.isSolidTile(t)) {
              nx = 0;
              ny = dir.y;
            }
          }
        }
        if (nx !== 0 || ny !== 0) {
          this.setFlag('ui.wallGraze', { x: currentHead.x, y: currentHead.y, roomId, nx, ny });
        }
      }
    }

    let appleStateChanged = roomsChanged.has(this.snake.currentRoomId);
    let appleSnapshot = this.apples.getSnapshot(this.snake.currentRoomId);
    let appleRewards: AppleConsumptionResult['rewards'] | undefined;
    let appleWorldPosition: Vector2Like | null = null;
    let appleEaten = false;
    let appleTypeId: string | undefined;
    let consumedSpawnId: number | undefined;

    if (outcome.appleEaten) {
      const appleTransactionId = createDebugTransactionId('apple');
      const scoreBeforeApple = this.getScore();
      const lengthBeforeApple = this.getSnakeLength();
      const progressionBeforeApple = getLevelProgressionView(this.levelProgression);
      appleEaten = true;
      const phasePowerupActive = Boolean(
        this.powerupState?.kind === 'phase' && this.powerupState.remaining > 0,
      );
      let consumption = this.apples.handleConsumption(
        this.snake.currentRoomId,
        this.snake.directionVector,
        phasePowerupActive,
        this.worldToLocal(this.snake.currentRoomId, currentHead),
      );
      if (consumption.fatal) {
        if (this.isImmortal()) {
          consumption = this.apples.handleConsumption(
            this.snake.currentRoomId,
            this.snake.directionVector,
            true,
            this.worldToLocal(this.snake.currentRoomId, currentHead),
          );
        } else if (
          this.tryFortitudePhoenix(
            { status: 'dead', reason: 'shielded' },
            roomsChanged,
            previousRoom,
          )
        ) {
          return this.createAliveStepResult({
            appleEaten: true,
            appleSnapshot: appleBeforeStep,
            appleStateChanged: true,
            roomsChanged,
            roomHasChanged,
            appleTypeId,
          });
        } else {
          this.markDeathAtCurrentHead('shielded');
          return this.createDeathStepResult('shielded', {
            roomsChanged,
            roomHasChanged,
            appleEaten: true,
            appleSnapshot: appleBeforeStep,
            appleStateChanged: true,
          });
        }
      }

      appleRewards = consumption.rewards;
      appleWorldPosition = consumption.worldPosition ?? null;
      appleStateChanged = appleStateChanged || consumption.changed;
      appleTypeId = consumption.typeId;
      consumedSpawnId = consumption.consumedSpawnId;

      const nowMs = Number(this.getFlag<number>('timeMs') ?? 0);
      const lastAppleMs = Number(
        this.getFlag<number>('lastAppleTimeMs') ?? Number.NEGATIVE_INFINITY,
      );
      const streakWindowMs = 1500;
      const streak =
        nowMs - lastAppleMs <= streakWindowMs
          ? Number(this.getFlag<number>('appleStreak') ?? 0) + 1
          : 1;
      const best = Math.max(Number(this.getFlag<number>('appleStreakMax') ?? 0), streak);
      this.setFlag('appleStreak', streak);
      this.setFlag('appleStreakMax', best);
      this.setFlag('lastAppleTimeMs', nowMs);
      this.applyModernRunEvent(
        {
          kind: 'apple',
          appleTypeId,
          streak,
          roomId: this.snake.currentRoomId,
          nowMs,
        },
        { roomsChanged },
      );

      if (this.isRaccoonMode()) {
        const weightGain = Math.max(1, consumption.rewards.growth);
        const previousWeight = this.raccoonWeight;
        const previousTier = this.getRaccoonWeightTierLabel();
        this.addRaccoonWeight(weightGain);
        this.restoreRaccoonHungerForPickup();
        this.addRaccoonBanditForage();
        const nextTier = this.getRaccoonWeightTierLabel();
        const nextThreshold = this.getNextRaccoonWeightThreshold();
        const crossedThreshold = this.config.character.raccoon.weightTiers
          .map((tier) => tier.minWeight)
          .filter((threshold) => threshold > 0)
          .some((threshold) => threshold > previousWeight && threshold <= this.raccoonWeight);
        this.setFlag('ui.raccoonForageFeedback', {
          weightGain,
          weight: this.raccoonWeight,
          nextThreshold,
          tierChanged: crossedThreshold,
          tierLabel: nextTier,
          message:
            previousTier !== nextTier
              ? `Raccoon load: +${weightGain} weight. ${nextTier} pace.`
              : `Raccoon load: +${weightGain} weight${nextThreshold ? ` (${this.raccoonWeight}/${nextThreshold})` : ''}.`,
        });
      } else {
        const cheatMultiplier = Math.max(
          1,
          Number(this.getFlag<number>('cheat.appleScoreMultiplier') ?? 1),
        );
        const orangeJuiceMultiplier = Math.max(
          1,
          Number(this.getFlag<number>('status.orangeJuiceScoreMult') ?? 1),
        );
        const radioMultiplier = Math.max(
          1,
          Number(this.getFlag<number>('radio.appleScoreMultiplier') ?? 1),
        );
        const appleScoreMultiplier = cheatMultiplier * orangeJuiceMultiplier * radioMultiplier;
        const appleScorePenalty = Math.max(
          0,
          Number(this.getFlag<number>('equipment.appleScorePenalty') ?? 0),
        );
        const lengthScoreMultiplier = this.calculateAppleLengthScoreMultiplier();
        const baseAppleScore = Math.max(0, consumption.rewards.bonusScore - appleScorePenalty);
        const appleScore = this.applyLengthScoreMultiplier(baseAppleScore, lengthScoreMultiplier);
        if (appleScore > 0) {
          this.addScore(appleScore * appleScoreMultiplier, undefined, appleTransactionId);
        }
      }
      const libertyAppleBonus = Number(this.getFlag<number>('liberty.nextAppleBonus') ?? 0);
      if (libertyAppleBonus > 0) {
        this.setFlag('liberty.nextAppleBonus', undefined);
        if (!this.isRaccoonMode()) {
          this.addScore(libertyAppleBonus, undefined, appleTransactionId);
          this.setFlag('ui.questInteraction', {
            message: `Liberty sparkle bonus: +${libertyAppleBonus} score.`,
          });
        }
      }

      const extraGrowth = this.isRaccoonMode() ? 0 : Math.max(0, consumption.rewards.growth - 1);
      if (extraGrowth > 0) {
        this.snake.grow(extraGrowth);
      }

      if (isCaveRoomId(this.snake.currentRoomId)) {
        appleSnapshot = this.cavesRuntime.handleAppleEaten(roomsChanged);
        appleStateChanged = true;
      } else {
        const spawn = this.apples.spawnApple(
          this.snake.currentRoomId,
          Array.from(this.snake.bodySegments),
          this.snake.score,
        );
        if (spawn.changed) {
          appleStateChanged = true;
        }
        appleSnapshot = spawn.snapshot;
      }

      const seismicRadius =
        (this.getFlag<number>('geometry.seismicPulseRadius') ?? 0) +
        (this.getFlag<number>('equipment.seismicPulseRadiusBonus') ?? 0);
      if (seismicRadius > 0 && currentHead) {
        this.triggerSeismicPulse(currentHead, seismicRadius, roomsChanged);
      }
      if (
        (this.getFlag<boolean>('geometry.collapseControlEnabled') ||
          this.getFlag<boolean>('equipment.collapseControlEnabled')) &&
        currentHead
      ) {
        this.triggerCollapseControl(currentHead, updatedSnake, roomsChanged);
      }
      this.rechargeTerraShield();
      this.handleFortitudeOnApple();
      this.handleGrowthOnApple(roomsChanged);
      getDebugBus()?.emit({
        type: 'apple.consumed',
        category: 'apple',
        verbosity: 'normal',
        roomId: this.snake.currentRoomId,
        transactionId: appleTransactionId,
        data: {
          appleId: appleBeforeStep
            ? `${appleBeforeStep.roomId}:${appleBeforeStep.position.x},${appleBeforeStep.position.y}:${appleBeforeStep.typeId}`
            : undefined,
          appleKind: appleTypeId,
          position: appleWorldPosition,
          roomId: this.snake.currentRoomId,
          scoreBefore: scoreBeforeApple,
          scoreAfter: this.getScore(),
          xpBefore: progressionBeforeApple.lifetimeScore,
          xpAfter: getLevelProgressionView(this.levelProgression).lifetimeScore,
          snakeLengthBefore: lengthBeforeApple,
          snakeLengthAfter: this.getSnakeLength(),
          appliedEffects: appleRewards,
          scoreAwarded: Math.max(0, this.getScore() - scoreBeforeApple),
          xpAwarded: Math.max(
            0,
            getLevelProgressionView(this.levelProgression).lifetimeScore -
              progressionBeforeApple.lifetimeScore,
          ),
          growth: {
            requestedGrowth: consumption.rewards.growth,
            baseGrowthRetainedByStep: this.isRaccoonMode() ? 0 : 1,
            immediateExtraGrowthApplied: extraGrowth,
            totalLengthDelta: this.getSnakeLength() - lengthBeforeApple,
          },
          rewardTransaction: {
            transactionId: appleTransactionId,
            scoreDelta: this.getScore() - scoreBeforeApple,
            xpDelta:
              getLevelProgressionView(this.levelProgression).lifetimeScore -
              progressionBeforeApple.lifetimeScore,
            lengthDelta: this.getSnakeLength() - lengthBeforeApple,
          },
        },
      });
    }

    // Treasure pickup: collect and grant a random item
    if (currentHead) {
      const room = this.world.getRoom(this.snake.currentRoomId);
      const local = this.worldToLocal(this.snake.currentRoomId, currentHead);
      const localX = local.x;
      const localY = local.y;
      if (room.treasure && room.treasure.x === localX && room.treasure.y === localY) {
        if (room.cave?.lockedReward && this.enemies.getEnemiesInRoom(room.id).length > 0) {
          this.setFlag('ui.questInteraction', {
            message: 'The cave chest is sealed until the den is clear.',
          });
        } else {
          let awardedName: string | undefined;
          let awardedId: string | undefined;
          if (room.cave) {
            awardedId = this.cavesRuntime.pickRewardId(room.cave.templateId, `chest:${room.id}`);
            this.addItem(awardedId, 1);
            awardedName = getItem(awardedId)?.name ?? awardedId;
          } else if (this._rng() < 0.3 && CARD_SHOP_OFFERS.length > 0) {
            const cardId = this.pickRandomCardId();
            const card = getCardDefinition(cardId);
            this.addCardToCollection(cardId, 1);
            awardedName = `${card.name} card`;
            awardedId = `card:${card.id}`;
          } else if (CHEST_LOOT_ITEMS.length > 0) {
            const idx = Math.floor(this._rng() * CHEST_LOOT_ITEMS.length);
            const awarded =
              CHEST_LOOT_ITEMS[Math.max(0, Math.min(CHEST_LOOT_ITEMS.length - 1, idx))];
            this.addItem(awarded.id, 1);
            awardedName = awarded.name;
            awardedId = awarded.id;
          }
          // Score bonus for treasure pickup
          this.addScore(5);
          this.applyModernRunEvent({ kind: 'treasure', roomId: this.snake.currentRoomId });
          this.world.setTreasure(this.snake.currentRoomId, undefined);
          roomsChanged.add(this.snake.currentRoomId);
          const treasureCount = Number(this.getFlag<number>('treasurePicked') ?? 0);
          this.setFlag('treasurePicked', treasureCount + 1);
          // Notify UI for juice + hint
          this.setFlag('loot.itemPicked', {
            head: currentHead,
            itemName: awardedName,
            itemId: awardedId,
          });
          // Treasure-specific pickup FX at the pickup tile
          this.setFlag('ui.treasurePickup', {
            x: currentHead.x,
            y: currentHead.y,
            roomId: this.snake.currentRoomId,
          });
          this.cavesRuntime.markRewardClaimed(room.id);
          if (room.cave?.templateId === 'echoMaze') {
            this.cavesRuntime.exit(roomsChanged, 'reward');
          }
        }
      }
      // Powerup pickup: instant short effect
      if (room.powerup && room.powerup.x === localX && room.powerup.y === localY) {
        const kind = room.powerup.kind;
        const duration = 300; // ~30s at 100ms base tick
        this.world.setPowerup(this.snake.currentRoomId, undefined);
        roomsChanged.add(this.snake.currentRoomId);
        const powerupCount = Number(this.getFlag<number>('powerupsPicked') ?? 0);
        this.setFlag('powerupsPicked', powerupCount + 1);
        if (kind === 'gun') {
          this.inventory.addItem('weapon-revolver', 1);
          const gunItem = getItem('weapon-revolver');
          if (gunItem && !this.inventory.getEquipped('weapon')) {
            this.inventory.equip(gunItem);
          }
          this.setFlag('equipment.gunEnabled', true);
          this.setFlag('equipment.activeTool', 'gun');
          this.setFlag('loot.itemPicked', {
            head: currentHead,
            itemName: 'Pilgrim Revolver',
            itemId: 'weapon-revolver',
          });
        } else if (kind === 'phase') {
          const bonus = Number(this.getFlag<number>('equipment.invulnerabilityBonus') ?? 0);
          const inv = Math.max(
            Number(this.getFlag<number>('fortitude.invulnerabilityTicks') ?? 0),
            duration + Math.max(0, Math.floor(bonus)),
          );
          this.setFlag('fortitude.invulnerabilityTicks', inv);
        } else if (kind === 'smite') {
          this.setFlag('powerup.smiteTicks', duration);
        }
        if (kind !== 'gun') {
          this.powerupState = { kind, remaining: duration, total: duration };
          this.setFlag('powerup.active', { kind, remaining: duration, total: duration });
        }
        this.setFlag('ui.powerupPickup', {
          x: currentHead.x,
          y: currentHead.y,
          roomId: this.snake.currentRoomId,
          kind,
        });
      }
      const lakeReward = room.cave?.lakeRewards?.find(
        (reward) => reward.x === localX && reward.y === localY,
      );
      if (lakeReward) {
        this.cavesRuntime.claimLakeReward(room.id, lakeReward.id, currentHead);
        roomsChanged.add(room.id);
      }
    }

    if (appleStateChanged) {
      roomsChanged.add(this.snake.currentRoomId);
    }

    if (currentHead) {
      const enemyEat = this.enemies.consumeEnemyAt(this.snake.currentRoomId, currentHead);
      if (enemyEat.eaten) {
        this.setFlag('achievement.enemyDefeated', {
          enemyId: enemyEat.enemy?.id ?? 'unknown-enemy',
          method: 'eaten',
        });
        if (enemyEat.enemy) {
          this.markEnemyActorDefeated(enemyEat.enemy);
          this.noteBanditRaidDefeat(enemyEat.enemy, true);
        }
        const eatenName = enemyEat.enemy?.name;
        const eatenHumanoid = this.isHostileHumanoidEnemy(enemyEat.enemy);
        const eatenActorId =
          enemyEat.enemy?.actorId ??
          (enemyEat.enemy
            ? actorIdForEnemy(this.snake.currentRoomId, enemyEat.enemy.id)
            : undefined);
        if (enemyEat.enemy && eatenActorId) {
          this.actors.registry.ensureEnemyActor({
            actorId: eatenActorId,
            enemyId: enemyEat.enemy.id,
            roomId: this.snake.currentRoomId,
            name: eatenName,
            encounterKind: enemyEat.enemy.encounterKind,
            currentHearts: 0,
            maxHearts: enemyEat.enemy.maxHearts,
            createdAtRoomNumber: this.getRoomsVisitedCount(),
          });
        }
        const healed = eatenHumanoid ? this.healPlayer(1) : 0;
        this.addScore(eatenHumanoid ? 6 : 3);
        this.applyModernRunEvent({
          kind: 'enemy',
          roomId: this.snake.currentRoomId,
          humanoid: eatenHumanoid,
        });
        if (this.isRaccoonMode()) {
          const weightGain = 5;
          const previousWeight = this.raccoonWeight;
          this.addRaccoonWeight(weightGain);
          const nextThreshold = this.getNextRaccoonWeightThreshold();
          const crossedThreshold = this.config.character.raccoon.weightTiers
            .map((tier) => tier.minWeight)
            .filter((threshold) => threshold > 0)
            .some((threshold) => threshold > previousWeight && threshold <= this.raccoonWeight);
          this.setFlag('ui.raccoonForageFeedback', {
            weightGain,
            weight: this.raccoonWeight,
            nextThreshold,
            tierChanged: crossedThreshold,
            tierLabel: this.getRaccoonWeightTierLabel(),
          });
        } else {
          this.snake.grow(5);
        }
        this.setFlag('ui.enemyEaten', {
          x: currentHead.x,
          y: currentHead.y,
          roomId: this.snake.currentRoomId,
          name: eatenName,
          kind: enemyEat.enemy?.encounterKind,
          healed,
        });
        if (enemyEat.enemy && eatenActorId) {
          this.emitWorldEvent({
            type: eatenHumanoid ? 'humanoid-eaten' : 'enemy-defeated',
            roomId: this.snake.currentRoomId,
            targetActorIds: [eatenActorId],
            severity: eatenHumanoid ? 65 : 28,
            loudness: eatenHumanoid ? 45 : 20,
            tags: [
              'combat',
              'eaten',
              enemyEat.enemy.encounterKind ?? 'enemy',
              ...(enemyEat.enemy.id.startsWith('npc-hostile:raidBandit-')
                ? ['bandit', 'raid']
                : []),
              ...(eatenHumanoid ? ['hostile-kill', 'healing', 'humanoid'] : []),
            ],
            summary: eatenName
              ? `${eatenName} was eaten.`
              : eatenHumanoid
                ? 'A hostile person was eaten.'
                : 'An enemy was defeated.',
            createdAtRoomNumber: this.getRoomsVisitedCount(),
            data: {
              enemyId: enemyEat.enemy.id,
              encounterKind: enemyEat.enemy.encounterKind,
              healed,
            },
          });
        }
        const relationshipId = this.getRelationshipIdFromHostileNpc(enemyEat.enemy?.id);
        if (relationshipId) {
          this.removeNpcBody(relationshipId);
          const event = this.relationshipController.recordEaten(
            relationshipId,
            this.getRoomsVisitedCount(),
          );
          this.markRelationshipActorDead(event.state, 'eaten');
          if (event.ok) {
            this.setFlag('ui.relationshipEvent', {
              title: event.title,
              message: event.message,
              color: event.color,
            });
          }
        } else if (eatenHumanoid && eatenName) {
          this.setFlag('ui.questInteraction', { message: `${eatenName} has been eaten by you.` });
        }
      } else {
        const harmfulEnemy = this.enemies.getHarmfulOccupantAt(
          this.snake.currentRoomId,
          currentHead,
        );
        if (harmfulEnemy && !hasCollisionInvulnerability(this.snake.flags)) {
          const deathReason = harmfulEnemy.encounterKind === 'shark' ? 'shark' : 'boss';
          if (
            this.tryFortitudePhoenix(
              { status: 'dead', reason: deathReason === 'shark' ? 'boss' : deathReason },
              roomsChanged,
              previousRoom,
            )
          ) {
            return this.createAliveStepResult({
              appleEaten,
              appleRewards,
              appleWorldPosition,
              appleSnapshot,
              appleStateChanged,
              roomsChanged,
              roomHasChanged,
              appleTypeId,
            });
          }
          this.markDeathAtCurrentHead(deathReason);
          return this.createDeathStepResult(deathReason, {
            roomsChanged,
            roomHasChanged,
            appleEaten,
            appleRewards,
            appleWorldPosition,
            appleSnapshot,
            appleStateChanged,
          });
        }
      }
    }

    if (currentHead) {
      const animalResult = this.animals.handleSnakeOverlap(
        this.snake.currentRoomId,
        currentHead,
        this.snake.directionVector,
        this.canHuntHarmlessAnimals(),
        (animalType) => {
          const tameInfo = getTameInfo(animalType);
          return Boolean(
            tameInfo &&
            this.getScore() >= tameInfo.tameScore &&
            this.inventory.getItemCount(tameInfo.requiredItem) > 0,
          );
        },
      );
      if (animalResult.damaged) {
        if (!this.isImmortal()) {
          const damagingAnimal = animalResult.damagingAnimal;
          const collisionEntity: CollisionEntityDebug = damagingAnimal
            ? {
                category: 'animal',
                id: damagingAnimal.id,
                kind: damagingAnimal.type,
                position: damagingAnimal.position,
                collisionPosition: this.worldToLocal(this.snake.currentRoomId, currentHead),
              }
            : {
                category: 'unknown-creature',
                id: 'unknown-creature',
                kind: 'unknown-creature',
                collisionPosition: this.worldToLocal(this.snake.currentRoomId, currentHead),
              };
          this.setFlag('internal.lastCollisionEntity', {
            ...collisionEntity,
          });
          this.markDeathAtCurrentHead('predator-collision');
          if (
            this.tryFortitudePhoenix(
              { status: 'dead', reason: 'predator-collision' },
              roomsChanged,
              previousRoom,
            )
          ) {
            return this.createAliveStepResult({
              appleEaten,
              appleRewards,
              appleWorldPosition,
              appleSnapshot,
              appleStateChanged,
              roomsChanged,
              roomHasChanged,
              appleTypeId,
            });
          }
          return this.createDeathStepResult('predator-collision', {
            roomsChanged,
            roomHasChanged,
            appleEaten,
            appleRewards,
            appleWorldPosition,
            appleSnapshot,
            appleStateChanged,
          });
        }
      }
      if (animalResult.hunted) {
        this.awardHuntedAnimal(animalResult.huntedAnimal, currentHead);
      }
      if (animalResult.startleCount > 0) {
        this.setFlag('ui.animalStartled', {
          x: currentHead.x,
          y: currentHead.y,
          roomId: this.snake.currentRoomId,
        });
      }
      if (animalResult.tamed) {
        const tamable = animalResult.tamableAnimal;
        const definition = tamable ? AnimalRegistry.getDefinition(tamable.type) : undefined;
        const tameInfo = tamable ? getTameInfo(tamable.type) : null;
        this.setFlag('ui.animalTamable', {
          animalId: tamable?.id,
          animalType: tamable?.type,
          animalName: definition?.name,
          requiredItem: tameInfo?.requiredItem,
          requiredScore: tameInfo?.tameScore,
          x: currentHead.x,
          y: currentHead.y,
          roomId: this.snake.currentRoomId,
        });
      }
    }

    const statusStepResult = this.statusStepPhase({
      roomsChanged,
      previousRoom,
      roomHasChanged,
      appleEaten,
      appleRewards,
      appleWorldPosition,
      appleSnapshot,
      appleStateChanged,
    });
    if (statusStepResult) {
      return statusStepResult;
    }

    const questsCompleted = this.questController.handleCompletions(this);
    for (const quest of questsCompleted) {
      this.emitWorldEvent({
        type: 'quest-completed',
        roomId: this.snake.currentRoomId,
        severity: 20,
        loudness: 8,
        tags: ['quest', 'completed', quest.id],
        summary: `${quest.label} was completed.`,
        createdAtRoomNumber: this.getRoomsVisitedCount(),
        data: { questId: quest.id, label: quest.label },
      });
    }
    const questOffer = this.questController.maybeCreateOffer(paused, this) ?? undefined;

    return {
      status: 'alive',
      apple: {
        eaten: appleEaten,
        rewards: appleRewards,
        worldPosition: appleWorldPosition,
        current: appleSnapshot,
        stateChanged: appleStateChanged,
        typeId: appleTypeId,
        consumedSpawnId,
      },
      roomsChanged,
      roomChanged: roomHasChanged,
      questOffer,
      questsCompleted,
    };
  }

  bossStep(onEvent?: (event: BossEvent) => void, stepMs?: number): void {
    this.bosses.step({
      getRoom: (roomId: string) => this.world.getRoom(roomId),
      getSnakeBody: () => this.getPhysicalSnakeBody(),
      onEvent,
      stepMs,
    });
    this.reconcileStagedQuestBosses();
  }

  setJasonDamageCallback(
    callback: (bossId: string, defeated: boolean, scoreBonus: number) => void,
  ): void {
    this.jasonDamageCallback = callback;
  }

  setFreakTurkeyDamageCallback(
    callback: (bossId: string, defeated: boolean, scoreBonus: number) => void,
  ): void {
    this.freakTurkeyDamageCallback = callback;
  }

  /** 10% chance per new room roll to spawn a biome phase boss. */
  private maybeSpawnBiomePhaseBoss(
    roomId: string,
    biomeId: string,
    bossesAllowed: boolean,
    kind: 'jason-statham' | 'freak-turkey',
  ): void {
    const biome = kind === 'jason-statham' ? 'sunken-ocean' : 'radioactive-orchard';
    if (biomeId !== biome || !bossesAllowed) return;
    if (this._rng() >= 0.1) return;
    if (kind === 'jason-statham') this.bosses.spawnJasonStatham(roomId);
    else this.bosses.spawnFreakTurkey(roomId);
  }

  /** Defeat rewards are committed before presentation is notified, including headless play. */
  private resolvePhaseBossDefeat(bossId: string, kind: 'jason-statham' | 'freak-turkey'): number {
    const boss = this.bosses.getBoss(bossId);
    if (!boss || boss.kind !== kind) return 0;
    const phase = kind === 'freak-turkey' ? boss.turkeyPhase : boss.jasonPhase;
    if (phase !== 'defeated') return 0;
    const flag = kind === 'freak-turkey' ? 'boss.freakTurkeyDefeatCount' : 'boss.jasonDefeatCount';
    const count = Math.max(0, Number(this.getFlag<number>(flag) ?? 0)) + 1;
    const score = Math.max(10, Math.floor(100 * Math.pow(0.6, count - 1)));
    this.setFlag(flag, count);
    this.bosses.deleteBoss(bossId);
    this.addScore(score);
    return score;
  }

  async actorClockStep(stepMs = 100): Promise<StepResult | null> {
    const roomsChanged = new Set<string>();
    const currentRoom = this.snake.currentRoomId;
    const appleSnapshot = this.apples.getSnapshot(currentRoom);
    const result = await this.actorStepPhase({
      roomsChanged,
      previousRoom: currentRoom,
      roomHasChanged: false,
      appleEaten: false,
      appleSnapshot,
      appleStateChanged: false,
      actorDeltaMs: stepMs,
    });
    if (result) {
      return result;
    }
    if (roomsChanged.size <= 0) {
      return null;
    }
    return {
      status: 'alive',
      apple: {
        eaten: false,
        current: appleSnapshot,
        stateChanged: roomsChanged.has(currentRoom),
      },
      roomsChanged,
      roomChanged: false,
      questOffer: null,
      questsCompleted: [],
    };
  }

  private readonly pendingCombatResults = new Map<PlayerId, StepResult>();

  drainCombatResults(): Array<{ playerId: PlayerId; result: StepResult }> {
    const results = [...this.pendingCombatResults].map(([playerId, result]) => ({
      playerId,
      result,
    }));
    this.pendingCombatResults.clear();
    return results;
  }

  bombClockStep(): StepResult | null {
    const roomsChanged = new Set<string>();
    const roomId = this.snake.currentRoomId;
    if (!this.tickBombs(roomsChanged)) return null;
    return this.createDeathStepResult('bomb', {
      roomsChanged,
      roomHasChanged: false,
      appleEaten: false,
      appleSnapshot: this.apples.getSnapshot(roomId),
      appleStateChanged: roomsChanged.has(roomId),
    });
  }

  bulletClockStep(): StepResult | null {
    const otherHits = new Map<string, { count: number; style: BulletInstance['style'] }>();
    const bulletStep = this.enemies.stepBullets({
      getRoom: (roomId: string) => this.world.getRoom(roomId),
      snake: this.getPhysicalSnakeBody(),
      currentRoomId: this.snake.currentRoomId,
      snakeDirection: this.snake.directionVector,
      currentPlayerId: this.localPlayerId,
      otherPlayers: this.getPlayers()
        .filter((player) => player.id !== this.localPlayerId && isPlayerInWorld(player))
        .map((player) => ({
          id: player.id,
          roomId: player.snake.currentRoomId,
          body: player.snake.bodySegments,
        })),
      onOtherPlayerBulletHit: (playerId, style) => {
        const previous = otherHits.get(playerId);
        otherHits.set(playerId, {
          count: (previous?.count ?? 0) + 1,
          style: previous?.style ?? style,
        });
      },
    });
    this.handlePlayerBulletDefeats(bulletStep.defeatedEnemies ?? []);
    for (const [playerId, hit] of otherHits) {
      const result = this.runForPlayer(playerId, () =>
        this.resolveBulletClockDamage(hit.count, hit.style),
      );
      if (result) this.pendingCombatResults.set(playerId, result);
      if (result?.status === 'dead') this.getPlayer(playerId)!.alive = false;
    }
    return this.resolveBulletClockDamage(bulletStep.bulletHits, bulletStep.hitStyle);
  }

  private resolveBulletClockDamage(
    hits: number,
    style: BulletInstance['style'],
  ): StepResult | null {
    const roomsChanged = new Set<string>();
    const currentRoom = this.snake.currentRoomId;
    const appleSnapshot = this.apples.getSnapshot(currentRoom);
    if (hits <= 0 || !this.applyBulletDamage(hits, style)) {
      return null;
    }

    const options = {
      roomsChanged,
      previousRoom: currentRoom,
      roomHasChanged: false,
      appleEaten: false,
      appleSnapshot,
      appleStateChanged: false,
    };
    if (
      this.tryFortitudePhoenix(
        { status: 'dead', reason: 'bullet' },
        options.roomsChanged,
        options.previousRoom,
      )
    ) {
      return this.createAliveStepResult(options);
    }
    this.markDeathAtCurrentHead('bullet');
    return this.createDeathStepResult('bullet', options);
  }

  hazardClockStep(): StepResult | null {
    const roomsChanged = new Set<string>();
    const currentRoom = this.snake.currentRoomId;
    const appleSnapshot = this.apples.getSnapshot(currentRoom);
    const options = {
      roomsChanged,
      previousRoom: currentRoom,
      roomHasChanged: false,
      appleEaten: false,
      appleSnapshot,
      appleStateChanged: false,
    };
    const trafficDeath = this.checkRoadTrafficHit(options);
    if (trafficDeath) return trafficDeath;
    const hungerDeath = this.tickRaccoonHungerClock(100, options);
    if (hungerDeath) {
      return hungerDeath;
    }
    if (this.tickTemperatureState()) {
      return this.createTemperatureDeathOrPhoenixResult(options);
    }
    if (this.tickRadiationQuestTimer()) {
      return this.createTemperatureDeathOrPhoenixResult(options);
    }
    if (this.tickLightningHazardState(options)) {
      return this.createLightningDeathOrPhoenixResult(options);
    }
    return null;
  }

  private checkRoadTrafficHit(options: StepResultStateOptions): StepResult | null {
    if (
      this.getFlag('vehicle.driving') ||
      hasCollisionInvulnerability(this.snake.flags) ||
      !this.isLocalPlayerInWorld()
    ) {
      return null;
    }
    const head = this.snake.bodySegments[0];
    const roomId = this.snake.currentRoomId;
    if (!head) return null;
    const room = this.world.getRoom(roomId);
    if (!room.townRoad) return null;
    const local = this.worldToLocalInRoom(roomId, head);
    const car = this.world
      .getRoadTrafficCars(room, Number(this.getFlag<number>('timeMs') ?? 0))
      .find(
        (entry) =>
          entry.roadTrafficSpeed !== 0 &&
          getCarCollisionCells(entry).some((cell) => cell.x === local.x && cell.y === local.y),
      );
    if (!car) return null;
    const result = this.applyPlayerDamage({
      amount: 1,
      source: 'vehicle',
      hitSource: 'vehicle',
      invulnTicks: 10,
      extra: { carId: car.id },
    });
    if (!result.killed) return null;
    if (
      this.tryFortitudePhoenix({ status: 'dead', reason: 'vehicle' }, options.roomsChanged, roomId)
    ) {
      return this.createAliveStepResult(options);
    }
    this.markDeathAtCurrentHead('vehicle');
    return this.createDeathStepResult('vehicle', options);
  }

  private tickRaccoonHungerClock(
    elapsedMs: number,
    options: {
      roomsChanged: Set<string>;
      previousRoom: string;
      roomHasChanged: boolean;
      appleEaten: boolean;
      appleSnapshot: AppleSnapshot | null;
      appleStateChanged: boolean;
    },
  ): StepResult | null {
    if (!this.isRaccoonMode()) {
      return null;
    }
    this.decayRaccoonBandit(elapsedMs);
    const max = Number(this.getFlag<number>('player.maxHealth') ?? 3);
    const current = Number(this.getFlag<number>('player.health') ?? max);
    const result = tickRaccoonHunger({
      elapsedMs: elapsedMs * this.getArtifactHungerDrainScalar(),
      currentHunger: current,
      maxHunger: max,
      timerMs: this.raccoonHungerTimerMs,
      config: this.config.character.raccoon,
    });
    this.raccoonHungerTimerMs = result.timerMs;
    if (result.hungerLost > 0) {
      this.setFlag('player.health', result.currentHunger);
      this.setFlag('ui.healthRevealed', true);
      this.setFlag('ui.questInteraction', {
        message:
          result.currentHunger > 0
            ? `Hunger slips: -${result.hungerLost}. Find forage.`
            : 'Starving. The raccoon run ends.',
      });
    }
    this.syncRaccoonFlags();
    if (result.currentHunger > 0) {
      return null;
    }
    if (
      this.tryFortitudePhoenix(
        { status: 'dead', reason: 'starvation' },
        options.roomsChanged,
        options.previousRoom,
      )
    ) {
      return this.createAliveStepResult(options);
    }
    this.markDeathAtCurrentHead('starvation');
    return this.createDeathStepResult('starvation', {
      roomsChanged: options.roomsChanged,
      roomHasChanged: options.roomHasChanged,
      appleEaten: false,
      appleSnapshot: options.appleSnapshot,
      appleStateChanged: options.appleStateChanged,
    });
  }

  private createNoopActionStepResult(
    appleBeforeStep: AppleSnapshot | null,
    roomsChanged: Set<string>,
  ): StepResult {
    return {
      status: 'alive',
      apple: {
        eaten: false,
        current: appleBeforeStep,
        stateChanged: false,
      },
      roomsChanged,
      roomChanged: false,
      questOffer: null,
      questsCompleted: [],
    };
  }

  private preSnakeStep(
    previousRoom: string,
    roomsChanged: Set<string>,
    advanceBombs: boolean,
  ): 'bomb' | null {
    const snakeSegments = Array.from(this.snake.bodySegments);

    this.hydrateMomentumConfig();
    this.hydratePredationConfig();
    const predationState = this.ensurePredationState();
    predationState.lastRoomId = previousRoom;

    const skittishRooms = this.apples.moveApples(snakeSegments);
    skittishRooms.forEach((roomId) => roomsChanged.add(roomId));
    return advanceBombs && this.tickBombs(roomsChanged) ? 'bomb' : null;
  }

  private checkPreSnakeBossDeath(
    appleBeforeStep: AppleSnapshot | null,
    roomsChanged: Set<string>,
    previousRoom: string,
  ): StepResult | null {
    const headBeforeSnakeStep = this.snake.bodySegments[0];
    const bossOnHead = headBeforeSnakeStep
      ? this.bosses.getBossAtPosition(headBeforeSnakeStep, this.snake.currentRoomId)
      : null;
    if (this.isImmortal()) return null;
    if (!bossOnHead || (bossOnHead.kind !== 'angel' && bossOnHead.kind !== 'freak-you')) {
      return null;
    }

    this.setFlag('internal.killedByBossKind', bossOnHead.kind);
    this.setFlag('internal.killedByBossName', bossOnHead.name);
    this.markDeathAtCurrentHead('boss');
    return this.createDeathStepResult('boss', {
      roomsChanged,
      roomHasChanged: false,
      appleEaten: false,
      appleSnapshot: appleBeforeStep,
      appleStateChanged: roomsChanged.has(previousRoom),
    });
  }

  private snakeStep(roomsChanged: Set<string>): SnakeStepOutcome {
    const dependencies: SnakeStepDependencies = {
      getRoom: (roomId: string) => this.world.getRoom(roomId),
      prepareRoomForCollision: (roomId: string) => {
        const room = this.world.getRoom(roomId);
        this.applyTownRuntimeToRoom(room);
      },
      isSolidCell: (room, x, y) => this.isEffectivelySolidCell(room, x, y),
      ensureApple: (roomId: string, snake, score) => {
        const room = this.world.getRoom(roomId);
        const policy = getSpawnPolicy(room);
        if (policy.apples === 'clearExisting') {
          this.apples.clearApple(roomId);
          return;
        }
        if (policy.apples === 'suppress') return;
        const { changed } = this.apples.ensureApple(roomId, Array.from(snake), score);
        if (changed) {
          roomsChanged.add(roomId);
        }
      },
      getBossManager: () => this.bosses,
      skipSelfCollision: this.isRaccoonMode(),
      onJasonDamage: (bossId, defeated, scoreBonus) => {
        const awardedScore = defeated
          ? this.resolvePhaseBossDefeat(bossId, 'jason-statham')
          : scoreBonus;
        this.jasonDamageCallback?.(bossId, defeated, awardedScore);
      },
      onFreakTurkeyDamage: (bossId, defeated, scoreBonus) => {
        const awardedScore = defeated
          ? this.resolvePhaseBossDefeat(bossId, 'freak-turkey')
          : scoreBonus;
        this.freakTurkeyDamageCallback?.(bossId, defeated, awardedScore);
      },
    };

    const outcome = this.snake.step(dependencies);
    if (this.isRaccoonMode()) {
      this.snake.keepHeadOnly();
    }
    return outcome;
  }

  activateManeuver(relativeDirection?: Vector2Like): ManeuverUseResult {
    if (this.isRaccoonMode()) {
      return this.failManeuver('form', 'Maneuvers need a snake body.');
    }
    const id = this.maneuvers.equippedId;
    if (!id) {
      return this.failManeuver('no-maneuver', 'No maneuver equipped.');
    }
    if (!this.maneuvers.hasLearned(id)) {
      return this.failManeuver('not-learned', 'Learn that maneuver first.');
    }
    if (this.maneuvers.cooldownRemaining > 0) {
      return this.failManeuver(
        'cooldown',
        `${getManeuverDefinition(id).name} ready in ${this.maneuvers.cooldownRemaining} steps.`,
      );
    }
    switch (id) {
      case 'dash':
        return this.activateDash();
      case 'ghost':
        return this.activateGhost();
      case 'sidewinder':
        return this.activateSidewinder(relativeDirection);
      case 'rewind':
        return this.activateRewind();
    }
  }

  private activateDash(): ManeuverUseResult {
    const definition = getManeuverDefinition('dash');
    const path = this.buildManeuverPath(this.snake.directionVector, definition.distanceTiles ?? 7);
    if (!path.ok) return this.failManeuver(path.reason, path.message);
    this.commitManeuverDisplacement(path.path, this.snake.directionVector, 'dash');
    this.maneuvers.startCooldown();
    this.persistManeuverState();
    return this.succeedManeuver('dash', 'Dash!');
  }

  private activateSidewinder(relativeDirection?: Vector2Like): ManeuverUseResult {
    const facing = this.snake.directionVector;
    const side = this.resolveSidewinderDirection(facing, relativeDirection);
    if (!side) {
      return this.failManeuver('blocked', 'Hold a side direction with Maneuver.');
    }
    const definition = getManeuverDefinition('sidewinder');
    const path = this.buildManeuverPath(side, definition.distanceTiles ?? 3);
    if (!path.ok) return this.failManeuver(path.reason, path.message);
    this.commitManeuverDisplacement(path.path, facing, 'sidewinder');
    this.maneuvers.startCooldown();
    this.persistManeuverState();
    return this.succeedManeuver('sidewinder', 'Sidewinder!');
  }

  private activateGhost(): ManeuverUseResult {
    const duration = getManeuverDefinition('ghost').durationSteps ?? 8;
    const currentPhase = Number(this.getFlag<number>('traversal.phaseTicks') ?? 0);
    this.setFlag('traversal.phaseTicks', Math.max(currentPhase, duration));
    this.setFlag('maneuvers.activeGhostSteps', duration);
    this.setGhostSource('maneuver', true);
    this.syncGhostVisualFlag();
    this.persistManeuverState();
    return this.succeedManeuver('ghost', 'Ghost active.');
  }

  private activateRewind(): ManeuverUseResult {
    const currentHealth = this.getPlayerHealth().current;
    const snapshot = this.maneuvers.consumeRewindSnapshot(
      this.snake.bodySegments.length,
      getManeuverDefinition('rewind').historySteps,
    );
    if (!snapshot) {
      return this.failManeuver('no-history', 'No stable rewind point.');
    }
    this.snake.restoreBodySnapshot(snapshot);
    this.setFlag('player.health', snapshot.health);
    this.setFlag('ui.healthRevealed', true);
    this.maneuvers.startCooldown();
    this.persistManeuverState();
    this.setFlag('ui.maneuver.rewindHeartDelta', snapshot.health - currentHealth);
    return this.succeedManeuver('rewind', 'Rewind!');
  }

  private commitManeuverDisplacement(
    path: readonly Vector2Like[],
    direction: Vector2Like,
    id: ManeuverId,
  ): void {
    const originalBody = Array.from(this.snake.bodySegments, (segment) => ({ ...segment }));
    const destination = path[path.length - 1];
    if (!destination) return;
    const traversedTrail = [...path].reverse().map((segment) => ({ ...segment }));
    const nextBody = [...traversedTrail, ...originalBody].slice(0, originalBody.length);
    this.snake.commitManeuverBody(nextBody, direction);
    this.setFlag('ui.maneuver.path', {
      id,
      path: path.map((point) => ({ ...point })),
      roomId: this.snake.currentRoomId,
    });
  }

  private buildManeuverPath(
    direction: Vector2Like,
    distance: number,
  ):
    | { ok: true; path: Vector2Like[] }
    | { ok: false; reason: 'blocked' | 'room-boundary'; message: string } {
    const head = this.snake.bodySegments[0];
    if (!head) {
      return { ok: false, reason: 'blocked', message: 'No snake body to move.' };
    }
    const roomId = this.snake.currentRoomId;
    const path: Vector2Like[] = [];
    for (let step = 1; step <= distance; step += 1) {
      const point = { x: head.x + direction.x * step, y: head.y + direction.y * step };
      const info = this.resolveRoomPosition(point);
      if (!info || info.roomId !== roomId) {
        return { ok: false, reason: 'room-boundary', message: 'Maneuvers cannot cross rooms.' };
      }
      const room = this.world.getRoom(info.roomId);
      const tile = room.layout[info.localY]?.[info.localX];
      if (tile === undefined || this.isSolidTile(tile) || isBlockingTownTile(tile)) {
        return { ok: false, reason: 'blocked', message: 'Maneuver lane is blocked.' };
      }
      path.push(point);
    }
    return { ok: true, path };
  }

  private resolveSidewinderDirection(
    facing: Vector2Like,
    relativeDirection?: Vector2Like,
  ): Vector2Like | null {
    const left = { x: -facing.y, y: facing.x };
    const right = { x: facing.y, y: -facing.x };
    if (!relativeDirection) {
      return right;
    }
    if (relativeDirection.x === left.x && relativeDirection.y === left.y) return left;
    if (relativeDirection.x === right.x && relativeDirection.y === right.y) return right;
    return null;
  }

  private failManeuver(reason: ManeuverUseResult['reason'], message: string): ManeuverUseResult {
    this.setFlag('ui.maneuver', { ok: false, reason, message });
    return { ok: false, reason, message };
  }

  private succeedManeuver(id: ManeuverId, message: string): ManeuverUseResult {
    this.setFlag('ui.maneuver', { ok: true, id, message });
    return { ok: true, id, message };
  }

  private handleManeuverOrdinaryStep(): void {
    const previous = this.getFlag<{
      body?: Vector2Like[];
      roomId?: string;
      direction?: Vector2Like;
    }>('internal.previousSnapshot');
    if (previous?.body && previous.roomId && previous.direction) {
      this.maneuvers.recordSnapshot({
        body: previous.body,
        roomId: previous.roomId,
        direction: previous.direction,
        health: this.getPlayerHealth().current,
      });
    }

    const ghostRemaining = Number(this.getFlag<number>('maneuvers.activeGhostSteps') ?? 0);
    if (ghostRemaining > 0) {
      const next = ghostRemaining - 1;
      this.setFlag('maneuvers.activeGhostSteps', next > 0 ? next : undefined);
      if (next <= 0) {
        this.setGhostSource('maneuver', false);
        this.syncGhostVisualFlag();
        this.maneuvers.startCooldown();
        this.persistManeuverState();
        return;
      }
    }

    if (this.maneuvers.tickCooldown()) {
      const id = this.maneuvers.equippedId;
      this.setFlag('ui.maneuver.ready', id ? { id } : undefined);
    }
    this.persistManeuverState();
  }

  private persistManeuverState(): void {
    this.setFlag('maneuvers.state', this.maneuvers.exportState());
  }

  private setGhostSource(
    source: 'revival' | 'maneuver' | 'alchemy' | 'spell',
    active: boolean,
  ): void {
    const current = this.getFlag<Record<string, boolean>>('maneuvers.ghostSources') ?? {};
    const next = { ...current };
    if (active) {
      next[source] = true;
    } else {
      delete next[source];
    }
    this.setFlag('maneuvers.ghostSources', Object.keys(next).length > 0 ? next : undefined);
  }

  private syncGhostVisualFlag(): void {
    const sources = this.getFlag<Record<string, boolean>>('maneuvers.ghostSources');
    this.setFlag(
      'player.revivalGhostActive',
      sources && Object.keys(sources).length > 0 ? true : undefined,
    );
  }

  private getImminentLethalStep(): { key: string; graceTicks: number } | null {
    if (this.isImmortal()) {
      return null;
    }
    const head = this.snake.bodySegments[0];
    if (!head) {
      return null;
    }
    const currentDirection = this.snake.directionVector;
    const direction = this.snake.nextDirectionVector;
    if (direction.x === 0 && direction.y === 0) {
      return null;
    }
    const graceTicks =
      direction.x === currentDirection.x && direction.y === currentDirection.y ? 2 : 1;
    const target = { x: head.x + direction.x, y: head.y + direction.y };
    const info = this.resolveRoomPosition(target);
    if (!info || info.roomId !== this.snake.currentRoomId) {
      return null;
    }
    const room = this.world.getRoom(info.roomId);
    const tile = room.layout[info.localY]?.[info.localX];
    if (tileHasTag(tile, 'liquid') && !this.canSurviveWaterStep()) {
      return {
        key: `water:${target.x},${target.y}:${direction.x},${direction.y}`,
        graceTicks,
      };
    }
    // Masonry blocks (the snake's own temporary walls) are always passable.
    // Regular walls still require wall-survival abilities.
    if (isBlockingTownTile(tile) && tile !== '~' && !this.canSurviveWallStep()) {
      return {
        key: `wall:${target.x},${target.y}:${direction.x},${direction.y}`,
        graceTicks,
      };
    }
    if (this.isFatalShieldedAppleStep(info.roomId, info.localX, info.localY, direction)) {
      return {
        key: `shielded:${target.x},${target.y}:${direction.x},${direction.y}`,
        graceTicks,
      };
    }
    if (this.isSelfCollisionStep(target, info.roomId, info.localX, info.localY)) {
      return {
        key: `self:${target.x},${target.y}:${direction.x},${direction.y}`,
        graceTicks,
      };
    }
    if (this.isEnemySnakeBodyCollisionStep(info.roomId, info.localX, info.localY)) {
      return {
        key: `enemy-snake:${target.x},${target.y}:${direction.x},${direction.y}`,
        graceTicks,
      };
    }
    return null;
  }

  private canSurviveWallStep(): boolean {
    if (
      hasCollisionInvulnerability(this.snake.flags) ||
      this.getFlag<boolean>('equipment.wallSmiteEnabled') ||
      this.getFlag<boolean>('geometry.canEatWalls')
    ) {
      return true;
    }
    return (
      getPositiveChargeCount(this.snake.flags, 'geometry.terraShield') > 0 ||
      getPositiveChargeCount(this.snake.flags, 'traversal.ghostShield') > 0
    );
  }

  private canSurviveWaterStep(): boolean {
    if (canSwimWithoutBreath(this.snake.flags)) {
      return true;
    }
    return (
      this.hasEquippedSwimming() ||
      Number(this.getFlag<number>('traversal.buoyancyRemaining') ?? 0) > 0
    );
  }

  private syncBuoyancyBudget(): void {
    const endurance = this.specialStats.getCommittedState().stats.endurance;
    const capacity = Math.max(1, 3 + Math.floor((endurance - 5) / 2));
    this.setFlag('traversal.buoyancyCapacity', capacity);
    const remaining = this.getFlag<number>('traversal.buoyancyRemaining');
    if (remaining === undefined || remaining > capacity) {
      this.setFlag('traversal.buoyancyRemaining', capacity);
    }
  }

  private hasEquippedSwimming(): boolean {
    return this.inventory.getAllEquipped().some(([, itemId]) => {
      const item = getItem(itemId);
      return item?.kind === 'equipment' && Boolean(item.modifiers?.swimmingEnabled);
    });
  }

  private reconcileSwimmingEquipmentFlag(): void {
    if (!this.getFlag<boolean>('equipment.swimmingEnabled') && this.hasEquippedSwimming()) {
      this.setFlag('equipment.swimmingEnabled', true);
    }
  }

  private isFatalShieldedAppleStep(
    roomId: string,
    localX: number,
    localY: number,
    direction: Vector2Like,
  ): boolean {
    const phasePowerupActive = Boolean(
      this.powerupState?.kind === 'phase' && this.powerupState.remaining > 0,
    );
    if (phasePowerupActive) {
      return false;
    }
    const apple = this.apples.getSnapshot(roomId);
    if (
      !apple ||
      apple.typeId !== 'shielded' ||
      apple.position.x !== localX ||
      apple.position.y !== localY
    ) {
      return false;
    }
    const protectedDirs = apple.metadata?.protectedDirs;
    return (
      Array.isArray(protectedDirs) &&
      protectedDirs.some(
        (entry) =>
          typeof entry === 'object' &&
          entry !== null &&
          (entry as Vector2Like).x === direction.x &&
          (entry as Vector2Like).y === direction.y,
      )
    );
  }

  private isSelfCollisionStep(
    target: Vector2Like,
    roomId: string,
    localX: number,
    localY: number,
  ): boolean {
    if (
      this.isRaccoonMode() ||
      canPhaseThroughBody(this.snake.flags) ||
      Number(this.getFlag<number>('jadePeak.koiFlowEnd') ?? 0) >
        Number(this.getFlag<number>('timeMs') ?? 0)
    ) {
      return false;
    }
    const apple = this.apples.getSnapshot(roomId);
    const appleEaten = Boolean(apple && apple.position.x === localX && apple.position.y === localY);
    const body = appleEaten
      ? Array.from(this.snake.bodySegments)
      : Array.from(this.snake.bodySegments).slice(0, -1);
    const collided = body.some((segment) => segment.x === target.x && segment.y === target.y);
    if (!collided) return false;
    const hardened = this.getFlag<{ charges?: number }>('fortitude.hardened');
    return (hardened?.charges ?? 0) <= 0;
  }

  private isEnemySnakeBodyCollisionStep(roomId: string, localX: number, localY: number): boolean {
    for (const rival of this.enemies.getRivalSnakes()) {
      if (rival.roomId !== roomId) continue;
      const body = rival.body ?? [rival.position];
      if (body.slice(1).some((segment) => segment.x === localX && segment.y === localY)) {
        return true;
      }
    }
    for (const snake of this.enemies.getRoamingSnakes()) {
      if (snake.roomId !== roomId) continue;
      const body = snake.body ?? [snake.position];
      if (body.some((segment) => segment.x === localX && segment.y === localY)) {
        return true;
      }
    }
    return false;
  }

  private handleLayerTransitionAtHead(previousRoom: string, roomsChanged: Set<string>): void {
    const head = this.snake.bodySegments[0];
    if (!head) {
      return;
    }
    const room = this.world.getRoom(this.snake.currentRoomId);
    const local = this.worldToLocal(room.id, head);
    const tile = room.layout[local.y]?.[local.x];
    if (room.layer && tile === LAYER_EXIT_TILE && previousRoom === room.id) {
      this.exitCurrentLayer(roomsChanged, 'movement');
      return;
    }
    const entrance = room.layerEntrances?.find(
      (entry) => entry.x === local.x && entry.y === local.y,
    );
    if (!entrance || previousRoom !== room.id) return;
    const access = this.resolveTownDoorAccess(entrance);
    if (access.access !== 'open' || entrance.locked) {
      this.recordLayerTraversal(
        'enter',
        'movement',
        'rejected',
        entrance.layerId,
        entrance.id,
        access.access,
      );
      this.setFlag('ui.questInteraction', {
        message: access.closureReason
          ? `${access.displayName} is closed: ${access.closureReason}.`
          : `${access.displayName} is closed.`,
      });
      return;
    }
    this.enterLayer(entrance, roomsChanged, 'movement');
  }

  private enterLayer(
    entrance: LayerEntrance,
    roomsChanged: Set<string>,
    source: 'movement' | 'interaction',
  ): { ok: boolean; message: string } {
    this.recordLayerTraversal('enter', source, 'attempt', entrance.layerId, entrance.id);
    const instance = this.world.ensureLayerInstance(entrance);
    const layerRoom = this.world.getRoom(instance.id);
    const direction = { x: 0, y: -1 };
    const occupants = this.layerPeerOccupancy(instance.id);
    const { spawn, exit } = layerRoom.layer ?? instance;
    const blockers = this.collectActorOccupancy(instance.id);
    let position = spawn;
    if (occupants.length > 0 || blockers.some((tile) => tile.x === spawn.x && tile.y === spawn.y)) {
      try {
        position = findSafePlayerSpawn({
          room: layerRoom,
          preferredBody: [spawn],
          preferredDirection: direction,
          blocked: [exit, ...blockers],
          players: occupants,
          forwardClearance: 1,
        }).body[0];
      } catch (error) {
        if (!(error instanceof SpawnAreaUnavailable)) throw error;
        const message = 'The entrance is crowded. Wait for someone to move.';
        this.recordLayerTraversal('enter', source, 'rejected', instance.id, entrance.id, 'crowded');
        this.setFlag('ui.questInteraction', { message });
        return { ok: false, message };
      }
    }
    if (entrance.crimeOnEntry) this.applyCurrentTownCrime('theft', true, 1);
    this.snake.teleportTo(instance.id, position, direction);
    this.visitedRooms.add(instance.id);
    const runtime: LayerRuntimeState = {
      layerId: instance.id,
      parentRoomId: entrance.parentRoomId,
      entranceId: entrance.id,
      returnPosition: { ...entrance.returnPosition },
      templateId: instance.templateId,
      roomStack: [instance.id],
    };
    this.setFlag('layers.active', runtime);
    this.setFlag('traversal.manualResumePending', true);
    this.setFlag('traversal.exitDirectionLockTicks', undefined);
    const message =
      instance.templateId === 'thievesGuild'
        ? 'You slip down into the Thieves Guild.'
        : `You enter ${instance.displayName ?? entrance.label ?? 'the building'}.`;
    this.setFlag('ui.questInteraction', { message });
    roomsChanged.add(runtime.parentRoomId);
    roomsChanged.add(runtime.layerId);
    if (source === 'interaction')
      this.handlePlayerRoomTransition(runtime.parentRoomId, runtime.layerId, {
        mode: 'snake',
        direction,
      });
    this.recordLayerTraversal('enter', source, 'completed', instance.id, entrance.id);
    return { ok: true, message };
  }

  private exitCurrentLayer(
    roomsChanged: Set<string>,
    source: 'movement' | 'interaction',
  ): { ok: boolean; reason?: string } {
    const roomId = this.snake.currentRoomId;
    const runtime = this.getFlag<LayerRuntimeState>('layers.active');
    this.recordLayerTraversal('exit', source, 'attempt', roomId, runtime?.entranceId);
    const reject = (reason: string) => {
      this.recordLayerTraversal('exit', source, 'rejected', roomId, runtime?.entranceId, reason);
      this.setFlag('ui.questInteraction', { message: reason });
      return { ok: false, reason };
    };
    if (!runtime || runtime.layerId !== roomId)
      return reject('The interior entrance is no longer registered for this player.');
    if (
      this.layerPeerOccupancy(runtime.parentRoomId).some((body) =>
        body.some(
          (tile) => tile.x === runtime.returnPosition.x && tile.y === runtime.returnPosition.y,
        ),
      )
    ) {
      this.setFlag('traversal.manualResumePending', true);
      return reject('Someone is blocking the exit outside.');
    }
    const direction = { x: 0, y: 1 };
    this.snake.teleportTo(runtime.parentRoomId, runtime.returnPosition, direction);
    this.setFlag('layers.active', undefined);
    this.setFlag('traversal.manualResumePending', true);
    this.setFlag('traversal.exitDirectionLockTicks', undefined);
    this.setFlag('ui.questInteraction', { message: 'You step back outside.' });
    roomsChanged.add(runtime.layerId);
    roomsChanged.add(runtime.parentRoomId);
    if (source === 'interaction')
      this.handlePlayerRoomTransition(roomId, runtime.parentRoomId, { mode: 'snake', direction });
    this.recordLayerTraversal('exit', source, 'completed', roomId, runtime.entranceId);
    return { ok: true };
  }

  private layerPeerOccupancy(roomId: string): Vector2Like[][] {
    return this.getPlayers()
      .filter(
        (player) =>
          player.id !== this.localPlayerId &&
          isPlayerInWorld(player) &&
          player.snake.currentRoomId === roomId,
      )
      .map((player) => player.snake.bodySegments.map((tile) => this.worldToLocal(roomId, tile)));
  }

  private traversalDiagnostic?: (fields: Record<string, unknown>) => void;

  setTraversalDiagnostic(sink: (fields: Record<string, unknown>) => void): void {
    this.traversalDiagnostic = sink;
  }

  private recordLayerTraversal(
    action: 'enter' | 'exit',
    source: 'movement' | 'interaction',
    stage: 'attempt' | 'completed' | 'rejected',
    layerId: string,
    entranceId?: string,
    reason?: string,
  ): void {
    const fields = {
      action,
      source,
      stage,
      layerId,
      entranceId,
      reason,
      roomId: this.snake.currentRoomId,
      playerId: this.localPlayerId,
    };
    this.traversalDiagnostic?.(fields);
    getDebugBus()?.emit({
      type: 'room.layer_traversal',
      category: 'room',
      verbosity: 'normal',
      roomId: fields.roomId,
      data: fields,
    });
  }

  private prepareSavedLayerRoomForLoad(): void {
    const runtime = this.getFlag<LayerRuntimeState>('layers.active');
    if (!runtime || this.snake.currentRoomId !== runtime.layerId) {
      return;
    }
    const parentRoom = this.world.getRoom(runtime.parentRoomId);
    const entrance =
      parentRoom.layerEntrances?.find(
        (entry) => entry.id === runtime.entranceId || entry.layerId === runtime.layerId,
      ) ??
      this.world.getLayerEntrance(runtime.entranceId) ??
      this.createSavedLayerEntrance(runtime);
    this.world.ensureLayerInstance(entrance);
  }

  private createSavedLayerEntrance(runtime: LayerRuntimeState): LayerEntrance {
    return {
      id: runtime.entranceId,
      layerId: runtime.layerId,
      parentRoomId: runtime.parentRoomId,
      x: runtime.returnPosition.x,
      y: runtime.returnPosition.y,
      kind: 'townInterior',
      templateId: runtime.templateId,
      returnPosition: { ...runtime.returnPosition },
      discovered: true,
    };
  }

  claimCaveDwellerReward(): CaveDwellerRewardResult {
    return this.cavesRuntime.claimDwellerReward();
  }

  private actorStep(deltaMs: number): {
    enemyStep: {
      meleeHits: number;
      hitStyle?: BulletInstance['style'];
    };
    animalStep: {
      tames: number;
      damageDealt: number;
      damageTaken: number;
      hunted: number;
      startleCount: number;
      huntedAnimals: HuntedAnimalResult[];
    };
  } {
    this.tickFactionRaidGameplay();
    const enemyStepResult = this.enemies.stepEnemies({
      farm: this.farmInteractions(),
      getRoom: (roomId: string) => this.world.getRoom(roomId),
      snake: this.getPhysicalSnakeBody(),
      currentRoomId: this.snake.currentRoomId,
      snakeDirection: this.snake.directionVector,
    });
    const enemyStep = {
      meleeHits: enemyStepResult.meleeHits ?? 0,
      hitStyle: enemyStepResult.hitStyle,
    };
    const animalStep = this.animals.step({
      farm: this.farmInteractions(),
      getRoom: (roomId: string) => this.world.getRoom(roomId),
      snake: this.getPhysicalSnakeBody(),
      currentRoomId: this.snake.currentRoomId,
      snakeDirection: this.snake.directionVector,
      canHuntHarmless: this.canHuntHarmlessAnimals(),
    });

    const room = this.world.getRoom(this.snake.currentRoomId);
    this.applyTownRuntimeToRoom(room);
    this.stampQuestActorsIntoRoom(room);
    this.ensureActorsFromRoomContent(room);
    this.tickRegionalLawPursuit(room);
    this.actorsTransitionedFromLoadedRoomThisTick.clear();
    this.expireInterruptedActorSleep(Number(this.getFlag<number>('timeMs') ?? 0));
    this.actors.tick({
      nowMs: Number(this.getFlag<number>('timeMs') ?? 0),
      deltaMs,
      loadedRoomId: room.id,
      roomNumber: this.getRoomsVisitedCount(),
      atmosphere: this.getAtmosphereForRoom(room),
      materializeLoadedActors: () => this.materializeDirtyActorsForRoom(room),
      processLoadedActors: () => {
        const loadedActors = this.actors.getActorsInRoom(room.id);
        const loadedWork = this.tickNpcBodies(room);
        return {
          brainsProcessed: loadedActors.filter((actor) => actor.brainId && actor.brainId !== 'none')
            .length,
          ...loadedWork,
        };
      },
      advanceOffscreenActors: () =>
        this.advanceActorsOffscreenTowardGoals(
          room.id,
          this.getRoomsVisitedCount(),
          Number(this.getFlag<number>('timeMs') ?? 0),
        ),
    });
    const activeRooms = new Set([room.id]);
    for (const player of this.getPlayers()) {
      if (player.id === this.localPlayerId) continue;
      if (!isPlayerInWorld(player)) {
        this.runForPlayer(player.id, () => {
          const pursuit = this.getRegionalPursuit();
          if (pursuit) this.clearRegionalPursuit(pursuit);
        });
        continue;
      }
      this.runForPlayer(player.id, () =>
        this.tickRegionalLawPursuit(this.world.getRoom(player.snake.currentRoomId)),
      );
      if (activeRooms.has(player.snake.currentRoomId)) continue;
      activeRooms.add(player.snake.currentRoomId);
      this.runForPlayer(player.id, () => {
        const occupiedRoom = this.getCurrentRoom();
        this.applyTownRuntimeToRoom(occupiedRoom);
        this.stampQuestActorsIntoRoom(occupiedRoom);
        this.ensureActorsFromRoomContent(occupiedRoom);
        this.materializeDirtyActorsForRoom(occupiedRoom);
        this.tickNpcBodies(occupiedRoom);
      });
    }
    const nowMs = Number(this.getFlag<number>('timeMs') ?? 0);
    if (
      !this.serverSimulationFidelity ||
      nowMs >= this.nextBusinessRecoveryAtMs ||
      nowMs < this.lastFidelityNowMs
    ) {
      this.nextBusinessRecoveryAtMs = nowMs + 5000;
      this.recoverOverdueTownBusinessActors(this.getRoomsVisitedCount());
    }

    return { enemyStep, animalStep };
  }

  private async actorStepPhase(options: {
    roomsChanged: Set<string>;
    previousRoom: string;
    roomHasChanged: boolean;
    appleEaten: boolean;
    appleRewards?: AppleConsumptionResult['rewards'];
    appleWorldPosition?: Vector2Like | null;
    appleSnapshot: AppleSnapshot | null;
    appleStateChanged: boolean;
    actorDeltaMs: number;
  }): Promise<StepResult | null> {
    const { enemyStep, animalStep } = this.actorStep(options.actorDeltaMs);
    const rivalStep = this.stepRivalSnakeEnemies(options.roomsChanged);
    if (rivalStep.currentRoomAppleChanged) {
      options.appleSnapshot = this.apples.getSnapshot(this.snake.currentRoomId);
      options.appleStateChanged = true;
    }
    this.resolveRivalSnakeHeadCollision(options.roomsChanged);
    if (this.checkRivalSnakeBodyCollision()) {
      this.markDeathAtCurrentHead('roaming-snake');
      return this.createDeathStepResult('roaming-snake', options);
    }

    // 3. stepRoamingSnakes (roaming snake movement)
    this.stepRoamingSnakes(options.roomsChanged);

    // 4. Check: roaming snake head on player body → roaming snake dies
    this.resolveRoamingSnakeHeadCollision(options.roomsChanged);

    // 5. Check: player head on roaming snake body → player dies
    if (this.checkRoamingSnakeBodyCollision()) {
      this.markDeathAtCurrentHead('roaming-snake');
      return this.createDeathStepResult('roaming-snake', options);
    }

    const enemyMeleeDamageKills = this.applyBulletDamage(enemyStep.meleeHits, enemyStep.hitStyle);
    if (animalStep.damageTaken > 0 || enemyMeleeDamageKills) {
      if (
        this.tryFortitudePhoenix(
          { status: 'dead', reason: 'boss' },
          options.roomsChanged,
          options.previousRoom,
        )
      ) {
        return this.createAliveStepResult(options);
      }
      this.markDeathAtCurrentHead('boss');
      return this.createDeathStepResult('boss', options);
    }

    if (animalStep.hunted > 0) {
      for (const huntedAnimal of animalStep.huntedAnimals) {
        this.awardHuntedAnimal(huntedAnimal);
      }
    }
    if (animalStep.startleCount > 0) {
      options.roomsChanged.add(this.snake.currentRoomId);
    }
    if (
      this.getFlag<boolean>('npc.freakJoey.active') &&
      !this.enemies.hasEnemyWithId('freak-joey')
    ) {
      this.setFlag('npc.freakJoey.active', undefined);
      this.setFlag('npc.freakJoey.defeated', true);
      this.resolvedWandererEncounters.add('freak-joey');
      this.addScore(25);
    }
    this.settleActiveDuel();

    return null;
  }

  /**
   * Settle a named duel once its duelist has left the field. The reward
   * credits the winner, and duels that gate a registered quest flip the
   * quest's completion flag here so the quest controller can pay out.
   */
  private settleActiveDuel(): void {
    const activeDuel = this.getFlag<{ id: string; rewardScore?: number }>('npc.activeDuel');
    if (!activeDuel || this.enemies.hasEnemyWithId(activeDuel.id)) {
      return;
    }
    if (activeDuel.id !== 'freak-joey' && activeDuel.rewardScore) {
      this.addScore(activeDuel.rewardScore);
    }
    if (activeDuel.id === 'kappa-duel') {
      // Kappa's Challenge completes through the duel route; the cucumber
      // offering remains a mountain legend.
      this.setFlag('kappa.defeated', true);
    }
    this.setFlag('npc.activeDuel', undefined);
  }

  private stepRivalSnakeEnemies(roomsChanged: Set<string>): { currentRoomAppleChanged: boolean } {
    let currentRoomAppleChanged = false;
    const rivals = [...this.enemies.getRivalSnakes()];
    for (const rival of rivals) {
      const body = rival.body?.map((segment) => ({ ...segment })) ?? [{ ...rival.position }];
      if (body.length === 0) {
        this.enemies.removeEnemy(rival.id);
        roomsChanged.add(rival.roomId);
        continue;
      }

      if (rival.moveCooldown > 0) {
        this.enemies.updateEnemy({
          ...rival,
          body,
          moveCooldown: Math.max(0, rival.moveCooldown - 1),
          fireCooldown: 999,
        });
        continue;
      }

      const move = this.resolveRivalSnakeMove({ ...rival, body });
      if (!move) {
        this.enemies.updateEnemy({
          ...rival,
          body,
          moveCooldown: 1,
          fireCooldown: 999,
          flashTicks: Math.max(0, rival.flashTicks - 1),
        });
        continue;
      }

      const nextRival: EnemyInstance = {
        ...rival,
        roomId: move.roomId,
        position: { ...move.body[0] },
        body: move.body,
        aimDirection: move.direction,
        moveCooldown: 0,
        fireCooldown: 999,
        flashTicks: Math.max(0, rival.flashTicks - 1),
      };
      const previousRoomId = rival.roomId;
      this.enemies.updateEnemy(nextRival);
      roomsChanged.add(previousRoomId);
      roomsChanged.add(nextRival.roomId);
      if (previousRoomId !== nextRival.roomId) {
        // Room transition tracked by caller
      }

      const ateCurrentRoomApple = this.consumeAppleForRivalSnake(nextRival, roomsChanged);
      currentRoomAppleChanged ||= ateCurrentRoomApple;
    }
    return { currentRoomAppleChanged };
  }

  private resolveRivalSnakeHeadCollision(roomsChanged: Set<string>): void {
    const playerSegments = Array.from(this.snake.bodySegments);
    for (const rival of this.enemies.getRivalSnakes()) {
      if (rival.roomId !== this.snake.currentRoomId) continue;
      const body = rival.body?.map((segment) => ({ ...segment })) ?? [{ ...rival.position }];
      const head = body[0] ?? rival.position;
      const localPlayerSegments = playerSegments.map((segment) =>
        this.worldToLocal(rival.roomId, segment),
      );
      if (localPlayerSegments.some((segment) => segment.x === head.x && segment.y === head.y)) {
        const defeated = this.enemies.removeEnemy(rival.id) ?? rival;
        this.setEnemySnakeDefeatedFeedback(defeated, head, 'ran-into-player');
        roomsChanged.add(rival.roomId);
      }
    }
  }

  private checkRivalSnakeBodyCollision(): boolean {
    const playerHead = this.snake.bodySegments[0];
    if (!playerHead) return false;
    for (const rival of this.enemies.getRivalSnakes()) {
      if (rival.roomId !== this.snake.currentRoomId) continue;
      const localHead = this.worldToLocal(rival.roomId, playerHead);
      const body = rival.body ?? [rival.position];
      for (const segment of body.slice(1)) {
        if (segment.x === localHead.x && segment.y === localHead.y) {
          return true;
        }
      }
    }
    return false;
  }

  private stepRoamingSnakes(roomsChanged: Set<string>): void {
    if (this.snake.bodySegments.length === 0) return;

    const roamingSnakes = this.enemies.getRoamingSnakes();
    if (roamingSnakes.length === 0) return;

    for (const snake of roamingSnakes) {
      const body = snake.body?.map((seg) => ({ ...seg })) ?? [{ ...snake.position }];
      if (body.length === 0) {
        this.enemies.removeEnemy(snake.id);
        roomsChanged.add(snake.roomId);
        continue;
      }

      if (snake.moveCooldown > 0) {
        snake.moveCooldown--;
        this.enemies.updateEnemy(snake);
        continue;
      }

      const room = this.world.getRoom(snake.roomId);

      const allBodySegments: Vector2Like[] = [];

      for (const rival of this.enemies.getRivalSnakes()) {
        if (rival.body) {
          allBodySegments.push(...rival.body.map((s) => ({ ...s })));
        }
      }

      for (const other of this.enemies.getRoamingSnakes()) {
        if (other.body) {
          allBodySegments.push(...other.body.map((s) => ({ ...s })));
        }
      }

      const obstacleSet = new Set(allBodySegments.map((s) => `${s.x},${s.y}`));

      const result = this.enemies.getRoamingSnakeMoveTarget(
        { ...snake, body } as EnemyInstance & { body: Vector2Like[] },
        snake.roomId,
        room,
        obstacleSet,
        this._rng,
      );

      if (!result) {
        snake.moveCooldown = (this.config.roamingSnakes ?? defaultRoamingSnakeConfig).moveCooldown;
        this.enemies.updateEnemy(snake);
        continue;
      }

      const newHead = { x: snake.position.x + result.dir.x, y: snake.position.y + result.dir.y };
      let newRoomId = snake.roomId;

      if (!isCaveRoomId(snake.roomId)) {
        const roomDx = newHead.x < 0 ? -1 : newHead.x >= this.config.grid.cols ? 1 : 0;
        const roomDy = newHead.y < 0 ? -1 : newHead.y >= this.config.grid.rows ? 1 : 0;

        if (roomDx !== 0 || roomDy !== 0) {
          const shifted = this.shiftRoomId(snake.roomId, roomDx, roomDy);
          if (!shifted) {
            snake.moveCooldown = 1;
            this.enemies.updateEnemy(snake);
            continue;
          }
          newRoomId = shifted;
          if (newHead.x < 0) newHead.x = this.config.grid.cols - 1;
          else if (newHead.x >= this.config.grid.cols) newHead.x = 0;
          if (newHead.y < 0) newHead.y = this.config.grid.rows - 1;
          else if (newHead.y >= this.config.grid.rows) newHead.y = 0;
        }
      }

      const newBody: Vector2Like[] = [newHead, ...body.slice(0, -1)];

      const targetRoom = this.world.getRoom(newRoomId);
      const targetLocal = newHead;
      const tile = targetRoom.layout[targetLocal.y]?.[targetLocal.x];
      if (
        this.construction.isCreatureSolid(targetRoom, targetLocal.x, targetLocal.y) ||
        tile === '~'
      ) {
        snake.moveCooldown = 1;
        this.enemies.updateEnemy(snake);
        continue;
      }

      const previousRoomId = snake.roomId;
      this.enemies.updateEnemy({
        ...snake,
        roomId: newRoomId,
        position: { ...newHead },
        body: newBody,
        aimDirection: result.dir,
        moveCooldown: (this.config.roamingSnakes ?? defaultRoamingSnakeConfig).moveCooldown,
        flashTicks: Math.max(0, snake.flashTicks - 1),
      });
      roomsChanged.add(previousRoomId);
      if (previousRoomId !== newRoomId) {
        roomsChanged.add(newRoomId);
      }
    }
  }

  private resolveRoamingSnakeHeadCollision(roomsChanged: Set<string>): void {
    const playerSegments = Array.from(this.snake.bodySegments);
    const roamingSnakes = this.enemies.getRoamingSnakes();

    for (const snake of roamingSnakes) {
      const body = snake.body?.map((seg) => ({ ...seg })) ?? [{ ...snake.position }];
      if (body.length === 0) continue;

      const head = body[0];
      const localPlayerSegments = playerSegments.map((segment) =>
        this.worldToLocal(snake.roomId, segment),
      );
      if (localPlayerSegments.some((p) => p.x === head.x && p.y === head.y)) {
        const defeated = this.enemies.removeEnemy(snake.id) ?? snake;
        this.setEnemySnakeDefeatedFeedback(defeated, head, 'ran-into-player');
        roomsChanged.add(snake.roomId);
      }
    }
  }

  private checkRoamingSnakeBodyCollision(): boolean {
    const playerHead = this.snake.bodySegments[0];
    if (!playerHead) return false;

    const roamingSnakes = this.enemies.getRoamingSnakes();

    for (const snake of roamingSnakes) {
      if (snake.roomId !== this.snake.currentRoomId) continue;
      const localHead = this.worldToLocal(snake.roomId, playerHead);
      const body = snake.body ?? [snake.position];
      for (const segment of body) {
        if (segment.x === localHead.x && segment.y === localHead.y) {
          return true;
        }
      }
    }
    return false;
  }

  private setEnemySnakeDefeatedFeedback(
    enemy: EnemyInstance,
    localHead: Vector2Like,
    reason: 'ran-into-player' | 'apple',
  ): void {
    const world = this.localToWorld(enemy.roomId, localHead);
    this.setFlag('ui.enemySnakeDefeated', {
      x: world.x,
      y: world.y,
      roomId: enemy.roomId,
      kind: enemy.encounterKind,
      reason,
      length: enemy.body?.length ?? 1,
    });
  }

  private noteEnemySnakePressure(): void {
    const head = this.snake.bodySegments[0];
    if (!head) return;
    const roomId = this.snake.currentRoomId;
    const localHead = this.worldToLocal(roomId, head);
    let closest: { enemy: EnemyInstance; localHead: Vector2Like; distance: number } | null = null;
    const candidates = [
      ...this.enemies.getRivalSnakes(),
      ...this.enemies.getRoamingSnakes(),
    ].filter((enemy) => enemy.roomId === roomId);
    for (const enemy of candidates) {
      const enemyHead = enemy.body?.[0] ?? enemy.position;
      const distance = this.distance(localHead, enemyHead);
      if (distance <= 3 && (!closest || distance < closest.distance)) {
        closest = { enemy, localHead: enemyHead, distance };
      }
    }
    if (!closest) return;
    const world = this.localToWorld(roomId, closest.localHead);
    this.setFlag('ui.enemySnakeNear', {
      x: world.x,
      y: world.y,
      roomId,
      distance: closest.distance,
      kind: closest.enemy.encounterKind,
    });
  }

  private consumeAppleForRivalSnake(rival: EnemyInstance, roomsChanged: Set<string>): boolean {
    const consumption = this.apples.handleConsumption(
      rival.roomId,
      rival.aimDirection,
      false,
      rival.position,
    );
    if (!consumption.changed && !consumption.typeId) {
      return false;
    }

    roomsChanged.add(rival.roomId);
    if (consumption.fatal) {
      const defeated = this.enemies.removeEnemy(rival.id) ?? rival;
      this.setEnemySnakeDefeatedFeedback(defeated, rival.position, 'apple');
      return rival.roomId === this.snake.currentRoomId;
    }

    const score = Math.max(0, (rival.score ?? 0) + Math.max(0, consumption.rewards.bonusScore));
    const body = rival.body?.map((segment) => ({ ...segment })) ?? [{ ...rival.position }];
    const tail = body[body.length - 1] ?? rival.position;
    for (let i = 0; i < Math.max(0, consumption.rewards.growth); i += 1) {
      body.push({ ...tail });
    }
    const updated: EnemyInstance = {
      ...rival,
      body,
      score,
      flashTicks: 2,
    };
    this.enemies.updateEnemy(updated);
    const spawn = this.apples.ensureApple(
      rival.roomId,
      this.getRivalAppleOccupiedSegments(rival.roomId),
      score,
    );
    if (spawn.changed) {
      roomsChanged.add(rival.roomId);
    }
    return rival.roomId === this.snake.currentRoomId;
  }

  private resolveRivalSnakeMove(
    rival: EnemyInstance & { body: Vector2Like[] },
  ): { roomId: string; body: Vector2Like[]; direction: Vector2Like } | null {
    const directions = this.getRivalSnakeDirections(rival);
    for (const direction of directions) {
      const move = this.getRivalSnakeMoveTarget(rival, direction);
      if (!move) {
        continue;
      }
      const nextBody =
        move.roomId === rival.roomId
          ? [move.position, ...rival.body.slice(0, -1).map((segment) => ({ ...segment }))]
          : this.buildRivalSnakeBodyAfterRoomChange(
              move.roomId,
              move.position,
              direction,
              rival.body.length,
            );
      if (this.canRivalSnakeOccupy(move.roomId, nextBody, rival.id)) {
        return { roomId: move.roomId, body: nextBody, direction };
      }
    }
    return null;
  }

  private getRivalSnakeDirections(rival: EnemyInstance & { body?: Vector2Like[] }): Vector2Like[] {
    const apple = this.apples.getSnapshot(rival.roomId)?.position;
    const pathDirection = apple ? this.findRivalSnakePathDirection(rival, apple) : null;
    const preferred = pathDirection ? [pathDirection] : [];
    const fallback =
      (rival.score ?? 0) % 2 === 0
        ? [
            { x: 1, y: 0 },
            { x: 0, y: 1 },
            { x: -1, y: 0 },
            { x: 0, y: -1 },
          ]
        : [
            { x: 0, y: -1 },
            { x: 1, y: 0 },
            { x: 0, y: 1 },
            { x: -1, y: 0 },
          ];
    const seen = new Set<string>();
    return [...preferred, ...fallback].filter((direction) => {
      if (direction.x === 0 && direction.y === 0) return false;
      const key = `${direction.x},${direction.y}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  private findRivalSnakePathDirection(
    rival: EnemyInstance & { body?: Vector2Like[] },
    target: Vector2Like,
  ): Vector2Like | null {
    const start = rival.position;
    if (start.x === target.x && start.y === target.y) {
      return null;
    }

    const body = rival.body ?? [rival.position];
    const blocked = new Set(
      body
        .slice(0, -1)
        .filter((segment) => segment.x !== start.x || segment.y !== start.y)
        .map((segment) => `${segment.x},${segment.y}`),
    );
    for (const enemy of this.enemies.getEnemiesInRoom(rival.roomId)) {
      if (enemy.id !== rival.id) {
        blocked.add(`${enemy.position.x},${enemy.position.y}`);
      }
    }

    const queue: Array<{ position: Vector2Like; first: Vector2Like | null }> = [
      { position: start, first: null },
    ];
    const visited = new Set([`${start.x},${start.y}`]);
    const directions: Vector2Like[] = [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
    ];

    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) {
        break;
      }
      for (const direction of directions) {
        const next = {
          x: current.position.x + direction.x,
          y: current.position.y + direction.y,
        };
        const key = `${next.x},${next.y}`;
        if (
          visited.has(key) ||
          blocked.has(key) ||
          !this.isRivalSnakeLocalTileOpen(rival.roomId, next)
        ) {
          continue;
        }
        const first = current.first ?? direction;
        if (next.x === target.x && next.y === target.y) {
          return first;
        }
        visited.add(key);
        queue.push({ position: next, first });
      }
    }

    return null;
  }

  private getRivalSnakeMoveTarget(
    rival: EnemyInstance,
    direction: Vector2Like,
  ): { roomId: string; position: Vector2Like } | null {
    if (isCaveRoomId(rival.roomId)) {
      const position = {
        x: rival.position.x + direction.x,
        y: rival.position.y + direction.y,
      };
      return { roomId: rival.roomId, position };
    }

    let roomId = rival.roomId;
    let x = rival.position.x + direction.x;
    let y = rival.position.y + direction.y;
    let roomDx = 0;
    let roomDy = 0;
    if (x < 0) {
      x = this.config.grid.cols - 1;
      roomDx = -1;
    } else if (x >= this.config.grid.cols) {
      x = 0;
      roomDx = 1;
    }
    if (y < 0) {
      y = this.config.grid.rows - 1;
      roomDy = -1;
    } else if (y >= this.config.grid.rows) {
      y = 0;
      roomDy = 1;
    }
    if (roomDx !== 0 || roomDy !== 0) {
      const shifted = this.shiftRoomId(roomId, roomDx, roomDy);
      if (!shifted) {
        return null;
      }
      roomId = shifted;
    }
    return { roomId, position: { x, y } };
  }

  private buildRivalSnakeBodyAfterRoomChange(
    roomId: string,
    head: Vector2Like,
    direction: Vector2Like,
    length: number,
  ): Vector2Like[] {
    const body: Vector2Like[] = [];
    for (let i = 0; i < Math.max(1, length); i += 1) {
      body.push({
        x: Math.min(Math.max(head.x + direction.x * i, 0), this.config.grid.cols - 1),
        y: Math.min(Math.max(head.y + direction.y * i, 0), this.config.grid.rows - 1),
      });
    }
    return body.filter((segment) => this.isRivalSnakeLocalTileOpen(roomId, segment));
  }

  private canRivalSnakeOccupy(
    roomId: string,
    body: readonly Vector2Like[],
    enemyId: string,
  ): boolean {
    if (body.length === 0) {
      return false;
    }
    const seen = new Set<string>();
    for (const segment of body) {
      const key = `${segment.x},${segment.y}`;
      if (seen.has(key) || !this.isRivalSnakeLocalTileOpen(roomId, segment)) {
        return false;
      }
      seen.add(key);
    }
    const otherEnemies = this.enemies
      .getEnemiesInRoom(roomId)
      .filter((enemy) => enemy.id !== enemyId);
    return !body.some((segment) =>
      otherEnemies.some(
        (enemy) => enemy.position.x === segment.x && enemy.position.y === segment.y,
      ),
    );
  }

  private isRivalSnakeLocalTileOpen(roomId: string, local: Vector2Like): boolean {
    if (
      local.x < 0 ||
      local.y < 0 ||
      local.x >= this.config.grid.cols ||
      local.y >= this.config.grid.rows
    ) {
      return false;
    }
    const room = this.world.getRoom(roomId);
    const tile = room.layout[local.y]?.[local.x];
    return Boolean(
      tile &&
      !this.construction.isCreatureSolid(room, local.x, local.y) &&
      tile !== '~' &&
      !isBlockingTownTile(tile),
    );
  }

  private getRivalAppleOccupiedSegments(roomId: string): Vector2Like[] {
    const occupied = Array.from(this.snake.bodySegments);
    for (const rival of this.enemies.getRivalSnakes()) {
      const body = rival.body ?? [rival.position];
      for (const segment of body) {
        occupied.push(this.localToWorld(rival.roomId, segment));
      }
    }
    return occupied.filter((segment) => {
      const local = this.worldToLocal(roomId, segment);
      return (
        local.x >= 0 &&
        local.y >= 0 &&
        local.x < this.config.grid.cols &&
        local.y < this.config.grid.rows
      );
    });
  }

  private createDeathStepResult(
    deathReason: StepResult['deathReason'],
    options: StepResultStateOptions,
  ): StepResult {
    const deathPosition = this.getFlag<Record<string, unknown>>('internal.lastDeathPosition');
    getDebugBus()?.emit({
      type: 'snake.collision',
      category: 'snake',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        collisionTarget: deathReason,
        collisionEntity: this.getCollisionEntityDebug(deathReason),
        deathReason,
        roomId: this.snake.currentRoomId,
        deathPosition,
      },
    });
    getDebugBus()?.emit({
      type: 'snake.died',
      category: 'snake',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        reason: deathReason,
        roomId: this.snake.currentRoomId,
        snakeLength: this.getSnakeLength(),
        score: this.getScore(),
        deathPosition,
      },
    });
    getDebugBus()?.emit({
      type: 'death.resolution_started',
      category: 'game',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        reason: deathReason,
        roomId: this.snake.currentRoomId,
        collisionEntity: this.getCollisionEntityDebug(deathReason),
      },
    });
    return {
      status: 'dead',
      deathReason,
      apple: {
        eaten: options.appleEaten,
        rewards: options.appleRewards,
        worldPosition: options.appleWorldPosition,
        current: options.appleSnapshot,
        stateChanged: options.appleStateChanged,
      },
      roomsChanged: options.roomsChanged,
      roomChanged: options.roomHasChanged,
      questOffer: null,
      questsCompleted: [],
    };
  }

  private getCollisionEntityDebug(
    deathReason: StepResult['deathReason'] | string,
  ): CollisionEntityDebug {
    const lastCollision = this.getFlag<CollisionEntityDebug>('internal.lastCollisionEntity');
    if (lastCollision && (deathReason === 'predator-collision' || deathReason === 'shark')) {
      return lastCollision;
    }
    if (deathReason === 'boss') {
      const bossKind = this.getFlag<string>('internal.killedByBossKind');
      const bossName = this.getFlag<string>('internal.killedByBossName');
      return {
        category: 'boss',
        id: bossKind ? `boss:${bossKind}` : 'boss:unknown',
        label: bossName,
      };
    }
    if (deathReason === 'self') return { category: 'snake-body', id: 'player:self' };
    if (deathReason === 'wall') return { category: 'terrain', id: 'tile:wall' };
    if (deathReason === 'shielded') return { category: 'apple', id: 'apple:shielded' };
    if (deathReason === 'temperature') {
      const hazard = this.getFlag<string>('player.temperatureHazard') ?? 'unknown';
      return { category: 'hazard', id: `temperature:${hazard}` };
    }
    if (deathReason === 'lightning') return { category: 'hazard', id: 'weather:lightning' };
    if (deathReason === 'shark') return { category: 'enemy', id: 'enemy:shark' };
    if (deathReason === 'predator-collision') {
      return { category: 'unknown-creature', id: 'unknown-creature' };
    }
    if (deathReason === 'roaming-snake') return { category: 'enemy', id: 'enemy:roaming-snake' };
    if (deathReason === 'vehicle') return { category: 'hazard', id: 'vehicle:traffic' };
    if (deathReason === 'starvation') return { category: 'hazard', id: 'hunger:starvation' };
    if (deathReason === 'water') return { category: 'hazard', id: 'terrain:water' };
    return { category: 'unknown', id: `death:${deathReason}` };
  }

  private statusStepPhase(options: {
    roomsChanged: Set<string>;
    previousRoom: string;
    roomHasChanged: boolean;
    appleEaten: boolean;
    appleRewards?: AppleConsumptionResult['rewards'];
    appleWorldPosition?: Vector2Like | null;
    appleSnapshot: AppleSnapshot | null;
    appleStateChanged: boolean;
  }): StepResult | null {
    this.tickMomentumState();
    this.tickAmbushPreparation();
    this.tickPredationTimers();
    this.tickIslamFast(options.appleEaten);
    const followerStep = this.tickFollowers();
    if (followerStep.enemyDefeats > 0) {
      this.addScore(followerStep.enemyDefeats * 2);
      this.setFlag('ui.followerAction', {
        kind: 'enemy',
        count: followerStep.enemyDefeats,
      });
    }
    if (followerStep.animalDefeats > 0) {
      this.addScore(followerStep.animalDefeats);
      this.setFlag('ui.followerAction', {
        kind: 'animal',
        count: followerStep.animalDefeats,
      });
    }
    this.tickFortitudeStates();
    this.tickPlayerStates();
    this.tickPowerupState();
    if (this.tickLightningHazardState(options)) {
      return this.createLightningDeathOrPhoenixResult(options);
    }
    this.noteEnemySnakePressure();

    return null;
  }

  private createTemperatureDeathOrPhoenixResult(options: {
    roomsChanged: Set<string>;
    previousRoom: string;
    roomHasChanged: boolean;
    appleEaten: boolean;
    appleRewards?: AppleConsumptionResult['rewards'];
    appleWorldPosition?: Vector2Like | null;
    appleSnapshot: AppleSnapshot | null;
    appleStateChanged: boolean;
  }): StepResult {
    if (
      this.tryFortitudePhoenix(
        { status: 'dead', reason: 'temperature' },
        options.roomsChanged,
        options.previousRoom,
      )
    ) {
      return this.createAliveStepResult(options);
    }
    this.markDeathAtCurrentHead('temperature');
    return this.createDeathStepResult('temperature', {
      roomsChanged: options.roomsChanged,
      roomHasChanged: options.roomHasChanged,
      appleEaten: options.appleEaten,
      appleRewards: options.appleRewards,
      appleWorldPosition: options.appleWorldPosition,
      appleSnapshot: options.appleSnapshot,
      appleStateChanged: options.appleStateChanged,
    });
  }

  private createLightningDeathOrPhoenixResult(options: {
    roomsChanged: Set<string>;
    previousRoom: string;
    roomHasChanged: boolean;
    appleEaten: boolean;
    appleRewards?: AppleConsumptionResult['rewards'];
    appleWorldPosition?: Vector2Like | null;
    appleSnapshot: AppleSnapshot | null;
    appleStateChanged: boolean;
  }): StepResult {
    if (
      this.tryFortitudePhoenix(
        { status: 'dead', reason: 'lightning' },
        options.roomsChanged,
        options.previousRoom,
      )
    ) {
      return this.createAliveStepResult(options);
    }
    this.markDeathAtCurrentHead('lightning');
    return this.createDeathStepResult('lightning', {
      roomsChanged: options.roomsChanged,
      roomHasChanged: options.roomHasChanged,
      appleEaten: options.appleEaten,
      appleRewards: options.appleRewards,
      appleWorldPosition: options.appleWorldPosition,
      appleSnapshot: options.appleSnapshot,
      appleStateChanged: options.appleStateChanged,
    });
  }

  private revealBiomeIfChanged(roomId: string, room: RoomSnapshot): void {
    const lastBiomeId = this.getFlag<string>('ui.lastBiomeId');
    if (lastBiomeId === room.biomeId) {
      return;
    }
    const biome = getBiomeDefinition(room.biomeId);
    this.setFlag('ui.biomeReveal', {
      roomId,
      biomeId: room.biomeId,
      title: room.biomeTitle,
      temperature: biome.temperature,
      dangerLevel: biome.dangerLevel,
    });
    this.setFlag('ui.lastBiomeId', room.biomeId);
  }

  private queueLibertyLandmarkReveal(roomId: string, room: RoomSnapshot): void {
    if (room.biomeId !== 'liberty-badlands') {
      return;
    }
    const reveal = this.getLibertyLandmarkReveal(room);
    if (!reveal) {
      return;
    }
    const key = `ui.libertyLandmarkRevealed.${roomId}.${reveal.kind}`;
    if (this.getFlag<boolean>(key)) {
      return;
    }
    this.setFlag(key, true);
    const anchor = this.localToWorld(roomId, reveal);
    this.setFlag('ui.libertyLandmarkReveal', {
      roomId,
      ...reveal,
      x: anchor.x,
      y: anchor.y,
    });
  }

  private getLibertyLandmarkReveal(room: RoomSnapshot): {
    name: string;
    subtitle: string;
    x: number;
    y: number;
    kind: string;
  } | null {
    if (room.allNiteDiner) {
      return {
        name: room.allNiteDiner.dinerName,
        subtitle: 'All-Nite Diner',
        x: room.allNiteDiner.cook.x,
        y: room.allNiteDiner.cook.y,
        kind: 'diner',
      };
    }
    if (room.fireworkStand) {
      return {
        name: room.fireworkStand.standName,
        subtitle: 'Firework Stand',
        x: room.fireworkStand.vendor.x,
        y: room.fireworkStand.vendor.y,
        kind: 'fireworks',
      };
    }
    if (room.roadsideMonument) {
      return {
        name: room.roadsideMonument.monumentName,
        subtitle: 'Roadside Monument',
        x: room.roadsideMonument.docent.x,
        y: room.roadsideMonument.docent.y,
        kind: 'monument',
      };
    }
    if (room.jackalopeLodge) {
      return {
        name: room.jackalopeLodge.lodgeName,
        subtitle: 'Jackalope Lodge',
        x: room.jackalopeLodge.elder.x,
        y: room.jackalopeLodge.elder.y,
        kind: 'lodge',
      };
    }
    if (room.motelPool) {
      return {
        name: room.motelPool.poolName,
        subtitle: 'Motel Pool',
        x: room.motelPool.clerk.x,
        y: room.motelPool.clerk.y,
        kind: 'motelPool',
      };
    }
    if (room.gridironYard) {
      return {
        name: room.gridironYard.fieldName,
        subtitle: 'Gridiron Yard',
        x: room.gridironYard.coach.x,
        y: room.gridironYard.coach.y,
        kind: 'gridiron',
      };
    }
    if (room.billboardOracle) {
      return {
        name: room.billboardOracle.slogan,
        subtitle: 'Billboard Prophecy',
        x: room.billboardOracle.signPainter.x,
        y: room.billboardOracle.signPainter.y,
        kind: 'billboard',
      };
    }
    if (room.roadCrew) {
      return {
        name: room.roadCrew.roadName,
        subtitle: 'Roadside Assistance',
        x: room.roadCrew.ranger.x,
        y: room.roadCrew.ranger.y,
        kind: 'roadCrew',
      };
    }
    return null;
  }

  stepFootballs(
    headWorld: Vector2Like = this.snake.bodySegments[0] ?? { x: 0, y: 0 },
    roomsChanged: Set<string> = new Set<string>(),
  ): void {
    const roomId = this.snake.currentRoomId;
    const room = this.world.getRoom(roomId);
    const [roomX = 0, roomY = 0] = roomId.split(',').map(Number);
    const headLocal = {
      x: headWorld.x - roomX * this.config.grid.cols,
      y: headWorld.y - roomY * this.config.grid.rows,
    };
    const footballs = this.footballs.get(roomId) ?? [];
    if (footballs.length === 0) {
      return;
    }

    const nextFootballs: FootballInstance[] = [];
    for (const football of footballs) {
      if (football.position.x === headLocal.x && football.position.y === headLocal.y) {
        this.completeFootballCatch(roomId, headLocal);
        roomsChanged.add(roomId);
        continue;
      }

      const aged = { ...football, age: football.age + 1 };
      if (aged.age > aged.maxAge) {
        continue;
      }

      if (aged.state === 'grounded') {
        nextFootballs.push(aged);
        continue;
      }

      const nextPosition = {
        x: aged.position.x + aged.direction.x,
        y: aged.position.y + aged.direction.y,
      };
      if (!this.isCatchableFootballTile(room, nextPosition)) {
        const fumbleWorld = this.localToWorld(roomId, aged.position);
        this.setFlag('ui.footballFumble', { roomId, x: fumbleWorld.x, y: fumbleWorld.y });
        nextFootballs.push({ ...aged, state: 'grounded', age: 0, maxAge: 3 });
        roomsChanged.add(roomId);
        continue;
      }

      if (nextPosition.x === headLocal.x && nextPosition.y === headLocal.y) {
        this.completeFootballCatch(roomId, headLocal);
        roomsChanged.add(roomId);
        continue;
      }

      const receiver = this.findGridironReceiverAt(room, nextPosition);
      if (receiver && aged.state !== 'returning') {
        const returnDirection = this.resolveStepDirection(nextPosition, headLocal);
        nextFootballs.push({
          ...aged,
          position: nextPosition,
          direction: returnDirection,
          state: 'returning',
          target: headLocal,
          age: 0,
          maxAge: 9,
        });
        this.setFlag('ui.footballPass', {
          roomId,
          from: this.localToWorld(roomId, nextPosition),
          to: this.localToWorld(roomId, headLocal),
        });
        roomsChanged.add(roomId);
        continue;
      }

      nextFootballs.push({ ...aged, position: nextPosition });
      roomsChanged.add(roomId);
    }

    if (nextFootballs.length > 0) {
      this.footballs.set(roomId, nextFootballs);
    } else {
      this.footballs.delete(roomId);
    }
  }

  private tickBombs(roomsChanged: Set<string>): boolean {
    let playerDied = false;
    for (const [roomId, bombs] of Array.from(this.bombs.entries())) {
      const remaining: BombInstance[] = [];
      for (const bomb of bombs) {
        const ticking = { ...bomb, fuseTicks: bomb.fuseTicks - 1 };
        if (ticking.fuseTicks > 0) {
          remaining.push(ticking);
          roomsChanged.add(roomId);
          continue;
        }
        if (this.explodeBomb(ticking, roomsChanged)) {
          playerDied = true;
        }
      }
      if (remaining.length > 0) {
        this.bombs.set(roomId, remaining);
      } else {
        this.bombs.delete(roomId);
      }
    }
    return playerDied;
  }

  private explodeBomb(bomb: BombInstance, roomsChanged: Set<string>): boolean {
    const room = this.world.getRoom(bomb.roomId);
    let terrainChanged = false;
    for (let y = 0; y < room.layout.length; y += 1) {
      const row = room.layout[y];
      if (!row) continue;
      for (let x = 0; x < row.length; x += 1) {
        if (!this.isWithinBombRadius({ x, y }, bomb)) continue;
        const tile = row[x];
        if (isDestructibleTile(tile) && this.setRoomTile(bomb.roomId, x, y, '.')) {
          terrainChanged = true;
        }
      }
    }

    this.clearBombedPickups(bomb);
    this.damageBombedEnemies(bomb);
    this.damageBombedAnimals(bomb);
    const playerDied = this.damagePlayerFromBomb(bomb);
    for (const player of this.getPlayers()) {
      if (
        player.id === this.localPlayerId ||
        !isPlayerInWorld(player) ||
        player.snake.currentRoomId !== bomb.roomId
      )
        continue;
      this.runForPlayer(player.id, () => {
        this.setFlag('ui.bombExplosion', {
          roomId: bomb.roomId,
          x: bomb.position.x,
          y: bomb.position.y,
          radius: bomb.radius,
          damage: bomb.damage,
        });
        if (!this.damagePlayerFromBomb(bomb)) return;
        this.markDeathAtCurrentHead('bomb');
        const result = this.createDeathStepResult('bomb', {
          roomsChanged: new Set([bomb.roomId]),
          roomHasChanged: false,
          appleEaten: false,
          appleSnapshot: this.apples.getSnapshot(bomb.roomId),
          appleStateChanged: true,
        });
        this.pendingCombatResults.set(player.id, result);
        player.alive = false;
      });
    }
    if (bomb.roomId === this.snake.currentRoomId)
      this.setFlag('ui.bombExplosion', {
        roomId: bomb.roomId,
        x: bomb.position.x,
        y: bomb.position.y,
        radius: bomb.radius,
        damage: bomb.damage,
      });
    this.emitWorldEvent({
      type: 'bomb-exploded',
      roomId: bomb.roomId,
      severity: 26,
      loudness: 18,
      tags: ['bomb', 'explosion', terrainChanged ? 'terrain' : 'blast'],
      summary: 'A bomb exploded nearby.',
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: {
        x: bomb.position.x,
        y: bomb.position.y,
        radius: bomb.radius,
        damage: bomb.damage,
        terrainChanged,
      },
    });
    roomsChanged.add(bomb.roomId);
    if (playerDied) {
      this.markDeathAtCurrentHead('bomb');
    }
    return playerDied;
  }

  private clearBombedPickups(bomb: BombInstance): void {
    const room = this.world.getRoom(bomb.roomId);
    if (room.apple && this.isWithinBombRadius(room.apple, bomb)) {
      this.world.setApple(bomb.roomId, undefined);
      this.apples.clearApple(bomb.roomId);
    }
    if (room.treasure && this.isWithinBombRadius(room.treasure, bomb)) {
      this.world.setTreasure(bomb.roomId, undefined);
    }
    if (room.powerup && this.isWithinBombRadius(room.powerup, bomb)) {
      this.world.setPowerup(bomb.roomId, undefined);
    }
  }

  private damageBombedEnemies(bomb: BombInstance): void {
    const targets = this.enemies
      .getEnemiesInRoom(bomb.roomId)
      .filter((enemy) => this.isWithinBombRadius(enemy.position, bomb));
    for (const enemy of targets) {
      const hit = this.enemies.damageEnemyAt(
        bomb.roomId,
        this.localToWorld(bomb.roomId, enemy.position),
        bomb.damage,
      );
      if (hit.defeated) {
        this.setFlag('achievement.enemyDefeated', {
          enemyId: hit.defeated.id,
          method: 'bomb',
          roomId: bomb.roomId,
        });
      }
    }
  }

  private damageBombedAnimals(bomb: BombInstance): void {
    const targets = this.animals
      .getAnimalsInRoom(bomb.roomId)
      .filter((animal) => this.isWithinBombRadius(animal.position, bomb));
    for (const animal of targets) {
      const hit = this.animals.damageAnimal(bomb.roomId, animal.position, bomb.damage);
      if (hit.defeated) {
        const def = AnimalRegistry.getDefinition(hit.defeated.type);
        this.awardHuntedAnimal({
          animalId: hit.defeated.id,
          actorId: hit.defeated.actorId,
          animalType: hit.defeated.type,
          animalName: def.name,
          position: hit.defeated.position,
          drops: def.drops,
        });
      }
    }
  }

  /**
   * Canonical player damage application. Every hazard/combat path that hurts
   * the player funnels through here: health mutation, damage telemetry, low
   * health events, hit UI, and optional post-hit invulnerability.
   */
  private applyPlayerDamage(options: {
    amount: number;
    source: string;
    extra?: Record<string, unknown>;
    invulnTicks?: number;
    hitSource?: string;
    lowHealthSource?: string;
  }): { previous: number; current: number; max: number; killed: boolean } {
    const max = Number(this.getFlag<number>('player.maxHealth') ?? 3);
    const previous = Number(this.getFlag<number>('player.health') ?? max);
    if (!this.isLocalPlayerInWorld()) return { previous, current: previous, max, killed: false };
    const current = Math.max(0, previous - options.amount);
    this.setFlag('player.health', current);
    const damage = previous - current;
    if (damage > 0) {
      this.emitHealthDebug('snake.damaged', options.source, previous, current, max, {
        damage,
        ...options.extra,
      });
    }
    this.emitPlayerLowHealthEvent(current, max, options.lowHealthSource ?? options.source);
    this.setFlag('ui.healthRevealed', true);
    if (options.invulnTicks !== undefined) {
      this.grantUnifiedInvulnerability(options.invulnTicks);
    }
    const head = this.snake.bodySegments[0];
    if (head) {
      this.setFlag('ui.playerHit', {
        x: head.x,
        y: head.y,
        roomId: this.snake.currentRoomId,
        health: current,
        maxHealth: max,
        source: options.hitSource,
      });
    }
    return { previous, current, max, killed: current <= 0 };
  }

  private damagePlayerFromBomb(bomb: BombInstance): boolean {
    if (!this.isLocalPlayerInWorld() || bomb.roomId !== this.snake.currentRoomId) {
      return false;
    }
    const hitSegment = this.snake.bodySegments.some((segment) =>
      this.isWithinBombRadius(this.worldToLocal(bomb.roomId, segment), bomb),
    );
    if (!hitSegment) {
      return false;
    }
    const result = this.applyPlayerDamage({
      amount: bomb.damage,
      source: 'bomb',
      extra: { radius: bomb.radius },
    });
    return result.killed;
  }

  private isWithinBombRadius(position: Vector2Like, bomb: BombInstance): boolean {
    return isWithinEuclideanRadius(position, bomb.position, bomb.radius);
  }

  private isCatchableFootballTile(room: RoomSnapshot, position: Vector2Like): boolean {
    return (
      position.x >= 0 &&
      position.x < this.config.grid.cols &&
      position.y >= 0 &&
      position.y < this.config.grid.rows &&
      room.layout[position.y]?.[position.x] !== '#'
    );
  }

  private findGridironReceiverAt(room: RoomSnapshot, position: Vector2Like): Vector2Like | null {
    const actors = room.gridironYard ? [room.gridironYard.coach, ...room.gridironYard.players] : [];
    return actors.find((actor) => actor.x === position.x && actor.y === position.y) ?? null;
  }

  private resolveStepDirection(from: Vector2Like, to: Vector2Like): Vector2Like {
    const dx = to.x - from.x;
    const dy = to.y - from.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      return { x: Math.sign(dx), y: 0 };
    }
    return { x: 0, y: Math.sign(dy) };
  }

  private recordRoomTravelMetrics(previousRoom: string): void {
    const timeMs = Number(this.getFlag<number>('timeMs') ?? 0);
    const entryTimeMs = Number(this.getFlag<number>('roomEntryTimeMs') ?? timeMs);
    const entryPos = this.getFlag<{ x: number; y: number }>('roomEntryLocalPos');
    const previousHead = this.getFlag<{ x: number; y: number }>('internal.previousHead');
    if (entryPos && previousHead) {
      const [prevRoomX, prevRoomY] = previousRoom.split(',').map(Number);
      const prevLocalX = previousHead.x - prevRoomX * this.config.grid.cols;
      const prevLocalY = previousHead.y - prevRoomY * this.config.grid.rows;
      const distance = Math.abs(prevLocalX - entryPos.x) + Math.abs(prevLocalY - entryPos.y);
      this.setFlag('roomTravelDistance', distance);
      this.setFlag('roomTravelMs', Math.max(0, timeMs - entryTimeMs));
    } else {
      this.setFlag('roomTravelDistance', undefined);
      this.setFlag('roomTravelMs', undefined);
    }

    const head = this.snake.bodySegments[0];
    if (head) {
      const [roomX, roomY] = this.snake.currentRoomId.split(',').map(Number);
      this.setFlag('roomEntryLocalPos', {
        x: head.x - roomX * this.config.grid.cols,
        y: head.y - roomY * this.config.grid.rows,
      });
    } else {
      this.setFlag('roomEntryLocalPos', undefined);
    }
    this.setFlag('roomEntryTimeMs', timeMs);
  }

  getCurrentRoom(): RoomSnapshot {
    return this.getRoom(this.snake.currentRoomId);
  }

  getGeneratedRoomCount(): number {
    return this.world.getCachedRoomCount();
  }

  getGeneratedRoomIds(): string[] {
    return this.world.getCachedRoomIds();
  }

  getWorldGenerationIdentity(): WorldGenerationIdentity {
    return this.world.getWorldGenerationIdentity();
  }

  getDebugSnapshot(): Record<string, unknown> {
    const room = this.getCurrentRoom();
    const head = this.snake.bodySegments[0];
    const progression = getLevelProgressionView(this.levelProgression);
    return {
      currentRoom: this.snake.currentRoomId,
      room: serializeRoomSnapshot(room, { seed: this.worldSeed }),
      snake: {
        position: head ? { x: head.x, y: head.y } : null,
        direction: this.snake.directionVector,
        length: this.getSnakeLength(),
      },
      health: this.getFlag<number>('player.health') ?? null,
      score: this.getScore(),
      level: progression.level,
      xp: progression.lifetimeScore,
      currentBiome: room.biomeId,
      activeModifiers: {
        powerup: this.powerupState,
        characterMode: this.characterMode,
      },
      runSeed: this.worldSeed,
    };
  }

  // === BULLET TRAIN ===

  /** Move the snake to a room at a specific position. */
  moveToRoom(roomId: string, position: { x: number; y: number }): void {
    const room = this.world.getRoom(roomId);
    const [roomX, roomY] = this.parseRoomCoordinates(roomId);
    // Access internal body array to set head position
    const body = (this.snake as unknown as { body: Vector2Like[] }).body;
    body[0] = {
      x: roomX * this.config.grid.cols + position.x,
      y: roomY * this.config.grid.rows + position.y,
    };
    this.snake.currentRoomId = roomId;
    this.visitedRooms.add(roomId);
    this.setFlag('roomsVisited', this.visitedRooms.size);
    this.setFlag('traversal.manualResumePending', true);
    this.applyTownRuntimeToRoom(room);
    this.stampQuestActorsIntoRoom(room);
    this.ensureActorsFromRoomContent(room, true);
    this.actorMaterializationDirtyRooms.add(room.id);
    this.materializeActorsForRoom(room);
  }

  handlePlayerRoomTransition(
    previousRoomId: string,
    newRoomId: string,
    context: {
      mode: 'snake' | 'vehicle';
      direction: Vector2Like;
      localPosition?: Vector2Like;
    },
  ): void {
    if (previousRoomId === newRoomId) {
      return;
    }
    this.world.getRoom(newRoomId);
    this.snake.currentRoomId = newRoomId;
    const enteredRoom = this.world.getRoom(newRoomId);
    getDebugBus()?.emit({
      type: 'room.exited',
      category: 'room',
      verbosity: 'normal',
      roomId: previousRoomId,
      data: {
        roomId: previousRoomId,
        nextRoomId: newRoomId,
        exitDirection: context.direction,
        mode: context.mode,
      },
    });
    getDebugBus()?.emit({
      type: 'room.entered',
      category: 'room',
      verbosity: 'normal',
      roomId: newRoomId,
      data: {
        roomId: newRoomId,
        previousRoomId,
        entranceDirection: context.direction,
        biome: enteredRoom.biomeId,
        visitedBefore: this.visitedRooms.has(newRoomId),
        mode: context.mode,
      },
    });
    if (this.getFlag('growth.rootedColossus') && this.getSnakeLength() >= 16) {
      this.triggerProgressionShockwave(1, 4);
      this.setFlag('ui.rootedColossus', {
        message: 'ROOTED COLOSSUS - entry shockwave; 4 ward steps.',
      });
    }
    const [, , previousDepth = 0] = this.parseRoomCoordinates(previousRoomId);
    const [, , newDepth = 0] = this.parseRoomCoordinates(newRoomId);
    if (previousDepth !== newDepth) {
      this.setFlag('traversal.manualResumePending', true);
      if (
        context.mode === 'snake' &&
        this.world.getRoom(previousRoomId).portals.some((portal) => portal.destRoomId === newRoomId)
      ) {
        this.setFlag('traversal.ladderReturnRoomId', newRoomId);
      }
    }
    if (!this.visitedRooms.has(newRoomId)) {
      this.visitedRooms.add(newRoomId);
      const newRoom = this.world.getRoom(newRoomId);
      const newRoomSpawnPolicy = getSpawnPolicy(newRoom);
      if (newRoomSpawnPolicy.bosses === 'allow' && this._rng() < 0.03) {
        this.bosses.spawnBoss(newRoomId, 'freak-dennis', newRoom);
      }
      if (newRoomSpawnPolicy.bosses === 'allow' && this._rng() < 0.01) {
        this.bosses.spawnBoss(newRoomId, 'freaker-dennis', newRoom);
      }
      this.maybeSpawnBiomePhaseBoss(
        newRoomId,
        newRoom.biomeId,
        newRoomSpawnPolicy.bosses === 'allow',
        'jason-statham',
      );
      this.maybeSpawnBiomePhaseBoss(
        newRoomId,
        newRoom.biomeId,
        newRoomSpawnPolicy.bosses === 'allow',
        'freak-turkey',
      );
      if (newRoomSpawnPolicy.enemies === 'allow') {
        const atmosphere = this.getAtmosphereForRoom(newRoom);
        this.enemies.ensureEnemy(newRoomId, newRoom, [], atmosphere);
      }
      if (newRoomSpawnPolicy.animals === 'allow') {
        const atmosphere = this.getAtmosphereForRoom(newRoom);
        this.animals.ensureAnimals(newRoomId, newRoom, [], atmosphere);
      }
      if (newRoomSpawnPolicy.enemies === 'allow' || newRoomSpawnPolicy.animals === 'allow') {
        this.maybeQueueFreakJoeyEncounter(newRoomId);
      }
      this.revealBiomeIfChanged(newRoomId, newRoom);
      if (newRoom.village) {
        const maxHealth = Number(this.getFlag<number>('player.maxHealth') ?? 3);
        this.setFlag('player.health', maxHealth);
        this.addScore(3);
        this.setFlag('ui.villageReveal', {
          roomId: newRoomId,
          name: newRoom.village.name,
          x: newRoom.village.center.x,
          y: newRoom.village.center.y,
        });
      }
      if (newRoom.town) {
        const maxHealth = Number(this.getFlag<number>('player.maxHealth') ?? 3);
        this.setFlag('player.health', maxHealth);
        this.addScore(5);
        this.setFlag('ui.townReveal', {
          roomId: newRoomId,
          name: newRoom.town.name,
          mood: newRoom.town.mood,
          law: newRoom.town.laws[0]?.description,
          wantedLevel: newRoom.town.wantedLevel,
          x: newRoom.town.center.x,
          y: newRoom.town.center.y,
        });
      }
      this.queueLibertyLandmarkReveal(newRoomId, newRoom);
      this.handleGoblinCampEntered(newRoomId, newRoom);
    } else {
      const newRoom = this.world.getRoom(newRoomId);
      this.revealBiomeIfChanged(newRoomId, newRoom);
      this.queueLibertyLandmarkReveal(newRoomId, newRoom);
      this.handleGoblinCampEntered(newRoomId, newRoom);
    }
    const localPosition =
      context.localPosition ??
      this.worldToLocal(newRoomId, this.snake.bodySegments[0] ?? { x: 0, y: 0 });
    this.animals.transferTamedAnimals(previousRoomId, newRoomId, localPosition);
    const transitionedRoom = this.world.getRoom(newRoomId);
    if (transitionedRoom.town) {
      this.applyTownRuntimeToRoom(transitionedRoom);
      this.maybeMarkTownHostility(transitionedRoom);
    }
    this.recordRoomTravelMetrics(previousRoomId);
    this.setFlag('roomsVisited', this.visitedRooms.size);
    const relationshipTicks = this.relationshipController.tickNeglect(this.getRoomsVisitedCount());
    if (relationshipTicks.length > 0) {
      const latest = relationshipTicks[relationshipTicks.length - 1];
      this.setFlag('ui.relationshipEvent', {
        title: latest.title,
        message: latest.message,
        color: latest.color,
      });
    }
    this.handleEquipmentRoomRefund();
    this.handleStagedQuestRoomEntered(newRoomId);
    this.ensureActorsFromRoomContent(transitionedRoom, true);
    this.actorMaterializationDirtyRooms.add(transitionedRoom.id);
    this.materializeActorsForRoom(transitionedRoom);
    this.updateRegionalLawOnEntry(transitionedRoom, previousRoomId, localPosition);
    this.applyModernRunEvent({ kind: 'room', roomId: newRoomId });
    this.emitRoomReadyDebug(newRoomId, 'room-entry-population');
  }

  placeSnakeBodyAtLocal(roomId: string, headLocal: Vector2Like, direction: Vector2Like): void {
    this.world.getRoom(roomId);
    const headWorld = this.localToWorld(roomId, headLocal);
    const length = this.snake.bodySegments.length;
    const body = Array.from({ length }, (_, index) => ({
      x: headWorld.x - direction.x * index,
      y: headWorld.y - direction.y * index,
    }));
    this.snake.commitManeuverBody(body, direction, roomId);
    this.setFlag('roomsVisited', this.visitedRooms.size);
  }

  syncVehicleDriverToLocal(roomId: string, driverLocal: Vector2Like, direction: Vector2Like): void {
    this.world.getRoom(roomId);
    const driver = {
      x: Math.max(0, Math.min(this.config.grid.cols - 1, Math.floor(driverLocal.x))),
      y: Math.max(0, Math.min(this.config.grid.rows - 1, Math.floor(driverLocal.y))),
    };
    this.placeSnakeBodyAtLocal(roomId, driver, direction);
  }

  /** Get bullet train destinations for a station room. */
  getBulletTrainDestinations(stationId: string): Array<{
    roomId: string;
    exitX: number;
    exitY: number;
    arrivalFlavor: string;
    displayName: string;
    weight: number;
    coordinates?: string;
  }> {
    for (const room of this.world.snapshot().values()) {
      if (room.bulletTrainStation?.stationId === stationId) {
        return this.world.getBulletTrainDestinations(room.id);
      }
    }
    return [];
  }

  /** Mark a bullet train station as used. */
  markBulletTrainStationUsed(stationId: string): void {
    for (const room of this.world.snapshot().values()) {
      if (room.bulletTrainStation?.stationId === stationId) {
        this.world.markBulletTrainStationUsed(room.id);
        return;
      }
    }
  }

  /** Create a bullet train journey. */
  createBulletTrainJourney(
    stationRoomId: string,
    destinationRoomId: string,
  ): {
    stationRoomId: string;
    stationEntranceX: number;
    stationEntranceY: number;
    destinationRoomId: string;
    destinationExitX: number;
    destinationExitY: number;
    transitRooms: string[];
    transitProgress: number;
    startedAtMs: number;
    durationMs: number;
  } | null {
    return this.world.createBulletTrainJourney(stationRoomId, destinationRoomId);
  }

  // === ROLLERCOASTER ===

  /** Get rollercoaster destinations for a station room. */
  getRollercoasterDestinations(stationId: string): Array<{
    roomId: string;
    exitX: number;
    exitY: number;
    arrivalFlavor: string;
    displayName: string;
    weight: number;
    coordinates?: string;
  }> {
    for (const room of this.world.snapshot().values()) {
      if (room.rollercoasterStation?.stationId === stationId) {
        return this.world.getRollercoasterDestinations(room.id);
      }
    }
    return [];
  }

  /** Mark a rollercoaster station as used. */
  markRollercoasterStationUsed(stationId: string): void {
    for (const room of this.world.snapshot().values()) {
      if (room.rollercoasterStation?.stationId === stationId) {
        this.world.markRollercoasterStationUsed(room.id);
        return;
      }
    }
  }

  /** Create a rollercoaster journey. */
  createRollercoasterJourney(
    stationRoomId: string,
    destinationRoomId: string,
  ): {
    stationRoomId: string;
    stationEntranceX: number;
    stationEntranceY: number;
    destinationRoomId: string;
    destinationExitX: number;
    destinationExitY: number;
    transitRooms: string[];
    transitProgress: number;
    startedAtMs: number;
    durationMs: number;
    maxHeightReached: number;
    turnsCompleted: number;
  } | null {
    return this.world.createRollercoasterJourney(stationRoomId, destinationRoomId);
  }

  private isHeadOnWaterTile(): boolean {
    const head = this.snake.bodySegments[0];
    if (!head) {
      return false;
    }
    const room = this.world.getRoom(this.snake.currentRoomId);
    const [roomX, roomY] = this.parseRoomCoordinates(this.snake.currentRoomId);
    const localX = head.x - roomX * this.config.grid.cols;
    const localY = head.y - roomY * this.config.grid.rows;
    return tileHasTag(room.layout[localY]?.[localX], 'liquid');
  }

  isSnakeHeadOnWaterTile(): boolean {
    return this.isHeadOnWaterTile();
  }

  getCurrentTown(): TownStructure | null {
    const town = this.getCurrentRoom().town ?? null;
    return town ? this.applyTownRuntimeState(town) : null;
  }

  getNearbyTownBuildingDoor(): {
    entranceId: string;
    buildingId?: string;
    displayName: string;
    prompt: string;
    doorKind?: LayerEntrance['doorKind'];
    publicAccess: boolean;
    crimeOnEntry: boolean;
    locked: boolean;
    discovered: boolean;
  } | null {
    const head = this.snake.bodySegments[0];
    if (!head) return null;
    const room = this.world.getRoom(this.snake.currentRoomId);
    if (!room.town || !room.layerEntrances?.length) return null;
    const local = this.worldToLocal(room.id, head);
    const entrance = room.layerEntrances
      .filter((entry) => entry.kind === 'townInterior')
      .map((entry) => ({
        entry,
        distance: Math.abs(entry.x - local.x) + Math.abs(entry.y - local.y),
      }))
      .filter(({ distance }) => distance <= 1)
      .sort((a, b) => a.distance - b.distance)[0]?.entry;
    if (!entrance) return null;
    const discovered = entrance.discovered !== false;
    const locked = Boolean(entrance.locked);
    const publicAccess = entrance.publicAccess !== false;
    const displayName = entrance.displayName ?? entrance.label ?? 'Town Interior';
    const prompt =
      entrance.doorLabel ??
      (entrance.doorKind === 'guildGrateClosed'
        ? 'Inspect old grate'
        : entrance.doorKind === 'homeDoorClosed'
          ? `Open ${displayName}`
          : `Enter ${displayName}`);
    return {
      entranceId: entrance.id,
      buildingId: entrance.townBuildingId,
      displayName,
      prompt,
      doorKind: entrance.doorKind,
      publicAccess,
      crimeOnEntry: Boolean(entrance.crimeOnEntry),
      locked,
      discovered,
    };
  }

  resolveNearbyTownDoorAccess(): DoorAccessResolution | null {
    const hit = this.getNearbyTownBuildingDoor();
    if (!hit) {
      return null;
    }
    const room = this.world.getRoom(this.snake.currentRoomId);
    const entrance = room.layerEntrances?.find((entry) => entry.id === hit.entranceId);
    return entrance ? this.resolveTownDoorAccess(entrance) : null;
  }

  private resolveTownDoorAccess(entrance: LayerEntrance): DoorAccessResolution {
    const displayName = entrance.displayName ?? entrance.label ?? 'Town Interior';
    const buildingId = entrance.townBuildingId;
    const closureFlag = buildingId && this.getFlag<string>(`town.doorClosure.${buildingId}`);
    if (closureFlag) {
      return {
        access: 'closed',
        autoEnter: false,
        entranceId: entrance.id,
        buildingId,
        displayName,
        serviceId: buildingId,
        closureReason: closureFlag,
        actions: ['leave'],
      };
    }
    if (entrance.doorKind === 'homeDoorClosed') {
      return {
        access: 'locked',
        autoEnter: false,
        entranceId: entrance.id,
        buildingId,
        displayName,
        closureReason: 'Private residence',
        actions: ['knock', 'use-key', 'pick-lock', 'leave'],
      };
    }
    if (entrance.doorKind === 'guildGrateClosed') {
      return {
        access: 'locked',
        autoEnter: false,
        entranceId: entrance.id,
        buildingId,
        displayName,
        closureReason: 'Hidden entrance locked',
        actions: ['inspect', 'leave'],
      };
    }
    if (entrance.doorKind === 'shopDoorClosed') {
      const policy = townBusinessPolicyForTemplate(entrance.templateId, entrance.ownerResidentRole);
      const publicHours = policy?.publicHours ?? {
        opens: 'day' as const,
        closes: 'dusk' as const,
        label: 'day',
      };
      const serviceOpen = this.isTownBusinessOpenNow(policy);
      return {
        access: serviceOpen ? 'open' : 'closed',
        autoEnter: serviceOpen,
        entranceId: entrance.id,
        buildingId,
        displayName,
        serviceId: buildingId,
        publicHours,
        nextOpen: serviceOpen ? undefined : { dayPhase: 'day', label: 'day' },
        closureReason: serviceOpen ? undefined : `Closed until ${publicHours.opens}`,
        actions: serviceOpen ? ['enter', 'leave'] : ['knock', 'leave'],
      };
    }
    return {
      access: 'open',
      autoEnter: true,
      entranceId: entrance.id,
      buildingId,
      displayName,
      serviceId: buildingId,
      actions: ['enter', 'leave'],
    };
  }

  private isTownBusinessOpenNow(policy = townBusinessPolicyForRole('shopkeeper')): boolean {
    const phase = this.getAtmosphereState().dayPhase;
    return isTownBusinessOpenForPhase(policy, phase);
  }

  enterNearbyTownBuildingDoor(): { ok: boolean; message: string } {
    const hit = this.getNearbyTownBuildingDoor();
    if (!hit) {
      return { ok: false, message: 'There is no town door close enough.' };
    }
    const room = this.world.getRoom(this.snake.currentRoomId);
    const entrance = room.layerEntrances?.find((entry) => entry.id === hit.entranceId);
    if (!entrance) {
      return { ok: false, message: 'That town door has lost its hinges.' };
    }
    if (entrance.doorKind === 'guildGrateClosed') {
      const guildResult = this.investigateCurrentTownGuildGrate();
      return guildResult.ok
        ? guildResult
        : { ok: false, message: entrance.doorLabel ?? guildResult.message };
    }
    const access = this.resolveTownDoorAccess(entrance);
    if (access.access !== 'open' && entrance.doorKind !== 'homeDoorClosed') {
      return {
        ok: false,
        message: access.closureReason
          ? `${access.displayName} is closed: ${access.closureReason}.`
          : `${access.displayName} is closed.`,
      };
    }
    if (entrance.locked && entrance.doorKind !== 'homeDoorClosed')
      return { ok: false, message: 'The entrance is locked.' };
    const result = this.enterLayer(entrance, new Set(), 'interaction');
    if (result.ok && entrance.crimeOnEntry && entrance.doorKind === 'homeDoorClosed')
      return {
        ok: true,
        message: `You force open ${entrance.displayName ?? 'the residence'}. That is a crime, fuhgeddaboudit.`,
      };
    return result;
  }

  updateCurrentTown(town: TownStructure): TownStructure | null {
    const room = this.world.getRoom(this.snake.currentRoomId);
    if (!room.town || room.town.id !== town.id) {
      return null;
    }
    room.town = cloneTown(town);
    this.saveTownRuntimeState(room.town);
    this.world.updateTown(room.town);
    this.clearTownDispositionHostilityIfResolved(room.town);
    this.tickRegionalLawPursuit(room);
    return room.town;
  }

  applyCurrentTownCrime(
    kind: TownCrimeKind,
    witnessed = true,
    severity = 1,
  ): {
    ok: boolean;
    town?: TownStructure;
    message: string;
  } {
    const room = this.world.getRoom(this.snake.currentRoomId);
    const town = room.town ? this.applyTownRuntimeState(room.town) : undefined;
    if (!town) {
      return { ok: false, message: 'There is no town law to break here.' };
    }
    const next = applyTownCrime(town, {
      kind,
      witnessed,
      severity,
      roomId: room.id,
    });
    room.town = next;
    this.saveTownRuntimeState(next);
    this.world.updateTown(next);
    this.ensureActorsFromRoomContent(room);
    this.materializeActorsForRoom(room);
    this.emitWorldEvent({
      type: 'town-crime',
      roomId: room.id,
      severity: Math.max(10, Math.min(80, severity * 22 + (witnessed ? 12 : 0))),
      loudness: witnessed ? 35 : 8,
      tags: ['crime', kind, witnessed ? 'witnessed' : 'unwitnessed'],
      summary: witnessed
        ? `A ${kind} was witnessed in ${next.name}.`
        : `A ${kind} left suspicion behind in ${next.name}.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: {
        townId: next.id,
        kind,
        witnessed,
        wantedLevel: next.wantedLevel,
        suspicion: next.suspicion,
      },
    });
    if (witnessed && next.wantedLevel > 0) {
      this.dispatchRegionalLaw(room, next.id, {
        originTownId: next.id,
        wantedLevel: next.wantedLevel,
        responseLevel: next.wantedLevel,
        hops: 0,
      });
    }
    return {
      ok: true,
      town: next,
      message: witnessed
        ? `${formatWantedStars(next.wantedLevel)} ${getLawTier(next.wantedLevel).label}. The notice board will hear about this.`
        : 'No one saw it clearly, which is not the same as innocence.',
    };
  }

  private getRegionalPursuit(): RegionalPursuit | undefined {
    return this.getFlag<RegionalPursuit>('law.pursuit');
  }

  private getLawRecord(townId: string) {
    const saved = this.getFlag<TownRuntimeState>(`town.runtime.${townId}`);
    const pending = this.getFlag<Record<string, string[]>>('custom.roadCrimeReports');
    return clampWanted((saved?.wantedLevel ?? 0) + (pending?.[townId]?.length ?? 0));
  }

  private getLawResponseForTown(townId: string): RegionalLawResponse | undefined {
    const records = new Map(
      this.createTownRuntimeStore()
        .list()
        .map((state) => [state.townId, state.wantedLevel] as const),
    );
    const pending = this.getFlag<Record<string, string[]>>('custom.roadCrimeReports') ?? {};
    for (const id of Object.keys(pending)) records.set(id, this.getLawRecord(id));
    const roads = new Map<string, readonly [string, string]>();
    for (const room of this.world.snapshot().values()) {
      if (room.townRoad) roads.set(room.townRoad.id, room.townRoad.townIds);
    }
    return resolveRegionalLawResponse(townId, records, roads.values());
  }

  private releaseLawOfficer(actorId: string): void {
    const actor = this.actors.getActor(actorId);
    if (!actor || actor.flags.regionalLawPlayerId !== this.localPlayerId) return;
    this.actors.registry.update(actorId, (current) => ({
      ...current,
      flags: {
        ...current.flags,
        regionalLawPlayerId: undefined,
        regionalLawResponseLevel: undefined,
      },
    }));
    if (actor.goal?.reason === 'regional-law') {
      if (actor.goalStack?.length) this.actors.resumeGoal(actor.id, 'law-search-ended');
      else if (actor.scheduleGoal) this.actors.requestGoal(actor.id, actor.scheduleGoal, {
        replaceLowerPriority: true,
      });
      else this.actors.requestGoal(actor.id, { kind: 'idle', priority: 0 }, {
        replaceLowerPriority: true,
      });
    }
  }

  private clearRegionalPursuit(pursuit: RegionalPursuit): void {
    for (const id of pursuit.officerIds) this.releaseLawOfficer(id);
    this.setFlag('law.pursuit', undefined);
  }

  private directLawOfficer(actor: Actor, pursuit: RegionalPursuit): void {
    const assigned = actor.flags.regionalLawPlayerId === this.localPlayerId;
    this.actors.registry.update(actor.id, (current) => ({
      ...current,
      flags: {
        ...current.flags,
        regionalLawPlayerId: this.localPlayerId,
        regionalLawResponseLevel: pursuit.responseLevel,
      },
    }));
    this.actors.requestGoal(
      actor.id,
      {
        kind: 'seekPlayer',
        priority: 60,
        roomId: pursuit.lastKnownRoomId,
        targetPosition: pursuit.lastKnownPosition,
        reason: 'regional-law',
      },
      { interrupt: !assigned, replaceLowerPriority: true },
    );
  }

  private lawOfficerAvailable(actor: Actor): boolean {
    return (
      isTownGuardRole(actor.role) &&
      actor.health?.state !== 'dead' &&
      actor.health?.state !== 'downed' &&
      actor.hostility !== 'dead' &&
      actor.hostility !== 'hostile' &&
      actor.flags.dead !== true &&
      actor.flags.eaten !== true &&
      (!actor.flags.regionalLawPlayerId || actor.flags.regionalLawPlayerId === this.localPlayerId) &&
      (actor.goal?.reason === 'regional-law' || actor.goal?.kind !== 'attackActor')
    );
  }

  private dispatchRegionalLaw(
    room: RoomSnapshot,
    dispatchTownId: string,
    response: RegionalLawResponse,
    arrival?: Vector2Like,
  ): void {
    const old = this.getRegionalPursuit();
    const tier = getLawTier(response.responseLevel);
    const head = this.snake.bodySegments[0];
    if (!head && !arrival) return;
    const position = arrival ?? this.worldToLocalInRoom(room.id, head!);
    const candidates = new Map<string, Actor>();
    if (old?.originTownId === response.originTownId) {
      for (const id of old.officerIds) {
        const actor = this.actors.getActor(id);
        if (actor && this.lawOfficerAvailable(actor)) candidates.set(id, actor);
      }
    }
    for (const actor of this.actors.getActorsForTown(dispatchTownId)) {
      if (this.lawOfficerAvailable(actor)) candidates.set(actor.id, actor);
    }
    const officers = [...candidates.values()]
      .sort((a, b) => {
        const distance = (actor: Actor) =>
          actor.presence?.roomId === room.id
            ? manhattanDistance(actor.presence.position, position)
            : 1000;
        return distance(a) - distance(b) || a.id.localeCompare(b.id);
      })
      .slice(0, tier.officers);
    const pursuit: RegionalPursuit = {
      ...response,
      officerIds: officers.map((actor) => actor.id),
      lastKnownRoomId: room.id,
      lastKnownPosition: position,
      lastSeenAtMs: Number(this.getFlag<number>('timeMs') ?? 0),
    };
    for (const id of old?.officerIds ?? []) {
      if (!pursuit.officerIds.includes(id)) this.releaseLawOfficer(id);
    }
    for (const actor of officers) this.directLawOfficer(actor, pursuit);
    this.setFlag('law.pursuit', pursuit);
    if (!old || old.wantedLevel !== response.wantedLevel || old.hops !== response.hops) {
      const label = response.hops
        ? `Radio alert: ${formatWantedStars(response.wantedLevel)} ${tier.label}`
        : `${formatWantedStars(response.wantedLevel)} ${tier.label}`;
      this.setFlag('ui.questInteraction', { message: label });
    }
  }

  private updateRegionalLawOnEntry(
    room: RoomSnapshot,
    previousRoomId: string,
    arrival: Vector2Like,
  ): void {
    if (room.town) {
      const response = this.getLawResponseForTown(room.town.id);
      if (response) {
        this.dispatchRegionalLaw(room, room.town.id, response, arrival);
        return;
      }
    }
    const pursuit = this.getRegionalPursuit();
    if (!pursuit || pursuit.lastKnownRoomId !== previousRoomId) return;
    const previous = this.world.peekCachedRoom(previousRoomId);
    const exit =
      previous?.portals.find((portal) => portal.destRoomId === room.id) ??
      (previous?.layer?.parentRoomId === room.id ? previous.layer.exit : undefined) ??
      (this.isCoordinateRoomId(previousRoomId) && this.isCoordinateRoomId(room.id)
        ? this.edgeTargetForNeighbor(previousRoomId, room.id, arrival)
        : undefined);
    const seenLeaving = exit && pursuit.officerIds.some((id) => {
      const officer = this.actors.getActor(id);
      return officer?.presence?.roomId === previousRoomId &&
        manhattanDistance(officer.presence.position, exit) <= getLawTier(pursuit.responseLevel).sightRadius;
    });
    if (!seenLeaving) return;
    const next: RegionalPursuit = {
      ...pursuit,
      lastKnownRoomId: room.id,
      lastKnownPosition: arrival,
      lastSeenAtMs: Number(this.getFlag<number>('timeMs') ?? 0),
    };
    this.setFlag('law.pursuit', next);
    for (const id of next.officerIds) {
      const officer = this.actors.getActor(id);
      if (officer && this.lawOfficerAvailable(officer)) this.directLawOfficer(officer, next);
    }
  }

  private tickRegionalLawPursuit(room: RoomSnapshot): void {
    const pursuit = this.getRegionalPursuit();
    const player = this.getPlayer(this.localPlayerId);
    if (player && !isPlayerInWorld(player)) {
      if (pursuit) this.clearRegionalPursuit(pursuit);
      return;
    }
    if (!pursuit) {
      if (!room.town) return;
      const level = this.getLawRecord(room.town.id);
      if (!level) return;
      const head = this.snake.bodySegments[0];
      if (!head) return;
      const position = this.worldToLocalInRoom(room.id, head);
      const seen = this.actors.getActorsInRoom(room.id).some(
        (actor) =>
          actor.townId === room.town?.id &&
          this.lawOfficerAvailable(actor) &&
          actor.presence &&
          manhattanDistance(actor.presence.position, position) <= getLawTier(level).sightRadius,
      );
      if (seen) {
        this.dispatchRegionalLaw(room, room.town.id, {
          originTownId: room.town.id,
          wantedLevel: level,
          responseLevel: level,
          hops: 0,
        });
      }
      return;
    }
    const level = this.getLawRecord(pursuit.originTownId);
    const now = Number(this.getFlag<number>('timeMs') ?? 0);
    if (level === 0 || pursuit.hops > getLawTier(level).radioHops) {
      this.clearRegionalPursuit(pursuit);
      return;
    }
    const responseLevel = clampWanted(level - pursuit.hops);
    const tier = getLawTier(responseLevel);
    const officers = pursuit.officerIds.flatMap((id) => {
      const officer = this.actors.getActor(id);
      return officer && this.lawOfficerAvailable(officer) ? [officer] : [];
    }).slice(0, tier.officers);
    const head = this.snake.bodySegments[0];
    const position = head ? this.worldToLocalInRoom(room.id, head) : undefined;
    const seen = position && officers.some((officer) =>
      officer.presence?.roomId === room.id &&
      manhattanDistance(officer.presence.position, position) <= tier.sightRadius,
    );
    if (!seen && (now - pursuit.lastSeenAtMs >= tier.searchMs || now < pursuit.lastSeenAtMs)) {
      this.clearRegionalPursuit(pursuit);
      return;
    }
    const next: RegionalPursuit = {
      ...pursuit,
      wantedLevel: level,
      responseLevel,
      officerIds: officers.map((actor) => actor.id),
      lastKnownRoomId: seen ? room.id : pursuit.lastKnownRoomId,
      lastKnownPosition: seen && position ? position : pursuit.lastKnownPosition,
      lastSeenAtMs: seen ? now : pursuit.lastSeenAtMs,
    };
    const changed =
      level !== pursuit.wantedLevel ||
      next.lastKnownRoomId !== pursuit.lastKnownRoomId ||
      next.officerIds.length !== pursuit.officerIds.length ||
      (seen && now - pursuit.lastSeenAtMs >= 1_000);
    if (!changed) return;
    for (const id of pursuit.officerIds) {
      if (!next.officerIds.includes(id)) this.releaseLawOfficer(id);
    }
    for (const officer of officers) this.directLawOfficer(officer, next);
    this.setFlag('law.pursuit', next);
  }

  private maybeMarkTownHostility(room: RoomSnapshot): void {
    const town = room.town;
    if (!town) {
      return;
    }
    if (town.wantedLevel === 0 && this.isTownInOpenHostility(town)) {
      this.activateTownHostility(
        room,
        town,
        'The town alarm is still ringing. Guards move to intercept.',
        'town-open-hostility',
      );
      return;
    }
    const district = town.districtByRoomId[room.id];
    const thiefDistrict = district === 'backAlley' || district === 'guildHideout';
    if (!thiefDistrict || !town.thievesGuild || town.thievesGuild.karma >= -20) {
      return;
    }
    this.activateTownHostility(
      room,
      town,
      'The alley thieves have gone hostile.',
      'hostile-thieves-guild-standing',
    );
  }

  private isTownInOpenHostility(town: TownStructure): boolean {
    return town.wantedLevel >= 3 || (town.suspicion ?? 0) >= 65 || town.reputation <= -45;
  }

  isTownHostileForRoom(town: TownStructure, roomId: string): boolean {
    return this.isTownRoomHostile(town, roomId);
  }

  private isTownRoomHostile(town: TownStructure, roomId: string): boolean {
    const district = town.districtByRoomId[roomId];
    const guildDistrict = district === 'backAlley' || district === 'guildHideout';
    if (guildDistrict) {
      return (
        Boolean(this.getFlag<boolean>(`town.hostile.${town.id}.${roomId}`)) ||
        Boolean(this.getFlag<boolean>(`town.guildHostile.${town.id}`)) ||
        Boolean(town.thievesGuild && town.thievesGuild.karma < -20)
      );
    }
    return (
      this.isTownInOpenHostility(town) ||
      Boolean(this.getFlag<boolean>(`town.hostile.${town.id}.all`)) ||
      Boolean(this.getFlag<boolean>(`town.hostile.${town.id}.${roomId}`))
    );
  }

  private clearTownDispositionHostilityIfResolved(town: TownStructure): void {
    if (this.isTownInOpenHostility(town)) {
      return;
    }
    this.setFlag(`town.hostile.${town.id}.all`, undefined);
    for (const roomId of Object.keys(town.districtByRoomId)) {
      this.setFlag(`town.hostile.${town.id}.${roomId}`, undefined);
    }
    const residentRelationshipIds = new Set(
      town.residents.map((resident) => this.getTownResidentRelationshipId(town.id, resident.id)),
    );
    for (const room of this.world.snapshot().values()) {
      if (room.town?.id !== town.id) continue;
      for (const enemy of this.enemies.getEnemiesInRoom(room.id)) {
        const relationshipId = this.getRelationshipIdFromHostileNpc(enemy.id);
        if (relationshipId && residentRelationshipIds.has(relationshipId)) {
          this.enemies.removeEnemy(enemy.id);
          this.removeNpcBody(relationshipId);
        }
      }
    }
    for (const actor of this.actors.registry.getByTown(town.id)) {
      if (
        actor.playerHostility?.state !== 'hostile' ||
        actor.health?.state === 'dead' ||
        actor.flags.dead ||
        actor.flags.eaten ||
        actor.flags.relationshipStage === 'dead'
      ) {
        continue;
      }
      this.actors.setPlayerHostility(
        actor.id,
        'neutral',
        'town-hostility-resolved',
        this.getRoomsVisitedCount(),
      );
      this.actors.registry.update(actor.id, (current) => ({
        ...current,
        mood: {
          ...current.mood,
          anger: Math.min(current.mood.anger, 25),
          fear: Math.min(current.mood.fear, 35),
          stress: Math.min(current.mood.stress, 35),
        },
      }));
    }
  }

  private activateTownHostility(
    room: RoomSnapshot,
    town: TownStructure,
    label: string,
    reason: string,
  ): void {
    if (this.isTownInOpenHostility(town)) {
      this.setFlag(`town.hostile.${town.id}.all`, true);
    }
    this.setFlag(`town.hostile.${town.id}.${room.id}`, true);
    const townWideHostility = Boolean(this.getFlag<boolean>(`town.hostile.${town.id}.all`));
    const currentDistrict = town.districtByRoomId[room.id];
    const hostileResidents = townResidentsForRoom(town, room.id);
    const guards = hostileResidents.filter((resident) => isTownGuardRole(resident.role));
    const thieves = hostileResidents.filter((resident) => isTownCriminalRole(resident.role));
    const fallback = hostileResidents.filter((resident) => !isTownShopRole(resident.role));
    const selected =
      currentDistrict === 'backAlley' || currentDistrict === 'guildHideout'
        ? thieves.length > 0
          ? thieves
          : fallback
        : townWideHostility
          ? [...guards, ...fallback.filter((resident) => resident.role !== 'thiefContact')]
          : guards.length > 0
            ? guards
            : fallback.filter(
                (resident) => resident.role !== 'thief' && resident.role !== 'thiefContact',
              );
    const existing = new Set(this.enemies.getEnemiesInRoom(room.id).map((enemy) => enemy.id));
    selected.slice(0, 5).forEach((resident) => {
      const relationshipId = this.getTownResidentRelationshipId(town.id, resident.id);
      if (existing.has(`npc-hostile:${relationshipId}`)) {
        return;
      }
      if (room.layout[resident.y]?.[resident.x] === 'G') {
        const row = room.layout[resident.y]!;
        room.layout[resident.y] =
          row.substring(0, resident.x) + '.' + row.substring(resident.x + 1);
      }
      const actorId =
        resident.actorId ?? actorIdForTownResident(town.id, resident.id, resident.role);
      const actor = this.actors.registry.get(actorId);
      if (
        actor?.playerHostility?.state === 'hostile' ||
        actor?.hostility === 'dead' ||
        actor?.health?.state === 'dead' ||
        actor?.flags.dead ||
        actor?.flags.eaten
      ) {
        return;
      }
      this.actors.setPlayerHostility(actorId, 'hostile', reason, this.getRoomsVisitedCount());
      const body = this.ensureNpcBody(
        {
          id: relationshipId,
          actorId,
          displayName: resident.name,
          species: 'human',
          portraitId: resident.portraitId,
          homeRoomId: room.id,
          factionId: resident.factionId as FactionId,
        },
        { x: resident.x, y: resident.y },
        isStationaryTownRole(resident.role),
      );
      this.enemies.spawnHostileNpc(
        room.id,
        body.position,
        resident.name,
        3,
        relationshipId,
        3,
        actorId,
      );
    });
    const hostilityAnchor = this.localToWorld(room.id, town.center);
    this.setFlag('ui.townHostility', {
      roomId: room.id,
      x: hostilityAnchor.x,
      y: hostilityAnchor.y,
      label,
    });
  }

  getCurrentTownGuildInitiationStatus(): GuildInitiationStatus {
    const room = this.getCurrentRoom();
    const town = room.town;
    if (!town) {
      return { state: 'unavailable', pickpockets: 0, required: 3 };
    }
    if (town.discoveredGuild || town.thievesGuild?.discovered) {
      return { state: 'complete', pickpockets: 3, required: 3 };
    }
    const started = this.getFlag<boolean>(this.guildInitiationStartedFlagKey(town.id));
    const pickpockets = Math.min(
      3,
      Math.max(0, this.getFlag<number>(this.guildInitiationPickpocketsFlagKey(town.id)) ?? 0),
    );
    if (!started) {
      return { state: 'not-started', pickpockets, required: 3 };
    }
    return { state: pickpockets >= 3 ? 'ready' : 'active', pickpockets, required: 3 };
  }

  canPickpocketForCurrentTownGuild(): boolean {
    const status = this.getCurrentTownGuildInitiationStatus();
    return status.state === 'active' || status.state === 'ready' || status.state === 'complete';
  }

  discoverCurrentTownGuild(): { ok: boolean; town?: TownStructure; message: string } {
    return this.investigateCurrentTownGuildGrate();
  }

  investigateCurrentTownGuildGrate(): { ok: boolean; town?: TownStructure; message: string } {
    const room = this.getCurrentRoom();
    const town = room.town;
    if (!town) {
      return { ok: false, message: 'No guild hides in this room.' };
    }
    const district = town.districtByRoomId[room.id];
    if (district !== 'backAlley' && district !== 'guildHideout') {
      return { ok: false, town, message: 'The guild grate is somewhere seedier than here.' };
    }
    const status = this.getCurrentTownGuildInitiationStatus();
    if (status.state === 'complete') {
      this.addGuildGratePortal(room);
      return {
        ok: true,
        town,
        message: 'The grate is unlocked. Step onto it to descend into the Thieves Guild.',
      };
    }
    if (status.state === 'not-started') {
      this.setFlag(this.guildInitiationStartedFlagKey(town.id), true);
      this.setFlag(this.guildInitiationPickpocketsFlagKey(town.id), 0);
      return {
        ok: true,
        town,
        message: 'A note slides through the grate: lift three pockets in town, then return.',
      };
    }
    if (status.state === 'active') {
      return {
        ok: false,
        town,
        message: `The grate stays shut. Guild test: ${status.pickpockets}/${status.required} pockets lifted.`,
      };
    }
    const next = discoverThievesGuild(town);
    room.town = next;
    this.setFlag(this.guildInitiationStartedFlagKey(town.id), true);
    this.setFlag(this.guildInitiationPickpocketsFlagKey(town.id), 3);
    this.setFlag(this.guildInitiationCompleteFlagKey(town.id), true);
    this.saveTownRuntimeState(next);
    this.world.updateTown(next);
    this.addGuildGratePortal(room);
    return {
      ok: true,
      town: next,
      message: 'The grate clicks open. The Thieves Guild accepts your proof.',
    };
  }

  reduceCurrentTownWantedViaGuild(): {
    ok: boolean;
    town?: TownStructure;
    message: string;
    cost: number;
  } {
    const room = this.world.getRoom(this.snake.currentRoomId);
    const town = room.town;
    if (!town) {
      return { ok: false, message: 'No town wanted posters are watching you.', cost: 0 };
    }
    const result = reduceWantedViaGuild(town);
    if (result.cost > 0 && this.getScore() < result.cost) {
      return {
        ok: false,
        town,
        message: `The guild wants ${result.cost} score to blur the posters.`,
        cost: result.cost,
      };
    }
    if (result.cost > 0) {
      this.addScore(-result.cost);
    }
    room.town = result.town;
    this.saveTownRuntimeState(result.town);
    this.world.updateTown(result.town);
    return { ok: true, town: result.town, message: result.message, cost: result.cost };
  }

  resolveCurrentTownGuildJob(
    jobId: string,
    success: boolean,
  ): {
    ok: boolean;
    town?: TownStructure;
    message: string;
    rewardScore: number;
  } {
    const room = this.world.getRoom(this.snake.currentRoomId);
    const town = room.town;
    if (!town) {
      return { ok: false, message: 'No guild job can be resolved here.', rewardScore: 0 };
    }
    const job = town.guildJobs.find((entry) => entry.id === jobId);
    if (!job) {
      return {
        ok: false,
        town,
        message: 'That guild job is no longer on the board.',
        rewardScore: 0,
      };
    }
    const next = resolveGuildJob(town, jobId, success);
    const resolvedJob = next.guildJobs.find((entry) => entry.id === jobId);
    let rewardScore = 0;
    if (success && resolvedJob?.reward.kind === 'currency') {
      rewardScore = resolvedJob.reward.amount ?? 0;
      this.addScore(rewardScore);
    }
    room.town = next;
    this.saveTownRuntimeState(next);
    this.world.updateTown(next);
    if (success) {
      const karmaCost = job.kind === 'houseJob' ? -8 : job.kind === 'pickpocket' ? -5 : -3;
      this.changeKarma(karmaCost, job.kind);
    }
    return {
      ok: true,
      town: next,
      rewardScore,
      message: success
        ? this.describeGuildJobSuccess(job.kind, rewardScore)
        : 'The job goes crooked. Guards learn new adjectives for snake.',
    };
  }

  getNearbyTownGate(): {
    gateId: string;
    kind: 'entrance' | 'exit';
    state: 'closed' | 'open';
    perspective: 'inside' | 'outside';
    canOpen: boolean;
    reasonIfBlocked?: string;
    prompt: string;
  } | null {
    const room = this.getCurrentRoom();
    const town = room.town;
    if (!town) {
      return null;
    }
    const head = this.snake.bodySegments[0];
    if (!head) {
      return null;
    }
    const local = this.worldToLocal(room.id, head);
    const gateMatch = (town.gates ?? [])
      .map((gate) => {
        const perspective =
          gate.townRoomId === room.id
            ? 'inside'
            : gate.approachRoomId === room.id
              ? 'outside'
              : null;
        if (!perspective) return null;
        const side = perspective === 'inside' ? gate.side : this.oppositeSide(gate.side);
        const targets = this.getTownGateInteractionTiles(side);
        const distance = Math.min(
          ...targets.map((target) => Math.abs(target.x - local.x) + Math.abs(target.y - local.y)),
        );
        return { gate, perspective, distance };
      })
      .filter(
        (entry): entry is { gate: TownGate; perspective: 'inside' | 'outside'; distance: number } =>
          Boolean(entry),
      )
      .sort((a, b) => a.distance - b.distance)[0];
    if (!gateMatch || gateMatch.distance > 3) {
      return null;
    }
    const { gate, perspective } = gateMatch;
    const state = this.isTownGateOpen(town, gate) ? 'open' : gate.state;
    if (this.isTownRoomHostile(town, room.id)) {
      return {
        gateId: gate.id,
        kind: gate.kind,
        state,
        perspective,
        canOpen: false,
        reasonIfBlocked: 'The guards are hostile. No one is opening gates for you now.',
        prompt: 'Gate locked down',
      };
    }
    if (gate.kind === 'exit' && perspective === 'outside' && state === 'closed') {
      return {
        gateId: gate.id,
        kind: gate.kind,
        state,
        perspective,
        canOpen: false,
        reasonIfBlocked: 'The outside latch has no handle. This gate opens from inside town.',
        prompt: 'Gate opens from inside',
      };
    }
    return {
      gateId: gate.id,
      kind: gate.kind,
      state,
      perspective,
      canOpen: state === 'closed',
      prompt:
        state === 'open' ? 'Gate open' : gate.kind === 'exit' ? 'Open back gate' : 'Open town gate',
    };
  }

  openNearbyTownGate(): { ok: boolean; message: string } {
    const nearby = this.getNearbyTownGate();
    if (!nearby) {
      return { ok: false, message: 'There is no town gate here.' };
    }
    if (nearby.state === 'open') {
      return { ok: true, message: 'The gate is already open.' };
    }
    if (!nearby.canOpen) {
      return { ok: false, message: nearby.reasonIfBlocked ?? 'The gate will not open.' };
    }
    const room = this.getCurrentRoom();
    const town = room.town;
    if (!town) {
      return { ok: false, message: 'There is no town gate here.' };
    }
    const gate = (town.gates ?? []).find((entry) => entry.id === nearby.gateId);
    if (!gate) {
      return { ok: false, message: 'There is no town gate here.' };
    }
    const gateTax = nearby.perspective === 'outside' ? 75 : 0;
    if (gateTax > 0 && this.getScore() < gateTax) {
      return { ok: false, message: `The guard wants a ${gateTax} score gate tax.` };
    }
    if (gateTax > 0) {
      this.addScore(-gateTax);
    }
    this.setFlag(this.townGateFlagKey(town.id, gate), true);
    const nextTown = {
      ...town,
      gates: (town.gates ?? []).map((entry) =>
        entry.id === gate.id ? { ...entry, state: 'open' as const } : entry,
      ),
    };
    room.town = nextTown;
    this.patchTownGateInCachedRooms(nextTown, gate.id);
    this.saveTownRuntimeState(nextTown);
    this.world.updateTown(nextTown);
    this.emitWorldEvent({
      type: 'gate-opened',
      roomId: room.id,
      severity: 12,
      loudness: 8,
      tags: gateTax > 0 ? ['town', 'gate', 'tax', gate.kind] : ['town', 'gate', gate.kind],
      summary:
        gate.kind === 'exit'
          ? gateTax > 0
            ? `${town.name}'s back gate opened after the snake paid the exit tax.`
            : `${town.name}'s back gate opened from inside town.`
          : gateTax > 0
            ? `${town.name}'s front gate opened after the snake paid the gate tax.`
            : `${town.name}'s front gate opened from inside town.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { townId: town.id, gateId: gate.id, kind: gate.kind, gateTax },
    });
    return {
      ok: true,
      message:
        gate.kind === 'exit'
          ? gateTax > 0
            ? `The guard takes ${gateTax} score and opens the back gate.`
            : 'The inner exit guard opens the back gate.'
          : gateTax > 0
            ? `The guard takes ${gateTax} score and opens the gate.`
            : 'The inner gate guard opens the gate.',
    };
  }

  openCurrentTownGate(): { ok: boolean; message: string } {
    return this.openNearbyTownGate();
  }

  private getPersonalLawBase(town: TownStructure): TownStructure {
    if (this.players.size <= 1 || this.getFlag(`town.runtime.${town.id}`)) return town;
    // Room snapshots are shared; a new player's criminal record must not inherit
    // the wanted level, suspicion or reputation last projected by another player.
    return { ...town, wantedLevel: 0, suspicion: 0, reputation: 0 };
  }

  private applyTownRuntimeState(town: TownStructure): TownStructure {
    const baseTown = this.getPersonalLawBase(this.ensurePhysicalTrainerInTown(town));
    const next = this.createTownRuntimeStore().applyToTown(baseTown);
    // Without a runtime record applyToTown returns the original room town.
    // Do not assign gates to it: the room is revision-tracked and a selector
    // read would then mark the room changed on every network publication.
    return {
      ...next,
      gates: (next.gates ?? []).map((gate) =>
        this.getFlag<boolean>(this.townGateFlagKey(next.id, gate))
          ? { ...gate, state: 'open' }
          : gate,
      ),
    };
  }

  private getTownRuntimeState(town: TownStructure): TownRuntimeState | undefined {
    return this.createTownRuntimeStore().get(town.id);
  }

  private getOrCreateTownRuntimeState(town: TownStructure): TownRuntimeState {
    const runtime = this.getTownRuntimeState(town);
    if (runtime) {
      return runtime;
    }
    return this.createTownRuntimeStore().update(town.id, (state) => state);
  }

  private getTownCivicState(town: TownStructure): TownCivicState {
    return this.getOrCreateTownRuntimeState(town).civic;
  }

  private findTownById(townId: string | undefined): TownStructure | undefined {
    const town = townId ? this.findBaseTownById(townId) : undefined;
    return town ? this.applyTownRuntimeState(town) : undefined;
  }

  private getActivePlayerCampaignTownIds(): string[] {
    return this.createTownRuntimeStore()
      .list()
      .filter((runtime) => Boolean(runtime.civic.activeElection))
      .map((runtime) => runtime.townId);
  }

  private updateTownCivicState(town: TownStructure, civic: TownCivicState): TownRuntimeState {
    return this.createTownRuntimeStore().update(town.id, (state) => ({ ...state, civic }));
  }

  private ensurePhysicalTrainerInTown(town: TownStructure): TownStructure {
    if (
      !(town.townTags ?? []).includes('human') ||
      town.residents.some((resident) => resident.role === 'physicalTrainer')
    ) {
      return town;
    }

    const next = cloneTown(town);
    const roomId = this.getPhysicalTrainerRoomId(next);
    const x = Math.max(
      2,
      Math.min(this.config.grid.cols - 3, Math.floor(this.config.grid.cols / 2)),
    );
    const y = Math.max(
      2,
      Math.min(this.config.grid.rows - 3, Math.floor(this.config.grid.rows / 2)),
    );
    const name = 'Coach Marco';
    const id = `${next.id}:physical-trainer`;
    const profile = createHumanoidIdentity(name);
    const resident: TownStructure['residents'][number] = {
      ...profile,
      id,
      name,
      actorId: `town:${next.id}:physicalTrainer:${id}`,
      x,
      y,
      role: 'physicalTrainer',
      homeRoomId: roomId,
      workRoomId: roomId,
      townId: next.id,
      factionId: next.factionId,
    };

    next.residents = [...next.residents, resident];
    next.residentPresences = [
      ...(next.residentPresences ?? []),
      {
        residentId: id,
        roomId,
        x,
        y,
        source: 'district',
        role: 'physicalTrainer',
      },
    ];
    return next;
  }

  private getPhysicalTrainerRoomId(town: TownStructure): string {
    const preferredDistricts = new Set(['residentialStreet', 'residential']);
    const preferred = Object.entries(town.districtByRoomId).find(([, district]) =>
      preferredDistricts.has(district),
    );
    return preferred?.[0] ?? town.entranceRoomId;
  }

  private saveTownRuntimeState(town: TownStructure): void {
    const previous = this.getTownRuntimeState(town);
    this.createTownRuntimeStore().update(town.id, (runtime) => ({
      ...runtime,
      ...createTownRuntimeState(town, this.civic, previous),
      openedGates: [
        ...new Set([
          ...(previous?.openedGates ?? []),
          ...(town.gates ?? [])
            .filter(
              (gate) =>
                gate.state === 'open' || this.getFlag<boolean>(this.townGateFlagKey(town.id, gate)),
            )
            .map((gate) => gate.id),
        ]),
      ],
      civic: previous?.civic ?? runtime.civic,
    }));
  }

  private createTownRuntimeStore(): TownRuntimeStore {
    return new FlagTownRuntimeStore(
      (key) => this.getFlag(key),
      (key, value) => this.setFlag(key, value),
      (townId) => {
        const town = this.findBaseTownById(townId);
        return town ? this.getPersonalLawBase(town) : undefined;
      },
      () => Object.entries(this.snake.flags),
    );
  }

  private findBaseTownById(townId: string): TownStructure | undefined {
    const current = this.world.peekCachedRoom(this.snake.currentRoomId)?.town;
    if (current?.id === townId) return this.ensurePhysicalTrainerInTown(current);
    const indexed = this.world.getTownById(townId);
    if (indexed) return this.ensurePhysicalTrainerInTown(indexed);
    for (const room of this.world.snapshot().values()) {
      if (room.town?.id === townId) {
        return this.ensurePhysicalTrainerInTown(room.town);
      }
    }
    return undefined;
  }

  describeTownRoom(kind: TownRoomKind): string {
    switch (kind) {
      case 'outskirts':
        return 'Fenceposts appear where wilderness was pretending it had no neighbors.';
      case 'gate':
        return 'The gate guards watch the road, your mouth, and each other.';
      case 'townCenter':
      case 'square':
        return 'The square is all notices, gossip, and legal-looking benches.';
      case 'market':
      case 'marketStreet':
        return 'The market is louder than a bag of coins dropped into soup.';
      case 'tavern':
      case 'tavernInterior':
        return 'The tavern smells like stew, spilled confessions, and future dates.';
      case 'residential':
      case 'residentialStreet':
        return 'Homes press close together, each window inventing a rumor.';
      case 'backAlley':
        return 'The back alley narrows into chalk marks and plausible deniability.';
      case 'guildHideout':
        return 'A cellar door opens into a room where everyone has already noticed you.';
      case 'exit':
      case 'townExit':
        return 'The back road points out of town before anyone changes their mind.';
    }
  }

  private describeGuildJobSuccess(kind: GuildJobKind, rewardScore: number): string {
    switch (kind) {
      case 'pickpocket':
        return `Market pocket picked. Guild karma rises${rewardScore > 0 ? ` and +${rewardScore} score lands quietly.` : '.'}`;
      case 'houseJob':
        return 'Residential ledger lifted. The guild sands one edge off your wanted poster.';
      case 'smugglePackage':
        return 'Package moved from gate to alley. It only whispered twice.';
    }
  }

  private markDeathAtCurrentHead(reason?: StepResult['deathReason'] | string): void {
    const head = this.snake.bodySegments[0] ?? { x: 0, y: 0 };
    const roomId = this.snake.currentRoomId;
    const address = parseCoordinateRoomId(roomId);
    const roomX = address?.x ?? 0;
    const roomY = address?.y ?? 0;
    const local = {
      x: head.x - roomX * this.config.grid.cols,
      y: head.y - roomY * this.config.grid.rows,
    };
    const room = this.world.getRoom(roomId);
    this.setFlag('internal.lastDeathPosition', {
      world: { x: head.x, y: head.y },
      local,
      roomId,
      tile: room.layout[local.y]?.[local.x],
      direction: this.snake.directionVector,
      reason,
    });
    this.setFlag('recent.deathReason', reason ?? 'unknown');
    this.emitWorldEvent({
      type: 'player-death',
      roomId,
      severity: 65,
      loudness: 35,
      tags: ['player', 'death', String(reason ?? 'unknown')],
      summary: `The snake died${reason ? ` to ${reason}` : ''}.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { reason: reason ?? 'unknown', local },
    });
  }

  getRoom(roomId: string) {
    if (this.replicaSnapshot?.clientState) {
      const room = this.world.peekCachedRoom(roomId);
      if (!room) throw new Error('Room is absent from authoritative snapshot');
      return room;
    }
    return this.world.getRoom(roomId);
  }

  peekCachedRoom(roomId: string): RoomSnapshot | undefined {
    return this.world.peekCachedRoom(roomId);
  }

  claimRoom(
    roomId: string = this.snake.currentRoomId,
    ownerId: string = this.localPlayerId,
    permissions?: readonly ConstructionPermission[],
  ) {
    return this.construction.claimRoom(roomId, ownerId, permissions);
  }

  getRoomClaim(roomId: string = this.snake.currentRoomId) {
    return this.construction.getClaim(roomId);
  }

  getRoomClaims() {
    return this.construction.getClaims();
  }
  getFarmRoomIds() {
    return this.farming.roomIds();
  }
  getFarmingState(roomIds?: readonly string[]) {
    return this.farming.save(roomIds);
  }
  getFarmJournal() {
    return CROPS.map((crop) => ({
      ...crop,
      ownedSeeds: this.inventory.getItemCount(crop.seedItemId),
    }));
  }
  getFarmCells(roomId = this.snake.currentRoomId) {
    return this.farming.cells(roomId);
  }

  /** Farming uses inventory tools without consuming an armor/weapon slot. */
  getFarmTool(): string | undefined {
    const tool = this.getFlag<string>('farm.selectedTool');
    if (!tool || this.inventory.getItemCount(tool) < 1) return undefined;
    return tool === 'farm-hoe' ||
      tool === 'watering-can' ||
      tool === 'garden-watering-can' ||
      tool === 'farm-compost' ||
      tool === 'garden-fertilizer' ||
      tool === 'farm-magic-bed' ||
      CROPS.some((crop) => crop.seedItemId === tool)
      ? tool
      : undefined;
  }

  getFarmToolTarget(): Vector2Like {
    return { ...this.snake.directionVector };
  }

  exitFarmToolMode(): { ok: boolean; message: string } {
    this.setFlag('farm.selectedTool', undefined);
    this.setFlag('traversal.manualResumePending', undefined);
    return { ok: true, message: 'Put away farming tools.' };
  }

  /** Deliberate one-tile movement: never step through solid world geometry or the tail. */
  stepFarmToolMode(direction: Vector2Like): { ok: boolean; message: string } {
    if (!this.getFarmTool()) return { ok: false, message: 'Select a farming tool first.' };
    if (
      !Number.isInteger(direction.x) ||
      !Number.isInteger(direction.y) ||
      Math.abs(direction.x) + Math.abs(direction.y) !== 1
    )
      return { ok: false, message: 'Choose a cardinal direction.' };
    const head = this.snake.bodySegments[0];
    if (!head || !this.isLocalPlayerInWorld() || this.getPlayerHealth().current <= 0)
      return { ok: false, message: 'Cannot tend land while absent or dead.' };
    const room = this.getCurrentRoom();
    const local = this.worldToLocal(room.id, head);
    const next = { x: local.x + direction.x, y: local.y + direction.y };
    if (
      next.x < 1 ||
      next.y < 1 ||
      next.x >= this.config.grid.cols - 1 ||
      next.y >= this.config.grid.rows - 1 ||
      room.layout[next.y]?.[next.x] === '~' ||
      this.isEffectivelySolidCell(room, next.x, next.y)
    )
      return { ok: false, message: 'The path is blocked.' };
    if (
      this.snake.bodySegments.slice(1).some((part) => {
        const position = this.worldToLocal(room.id, part);
        return position.x === next.x && position.y === next.y;
      })
    )
      return { ok: false, message: 'Your tail blocks the path.' };
    if (
      [
        ...this.collectActorOccupancy(room.id),
        ...this.collectEnemyOccupancy(room.id),
        ...this.collectBossOccupancy(room.id),
      ].some((actor) => actor.x === next.x && actor.y === next.y)
    )
      return { ok: false, message: 'Someone is standing there.' };
    this.snake.forceDirection(direction.x, direction.y);
    this.moveToRoom(room.id, next);
    return { ok: true, message: 'Moved one farming step.' };
  }
  getFarmContextToken(): string {
    const head = this.snake.bodySegments[0];
    return `${this.snake.currentRoomId}:${head?.x}:${head?.y}:${this.getRoomsVisitedCount()}`;
  }

  executeAgricultureCommand(
    command: Extract<
      import('../session/SceneActionCommand.js').SceneActionCommand,
      { type: 'farmingAction' | 'territoryAction' | 'farmSellAction' | 'houseAction' }
    >,
  ) {
    const result = this.farming.transact(this.localPlayerId, command.nonce, () => {
      if (command.contextToken !== this.getFarmContextToken())
        return {
          ok: false,
          message: 'The player moved or changed rooms. Choose the current target again.',
        };
      if (command.type === 'farmingAction') return this.performFarmAction(command);
      if (command.type === 'houseAction') {
        const ok =
          this.snake.currentRoomId === HOUSE_ROOM_ID && this.purchaseHouseItem(command.kind);
        return {
          ok,
          message: ok
            ? 'House upgrade installed.'
            : 'House purchase requires the house, enough score and an available upgrade.',
        };
      }
      if (command.type === 'farmSellAction')
        return this.sellFarmProduce(command.merchantActorId, command.itemId, command.count);
      if (command.action === 'claimCurrentRoom') return this.purchaseCurrentRoomClaim();
      if (command.action === 'releaseCurrentRoom')
        return this.releaseCurrentRoomClaim(command.confirmed === true);
      if (command.action === 'designateMunicipalFarm') return this.designateMunicipalFarm();
      if (command.action === 'grant' || command.action === 'revoke')
        return this.setRoomPermission(
          command.granteePlayerId,
          command.permission,
          command.action === 'grant',
        );
      return { ok: false, message: 'Unknown territory action.' };
    });
    return { ...result, agricultureNonce: this.farming.actionNonce(this.localPlayerId) };
  }

  performFarmAction(action: FarmAction) {
    if (action.action !== 'inspect')
      this.farming.flush((roomId, cell) => ({
        greenhouse:
          (roomId === HOUSE_ROOM_ID && cell.substrate === 'artificial') ||
          farmShelter(this.construction, roomId, cell).greenhouse,
      }));
    const room = this.getCurrentRoom();
    const head = this.snake.bodySegments[0];
    if (!head) return { ok: false, message: 'No player head.' };
    const local = this.worldToLocal(room.id, head);
    if (action.action === 'toggleGate' || action.action === 'reinforce') {
      const dx = action.target?.dx ?? 0,
        dy = action.target?.dy ?? 0;
      if (!Number.isInteger(dx) || !Number.isInteger(dy) || Math.abs(dx) + Math.abs(dy) > 1)
        return { ok: false, message: 'Choose an adjacent structure.' };
      const structure = this.construction.getStructureAt(room.id, local.x + dx, local.y + dy);
      if (action.action === 'toggleGate') {
        const ok = this.construction.toggleGate(
          room.id,
          local.x + dx,
          local.y + dy,
          this.localPlayerId,
        );
        return {
          ok,
          message: ok ? 'Gate toggled.' : 'Gate operation requires build permission.',
        };
      }
      if (
        !structure ||
        !this.construction.can(room.id, this.localPlayerId, 'build') ||
        this.getScore() < 50 ||
        !this.construction.reinforce(structure.id)
      )
        return {
          ok: false,
          message:
            'Reinforcement requires an unreinforced greenhouse, build permission and 50 score.',
        };
      this.addScore(-50);
      return { ok: true, message: 'Greenhouse reinforced: durability 200.' };
    }
    const previousCrop = this.farming.get(
      room.id,
      local.x + (action.target?.dx ?? 0),
      local.y + (action.target?.dy ?? 0),
    )?.crop?.cropId;
    const result = executeFarmAction(
      {
        playerId: this.localPlayerId,
        room,
        head: this.worldToLocal(room.id, head),
        alive: this.isLocalPlayerInWorld() && this.getPlayerHealth().current > 0,
        inventory: this.inventory,
        construction: this.construction,
        farms: this.farming,
        climate: this.atmosphere.getState(),
        canFarmMunicipal: (x, y, harvest) => this.canFarmMunicipalCell(room, x, y, harvest),
        occupied: (x, y) =>
          [
            ...this.collectActorOccupancy(room.id),
            ...this.collectEnemyOccupancy(room.id),
            ...this.collectBossOccupancy(room.id),
          ].some((cell) => cell.x === x && cell.y === y),
        getCharges: () => Number(this.getFlag<number>('farm.canCharges') ?? 8),
        setCharges: (value) => this.setFlag('farm.canCharges', value),
      },
      action,
    );
    if (
      result.ok &&
      (action.seedItemId === 'seed-cannabis' ||
        (action.action === 'harvest' && previousCrop === 'cannabis'))
    )
      this.observeContraband(local);
    return result;
  }

  private observeContraband(position: Vector2Like): void {
    const room = this.getCurrentRoom();
    if (!room.town) return;
    const witnessed = this.actors.getActorsInRoom(room.id).some((actor) => {
      const presence = actor.presence;
      if (!presence?.materialized || !isTownGuardRole(actor.role) || actor.health?.state === 'dead')
        return false;
      const distance =
        Math.abs(presence.position.x - position.x) + Math.abs(presence.position.y - position.y);
      if (distance > 6) return false;
      const steps = Math.max(
        Math.abs(presence.position.x - position.x),
        Math.abs(presence.position.y - position.y),
      );
      for (let i = 1; i < steps; i++) {
        const x = Math.round(
          presence.position.x + ((position.x - presence.position.x) * i) / steps,
        );
        const y = Math.round(
          presence.position.y + ((position.y - presence.position.y) * i) / steps,
        );
        if (this.isEffectivelySolidCell(room, x, y)) return false;
      }
      return true;
    });
    if (witnessed) this.applyCurrentTownCrime('contraband', true, 1);
  }

  private canFarmMunicipalCell(
    room: RoomSnapshot,
    x: number,
    y: number,
    harvest: boolean,
  ): boolean {
    const town = room.town ?? this.findTownById(room.townPerimeter?.townId);
    if (!town) return false;
    const mayor = this.getTownCivicState(town).mayor;
    return (
      (mayor.kind === 'player' && mayor.playerId === this.localPlayerId) ||
      Boolean(this.farming.municipal(room.id, x, y)?.[harvest ? 'harvest' : 'farm'])
    );
  }

  designateMunicipalFarm() {
    const room = this.getCurrentRoom(),
      head = this.snake.bodySegments[0];
    const town = room.town ?? this.findTownById(room.townPerimeter?.townId);
    const mayor = town && this.getTownCivicState(town).mayor;
    if (!head || mayor?.kind !== 'player' || mayor.playerId !== this.localPlayerId)
      return {
        ok: false,
        message: 'Only this town’s current mayor may designate a community bed.',
      };
    const local = this.worldToLocal(room.id, head);
    if (
      !resolveSoilSubstrate(
        room,
        local.x,
        local.y,
        Boolean(this.farming.get(room.id, local.x, local.y)),
      )
    )
      return { ok: false, message: 'This is protected or unsuitable municipal terrain.' };
    this.farming.designate(room.id, local.x, local.y);
    return { ok: true, message: 'Community bed designated: public farming and harvest allowed.' };
  }

  purchaseCurrentRoomClaim() {
    const room = this.getCurrentRoom();
    const old = this.construction.getClaim(room.id);
    if (old)
      return {
        ok: old.ownerId === this.localPlayerId,
        message:
          old.ownerId === this.localPlayerId
            ? 'Already owned; no charge.'
            : 'Claim denied: another player owns this room.',
      };
    if (!this.isLocalPlayerInWorld() || this.getPlayerHealth().current <= 0)
      return { ok: false, message: 'Claim denied: player is not alive.' };
    if (!isWildernessRoom(room))
      return { ok: false, message: 'Claim denied: only ordinary wilderness can be purchased.' };
    const hostile = this.actors
      .getActorsInRoom(room.id)
      .some(
        (actor) =>
          actor.health?.state !== 'dead' &&
          (actor.hostility === 'hostile' || actor.playerHostility?.state === 'hostile'),
      );
    if (
      hostile ||
      this.enemies.getEnemiesInRoom(room.id).length ||
      this.bosses.getBossesInRoom(room.id).length ||
      this.isCurrentRoomRaidActive()
    )
      return {
        ok: false,
        message: 'Claim denied: clear hostile actors, enemies and bosses first.',
      };
    const cost = 40 + 20 * this.construction.ownedCount(this.localPlayerId);
    if (this.getScore() < cost) return { ok: false, message: `Claim costs ${cost} score.` };
    this.construction.claimRoom(room.id, this.localPlayerId);
    this.addScore(-cost);
    return {
      ok: true,
      message: `Room claimed for ${cost} score. Ownership provides no immunity from raids.`,
    };
  }

  releaseCurrentRoomClaim(confirmed: boolean) {
    if (!confirmed)
      return { ok: false, message: 'Confirm release: no refund; crops become public.' };
    return {
      ok: this.construction.release(this.snake.currentRoomId, this.localPlayerId),
      message: 'Release requires ownership and demolition of all remaining structures. No refund.',
    };
  }
  setRoomPermission(grantee: string, permission: ConstructionPermission, enabled: boolean) {
    return {
      ok: this.construction.grant(
        this.snake.currentRoomId,
        this.localPlayerId,
        grantee,
        permission,
        enabled,
      ),
    };
  }

  private farmInteractions(): import('../farming/farmInteractions.js').FarmInteractions {
    return {
      carrying: (actorId) => this.farming.carrying(actorId),
      departed: (roomId, actorId, destination, position) => {
        this.actors.registry.update(`enemy:${roomId}:${actorId}`, (actor) => ({
          ...actor,
          currentRoomId: destination,
          presence: { roomId: destination, position, materialized: false },
          flags: { ...actor.flags, farmLootCarried: true },
        }));
        this.recordFarmIncident({
          id: `departed:${actorId}:${this.atmosphere.getState().worldDay}`,
          roomId,
          x: position.x,
          y: position.y,
          worldDay: this.atmosphere.getState().worldDay,
          actorId,
          kind: 'stolen',
          cropId: '',
          summary:
            'A bandit left this room carrying stolen produce. Its loot remains recoverable if defeated.',
        });
      },
      isSolid: (room, x, y) => this.construction.isCreatureSolid(room, x, y),
      target: (roomId, position, kind) =>
        farmCreatureTarget(
          {
            farms: this.farming,
            construction: this.construction,
            worldDay: this.atmosphere.getState().worldDay,
            record: (event) => this.recordFarmIncident(event),
          },
          roomId,
          position,
          kind,
        ),
      contact: (roomId, actorId, position, kind) =>
        applyFarmContact(
          {
            farms: this.farming,
            construction: this.construction,
            worldDay: this.atmosphere.getState().worldDay,
            record: (event) => this.recordFarmIncident(event),
          },
          roomId,
          actorId,
          position,
          kind,
        ),
    };
  }

  private tickFarmDawn(day: number): void {
    this.farming.dawn(day, () => {
      const before = new Set(this.farming.incidents().map((event) => event.id));
      for (const roomId of this.farming.roomIds())
        processFarmDawn({
          room: this.world.getRoom(roomId),
          construction: this.construction,
          farms: this.farming,
          worldDay: day,
          seed: this.worldSeed,
          raiders: this.enemies.getEnemiesInRoom(roomId).map((enemy) => ({
            id: enemy.id,
            position: enemy.position,
            kind: enemy.id.toLowerCase().includes('bandit')
              ? ('steal' as const)
              : ('destroy' as const),
          })),
          occupied: this.getPlayers().some(
            (player) => isPlayerInWorld(player) && player.snake.currentRoomId === roomId,
          ),
        });
      for (const event of this.farming.incidents())
        if (!before.has(event.id)) this.announceFarmAlarm(event);
    });
  }

  private recordFarmIncident(event: import('../farming/farmingTypes.js').FarmIncident): boolean {
    if (!this.farming.incident(event)) return false;
    this.announceFarmAlarm(event);
    return true;
  }
  private announceFarmAlarm(event: import('../farming/farmingTypes.js').FarmIncident): void {
    const alarm = this.construction
      .getStructures(event.roomId)
      .some(
        (structure) =>
          structure.blueprintId === 'farm-alarm' &&
          Math.abs(structure.anchor.x - event.x) + Math.abs(structure.anchor.y - event.y) <= 8,
      );
    if (
      !alarm ||
      !this.farming.incident({
        ...event,
        id: `alarm:${event.roomId}:${event.worldDay}`,
        summary: `Farm alarm: ${event.summary}`,
      })
    )
      return;
    this.emitWorldEvent({
      type: 'farm-raided',
      roomId: event.roomId,
      severity: 35,
      loudness: 40,
      tags: ['farm', 'alarm', event.kind],
      summary: `Farm alarm: ${event.summary}`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
    });
  }

  private recoverFarmLoot(actorId: string): void {
    for (const loot of this.farming.takeLoot(actorId))
      this.inventory.addItem(loot.itemId, loot.count);
  }
  private markEnemyActorDefeated(enemy: EnemyInstance): void {
    const actorId = enemy.actorId ?? actorIdForEnemy(enemy.roomId, enemy.id);
    this.actors.registry.update(actorId, (actor) => ({
      ...actor,
      health: { current: 0, max: actor.health?.max ?? 1, state: 'dead' },
      hostility: 'dead',
      presence: undefined,
      flags: { ...actor.flags, dead: true },
    }));
    this.recoverFarmLoot(enemy.id);
  }

  /** Every open merchant buys saleable inventory; their specialty can improve the quote. */
  getMerchantSellOffers(actorId: string): Array<{
    itemId: string;
    label: string;
    count: number;
    price: number;
    specialty: boolean;
  }> {
    const shop = this.getActorShopView(actorId);
    const actor = this.actors.getActor(actorId);
    if (!shop?.open || !actor) return [];
    const market = actor.shopProfileId ?? defaultShopProfileIdForRole(actor.role);
    return this.inventory.getAllItems().flatMap(([itemId, count]) => {
      const item = getItem(itemId);
      if (!item || count <= 0 || item.category === 'quest') return [];
      const produce = resolveProduce(itemId);
      // Crops are not sold as seeds: seed cost is an input, NOT the price of a
      // harvested vegetable. An independently priced harvested crop can be profitable.
      const retail =
        referenceRetailPrice(itemId) ??
        (produce ? Math.max(produce.crop.value * 2, 4) : item.category === 'material' ? 12 : 24);
      const specialty =
        market === 'black-market'
          ? Boolean(produce?.crop.contraband)
          : market === 'butcher'
            ? itemId.includes('meat') || itemId.includes('fish') || itemId.includes('chicken')
            : market === 'bartender'
              ? ['beer', 'wine', 'ramen', 'mead'].some((drink) => itemId.includes(drink))
              : market === 'potion-maker'
                ? itemId.includes('potion') || itemId.includes('alchemy')
                : market === 'wizard'
                  ? itemId.includes('spell') ||
                    itemId.includes('magic') ||
                    itemId.includes('luminous')
                  : market === 'mapper'
                    ? itemId.includes('locator') || itemId.includes('map')
                    : market === 'general-merchant'
                      ? item.category === 'material'
                      : false;
      const base = produce
        ? Math.floor(produce.crop.value * QUALITY_MULTIPLIERS[produce.quality])
        : Math.max(1, Math.floor(retail * 0.18));
      const premium = specialty ? Math.max(base + 1, Math.floor(base * 1.25)) : base;
      const listed = shop.offers.find((offer) => offer.itemId === itemId)?.price;
      // Reselling a bought item is never profitable even when the source shop
      // discounts it to 25% of reference price. Harvested goods have their own
      // retail reference; the cost of a seed is NOT a cap on produce value.
      const ceiling = produce ? retail - 1 : Math.max(1, Math.ceil(retail * 0.25) - 1);
      const price = Math.min(premium, ceiling, listed === undefined ? Infinity : listed - 1);
      return price > 0 ? [{ itemId, label: item.name, count, price, specialty }] : [];
    });
  }

  sellFarmProduce(actorId: string, itemId: string, count: number) {
    const shop = this.getActorShopView(actorId);
    if (!this.canInteractWithActor(actorId) || !shop?.open)
      return { ok: false, message: 'Move beside an open merchant.' };
    if (
      !Number.isSafeInteger(count) ||
      count <= 0 ||
      count > 10000 ||
      this.inventory.getItemCount(itemId) < count
    )
      return { ok: false, message: 'Invalid quantity or unavailable items.' };
    const quote = this.getMerchantSellOffers(actorId).find((offer) => offer.itemId === itemId);
    if (!quote) return { ok: false, message: 'This item cannot be sold.' };
    this.inventory.removeItem(itemId, count);
    this.addScore(quote.price * count);
    if (resolveProduce(itemId)?.crop.contraband) {
      const head = this.snake.bodySegments[0];
      if (head) this.observeContraband(this.worldToLocal(this.snake.currentRoomId, head));
    }
    return {
      ok: true,
      message: `Sold ${count} ${quote.label} for ${quote.price * count} score${quote.specialty ? ' (specialty bonus)' : ''}.`,
    };
  }

  beginStructurePlacement(blueprintId: string): boolean {
    if (!getStructureBlueprint(blueprintId)) {
      this.setFlag('construction.lastRejection', { reason: 'unknown-blueprint', blueprintId });
      return false;
    }
    this.setFlag('farm.selectedTool', undefined);
    this.constructionPlacement = { blueprintId, roomId: this.snake.currentRoomId };
    this.setFlag('construction.mode', {
      active: true,
      blueprintId,
      roomId: this.snake.currentRoomId,
    });
    return true;
  }

  getStructurePlacement() {
    return this.constructionPlacement ? { ...this.constructionPlacement } : null;
  }

  previewStructurePlacement(): StructurePlacementValidation | null {
    const context = this.createStructurePlacementContext();
    if (!context) return null;
    return this.construction.validatePlacement(context);
  }

  confirmStructurePlacement():
    | { ok: true; structure: PlacedStructure }
    | { ok: false; validation: StructurePlacementValidation | null } {
    const context = this.createStructurePlacementContext();
    if (!context) {
      return { ok: false, validation: null };
    }
    const price = getStructureBlueprint(context.plan.blueprintId)?.price ?? 0;
    if (this.getScore() < price || context.room.id !== this.snake.currentRoomId) {
      this.setFlag('construction.lastRejection', {
        reason: `Requires ${price} score and the original room.`,
      });
      return { ok: false, validation: null };
    }
    const result = this.construction.placeStructure(context);
    if (!result.ok) {
      this.setFlag('construction.lastRejection', {
        blueprintId: context.plan.blueprintId,
        roomId: context.room.id,
        anchor: context.plan.anchor,
        rotation: context.plan.rotation,
        reasons: result.validation.reasons,
      });
      return result;
    }
    this.addScore(-price);
    this.constructionPlacement = null;
    this.setFlag('construction.mode', undefined);
    this.setFlag('construction.lastPlaced', {
      id: result.structure.id,
      blueprintId: result.structure.blueprintId,
      roomId: result.structure.roomId,
    });
    return result;
  }

  cancelStructurePlacement(): void {
    this.constructionPlacement = null;
    this.setFlag('construction.mode', undefined);
  }

  stepStructurePlacement(direction: Vector2Like): void {
    if (!this.constructionPlacement) return;
    if (direction.x !== 0 || direction.y !== 0) {
      this.snake.forceDirection(direction.x, direction.y);
    }
    const head = this.snake.bodySegments[0];
    if (!head) return;
    const local = this.worldToLocal(this.snake.currentRoomId, head);
    const next = {
      x: Math.max(1, Math.min(this.config.grid.cols - 2, local.x + direction.x)),
      y: Math.max(1, Math.min(this.config.grid.rows - 2, local.y + direction.y)),
    };
    this.moveToRoom(this.snake.currentRoomId, next);
  }

  faceStructurePlacement(direction: Vector2Like): void {
    if (direction.x === 0 && direction.y === 0) return;
    this.snake.forceDirection(direction.x, direction.y);
  }

  placedStructures(roomId?: string): PlacedStructure[] {
    return this.construction.getStructures(roomId);
  }

  placedStructure(id: string): PlacedStructure | undefined {
    return this.construction.getStructure(id);
  }

  demolishStructure(structureId: string, ownerId: string = this.localPlayerId): boolean {
    const structure = this.construction.getStructure(structureId);
    if (!structure) return false;
    return this.construction.demolishStructure(structure.roomId, structureId, ownerId);
  }

  effectiveCell(roomId: string, x: number, y: number) {
    return this.construction.effectiveCell(this.world.getRoom(roomId), x, y);
  }

  private createStructurePlacementContext(): StructurePlacementContext | null {
    const placement = this.constructionPlacement;
    if (!placement) return null;
    const blueprint = getStructureBlueprint(placement.blueprintId);
    const head = this.snake.bodySegments[0];
    if (!blueprint || !head) return null;
    const room = this.world.getRoom(placement.roomId);
    const localHead = this.worldToLocal(placement.roomId, head);
    const direction = this.snake.directionVector;
    const anchor = anchorOneTileAhead(localHead, direction);
    const rotation = rotationFromDirection(direction);
    const plan = planStructureStamp(blueprint, anchor, rotation);
    return {
      room,
      ownerId: this.localPlayerId,
      plan,
      playerCells: this.getPlayers()
        .filter((player) => isPlayerInWorld(player) && player.snake.currentRoomId === room.id)
        .flatMap((player) =>
          player.snake.bodySegments.map((segment) => this.worldToLocal(room.id, segment)),
        ),
      npcCells: [
        ...this.collectActorOccupancy(room.id),
        ...this.animals.getAnimalsInRoom(room.id).map((animal) => animal.position),
      ],
      enemyCells: this.collectEnemyOccupancy(room.id),
      bossCells: this.collectBossOccupancy(room.id),
      cropCells: this.farming
        .cells(room.id)
        .filter((cell) => cell.crop)
        .map((cell) => ({ x: cell.x, y: cell.y })),
      municipalBuildAuthorized: Boolean(
        (room.town || room.townPerimeter) &&
        plan.cells.every(
          (cell) =>
            resolveSoilSubstrate(room, cell.localX, cell.localY) &&
            this.canFarmMunicipalCell(room, cell.localX, cell.localY, false),
        ),
      ),
    };
  }

  private isEffectivelySolidCell(room: RoomSnapshot, x: number, y: number): boolean {
    return this.construction.isEffectivelySolid(room, x, y);
  }

  private isLocalPlayerInWorld(): boolean {
    const player = this.getPlayer(this.localPlayerId);
    return !player || isPlayerInWorld(player);
  }

  private getPhysicalSnakeBody(): readonly Vector2Like[] {
    return this.isLocalPlayerInWorld() ? this.snake.bodySegments : [];
  }

  private collectActorOccupancy(roomId: string): Vector2Like[] {
    return this.actors
      .getActorsInRoom(roomId)
      .filter(
        (actor) =>
          actor.presence &&
          actor.health?.state !== 'dead' &&
          actor.hostility !== 'dead' &&
          actor.presence.materialized,
      )
      .map((actor) => ({ ...actor.presence!.position }));
  }

  private collectEnemyOccupancy(roomId: string): Vector2Like[] {
    return this.enemies
      .getEnemiesInRoom(roomId)
      .flatMap((enemy) => (enemy.body && enemy.body.length > 0 ? enemy.body : [enemy.position]))
      .map((cell) => this.worldToLocal(roomId, cell));
  }

  private collectBossOccupancy(roomId: string): Vector2Like[] {
    return this.bosses
      .getBossesInRoom(roomId)
      .flatMap((boss) => boss.body)
      .map((cell) => this.worldToLocal(roomId, cell));
  }

  getActorSystem(): ActorSystem {
    return this.actors;
  }

  getActorsInCurrentRoom(): Actor[] {
    return this.actors.getActorsInRoom(this.snake.currentRoomId);
  }

  talkToNearbyActor(actorId: string): { ok: boolean; reason?: string } {
    if (!this.canInteractWithActor(actorId)) return { ok: false, reason: 'Move closer to talk.' };
    const actor = this.actors.getActor(actorId)!;
    const conversation = this.getActorConversation(actorId, 'talk');
    this.setFlag('ui.questInteraction', {
      message: `${actor.displayName}: ${conversation?.line ?? 'They watch you with careful uncertainty.'}`,
    });
    return { ok: true };
  }

  canInteractWithActor(actorId: string): boolean {
    const actor = this.actors.getActor(actorId);
    const presence = actor?.presence;
    const head = this.worldToLocal(this.snake.currentRoomId, this.snake.head);
    return Boolean(
      actor &&
      presence &&
      actor.flags.questCrystalBound !== true &&
      this.getPlayer(this.localPlayerId)?.alive &&
      presence.materialized &&
      presence.roomId === this.snake.currentRoomId &&
      actor.health?.state !== 'dead' &&
      actor.hostility !== 'dead' &&
      !actor.flags.dead &&
      !actor.flags.eaten &&
      manhattanDistance(head, presence.position) <= 2,
    );
  }

  getCivicBadgesForActor(actorId: string): string[] {
    const actor = this.actors.getActor(actorId);
    const town = this.findTownById(actor?.townId);
    return actor && town ? this.civic.getActorBadges(this.getTownCivicState(town), actor) : [];
  }

  getActorInteractionMenu(actorId: string): ActorInteractionMenuModel | null {
    const actor = this.actors.getActor(actorId);
    if (!actor) {
      return null;
    }
    const room = this.world.getRoom(this.snake.currentRoomId);
    const canPickpocket = Boolean(room.town) && this.canPickpocketForCurrentTownGuild();
    const menu = buildActorInteractionMenu(actor, {
      crime: {
        thievesGuildUnlocked: Boolean(room.town?.thievesGuild?.discovered),
        canPickpocket,
      },
      social: {
        canUseRelationshipActions: true,
        recentRumorCount: this.getRecentWorldRumors().length,
      },
      services: {
        shopClosedReason: this.getActorShopClosedReason(actor),
        tavernRest: actor.role === 'bartender' ? this.getCurrentInnServiceView() : undefined,
      },
      civic: this.getCivicInteractionContext(actor, room.town),
    });
    menu.options.push(...this.getStoryQuestActorOptions(actor));
    if (actor.flags.source === 'road-driver' && actor.presence?.materialized) {
      const injured = (actor.health?.current ?? 3) < (actor.health?.max ?? 3);
      if (injured && actor.health?.state === 'wounded') {
        const available = this.inventory.getItemCount('healing-potion') > 0;
        menu.options.push({
          id: 'road-first-aid',
          label: 'Give a healing potion',
          enabled: available,
          reason: available ? 'Help the injured driver recover.' : 'Requires a healing potion.',
          priority: 92,
        });
      }
      if (
        actor.flags.roadDriverState === 'stranded' &&
        actor.flags.roadIncidentPlayerId === this.getLocalPlayerId() &&
        actor.flags.roadDriverCompensated !== true
      ) {
        menu.options.push({
          id: 'road-restitution',
          label: `Pay restitution (${ROAD_RESTITUTION_SCORE} score)`,
          enabled: this.getScore() >= ROAD_RESTITUTION_SCORE,
          reason: 'Compensate the owner. This does not erase the criminal record.',
          priority: 90,
        });
      }
    }
    menu.options.sort((a, b) => b.priority - a.priority);
    return menu;
  }

  private storyQuestState(definition: StoryQuestDefinition): StoryQuestState | null {
    const existing = this.getFlag<StoryQuestState>(`quest.story.${definition.id}`);
    if (existing?.questId === definition.id) return existing;
    return initializeUnlockedStory(definition, (id) => {
      const prerequisite = getStoryQuestDefinition(id);
      return prerequisite && prerequisite.id !== definition.id
        ? this.storyQuestState(prerequisite)
        : null;
    });
  }

  private storyQuestWorldCounters(): Record<string, number> {
    const keys = new Set(
      STORY_QUESTS.flatMap((chapter) =>
        chapter.actions.flatMap((action) =>
          action.requiresWorldProgress ? [action.requiresWorldProgress.key] : [],
        ),
      ),
    );
    return Object.fromEntries(
      [...keys].map((key) => [key, Math.max(0, this.getFlag<number>(key) ?? 0)]),
    );
  }

  private storyQuestTarget(actor: Actor): StoryQuestTarget {
    return {
      actorId: actor.id,
      role: actor.role,
      species: actor.species,
      personality: actor.personality,
      trust: actor.opinions.player?.trust ?? actor.mood.trust,
      score: this.getScore(),
      worldCounters: this.storyQuestWorldCounters(),
    };
  }

  private getStoryQuestActorOptions(actor: Actor): ActorInteractionMenuModel['options'] {
    if (
      actor.flags.questCrystalBound === true ||
      actor.health?.state === 'dead' ||
      actor.hostility === 'dead' ||
      actor.hostility === 'hostile'
    ) {
      return [];
    }
    const target = this.storyQuestTarget(actor);
    const lookup = (id: string) => {
      const definition = getStoryQuestDefinition(id);
      return definition ? this.storyQuestState(definition) : null;
    };
    return STORY_QUESTS.flatMap((definition) => {
      const state = this.storyQuestState(definition);
      if (!state) return [];
      return availableStoryActions(definition, state, target, lookup).map((action) => ({
        id: storyActionId(definition.id, action.key) as `quest:${string}`,
        label: action.label,
        enabled: true,
        reason: [action.description, storyQuestCharacterLine(action, target)]
          .filter(Boolean)
          .join(' '),
        priority: 93,
      }));
    });
  }

  private getCivicInteractionContext(
    actor: Actor,
    town: TownStructure | undefined,
  ): NonNullable<Parameters<typeof buildActorInteractionMenu>[1]>['civic'] {
    const actorTown = town && actor.townId === town.id ? town : this.findTownById(actor.townId);
    if (!actorTown) {
      return {};
    }
    const civic = this.getTownCivicState(actorTown);
    const canDeclare = this.civic.canDeclareCandidacy({
      town: actorTown,
      civic,
      activeCampaignTownIds: this.getActivePlayerCampaignTownIds(),
    });
    const activeElection = civic.activeElection;
    const isEligibleVoter = this.civic.isEligibleVoter(civic, actor);
    return {
      townId: actorTown.id,
      isCivicOfficial:
        actor.role === 'civicOfficial' &&
        (civic.mayor.kind === 'actor' ? civic.mayor.actorId === actor.id : true),
      canDeclare: canDeclare.ok,
      declarationReason: canDeclare.reason,
      activeElection,
      isEligibleVoter,
      voterState: activeElection?.voterActions[actor.id],
      boughtRoundAvailable: activeElection ? !activeElection.boughtRound : false,
      freeCommunityBeerAvailable:
        actor.role === 'bartender'
          ? this.civic.canRedeemCommunityBeer(civic, this.getAtmosphereState().worldDay)
          : undefined,
    };
  }

  async chooseActorInteraction(
    actorId: string,
    actionId: string,
  ): Promise<ActorInteractionDispatchResult> {
    const actor = this.actors.getActor(actorId);
    if (!actor) {
      return {
        ok: false,
        action: actionId,
        actorId,
        message: 'No one is there.',
        reason: 'missing-actor',
      };
    }
    if (actionId.startsWith('quest:')) {
      return this.chooseStoryQuestActorAction(actor, actionId);
    }
    if (actionId === 'road-first-aid' || actionId === 'road-restitution') {
      return this.assistRoadDriver(actor, actionId);
    }
    if (actionId === 'shop') {
      const shop = this.getActorShopView(actorId);
      if (shop?.open) {
        return {
          ok: true,
          action: 'shop',
          actorId,
          shop,
          message: `${shop.title}'s shop is open.`,
        };
      }
      return {
        ok: false,
        action: 'shop',
        actorId,
        shop: shop ?? undefined,
        message: shop?.closedReason ?? `${actor.displayName} is not selling anything right now.`,
        reason: shop ? 'closed' : 'unsupported-action',
      };
    }
    if (actionId === 'tavern-rest' && actor.role === 'bartender') {
      const rest = await this.restAtCurrentInnUntilDawn();
      if (rest.ok) {
        return {
          ok: true,
          action: 'tavern-rest',
          actorId,
          rest,
          message: rest.message,
        };
      }
      return {
        ok: false,
        action: 'tavern-rest',
        actorId,
        rest,
        message: rest.message,
        reason: rest.refusedReason ?? 'danger',
      };
    }
    const civicResult = this.chooseCivicActorInteraction(actor, actionId);
    if (civicResult) {
      return civicResult;
    }
    return {
      ok: false,
      action: actionId,
      actorId,
      message: `${actor.displayName} cannot do that right now.`,
      reason: 'unsupported-action',
    };
  }

  private chooseStoryQuestActorAction(
    actor: Actor,
    actionId: string,
  ): ActorInteractionDispatchResult {
    const unavailable = (): ActorInteractionDispatchResult => ({
      ok: false,
      action: actionId,
      actorId: actor.id,
      message: 'That quest interaction is no longer available.',
      reason: 'unsupported-action',
    });
    if (!this.canInteractWithActor(actor.id)) return unavailable();
    const target = this.storyQuestTarget(actor);
    const lookup = (id: string) => {
      const definition = getStoryQuestDefinition(id);
      return definition ? this.storyQuestState(definition) : null;
    };
    for (const definition of STORY_QUESTS) {
      const state = this.storyQuestState(definition);
      if (!state || !actionId.startsWith(`quest:${definition.id}:`)) continue;
      const key = actionId.slice(`quest:${definition.id}:`.length);
      const transition = applyStoryAction(definition, state, target, key, lookup);
      if (!transition) return unavailable();
      const mustAccept =
        transition.state.stage !== 'declined' &&
        (transition.action.acceptQuest ||
          (Boolean(definition.prerequisites?.length) && state.stage === definition.initialStage));
      if (mustAccept) {
        // The existing controller enforces capacity and owns accepted/completed ids.
        if (!this.questController.getAcceptedIds().includes(definition.id)) {
          if (
            !this.questController.acceptSpecificQuestById(
              definition.id,
              this,
              this.snake.currentRoomId,
            )
          ) {
            return unavailable();
          }
        }
      }
      const next = {
        ...transition.state,
        giverRoomId: transition.action.bindGiver ? this.snake.currentRoomId : state.giverRoomId,
        giverActorId: transition.action.bindGiver ? actor.id : state.giverActorId,
      };
      this.setFlag(`quest.story.${definition.id}`, next);
      const consequence = storyQuestConsequence(definition.id, key);
      let message = consequence?.message ?? transition.action.description;
      if (consequence?.bindActor) {
        this.actors.registry.update(actor.id, (current) => ({
          ...current,
          flags: { ...current.flags, questCrystalBound: true },
          presence: current.presence ? { ...current.presence, materialized: false } : undefined,
        }));
      }
      if (consequence?.releaseCaptives) {
        const imprisoned = this.storyQuestState(CRYSTAL_CLAUSE)?.usedActorIds ?? [];
        for (const captiveId of imprisoned) {
          this.actors.registry.update(captiveId, (current) => ({
            ...current,
            flags: { ...current.flags, questCrystalBound: false },
            presence: current.presence
              ? {
                  ...current.presence,
                  materialized: current.presence.roomId === this.snake.currentRoomId,
                }
              : undefined,
          }));
        }
        this.setFlag('quest.crystal.goblinsFreed', true);
      }
      if (consequence?.wizardReported) this.setFlag('quest.crystal.wizardReported', true);
      if (consequence?.score) this.addScore(consequence.score);
      if (consequence?.karma) {
        this.changeKarma(consequence.karma, `story:${definition.id}:${key}`);
      }
      for (const change of consequence?.factionChanges ?? []) {
        this.adjustFactionAlignment(change.id, change.amount);
      }
      if (consequence?.wallWards) {
        const wards = this.getWardContracts();
        this.setFlag('wards.contracts', {
          ...wards,
          wall: (wards.wall ?? 0) + consequence.wallWards,
        });
      }
      message = message.replace('{actor}', actor.displayName);
      message = message.replace('{count}', String(next.counters.captured ?? 0));
      const characterLine = storyQuestCharacterLine(transition.action, target);
      if (characterLine) message = `${message} ${actor.displayName}: “${characterLine}”`;
      this.actors.registry.update(actor.id, (current) =>
        rememberStoryChoice(current, {
          questId: definition.id,
          actionKey: key,
          summary: message,
          roomId: this.snake.currentRoomId,
          roomNumber: this.getRoomsVisitedCount(),
          response: consequence?.actorResponse,
        }),
      );
      this.emitWorldEvent({
        type: 'quest-story-action',
        roomId: this.snake.currentRoomId,
        targetActorIds: [actor.id],
        severity: next.outcome ? 35 : 12,
        loudness: 12,
        tags: [
          'quest',
          'story',
          definition.id,
          key,
          ...(actor.species === 'goblin' ? ['goblin'] : []),
        ],
        summary: message,
        createdAtRoomNumber: this.getRoomsVisitedCount(),
        data: { questId: definition.id, action: key, outcome: next.outcome },
      });
      if (next.stage === 'completed') {
        this.questController.completeQuestById(definition.id, this);
        this.emitWorldEvent({
          type: 'quest-completed',
          roomId: this.snake.currentRoomId,
          severity: 25,
          loudness: 10,
          tags: ['quest', 'story', definition.id, next.outcome ?? ''],
          summary: `${definition.label} ended: ${next.outcome ?? 'completed'}.`,
          createdAtRoomNumber: this.getRoomsVisitedCount(),
          data: { questId: definition.id, outcome: next.outcome },
        });
      }
      this.setFlag('ui.questInteraction', { message });
      return {
        ok: true,
        actorId: actor.id,
        action: actionId as `quest:${string}`,
        message,
      };
    }
    return unavailable();
  }

  private chooseCivicActorInteraction(
    actor: Actor,
    actionId: string,
  ): ActorInteractionDispatchResult | null {
    if (actionId.startsWith('run-for-mayor:')) {
      return this.declareMayoralCampaign(actor, actionId);
    }
    switch (actionId) {
      case 'campaign-shake-hands':
        return this.applyCampaignHandshake(actor);
      case 'campaign-button':
        return this.applyCampaignButton(actor);
      case 'campaign-smear':
        return this.applyCampaignSmear(actor);
      case 'campaign-buy-round':
        return this.applyCampaignRound(actor);
      case 'mayor-free-beer':
        return this.redeemMayoralCommunityBeer(actor);
      default:
        return null;
    }
  }

  private declareMayoralCampaign(actor: Actor, actionId: string): ActorInteractionDispatchResult {
    const platformId = actionId.replace('run-for-mayor:', '') as MayoralPlatformId;
    const action: `run-for-mayor:${MayoralPlatformId}` = `run-for-mayor:${platformId}`;
    const town = this.findTownById(actor.townId);
    if (!town || actor.role !== 'civicOfficial') {
      return {
        ok: false,
        action,
        actorId: actor.id,
        message: 'There is no civic office to declare from here.',
        reason: 'unavailable',
      };
    }
    const civic = this.getTownCivicState(town);
    const eligibility = this.civic.canDeclareCandidacy({
      town,
      civic,
      activeCampaignTownIds: this.getActivePlayerCampaignTownIds(),
    });
    if (!eligibility.ok) {
      return {
        ok: false,
        action,
        actorId: actor.id,
        message: eligibility.reason ?? 'You cannot run here.',
        reason: 'unavailable',
      };
    }
    const nextCivic = this.civic.declareCandidacy({
      town,
      civic,
      platformId,
      worldDay: this.getAtmosphereState().worldDay,
    });
    this.updateTownCivicState(town, nextCivic);
    const platform = getMayoralPlatform(platformId);
    this.emitWorldEvent({
      type: 'campaign-event',
      roomId: this.snake.currentRoomId,
      sourceActorId: actor.id,
      severity: 30,
      loudness: 45,
      tags: ['town', 'civic', 'campaign', 'declaration', platformId],
      summary: `The snake declared a mayoral campaign in ${town.name} on ${platform.label}.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: {
        townId: town.id,
        platformId,
        resolveAtWorldDay: nextCivic.activeElection?.resolveAtWorldDay,
      },
    });
    return {
      ok: true,
      action,
      actorId: actor.id,
      civic: nextCivic,
      message: `Campaign declared for ${platform.label}. ${this.mayorDeclarationReaction(actor)} Election resolves at dawn on day ${nextCivic.activeElection?.resolveAtWorldDay}.`,
    };
  }

  private mayorDeclarationReaction(actor: Actor): string {
    if (actor.personality.includes('petty') || actor.personality.includes('cynical')) {
      return `"A campaign button does not make you civic-minded," ${actor.displayName} says. "It makes you shiny."`;
    }
    if (actor.personality.includes('kind') || actor.personality.includes('idealistic')) {
      return `"A real contest, then," ${actor.displayName} says. "Make the town proud enough to argue honestly."`;
    }
    if (actor.personality.includes('bureaucratic') || actor.personality.includes('lawful')) {
      return `"Your candidacy is entered into the ledger," ${actor.displayName} says, already reaching for another form.`;
    }
    return `"So we are doing this," ${actor.displayName} says. "Very well. Campaign clean or campaign memorable."`;
  }

  private applyCampaignHandshake(actor: Actor): ActorInteractionDispatchResult {
    const town = this.findTownById(actor.townId);
    const civic = town ? this.getTownCivicState(town) : undefined;
    if (
      !town ||
      !civic?.activeElection ||
      civic.activeElection.voterActions[actor.id]?.shookHands
    ) {
      return this.refuseCivicAction(actor, 'campaign-shake-hands', 'No handshake is available.');
    }
    if (!this.civic.isEligibleVoter(civic, actor)) {
      return this.refuseCivicAction(actor, 'campaign-shake-hands', 'That voter is not eligible.');
    }
    const nextCivic = this.civic.recordHandshake(civic, actor.id);
    this.updateTownCivicState(town, nextCivic);
    this.emitWorldEvent({
      type: 'campaign-event',
      roomId: this.snake.currentRoomId,
      targetActorIds: [actor.id],
      severity: 12,
      loudness: 16,
      tags: ['town', 'civic', 'campaign', 'handshake'],
      summary: `${actor.displayName} shook hands with the mayoral candidate.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { townId: town.id, actorId: actor.id },
    });
    return {
      ok: true,
      action: 'campaign-shake-hands',
      actorId: actor.id,
      civic: nextCivic,
      message: `${actor.displayName} hears the pitch.`,
    };
  }

  private applyCampaignButton(actor: Actor): ActorInteractionDispatchResult {
    const town = this.findTownById(actor.townId);
    const civic = town ? this.getTownCivicState(town) : undefined;
    if (
      !town ||
      !civic?.activeElection ||
      civic.activeElection.voterActions[actor.id]?.buttonAttempted
    ) {
      return this.refuseCivicAction(actor, 'campaign-button', 'No button offer is available.');
    }
    if (!this.civic.isEligibleVoter(civic, actor)) {
      return this.refuseCivicAction(actor, 'campaign-button', 'That voter is not eligible.');
    }
    const result = this.civic.recordButtonOutcome(civic, actor);
    this.updateTownCivicState(town, result.civic);
    const accepted = result.outcome === 'wearing';
    this.emitWorldEvent({
      type: 'campaign-event',
      roomId: this.snake.currentRoomId,
      targetActorIds: [actor.id],
      severity: accepted ? 24 : 10,
      loudness: accepted ? 35 : 12,
      tags: ['town', 'civic', 'campaign', 'button', result.outcome],
      summary: accepted
        ? `${actor.displayName} publicly wore the snake's campaign button.`
        : `${actor.displayName} declined the snake's campaign button.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { townId: town.id, actorId: actor.id, outcome: result.outcome },
    });
    return {
      ok: true,
      action: 'campaign-button',
      actorId: actor.id,
      civic: result.civic,
      message:
        result.outcome === 'wearing'
          ? `${actor.displayName} pins on the campaign button.`
          : result.outcome === 'hard-refusal'
            ? '"Absolutely not."'
            : '"No thanks. Good luck."',
    };
  }

  private applyCampaignSmear(actor: Actor): ActorInteractionDispatchResult {
    const town = this.findTownById(actor.townId);
    const civic = town ? this.getTownCivicState(town) : undefined;
    if (
      !town ||
      !civic?.activeElection ||
      civic.activeElection.voterActions[actor.id]?.smearAttempted
    ) {
      return this.refuseCivicAction(actor, 'campaign-smear', 'No smear attempt is available.');
    }
    if (!this.civic.isEligibleVoter(civic, actor)) {
      return this.refuseCivicAction(actor, 'campaign-smear', 'That voter is not eligible.');
    }
    const result = this.civic.recordSmear(civic, actor);
    this.updateTownCivicState(town, result.civic);
    this.emitWorldEvent({
      type: 'campaign-event',
      roomId: this.snake.currentRoomId,
      targetActorIds: [actor.id],
      severity: result.outcome === 'backfired' ? 28 : 18,
      loudness: 35,
      tags: ['town', 'civic', 'campaign', 'smear', result.outcome],
      summary:
        result.outcome === 'landed'
          ? `${actor.displayName} believed the campaign attack on the incumbent.`
          : result.outcome === 'backfired'
            ? `${actor.displayName} resented the campaign attack on the incumbent.`
            : `${actor.displayName} heard the campaign attack and stayed undecided.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { townId: town.id, actorId: actor.id, outcome: result.outcome },
    });
    return {
      ok: true,
      action: 'campaign-smear',
      actorId: actor.id,
      civic: result.civic,
      message: `The attack ${result.outcome === 'landed' ? 'lands' : result.outcome}.`,
    };
  }

  private applyCampaignRound(actor: Actor): ActorInteractionDispatchResult {
    const town = this.findTownById(actor.townId);
    const civic = town ? this.getTownCivicState(town) : undefined;
    if (
      !town ||
      !civic?.activeElection ||
      civic.activeElection.boughtRound ||
      actor.role !== 'bartender'
    ) {
      return this.refuseCivicAction(actor, 'campaign-buy-round', 'No campaign round is available.');
    }
    const cost = this.getCampaignRoundCost();
    if (this.getScore() < cost) {
      return {
        ok: false,
        action: 'campaign-buy-round',
        actorId: actor.id,
        message: `Buying the tavern a round costs ${cost} score.`,
        reason: 'insufficient-score',
      };
    }
    this.addScore(-cost);
    const presentActorIds = this.actors
      .getActorsInRoom(this.snake.currentRoomId)
      .filter((entry) => entry.id !== actor.id && entry.townId === town.id)
      .map((entry) => entry.id);
    const nextCivic = this.civic.recordBoughtRound(civic);
    this.updateTownCivicState(town, nextCivic);
    this.emitWorldEvent({
      type: 'campaign-event',
      roomId: this.snake.currentRoomId,
      sourceActorId: actor.id,
      targetActorIds: presentActorIds,
      severity: 24,
      loudness: 45,
      tags: ['town', 'civic', 'campaign', 'round', 'tavern'],
      summary: `The snake bought the tavern a campaign round in ${town.name}.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { townId: town.id, cost, actorIds: presentActorIds },
    });
    return {
      ok: true,
      action: 'campaign-buy-round',
      actorId: actor.id,
      civic: nextCivic,
      message: `You buy the room a round for ${cost} score.`,
    };
  }

  private redeemMayoralCommunityBeer(actor: Actor): ActorInteractionDispatchResult {
    const town = this.findTownById(actor.townId);
    const civic = town ? this.getTownCivicState(town) : undefined;
    const worldDay = this.getAtmosphereState().worldDay;
    if (
      !town ||
      !civic ||
      actor.role !== 'bartender' ||
      !this.civic.canRedeemCommunityBeer(civic, worldDay)
    ) {
      return this.refuseCivicAction(
        actor,
        'mayor-free-beer',
        'No mayoral tavern beer is available.',
      );
    }
    const nextCivic = this.civic.recordCommunityBeerRedeemed(civic, worldDay);
    this.updateTownCivicState(town, nextCivic);
    this.addItem('beer', 1);
    this.emitWorldEvent({
      type: 'campaign-event',
      roomId: this.snake.currentRoomId,
      sourceActorId: actor.id,
      severity: 10,
      loudness: 10,
      tags: ['town', 'civic', 'mayor', 'community-celebration', 'tavern'],
      summary: `The Mayor claimed a community beer in ${town.name}.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { townId: town.id, itemId: 'beer', worldDay },
    });
    return {
      ok: true,
      action: 'mayor-free-beer',
      actorId: actor.id,
      civic: nextCivic,
      message: 'The tavern slides over the Mayor beer on the house.',
    };
  }

  private refuseCivicAction(
    actor: Actor,
    action:
      | 'campaign-shake-hands'
      | 'campaign-button'
      | 'campaign-smear'
      | 'campaign-buy-round'
      | 'mayor-free-beer',
    message: string,
  ): ActorInteractionDispatchResult {
    return {
      ok: false,
      action,
      actorId: actor.id,
      message,
      reason: 'unavailable',
    };
  }

  getActorShopView(actorId: string): ActorShopView | null {
    const actor = this.actors.getActor(actorId);
    if (!actor) {
      return null;
    }
    const shopOption = this.getActorInteractionMenu(actorId)?.options.find(
      (option) => option.id === 'shop',
    );
    if (!shopOption) {
      return null;
    }
    if (!shopOption.enabled) {
      return {
        actorId,
        role: actor.role,
        title: actor.displayName,
        open: false,
        closedReason: shopOption.reason ?? 'Closed.',
        categories: [],
        offers: [],
      };
    }
    const offers = this.buildActorShopOffers(actor);
    return {
      actorId,
      role: actor.role,
      title: actor.displayName,
      open: true,
      categories: [...new Set(offers.map((offer) => offer.category))],
      offers,
    };
  }

  purchaseActorShopOffer(actorId: string, offerId: string, count = 1): ActorShopPurchaseResult {
    const scoreBefore = this.getScore();
    const closed = (
      reason: ActorShopPurchaseResult['reason'],
      message: string,
      offer?: ActorShopOfferView,
    ): ActorShopPurchaseResult => ({
      ok: false,
      message,
      actorId,
      offerId,
      scoreBefore,
      scoreAfter: this.getScore(),
      offer,
      reason,
    });
    const view = this.getActorShopView(actorId);
    if (!view) {
      return closed('missing-actor', 'No shop is available here.');
    }
    if (!view.open) {
      return closed('closed', view.closedReason ?? 'Closed.');
    }
    const offer = view.offers.find((entry) => entry.id === offerId);
    if (!offer) {
      return closed('missing-offer', 'That offer is not on the counter.');
    }
    if (
      !Number.isSafeInteger(count) ||
      count < 1 ||
      count > 100 ||
      (count > 1 && !offer.itemId?.startsWith('seed-')) ||
      (offer.quantity !== undefined && count > offer.quantity)
    )
      return closed('missing-offer', 'That quantity is not in stock.', offer);
    if (!offer.itemId && !offer.cardId) {
      return closed('missing-offer', 'That offer is not available.', offer);
    }
    let lessonPreview:
      | { ok: boolean; message: string; color: string; spellId?: string }
      | undefined;
    if (offer.itemId === 'wizard-lesson') {
      lessonPreview = this.previewWizardLesson();
      if (!lessonPreview.ok) {
        return closed('missing-offer', lessonPreview.message, offer);
      }
    }
    if (offer.itemId === ALCHEMY_STATION_ITEM_ID && this.getAlchemyStationCount() > 0) {
      return closed(
        'missing-offer',
        'You already have my one portable station. Try not to explode it.',
        offer,
      );
    }
    if (this.getScore() < offer.price * count) {
      return closed(
        'insufficient-score',
        `${count} ${offer.label} cost ${offer.price * count} score.`,
        offer,
      );
    }
    this.addScore(-offer.price * count);
    if (offer.itemId === 'wizard-lesson') {
      // The score moved before the magic did: grant only after payment.
      const lesson = this.receiveWizardLesson(actorId);
      if (!lesson.ok) {
        this.addScore(offer.price);
        return closed('missing-offer', lesson.message, offer);
      }
    } else if (offer.itemId) {
      this.addItem(offer.itemId, count);
    }
    if (offer.cardId) {
      this.addCardToCollection(offer.cardId, 1);
    }
    this.decrementActorShopOfferStock(actorId, offer, count);
    const result = {
      ok: true,
      message:
        lessonPreview && lessonPreview.spellId
          ? `The wizard teaches you ${lessonPreview.spellId}.`
          : count === 1
            ? `Purchased ${offer.label}.`
            : `Purchased ${count} ${offer.label}.`,
      actorId,
      offerId,
      scoreBefore,
      scoreAfter: this.getScore(),
      offer,
    } satisfies ActorShopPurchaseResult;
    this.setFlag('ui.questInteraction', { message: result.message });
    this.setFlag('shop.lastPurchase', result);
    return result;
  }

  private getActorShopClosedReason(actor: Actor): string | undefined {
    if (typeof actor.flags.shopClosedReason === 'string') {
      return actor.flags.shopClosedReason;
    }
    if (isActorSleeping(actor) && !allowsOffHoursShop(actor)) {
      return undefined;
    }
    const policy = townBusinessPolicyForRole(actor.role);
    if (
      isTownShopRole(actor.role) &&
      !allowsOffHoursShop(actor) &&
      !this.isTownBusinessOpenNow(policy)
    ) {
      return 'Closed until day.';
    }
    return undefined;
  }

  private buildActorShopOffers(actor: Actor): ActorShopOfferView[] {
    const room = this.world.getRoom(this.snake.currentRoomId);
    const profileId = actor.shopProfileId ?? defaultShopProfileIdForRole(actor.role);
    if (!profileId) {
      return [];
    }
    return resolveShopProfileTabs(profileId, {
      biomeId: room.biomeId,
      townId: actor.townId ?? room.town?.id,
      worldSeed: this.worldSeed,
      stockPeriod: this.getAtmosphereState().worldDay,
      season: this.getAtmosphereState().season,
      priceScalar: this.getActorShopPriceScalar(),
      stockCountBonus: this.getActorShopStockCountBonus(),
      hasAlchemyStation: this.getAlchemyStationCount() > 0,
    })
      .flatMap((tab) => tab.offers)
      .flatMap((offer) => this.applyActorShopOfferStock(actor.id, offer));
  }

  private applyActorShopOfferStock(
    actorId: string,
    offer: ActorShopOfferView,
  ): ActorShopOfferView[] {
    if (offer.quantity === undefined) {
      return [offer];
    }
    const remaining = this.getActorShopOfferRemaining(actorId, offer);
    if (remaining <= 0) {
      return [];
    }
    return [{ ...offer, quantity: remaining }];
  }

  private decrementActorShopOfferStock(
    actorId: string,
    offer: ActorShopOfferView,
    count = 1,
  ): void {
    if (offer.quantity === undefined) {
      return;
    }
    const key = this.getActorShopOfferStockFlagKey(actorId, offer.id);
    const remaining = Math.max(0, this.getActorShopOfferRemaining(actorId, offer) - count);
    this.actors.registry.update(actorId, (actor) => ({
      ...actor,
      flags: { ...actor.flags, [key]: remaining },
    }));
    // Keep the legacy save field while the stock itself belongs to the shared Actor.
    const primary = this.getPlayer(this.primaryPlayerId);
    if (primary) primary.flags[key] = remaining;
  }

  private getActorShopOfferRemaining(actorId: string, offer: ActorShopOfferView): number {
    const key = this.getActorShopOfferStockFlagKey(actorId, offer.id);
    const stock =
      this.actors.getActor(actorId)?.flags[key] ?? this.getPlayer(this.primaryPlayerId)?.flags[key];
    return Math.max(0, Math.floor(Number(stock ?? offer.quantity ?? 0)));
  }

  private getActorShopOfferStockFlagKey(actorId: string, offerId: string): string {
    return `shop.stock.${this.getAtmosphereState().worldDay}.${actorId}.${offerId}`;
  }

  private getActorShopPriceScalar(): number {
    const derivedScalar = Number(this.getFlag<number>('derived.shopPriceScalar') ?? 1);
    const specialScalar = this.getSpecialGameplayModifiers().shopPriceScalar;
    const civicScalar = this.getCurrentTownPolicyModifiers().shopPriceScalar;
    return Math.max(0.25, Math.min(2, derivedScalar * specialScalar * civicScalar));
  }

  private getCampaignRoundCost(): number {
    const beer = VILLAGE_SHOP_SUPPLIES.find((offer) => offer.id === 'beer');
    return (beer?.price ?? 7) * 20;
  }

  getCurrentTownPolicyModifiers(): TownPolicyModifiers {
    const town = this.getCurrentTown();
    return this.civic.getPolicyModifiers(town ? this.getTownCivicState(town) : undefined);
  }

  private getActorTownPolicyModifiers(actor: Actor): TownPolicyModifiers {
    const town = this.findTownById(actor.townId);
    return this.civic.getPolicyModifiers(town ? this.getTownCivicState(town) : undefined);
  }

  private getActorShopStockCountBonus(): number {
    return this.getFlag<boolean>('shops.merchantClass') ? 1 : 0;
  }

  wakeActor(actorId: string): { ok: boolean; pages: string[] } {
    const actor = this.actors.getActor(actorId);
    if (!actor) {
      return { ok: false, pages: ['"No one is there."'] };
    }
    if (!isActorSleeping(actor)) {
      return { ok: false, pages: [`"${actor.displayName} is already awake."`] };
    }
    const nowMs = Number(this.getFlag<number>('timeMs') ?? 0);
    const previousWakeCount = Number(actor.flags.timesWokenThisSleepPeriod ?? 0);
    const wakeCount = previousWakeCount + 1;
    const annoyance = this.actorWakeAnnoyance(actor, wakeCount);
    const line = this.actorWakeLine(actor, wakeCount);
    this.actors.registry.update(actor.id, (current) => ({
      ...current,
      mood: {
        ...current.mood,
        anger: Math.min(100, current.mood.anger + annoyance),
        stress: Math.min(100, current.mood.stress + Math.ceil(annoyance / 2)),
        trust: Math.max(0, current.mood.trust - Math.max(0, annoyance - 1)),
      },
      opinions: {
        ...current.opinions,
        player: {
          targetId: 'player',
          trust: Math.max(0, (current.opinions.player?.trust ?? 0) - annoyance),
          fear: current.opinions.player?.fear ?? 0,
          respect: current.opinions.player?.respect ?? 0,
          affection: Math.max(
            0,
            (current.opinions.player?.affection ?? 0) - Math.floor(annoyance / 2),
          ),
          resentment: Math.min(100, (current.opinions.player?.resentment ?? 0) + annoyance),
          attraction: current.opinions.player?.attraction ?? 0,
          debt: current.opinions.player?.debt ?? 0,
        },
      },
      flags: {
        ...current.flags,
        sleepInterrupted: true,
        sleepInterruptedUntilMs: nowMs + 30_000,
        lastWokenAtMs: nowMs,
        timesWokenThisSleepPeriod: wakeCount,
      },
      speech: this.createActorSpeech(line, 'reactive', 'player', 3_000),
    }));
    this.actors.setActivity(
      actor.id,
      {
        kind: 'idle',
        source: 'social',
        label: 'Interrupted sleep',
        startedAtRoomNumber: this.getRoomsVisitedCount(),
      },
      'sleep-interrupted',
    );
    return { ok: true, pages: [`"${line}"`] };
  }

  getActorClosedServiceLine(actorId: string): string {
    const actor = this.actors.getActor(actorId);
    if (!actor) {
      return 'No one answers.';
    }
    if (actor.role === 'butcher') {
      return 'The butcher opens at sunrise. I do not.';
    }
    if (actor.role === 'equipmentMerchant') {
      return 'You woke me up to buy a breastplate? Come back when the shop is open.';
    }
    if (actor.role === 'potionMaker') {
      return 'No. Absolutely not. Come back when the shop is open.';
    }
    if (actor.mood.anger >= 45 || actor.personality.includes('cynical')) {
      return 'You woke me up for business hours? Read the sign.';
    }
    return 'Come back when the shop is open. Let me sleep.';
  }

  private expireInterruptedActorSleep(nowMs: number): void {
    for (const actor of this.actors.registry.getForWork('sleep-interruption')) {
      if (
        actor.flags.sleepInterrupted === true &&
        Number(actor.flags.sleepInterruptedUntilMs ?? 0) <= nowMs
      ) {
        this.actors.registry.update(actor.id, (current) => {
          const flags = { ...current.flags };
          delete flags.sleepInterrupted;
          delete flags.sleepInterruptedUntilMs;
          return { ...current, flags };
        });
        if (actor.goal?.kind === 'sleep') {
          this.actors.setActivity(
            actor.id,
            {
              kind: 'sleeping',
              source: 'schedule',
              startedAtRoomNumber: this.getRoomsVisitedCount(),
            },
            'sleep-interruption-expired',
          );
        }
      }
    }
  }

  private actorWakeAnnoyance(actor: Actor, wakeCount: number): number {
    const familiar =
      actor.hostility === 'friendly' ||
      actor.mood.affection >= 55 ||
      actor.mood.trust >= 55 ||
      (actor.opinions.player?.affection ?? 0) >= 35;
    const irritable =
      actor.personality.includes('cynical') ||
      actor.personality.includes('vengeful') ||
      actor.mood.anger >= 45;
    const anxious =
      actor.personality.includes('paranoid') ||
      actor.personality.includes('cowardly') ||
      actor.mood.fear >= 45;
    const base = familiar ? 0 : irritable ? 5 : anxious ? 4 : 2;
    return Math.min(12, base + Math.max(0, wakeCount - 1) * 2);
  }

  private actorWakeLine(actor: Actor, wakeCount: number): string {
    if (wakeCount >= 3) {
      return 'Again? At this hour? Make it quick.';
    }
    if (actor.personality.includes('paranoid') || actor.mood.fear >= 45) {
      return 'What happened? Is something wrong?';
    }
    if (actor.personality.includes('cynical') || actor.mood.anger >= 45) {
      return 'You woke me up for this?';
    }
    if (actor.personality.includes('lawful') || actor.personality.includes('bureaucratic')) {
      return 'I am awake. Briefly. State the matter.';
    }
    if (actor.mood.affection >= 55 || (actor.opinions.player?.affection ?? 0) >= 35) {
      return 'Oh. It is you. Is everything okay?';
    }
    return 'Hh-what? What do you need?';
  }

  getActorRole(actorId: string): Actor['role'] | undefined {
    return this.actors.getActor(actorId)?.role;
  }

  getTownResidentRelationshipId(townId: string, residentId: string): string {
    return `resident:${townId}:${residentId}`;
  }

  getGarageMechanicRelationshipId(roomId: string, mechanicId: string): string {
    return `resident:${roomId}:${mechanicId}`;
  }

  getActorConversation(
    actorId: string,
    bucket: ActorConversationBucket,
  ): ActorConversationResult | null {
    const actor = this.actors.getActor(actorId);
    if (!actor) {
      return null;
    }
    if (!actorCanSpeakNow(actor)) {
      return null;
    }
    const room = this.getCurrentRoom();
    const biome = getBiomeDefinition(room.biomeId);
    const health = this.getPlayerHealth();
    const socialLink = this.ensureConversationSocialLink(actor.id, bucket);
    const socialTargetName = socialLink
      ? this.actors.getActor(socialLink.actorId)?.displayName
      : undefined;
    const currentActor = this.actors.getActor(actor.id) ?? actor;
    const relationshipId =
      typeof actor.flags.relationshipId === 'string' ? actor.flags.relationshipId : undefined;
    const relationship = relationshipId
      ? this.relationshipController.getState(relationshipId)
      : undefined;
    const playerId = this.getLocalPlayerId();
    const driverConversation = roadDriverConversation(currentActor, bucket, playerId);
    const selected = selectActorConversation({
      actor: currentActor,
      bucket,
      biomeId: room.biomeId,
      dangerLevel: biome.dangerLevel,
      playerHealth: health.current,
      playerMaxHealth: health.max,
      snakeLength: this.snake.bodySegments.length,
      roomsVisited: this.getRoomsVisitedCount(),
      flags: this.snake.flags,
      recentEvents: ['recent.animalHunted', 'recent.deathReason'].filter(
        (key) => this.getFlag(key) !== undefined,
      ),
      rumors: this.getConversationRumorsForActor(currentActor),
      factionEvents: this.getConversationFactionEvents(currentActor),
      civic: this.getActorCivicConversationContext(currentActor),
      town: room.town
        ? {
            id: room.town.id,
            name: room.town.name,
            wantedLevel: room.town.wantedLevel,
            suspicion: room.town.suspicion,
            reputation: room.town.reputation,
          }
        : undefined,
      relationship: relationship
        ? {
            stage: relationship.stage,
            affection: relationship.affection,
            trust: relationship.trust,
            resentment: relationship.resentment,
            jealousy: relationship.jealousy,
            fear: relationship.fear,
          }
        : undefined,
      socialLink,
      socialTargetName,
      random: this._rng,
    });
    const result = driverConversation ?? selected;
    const recentConversationKey = `actor.conversation.recent.${actor.id}.${bucket}`;
    const recentConversationRaw = this.getFlag<unknown>(recentConversationKey);
    const recentConversationIds = Array.isArray(recentConversationRaw)
      ? recentConversationRaw.filter((item): item is string => typeof item === 'string')
      : [];
    this.setFlag(`actor.conversation.last.${actor.id}.${bucket}`, result.id);
    this.setFlag(
      recentConversationKey,
      [result.id, ...recentConversationIds.filter((id) => id !== result.id)].slice(0, 4),
    );
    const lineCountKey = `actor.conversation.count.${actor.id}.${bucket}.${result.id}`;
    const totalCountKey = `actor.conversation.total.${actor.id}.${bucket}`;
    this.setFlag(lineCountKey, Number(this.getFlag<number>(lineCountKey) ?? 0) + 1);
    this.setFlag(totalCountKey, Number(this.getFlag<number>(totalCountKey) ?? 0) + 1);
    if (result.rumorId) {
      const recentRumorKey = `actor.conversation.recentRumors.${actor.id}.${bucket}`;
      const recentRumorRaw = this.getFlag<unknown>(recentRumorKey);
      const recentRumorIds = Array.isArray(recentRumorRaw)
        ? recentRumorRaw.filter((item): item is string => typeof item === 'string')
        : [];
      this.setFlag(
        recentRumorKey,
        [result.rumorId, ...recentRumorIds.filter((id) => id !== result.rumorId)].slice(0, 4),
      );
    }
    this.applyActorConversationResult(currentActor, result);
    this.emitWorldEvent({
      type:
        bucket === 'ask-around'
          ? 'actor-asked-around'
          : bucket === 'ask-personal'
            ? 'actor-asked-personally'
            : 'actor-talked',
      roomId: this.snake.currentRoomId,
      sourceActorId: currentActor.id,
      severity: result.source === 'faction' || result.source === 'rumor' ? 14 : 6,
      loudness: 2,
      tags: ['conversation', bucket, result.source, ...result.tags],
      summary: `${currentActor.displayName} spoke about ${result.topic}.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
    });
    return result;
  }

  private ensureConversationSocialLink(
    actorId: string,
    bucket: ActorConversationBucket,
  ): ActorSocialLink | undefined {
    const actor = this.actors.getActor(actorId);
    if (!actor || bucket === 'talk') {
      return actor?.relationships.find((entry) => !entry.knownToPlayer) ?? actor?.relationships[0];
    }
    const existing =
      actor.relationships.find((entry) => !entry.knownToPlayer) ?? actor.relationships[0];
    if (existing && this.actors.getActor(existing.actorId)) {
      return existing;
    }
    const target = this.findConversationSocialTarget(actor);
    if (!target) {
      return existing;
    }
    const relationship = conversationSocialRelationshipFor(actor, target);
    const strength =
      relationship === 'family'
        ? 74
        : relationship === 'rival'
          ? 62
          : relationship === 'friend'
            ? 58
            : 48;
    const link: ActorSocialLink = {
      actorId: target.id,
      relationship,
      strength,
      knownToPlayer: false,
    };
    const reciprocal: ActorSocialLink = {
      actorId: actor.id,
      relationship: reciprocalSocialRelationship(relationship),
      strength: Math.max(35, strength - 8),
      knownToPlayer: false,
    };
    this.actors.registry.update(actor.id, (current) => ({
      ...current,
      relationships: [
        ...current.relationships.filter((entry) => entry.actorId !== target.id),
        link,
      ].slice(-8),
    }));
    this.actors.registry.update(target.id, (current) => ({
      ...current,
      relationships: current.relationships.some((entry) => entry.actorId === actor.id)
        ? current.relationships
        : [...current.relationships, reciprocal].slice(-8),
    }));
    return link;
  }

  private findConversationSocialTarget(actor: Actor): Actor | undefined {
    const candidates = this.actors.registry
      .getAll()
      .filter((candidate) => {
        if (
          candidate.id === actor.id ||
          candidate.kind === 'animal' ||
          candidate.kind === 'enemy'
        ) {
          return false;
        }
        if (candidate.hostility === 'dead' || candidate.health?.state === 'dead') {
          return false;
        }
        if (actor.townId && candidate.townId === actor.townId) {
          return true;
        }
        if (actor.currentRoomId && candidate.currentRoomId === actor.currentRoomId) {
          return true;
        }
        return false;
      })
      .sort((a, b) => {
        const sameRoomA = a.currentRoomId === actor.currentRoomId ? 1 : 0;
        const sameRoomB = b.currentRoomId === actor.currentRoomId ? 1 : 0;
        if (sameRoomA !== sameRoomB) return sameRoomB - sameRoomA;
        return stableHash(`${actor.id}:${a.id}`) - stableHash(`${actor.id}:${b.id}`);
      });
    return candidates[0];
  }

  formatActorConversation(result: ActorConversationResult | null): string | null {
    if (!result) {
      return null;
    }
    const spoken = `"${result.line}"`;
    return result.beat ? `*${result.beat}*\n\n${spoken}` : spoken;
  }

  formatActorConversationPages(result: ActorConversationResult | null): string[] | null {
    if (!result) {
      return null;
    }
    const pages: string[] = [];
    if (result.beat) {
      pages.push(`*${result.beat}*`);
    }
    pages.push(`"${result.line}"`);
    if (result.knownFact) {
      pages.push(`Known fact learned: ${result.knownFact}`);
    }
    return pages;
  }

  private getConversationRumorsForActor(actor: Actor): ActorConversationRumor[] {
    const room = this.getCurrentRoom();
    const townRumors = (room.town?.rumors ?? []).slice(-6).map((rumor) => ({
      id: rumor.id,
      summary: rumor.summary,
      tags: [rumor.kind, 'town', 'rumor'],
      severity: rumor.severity,
      townId: rumor.townId,
      factionIds: rumor.kind === 'crime' ? ['hearthbound-remnant'] : [],
    }));
    const publicRumors = this.getRecentWorldRumors(12)
      .filter((rumor) => this.isConversationRelevantWorldRumor(rumor, room))
      .slice(0, 6)
      .map((rumor) => ({
        id: rumor.id,
        summary: rumor.summary,
        tags: rumor.tags,
        severity: rumor.severity,
        townId: rumor.townId,
        factionIds: rumor.tags.filter((tag) => tag.includes('-')),
      }));
    const memoryRumors = actor.memory
      .filter((memory) => memory.source === 'rumor' || memory.tags.includes('rumor'))
      .slice(-4)
      .map((memory) => ({
        id: memory.id,
        summary: memory.summary,
        tags: memory.tags,
        severity: memory.intensity,
        townId: undefined,
        factionIds: memory.tags.filter((tag) => tag.includes('-')),
      }));
    return [...memoryRumors, ...townRumors, ...publicRumors]
      .filter((rumor) => !this.isConversationMetaRumor(rumor))
      .filter((rumor, index, all) => all.findIndex((entry) => entry.id === rumor.id) === index)
      .sort((a, b) => b.severity - a.severity);
  }

  private getConversationFactionEvents(actor: Actor): ActorFactionConversationState[] {
    const room = this.getCurrentRoom();
    const events: ActorFactionConversationState[] = this.factionEvents
      .getEventsForActor(actor, 6)
      .filter((event) => this.isConversationRelevantFactionEvent(event, room))
      .map((event) => ({
        relation: factionRelationForCurrentEvent(event),
        factionIds: [...event.factionIds],
        townId: event.townId,
        severity: event.severity,
        tags: [...event.tags, event.phase],
        summary: event.summary,
      }));
    if (room.town && room.town.wantedLevel > 0) {
      events.push({
        relation: room.town.wantedLevel >= 3 ? 'hostile' : 'tense',
        factionIds: ['hearthbound-remnant'],
        townId: room.town.id,
        severity: Math.min(
          20,
          room.town.wantedLevel * 5 + Math.floor((room.town.suspicion ?? 0) / 20),
        ),
        tags: ['wanted', 'crime', 'town'],
        summary: `Wanted level ${room.town.wantedLevel} in ${room.town.name}.`,
      });
    }
    if (room.town && (room.town.suspicion ?? 0) >= 50) {
      events.push({
        relation: 'tense',
        factionIds: ['hearthbound-remnant', String(actor.factionId ?? 'locals')],
        townId: room.town.id,
        severity: Math.min(18, Math.floor((room.town.suspicion ?? 0) / 6)),
        tags: ['suspicion', 'town', 'witness'],
        summary: `${room.town.name} is watching strangers carefully.`,
      });
    }
    if (room.town && (room.town.reputation ?? 0) <= -20) {
      events.push({
        relation: 'hostile',
        factionIds: ['hearthbound-remnant', String(actor.factionId ?? 'locals')],
        townId: room.town.id,
        severity: Math.min(20, Math.abs(room.town.reputation ?? 0)),
        tags: ['reputation', 'town', 'resentment'],
        summary: `${room.town.name} has started turning bad stories into policy.`,
      });
    }
    const isGoblinSide =
      actor.species === 'goblin' ||
      actor.personality.includes('goblin') ||
      actor.factionId === 'goblin-camps';
    const isHumanSide = actor.species === 'human' || actor.factionId === 'hearthbound-remnant';
    if (isGoblinSide || isHumanSide) {
      events.push({
        relation: 'tense',
        factionIds: ['hearthbound-remnant', 'goblin-camps'],
        townId: room.town?.id,
        severity: 4,
        tags: ['goblin', 'human', 'truce', 'ambient'],
        summary: 'Human guards and goblin traders are maintaining a tense truce.',
      });
    }
    const banditRumor = this.getRecentWorldRumors(12)
      .filter((rumor) => this.isConversationRelevantWorldRumor(rumor, room))
      .find((rumor) => rumor.tags.some((tag) => tag.includes('bandit') || tag === 'hostile-kill'));
    if (banditRumor) {
      events.push({
        relation: 'skirmishing',
        factionIds: ['bandits', String(actor.factionId ?? 'locals')],
        townId: room.town?.id,
        severity: Math.min(20, Math.max(8, Math.floor(banditRumor.severity / 4))),
        tags: ['bandit', 'danger'],
        summary: banditRumor.summary,
      });
    }
    return events
      .filter(
        (event, index, all) => all.findIndex((entry) => entry.summary === event.summary) === index,
      )
      .sort((a, b) => b.severity - a.severity);
  }

  private isConversationRelevantWorldRumor(rumor: WorldRumor, room: RoomSnapshot): boolean {
    const currentRoomNumber = this.getRoomsVisitedCount();
    const age = Math.max(0, currentRoomNumber - (rumor.createdAtRoomNumber ?? currentRoomNumber));
    const localToRoom = rumor.roomId === room.id;
    const localToTown = Boolean(rumor.townId && room.town?.id === rumor.townId);
    const isBanditThread = rumor.tags.some((tag) => tag.includes('bandit') || tag === 'raid');
    if (localToRoom || localToTown) {
      return age <= (isBanditThread ? 18 : 30) || rumor.severity >= 65;
    }
    if (isBanditThread) {
      return age <= 8;
    }
    return age <= 16 || rumor.severity >= 70;
  }

  private isConversationRelevantFactionEvent(
    event: FactionCurrentEvent,
    room: RoomSnapshot,
  ): boolean {
    const currentRoomNumber = this.getRoomsVisitedCount();
    if (
      event.phase === 'resolved' ||
      (event.expiresAt !== undefined && event.expiresAt <= currentRoomNumber)
    ) {
      return false;
    }
    const age = Math.max(0, currentRoomNumber - event.createdAt);
    const localToRoom = event.roomId === room.id;
    const localToTown = Boolean(event.townId && room.town?.id === event.townId);
    const isBanditThread = event.tags.some((tag) => tag.includes('bandit') || tag === 'raid');
    if (localToRoom || localToTown) {
      return age <= (isBanditThread ? 18 : 30) || event.phase === 'active';
    }
    if (isBanditThread) {
      return age <= 8 && event.phase === 'active';
    }
    return age <= 16;
  }

  private isConversationMetaRumor(rumor: ActorConversationRumor): boolean {
    if (rumor.tags.includes('conversation') || rumor.tags.includes('actor-asked-around')) {
      return true;
    }
    return /\bspoke about (around|talk|personal)\./i.test(rumor.summary);
  }

  private applyActorConversationResult(actor: Actor, result: ActorConversationResult): void {
    if (result.revealsSoul || result.socialLinkActorId || result.knownFact) {
      this.actors.registry.update(actor.id, (current) => ({
        ...current,
        knownToPlayer: true,
        focus: Math.min(100, (current.focus ?? 0) + (result.bucket === 'ask-personal' ? 8 : 3)),
        soul:
          result.revealsSoul && current.soul
            ? {
                ...current.soul,
                revealed: { ...current.soul.revealed, [result.revealsSoul]: true },
              }
            : current.soul,
        lore:
          result.topic === 'personal.king' && current.lore
            ? {
                ...current.lore,
                revealedLoreIds: [
                  ...new Set([
                    ...current.lore.revealedLoreIds,
                    `king:${current.lore.kingOpinion ?? 'unknown'}:${current.lore.anchorInstitution ?? 'road'}`,
                  ]),
                ].slice(-12),
              }
            : current.lore,
        relationships: result.socialLinkActorId
          ? current.relationships.map((entry) =>
              entry.actorId === result.socialLinkActorId
                ? { ...entry, knownToPlayer: true }
                : entry,
            )
          : current.relationships,
      }));
    }
    if (result.knownFact) {
      this.recordActorKnownFact(actor.id, result.source, result.knownFact);
    }
    if (result.revealsSoul || result.topic === 'personal.king') {
      this.emitWorldEvent({
        type: 'actor-personal-reveal',
        roomId: this.snake.currentRoomId,
        sourceActorId: actor.id,
        severity: result.revealsSoul === 'secret' || result.topic === 'personal.king' ? 38 : 18,
        loudness: 1,
        tags: ['personal', 'reveal', result.source, ...result.tags],
        summary: `${actor.displayName} revealed something personal.`,
        createdAtRoomNumber: this.getRoomsVisitedCount(),
        data: {
          topic: result.topic,
          reveal: result.revealsSoul,
          knownFact: result.knownFact,
        },
      });
    }
    if (result.source === 'rumor') {
      const rumor = this.getConversationRumorsForActor(actor)[0];
      if (rumor) {
        this.rememberActorRumor(actor.id, {
          id: `memory:${rumor.id}:${actor.id}`,
          eventId: rumor.id,
          type: 'rumor',
          summary: rumor.summary,
          source: 'rumor',
          intensity: rumor.severity,
          tags: [...rumor.tags, 'rumor'],
          createdAtRoomNumber: this.getRoomsVisitedCount(),
        });
      }
    }
  }

  private recordActorKnownFact(
    actorId: string,
    source: ActorConversationResult['source'],
    text: string,
  ): void {
    const existing = this.getFlag<ActorKnownFact[]>('actors.knownFacts') ?? [];
    const id = `fact:${actorId}:${this.hashText(text)}`;
    if (existing.some((fact) => fact.id === id)) {
      return;
    }
    const kind: ActorKnownFact['kind'] =
      source === 'social'
        ? 'social'
        : source === 'lore'
          ? 'lore'
          : source === 'faction'
            ? 'faction'
            : source === 'memory' || source === 'rumor'
              ? 'memory'
              : 'soul';
    this.setFlag(
      'actors.knownFacts',
      [...existing, { id, actorId, kind, text, learnedAtRoom: this.getRoomsVisitedCount() }].slice(
        -80,
      ),
    );
    this.setFlag('ui.actorKnownFact', { actorId, text });
  }

  private hashText(text: string): string {
    let hash = 0;
    for (let i = 0; i < text.length; i += 1) {
      hash = (hash * 31 + text.charCodeAt(i)) | 0;
    }
    return Math.abs(hash).toString(36);
  }

  askActorRumor(actorId: string): string | null {
    const actor = this.actors.getActor(actorId);
    if (!actor) {
      return null;
    }
    const availableRumors = this.getConversationRumorsForActor(actor);
    const cursorKey = `actor.rumorCursor.${actorId}`;
    const cursor = Math.max(0, Math.floor(Number(this.getFlag<number>(cursorKey) ?? 0)));
    const rumor =
      availableRumors.length > 0 ? availableRumors[cursor % availableRumors.length] : undefined;
    const fallbackMemory = actor.memory[actor.memory.length - 1];
    if (!rumor && !fallbackMemory) {
      return `${actor.displayName} has heard nothing worth sharpening into a rumor.`;
    }
    if (rumor) {
      this.setFlag(cursorKey, cursor + 1);
      this.rememberActorRumor(actorId, {
        id: `memory:${rumor.id}:${actorId}`,
        eventId: rumor.id,
        type: 'rumor',
        summary: rumor.summary,
        source: 'rumor',
        intensity: rumor.severity,
        tags: [...rumor.tags, 'rumor'],
        createdAtRoomNumber: this.getRoomsVisitedCount(),
      });
      return formatActorRumorLine(actor.displayName, rumor.summary);
    }
    return `${actor.displayName} says, "I remember this: ${fallbackMemory?.summary}"`;
  }

  askActorPersonalReveal(actorId: string): string | null {
    const actor = this.actors.getActor(actorId);
    if (!actor?.soul) {
      return null;
    }
    const reveal = nextSoulReveal(actor);
    if (!reveal) {
      return `${actor.displayName} has told you what they can bear to tell.`;
    }
    this.actors.registry.update(actorId, (current) => ({
      ...current,
      focus: Math.min(100, (current.focus ?? 0) + 8),
      soul: current.soul
        ? {
            ...current.soul,
            revealed: { ...current.soul.revealed, [reveal.key]: true },
          }
        : current.soul,
    }));
    return `${actor.displayName} lets something private show: ${reveal.text}`;
  }

  askActorSocialTie(actorId: string): string | null {
    const actor = this.actors.getActor(actorId);
    const link =
      actor?.relationships.find((entry) => !entry.knownToPlayer) ?? actor?.relationships[0];
    if (!actor || !link) {
      return actor ? `${actor.displayName} does not offer any names.` : null;
    }
    const target = this.actors.getActor(link.actorId);
    this.actors.registry.update(actorId, (current) => ({
      ...current,
      relationships: current.relationships.map((entry) =>
        entry.actorId === link.actorId ? { ...entry, knownToPlayer: true } : entry,
      ),
    }));
    return socialTieLine(actor.displayName, link, target?.displayName);
  }

  askActorKingLore(actorId: string): string | null {
    const actor = this.actors.getActor(actorId);
    if (!actor?.lore?.knowsAboutKing) {
      return actor ? `${actor.displayName} knows only the little laws, not the royal story.` : null;
    }
    const loreId = `king:${actor.id}:${actor.lore.kingOpinion ?? 'unknown'}`;
    this.actors.registry.update(actorId, (current) => ({
      ...current,
      focus: Math.min(100, (current.focus ?? 0) + 5),
      lore: current.lore
        ? {
            ...current.lore,
            revealedLoreIds: current.lore.revealedLoreIds.includes(loreId)
              ? current.lore.revealedLoreIds
              : [...current.lore.revealedLoreIds, loreId].slice(-8),
          }
        : current.lore,
    }));
    const place = formatLorePlace(actor.lore.anchorPlace);
    const institution = actor.lore.anchorInstitution ?? 'the office';
    return formatActorKingLoreLine(actor.displayName, place, institution, actor.lore.kingOpinion);
  }

  apologizeToActor(actorId: string): string | null {
    const actor = this.actors.getActor(actorId);
    if (!actor) {
      return null;
    }
    const positiveScalar = this.getActorTownPolicyModifiers(actor).positiveOpinionScalar;
    const positiveDelta = (value: number) => Math.max(1, Math.ceil(value * positiveScalar));
    this.actors.registry.update(actorId, (current) => ({
      ...current,
      hostility: current.hostility === 'suspicious' ? 'neutral' : current.hostility,
      mood: {
        ...current.mood,
        anger: Math.max(0, current.mood.anger - 18),
        stress: Math.max(0, current.mood.stress - 8),
        trust: Math.min(100, current.mood.trust + positiveDelta(6)),
      },
      opinions: {
        ...current.opinions,
        player: {
          targetId: 'player',
          trust: Math.min(100, (current.opinions.player?.trust ?? 0) + positiveDelta(8)),
          fear: Math.max(-100, (current.opinions.player?.fear ?? 0) - 3),
          respect: current.opinions.player?.respect ?? 0,
          affection: current.opinions.player?.affection ?? 0,
          resentment: Math.max(-100, (current.opinions.player?.resentment ?? 0) - 12),
          attraction: current.opinions.player?.attraction ?? 0,
          debt: current.opinions.player?.debt ?? 0,
        },
      },
    }));
    this.applyActorRelationshipInteraction(actorId, 'apologize');
    return `${actor.displayName} accepts the apology as a down payment, not a miracle.`;
  }

  threatenActor(actorId: string): string | null {
    const actor = this.actors.getActor(actorId);
    if (!actor) {
      return null;
    }
    this.actors.registry.update(actorId, (current) => ({
      ...current,
      hostility:
        current.hostility === 'friendly' || current.hostility === 'neutral'
          ? 'suspicious'
          : current.hostility,
      mood: {
        ...current.mood,
        fear: Math.min(100, current.mood.fear + 16),
        anger: Math.min(100, current.mood.anger + 12),
        trust: Math.max(-100, current.mood.trust - 14),
      },
    }));
    this.emitWorldEvent({
      type: 'town-crime',
      roomId: this.snake.currentRoomId,
      targetActorIds: [actorId],
      severity: 28,
      loudness: 30,
      tags: ['crime', 'threat', 'actorInteraction'],
      summary: `${actor.displayName} was threatened.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
    });
    this.applyActorRelationshipInteraction(actorId, 'threaten');
    return `${actor.displayName} remembers the threat immediately. So may everyone else.`;
  }

  parleyWithActor(actorId: string): string | null {
    const actor = this.actors.getActor(actorId);
    if (!actor) {
      return null;
    }
    const fear = actor.mood.fear;
    const anger = actor.mood.anger;
    const succeeds = fear >= anger || actor.hostility === 'surrendering';
    this.actors.registry.update(actorId, (current) => ({
      ...current,
      hostility: succeeds ? 'suspicious' : current.hostility,
      mood: {
        ...current.mood,
        anger: succeeds
          ? Math.max(0, current.mood.anger - 14)
          : Math.min(100, current.mood.anger + 8),
        stress: Math.max(0, current.mood.stress - (succeeds ? 6 : 0)),
      },
    }));
    this.applyActorRelationshipInteraction(actorId, succeeds ? 'parley' : 'threaten');
    return succeeds
      ? `${actor.displayName} lowers the weapon a little. Not enough. Enough to talk.`
      : `${actor.displayName} hears parley and keeps the dangerous part of the conversation.`;
  }

  private applyActorRelationshipInteraction(
    actorId: string,
    kind: 'apologize' | 'threaten' | 'parley' | 'attack',
  ): void {
    const actor = this.actors.getActor(actorId);
    const relationshipId =
      typeof actor?.flags.relationshipId === 'string' ? actor.flags.relationshipId : undefined;
    if (!relationshipId) {
      return;
    }
    const state = this.relationshipController.applyActorInteraction(
      relationshipId,
      kind,
      this.getRoomsVisitedCount(),
    );
    if (state) {
      this.ensureRelationshipActorForState(state);
    }
  }

  private handlePlayerBulletDefeats(defeatedEnemies: readonly EnemyInstance[]): void {
    for (const enemy of defeatedEnemies) {
      this.markEnemyActorDefeated(enemy);
      this.setFlag('achievement.enemyDefeated', { enemyId: enemy.id, method: 'gun' });
      this.setFlag('achievement.gunKill', { targetId: enemy.id });
      const defeatedRaidBandit = enemy.id.startsWith('npc-hostile:raidBandit-');
      if (defeatedRaidBandit) {
        this.noteBanditRaidDefeat(enemy, false);
        const actorId = enemy.actorId ?? actorIdForEnemy(enemy.roomId, enemy.id);
        this.emitWorldEvent({
          type: 'enemy-defeated',
          roomId: enemy.roomId,
          targetActorIds: [actorId],
          severity: 48,
          loudness: 45,
          tags: ['combat', 'shot', 'hostile-kill', 'humanoid', 'bandit', 'raid'],
          summary: `${enemy.name ?? 'A raid bandit'} was shot down.`,
          createdAtRoomNumber: this.getRoomsVisitedCount(),
          data: { enemyId: enemy.id, encounterKind: enemy.encounterKind },
        });
        this.setFlag('ui.questInteraction', {
          message: `${enemy.name ?? 'The raid bandit'} was shot down.`,
        });
        continue;
      }
      if (enemy.encounterKind !== 'npc-hostile') {
        continue;
      }
      const relationshipId = this.getRelationshipIdFromHostileNpc(enemy.id);
      if (relationshipId) {
        this.removeNpcBody(relationshipId);
        const event = this.relationshipController.recordKilledByPlayer(
          relationshipId,
          this.getRoomsVisitedCount(),
          'shot',
        );
        this.markRelationshipActorDead(event.state, 'shot');
        this.setFlag('ui.relationshipEvent', {
          title: event.title,
          message: event.message,
          color: event.color,
        });
      } else {
        this.setFlag('ui.questInteraction', {
          message: `${enemy.name ?? 'The hostile NPC'} was shot down.`,
        });
      }
    }
  }

  private markRelationshipActorDead(
    state: RelationshipState | undefined,
    cause: 'eaten' | 'shot' | 'killed',
  ): void {
    if (!state) {
      return;
    }
    this.changeKarma(-25, `civilian-${cause}`);
    const actorId = state.actorId ?? actorIdForRelationship(state.id);
    const updated = this.actors.registry.update(actorId, (actor) => ({
      ...actor,
      health: { current: 0, max: actor.health?.max ?? 1, state: 'dead' },
      hostility: 'dead',
      mood: {
        ...actor.mood,
        fear: 100,
        stress: 100,
      },
      flags: {
        ...actor.flags,
        relationshipId: state.id,
        relationshipStage: 'dead',
        dead: true,
        eaten: cause === 'eaten' ? true : actor.flags.eaten,
        causeOfDeath:
          cause === 'eaten' ? 'Eaten by you' : cause === 'shot' ? 'Shot by you' : 'Killed by you',
      },
    }));
    if (!updated) {
      this.actors.registry.ensureRelationshipActor({
        actorId,
        relationshipId: state.id,
        displayName: state.displayName,
        species: state.species,
        factionId: state.factionId,
        homeRoomId: state.homeRoomId,
        portraitId: state.portraitId,
        stage: 'dead',
        createdAtRoomNumber: this.getRoomsVisitedCount(),
      });
    }
  }

  emitWorldEvent(input: CreateWorldEventInput): WorldEvent {
    const event = this.actors.emitWorldEvent(input);
    this.recordRumorFromWorldEvent(event);
    const factionEvents = this.factionEvents.createEventsFromWorldEvent(
      event,
      this.actors.registry.getAll(),
    );
    for (const factionEvent of factionEvents) {
      this.recordRumorFromFactionEvent(factionEvent);
    }
    this.propagateWorldEvent(event);
    this.propagateSocialConsequences(event);
    this.applyFactionReportsForEvent(event);
    this.applyKarmaForWorldEvent(event);
    return event;
  }

  getKarmaView(): KarmaView {
    return karmaView(this.getKarmaState());
  }

  getKarmaAfterlifeDestination(): 'heaven' | 'hell' {
    return karmaAfterlifeDestination(this.getKarmaState().value);
  }

  tryEscapeHellEnding(reason?: string | null): boolean {
    if (this.inventory.getItemCount(HELL_ESCAPE_ITEM_ID) <= 0) {
      return false;
    }
    if (!this.inventory.removeItem(HELL_ESCAPE_ITEM_ID, 1)) {
      return false;
    }

    this.reviveAfterExtraLife(reason);
    this.setFlag(HELL_ESCAPE_HEAT_RESISTANCE_FLAG, 1);
    this.setFlag('player.temperatureExposureMs', 0);
    this.setFlag('player.temperatureHotExposureMs', 0);
    this.setFlag('player.temperatureDamageProgressMs', 0);
    this.setFlag('player.temperatureHotDamageProgressMs', 0);
    if (this.getFlag<string>('player.temperatureHazard') === 'hot') {
      this.setFlag('player.temperatureHazard', undefined);
    }
    const destinationRoomId = `0,0,${HELL_ESCAPE_DEPTH}`;
    const room = this.world.getRoom(destinationRoomId);
    const destination = this.findHellEscapePosition(room);
    this.snake.teleportTo(destinationRoomId, destination, { x: 1, y: 0 });
    this.visitedRooms.add(destinationRoomId);
    this.setFlag('caves.active', undefined);
    this.setFlag('layers.active', undefined);
    this.setFlag('traversal.manualResumePending', undefined);
    this.apples.ensureApple(
      destinationRoomId,
      Array.from(this.snake.bodySegments),
      this.snake.score,
    );
    this.setFlag('ui.questInteraction', {
      message: 'GET OUT OF HELL FREE - Life Charges reset to 1. Depth -1000.',
    });
    this.emitWorldEvent({
      type: 'player-revival',
      roomId: destinationRoomId,
      severity: 100,
      loudness: 80,
      tags: ['player', 'revival', 'hell-escape'],
      summary: 'A Get Out of Hell Free card tore the snake out of the afterlife.',
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { depth: HELL_ESCAPE_DEPTH },
    });
    return true;
  }

  private findHellEscapePosition(room: RoomSnapshot): Vector2Like {
    const center = {
      x: Math.floor(this.config.grid.cols / 2),
      y: Math.floor(this.config.grid.rows / 2),
    };
    const candidates: Array<Vector2Like & { distance: number }> = [];
    for (let y = 1; y < this.config.grid.rows - 1; y += 1) {
      for (let x = 1; x < this.config.grid.cols - 1; x += 1) {
        candidates.push({ x, y, distance: Math.abs(x - center.x) + Math.abs(y - center.y) });
      }
    }
    const open = candidates
      .sort((a, b) => a.distance - b.distance || a.y - b.y || a.x - b.x)
      .find(({ x, y }) => {
        const tile = room.layout[y]?.[x];
        return Boolean(tile && tile !== '#' && tile !== '~' && !isBlockingTownTile(tile));
      });
    return open ? { x: open.x, y: open.y } : center;
  }

  setKarmaToMinimum(reason = 'angel-provoked'): void {
    const state = this.getKarmaState();
    this.setKarmaState({ ...state, value: KARMA_MIN, angelProvoked: true });
    this.setFlag('ui.karmaShift', { amount: KARMA_MIN, reason, extreme: 'bad' });
    getDebugBus()?.emit({
      type: 'karma.changed',
      category: 'game',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        source: reason,
        previousValue: state.value,
        newValue: KARMA_MIN,
        delta: KARMA_MIN - state.value,
        extreme: 'bad',
      },
    });
  }

  private getKarmaState(): KarmaState {
    return normalizeKarmaState(this.getFlag('karma.state'));
  }

  private setKarmaState(state: KarmaState): void {
    this.setFlag('karma.state', normalizeKarmaState(state));
  }

  private changeKarma(amount: number, reason: string): void {
    if (!Number.isFinite(amount) || amount === 0) return;
    const state = this.getKarmaState();
    const next = clampKarma(state.value + amount);
    if (next === state.value) return;
    this.setKarmaState({ ...state, value: next });
    getDebugBus()?.emit({
      type: 'karma.changed',
      category: 'game',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        source: reason,
        previousValue: state.value,
        newValue: next,
        delta: next - state.value,
        requestedDelta: amount,
      },
    });
    if (Math.abs(amount) >= 15) {
      this.setFlag('ui.karmaShift', {
        amount,
        reason,
        extreme: amount > 0 ? 'good' : 'bad',
      });
    }
  }

  private applyKarmaForWorldEvent(event: WorldEvent): void {
    const tags = new Set(event.tags);
    if (event.type === 'quest-completed') {
      this.changeKarma(5, 'quest-completed');
      return;
    }
    if (
      event.type === 'actor-talked' ||
      event.type === 'actor-asked-around' ||
      event.type === 'actor-asked-personally'
    ) {
      const actorId = event.sourceActorId ?? event.targetActorIds[0];
      if (!actorId) return;
      this.creditKarmaConversation(actorId);
      return;
    }
    if (event.type === 'pickpocket') {
      this.changeKarma(-5, 'pickpocket');
      return;
    }
    if (event.type === 'town-crime' && tags.has('threat')) {
      this.changeKarma(-4, 'threat');
      return;
    }
    if (event.type === 'relationship-choice') {
      const choice = String(event.data?.choice ?? '');
      if (choice === 'mean') this.changeKarma(-4, 'mean-choice');
      else if (choice === 'fight') this.changeKarma(-6, 'fight-choice');
      else if (['nice', 'help', 'family', 'reassure'].includes(choice)) {
        this.changeKarma(2, 'kind-choice');
      }
      return;
    }
    if (tags.has('gift')) this.changeKarma(2, 'gift');
  }

  private creditKarmaConversation(actorId: string): void {
    const state = this.getKarmaState();
    if (state.talkedActorIds.includes(actorId)) return;
    this.setKarmaState({ ...state, talkedActorIds: [...state.talkedActorIds, actorId] });
    this.changeKarma(1, 'new-conversation');
  }

  getRecentWorldRumors(limit = 8): readonly WorldRumor[] {
    const modern = this.rumors.getRecent(limit).map(rumorToWorldRumor);
    if (modern.length > 0) {
      return modern;
    }
    const rumors = this.getFlag<WorldRumor[]>('world.rumors') ?? [];
    return rumors.slice(-Math.max(0, limit)).reverse();
  }

  getCurrentFactionEvents(limit = 12): readonly FactionCurrentEvent[] {
    return this.factionEvents.getEvents(limit);
  }

  startBanditRaidForCurrentRoom(severity = 48): FactionCurrentEvent {
    const room = this.getCurrentRoom();
    this.ensureActorsFromRoomContent(room);
    this.materializeActorsForRoom(room);
    const event = this.factionEvents.createEvent({
      type: 'raid-active',
      factionIds: ['bandits', 'guards', 'shopkeepers'],
      townId: room.town?.id ?? room.goblinCamp?.id,
      roomId: room.id,
      severity,
      phase: 'active',
      createdAt: this.getRoomsVisitedCount(),
      expiresAt: this.getRoomsVisitedCount() + 10,
      summary: 'Bandits are attacking while everyone argues about whose job prevention was.',
      tags: ['bandit', 'raid', 'active', 'danger'],
    });
    this.recordRumorFromFactionEvent(event);
    this.spawnBanditRaidForEvent(event, room);
    this.setFlag('factions.v2.save', this.factionEvents.save());
    return event;
  }

  isCurrentRoomRaidActive(): boolean {
    return this.factionEvents
      .getEventsForRoom(this.snake.currentRoomId, 8)
      .some((event) => event.type === 'raid-active' && event.phase === 'active');
  }

  getCurrentRoomRaidMessage(): string | null {
    const event = this.factionEvents
      .getEventsForRoom(this.snake.currentRoomId, 8)
      .find((current) => current.type === 'raid-active' && current.phase === 'active');
    if (!event) {
      return null;
    }
    return event.summary;
  }

  escalateGoblinAggressionAgainstGuards(
    goblinActorId: string,
    roomId = this.snake.currentRoomId,
  ): FactionCurrentEvent | null {
    const room = this.world.getRoom(roomId);
    this.ensureActorsFromRoomContent(room);
    this.materializeActorsForRoom(room);
    const goblin = this.actors.getActor(goblinActorId);
    if (!goblin || goblin.factionId !== 'goblin-camps') {
      return null;
    }
    const guards = this.actors
      .getActorsInRoom(roomId)
      .filter((actor) => actor.id !== goblinActorId && isTownGuardRole(actor.role));
    if (guards.length === 0) {
      return null;
    }
    const event = this.factionEvents.createEvent({
      type: 'skirmish',
      factionIds: ['goblin-camps', 'guards'],
      actorIds: [goblinActorId, ...guards.map((guard) => guard.id)],
      townId: room.town?.id,
      roomId,
      severity: 42,
      phase: 'active',
      createdAt: this.getRoomsVisitedCount(),
      summary: 'Goblin aggression broke the tense truce with the guards.',
      tags: ['goblin', 'guard', 'hostile', 'skirmish'],
    });
    this.recordRumorFromFactionEvent(event);
    this.actors.registry.update(goblinActorId, (actor) => ({
      ...actor,
      hostility: actor.hostility === 'dead' ? actor.hostility : 'hostile',
      mood: {
        ...actor.mood,
        anger: Math.min(100, actor.mood.anger + 35),
        stress: Math.min(100, actor.mood.stress + 20),
      },
      flags: {
        ...actor.flags,
        activeFactionEventId: event.id,
      },
    }));
    for (const guard of guards) {
      this.actors.setTargetThreat(
        guard.id,
        {
          targetActorId: goblinActorId,
          source: 'faction',
          reason: 'goblin-aggression',
          startedAtRoomNumber: this.getRoomsVisitedCount(),
        },
        'goblin-aggression',
      );
      this.actors.requestGoal(
        guard.id,
        {
          kind: 'attackActor',
          priority: 42,
          targetActorId: goblinActorId,
          roomId,
          reason: 'goblin-aggression',
        },
        { interrupt: true },
      );
    }
    this.setFlag('factions.v2.save', this.factionEvents.save());
    return event;
  }

  startApproachingBanditRaidForCurrentTown(severity = 56): ApproachingBanditRaidState | null {
    const town = this.getCurrentRoom().town;
    if (!town) {
      return null;
    }
    const existing = this.getFlag<ApproachingBanditRaidState>(this.approachingRaidFlagKey(town.id));
    if (existing && existing.phase !== 'aftermath') {
      this.materializeApproachingRaid(existing);
      return existing;
    }
    const gateRoomId = town.entranceRoomId;
    const routeRoomIds = this.createApproachingRaidRoute(town);
    const strength = severity >= 64 ? 4 : severity >= 48 ? 3 : 2;
    const event = this.factionEvents.createEvent({
      type: 'raid-warning',
      factionIds: ['bandits', 'guards', 'shopkeepers'],
      townId: town.id,
      roomId: routeRoomIds[0],
      severity,
      phase: 'brewing',
      createdAt: this.getRoomsVisitedCount(),
      expiresAt: this.getRoomsVisitedCount() + 12,
      summary: 'Bandits are approaching town from the road outside the wall.',
      tags: ['bandit', 'raid', 'warning', 'approaching', 'outside-town'],
    });
    const state: ApproachingBanditRaidState = {
      id: `town-raid:${town.id}:${this.hashText(event.id)}`,
      eventId: event.id,
      townId: town.id,
      gateRoomId,
      targetRoomId: gateRoomId,
      routeRoomIds,
      currentRouteIndex: 0,
      strength,
      originalStrength: strength,
      warning: false,
      delayedByRooms: 0,
      banditActorIds: Array.from(
        { length: strength },
        (_, index) => `town-raid-bandit:${town.id}:${this.hashText(event.id)}:${index}`,
      ),
      phase: 'approaching',
      casualties: 0,
      damage: 0,
    };
    this.setFlag(this.approachingRaidFlagKey(town.id), state);
    this.recordRumorFromFactionEvent(event);
    this.materializeApproachingRaid(state);
    this.setFlag('factions.v2.save', this.factionEvents.save());
    return state;
  }

  advanceApproachingBanditRaid(raidId: string): ApproachingBanditRaidState | null {
    const current = this.findApproachingBanditRaidById(raidId);
    if (!current) {
      return null;
    }
    if (current.phase === 'inside' || current.phase === 'aftermath') {
      return current;
    }
    const nextIndex = Math.min(current.routeRoomIds.length - 1, current.currentRouteIndex + 1);
    const reachedGate = nextIndex === current.routeRoomIds.length - 1;
    const next: ApproachingBanditRaidState = {
      ...current,
      currentRouteIndex: nextIndex,
      phase: reachedGate ? 'at-gate' : 'approaching',
    };
    this.setFlag(this.approachingRaidFlagKey(next.townId), next);
    this.materializeApproachingRaid(next);
    if (reachedGate) {
      return this.activateApproachingRaidInsideTown(next);
    }
    return next;
  }

  resolvePatrolRaidInterception(
    raidId: string,
    patrolId: string,
  ): PatrolRaidInterceptionResult | null {
    const raid = this.findApproachingBanditRaidById(raidId);
    const patrol = this.findTownPatrolById(patrolId);
    if (!raid || !patrol) {
      return null;
    }
    const livingPatrol = patrol.members.filter((member) => member.health > 0);
    const strengthBefore = raid.strength;
    const losses = Math.min(raid.strength, Math.max(1, Math.ceil(livingPatrol.length / 2)));
    const woundedPatrol = livingPatrol.slice(0, losses);
    const nextPatrol: TownPatrolExcursion = {
      ...patrol,
      retreating: true,
      members: patrol.members.map((member) =>
        woundedPatrol.some((wounded) => wounded.actorId === member.actorId)
          ? { ...member, health: Math.max(1, member.health - 1), roomId: patrol.homeRoomId }
          : member,
      ),
    };
    const nextRaid: ApproachingBanditRaidState = {
      ...raid,
      strength: Math.max(0, raid.strength - losses),
      warning: true,
      delayedByRooms: raid.delayedByRooms + 1,
      casualties: raid.casualties + losses,
    };
    this.setFlag(this.townPatrolFlagKey(nextPatrol.townId), nextPatrol);
    this.setFlag(this.approachingRaidFlagKey(nextRaid.townId), nextRaid);
    this.materializeTownPatrol(nextPatrol);
    this.materializeApproachingRaid(nextRaid);
    this.emitWorldEvent({
      type: 'faction-skirmish-started',
      roomId: raid.routeRoomIds[raid.currentRouteIndex],
      sourceActorId: livingPatrol[0]?.actorId,
      targetActorIds: raid.banditActorIds.slice(0, strengthBefore),
      witnessActorIds: livingPatrol.map((member) => member.actorId),
      severity: 38 + losses * 6,
      loudness: 50,
      tags: ['bandit', 'raid', 'patrol', 'warning'],
      summary: 'A town patrol intercepted approaching raiders outside the wall.',
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { townId: raid.townId, raidId: raid.id },
    });
    return {
      raid: nextRaid,
      patrol: nextPatrol,
      warningCreated: true,
      strengthBefore,
      strengthAfter: nextRaid.strength,
      delayedByRooms: nextRaid.delayedByRooms,
      patrolSurvivors: nextPatrol.members.filter((member) => member.health > 0).length,
    };
  }

  resolveApproachingBanditRaidAftermath(
    raidId: string,
    input: { casualties?: number; damage?: number } = {},
  ): FactionCurrentEvent | null {
    const raid = this.findApproachingBanditRaidById(raidId);
    if (!raid) {
      return null;
    }
    const room = this.world.getRoom(raid.targetRoomId);
    const state = this.getFlag<BanditRaidRuntimeState>(this.banditRaidFlagKey(raid.eventId)) ?? {
      eventId: raid.eventId,
      roomId: raid.targetRoomId,
      banditEnemyIds: [],
      banditsKilled: 0,
      banditsEaten: 0,
      startedAtRoom: this.getRoomsVisitedCount(),
    };
    const defeated = Math.max(input.casualties ?? raid.casualties, state.banditsKilled);
    const aftermath = this.factionEvents.recordRaidAftermath({
      roomId: raid.targetRoomId,
      townId: raid.townId,
      createdAt: this.getRoomsVisitedCount(),
      banditsKilled: defeated,
      banditsEaten: state.banditsEaten,
      playerHelped: defeated > 0,
    });
    const nextState = {
      ...state,
      banditsKilled: defeated,
      aftermathRecorded: true,
    } satisfies BanditRaidRuntimeState;
    const nextRaid: ApproachingBanditRaidState = {
      ...raid,
      phase: 'aftermath',
      strength: 0,
      casualties: defeated,
      damage: Math.max(input.damage ?? raid.damage, raid.damage),
    };
    this.setFlag(this.banditRaidFlagKey(raid.eventId), nextState);
    this.setFlag(this.approachingRaidFlagKey(raid.townId), nextRaid);
    this.resolveBanditRaidDefenders(aftermath, room, nextState);
    this.recordRumorFromFactionEvent(aftermath);
    this.setFlag('factions.v2.save', this.factionEvents.save());
    return aftermath;
  }

  chooseActorAttackAgainstPlayer(actorId: string): ActorAttackDecision | null {
    const actor = this.actors.getActor(actorId);
    if (!actor?.presence || !actor.combat?.armed) {
      return null;
    }
    const room = this.world.getRoom(actor.presence.roomId);
    const head = this.snake.bodySegments[0];
    if (!head) {
      return null;
    }
    const target = this.worldToLocalInRoom(room.id, head);
    const sword = actor.combat.weapons?.find((weapon) => weapon.kind === 'sword');
    const firearm = actor.combat.weapons?.find((weapon) => weapon.kind === 'firearm');
    if (
      sword &&
      this.isActorSwordReady(actor) &&
      this.isTargetInsideActorSwordArc(room, actor, target)
    ) {
      return this.resolveActorSwordAttackAgainstPlayer(actorId);
    }
    if (firearm) {
      this.actors.setActivity(
        actor.id,
        {
          kind: 'combat-ranged',
          source: 'combat',
          startedAtRoomNumber: this.getRoomsVisitedCount(),
        },
        'actor-ranged-attack-choice',
      );
      this.actors.registry.update(actor.id, (current) => ({
        ...current,
        combat: current.combat
          ? {
              ...current.combat,
              activeWeaponId: firearm.id,
            }
          : current.combat,
      }));
      return {
        actorId: actor.id,
        roomId: room.id,
        weaponId: firearm.id,
        selectedWeaponKind: 'firearm',
        activityKind: 'combat-ranged',
        cooldownActive: false,
      };
    }
    return null;
  }

  previewActorSwordAttack(actorId: string, target: Vector2Like): ActorSwordAttackEvent | null {
    return this.createActorSwordAttackEvent(actorId, target, { applyDamage: false });
  }

  resolveActorSwordAttackAgainstPlayer(actorId: string): ActorSwordAttackEvent | null {
    const actor = this.actors.getActor(actorId);
    const head = this.snake.bodySegments[0];
    if (!actor?.presence || !head) {
      return null;
    }
    return this.createActorSwordAttackEvent(
      actorId,
      this.worldToLocalInRoom(actor.presence.roomId, head),
      {
        applyDamage: true,
        playerTarget: true,
      },
    );
  }

  resolveActorSwordAttackAgainstActor(
    actorId: string,
    targetActorId: string,
  ): ActorSwordAttackEvent | null {
    const target = this.actors.getActor(targetActorId);
    if (!target?.presence) {
      return null;
    }
    return this.createActorSwordAttackEvent(actorId, target.presence.position, {
      applyDamage: true,
      targetActorId,
    });
  }

  clearActorCombatState(actorId: string): void {
    this.actors.setTargetThreat(actorId, undefined, 'combat-ended');
    this.actors.setActivity(
      actorId,
      { kind: 'idle', source: 'system', startedAtRoomNumber: this.getRoomsVisitedCount() },
      'combat-ended',
    );
    this.actors.registry.update(actorId, (actor) => ({
      ...actor,
      goal: undefined,
      combat: actor.combat
        ? {
            ...actor.combat,
            activeWeaponId: undefined,
          }
        : actor.combat,
      flags: {
        ...actor.flags,
        actorSwordAttack: undefined,
      },
    }));
    this.actors.resumeGoal(actorId);
  }

  resolveTownPatrolExcursion(townId?: string): TownPatrolExcursion | null {
    const town = this.findTownForPatrol(townId);
    if (!town) {
      return null;
    }
    const key = this.townPatrolFlagKey(town.id);
    const existing = this.getFlag<TownPatrolExcursion>(key);
    if (existing) {
      this.materializeTownPatrol(existing);
      return existing;
    }
    const routeRoomIds = this.createTownPatrolRoute(town);
    const modifiers = this.civic.getPolicyModifiers(this.getTownCivicState(town));
    const memberCount =
      1 + (stableStringHashPositive(`${town.id}:patrol:size`) % 4) + modifiers.guardPresenceBonus;
    const members: TownPatrolMember[] = Array.from({ length: memberCount }, (_, index) => ({
      actorId: `town-patrol:${town.id}:${index}`,
      health: 3,
      roomId: routeRoomIds[0]!,
    }));
    const excursion: TownPatrolExcursion = {
      id: `town-patrol:${town.id}`,
      townId: town.id,
      homeRoomId: town.entranceRoomId,
      routeRoomIds,
      currentRouteIndex: 0,
      members,
      retreating: false,
    };
    this.setFlag(key, excursion);
    this.materializeTownPatrol(excursion);
    return excursion;
  }

  advanceTownPatrolExcursion(excursionId: string): TownPatrolExcursion | null {
    const excursion = this.findTownPatrolById(excursionId);
    if (!excursion) {
      return null;
    }
    const nextIndex = excursion.retreating
      ? Math.max(0, excursion.currentRouteIndex - 1)
      : Math.min(excursion.routeRoomIds.length - 1, excursion.currentRouteIndex + 1);
    const nextRoomId =
      excursion.retreating && nextIndex === 0
        ? excursion.homeRoomId
        : excursion.routeRoomIds[nextIndex]!;
    const next = {
      ...excursion,
      currentRouteIndex: nextIndex,
      members: excursion.members.map((member) => ({ ...member, roomId: nextRoomId })),
    };
    this.setFlag(this.townPatrolFlagKey(excursion.townId), next);
    this.materializeTownPatrol(next);
    return next;
  }

  woundTownPatrolMember(actorId: string, health: number): TownPatrolExcursion | null {
    const excursion = this.findTownPatrolForActor(actorId);
    if (!excursion) {
      return null;
    }
    const next = {
      ...excursion,
      members: excursion.members.map((member) =>
        member.actorId === actorId
          ? { ...member, health: Math.max(0, Math.floor(health)) }
          : member,
      ),
    };
    this.setFlag(this.townPatrolFlagKey(next.townId), next);
    this.materializeTownPatrol(next);
    return next;
  }

  evaluateTownPatrolRetreat(excursionId: string): TownPatrolExcursion | null {
    const excursion = this.findTownPatrolById(excursionId);
    if (!excursion) {
      return null;
    }
    const living = excursion.members.filter((member) => member.health > 0);
    const shouldRetreat =
      living.length <= Math.max(1, Math.floor(excursion.members.length / 2)) ||
      living.some((member) => member.health <= 1);
    const next = shouldRetreat ? { ...excursion, retreating: true } : excursion;
    this.setFlag(this.townPatrolFlagKey(next.townId), next);
    this.materializeTownPatrol(next);
    if (shouldRetreat) {
      for (const member of living) {
        this.actors.requestGoal(member.actorId, {
          kind: 'travelToRoom',
          priority: 26,
          roomId: excursion.homeRoomId,
          reason: 'patrol-retreat',
        });
      }
    }
    return next;
  }

  getPeopleJournalView(limit = 24): ActorJournalEntry[] {
    const knownFacts = this.getFlag<ActorKnownFact[]>('actors.knownFacts') ?? [];
    return this.actors.registry
      .getAll()
      .filter(
        (actor) => actor.kind !== 'animal' && actor.kind !== 'enemy' && actor.hostility !== 'dead',
      )
      .sort((a, b) => {
        const knownA =
          a.knownToPlayer ||
          a.memory.length > 0 ||
          a.relationships.some((link) => link.knownToPlayer) ||
          knownFacts.some((fact) => fact.actorId === a.id);
        const knownB =
          b.knownToPlayer ||
          b.memory.length > 0 ||
          b.relationships.some((link) => link.knownToPlayer) ||
          knownFacts.some((fact) => fact.actorId === b.id);
        if (knownA !== knownB) return knownA ? -1 : 1;
        return (b.focus ?? 0) - (a.focus ?? 0);
      })
      .slice(0, limit)
      .map((actor) => {
        const actorFacts = knownFacts
          .filter((fact) => fact.actorId === actor.id)
          .slice(-4)
          .map((fact) => fact.text);
        return {
          id: actor.id,
          name: actor.displayName,
          role: actor.role,
          faction: actor.factionId ? String(actor.factionId) : undefined,
          roomId: actor.currentRoomId,
          mood: summarizeActorMoodForJournal(actor),
          health: actor.health
            ? `${actor.health.state} ${actor.health.current}/${actor.health.max}`
            : undefined,
          memories: actor.memory.slice(-3).map((memory) => memory.summary),
          socialTies: actor.relationships
            .filter((link) => link.knownToPlayer)
            .slice(0, 3)
            .map((link) => {
              const target = this.actors.getActor(link.actorId);
              return `${link.relationship}: ${target?.displayName ?? link.actorId}`;
            }),
          reveals: actor.soul
            ? [
                actor.soul.revealed.wound ? `Wound: ${actor.soul.wound}` : '',
                actor.soul.revealed.insecurity ? `Insecurity: ${actor.soul.insecurity}` : '',
                actor.soul.revealed.contradiction
                  ? `Contradiction: ${actor.soul.contradiction}`
                  : '',
                actor.soul.revealed.secret ? `Secret: ${actor.soul.secret}` : '',
              ].filter(Boolean)
            : [],
          knownFacts: actorFacts,
        };
      });
  }

  private isHostileHumanoidEnemy(enemy?: EnemyInstance): boolean {
    return (
      enemy?.encounterKind === 'enemy' ||
      enemy?.encounterKind === 'npc-hostile' ||
      enemy?.encounterKind === 'goblin' ||
      enemy?.encounterKind === 'duelist'
    );
  }

  private tickFactionRaidGameplay(): void {
    const room = this.world.getRoom(this.snake.currentRoomId);
    const currentRoomNumber = this.getRoomsVisitedCount();
    this.rumors.tick(currentRoomNumber);
    this.factionEvents.tick(currentRoomNumber);
    for (const event of this.factionEvents.getEventsForRoom(room.id, 8)) {
      if (
        event.type === 'raid-warning' &&
        event.phase === 'brewing' &&
        event.createdAt < currentRoomNumber
      ) {
        const active = this.factionEvents.activateRaidWarning(event.id, currentRoomNumber);
        if (active) {
          this.recordRumorFromFactionEvent(active);
          this.spawnBanditRaidForEvent(active, room);
        }
      } else if (event.type === 'raid-active' && event.phase === 'active') {
        this.spawnBanditRaidForEvent(event, room);
        this.maybeRecordBanditRaidAftermath(event, room);
      }
    }
    this.setFlag('factions.v2.save', this.factionEvents.save());
  }

  private spawnBanditRaidForEvent(event: FactionCurrentEvent, room: RoomSnapshot): void {
    const raidKey = this.banditRaidFlagKey(event.id);
    const existingState = this.getFlag<BanditRaidRuntimeState>(raidKey);
    if (existingState?.banditEnemyIds.length) {
      return;
    }
    const count = event.severity >= 62 ? 4 : event.severity >= 48 ? 3 : 2;
    const spawns = this.findBanditRaidSpawnPositions(room, count);
    if (spawns.length === 0) {
      return;
    }
    const banditEnemyIds: string[] = [];
    spawns.forEach((position, index) => {
      const idSuffix = `raidBandit-${this.hashText(event.id)}-${index}`;
      const actorId = `enemy:${room.id}:${idSuffix}`;
      const enemy = this.enemies.spawnHostileNpc(
        room.id,
        position,
        `Raid Bandit ${index + 1}`,
        1,
        idSuffix,
        1,
        actorId,
      );
      enemy.fireCooldown = Math.min(enemy.fireCooldown, 1 + index);
      enemy.moveCooldown = Math.min(enemy.moveCooldown, 1);
      banditEnemyIds.push(enemy.id);
      this.actors.registry.ensureEnemyActor({
        actorId,
        enemyId: enemy.id,
        roomId: room.id,
        name: enemy.name,
        encounterKind: enemy.encounterKind,
        currentHearts: enemy.currentHearts,
        maxHearts: enemy.maxHearts,
        createdAtRoomNumber: this.getRoomsVisitedCount(),
      });
    });
    this.setFlag(raidKey, {
      eventId: event.id,
      roomId: room.id,
      banditEnemyIds,
      banditsKilled: 0,
      banditsEaten: 0,
      startedAtRoom: this.getRoomsVisitedCount(),
    } satisfies BanditRaidRuntimeState);
    this.activateBanditRaidDefenders(event, room);
    this.setFlag('ui.questInteraction', {
      message: `Bandits are raiding ${room.town?.name ?? room.goblinCamp?.name ?? 'this place'}.`,
    });
    this.emitWorldEvent({
      type: 'bandit-raid-started',
      roomId: room.id,
      targetActorIds: banditEnemyIds,
      severity: event.severity,
      loudness: 55,
      tags: ['bandit', 'raid', 'combat', 'faction'],
      summary: `Bandits started a raid in ${room.town?.name ?? room.goblinCamp?.name ?? 'the room'}.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { townId: room.town?.id ?? room.goblinCamp?.id, factionEventId: event.id },
    });
  }

  private maybeRecordBanditRaidAftermath(event: FactionCurrentEvent, room: RoomSnapshot): void {
    const raidKey = this.banditRaidFlagKey(event.id);
    const state = this.getFlag<BanditRaidRuntimeState>(raidKey);
    if (!state || state.aftermathRecorded) {
      return;
    }
    const activeIds = new Set(this.enemies.getEnemiesInRoom(room.id).map((enemy) => enemy.id));
    if (state.banditEnemyIds.some((id) => activeIds.has(id))) {
      return;
    }
    const aftermath = this.factionEvents.recordRaidAftermath({
      roomId: room.id,
      townId: room.town?.id ?? room.goblinCamp?.id,
      createdAt: this.getRoomsVisitedCount(),
      banditsKilled: state.banditsKilled + state.banditsEaten,
      banditsEaten: state.banditsEaten,
      playerHelped: state.banditsKilled + state.banditsEaten > 0,
    });
    this.resolveBanditRaidDefenders(aftermath, room, state);
    this.recordRumorFromFactionEvent(aftermath);
    this.setFlag(raidKey, { ...state, aftermathRecorded: true } satisfies BanditRaidRuntimeState);
    this.setFlag('ui.questInteraction', {
      message:
        state.banditsEaten > 0
          ? `The raid is over. The bandits learned about emergency medicine.`
          : `The raid is over. Everyone is deciding how grateful to sound.`,
    });
  }

  private noteBanditRaidDefeat(enemy: EnemyInstance, eaten: boolean): void {
    if (!enemy.id.startsWith('npc-hostile:raidBandit-')) {
      return;
    }
    for (const event of this.factionEvents.getEventsForRoom(enemy.roomId, 12)) {
      if (event.type !== 'raid-active') {
        continue;
      }
      const key = this.banditRaidFlagKey(event.id);
      const state = this.getFlag<BanditRaidRuntimeState>(key);
      if (!state?.banditEnemyIds.includes(enemy.id)) {
        continue;
      }
      this.setFlag(key, {
        ...state,
        banditsKilled: state.banditsKilled + (eaten ? 0 : 1),
        banditsEaten: state.banditsEaten + (eaten ? 1 : 0),
      } satisfies BanditRaidRuntimeState);
      return;
    }
  }

  private activateBanditRaidDefenders(event: FactionCurrentEvent, room: RoomSnapshot): void {
    for (const building of room.town?.buildings ?? []) {
      if (
        building.enterable &&
        building.publicAccess !== false &&
        building.kind !== 'residentialHome'
      ) {
        this.setFlag(`town.doorClosure.${building.id}`, 'Closed during the raid');
      }
    }
    for (const actor of this.actors.registry.getByRoom(room.id)) {
      if (actor.kind === 'animal' || actor.kind === 'enemy' || actor.factionId === 'bandits') {
        continue;
      }
      const canDefend =
        isTownGuardRole(actor.role) ||
        isTownShopRole(actor.role) ||
        actor.role === 'goblinMerchant';
      const shopClosed = isTownShopRole(actor.role) || actor.role === 'goblinMerchant';
      this.actors.registry.update(actor.id, (current) => ({
        ...current,
        hostility: canDefend && current.hostility !== 'dead' ? 'suspicious' : current.hostility,
        mood: {
          ...current.mood,
          fear: Math.min(100, current.mood.fear + (canDefend ? 18 : 30)),
          anger: Math.min(100, current.mood.anger + (canDefend ? 24 : 8)),
          stress: Math.min(100, current.mood.stress + 34),
          trust: current.mood.trust,
        },
        memory: [
          ...current.memory.filter(
            (memory) => memory.id !== `memory:raid:defender:${event.id}:${current.id}`,
          ),
          {
            id: `memory:raid:defender:${event.id}:${current.id}`,
            eventId: event.id,
            type: 'bandit-raid-started',
            summary: canDefend
              ? 'They took position during a bandit raid.'
              : 'They hid during a bandit raid.',
            source: 'witnessed' as const,
            intensity: event.severity,
            roomId: room.id,
            targetActorIds: event.actorIds,
            tags: ['bandit', 'raid', canDefend ? 'defender' : 'shelter'],
            createdAtRoomNumber: this.getRoomsVisitedCount(),
          },
        ].slice(current.thickness === 'thick' ? -40 : current.thickness === 'medium' ? -20 : -6),
        flags: {
          ...current.flags,
          activeFactionEventId: event.id,
          raidDefender: canDefend || undefined,
          raidShelter: !canDefend || undefined,
          shopClosedReason: shopClosed ? 'Closed during the raid' : current.flags.shopClosedReason,
        },
      }));
    }
  }

  private resolveBanditRaidDefenders(
    aftermath: FactionCurrentEvent,
    room: RoomSnapshot,
    state: BanditRaidRuntimeState,
  ): void {
    for (const building of room.town?.buildings ?? []) {
      this.setFlag(`town.doorClosure.${building.id}`, undefined);
    }
    for (const actor of this.actors.registry.getByRoom(room.id)) {
      if (actor.flags.activeFactionEventId !== state.eventId) {
        continue;
      }
      this.actors.registry.update(actor.id, (current) => ({
        ...current,
        hostility:
          current.hostility === 'suspicious' && current.flags.raidDefender
            ? 'neutral'
            : current.hostility,
        mood: {
          ...current.mood,
          fear: Math.max(0, current.mood.fear - 8),
          anger: Math.max(0, current.mood.anger - 4),
          stress: Math.max(0, current.mood.stress - 10),
          trust: Math.min(
            100,
            current.mood.trust + (state.banditsKilled + state.banditsEaten > 0 ? 8 : 0),
          ),
        },
        memory: [
          ...current.memory.filter(
            (memory) => memory.id !== `memory:raid:aftermath:${aftermath.id}:${current.id}`,
          ),
          {
            id: `memory:raid:aftermath:${aftermath.id}:${current.id}`,
            eventId: aftermath.id,
            type: 'bandit-raid-ended',
            summary:
              state.banditsEaten > 0
                ? 'The raid ended after the snake ate some of the attackers.'
                : 'The raid ended and the town started counting damage.',
            source: 'witnessed' as const,
            intensity: aftermath.severity,
            roomId: room.id,
            tags: ['bandit', 'raid', 'aftermath'],
            createdAtRoomNumber: this.getRoomsVisitedCount(),
          },
        ].slice(current.thickness === 'thick' ? -40 : current.thickness === 'medium' ? -20 : -6),
        flags: {
          ...current.flags,
          activeFactionEventId: undefined,
          raidDefender: undefined,
          raidShelter: undefined,
          shopClosedReason: undefined,
        },
      }));
    }
  }

  private findBanditRaidSpawnPositions(room: RoomSnapshot, count: number): Vector2Like[] {
    const [roomX, roomY] = room.id.split(',').map(Number);
    const head = this.snake.bodySegments[0];
    const headLocal = head
      ? {
          x: head.x - roomX * this.config.grid.cols,
          y: head.y - roomY * this.config.grid.rows,
        }
      : { x: Math.floor(this.config.grid.cols / 2), y: Math.floor(this.config.grid.rows / 2) };
    const occupied = new Set<string>();
    for (const body of this.getNpcBodiesInRoom(room.id)) {
      occupied.add(`${body.position.x},${body.position.y}`);
    }
    for (const enemy of this.enemies.getEnemiesInRoom(room.id)) {
      occupied.add(`${enemy.position.x},${enemy.position.y}`);
    }
    const candidates: Array<Vector2Like & { distance: number; order: string }> = [];
    for (let y = 0; y < this.config.grid.rows; y += 1) {
      for (let x = 0; x < this.config.grid.cols; x += 1) {
        if (!this.isBanditRaidSpawnTile(room.layout[y]?.[x])) continue;
        if (occupied.has(`${x},${y}`)) continue;
        if (room.questGiver && room.questGiver.x === x && room.questGiver.y === y) continue;
        const distance = Math.abs(x - headLocal.x) + Math.abs(y - headLocal.y);
        if (distance < 5) continue;
        candidates.push({ x, y, distance, order: this.hashText(`${room.id}:${x}:${y}`) });
      }
    }
    return candidates
      .sort((a, b) => b.distance - a.distance || a.order.localeCompare(b.order))
      .slice(0, count)
      .map(({ x, y }) => ({ x, y }));
  }

  private isBanditRaidSpawnTile(tile: string | undefined): boolean {
    return Boolean(tile && tile !== '#' && tile !== '~' && !isBlockingTownTile(tile));
  }

  private banditRaidFlagKey(eventId: string): string {
    return `factions.raid.${this.hashText(eventId)}`;
  }

  private findTownForPatrol(townId?: string): TownStructure | null {
    const current = this.getCurrentRoom().town;
    if (current && (!townId || current.id === townId)) {
      return current;
    }
    return null;
  }

  private createTownPatrolRoute(town: TownStructure): string[] {
    const coords = town.physicalRoomIds.map((roomId) => this.parseRoomCoordinates(roomId));
    const xs = coords.map(([x]) => x);
    const ys = coords.map(([, y]) => y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);
    const centerY = Math.floor((minY + maxY) / 2);
    const z = coords[0]?.[2] ?? 0;
    const eastBand = [`${maxX + 2},${centerY},${z}`, `${maxX + 3},${centerY},${z}`];
    return eastBand.every((roomId) => !town.districtByRoomId[roomId])
      ? eastBand
      : [`${minX - 2},${centerY},${z}`, `${minX - 3},${centerY},${z}`];
  }

  private materializeTownPatrol(excursion: TownPatrolExcursion): void {
    for (const [index, member] of excursion.members.entries()) {
      if (member.health <= 0) {
        continue;
      }
      const room = this.world.getRoom(member.roomId);
      const position = this.findTownPatrolPosition(room, index);
      this.actors.registry.ensureTownResidentActor({
        actorId: member.actorId,
        residentId: member.actorId,
        name: `Patrol Guard ${index + 1}`,
        role: 'guard',
        factionId: 'guards',
        townId: excursion.townId,
        currentRoomId: member.roomId,
        homeRoomId: excursion.homeRoomId,
        workRoomId: member.roomId,
        postPosition: position,
        createdAtRoomNumber: this.getRoomsVisitedCount(),
      });
      this.actors.registry.update(member.actorId, (actor) => ({
        ...actor,
        health: {
          current: member.health,
          max: 3,
          state: member.health < 3 ? 'wounded' : 'healthy',
        },
        flags: {
          ...actor.flags,
          patrolExcursionId: excursion.id,
        },
      }));
      this.actors.setPresence(
        member.actorId,
        {
          roomId: member.roomId,
          position,
          anchor: position,
          materialized: true,
        },
        'town-patrol-materialize',
      );
    }
  }

  private findTownPatrolPosition(room: RoomSnapshot, index: number): Vector2Like {
    const cols = room.layout[0]?.length ?? this.config.grid.cols;
    const rows = room.layout.length;
    for (let radius = 0; radius < Math.max(cols, rows); radius += 1) {
      const y = Math.min(rows - 2, 4 + index + radius);
      for (let x = 4; x < cols - 4; x += 1) {
        const tile = room.layout[y]?.[x];
        if (tile && tile !== '~' && !this.isSolidTile(tile) && !isBlockingTownTile(tile)) {
          return { x, y };
        }
      }
    }
    return { x: 5 + index, y: 5 };
  }

  private findTownPatrolById(excursionId: string): TownPatrolExcursion | null {
    for (const [key, value] of Object.entries(this.snake.flags)) {
      if (!key.startsWith('town.runtime.patrol.')) {
        continue;
      }
      const excursion = value as TownPatrolExcursion;
      if (excursion?.id === excursionId) {
        return excursion;
      }
    }
    return null;
  }

  private findTownPatrolForActor(actorId: string): TownPatrolExcursion | null {
    for (const [key, value] of Object.entries(this.snake.flags)) {
      if (!key.startsWith('town.runtime.patrol.')) {
        continue;
      }
      const excursion = value as TownPatrolExcursion;
      if (excursion?.members?.some((member) => member.actorId === actorId)) {
        return excursion;
      }
    }
    return null;
  }

  private townPatrolFlagKey(townId: string): string {
    return `town.runtime.patrol.${townId}`;
  }

  private createApproachingRaidRoute(town: TownStructure): string[] {
    const patrolRoute = this.createTownPatrolRoute(town);
    return [...patrolRoute].reverse().concat(town.entranceRoomId);
  }

  private materializeApproachingRaid(raid: ApproachingBanditRaidState): void {
    if (raid.phase === 'aftermath') {
      return;
    }
    const roomId =
      raid.phase === 'inside' ? raid.targetRoomId : raid.routeRoomIds[raid.currentRouteIndex]!;
    const room = this.world.getRoom(roomId);
    const livingBanditIds = raid.banditActorIds.slice(0, raid.strength);
    for (const [index, actorId] of livingBanditIds.entries()) {
      const position = this.findTownPatrolPosition(room, index + 3);
      this.actors.registry.ensureEnemyActor({
        actorId,
        enemyId: actorId,
        roomId,
        name: `Approaching Raider ${index + 1}`,
        encounterKind: 'bandit',
        currentHearts: 1,
        maxHearts: 1,
        createdAtRoomNumber: this.getRoomsVisitedCount(),
      });
      this.actors.registry.update(actorId, (actor) => ({
        ...actor,
        currentRoomId: roomId,
        flags: {
          ...actor.flags,
          approachingRaidId: raid.id,
        },
      }));
      this.actors.setPresence(
        actorId,
        {
          roomId,
          position,
          anchor: position,
          materialized: true,
        },
        'approaching-raid-materialize',
      );
      this.actors.requestGoal(
        actorId,
        raid.phase === 'inside'
          ? {
              kind: 'attackActor',
              priority: 40,
              roomId,
              reason: 'town-raid',
            }
          : {
              kind: 'travelToRoom',
              priority: 34,
              roomId: raid.phase === 'at-gate' ? raid.targetRoomId : raid.gateRoomId,
              reason: 'approaching-raid',
            },
        { replaceLowerPriority: true },
      );
    }
  }

  private activateApproachingRaidInsideTown(
    raid: ApproachingBanditRaidState,
  ): ApproachingBanditRaidState {
    const room = this.world.getRoom(raid.targetRoomId);
    this.ensureActorsFromRoomContent(room);
    this.materializeActorsForRoom(room);
    const active = this.factionEvents.createEvent({
      type: 'raid-active',
      factionIds: ['bandits', 'guards', 'shopkeepers'],
      actorIds: raid.banditActorIds.slice(0, raid.strength),
      townId: raid.townId,
      roomId: raid.targetRoomId,
      severity: Math.max(35, 36 + raid.strength * 8),
      phase: 'active',
      createdAt: this.getRoomsVisitedCount(),
      expiresAt: this.getRoomsVisitedCount() + 10 + raid.delayedByRooms,
      summary: 'Raiders came through the gate and the town emergency snapped into place.',
      tags: ['bandit', 'raid', 'active', 'danger', 'gate-entry'],
      flags: {
        sourceApproachId: raid.id,
        delayedByRooms: raid.delayedByRooms,
        warning: raid.warning,
      },
    });
    const inside: ApproachingBanditRaidState = {
      ...raid,
      eventId: active.id,
      phase: 'inside',
      currentRouteIndex: raid.routeRoomIds.length - 1,
      targetRoomId: room.id,
    };
    this.setFlag(this.approachingRaidFlagKey(inside.townId), inside);
    this.recordRumorFromFactionEvent(active);
    this.spawnBanditRaidForEvent(active, room);
    this.materializeApproachingRaid(inside);
    this.setFlag('factions.v2.save', this.factionEvents.save());
    return inside;
  }

  private findApproachingBanditRaidById(raidId: string): ApproachingBanditRaidState | null {
    for (const [key, value] of Object.entries(this.snake.flags)) {
      if (!key.startsWith('town.runtime.raid.')) {
        continue;
      }
      const raid = value as ApproachingBanditRaidState;
      if (raid?.id === raidId) {
        return raid;
      }
    }
    return null;
  }

  private approachingRaidFlagKey(townId: string): string {
    return `town.runtime.raid.${townId}`;
  }

  private recordRumorFromWorldEvent(event: WorldEvent): void {
    const room = event.roomId ? this.world.getRoom(event.roomId) : undefined;
    const modernRumor = this.rumors.createFromWorldEvent(
      event,
      room?.town?.id ?? room?.goblinCamp?.id,
    );
    if (!modernRumor) {
      return;
    }
    this.syncRumorFlags();
    this.seedTownRumorFromModernRumor(event, modernRumor);
  }

  private recordRumorFromFactionEvent(event: FactionCurrentEvent): void {
    const rumor = this.rumors.createFromFactionEvent(event, event.createdAt);
    this.syncRumorFlags();
    this.setFlag('factions.v2.save', this.factionEvents.save());
    this.seedTownRumorFromModernRumor(
      {
        id: event.id,
        type: 'faction-skirmish-started',
        roomId: event.roomId,
        sourceActorId: event.actorIds[0],
        targetActorIds: event.actorIds,
        witnessActorIds: event.actorIds,
        severity: event.severity,
        loudness: event.severity,
        tags: event.tags,
        summary: event.summary,
        createdAtRoomNumber: event.createdAt,
        createdAtMs: Date.now(),
        data: { townId: event.townId },
      },
      rumor,
    );
  }

  private syncRumorFlags(): void {
    this.setFlag('rumors.save', this.rumors.save());
    this.setFlag('world.rumors', this.rumors.getAll().map(rumorToWorldRumor).slice(-100));
  }

  private rememberActorRumor(actorId: string, memory: ActorMemory): void {
    this.actors.registry.update(actorId, (actor) => ({
      ...actor,
      memory: [...actor.memory.filter((item) => item.id !== memory.id), memory].slice(
        actor.thickness === 'thick' ? -40 : actor.thickness === 'medium' ? -20 : -6,
      ),
    }));
  }

  private propagateWorldEvent(event: WorldEvent): void {
    if (!event.roomId || event.loudness < 35) {
      return;
    }
    const nearbyRoomIds = this.getNeighborRoomIds(event.roomId);
    for (const actor of this.actors.registry.getAll()) {
      if (
        !actor.currentRoomId ||
        actor.currentRoomId === event.roomId ||
        !nearbyRoomIds.includes(actor.currentRoomId) ||
        event.targetActorIds.includes(actor.id) ||
        actor.id === event.sourceActorId
      ) {
        continue;
      }
      this.rememberActorRumor(actor.id, {
        id: `memory:heard:${event.id}:${actor.id}`,
        eventId: event.id,
        type: event.type,
        summary: `Heard nearby: ${event.summary}`,
        source: 'heard',
        intensity: Math.max(1, Math.round(event.severity * 0.6)),
        roomId: event.roomId,
        targetActorIds: event.targetActorIds,
        tags: [...event.tags, 'heard'],
        createdAtRoomNumber: event.createdAtRoomNumber,
      });
    }
  }

  private applyFactionReportsForEvent(event: WorldEvent): void {
    if (event.tags.includes('goblin') && event.tags.includes('eaten')) {
      this.adjustFactionAlignment('goblin-camps', -8);
    }
    if (event.type === 'town-crime' && event.tags.includes('witnessed')) {
      this.adjustFactionAlignment('hearthbound-remnant', -2);
    }
    if (event.type === 'humanoid-eaten' && event.tags.includes('humanoid')) {
      this.adjustFactionAlignment('hearthbound-remnant', -4);
    }
    if (event.tags.includes('marriage')) {
      this.adjustFactionAlignment('hearthbound-remnant', 1);
    }
  }

  private propagateSocialConsequences(event: WorldEvent): void {
    if (event.severity < 45 || event.targetActorIds.length === 0) {
      return;
    }
    const targets = new Set(event.targetActorIds);
    for (const actor of this.actors.registry.getAll()) {
      const affectedLink = actor.relationships.find((link) => targets.has(link.actorId));
      if (!affectedLink || event.witnessActorIds.includes(actor.id) || targets.has(actor.id)) {
        continue;
      }
      const target = this.actors.getActor(affectedLink.actorId);
      this.actors.registry.update(actor.id, (current) => ({
        ...current,
        hostility:
          event.type === 'humanoid-eaten' && affectedLink.relationship !== 'rival'
            ? 'suspicious'
            : current.hostility,
        mood: {
          ...current.mood,
          grief: Math.min(100, current.mood.grief + socialGriefFor(affectedLink.relationship)),
          anger: Math.min(100, current.mood.anger + socialAngerFor(affectedLink.relationship)),
          stress: Math.min(100, current.mood.stress + 12),
        },
        memory: [
          ...current.memory.filter(
            (memory) => memory.id !== `memory:social:${event.id}:${current.id}`,
          ),
          {
            id: `memory:social:${event.id}:${current.id}`,
            eventId: event.id,
            type: event.type,
            summary: `${target?.displayName ?? 'Someone connected to them'} was involved: ${event.summary}`,
            source: 'heard' as const,
            intensity: event.severity,
            roomId: event.roomId,
            targetActorIds: event.targetActorIds,
            tags: [...event.tags, 'socialLink', affectedLink.relationship],
            createdAtRoomNumber: event.createdAtRoomNumber,
          },
        ].slice(current.thickness === 'thick' ? -40 : current.thickness === 'medium' ? -20 : -6),
      }));
    }
  }

  private seedTownRumorFromModernRumor(event: WorldEvent, rumor: Rumor): void {
    if (!event.roomId || !rumor.townId) {
      return;
    }
    const room = this.world.getRoom(event.roomId);
    if (!room.town || room.town.id !== rumor.townId) {
      return;
    }
    const exists = room.town.rumors.some((entry) => entry.id === rumor.id);
    if (exists) {
      return;
    }
    const nextTown = cloneTown({
      ...room.town,
      rumors: [
        ...room.town.rumors,
        {
          id: rumor.id,
          townId: room.town.id,
          kind: townRumorKindForModernRumor(rumor),
          summary: rumor.summary,
          roomsRemaining: rumor.expiresAt
            ? Math.max(3, rumor.expiresAt - this.getRoomsVisitedCount())
            : 12,
          severity: rumor.severity,
          relatedRelationshipId:
            typeof event.data?.relationshipId === 'string' ? event.data.relationshipId : undefined,
          relatedNpcId: rumor.subjectActorId ?? event.targetActorIds[0],
        },
      ].slice(-12),
    });
    room.town = nextTown;
    this.saveTownRuntimeState(nextTown);
    this.world.updateTown(nextTown);
  }

  private getNeighborRoomIds(roomId: string): string[] {
    const [x, y, z = 0] = roomId.split(',').map(Number);
    return [`${x + 1},${y},${z}`, `${x - 1},${y},${z}`, `${x},${y + 1},${z}`, `${x},${y - 1},${z}`];
  }

  private worldToLocalInRoom(roomId: string, position: Vector2Like): Vector2Like {
    const [roomX = 0, roomY = 0] = this.parseRoomCoordinates(roomId);
    return {
      x: position.x - roomX * this.config.grid.cols,
      y: position.y - roomY * this.config.grid.rows,
    };
  }

  private ensureActorsFromRoomContent(room: RoomSnapshot, includeRelationships = false): void {
    const roomNumber = this.getRoomsVisitedCount();
    const mutationsBefore = this.actors.registry.getMutationCount();
    this.actors.ensureActorsFromRoomContent({
      room,
      animals: this.animals.getAnimalsInRoom(room.id),
      enemies: this.enemies.getEnemiesInRoom(room.id),
      atmosphere: this.getAtmosphereForRoom(room),
      relationships: includeRelationships
        ? this.relationshipController
            .getAllStates()
            .filter((relationship) => relationship.homeRoomId === room.id)
        : undefined,
      roomNumber,
    });
    if (this.actors.registry.getMutationCount() !== mutationsBefore) {
      this.actorMaterializationDirtyRooms.add(room.id);
    }
  }

  private materializeActorsForRoom(room: RoomSnapshot): number {
    this.actorMaterializationDirtyRooms.delete(room.id);
    const materializedBefore = this.actors
      .getActorsInRoom(room.id)
      .filter((actor) => actor.presence?.materialized).length;
    const candidates = this.collectRoomNpcBodyCandidates(room);
    const candidatesByActorId = new Map(
      candidates.flatMap((candidate) =>
        candidate.profile.actorId ? [[candidate.profile.actorId, candidate] as const] : [],
      ),
    );
    const activeIds = new Set<string>();
    for (const candidate of candidates) {
      const actor = candidate.profile.actorId
        ? this.actors.getActor(candidate.profile.actorId)
        : undefined;
      if (!actor?.presence || actor.presence.roomId === room.id) {
        const body = this.ensureNpcBody(
          candidate.profile,
          candidate.position,
          candidate.stationary,
          room.id,
        );
        activeIds.add(body.relationshipId);
        if (actor) {
          this.recordActorMaterializedWorkPosition(actor, room.id, body.position);
        }
      }
    }
    for (const actor of this.actors.getActorsInRoom(room.id)) {
      if (!this.shouldMaterializeActorInRoom(actor, room.id)) {
        continue;
      }
      const candidate = candidatesByActorId.get(actor.id);
      const profile = candidate?.profile ?? this.createActorBodyProfile(actor, room.id);
      const stationary = candidate?.stationary ?? actor.presence?.stationary ?? false;
      const fallbackPosition = actor.presence?.position ??
        actor.goal?.targetPosition ?? { x: 3, y: 3 };
      const body = this.ensureNpcBody(
        profile,
        candidate?.position ?? this.resolveActorMaterializationPosition(room, fallbackPosition),
        stationary,
        room.id,
      );
      activeIds.add(body.relationshipId);
      this.recordActorMaterializedWorkPosition(actor, room.id, body.position);
    }
    for (const body of this.getNpcBodiesInRoom(room.id)) {
      if (!activeIds.has(body.relationshipId)) {
        this.removeNpcBody(body.relationshipId);
      }
    }
    this.syncHostileNpcBodiesFromEnemies(room.id);
    const materializedAfter = this.actors
      .getActorsInRoom(room.id)
      .filter((actor) => actor.presence?.materialized).length;
    return Math.max(0, materializedAfter - materializedBefore);
  }

  private recordActorMaterializedWorkPosition(
    actor: Actor,
    roomId: string,
    position: Vector2Like,
  ): void {
    if (!isTownShopRole(actor.role) || !roomId.startsWith('layer:townInterior:')) {
      return;
    }
    const schedule = actor.schedule;
    if (!schedule) {
      return;
    }
    const current = schedule.workPosition;
    if (current?.x === position.x && current.y === position.y) {
      return;
    }
    this.actors.registry.update(actor.id, (entry) => ({
      ...entry,
      workRoomId: roomId,
      schedule: entry.schedule
        ? {
            ...entry.schedule,
            workRoomId: roomId,
            workPosition: { ...position },
          }
        : entry.schedule,
      scheduleGoal:
        entry.scheduleGoal?.kind === 'work' && entry.scheduleGoal.roomId === roomId
          ? { ...entry.scheduleGoal, targetPosition: { ...position } }
          : entry.scheduleGoal,
      goal:
        entry.goal?.kind === 'work' && entry.goal.roomId === roomId
          ? { ...entry.goal, targetPosition: { ...position } }
          : entry.goal,
    }));
  }

  private materializeDirtyActorsForRoom(room: RoomSnapshot): number {
    return this.actorMaterializationDirtyRooms.has(room.id)
      ? this.materializeActorsForRoom(room)
      : 0;
  }

  private collectRoomNpcBodyCandidates(room: RoomSnapshot): RoomNpcBodyCandidate[] {
    const candidates: RoomNpcBodyCandidate[] = [];
    const addCandidate = (candidate: RoomNpcBodyCandidate): void => {
      const state = this.relationshipController.getState(candidate.profile.id);
      if (state?.stage === 'dead' || state?.flags.dead || state?.flags.eatenByPlayer) {
        return;
      }
      const actor = candidate.profile.actorId
        ? this.actors.registry.get(candidate.profile.actorId)
        : undefined;
      if (
        actor?.hostility === 'dead' ||
        actor?.health?.state === 'dead' ||
        actor?.flags.dead ||
        actor?.flags.eaten
      ) {
        return;
      }
      if (
        actor?.currentRoomId &&
        actor.currentRoomId !== room.id &&
        actor.goal?.roomId !== room.id
      ) {
        return;
      }
      const actorPosition =
        actor?.presence?.roomId === room.id ? actor.presence.position : candidate.position;
      const actorTraveling = actor ? this.isActorTravelingFromAuthoredPost(actor, room.id) : false;
      candidates.push({
        ...candidate,
        position: { ...actorPosition },
        stationary: actorTraveling ? false : candidate.stationary,
      });
    };
    if (room.village) {
      for (const resident of room.village.residents) {
        addCandidate({
          profile: {
            id: `resident:${room.id}:${resident.id}`,
            actorId: actorIdForTownResident(`village:${room.id}`, resident.id, 'resident'),
            displayName: resident.name,
            species: 'human',
            portraitId: resident.portraitId,
            homeRoomId: room.id,
            factionId: 'hearthbound-remnant',
          },
          position: { x: resident.x, y: resident.y },
          stationary: false,
        });
      }
      addCandidate({
        profile: {
          id: `resident:${room.id}:${room.village.shopkeeper.id}`,
          actorId: actorIdForTownResident(
            `village:${room.id}`,
            room.village.shopkeeper.id,
            'shopkeeper',
          ),
          displayName: room.village.shopkeeper.name,
          species: 'human',
          portraitId: room.village.shopkeeper.portraitId,
          homeRoomId: room.id,
          factionId: 'hearthbound-remnant',
        },
        position: { x: room.village.shopkeeper.x, y: room.village.shopkeeper.y },
        stationary: true,
      });
    }
    if (room.questGiver) {
      addCandidate({
        profile: {
          id: `quest:${room.id}:${room.questGiver.id}`,
          actorId: actorIdForTownResident(`quest:${room.id}`, room.questGiver.id, 'questGiver'),
          displayName: room.questGiver.name,
          species: 'human',
          portraitId: room.questGiver.portraitId,
          homeRoomId: room.id,
          factionId: 'hearthbound-remnant',
        },
        position: { x: room.questGiver.x, y: room.questGiver.y },
        stationary: true,
      });
    }
    if (room.garage) {
      addCandidate({
        profile: {
          id: this.getGarageMechanicRelationshipId(room.id, room.garage.mechanic.id),
          actorId: actorIdForTownResident(
            `garage:${room.id}`,
            room.garage.mechanic.id,
            'shopkeeper',
          ),
          displayName: `${room.garage.mechanic.name} the Mechanic`,
          species: 'human',
          homeRoomId: room.id,
          factionId: 'hearthbound-remnant',
        },
        position: { x: room.garage.mechanic.x, y: room.garage.mechanic.y },
        stationary: true,
      });
    }
    if (room.town) {
      for (const resident of townResidentsForRoom(room.town, room.id)) {
        const relationshipId = this.getTownResidentRelationshipId(room.town.id, resident.id);
        addCandidate({
          profile: {
            id: relationshipId,
            actorId:
              resident.actorId ?? actorIdForTownResident(room.town.id, resident.id, resident.role),
            displayName: resident.name,
            species: 'human',
            portraitId: resident.portraitId,
            homeRoomId: room.id,
            factionId: resident.factionId as FactionId,
          },
          position: { x: resident.x, y: resident.y },
          stationary: isStationaryTownRole(resident.role),
        });
      }
    }
    if (room.goblinCamp) {
      addCandidate({
        profile: {
          id: `resident:${room.id}:${room.goblinCamp.shopkeeper.id}`,
          actorId: actorIdForTownResident(
            room.goblinCamp.id,
            room.goblinCamp.shopkeeper.id,
            'shopkeeper',
          ),
          displayName: room.goblinCamp.shopkeeper.name,
          species: 'goblin',
          portraitId: room.goblinCamp.shopkeeper.portraitId ?? 'goblin-neutral',
          homeRoomId: room.id,
          factionId: 'goblin-camps',
        },
        position: { x: room.goblinCamp.shopkeeper.x, y: room.goblinCamp.shopkeeper.y },
        stationary: true,
      });
      for (const guard of room.goblinCamp.guards) {
        addCandidate({
          profile: {
            id: `resident:${room.id}:${guard.id}`,
            actorId: actorIdForTownResident(room.goblinCamp.id, guard.id, 'guard'),
            displayName: guard.name,
            species: 'goblin',
            portraitId: guard.portraitId ?? 'goblin-neutral',
            homeRoomId: room.id,
            factionId: 'goblin-camps',
          },
          position: { x: guard.x, y: guard.y },
          stationary: true,
        });
      }
    }
    const encounter = this.getFlag<
      WandererEncounter & {
        roomId: string;
        x: number;
        y: number;
        statsNote: string;
        actorId?: string;
        relationshipId?: string;
      }
    >('npc.randomEncounter');
    if (encounter?.roomId === room.id) {
      const actorId =
        encounter.actorId ??
        (encounter.relationshipId
          ? actorIdForRelationship(encounter.relationshipId)
          : actorIdForWanderer(encounter.id));
      addCandidate({
        profile: {
          id: encounter.relationshipId ?? `wanderer:${encounter.id}`,
          actorId,
          displayName: encounter.name,
          species: 'human',
          portraitId: encounter.portraitId,
          homeRoomId: room.id,
          factionId: 'hearthbound-remnant',
        },
        position: { x: encounter.x, y: encounter.y },
        stationary: false,
      });
    }
    for (const actor of this.actors.getActorsInRoom(room.id)) {
      if (
        actor.flags.source !== 'road-driver' ||
        !this.shouldMaterializeActorInRoom(actor, room.id) ||
        !actor.presence
      ) {
        continue;
      }
      addCandidate({
        profile: this.createActorBodyProfile(actor, room.id),
        position: actor.presence.position,
        stationary: false,
      });
    }
    return candidates;
  }

  private isActorTravelingFromAuthoredPost(actor: Actor, roomId: string): boolean {
    const goal = actor.goal;
    if (!goal?.roomId) {
      return false;
    }
    if (goal.roomId !== roomId) {
      return true;
    }
    if (!goal.targetPosition || actor.presence?.roomId !== roomId) {
      return false;
    }
    return (
      actor.presence.position.x !== goal.targetPosition.x ||
      actor.presence.position.y !== goal.targetPosition.y
    );
  }

  private shouldMaterializeActorInRoom(actor: Actor, roomId: string): boolean {
    return Boolean(
      (actor.presence?.roomId === roomId || (!actor.presence && actor.currentRoomId === roomId)) &&
      (actor.species === 'human' || actor.species === 'goblin' || actor.species === 'moleman') &&
      actor.health?.state !== 'dead' &&
      actor.hostility !== 'dead' &&
      actor.flags.dead !== true &&
      actor.flags.eaten !== true &&
      actor.flags.questCrystalBound !== true &&
      actor.flags.roadDriverState !== 'driving',
    );
  }

  private createActorBodyProfile(actor: Actor, roomId: string): RelationshipCandidateProfile {
    const relationshipId =
      typeof actor.flags.relationshipId === 'string' ? actor.flags.relationshipId : actor.id;
    return {
      id: relationshipId,
      actorId: actor.id,
      displayName: actor.displayName,
      species:
        actor.species === 'goblin' || actor.species === 'angel' || actor.species === 'moleman'
          ? actor.species
          : actor.species === 'goblinAngel'
            ? 'goblin-angel'
            : 'human',
      portraitId: actor.portraitId,
      personality:
        actor.species === 'moleman' && relationshipId.startsWith('moleman:')
          ? 'deadpan'
          : undefined,
      homeRoomId: roomId,
      factionId: actor.factionId as FactionId | undefined,
    };
  }

  getPresentRelationshipProfilesForRoom(
    roomId = this.snake.currentRoomId,
  ): PresentRelationshipProfile[] {
    return this.actors
      .getActorsInRoom(roomId)
      .filter(
        (actor) =>
          this.shouldMaterializeActorInRoom(actor, roomId) &&
          actor.presence?.roomId === roomId &&
          actor.presence.materialized,
      )
      .map((actor) => {
        const profile = this.createActorBodyProfile(actor, roomId);
        const position = actor.presence?.position ?? { x: 3, y: 3 };
        return {
          ...profile,
          actorId: actor.id,
          x: position.x,
          y: position.y,
          stationary: actor.presence?.stationary ?? false,
        };
      });
  }

  private ensureNpcBody(
    profile: RelationshipCandidateProfile,
    anchor: Vector2Like,
    stationary: boolean,
    roomId?: string,
  ): NpcBodyState {
    const actor = profile.actorId ? this.actors.getActor(profile.actorId) : undefined;
    const bodyRoomId =
      roomId ?? actor?.presence?.roomId ?? profile.homeRoomId ?? this.snake.currentRoomId;
    const actorPresence = actor?.presence?.roomId === bodyRoomId ? actor.presence : undefined;
    const existing = this.npcBodies.get(profile.id);
    if (existing) {
      existing.actorId = profile.actorId ?? existing.actorId;
      existing.roomId = bodyRoomId;
      existing.position = actorPresence ? { ...actorPresence.position } : existing.position;
      existing.anchor = actorPresence?.anchor ? { ...actorPresence.anchor } : { ...anchor };
      existing.stationary = actorPresence?.stationary ?? stationary;
      existing.wanderRadius =
        actorPresence?.wanderRadius ??
        (existing.stationary ? 0 : Math.max(1, existing.wanderRadius));
      if (actorPresence && !actorPresence.materialized && profile.actorId) {
        this.actors.setPresence(
          profile.actorId,
          { ...actorPresence, materialized: true },
          'npc-body-materialized',
        );
      } else if (profile.actorId && actor && !actor.presence) {
        this.actors.setPresence(
          profile.actorId,
          createActorPresence({
            roomId: existing.roomId,
            position: existing.position,
            anchor: existing.anchor,
            wanderRadius: existing.wanderRadius,
            stationary: existing.stationary,
          }),
          'npc-body-rematerialized',
        );
      }
      this.storeNpcBody(existing);
      return existing;
    }
    const body: NpcBodyState = {
      relationshipId: profile.id,
      actorId: profile.actorId,
      roomId: bodyRoomId,
      position: actorPresence ? { ...actorPresence.position } : { ...anchor },
      anchor: actorPresence?.anchor ? { ...actorPresence.anchor } : { ...anchor },
      wanderRadius: actorPresence?.wanderRadius ?? (stationary ? 0 : 2),
      moveCooldown: stationary ? 999 : 15 + Math.floor(this._rng() * 18),
      stationary,
    };
    this.storeNpcBody(body);
    if (profile.actorId && actorPresence && !actorPresence.materialized) {
      this.actors.setPresence(
        profile.actorId,
        { ...actorPresence, materialized: true },
        'npc-body-materialized',
      );
    } else if (profile.actorId && actor && !actor.presence) {
      this.actors.setPresence(
        profile.actorId,
        createActorPresence({
          roomId: body.roomId,
          position: body.position,
          anchor: body.anchor,
          wanderRadius: body.wanderRadius,
          stationary,
        }),
        'npc-body-created',
      );
    }
    return body;
  }

  getRelationshipNpcBodyPosition(
    profile: RelationshipCandidateProfile,
    fallback?: Vector2Like,
    roomId = this.snake.currentRoomId,
  ): Vector2Like {
    if (profile.actorId) {
      const actor = this.actors.getActor(profile.actorId);
      if (actor?.presence?.roomId === roomId) {
        return { ...actor.presence.position };
      }
    }
    const body = this.npcBodies.get(profile.id);
    return body && body.roomId === roomId
      ? { ...body.position }
      : { ...(fallback ?? { x: 3, y: 3 }) };
  }

  private tickNpcBodies(room: RoomSnapshot): ActorTickWorkMetrics {
    this.advanceActorConversations(room.id);
    const work: ActorTickWorkMetrics = { conversationsProcessed: 1 };
    const bodies = this.getNpcBodiesInRoom(room.id);
    if (bodies.length === 0) {
      return work;
    }
    const enemies = this.enemies.getEnemiesInRoom(room.id);
    const threats = enemies
      .filter(
        (enemy) =>
          enemy.encounterKind === 'npc-hostile' ||
          enemy.encounterKind === 'goblin' ||
          enemy.encounterKind === 'duelist' ||
          enemy.encounterKind === 'enemy',
      )
      .map((enemy) => enemy.position);
    const roomDangerActive = this.isCurrentRoomRaidActive() || threats.length > 0;
    const socialTargetsByActorId = this.buildNpcBodySocialTargets(bodies);
    const head = this.snake.bodySegments[0];
    const playerHeadLocal = head ? this.worldToLocalInRoom(room.id, head) : undefined;
    const atmosphere = this.getAtmosphereState();
    const occupancy = new ActorOccupancyResolver([
      ...enemies.map((enemy) => ({
        id: `enemy:${enemy.id}`,
        position: enemy.position,
        blocksMovement: true,
      })),
      ...this.animals.getAnimalsInRoom(room.id).map((animal) => ({
        id: `animal:${animal.id}`,
        position: animal.position,
        blocksMovement: true,
      })),
      ...bodies.map((body) => ({
        id: body.actorId ?? body.relationshipId,
        position: body.position,
        blocksMovement: true,
      })),
      ...this.snake.bodySegments.map((segment, index) => ({
        id: `player:${index}`,
        position: this.worldToLocalInRoom(room.id, segment),
        blocksMovement: true,
      })),
    ]);
    for (const body of bodies) {
      const state = this.relationshipController.getState(body.relationshipId);
      const isHostile = state?.stage === 'hostile' || state?.stage === 'murderous';
      const actor = body.actorId ? this.actors.getActor(body.actorId) : undefined;
      const lawPlayerId = actor?.flags.regionalLawPlayerId;
      const lawPlayer = typeof lawPlayerId === 'string' ? this.getPlayer(lawPlayerId) : undefined;
      const lawHead =
        lawPlayer && isPlayerInWorld(lawPlayer) && lawPlayer.snake.currentRoomId === room.id
          ? lawPlayer.snake.bodySegments[0]
          : undefined;
      const lawHeadLocal = lawHead ? this.worldToLocalInRoom(room.id, lawHead) : undefined;
      const lawLevel = clampWanted(Number(actor?.flags.regionalLawResponseLevel ?? 0));
      const trackedHead = lawPlayerId
        ? lawHeadLocal && manhattanDistance(body.position, lawHeadLocal) <= getLawTier(lawLevel).sightRadius
          ? lawHeadLocal
          : undefined
        : playerHeadLocal;
      const actorConversation = actor ? this.getActorConversationRuntime(actor) : undefined;
      if (actor && actorConversation?.endsAtMs) {
        if (!this.canActorCasuallySocialize(actor)) {
          this.finishActorConversation(actor.id, 'conversation-interrupted');
          const updated = this.actors.getActor(actor.id) ?? actor;
          this.actors.setActivity(
            actor.id,
            inferActorActivity({ actor: updated, roomNumber: this.getRoomsVisitedCount() }),
            'conversation-interrupted',
          );
          continue;
        }
        this.actors.setActivity(
          actor.id,
          {
            kind: 'talking',
            source: 'social',
            targetActorId: actorConversation.partnerId,
            startedAtRoomNumber: this.getRoomsVisitedCount(),
          },
          'conversation',
        );
        continue;
      }
      if (actor && playerHeadLocal) {
        this.maybeTriggerRadiantActorBark(
          actor,
          room.id,
          body.position,
          playerHeadLocal,
          atmosphere,
        );
      }
      if (actor?.flags.raidShelter === true) {
        body.wanderRadius = Math.max(body.wanderRadius, 4);
      }
      const decision = decideActorBrain({
        actor,
        body,
        threats,
        socialTargets: body.actorId ? (socialTargetsByActorId.get(body.actorId) ?? []) : [],
        roomDangerActive,
        random: this._rng,
      });
      const travelTarget =
        actor && decision.kind !== 'fleeThreat'
          ? this.getActorLoadedTravelTarget(actor, room, trackedHead)
          : undefined;
      if (
        actor?.goal?.kind === 'attackActor' &&
        actor.goal.targetActorId &&
        travelTarget &&
        manhattanDistance(body.position, travelTarget) <= 1
      ) {
        this.resolveActorVsActorAttack(actor, actor.goal.targetActorId, room.id);
        continue;
      }
      if (
        actor &&
        actor.goal?.kind === 'seekPlayer' &&
        trackedHead &&
        manhattanDistance(body.position, trackedHead) <= 1
      ) {
        if (lawPlayer && lawLevel >= 3 && this.isActorSwordReady(actor)) {
          this.runForPlayer(lawPlayer.id, () => this.resolveActorSwordAttackAgainstPlayer(actor.id));
          continue;
        }
        this.actors.registry.update(actor.id, (current) => ({
          ...current,
          speech: this.createActorSpeech(
            lawPlayerId ? 'Hold it! We need to talk about that wanted poster.' : 'There you are.',
            'reactive',
            'player',
          ),
        }));
        this.actors.setActivity(
          actor.id,
          inferActorActivity({
            actor,
            decision,
            targetAdjacent: true,
            roomNumber: this.getRoomsVisitedCount(),
          }),
          'seek-player',
        );
        continue;
      }
      const targetActor = decision.targetActorId
        ? this.actors.getActor(decision.targetActorId)
        : undefined;
      const targetAdjacent = actorsAreAdjacent(actor?.presence, targetActor?.presence);
      if (
        targetAdjacent &&
        actor &&
        targetActor &&
        decision.targetActorId &&
        this.canStartCasualActorConversation(room.id, actor, targetActor)
      ) {
        this.startActorConversation(room, actor, targetActor, decision.memoryToShare);
        continue;
      }
      if (body.stationary && !travelTarget && !isHostile && decision.kind === 'hold') {
        if (actor) {
          this.actors.setActivity(
            actor.id,
            inferActorActivity({ actor, decision, roomNumber: this.getRoomsVisitedCount() }),
            'actor-brain-hold',
          );
        }
        continue;
      }
      if (travelTarget && body.moveCooldown > ACTOR_TRAVEL_MOVE_COOLDOWN_TICKS) {
        body.moveCooldown = 0;
      }
      body.moveCooldown -= 1;
      if (body.moveCooldown > 0) {
        if (actor) {
          this.actors.setActivity(
            actor.id,
            inferActorActivity({ actor, decision, roomNumber: this.getRoomsVisitedCount() }),
            'actor-brain-cooldown',
          );
        }
        continue;
      }
      body.moveCooldown = travelTarget
        ? ACTOR_TRAVEL_MOVE_COOLDOWN_TICKS
        : !isHostile && !roomDangerActive
          ? Math.max(15, decision.moveCooldown * 3)
          : decision.moveCooldown;
      const travelPath = travelTarget ? this.planNpcTravel(room, body, travelTarget) : undefined;
      if (travelTarget && travelPath === undefined) {
        body.moveCooldown = 1;
        continue;
      }
      if (travelTarget) {
        work.pathsRequested = (work.pathsRequested ?? 0) + 1;
        if (travelPath === null) {
          if (actor) {
            this.actors.recordActorTelemetry('actor.path_blocked', actor.id, 'loaded-travel-path', {
              roomId: room.id,
              target: { ...travelTarget },
              goal: actor.goal,
            });
          }
        }
      }
      const preferredDirections = travelTarget
        ? (travelPath?.directions ?? [])
        : decision.preferredDirections;
      const resolution = occupancy.resolveMove({
        actorId: body.actorId ?? body.relationshipId,
        current: body.position,
        preferredDirections,
        canStandAt: (position) => this.canNpcBodyStandAt(room, body, position),
      });
      body.position = resolution.to;
      if (resolution.moved) {
        work.actorsMoved = (work.actorsMoved ?? 0) + 1;
      }
      if (
        actor &&
        actor.goal?.roomId &&
        actor.goal.roomId !== room.id &&
        travelTarget &&
        this.actorReachedLoadedTransitionTarget(room, body.position, travelTarget)
      ) {
        const goalRoomId = actor.goal.roomId;
        const nextRoomId = this.selectNextActorTravelRoomForActor(actor, room, goalRoomId);
        if (nextRoomId === room.id) {
          continue;
        }
        const arrival = this.resolveActorTransitionArrival(room, nextRoomId, body.position);
        this.removeNpcBody(body.relationshipId);
        const nextPresence = actor.presence
          ? {
              ...actor.presence,
              roomId: nextRoomId,
              position: arrival,
              anchor: arrival,
              materialized: false,
            }
          : createActorPresence({
              roomId: nextRoomId,
              position: arrival,
              anchor: arrival,
              materialized: false,
            });
        this.actors.setPresence(actor.id, nextPresence, 'actor-room-transition');
        this.actors.recordActorTelemetry('actor.transitioned', actor.id, 'actor-room-transition', {
          fromRoomId: room.id,
          toRoomId: nextRoomId,
          fromPosition: { ...body.position },
          toPosition: { ...arrival },
          finalRoomId: goalRoomId,
        });
        this.actorsTransitionedFromLoadedRoomThisTick.add(actor.id);
        const transitioned = this.actors.getActor(actor.id) ?? actor;
        this.actors.setActivity(
          actor.id,
          inferActorActivity({
            actor: transitioned,
            decision,
            moved: true,
            roomNumber: this.getRoomsVisitedCount(),
          }),
          'actor-room-transition',
        );
        continue;
      }
      if (actor) {
        const nextPresence = createActorPresence({
          roomId: body.roomId,
          position: body.position,
          anchor: body.anchor,
          wanderRadius: body.wanderRadius,
          stationary: body.stationary,
        });
        this.actors.setPresence(actor.id, nextPresence, 'actor-body-moved');
        body.position = { ...nextPresence.position };
        const updated = this.actors.getActor(actor.id) ?? actor;
        this.actors.setActivity(
          actor.id,
          inferActorActivity({
            actor: updated,
            decision,
            moved: resolution.moved,
            roomNumber: this.getRoomsVisitedCount(),
          }),
          'actor-body-moved',
        );
      }
    }
    return work;
  }

  private buildNpcBodySocialTargets(
    bodies: readonly NpcBodyState[],
  ): Map<string, ActorBrainSocialTarget[]> {
    const targets = new Map<string, ActorBrainSocialTarget[]>();
    const actorBodies = bodies
      .map((body) => ({
        body,
        actor: body.actorId ? this.actors.getActor(body.actorId) : undefined,
      }))
      .filter((entry): entry is { body: NpcBodyState; actor: Actor } => Boolean(entry.actor));
    for (const entry of actorBodies) {
      targets.set(
        entry.actor.id,
        actorBodies
          .filter((candidate) => candidate.actor.id !== entry.actor.id)
          .map((candidate) => {
            const link = entry.actor.relationships.find(
              (relationship) => relationship.actorId === candidate.actor.id,
            );
            return {
              actorId: candidate.actor.id,
              position: { ...candidate.body.position },
              relationship: link?.relationship ?? 'unknown',
              strength: link?.strength ?? 0,
              hasRumorOpportunity: this.hasActorRumorOpportunity(entry.actor, candidate.actor),
              knownToPlayer: link?.knownToPlayer,
            };
          }),
      );
    }
    return targets;
  }

  private hasActorRumorOpportunity(source: Actor, target: Actor): boolean {
    const memory = chooseShareableMemory(source);
    if (!memory) {
      return false;
    }
    return !target.memory.some(
      (entry) =>
        entry.summary === memory.summary &&
        (entry.source === 'heard' || entry.source === 'rumor' || entry.tags.includes('gossip')),
    );
  }

  private serverSimulationFidelity = false;
  private nextNearbyActorWorkAtMs = 0;
  private nextFarActorWorkAtMs = 0;
  private farActorWork: string[] = [];
  private farActorWorkCursor = 0;
  private lastFidelityNowMs = 0;
  private nextBusinessRecoveryAtMs = 0;

  private worldWork?: WorldWork;
  private readonly pathJobs = new Map<
    string,
    {
      key: string;
      result?: { directions: Vector2Like[] } | null;
    }
  >();

  setBackgroundWorldWork(work: WorldWork): void {
    this.worldWork = work;
  }

  private planNpcTravel(room: RoomSnapshot, body: NpcBodyState, target: Vector2Like) {
    const local = () =>
      findActorGridPath({
        start: body.position,
        goals: [target],
        canStandAt: (position) => this.canNpcBodyStandAt(room, body, position),
      });
    if (!this.worldWork?.available()) return local();
    const id = body.actorId ?? body.relationshipId;
    const key = `${this.getReplicationEpoch()}:${room.id}:${this.world.getRoomRevision(room.id)}:${body.position.x},${body.position.y}:${target.x},${target.y}`;
    const previous = this.pathJobs.get(id);
    if (previous?.key === key) return previous.result;
    if (!this.worldWork.canAccept()) return undefined;
    if (this.pathJobs.size >= 96 && !previous) {
      const oldest = this.pathJobs.keys().next().value;
      if (oldest !== undefined) this.pathJobs.delete(oldest);
    }
    const entry: { key: string; result?: { directions: Vector2Like[] } | null } = { key };
    const { cols, rows } = this.config.grid;
    const walkable = new Uint8Array(cols * rows);
    for (let y = 0; y < rows; y++)
      for (let x = 0; x < cols; x++)
        if (this.canNpcBodyStandAt(room, body, { x, y })) walkable[y * cols + x] = 1;
    if (
      !this.worldWork.request(
        { kind: 'path', start: body.position, goal: target, cols, rows, walkable },
        (result) => {
          if (this.pathJobs.get(id) !== entry) return;
          if (!result) this.pathJobs.delete(id);
          else if (result.kind === 'path')
            entry.result = result.directions && { directions: result.directions };
        },
      )
    )
      return undefined;
    this.pathJobs.set(id, entry);
    return undefined;
  }

  enableServerSimulationFidelity(): void {
    this.serverSimulationFidelity = true;
  }

  private advanceCoarseActorTravel(
    actor: Actor,
    nowMs: number,
    roomNumber: number,
    occupied: ReadonlySet<string>,
  ): number {
    const from = actor.currentRoomId;
    const goal = actor.goal;
    if (!from || !goal?.roomId) return 0;
    const room = this.world.peekCachedRoom(from);
    let next = from;
    if (from !== goal.roomId) {
      if (room?.layer?.parentRoomId) next = room.layer.parentRoomId;
      else if (
        room?.layerEntrances?.some((entry) => entry.layerId === goal.roomId) ||
        room?.portals.some((portal) => portal.destRoomId === goal.roomId)
      )
        next = goal.roomId;
      else if (this.isCoordinateRoomId(from) && this.isCoordinateRoomId(goal.roomId)) {
        const [x, y, z] = this.parseRoomCoordinates(from);
        const [gx, gy, gz] = this.parseRoomCoordinates(goal.roomId);
        if (z === gz)
          next =
            x !== gx ? `${x + Math.sign(gx - x)},${y},${z}` : `${x},${y + Math.sign(gy - y)},${z}`;
      }
    }
    const arrived = next === goal.roomId;
    const portal = room?.portals.find((entry) => entry.destRoomId === next);
    let position =
      arrived && goal.targetPosition
        ? { ...goal.targetPosition }
        : room?.layer?.parentRoomId === next
          ? { ...room.layer.returnPosition }
          : portal
            ? { x: portal.destX, y: portal.destY }
            : (this.edgeArrivalForNeighbor(from, next, actor.presence?.position) ??
              actor.presence?.position ?? { x: 2, y: 2 });
    const destination = occupied.has(next) ? this.world.peekCachedRoom(next) : undefined;
    if (destination) position = this.nearestValidActorArrival(destination, position);
    this.actors.registry.update(actor.id, (current) => ({
      ...current,
      flags: { ...current.flags, actorTravelNextAtMs: nowMs + 5000 },
    }));
    const moved =
      next !== from ||
      actor.presence?.position.x !== position.x ||
      actor.presence?.position.y !== position.y;
    if (moved || actor.presence?.materialized)
      this.actors.setPresence(
        actor.id,
        createActorPresence({ roomId: next, position, anchor: position, materialized: false }),
        'coarse-logical-travel',
      );
    this.actors.setActivity(
      actor.id,
      {
        kind:
          arrived && goal.kind === 'work'
            ? this.actorWorkActivityKind(actor)
            : arrived && goal.kind === 'sleep'
              ? 'sleeping'
              : arrived
                ? 'idle'
                : 'walking',
        source: 'schedule',
        startedAtRoomNumber: roomNumber,
      },
      'coarse-logical-travel',
    );
    if (destination) this.actorMaterializationDirtyRooms.add(next);
    return moved ? 1 : 0;
  }

  private advanceActorsOffscreenTowardGoals(
    loadedRoomId: string,
    roomNumber: number,
    nowMs: number,
  ): number {
    let actorsMoved = 0;
    const occupiedRooms = new Set(
      this.getPlayers()
        .filter((player) => isPlayerInWorld(player))
        .map((player) => player.snake.currentRoomId),
    );
    const relevantRooms = new Set(occupiedRooms);
    for (const id of occupiedRooms) {
      if (this.isCoordinateRoomId(id)) {
        const [x, y, z] = this.parseRoomCoordinates(id);
        for (let dy = -1; dy <= 1; dy++)
          for (let dx = -1; dx <= 1; dx++) relevantRooms.add(`${x + dx},${y + dy},${z}`);
      }
      const room = this.world.peekCachedRoom(id);
      if (room?.layer?.parentRoomId) relevantRooms.add(room.layer.parentRoomId);
      for (const entrance of room?.layerEntrances ?? []) relevantRooms.add(entrance.layerId);
    }
    if (nowMs < this.lastFidelityNowMs) {
      this.nextNearbyActorWorkAtMs = this.nextFarActorWorkAtMs = 0;
      this.farActorWork = [];
      this.farActorWorkCursor = 0;
    }
    this.lastFidelityNowMs = nowMs;
    const nearbyDue = !this.serverSimulationFidelity || nowMs >= this.nextNearbyActorWorkAtMs;
    if (nearbyDue) this.nextNearbyActorWorkAtMs = nowMs + 500;
    if (
      this.serverSimulationFidelity &&
      this.farActorWorkCursor >= this.farActorWork.length &&
      nowMs >= this.nextFarActorWorkAtMs
    ) {
      this.farActorWork = this.actors.registry.getForWork('travel').map((actor) => actor.id);
      this.farActorWorkCursor = 0;
      this.nextFarActorWorkAtMs = nowMs + 5000;
    }
    const isImportantNearby = (actor: Actor): boolean => {
      if (
        !actor.currentRoomId ||
        !(
          actor.flags.promoted ||
          actor.goal?.kind === 'seekPlayer' ||
          actor.goal?.kind === 'attackActor'
        )
      )
        return false;
      const roomId =
        this.world.peekCachedRoom(actor.currentRoomId)?.layer?.parentRoomId ?? actor.currentRoomId;
      return [...occupiedRooms].some(
        (occupied) =>
          this.roomIdDistance(
            roomId,
            this.world.peekCachedRoom(occupied)?.layer?.parentRoomId ?? occupied,
          ) <= 3,
      );
    };
    const importantRooms = new Set(relevantRooms);
    if (nearbyDue)
      for (const id of occupiedRooms) {
        const anchor = this.world.peekCachedRoom(id)?.layer?.parentRoomId ?? id;
        if (!this.isCoordinateRoomId(anchor)) continue;
        const [x, y, z] = this.parseRoomCoordinates(anchor);
        for (let dy = -3; dy <= 3; dy++)
          for (let dx = -3; dx <= 3; dx++)
            if (Math.abs(dx) + Math.abs(dy) <= 3) importantRooms.add(`${x + dx},${y + dy},${z}`);
      }
    const near = nearbyDue
      ? [...importantRooms]
          .flatMap((id) => this.actors.getActorsInRoom(id))
          .filter(
            (actor) => relevantRooms.has(actor.currentRoomId ?? '') || isImportantNearby(actor),
          )
      : [];
    const farIds = this.farActorWork.slice(this.farActorWorkCursor, this.farActorWorkCursor + 128);
    this.farActorWorkCursor += farIds.length;
    const candidates = !this.serverSimulationFidelity
      ? this.actors.registry.getForWork('travel')
      : [
          ...new Map(
            [
              ...near,
              ...farIds.flatMap((id) => {
                const actor = this.actors.registry.get(id);
                return actor ? [actor] : [];
              }),
            ].map((actor) => [actor.id, actor]),
          ).values(),
        ];
    for (const actor of candidates) {
      const goalRoomId = actor.goal?.roomId;
      if (
        !goalRoomId ||
        actor.flags.roadDriverState === 'driving' ||
        actor.currentRoomId === loadedRoomId ||
        (actor.currentRoomId && occupiedRooms.has(actor.currentRoomId)) ||
        this.actorsTransitionedFromLoadedRoomThisTick.has(actor.id) ||
        actor.health?.state === 'dead' ||
        actor.hostility === 'dead'
      ) {
        continue;
      }
      if (
        this.serverSimulationFidelity &&
        actor.currentRoomId &&
        !relevantRooms.has(actor.currentRoomId) &&
        !isImportantNearby(actor)
      ) {
        if (Number(actor.flags.actorTravelNextAtMs ?? 0) <= nowMs)
          actorsMoved += this.advanceCoarseActorTravel(actor, nowMs, roomNumber, occupiedRooms);
        continue;
      }
      if (this.serverSimulationFidelity && !nearbyDue) continue;
      if (goalRoomId === actor.currentRoomId) {
        actorsMoved += this.advanceActorWithinUnloadedGoalRoom(actor, roomNumber, nowMs);
        continue;
      }
      const currentRoomId = actor.currentRoomId;
      if (!currentRoomId) {
        continue;
      }
      const currentRoom = this.tryGetActorTravelRoom(currentRoomId);
      if (!currentRoom) {
        this.scheduleActorTravelRetry(actor.id, nowMs, 'logical-room-unmaterialized');
        continue;
      }
      const nextAvailableAtMs = Number(actor.flags.actorTravelNextAtMs ?? 0);
      if (nextAvailableAtMs > nowMs) {
        continue;
      }
      const nextRoomId = this.selectNextActorTravelRoomForActor(actor, currentRoom, goalRoomId);
      if (nextRoomId === currentRoom.id) {
        this.scheduleActorTravelRetry(actor.id, nowMs, 'blocked-route');
        this.actors.recordActorTelemetry('actor.travel_blocked', actor.id, 'offscreen-travel', {
          currentRoomId,
          goalRoomId,
        });
        continue;
      }
      const travelTarget = this.getLoadedActorTravelLegTarget(actor, currentRoom, nextRoomId);
      if (!travelTarget) {
        this.scheduleActorTravelRetry(actor.id, nowMs, 'missing-leg-target');
        this.actors.recordActorTelemetry('actor.path_blocked', actor.id, 'offscreen-travel-path', {
          currentRoomId,
          goalRoomId,
          nextRoomId,
        });
        continue;
      }
      this.actors.recordActorTelemetry('actor.travel_leg_selected', actor.id, 'offscreen-travel', {
        fromRoomId: currentRoom.id,
        toRoomId: nextRoomId,
        finalRoomId: goalRoomId,
        target: { ...travelTarget },
      });
      if (!actor.presence && currentRoom.layer?.parentRoomId === nextRoomId) {
        const arrival = this.resolveOffscreenActorTransitionArrival(currentRoom, nextRoomId);
        this.actors.setPresence(
          actor.id,
          createActorPresence({
            roomId: nextRoomId,
            position: arrival,
            anchor: arrival,
            materialized: false,
          }),
          'offscreen-logical-layer-exit',
        );
        this.actors.recordActorTelemetry(
          'actor.transitioned',
          actor.id,
          'offscreen-logical-layer-exit',
          {
            fromRoomId: currentRoom.id,
            toRoomId: nextRoomId,
            toPosition: { ...arrival },
            finalRoomId: goalRoomId,
          },
        );
        if (occupiedRooms.has(nextRoomId)) {
          this.actorMaterializationDirtyRooms.add(nextRoomId);
        }
        actorsMoved += 1;
        continue;
      }
      const body = this.createActorPathBody(currentRoom, actor);
      if (!body) {
        continue;
      }
      const path = findActorGridPath({
        start: body.position,
        goals: [travelTarget],
        canStandAt: (position) => this.canNpcBodyStandAt(currentRoom, body, position),
      });
      if (!path) {
        this.scheduleActorTravelRetry(actor.id, nowMs, 'path-blocked');
        this.actors.recordActorTelemetry('actor.path_blocked', actor.id, 'offscreen-travel-path', {
          currentRoomId,
          goalRoomId,
          nextRoomId,
          target: { ...travelTarget },
        });
        continue;
      }
      const direction = path.directions[0];
      const nextPosition = direction
        ? {
            x: body.position.x + direction.x,
            y: body.position.y + direction.y,
          }
        : { ...body.position };
      this.actors.registry.update(actor.id, (current) => ({
        ...current,
        flags: {
          ...current.flags,
          actorTravelNextAtMs: nowMs + ACTOR_TRAVEL_MOVE_COOLDOWN_MS,
        },
      }));
      if (this.actorReachedLoadedTransitionTarget(currentRoom, nextPosition, travelTarget)) {
        const arrival = this.resolveOffscreenActorTransitionArrival(
          currentRoom,
          nextRoomId,
          nextPosition,
        );
        const presence = actor.presence
          ? {
              ...actor.presence,
              roomId: nextRoomId,
              position: arrival,
              anchor: arrival,
              materialized: false,
            }
          : createActorPresence({
              roomId: nextRoomId,
              position: arrival,
              anchor: arrival,
              materialized: false,
            });
        this.actors.setPresence(actor.id, presence, 'offscreen-room-transition');
        this.actors.recordActorTelemetry(
          'actor.transitioned',
          actor.id,
          'offscreen-room-transition',
          {
            fromRoomId: currentRoom.id,
            toRoomId: nextRoomId,
            fromPosition: { ...nextPosition },
            toPosition: { ...arrival },
            finalRoomId: goalRoomId,
          },
        );
        if (occupiedRooms.has(nextRoomId)) {
          this.actorMaterializationDirtyRooms.add(nextRoomId);
        }
      } else {
        const presence = actor.presence
          ? {
              ...actor.presence,
              position: nextPosition,
              materialized: false,
            }
          : createActorPresence({
              roomId: currentRoom.id,
              position: nextPosition,
              anchor: nextPosition,
              materialized: false,
            });
        this.actors.setPresence(actor.id, presence, 'offscreen-travel-step');
      }
      const arrivedAtUntargetedGoal =
        nextPosition.x === travelTarget.x &&
        nextPosition.y === travelTarget.y &&
        nextRoomId === goalRoomId &&
        !actor.goal?.targetPosition;
      this.actors.setActivity(
        actor.id,
        {
          kind:
            arrivedAtUntargetedGoal && actor.goal?.kind === 'work'
              ? this.actorWorkActivityKind(actor)
              : 'walking',
          source: 'schedule',
          startedAtRoomNumber: roomNumber,
        },
        'offscreen-travel',
      );
      actorsMoved += 1;
    }
    return actorsMoved;
  }

  private advanceActorWithinUnloadedGoalRoom(
    actor: Actor,
    roomNumber: number,
    nowMs: number,
  ): number {
    const roomId = actor.currentRoomId;
    const target = actor.goal?.targetPosition;
    if (!roomId || !target || !actor.presence || actor.presence.materialized) {
      return 0;
    }
    const nextAvailableAtMs = Number(actor.flags.actorTravelNextAtMs ?? 0);
    if (nextAvailableAtMs > nowMs) {
      return 0;
    }
    const room = this.tryGetActorTravelRoom(roomId);
    if (!room) {
      return 0;
    }
    const body = this.createActorPathBody(room, actor);
    if (!body) {
      return 0;
    }
    if (body.position.x === target.x && body.position.y === target.y) {
      this.actors.setActivity(
        actor.id,
        {
          kind: actor.goal?.kind === 'work' ? this.actorWorkActivityKind(actor) : 'idle',
          source: 'schedule',
          startedAtRoomNumber: roomNumber,
        },
        'offscreen-goal-arrived',
      );
      return 0;
    }
    const path = findActorGridPath({
      start: body.position,
      goals: [target],
      canStandAt: (position) => this.canNpcBodyStandAt(room, body, position),
    });
    if (!path?.directions[0]) {
      this.scheduleActorTravelRetry(actor.id, nowMs, 'goal-room-path-blocked');
      this.actors.recordActorTelemetry('actor.path_blocked', actor.id, 'offscreen-goal-room-path', {
        currentRoomId: room.id,
        target: { ...target },
      });
      return 0;
    }
    const direction = path.directions[0];
    const nextPosition = {
      x: body.position.x + direction.x,
      y: body.position.y + direction.y,
    };
    this.actors.registry.update(actor.id, (current) => ({
      ...current,
      flags: {
        ...current.flags,
        actorTravelNextAtMs: nowMs + ACTOR_TRAVEL_MOVE_COOLDOWN_MS,
      },
    }));
    this.actors.setPresence(
      actor.id,
      createActorPresence({
        roomId: room.id,
        position: nextPosition,
        anchor: nextPosition,
        materialized: false,
      }),
      'offscreen-goal-room-step',
    );
    this.actors.setActivity(
      actor.id,
      {
        kind:
          nextPosition.x === target.x && nextPosition.y === target.y && actor.goal?.kind === 'work'
            ? this.actorWorkActivityKind(actor)
            : 'walking',
        source: 'schedule',
        startedAtRoomNumber: roomNumber,
      },
      'offscreen-goal-room-step',
    );
    return 1;
  }

  private tryGetActorTravelRoom(roomId: string): RoomSnapshot | undefined {
    if (roomId.startsWith('layer:') && !this.world.hasCachedRoom(roomId)) {
      if (!this.world.getLayerInstance(roomId)) {
        return undefined;
      }
    }
    try {
      return this.world.getRoom(roomId);
    } catch (error) {
      if (roomId.startsWith('layer:')) {
        return undefined;
      }
      throw error;
    }
  }

  private scheduleActorTravelRetry(actorId: string, nowMs: number, reason: string): void {
    const retryMultiplier = reason === 'logical-room-unmaterialized' ? 300 : 10;
    const retryAtMs = nowMs + ACTOR_TRAVEL_MOVE_COOLDOWN_MS * retryMultiplier;
    this.actors.registry.update(actorId, (current) => ({
      ...current,
      flags: {
        ...current.flags,
        actorTravelNextAtMs: retryAtMs,
        actorTravelRetryReason: reason,
      },
    }));
    this.actors.recordActorTelemetry('actor.travel_retry_scheduled', actorId, reason, {
      retryAtMs,
    });
  }

  private recoverOverdueTownBusinessActors(roomNumber: number): number {
    const atmosphere = this.getAtmosphereState();
    const elapsedPhaseMs =
      (DAY_PHASE_DURATIONS_MS[atmosphere.dayPhase] ?? 0) * atmosphere.phaseProgress;
    let recovered = 0;
    const occupiedRooms = new Set(
      this.getPlayers()
        .filter((player) => isPlayerInWorld(player))
        .map((player) => player.snake.currentRoomId),
    );
    for (const actor of this.actors.registry.getForWork('business')) {
      const policy = townBusinessPolicyForRole(actor.role);
      const deadlineMs = policy?.recoveryDeadlineMs[atmosphere.dayPhase];
      if (
        !policy ||
        !deadlineMs ||
        elapsedPhaseMs < deadlineMs ||
        actor.health?.state === 'dead' ||
        actor.hostility === 'dead'
      ) {
        continue;
      }
      const target = this.actorBusinessRecoveryTarget(actor);
      if (!target || !this.actorMissedBusinessRecoveryTarget(actor, target)) {
        continue;
      }
      const recoveryKey = this.actorBusinessRecoveryKey(actor, target, atmosphere.dayPhase);
      if (actor.flags.actorBusinessRecoveryKey === recoveryKey) {
        continue;
      }
      const precise = !this.serverSimulationFidelity || occupiedRooms.has(target.roomId);
      const room = precise ? this.tryGetActorTravelRoom(target.roomId) : undefined;
      if (precise && !room) continue;
      const position = room
        ? this.resolveActorMaterializationPosition(room, target.position)
        : { ...target.position };
      this.actors.setPresence(
        actor.id,
        createActorPresence({
          roomId: target.roomId,
          position,
          anchor: position,
          materialized: this.serverSimulationFidelity
            ? occupiedRooms.has(target.roomId)
            : actor.currentRoomId === this.snake.currentRoomId,
        }),
        'business-deadline-recovery',
      );
      this.actors.setActivity(
        actor.id,
        {
          kind: target.activityKind,
          source: 'schedule',
          startedAtRoomNumber: roomNumber,
        },
        'business-deadline-recovery',
      );
      this.actors.recordActorTelemetry('actor.travel_recovered', actor.id, target.reason, {
        roomId: target.roomId,
        position,
        dayPhase: atmosphere.dayPhase,
      });
      this.actors.registry.update(actor.id, (current) => ({
        ...current,
        flags: {
          ...current.flags,
          actorBusinessRecoveryKey: recoveryKey,
          actorBusinessRecoveryPosition: `${position.x},${position.y}`,
        },
      }));
      this.actorMaterializationDirtyRooms.add(target.roomId);
      recovered += 1;
    }
    return recovered;
  }

  private actorBusinessRecoveryTarget(actor: Actor):
    | {
        roomId: string;
        position: Vector2Like;
        activityKind: NonNullable<Actor['activity']>['kind'];
        reason: string;
      }
    | undefined {
    const goal = actor.goal;
    if (!goal?.roomId || !goal.targetPosition) {
      return undefined;
    }
    if (goal.kind === 'work') {
      return {
        roomId: goal.roomId,
        position: goal.targetPosition,
        activityKind: this.actorWorkActivityKind(actor),
        reason: 'missed-work-deadline',
      };
    }
    if (goal.kind === 'sleep') {
      return {
        roomId: goal.roomId,
        position: goal.targetPosition,
        activityKind: 'sleeping',
        reason: 'missed-home-deadline',
      };
    }
    return undefined;
  }

  private actorMissedBusinessRecoveryTarget(
    actor: Actor,
    target: { roomId: string; position: Vector2Like },
  ): boolean {
    return (
      actor.currentRoomId !== target.roomId ||
      actor.presence?.position.x !== target.position.x ||
      actor.presence.position.y !== target.position.y
    );
  }

  private actorBusinessRecoveryKey(
    actor: Actor,
    target: { roomId: string; position: Vector2Like; reason: string },
    dayPhase: AtmosphereState['dayPhase'],
  ): string {
    return [
      actor.scheduleGoal?.reason ?? actor.goal?.reason ?? 'unknown-schedule',
      actor.goal?.kind ?? 'unknown-goal',
      target.reason,
      dayPhase,
      target.roomId,
      target.position.x,
      target.position.y,
    ].join('|');
  }

  private actorWorkActivityKind(actor: Actor): NonNullable<Actor['activity']>['kind'] {
    switch (actor.role) {
      case 'bartender':
        return 'drinking';
      case 'cardDealer':
        return 'dealing-cards';
      case 'mapper':
        return 'mapping';
      case 'potionMaker':
      case 'wizard':
        return 'alchemy';
      case 'butcher':
      case 'cook':
        return 'cooking';
      case 'physicalTrainer':
        return 'training';
      default:
        return 'merchant';
    }
  }

  private selectNextActorTravelRoomForActor(
    actor: Actor,
    currentRoom: RoomSnapshot,
    goalRoomId: string,
  ): string {
    if (currentRoom.id === goalRoomId) {
      return currentRoom.id;
    }
    if (
      currentRoom.layer?.parentRoomId &&
      this.getLoadedActorTravelLegTarget(actor, currentRoom, currentRoom.layer.parentRoomId)
    ) {
      return currentRoom.layer.parentRoomId;
    }
    const layerEntrance = currentRoom.layerEntrances?.find((entry) => entry.layerId === goalRoomId);
    if (
      layerEntrance &&
      this.getLoadedActorTravelLegTarget(
        actor,
        currentRoom,
        this.world.ensureLayerInstance(layerEntrance).id,
      )
    ) {
      return this.world.ensureLayerInstance(layerEntrance).id;
    }
    const portal = currentRoom.portals.find((entry) => entry.destRoomId === goalRoomId);
    if (portal && this.getLoadedActorTravelLegTarget(actor, currentRoom, portal.destRoomId)) {
      return portal.destRoomId;
    }
    const currentDistance = this.roomIdDistance(currentRoom.id, goalRoomId);
    const neighbor = this.getNeighborRoomIds(currentRoom.id)
      .filter((roomId) => this.isCoordinateRoomId(roomId) && this.isCoordinateRoomId(goalRoomId))
      .filter((roomId) => this.roomIdDistance(roomId, goalRoomId) < currentDistance)
      .sort((a, b) => this.roomIdDistance(a, goalRoomId) - this.roomIdDistance(b, goalRoomId))
      .find((roomId) => this.getLoadedActorTravelLegTarget(actor, currentRoom, roomId));
    if (neighbor) {
      return neighbor;
    }
    return currentRoom.id;
  }

  private resolveOffscreenActorTransitionArrival(
    sourceRoom: RoomSnapshot,
    destinationRoomId: string,
    sourcePosition?: Vector2Like,
  ): Vector2Like {
    const layerEntrance = sourceRoom.layerEntrances?.find(
      (entry) => entry.layerId === destinationRoomId,
    );
    if (layerEntrance) {
      return { ...this.world.ensureLayerInstance(layerEntrance).spawn };
    }
    if (sourceRoom.layer?.parentRoomId === destinationRoomId) {
      return { ...sourceRoom.layer.returnPosition };
    }
    const portal = sourceRoom.portals.find((entry) => entry.destRoomId === destinationRoomId);
    if (portal) {
      return { x: portal.destX, y: portal.destY };
    }
    return (
      this.edgeArrivalForNeighbor(sourceRoom.id, destinationRoomId, sourcePosition) ?? {
        x: Math.floor(this.config.grid.cols / 2),
        y: Math.floor(this.config.grid.rows / 2),
      }
    );
  }

  private resolveActorTransitionArrival(
    sourceRoom: RoomSnapshot,
    destinationRoomId: string,
    sourcePosition?: Vector2Like,
  ): Vector2Like {
    const layerEntrance = sourceRoom.layerEntrances?.find(
      (entry) => entry.layerId === destinationRoomId,
    );
    const resolvedDestinationRoomId = layerEntrance
      ? this.world.ensureLayerInstance(layerEntrance).id
      : destinationRoomId;
    const destinationRoom = this.world.getRoom(resolvedDestinationRoomId);
    if (layerEntrance && destinationRoom.layer?.spawn) {
      return this.nearestValidActorArrival(destinationRoom, destinationRoom.layer.spawn);
    }
    if (sourceRoom.layer?.parentRoomId === resolvedDestinationRoomId) {
      return this.nearestValidActorArrival(destinationRoom, sourceRoom.layer.returnPosition);
    }
    const portal = sourceRoom.portals.find(
      (entry) => entry.destRoomId === resolvedDestinationRoomId,
    );
    if (portal) {
      return this.nearestValidActorArrival(destinationRoom, { x: portal.destX, y: portal.destY });
    }
    return this.nearestValidActorArrival(
      destinationRoom,
      this.edgeArrivalForNeighbor(sourceRoom.id, destinationRoomId, sourcePosition) ??
        destinationRoom.layer?.spawn ?? {
          x: Math.floor(this.config.grid.cols / 2),
          y: Math.floor(this.config.grid.rows / 2),
        },
    );
  }

  private nearestValidActorArrival(room: RoomSnapshot, desired: Vector2Like): Vector2Like {
    if (this.isWalkableUnoccupiedActorTile(room, desired)) {
      return { ...desired };
    }
    const queue: Vector2Like[] = [{ ...desired }];
    const seen = new Set<string>([vectorKey(desired)]);
    for (let index = 0; index < queue.length && index < 256; index += 1) {
      const current = queue[index]!;
      for (const direction of [
        { x: 1, y: 0 },
        { x: -1, y: 0 },
        { x: 0, y: 1 },
        { x: 0, y: -1 },
      ]) {
        const next = { x: current.x + direction.x, y: current.y + direction.y };
        const key = vectorKey(next);
        if (seen.has(key)) {
          continue;
        }
        seen.add(key);
        if (this.isWalkableUnoccupiedActorTile(room, next)) {
          return next;
        }
        if (
          next.x >= 1 &&
          next.x < this.config.grid.cols - 1 &&
          next.y >= 1 &&
          next.y < this.config.grid.rows - 1
        ) {
          queue.push(next);
        }
      }
    }
    return {
      x: Math.max(1, Math.min(this.config.grid.cols - 2, desired.x)),
      y: Math.max(1, Math.min(this.config.grid.rows - 2, desired.y)),
    };
  }

  private resolveActorMaterializationPosition(
    room: RoomSnapshot,
    desired: Vector2Like,
  ): Vector2Like {
    const nearest = this.nearestValidActorArrival(room, desired);
    if (this.isWalkableUnoccupiedActorTile(room, nearest)) {
      return nearest;
    }
    for (let y = 1; y < room.layout.length - 1; y += 1) {
      for (let x = 1; x < (room.layout[0]?.length ?? 0) - 1; x += 1) {
        const candidate = { x, y };
        if (this.isWalkableUnoccupiedActorTile(room, candidate)) {
          return candidate;
        }
      }
    }
    return nearest;
  }

  private isWalkableUnoccupiedActorTile(room: RoomSnapshot, position: Vector2Like): boolean {
    if (
      position.x < 1 ||
      position.x >= this.config.grid.cols - 1 ||
      position.y < 1 ||
      position.y >= this.config.grid.rows - 1
    ) {
      return false;
    }
    const tile = room.layout[position.y]?.[position.x];
    if (
      !tile ||
      this.construction.isCreatureSolid(room, position.x, position.y) ||
      tile === '~' ||
      tile === 'S' ||
      isBlockingTownTile(tile)
    ) {
      return false;
    }
    return !this.actors.registry
      .getAll()
      .some(
        (actor) =>
          actor.presence?.roomId === room.id &&
          actor.presence.position.x === position.x &&
          actor.presence.position.y === position.y &&
          actor.health?.state !== 'dead' &&
          actor.hostility !== 'dead',
      );
  }

  private edgeArrivalForNeighbor(
    sourceRoomId: string,
    destinationRoomId: string,
    sourcePosition?: Vector2Like,
  ): Vector2Like | undefined {
    if (!this.isCoordinateRoomId(sourceRoomId) || !this.isCoordinateRoomId(destinationRoomId)) {
      return undefined;
    }
    const [sourceX, sourceY, sourceZ] = this.parseRoomCoordinates(sourceRoomId);
    const [destX, destY, destZ] = this.parseRoomCoordinates(destinationRoomId);
    if (sourceZ !== destZ) {
      return undefined;
    }
    const x = sourcePosition?.x ?? Math.floor(this.config.grid.cols / 2);
    const y = sourcePosition?.y ?? Math.floor(this.config.grid.rows / 2);
    if (destX > sourceX) return { x: 1, y };
    if (destX < sourceX) return { x: this.config.grid.cols - 2, y };
    if (destY > sourceY) return { x, y: 1 };
    if (destY < sourceY) return { x, y: this.config.grid.rows - 2 };
    return undefined;
  }

  private edgeTargetForNeighbor(
    sourceRoomId: string,
    destinationRoomId: string,
    sourcePosition?: Vector2Like,
  ): Vector2Like | undefined {
    const [sourceX, sourceY, sourceZ] = this.parseRoomCoordinates(sourceRoomId);
    const [destX, destY, destZ] = this.parseRoomCoordinates(destinationRoomId);
    if (sourceZ !== destZ || this.roomIdDistance(sourceRoomId, destinationRoomId) !== 1) {
      return undefined;
    }
    const x = sourcePosition?.x ?? Math.floor(this.config.grid.cols / 2);
    const y = sourcePosition?.y ?? Math.floor(this.config.grid.rows / 2);
    if (destX > sourceX) return { x: this.config.grid.cols - 2, y };
    if (destX < sourceX) return { x: 1, y };
    if (destY > sourceY) return { x, y: this.config.grid.rows - 2 };
    if (destY < sourceY) return { x, y: 1 };
    return undefined;
  }

  private roomIdDistance(a: string, b: string): number {
    const [ax, ay, az] = this.parseRoomCoordinates(a);
    const [bx, by, bz] = this.parseRoomCoordinates(b);
    return Math.abs(ax - bx) + Math.abs(ay - by) + Math.abs(az - bz);
  }

  private createActorSwordAttackEvent(
    actorId: string,
    target: Vector2Like,
    options: { applyDamage: boolean; playerTarget?: boolean; targetActorId?: string },
  ): ActorSwordAttackEvent | null {
    const actor = this.actors.getActor(actorId);
    if (!actor?.presence || !actor.combat?.melee) {
      return null;
    }
    const sword = actor.combat.weapons?.find((weapon) => weapon.kind === 'sword');
    if (!sword) {
      return null;
    }
    const room = this.world.getRoom(actor.presence.roomId);
    const nowRoom = this.getRoomsVisitedCount();
    const cooldownActive = !this.isActorSwordReady(actor);
    const facing = this.chooseActorAttackFacing(actor.presence.position, target);
    const footprint = this.resolveActorSwordFootprint(room, actor.presence.position, facing);
    const targetKey = vectorKey(target);
    const targetReachable = footprint.cells.some((cell) => vectorKey(cell) === targetKey);
    const event: ActorSwordAttackEvent = {
      id: `actor-sword:${actor.id}:${nowRoom}:${facing}`,
      actorId: actor.id,
      roomId: room.id,
      weaponId: sword.id,
      selectedWeaponKind: 'sword',
      activityKind: 'combat-melee',
      facing,
      origin: { ...actor.presence.position },
      target: { ...target },
      cells: footprint.cells,
      visualCells: footprint.cells,
      blocked: footprint.blocked || !targetReachable,
      cooldownActive,
      damagedPlayer: false,
      damagedActorIds: [],
      createdAtRoomNumber: nowRoom,
    };
    this.actors.setActivity(
      actor.id,
      {
        kind: 'combat-melee',
        source: 'combat',
        targetActorId: options.targetActorId,
        startedAtRoomNumber: nowRoom,
        endsAtRoomNumber: nowRoom + sword.cooldownRooms,
      },
      'actor-sword-attack',
    );
    this.actors.registry.update(actor.id, (current) => ({
      ...current,
      combat: current.combat
        ? {
            ...current.combat,
            activeWeaponId: sword.id,
          }
        : current.combat,
      flags: {
        ...current.flags,
        actorSwordAttack: event,
      },
    }));
    if (!options.applyDamage || cooldownActive || !targetReachable) {
      return event;
    }
    if (options.playerTarget) {
      const damagedPlayer = this.damagePlayerIfHeadInSwordArc(room, event);
      const resolved = { ...event, damagedPlayer };
      this.recordActorSwordCooldown(actor.id, sword.cooldownRooms, resolved);
      return resolved;
    }
    if (options.targetActorId) {
      const damagedActorIds = this.damageHostileActorInSwordArc(
        actor,
        options.targetActorId,
        event,
      );
      const resolved = { ...event, damagedActorIds };
      this.recordActorSwordCooldown(actor.id, sword.cooldownRooms, resolved);
      return resolved;
    }
    return event;
  }

  private isActorSwordReady(actor: Actor): boolean {
    if (actor.flags.regionalLawPlayerId) {
      return (
        Number(actor.flags.actorSwordCooldownUntilMs ?? 0) <=
        Number(this.getFlag<number>('timeMs') ?? 0)
      );
    }
    return Number(actor.flags.actorSwordCooldownUntilRoom ?? 0) <= this.getRoomsVisitedCount();
  }

  private isTargetInsideActorSwordArc(
    room: RoomSnapshot,
    actor: Actor,
    target: Vector2Like,
  ): boolean {
    if (!actor.presence) {
      return false;
    }
    const facing = this.chooseActorAttackFacing(actor.presence.position, target);
    const footprint = this.resolveActorSwordFootprint(room, actor.presence.position, facing);
    return footprint.cells.some((cell) => cell.x === target.x && cell.y === target.y);
  }

  private chooseActorAttackFacing(origin: Vector2Like, target: Vector2Like): ActorAttackFacing {
    const dx = target.x - origin.x;
    const dy = target.y - origin.y;
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx >= 0 ? 'east' : 'west';
    }
    return dy >= 0 ? 'south' : 'north';
  }

  private resolveActorSwordFootprint(
    room: RoomSnapshot,
    origin: Vector2Like,
    facing: ActorAttackFacing,
  ): { cells: Vector2Like[]; blocked: boolean } {
    const lanes = [-1, 0, 1];
    const cells: Vector2Like[] = [];
    let blocked = false;
    for (const lane of lanes) {
      let laneBlocked = false;
      for (let depth = 1; depth <= 2; depth += 1) {
        const cell = this.swordFootprintCell(origin, facing, depth, lane);
        if (laneBlocked || !this.isInRoomBounds(room, cell)) {
          continue;
        }
        const tile = room.layout[cell.y]?.[cell.x];
        if (!tile || this.isSolidTile(tile) || isBlockingTownTile(tile)) {
          blocked = true;
          laneBlocked = true;
          continue;
        }
        cells.push(cell);
      }
    }
    return { cells, blocked };
  }

  private swordFootprintCell(
    origin: Vector2Like,
    facing: ActorAttackFacing,
    depth: number,
    lane: number,
  ): Vector2Like {
    switch (facing) {
      case 'east':
        return { x: origin.x + depth, y: origin.y + lane };
      case 'west':
        return { x: origin.x - depth, y: origin.y + lane };
      case 'south':
        return { x: origin.x + lane, y: origin.y + depth };
      case 'north':
        return { x: origin.x + lane, y: origin.y - depth };
    }
  }

  private isInRoomBounds(room: RoomSnapshot, position: Vector2Like): boolean {
    return (
      position.y >= 0 &&
      position.y < room.layout.length &&
      position.x >= 0 &&
      position.x < (room.layout[position.y]?.length ?? 0)
    );
  }

  private damagePlayerIfHeadInSwordArc(room: RoomSnapshot, event: ActorSwordAttackEvent): boolean {
    const head = this.snake.bodySegments[0];
    if (!head) {
      return false;
    }
    const headLocal = this.worldToLocalInRoom(room.id, head);
    const headHit = event.cells.some((cell) => cell.x === headLocal.x && cell.y === headLocal.y);
    if (!headHit) {
      return false;
    }
    this.applySwordDamageToPlayer();
    return true;
  }

  private applySwordDamageToPlayer(): void {
    this.applyPlayerDamage({
      amount: 1,
      source: 'npc-hostile',
      extra: { hitStyle: 'sword', hitCount: 1 },
      hitSource: 'sword',
    });
  }

  private damageHostileActorInSwordArc(
    source: Actor,
    targetActorId: string,
    event: ActorSwordAttackEvent,
  ): string[] {
    const target = this.actors.getActor(targetActorId);
    if (!target?.presence || target.currentRoomId !== event.roomId) {
      return [];
    }
    if (source.factionId && target.factionId === source.factionId) {
      return [];
    }
    const hit = event.cells.some(
      (cell) => cell.x === target.presence?.position.x && cell.y === target.presence?.position.y,
    );
    if (!hit) {
      return [];
    }
    this.applyActorSwordDamage(source, target, event.roomId);
    return [target.id];
  }

  private applyActorSwordDamage(source: Actor, target: Actor, roomId: string): void {
    const nowRoom = this.getRoomsVisitedCount();
    const max = Math.max(1, target.health?.max ?? 1);
    const nextCurrent = Math.max(0, (target.health?.current ?? max) - 1);
    this.actors.registry.update(target.id, (actor) => ({
      ...actor,
      health: {
        current: nextCurrent,
        max,
        state: nextCurrent <= 0 ? 'dead' : 'wounded',
      },
      hostility: nextCurrent <= 0 ? 'dead' : actor.hostility,
      activity:
        nextCurrent <= 0
          ? { kind: 'dead', source: 'combat', startedAtRoomNumber: nowRoom }
          : actor.activity,
    }));
    if (nextCurrent <= 0) {
      this.actors.setTargetThreat(source.id, undefined, 'target-defeated');
      this.actors.recordActorTelemetry('actor.combat_ended', source.id, 'target-defeated', {
        targetActorId: target.id,
      });
      this.actors.emitWorldEvent({
        type: 'enemy-defeated',
        roomId,
        sourceActorId: source.id,
        targetActorIds: [target.id],
        severity: 42,
        loudness: 20,
        tags: ['combat', 'actor-vs-actor', 'faction', 'sword'],
        summary: `${source.displayName} defeated ${target.displayName}.`,
        createdAtRoomNumber: nowRoom,
      });
    }
  }

  private recordActorSwordCooldown(
    actorId: string,
    cooldownRooms: number,
    event: ActorSwordAttackEvent,
  ): void {
    this.actors.registry.update(actorId, (actor) => ({
      ...actor,
      flags: {
        ...actor.flags,
        actorSwordCooldownUntilRoom: this.getRoomsVisitedCount() + cooldownRooms,
        ...(actor.flags.regionalLawPlayerId
          ? {
              actorSwordCooldownUntilMs:
                Number(this.getFlag<number>('timeMs') ?? 0) + Math.max(1500, cooldownRooms * 1000),
            }
          : {}),
        actorSwordAttack: event,
      },
    }));
  }

  private getActorLoadedTravelTarget(
    actor: Actor,
    room: RoomSnapshot,
    playerHeadLocal: Vector2Like | undefined,
  ): Vector2Like | undefined {
    if (actor.goal?.kind === 'attackActor' && actor.goal.targetActorId) {
      return this.actors.getActor(actor.goal.targetActorId)?.presence?.position;
    }
    if (
      actor.goal?.kind === 'seekPlayer' &&
      (!actor.goal.roomId || actor.goal.roomId === room.id) &&
      playerHeadLocal
    ) {
      return this.reachableActorPlayerApproachTile(room, actor, playerHeadLocal);
    }
    if (actor.goal?.targetPosition && actor.goal.roomId === room.id) {
      return actor.goal.targetPosition;
    }
    if (!actor.goal?.roomId || actor.goal.roomId === room.id) {
      return undefined;
    }
    const nextRoomId = this.selectNextActorTravelRoomForActor(actor, room, actor.goal.roomId);
    const target = this.getLoadedActorTravelLegTarget(actor, room, nextRoomId);
    if (target) {
      this.actors.recordActorTelemetry('actor.travel_leg_selected', actor.id, 'loaded-travel', {
        fromRoomId: room.id,
        toRoomId: nextRoomId,
        finalRoomId: actor.goal.roomId,
        target: { ...target },
      });
    }
    return target;
  }

  private actorReachedLoadedTransitionTarget(
    room: RoomSnapshot,
    position: Vector2Like,
    travelTarget: Vector2Like,
  ): boolean {
    if (position.x === travelTarget.x && position.y === travelTarget.y) {
      return true;
    }
    const interactionTargets = [
      room.layer?.exit,
      ...(room.layerEntrances ?? []),
      ...room.portals,
    ].filter((target): target is Vector2Like => Boolean(target));
    return interactionTargets.some((target) => manhattanDistance(position, target) <= 1);
  }

  private reachableActorPlayerApproachTile(
    room: RoomSnapshot,
    actor: Actor,
    playerHeadLocal: Vector2Like,
  ): Vector2Like | undefined {
    const body = this.createActorPathBody(room, actor);
    const candidates = CARDINAL_DIRECTIONS.map((direction) => ({
      x: playerHeadLocal.x + direction.x,
      y: playerHeadLocal.y + direction.y,
    })).sort((a, b) => {
      const aDistance = actor.presence ? manhattanDistance(actor.presence.position, a) : 0;
      const bDistance = actor.presence ? manhattanDistance(actor.presence.position, b) : 0;
      return aDistance - bDistance;
    });
    const openCandidates = candidates.filter(
      (candidate) =>
        !this.isPlayerBodyAtLocal(room.id, candidate) &&
        (body
          ? this.canNpcBodyStandAt(room, body, candidate)
          : this.isWalkableUnoccupiedActorTile(room, candidate)),
    );
    if (!body) {
      return openCandidates[0];
    }
    const path = findActorGridPath({
      start: body.position,
      goals: openCandidates,
      canStandAt: (position) => this.canNpcBodyStandAt(room, body, position),
    });
    return path ? path.path[path.path.length - 1] : undefined;
  }

  private isPlayerBodyAtLocal(roomId: string, position: Vector2Like): boolean {
    return this.snake.bodySegments.some((segment) => {
      const local = this.worldToLocalInRoom(roomId, segment);
      return local.x === position.x && local.y === position.y;
    });
  }

  private getLoadedActorTravelLegTarget(
    actor: Actor,
    room: RoomSnapshot,
    nextRoomId: string,
  ): Vector2Like | undefined {
    if (nextRoomId === room.id) {
      return undefined;
    }
    if (room.layer?.parentRoomId === nextRoomId && room.layer.exit) {
      return this.reachableActorInteractionTile(room, actor, room.layer.exit);
    }
    const layerEntrance = room.layerEntrances?.find((entry) => entry.layerId === nextRoomId);
    if (layerEntrance) {
      return this.reachableActorInteractionTile(room, actor, layerEntrance);
    }
    const portal = room.portals.find((entry) => entry.destRoomId === nextRoomId);
    if (portal) {
      return this.reachableActorInteractionTile(room, actor, portal);
    }
    return this.reachableActorEdgeTarget(room, actor, nextRoomId);
  }

  private reachableActorInteractionTile(
    room: RoomSnapshot,
    actor: Actor,
    target: Vector2Like,
  ): Vector2Like | undefined {
    const body = this.createActorPathBody(room, actor);
    if (body && this.canNpcBodyStandAt(room, body, target)) {
      return { ...target };
    }
    const candidates = CARDINAL_DIRECTIONS.map((direction) => ({
      x: target.x + direction.x,
      y: target.y + direction.y,
    }));
    if (!body) {
      return candidates.find((candidate) => this.isWalkableUnoccupiedActorTile(room, candidate));
    }
    const path = findActorGridPath({
      start: body.position,
      goals: candidates.filter((candidate) => this.canNpcBodyStandAt(room, body, candidate)),
      canStandAt: (position) => this.canNpcBodyStandAt(room, body, position),
    });
    return path ? path.path[path.path.length - 1] : undefined;
  }

  private reachableActorEdgeTarget(
    room: RoomSnapshot,
    actor: Actor,
    nextRoomId: string,
  ): Vector2Like | undefined {
    const body = this.createActorPathBody(room, actor);
    if (!body) {
      return this.edgeTargetForNeighbor(room.id, nextRoomId, actor.presence?.position);
    }
    const [sourceX, sourceY, sourceZ] = this.parseRoomCoordinates(room.id);
    const [destX, destY, destZ] = this.parseRoomCoordinates(nextRoomId);
    if (sourceZ !== destZ || this.roomIdDistance(room.id, nextRoomId) !== 1) {
      return undefined;
    }
    const candidates: Vector2Like[] = [];
    if (destX > sourceX || destX < sourceX) {
      const x = destX > sourceX ? this.config.grid.cols - 2 : 1;
      for (let y = 1; y < this.config.grid.rows - 1; y += 1) {
        candidates.push({ x, y });
      }
    } else if (destY > sourceY || destY < sourceY) {
      const y = destY > sourceY ? this.config.grid.rows - 2 : 1;
      for (let x = 1; x < this.config.grid.cols - 1; x += 1) {
        candidates.push({ x, y });
      }
    }
    const reachable = findActorGridPath({
      start: body.position,
      goals: candidates.filter((candidate) => this.canNpcBodyStandAt(room, body, candidate)),
      canStandAt: (position) => this.canNpcBodyStandAt(room, body, position),
    });
    return reachable ? reachable.path[reachable.path.length - 1] : undefined;
  }

  private createActorPathBody(room: RoomSnapshot, actor: Actor): NpcBodyState | undefined {
    const position = actor.presence?.position ?? this.actorUnmaterializedPathPosition(room, actor);
    if (!position) {
      return undefined;
    }
    return {
      actorId: actor.id,
      relationshipId: actor.id,
      roomId: room.id,
      position,
      anchor: actor.presence?.anchor ?? position,
      wanderRadius: actor.presence?.wanderRadius ?? 0,
      stationary: actor.presence?.stationary ?? false,
      moveCooldown: 0,
    };
  }

  private actorUnmaterializedPathPosition(
    room: RoomSnapshot,
    actor: Actor,
  ): Vector2Like | undefined {
    const scheduledPosition =
      actor.schedule?.workRoomId === room.id
        ? actor.schedule.workPosition
        : actor.schedule?.homeRoomId === room.id
          ? (actor.schedule.sleepPosition ?? actor.schedule.homePosition)
          : undefined;
    const desired = scheduledPosition ??
      (actor.goal?.roomId === room.id ? actor.goal.targetPosition : undefined) ??
      room.layer?.exit ?? {
        x: Math.floor(this.config.grid.cols / 2),
        y: Math.floor(this.config.grid.rows / 2),
      };
    return this.resolveActorMaterializationPosition(room, desired);
  }

  private resolveActorVsActorAttack(source: Actor, targetActorId: string, roomId: string): void {
    const nowRoom = this.getRoomsVisitedCount();
    const cooldownUntil = Number(source.flags.actorAttackCooldownUntilRoom ?? 0);
    if (cooldownUntil > nowRoom) {
      return;
    }
    const target = this.actors.getActor(targetActorId);
    if (!target || target.currentRoomId !== roomId || target.health?.state === 'dead') {
      this.actors.setTargetThreat(source.id, undefined, 'target-unavailable');
      this.actors.recordActorTelemetry('actor.combat_ended', source.id, 'target-unavailable', {
        targetActorId,
      });
      this.actors.resumeGoal(source.id);
      return;
    }
    const max = Math.max(1, target.health?.max ?? 1);
    const nextCurrent = Math.max(0, (target.health?.current ?? max) - 1);
    this.actors.registry.update(source.id, (actor) => ({
      ...actor,
      flags: {
        ...actor.flags,
        actorAttackCooldownUntilRoom: nowRoom + 1,
      },
    }));
    this.actors.setActivity(
      source.id,
      {
        kind: source.combat?.ranged ? 'combat-ranged' : 'combat-melee',
        source: 'combat',
        targetActorId,
        startedAtRoomNumber: nowRoom,
      },
      'actor-vs-actor-attack',
    );
    this.actors.registry.update(target.id, (actor) => ({
      ...actor,
      health: {
        current: nextCurrent,
        max,
        state: nextCurrent <= 0 ? 'dead' : 'wounded',
      },
      hostility: nextCurrent <= 0 ? 'dead' : actor.hostility,
      activity:
        nextCurrent <= 0
          ? { kind: 'dead', source: 'combat', startedAtRoomNumber: nowRoom }
          : actor.activity,
      speech:
        nextCurrent <= 0
          ? actor.speech
          : this.createActorSpeech('Help!', 'reactive', source.id, 2_000),
    }));
    if (nextCurrent <= 0) {
      this.actors.setTargetThreat(source.id, undefined, 'target-defeated');
      this.actors.recordActorTelemetry('actor.combat_ended', source.id, 'target-defeated', {
        targetActorId: target.id,
      });
      this.actors.resumeGoal(source.id);
      this.actors.emitWorldEvent({
        type: 'enemy-defeated',
        roomId,
        sourceActorId: source.id,
        targetActorIds: [target.id],
        severity: 42,
        loudness: 20,
        tags: ['combat', 'actor-vs-actor', 'faction'],
        summary: `${source.displayName} defeated ${target.displayName}.`,
        createdAtRoomNumber: nowRoom,
      });
    }
  }

  private canStartCasualActorConversation(roomId: string, a: Actor, b: Actor): boolean {
    const nowMs = Number(this.getFlag<number>('timeMs') ?? 0);
    if (!this.canActorCasuallySocialize(a) || !this.canActorCasuallySocialize(b)) {
      return false;
    }
    if (this.getActorConversationRuntime(a) || this.getActorConversationRuntime(b)) {
      return false;
    }
    if (Number(a.flags.socialCooldownUntilMs ?? 0) > nowMs) {
      return false;
    }
    if (Number(b.flags.socialCooldownUntilMs ?? 0) > nowMs) {
      return false;
    }
    if (this.isConversationTooClose(roomId, a.presence?.position)) {
      return false;
    }
    return (
      Number(a.flags.socialCooldownUntilRoom ?? 0) <= this.getRoomsVisitedCount() &&
      Number(b.flags.socialCooldownUntilRoom ?? 0) <= this.getRoomsVisitedCount()
    );
  }

  private canActorCasuallySocialize(actor: Actor): boolean {
    if (!actorCanSpeakNow(actor) || actor.flags.regionalLawPlayerId) {
      return false;
    }
    if (
      actor.health?.state === 'dead' ||
      actor.health?.state === 'downed' ||
      actor.hostility === 'dead' ||
      actor.hostility === 'downed' ||
      actor.hostility === 'fleeing'
    ) {
      return false;
    }
    if (
      (actor.goal?.kind === 'sleep' && actor.flags.sleepInterrupted !== true) ||
      actor.goal?.kind === 'attackActor' ||
      actor.goal?.kind === 'flee' ||
      actor.goal?.reason?.includes('shelter')
    ) {
      return false;
    }
    return actor.activity?.kind !== 'sheltering';
  }

  private markCasualActorConversation(
    roomId: string,
    actorId: string,
    targetActorId: string,
  ): void {
    const nowMs = Number(this.getFlag<number>('timeMs') ?? 0);
    const until = this.getRoomsVisitedCount() + 2;
    this.setFlag(`actors.casualConversationUntil.${roomId}`, until);
    const hotspotKey = `actors.casualConversationHotspots.${roomId}`;
    const existingHotspots =
      this.getFlag<Array<{ x: number; y: number; expiresAtMs: number }>>(hotspotKey) ?? [];
    const position = this.actors.getActor(actorId)?.presence?.position;
    this.setFlag(hotspotKey, [
      ...existingHotspots.filter((hotspot) => hotspot.expiresAtMs > nowMs),
      {
        x: position?.x ?? 0,
        y: position?.y ?? 0,
        expiresAtMs: nowMs + 12_000,
      },
    ]);
    for (const id of [actorId, targetActorId]) {
      this.actors.registry.update(id, (actor) => ({
        ...actor,
        flags: {
          ...actor.flags,
          socialCooldownUntilRoom: this.getRoomsVisitedCount() + 8,
          socialCooldownUntilMs: nowMs + 28_000,
        },
      }));
    }
  }

  private startActorConversation(
    room: RoomSnapshot,
    source: Actor,
    target: Actor,
    memoryToShare?: ActorMemory,
  ): void {
    const nowMs = Number(this.getFlag<number>('timeMs') ?? 0);
    const memory = memoryToShare ?? chooseShareableMemory(source);
    const lines = memory
      ? [
          { speakerId: source.id, text: `Did you hear that ${memory.summary}?` },
          { speakerId: target.id, text: this.actorRumorResponse(target, memory) },
          { speakerId: source.id, text: 'Okay, bye.' },
        ]
      : this.casualConversationLines(source, target);
    const id = `conversation:${source.id}:${target.id}:${nowMs}`;
    const runtime = (partnerId: string): ActorConversationRuntime => ({
      id,
      partnerId,
      lines,
      nextLineIndex: 1,
      nextLineAtMs: nowMs + 1_900,
      endsAtMs: nowMs + lines.length * 2_000 + 800,
    });
    this.markCasualActorConversation(room.id, source.id, target.id);
    if (memory) {
      this.shareActorGossip(room, source, target.id, memory);
    }
    this.actors.recordActorTelemetry('actor.conversation_started', source.id, 'conversation', {
      conversationId: id,
      partnerId: target.id,
      sharedMemoryId: memory?.id,
    });
    this.actors.recordActorTelemetry('actor.conversation_started', target.id, 'conversation', {
      conversationId: id,
      partnerId: source.id,
      sharedMemoryId: memory?.id,
    });
    this.actors.registry.update(source.id, (actor) => ({
      ...actor,
      speech: this.createActorSpeech(lines[0]!.text, 'social', target.id, 1_700),
      flags: {
        ...actor.flags,
        actorConversation: runtime(target.id),
      },
    }));
    this.actors.registry.update(target.id, (actor) => ({
      ...actor,
      flags: {
        ...actor.flags,
        actorConversation: runtime(source.id),
      },
    }));
    this.actors.setActivity(
      source.id,
      {
        kind: 'talking',
        source: 'social',
        targetActorId: target.id,
        startedAtRoomNumber: this.getRoomsVisitedCount(),
      },
      'conversation',
    );
    this.actors.setActivity(
      target.id,
      {
        kind: 'talking',
        source: 'social',
        targetActorId: source.id,
        startedAtRoomNumber: this.getRoomsVisitedCount(),
      },
      'conversation',
    );
  }

  private advanceActorConversations(roomId: string): void {
    const nowMs = Number(this.getFlag<number>('timeMs') ?? 0);
    for (const actor of this.actors.registry.getByRoom(roomId)) {
      if (actor.presence?.roomId !== roomId) {
        continue;
      }
      const conversation = this.getActorConversationRuntime(actor);
      if (!conversation) {
        continue;
      }
      const partner = this.actors.getActor(conversation.partnerId);
      if (
        !this.canActorCasuallySocialize(actor) ||
        (partner && !this.canActorCasuallySocialize(partner))
      ) {
        this.finishActorConversation(actor.id, 'conversation-interrupted');
        continue;
      }
      if (
        conversation.endsAtMs <= nowMs ||
        conversation.nextLineIndex >= conversation.lines.length
      ) {
        this.finishActorConversation(actor.id, 'conversation-ended');
        continue;
      }
      if (conversation.nextLineAtMs > nowMs) {
        continue;
      }
      const line = conversation.lines[conversation.nextLineIndex];
      if (!line) {
        this.finishActorConversation(actor.id, 'conversation-ended');
        continue;
      }
      for (const participantId of [actor.id, conversation.partnerId]) {
        this.actors.registry.update(participantId, (participant) => {
          const currentConversation = this.getActorConversationRuntime(participant);
          if (!currentConversation || currentConversation.id !== conversation.id) {
            return participant;
          }
          return {
            ...participant,
            speech:
              participant.id === line.speakerId
                ? this.createActorSpeech(line.text, 'social', currentConversation.partnerId, 1_700)
                : undefined,
            flags: {
              ...participant.flags,
              actorConversation: {
                ...currentConversation,
                nextLineIndex: currentConversation.nextLineIndex + 1,
                nextLineAtMs: nowMs + 1_900,
              },
            },
          };
        });
        const updated = this.actors.getActor(participantId);
        if (updated) {
          const currentConversation = this.getActorConversationRuntime(updated);
          this.actors.setActivity(
            participantId,
            {
              kind: 'talking',
              source: 'social',
              targetActorId: currentConversation?.partnerId,
              startedAtRoomNumber: this.getRoomsVisitedCount(),
            },
            'conversation',
          );
        }
      }
    }
  }

  private finishActorConversation(actorId: string, reason = 'conversation-ended'): void {
    const actor = this.actors.getActor(actorId);
    const conversation = actor ? this.getActorConversationRuntime(actor) : undefined;
    const participantIds = conversation ? [actorId, conversation.partnerId] : [actorId];
    for (const participantId of participantIds) {
      const participant = this.actors.getActor(participantId);
      const participantConversation = participant
        ? this.getActorConversationRuntime(participant)
        : undefined;
      if (conversation && participantConversation?.id !== conversation.id) {
        continue;
      }
      this.actors.registry.update(participantId, (actor) => {
        const flags = { ...actor.flags };
        delete flags.actorConversation;
        return {
          ...actor,
          flags,
          speech: actor.speech?.category === 'social' ? undefined : actor.speech,
        };
      });
      this.actors.recordActorTelemetry('actor.conversation_ended', participantId, reason, {
        conversationId: conversation?.id,
        partnerId: participantId === actorId ? conversation?.partnerId : actorId,
      });
      this.actors.resumeGoal(participantId);
    }
  }

  private getActorConversationRuntime(actor: Actor): ActorConversationRuntime | undefined {
    const value = actor.flags.actorConversation;
    if (!value || typeof value !== 'object') {
      return undefined;
    }
    const candidate = value as Partial<ActorConversationRuntime>;
    if (
      typeof candidate.id === 'string' &&
      typeof candidate.partnerId === 'string' &&
      Array.isArray(candidate.lines) &&
      typeof candidate.nextLineIndex === 'number' &&
      typeof candidate.nextLineAtMs === 'number' &&
      typeof candidate.endsAtMs === 'number'
    ) {
      return candidate as ActorConversationRuntime;
    }
    return undefined;
  }

  private casualConversationLines(
    source: Actor,
    target: Actor,
  ): Array<{ speakerId: string; text: string }> {
    const link = source.relationships.find((entry) => entry.actorId === target.id);
    if (link?.relationship === 'family') {
      return [
        { speakerId: source.id, text: 'Morning, family.' },
        { speakerId: target.id, text: 'Morning.' },
      ];
    }
    if ((link?.strength ?? 0) >= 50) {
      return [
        { speakerId: source.id, text: 'Busy today?' },
        { speakerId: target.id, text: 'Always.' },
      ];
    }
    return [
      { speakerId: source.id, text: 'Morning.' },
      { speakerId: target.id, text: 'Morning.' },
    ];
  }

  private actorRumorResponse(actor: Actor, memory: ActorMemory): string {
    if (actor.memory.some((entry) => entry.summary === memory.summary)) {
      return 'I heard.';
    }
    if (actor.mood.fear >= 35 || memory.tags.includes('crime') || memory.tags.includes('raid')) {
      return 'Oh no.';
    }
    if (actor.mood.anger >= 35) {
      return 'Figures.';
    }
    return this._rng() < 0.5 ? "You're kidding." : 'Who told you?';
  }

  private isConversationTooClose(roomId: string, position: Vector2Like | undefined): boolean {
    if (!position) {
      return false;
    }
    const nowMs = Number(this.getFlag<number>('timeMs') ?? 0);
    const key = `actors.casualConversationHotspots.${roomId}`;
    const hotspots = this.getFlag<Array<{ x: number; y: number; expiresAtMs: number }>>(key) ?? [];
    const liveHotspots = hotspots.filter((hotspot) => hotspot.expiresAtMs > nowMs);
    if (liveHotspots.length !== hotspots.length) {
      this.setFlag(key, liveHotspots.length > 0 ? liveHotspots : undefined);
    }
    return liveHotspots.some(
      (hotspot) => manhattanDistance(position, { x: hotspot.x, y: hotspot.y }) <= 7,
    );
  }

  private createActorSpeech(
    text: string,
    category: ActorSpeechBubble['category'],
    targetActorId?: string,
    durationMs?: number,
  ): ActorSpeechBubble {
    const nowMs = Number(this.getFlag<number>('timeMs') ?? 0);
    const lifetime = durationMs ?? Math.max(2_000, Math.min(4_000, 1_600 + text.length * 35));
    return {
      text,
      category,
      targetActorId,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      expiresAtRoomNumber: this.getRoomsVisitedCount() + 1,
      createdAtMs: nowMs,
      expiresAtMs: nowMs + lifetime,
    };
  }

  private maybeTriggerRadiantActorBark(
    actor: Actor,
    roomId: string,
    actorPosition: Vector2Like,
    playerPosition: Vector2Like,
    atmosphere: AtmosphereState,
  ): void {
    if (!actorCanSpeakNow(actor)) {
      return;
    }
    if (actor.speech?.category && actor.speech.category !== 'ambient') {
      return;
    }
    const nowMs = Number(this.getFlag<number>('timeMs') ?? 0);
    const distance = manhattanDistance(actorPosition, playerPosition);
    const inRange = distance <= 4;
    const wasInRange = actor.flags.ambientBarkPlayerNearby === true;
    if (!inRange) {
      if (wasInRange) {
        this.actors.registry.update(actor.id, (current) => ({
          ...current,
          flags: { ...current.flags, ambientBarkPlayerNearby: false },
        }));
      }
      return;
    }
    if (wasInRange) {
      return;
    }
    const actorCooldown = Number(actor.flags.ambientBarkCooldownUntilMs ?? 0);
    const roomCooldown = Number(this.getFlag<number>(`actors.ambientBarkCooldown.${roomId}`) ?? 0);
    if (actorCooldown > nowMs || roomCooldown > nowMs) {
      this.actors.registry.update(actor.id, (current) => ({
        ...current,
        flags: { ...current.flags, ambientBarkPlayerNearby: true },
      }));
      return;
    }
    const bark = selectActorRadiantBark(actor, {
      roomNumber: this.getRoomsVisitedCount(),
      atmosphere,
      civic: this.getActorCivicConversationContext(actor),
      nowMs,
      random: this._rng,
    });
    this.actors.registry.update(actor.id, (current) => ({
      ...current,
      speech: bark ?? current.speech,
      flags: {
        ...current.flags,
        ambientBarkPlayerNearby: true,
        ambientBarkCooldownUntilMs: bark ? nowMs + 45_000 : nowMs + 8_000,
      },
    }));
    if (bark) {
      this.setFlag(`actors.ambientBarkCooldown.${roomId}`, nowMs + 6_000);
    }
  }

  private shareActorGossip(
    room: RoomSnapshot,
    sourceActor: Actor,
    targetActorId: string,
    memory: ActorMemory,
  ): void {
    const target = this.actors.getActor(targetActorId);
    if (!target || target.hostility === 'dead' || target.health?.state === 'dead') {
      return;
    }
    const eventId = `actor-gossip:${sourceActor.id}:${target.id}:${memory.id}`;
    if (
      target.memory.some(
        (entry) =>
          entry.eventId === eventId ||
          (entry.source === 'heard' &&
            entry.summary === memory.summary &&
            entry.tags.includes('gossip')),
      )
    ) {
      return;
    }
    const event = this.actors.emitWorldEvent({
      type: 'actor-rumor-shared',
      roomId: room.id,
      sourceActorId: sourceActor.id,
      targetActorIds: [target.id],
      witnessActorIds: [],
      severity: Math.max(8, Math.min(30, Math.floor(memory.intensity * 0.75))),
      loudness: 2,
      tags: [...new Set([...memory.tags, 'gossip', 'actor-talk'])],
      summary: `${sourceActor.displayName} quietly shared a rumor with ${target.displayName}: ${memory.summary}`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: {
        sourceMemoryId: memory.id,
      },
    });
    this.actors.registry.update(target.id, (current) => ({
      ...current,
      memory: current.memory.map((entry) =>
        entry.id === `memory:${event.id}:${target.id}`
          ? {
              ...entry,
              source: 'heard' as const,
              summary: memory.summary,
              tags: [...new Set([...entry.tags, 'rumor', 'gossip'])],
            }
          : entry,
      ),
    }));
    this.actors.recordActorTelemetry('actor.rumor_shared', sourceActor.id, 'conversation-rumor', {
      targetActorId: target.id,
      sourceMemoryId: memory.id,
      eventId: event.id,
    });
  }

  private canNpcBodyStandAt(
    room: RoomSnapshot,
    body: NpcBodyState,
    position: Vector2Like,
  ): boolean {
    if (
      position.x < 1 ||
      position.x >= this.config.grid.cols - 1 ||
      position.y < 1 ||
      position.y >= this.config.grid.rows - 1
    ) {
      return false;
    }
    const tile = room.layout[position.y]?.[position.x];
    if (
      !tile ||
      this.construction.isCreatureSolid(room, position.x, position.y) ||
      tile === '~' ||
      tile === 'S' ||
      isBlockingTownTile(tile)
    ) {
      return false;
    }
    const actor = body.actorId ? this.actors.getActor(body.actorId) : undefined;
    if (
      actor?.goal?.kind === 'seekPlayer' ||
      (actor?.goal?.roomId && actor.goal.roomId !== room.id) ||
      (actor?.goal?.roomId === room.id && actor.goal.targetPosition)
    ) {
      return true;
    }
    if (
      Math.abs(position.x - body.anchor.x) > body.wanderRadius ||
      Math.abs(position.y - body.anchor.y) > body.wanderRadius
    ) {
      return false;
    }
    return true;
  }

  private syncHostileNpcBodiesFromEnemies(roomId: string): void {
    for (const enemy of this.enemies.getEnemiesInRoom(roomId)) {
      const relationshipId = this.getRelationshipIdFromHostileNpc(enemy.id);
      if (!relationshipId) {
        continue;
      }
      const body = this.npcBodies.get(relationshipId);
      if (body) {
        body.position = { ...enemy.position };
        body.roomId = roomId;
        this.storeNpcBody(body);
      }
      this.syncActorFromHostileEnemy(enemy);
    }
  }

  private readonly appliedTownRuntime = new WeakMap<
    RoomSnapshot,
    { signature: string; town: TownStructure }
  >();

  private townRuntimeSignature(town: TownStructure): string {
    return JSON.stringify([
      this.localPlayerId,
      this.getFlag(`town.runtime.${town.id}`),
      (town.gates ?? []).map((gate) => this.getFlag(this.townGateFlagKey(town.id, gate))),
    ]);
  }

  private applyTownRuntimeToRoom(room: RoomSnapshot): void {
    if (!room.town) {
      return;
    }
    const pending = this.getFlag<Record<string, string[]>>('custom.roadCrimeReports');
    const reports = pending?.[room.town.id] ?? [];
    if (reports.length > 0) {
      let town = this.applyTownRuntimeState(room.town);
      for (let index = 0; index < reports.length; index++) {
        town = applyTownCrime(town, {
          kind: 'theft',
          witnessed: true,
          severity: 1,
          roomId: room.id,
        });
      }
      this.saveTownRuntimeState(town);
      this.world.updateTown(town);
      room.town = town;
      const remaining = { ...pending };
      delete remaining[town.id];
      this.setFlag('custom.roadCrimeReports', remaining);
    }
    const cached = this.appliedTownRuntime.get(room);
    const signature = this.townRuntimeSignature(room.town);
    if (!cached || cached.town !== room.town || cached.signature !== signature)
      room.town = this.applyTownRuntimeState(room.town);
    const civic = this.getTownCivicState(room.town);
    const atmosphere = this.getAtmosphereState();
    if (this.civic.shouldResolve(civic, atmosphere.worldDay, atmosphere.dayPhase)) {
      this.resolveDueMayoralElectionForTown(room.town, atmosphere);
      room.town = this.applyTownRuntimeState(room.town);
    }
    this.normalizeTownQuestBoardTiles(room);
    this.openTownGateTiles(room);
    if (room.town.discoveredGuild) {
      this.addGuildGratePortal(room);
    }
    this.appliedTownRuntime.set(room, {
      signature: this.townRuntimeSignature(room.town),
      town: room.town,
    });
  }

  private normalizeTownQuestBoardTiles(room: RoomSnapshot): void {
    const district = room.town?.districtByRoomId?.[room.id];
    if (district !== 'square' && district !== 'townCenter') {
      return;
    }
    const centerX = Math.floor(this.config.grid.cols / 2);
    const centerY = Math.floor(this.config.grid.rows / 2);
    const layout = room.layout.map((row) => row.split(''));
    if (layout[centerY]?.[centerX] === 'N') {
      layout[centerY][centerX] = 'E';
    }
    const board = {
      x: Math.min(this.config.grid.cols - 2, centerX + 7),
      y: Math.max(1, centerY - 3),
    };
    if (layout[board.y]?.[board.x] && layout[board.y][board.x] !== 'G') {
      layout[board.y][board.x] = 'D';
    }
    const nextLayout = layout.map((row) => row.join(''));
    if (nextLayout.some((row, index) => row !== room.layout[index])) room.layout = nextLayout;
  }

  private openTownGateTiles(room: RoomSnapshot): void {
    const town = room.town;
    if (!town) {
      return;
    }
    for (const gate of town.gates ?? []) {
      if (
        (gate.townRoomId === room.id || gate.approachRoomId === room.id) &&
        this.isTownGateOpen(town, gate)
      ) {
        this.openTownGateBarrierTiles(room, gate);
      }
    }
  }

  private openTownGateBarrierTiles(room: RoomSnapshot, gate: TownGate): void {
    if (gate.townRoomId !== room.id && gate.approachRoomId !== room.id) {
      return;
    }
    const layout = room.layout.map((row) => row.split(''));
    const perspective = gate.townRoomId === room.id ? 'inside' : 'outside';
    const side = perspective === 'inside' ? gate.side : this.oppositeSide(gate.side);
    const carve = (x: number, y: number): void => {
      if (layout[y]?.[x] === 'x' || layout[y]?.[x] === 'o') {
        layout[y][x] = '.';
      }
    };
    for (const cell of townGateFootprintCells({
      side,
      cols: this.config.grid.cols,
      rows: this.config.grid.rows,
    })) {
      carve(cell.x, cell.y);
    }
    const nextLayout = layout.map((row) => row.join(''));
    if (nextLayout.some((row, index) => row !== room.layout[index])) room.layout = nextLayout;
  }

  private addGuildGratePortal(room: RoomSnapshot): void {
    const town = room.town;
    if (!town?.discoveredGuild) {
      return;
    }
    const district = town.districtByRoomId[room.id];
    if (district !== 'backAlley') {
      return;
    }
    const centerX = Math.floor(this.config.grid.cols / 2);
    const centerY = Math.floor(this.config.grid.rows / 2);
    const grate = { x: Math.max(1, centerX - 5), y: centerY };
    const row = room.layout[grate.y];
    if (row?.[grate.x] && row[grate.x] !== LAYER_ENTRANCE_TILE)
      room.layout[grate.y] = row.slice(0, grate.x) + LAYER_ENTRANCE_TILE + row.slice(grate.x + 1);
    const destRoomId = this.getTownGuildInteriorRoomId(town.id);
    const portals = room.portals.filter((portal) => portal.x !== grate.x || portal.y !== grate.y);
    if (portals.length !== room.portals.length) room.portals = portals;
    const entrance: LayerEntrance = {
      id: `town:${town.id}:guild-grate`,
      layerId: destRoomId,
      parentRoomId: room.id,
      x: grate.x,
      y: grate.y,
      kind: 'townInterior',
      templateId: 'thievesGuild',
      label: 'Thieves Guild grate',
      discovered: true,
      returnPosition: { ...grate },
      tile: LAYER_ENTRANCE_TILE,
    };
    const existing = room.layerEntrances?.find((entry) => entry.id === entrance.id);
    if (existing?.layerId === destRoomId && existing.discovered && !existing.locked) return;
    room.layerEntrances = [
      ...(room.layerEntrances ?? []).filter((entry) => entry.id !== entrance.id),
      entrance,
    ];
    this.world.registerLayerEntrance(entrance);
  }

  private getTownGuildInteriorRoomId(townId: string): string {
    return `layer:townInterior:${townId}:thievesGuild`;
  }

  private oppositeSide(
    side: 'north' | 'south' | 'east' | 'west',
  ): 'north' | 'south' | 'east' | 'west' {
    switch (side) {
      case 'north':
        return 'south';
      case 'south':
        return 'north';
      case 'east':
        return 'west';
      case 'west':
        return 'east';
    }
  }

  private townGateFlagKey(townId: string, gate: TownGate): string {
    return `town.gateOpened.${townId}.${gate.id}`;
  }

  private isTownGateOpen(town: TownStructure, gate: TownGate): boolean {
    return (
      gate.state === 'open' || Boolean(this.getFlag<boolean>(this.townGateFlagKey(town.id, gate)))
    );
  }

  private getTownGateInteractionTiles(side: TownGateSide): Array<{ x: number; y: number }> {
    const centerX = Math.floor(this.config.grid.cols / 2);
    const centerY = Math.floor(this.config.grid.rows / 2);
    const gateTiles = townGateFootprintCells({
      side,
      cols: this.config.grid.cols,
      rows: this.config.grid.rows,
    });
    switch (side) {
      case 'north':
        return [...gateTiles, { x: centerX + 2, y: 3 }];
      case 'south':
        return [...gateTiles, { x: centerX + 2, y: this.config.grid.rows - 4 }];
      case 'west':
        return [...gateTiles, { x: 3, y: centerY + 2 }];
      case 'east':
        return [...gateTiles, { x: this.config.grid.cols - 4, y: centerY + 2 }];
    }
  }

  private patchTownGateInCachedRooms(town: TownStructure, gateId: string): void {
    const gate = (town.gates ?? []).find((entry) => entry.id === gateId);
    if (!gate) {
      return;
    }
    for (const room of this.world.snapshot().values()) {
      if (room.town?.id !== town.id) continue;
      if (room.id !== gate.townRoomId && room.id !== gate.approachRoomId) continue;
      room.town = {
        ...town,
        districtByRoomId: { ...town.districtByRoomId, [room.id]: town.districtByRoomId[room.id] },
      };
      this.openTownGateBarrierTiles(room, gate);
    }
  }

  private guildInitiationStartedFlagKey(townId: string): string {
    return `town.guildInitiation.started.${townId}`;
  }

  private guildInitiationPickpocketsFlagKey(townId: string): string {
    return `town.guildInitiation.pickpockets.${townId}`;
  }

  private guildInitiationCompleteFlagKey(townId: string): string {
    return `town.guildInitiation.complete.${townId}`;
  }

  getApple(roomId: string): AppleSnapshot | null {
    if (this.replicaSnapshot) return this.replicaSnapshot.viewport.rooms[roomId]?.apples ?? null;
    return this.apples.getSnapshot(roomId);
  }

  getSnakeBody(): readonly Vector2Like[] {
    return this.isRaccoonMode()
      ? getRaccoonRenderableBody(this.snake.bodySegments)
      : this.snake.bodySegments;
  }

  createDeathDebugSnapshot(reason?: StepResult['deathReason'] | string | null): DeathDebugSnapshot {
    const death = this.getFlag<{
      world?: Vector2Like;
      local?: Vector2Like;
      roomId?: string;
      tile?: string;
      direction?: Vector2Like;
    }>('internal.lastDeathPosition');
    const selfCollision = this.getFlag<DeathDebugSnapshot['selfCollision']>(
      'internal.lastSelfCollision',
    );
    const fallbackHead = this.snake.bodySegments[0] ?? { x: 0, y: 0 };
    const fallbackRoomId = this.snake.currentRoomId;
    const roomId = death?.roomId ?? fallbackRoomId;
    const [roomX = 0, roomY = 0, roomZ = 0] = roomId.split(',').map(Number);
    const world = death?.world ?? fallbackHead;
    const local = death?.local ?? {
      x: world.x - roomX * this.config.grid.cols,
      y: world.y - roomY * this.config.grid.rows,
    };
    const room = this.world.getRoom(roomId);
    const tile = death?.tile ?? room.layout[local.y]?.[local.x];
    const rooms: DeathDebugRoomSnapshot[] = [];
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        const neighborId = `${roomX + dx},${roomY + dy},${roomZ}`;
        const neighbor = this.world.getRoom(neighborId);
        rooms.push({
          roomId: neighbor.id,
          biomeId: neighbor.biomeId,
          biomeTitle: neighbor.biomeTitle,
          layout: neighbor.layout,
        });
      }
    }
    return {
      reason,
      roomId,
      world,
      local,
      tile,
      direction: death?.direction ?? this.snake.directionVector,
      selfCollision,
      rooms,
    };
  }

  // Map support: expose generated rooms on the current Z level
  getGeneratedRooms(levelZ?: number): string[] {
    const all = Array.from(this.world.snapshot().keys());
    const z = levelZ ?? Number(this.snake.currentRoomId.split(',')[2] ?? 0);
    return all.filter((id) => Number(id.split(',')[2] ?? 0) === z);
  }

  getDirection(): Vector2Like {
    return this.snake.directionVector;
  }

  getManeuverState() {
    return this.maneuvers.getState();
  }

  getManeuverOfferForCurrentTown(): { id: ManeuverId; trainerId: string } | null {
    const town = this.getCurrentRoom().town;
    if (!town) {
      return null;
    }
    const trainerId = `town:${town.id}:physical-trainer`;
    const discoveryIndex = this.maneuvers.ensureTrainerDiscovered(trainerId);
    this.persistManeuverState();
    return {
      id: getManeuverTrainerAssignment(town.id, discoveryIndex),
      trainerId,
    };
  }

  buyManeuverFromCurrentTrainer(equipAfterPurchase = false): {
    ok: boolean;
    message: string;
    color: string;
    id?: ManeuverId;
  } {
    const offer = this.getManeuverOfferForCurrentTown();
    if (!offer) {
      return {
        ok: false,
        message: 'Physical Trainers teach only in human towns.',
        color: '#ff6b6b',
      };
    }
    const definition = getManeuverDefinition(offer.id);
    if (this.maneuvers.hasLearned(offer.id)) {
      this.maneuvers.equip(offer.id);
      this.persistManeuverState();
      getDebugBus()?.emit({
        type: 'purchase.completed',
        category: 'progression',
        verbosity: 'normal',
        roomId: this.snake.currentRoomId,
        data: {
          kind: 'maneuver-equip-existing',
          itemId: offer.id,
          itemName: definition.name,
          costScore: 0,
          equipped: true,
        },
      });
      return {
        ok: true,
        id: offer.id,
        message: `${definition.name} equipped. Shared cooldown stays put, capisce?`,
        color: '#9ad1ff',
      };
    }
    if (this.getScore() < MANEUVER_PRICE_SCORE) {
      return {
        ok: false,
        id: offer.id,
        message: `${definition.name} training costs ${MANEUVER_PRICE_SCORE} score.`,
        color: '#ff6b6b',
      };
    }
    this.addScore(-MANEUVER_PRICE_SCORE);
    this.maneuvers.markTrainerDiscovered(offer.trainerId);
    const learned = this.maneuvers.learn(offer.id);
    if (!learned.autoEquipped && equipAfterPurchase) {
      this.maneuvers.equip(offer.id);
    }
    this.persistManeuverState();
    getDebugBus()?.emit({
      type: 'purchase.completed',
      category: 'progression',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        kind: 'maneuver-training',
        itemId: offer.id,
        itemName: definition.name,
        trainerId: offer.trainerId,
        costScore: MANEUVER_PRICE_SCORE,
        equipped: learned.autoEquipped || equipAfterPurchase,
        autoEquipped: learned.autoEquipped,
      },
    });
    return {
      ok: true,
      id: offer.id,
      message: learned.autoEquipped
        ? `${definition.name} learned and equipped. Hit Shift when the moment gets spicy.`
        : equipAfterPurchase
          ? `${definition.name} learned and equipped.`
          : `${definition.name} learned. Equip it from Maneuvers when you're ready.`,
      color: '#5dd6a2',
    };
  }

  equipManeuver(id: ManeuverId): { ok: boolean; message: string; color: string } {
    if (!this.maneuvers.equip(id)) {
      return { ok: false, message: 'Learn that maneuver before equipping it.', color: '#ff6b6b' };
    }
    this.persistManeuverState();
    return {
      ok: true,
      message: `${getManeuverDefinition(id).name} equipped.`,
      color: '#9ad1ff',
    };
  }

  unlockAllManeuversForCheat(): { learnedCount: number; equippedId: ManeuverId | null } {
    const result = this.maneuvers.learnAll();
    this.persistManeuverState();
    return result;
  }

  getScore(): number {
    return this.snake.score;
  }

  setScore(score: number): void {
    this.snake.score = Math.max(0, Math.floor(Number(score) || 0));
  }

  addScore(amount: number, category?: ScoreCategory, transactionId?: string): void {
    const previousScore = this.snake.score;
    const previousProgression = getLevelProgressionView(this.levelProgression);
    const normalized =
      category === undefined ? amount : normalizeScore(amount, category, this.normalizationState);
    const multiplier = this.getArtifactScoreMultiplier();
    const adjusted =
      normalized > 0 && multiplier > 1
        ? Math.max(1, Math.ceil(normalized * multiplier))
        : normalized;
    this.snake.addScore(adjusted);
    if (adjusted > 0) {
      const result = addLifetimeScore(this.levelProgression, adjusted);
      this.levelProgression = result.state;
      const currentProgression = getLevelProgressionView(this.levelProgression);
      getDebugBus()?.emit({
        type: 'progression.xp_gained',
        category: 'progression',
        verbosity: 'normal',
        roomId: this.snake.currentRoomId,
        transactionId,
        data: {
          source: category ?? 'score',
          amount: adjusted,
          scoreDelta: adjusted,
          xpDelta: adjusted,
          previousXP: previousProgression.lifetimeScore,
          newXP: currentProgression.lifetimeScore,
          previousLevel: previousProgression.level,
          newLevel: currentProgression.level,
          previousScore,
          newScore: this.snake.score,
        },
      });
      if (result.levelUp) {
        this.specialStats.grantUnspentPoints(result.levelUp.levelsGained);
        getDebugBus()?.emit({
          type: 'progression.level_up',
          category: 'progression',
          verbosity: 'normal',
          roomId: this.snake.currentRoomId,
          transactionId,
          data: {
            source: category ?? 'score',
            previousLevel: previousProgression.level,
            newLevel: result.levelUp.level,
            levelsGained: result.levelUp.levelsGained,
            resultingStatChanges: {
              unspentPointsGained: result.levelUp.levelsGained,
            },
          },
        });
        this.levelUpCallback?.(result.levelUp);
      }
    }
  }

  grantScore(amount: number): void {
    this.addScore(amount);
  }

  getArtifactViews(): ArtifactView[] {
    return this.getRunArtifacts().map(toArtifactView);
  }

  getSpecialStatsView(): SpecialStatsView {
    // Replica reads return the projection reference; the read-replica guard
    // view detaches results at the boundary. A second internal structuredClone
    // per call only cost time and garbage on HUD paths.
    if (this.replicaSnapshot?.clientState) return this.replicaSnapshot.clientState.special;
    const room = this.getCurrentRoom();
    return this.specialStats.getSpecialStatsView(
      {
        score: this.getScore(),
        apples: this.config.apples,
        fish: getFishByBiome(room.biomeId),
        isWaterTile: this.isHeadOnWaterTile(),
      },
      getLevelProgressionView(this.levelProgression),
    );
  }

  setLevelUpCallback(callback?: (result: LevelUpResult) => void): void {
    this.levelUpCallback = callback;
  }

  previewSpecialStatChange(statId: SpecialStatId, delta: number): boolean {
    const changed =
      delta > 0
        ? this.specialStats.previewIncrease(statId)
        : delta < 0
          ? this.specialStats.previewDecrease(statId)
          : false;
    return changed;
  }

  applySpecialStatPreview(): void {
    this.specialStats.applyPreview();
    this.refreshPlayerMaxHealth();
  }

  resetSpecialStatPreview(): void {
    this.specialStats.resetPreview();
  }

  setAllSpecialStatsToMax(): void {
    this.specialStats.setAllStats(10);
    this.refreshPlayerMaxHealth();
  }

  getFishingSpecialModifiers() {
    return this.specialStats.getFishingModifiers();
  }

  updateAtmosphere(deltaMs: number): AtmosphereState {
    const before = this.atmosphere.getState();
    const after = this.atmosphere.update(deltaMs, (duration, climate) => {
      if (climate.dayPhase === 'dawn') this.tickFarmDawn(climate.worldDay);
      this.farming.advance(duration, climate, (roomId, cell) => ({
        greenhouse:
          (roomId === HOUSE_ROOM_ID && cell.substrate === 'artificial') ||
          farmShelter(this.construction, roomId, cell).greenhouse,
      }));
    });
    if (after.dayPhase !== before.dayPhase || after.worldDay !== before.worldDay) {
      this.actors.markSchedulesDirty();
      this.handleWorldTimeTransition(before, after);
    }
    return after;
  }

  private handleWorldTimeTransition(before: AtmosphereState, after: AtmosphereState): void {
    if (before.dayPhase === after.dayPhase && before.worldDay === after.worldDay) {
      return;
    }
    this.resolveDueMayoralElections(after);
  }

  private resolveDueMayoralElections(after: AtmosphereState): void {
    for (const runtime of this.createTownRuntimeStore().list()) {
      const town = this.findTownById(runtime?.townId);
      if (!town) {
        continue;
      }
      this.resolveDueMayoralElectionForTown(town, after);
    }
  }

  private resolveDueMayoralElectionForTown(
    town: TownStructure,
    atmosphere: AtmosphereState,
  ): TownCivicState {
    const civic = this.getTownCivicState(town);
    if (!this.civic.shouldResolve(civic, atmosphere.worldDay, atmosphere.dayPhase)) {
      return civic;
    }
    this.ensureActorsForTown(town.id);
    const voters = this.actors.getActorsForTown(town.id).map((actor) => ({
      actor,
      knowledge: this.getCivicVoterKnowledge(actor),
    }));
    const resolved = this.civic.resolveElection({
      town,
      civic,
      voters,
      worldDay: atmosphere.worldDay,
    });
    this.updateTownCivicState(town, resolved.civic);
    if (resolved.result) {
      const platform = getMayoralPlatform(resolved.result.platformId);
      const message =
        resolved.result.winner.kind === 'player'
          ? `Election result: you won ${town.name} Mayor, ${resolved.result.playerVotes}-${resolved.result.incumbentVotes}. ${platform.label} is now enacted.`
          : `Election result: the incumbent held ${town.name}, ${resolved.result.incumbentVotes}-${resolved.result.playerVotes}.`;
      this.emitWorldEvent({
        type: 'mayoral-election-result',
        roomId: town.entranceRoomId,
        severity: 40,
        loudness: 55,
        tags: ['town', 'civic', 'campaign', 'election-result', resolved.result.platformId],
        summary: message,
        createdAtRoomNumber: this.getRoomsVisitedCount(),
        data: { townId: town.id, result: resolved.result },
      });
      this.setFlag('ui.questInteraction', { message });
    }
    return resolved.civic;
  }

  private ensureActorsForTown(townId: string): void {
    for (const room of this.world.snapshot().values()) {
      if (room.town?.id === townId) {
        this.ensureActorsFromRoomContent(room);
      }
    }
  }

  private getCivicVoterKnowledge(actor: Actor): {
    playerGuildAffiliation: PlayerGuildAffiliationKnowledge;
  } {
    const hasExplicitMemberMemory = actor.memory.some(
      (memory) =>
        memory.tags.includes('guild') &&
        memory.tags.includes('player') &&
        (memory.tags.includes('member') || memory.tags.includes('thieves-guild')),
    );
    const hasExplicitNotMemberMemory = actor.memory.some(
      (memory) =>
        memory.tags.includes('guild') &&
        memory.tags.includes('player') &&
        memory.tags.includes('not-member'),
    );
    if (hasExplicitMemberMemory) {
      return { playerGuildAffiliation: 'member' };
    }
    if (hasExplicitNotMemberMemory) {
      return { playerGuildAffiliation: 'not-member' };
    }
    return { playerGuildAffiliation: 'unknown' };
  }

  private getActorCivicConversationContext(
    actor: Actor,
  ): ActorCivicConversationContext | undefined {
    const town = this.findTownById(actor.townId);
    if (!town || !Array.isArray(town.residents) || !Array.isArray(town.buildings)) {
      return undefined;
    }
    const civic = this.getTownCivicState(town);
    const latestResult = civic.electionHistory[civic.electionHistory.length - 1];
    const activeElection = civic.activeElection;
    const tags: ActorCivicConversationContext['tags'] = [];
    if (civic.mayor.kind === 'actor' && civic.mayor.actorId === actor.id) {
      tags.push('actor-mayor');
    }
    if (civic.mayor.kind === 'player') {
      tags.push('player-mayor');
    }
    if (activeElection) {
      tags.push('active-election');
      if (activeElection.incumbentActorId === actor.id) {
        tags.push('running-against-actor');
      }
    }
    if (latestResult?.incumbentActorId === actor.id && latestResult.winner.kind === 'player') {
      tags.push('player-beat-actor', 'former-mayor');
    }
    if (latestResult?.winner.kind === 'actor' && latestResult.winner.actorId === actor.id) {
      tags.push('player-lost-to-actor');
    }
    const platformId =
      activeElection?.platformId ?? latestResult?.platformId ?? civic.enactedPlatformId;
    const currentMayorName =
      civic.mayor.kind === 'player'
        ? 'Snake'
        : civic.mayor.kind === 'actor'
          ? (this.actors.getActor(civic.mayor.actorId)?.displayName ?? 'the Mayor')
          : 'the Mayor';
    return {
      townId: town.id,
      townName: town.name,
      currentMayorName,
      platformLabel: platformId ? getMayoralPlatform(platformId).label : undefined,
      tags,
    };
  }

  getAtmosphereState(): AtmosphereState {
    // The scene refreshes atmosphere state every frame; the guard view's
    // per-call detach replaces the old per-call structuredClone here.
    if (this.replicaSnapshot?.clientState) return this.replicaSnapshot.clientState.atmosphere;
    return this.atmosphere.getState();
  }

  getCurrentInnServiceView(cost = 12): InnServiceView {
    const room = this.getCurrentRoom();
    const base = {
      roomId: room.id,
      cost,
      score: this.getScore(),
      label: 'Rest until dawn',
    };
    if (room.layer?.templateId !== 'tavern') {
      return {
        ...base,
        available: false,
        reason: 'You need to be inside a tavern to rest.',
      };
    }
    if (this.hasImmediateRestDanger(room)) {
      return {
        ...base,
        available: false,
        reason: 'Too dangerous to sleep right now.',
      };
    }
    if (this.getScore() < cost) {
      return {
        ...base,
        available: false,
        reason: `Tavern rest costs ${cost} score.`,
      };
    }
    return {
      ...base,
      available: true,
    };
  }

  async chooseCurrentInnRest(cost = 12): Promise<InnRestResult> {
    return this.restAtCurrentInnUntilDawn(cost);
  }

  async restAtCurrentInnUntilDawn(cost = 12): Promise<InnRestResult> {
    const room = this.getCurrentRoom();
    const beforeAtmosphere = this.getAtmosphereState();
    const scoreBefore = this.getScore();
    const healthBefore = this.getPlayerHealth().current;
    const refused = (
      message: string,
      refusedReason: NonNullable<InnRestResult['refusedReason']>,
    ): InnRestResult => ({
      ok: false,
      message,
      cost,
      elapsedMs: 0,
      startedPhase: beforeAtmosphere.dayPhase,
      endedPhase: beforeAtmosphere.dayPhase,
      phasesCrossed: [],
      weatherBefore: beforeAtmosphere.globalWeather,
      weatherAfter: beforeAtmosphere.globalWeather,
      worldDayBefore: beforeAtmosphere.worldDay,
      worldDayAfter: beforeAtmosphere.worldDay,
      scoreBefore,
      scoreAfter: scoreBefore,
      healthBefore,
      healthAfter: healthBefore,
      healed: 0,
      wellRested: false,
      refusedReason,
    });
    if (room.layer?.templateId !== 'tavern') {
      return refused('You need to be inside a tavern to rest.', 'not-inn');
    }
    if (this.getScore() < cost) {
      return refused(`Tavern rest costs ${cost} score.`, 'insufficient-score');
    }
    if (this.hasImmediateRestDanger(room)) {
      return refused('Too dangerous to sleep right now.', 'danger');
    }

    this.addScore(-cost);
    const phasesCrossed: DayPhase[] = [];
    let elapsedMs = 0;
    let previous = beforeAtmosphere;
    for (let guard = 0; guard < 80; guard += 1) {
      const next = this.updateAtmosphere(5_000);
      elapsedMs += 5_000;
      if (next.dayPhase !== previous.dayPhase || next.worldDay !== previous.worldDay) {
        phasesCrossed.push(next.dayPhase);
      }
      await this.actorClockStep(5_000);
      previous = next;
      if (next.dayPhase === 'dawn' && elapsedMs > 0) {
        break;
      }
    }
    const healed = this.healPlayer(1);
    const afterAtmosphere = this.getAtmosphereState();
    const healthAfter = this.getPlayerHealth().current;
    this.setFlag('inn.lastRestResult', {
      elapsedMs,
      phasesCrossed,
      weatherBefore: beforeAtmosphere.globalWeather,
      weatherAfter: afterAtmosphere.globalWeather,
      worldDayBefore: beforeAtmosphere.worldDay,
      worldDayAfter: afterAtmosphere.worldDay,
      scoreAfter: this.getScore(),
      healed,
    });
    this.setFlag('inn.wellRestedUntilRoom', this.getRoomsVisitedCount() + 6);
    const result: InnRestResult = {
      ok: true,
      message: this.formatInnRestMessage({
        phasesCrossed,
        weatherBefore: beforeAtmosphere.globalWeather,
        weatherAfter: afterAtmosphere.globalWeather,
        healed,
      }),
      cost,
      elapsedMs,
      startedPhase: beforeAtmosphere.dayPhase,
      endedPhase: afterAtmosphere.dayPhase,
      phasesCrossed,
      weatherBefore: beforeAtmosphere.globalWeather,
      weatherAfter: afterAtmosphere.globalWeather,
      worldDayBefore: beforeAtmosphere.worldDay,
      worldDayAfter: afterAtmosphere.worldDay,
      scoreBefore,
      scoreAfter: this.getScore(),
      healthBefore,
      healthAfter,
      healed,
      wellRested: true,
    };
    this.setFlag('ui.innRest', result);
    return result;
  }

  private hasImmediateRestDanger(room: RoomSnapshot): boolean {
    const parentRoomId = room.layer?.parentRoomId;
    if (this.isCurrentRoomRaidActive()) {
      return true;
    }
    if (
      parentRoomId &&
      this.factionEvents
        .getEventsForRoom(parentRoomId, 8)
        .some((event) => event.type === 'raid-active' && event.phase === 'active')
    ) {
      return true;
    }
    const head = this.snake.bodySegments[0];
    const headLocal = head ? this.worldToLocalInRoom(room.id, head) : undefined;
    return this.enemies.getEnemiesInRoom(room.id).some((enemy) => {
      if (!headLocal) {
        return true;
      }
      return (
        Math.abs(enemy.position.x - headLocal.x) + Math.abs(enemy.position.y - headLocal.y) <= 1
      );
    });
  }

  private formatInnRestMessage(args: {
    phasesCrossed: readonly DayPhase[];
    weatherBefore: GlobalWeather;
    weatherAfter: GlobalWeather;
    healed: number;
  }): string {
    const changes = [`rested through ${args.phasesCrossed.join(', ') || 'the quiet hours'}`];
    if (args.weatherBefore !== args.weatherAfter) {
      changes.push(`weather changed from ${args.weatherBefore} to ${args.weatherAfter}`);
    }
    if (args.healed > 0) {
      changes.push(`healed ${args.healed}`);
    }
    changes.push(`businesses are ${this.isTownBusinessOpenNow() ? 'open' : 'closed'}`);
    changes.push('well rested');
    return `Tavern rest complete: ${changes.join('; ')}.`;
  }

  forceAtmosphereWeather(weather: GlobalWeather): AtmosphereState {
    return this.atmosphere.forceWeather(weather);
  }

  getAtmosphereForRoom(room: RoomSnapshot = this.getCurrentRoom()): ResolvedAtmosphereView {
    // draw() resolves the room atmosphere on every draw; the guard view's
    // per-call detach replaces the old per-call structuredClone here.
    if (this.replicaSnapshot?.clientState) return this.replicaSnapshot.clientState.atmosphereView;
    const biome = getBiomeDefinition(room.biomeId);
    const shelterMode = this.getShelterModeForRoom(room);
    const shelteredConfig = {
      ...this.atmosphereConfig,
      shelterMode,
      visualParticlesEnabled:
        shelterMode === 'interior' ? false : this.atmosphereConfig.visualParticlesEnabled,
      dayNightTintEnabled:
        shelterMode === 'interior' ? false : this.atmosphereConfig.dayNightTintEnabled,
    };
    const atmosphere = resolveBiomeAtmosphere(biome, this.atmosphere.getState(), shelteredConfig);
    if (room.cave?.templateId === 'pitchBlackTreasure') {
      return {
        ...atmosphere,
        darkness: {
          ...atmosphere.darkness,
          level: 'pitchBlack',
          darknessAlpha: 0.92,
          visibleRadiusTiles: 3,
          lanternRecommended: true,
          debugReason: [...atmosphere.darkness.debugReason, 'pitch-black cave override +2.00'],
        },
        playerSummary: {
          ...atmosphere.playerSummary,
          lightLabel: 'Pitch Black',
        },
      };
    }
    return atmosphere;
  }

  private getShelterModeForRoom(room: RoomSnapshot): ShelterMode {
    if (room.id === '0,-1,0' || room.snakeMcDonalds) {
      return 'interior';
    }
    if (room.layer?.kind === 'townInterior') {
      return 'interior';
    }
    if (room.id.startsWith('cave:') || room.layer || room.cave) {
      return 'underground';
    }
    return 'exposed';
  }

  getSpecialGameplayModifiers(): SpecialGameplayModifiers {
    return this.specialStats.getGameplayModifiers();
  }

  applyStartingSpecialModifiers(modifiers: Readonly<Partial<Record<SpecialStatId, number>>>): void {
    this.specialStats.applyPermanentModifiers(modifiers);
  }

  refreshPlayerMaxHealth(): void {
    const specialGameplay = this.getSpecialGameplayModifiers();
    const currentMaxHealth = Number(this.getFlag<number>('player.maxHealth') ?? 3);
    const previousSpecialHeartBonus = Number(this.getFlag<number>('special.maxHeartBonus') ?? 0);
    const legacySkillHeartBonus = Math.max(0, currentMaxHealth - 3 - previousSpecialHeartBonus);
    const skillHeartBonus = Math.max(
      0,
      Number(this.getFlag<number>('player.skillMaxHeartBonus') ?? legacySkillHeartBonus),
    );
    const nextMaxHealth = Math.max(1, 3 + skillHeartBonus + specialGameplay.maxHeartBonus);
    const currentHealth = Number(this.getFlag<number>('player.health') ?? currentMaxHealth);
    this.setFlag('player.skillMaxHeartBonus', skillHeartBonus > 0 ? skillHeartBonus : undefined);
    this.setFlag(
      'special.maxHeartBonus',
      specialGameplay.maxHeartBonus !== 0 ? specialGameplay.maxHeartBonus : undefined,
    );
    this.setFlag('player.maxHealth', nextMaxHealth);
    if (currentHealth >= currentMaxHealth && nextMaxHealth > currentMaxHealth) {
      this.setFlag('player.health', nextMaxHealth);
      this.emitHealthDebug(
        'snake.health_changed',
        'max-health-refresh',
        currentHealth,
        nextMaxHealth,
        nextMaxHealth,
        { previousMaxHealth: currentMaxHealth },
      );
    } else if (currentHealth > nextMaxHealth) {
      this.setFlag('player.health', nextMaxHealth);
      this.emitHealthDebug(
        'snake.health_changed',
        'max-health-refresh',
        currentHealth,
        nextMaxHealth,
        nextMaxHealth,
        { previousMaxHealth: currentMaxHealth },
      );
    }
  }

  getRunArtifacts(): ArtifactDefinition[] {
    const ids = this.getFlag<string[]>('artifacts.run') ?? [];
    return ids
      .map((id) => getArtifactDefinition(id))
      .filter((artifact): artifact is ArtifactDefinition => Boolean(artifact));
  }

  addRunArtifact(artifactId: string): boolean {
    if (!getArtifactDefinition(artifactId)) {
      return false;
    }
    if (this.isArchipelagoModeActive() && AP_ARTIFACT_LOCATION_KEY_BY_ARTIFACT_ID[artifactId]) {
      this.queueArchipelagoLocalRewardCheck({ kind: 'artifact', id: artifactId });
      return true;
    }
    const ids = this.getFlag<string[]>('artifacts.run') ?? [];
    if (ids.includes(artifactId)) {
      return false;
    }
    this.setFlag('artifacts.run', [...ids, artifactId]);
    return true;
  }

  grantArtifact(artifactId: string): boolean {
    if (!getArtifactDefinition(artifactId)) {
      return false;
    }
    const ids = this.getFlag<string[]>('artifacts.run') ?? [];
    if (ids.includes(artifactId)) {
      return false;
    }
    this.setFlag('artifacts.run', [...ids, artifactId]);
    return true;
  }

  ensureArchipelagoDurableRewards(rewards: ArchipelagoDurableRewards): {
    inventory: number;
    cards: number;
    artifacts: number;
  } {
    let inventory = 0;
    for (const [itemId, targetCount] of Object.entries(rewards.inventory)) {
      const needed =
        Math.max(0, Math.floor(Number(targetCount) || 0)) - this.inventory.getItemCount(itemId);
      if (needed > 0) {
        this.grantInventoryItem(itemId, needed);
        inventory += needed;
      }
    }

    let cards = 0;
    const collection = this.getFlag<CardCollection>('cards.collection') ?? {};
    let nextCollection: CardCollection | null = null;
    for (const [cardId, targetCount] of Object.entries(rewards.cards)) {
      if (!getCardDefinition(cardId as CardId)) {
        continue;
      }
      const needed =
        Math.max(0, Math.floor(Number(targetCount) || 0)) -
        Math.max(0, Number(collection[cardId as CardId] ?? 0));
      if (needed > 0) {
        nextCollection = nextCollection ?? { ...collection };
        nextCollection[cardId as CardId] =
          Math.max(0, Number(nextCollection[cardId as CardId] ?? 0)) + needed;
        cards += needed;
      }
    }
    if (nextCollection) {
      this.setFlag('cards.collection', nextCollection);
    }

    let artifacts = 0;
    const artifactIds = this.getFlag<string[]>('artifacts.run') ?? [];
    const nextArtifactIds = new Set(artifactIds);
    for (const artifactId of rewards.artifacts) {
      if (!getArtifactDefinition(artifactId) || nextArtifactIds.has(artifactId)) {
        continue;
      }
      nextArtifactIds.add(artifactId);
      artifacts += 1;
    }
    if (artifacts > 0) {
      this.setFlag('artifacts.run', [...nextArtifactIds]);
    }

    return { inventory, cards, artifacts };
  }

  getArtifactTuning(): ArchaeologyTuning {
    const tuning: ArchaeologyTuning = this.specialStats.getArchaeologyTuning();
    for (const artifact of this.getRunArtifacts()) {
      tuning.rewardLuck = (tuning.rewardLuck ?? 0) + (artifact.modifiers.rewardLuck ?? 0);
      tuning.equipmentRewardChance =
        (tuning.equipmentRewardChance ?? 0) + (artifact.modifiers.equipmentRewardChance ?? 0);
      tuning.excavationAppleBonus =
        (tuning.excavationAppleBonus ?? 0) + (artifact.modifiers.excavationAppleBonus ?? 0);
      tuning.goldAppleFrequency =
        (tuning.goldAppleFrequency ?? 0) + (artifact.modifiers.goldAppleFrequency ?? 0);
    }
    return tuning;
  }

  getArtifactHungerDrainScalar(): number {
    return this.getRunArtifacts().reduce(
      (scalar, artifact) => scalar * (artifact.modifiers.hungerDrainScalar ?? 1),
      1,
    );
  }

  hasArtifactCoordinatesAlwaysVisible(): boolean {
    return this.getRunArtifacts().some((artifact) => artifact.modifiers.coordinatesAlwaysVisible);
  }

  applyArchaeologyRewards(rewards: ArchaeologyRewardBundle): {
    score: number;
    itemCount: number;
    artifactCount: number;
    appleCount: number;
    appleLengthGained: number;
    appleScoreGained: number;
  } {
    const scoreBefore = this.getScore();
    const appleCount = Object.values(rewards.apples).reduce(
      (total, count) => total + Math.max(0, count),
      0,
    );
    const appleLengthGained = appleCount;
    const appleScoreGained = appleCount;
    this.addScore(rewards.score + appleScoreGained);
    if (appleLengthGained > 0) {
      this.growSnake(appleLengthGained);
    }
    let itemCount = 0;
    const itemRewards = [rewards.equipment, rewards.supplies];
    for (const bucket of itemRewards) {
      for (const [itemId, count] of Object.entries(bucket)) {
        if (count <= 0) continue;
        this.addItem(itemId, count);
        itemCount += count;
      }
    }
    let artifactCount = 0;
    for (const artifactId of rewards.artifacts) {
      if (this.addRunArtifact(artifactId)) {
        artifactCount += 1;
      }
    }
    return {
      score: this.getScore() - scoreBefore,
      itemCount,
      artifactCount,
      appleCount,
      appleLengthGained,
      appleScoreGained,
    };
  }

  private getArtifactScoreMultiplier(): number {
    return this.getRunArtifacts().reduce(
      (multiplier, artifact) => multiplier * (artifact.modifiers.scoreMultiplier ?? 1),
      1,
    );
  }

  getSnakeLength(): number {
    return this.snake.bodySegments.length;
  }

  grantSnakeLength(extraSegments: number): void {
    this.growSnake(extraSegments);
  }

  getCharacterMode(): CharacterMode {
    return this.characterMode;
  }

  isRaccoonMode(): boolean {
    return this.characterMode === 'raccoon';
  }

  setCharacterModeForNewRun(mode: CharacterMode): void {
    this.characterMode = normalizeCharacterMode(mode);
    this.config.character.mode = this.characterMode;
  }

  getRaccoonWeight(): number {
    return this.raccoonWeight;
  }

  getRaccoonBanditMeter(): number {
    return this.raccoonBanditMeter;
  }

  getRaccoonHungerTimerRatio(): number {
    if (!this.isRaccoonMode()) {
      return 0;
    }
    const decayMs = Math.max(1, this.config.character.raccoon.hungerDecaySeconds * 1000);
    return Math.max(0, Math.min(1, 1 - this.raccoonHungerTimerMs / decayMs));
  }

  getRaccoonSpeedMultiplier(): number {
    return this.isRaccoonMode()
      ? getRaccoonSpeedMultiplier(this.raccoonWeight, this.config.character.raccoon)
      : 1;
  }

  getNextRaccoonWeightThreshold(): number | undefined {
    return getNextRaccoonWeightThreshold(this.raccoonWeight, this.config.character.raccoon);
  }

  getRaccoonHudWeightText(): string {
    const nextThreshold = this.getNextRaccoonWeightThreshold();
    return nextThreshold ? `${this.raccoonWeight} / ${nextThreshold}` : `${this.raccoonWeight}`;
  }

  private addRaccoonWeight(amount: number): void {
    this.raccoonWeight = Math.max(0, this.raccoonWeight + Math.max(0, Math.floor(amount)));
    this.syncRaccoonFlags();
  }

  private restoreRaccoonHungerForPickup(): void {
    const max = Number(this.getFlag<number>('player.maxHealth') ?? 3);
    const current = Number(this.getFlag<number>('player.health') ?? max);
    const next = restoreRaccoonHunger(
      current,
      max,
      this.config.character.raccoon.hungerRestoreOnPickup,
    );
    this.setFlag('player.health', next);
    this.raccoonHungerTimerMs = 0;
    this.syncRaccoonFlags();
  }

  private addRaccoonBanditForage(): void {
    const config = this.config.character.raccoon.bandit;
    this.raccoonBanditMeter = Math.min(config.max, this.raccoonBanditMeter + config.gainPerForage);
    this.syncRaccoonFlags();
  }

  private decayRaccoonBandit(elapsedMs: number): void {
    const config = this.config.character.raccoon.bandit;
    if (this.raccoonBanditMeter <= 0) {
      return;
    }
    this.raccoonBanditMeter = Math.max(
      0,
      this.raccoonBanditMeter - config.decayPerSecond * (elapsedMs / 1000),
    );
    this.syncRaccoonFlags();
  }

  private getRaccoonWeightTierLabel(): string {
    const tier = this.config.character.raccoon.weightTiers.reduce((selected, candidate) =>
      candidate.minWeight <= this.raccoonWeight && candidate.minWeight >= selected.minWeight
        ? candidate
        : selected,
    );
    return tier.label;
  }

  private syncRaccoonFlags(): void {
    this.setFlag('character.mode', this.characterMode);
    this.setFlag('raccoon.weight', this.raccoonWeight);
    this.setFlag('raccoon.hungerTimerMs', this.raccoonHungerTimerMs);
    this.setFlag('raccoon.banditMeter', Math.round(this.raccoonBanditMeter));
    this.setFlag('raccoon.stashedTotal', this.raccoonStashedTotal);
  }

  stashRaccoonApples(actorId?: string): { ok: boolean; message: string; color: string } {
    if (!this.isRaccoonMode()) {
      return {
        ok: false,
        message: 'Only raccoons can stash carried apples.',
        color: '#ff6b6b',
      };
    }
    const room = this.getCurrentRoom();
    const actorRole =
      actorId !== undefined
        ? (this.actors.getActor(actorId)?.role ??
          room.town?.residents.find(
            (resident) =>
              (resident.actorId ??
                actorIdForTownResident(room.town!.id, resident.id, resident.role)) === actorId,
          )?.role)
        : undefined;
    if (actorRole && actorRole !== 'butcher' && !isTownShopRole(actorRole)) {
      return {
        ok: false,
        message: 'That counter is not ready to hide a raccoon apple pile.',
        color: '#ff6b6b',
      };
    }
    if (this.raccoonWeight <= 0) {
      return { ok: false, message: 'No apples to stash.', color: '#ffb36b' };
    }
    const result = calculateRaccoonStashReward(
      this.raccoonWeight,
      this.raccoonBanditMeter,
      this.config.character.raccoon,
    );
    this.addScore(result.score, 'raccoon');
    this.raccoonStashedTotal += result.depositedWeight;
    this.raccoonWeight = 0;
    this.raccoonBanditMeter = 0;
    if (result.depositedWeight >= 10) {
      const max = Number(this.getFlag<number>('player.maxHealth') ?? 3);
      const current = Number(this.getFlag<number>('player.health') ?? max);
      this.setFlag('player.health', Math.min(max, current + 1));
    }
    this.syncRaccoonFlags();
    this.setFlag('ui.raccoonPopup', { kind: 'stash' });
    return {
      ok: true,
      message: `Stashed ${result.depositedWeight} weight for ${result.score} score. Bandit cashout x${result.banditBonus.toFixed(2)}.`,
      color: '#b6ff6a',
    };
  }

  private calculateAppleLengthScoreMultiplier(): number {
    const length = this.getSnakeLength();
    if (length < 50) {
      return 1;
    }
    return 2 ** ((length - 50) / 100);
  }

  private applyLengthScoreMultiplier(baseScore: number, multiplier: number): number {
    if (baseScore <= 0) {
      return 0;
    }
    if (multiplier <= 1) {
      return Math.floor(baseScore);
    }
    return Math.max(baseScore, Math.ceil(baseScore * multiplier));
  }

  growSnake(extraSegments: number): void {
    this.snake.grow(extraSegments);
  }

  private removeSafeSnakeLength(maxSegments: number): {
    ok: boolean;
    removed: number;
    reason?: string;
  } {
    const length = this.getSnakeLength();
    const minimumLength = 5;
    if (length <= minimumLength) {
      return { ok: false, removed: 0, reason: 'too-short' };
    }
    const segments = Math.min(maxSegments, Math.max(1, length - minimumLength));
    if (!this.snake.shrinkTail(segments)) {
      return { ok: false, removed: 0, reason: 'unsafe' };
    }
    return { ok: true, removed: segments };
  }

  sellSnakeLengthToButcher(actorId?: string): { ok: boolean; message: string; color: string } {
    const room = this.getCurrentRoom();
    const actorRole =
      actorId !== undefined
        ? (this.actors.getActor(actorId)?.role ??
          room.town?.residents.find(
            (resident) =>
              (resident.actorId ??
                actorIdForTownResident(room.town!.id, resident.id, resident.role)) === actorId,
          )?.role)
        : undefined;
    if (actorRole !== 'butcher') {
      return {
        ok: false,
        message: 'No physical butcher is close enough to discuss snake logistics.',
        color: '#ff6b6b',
      };
    }
    const removal = this.removeSafeSnakeLength(10);
    if (!removal.ok) {
      return {
        ok: false,
        message:
          removal.reason === 'too-short'
            ? 'The butcher refuses. "Come back when selling length will not leave you a rumor with eyes."'
            : 'The butcher squints. "I cannot trim that without turning the customer into punctuation."',
        color: '#ff6b6b',
      };
    }
    const score = Math.max(1, Math.floor(removal.removed / 5));
    this.addScore(score);
    return {
      ok: true,
      message: `The butcher buys ${removal.removed} length for ${score} score. "Abysmal rate, honest knife."`,
      color: '#b6ff6a',
    };
  }

  trimSnakeLengthAtVillageShop(shopKey: string): { ok: boolean; message: string; color: string } {
    const key = `village.trim.remaining.${shopKey}`;
    const remaining = Number(this.getFlag<number>(key) ?? 2);
    if (remaining <= 0) {
      return {
        ok: false,
        message: 'The shop has no trimming time left today.',
        color: '#ff6b6b',
      };
    }
    const removal = this.removeSafeSnakeLength(6);
    if (!removal.ok) {
      return {
        ok: false,
        message:
          removal.reason === 'too-short'
            ? 'The shopkeeper refuses to trim you any shorter.'
            : 'The trim would be unsafe.',
        color: '#ff6b6b',
      };
    }
    this.setFlag(key, remaining - 1);
    return {
      ok: true,
      message: `Trimmed ${removal.removed} length. No money changes hands.`,
      color: '#b6ff6a',
    };
  }

  consumeMcDonaldsFood(itemId: string): FoodConsumptionResult {
    return this.consumeRestaurantFood('snake-mcdonalds', itemId);
  }

  flushToilet(): void {}

  consumeSnakeCanesFood(itemId: string): FoodConsumptionResult {
    return this.consumeRestaurantFood('snake-canes', itemId);
  }

  private consumeRestaurantFood(restaurantId: RestaurantId, itemId: string): FoodConsumptionResult {
    const result = createFoodConsumptionResult(
      restaurantId,
      itemId,
      this.inventory.getItemCount(itemId),
    );
    if (!result.success) return result;

    this.inventory.removeItem(itemId, 1);

    this.growSnake(result.lengthGained);

    const currentInvuln = Number(this.getFlag<number>('fortitude.invulnerabilityTicks') ?? 0);
    const updatedInvuln = Math.max(currentInvuln, result.invulnerabilityTicks);
    this.setFlag('fortitude.invulnerabilityTicks', updatedInvuln);

    return result;
  }

  setDirection(x: number, y: number): void {
    this.snake.setDirection(x, y);
  }

  forceDirection(x: number, y: number): void {
    this.snake.forceDirection(x, y);
  }

  isInPlayerHouseInterior(): boolean {
    const head = this.snake.bodySegments[0];
    if (!head || this.snake.currentRoomId !== HOUSE_ROOM_ID) return false;
    const { x, y } = this.worldToLocal(HOUSE_ROOM_ID, head);
    const tile = this.getCurrentRoom().layout[y]?.[x];
    return Boolean(tile && 'WETCKBPLDRZ'.includes(tile));
  }

  getFlag<T = unknown>(key: string): T | undefined {
    return this.snake.flags[key] as T | undefined;
  }

  private readonly gameplayFeedback = new Map<
    string,
    import('../session/GameplayOutcome.js').GameplayFeedback[]
  >();

  drainGameplayFeedback(): import('../session/GameplayOutcome.js').GameplayFeedback[] {
    const effects = this.gameplayFeedback.get(this.localPlayerId) ?? [];
    this.gameplayFeedback.delete(this.localPlayerId);
    for (const effect of effects) delete this.snake.flags[effect.key];
    return effects;
  }

  setFlag(key: string, value: unknown): void {
    if (this.runtimeMode === 'client-replica')
      throw new Error(`Client replica cannot set flag ${key}`);
    if (value === undefined) {
      delete this.snake.flags[key];
    } else {
      this.snake.flags[key] = value;
      if (isGameplayFeedbackKey(key)) {
        const feedback = this.gameplayFeedback.get(this.localPlayerId) ?? [];
        feedback.push({ key, value: structuredClone(value) });
        this.gameplayFeedback.set(this.localPlayerId, feedback);
      }
    }
  }

  get rng(): RandomGenerator {
    return this._rng;
  }

  getWorld(): WorldService {
    return this.world;
  }

  random(): number {
    return this._rng();
  }

  enableTeleport(flag: boolean): void {
    this.snake.enableTeleport(flag);
  }

  getTeleport(): boolean {
    return this.snake.teleport;
  }

  // === STRUCTURE SPAWNING CHEATS ===

  /** Convert room.layout (string[]) to string[][] for placement functions. */
  private layoutTo2D(layout: string[]): string[][] {
    return layout.map((row) => row.split(''));
  }

  /** Convert string[][] back to string[] for room.layout. */
  private layoutFrom2D(layout2d: string[][]): string[] {
    return layout2d.map((row) => row.join(''));
  }

  /** Force-spawn a village in the current room. */
  spawnVillage(): boolean {
    const room = this.getCurrentRoom();
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceVillage(layout2d, this.config.grid, this._rng, room.biomeId, {
      forbiddenCells: new Set(),
      margin: 5,
    });
    if (!result) {
      return false;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.questGiver = result.questGiver;
    room.village = result.village;
    return true;
  }

  /** Force-spawn a goblin camp in the current room. */
  spawnGoblinCamp(): boolean {
    const room = this.getCurrentRoom();
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceGoblinCamp(layout2d, this.config.grid, this._rng, {
      forbiddenCells: new Set(),
      margin: 5,
    });
    if (!result) {
      return false;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.goblinCamp = result;
    return true;
  }

  /** Force-spawn a quest house in the current room. */
  spawnQuestHouse(): boolean {
    const room = this.getCurrentRoom();
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceQuestHouse(layout2d, this.config.grid, this._rng, {
      forbiddenCells: new Set(),
      margin: 5,
    });
    if (!result) {
      return false;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.questGiver = result.questGiver;
    return true;
  }

  /** Force-spawn a Snake McDonalds in the current room. */
  spawnSnakeMcDonalds(): boolean {
    const room = this.getCurrentRoom();
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceSnakeMcDonalds(layout2d, this.config.grid, this._rng, {
      forbiddenCells: new Set(),
      margin: 3,
    });
    if (!result) {
      return false;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.snakeMcDonalds = result;
    return true;
  }

  /** Force-spawn a Snake Cane's in the current room. */
  spawnSnakeCanes(): boolean {
    const room = this.getCurrentRoom();
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceSnakeCanes(layout2d, this.config.grid, this._rng, {
      forbiddenCells: new Set(),
      margin: 3,
    });
    if (!result) {
      return false;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.snakeCanes = result;
    return true;
  }

  /** Force-spawn a shrine in the current room. */
  spawnShrine(): boolean {
    const room = this.getCurrentRoom();
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceShrine(layout2d, this.config.grid, this._rng, {
      forbiddenCells: new Set(),
      margin: 5,
    });
    if (!result) {
      return false;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.shrine = result;
    room.questGiver = result.maiden;
    return true;
  }

  /** Force-spawn a ramen stand in the current room. */
  spawnRamenStand(): boolean {
    const room = this.getCurrentRoom();
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceRamenStand(layout2d, this.config.grid, this._rng, {
      forbiddenCells: new Set(),
      margin: 5,
    });
    if (!result) {
      return false;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.ramenStand = result;
    return true;
  }

  /** Force-spawn a koi pond in the current room. */
  spawnKoiPond(): boolean {
    const room = this.getCurrentRoom();
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceKoiPond(layout2d, this.config.grid, this._rng, {
      forbiddenCells: new Set(),
      margin: 4,
    });
    if (!result) {
      return false;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.koiPond = result;
    return true;
  }

  /** Force-spawn a tengu camp in the current room. */
  spawnTenguCamp(): boolean {
    const room = this.getCurrentRoom();
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceTenguCamp(layout2d, this.config.grid, this._rng, {
      forbiddenCells: new Set(),
      margin: 5,
    });
    if (!result) {
      return false;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.tenguCamp = result;
    return true;
  }

  /** Force-spawn a roadside monument in the current room. */
  spawnRoadsideMonument(): boolean {
    const room = this.getCurrentRoom();
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceRoadsideMonument(layout2d, this.config.grid, this._rng, {
      forbiddenCells: new Set(),
      margin: 5,
    });
    if (!result) {
      return false;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.roadsideMonument = result;
    room.questGiver = result.docent;
    return true;
  }

  /** Force-spawn an all-nite diner in the current room. */
  spawnAllNiteDiner(): boolean {
    const room = this.getCurrentRoom();
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceAllNiteDiner(layout2d, this.config.grid, this._rng, {
      forbiddenCells: new Set(),
      margin: 5,
    });
    if (!result) {
      return false;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.allNiteDiner = result;
    return true;
  }

  /** Force-spawn a firework stand in the current room. */
  spawnFireworkStand(): boolean {
    const room = this.getCurrentRoom();
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceFireworkStand(layout2d, this.config.grid, this._rng, {
      forbiddenCells: new Set(),
      margin: 5,
    });
    if (!result) {
      return false;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.fireworkStand = result;
    return true;
  }

  /** Force-spawn a jackalope lodge in the current room. */
  spawnJackalopeLodge(): boolean {
    const room = this.getCurrentRoom();
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceJackalopeLodge(layout2d, this.config.grid, this._rng, {
      forbiddenCells: new Set(),
      margin: 5,
    });
    if (!result) {
      return false;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.jackalopeLodge = result;
    room.questGiver = result.elder;
    return true;
  }

  /** Force-spawn a moleman dig site in the current room. */
  spawnMolemanDigSite(): boolean {
    const room = this.getCurrentRoom();
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceMolemanDigSite(layout2d, this.config.grid, this._rng, {
      forbiddenCells: new Set(),
      margin: 5,
      biomeId: room.biomeId,
    });
    if (!result) {
      return false;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.molemanDigSite = result;
    this.ensureActorsFromRoomContent(room);
    this.materializeActorsForRoom(room);
    return true;
  }

  /** Force-spawn a garage in the current room. */
  spawnGarage(): boolean {
    const room = this.getCurrentRoom();
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceGarage(layout2d, this.config.grid, this._rng, {
      forbiddenCells: new Set(),
      margin: 5,
    });
    if (!result) {
      return false;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.garage = result;
    this.ensureActorsFromRoomContent(room);
    this.materializeActorsForRoom(room);
    return true;
  }

  spawnCarNearSnake(): ParkedCar | null {
    const room = this.getCurrentRoom();
    const head = this.snake.bodySegments[0];
    if (!head) {
      return null;
    }
    const localHead = this.worldToLocal(this.snake.currentRoomId, head);
    const candidates: Vector2Like[] = [];
    for (let radius = 2; radius <= 5; radius += 1) {
      for (let y = localHead.y - radius; y <= localHead.y + radius; y += 1) {
        for (let x = localHead.x - radius; x <= localHead.x + radius; x += 1) {
          if (Math.abs(x - localHead.x) + Math.abs(y - localHead.y) !== radius) continue;
          candidates.push({ x, y });
        }
      }
    }
    const spot = candidates.find((candidate) => this.canPlaceCarAt(room, candidate));
    if (!spot) {
      return null;
    }
    return this.addCarToRoom(this.snake.currentRoomId, spot);
  }

  buyGarageCar(): { ok: boolean; message: string; car?: ParkedCar } {
    const room = this.getCurrentRoom();
    const garage = room.garage;
    if (!garage) {
      return { ok: false, message: 'No garage nearby.' };
    }
    if (this.getScore() < GARAGE_CAR_PRICE_SCORE) {
      return { ok: false, message: `A car costs ${GARAGE_CAR_PRICE_SCORE} score.` };
    }
    const existing = this.getCars(this.snake.currentRoomId).find(
      (car) => car.id === `${garage.id}:car`,
    );
    if (existing) {
      return { ok: false, message: 'Your car is already in the garage.', car: existing };
    }
    if (!this.canPlaceCarAt(room, garage.carSpawn)) {
      return { ok: false, message: 'The garage bay is blocked.' };
    }
    this.addScore(-GARAGE_CAR_PRICE_SCORE);
    const car = this.addCarToRoom(this.snake.currentRoomId, garage.carSpawn, `${garage.id}:car`);
    return { ok: true, message: 'Car purchased.', car };
  }

  getCars(roomId: string = this.snake.currentRoomId): readonly ParkedCar[] {
    const replica = this.replicaSnapshot?.clientState;
    if (replica && roomId === this.snake.currentRoomId) return replica.cars;
    const room = this.world.getRoom(roomId);
    const parked = room.cars ?? [];
    if (replica || !room.townRoad) return parked;
    return [
      ...parked,
      ...this.world.getRoadTrafficCars(room, Number(this.getFlag<number>('timeMs') ?? 0)),
    ];
  }

  /** Transfer a real vehicle out of the shared fleet, not just its visible sprite. */
  takeCar(roomId: string, carId: string): boolean {
    const car = this.getCars(roomId).find((entry) => entry.id === carId);
    if (!car) return false;
    const room = this.world.getRoom(roomId);
    const driver = car.roadTraffic ? this.ensureRoadDriver(room, car) : undefined;
    this.removeCar(roomId, carId);
    if (driver) {
      this.releaseRoadDriver(room, car, driver, 'carjacked', 0);
      if (roomId === this.snake.currentRoomId) this.reportRoadCarjacking(room, driver);
    }
    return true;
  }

  /** Mounted actors follow their vehicles without spawning duplicate pedestrians. */
  private ensureRoadDriver(room: RoomSnapshot, car: ParkedCar): Actor | undefined {
    if (!room.townRoad || !car.roadTraffic) return undefined;
    const id = roadDriverId(car.id);
    let actor = this.actors.getActor(id);
    if (!actor) {
      actor = this.actors.registry.upsert(
        createRoadDriver(car, room.townRoad, this.getRoomsVisitedCount()),
      );
    }
    if (actor.flags.roadDriverState !== 'driving' || actor.health?.state === 'dead') {
      return undefined;
    }
    const centerX = Math.floor(car.x + CAR_WIDTH_TILES / 2);
    const centerY = Math.floor(car.y + CAR_HEIGHT_TILES / 2);
    const position = {
      x: Math.max(0, Math.min(this.config.grid.cols - 1, centerX)),
      y: Math.max(0, Math.min(this.config.grid.rows - 1, centerY)),
    };
    if (actor.flags.roadDestinationTownId !== car.roadDestinationTownId) {
      this.actors.registry.update(id, (entry) => ({
        ...entry,
        flags: { ...entry.flags, roadDestinationTownId: car.roadDestinationTownId },
      }));
    }
    return this.actors.setPresence(
      id,
      createActorPresence({ roomId: room.id, position, materialized: false, stationary: true }),
      'road-driver-travel',
    );
  }

  private releaseRoadDriver(
    room: RoomSnapshot,
    car: ParkedCar,
    driver: Actor,
    reason: 'carjacked' | 'crashed',
    injury: number,
  ): void {
    const current = Math.max(0, (driver.health?.current ?? 3) - injury);
    const max = driver.health?.max ?? 3;
    const center = {
      x: Math.floor(car.x + CAR_WIDTH_TILES / 2),
      y: Math.floor(car.y + CAR_HEIGHT_TILES / 2),
    };
    const blocked = new Set(getCarCollisionCells(car).map(vectorKey));
    for (const cell of this.getVehicleObstacleCells(room.id)) blocked.add(cell);
    for (const player of this.getPlayers()) {
      if (player.snake.currentRoomId !== room.id || !isPlayerInWorld(player)) continue;
      for (const cell of player.snake.bodySegments) {
        blocked.add(vectorKey(this.worldToLocalInRoom(room.id, cell)));
      }
    }
    const candidates: Vector2Like[] = [];
    const left = Math.max(1, center.x - 5);
    const right = Math.min(this.config.grid.cols - 2, center.x + 5);
    const top = Math.max(1, center.y - 5);
    const bottom = Math.min(this.config.grid.rows - 2, center.y + 5);
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const position = { x, y };
        const free = !blocked.has(vectorKey(position));
        if (free && this.isWalkableUnoccupiedActorTile(room, position)) {
          candidates.push(position);
        }
      }
    }
    candidates.sort((a, b) => manhattanDistance(a, center) - manhattanDistance(b, center));
    const position = candidates[0] ?? this.resolveActorMaterializationPosition(room, center);
    const brave = driver.personality.includes('brave');
    const angry = reason === 'carjacked' && brave;
    const incidentTags = reason === 'carjacked' ? ['crime', 'theft', 'witnessed'] : [];
    const destination = driver.homeRoomId;
    const line =
      reason === 'carjacked'
        ? brave
          ? 'HEY! That is my car! You will hear from the guards!'
          : 'Take it! Just leave me alone!'
        : current <= 1
          ? 'I need help...'
          : 'My car! What a disaster.';
    this.actors.registry.update(driver.id, (actor) => ({
      ...actor,
      flags: {
        ...actor.flags,
        roadDriverState: reason === 'carjacked' ? 'stranded' : 'crashed',
        roadDriverYielding: false,
        roadIncidentPlayerId: reason === 'carjacked' ? this.getLocalPlayerId() : undefined,
      },
      health: {
        current,
        max,
        state: current === 0 ? 'dead' : current < max ? 'wounded' : 'healthy',
      },
      hostility: current === 0 ? 'dead' : angry ? 'suspicious' : 'afraid',
      mood: {
        ...actor.mood,
        fear: Math.min(100, actor.mood.fear + (brave ? 30 : 65)),
        anger: Math.min(100, actor.mood.anger + (reason === 'carjacked' ? 55 : 15)),
        trust: Math.max(-100, actor.mood.trust - (reason === 'carjacked' ? 50 : 0)),
        stress: Math.min(100, actor.mood.stress + 55),
      },
      goal:
        current > 0 && destination
          ? { kind: 'goHome', roomId: destination, priority: 90, reason: 'road-incident' }
          : { kind: 'wander', priority: 5, reason: 'road-incident' },
      activity: { kind: current === 0 ? 'dead' : 'fleeing', source: 'system' },
      speech: current > 0 ? this.createActorSpeech(line, 'reactive', 'player') : undefined,
    }));
    this.actors.setPresence(
      driver.id,
      createActorPresence({
        roomId: room.id,
        position,
        anchor: position,
        wanderRadius: 4,
        materialized: false,
      }),
      'road-driver-ejected',
    );
    this.actors.registry.promote(driver.id, 'witnessedMajorEvent');
    this.actorMaterializationDirtyRooms.add(room.id);
    if (current > 0 && candidates.length > 0) this.materializeActorsForRoom(room);
    this.emitWorldEvent({
      type: reason === 'carjacked' ? 'vehicle-carjacked' : 'vehicle-crashed',
      roomId: room.id,
      targetActorIds: [driver.id],
      severity: reason === 'carjacked' ? 48 : 35 + injury * 12,
      loudness: reason === 'carjacked' ? 25 : 40,
      tags: ['vehicle', reason, ...incidentTags],
      summary:
        reason === 'carjacked'
          ? `${driver.displayName} was forced out of their car.`
          : `${driver.displayName} was involved in a road crash.`,
      data: {
        carId: car.id,
        driverId: driver.id,
        townId: driver.townId,
        injury,
        playerId: reason === 'carjacked' ? this.getLocalPlayerId() : undefined,
      },
      createdAtRoomNumber: this.getRoomsVisitedCount(),
    });
  }

  /** The owner witnesses the theft, even out of town. Queue reports for unvisited towns. */
  private assistRoadDriver(
    actor: Actor,
    action: 'road-first-aid' | 'road-restitution',
  ): ActorInteractionDispatchResult {
    const unavailable: ActorInteractionDispatchResult = {
      ok: false,
      action,
      actorId: actor.id,
      message: 'That assistance is not available.',
      reason: 'unsupported-action',
    };
    const options = this.getActorInteractionMenu(actor.id)?.options ?? [];
    const offered = options.some((option) => option.id === action && option.enabled);
    if (actor.flags.source !== 'road-driver' || !this.canInteractWithActor(actor.id) || !offered) {
      return unavailable;
    }
    const medical = action === 'road-first-aid';
    if (medical) {
      if (!this.inventory.removeItem('healing-potion', 1)) return unavailable;
    } else {
      if (this.getScore() < ROAD_RESTITUTION_SCORE) return unavailable;
      this.addScore(-ROAD_RESTITUTION_SCORE);
    }
    this.actors.registry.update(actor.id, (current) => ({
      ...current,
      health:
        medical && current.health
          ? { ...current.health, current: current.health.max, state: 'healthy' }
          : current.health,
      hostility: current.hostility === 'afraid' ? 'neutral' : current.hostility,
      flags: {
        ...current.flags,
        ...(medical ? { roadDriverAided: true } : { roadDriverCompensated: true }),
      },
      mood: {
        ...current.mood,
        fear: Math.max(0, current.mood.fear - 20),
        anger: Math.max(0, current.mood.anger - 25),
        stress: Math.max(0, current.mood.stress - 30),
        trust: Math.min(100, current.mood.trust + 25),
      },
    }));
    this.changeKarma(medical ? 4 : 2, medical ? 'road-driver-aid' : 'road-restitution');
    const message = medical
      ? `${actor.displayName} accepts the medicine and thanks you.`
      : `${actor.displayName} accepts the restitution. The theft remains on record.`;
    this.emitWorldEvent({
      type: 'vehicle-driver-assisted',
      roomId: this.snake.currentRoomId,
      targetActorIds: [actor.id],
      severity: 25,
      loudness: 5,
      tags: ['vehicle', 'aid', medical ? 'medicine' : 'restitution'],
      summary: message,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { driverId: actor.id, playerId: this.getLocalPlayerId(), action },
    });
    return { ok: true, action, actorId: actor.id, message };
  }

  private reportRoadCarjacking(room: RoomSnapshot, driver: Actor): void {
    const townId = room.town?.id ?? driver.townId;
    if (!townId) return;
    if (room.town?.id === townId) {
      this.applyCurrentTownCrime('theft', true);
      return;
    }
    const town = this.findTownById(townId);
    if (town) {
      const next = applyTownCrime(town, {
        kind: 'theft',
        witnessed: true,
        severity: 1,
        roomId: room.id,
      });
      this.saveTownRuntimeState(next);
      this.world.updateTown(next);
      this.dispatchRegionalLaw(room, townId, {
        originTownId: townId,
        wantedLevel: next.wantedLevel,
        responseLevel: next.wantedLevel,
        hops: 0,
      });
      return;
    }
    const pending = this.getFlag<Record<string, string[]>>('custom.roadCrimeReports') ?? {};
    this.setFlag('custom.roadCrimeReports', {
      ...pending,
      [townId]: [...new Set([...(pending[townId] ?? []), driver.id])],
    });
    const level = this.getLawRecord(townId);
    this.dispatchRegionalLaw(room, townId, {
      originTownId: townId,
      wantedLevel: level,
      responseLevel: level,
      hops: 0,
    });
  }

  removeCar(roomId: string, carId: string): void {
    const room = this.world.getRoom(roomId);
    const moving = this.world
      .getRoadTrafficCars(room, Number(this.getFlag<number>('timeMs') ?? 0))
      .some((car) => car.id === carId);
    if (moving) this.world.retireRoadTraffic(carId);
    if (room.cars?.some((car) => car.id === carId)) {
      room.cars = room.cars.filter((car) => car.id !== carId);
    }
    this.world.noteCarRemoved(carId);
  }

  parkCar(roomId: string, car: ParkedCar): void {
    const room = this.world.getRoom(roomId);
    if (car.roadTraffic) this.world.retireRoadTraffic(car.id);
    const cars = (room.cars ?? []).filter((entry) => entry.id !== car.id);
    room.cars = [...cars, detachedCar(car)];
    this.world.noteCarParked(roomId, car.id);
  }

  /** Reuse the rotated collision footprint of ordinary player-driven cars. */
  getVehicleObstacleCells(roomId: string, excludeId?: string): ReadonlySet<string> {
    const occupied = new Set<string>();
    for (const car of this.getCars(roomId)) {
      if (car.id === excludeId) continue;
      for (const cell of getCarCollisionCells(car)) occupied.add(vectorKey(cell));
    }
    return occupied;
  }

  private isVehicleTerrainBlocked(room: RoomSnapshot, cell: Vector2Like): boolean {
    const tile = room.layout[cell.y]?.[cell.x];
    return !tile || tile === '#' || tile === '%' || tile === 'N' || isBlockingTownTile(tile);
  }

  /** Contact speed includes an incoming car even when the player is standing still. */
  getVehicleContactImpactSpeed(car: DrivingCarState, cells: readonly Vector2Like[]): number {
    const room = this.world.getRoom(car.roomId);
    let speed = cells.some((cell) => this.isVehicleTerrainBlocked(room, cell))
      ? Math.abs(car.speed)
      : 0;
    const hits = new Set(cells.map(vectorKey));
    const forward = carForwardVector(car.angle);
    for (const target of this.getCars(car.roomId)) {
      if (target.id === car.id) continue;
      if (!getCarCollisionCells(target).some((cell) => hits.has(vectorKey(cell)))) continue;
      const direction = carForwardVector(target.angle);
      const targetSpeed = target.roadTraffic
        ? (target.roadTrafficSpeed ?? TOWN_ROAD_TRAFFIC_SPEED)
        : 0;
      speed = Math.max(
        speed,
        Math.hypot(
          forward.x * car.speed - direction.x * targetSpeed,
          forward.y * car.speed - direction.y * targetSpeed,
        ),
      );
    }
    return speed;
  }

  /** A struck traffic car becomes a normal damaged car, or explodes at zero health. */
  damageVehiclesAt(
    roomId: string,
    cells: readonly Vector2Like[],
    amount: number,
    excludeId?: string,
  ): number {
    if (!Number.isFinite(amount) || amount <= 0) return 0;
    const hits = new Set(cells.map(vectorKey));
    const targets = this.getCars(roomId).filter(
      (car) =>
        car.id !== excludeId && getCarCollisionCells(car).some((cell) => hits.has(vectorKey(cell))),
    );
    for (const car of targets) this.damageVehicle(roomId, car, amount);
    return targets.length;
  }

  private damageVehicle(roomId: string, car: ParkedCar, amount: number): void {
    const room = this.world.getRoom(roomId);
    const driver = car.roadTraffic ? this.ensureRoadDriver(room, car) : undefined;
    if (car.roadTraffic) this.world.retireRoadTraffic(car.id);
    this.removeCar(roomId, car.id);
    const damaged = { ...detachedCar(car), health: Math.max(0, car.health - amount) };
    if (driver) {
      const injury = damaged.health <= 0 ? 3 : Math.min(2, Math.ceil(amount));
      this.releaseRoadDriver(room, car, driver, 'crashed', injury);
    }
    if (damaged.health > 0) {
      if (!car.roadTraffic) {
        this.parkCar(roomId, damaged);
        return;
      }
      const occupied = this.getVehicleObstacleCells(roomId, car.id);
      const pose = findNearestValidCarPose(
        { ...damaged, roomId, speed: 0 },
        this.config.grid,
        (cell) => this.isVehicleTerrainBlocked(room, cell) || occupied.has(vectorKey(cell)),
        { maxRadius: 3 },
      );
      if (pose) {
        this.parkCar(roomId, pose);
        return;
      }
    }
    this.explodeCar(roomId, {
      x: car.x + CAR_WIDTH_TILES / 2,
      y: car.y + CAR_HEIGHT_TILES / 2,
    });
  }

  /** Advance collisions only in occupied road rooms; never generate the map to run traffic. */
  advanceRoadTraffic(previousTimeMs: number, nowMs: number): void {
    this.world.advanceRoadTrafficYields(nowMs - previousTimeMs);
    if (Math.floor(previousTimeMs / 100) === Math.floor(nowMs / 100)) return;
    const players = this.getPlayers().filter((player) => isPlayerInWorld(player));
    const rooms = new Set(players.map((player) => player.snake.currentRoomId));
    const observed = new Set<string>();
    for (const roomId of rooms) {
      const room = this.world.peekCachedRoom(roomId);
      if (!room?.townRoad) continue;
      const traffic = this.world.getRoadTrafficCars(room, nowMs);
      const future = new Map(
        this.world.getRoadTrafficCars(room, nowMs + 700).map((car) => [car.id, car]),
      );
      const visibleDriverIds = new Set(traffic.map((car) => car.driverActorId));
      // A mounted actor must not stay behind as a ghost witness when the car leaves.
      for (const actor of this.actors.getActorsInRoom(roomId)) {
        if (actor.flags.roadDriverState === 'driving' && !visibleDriverIds.has(actor.id)) {
          this.actors.registry.update(actor.id, (entry) => ({
            ...entry,
            currentRoomId: undefined,
            presence: undefined,
          }));
        }
      }
      const pedestrians = new Set<string>();
      for (const player of players) {
        if (player.snake.currentRoomId !== roomId || player.snake.flags['vehicle.driving']) {
          continue;
        }
        // Use the head as the pedestrian target; a long trailing body is not an invisible wall.
        const head = player.snake.bodySegments[0];
        if (head) pedestrians.add(vectorKey(this.worldToLocalInRoom(roomId, head)));
      }
      for (const actor of this.actors.getActorsInRoom(roomId)) {
        if (actor.presence?.materialized) pedestrians.add(vectorKey(actor.presence.position));
      }
      for (const car of traffic) {
        observed.add(car.id);
        const driver = this.ensureRoadDriver(room, car);
        // A hull can overlap the seam; only check terrain inside this room.
        const cells = getCarCollisionCells(car).filter(
          (cell) => room.layout[cell.y]?.[cell.x] !== undefined,
        );
        const hits = new Set(cells.map(vectorKey));
        const parked = (room.cars ?? []).filter((entry) =>
          getCarCollisionCells(entry).some((cell) => hits.has(vectorKey(cell))),
        );
        if (parked.length > 0 || cells.some((cell) => this.isVehicleTerrainBlocked(room, cell))) {
          for (const target of parked) this.damageVehicle(roomId, target, 1);
          this.damageVehicle(roomId, car, 1);
          continue;
        }
        const ahead = future.get(car.id);
        const obstacles = this.getVehicleObstacleCells(roomId, car.id);
        const blockedAhead = Boolean(
          ahead &&
            getCarCollisionCells(ahead).some(
              (cell) =>
                !hits.has(vectorKey(cell)) &&
                room.layout[cell.y]?.[cell.x] !== undefined &&
                (pedestrians.has(vectorKey(cell)) ||
                  obstacles.has(vectorKey(cell)) ||
                  this.isVehicleTerrainBlocked(room, cell)),
            ),
        );
        // Sudden incursions into the current hull still use the normal damage path.
        const yielding = blockedAhead && !cells.some((cell) => pedestrians.has(vectorKey(cell)));
        this.world.setRoadTrafficYielding(car.id, yielding);
        if (driver && driver.flags.roadDriverYielding !== yielding) {
          this.actors.registry.update(driver.id, (actor) => ({
            ...actor,
            flags: { ...actor.flags, roadDriverYielding: yielding },
            speech: yielding ? this.createActorSpeech('Honk! Clear the road!', 'reactive') : undefined,
          }));
          this.actors.setActivity(
            driver.id,
            {
              kind: 'idle',
              source: 'system',
              label: yielding ? 'Waiting for the road to clear' : 'Driving between towns',
            },
            'road-driver-yield',
          );
        }
      }
    }
    this.world.releaseUnobservedRoadTraffic(observed);
  }

  explodeCar(roomId: string, position: Vector2Like, radius = 2): void {
    const roomsChanged = new Set<string>();
    this.explodeBomb(
      {
        id: `car-explosion-${Date.now()}`,
        roomId,
        position: { x: Math.round(position.x), y: Math.round(position.y) },
        fuseTicks: 0,
        radius,
        damage: CAR_IMPACT_DAMAGE_HEARTS,
      },
      roomsChanged,
    );
  }

  consumeAppleAtForVehicle(
    roomId: string,
    cells: readonly Vector2Like[],
    direction: Vector2Like,
  ): {
    eaten: boolean;
    current: AppleSnapshot | null;
    typeId?: string;
    rewards?: AppleConsumptionResult['rewards'];
    worldPosition?: Vector2Like | null;
    roomsChanged: Set<string>;
  } {
    const roomsChanged = new Set<string>();
    const apple = this.apples.getSnapshot(roomId);
    if (
      !apple ||
      !cells.some((cell) => cell.x === apple.position.x && cell.y === apple.position.y)
    ) {
      return { eaten: false, current: apple, roomsChanged };
    }
    const consumption = this.apples.handleConsumption(roomId, direction, true, apple.position);
    if (!consumption.changed) {
      return { eaten: false, current: this.apples.getSnapshot(roomId), roomsChanged };
    }
    roomsChanged.add(roomId);
    if (!this.isRaccoonMode()) {
      this.addScore(Math.max(0, consumption.rewards.bonusScore));
      this.snake.grow(Math.max(0, consumption.rewards.growth));
    }
    const spawn = this.apples.spawnApple(
      roomId,
      Array.from(this.snake.bodySegments),
      this.getScore(),
    );
    if (spawn.changed) {
      roomsChanged.add(roomId);
    }
    return {
      eaten: true,
      current: spawn.snapshot,
      typeId: consumption.typeId,
      rewards: consumption.rewards,
      worldPosition: consumption.worldPosition,
      roomsChanged,
    };
  }

  moveSnakeToLocal(roomId: string, local: Vector2Like): void {
    this.moveToRoom(roomId, local);
  }

  canPlaceCarAt(room: RoomSnapshot, position: Vector2Like): boolean {
    for (let y = Math.floor(position.y); y < Math.floor(position.y) + CAR_HEIGHT_TILES; y += 1) {
      for (let x = Math.floor(position.x); x < Math.floor(position.x) + CAR_WIDTH_TILES; x += 1) {
        const tile = room.layout[y]?.[x];
        if (!tile || isBlockingTownTile(tile)) {
          return false;
        }
      }
    }
    return true;
  }

  private addCarToRoom(roomId: string, position: Vector2Like, id?: string): ParkedCar {
    const room = this.world.getRoom(roomId);
    const car = createParkedCar(
      id ?? `car:${roomId}:${Date.now()}:${Math.floor(this._rng() * 9999)}`,
      position,
    );
    room.cars = [...(room.cars ?? []), car];
    return car;
  }

  /**
   * Force-spawn a motel pool in the current room.
   * This recreates the motel pool ruins archetype layout.
   */
  spawnMotelPool(): boolean {
    const room = this.getCurrentRoom();
    const grid = this.config.grid;
    const rng = this._rng;
    const safe = new Set<string>();
    // Entrance runup cells
    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < 5 && x < grid.cols; x++) {
        safe.add(`${x},${y}`);
        safe.add(`${grid.cols - 1 - x},${y}`);
      }
    }
    for (let x = 0; x < grid.cols; x++) {
      for (let y = 0; y < 5 && y < grid.rows; y++) {
        safe.add(`${x},${y}`);
        safe.add(`${x},${grid.rows - 1 - y}`);
      }
    }

    const roomWidth = grid.cols;
    const roomHeight = grid.rows;
    const deckWidth = Math.min(18, roomWidth - 12);
    const deckHeight = Math.min(12, roomHeight - 10);
    const left = Math.floor((roomWidth - deckWidth) / 2);
    const top = Math.floor((roomHeight - deckHeight) / 2);

    // Fill deck with 'E' tiles
    for (let y = top; y < top + deckHeight; y++) {
      for (let x = left; x < left + deckWidth; x++) {
        if (!safe.has(`${x},${y}`)) {
          room.layout[y] = room.layout[y].substring(0, x) + 'E' + room.layout[y].substring(x + 1);
        }
      }
    }

    // Pool
    const poolLeft = left + 4;
    const poolTop = top + 3;
    const poolWidth = deckWidth - 8;
    const poolHeight = deckHeight - 6;
    const water = rng() < 0.68;
    const waterTiles: Array<{ x: number; y: number }> = [];
    for (let y = poolTop; y < poolTop + poolHeight; y++) {
      for (let x = poolLeft; x < poolLeft + poolWidth; x++) {
        if (safe.has(`${x},${y}`)) continue;
        const tile = water ? '~' : 'O';
        room.layout[y] = room.layout[y].substring(0, x) + tile + room.layout[y].substring(x + 1);
        waterTiles.push({ x, y });
      }
    }

    // Wall
    const wallTop = Math.max(5, top - 3);
    for (let x = left + 2; x < left + deckWidth - 2; x++) {
      if (!safe.has(`${x},${wallTop}`)) {
        room.layout[wallTop] =
          room.layout[wallTop].substring(0, x) + '#' + room.layout[wallTop].substring(x + 1);
      }
    }

    // Sign
    const signX = left + deckWidth - 6;
    const signY = wallTop + 2;
    if (!safe.has(`${signX},${signY}`)) {
      room.layout[signY] =
        room.layout[signY].substring(0, signX) + 'N' + room.layout[signY].substring(signX + 1);
    }

    // Clerk and maintenance NPCs
    const clerkX = left + deckWidth - 4;
    const clerkY = top + 2;
    const maintenanceX = left + 3;
    const maintenanceY = top + deckHeight - 3;
    if (room.layout[clerkY]?.[clerkX])
      room.layout[clerkY] =
        room.layout[clerkY].substring(0, clerkX) + 'G' + room.layout[clerkY].substring(clerkX + 1);
    if (room.layout[maintenanceY]?.[maintenanceX])
      room.layout[maintenanceY] =
        room.layout[maintenanceY].substring(0, maintenanceX) +
        'G' +
        room.layout[maintenanceY].substring(maintenanceX + 1);

    // NPC profiles
    const clerkNames = ['Vacancy Vera', 'Clerk Connie', 'Pool Key Dale'];
    const maintenanceNames = ['Skimmer Hank', 'Chlorine Tammy', 'Net Earl'];
    const poolNames = [
      'The Big Dipper',
      'Snake Splash Pool',
      'Aquatic Serpent Basin',
      'The Gator Hole',
      'Serpent Springs',
    ];

    room.motelPool = {
      clerk: {
        ...createHumanoidIdentity(clerkNames[Math.floor(rng() * clerkNames.length)], 'sage-1'),
        x: clerkX,
        y: clerkY,
      },
      maintenance: {
        ...createHumanoidIdentity(
          maintenanceNames[Math.floor(rng() * maintenanceNames.length)],
          'sage-2',
        ),
        x: maintenanceX,
        y: maintenanceY,
      },
      poolName: poolNames[Math.floor(rng() * poolNames.length)],
      center: { x: poolLeft + Math.floor(poolWidth / 2), y: poolTop + Math.floor(poolHeight / 2) },
      waterTiles,
    };
    return true;
  }

  /**
   * Force-spawn a gridiron yard in the current room.
   * This recreates the gridiron-yard archetype layout.
   */
  spawnGridironYard(): boolean {
    const room = this.getCurrentRoom();
    const grid = this.config.grid;
    const safe = new Set<string>();
    // Entrance runup cells
    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < 4 && x < grid.cols; x++) {
        safe.add(`${x},${y}`);
        safe.add(`${grid.cols - 1 - x},${y}`);
      }
    }
    for (let x = 0; x < grid.cols; x++) {
      for (let y = 0; y < 4 && y < grid.rows; y++) {
        safe.add(`${x},${y}`);
        safe.add(`${x},${grid.rows - 1 - y}`);
      }
    }

    const roomWidth = grid.cols;
    const roomHeight = grid.rows;
    const left = 5;
    const top = 5;
    const width = roomWidth - 10;
    const height = roomHeight - 10;

    // Fill field with 'E' tiles
    for (let y = top; y < top + height; y++) {
      for (let x = left; x < left + width; x++) {
        if (!safe.has(`${x},${y}`)) {
          room.layout[y] = room.layout[y].substring(0, x) + 'E' + room.layout[y].substring(x + 1);
        }
      }
    }

    // Yard lines
    for (let x = left + 3; x < left + width - 2; x += 4) {
      for (let y = top + 1; y < top + height - 1; y++) {
        if (!safe.has(`${x},${y}`)) {
          room.layout[y] = room.layout[y].substring(0, x) + 'W' + room.layout[y].substring(x + 1);
        }
      }
    }

    // Boundaries
    const fillRow = (y: number, xStart: number, xEnd: number) => {
      for (let x = xStart; x < xEnd; x++) {
        if (!safe.has(`${x},${y}`)) {
          room.layout[y] = room.layout[y].substring(0, x) + '#' + room.layout[y].substring(x + 1);
        }
      }
    };
    fillRow(top - 1, left - 1, left + width + 2);
    fillRow(top + height, left - 1, left + width + 2);
    fillRow(top - 1, left - 1, left);
    fillRow(top, left - 1, left);
    fillRow(top + height + 1, left - 1, left);
    fillRow(top - 1, left + width, left + width + 1);
    fillRow(top, left + width, left + width + 1);
    fillRow(top + height + 1, left + width, left + width + 1);

    // L-shapes for goal posts
    const fillLShape = (x: number, y: number) => {
      if (!safe.has(`${x},${y}`))
        room.layout[y] = room.layout[y].substring(0, x) + 'L' + room.layout[y].substring(x + 1);
      if (!safe.has(`${x + 1},${y}`))
        room.layout[y] = room.layout[y].substring(0, x + 1) + 'L' + room.layout[y].substring(x + 2);
      if (!safe.has(`${x},${y + 1}`))
        room.layout[y + 1] =
          room.layout[y + 1].substring(0, x) + 'L' + room.layout[y + 1].substring(x + 1);
      if (!safe.has(`${x + 1},${y + 1}`))
        room.layout[y + 1] =
          room.layout[y + 1].substring(0, x + 1) + 'L' + room.layout[y + 1].substring(x + 2);
    };
    fillLShape(left + 1, top - 3);
    fillLShape(left + width - 3, top - 3);

    // Center sign
    const signX = left + Math.floor(width / 2) - 2;
    const signY = top - 3;
    for (let x = signX; x < signX + 4; x++) {
      if (!safe.has(`${x},${signY}`)) {
        room.layout[signY] =
          room.layout[signY].substring(0, x) + 'N' + room.layout[signY].substring(x + 1);
      }
    }

    // Coach and players
    const coachX = left + Math.floor(width / 2);
    const coachY = top + height - 3;
    room.layout[coachY] =
      room.layout[coachY].substring(0, coachX) + 'G' + room.layout[coachY].substring(coachX + 1);

    const playerSpots = [
      { x: left + 5, y: top + 4 },
      { x: left + width - 6, y: top + 4 },
      { x: left + 8, y: top + height - 5 },
      { x: left + width - 9, y: top + height - 5 },
    ];
    playerSpots.forEach((spot) => {
      room.layout[spot.y] =
        room.layout[spot.y].substring(0, spot.x) + 'G' + room.layout[spot.y].substring(spot.x + 1);
    });

    const playerNames = ['Left Tackle Tammy', 'Wide Earl', 'Safety Sue', 'Bobby-Joe Blitz'];
    room.gridironYard = {
      coach: {
        ...createHumanoidIdentity('Coach Hank', 'sage-2'),
        x: coachX,
        y: coachY,
      },
      players: playerSpots.map((spot, index) => ({
        ...createHumanoidIdentity(playerNames[index] ?? 'Yard Player', 'sage-1'),
        x: spot.x,
        y: spot.y,
      })),
      fieldName: 'Glory Inches Yard',
    };
    return true;
  }

  /**
   * Force-spawn a billboard oracle in the current room.
   * This recreates the billboard-maze archetype layout.
   */
  spawnBillboardOracle(): boolean {
    const room = this.getCurrentRoom();
    const grid = this.config.grid;
    const rng = this._rng;
    const safe = new Set<string>();
    // Entrance runup cells
    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < 4 && x < grid.cols; x++) {
        safe.add(`${x},${y}`);
        safe.add(`${grid.cols - 1 - x},${y}`);
      }
    }
    for (let x = 0; x < grid.cols; x++) {
      for (let y = 0; y < 4 && y < grid.rows; y++) {
        safe.add(`${x},${y}`);
        safe.add(`${x},${grid.rows - 1 - y}`);
      }
    }

    const roomWidth = grid.cols;
    const roomHeight = grid.rows;
    const mazeWidth = Math.min(22, roomWidth - 14);
    const mazeHeight = Math.min(14, roomHeight - 10);
    const left = Math.floor((roomWidth - mazeWidth) / 2);
    const top = 4;

    // Fill maze area with 'E' tiles
    for (let y = top; y < top + mazeHeight; y++) {
      for (let x = left; x < left + mazeWidth; x++) {
        if (!safe.has(`${x},${y}`)) {
          room.layout[y] = room.layout[y].substring(0, x) + 'E' + room.layout[y].substring(x + 1);
        }
      }
    }

    // Maze walls - create a simple maze pattern
    const wallPositions = [
      // Outer walls
      { y: top - 1, xStart: left - 1, xEnd: left + mazeWidth + 1 },
      { y: top + mazeHeight, xStart: left - 1, xEnd: left + mazeWidth + 1 },
      // Inner walls for maze effect
      { y: top + 2, xStart: left + 3, xEnd: left + 8 },
      { y: top + 2, xStart: left + 14, xEnd: left + 18 },
      { y: top + 6, xStart: left + 1, xEnd: left + 6 },
      { y: top + 6, xStart: left + 10, xEnd: left + 15 },
      { y: top + 10, xStart: left + 4, xEnd: left + 9 },
      { y: top + 10, xStart: left + 13, xEnd: left + 20 },
    ];
    for (const wall of wallPositions) {
      for (let x = wall.xStart; x < wall.xEnd; x++) {
        if (wall.y >= 0 && wall.y < roomHeight && !safe.has(`${x},${wall.y}`)) {
          room.layout[wall.y] =
            room.layout[wall.y].substring(0, x) + '#' + room.layout[wall.y].substring(x + 1);
        }
      }
    }

    // Glints
    for (let i = 0; i < 5; i++) {
      const gx = left + 2 + Math.floor(rng() * (mazeWidth - 4));
      const gy = top + 2 + Math.floor(rng() * (mazeHeight - 4));
      if (!safe.has(`${gx},${gy}`) && room.layout[gy][gx] === 'E') {
        room.layout[gy] =
          room.layout[gy].substring(0, gx) + 'N' + room.layout[gy].substring(gx + 1);
      }
    }

    // Find an open cell for the sign painter
    let painterX = -1;
    let painterY = -1;
    for (let y = top + mazeHeight + 2; y < roomHeight - 3; y++) {
      for (let x = left; x < left + mazeWidth; x++) {
        if (!safe.has(`${x},${y}`) && room.layout[y][x] === '.') {
          painterX = x;
          painterY = y;
          break;
        }
      }
      if (painterX >= 0) break;
    }
    if (painterX < 0) {
      // Fallback: find any open cell
      for (let y = top; y < roomHeight; y++) {
        for (let x = left; x < left + mazeWidth; x++) {
          if (!safe.has(`${x},${y}`) && room.layout[y][x] === '.') {
            painterX = x;
            painterY = y;
            break;
          }
        }
        if (painterX >= 0) break;
      }
    }
    if (painterX >= 0) {
      room.layout[painterY] =
        room.layout[painterY].substring(0, painterX) +
        'G' +
        room.layout[painterY].substring(painterX + 1);
      const painterNames = ['Sign-Paint Marlene', 'Billboard Dale', 'Ad-Man Walt'];
      const slogans = [
        "SNAKE: IT'S THE ULTIMATE EXPERIENCE!",
        'EAT AN APPLE, GET LONGER!',
        "DON'T CRASH, JUST ASK!",
        'THE FUTURE IS GREEN AND SNAKELIKE!',
        'COILED TO PERFECTION!',
        'UNCOIL YOUR POTENTIAL!',
      ];
      room.billboardOracle = {
        signPainter: {
          ...createHumanoidIdentity(
            painterNames[Math.floor(rng() * painterNames.length)],
            'sage-1',
          ),
          x: painterX,
          y: painterY,
        },
        slogan: slogans[Math.floor(rng() * slogans.length)],
      };
      return true;
    }
    return false;
  }

  /**
   * Force-spawn a road crew in the current room.
   * This recreates the interstate-cut archetype layout.
   */
  spawnRoadCrew(): boolean {
    const room = this.getCurrentRoom();
    const grid = this.config.grid;
    const rng = this._rng;
    const safe = new Set<string>();
    // Entrance runup cells
    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < 4 && x < grid.cols; x++) {
        safe.add(`${x},${y}`);
        safe.add(`${grid.cols - 1 - x},${y}`);
      }
    }
    for (let x = 0; x < grid.cols; x++) {
      for (let y = 0; y < 4 && y < grid.rows; y++) {
        safe.add(`${x},${y}`);
        safe.add(`${x},${grid.rows - 1 - y}`);
      }
    }

    const roomWidth = grid.cols;
    const roomHeight = grid.rows;
    const horizontal = rng() < 0.5;

    const setTile = (x: number, y: number, tile: string) => {
      if (y >= 0 && y < roomHeight && x >= 0 && x < roomWidth && !safe.has(`${x},${y}`)) {
        room.layout[y] = room.layout[y].substring(0, x) + tile + room.layout[y].substring(x + 1);
      }
    };

    if (horizontal) {
      const roadTop = Math.floor(roomHeight / 2) - 2;
      for (let x = 0; x < roomWidth; x++) {
        setTile(x, roadTop + 2, 'A');
      }
      // Road surface
      for (let dy = -1; dy <= 1; dy++) {
        for (let x = 0; x < roomWidth; x++) {
          setTile(x, roadTop + 2 + dy, 'A');
        }
      }
      // Center dashes
      for (let x = 2; x < roomWidth - 2; x += 4) {
        setTile(x, roadTop + 2, 'W');
      }
      // Rock shoulders
      for (let x = 0; x < roomWidth; x++) {
        for (const dy of [-3, 3]) {
          if (room.layout[roadTop + 2 + dy]?.[x] === '.') {
            setTile(x, roadTop + 2 + dy, 'R');
          }
        }
      }
      // Ranger
      let rangerX = -1;
      let rangerY = -1;
      for (let y = 0; y < roomHeight; y++) {
        for (let x = 0; x < roomWidth; x++) {
          if (!safe.has(`${x},${y}`) && room.layout[y][x] === '.') {
            rangerX = x;
            rangerY = y;
            break;
          }
        }
        if (rangerX >= 0) break;
      }
      if (rangerX >= 0) {
        setTile(rangerX, rangerY, 'G');
        const rangerNames = ['Cone Ranger Buck', 'Shoulder Sue', 'Detour Dale'];
        const roadNames = [
          'Route 66',
          'Snake Alley',
          'The Coil Expressway',
          'Liberty Lane',
          'Midnight Drive',
        ];
        room.roadCrew = {
          ranger: {
            ...createHumanoidIdentity(
              rangerNames[Math.floor(rng() * rangerNames.length)],
              'sage-1',
            ),
            x: rangerX,
            y: rangerY,
          },
          roadName: roadNames[Math.floor(rng() * roadNames.length)],
        };
        return true;
      }
    } else {
      const roadLeft = Math.floor(roomWidth / 2) - 2;
      for (let y = 0; y < roomHeight; y++) {
        setTile(roadLeft + 2, y, 'A');
      }
      // Road surface
      for (let dx = -1; dx <= 1; dx++) {
        for (let y = 0; y < roomHeight; y++) {
          setTile(roadLeft + 2 + dx, y, 'A');
        }
      }
      // Center dashes
      for (let y = 2; y < roomHeight - 2; y += 4) {
        setTile(roadLeft + 2, y, 'W');
      }
      // Rock shoulders
      for (let y = 0; y < roomHeight; y++) {
        for (const dx of [-3, 3]) {
          if (room.layout[y]?.[roadLeft + 2 + dx] === '.') {
            setTile(roadLeft + 2 + dx, y, 'R');
          }
        }
      }
      // Ranger
      let rangerX = -1;
      let rangerY = -1;
      for (let y = 0; y < roomHeight; y++) {
        for (let x = 0; x < roomWidth; x++) {
          if (!safe.has(`${x},${y}`) && room.layout[y][x] === '.') {
            rangerX = x;
            rangerY = y;
            break;
          }
        }
        if (rangerX >= 0) break;
      }
      if (rangerX >= 0) {
        setTile(rangerX, rangerY, 'G');
        const rangerNames = ['Cone Ranger Buck', 'Shoulder Sue', 'Detour Dale'];
        const roadNames = [
          'Route 66',
          'Snake Alley',
          'The Coil Expressway',
          'Liberty Lane',
          'Midnight Drive',
        ];
        room.roadCrew = {
          ranger: {
            ...createHumanoidIdentity(
              rangerNames[Math.floor(rng() * rangerNames.length)],
              'sage-1',
            ),
            x: rangerX,
            y: rangerY,
          },
          roadName: roadNames[Math.floor(rng() * roadNames.length)],
        };
        return true;
      }
    }
    return false;
  }

  /**
   * Force-spawn a roadside monument in the current room.
   * This recreates the monument-plaza archetype layout.
   */
  spawnRoadsideMonumentAlt(): boolean {
    const room = this.getCurrentRoom();
    const grid = this.config.grid;
    const rng = this._rng;
    const safe = new Set<string>();
    // Entrance runup cells
    for (let y = 0; y < grid.rows; y++) {
      for (let x = 0; x < 4 && x < grid.cols; x++) {
        safe.add(`${x},${y}`);
        safe.add(`${grid.cols - 1 - x},${y}`);
      }
    }
    for (let x = 0; x < grid.cols; x++) {
      for (let y = 0; y < 4 && y < grid.rows; y++) {
        safe.add(`${x},${y}`);
        safe.add(`${x},${grid.rows - 1 - y}`);
      }
    }

    const roomWidth = grid.cols;
    const roomHeight = grid.rows;
    const plazaWidth = Math.min(18, roomWidth - 10);
    const plazaHeight = Math.min(10, roomHeight - 10);
    const left = Math.floor((roomWidth - plazaWidth) / 2);
    const top = 4;

    // Fill plaza
    for (let y = top; y < top + plazaHeight; y++) {
      for (let x = left; x < left + plazaWidth; x++) {
        if (!safe.has(`${x},${y}`)) {
          room.layout[y] = room.layout[y].substring(0, x) + 'E' + room.layout[y].substring(x + 1);
        }
      }
    }

    // Monument
    const monumentLeft = Math.floor(roomWidth / 2) - 2;
    const monumentTop = top + 2;
    for (let x = monumentLeft; x < monumentLeft + 5; x++) {
      if (!safe.has(`${x},${monumentTop}`)) {
        room.layout[monumentTop] =
          room.layout[monumentTop].substring(0, x) +
          '#' +
          room.layout[monumentTop].substring(x + 1);
      }
    }
    // Monument sign
    const signX = monumentLeft + 1;
    const signY = monumentTop - 1;
    if (!safe.has(`${signX},${signY}`))
      room.layout[signY] =
        room.layout[signY].substring(0, signX) + 'M' + room.layout[signY].substring(signX + 1);
    if (!safe.has(`${signX + 1},${signY}`))
      room.layout[signY] =
        room.layout[signY].substring(0, signX + 1) + 'M' + room.layout[signY].substring(signX + 2);
    if (!safe.has(`${signX + 2},${signY}`))
      room.layout[signY] =
        room.layout[signY].substring(0, signX + 2) + 'M' + room.layout[signY].substring(signX + 3);

    // Path
    const pathX = Math.floor(roomWidth / 2);
    for (let y = top + plazaHeight; y < roomHeight - 4; y++) {
      for (let dx = -1; dx <= 1; dx++) {
        const x = pathX + dx;
        if (!safe.has(`${x},${y}`) && room.layout[y]?.[x] === '.') {
          room.layout[y] = room.layout[y].substring(0, x) + 'W' + room.layout[y].substring(x + 1);
        }
      }
    }

    // Glints
    for (let i = 0; i < 5; i++) {
      const gx = left + 1 + Math.floor(rng() * (plazaWidth - 2));
      const gy = top + 1 + Math.floor(rng() * (plazaHeight - 2));
      if (!safe.has(`${gx},${gy}`) && room.layout[gy]?.[gx] === 'E') {
        room.layout[gy] =
          room.layout[gy].substring(0, gx) + 'N' + room.layout[gy].substring(gx + 1);
      }
    }

    // Try to place the monument via tryPlaceRoadsideMonument for proper NPC placement
    // First clear the plaza layout to let the placement function work
    for (let y = top; y < top + plazaHeight; y++) {
      for (let x = left; x < left + plazaWidth; x++) {
        if (room.layout[y][x] === 'E') {
          room.layout[y] = room.layout[y].substring(0, x) + '.' + room.layout[y].substring(x + 1);
        }
      }
    }
    // Remove the monument structure
    for (let x = monumentLeft; x < monumentLeft + 5; x++) {
      if (room.layout[monumentTop]?.[x] === '#') {
        room.layout[monumentTop] =
          room.layout[monumentTop].substring(0, x) +
          '.' +
          room.layout[monumentTop].substring(x + 1);
      }
    }

    // Now try to place it properly
    const layout2d = this.layoutTo2D(room.layout);
    const result = tryPlaceRoadsideMonument(layout2d, grid, rng, {
      forbiddenCells: safe,
      margin: 5,
    });
    if (!result) {
      // Restore the plaza layout as fallback
      for (let y = top; y < top + plazaHeight; y++) {
        for (let x = left; x < left + plazaWidth; x++) {
          if (room.layout[y][x] === '.') {
            room.layout[y] = room.layout[y].substring(0, x) + 'E' + room.layout[y].substring(x + 1);
          }
        }
      }
      // Restore monument
      for (let x = monumentLeft; x < monumentLeft + 5; x++) {
        if (!safe.has(`${x},${monumentTop}`)) {
          room.layout[monumentTop] =
            room.layout[monumentTop].substring(0, x) +
            '#' +
            room.layout[monumentTop].substring(x + 1);
        }
      }
      const signX2 = monumentLeft + 1;
      const signY2 = monumentTop - 1;
      if (!safe.has(`${signX2},${signY2}`))
        room.layout[signY2] =
          room.layout[signY2].substring(0, signX2) +
          'M' +
          room.layout[signY2].substring(signX2 + 1);
      if (!safe.has(`${signX2 + 1},${signY2}`))
        room.layout[signY2] =
          room.layout[signY2].substring(0, signX2 + 1) +
          'M' +
          room.layout[signY2].substring(signX2 + 2);
      if (!safe.has(`${signX2 + 2},${signY2}`))
        room.layout[signY2] =
          room.layout[signY2].substring(0, signX2 + 2) +
          'M' +
          room.layout[signY2].substring(signX2 + 3);
      // Place NPCs manually
      const monumentNames = ['Historical Hank', 'Monument Mary', 'Landmark Larry'];
      const docentNames = ['Docent Diane', 'Guide Greg', 'Tour Tom'];
      const monumentName = 'The Great Serpent Stone';
      room.roadsideMonument = {
        docent: {
          ...createHumanoidIdentity(docentNames[Math.floor(rng() * docentNames.length)], 'sage-1'),
          x: Math.floor(roomWidth / 2),
          y: top + plazaHeight + 2,
        },
        ranger: {
          ...createHumanoidIdentity(
            monumentNames[Math.floor(rng() * monumentNames.length)],
            'sage-2',
          ),
          x: left + Math.floor(plazaWidth / 2),
          y: top + plazaHeight + 4,
        },
        hasBlessings: rng() < 0.5,
        monumentName,
      };
      room.questGiver = room.roadsideMonument.docent;
      return true;
    }
    room.layout = this.layoutFrom2D(layout2d);
    room.roadsideMonument = result;
    room.questGiver = result.docent;
    return true;
  }

  /**
   * Force-spawn all possible structures in the current room.
   * This is the ultimate "I want to see everything" cheat.
   */
  spawnAllStructures(): boolean {
    const results: Array<{ name: string; ok: boolean }> = [];

    // Try each structure placement
    results.push({ name: 'village', ok: this.spawnVillage() });
    results.push({ name: 'goblin-camp', ok: this.spawnGoblinCamp() });
    results.push({ name: 'quest-house', ok: this.spawnQuestHouse() });
    results.push({ name: 'snake-mcdonalds', ok: this.spawnSnakeMcDonalds() });
    results.push({ name: 'shrine', ok: this.spawnShrine() });
    results.push({ name: 'ramen-stand', ok: this.spawnRamenStand() });
    results.push({ name: 'koi-pond', ok: this.spawnKoiPond() });
    results.push({ name: 'tengu-camp', ok: this.spawnTenguCamp() });
    results.push({ name: 'roadside-monument', ok: this.spawnRoadsideMonument() });
    results.push({ name: 'all-nite-diner', ok: this.spawnAllNiteDiner() });
    results.push({ name: 'firework-stand', ok: this.spawnFireworkStand() });
    results.push({ name: 'jackalope-lodge', ok: this.spawnJackalopeLodge() });
    results.push({ name: 'moleman-dig-site', ok: this.spawnMolemanDigSite() });
    results.push({ name: 'garage', ok: this.spawnGarage() });
    results.push({ name: 'motel-pool', ok: this.spawnMotelPool() });
    results.push({ name: 'gridiron-yard', ok: this.spawnGridironYard() });
    results.push({ name: 'billboard-oracle', ok: this.spawnBillboardOracle() });
    results.push({ name: 'road-crew', ok: this.spawnRoadCrew() });
    results.push({ name: 'roadside-monument-alt', ok: this.spawnRoadsideMonumentAlt() });

    const successCount = results.filter((r) => r.ok).length;
    const failed = results.filter((r) => !r.ok).map((r) => r.name);

    if (successCount > 0) {
      console.info(
        `[SnakeGame] Spawned ${successCount} structures:`,
        results.filter((r) => r.ok).map((r) => r.name),
      );
    }
    if (failed.length > 0) {
      console.warn(`[SnakeGame] Failed to spawn: ${failed.join(', ')}`);
    }

    return successCount > 0;
  }

  /**
   * Clear the current room of all structures, obstacles, and walls.
   * Replaces walls (#), water (~), and decorative tiles with open floor (.).
   * Preserves portals (H), cave/layer entrances (@), and other important tiles.
   */
  clearRoom(): void {
    const room = this.getCurrentRoom();
    const grid = this.config.grid;
    let clearedCount = 0;

    // Structure data to clear
    room.questGiver = undefined;
    room.village = undefined;
    room.goblinCamp = undefined;
    room.town = undefined;
    room.townPerimeter = undefined;
    room.snakeMcDonalds = undefined;
    room.shrine = undefined;
    room.ramenStand = undefined;
    room.koiPond = undefined;
    room.motelPool = undefined;
    room.tenguCamp = undefined;
    room.roadsideMonument = undefined;
    room.allNiteDiner = undefined;
    room.fireworkStand = undefined;
    room.jackalopeLodge = undefined;
    room.gridironYard = undefined;
    room.billboardOracle = undefined;
    room.roadCrew = undefined;
    room.molemanDigSite = undefined;
    room.garage = undefined;
    room.cars = undefined;
    room.bulletTrainStation = undefined;
    room.temperatureReliefs = undefined;
    room.caveEntrances = undefined;
    room.layerEntrances = undefined;
    room.cave = undefined;
    room.layer = undefined;
    room.minecraftBlocks = undefined;
    room.minecraftCropData = undefined;
    room.vegetation = undefined;

    // Clear the layout: replace walls and obstacles with floor
    for (let y = 0; y < grid.rows; y++) {
      const row = room.layout[y];
      if (!row) continue;
      let rowChanged = false;
      const chars = row.split('');
      for (let x = 0; x < grid.cols; x++) {
        const tile = chars[x];
        // Keep important tiles: portals (H), entrances (@), floor (.), NPCs (G)
        // Keep apples/enemies that may have been placed
        // Clear walls (#), water (~), dry pool (O), roads (A), paths (W), and decorations
        if (
          tile === '#' ||
          tile === '~' ||
          tile === 'O' ||
          tile === 'A' ||
          tile === 'W' ||
          tile === 'E' ||
          tile === 'L' ||
          tile === 'N' ||
          tile === 'M' ||
          tile === 'T' ||
          tile === 'B' ||
          tile === 'C' ||
          tile === 'F' ||
          tile === 'R' ||
          tile === 'D'
        ) {
          chars[x] = '.';
          rowChanged = true;
          clearedCount++;
        }
      }
      if (rowChanged) {
        room.layout[y] = chars.join('');
      }
    }

    console.info(`[SnakeGame] Cleared ${clearedCount} tiles in room ${room.id}.`);
  }

  getActiveQuests(): Quest[] {
    return this.questController.getActive();
  }

  getCompletedQuestIds(): string[] {
    return this.questController.getCompletedIds();
  }

  getAcceptedQuestIds(): string[] {
    return this.questController.getAcceptedIds();
  }

  getAcceptedQuests(): Quest[] {
    const acceptedIds = new Set(this.questController.getAcceptedIds());
    return this.registry.getAll().filter((quest) => acceptedIds.has(quest.id));
  }

  getAllQuests(): Quest[] {
    return this.registry.getAll();
  }

  getTownQuestBoardOptions(): TownQuestOption[] {
    const town = this.getCurrentTown();
    if (!town) {
      return [];
    }
    return this.questController
      .getOfferableQuests(this)
      .filter((quest) => !TOWN_QUEST_EXCLUDED_IDS.has(quest.id))
      .filter((quest) => this.getQuestScale(quest.id) === 'small')
      .sort(
        (a, b) =>
          this.stableQuestSortValue(`${town.id}:board:${a.id}`) -
          this.stableQuestSortValue(`${town.id}:board:${b.id}`),
      )
      .slice(0, 4)
      .map((quest) => this.toTownQuestOption(quest));
  }

  getTownBoardView(): TownBoardView | null {
    const town = this.getCurrentTown();
    if (!town) {
      return null;
    }
    const civic = this.getTownCivicState(town);
    const latestResult = civic.electionHistory[civic.electionHistory.length - 1];
    const platformId = civic.activeElection?.platformId ?? civic.enactedPlatformId;
    const mayorName =
      civic.mayor.kind === 'player'
        ? 'Snake'
        : civic.mayor.kind === 'actor'
          ? (this.actors.getActor(civic.mayor.actorId)?.displayName ?? 'the Mayor')
          : 'Vacant';
    return {
      townId: town.id,
      townName: town.name,
      quests: this.getTownQuestBoardOptions(),
      campaignStatus: civic.activeElection
        ? this.buildTownBoardCampaignStatus(town, civic)
        : undefined,
      latestResult: latestResult
        ? {
            mayorName,
            platformLabel: getMayoralPlatform(latestResult.platformId).label,
            lastElectionLine: this.formatTownElectionResultLine(latestResult),
            playerWon: latestResult.winner.kind === 'player',
          }
        : undefined,
      mayorOffice:
        civic.mayor.kind !== 'vacant'
          ? {
              mayorName,
              platformLabel: platformId ? getMayoralPlatform(platformId).label : undefined,
            }
          : undefined,
    };
  }

  getPlayerCivicOfficeSummaries(): CivicOfficeSummary[] {
    return this.createTownRuntimeStore()
      .list()
      .filter((runtime) => runtime.civic.mayor.kind === 'player' && runtime.civic.enactedPlatformId)
      .map((runtime) => ({
        townId: runtime.townId,
        townName: this.findTownById(runtime.townId)?.name ?? runtime.townId,
        platformLabel: getMayoralPlatform(runtime.civic.enactedPlatformId!).label,
      }))
      .sort((a, b) => a.townName.localeCompare(b.townName));
  }

  private buildTownBoardCampaignStatus(
    town: TownStructure,
    civic: TownCivicState,
  ): TownBoardView['campaignStatus'] {
    const poll = this.pollTownElection(town, civic);
    const incumbentName =
      civic.activeElection?.incumbentActorId &&
      this.actors.getActor(civic.activeElection.incumbentActorId)?.displayName
        ? this.actors.getActor(civic.activeElection.incumbentActorId)!.displayName
        : 'Incumbent Mayor';
    return poll
      ? {
          incumbentName,
          playerName: 'Snake',
          incumbentPercent: poll.incumbentPercent,
          playerPercent: poll.playerPercent,
          summary: poll.tooCloseToCall ? 'Too Close To Call' : this.pollLeaderLine(poll),
        }
      : undefined;
  }

  private pollTownElection(
    town: TownStructure,
    civic: TownCivicState,
  ): TownElectionPoll | undefined {
    this.ensureActorsForTown(town.id);
    const voters = this.actors.getActorsForTown(town.id).map((actor) => ({
      actor,
      knowledge: this.getCivicVoterKnowledge(actor),
    }));
    return this.civic.pollElection({
      town,
      civic,
      voters,
      worldDay: this.getAtmosphereState().worldDay,
    });
  }

  private pollLeaderLine(poll: TownElectionPoll): string {
    return poll.playerPercent >= poll.incumbentPercent ? 'Snake Leads' : 'Mayor Leads';
  }

  private formatTownElectionResultLine(result: TownCivicState['electionHistory'][number]): string {
    const playerName = 'Snake';
    const incumbentName = result.incumbentActorId
      ? (this.actors.getActor(result.incumbentActorId)?.displayName ?? 'Incumbent Mayor')
      : 'Incumbent Mayor';
    return `${playerName} ${result.playerVotes} - ${incumbentName} ${result.incumbentVotes}`;
  }

  acceptTownQuestBoardQuest(questId: string): { ok: boolean; message: string; quest?: Quest } {
    const options = this.getTownQuestBoardOptions();
    if (!options.some((option) => option.id === questId)) {
      return { ok: false, message: 'That notice is no longer available.' };
    }
    const accepted = this.questController.acceptSpecificQuestById(questId, this);
    if (!accepted) {
      return { ok: false, message: 'That notice has already been handled.' };
    }
    this.setActiveQuestMarkerQuestId(accepted.id);
    return { ok: true, message: `Accepted: ${accepted.label}.`, quest: accepted };
  }

  getTownLargeQuestOption(): TownQuestOption | null {
    const town = this.getCurrentTown();
    if (!town) {
      return null;
    }
    if (!this.getCurrentTownLargeQuestGiver(town)) {
      return null;
    }
    const quest = this.getTownLargeQuestForTown(town);
    return quest ? this.toTownQuestOption(quest) : null;
  }

  getTownLargeQuestForActor(actorId?: string): Quest | null {
    const town = this.getCurrentTown();
    if (!town) {
      return null;
    }
    if (actorId && !this.isCurrentTownLargeQuestGiverActor(actorId)) {
      return null;
    }
    if (!this.getCurrentTownLargeQuestGiver(town)) {
      return null;
    }
    return this.getTownLargeQuestForTown(town);
  }

  acceptTownLargeQuest(actorId?: string): { ok: boolean; message: string; quest?: Quest } {
    if (actorId && !this.isCurrentTownLargeQuestGiverActor(actorId)) {
      return { ok: false, message: 'That person has no large job for you.' };
    }
    const option = this.getTownLargeQuestOption();
    if (!option) {
      return { ok: false, message: 'No larger work is available here right now.' };
    }
    const accepted = this.questController.acceptSpecificQuestById(
      option.id,
      this,
      this.snake.currentRoomId,
    );
    if (!accepted) {
      return { ok: false, message: 'That job slipped away before you could accept it.' };
    }
    this.setActiveQuestMarkerQuestId(accepted.id);
    return { ok: true, message: `Accepted: ${accepted.label}.`, quest: accepted };
  }

  isCurrentTownLargeQuestGiverActor(actorId: string): boolean {
    const town = this.getCurrentTown();
    if (!town) {
      return false;
    }
    const giver = this.getCurrentTownLargeQuestGiver(town);
    if (!giver) {
      return false;
    }
    const expected = giver.actorId ?? actorIdForTownResident(town.id, giver.id, giver.role);
    return actorId === expected;
  }

  setActiveQuestMarkerQuestId(questId: string | undefined): boolean {
    if (!questId) {
      this.setFlag('quest.activeMarkerId', undefined);
      return true;
    }
    const known = new Set([
      ...this.questController.getAcceptedIds(),
      ...this.questController.getActive().map((quest) => quest.id),
      ...this.questController.getCompletedIds(),
    ]);
    if (!known.has(questId)) {
      return false;
    }
    this.setFlag('quest.activeMarkerId', questId);
    return true;
  }

  getActiveQuestMarkerQuestId(): string | undefined {
    return this.getFlag<string>('quest.activeMarkerId');
  }

  getQuestObjectiveSummaries(questId: string): QuestObjectiveSummary[] {
    return this.questObjectiveSummariesFromMarkers(questId, this.collectQuestMapMarkers());
  }

  private questObjectiveSummariesFromMarkers(
    questId: string,
    markers: readonly QuestMapMarker[],
  ): QuestObjectiveSummary[] {
    return markers
      .filter((marker) => marker.questId === questId)
      .map((marker) => {
        const [x = 0, y = 0, z = 0] = marker.roomId.split(',').map((part) => Number(part));
        return {
          roomId: marker.roomId,
          label: marker.label,
          kind: marker.kind,
          coordinates: { x, y, z },
        };
      });
  }

  getOfferedQuest(): Quest | null {
    return this.questController.getOffered();
  }

  acceptOfferedQuest(): Quest | null {
    return this.questController.acceptOffered(this);
  }

  rejectOfferedQuest(): void {
    this.questController.rejectOffered();
  }

  startGreenPurchaseCheat(): boolean {
    if (
      this.getStagedQuestInstances().some(
        (instance) =>
          instance.questId === 'green-purchase' &&
          instance.stage !== 'failed' &&
          instance.stage !== 'completed',
      )
    ) {
      return false;
    }
    this.ensureGreenPurchaseCheatGiver();
    const quest = this.questController.offerSpecificQuestById(
      'green-purchase',
      this,
      this.snake.currentRoomId,
    );
    if (!quest) {
      return false;
    }
    return Boolean(this.questController.acceptOffered(this));
  }

  startFindMyBabyCheat(): boolean {
    if (
      this.getStagedQuestInstances().some(
        (instance) =>
          instance.questId === 'find-my-baby' &&
          instance.stage !== 'failed' &&
          instance.stage !== 'completed',
      )
    ) {
      return false;
    }
    this.ensureQuestCheatGiver(
      'npc-worried-parent',
      'The Worried Parent',
      'sage-1',
      'The Worried Parent appears with a cradle-shaped problem.',
    );
    const quest = this.questController.offerSpecificQuestById(
      'find-my-baby',
      this,
      this.snake.currentRoomId,
    );
    if (!quest) {
      return false;
    }
    return Boolean(this.questController.acceptOffered(this));
  }

  startFreakYouCheat(): boolean {
    if (
      this.getStagedQuestInstances().some(
        (instance) =>
          instance.questId === 'freak-you' &&
          instance.stage !== 'failed' &&
          instance.stage !== 'completed',
      )
    ) {
      return false;
    }
    this.ensureQuestCheatGiver(
      'npc-time-traveler',
      'The Time Traveler',
      'sage-2',
      'The Time Traveler appears already afraid of you.',
    );
    const quest = this.questController.offerSpecificQuestById(
      'freak-you',
      this,
      this.snake.currentRoomId,
    );
    if (!quest) {
      return false;
    }
    return Boolean(this.questController.acceptOffered(this));
  }

  requestQuestFromGiver(roomId: string): QuestGiverRequest {
    const turnIn = this.tryGetStagedQuestTurnIn(roomId);
    if (turnIn) {
      return turnIn;
    }
    const stagedActive = this.getStagedQuestInstances().find(
      (instance) =>
        instance.giverRoomId === roomId &&
        instance.stage !== 'completed' &&
        instance.stage !== 'failed',
    );
    if (stagedActive) {
      return {
        quest: this.registry.getById(stagedActive.questId) ?? null,
        state: 'active',
      };
    }
    return this.questController.getQuestForGiver(roomId, this);
  }

  private getQuestScale(questId: string): 'small' | 'large' {
    return LARGE_TOWN_QUEST_IDS.has(questId) || this.requiresQuestGiver(questId)
      ? 'large'
      : 'small';
  }

  private getCurrentTownLargeQuestGiver(
    town: TownStructure,
  ): TownStructure['residents'][number] | null {
    const roomId = this.snake.currentRoomId;
    return (
      town.residents.find(
        (resident) => resident.role === 'questGiver' && resident.workRoomId === roomId,
      ) ?? null
    );
  }

  private getTownLargeQuestForTown(town: TownStructure): Quest | null {
    const key = `town.largeQuest.${town.id}`;
    const selectedQuestId = this.getFlag<string>(key);
    const offerable = this.questController
      .getOfferableQuests(this, this.snake.currentRoomId)
      .filter((candidate) => !TOWN_QUEST_EXCLUDED_IDS.has(candidate.id))
      .filter((candidate) => this.getQuestScale(candidate.id) === 'large');
    if (selectedQuestId) {
      return offerable.find((quest) => quest.id === selectedQuestId) ?? null;
    }
    const quest = offerable.sort(
      (a, b) =>
        this.stableQuestSortValue(`${town.id}:large:${a.id}`) -
        this.stableQuestSortValue(`${town.id}:large:${b.id}`),
    )[0];
    if (!quest) {
      return null;
    }
    this.setFlag(key, quest.id);
    return quest;
  }

  private toTownQuestOption(quest: Quest): TownQuestOption {
    const questStrings = i18n.getQuestString(quest.id) ?? {
      label: quest.label,
      description: quest.description,
    };
    return {
      id: quest.id,
      label: questStrings.label,
      description: questStrings.description,
    };
  }

  private stableQuestSortValue(input: string): number {
    let hash = 2166136261;
    for (let i = 0; i < input.length; i++) {
      hash ^= input.charCodeAt(i);
      hash = Math.imul(hash, 16777619);
    }
    return hash >>> 0;
  }

  requiresQuestGiver(questId: string): boolean {
    return (
      questId === 'tax-collector-future-body' ||
      questId === 'green-purchase' ||
      questId === 'find-my-baby' ||
      questId === 'goblin-ledger-debt' ||
      questId === 'freak-you' ||
      getStoryQuestDefinition(questId) !== undefined
    );
  }

  canOfferQuestFromGiver(questId: string, giverRoomId: string): boolean {
    const chapter = getStoryQuestDefinition(questId);
    if (chapter && chapter.id !== 'crystal-clause' && chapter.id !== 'crystal-aftermath') {
      return giverRoomId === this.snake.currentRoomId && this.storyQuestState(chapter) !== null;
    }
    if (questId === 'crystal-clause') {
      return this.getActorsInCurrentRoom().some(
        (actor) => actor.role === 'wizard' && actor.presence?.roomId === giverRoomId,
      );
    }
    if (questId === 'crystal-aftermath') {
      return this.storyQuestState(CRYSTAL_AFTERMATH) !== null;
    }
    if (questId === 'green-purchase') {
      return this.findForestRoomNear(giverRoomId, 10, 12) !== null;
    }
    return true;
  }

  onQuestAcceptedFromGiver(quest: Quest, giverRoomId?: string): void {
    if (!giverRoomId) {
      return;
    }
    if (quest.id === 'tax-collector-future-body') {
      this.startTaxCollectorQuest(giverRoomId);
    } else if (quest.id === 'find-my-baby') {
      this.startFindMyBabyQuest(giverRoomId);
    } else if (quest.id === 'goblin-ledger-debt') {
      this.startGoblinLedgerDebtQuest(giverRoomId);
    } else if (quest.id === 'freak-you') {
      this.startFreakYouQuest(giverRoomId);
    } else if (quest.id === 'green-purchase') {
      this.startGreenPurchaseQuest(giverRoomId);
    }
  }

  getQuestMapMarkers(): QuestMapMarker[] {
    return this.selectQuestMapMarkers(this.collectQuestMapMarkers());
  }

  private selectQuestMapMarkers(markers: QuestMapMarker[]): QuestMapMarker[] {
    const activeQuestId = this.getActiveQuestMarkerQuestId();
    if (!activeQuestId) {
      return markers;
    }
    const filtered = markers.filter((marker) => marker.questId === activeQuestId);
    return filtered.length > 0 ? filtered : markers;
  }

  private collectQuestMapMarkers(): QuestMapMarker[] {
    const markers: QuestMapMarker[] = [];
    for (const instance of this.getStagedQuestInstances()) {
      if (instance.stage === 'failed' || instance.stage === 'completed') {
        continue;
      }
      if (instance.questId === 'tax-collector-future-body') {
        if (instance.stage === 'return-to-giver') {
          markers.push({
            questId: instance.questId,
            roomId: instance.giverRoomId,
            kind: 'turn-in',
            label: 'Tax Collector',
            color: 0x5dd6a2,
          });
        } else {
          for (const office of instance.offices ?? []) {
            if (!office.paid) {
              markers.push({
                questId: instance.questId,
                roomId: office.roomId,
                kind: 'office',
                label: office.id.replace('office-', 'Tax '),
                color: 0xffd166,
              });
            }
          }
        }
      } else if (instance.questId === 'find-my-baby') {
        const carrying = instance.stage === 'carry-baby' || instance.carriedItemId === 'quest-baby';
        markers.push({
          questId: instance.questId,
          roomId: carrying ? instance.giverRoomId : (instance.targetRoomId ?? instance.giverRoomId),
          kind: carrying ? 'turn-in' : 'target',
          label: carrying ? 'Parent' : 'Baby',
          color: carrying ? 0x5dd6a2 : 0x9ad1ff,
        });
      } else if (instance.questId === 'deep-lying-bouquet') {
        const carrying =
          instance.stage === 'carry-bouquet' || instance.carriedItemId === 'deep-lying-bouquet';
        markers.push({
          questId: instance.questId,
          roomId: carrying ? instance.giverRoomId : (instance.targetRoomId ?? instance.giverRoomId),
          kind: carrying ? 'turn-in' : 'target',
          label: carrying ? 'Wedding' : 'Bouquet',
          color: carrying ? 0xffbdfd : 0xaec4ff,
        });
      } else if (instance.questId === 'goblin-ledger-debt') {
        const carrying =
          instance.stage === 'carry-goblin-stamp' ||
          instance.carriedItemId === 'goblin-ledger-stamp';
        markers.push({
          questId: instance.questId,
          roomId: carrying ? instance.giverRoomId : (instance.targetRoomId ?? instance.giverRoomId),
          kind: carrying ? 'turn-in' : 'target',
          label: carrying ? 'Goblin Clerk' : 'Ledger Stamp',
          color: carrying ? 0xb6ff6a : 0xffd166,
        });
      } else if (instance.questId === 'freak-you') {
        const bossRoomId = instance.bossId ? this.bosses.getBossHeadRoomId(instance.bossId) : null;
        markers.push({
          questId: instance.questId,
          roomId:
            instance.stage === 'return-to-giver'
              ? instance.giverRoomId
              : (bossRoomId ?? instance.targetRoomId ?? instance.giverRoomId),
          kind: instance.stage === 'return-to-giver' ? 'turn-in' : 'danger',
          label: instance.stage === 'return-to-giver' ? 'Time Traveler' : 'Freak You',
          color: instance.stage === 'return-to-giver' ? 0x5dd6a2 : 0xff3b3b,
        });
      } else if (instance.questId === 'green-purchase') {
        const roomId =
          instance.stage === 'buy-substance'
            ? this.snake.currentRoomId === instance.deepRoomId ||
              this.snake.currentRoomId === instance.merchantRoomId
              ? (instance.merchantRoomId ?? instance.deepRoomId)
              : instance.targetRoomId
            : instance.stage === 'return-to-giver'
              ? instance.giverRoomId
              : instance.stage === 'escape-radiation' &&
                  instance.carriedItemId === 'radioactive-substance'
                ? this.snake.currentRoomId === instance.deepRoomId
                  ? instance.deepRoomId
                  : instance.giverRoomId
                : instance.targetRoomId;
        if (roomId) {
          const buying = instance.stage === 'buy-substance';
          const escaping =
            instance.stage === 'escape-radiation' || instance.stage === 'return-to-giver';
          markers.push({
            questId: instance.questId,
            roomId,
            kind: escaping ? 'danger' : 'target',
            label: buying ? 'Merchant' : escaping ? 'Return' : 'Teleporter',
            color: buying ? 0xffd166 : escaping ? 0x7cff3a : 0x51ff8a,
          });
        }
      } else if (instance.questId === 'starforged-heliopause') {
        markers.push({
          questId: instance.questId,
          roomId: instance.targetRoomId ?? instance.giverRoomId,
          kind: 'target',
          label: 'Heliopause Artifact',
          color: 0x9df7ff,
        });
      }
    }
    const crystal = this.storyQuestState(CRYSTAL_CLAUSE);
    if (crystal && (crystal.stage === 'hunting' || crystal.stage === 'ready')) {
      const knownCamp = this.getGeneratedRoomIds().find((roomId) =>
        Boolean(this.world.peekCachedRoom(roomId)?.goblinCamp),
      );
      const destination = crystal.stage === 'ready' ? crystal.giverRoomId : knownCamp;
      if (destination) {
        markers.push({
          questId: CRYSTAL_CLAUSE.id,
          roomId: destination,
          kind: crystal.stage === 'ready' ? 'turn-in' : 'target',
          label: crystal.stage === 'ready' ? 'Crystal Wizard' : 'Goblin Camp',
          color: crystal.stage === 'ready' ? 0x5dd6a2 : 0xffd166,
        });
      }
    }
    for (const definition of STORY_QUESTS) {
      if (definition.id === CRYSTAL_CLAUSE.id) continue;
      const state = this.storyQuestState(definition);
      const travel = definition.worldDestination;
      if (
        state &&
        travel &&
        state.stage === travel.stage &&
        this.getAcceptedQuestIds().includes(definition.id)
      ) {
        const baseline = state.worldBaselines?.[travel.counter.key];
        const current = this.getFlag<number>(travel.counter.key) ?? 0;
        const isReady = baseline !== undefined && current - baseline >= travel.counter.increase;
        const discoveredSite = this.getGeneratedRoomIds().find((roomId) =>
          Boolean(this.world.peekCachedRoom(roomId)?.[travel.feature]),
        );
        const destination = isReady ? state.giverRoomId : discoveredSite;
        if (destination) {
          markers.push({
            questId: definition.id,
            roomId: destination,
            kind: isReady ? 'turn-in' : 'target',
            label: isReady ? definition.label : travel.label,
            color: isReady ? 0x5dd6a2 : 0xffd166,
          });
        }
      }
      if (
        state?.giverRoomId &&
        definition.returnStages?.includes(state.stage) &&
        this.getAcceptedQuestIds().includes(definition.id)
      ) {
        markers.push({
          questId: definition.id,
          roomId: state.giverRoomId,
          kind: 'turn-in',
          label: definition.label,
          color: 0x5dd6a2,
        });
      }
    }
    return markers;
  }

  getQuestSubtasks(questId: string): string[] {
    const chapter = getStoryQuestDefinition(questId);
    if (chapter) {
      const state = this.storyQuestState(chapter);
      return state ? storyQuestObjectives(chapter, state, this.storyQuestWorldCounters()) : [];
    }
    const instance = this.getStagedQuestInstances().find((quest) => quest.questId === questId);
    if (!instance) {
      return [];
    }
    if (instance.stage === 'failed') {
      return [`[!] Failed: ${instance.failureReason ?? 'quest failed'}`];
    }
    if (instance.stage === 'completed') {
      return ['[x] Completed'];
    }
    if (questId === 'tax-collector-future-body') {
      const offices = instance.offices ?? [];
      const officeLines = offices.map((office, index) => {
        const status = office.paid ? '[x]' : '[ ]';
        const method = office.method ? ` (${office.method})` : '';
        return `${status} Tax office ${index + 1}${method}`;
      });
      if (instance.stage === 'return-to-giver') {
        return [...officeLines, '[ ] Return to the original tax collector'];
      }
      return [...officeLines, '[ ] Bring all receipts back to the collector'];
    }
    if (questId === 'find-my-baby') {
      return [
        `${instance.stage === 'find-baby' ? '[ ]' : '[x]'} Find the missing baby`,
        `${instance.stage === 'return-to-giver' ? '[ ]' : instance.stage === 'find-baby' ? '[ ]' : '[x]'} Return the baby to the original NPC`,
      ];
    }
    if (questId === 'deep-lying-bouquet') {
      return [
        `${instance.stage === 'find-bouquet' ? '[ ]' : '[x]'} Find the Deep-Lying Bouquet in a cold room`,
        `${instance.stage === 'return-to-giver' ? '[ ]' : instance.stage === 'find-bouquet' ? '[ ]' : '[x]'} Bring it back to complete the wedding`,
      ];
    }
    if (questId === 'goblin-ledger-debt') {
      return [
        `${instance.stage === 'find-goblin-stamp' ? '[ ]' : '[x]'} Find the missing ledger-stamp`,
        `${instance.stage === 'return-to-giver' ? '[ ]' : instance.stage === 'find-goblin-stamp' ? '[ ]' : '[x]'} Bring the stamp back to the goblin clerk`,
      ];
    }
    if (questId === 'freak-you') {
      return [
        `${instance.stage === 'survive-freak-you' ? '[ ]' : '[x]'} Make Freak You run into your body`,
        `${instance.stage === 'return-to-giver' ? '[ ]' : '[ ]'} Return to the time traveler`,
      ];
    }
    if (questId === 'green-purchase') {
      const hasReturnedFromDeep =
        instance.stage === 'escape-radiation' &&
        instance.carriedItemId === 'radioactive-substance' &&
        this.snake.currentRoomId !== instance.deepRoomId;
      return [
        `${instance.stage === 'find-forest-teleporter' ? '[ ]' : '[x]'} Find the forest teleporter`,
        `${instance.stage === 'buy-substance' ? '[ ]' : instance.stage === 'find-forest-teleporter' ? '[ ]' : '[x]'} Reach the deep merchant and buy the substance`,
        `${hasReturnedFromDeep || instance.stage === 'return-to-giver' ? '[x]' : '[ ]'} Use the deep teleporter to return to the forest`,
        '[ ] Return to the original buyer before the timer expires',
      ];
    }
    if (questId === 'starforged-heliopause') {
      return [
        `${instance.stage === 'find-heliopause-artifact' ? '[ ]' : '[x]'} Find the marked Heliopause Artifact`,
      ];
    }
    return [];
  }

  isCarryingQuestBaby(): boolean {
    return this.getStagedQuestInstances().some(
      (instance) =>
        instance.questId === 'find-my-baby' &&
        instance.stage !== 'failed' &&
        instance.stage !== 'completed' &&
        instance.carriedItemId === 'quest-baby',
    );
  }

  getQuestRoomActors(roomId: string = this.snake.currentRoomId): QuestRoomActor[] {
    const actors: QuestRoomActor[] = [];
    for (const instance of this.getStagedQuestInstances()) {
      if (instance.stage === 'failed' || instance.stage === 'completed') {
        continue;
      }
      if (instance.questId === 'tax-collector-future-body') {
        for (const office of instance.offices ?? []) {
          if (!office.paid && office.roomId === roomId) {
            actors.push({
              id: office.id,
              questId: instance.questId,
              roomId,
              x: Math.floor(this.config.grid.cols / 2),
              y: Math.floor(this.config.grid.rows / 2),
              kind: 'tax-office',
              label: 'TAX',
            });
          }
        }
      } else if (instance.questId === 'find-my-baby') {
        if (instance.targetRoomId === roomId && instance.stage === 'find-baby') {
          const babyPosition = this.getQuestBabyActorPosition();
          actors.push({
            id: 'quest-baby',
            questId: instance.questId,
            roomId,
            x: babyPosition.x,
            y: babyPosition.y,
            kind: 'quest-baby',
            label: 'BABY',
          });
        }
      } else if (instance.questId === 'deep-lying-bouquet') {
        if (instance.targetRoomId === roomId && instance.stage === 'find-bouquet') {
          const bouquetPosition = this.getDeepLyingBouquetActorPosition();
          actors.push({
            id: 'deep-lying-bouquet',
            questId: instance.questId,
            roomId,
            x: bouquetPosition.x,
            y: bouquetPosition.y,
            kind: 'deep-lying-bouquet',
            label: 'LOVE',
          });
        }
      } else if (instance.questId === 'goblin-ledger-debt') {
        if (instance.targetRoomId === roomId && instance.stage === 'find-goblin-stamp') {
          const stampPosition = this.getGoblinLedgerStampActorPosition();
          actors.push({
            id: 'goblin-ledger-stamp',
            questId: instance.questId,
            roomId,
            x: stampPosition.x,
            y: stampPosition.y,
            kind: 'goblin-ledger-stamp',
            label: 'STAMP',
          });
        }
      } else if (instance.questId === 'green-purchase') {
        if (
          instance.targetRoomId === roomId &&
          (instance.stage === 'find-forest-teleporter' || instance.stage === 'escape-radiation')
        ) {
          actors.push({
            id: 'forest-teleporter',
            questId: instance.questId,
            roomId,
            x: Math.floor(this.config.grid.cols / 2),
            y: Math.floor(this.config.grid.rows / 2),
            kind: 'forest-teleporter',
            label: '???',
          });
        }
        if (instance.merchantRoomId === roomId && instance.stage === 'buy-substance') {
          actors.push({
            id: 'deep-merchant',
            questId: instance.questId,
            roomId,
            x: Math.floor(this.config.grid.cols / 2) + 2,
            y: Math.floor(this.config.grid.rows / 2),
            kind: 'deep-merchant',
            label: 'BUY',
          });
        }
        if (instance.deepRoomId === roomId && instance.stage === 'escape-radiation') {
          actors.push({
            id: 'deep-teleporter',
            questId: instance.questId,
            roomId,
            x: Math.floor(this.config.grid.cols / 2),
            y: Math.floor(this.config.grid.rows / 2),
            kind: 'deep-teleporter',
            label: 'UP',
          });
        }
        if (instance.deepRoomId === roomId && instance.stage === 'buy-substance') {
          actors.push({
            id: 'deep-teleporter',
            questId: instance.questId,
            roomId,
            x: Math.floor(this.config.grid.cols / 2),
            y: Math.floor(this.config.grid.rows / 2),
            kind: 'deep-teleporter',
            label: 'UP',
          });
        }
      } else if (instance.questId === 'starforged-heliopause') {
        if (instance.targetRoomId === roomId && instance.stage === 'find-heliopause-artifact') {
          const artifactPosition = this.getHeliopauseArtifactActorPosition();
          actors.push({
            id: 'heliopause-artifact',
            questId: instance.questId,
            roomId,
            x: artifactPosition.x,
            y: artifactPosition.y,
            kind: 'heliopause-artifact',
            label: '???',
          });
        }
      }
    }
    if (this.shouldShowStarforgedEnvoy(roomId)) {
      const envoyPosition = this.getStarforgedEnvoyActorPosition(roomId);
      actors.push({
        id: 'starforged-envoy',
        questId: 'starforged-heliopause',
        roomId,
        x: envoyPosition.x,
        y: envoyPosition.y,
        kind: 'starforged-envoy',
        label: 'ENV',
      });
    }
    return actors;
  }

  getNearbyQuestInteraction(): QuestInteraction | null {
    const actor = this.getNearbyQuestActor();
    if (!actor) {
      return null;
    }
    if (actor.kind === 'tax-office') {
      const canPayLength = this.getSnakeLength() > 3;
      return {
        kind: 'choice',
        title: 'Future Body Tax Office',
        options: [
          {
            id: `tax:${actor.id}:score`,
            title: 'Pay 25 score',
            description: 'Settle the assessment with ordinary numbers.',
          },
          {
            id: `tax:${actor.id}:length`,
            title: 'Surrender 2 length',
            description: canPayLength
              ? 'Place your future on the counter.'
              : 'You are too short to survive this filing.',
          },
          {
            id: `tax:${actor.id}:duel`,
            title: 'Duel the clerk',
            description: 'Argue in the ugly language of teeth and procedure.',
          },
        ],
      };
    }
    if (actor.kind === 'quest-baby') {
      return {
        kind: 'dialogue',
        title: 'The Baby',
        pages: [
          'Before hunger, I was a hallway.',
          'I have no teeth, yet the world keeps putting names in my mouth.',
          'Carry me, long animal. I am tired of being a prophecy with soft bones.',
        ],
        closeLabel: 'Pick up',
      };
    }
    if (actor.kind === 'deep-lying-bouquet') {
      return {
        kind: 'dialogue',
        title: 'Deep-Lying Bouquet',
        pages: [
          'The flowers are buried under a rind of frost, blooming like they are hiding from every season.',
          'They smell like old vows, cold tile, and one very specific wedding disaster waiting to become beautiful.',
        ],
        closeLabel: 'Take bouquet',
      };
    }
    if (actor.kind === 'goblin-ledger-stamp') {
      return {
        kind: 'dialogue',
        title: 'Ledger-Stamp',
        pages: [
          'The stamp sits in a ring of scraped stone, fat with old ink and small bite marks.',
          'It smells like copper, mildew, and a goblin saying "mine" too many times.',
          'When you touch it, the room makes a tiny official noise and then pretends it did not.',
        ],
        closeLabel: 'Take stamp',
      };
    }
    if (actor.kind === 'forest-teleporter') {
      const instance = this.getStagedQuestInstances().find(
        (quest) => quest.questId === actor.questId,
      );
      if (instance?.stage === 'escape-radiation') {
        return {
          kind: 'dialogue',
          title: 'Forest Teleporter',
          pages: [
            'The circle spits you back into the forest. The green thing is still counting down inside your grip.',
          ],
          closeLabel: 'Stagger out',
        };
      }
      return {
        kind: 'dialogue',
        title: 'Forest Teleporter',
        pages: [
          'The moss bends away from the circle.',
          'The clearing hums downward, toward a merchant beneath the ordinary bottom of the world.',
        ],
        closeLabel: 'Step in',
      };
    }
    if (actor.kind === 'deep-merchant') {
      return {
        kind: 'choice',
        title: 'Deep Merchant',
        options: [
          {
            id: 'green:buy',
            title: 'Buy substance - 50 score',
            description: 'No refunds. Refunds imply survival.',
          },
          {
            id: 'green:leave',
            title: 'Leave',
            description: 'Keep your money and your current number of bones.',
          },
        ],
      };
    }
    if (actor.kind === 'deep-teleporter') {
      return {
        kind: 'dialogue',
        title: 'Deep Teleporter',
        pages: ['The pad remembers the forest above you. It opens like a green wound.'],
        closeLabel: 'Return',
      };
    }
    if (actor.kind === 'starforged-envoy') {
      if (this.getFlag<boolean>('starforged.active')) {
        return {
          kind: 'dialogue',
          title: 'The Armored Stranger',
          pages: [
            'The figure in impossible armor lifts one hand. Their visor reflects a battlefield made of stars.',
            'Now that the artifact has chosen you, their little war-table unfolds without touching the floor.',
          ],
          closeLabel: 'Open services',
        };
      }
      return {
        kind: 'choice',
        title: 'The Armored Stranger',
        options: [
          {
            id: 'starforged:accept',
            title: 'Take the signal job',
            description: 'They mark a distant artifact on your quest map.',
          },
          {
            id: 'starforged:leave',
            title: 'Walk away',
            description: 'The stranger waits, helmet still pointed at tomorrow.',
          },
        ],
      };
    }
    if (actor.kind === 'heliopause-artifact') {
      return {
        kind: 'dialogue',
        title: 'Heliopause Artifact',
        pages: [
          'The object rests in the room like a dead star pretending to be furniture.',
          'It has no buttons, no inscription, and no respect for your current save file.',
        ],
        closeLabel: 'Touch artifact',
      };
    }
    return null;
  }

  getNearbyQuestActorHint(): string | null {
    const actor = this.getNearbyQuestActor();
    if (!actor) {
      return null;
    }
    switch (actor.kind) {
      case 'tax-office':
        return 'Settle future-body tax (press E)';
      case 'quest-baby':
        return 'Listen to the baby (press E)';
      case 'deep-lying-bouquet':
        return 'Take the Deep-Lying Bouquet (press E)';
      case 'goblin-ledger-stamp':
        return 'Pick up ledger-stamp (press E)';
      case 'deep-merchant':
        return 'Buy radioactive substance (press E)';
      case 'forest-teleporter':
      case 'deep-teleporter':
        return 'Teleporter pad activates when you slither onto it';
      case 'starforged-envoy':
        return this.getFlag<boolean>('starforged.active')
          ? 'Speak with the armored stranger (press E)'
          : 'Speak with the armored stranger (press E)';
      case 'heliopause-artifact':
        return 'Inspect the strange artifact (press E)';
    }
  }

  resolveQuestInteraction(actionId?: string): {
    completed?: Quest | null;
    failed?: boolean;
    message?: string;
  } {
    const actor = this.getNearbyQuestActor();
    if (!actor && !actionId?.startsWith('green:')) {
      return {};
    }
    if (actor?.kind === 'tax-office' && actionId?.startsWith('tax:')) {
      const [, officeId, method] = actionId.split(':');
      return this.resolveTaxOffice(officeId, method as 'score' | 'length' | 'duel');
    }
    if (actor?.kind === 'quest-baby') {
      return this.pickUpQuestBaby(actor.questId);
    }
    if (actor?.kind === 'deep-lying-bouquet') {
      return this.pickUpDeepLyingBouquet(actor.questId);
    }
    if (actor?.kind === 'goblin-ledger-stamp') {
      return this.pickUpGoblinLedgerStamp(actor.questId);
    }
    if (actor?.kind === 'forest-teleporter') {
      return this.useGreenTeleporter(actor.questId);
    }
    if (actor?.kind === 'deep-merchant' && actionId === 'green:buy') {
      return this.buyRadioactiveSubstance();
    }
    if (actor?.kind === 'deep-teleporter') {
      return this.useGreenTeleporter(actor.questId);
    }
    if (actor?.kind === 'starforged-envoy') {
      if (this.getFlag<boolean>('starforged.active')) {
        this.setFlag('starforged.openVendorRequested', { at: this.getFlag<number>('timeMs') ?? 0 });
        return { message: 'The stranger opens a star-map inside the tavern shadow.' };
      }
      if (actionId === 'starforged:leave') {
        return { message: 'The armored stranger waits without moving.' };
      }
      if (actionId === 'starforged:accept') {
        return this.startStarforgedHeliopauseQuest(actor.roomId);
      }
    }
    if (actor?.kind === 'heliopause-artifact') {
      return this.touchHeliopauseArtifact(actor.questId);
    }
    return {};
  }

  getRadiationTimer(): { remainingMs: number; totalMs: number } | null {
    const instance = this.getStagedQuestInstances().find(
      (quest) =>
        quest.questId === 'green-purchase' &&
        quest.stage === 'escape-radiation' &&
        quest.carriedItemId === 'radioactive-substance',
    );
    if (!instance || typeof instance.remainingRadiationMs !== 'number') {
      return null;
    }
    return {
      remainingMs: Math.max(0, instance.remainingRadiationMs),
      totalMs: Math.max(1, Number(instance.totalRadiationMs ?? 120000)),
    };
  }

  getBosses(roomId: string) {
    if (this.replicaSnapshot)
      return [...(this.replicaSnapshot.viewport.rooms[roomId]?.bosses ?? [])];
    const bosses = this.bosses.getBossesInRoom(roomId);
    const duelBoss = this.enemies.getDuelBossInRoom(roomId);
    return duelBoss ? [...bosses, duelBoss] : bosses;
  }

  spawnInsultedAngelBoss(): void {
    this.bosses.spawnBoss(
      this.snake.currentRoomId,
      'fallen-angel',
      this.world.getRoom(this.snake.currentRoomId),
    );
    this.setFlag('boss.insultedAngel', true);
  }

  getEnemies(roomId: string) {
    if (this.replicaSnapshot)
      return [...(this.replicaSnapshot.viewport.rooms[roomId]?.enemies ?? [])];
    return this.enemies.getEnemiesInRoom(roomId);
  }

  getAnimals(roomId: string) {
    if (this.replicaSnapshot)
      return [...(this.replicaSnapshot.viewport.rooms[roomId]?.animals ?? [])];
    return this.animals.getAnimalsInRoom(roomId);
  }

  getAnimalCompanions(): AnimalCompanionView[] {
    return this.getAnimalCompanionState().map(toAnimalCompanionView);
  }

  attemptTameAnimal(animalId: string): {
    ok: boolean;
    message: string;
    companion?: AnimalCompanionView;
  } {
    const roomId = this.snake.currentRoomId;
    const animal = this.animals.getAnimalsInRoom(roomId).find((entry) => entry.id === animalId);
    if (!animal) return { ok: false, message: 'The animal has already moved on.' };

    const definition = AnimalRegistry.getDefinition(animal.type);
    const tameInfo = getTameInfo(animal.type);
    if (!tameInfo) return { ok: false, message: `${definition.name} cannot be tamed.` };

    const companions = this.getAnimalCompanionState();
    if (companions.some((entry) => entry.id === animal.id)) {
      return { ok: false, message: `${definition.name} is already following you.` };
    }
    const companionCapacity = Math.max(
      0,
      Math.floor(
        Number(this.getFlag<number>('derived.companionCapacity') ?? getHerdConfig().maxMembers),
      ),
    );
    if (companions.length >= companionCapacity) {
      return { ok: false, message: 'Your companion herd is full.' };
    }
    if (this.getScore() < tameInfo.tameScore) {
      return {
        ok: false,
        message: `${definition.name} requires ${tameInfo.tameScore} score worth of confidence.`,
      };
    }
    if (this.inventory.getItemCount(tameInfo.requiredItem) <= 0) {
      return {
        ok: false,
        message: `You need ${getItem(tameInfo.requiredItem)?.name ?? tameInfo.requiredItem}.`,
      };
    }

    const result = this.animals.tameAnimal(roomId, animal.id, 'player');
    if (!result.success) return { ok: false, message: `${definition.name} refuses the attempt.` };

    this.inventory.removeItem(tameInfo.requiredItem, 1);
    const startingBond = this.getFlag('fellowship.introductions') ? 3 : 1;
    const companion: AnimalCompanion = {
      id: animal.id,
      type: animal.type,
      name: definition.name,
      bond: startingBond,
      timesFed: 0,
      joinedAtRoom: this.getRoomsVisitedCount(),
    };
    this.setAnimalCompanionState([...companions, companion]);
    // Quest progress counts species ever tamed, so releasing the animal
    // later does not un-tame the type.
    const tamedTypes = normalizeTamedTypes(this.getFlag('animals.tamedTypes'));
    if (!tamedTypes.includes(animal.type)) {
      this.setFlag('animals.tamedTypes', [...tamedTypes, animal.type]);
    }
    this.emitWorldEvent({
      type: 'animal-tamed',
      roomId,
      severity: 12,
      loudness: 8,
      tags: ['animal', 'taming', animal.type],
      summary: `${definition.name} joined the snake's herd.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { animalId: animal.id, animalType: animal.type },
    });
    return {
      ok: true,
      message: `${definition.name} joined your herd.`,
      companion: toAnimalCompanionView(companion),
    };
  }

  feedAnimalCompanionById(companionId: string): {
    ok: boolean;
    message: string;
    milestone: boolean;
    companion?: AnimalCompanionView;
  } {
    const foodOptions = [
      { itemId: 'cooked-meat', bond: 3 },
      { itemId: 'cooked-fish', bond: 3 },
      { itemId: 'raw-meat', bond: 1 },
      { itemId: 'fish-meat', bond: 1 },
    ];
    const food = foodOptions.find((entry) => this.inventory.getItemCount(entry.itemId) > 0);
    if (!food) {
      return {
        ok: false,
        message: 'You need raw or cooked meat or fish to feed the herd.',
        milestone: false,
      };
    }

    const favorBonus = this.getFlag('fellowship.favors') ? 1 : 0;
    const result = feedAnimalCompanion(
      this.getAnimalCompanionState(),
      companionId,
      food.bond + favorBonus,
    );
    if (!result.companion) {
      return {
        ok: false,
        message: 'That companion is no longer in the herd.',
        milestone: false,
      };
    }

    this.inventory.removeItem(food.itemId, 1);
    this.setAnimalCompanionState(result.companions);
    const milestone = crossedCompanionBondMilestone(result.previousBond, result.companion.bond);
    if (milestone) {
      this.addScore(5);
      if (this.getFlag('fellowship.chosenFamily') && result.companion.bond >= 20) {
        this.setFlag('fellowship.rescueUsed', undefined);
        this.setFlag('ui.fellowshipRecharge', {
          message: `${result.companion.name} recharged Nobody Left Behind.`,
        });
      }
    }
    return {
      ok: true,
      message: milestone
        ? `${result.companion.name} reached a new bond tier. +5 score.`
        : `${result.companion.name} was fed. Bond ${result.companion.bond}.`,
      milestone,
      companion: toAnimalCompanionView(result.companion),
    };
  }

  releaseAnimalCompanion(companionId: string): { ok: boolean; message: string } {
    const companions = this.getAnimalCompanionState();
    const companion = companions.find((entry) => entry.id === companionId);
    if (!companion) return { ok: false, message: 'That companion is no longer in the herd.' };
    this.setAnimalCompanionState(companions.filter((entry) => entry.id !== companionId));
    this.animals.releaseTamedAnimal(this.snake.currentRoomId, companionId);
    return { ok: true, message: `${companion.name} returned to the wild.` };
  }

  private getAnimalCompanionState(): AnimalCompanion[] {
    return normalizeAnimalCompanions(this.getFlag('animals.companions'));
  }

  private setAnimalCompanionState(companions: readonly AnimalCompanion[]): void {
    this.setFlag(
      'animals.companions',
      companions.map((companion) => ({ ...companion })),
    );
  }

  getEnemyBullets(roomId: string) {
    if (this.replicaSnapshot)
      return [...(this.replicaSnapshot.viewport.rooms[roomId]?.bullets ?? [])];
    return this.enemies.getBulletsInRoom(roomId);
  }

  getFootballs(roomId: string): readonly FootballInstance[] {
    if (this.replicaSnapshot) return this.replicaSnapshot.viewport.rooms[roomId]?.footballs ?? [];
    return this.footballs.get(roomId) ?? [];
  }

  getBombs(roomId: string): readonly BombInstance[] {
    if (this.replicaSnapshot) return this.replicaSnapshot.viewport.rooms[roomId]?.bombs ?? [];
    return this.bombs.get(roomId) ?? [];
  }

  throwBombToward(aim: Vector2Like): {
    ok: boolean;
    message: string;
    color?: string;
    roomsChanged?: string[];
  } {
    if (this.getEquippedActiveTool() !== 'bomb-slingshot') {
      return {
        ok: false,
        message: 'Equip a Bomb Slingshot before throwing bombs.',
        color: '#ffd166',
      };
    }
    if (this.inventory.getItemCount('bomb') <= 0) {
      return { ok: false, message: 'No bombs in your pack.', color: '#ffd166' };
    }
    const head = this.snake.bodySegments[0];
    if (!head) {
      return { ok: false, message: 'No throw position available.', color: '#ff6b6b' };
    }
    const aimMagnitude = Math.hypot(aim.x, aim.y);
    if (aimMagnitude <= 0) {
      return { ok: false, message: 'Aim somewhere first.', color: '#ffd166' };
    }

    const roomId = this.snake.currentRoomId;
    const room = this.world.getRoom(roomId);
    const localHead = this.worldToLocal(roomId, head);
    const landing = {
      x: Math.max(
        0,
        Math.min(
          room.layout[0]?.length ? room.layout[0].length - 1 : this.config.grid.cols - 1,
          Math.round(localHead.x + (aim.x / aimMagnitude) * BOMB_SLINGSHOT_RANGE_TILES),
        ),
      ),
      y: Math.max(
        0,
        Math.min(
          room.layout.length - 1,
          Math.round(localHead.y + (aim.y / aimMagnitude) * BOMB_SLINGSHOT_RANGE_TILES),
        ),
      ),
    };
    return this.armBomb(roomId, landing, 'thrown');
  }

  placeBombAtHead(): {
    ok: boolean;
    message: string;
    color?: string;
    consume?: boolean;
    roomsChanged?: string[];
  } {
    if (this.inventory.getItemCount('bomb') <= 0) {
      return { ok: false, message: 'No bombs in your pack.', color: '#ffd166' };
    }
    const head = this.snake.bodySegments[0];
    if (!head) {
      return { ok: false, message: 'No place to set the bomb.', color: '#ff6b6b' };
    }
    const result = this.armBomb(
      this.snake.currentRoomId,
      this.worldToLocal(this.snake.currentRoomId, head),
      'placed',
    );
    return { ...result, consume: result.ok };
  }

  private armBomb(
    roomId: string,
    position: Vector2Like,
    mode: 'placed' | 'thrown',
  ): { ok: boolean; message: string; color?: string; roomsChanged?: string[] } {
    const room = this.world.getRoom(roomId);
    const tile = room.layout[position.y]?.[position.x];
    if (!tile) {
      return { ok: false, message: 'That bomb would land outside the room.', color: '#ff6b6b' };
    }
    if (!this.inventory.removeItem('bomb', 1)) {
      return { ok: false, message: 'No bombs in your pack.', color: '#ffd166' };
    }
    const bomb: BombInstance = {
      id: `bomb-${this.bombIdCounter++}`,
      roomId,
      position: { ...position },
      fuseTicks: BOMB_FUSE_TICKS,
      radius: BOMB_RADIUS_TILES,
      damage: BOMB_DAMAGE_HEARTS,
    };
    const bombs = this.bombs.get(roomId) ?? [];
    bombs.push(bomb);
    this.bombs.set(roomId, bombs);
    this.setFlag('ui.bombArmed', {
      roomId,
      x: position.x,
      y: position.y,
      fuseTicks: bomb.fuseTicks,
      mode,
    });
    this.emitWorldEvent({
      type: 'bomb-armed',
      roomId,
      severity: 14,
      loudness: mode === 'thrown' ? 7 : 5,
      tags: ['item', 'bomb', mode],
      summary:
        mode === 'thrown'
          ? 'The snake slung a bomb across the room.'
          : 'The snake placed a bomb at its head.',
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { itemId: 'bomb', x: position.x, y: position.y, mode },
    });
    return {
      ok: true,
      message: mode === 'thrown' ? 'Bomb away.' : 'Bomb placed.',
      color: '#ffd166',
      roomsChanged: [roomId],
    };
  }

  spawnFootball(
    roomId: string,
    origin: Vector2Like,
    direction: Vector2Like,
    options: Partial<Pick<FootballInstance, 'state' | 'target' | 'maxAge'>> = {},
  ): FootballInstance | null {
    const spawn = {
      x: origin.x + direction.x,
      y: origin.y + direction.y,
    };
    const room = this.world.getRoom(roomId);
    if (!this.isCatchableFootballTile(room, spawn)) {
      return null;
    }
    const football: FootballInstance = {
      id: `football-${this.footballIdCounter++}`,
      roomId,
      position: spawn,
      direction,
      age: 0,
      maxAge: options.maxAge ?? 9,
      state: options.state ?? 'flying',
      target: options.target,
    };
    const footballs = this.footballs.get(roomId) ?? [];
    footballs.push(football);
    this.footballs.set(roomId, footballs);
    this.setFlag('ui.footballPass', {
      roomId,
      from: this.localToWorld(roomId, origin),
      to: this.localToWorld(roomId, spawn),
    });
    return football;
  }

  catchFootball(roomId: string, localPosition: Vector2Like): boolean {
    const footballs = this.footballs.get(roomId) ?? [];
    const target = footballs.find(
      (football) =>
        football.position.x === localPosition.x && football.position.y === localPosition.y,
    );
    if (!target) {
      return false;
    }
    this.footballs.set(
      roomId,
      footballs.filter((football) => football.id !== target.id),
    );
    this.completeFootballCatch(roomId, localPosition);
    return true;
  }

  private completeFootballCatch(roomId: string, localPosition: Vector2Like): number {
    const caffeine = Number(this.getFlag<number>('liberty.caffeineCatches') ?? 0);
    const bonusScore = caffeine > 0 ? 30 : 15;
    this.addScore(bonusScore);
    this.setFlag('liberty.caffeineCatches', caffeine > 0 ? caffeine - 1 : undefined);
    const catchWorld = this.localToWorld(roomId, localPosition);
    this.setFlag('ui.footballCatch', {
      roomId,
      x: catchWorld.x,
      y: catchWorld.y,
      score: bonusScore,
    });
    return bonusScore;
  }

  getPlayerHealth(): { current: number; max: number } {
    return {
      current: Number(this.getFlag<number>('player.health') ?? 3),
      max: Number(this.getFlag<number>('player.maxHealth') ?? 3),
    };
  }

  getPlayerTemperature(): {
    current: number;
    max: number;
    hazard: 'hot' | 'cold' | null;
    active: boolean;
  } {
    if (this.isImmortal()) {
      return {
        current: 0,
        max: 10,
        hazard: null,
        active: false,
      };
    }
    const currentRoom = this.getCurrentRoom();
    const biome = getBiomeDefinition(currentRoom.biomeId);
    const hazard = biome.temperatureHazard;
    const thresholdMs = Math.max(
      1,
      Number(this.getFlag<number>('player.temperatureThresholdMs') ?? 10000),
    );
    const exposureMs = Math.max(
      0,
      Number(
        hazard === 'hot'
          ? (this.getFlag<number>('player.temperatureHotExposureMs') ??
              this.getFlag<number>('player.temperatureExposureMs') ??
              0)
          : hazard === 'cold'
            ? (this.getFlag<number>('player.temperatureColdExposureMs') ??
              this.getFlag<number>('player.temperatureExposureMs') ??
              0)
            : 0,
      ),
    );
    const max = 10;
    const current = Math.max(0, Math.min(max, Math.ceil((exposureMs / thresholdMs) * max)));
    return {
      current,
      max,
      hazard,
      active: hazard !== null,
    };
  }

  private encounterPromptSequence = 0;

  beginAdjacentRandomEncounter(): import('../session/ForcedEncounter.js').ForcedEncounter | null {
    const existing = this.getForcedEncounter();
    if (existing) return existing;
    const encounter = this.getFlag<
      WandererEncounter & { roomId: string; statsNote: string; actorId?: string }
    >('npc.randomEncounter');
    const actor = encounter?.actorId ? this.actors.getActor(encounter.actorId) : undefined;
    const head = this.snake.bodySegments[0];
    if (
      !encounter ||
      encounter.roomId !== this.snake.currentRoomId ||
      !actor?.presence ||
      actor.presence.roomId !== encounter.roomId ||
      !head ||
      !this.canInteractWithActor(actor.id)
    )
      return null;
    const [rx, ry] = this.parseRoomCoordinates(encounter.roomId);
    if (
      Math.abs(actor.presence.position.x - (head.x - rx * this.config.grid.cols)) +
        Math.abs(actor.presence.position.y - (head.y - ry * this.config.grid.rows)) >
      1
    )
      return null;
    this.setFlag('npc.randomEncounter.prompted', true);
    this.setFlag('npc.randomEncounter.promptToken', ++this.encounterPromptSequence);
    return this.getForcedEncounter();
  }

  getForcedEncounter(): import('../session/ForcedEncounter.js').ForcedEncounter | null {
    if (!this.getFlag<boolean>('npc.randomEncounter.prompted')) return null;
    const encounter = this.getFlag<
      WandererEncounter & { roomId: string; statsNote: string; actorId?: string }
    >('npc.randomEncounter');
    const actor = encounter?.actorId ? this.actors.getActor(encounter.actorId) : undefined;
    if (
      !encounter ||
      !actor?.presence ||
      encounter.roomId !== this.snake.currentRoomId ||
      actor.presence.roomId !== encounter.roomId ||
      !this.canInteractWithActor(actor.id)
    )
      return null;
    return {
      token: this.getFlag<number>('npc.randomEncounter.promptToken') ?? 0,
      encounter,
      position: actor.presence.position,
      species: actor.species,
    };
  }

  resolveRandomEncounter(accept: boolean): {
    kind: 'quest' | 'duel' | 'flavor' | 'none';
    accepted: boolean;
    startCardGame?: boolean;
    rewardCardName?: string;
  } {
    const encounter = this.getFlag<
      WandererEncounter & {
        roomId: string;
        statsNote: string;
        relationshipId?: string;
        actorId?: string;
      }
    >('npc.randomEncounter');
    if (!encounter) {
      return { kind: 'none', accepted: false };
    }
    this.creditKarmaConversation(`wanderer:${encounter.id}`);
    this.setFlag('npc.randomEncounter', undefined);
    this.setFlag('npc.randomEncounter.prompted', undefined);
    this.setFlag('npc.randomEncounter.promptToken', undefined);
    this.setFlag('npc.randomEncounter.revealAtMs', undefined);
    if (encounter.actorId) {
      this.removeNpcBody(encounter.relationshipId ?? `wanderer:${encounter.id}`);
      this.actors.registry.update(encounter.actorId, (actor) => ({
        ...actor,
        goal: {
          kind: 'wander',
          priority: 4,
          roomId: actor.currentRoomId,
          reason: 'encounter-resolved',
        },
        activity: {
          kind: 'idle',
          source: 'brain',
          startedAtRoomNumber: this.getRoomsVisitedCount(),
        },
        speech: accept
          ? {
              text: 'Let us talk.',
              targetActorId: 'player',
              createdAtRoomNumber: this.getRoomsVisitedCount(),
              expiresAtRoomNumber: this.getRoomsVisitedCount() + 1,
            }
          : actor.speech,
      }));
    }
    const relationshipId = encounter.relationshipId;
    if (relationshipId) {
      const rel = this.relationshipController.recordEncounterOutcome(
        relationshipId,
        accept,
        this.getRoomsVisitedCount(),
      );
      if (accept && encounter.rewardScore) {
        this.addScore(Number(encounter.rewardScore));
      }
      this.setFlag('ui.relationshipEvent', {
        title: rel.title,
        message: rel.message,
        color: rel.color,
      });
      return { kind: 'flavor', accepted: accept };
    }
    this.recordWandererOutcome(encounter.id, accept);
    if (!accept) {
      if (encounter.oneShot) {
        this.resolvedWandererEncounters.add(encounter.id);
      }
      if (encounter.id === 'tanuki-shenanigans') {
        this.settleTanukiShenanigansQuest();
      }
      return { kind: encounter.kind, accepted: false };
    }

    if (encounter.kind === 'duel') {
      const started = this.startNamedDuel(encounter.id, encounter.name, encounter.rewardScore);
      if (started) {
        if (encounter.oneShot) {
          this.resolvedWandererEncounters.add(encounter.id);
        }
        return { kind: 'duel', accepted: true };
      }
      return { kind: 'duel', accepted: false };
    }

    if (encounter.kind === 'quest' && encounter.questId) {
      const quest = this.questController.offerSpecificQuestById(
        encounter.questId,
        this,
        encounter.roomId,
      );
      if (quest) {
        if (this.requiresQuestGiver(quest.id)) {
          this.ensureEncounterQuestGiver(encounter);
        }
        if (encounter.oneShot) {
          this.resolvedWandererEncounters.add(encounter.id);
        }
        if (encounter.id === 'tanuki-shenanigans') {
          // The offer is out and the trickster is met. The flag flips only
          // after the offer so isCompleted was still false when the offer
          // was placed; the completion poll (or the accept press) picks up
          // the reward from here.
          this.setFlag('tanuki.found', true);
        }
        return { kind: 'quest', accepted: true };
      }
      if (encounter.rewardScore) {
        this.addScore(encounter.rewardScore);
      }
      return { kind: 'quest', accepted: false };
    }

    let rewardCardName: string | undefined;
    if (encounter.rewardCardId) {
      const cardId =
        encounter.rewardCardId === 'random' ? this.pickRandomCardId() : encounter.rewardCardId;
      const card = getCardDefinition(cardId);
      this.addCardToCollection(cardId, 1);
      rewardCardName = card.name;
    }
    if (encounter.rewardScore) {
      this.addScore(encounter.rewardScore);
    }
    if (encounter.oneShot) {
      this.resolvedWandererEncounters.add(encounter.id);
    }
    return {
      kind: encounter.kind,
      accepted: true,
      startCardGame: encounter.startsCardGame,
      rewardCardName,
    };
  }

  startFreakJoeyDuel(): boolean {
    if (this.getFlag<boolean>('npc.freakJoey.defeated')) {
      return false;
    }
    return this.startNamedDuel('freak-joey', 'Freak Joey', 25, 15);
  }

  private ensureEncounterQuestGiver(
    encounter: WandererEncounter & { roomId: string; x?: number; y?: number },
  ): void {
    const room = this.world.getRoom(encounter.roomId);
    if (room.questGiver) {
      return;
    }
    const spawn =
      typeof encounter.x === 'number' && typeof encounter.y === 'number'
        ? { x: encounter.x, y: encounter.y }
        : (this.findEncounterSpawn(encounter.roomId) ?? {
            x: Math.floor(this.config.grid.cols / 2),
            y: Math.floor(this.config.grid.rows / 2),
          });
    const profile = createHumanoidIdentity(encounter.name, encounter.portraitId ?? 'sage-1');
    room.questGiver = {
      ...profile,
      id: `npc-${encounter.id}`,
      x: spawn.x,
      y: spawn.y,
    };
    const layout = room.layout.map((row) => row.split(''));
    if (layout[spawn.y]?.[spawn.x]) {
      layout[spawn.y][spawn.x] = '.';
      room.layout = layout.map((row) => row.join(''));
    }
  }

  startNamedDuel(
    encounterId: string,
    name: string,
    rewardScore?: number,
    hearts?: number,
  ): boolean {
    const room = this.world.getRoom(this.snake.currentRoomId);
    const [roomX, roomY] = this.snake.currentRoomId.split(',').map(Number);
    const occupied = this.snake.bodySegments.map((segment) => ({
      x: segment.x - roomX * this.config.grid.cols,
      y: segment.y - roomY * this.config.grid.rows,
    }));
    const maxHearts =
      hearts ??
      Math.max(
        8,
        Math.ceil((this.getFlag<number>('roomsVisited') ?? this.visitedRooms.size) * 1.5),
      );
    const duelist = this.enemies.spawnDuelist(this.snake.currentRoomId, room, occupied, {
      id: encounterId,
      name,
      hearts: maxHearts,
    });
    if (!duelist) {
      return false;
    }
    if (encounterId === 'freak-joey') {
      this.setFlag('npc.freakJoey.active', true);
    }
    this.setFlag('npc.activeDuel', { id: encounterId, rewardScore });
    return true;
  }

  spawnDuelistForTest(
    roomId: string,
    position: Vector2Like,
    options: { hearts?: number; id?: string; name?: string } = {},
  ): EnemyInstance {
    const room = this.world.getRoom(roomId);
    const duelist = this.enemies.spawnDuelist(roomId, room, [], {
      id: options.id ?? `test-duelist-${Date.now()}`,
      name: options.name ?? 'Test Duelist',
      hearts: Math.max(1, options.hearts ?? 1),
    });
    if (!duelist) {
      throw new Error(`Unable to spawn test duelist in ${roomId}`);
    }
    const placed = { ...duelist, position: { ...position } };
    this.enemies.updateEnemy(placed);
    return placed;
  }

  firePlayerShot(direction: Vector2Like, presentationId?: number): boolean {
    const active = this.powerupState;
    const hasGunEquipped = Boolean(this.getFlag<boolean>('equipment.gunEnabled'));
    const hasLegacyGunPowerup = Boolean(active && active.kind === 'gun' && active.remaining > 0);
    const footballCharges = Number(this.getFlag<number>('equipment.libertyFootballCharges') ?? 0);
    const hasFootball = footballCharges > 0;
    if (!hasGunEquipped && !hasLegacyGunPowerup && !hasFootball) {
      return false;
    }
    const head = this.snake.bodySegments[0];
    if (!head) {
      return false;
    }
    const [roomX, roomY] = this.snake.currentRoomId.split(',').map(Number);
    const localHead = {
      x: head.x - roomX * this.config.grid.cols,
      y: head.y - roomY * this.config.grid.rows,
    };
    const room = this.world.getRoom(this.snake.currentRoomId);
    if (hasFootball && !hasGunEquipped && !hasLegacyGunPowerup) {
      const football = this.spawnFootball(this.snake.currentRoomId, localHead, direction);
      if (!football) {
        return false;
      }
      this.setFlag('equipment.libertyFootballCharges', Math.max(0, footballCharges - 1));
      this.setFlag('ui.playerShot', {
        presentationId,
        x: head.x,
        y: head.y,
        roomId: this.snake.currentRoomId,
        dx: direction.x,
        dy: direction.y,
        style: 'football',
      });
      return true;
    }
    const shotNpc = this.findVisibleNpcInLineOfFire(room, localHead, direction);
    if (shotNpc) {
      this.turnVisibleNpcHostileFromShot(shotNpc.profile, shotNpc.position);
      const fired = this.firePlayerBulletAndHandleDefeats(localHead, direction);
      if (fired) {
        this.setFlag('ui.playerShot', {
          presentationId,
          x: head.x,
          y: head.y,
          roomId: this.snake.currentRoomId,
          dx: direction.x,
          dy: direction.y,
          style: 'bullet',
        });
      }
      return fired;
    }
    const giver = room.questGiver;
    if (giver) {
      const profile: RelationshipCandidateProfile = {
        id: `quest:${room.id}:${giver.id}`,
        actorId: actorIdForTownResident(`quest:${room.id}`, giver.id, 'questGiver'),
        displayName: giver.name,
        species: 'human',
        portraitId: giver.portraitId,
        homeRoomId: room.id,
        factionId: 'hearthbound-remnant',
      };
      const position = this.getRelationshipNpcBodyPosition(profile, { x: giver.x, y: giver.y });
      if (this.isNpcInLineOfFire(room, localHead, direction, position)) {
        this.damageVisibleNpcActor(profile, position);
        this.angerNpc(this.snake.currentRoomId, 'shot');
        this.setFlag('ui.playerShot', {
          presentationId,
          x: head.x,
          y: head.y,
          roomId: this.snake.currentRoomId,
          dx: direction.x,
          dy: direction.y,
        });
        return true;
      }
    }
    const goblinActors = room.goblinCamp
      ? [room.goblinCamp.shopkeeper, ...room.goblinCamp.guards]
      : [];
    const shotGoblin = goblinActors.find((goblin) =>
      this.isNpcInLineOfFire(room, localHead, direction, { x: goblin.x, y: goblin.y }),
    );
    if (shotGoblin) {
      this.adjustFactionAlignment('goblin-camps', -50);
      this.damageVisibleNpcActor(
        {
          id: `resident:${room.id}:${shotGoblin.id}`,
          actorId: actorIdForTownResident(
            room.goblinCamp!.id,
            shotGoblin.id,
            shotGoblin.id === room.goblinCamp!.shopkeeper.id ? 'shopkeeper' : 'guard',
          ),
          displayName: shotGoblin.name,
          species: 'goblin',
          portraitId: shotGoblin.portraitId ?? 'goblin-neutral',
          homeRoomId: room.id,
          factionId: 'goblin-camps',
        },
        { x: shotGoblin.x, y: shotGoblin.y },
      );
      this.handleGoblinCampEntered(this.snake.currentRoomId, room);
      this.setFlag('ui.playerShot', {
        presentationId,
        x: head.x,
        y: head.y,
        roomId: this.snake.currentRoomId,
        dx: direction.x,
        dy: direction.y,
      });
      return true;
    }
    const fired = this.firePlayerBulletAndHandleDefeats(localHead, direction);
    if (fired) {
      if (hasFootball && !hasGunEquipped && !hasLegacyGunPowerup) {
        this.setFlag('equipment.libertyFootballCharges', Math.max(0, footballCharges - 1));
      }
      this.setFlag('ui.playerShot', {
        presentationId,
        x: head.x,
        y: head.y,
        roomId: this.snake.currentRoomId,
        dx: direction.x,
        dy: direction.y,
        style: hasFootball && !hasGunEquipped && !hasLegacyGunPowerup ? 'football' : 'bullet',
      });
    }
    return fired;
  }

  damageCarImpactAt(
    roomId: string,
    cells: readonly Vector2Like[],
    options: { nowMs?: number; cooldowns?: Map<string, number> } = {},
  ): {
    enemiesHit: number;
    animalsHit: number;
    npcsHit: number;
    defeated: string[];
  } {
    const room = this.world.getRoom(roomId);
    const hitKeys = new Set(cells.map((cell) => `${cell.x},${cell.y}`));
    const result = {
      enemiesHit: 0,
      animalsHit: 0,
      npcsHit: 0,
      defeated: [] as string[],
    };
    const canHit = (id: string): boolean => {
      const nowMs = options.nowMs ?? Number.POSITIVE_INFINITY;
      const previous = options.cooldowns?.get(id) ?? Number.NEGATIVE_INFINITY;
      if (nowMs - previous < 650) {
        return false;
      }
      options.cooldowns?.set(id, nowMs);
      return true;
    };
    for (const enemy of this.enemies.getEnemiesInRoom(roomId)) {
      if (!hitKeys.has(`${enemy.position.x},${enemy.position.y}`)) continue;
      if (!canHit(`enemy:${enemy.id}`)) continue;
      result.enemiesHit += 1;
      const hit = this.enemies.damageEnemyAt(
        roomId,
        this.localToWorld(roomId, enemy.position),
        CAR_IMPACT_DAMAGE_HEARTS,
      );
      if (hit.defeated) {
        this.markEnemyActorDefeated(hit.defeated);
        result.defeated.push(hit.defeated.id);
        this.setFlag('achievement.enemyDefeated', {
          enemyId: hit.defeated.id,
          method: 'car',
          roomId,
        });
        this.setFlag('achievement.vehicleEnemyRunOver', { enemyId: hit.defeated.id });
      }
    }
    for (const animal of this.animals.getAnimalsInRoom(roomId)) {
      if (!hitKeys.has(`${animal.position.x},${animal.position.y}`)) continue;
      if (!canHit(`animal:${animal.id}`)) continue;
      result.animalsHit += 1;
      this.animals.damageAnimal(roomId, animal.position, CAR_IMPACT_DAMAGE_HEARTS);
    }
    for (const candidate of this.collectRoomNpcBodyCandidates(room)) {
      const position = this.getRelationshipNpcBodyPosition(candidate.profile, candidate.position);
      if (!hitKeys.has(`${position.x},${position.y}`)) continue;
      if (!canHit(`npc:${candidate.profile.id}`)) continue;
      result.npcsHit += 1;
      for (let i = 0; i < CAR_IMPACT_DAMAGE_HEARTS; i += 1) {
        this.damageVisibleNpcActor(candidate.profile, position);
      }
      this.angerNpc(roomId, 'shot');
    }
    return result;
  }

  private firePlayerBulletAndHandleDefeats(
    localHead: Vector2Like,
    direction: Vector2Like,
  ): boolean {
    const origin = this.snake.bodySegments[0];
    const target =
      origin &&
      this.getPlayers().find(
        (player) =>
          player.id !== this.localPlayerId &&
          isPlayerInWorld(player) &&
          player.snake.currentRoomId === this.snake.currentRoomId &&
          player.snake.bodySegments.some(
            (segment) =>
              segment.x === origin.x + direction.x && segment.y === origin.y + direction.y,
          ),
      );
    if (target) {
      const result = this.runForPlayer(target.id, () => this.resolveBulletClockDamage(1, 'player'));
      if (result) this.pendingCombatResults.set(target.id, result);
      if (result?.status === 'dead') target.alive = false;
      return true;
    }
    const before = this.enemies.getEnemiesInRoom(this.snake.currentRoomId);
    const beforeIds = new Set(before.map((enemy) => enemy.id));
    const fired = this.enemies.firePlayerBullet(
      this.snake.currentRoomId,
      localHead,
      direction,
      this.localPlayerId,
    );
    if (!fired) {
      return false;
    }
    for (const enemy of this.enemies.getEnemiesInRoom(this.snake.currentRoomId)) {
      this.syncActorFromHostileEnemy(enemy);
    }
    const afterIds = new Set(
      this.enemies.getEnemiesInRoom(this.snake.currentRoomId).map((enemy) => enemy.id),
    );
    const defeated = before.filter((enemy) => beforeIds.has(enemy.id) && !afterIds.has(enemy.id));
    if (defeated.length > 0) {
      this.handlePlayerBulletDefeats(defeated);
    }
    return true;
  }

  getNpcDisposition(roomId: string): {
    anger: number;
    hostility: 'friendly' | 'warning' | 'hostile';
  } {
    const room = this.world.getRoom(roomId);
    const giver = room.questGiver;
    if (!giver) {
      return { anger: 0, hostility: 'friendly' };
    }
    const actor = this.actors.getActor(
      actorIdForTownResident(`quest:${roomId}`, giver.id, 'questGiver'),
    );
    const anger = Math.max(0, Math.min(100, Math.floor(actor?.mood.anger ?? 0)));
    const hostility =
      actor?.hostility === 'hostile' || anger >= 90
        ? 'hostile'
        : anger >= 45
          ? 'warning'
          : 'friendly';
    return { anger, hostility };
  }

  private findVisibleNpcInLineOfFire(
    room: RoomSnapshot,
    localHead: Vector2Like,
    direction: Vector2Like,
  ): { profile: RelationshipCandidateProfile; position: Vector2Like } | null {
    const candidates = this.collectRoomNpcBodyCandidates(room).map((candidate) => ({
      profile: candidate.profile,
      position: this.getRelationshipNpcBodyPosition(candidate.profile, candidate.position),
    }));
    return (
      candidates.find((candidate) =>
        this.isNpcInLineOfFire(room, localHead, direction, candidate.position),
      ) ?? null
    );
  }

  private damageVisibleNpcActor(
    profile: RelationshipCandidateProfile,
    position: Vector2Like,
  ): void {
    const state = this.relationshipController.ensureCandidate(profile, this.getRoomsVisitedCount());
    const actorId = this.ensureRelationshipActorForProfile(profile, state);
    this.actors.registry.update(actorId, (actor) => {
      const max = actor.health?.max ?? 3;
      const current = Math.max(0, (actor.health?.current ?? max) - 1);
      return {
        ...actor,
        health: { current, max, state: current <= 0 ? 'downed' : 'wounded' },
        hostility: current <= 0 ? 'downed' : 'hostile',
        mood: {
          ...actor.mood,
          anger: Math.min(100, actor.mood.anger + 28),
          fear: Math.min(100, actor.mood.fear + 16),
          trust: Math.max(-100, actor.mood.trust - 25),
        },
      };
    });
    const next = this.relationshipController.applyActorInteraction(
      state.id,
      'attack',
      this.getRoomsVisitedCount(),
    );
    const latest = next ?? this.relationshipController.getState(state.id) ?? state;
    this.ensureHostileNpcCombatBody(
      profile.homeRoomId ?? this.snake.currentRoomId,
      latest.id,
      latest.displayName,
      position,
    );
    this.applyCurrentTownCrime('assault', true, 3);
    this.emitWorldEvent({
      type: 'town-crime',
      roomId: this.snake.currentRoomId,
      targetActorIds: [actorId],
      severity: 52,
      loudness: 45,
      tags: ['crime', 'assault', 'shot', 'actorInteraction'],
      summary: `${profile.displayName} was shot.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { relationshipId: state.id },
    });
  }

  private turnVisibleNpcHostileFromShot(
    profile: RelationshipCandidateProfile,
    position: Vector2Like,
  ): void {
    const state = this.relationshipController.ensureCandidate(profile, this.getRoomsVisitedCount());
    const actorId = this.ensureRelationshipActorForProfile(profile, state);
    this.actors.setPlayerHostility(
      actorId,
      'hostile',
      'player-shot-actor',
      this.getRoomsVisitedCount(),
    );
    this.actors.registry.update(actorId, (actor) => ({
      ...actor,
      mood: {
        ...actor.mood,
        anger: Math.min(100, actor.mood.anger + 28),
        fear: Math.min(100, actor.mood.fear + 12),
        trust: Math.max(-100, actor.mood.trust - 20),
      },
    }));
    const next = this.relationshipController.applyActorInteraction(
      state.id,
      'attack',
      this.getRoomsVisitedCount(),
    );
    const latest = next ?? this.relationshipController.getState(state.id) ?? state;
    this.ensureHostileNpcCombatBody(
      profile.homeRoomId ?? this.snake.currentRoomId,
      latest.id,
      latest.displayName,
      position,
    );
    if (profile.factionId === 'goblin-camps') {
      this.adjustFactionAlignment('goblin-camps', -50);
      this.handleGoblinCampEntered(
        this.snake.currentRoomId,
        this.world.getRoom(this.snake.currentRoomId),
      );
    } else {
      this.applyCurrentTownCrime('assault', true, 3);
    }
    this.emitWorldEvent({
      type: 'town-crime',
      roomId: this.snake.currentRoomId,
      targetActorIds: [actorId],
      severity: 52,
      loudness: 45,
      tags: ['crime', 'assault', 'shot', 'actorInteraction'],
      summary: `${profile.displayName} was shot at.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { relationshipId: state.id },
    });
  }

  getFactionAlignment(factionId: FactionId): FactionAlignmentState {
    const saved = this.getFlag<Partial<Record<FactionId, number>>>('factions.alignment') ?? {};
    return normalizeAlignment(saved[factionId] ?? DEFAULT_FACTION_ALIGNMENT[factionId]);
  }

  adjustFactionAlignment(factionId: FactionId, delta: number): FactionAlignmentState {
    const saved = this.getFlag<Partial<Record<FactionId, number>>>('factions.alignment') ?? {};
    const current = saved[factionId] ?? DEFAULT_FACTION_ALIGNMENT[factionId];
    const next = normalizeAlignment(current + delta);
    this.setFlag('factions.alignment', { ...saved, [factionId]: next.value });
    getDebugBus()?.emit({
      type: 'faction.reputation_changed',
      category: 'game',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        factionId,
        factionName: getFactionName(factionId),
        previousAlignment: current,
        newAlignment: next.value,
        delta: next.value - current,
        requestedDelta: delta,
        standing: next.standing,
      },
    });
    return next;
  }

  getFactionCards(): FactionCardView[] {
    const visitedGoblinCamp = Array.from(this.world.snapshot().values()).some(
      (room) => room.goblinCamp,
    );
    const ids: FactionId[] = ['hearthbound-remnant', 'goblin-camps'];
    return ids.map((id) => {
      const alignment = this.getFactionAlignment(id);
      const discovered = id === 'hearthbound-remnant' || visitedGoblinCamp;
      return {
        id,
        name: getFactionName(id),
        subtitle: getFactionSubtitle(id),
        standing: alignment.standing,
        alignment: alignment.value,
        description: getFactionDescription(id, alignment.standing),
        effects: getFactionEffects(id, alignment.standing),
        discovered,
      };
    });
  }

  getWardContracts(): Partial<Record<WardDeathSource, number>> {
    return { ...(this.getFlag<Partial<Record<WardDeathSource, number>>>('wards.contracts') ?? {}) };
  }

  getWardUsage(): Partial<Record<WardDeathSource, number>> {
    return { ...(this.getFlag<Partial<Record<WardDeathSource, number>>>('wards.usage') ?? {}) };
  }

  getGoblinLedgerQuestStatus(): 'available' | 'active' | 'turn-in' | 'completed' | 'none' {
    if (this.questController.getCompletedIds().includes('goblin-ledger-debt')) {
      return 'completed';
    }
    const instance = this.getStagedQuestInstances().find(
      (quest) => quest.questId === 'goblin-ledger-debt',
    );
    if (instance) {
      return instance.stage === 'return-to-giver' ? 'turn-in' : 'active';
    }
    if (this.questController.getAcceptedIds().includes('goblin-ledger-debt')) {
      return 'active';
    }
    return this.registry.getById('goblin-ledger-debt') ? 'available' : 'none';
  }

  offerGoblinLedgerQuestFromCurrentRoom(): Quest | null {
    const room = this.world.getRoom(this.snake.currentRoomId);
    const giverRoomId = room.id;
    if (!room.goblinCamp) {
      return null;
    }
    return this.questController.offerSpecificQuestById('goblin-ledger-debt', this, giverRoomId);
  }

  turnInGoblinLedgerQuestAtCurrentRoom(): Quest | null {
    const roomId = this.snake.currentRoomId;
    const instance = this.getStagedQuestInstances().find(
      (quest) =>
        quest.questId === 'goblin-ledger-debt' &&
        quest.giverRoomId === roomId &&
        quest.stage === 'return-to-giver',
    );
    if (!instance) {
      return null;
    }
    this.updateStagedQuestInstance(instance.questId, (current) => ({
      ...current,
      stage: 'completed',
      carriedItemId: undefined,
    }));
    return this.questController.completeQuestById(instance.questId, this);
  }

  addWardContract(source: WardDeathSource, count = 1): void {
    const contracts = this.getWardContracts();
    contracts[source] = Math.max(0, Math.floor(contracts[source] ?? 0)) + count;
    this.setFlag('wards.contracts', contracts);
    this.adjustFactionAlignment('goblin-camps', 2);
  }

  getFollowers(): readonly FollowerInstance[] {
    return this.getFollowerState();
  }

  hasFollowers(): boolean {
    return this.getFollowerState().length > 0;
  }

  hireGoblinMercenary(
    name = 'Goblin Mercenary',
    price = 55,
  ): {
    ok: boolean;
    message: string;
    color: string;
  } {
    if (this.getFollowerState().some((follower) => follower.kind !== 'rat-familiar')) {
      return { ok: false, message: 'You already have a companion in that slot.', color: '#9ad1ff' };
    }
    if (this.getScore() < price) {
      return { ok: false, message: `Goblin mercenary costs ${price} score.`, color: '#ff6b6b' };
    }
    const head = this.snake.bodySegments[0];
    if (!head) {
      return { ok: false, message: 'No body, no contract.', color: '#ff6b6b' };
    }
    this.addScore(-price);
    const roomId = this.snake.currentRoomId;
    const position = this.worldToLocal(roomId, head);
    const follower: FollowerInstance = {
      id: `follower-goblin-${Date.now().toString(36)}`,
      kind: 'goblin-mercenary',
      name,
      roomId,
      position: this.findFollowerStandPosition(roomId, position),
      direction: { x: 0, y: 1 },
      mode: 'follow',
      attackCooldown: 0,
    };
    this.setFollowerState([...this.getFollowerState(), follower]);
    this.setFlag('achievement.companionAcquired', { companionKind: follower.kind });
    this.adjustFactionAlignment('goblin-camps', 3);
    return { ok: true, message: `${name} hired. Q commands are now available.`, color: '#b6ff6a' };
  }

  hasRatFamiliar(): boolean {
    return this.getFollowerState().some((follower) => follower.kind === 'rat-familiar');
  }

  summonRatFamiliar(durationTicks = 90): {
    ok: boolean;
    message: string;
    color: string;
  } {
    if (this.hasRatFamiliar()) {
      return {
        ok: false,
        message: 'Your rat familiar is already out there.',
        color: '#9ad1ff',
      };
    }
    const head = this.snake.bodySegments[0];
    if (!head) {
      return { ok: false, message: 'No body to anchor the rite to.', color: '#ff6b6b' };
    }
    const roomId = this.snake.currentRoomId;
    const position = this.worldToLocal(roomId, head);
    const follower: FollowerInstance = {
      id: `follower-rat-${Date.now().toString(36)}`,
      kind: 'rat-familiar',
      name: 'Rat Familiar',
      roomId,
      position: this.findFollowerStandPosition(roomId, position),
      direction: { x: 0, y: 1 },
      mode: 'follow',
      attackCooldown: 0,
      summonTicksLeft: Math.max(1, Math.floor(durationTicks)),
    };
    this.setFollowerState([...this.getFollowerState(), follower]);
    return {
      ok: true,
      message: 'A rat familiar skitters into the light to hunt with you.',
      color: '#b6ff6a',
    };
  }

  commandFollowers(): { ok: boolean; message: string; color: string } {
    const followers = this.getFollowerState();
    if (followers.length === 0) {
      return { ok: false, message: 'No companion to command.', color: '#ff6b6b' };
    }
    const nextMode = followers.some((follower) => follower.mode === 'follow') ? 'guard' : 'follow';
    this.setFollowerState(followers.map((follower) => ({ ...follower, mode: nextMode })));
    const label = followers.some((follower) => follower.kind === 'family-baby')
      ? 'Baby'
      : 'Mercenary';
    return {
      ok: true,
      message:
        nextMode === 'guard'
          ? `${label} is guarding and hunting nearby.`
          : `${label} is following.`,
      color: '#b6ff6a',
    };
  }

  recallFollowers(): { ok: boolean; message: string; color: string } {
    const followers = this.getFollowerState();
    const head = this.snake.bodySegments[0];
    if (followers.length === 0 || !head) {
      return { ok: false, message: 'No companion to recall.', color: '#ff6b6b' };
    }
    const roomId = this.snake.currentRoomId;
    const localHead = this.worldToLocal(roomId, head);
    this.setFollowerState(
      followers.map((follower) => ({
        ...follower,
        roomId,
        position: this.findFollowerStandPosition(roomId, localHead),
        mode: 'follow',
      })),
    );
    return { ok: true, message: 'Companion recalled.', color: '#b6ff6a' };
  }

  tryConsumeWardForDeath(reason?: string | null): boolean {
    if (!this.hasWardForDeath(reason)) {
      return false;
    }
    const contracts = this.getWardContracts();
    const source = reason as WardDeathSource;
    const current = Math.max(0, Math.floor(contracts[source] ?? 0));
    const next = { ...contracts, [source]: current - 1 };
    if ((next[source] ?? 0) <= 0) {
      delete next[source];
    }
    this.setFlag('wards.contracts', next);
    const usage = this.getWardUsage();
    usage[source] = Math.max(0, Math.floor(usage[source] ?? 0)) + 1;
    this.setFlag('wards.usage', usage);
    this.setFlag('wards.lastTriggered', { source });
    this.adjustFactionAlignment('goblin-camps', 1);
    return true;
  }

  private hasWardForDeath(reason?: string | null): reason is WardDeathSource {
    if (!reason || !this.isWardDeathSource(reason)) {
      return false;
    }
    const contracts = this.getWardContracts();
    return Math.max(0, Math.floor(contracts[reason] ?? 0)) > 0;
  }

  private isWardDeathSource(reason: string): reason is WardDeathSource {
    return (
      reason === 'wall' ||
      reason === 'self' ||
      reason === 'shielded' ||
      reason === 'boss' ||
      reason === 'bullet' ||
      reason === 'temperature' ||
      reason === 'water' ||
      reason === 'shark'
    );
  }

  private getFollowerState(): FollowerInstance[] {
    const raw = this.getFlag<FollowerInstance[]>('followers.active') ?? [];
    if (!Array.isArray(raw)) {
      return [];
    }
    return raw
      .filter(
        (follower) =>
          follower &&
          (follower.kind === 'goblin-mercenary' ||
            follower.kind === 'family-baby' ||
            follower.kind === 'rat-familiar' ||
            follower.kind === 'light-wisp'),
      )
      .map((follower) => ({
        ...follower,
        direction: follower.direction ?? { x: 0, y: 1 },
        mode: follower.mode === 'guard' ? 'guard' : 'follow',
        attackCooldown: Math.max(0, Number(follower.attackCooldown ?? 0)),
        summonTicksLeft:
          follower.summonTicksLeft !== undefined && Number.isFinite(follower.summonTicksLeft)
            ? Math.max(0, Math.floor(follower.summonTicksLeft))
            : undefined,
      }));
  }

  private setFollowerState(followers: readonly FollowerInstance[]): void {
    this.setFlag(
      'followers.active',
      followers.length > 0 ? followers.map((follower) => ({ ...follower })) : undefined,
    );
  }

  private tickFollowers(): { enemyDefeats: number; animalDefeats: number } {
    const followers = this.getFollowerState();
    const head = this.snake.bodySegments[0];
    if (followers.length === 0) {
      return { enemyDefeats: 0, animalDefeats: 0 };
    }
    let enemyDefeats = 0;
    let animalDefeats = 0;
    let expiredSummons = 0;

    const nextFollowers = followers.flatMap((follower) => {
      if (follower.summonTicksLeft !== undefined) {
        if (follower.summonTicksLeft <= 1) {
          expiredSummons += 1;
          return [];
        }
      }
      if (!head) {
        return [follower];
      }
      const roomId = this.snake.currentRoomId;
      const localHead = this.worldToLocal(roomId, head);
      let next: FollowerInstance =
        follower.roomId === roomId
          ? { ...follower, summonTicksLeft: follower.summonTicksLeft }
          : {
              ...follower,
              roomId,
              position: this.findFollowerStandPosition(roomId, localHead),
              mode: 'follow' as const,
            };
      if (next.summonTicksLeft !== undefined) {
        next.summonTicksLeft = Math.max(0, next.summonTicksLeft - 1);
      }

      next.attackCooldown = Math.max(0, next.attackCooldown - 1);
      if (next.kind === 'light-wisp') {
        // The wisp only drifts and mends; it never hunts.
        if (next.mode === 'follow') {
          const target = this.snake.bodySegments[1]
            ? this.worldToLocal(roomId, this.snake.bodySegments[1])
            : this.worldToLocal(roomId, this.snake.bodySegments[0]!);
          next = this.moveFollowerToward(roomId, next, target);
        }
        return [next];
      }
      if (next.attackCooldown <= 0) {
        const target = this.findFollowerTarget(roomId, next.position);
        if (target) {
          next.direction = {
            x: Math.sign(target.position.x - next.position.x),
            y: Math.sign(target.position.y - next.position.y),
          };
          if (target.kind === 'enemy') {
            const worldTarget = this.localToWorld(roomId, target.position);
            const hit = this.enemies.damageEnemyAt(roomId, worldTarget, 1);
            if (hit.defeated) {
              enemyDefeats += 1;
            }
          } else {
            const hit = this.animals.damageAnimal(roomId, target.position, 1);
            if (hit.defeated) {
              animalDefeats += 1;
              const def = AnimalRegistry.getDefinition(hit.defeated.type);
              this.awardHuntedAnimal({
                animalId: hit.defeated.id,
                actorId: hit.defeated.actorId,
                animalType: hit.defeated.type,
                animalName: def.name,
                position: hit.defeated.position,
                drops: def.drops,
              });
            }
          }
          next.attackCooldown = 2;
          return [next];
        }
      }

      if (next.mode === 'follow') {
        const target = this.snake.bodySegments[1]
          ? this.worldToLocal(roomId, this.snake.bodySegments[1])
          : localHead;
        next = this.moveFollowerToward(roomId, next, target);
      }
      return [next];
    });

    this.setFollowerState(nextFollowers);
    if (expiredSummons > 0) {
      this.setFlag('ui.followerAction', { kind: 'expire', count: expiredSummons });
    }
    return { enemyDefeats, animalDefeats };
  }

  private findFollowerTarget(
    roomId: string,
    position: Vector2Like,
  ): { kind: 'enemy' | 'animal'; position: Vector2Like } | null {
    const enemies = this.enemies.getEnemiesInRoom(roomId);
    const enemy = enemies
      .filter((candidate) => this.distance(position, candidate.position) <= 2)
      .sort((a, b) => this.distance(position, a.position) - this.distance(position, b.position))[0];
    if (enemy) {
      return { kind: 'enemy', position: enemy.position };
    }
    const animal = this.animals
      .getAnimalsInRoom(roomId)
      .filter((candidate) => this.distance(position, candidate.position) <= 2)
      .sort((a, b) => this.distance(position, a.position) - this.distance(position, b.position))[0];
    return animal ? { kind: 'animal', position: animal.position } : null;
  }

  private moveFollowerToward(
    roomId: string,
    follower: FollowerInstance,
    target: Vector2Like,
  ): FollowerInstance {
    if (this.distance(follower.position, target) <= 1) {
      return follower;
    }
    const dx = target.x - follower.position.x;
    const dy = target.y - follower.position.y;
    const directions =
      Math.abs(dx) >= Math.abs(dy)
        ? [
            { x: Math.sign(dx), y: 0 },
            { x: 0, y: Math.sign(dy) },
          ]
        : [
            { x: 0, y: Math.sign(dy) },
            { x: Math.sign(dx), y: 0 },
          ];
    for (const direction of directions) {
      if (direction.x === 0 && direction.y === 0) {
        continue;
      }
      const position = {
        x: follower.position.x + direction.x,
        y: follower.position.y + direction.y,
      };
      if (this.isFollowerTileOpen(roomId, position)) {
        return { ...follower, position, direction };
      }
    }
    return follower;
  }

  private findFollowerStandPosition(roomId: string, near: Vector2Like): Vector2Like {
    const candidates = [
      { x: near.x - 1, y: near.y },
      { x: near.x + 1, y: near.y },
      { x: near.x, y: near.y - 1 },
      { x: near.x, y: near.y + 1 },
      near,
    ];
    return candidates.find((position) => this.isFollowerTileOpen(roomId, position)) ?? near;
  }

  private isFollowerTileOpen(roomId: string, position: Vector2Like): boolean {
    if (
      position.x < 0 ||
      position.x >= this.config.grid.cols ||
      position.y < 0 ||
      position.y >= this.config.grid.rows
    ) {
      return false;
    }
    const room = this.world.getRoom(roomId);
    return room.layout[position.y]?.[position.x] !== '#';
  }

  private worldToLocal(roomId: string, position: Vector2Like): Vector2Like {
    if (isCaveRoomId(roomId)) {
      return { x: position.x, y: position.y };
    }
    const [roomX, roomY] = this.parseRoomCoordinates(roomId);
    return {
      x: position.x - roomX * this.config.grid.cols,
      y: position.y - roomY * this.config.grid.rows,
    };
  }

  private localToWorld(roomId: string, position: Vector2Like): Vector2Like {
    if (isCaveRoomId(roomId)) {
      return { x: position.x, y: position.y };
    }
    const [roomX, roomY] = this.parseRoomCoordinates(roomId);
    return {
      x: roomX * this.config.grid.cols + position.x,
      y: roomY * this.config.grid.rows + position.y,
    };
  }

  private parseRoomCoordinates(roomId: string): [number, number, number] {
    const parsed = parseCoordinateRoomId(roomId);
    return parsed ? [parsed.x, parsed.y, parsed.z] : [0, 0, 0];
  }

  private isCoordinateRoomId(roomId: string): boolean {
    return parseCoordinateRoomId(roomId) !== null;
  }

  private distance(a: Vector2Like, b: Vector2Like): number {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  private getRoomsVisitedCount(): number {
    return Number(this.getFlag<number>('roomsVisited') ?? this.visitedRooms.size);
  }

  private getGiftTags(itemId: string): string[] {
    const item = getItem(itemId);
    const haystack = `${itemId} ${item?.name ?? ''} ${item?.description ?? ''}`.toLowerCase();
    const tags: string[] = [];
    const addIf = (tag: string, pattern: RegExp) => {
      if (pattern.test(haystack)) tags.push(tag);
    };
    addIf('food', /meat|fish|egg|honey/);
    addIf('raw', /raw/);
    addIf('cooked', /cooked|grilled/);
    addIf('honey', /honey/);
    addIf('card', /card|deck|wager/);
    addIf('home', /couch|kitchen|bed|plant|lamp|hearth|house/);
    addIf('sentimental', /bouquet|wedding|promise|flowers/);
    addIf('warmth', /cloak|fire|phoenix|warm|sun|heat/);
    addIf('phoenix', /phoenix/);
    addIf('veil', /veil|starlight/);
    addIf('luminous', /halo|starlight|sun|light/);
    addIf('holy', /halo|angel|seer|veil/);
    addIf('contract', /contract|ledger|debt|ward|refund/);
    addIf('ledger', /ledger/);
    addIf('ward', /ward|phoenix/);
    addIf('hide', /hide|leather/);
    addIf('tool', /rope|glove|mason|revolver|ring/);
    addIf('gore', /raw|meat|hide/);
    return tags.length > 0 ? tags : ['curio'];
  }

  private getRelationshipNpcPosition(profile: RelationshipCandidateProfile): Vector2Like | null {
    if (!profile.homeRoomId) {
      return null;
    }
    const body = this.npcBodies.get(profile.id);
    if (body) {
      return { ...body.position };
    }
    const room = this.world.getRoom(profile.homeRoomId);
    const localIdParts = profile.id.split(':');
    const localId = localIdParts[localIdParts.length - 1];
    if (room.village) {
      const resident = [...room.village.residents, room.village.shopkeeper].find(
        (entry) => entry.id === localId,
      );
      if (resident) return { x: resident.x, y: resident.y };
    }
    if (room.goblinCamp) {
      const resident = [room.goblinCamp.shopkeeper, ...room.goblinCamp.guards].find(
        (entry) => entry.id === localId,
      );
      if (resident) return { x: resident.x, y: resident.y };
    }
    if (room.town) {
      const resident = room.town.residents.find((entry) => entry.id === localId);
      if (resident) return { x: resident.x, y: resident.y };
    }
    return null;
  }

  private ensureHostileNpcCombatBody(
    roomId: string,
    relationshipId: string,
    name: string,
    position?: Vector2Like | null,
  ): void {
    const room = this.world.getRoom(roomId);
    const body = this.npcBodies.get(relationshipId);
    const spawn = position ??
      body?.position ??
      this.findEncounterSpawn(roomId) ??
      room.questGiver ?? {
        x: Math.floor(this.config.grid.cols / 2),
        y: Math.floor(this.config.grid.rows / 2),
      };
    const state = this.relationshipController.getState(relationshipId);
    if (state?.stage === 'dead' || state?.flags.dead || state?.flags.eatenByPlayer) {
      this.removeNpcBody(relationshipId);
      return;
    }
    const actorId = body?.actorId ?? state?.actorId ?? actorIdForRelationship(relationshipId);
    const actor = this.actors.getActor(actorId);
    const maxHearts = Math.max(1, actor?.health?.max ?? 3);
    const currentHearts = Math.max(1, actor?.health?.current ?? maxHearts);
    const enemy = this.enemies.spawnHostileNpc(
      roomId,
      spawn,
      name,
      maxHearts,
      relationshipId,
      currentHearts,
      actorId,
    );
    enemy.fireCooldown = Math.min(enemy.fireCooldown, 1);
    enemy.moveCooldown = Math.min(enemy.moveCooldown, 1);
    if (body) {
      body.position = { ...enemy.position };
      body.roomId = roomId;
      this.storeNpcBody(body);
      body.stationary = false;
      body.wanderRadius = Math.max(2, body.wanderRadius);
    }
    this.syncActorFromHostileEnemy(enemy);
    const message = `${name} has stopped being a relationship and started being a consequence.`;
    this.setFlag('ui.questInteraction', {
      message,
    });
    getDebugBus()?.emit({
      type: 'npc.hostility_changed',
      category: 'npc',
      verbosity: 'normal',
      roomId,
      data: {
        npcId: enemy.actorId,
        enemyId: enemy.id,
        relationshipId,
        name,
        previousHostility: body?.stationary === false ? 'mobile' : 'relationship',
        newHostility: 'hostile',
        position: enemy.position,
        visibleMessage: message,
      },
    });
    this.setFlag(`relationships.hostileSpawned.${relationshipId}`, true);
  }

  private spawnRelationshipHostile(
    roomId: string,
    relationshipId: string,
    name: string,
    position?: Vector2Like | null,
  ): void {
    this.ensureHostileNpcCombatBody(roomId, relationshipId, name, position);
  }

  private syncActorFromHostileEnemy(enemy: EnemyInstance): void {
    if (enemy.encounterKind !== 'npc-hostile' || !enemy.actorId) {
      return;
    }
    this.actors.setPlayerHostility(
      enemy.actorId,
      'hostile',
      'legacy-hostile-npc-combat-shell',
      this.getRoomsVisitedCount(),
    );
    const next = this.actors.registry.update(enemy.actorId, (actor) => ({
      ...actor,
      currentRoomId: enemy.roomId,
      health: {
        current: Math.max(0, enemy.currentHearts ?? actor.health?.current ?? 1),
        max: Math.max(1, enemy.maxHearts ?? actor.health?.max ?? 1),
        state:
          (enemy.currentHearts ?? actor.health?.current ?? 1) <= 0
            ? 'dead'
            : (enemy.currentHearts ?? actor.health?.current ?? 1) <
                (enemy.maxHearts ?? actor.health?.max ?? 1)
              ? 'wounded'
              : 'healthy',
      },
      speech: {
        text: 'Back up.',
        targetActorId: 'player',
        createdAtRoomNumber: this.getRoomsVisitedCount(),
        expiresAtRoomNumber: this.getRoomsVisitedCount() + 1,
      },
    }));
    if (!next) {
      return;
    }
    this.actors.setPresence(
      enemy.actorId,
      createActorPresence({
        roomId: enemy.roomId,
        position: enemy.position,
        wanderRadius: Math.max(this.config.grid.cols, this.config.grid.rows),
      }),
      'legacy-hostile-npc-combat-shell',
    );
    this.actors.setActivity(
      enemy.actorId,
      {
        kind: next.combat?.ranged ? 'combat-ranged' : 'combat-melee',
        source: 'combat',
        startedAtRoomNumber: this.getRoomsVisitedCount(),
      },
      'legacy-hostile-npc-combat-shell',
    );
  }

  private getRelationshipIdFromHostileNpc(enemyId?: string): string | null {
    const prefix = 'npc-hostile:';
    if (!enemyId?.startsWith(prefix)) {
      return null;
    }
    const id = enemyId.slice(prefix.length);
    return id.includes(':') ? id : null;
  }

  insultNpc(
    roomId: string,
  ): { anger: number; hostility: 'friendly' | 'warning' | 'hostile'; name: string } | null {
    const room = this.world.getRoom(roomId);
    const giver = room.questGiver;
    if (!giver) {
      return null;
    }
    const disposition = this.angerNpc(roomId, 'insult');
    if (disposition) this.changeKarma(-4, 'insult');
    return disposition ? { ...disposition, name: giver.name } : null;
  }

  getInventory(): InventorySystem {
    return this.inventory;
  }

  getAlchemyState() {
    return normalizeAlchemyState(this.getFlag(ALCHEMY_STATE_FLAG));
  }

  getAlchemyStationCount(): number {
    return countAlchemyStationsInExistence(this.getAlchemyState(), { inventory: this.inventory });
  }

  learnAlchemyRecipeFromScroll(scrollItemId: string): LearnRecipeResult {
    const state = this.getAlchemyState();
    const result = learnAlchemyRecipeFromScroll(state, { inventory: this.inventory }, scrollItemId);
    this.setFlag(ALCHEMY_STATE_FLAG, state);
    if (result.ok) {
      // Quests measure discoveries made after acceptance, not scroll purchases.
      this.setFlag('recipesDiscovered', Number(this.getFlag<number>('recipesDiscovered') ?? 0) + 1);
      this.setFlag('ui.itemUsed', {
        itemId: scrollItemId,
        itemName: getItem(scrollItemId)?.name,
        learnedRecipeId: result.recipeId,
      });
    }
    return result;
  }

  learnSpellFromTome(tomeItemId: string): LearnSpellResult {
    if (this.inventory.getItemCount(tomeItemId) <= 0) {
      return { ok: false, reason: 'unknown-spell' };
    }
    const tome = getSpellTome(tomeItemId);
    if (!tome) {
      return { ok: false, reason: 'unknown-spell' };
    }
    const spellbook = new SpellbookService({
      getFlag: (key) => this.getFlag(key),
      setFlag: (key, value) => this.setFlag(key, value),
      getCapacity: () =>
        Math.max(0, Math.floor(Number(this.getFlag<number>('derived.spellSlotCapacity') ?? 1))),
    });
    const result = spellbook.learn(tome.spellId);
    if (result.ok) {
      this.inventory.removeItem(tomeItemId, 1);
      this.setFlag('ui.itemUsed', {
        itemId: tomeItemId,
        itemName: getItem(tomeItemId)?.name,
        learnedSpellId: tome.spellId,
      });
      this.setFlag('ui.spellLearned', {
        spellId: tome.spellId,
        label: result.spell.label,
      });
    }
    return result;
  }

  // ---------------------------------------------------------------------------
  // Arcane verbs — spellcasting revamp integration.
  //
  // The wizard is the town's magic integration point: tomes teach the spells,
  // these verbs do what the spells promise. Every verb is headless and
  // save-safe, so the scene only paints what happens here.
  // ---------------------------------------------------------------------------

  getSpellStatusEffects(): SpellStatusEffect[] {
    return normalizeSpellStatusState(this.getFlag(SPELL_STATUS_FLAG));
  }

  getSpellStatusTicks(statusId: string): number {
    return getSpellStatusTicks(this.getSpellStatusEffects(), statusId);
  }

  private setSpellStatusEffect(status: SpellStatusEffect): void {
    const next = addSpellStatus(this.getSpellStatusEffects(), status);
    this.setFlag(SPELL_STATUS_FLAG, next.length > 0 ? next : undefined);
    this.setFlag('status.spellsEffectsDirty', true);
  }

  tickSpellStatusEffects(ticks = 1): void {
    const before = this.getSpellStatusEffects();
    let after = before;
    for (let index = 0; index < Math.max(0, Math.floor(ticks)); index += 1) {
      after = tickSpellStatusEffectsModule(after);
    }
    this.setFlag(SPELL_STATUS_FLAG, after.length > 0 ? after : undefined);
    const beforeIds = before
      .map((effect) => effect.id)
      .sort()
      .join(',');
    const afterIds = after
      .map((effect) => effect.id)
      .sort()
      .join(',');
    if (beforeIds !== afterIds) {
      // The active set changed, so derived stats and presentation need a re-sync.
      this.setFlag('status.spellsEffectsDirty', true);
    }
    const spellPhaseActive = after.some(
      (effect) => effect.id === 'shimmer-cloak' || effect.id === 'mirror-image',
    );
    if (!spellPhaseActive) {
      this.setGhostSource('spell', false);
      this.syncGhostVisualFlag();
    }
  }

  queueManaRestore(amount: number): void {
    const pending = Number(this.getFlag<number>('mana.pendingRestore') ?? 0);
    this.setFlag('mana.pendingRestore', pending + Math.max(0, Math.floor(amount)));
  }

  consumeManaCrystal(): { ok: boolean; message: string; color: string } {
    const used = Number(this.getFlag<number>('mana.crystalsUsed') ?? 0);
    if (used >= MANA_CRYSTAL_MAX) {
      return {
        ok: false,
        message: 'The crystals have no more spark left in you this run.',
        color: '#ff6b6b',
      };
    }
    const upgrades =
      this.getFlag<Array<{ max: number; regen: number }>>('mana.pendingUpgrades') ?? [];
    upgrades.push({ max: MANA_CRYSTAL_MAX_BONUS, regen: MANA_CRYSTAL_REGEN_BONUS });
    this.setFlag('mana.pendingUpgrades', upgrades);
    this.setFlag('mana.crystalsUsed', used + 1);
    return {
      ok: true,
      message: `A mana crystal dissolves into quiet starlight. +${MANA_CRYSTAL_MAX_BONUS} max mana, +${MANA_CRYSTAL_REGEN_BONUS} regen.`,
      color: '#9ad1ff',
    };
  }

  previewWizardLesson(): {
    ok: boolean;
    message: string;
    color: string;
    spellId?: string;
  } {
    const count = Number(this.getFlag<number>('magic.wizardLessons') ?? 0);
    if (count >= WIZARD_LESSON_MAX) {
      return {
        ok: false,
        message: 'The wizard has already squeezed enough magic out of you this run.',
        color: '#ffd166',
      };
    }
    const known = (this.getFlag<string[]>('arcane.spellbook.known') ?? []).filter(
      (id): id is string => typeof id === 'string',
    );
    const knownSet = new Set(known);
    const next = spellRegistry.list().find((spell) => !knownSet.has(spell.id));
    if (!next) {
      return {
        ok: false,
        message: 'You already know every spell in the wizard\u2019s humble collection.',
        color: '#ffd166',
      };
    }
    return {
      ok: true,
      message: `The wizard would teach you ${next.label}.`,
      color: '#ffbdfd',
      spellId: next.id,
    };
  }

  receiveWizardLesson(actorId?: string): {
    ok: boolean;
    message: string;
    color: string;
    spellId?: string;
  } {
    const preview = this.previewWizardLesson();
    if (!preview.ok || !preview.spellId) {
      return preview;
    }
    const spellbook = new SpellbookService({
      getFlag: (key) => this.getFlag(key),
      setFlag: (key, value) => this.setFlag(key, value),
      getCapacity: () =>
        Math.max(0, Math.floor(Number(this.getFlag<number>('derived.spellSlotCapacity') ?? 1))),
    });
    const result = spellbook.learn(preview.spellId);
    if (!result.ok) {
      return {
        ok: false,
        message: `The lesson fizzled: ${result.reason}.`,
        color: '#ff6b6b',
      };
    }
    const count = Number(this.getFlag<number>('magic.wizardLessons') ?? 0);
    this.setFlag('magic.wizardLessons', count + 1);
    if (actorId) {
      this.setFlag('magic.wizardLessonActor', actorId);
    }
    this.setFlag('ui.spellLearned', {
      spellId: result.spell.id,
      label: result.spell.label,
      lesson: true,
    });
    return {
      ok: true,
      message: `The wizard teaches you ${result.spell.label}.`,
      color: '#ffbdfd',
      spellId: result.spell.id,
    };
  }

  private manhattanDistance(a: Vector2Like, b: Vector2Like): number {
    return Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
  }

  private nearestEnemyInRange(range: number): EnemyInstance | null {
    const head = this.snake.bodySegments[0];
    if (!head) {
      return null;
    }
    const roomId = this.snake.currentRoomId;
    const headLocal = this.worldToLocal(roomId, head);
    const ranked = this.enemies
      .getEnemiesInRoom(roomId)
      .map((enemy) => ({ enemy, distance: this.manhattanDistance(headLocal, enemy.position) }))
      .filter((entry) => entry.distance <= range)
      .sort((a, b) => a.distance - b.distance);
    return ranked[0]?.enemy ?? null;
  }

  private syncSpellTargetRoom(roomId: string): void {
    for (const enemy of this.enemies.getEnemiesInRoom(roomId)) {
      this.syncActorFromHostileEnemy(enemy);
    }
  }

  private handleSpellDefeats(defeated: readonly EnemyInstance[]): void {
    for (const enemy of defeated) {
      this.setFlag('achievement.enemyDefeated', { enemyId: enemy.id, method: 'spell' });
      const actorId = enemy.actorId ?? actorIdForEnemy(enemy.roomId, enemy.id);
      this.emitWorldEvent({
        type: 'enemy-defeated',
        roomId: enemy.roomId,
        targetActorIds: [actorId],
        severity: 40,
        loudness: 30,
        tags: ['combat', 'spell', 'hostile-kill'],
        summary: `${enemy.name ?? 'An enemy'} was struck down by arcane power.`,
        createdAtRoomNumber: this.getRoomsVisitedCount(),
        data: { enemyId: enemy.id, encounterKind: enemy.encounterKind },
      });
    }
  }

  castArcanePulseBlast(): { defeated: number; affected: number } {
    const head = this.snake.bodySegments[0];
    if (!head) {
      return { defeated: 0, affected: 0 };
    }
    const roomId = this.snake.currentRoomId;
    const headLocal = this.worldToLocal(roomId, head);
    const targets = this.enemies
      .getEnemiesInRoom(roomId)
      .filter(
        (enemy) => this.manhattanDistance(headLocal, enemy.position) <= ARCANE_PULSE_BLAST_RADIUS,
      );
    const defeated: EnemyInstance[] = [];
    for (const enemy of targets) {
      const world = this.localToWorld(roomId, enemy.position);
      const hit = this.enemies.damageEnemyAt(roomId, world, 1);
      if (hit.defeated) {
        defeated.push(hit.defeated);
      }
    }
    this.syncSpellTargetRoom(roomId);
    if (defeated.length > 0) {
      this.handleSpellDefeats(defeated);
    }
    return { defeated: defeated.length, affected: targets.length };
  }

  castFirebolt(): { fired: boolean; directHit: boolean } {
    const head = this.snake.bodySegments[0];
    if (!head) {
      return { fired: false, directHit: false };
    }
    const roomId = this.snake.currentRoomId;
    const localHead = this.worldToLocal(roomId, head);
    const direction = { ...this.snake.directionVector };
    const before = this.enemies.getEnemiesInRoom(roomId);
    const beforeIds = new Set(before.map((enemy) => enemy.id));
    const directHit = before.some(
      (enemy) =>
        enemy.position.x === localHead.x + direction.x &&
        enemy.position.y === localHead.y + direction.y,
    );
    const fired = this.enemies.firePlayerBullet(roomId, localHead, direction, this.localPlayerId);
    if (!fired) {
      return { fired: false, directHit: false };
    }
    this.syncSpellTargetRoom(roomId);
    const afterIds = new Set(this.enemies.getEnemiesInRoom(roomId).map((enemy) => enemy.id));
    const defeated = before.filter((enemy) => beforeIds.has(enemy.id) && !afterIds.has(enemy.id));
    if (defeated.length > 0) {
      this.handleSpellDefeats(defeated);
    }
    return { fired: true, directHit };
  }

  hasMagicMissileTarget(): boolean {
    return this.nearestEnemyInRange(MAGIC_MISSILE_RANGE) !== null;
  }

  castMagicMissile(): { hit: boolean; defeated: string | null } {
    const target = this.nearestEnemyInRange(MAGIC_MISSILE_RANGE);
    if (!target) {
      return { hit: false, defeated: null };
    }
    const roomId = this.snake.currentRoomId;
    const world = this.localToWorld(roomId, target.position);
    const result = this.enemies.damageEnemyAt(roomId, world, 1);
    this.syncSpellTargetRoom(roomId);
    if (result.defeated) {
      this.handleSpellDefeats([result.defeated]);
      return { hit: true, defeated: result.defeated.id };
    }
    return { hit: true, defeated: null };
  }

  hasLightningTarget(): boolean {
    return this.nearestEnemyInRange(LIGHTNING_STRIKE_RANGE) !== null;
  }

  castLightningStrike(): { strikes: Vector2Like[]; defeated: string[] } {
    const roomId = this.snake.currentRoomId;
    const strikes: Vector2Like[] = [];
    const defeatedEnemies: EnemyInstance[] = [];
    for (let index = 0; index < LIGHTNING_STRIKE_CHAINS; index += 1) {
      const target = this.nearestEnemyInRange(LIGHTNING_STRIKE_RANGE);
      if (!target) {
        break;
      }
      strikes.push({ x: target.position.x, y: target.position.y });
      const world = this.localToWorld(roomId, target.position);
      const result = this.enemies.damageEnemyAt(roomId, world, 2);
      if (result.defeated) {
        defeatedEnemies.push(result.defeated);
      }
    }
    this.syncSpellTargetRoom(roomId);
    if (defeatedEnemies.length > 0) {
      this.handleSpellDefeats(defeatedEnemies);
    }
    return { strikes, defeated: defeatedEnemies.map((enemy) => enemy.id) };
  }

  hasFrostNovaTargets(): boolean {
    const head = this.snake.bodySegments[0];
    if (!head) {
      return false;
    }
    const roomId = this.snake.currentRoomId;
    const headLocal = this.worldToLocal(roomId, head);
    return this.enemies
      .getEnemiesInRoom(roomId)
      .some((enemy) => this.manhattanDistance(headLocal, enemy.position) <= FROST_NOVA_RADIUS);
  }

  castFrostNova(): { chilled: number; affected: Vector2Like[]; defeated: string[] } {
    const head = this.snake.bodySegments[0];
    if (!head) {
      return { chilled: 0, affected: [], defeated: [] };
    }
    const roomId = this.snake.currentRoomId;
    const result = this.enemies.frostNova(
      roomId,
      head,
      FROST_NOVA_RADIUS,
      1,
      FROST_NOVA_CHILL_TICKS,
    );
    this.syncSpellTargetRoom(roomId);
    if (result.defeated.length > 0) {
      this.handleSpellDefeats(result.defeated);
    }
    return {
      chilled: result.chilled,
      affected: result.affected,
      defeated: result.defeated.map((enemy) => enemy.id),
    };
  }

  private swiftstepFeasibleOffset(): number {
    const head = this.snake.bodySegments[0];
    if (!head) {
      return 0;
    }
    const roomId = this.snake.currentRoomId;
    const body = this.snake.bodySegments;
    const direction = this.snake.directionVector;
    const room = this.world.getRoom(roomId);
    const actorTiles = new Set(
      this.getActorsInCurrentRoom()
        .filter((actor) => actor.presence)
        .map((actor) => `${actor.presence!.position.x},${actor.presence!.position.y}`),
    );
    const enemyTiles = new Set(
      this.enemies
        .getEnemiesInRoom(roomId)
        .map((enemy) => `${enemy.position.x},${enemy.position.y}`),
    );
    const apple = this.apples.getSnapshot(roomId);
    for (let offset = SWIFTSTEP_MAX_TILES; offset >= 1; offset -= 1) {
      const delta = { x: direction.x * offset, y: direction.y * offset };
      let blocked = false;
      for (const segment of body) {
        const local = this.worldToLocal(roomId, segment);
        const nextX = local.x + delta.x;
        const nextY = local.y + delta.y;
        if (
          nextX < 0 ||
          nextY < 0 ||
          nextX >= room.layout[0]?.length ||
          nextY >= room.layout.length
        ) {
          blocked = true;
          break;
        }
        const tile = room.layout[nextY]?.[nextX];
        if (tile === undefined || this.isSolidTile(tile) || tile === '%' || tile === '~') {
          blocked = true;
          break;
        }
        if (actorTiles.has(`${nextX},${nextY}`) || enemyTiles.has(`${nextX},${nextY}`)) {
          blocked = true;
          break;
        }
        if (apple && apple.position.x === nextX && apple.position.y === nextY) {
          blocked = true;
          break;
        }
      }
      if (!blocked) {
        return offset;
      }
    }
    return 0;
  }

  canSwiftstep(): boolean {
    return this.swiftstepFeasibleOffset() > 0;
  }

  castSwiftstep(): { moved: number } {
    const offset = this.swiftstepFeasibleOffset();
    if (offset <= 0) {
      return { moved: 0 };
    }
    const roomId = this.snake.currentRoomId;
    const direction = this.snake.directionVector;
    const nextBody = this.snake.bodySegments.map((segment) => ({
      x: segment.x + direction.x * offset,
      y: segment.y + direction.y * offset,
    }));
    this.snake.restoreFromSave(
      nextBody.map((segment) => ({ ...segment })),
      { ...direction },
      roomId,
      this.snake.bodySegments.length,
    );
    return { moved: offset };
  }

  castHaste(): { magnitude: number } {
    this.setSpellStatusEffect(createSpellStatus('haste'));
    return { magnitude: 60 };
  }

  castMirrorImage(): { magnitude: number } {
    this.grantUnifiedInvulnerability(MIRROR_IMAGE_WARD_TICKS);
    const currentPhase = Number(this.getFlag<number>('traversal.phaseTicks') ?? 0);
    this.setFlag('traversal.phaseTicks', Math.max(currentPhase, MIRROR_IMAGE_GHOST_TICKS));
    this.setGhostSource('spell', true);
    this.syncGhostVisualFlag();
    this.setSpellStatusEffect(createSpellStatus('mirror-image'));
    return { magnitude: MIRROR_IMAGE_WARD_TICKS };
  }

  castShimmerCloak(): { magnitude: number } {
    const currentPhase = Number(this.getFlag<number>('traversal.phaseTicks') ?? 0);
    this.setFlag('traversal.phaseTicks', Math.max(currentPhase, SHIMMER_CLOAK_GHOST_TICKS));
    this.setGhostSource('spell', true);
    this.syncGhostVisualFlag();
    this.setSpellStatusEffect(createSpellStatus('shimmer-cloak'));
    return { magnitude: SHIMMER_CLOAK_GHOST_TICKS };
  }

  castHealingGlow(): { kind: 'vitality' | 'ward' } {
    const bank =
      this.getFlag<{ stored?: number; capacity?: number; charged?: boolean }>(
        'fortitude.bloodBank',
      ) ?? {};
    const capacity = Math.max(
      1,
      Number(this.getFlag<number>('derived.storedVitalityCapacity') ?? bank.capacity ?? 1),
    );
    const stored = Math.min(capacity, (bank.stored ?? 0) + 1);
    if (stored > (bank.stored ?? 0)) {
      this.setFlag('fortitude.bloodBank', {
        ...bank,
        capacity,
        stored,
        charged: stored >= capacity,
      });
      this.setFlag('ui.bloodBank', {
        message:
          stored >= capacity ? 'STORED VITALITY READY' : `STORED VITALITY ${stored}/${capacity}`,
      });
      return { kind: 'vitality' };
    }
    this.grantUnifiedInvulnerability(HEALING_GLOW_WARD_TICKS);
    return { kind: 'ward' };
  }

  castManaSip(): { magnitude: number } {
    this.queueManaRestore(MANA_SIP_RESTORE);
    this.setSpellStatusEffect(createSpellStatus('mana-sip-cooldown'));
    return { magnitude: MANA_SIP_RESTORE };
  }

  hasLightWisp(): boolean {
    return this.getFollowerState().some((follower) => follower.kind === 'light-wisp');
  }

  getLightWispManaRegen(): number {
    return this.hasLightWisp() ? LIGHT_WISP_MANA_REGEN : 0;
  }

  summonLightWisp(durationTicks = 120): {
    ok: boolean;
    message: string;
    color: string;
  } {
    if (this.hasLightWisp()) {
      return {
        ok: false,
        message: 'A light wisp is already drifting by your side.',
        color: '#9ad1ff',
      };
    }
    const head = this.snake.bodySegments[0];
    if (!head) {
      return { ok: false, message: 'No body to anchor the wisp to.', color: '#ff6b6b' };
    }
    const roomId = this.snake.currentRoomId;
    const position = this.worldToLocal(roomId, head);
    const follower: FollowerInstance = {
      id: `follower-wisp-${Date.now().toString(36)}`,
      kind: 'light-wisp',
      name: 'Light Wisp',
      roomId,
      position: this.findFollowerStandPosition(roomId, position),
      direction: { x: 0, y: 1 },
      mode: 'follow',
      attackCooldown: 0,
      summonTicksLeft: Math.max(1, Math.floor(durationTicks)),
    };
    this.setFollowerState([...this.getFollowerState(), follower]);
    return {
      ok: true,
      message: 'A light wisp unfurls beside you, knitting mana back into you.',
      color: '#9ad1ff',
    };
  }

  knowsAlchemyRecipe(recipeId: string): boolean {
    return this.getAlchemyState().knownRecipes.includes(recipeId);
  }

  brewAlchemyRecipe(recipeId: string, stationContext?: AlchemyStationContext | null): BrewResult {
    const state = this.getAlchemyState();
    const result = brewAlchemyRecipe(
      state,
      {
        inventory: this.inventory,
        isStationContextValid: (context) => this.isValidAlchemyStationContext(context),
      },
      recipeId,
      stationContext,
    );
    this.setFlag(ALCHEMY_STATE_FLAG, state);
    if (result.ok) {
      this.setFlag(
        'potionsCrafted',
        Number(this.getFlag<number>('potionsCrafted') ?? 0) + result.quantity,
      );
      this.setFlag('ui.itemReward', { itemId: result.outputItemId, count: result.quantity });
    }
    return result;
  }

  getNearbyAlchemyStationInteraction(): AlchemyStationInteractionView | null {
    const context = this.getNearbyAlchemyStationContext();
    if (!context) {
      return null;
    }
    const state = this.getAlchemyState();
    const options: AlchemyStationInteractionView['options'] = getReleasedAlchemyRecipes()
      .filter((recipe) => state.knownRecipes.includes(recipe.id))
      .map((recipe) => {
        const missing = recipe.ingredients
          .filter(
            (requirement) => this.inventory.getItemCount(requirement.itemId) < requirement.quantity,
          )
          .map((requirement) => {
            const needed = requirement.quantity - this.inventory.getItemCount(requirement.itemId);
            return `${needed} ${getItem(requirement.itemId)?.name ?? requirement.itemId}`;
          });
        return {
          id: `brew:${recipe.id}`,
          title: `Brew ${recipe.name}`,
          enabled: missing.length === 0,
          reason: missing.length > 0 ? `Needs ${missing.join(', ')}.` : undefined,
        };
      });
    if (context.source === 'placed') {
      options.push({
        id: 'pack-up',
        title: 'Pack Up',
        enabled: true,
        reason: undefined,
      });
    }
    return {
      stationContext: context,
      title: context.source === 'wizard-bench' ? 'Wizard Bench' : 'Alchemy Station',
      options,
    };
  }

  chooseAlchemyStationInteraction(actionId: string): AlchemyStationInteractionResult {
    const view = this.getNearbyAlchemyStationInteraction();
    if (!view) {
      return {
        ok: false,
        action: actionId === 'pack-up' ? 'pack-up' : 'brew',
        reason: 'missing-station',
        message: 'No brewing station is within reach.',
      };
    }
    if (actionId === 'pack-up') {
      if (view.stationContext.source !== 'placed') {
        return {
          ok: false,
          action: 'pack-up',
          reason: 'invalid-action',
          message: 'That bench belongs here.',
        };
      }
      const pack = this.packAlchemyStation(view.stationContext.worldObjectId);
      if (pack.ok) {
        return {
          ok: true,
          action: 'pack-up',
          stationId: view.stationContext.worldObjectId,
          pack,
          message: 'Packed up the Alchemy Station.',
        };
      }
      return {
        ok: false,
        action: 'pack-up',
        reason: 'missing-station',
        pack,
        message: 'No station is there to pack.',
      };
    }
    if (!actionId.startsWith('brew:')) {
      return {
        ok: false,
        action: 'brew',
        reason: 'invalid-action',
        message: 'That station command is not available.',
      };
    }
    const recipeId = actionId.slice('brew:'.length);
    const recipe = getAlchemyRecipe(recipeId);
    if (!recipe || !recipe.released || !this.knowsAlchemyRecipe(recipeId)) {
      return {
        ok: false,
        action: 'brew',
        reason: 'missing-recipe',
        message: 'You do not know that brew.',
      };
    }
    const brew = this.brewAlchemyRecipe(recipeId, view.stationContext);
    if (!brew.ok) {
      return {
        ok: false,
        action: 'brew',
        reason: 'brew-failed',
        brew,
        message: 'The brew fizzles.',
      };
    }
    return {
      ok: true,
      action: 'brew',
      recipeId,
      brew,
      message: `Brewed ${getItem(brew.outputItemId)?.name ?? brew.outputItemId}.`,
    };
  }

  private getNearbyAlchemyStationContext(): AlchemyStationContext | null {
    const room = this.getCurrentRoom();
    const headSegment = this.snake.bodySegments[0];
    if (!headSegment) {
      return null;
    }
    const head = this.worldToLocal(this.snake.currentRoomId, headSegment);
    const placed = this.getAlchemyState().placedStation;
    if (placed && placed.roomId === room.id && manhattanDistance(head, placed.position) <= 1) {
      return { kind: 'alchemy-station', source: 'placed', worldObjectId: placed.id };
    }
    const bench = this.findWizardBenchInRoom(room);
    if (bench && manhattanDistance(head, bench) <= 1) {
      return { kind: 'alchemy-station', source: 'wizard-bench', roomId: room.id, position: bench };
    }
    return null;
  }

  private isValidAlchemyStationContext(context: AlchemyStationContext): boolean {
    if (context.source === 'placed') {
      return this.getAlchemyState().placedStation?.id === context.worldObjectId;
    }
    const room = this.getCurrentRoom();
    if (context.roomId !== room.id || room.layer?.templateId !== 'wizardShop') {
      return false;
    }
    const bench = this.findWizardBenchInRoom(room);
    if (!bench || bench.x !== context.position.x || bench.y !== context.position.y) {
      return false;
    }
    const headSegment = this.snake.bodySegments[0];
    if (!headSegment) {
      return false;
    }
    const head = this.worldToLocal(this.snake.currentRoomId, headSegment);
    return manhattanDistance(head, bench) <= 1;
  }

  private findWizardBenchInRoom(room: RoomSnapshot): { x: number; y: number } | null {
    if (room.layer?.templateId !== 'wizardShop') {
      return null;
    }
    for (let y = 0; y < room.layout.length; y += 1) {
      const x = room.layout[y]?.indexOf('K') ?? -1;
      if (x >= 0) {
        return { x, y };
      }
    }
    return null;
  }

  deployAlchemyStation(target: { x: number; y: number }): DeployStationResult {
    const state = this.getAlchemyState();
    const room = this.getCurrentRoom();
    const localSnakeTiles = this.snake.bodySegments.map((segment) =>
      this.worldToLocal(this.snake.currentRoomId, segment),
    );
    const occupiedTiles = [
      ...this.getActorsInCurrentRoom()
        .map((actor) => actor.presence?.position)
        .filter((position): position is { x: number; y: number } => Boolean(position)),
      ...this.enemies.getEnemiesInRoom(room.id).map((enemy) => enemy.position),
      ...this.animals.getAnimalsInRoom(room.id).map((animal) => animal.position),
    ];
    const result = deployAlchemyStation(
      state,
      { inventory: this.inventory },
      {
        room,
        target,
        snakeTiles: localSnakeTiles,
        occupiedTiles,
      },
    );
    this.setFlag(ALCHEMY_STATE_FLAG, state);
    return result;
  }

  packAlchemyStation(stationId: string): PackStationResult {
    const state = this.getAlchemyState();
    const result = packAlchemyStation(state, { inventory: this.inventory }, stationId);
    this.setFlag(ALCHEMY_STATE_FLAG, state);
    return result;
  }

  useAlchemyPotion(potionItemId: string): PotionUseResult {
    const state = this.getAlchemyState();
    const result = useAlchemyPotion(state, { inventory: this.inventory }, potionItemId, (effect) =>
      this.applyAlchemyStatusEffect(effect),
    );
    this.setFlag(ALCHEMY_STATE_FLAG, state);
    if (result.ok) {
      this.setFlag('potionsUsed', Number(this.getFlag<number>('potionsUsed') ?? 0) + 1);
    }
    return result;
  }

  tickAlchemyStatusEffects(ticks = 1): void {
    const state = this.getAlchemyState();
    for (let index = 0; index < Math.max(0, Math.floor(ticks)); index += 1) {
      tickAlchemyEffects(state);
    }
    this.setFlag(ALCHEMY_STATE_FLAG, state);
    this.syncAlchemyStatusFlags(state.activeEffects);
  }

  private applyAlchemyStatusEffect(effect: ActiveStatusEffect): boolean {
    switch (effect.id) {
      case 'growth':
        this.snake.grow(Math.max(1, Math.floor(effect.magnitude ?? 1)));
        break;
      case 'phase':
        this.setGhostSource('alchemy', true);
        this.syncGhostVisualFlag();
        break;
      case 'shield':
      case 'speed':
      case 'magnet':
      case 'size-shrink':
        break;
      default:
        return false;
    }
    this.syncAlchemyStatusFlags([effect]);
    return true;
  }

  private syncAlchemyStatusFlags(effects: readonly ActiveStatusEffect[]): void {
    const byId = new Map(effects.map((effect) => [effect.id, effect]));
    this.setFlag('status.alchemyEffectsDirty', true);
    const phase = byId.get('phase');
    if (phase) {
      this.setFlag('traversal.phaseTicks', phase.remainingTicks);
      this.setGhostSource('alchemy', true);
    } else if (this.getFlag<Record<string, boolean>>('maneuvers.ghostSources')?.alchemy) {
      this.setGhostSource('alchemy', false);
    }
    const shield = byId.get('shield');
    if (shield) {
      this.setFlag('fortitude.invulnerabilityTicks', shield.remainingTicks);
    }
    const speed = byId.get('speed');
    this.setFlag(
      'status.alchemySpeedBoost',
      speed ? { remainingTicks: speed.remainingTicks, magnitude: speed.magnitude } : undefined,
    );
    this.setFlag('status.alchemyGrowthActive', byId.has('growth') ? true : undefined);
    this.setFlag('status.alchemyMagnetActive', byId.get('magnet'));
    this.setFlag('status.alchemySizeShrinkActive', byId.get('size-shrink'));
    this.syncGhostVisualFlag();
  }

  private isArchipelagoModeActive(): boolean {
    return this.getFlag<boolean>('archipelago.modeActive') === true;
  }

  private queueArchipelagoLocalRewardCheck(check: ArchipelagoLocalRewardCheck): void {
    const current =
      this.getFlag<ArchipelagoLocalRewardCheck[]>('archipelago.localRewardChecks') ?? [];
    this.setFlag('archipelago.localRewardChecks', [...current, check]);
  }

  drainArchipelagoLocalRewardChecks(): ArchipelagoLocalRewardCheck[] {
    const current =
      this.getFlag<ArchipelagoLocalRewardCheck[]>('archipelago.localRewardChecks') ?? [];
    this.setFlag('archipelago.localRewardChecks', undefined);
    return current;
  }

  addItem(itemId: string, count = 1): void {
    if (!getItem(itemId)) {
      return;
    }
    if (this.isArchipelagoModeActive() && AP_ITEM_LOCATION_KEY_BY_ITEM_ID[itemId]) {
      this.queueArchipelagoLocalRewardCheck({ kind: 'item', id: itemId });
      this.setFlag('ui.itemReward', { itemId, count: 0 });
      return;
    }
    this.inventory.addItem(itemId, count);
    this.setFlag('ui.itemReward', { itemId, count });
  }

  grantInventoryItem(itemId: string, count = 1): void {
    if (!getItem(itemId)) {
      return;
    }
    this.inventory.addItem(itemId, count);
    this.setFlag('ui.itemReward', { itemId, count });
  }

  spawnArchipelagoTrap(trapId: string): boolean {
    if (trapId === 'freak-dennis') {
      this.bosses.spawnBoss(
        this.snake.currentRoomId,
        'freak-dennis',
        this.world.getRoom(this.snake.currentRoomId),
      );
      return true;
    }
    if (trapId === 'freaker-dennis') {
      this.bosses.spawnBoss(
        this.snake.currentRoomId,
        'freaker-dennis',
        this.world.getRoom(this.snake.currentRoomId),
      );
      return true;
    }
    if (trapId === 'jason-statham') {
      this.bosses.spawnJasonStatham(this.snake.currentRoomId);
      return true;
    }
    return false;
  }

  /** The local scene owns this action until the hosted computer protocol exists. */
  placeHomeComputer(): { ok: boolean; message: string } {
    if (this.runtimeMode === 'client-replica' || !this.isLocalPlayerInWorld()) {
      return { ok: false, message: 'Cannot deploy a computer here.' };
    }
    if (this.getPlayerHealth().current <= 0 || this.snake.currentRoomId !== HOUSE_ROOM_ID) {
      return { ok: false, message: 'Bring your computer home before placing it.' };
    }
    if (this.getFlag<HomeComputerRecord>(HOME_COMPUTER_FLAG)) {
      return { ok: false, message: 'You already have a computer at home.' };
    }
    const head = this.snake.bodySegments[0];
    if (!head || this.inventory.getItemCount(PERSONAL_COMPUTER_ITEM_ID) < 1) {
      return { ok: false, message: 'No computer in your inventory.' };
    }
    const local = this.worldToLocal(HOUSE_ROOM_ID, head);
    const direction = this.getDirection();
    const target = { x: local.x + direction.x, y: local.y + direction.y };
    const room = this.getCurrentRoom();
    if (
      Math.abs(direction.x) + Math.abs(direction.y) !== 1 ||
      !isHomeComputerSurface(room.layout[target.y]?.[target.x]) ||
      this.construction.getStructureAt(room.id, target.x, target.y) ||
      this.farming.get(room.id, target.x, target.y) ||
      this.snake.bodySegments.some((segment) => {
        const position = this.worldToLocal(room.id, segment);
        return position.x === target.x && position.y === target.y;
      })
    ) {
      return { ok: false, message: 'Face an empty wooden floor tile or kitchen counter.' };
    }
    const location = homeComputerLocation(room.id, target.x, target.y);
    const runtime = this.createComputerRuntime(location, () => {});
    if (!this.inventory.removeItem(PERSONAL_COMPUTER_ITEM_ID)) {
      return { ok: false, message: 'No computer in your inventory.' };
    }
    this.setFlag(HOME_COMPUTER_FLAG, { location, state: runtime.serialize() });
    return { ok: true, message: 'Computer installed. Interact nearby to boot SnekOS.' };
  }

  getComputerInRoom(roomId: string): ComputerLocation | undefined {
    const room = this.world.getRoom(roomId);
    if (roomId === HOUSE_ROOM_ID) {
      return this.getFlag<HomeComputerRecord>(HOME_COMPUTER_FLAG)?.location;
    }
    return townComputerLocation(room, room.layer?.templateId);
  }

  getNearbyComputer(): ComputerLocation | undefined {
    if (!this.isLocalPlayerInWorld() || this.getPlayerHealth().current <= 0) return undefined;
    const roomId = this.snake.currentRoomId;
    const head = this.snake.bodySegments[0];
    if (!head) return undefined;
    const computer = this.getComputerInRoom(roomId);
    return computer && computerIsWithinReach(computer, roomId, this.worldToLocal(roomId, head))
      ? computer
      : undefined;
  }

  openNearbyComputer(notify: (message: string) => void): ComputerRuntime | undefined {
    if (this.runtimeMode === 'client-replica') return undefined;
    const location = this.getNearbyComputer();
    return location ? this.createComputerRuntime(location, notify) : undefined;
  }

  private createComputerRuntime(
    location: ComputerLocation,
    notify: (message: string) => void,
  ): ComputerRuntime {
    const isHome = location.template === 'home';
    const saved = isHome ? this.getFlag<HomeComputerRecord>(HOME_COMPUTER_FLAG)?.state : undefined;
    return new ComputerRuntime(
      location.hostname,
      location.template,
      {
        readStatus: () => {
          const health = this.getPlayerHealth();
          return [
            `Room: ${this.snake.currentRoomId}`,
            `Score: ${this.getScore()}`,
            `Health: ${health.current}/${health.max}`,
            `Length: ${this.snake.bodySegments.length}`,
          ].join('\n');
        },
        readSystemConfig: () =>
          [
            `grid.cols=${this.config.grid.cols}`,
            `grid.rows=${this.config.grid.rows}`,
            `world.room=${this.snake.currentRoomId}`,
            `world.biome=${this.getCurrentRoom().biomeId}`,
            `minimap.unlocked=${Boolean(this.getFlag('ui.minimap.unlocked'))}`,
            `minimap.enabled=${Boolean(this.getFlag('ui.minimap.unlocked') && this.getFlag('ui.minimap.enabled'))}`,
          ].join('\n'),
        readGameData: (topic) => {
          if (topic === 'inventory') {
            return (
              this.inventory
                .getAllItems()
                .map(([id, count]) => `${getItem(id)?.name ?? id}: ${count}`)
                .join('\n') || 'Inventory empty'
            );
          }
          return (
            this.getAcceptedQuests()
              .filter((quest) => !this.getCompletedQuestIds().includes(quest.id))
              .map((quest) => `${quest.label} [${quest.id}]`)
              .join('\n') || 'No accepted quests'
          );
        },
        setMinimapEnabled: (enabled) => {
          if (!isHome) throw new Error('Permission denied');
          if (!this.getFlag('ui.minimap.unlocked')) throw new Error('Minimap is locked');
          this.setFlag('ui.minimap.enabled', enabled);
        },
        notify,
      },
      saved,
    );
  }

  persistNearbyComputer(runtime: ComputerRuntime): boolean {
    if (this.runtimeMode === 'client-replica' || runtime.template !== 'home') return false;
    const record = this.getFlag<HomeComputerRecord>(HOME_COMPUTER_FLAG);
    if (!record || this.getNearbyComputer()?.id !== record.location.id) return false;
    this.setFlag(HOME_COMPUTER_FLAG, { location: record.location, state: runtime.serialize() });
    return true;
  }

  /** Enabled home hooks remain active even with the terminal closed. */
  dispatchHomeComputerEvent(
    event: ComputerEvent,
    value: string,
    notify: (message: string) => void,
  ): string[] {
    if (this.runtimeMode === 'client-replica') return [];
    const record = this.getFlag<HomeComputerRecord>(HOME_COMPUTER_FLAG);
    if (!record?.state.enabledMods.length) return [];
    return this.createComputerRuntime(record.location, notify).dispatch(event, value);
  }

  useInventoryItem(itemId: string): {
    ok: boolean;
    message: string;
    color?: string;
    consume?: boolean;
    roomsChanged?: string[];
  } {
    const item = getItem(itemId);
    if (!item || this.inventory.getItemCount(itemId) <= 0) {
      return { ok: false, message: 'That item is not in your pack.', color: '#ff6b6b' };
    }

    if (
      itemId === 'farm-hoe' ||
      itemId === 'watering-can' ||
      itemId === 'garden-watering-can' ||
      itemId === 'farm-compost' ||
      itemId === 'garden-fertilizer' ||
      itemId === 'farm-magic-bed' ||
      CROPS.some((crop) => crop.seedItemId === itemId)
    ) {
      if (!this.isLocalPlayerInWorld() || this.getPlayerHealth().current <= 0)
        return { ok: false, message: 'Cannot work the land while absent or dead.' };
      this.cancelStructurePlacement();
      this.setFlag('farm.selectedTool', itemId);
      return {
        ok: true,
        message: `${item.name} selected. Move deliberately, Interact to use it, Escape to put away. J opens the seed picker.`,
        color: '#9cff9c',
        consume: false,
      };
    }
    if (itemId === 'farm-water-refill') {
      if (
        !this.inventory.getItemCount('watering-can') &&
        !this.inventory.getItemCount('garden-watering-can')
      )
        return { ok: false, message: 'Requires a watering can.' };
      const charges = Number(this.getFlag<number>('farm.canCharges') ?? 8);
      if (charges >= 8) return { ok: false, message: 'The watering can is already full.' };
      this.inventory.removeItem(itemId);
      this.setFlag('farm.canCharges', 8);
      return { ok: true, message: 'Watering can refilled: 8/8.', color: '#9cff9c', consume: true };
    }

    if (itemId === PERSONAL_COMPUTER_ITEM_ID) {
      return { ok: false, message: 'Deploy computers from a local single-player session.' };
    }

    if (itemId === 'bomb') {
      return this.placeBombAtHead();
    }
    if (itemId.startsWith('recipe-scroll-')) {
      const result = this.learnAlchemyRecipeFromScroll(itemId);
      if (result.ok) {
        return {
          ok: true,
          message: `Learned ${result.recipeId} alchemy.`,
          color: '#9cff9c',
          consume: true,
        };
      }
      return {
        ok: false,
        message:
          result.reason === 'already-known'
            ? 'You already know that recipe.'
            : 'That scroll refuses to make sense.',
        color: '#ffd166',
      };
    }

    if (itemId.startsWith('spell-tome-')) {
      const result = this.learnSpellFromTome(itemId);
      if (result.ok) {
        return {
          ok: true,
          message: `${result.spell.label} learned.`,
          color: '#ffbdfd',
          consume: true,
        };
      }
      return {
        ok: false,
        message:
          result.reason === 'already-known'
            ? `You already know ${result.spell?.label ?? 'that spell'}.`
            : 'That tome refuses to open.',
        color: '#ffd166',
      };
    }

    if (itemId === 'mana-potion') {
      this.queueManaRestore(MANA_POTION_RESTORE);
      this.inventory.removeItem(itemId, 1);
      this.setFlag('ui.itemUsed', {
        itemId,
        itemName: item.name,
        manaRestore: MANA_POTION_RESTORE,
      });
      this.emitWorldEvent({
        type: 'item-used',
        roomId: this.snake.currentRoomId,
        severity: 8,
        loudness: 2,
        tags: ['item', 'consumable', itemId, 'mana'],
        summary: `The snake drank a ${item.name}.`,
        createdAtRoomNumber: this.getRoomsVisitedCount(),
        data: { itemId, itemName: item.name },
      });
      return {
        ok: true,
        message: `Used ${item.name}. +${MANA_POTION_RESTORE} mana when the astral river allows.`,
        color: '#9cff9c',
        consume: true,
      };
    }

    if (itemId === 'mana-crystal') {
      const crystal = this.consumeManaCrystal();
      if (!crystal.ok) {
        return { ok: false, message: crystal.message, color: '#ff6b6b' };
      }
      this.inventory.removeItem(itemId, 1);
      this.setFlag('ui.itemUsed', { itemId, itemName: item.name, manaCrystal: true });
      this.emitWorldEvent({
        type: 'item-used',
        roomId: this.snake.currentRoomId,
        severity: 8,
        loudness: 2,
        tags: ['item', 'consumable', itemId, 'mana'],
        summary: `The snake consumed a ${item.name}.`,
        createdAtRoomNumber: this.getRoomsVisitedCount(),
        data: { itemId, itemName: item.name },
      });
      return { ok: true, message: crystal.message, color: '#9cff9c', consume: true };
    }

    if (itemId === ALCHEMY_STATION_ITEM_ID) {
      this.setFlag('alchemy.placementArmed', true);
      return {
        ok: true,
        message:
          'Station ready. Close inventory, then Interact to select an adjacent placement tile.',
        color: '#9cff9c',
        consume: false,
      };
    }

    const alchemyPotion = this.useAlchemyPotion(itemId);
    if (alchemyPotion.ok) {
      return {
        ok: true,
        message: `Used ${item.name}.`,
        color: '#9cff9c',
        consume: true,
      };
    }
    if (alchemyPotion.reason === 'application-failed') {
      return { ok: false, message: `${item.name} fizzled.`, color: '#ff6b6b' };
    }

    const effects: Record<
      string,
      { hunger?: number; heal?: number; temperatureRelief?: number; disorientTicks?: number }
    > = {
      'raw-meat': { hunger: 35 },
      'fish-meat': { hunger: 30 },
      'cooked-meat': { hunger: 70, heal: 1 },
      'cooked-fish': { hunger: 65, temperatureRelief: 1200 },
      honey: { heal: 1, temperatureRelief: 1800 },
      ramen: { hunger: 999, heal: 1, temperatureRelief: 3500 },
      senbei: { hunger: 30 },
      egg: { hunger: 25 },
      'chicken-fried': { hunger: 55 },
      'healing-potion': { heal: 2 },
      beer: { disorientTicks: 100 },
      wine: { disorientTicks: 140 },
    };

    if (itemId === 'life-tonic' || itemId === 'ofuda') {
      const charges = Math.max(0, Number(this.getFlag<number>('equipment.phoenixCharges') ?? 0));
      this.setFlag('equipment.phoenixCharges', charges + 1);
      this.setFlag('ui.livesRevealed', true);
      this.inventory.removeItem(itemId, 1);
      this.setFlag('ui.itemUsed', { itemId, itemName: item.name, lifeCharge: true });
      this.emitWorldEvent({
        type: 'item-used',
        roomId: this.snake.currentRoomId,
        severity: 10,
        loudness: 3,
        tags: ['item', 'charm', itemId],
        summary: `The snake used ${item.name}.`,
        createdAtRoomNumber: this.getRoomsVisitedCount(),
        data: { itemId, itemName: item.name, lifeCharge: true },
      });
      return {
        ok: true,
        message: `Used ${item.name}. Extra life charge added.`,
        color: '#9cff9c',
        consume: true,
      };
    }

    if (itemId === 'orange-juice') {
      this.setFlag('status.orangeJuiceSpeedBoostTicks', 60);
      const currentInvuln = Number(this.getFlag<number>('fortitude.invulnerabilityTicks') ?? 0);
      this.setFlag('fortitude.invulnerabilityTicks', Math.max(currentInvuln, 50));
      this.setFlag('status.orangeJuiceScoreMult', 2);
      this.restoreHunger(80);
      this.inventory.removeItem(itemId, 1);
      this.emitWorldEvent({
        type: 'item-used',
        roomId: this.snake.currentRoomId,
        severity: 14,
        loudness: 5,
        tags: ['item', 'consumable', itemId, 'orange-juice', 'powerup'],
        summary: `The snake drank Orange Juice and glowed with citrus power.`,
        createdAtRoomNumber: this.getRoomsVisitedCount(),
        data: { itemId, itemName: item.name },
      });
      return {
        ok: true,
        message: 'Orange Juice! Speed, shield, and doubled fortune!',
        color: '#ffb347',
        consume: true,
      };
    }

    // === BIOME LOCATOR ===
    if (isLocatorItemId(itemId)) {
      const locatorBiomeId = getLocatorBiomeId(itemId);
      if (!locatorBiomeId) {
        return { ok: false, message: 'That locator is broken.', color: '#ff6b6b' };
      }
      this.setFlag('ui.locatorSearching', { itemId, itemName: item.name });
      const originRoomId = this.snake.currentRoomId;
      // Use SeededBiomeMap for fast, generation-free biome lookups.
      // Falls back to static lookup if no world identity is available.
      const resolveBiome = this.world
        ? createSeededBiomeResolver(this.world.getWorldGenerationIdentity())
        : (rid: string) => getBiomeForRoom(rid);
      const lookup = lookupNearestBiomes(originRoomId, locatorBiomeId, resolveBiome);
      const parts: string[] = [`${item.name} reads:`];
      if (lookup.sameFloor) {
        parts.push(formatLocatorResult(lookup.sameFloor, 'Same floor'));
      } else {
        parts.push('Same floor: Biome Not Found.');
      }
      if (lookup.anyFloor) {
        parts.push(formatLocatorResult(lookup.anyFloor, 'Any floor'));
      } else {
        parts.push('Any floor: Biome Not Found.');
      }
      this.setFlag('ui.locatorSearching', undefined);
      this.setFlag('ui.itemUsed', { itemId, itemName: item.name, locatorResult: lookup });
      return {
        ok: true,
        message: parts.join('\n'),
        color: '#aec4ff',
        consume: false,
      };
    }

    const restaurantHunger = getRestaurantFoodHunger(itemId);
    const produce = resolveProduce(itemId);
    const meal = FARM_RECIPES.find((recipe) => `food-${recipe.id}` === itemId);
    const effect = meal
      ? { hunger: 90, heal: 1 }
      : produce && !produce.crop.contraband
        ? { hunger: 25 }
        : restaurantHunger === undefined
          ? effects[itemId]
          : { hunger: restaurantHunger };
    if (!effect) {
      return { ok: false, message: `${item.name} cannot be used right now.`, color: '#ffd166' };
    }

    if (effect.hunger) {
      this.restoreHunger(effect.hunger);
    }
    const healed = effect.heal ? this.healPlayer(effect.heal) : 0;
    if (effect.temperatureRelief) {
      this.relieveTemperatureExposure(effect.temperatureRelief);
    }
    if (effect.disorientTicks) {
      const current = Number(this.getFlag<number>('status.disorientedTicks') ?? 0);
      this.setFlag('status.disorientedTicks', Math.max(current, effect.disorientTicks));
      this.setFlag('status.disorientedDriftInterval', itemId === 'wine' ? 4 : 5);
      this.setFlag('ui.statusEffect', {
        id: 'disoriented',
        message: 'Disoriented: your head stumbles side to side.',
        color: '#d6a2ff',
      });
    }

    this.inventory.removeItem(itemId, 1);
    this.emitWorldEvent({
      type: 'item-used',
      roomId: this.snake.currentRoomId,
      severity: healed > 0 ? 12 : 8,
      loudness: 3,
      tags: [
        'item',
        item.category ?? 'consumable',
        itemId,
        effect.hunger ? 'food' : 'consumable',
        ...(effect.disorientTicks ? ['alcohol', 'disorientation'] : []),
      ],
      summary: `The snake used ${item.name}.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { itemId, itemName: item.name, healed, hunger: effect.hunger ?? 0 },
    });
    const parts = [`Used ${item.name}.`];
    if (healed > 0) {
      parts.push(`Healed ${healed} heart${healed === 1 ? '' : 's'}.`);
    }
    if (effect.disorientTicks) {
      parts.push('You feel disoriented.');
    }
    this.setFlag('ui.itemUsed', { itemId, itemName: item.name, healed });
    return { ok: true, message: parts.join(' '), color: '#9cff9c', consume: true };
  }

  cookRecipe(recipeId: string): {
    ok: boolean;
    message: string;
    color?: string;
    consume?: boolean;
    roomsChanged?: string[];
  } {
    const farmRecipe = FARM_RECIPES.find((recipe) => recipe.id === recipeId);
    if (farmRecipe) {
      if (!this.getCurrentCookingSource())
        return { ok: false, message: 'No cooking source nearby.' };
      const ingredient = this.inventory
        .getAllItems()
        .find(([id, count]) => count > 0 && resolveProduce(id)?.crop.id === farmRecipe.input);
      if (!ingredient)
        return { ok: false, message: `Requires ${farmRecipe.input} produce (any grade).` };
      this.inventory.removeItem(ingredient[0]);
      this.inventory.addItem(`food-${farmRecipe.id}`);
      return { ok: true, message: `Cooked ${farmRecipe.name}.`, consume: true };
    }
    const recipes: Record<
      string,
      { input: string; output: string; label: string; sourceRequired?: boolean }
    > = {
      'cook-meat': {
        input: 'raw-meat',
        output: 'cooked-meat',
        label: 'Cooked Raw Meat into Cooked Meat.',
        sourceRequired: true,
      },
      'cook-fish': {
        input: 'fish-meat',
        output: 'cooked-fish',
        label: 'Grilled Fish Meat into Cooked Fish.',
        sourceRequired: true,
      },
    };
    const recipe = recipes[recipeId];
    if (!recipe) {
      return { ok: false, message: 'Unknown recipe.', color: '#ff6b6b' };
    }
    if (recipe.sourceRequired && !this.getCurrentCookingSource()) {
      return { ok: false, message: 'No cooking source nearby.', color: '#ffd166' };
    }
    if (this.inventory.getItemCount(recipe.input) <= 0) {
      const missing = getItem(recipe.input)?.name ?? recipe.input;
      return { ok: false, message: `Missing ${missing}.`, color: '#ffd166' };
    }
    this.inventory.removeItem(recipe.input, 1);
    this.inventory.addItem(recipe.output, 1);
    this.setFlag('ui.itemUsed', { itemId: recipe.output, itemName: getItem(recipe.output)?.name });
    this.emitWorldEvent({
      type: 'food-cooked',
      roomId: this.snake.currentRoomId,
      severity: 8,
      loudness: 4,
      tags: ['food', 'cooking', recipe.input, recipe.output],
      summary: recipe.label,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { inputItemId: recipe.input, outputItemId: recipe.output, recipeId },
    });
    return { ok: true, message: recipe.label, color: '#9cff9c', consume: true };
  }

  getCurrentCookingSource():
    | 'house-kitchen'
    | 'campfire'
    | 'diner'
    | 'ramen-stand'
    | 'cookpot'
    | null {
    const room = this.getCurrentRoom();
    if (room.id === '0,-1,0') {
      return 'house-kitchen';
    }
    if (room.allNiteDiner) {
      return 'diner';
    }
    if (room.ramenStand) {
      return 'ramen-stand';
    }
    const head = this.snake.bodySegments[0];
    if (!head) {
      return null;
    }
    const [roomX, roomY] = this.snake.currentRoomId.split(',').map(Number);
    const localX = head.x - roomX * this.config.grid.cols;
    const localY = head.y - roomY * this.config.grid.rows;
    const tile = room.layout[localY]?.[localX];
    return tile === 'F' ? 'campfire' : null;
  }

  playTapasMinigame(choiceId: 'bravas' | 'pan-con-tomate' | 'croquetas'): {
    ok: boolean;
    message: string;
    color: string;
    score?: number;
  } {
    const room = this.getCurrentRoom();
    const tapas = room.mosaicCoast?.tapasBar;
    if (!tapas) {
      return { ok: false, message: 'No tapas bar nearby.', color: '#ffd166' };
    }
    const choices = ['bravas', 'pan-con-tomate', 'croquetas'] as const;
    const hash = [...`${tapas.minigameSeed}:${this.getRoomsVisitedCount()}`].reduce(
      (sum, char) => (sum * 31 + char.charCodeAt(0)) >>> 0,
      0,
    );
    const target = choices[hash % choices.length] ?? 'bravas';
    const perfect = choiceId === target;
    const score = perfect ? 75 : 25;
    const coolingMs = perfect ? 3500 : 1500;
    const currentHot = Number(this.getFlag<number>('player.temperatureHotExposureMs') ?? 0);
    this.addScore(score);
    this.setFlag('player.temperatureHotExposureMs', Math.max(0, currentHot - coolingMs));
    this.setFlag('player.temperatureExposureMs', Math.max(0, currentHot - coolingMs));
    this.setFlag('mosaicCoast.lastTapas', {
      roomId: room.id,
      choiceId,
      target,
      perfect,
      score,
    });
    return {
      ok: true,
      message: perfect
        ? 'Perfect tapas rhythm. Heat backs off and pretends it had plans.'
        : 'Respectable tapas. Cooling acquired, dignity mostly intact.',
      color: perfect ? '#9cff9c' : '#ffd166',
      score,
    };
  }

  healPlayer(amount: number): number {
    const { current, max } = this.getPlayerHealth();
    const next = Math.min(max, current + Math.max(0, Math.floor(amount)));
    this.setFlag('player.health', next);
    this.setFlag('ui.healthRevealed', true);
    if (next > current) {
      this.emitHealthDebug('snake.healed', 'healPlayer', current, next, max);
    }
    if (this.isRaccoonMode() && next > current) {
      this.raccoonHungerTimerMs = 0;
      this.addRaccoonBanditForage();
      this.syncRaccoonFlags();
    }
    return next - current;
  }

  private emitHealthDebug(
    type: 'snake.damaged' | 'snake.healed' | 'snake.health_changed',
    source: string,
    previousHealth: number,
    currentHealth: number,
    maxHealth: number,
    extra: Record<string, unknown> = {},
  ): void {
    getDebugBus()?.emit({
      type,
      category: 'snake',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        source,
        previousHealth,
        currentHealth,
        maxHealth,
        healthDelta: currentHealth - previousHealth,
        ...extra,
      },
    });
  }

  private emitPlayerLowHealthEvent(current: number, max: number, source: string): void {
    if (max <= 0 || current <= 0 || current / max > 0.5) {
      return;
    }
    const band = current / max <= 0.25 ? 'critical' : 'low';
    const key = `world.playerHealth.${band}.${this.snake.currentRoomId}.${current}`;
    if (this.getFlag<boolean>(key)) {
      return;
    }
    this.setFlag(key, true);
    this.emitWorldEvent({
      type: 'player-low-health',
      roomId: this.snake.currentRoomId,
      severity: band === 'critical' ? 30 : 18,
      loudness: 10,
      tags: ['player', 'health', band, source],
      summary: `The snake is ${band === 'critical' ? 'critically wounded' : 'hurt'} nearby.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { current, max, source },
    });
  }

  restoreHunger(amount: number): void {
    const current = Number(this.getFlag<number>('timeSinceEat') ?? 0);
    this.setFlag('timeSinceEat', Math.max(0, current - Math.max(0, Math.floor(amount))));
    if (amount >= 999) {
      this.setFlag('timeSinceEat', 0);
    }
  }

  relieveTemperatureExposure(amountMs: number): void {
    const relief = Math.max(0, Math.floor(amountMs));
    const exposure = Number(this.getFlag<number>('player.temperatureExposureMs') ?? 0);
    const damage = Number(this.getFlag<number>('player.temperatureDamageProgressMs') ?? 0);
    const hotExposure = Number(this.getFlag<number>('player.temperatureHotExposureMs') ?? exposure);
    const coldExposure = Number(
      this.getFlag<number>('player.temperatureColdExposureMs') ?? exposure,
    );
    const hotDamage = Number(
      this.getFlag<number>('player.temperatureHotDamageProgressMs') ?? damage,
    );
    const coldDamage = Number(
      this.getFlag<number>('player.temperatureColdDamageProgressMs') ?? damage,
    );
    this.setFlag('player.temperatureExposureMs', Math.max(0, exposure - relief));
    this.setFlag('player.temperatureDamageProgressMs', Math.max(0, damage - relief));
    this.setFlag('player.temperatureHotExposureMs', Math.max(0, hotExposure - relief));
    this.setFlag('player.temperatureColdExposureMs', Math.max(0, coldExposure - relief));
    this.setFlag('player.temperatureHotDamageProgressMs', Math.max(0, hotDamage - relief));
    this.setFlag('player.temperatureColdDamageProgressMs', Math.max(0, coldDamage - relief));
  }

  tryShedTail(): { ok: boolean; message: string; color?: string } {
    if (!this.getFlag<boolean>('skill.tailcraft.shed')) {
      return { ok: false, message: 'Shed requires the Tailcraft Shed skill.', color: '#ffd166' };
    }
    const cooldown = Number(this.getFlag<number>('skill.tailcraft.shedCooldown') ?? 0);
    if (cooldown > 0) {
      return { ok: false, message: 'Shed is cooling down.', color: '#ffd166' };
    }
    const removed = this.snake.bodySegments.slice(-3).map((segment) => ({ ...segment }));
    if (!this.snake.shrinkTail(3)) {
      return { ok: false, message: 'You need more tail to shed safely.', color: '#ff6b6b' };
    }
    this.setFlag('skill.tailcraft.shedCooldown', 20);
    if (this.getFlag<boolean>('growth.rapidRegrowth')) {
      this.setFlag('growth.rapidRegrowthTicks', 24);
    }
    if (this.getFlag<boolean>('growth.ouroboros')) {
      const potential = Number(this.getFlag<number>('growth.ouroborosPotential') ?? 0);
      this.setFlag('growth.ouroborosPotential', Math.min(12, potential + removed.length));
    }
    this.setFlag('ui.shedTail', {
      roomId: this.snake.currentRoomId,
      positions: removed,
      attractsHostiles: Boolean(this.getFlag<boolean>('growth.livingDecoy')),
      expiresAtTick:
        Number(this.getFlag<number>('timeMs') ?? 0) +
        (this.getFlag<boolean>('growth.livingDecoy') ? 12000 : 8000),
    });
    return { ok: true, message: 'Shed tail into a decoy chunk.', color: '#9cff9c' };
  }

  tryConsumeFellowshipRescue(): boolean {
    if (
      !this.getFlag<boolean>('fellowship.rescue') ||
      this.getFlag<boolean>('fellowship.rescueUsed')
    ) {
      return false;
    }
    const companion = this.getAnimalCompanionState()
      .filter((entry) => entry.bond >= 20)
      .sort((a, b) => b.bond - a.bond || a.id.localeCompare(b.id))[0];
    if (!companion) return false;
    this.setFlag('fellowship.rescueUsed', true);
    this.setFlag('ui.fellowshipRescue', {
      companionId: companion.id,
      companionName: companion.name,
      message: `${companion.name} pulled you out of danger.`,
    });
    return true;
  }

  tryConsumeGrowthForDeath(reason?: string | null): boolean {
    if (reason === 'deathlink') return false;
    const tooBig = this.getFlag<{ minimumLength?: number; cost?: number }>('growth.tooBigToFail');
    if (tooBig && this.getSnakeLength() >= (tooBig.minimumLength ?? 12)) {
      const removal = this.removeSafeSnakeLength(tooBig.cost ?? 8);
      if (removal.ok && removal.removed >= (tooBig.cost ?? 8)) {
        this.setFlag('ui.growthDeathPrevention', {
          perk: 'tooBigToFail',
          removed: removal.removed,
        });
        this.setFlag('growth.pendingRevivalLength', this.getSnakeLength());
        return true;
      }
    }
    const ablative = this.getFlag<{ minimumLength?: number }>('combo.ablativeMass');
    if (ablative && this.getSnakeLength() >= (ablative.minimumLength ?? 6)) {
      const removal = this.removeSafeSnakeLength(3);
      if (removal.ok) {
        this.setFlag('ui.growthDeathPrevention', {
          perk: 'ablativeMass',
          removed: removal.removed,
        });
        this.setFlag('growth.pendingRevivalLength', this.getSnakeLength());
        return true;
      }
    }
    return false;
  }

  getNpcBark(role: string, actorId?: string): NpcVoiceLine {
    const room = this.getCurrentRoom();
    const biome = getBiomeDefinition(room.biomeId);
    const health = this.getPlayerHealth();
    const actor = actorId ? this.actors.getActor(actorId) : undefined;
    const recentEvents = ['recent.animalHunted', 'recent.deathReason'].filter(
      (key) => this.getFlag(key) !== undefined,
    );
    if (actor) {
      if (!actorCanSpeakNow(actor)) {
        return {
          id: 'actor-silent:sleeping',
          text: '',
          priority: 0,
          roles: [role],
          tags: ['silent', 'sleeping'],
        };
      }
      const line = selectActorVoiceLine({
        actor,
        biomeId: room.biomeId,
        dangerLevel: biome.dangerLevel,
        playerHealth: health.current,
        playerMaxHealth: health.max,
        snakeLength: this.snake.bodySegments.length,
        flags: this.snake.flags,
        recentEvents,
        civic: this.getActorCivicConversationContext(actor),
        random: this._rng,
      });
      this.setFlag(`actor.voice.last.${actor.id}`, line.id);
      return line;
    }
    return selectNpcVoiceLine({
      role,
      biomeId: room.biomeId,
      dangerLevel: biome.dangerLevel,
      playerHealth: health.current,
      playerMaxHealth: health.max,
      snakeLength: this.snake.bodySegments.length,
      flags: this.snake.flags,
      recentEvents,
      hasItem: (itemId) => this.inventory.getItemCount(itemId) > 0,
      hasSkill: (skillId) => Boolean(this.getFlag(skillId)),
      random: this._rng,
    });
  }

  private canHuntHarmlessAnimals(): boolean {
    return Boolean(
      this.getFlag<boolean>('skill.predator.huntHarmless') ||
      this.getFlag<boolean>('predation.config.scoreFlow'),
    );
  }

  private awardHuntedAnimal(
    huntedAnimal: HuntedAnimalResult | undefined,
    fallbackWorldPosition?: Vector2Like,
  ): void {
    if (!huntedAnimal) {
      this.setFlag('ui.animalHunted', true);
      return;
    }

    this.handlePredationOnHunt(new Set<string>(), fallbackWorldPosition);
    const apexTriggered = Boolean(this.getFlag('predation.apexTriggered'));
    const ambushReady = Boolean(this.getFlag('predator.ambushReady'));
    const firstBlood = ambushReady && Boolean(this.getFlag('predator.firstBlood'));

    const hasPackTacticsCompanion =
      Boolean(this.getFlag('fellowship.packTactics')) &&
      this.getAnimalCompanionState().some((companion) => companion.bond >= 5);
    const dropBonus =
      (this.getFlag<boolean>('skill.predator.dropBonus') ? 0.15 : 0) +
      getCompanionHuntingBonus(this.getAnimalCompanionState()) +
      (hasPackTacticsCompanion ? 0.25 : 0);
    const specialDropModifiers = this.specialStats.getAnimalDropModifiers(this._rng);
    const drops = rollAnimalDrops(huntedAnimal.drops, this._rng, {
      bonusChance: dropBonus + (specialDropModifiers.bonusChance ?? 0),
      doubleRoll: Boolean(specialDropModifiers.doubleRoll) || firstBlood || apexTriggered,
      guaranteedMeat:
        Boolean(specialDropModifiers.guaranteedMeat) ||
        this.getFlag<boolean>('skill.predator.guaranteedMeat') ||
        apexTriggered,
    });
    if (ambushReady) {
      this.setFlag('predator.ambushReady', undefined);
      this.setFlag('predator.ambushSteps', 0);
      if (firstBlood) {
        const state = this.ensurePredationState();
        state.stacks = Math.min(this.predationConfig.maxStacks, state.stacks + 2);
        if (this.getFlag('predator.perfectPredator')) {
          state.frenzyTicks = Math.max(state.frenzyTicks, 6);
          state.scentTicks = Math.max(state.scentTicks, 14);
        }
        this.setFlag('ui.firstBlood', { message: 'FIRST BLOOD — double drops, +2 Hunt.' });
        this.syncPredationFlags();
      }
    }
    for (const drop of drops) {
      if (getItem(drop.itemId)) {
        this.inventory.addItem(drop.itemId, drop.count);
      }
    }

    const [roomX, roomY] = this.snake.currentRoomId.split(',').map(Number);
    const worldPosition = fallbackWorldPosition ?? {
      x: roomX * this.config.grid.cols + huntedAnimal.position.x,
      y: roomY * this.config.grid.rows + huntedAnimal.position.y,
    };
    this.addScore(drops.length > 0 ? 2 : 1);
    this.setFlag('recent.animalHunted', huntedAnimal.animalType);
    const huntedActorId =
      huntedAnimal.actorId ?? actorIdForAnimal(this.snake.currentRoomId, huntedAnimal.animalId);
    this.actors.registry.ensureAnimalActor({
      actorId: huntedActorId,
      animalId: huntedAnimal.animalId,
      animalType: huntedAnimal.animalType,
      animalName: huntedAnimal.animalName,
      roomId: this.snake.currentRoomId,
      currentHearts: 0,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
    });
    this.emitWorldEvent({
      type: 'animal-hunted',
      roomId: this.snake.currentRoomId,
      targetActorIds: [huntedActorId],
      severity: 18,
      loudness: 12,
      tags: ['animal', 'hunting', huntedAnimal.animalType],
      summary: `${huntedAnimal.animalName} was hunted.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: {
        animalId: huntedAnimal.animalId,
        animalType: huntedAnimal.animalType,
        drops,
      },
    });
    this.setFlag('ui.animalHunted', {
      animalName: huntedAnimal.animalName,
      animalType: huntedAnimal.animalType,
      drops,
      x: worldPosition.x,
      y: worldPosition.y,
      roomId: this.snake.currentRoomId,
      message:
        drops.length > 0
          ? `${huntedAnimal.animalName} hunted. Found: ${drops
              .map(
                (drop) =>
                  `${getItem(drop.itemId)?.name ?? drop.itemId}${drop.count > 1 ? ` x${drop.count}` : ''}`,
              )
              .join(', ')}.`
          : `${huntedAnimal.animalName} hunted.`,
    });
  }

  getGiftableItems(): Array<{ itemId: string; name: string; count: number }> {
    return this.inventory
      .getAllItems()
      .map(([itemId, count]) => ({ itemId, count, name: getItem(itemId)?.name ?? itemId }))
      .filter((entry) => entry.count > 0);
  }

  ensureRelationshipCandidate(profile: RelationshipCandidateProfile): void {
    this.relationshipController.ensureCandidate(profile, this.getRoomsVisitedCount());
  }

  getDatingCandidateViews(): DatingCandidateView[] {
    return this.relationshipController.getDatingTabView(this.getRoomsVisitedCount(), (factionId) =>
      factionId ? getFactionName(factionId) : 'Unaffiliated',
    );
  }

  getRelationshipState(profile: RelationshipCandidateProfile): RelationshipState | undefined {
    return this.relationshipController.getState(profile.id);
  }

  getRelationshipActions(
    profile: RelationshipCandidateProfile,
  ): Array<RelationshipChoice | 'gift'> {
    if (this.replicaSnapshot?.clientState)
      return [...(this.replicaSnapshot.clientState.relationshipActions[profile.id] ?? [])];
    this.relationshipController.ensureCandidate(profile, this.getRoomsVisitedCount());
    return this.relationshipController.getAvailableChoices(profile.id);
  }

  isRelationshipHostile(profile: RelationshipCandidateProfile): boolean {
    const state = this.relationshipController.getState(profile.id);
    return state?.stage === 'hostile' || state?.stage === 'murderous';
  }

  isRelationshipNpcCombatHostile(profile: RelationshipCandidateProfile): boolean {
    const roomId = profile.homeRoomId ?? this.snake.currentRoomId;
    return this.enemies
      .getEnemiesInRoom(roomId)
      .some(
        (enemy) =>
          enemy.id === `npc-hostile:${profile.id}` ||
          (profile.actorId !== undefined && enemy.actorId === profile.actorId),
      );
  }

  private ensureRelationshipActorForProfile(
    profile: RelationshipCandidateProfile,
    state?: RelationshipState,
  ): string {
    const relationshipState = state ?? this.relationshipController.getState(profile.id);
    if (relationshipState) {
      return this.ensureRelationshipActorForState(relationshipState, profile);
    }
    const actor = this.actors.registry.ensureRelationshipActor({
      actorId: profile.actorId,
      relationshipId: profile.id,
      displayName: profile.displayName,
      species: profile.species,
      factionId: profile.factionId,
      homeRoomId: profile.homeRoomId,
      portraitId: profile.portraitId,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
    });
    if (relationshipState) {
      this.syncActorFromRelationshipState(actor.id, relationshipState);
    }
    return actor.id;
  }

  private ensureRelationshipActorForState(
    state: RelationshipState,
    profile?: RelationshipCandidateProfile,
  ): string {
    const actor = this.actors.registry.ensureRelationshipActor({
      actorId: state.actorId ?? profile?.actorId,
      relationshipId: state.id,
      displayName: state.displayName,
      species: state.species,
      factionId: state.factionId,
      homeRoomId: state.homeRoomId ?? profile?.homeRoomId,
      portraitId: state.portraitId ?? profile?.portraitId,
      stage: state.stage,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
    });
    this.syncActorFromRelationshipState(actor.id, state);
    return actor.id;
  }

  private syncActorFromRelationshipState(actorId: string, state: RelationshipState): void {
    this.actors.registry.update(actorId, (actor) => ({
      ...actor,
      hostility:
        state.stage === 'hostile' || state.stage === 'murderous'
          ? 'hostile'
          : state.stage === 'estranged' || state.resentment >= 35
            ? 'suspicious'
            : state.stage === 'friendly' ||
                state.stage === 'crush' ||
                state.stage === 'dating' ||
                state.stage === 'lover' ||
                state.stage === 'married'
              ? 'friendly'
              : actor.hostility,
      mood: {
        ...actor.mood,
        affection: Math.max(actor.mood.affection, Math.max(0, state.affection)),
        trust: Math.max(actor.mood.trust, state.trust),
        anger: Math.max(actor.mood.anger, state.resentment),
        fear: Math.max(actor.mood.fear, state.fear),
        curiosity: Math.max(actor.mood.curiosity, Math.max(0, state.fascination)),
      },
      opinions: {
        ...actor.opinions,
        player: {
          targetId: 'player',
          trust: state.trust,
          fear: state.fear,
          respect: Math.max(-100, Math.min(100, state.trust - state.resentment)),
          affection: state.affection,
          resentment: state.resentment,
          attraction: state.romanceOptIn ? state.affection : Math.floor(state.affection / 2),
          debt: actor.opinions.player?.debt ?? 0,
        },
      },
    }));
  }

  private emitRelationshipChangedDebug(
    source: string,
    previous: RelationshipState,
    next?: RelationshipState,
    extra: Record<string, unknown> = {},
  ): void {
    if (!next) return;
    getDebugBus()?.emit({
      type: 'relationship.changed',
      category: 'npc',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        source,
        relationshipId: previous.id,
        displayName: next.displayName,
        previousStage: previous.stage,
        newStage: next.stage,
        deltas: {
          affection: next.affection - previous.affection,
          trust: next.trust - previous.trust,
          jealousy: next.jealousy - previous.jealousy,
          resentment: next.resentment - previous.resentment,
          fear: next.fear - previous.fear,
          fascination: next.fascination - previous.fascination,
        },
        previous: {
          stage: previous.stage,
          affection: previous.affection,
          trust: previous.trust,
          jealousy: previous.jealousy,
          resentment: previous.resentment,
          fear: previous.fear,
          fascination: previous.fascination,
        },
        current: {
          stage: next.stage,
          affection: next.affection,
          trust: next.trust,
          jealousy: next.jealousy,
          resentment: next.resentment,
          fear: next.fear,
          fascination: next.fascination,
        },
        ...extra,
      },
    });
  }

  getRelationshipTalk(profile: RelationshipCandidateProfile): RelationshipTalkResult {
    const state = this.relationshipController.ensureCandidate(profile, this.getRoomsVisitedCount());
    const result = this.relationshipController.getTalkLine(
      state.id,
      this.getRoomsVisitedCount(),
      this._rng,
    ) ?? {
      title: profile.displayName,
      line: 'The silence is so pointed it may qualify as dialogue.',
      color: '#9ad1ff',
      state,
    };
    this.emitWorldEvent({
      type: 'actor-talked',
      roomId: this.snake.currentRoomId,
      targetActorIds: [this.ensureRelationshipActorForProfile(profile, state)],
      severity: 5,
      loudness: 2,
      tags: ['relationship', 'talk', state.stage],
      summary: `You talked with ${state.displayName}.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { relationshipId: state.id, stage: state.stage },
    });
    return result;
  }

  applyRelationshipChoice(
    profile: RelationshipCandidateProfile,
    choice: RelationshipChoice,
  ): RelationshipEventResult {
    const state = this.relationshipController.ensureCandidate(profile, this.getRoomsVisitedCount());
    const result = this.relationshipController.applyChoice(
      state.id,
      choice,
      this.getRoomsVisitedCount(),
    );
    this.applyRelationshipReward(result.reward);
    if (result.questId === 'deep-lying-bouquet') {
      this.startDeepLyingBouquetQuest(state.id);
    }
    if (result.becameHostile && profile.homeRoomId) {
      this.spawnRelationshipHostile(
        profile.homeRoomId,
        state.id,
        state.displayName,
        this.getRelationshipNpcPosition(profile),
      );
    }
    if (choice === 'family' && result.ok && result.state?.children.length) {
      this.activateFamilyBabyFollower(result.state);
    }
    this.emitRelationshipChangedDebug('choice', state, result.state, {
      choice,
      ok: result.ok,
      becameHostile: result.becameHostile,
      visibleTitle: result.title,
      visibleMessage: result.message,
    });
    this.emitWorldEvent({
      type: 'relationship-choice',
      roomId: this.snake.currentRoomId,
      targetActorIds: [this.ensureRelationshipActorForProfile(profile, result.state ?? state)],
      severity: result.becameHostile ? 45 : choice === 'propose' ? 30 : 12,
      loudness: choice === 'fight' ? 50 : 8,
      tags: ['relationship', choice, result.state?.stage ?? state.stage],
      summary: `${profile.displayName} reacted to ${choice}.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { relationshipId: state.id, choice, ok: result.ok },
    });
    return result;
  }

  private activateFamilyBabyFollower(state: RelationshipState): void {
    const child = state.children[state.children.length - 1];
    const head = this.snake.bodySegments[0];
    if (!child || !head) {
      return;
    }
    const roomId = this.snake.currentRoomId;
    const localHead = this.worldToLocal(roomId, head);
    const follower: FollowerInstance = {
      id: `follower-family-baby-${child.id}`,
      kind: 'family-baby',
      name: child.name,
      roomId,
      position: this.findFollowerStandPosition(roomId, localHead),
      direction: { x: 0, y: 1 },
      mode: 'follow',
      attackCooldown: 0,
    };
    this.setFollowerState([
      ...this.getFollowerState().filter((f) => f.kind === 'rat-familiar'),
      follower,
    ]);
    this.setFlag('achievement.companionAcquired', { companionKind: follower.kind });
    this.setFlag('ui.followerAction', {
      message: `${child.name} takes the companion slot. Q toggles follow/guard.`,
      color: '#ffbdfd',
      count: 1,
    });
  }

  applyRelationshipArrangement(
    profile: RelationshipCandidateProfile,
    arrangement: 'monogamy' | 'open-honesty' | 'transactional' | 'reassure',
  ): RelationshipEventResult {
    const state = this.relationshipController.ensureCandidate(profile, this.getRoomsVisitedCount());
    const result = this.relationshipController.applyArrangementChoice(
      state.id,
      arrangement,
      this.getRoomsVisitedCount(),
    );
    this.emitRelationshipChangedDebug('arrangement', state, result.state, {
      arrangement,
      ok: result.ok,
      becameHostile: result.becameHostile,
      visibleTitle: result.title,
      visibleMessage: result.message,
    });
    this.emitWorldEvent({
      type: 'relationship-choice',
      roomId: this.snake.currentRoomId,
      targetActorIds: [this.ensureRelationshipActorForProfile(profile, result.state ?? state)],
      severity: result.becameHostile ? 45 : 16,
      loudness: 8,
      tags: ['relationship', 'arrangement', arrangement, result.state?.stage ?? state.stage],
      summary: `${profile.displayName} discussed ${arrangement.replace('-', ' ')}.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { relationshipId: state.id, arrangement, ok: result.ok },
    });
    return result;
  }

  canCompleteWeddingWithProfile(profile: RelationshipCandidateProfile): boolean {
    return this.getStagedQuestInstances().some(
      (instance) =>
        instance.questId === 'deep-lying-bouquet' &&
        instance.relationshipId === profile.id &&
        instance.stage === 'return-to-giver' &&
        instance.carriedItemId === 'deep-lying-bouquet',
    );
  }

  completeWeddingWithProfile(profile: RelationshipCandidateProfile): RelationshipEventResult {
    const instance = this.getStagedQuestInstances().find(
      (candidate) =>
        candidate.questId === 'deep-lying-bouquet' &&
        candidate.relationshipId === profile.id &&
        candidate.stage === 'return-to-giver' &&
        candidate.carriedItemId === 'deep-lying-bouquet',
    );
    if (!instance) {
      return {
        ok: false,
        title: profile.displayName,
        message: 'The wedding still needs the Deep-Lying Bouquet.',
        color: '#ff6b6b',
        state: this.relationshipController.ensureCandidate(profile, this.getRoomsVisitedCount()),
      };
    }

    this.updateStagedQuestInstance(instance.questId, (current) =>
      current === instance
        ? {
            ...current,
            stage: 'completed',
            carriedItemId: undefined,
          }
        : current,
    );
    this.questController.completeQuestById(instance.questId, this);
    this.setFlag('quest.staged.completedNow', { questId: instance.questId });
    const previousMarriageState = this.relationshipController.ensureCandidate(
      profile,
      this.getRoomsVisitedCount(),
    );
    const result = this.relationshipController.completeMarriage(
      profile.id,
      this.getRoomsVisitedCount(),
    );
    this.applyRelationshipReward(result.reward);
    const actorState =
      result.state ??
      this.relationshipController.ensureCandidate(profile, this.getRoomsVisitedCount());
    this.emitRelationshipChangedDebug('wedding', previousMarriageState, actorState, {
      questId: instance.questId,
      ok: result.ok,
      visibleTitle: result.title,
      visibleMessage: result.message,
    });
    this.emitWorldEvent({
      type: 'relationship-choice',
      roomId: this.snake.currentRoomId,
      targetActorIds: [this.ensureRelationshipActorForProfile(profile, actorState)],
      severity: 45,
      loudness: 12,
      tags: ['relationship', 'marriage', 'deep-lying-bouquet'],
      summary: `${profile.displayName} married you after the bouquet returned.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { relationshipId: profile.id, questId: instance.questId, ok: result.ok },
    });
    return result;
  }

  applyRelationshipBranchChoice(
    profile: RelationshipCandidateProfile,
    branch: DatingBranchChoice,
    kind: Extract<RelationshipChoice, 'talk' | 'flirt' | 'date'>,
  ): RelationshipEventResult {
    const state = this.relationshipController.ensureCandidate(profile, this.getRoomsVisitedCount());
    const result = this.relationshipController.applyBranchChoice(
      state.id,
      branch,
      this.getRoomsVisitedCount(),
      kind,
    );
    this.applyRelationshipReward(result.reward);
    if (result.becameHostile && profile.homeRoomId) {
      this.spawnRelationshipHostile(
        profile.homeRoomId,
        state.id,
        state.displayName,
        this.getRelationshipNpcPosition(profile),
      );
    }
    this.emitRelationshipChangedDebug('branch-choice', state, result.state, {
      branchId: branch.id,
      branchLabel: branch.label,
      kind,
      ok: result.ok,
      becameHostile: result.becameHostile,
      visibleTitle: result.title,
      visibleMessage: result.message,
    });
    this.emitWorldEvent({
      type: 'relationship-choice',
      roomId: this.snake.currentRoomId,
      targetActorIds: [this.ensureRelationshipActorForProfile(profile, result.state ?? state)],
      severity: result.becameHostile ? 45 : 14,
      loudness: 8,
      tags: ['relationship', kind, 'branch'],
      summary: `${profile.displayName} reacted to ${branch.label}.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { relationshipId: state.id, branchId: branch.id, kind, ok: result.ok },
    });
    return result;
  }

  private completeRelationshipMarriage(relationshipId: string): void {
    const previousState = this.relationshipController.getState(relationshipId);
    const result = this.relationshipController.completeMarriage(
      relationshipId,
      this.getRoomsVisitedCount(),
    );
    this.applyRelationshipReward(result.reward);
    const state = this.relationshipController.getState(relationshipId) ?? result.state;
    if (state) {
      this.emitRelationshipChangedDebug(
        'marriage-completed',
        previousState ?? state,
        result.state ?? state,
        {
          ok: result.ok,
          visibleTitle: result.title,
          visibleMessage: result.message,
        },
      );
      this.emitWorldEvent({
        type: 'relationship-choice',
        roomId: this.snake.currentRoomId,
        targetActorIds: [this.ensureRelationshipActorForState(state)],
        severity: 50,
        loudness: 20,
        tags: ['relationship', 'marriage'],
        summary: `You married ${state.displayName}.`,
        createdAtRoomNumber: this.getRoomsVisitedCount(),
        data: { relationshipId },
      });
    }
    this.setFlag('ui.relationshipEvent', {
      title: result.title,
      message: result.message,
      color: result.color,
    });
  }

  giveRelationshipGift(
    profile: RelationshipCandidateProfile,
    itemId: string,
  ): RelationshipEventResult {
    const item = getItem(itemId);
    if (!item || this.inventory.getItemCount(itemId) <= 0) {
      return {
        ok: false,
        title: profile.displayName,
        message: 'The gift is not in your pack.',
        color: '#ff6b6b',
      };
    }
    const previousState = this.relationshipController.ensureCandidate(
      profile,
      this.getRoomsVisitedCount(),
    );
    this.inventory.removeItem(itemId, 1);
    const result = this.relationshipController.applyGift(
      profile.id,
      itemId,
      item.name,
      this.getGiftTags(itemId),
      this.getRoomsVisitedCount(),
    );
    this.applyRelationshipReward(result.reward);
    if (result.becameHostile && profile.homeRoomId) {
      this.spawnRelationshipHostile(
        profile.homeRoomId,
        profile.id,
        profile.displayName,
        this.getRelationshipNpcPosition(profile),
      );
    }
    this.emitRelationshipChangedDebug('gift', previousState, result.state, {
      itemId,
      itemName: item.name,
      ok: result.ok,
      becameHostile: result.becameHostile,
      visibleTitle: result.title,
      visibleMessage: result.message,
    });
    this.emitWorldEvent({
      type: 'relationship-choice',
      roomId: this.snake.currentRoomId,
      targetActorIds: [this.ensureRelationshipActorForProfile(profile, result.state)],
      severity: result.becameHostile ? 45 : 10,
      loudness: 5,
      tags: ['relationship', 'gift', itemId],
      summary: `You gave ${item.name} to ${profile.displayName}.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { relationshipId: profile.id, itemId, ok: result.ok },
    });
    return result;
  }

  pickpocketRelationshipNpc(profile: RelationshipCandidateProfile): RelationshipEventResult & {
    rewardScore: number;
    itemId?: string;
  } {
    const room = this.getCurrentRoom();
    const town = room.town;
    const initiationStatus = this.getCurrentTownGuildInitiationStatus();
    if (
      !town ||
      (initiationStatus.state !== 'active' &&
        initiationStatus.state !== 'ready' &&
        initiationStatus.state !== 'complete')
    ) {
      return {
        ok: false,
        title: profile.displayName,
        message: 'You need a thieves guild test before picking pockets with any dignity.',
        color: '#ff6b6b',
        rewardScore: 0,
      };
    }
    if (this.isTownRoomHostile(town, room.id)) {
      return {
        ok: false,
        title: profile.displayName,
        message: 'The town is openly hostile. No one is holding still for pocket work.',
        color: '#ff6b6b',
        rewardScore: 0,
      };
    }

    this.relationshipController.ensureCandidate(profile, this.getRoomsVisitedCount());
    const targetActorId = this.ensureRelationshipActorForProfile(profile);
    const caught =
      this._rng() <
      Math.min(
        0.65,
        0.18 + town.wantedLevel * 0.08 - Math.max(0, town.thievesGuild?.karma ?? 0) / 300,
      );
    const rewardScore = caught
      ? Math.max(1, 3 + Math.floor(this._rng() * 5))
      : 8 + Math.floor(this._rng() * 15);
    const itemId =
      !caught && this._rng() < 0.35
        ? this._rng() < 0.5
          ? 'stolen-signet'
          : 'forged-town-permit'
        : undefined;
    this.addScore(rewardScore);
    if (itemId) {
      this.inventory.addItem(itemId, 1);
      this.setFlag('ui.itemReward', { itemId, count: 1 });
    }
    let guildTestLine = '';
    if (!caught && initiationStatus.state === 'active') {
      const nextPickpockets = Math.min(initiationStatus.required, initiationStatus.pickpockets + 1);
      this.setFlag(this.guildInitiationPickpocketsFlagKey(town.id), nextPickpockets);
      guildTestLine =
        nextPickpockets >= initiationStatus.required
          ? ' Guild test complete: return to the grate.'
          : ` Guild test: ${nextPickpockets}/${initiationStatus.required} pockets lifted.`;
    }

    if (caught) {
      const relationship = this.relationshipController.applyChoice(
        profile.id,
        'mean',
        this.getRoomsVisitedCount(),
      );
      const crime = this.applyCurrentTownCrime('theft', true, 2);
      this.emitWorldEvent({
        type: 'pickpocket',
        roomId: room.id,
        targetActorIds: [targetActorId],
        severity: 42,
        loudness: 35,
        tags: ['crime', 'pickpocket', 'caught'],
        summary: `${profile.displayName} caught you picking pockets.`,
        createdAtRoomNumber: this.getRoomsVisitedCount(),
        data: { relationshipId: profile.id, rewardScore, itemId, caught: true },
      });
      if (relationship.becameHostile && profile.homeRoomId) {
        this.spawnRelationshipHostile(
          room.id,
          profile.id,
          profile.displayName,
          this.getRelationshipNpcPosition(profile),
        );
      }
      return {
        ...relationship,
        rewardScore,
        itemId,
        message: `Caught. You still lifted ${rewardScore} score, but ${profile.displayName} noticed. ${crime.message}`,
        color: '#ff6b6b',
      };
    }

    if (this._rng() < 0.25) {
      const relationship = this.relationshipController.applyChoice(
        profile.id,
        'mean',
        this.getRoomsVisitedCount(),
      );
      this.emitWorldEvent({
        type: 'pickpocket',
        roomId: room.id,
        targetActorIds: [targetActorId],
        severity: 22,
        loudness: 12,
        tags: ['crime', 'pickpocket', 'noticed'],
        summary: `${profile.displayName} sensed a pocket go wrong.`,
        createdAtRoomNumber: this.getRoomsVisitedCount(),
        data: { relationshipId: profile.id, rewardScore, itemId, caught: false, noticed: true },
      });
      return {
        ...relationship,
        rewardScore,
        itemId,
        message: `Clean fingers, dirty feeling. You lifted ${rewardScore} score${itemId ? ' and a little contraband' : ''}, but ${profile.displayName} senses something off.${guildTestLine}`,
        color: '#ffd166',
      };
    }

    this.emitWorldEvent({
      type: 'pickpocket',
      roomId: room.id,
      targetActorIds: [targetActorId],
      severity: 14,
      loudness: 2,
      tags: ['crime', 'pickpocket', 'unnoticed'],
      summary: `You picked ${profile.displayName}'s pocket unnoticed.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { relationshipId: profile.id, rewardScore, itemId, caught: false },
    });
    return {
      ok: true,
      title: profile.displayName,
      message: `You lifted ${rewardScore} score${itemId ? ' and a little contraband' : ''}. No one has made the correct accusation yet.${guildTestLine}`,
      color: '#b6ff6a',
      state: this.relationshipController.getState(profile.id),
      rewardScore,
      itemId,
    };
  }

  createDeathRescuerRelationship(rescuer: 'angel' | 'goblin-angel'): RelationshipCandidateProfile {
    return {
      id: `death-rescuer:${rescuer}`,
      displayName: rescuer === 'goblin-angel' ? 'The Goblin Angel' : 'The Angel',
      species: rescuer,
      portraitId: rescuer === 'goblin-angel' ? 'goblin-hostile' : 'sage-3',
      factionId: rescuer === 'goblin-angel' ? 'goblin-camps' : 'hearthbound-remnant',
    };
  }

  romanceDeathRescuer(rescuer: 'angel' | 'goblin-angel'): RelationshipEventResult {
    const profile = this.createDeathRescuerRelationship(rescuer);
    this.relationshipController.ensureCandidate(profile, this.getRoomsVisitedCount());
    const first = this.relationshipController.applyChoice(
      profile.id,
      'flirt',
      this.getRoomsVisitedCount(),
    );
    if (!first.ok) return first;
    return this.relationshipController.applyChoice(
      profile.id,
      'ask-out',
      this.getRoomsVisitedCount(),
    );
  }

  popRelationshipCutscene(relationshipId?: string): RelationshipCutscene | undefined {
    return this.relationshipController.popNextCutscene(relationshipId, this.getRoomsVisitedCount());
  }

  getRelationshipSocialContext() {
    return this.relationshipController.getSocialContext();
  }

  private applyRelationshipReward(reward: RelationshipReward | undefined): void {
    if (!reward) {
      return;
    }
    switch (reward.kind) {
      case 'item':
        this.inventory.addItem(reward.itemId, reward.count);
        this.setFlag('ui.itemReward', {
          itemId: reward.itemId,
          count: reward.count,
          source: 'relationship',
        });
        break;
      case 'card': {
        const cardId = reward.cardId === 'random' ? this.pickRandomCardId() : reward.cardId;
        if (getCardDefinition(cardId as CardId)) {
          this.addCardToCollection(cardId as CardId, 1);
        }
        break;
      }
      case 'perk':
        this.setFlag(`relationships.perk.${reward.perkId}`, true);
        this.setFlag('ui.relationshipReward', { reward });
        break;
      case 'temporaryBuff':
        this.setFlag(`relationships.buff.${reward.buffId}`, {
          durationRooms: reward.durationRooms,
          startedRoom: this.getRoomsVisitedCount(),
        });
        this.setFlag('ui.relationshipReward', { reward });
        break;
      case 'shopDiscount':
        this.setFlag('relationships.shopDiscount', {
          factionId: reward.factionId,
          rooms: reward.rooms,
          startedRoom: this.getRoomsVisitedCount(),
        });
        this.setFlag('ui.relationshipReward', { reward });
        break;
      case 'mapHint':
        this.setFlag('relationships.mapHint', { roomId: reward.roomId });
        this.setFlag('ui.relationshipReward', { reward });
        break;
      case 'rescueChance':
        this.setFlag('relationships.rescueChance', reward.percent);
        this.setFlag('ui.relationshipReward', { reward });
        break;
      case 'cosmetic':
        this.addCosmeticReward('style', reward.cosmeticId);
        this.setFlag('ui.relationshipReward', { reward });
        break;
      case 'score':
        this.addScore(reward.amount);
        this.setFlag('ui.relationshipReward', { reward });
        break;
    }
  }

  addCardToCollection(cardId: CardId, count = 1): void {
    if (this.isArchipelagoModeActive() && AP_CARD_LOCATION_KEY_BY_CARD_ID[cardId]) {
      this.queueArchipelagoLocalRewardCheck({ kind: 'card', id: cardId });
      this.setFlag('ui.cardReward', { cardId, count: 0 });
      return;
    }
    const collection = this.getFlag<CardCollection>('cards.collection') ?? {};
    const next = { ...collection, [cardId]: Math.max(0, Number(collection[cardId] ?? 0)) + count };
    this.setFlag('cards.collection', next);
    this.setFlag('ui.cardReward', { cardId, count });
  }

  grantCard(cardId: string, count = 1): void {
    if (getCardDefinition(cardId as CardId)) {
      const collection = this.getFlag<CardCollection>('cards.collection') ?? {};
      const next = {
        ...collection,
        [cardId]: Math.max(0, Number(collection[cardId as CardId] ?? 0)) + count,
      };
      this.setFlag('cards.collection', next);
      this.setFlag('ui.cardReward', { cardId, count });
    }
  }

  private migrateWorldEffectCardsToItems(): void {
    const collection = this.getFlag<Record<string, number>>('cards.collection');
    if (!collection) {
      return;
    }

    let changed = false;
    const next: Record<string, number> = { ...collection };
    for (const [legacyCardId, itemId] of Object.entries(CARD_TO_ITEM_MIGRATION)) {
      const count = Math.max(0, Math.floor(Number(next[legacyCardId] ?? 0)));
      if (count <= 0) {
        continue;
      }
      this.inventory.addItem(itemId, count);
      delete next[legacyCardId];
      changed = true;
    }

    if (changed) {
      this.setFlag('cards.collection', next);
      this.setFlag('ui.itemReward', { migratedCards: true });
    }
  }

  private pickRandomCardId(): CardId {
    const index = Math.floor(this._rng() * CARD_SHOP_OFFERS.length);
    return CARD_SHOP_OFFERS[Math.max(0, Math.min(CARD_SHOP_OFFERS.length - 1, index))]!;
  }

  addCosmeticReward(type: 'style' | 'hat', id: string): void {
    const pending =
      this.getFlag<Array<{ type: 'style' | 'hat'; id: string }>>('quest.pendingCosmeticRewards') ??
      [];
    this.setFlag('quest.pendingCosmeticRewards', [...pending, { type, id }]);
  }

  getSaveData(): GameSaveData {
    const characterFlags: Record<string, unknown> = {};
    for (const key of [
      'cards.collection',
      'boss.jasonDefeatCount',
      'boss.freakTurkeyDefeatCount',
      'vehicle.active',
      'vehicle.driving',
      'factions.alignment',
      'rumors.save',
      'factions.v2.save',
      'karma.state',
      'wards.contracts',
      'wards.usage',
      'followers.active',
      'relationships.states',
      'relationships.lastEncountered',
      'skills.ranks',
      'skills.ownership',
      'skills.clientState',
      'skills.extraLifeCharges',
      'equipment.wallSenseRadiusBonus',
      'equipment.seismicPulseRadiusBonus',
      'equipment.masonryEnabled',
      'equipment.invulnerabilityBonus',
      'equipment.regenerator',
      'equipment.phoenixCharges',
      'equipment.itemPhoenixCharges',
      'equipment.gunEnabled',
      'equipment.activeTool',
      'equipment.heatResistance',
      HELL_ESCAPE_HEAT_RESISTANCE_FLAG,
      'equipment.coldResistance',
      'equipment.swimmingEnabled',
      'equipment.firstPersonView',
      'equipment.refundEveryRooms',
      'equipment.appleScorePenalty',
      'equipment.hazardMapSense',
      'equipment.radiationTimerScalar',
      'quest.staged.instances',
      'quest.staged.completedNow',
      'quest.staged.failedNow',
      'quest.staged.radiationLastTickMs',
      'quest.activeMarkerId',
      'ui.minimap.unlocked',
      'ui.minimap.enabled',
      'player.health',
      'player.maxHealth',
      'world.rumors',
      'starforged.state',
      'starforged.active',
      'starforged.available',
      'starforged.panelOpen',
      'starforged.power',
      'starforged.superEnergy',
      'starforged.abilityEnergy',
      'starforged.effects',
      'starforged.wallSenseBonus',
      'artifacts.run',
      'caves.save',
      'layers.active',
      'minecraft.save',
      'fishing.caughtFish',
      'fishing.catchJournal',
      'fishing.caughtFish',
      'fishCaught',
      'recipesDiscovered',
      'potionsCrafted',
      'potionsUsed',
      'baseball.stats',
      'achievement.hotSurvivalMs',
      'achievement.coldSurvivalMs',
      'achievement.cowbellTilesWalked',
      'achievement.trainZonesTraveled',
      'animals.companions',
      'growth.digestiveChoice',
      'growth.reserveNutrition',
      'emoticons.owned',
      'emoticons.active',
      'maneuvers.state',
      'fortitude.bloodBank',
      'survival.secondWindUsed',
      'survival.secondWindSteps',
      'fellowship.rescueUsed',
      'faith.islam.fastProgress',
      'faith.islam.iftarReady',
      'modernRun.state',
      'highlightReel.state',
      'expeditionBoard.state',
      'modernSynergy.state',
      ALCHEMY_STATE_FLAG,
    ]) {
      const value = this.getFlag(key);
      if (value !== undefined) {
        characterFlags[key] = value;
      }
    }
    for (const [key, value] of Object.entries(this.snake.flags)) {
      if (
        (key.startsWith('quest.baseline.') ||
          key.startsWith('quest.story.') ||
          key.startsWith('quest.crystal.') ||
          key.startsWith('archaeology:') ||
          key.startsWith('town.runtime.') ||
          key.startsWith('house.') ||
          key.startsWith('farm.') ||
          key.startsWith('town.gateOpened.') ||
          key.startsWith('town.doorClosure.') ||
          key.startsWith('inn.') ||
          key.startsWith('custom.') ||
          key.startsWith('relationships.')) &&
        value !== undefined
      ) {
        characterFlags[key] = value;
      }
    }
    const actorSave = this.actors.toSaveData();
    characterFlags['actors.save'] = actorSave.actors;
    characterFlags['events.save'] = actorSave.events;
    characterFlags['rumors.save'] = this.rumors.save();
    characterFlags['factions.v2.save'] = this.factionEvents.save();
    const data: GameSaveData = {
      version: '1.0.0',
      timestamp: Date.now(),
      characterMode: this.characterMode,
      raccoonWeight: this.raccoonWeight,
      raccoonHunger: this.getPlayerHealth().current,
      raccoonHungerTimer: this.raccoonHungerTimerMs,
      raccoonBanditMeter: this.raccoonBanditMeter,
      raccoonStashedTotal: this.raccoonStashedTotal,
      snakeLength: this.snake.bodySegments.length,
      snakeBody: Array.from(this.snake.bodySegments, (segment) => ({ ...segment })),
      snakeDirection: { ...this.snake.directionVector },
      snakeRoomId: this.snake.currentRoomId,
      playerHealth: this.getPlayerHealth().current,
      playerMaxHealth: this.getPlayerHealth().max,
      score: this.getScore(),
      inventory: Object.fromEntries(this.inventory.getAllItems()),
      equipment: Object.fromEntries(this.inventory.getAllEquipped()),
      flags: characterFlags,
      worldGeneration: this.worldGenerationIdentity,
      roadTraffic: this.world.getRoadTrafficSaveData(),
      atmosphere: this.atmosphere.getState(),
      special: this.specialStats.exportState(),
      levelProgression: this.levelProgression,
      layerInstances: this.world.getLayerInstances(),
      construction: this.construction.save(),
      farming: this.farming.save(),
      questsActive: this.questController.getActive().map((q: Quest) => q.id),
      questsCompleted: this.questController.getCompletedIds(),
      questsAccepted: this.questController.getAcceptedIds(),
      rngState: isStatefulRandomGenerator(this._rng) ? this._rng.getState() : undefined,
    };

    const religionId = this.getFlag<string>('religion.id');
    const religionMods = this.getFlag<Record<string, unknown>>('religion.mods');

    if (religionId || religionMods) {
      data.religionId = religionId;
      data.religionMods = religionMods;
    }

    const classId = this.getFlag<string>('class.id');
    const classMods = this.getFlag<Record<string, unknown>>('class.mods');

    if (classId || classMods) {
      data.classId = classId;
      data.classMods = classMods;
    }

    const backgroundId = this.getFlag<string>('background.id');
    const backgroundMods = this.getFlag<Record<string, unknown>>('background.mods');

    if (backgroundId || backgroundMods) {
      data.backgroundId = backgroundId;
      data.backgroundMods = backgroundMods;
    }

    if (this.snakeScene && typeof this.snakeScene.getSnakeCustomizationState === 'function') {
      data.cosmetics = this.snakeScene.getSnakeCustomizationState() as typeof data.cosmetics;
    }
    if (this.snakeScene && typeof this.snakeScene.getAchievementSaveState === 'function') {
      data.achievements = this.snakeScene.getAchievementSaveState() as typeof data.achievements;
    }
    if (this.snakeScene && typeof this.snakeScene.getArcadeSnakeSaveData === 'function') {
      data.arcadeSnake = this.snakeScene.getArcadeSnakeSaveData() as typeof data.arcadeSnake;
    }
    if (this.snakeScene && typeof this.snakeScene.getActiveVehicleSaveData === 'function') {
      data.activeVehicle = this.snakeScene.getActiveVehicleSaveData() as typeof data.activeVehicle;
    }

    // Fishing data
    const caughtFish = this.getFlag<Record<string, number>>('fishing.caughtFish');
    const catchJournal = this.getFlag<unknown[]>('fishing.catchJournal');
    if (
      (caughtFish && Object.keys(caughtFish).length > 0) ||
      (catchJournal && catchJournal.length > 0)
    ) {
      data.fishing = {
        caughtFish: caughtFish ?? {},
        catchJournal: catchJournal ?? [],
        equippedRod: Object.values(data.equipment).includes('fishing-rod') ? 'fishing-rod' : 'none',
      };
    }

    return data;
  }

  saveGame(): void {
    const startedAt = performance.now();
    getDebugBus()?.emit({
      type: 'save.started',
      category: 'save',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: { saveSlot: 'legacy', saveType: 'manual', version: '3.0.0' },
    });
    try {
      const data = this.getSaveData();
      this.setFlag('timeMs', Date.now());
      const serialized = JSON.stringify(data);
      setSavedGameData(serialized);
      getDebugBus()?.emit({
        type: 'save.completed',
        category: 'save',
        verbosity: 'normal',
        roomId: this.snake.currentRoomId,
        data: {
          saveSlot: 'legacy',
          saveType: 'manual',
          durationMs: performance.now() - startedAt,
          version: data.version,
          saveSizeBytes: measureDebugTextBytes(serialized),
          saveSizeChars: serialized.length,
          success: true,
        },
      });
    } catch (error) {
      console.error('Failed to save game:', error);
      getDebugBus()?.emit({
        type: 'save.failed',
        category: 'save',
        verbosity: 'normal',
        roomId: this.snake.currentRoomId,
        data: {
          saveSlot: 'legacy',
          saveType: 'manual',
          durationMs: performance.now() - startedAt,
          success: false,
          error: serializeErrorLike(error),
        },
      });
    }
  }

  loadGame(
    getReligionChoice?: () => { id: string; mods: Record<string, unknown> } | undefined,
    getClassChoice?: () => { id: string; mods: Record<string, unknown> } | undefined,
    getBackgroundChoice?: () => { id: string; mods: Record<string, unknown> } | undefined,
  ): boolean {
    const startedAt = performance.now();
    getDebugBus()?.emit({
      type: 'load.started',
      category: 'save',
      verbosity: 'normal',
      data: { saveSlot: 'legacy', saveType: 'manual' },
    });
    try {
      const saved = getSavedGameData();
      if (!saved) {
        getDebugBus()?.emit({
          type: 'load.failed',
          category: 'save',
          verbosity: 'normal',
          data: {
            saveSlot: 'legacy',
            saveType: 'manual',
            durationMs: performance.now() - startedAt,
            success: false,
            errorMessage: 'No saved game data found.',
          },
        });
        return false;
      }

      const data = JSON.parse(saved) as GameSaveData;
      const success = this.loadFromData(
        data,
        getReligionChoice,
        getClassChoice,
        getBackgroundChoice,
      );
      getDebugBus()?.emit({
        type: success ? 'load.completed' : 'load.failed',
        category: 'save',
        verbosity: 'normal',
        roomId: this.snake.currentRoomId,
        data: {
          saveSlot: 'legacy',
          saveType: 'manual',
          durationMs: performance.now() - startedAt,
          version: data.version,
          success,
        },
      });
      return success;
    } catch (error) {
      console.error('Failed to load game:', error);
      getDebugBus()?.emit({
        type: 'load.failed',
        category: 'save',
        verbosity: 'normal',
        data: {
          saveSlot: 'legacy',
          saveType: 'manual',
          durationMs: performance.now() - startedAt,
          success: false,
          error: serializeErrorLike(error),
        },
      });
      return false;
    }
  }

  /** A world checkpoint replaces the host/world, while attached guest characters remain live. */
  loadConnectedCheckpoint(data: GameSaveData): boolean {
    const guests = [...this.players.values()].filter((player) => player.id !== this.localPlayerId);
    const contexts = new Map(this.playerContexts);
    const loaded = this.loadFromSaveData(data);
    for (const player of guests) {
      const context = contexts.get(player.id);
      if (!context) continue;
      this.playerContexts.set(player.id, context);
      this.players.set(player.id, player);
      this.world.getRoom(player.snake.currentRoomId);
    }
    return loaded;
  }

  loadFromSaveData(
    data: GameSaveData,
    getReligionChoice?: () => { id: string; mods: Record<string, unknown> } | undefined,
    getClassChoice?: () => { id: string; mods: Record<string, unknown> } | undefined,
    getBackgroundChoice?: () => { id: string; mods: Record<string, unknown> } | undefined,
  ): boolean {
    const startedAt = performance.now();
    getDebugBus()?.emit({
      type: 'load.started',
      category: 'save',
      verbosity: 'normal',
      data: { saveSlot: 'provided-data', saveType: 'slot' },
    });
    const success = this.loadFromData(data, getReligionChoice, getClassChoice, getBackgroundChoice);
    getDebugBus()?.emit({
      type: success ? 'load.completed' : 'load.failed',
      category: 'save',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        saveSlot: 'provided-data',
        saveType: 'slot',
        durationMs: performance.now() - startedAt,
        version: data.version,
        success,
      },
    });
    return success;
  }

  private loadFromData(
    data: GameSaveData,
    getReligionChoice?: () => { id: string; mods: Record<string, unknown> } | undefined,
    getClassChoice?: () => { id: string; mods: Record<string, unknown> } | undefined,
    getBackgroundChoice?: () => { id: string; mods: Record<string, unknown> } | undefined,
  ): boolean {
    try {
      this.reset({ preserveRunSeed: true });
      this.specialStats.restore(data.special);
      this.levelProgression = normalizeLevelProgressionState(data.levelProgression, data.score);
      if (!data.levelProgression) {
        const committed = this.specialStats.getCommittedState();
        const allocatedPoints = Object.values(committed.stats).reduce(
          (total, value) => total + Math.max(0, value - 5),
          0,
        );
        const missingPoints = Math.max(
          0,
          this.levelProgression.level - 1 - allocatedPoints - committed.unspentPoints,
        );
        this.specialStats.grantUnspentPoints(missingPoints);
      }
      this.characterMode = normalizeCharacterMode(
        data.characterMode ?? data.flags?.['character.mode'],
      );
      this.raccoonWeight = Math.max(
        0,
        Math.floor(Number(data.raccoonWeight ?? data.flags?.['raccoon.weight'] ?? 0)),
      );
      this.raccoonHungerTimerMs = Math.max(
        0,
        Number(data.raccoonHungerTimer ?? data.flags?.['raccoon.hungerTimerMs'] ?? 0),
      );
      this.raccoonBanditMeter = Math.max(
        0,
        Number(data.raccoonBanditMeter ?? data.flags?.['raccoon.banditMeter'] ?? 0),
      );
      this.raccoonStashedTotal = Math.max(
        0,
        Number(data.raccoonStashedTotal ?? data.flags?.['raccoon.stashedTotal'] ?? 0),
      );
      if (data.worldGeneration) {
        this.worldGenerationIdentity = data.worldGeneration;
        this._rng = createRng(data.worldGeneration.seed);
        this.restoreRngState(data.rngState);
        this.world = new WorldService(
          this.config.grid,
          this.config.world,
          this._rng,
          this.worldGenerationIdentity,
          this.createPickupChanceProvider(),
        );
        this.apples = this.createAppleService();
        this.enemies = new EnemyManager(this.config.grid, this._rng);
        this.enemies.setRoamingSnakeConfig(this.config.roamingSnakes ?? defaultRoamingSnakeConfig);
        this.animals = new AnimalManager(this.config.grid, this._rng);
        this.atmosphere.reset(data.worldGeneration.seed);
        this.questController = new QuestController(this.registry, {
          initialQuestCount: this.config.quests.initialQuestCount,
          initialQuestIds: this.config.quests.initialQuestIds ?? [],
          maxActiveQuests: this.config.quests.maxActiveQuests,
          questOfferChance: this.config.quests.questOfferChance,
          rng: this._rng,
        });
        logRunSeed(data.worldGeneration.seed, 'load');
      }
      if (data.hosted) this.world.restoreAuthoritativeRooms(data.hosted.rooms);
      this.world.restoreRoadTraffic(data.roadTraffic);
      this.construction.load(data.construction);
      this.farming.load(data.farming, this.config.grid);
      this.atmosphere.hydrate(data.atmosphere);
      if (data.snakeBody?.length && data.snakeDirection && data.snakeRoomId) {
        this.snake.restoreFromSave(
          data.snakeBody,
          data.snakeDirection,
          data.snakeRoomId,
          data.snakeLength ?? data.snakeBody.length,
        );
      }
      this.setScore(data.score);
      if (typeof data.playerHealth === 'number') {
        this.setFlag('player.health', data.playerHealth);
      }
      if (this.isRaccoonMode() && typeof data.raccoonHunger === 'number') {
        this.setFlag('player.health', data.raccoonHunger);
      }
      if (typeof data.playerMaxHealth === 'number') {
        this.setFlag('player.maxHealth', data.playerMaxHealth);
      }
      if (this.isRaccoonMode()) {
        this.snake.keepHeadOnly();
        this.syncRaccoonFlags();
      }

      for (const [key, value] of Object.entries(data.inventory)) {
        this.inventory.addItem(key, value);
      }

      for (const [, itemId] of Object.entries(data.equipment)) {
        const item = getItem(itemId);
        if (item) {
          this.inventory.equip(item);
        }
      }

      for (const [key, value] of Object.entries(data.flags ?? {})) {
        if (value !== undefined) {
          this.setFlag(key, value);
        }
      }
      if (data.fishing?.caughtFish) {
        this.setFlag('fishing.caughtFish', data.fishing.caughtFish);
      }
      if (data.fishing?.catchJournal) {
        this.setFlag('fishing.catchJournal', data.fishing.catchJournal);
      }
      this.world.restoreLayerInstances(data.layerInstances);
      this.maneuvers.restore(data.flags?.['maneuvers.state']);
      this.persistManeuverState();
      this.setFlag('maneuvers.ghostSources', undefined);
      this.setFlag('maneuvers.activeGhostSteps', undefined);
      this.syncGhostVisualFlag();
      this.prepareSavedLayerRoomForLoad();
      const currentRoom = this.world.getRoom(this.snake.currentRoomId);
      this.animals.ensureAnimals(
        this.snake.currentRoomId,
        currentRoom,
        [],
        this.getAtmosphereForRoom(currentRoom),
      );
      const currentHead = this.snake.bodySegments[0];
      if (currentHead) {
        const [roomX, roomY] = this.snake.currentRoomId.split(',').map(Number);
        this.animals.restoreTamedAnimals(this.snake.currentRoomId, this.getAnimalCompanionState(), {
          x: currentHead.x - roomX * this.config.grid.cols,
          y: currentHead.y - roomY * this.config.grid.rows,
        });
      }
      this.setFlag('save.loadedAchievements', data.achievements);
      const caveSave = this.getFlag<CaveSaveState>('caves.save');
      if (caveSave) {
        for (const save of Object.values(caveSave.caveInstances)) {
          this.world.setCaveSave(save);
        }
      }
      this.actors.loadSaveData({
        actors: this.getFlag<ActorSystemSaveData['actors']>('actors.save') ?? {
          version: 1,
          actors: {},
          knownActorIds: [],
          promotedActorIds: [],
          deadActorIds: [],
        },
        events: this.getFlag<ActorSystemSaveData['events']>('events.save') ?? {
          version: 1,
          events: [],
        },
      });
      this.rumors.load(this.getFlag<RumorSaveData>('rumors.save'));
      this.factionEvents.load(this.getFlag<FactionSaveData>('factions.v2.save'));
      this.resolveDueMayoralElections(this.getAtmosphereState());
      this.migrateWorldEffectCardsToItems();
      this.migrateHouseGreenhouse();

      this.questController.restoreQuestIds(
        {
          active: data.questsActive,
          completed: data.questsCompleted,
          accepted: data.questsAccepted,
        },
        this,
      );

      const getReligion = getReligionChoice || (() => null);
      const getClass = getClassChoice || (() => null);
      const getBackground = getBackgroundChoice || (() => null);

      if (data.religionId) {
        this.setFlag('religion.id', data.religionId);
        this.setFlag('religion.mods', data.religionMods ?? getReligion()?.mods);
      }

      if (data.classId) {
        this.setFlag('class.id', data.classId);
        this.setFlag('class.mods', data.classMods ?? getClass()?.mods);
      }

      if (data.backgroundId) {
        this.setFlag('background.id', data.backgroundId);
        this.setFlag('background.mods', data.backgroundMods ?? getBackground()?.mods);
      }

      if (
        data.cosmetics &&
        this.snakeScene &&
        typeof this.snakeScene.setSnakeCosmeticState === 'function'
      ) {
        this.snakeScene.setSnakeCosmeticState(data.cosmetics);
      }
      if (this.snakeScene && typeof this.snakeScene.setArcadeSnakeSaveData === 'function') {
        this.snakeScene.setArcadeSnakeSaveData(data.arcadeSnake);
      }
      if (this.snakeScene && typeof this.snakeScene.setActiveVehicleSaveData === 'function') {
        this.snakeScene.setActiveVehicleSaveData(data.activeVehicle);
      }

      if (this.getRadiationTimer()) {
        this.setFlag('quest.staged.radiationLastTickMs', this.getFlag<number>('timeMs') ?? 0);
      }
      this.applyTownRuntimeToRoom(currentRoom);
      this.stampQuestActorsIntoRoom(currentRoom);
      this.ensureActorsFromRoomContent(currentRoom, true);
      this.actorMaterializationDirtyRooms.add(currentRoom.id);
      this.materializeActorsForRoom(currentRoom);
      this.respawnMissingStagedBossesAfterLoad();
      this.restoreRngState(data.rngState);

      return true;
    } catch (error) {
      console.error('Failed to load game:', error);
      return false;
    }
  }

  private restoreRngState(rngState: number | undefined): void {
    if (typeof rngState === 'number' && isStatefulRandomGenerator(this._rng)) {
      this._rng.setState(rngState);
    }
  }

  hasSaveFile(): boolean {
    try {
      return Boolean(getSavedGameData());
    } catch {
      return false;
    }
  }

  clearSaveFile(): void {
    try {
      clearSavedGameData();
    } catch (error) {
      console.error('Failed to clear save file:', error);
    }
  }

  private getStagedQuestInstances(): StagedQuestInstance[] {
    const value = this.getFlag<StagedQuestInstance[]>('quest.staged.instances');
    return Array.isArray(value) ? value : [];
  }

  private setStagedQuestInstances(instances: StagedQuestInstance[]): void {
    this.setFlag('quest.staged.instances', instances);
  }

  private updateStagedQuestInstance(
    questId: string,
    updater: (instance: StagedQuestInstance) => StagedQuestInstance,
  ): void {
    this.setStagedQuestInstances(
      this.getStagedQuestInstances().map((instance) =>
        instance.questId === questId ? updater(instance) : instance,
      ),
    );
  }

  private startTaxCollectorQuest(giverRoomId: string): void {
    if (
      this.getStagedQuestInstances().some(
        (instance) => instance.questId === 'tax-collector-future-body',
      )
    ) {
      return;
    }
    const usedRooms = new Set<string>([giverRoomId]);
    const offices = Array.from({ length: 3 }, (_, index) => {
      const roomId = this.pickObjectiveRoom(
        giverRoomId,
        5,
        8,
        index,
        (candidate) => !usedRooms.has(candidate),
      );
      usedRooms.add(roomId);
      return {
        id: `office-${index + 1}`,
        roomId,
        paid: false,
      };
    });
    this.setStagedQuestInstances([
      ...this.getStagedQuestInstances(),
      {
        questId: 'tax-collector-future-body',
        giverRoomId,
        stage: 'visit-offices',
        offices,
      },
    ]);
  }

  private startFindMyBabyQuest(giverRoomId: string): void {
    if (this.getStagedQuestInstances().some((instance) => instance.questId === 'find-my-baby')) {
      return;
    }
    const targetRoomId = this.pickObjectiveRoom(
      giverRoomId,
      5,
      8,
      11,
      (candidate) => candidate !== giverRoomId && getBiomeForRoom(candidate).id !== 'sunken-ocean',
    );
    this.setStagedQuestInstances([
      ...this.getStagedQuestInstances(),
      {
        questId: 'find-my-baby',
        giverRoomId,
        stage: 'find-baby',
        targetRoomId,
      },
    ]);
  }

  private startDeepLyingBouquetQuest(relationshipId: string): void {
    if (
      this.getStagedQuestInstances().some((instance) => instance.questId === 'deep-lying-bouquet')
    ) {
      return;
    }
    const giverRoomId = this.snake.currentRoomId;
    const offered = this.questController.offerSpecificQuestById(
      'deep-lying-bouquet',
      this,
      giverRoomId,
    );
    if (offered) {
      this.questController.acceptOffered(this);
    }
    const targetRoomId = this.pickObjectiveRoom(
      giverRoomId,
      7,
      15,
      31,
      (candidate) =>
        candidate !== giverRoomId && getBiomeForRoom(candidate).temperatureHazard === 'cold',
    );
    this.setStagedQuestInstances([
      ...this.getStagedQuestInstances(),
      {
        questId: 'deep-lying-bouquet',
        giverRoomId,
        stage: 'find-bouquet',
        targetRoomId,
        relationshipId,
      },
    ]);
    this.setFlag('ui.questInteraction', {
      message: 'Wedding quest started: find the Deep-Lying Bouquet in the cold depths.',
    });
  }

  private startGoblinLedgerDebtQuest(giverRoomId: string): void {
    if (
      this.getStagedQuestInstances().some((instance) => instance.questId === 'goblin-ledger-debt')
    ) {
      return;
    }
    const targetRoomId = this.pickObjectiveRoom(
      giverRoomId,
      4,
      7,
      19,
      (candidate) => candidate !== giverRoomId && getBiomeForRoom(candidate).id !== 'sunken-ocean',
    );
    this.setStagedQuestInstances([
      ...this.getStagedQuestInstances(),
      {
        questId: 'goblin-ledger-debt',
        giverRoomId,
        stage: 'find-goblin-stamp',
        targetRoomId,
      },
    ]);
  }

  private startFreakYouQuest(giverRoomId: string): void {
    if (this.getStagedQuestInstances().some((instance) => instance.questId === 'freak-you')) {
      return;
    }
    const targetRoomId = this.pickObjectiveRoom(
      giverRoomId,
      1,
      2,
      23,
      (candidate) => candidate !== giverRoomId && getBiomeForRoom(candidate).id !== 'sunken-ocean',
    );
    const portal = this.prepareFreakYouPortalRoom(targetRoomId);
    const bossId = this.bosses.spawnFreakYou(targetRoomId) ?? undefined;
    this.setFlag('ui.questInteraction', {
      message: 'A portal opens nearby. A future version of you unfolds through it.',
    });
    const portalAnchor = this.localToWorld(targetRoomId, portal);
    this.setFlag('ui.freakYouPortal', {
      roomId: targetRoomId,
      x: portalAnchor.x,
      y: portalAnchor.y,
      startedAtMs: this.getFlag<number>('timeMs') ?? 0,
      durationMs: 3500,
    });
    this.setStagedQuestInstances([
      ...this.getStagedQuestInstances(),
      {
        questId: 'freak-you',
        giverRoomId,
        stage: 'survive-freak-you',
        targetRoomId,
        bossId,
      },
    ]);
  }

  private startGreenPurchaseQuest(giverRoomId: string): void {
    if (this.getStagedQuestInstances().some((instance) => instance.questId === 'green-purchase')) {
      return;
    }
    const targetRoomId =
      this.findForestRoomNear(giverRoomId, 10, 12, true) ??
      this.pickObjectiveRoom(
        giverRoomId,
        10,
        12,
        7,
        (roomId) => getBiomeForRoom(roomId).id === 'elderwood-maze',
      );
    this.setStagedQuestInstances([
      ...this.getStagedQuestInstances(),
      {
        questId: 'green-purchase',
        giverRoomId,
        stage: 'find-forest-teleporter',
        targetRoomId,
      },
    ]);
  }

  private startStarforgedHeliopauseQuest(giverRoomId: string): { message?: string } {
    if (
      this.getStagedQuestInstances().some(
        (instance) =>
          instance.questId === 'starforged-heliopause' &&
          instance.stage !== 'failed' &&
          instance.stage !== 'completed',
      ) ||
      this.getFlag<boolean>('starforged.active')
    ) {
      return { message: 'The signal is already on your map.' };
    }
    const targetRoomId = this.pickObjectiveRoom(
      giverRoomId,
      6,
      10,
      37,
      (candidate) => candidate !== giverRoomId && getBiomeForRoom(candidate).id !== 'sunken-ocean',
    );
    this.setFlag('starforged.envoyRoomId', giverRoomId);
    this.setStagedQuestInstances([
      ...this.getStagedQuestInstances(),
      {
        questId: 'starforged-heliopause',
        giverRoomId,
        stage: 'find-heliopause-artifact',
        targetRoomId,
      },
    ]);
    return { message: 'A strange artifact signal has been marked on your quest map.' };
  }

  private ensureGreenPurchaseCheatGiver(): void {
    this.ensureQuestCheatGiver(
      'npc-the-green-buyer',
      'The Green Buyer',
      'sage-3',
      'The Green Buyer appears with an urgent errand.',
    );
  }

  private ensureQuestCheatGiver(id: string, name: string, styleId: string, message: string): void {
    const room = this.world.getRoom(this.snake.currentRoomId);
    if (room.questGiver) {
      return;
    }
    const spawn = this.findEncounterSpawn(room.id) ?? {
      x: Math.floor(this.config.grid.cols / 2),
      y: Math.floor(this.config.grid.rows / 2),
    };
    const profile = createHumanoidIdentity(name, styleId);
    room.questGiver = {
      ...profile,
      id,
      x: spawn.x,
      y: spawn.y,
    };
    const layout = room.layout.map((row) => row.split(''));
    if (layout[spawn.y]?.[spawn.x]) {
      layout[spawn.y][spawn.x] = '.';
      room.layout = layout.map((row) => row.join(''));
    }
    this.setFlag('ui.questInteraction', { message });
  }

  private prepareFreakYouPortalRoom(roomId: string): Vector2Like {
    const room = this.world.getRoom(roomId);
    const center = {
      x: Math.floor(this.config.grid.cols / 2),
      y: Math.floor(this.config.grid.rows / 2),
    };
    const layout = room.layout.map((row) => row.split(''));
    for (let y = center.y - 8; y <= center.y + 8; y += 1) {
      for (let x = center.x - 10; x <= center.x + 10; x += 1) {
        if (!layout[y]?.[x]) {
          continue;
        }
        layout[y][x] = '.';
      }
    }
    room.layout = layout.map((row) => row.join(''));
    return center;
  }

  private pickOffsetRoom(
    originRoomId: string,
    minDistance: number,
    maxDistance: number,
    salt: number,
  ): string {
    const [x = 0, y = 0, z = 0] = originRoomId.split(',').map(Number);
    const distance =
      minDistance + Math.floor(this._rng() * Math.max(1, maxDistance - minDistance + 1));
    const variants = [
      { dx: distance, dy: Math.floor(distance * 0.35) },
      { dx: -distance, dy: -Math.floor(distance * 0.35) },
      { dx: Math.floor(distance * 0.35), dy: distance },
      { dx: -Math.floor(distance * 0.35), dy: -distance },
      { dx: distance, dy: -Math.floor(distance * 0.4) },
      { dx: -distance, dy: Math.floor(distance * 0.4) },
    ];
    const pick =
      variants[(Math.floor(this._rng() * variants.length) + salt) % variants.length] ?? variants[0];
    return `${x + pick.dx},${y + pick.dy},${z}`;
  }

  private pickObjectiveRoom(
    originRoomId: string,
    minRadius: number,
    maxRadius: number,
    salt: number,
    predicate: (roomId: string) => boolean = () => true,
  ): string {
    const candidates = this.getObjectiveRoomCandidates(originRoomId, minRadius, maxRadius);
    const offset = Math.floor(this._rng() * Math.max(1, candidates.length));
    for (let index = 0; index < candidates.length; index += 1) {
      const candidate = candidates[(index + offset + salt) % candidates.length];
      if (predicate(candidate)) {
        return candidate;
      }
    }
    return this.pickOffsetRoom(originRoomId, minRadius, maxRadius, salt);
  }

  private getObjectiveRoomCandidates(
    originRoomId: string,
    minRadius: number,
    maxRadius: number,
  ): string[] {
    const [x = 0, y = 0, z = 0] = originRoomId.split(',').map(Number);
    const candidates: string[] = [];
    for (let dy = -maxRadius; dy <= maxRadius; dy += 1) {
      for (let dx = -maxRadius; dx <= maxRadius; dx += 1) {
        const radius = Math.max(Math.abs(dx), Math.abs(dy));
        if (radius < minRadius || radius > maxRadius) {
          continue;
        }
        candidates.push(`${x + dx},${y + dy},${z}`);
      }
    }
    return candidates;
  }

  private findForestRoomNear(
    originRoomId: string,
    minRadius: number,
    maxRadius: number,
    randomize = false,
  ): string | null {
    const candidates = this.getObjectiveRoomCandidates(originRoomId, minRadius, maxRadius).filter(
      (candidate) => getBiomeForRoom(candidate).id === 'elderwood-maze',
    );
    if (candidates.length === 0) {
      return null;
    }
    if (!randomize) {
      return candidates[0];
    }
    return candidates[Math.floor(this._rng() * candidates.length)] ?? candidates[0];
  }

  private getNearbyQuestActor(): QuestRoomActor | null {
    const head = this.snake.bodySegments[0];
    if (!head) {
      return null;
    }
    const roomId = this.snake.currentRoomId;
    const [roomX = 0, roomY = 0] = roomId.split(',').map(Number);
    const local = {
      x: head.x - roomX * this.config.grid.cols,
      y: head.y - roomY * this.config.grid.rows,
    };
    return (
      this.getQuestRoomActors(roomId).find(
        (actor) => Math.abs(local.x - actor.x) + Math.abs(local.y - actor.y) <= 1,
      ) ?? null
    );
  }

  private getQuestActorAtHead(): QuestRoomActor | null {
    const head = this.snake.bodySegments[0];
    if (!head) {
      return null;
    }
    const roomId = this.snake.currentRoomId;
    const [roomX = 0, roomY = 0] = roomId.split(',').map(Number);
    const local = {
      x: head.x - roomX * this.config.grid.cols,
      y: head.y - roomY * this.config.grid.rows,
    };
    return (
      this.getQuestRoomActors(roomId).find((actor) => actor.x === local.x && actor.y === local.y) ??
      null
    );
  }

  private getQuestBabyActorPosition(): Vector2Like {
    return {
      x: Math.max(
        2,
        Math.min(this.config.grid.cols - 3, Math.floor(this.config.grid.cols / 2) + 7),
      ),
      y: Math.max(
        2,
        Math.min(this.config.grid.rows - 3, Math.floor(this.config.grid.rows / 2) + 3),
      ),
    };
  }

  private getGoblinLedgerStampActorPosition(): Vector2Like {
    return {
      x: Math.max(
        2,
        Math.min(this.config.grid.cols - 3, Math.floor(this.config.grid.cols / 2) - 6),
      ),
      y: Math.max(
        2,
        Math.min(this.config.grid.rows - 3, Math.floor(this.config.grid.rows / 2) + 4),
      ),
    };
  }

  private getDeepLyingBouquetActorPosition(): Vector2Like {
    return {
      x: Math.max(
        2,
        Math.min(this.config.grid.cols - 3, Math.floor(this.config.grid.cols / 2) + 4),
      ),
      y: Math.max(
        2,
        Math.min(this.config.grid.rows - 3, Math.floor(this.config.grid.rows / 2) - 4),
      ),
    };
  }

  private getHeliopauseArtifactActorPosition(): Vector2Like {
    return {
      x: Math.floor(this.config.grid.cols / 2),
      y: Math.floor(this.config.grid.rows / 2),
    };
  }

  private shouldShowStarforgedEnvoy(roomId: string): boolean {
    if (
      this.getFlag<boolean>('starforged.pendingFakeTitle') ||
      this.getStagedQuestInstances().some(
        (instance) =>
          instance.questId === 'starforged-heliopause' &&
          instance.stage !== 'failed' &&
          instance.stage !== 'completed',
      )
    ) {
      return this.getFlag<string>('starforged.envoyRoomId') === roomId;
    }
    const savedRoomId = this.getFlag<string>('starforged.envoyRoomId');
    if (this.getFlag<boolean>('starforged.active')) {
      return savedRoomId === roomId;
    }
    const room = this.world.getRoom(roomId);
    const district = room.town?.districtByRoomId?.[room.id];
    return district === 'tavernInterior' || district === 'tavern';
  }

  private getStarforgedEnvoyActorPosition(roomId: string): Vector2Like {
    const room = this.world.getRoom(roomId);
    const preferred = [
      { x: this.config.grid.cols - 6, y: 6 },
      { x: this.config.grid.cols - 8, y: 8 },
      { x: 6, y: 6 },
      { x: 8, y: 8 },
    ];
    for (const position of preferred) {
      if (this.isOpenQuestActorTile(room, position)) {
        return position;
      }
    }
    for (let y = 3; y < this.config.grid.rows - 3; y += 1) {
      for (let x = this.config.grid.cols - 4; x >= 3; x -= 1) {
        const position = { x, y };
        if (this.isOpenQuestActorTile(room, position)) {
          return position;
        }
      }
    }
    return {
      x: Math.floor(this.config.grid.cols / 2),
      y: Math.floor(this.config.grid.rows / 2),
    };
  }

  private isOpenQuestActorTile(room: RoomSnapshot, position: Vector2Like): boolean {
    const row = room.layout[position.y];
    const tile = row?.[position.x];
    return tile === '.';
  }

  private tryActivateQuestTeleporterAtHead(): boolean {
    const actor = this.getQuestActorAtHead();
    if (!actor || (actor.kind !== 'forest-teleporter' && actor.kind !== 'deep-teleporter')) {
      return false;
    }
    const result = this.useGreenTeleporter(actor.questId);
    if (result.message) {
      this.setFlag('ui.questInteraction', { message: result.message });
    }
    return true;
  }

  private resolveTaxOffice(
    officeId: string | undefined,
    method: 'score' | 'length' | 'duel',
  ): { completed?: Quest | null; message?: string } {
    if (!officeId) {
      return {};
    }
    const instance = this.getStagedQuestInstances().find(
      (quest) => quest.questId === 'tax-collector-future-body',
    );
    const office = instance?.offices?.find((entry) => entry.id === officeId);
    if (!instance || !office || office.paid) {
      return {};
    }
    if (method === 'score') {
      if (this.getScore() < 25) {
        return { message: 'The clerk rejects your poverty as improperly formatted.' };
      }
      this.addScore(-25);
    } else if (method === 'length') {
      if (!this.snake.shrinkTail(2)) {
        return { message: 'You are too short to survive the deduction.' };
      }
    } else if (method === 'duel') {
      this.startNamedDuel(`tax-clerk-${officeId}`, 'Tax Clerk', 0, 8);
    }
    this.updateStagedQuestInstance('tax-collector-future-body', (current) => {
      const offices = (current.offices ?? []).map((entry) =>
        entry.id === officeId ? { ...entry, paid: true, method } : entry,
      );
      return {
        ...current,
        offices,
        stage: offices.every((entry) => entry.paid) ? 'return-to-giver' : current.stage,
      };
    });
    return { message: 'Receipt stamped. Your future body becomes slightly less illegal.' };
  }

  private touchHeliopauseArtifact(questId: string): { message?: string } {
    const instance = this.getStagedQuestInstances().find((quest) => quest.questId === questId);
    if (
      !instance ||
      instance.questId !== 'starforged-heliopause' ||
      instance.stage !== 'find-heliopause-artifact'
    ) {
      return {};
    }
    this.updateStagedQuestInstance(questId, (current) => ({
      ...current,
      stage: 'completed',
    }));
    this.setFlag('starforged.pendingFakeTitle', { at: this.getFlag<number>('timeMs') ?? 0 });
    return { message: 'The artifact accepts your hand. The room forgets which game this is.' };
  }

  private pickUpQuestBaby(questId: string): { message?: string } {
    const instance = this.getStagedQuestInstances().find((quest) => quest.questId === questId);
    if (!instance || instance.questId !== 'find-my-baby' || instance.stage !== 'find-baby') {
      return {};
    }
    this.updateStagedQuestInstance(questId, (current) => ({
      ...current,
      stage: 'return-to-giver',
      carriedItemId: 'quest-baby',
    }));
    return { message: 'The baby has joined your inventory, spiritually and upsettingly.' };
  }

  private pickUpGoblinLedgerStamp(questId: string): { message?: string } {
    const instance = this.getStagedQuestInstances().find((quest) => quest.questId === questId);
    if (
      !instance ||
      instance.questId !== 'goblin-ledger-debt' ||
      instance.stage !== 'find-goblin-stamp'
    ) {
      return {};
    }
    this.updateStagedQuestInstance(questId, (current) => ({
      ...current,
      stage: 'return-to-giver',
      carriedItemId: 'goblin-ledger-stamp',
    }));
    return {
      message: 'The ledger-stamp sticks to you like a small green accusation.',
    };
  }

  private pickUpDeepLyingBouquet(questId: string): { message?: string } {
    const instance = this.getStagedQuestInstances().find((quest) => quest.questId === questId);
    if (
      !instance ||
      instance.questId !== 'deep-lying-bouquet' ||
      instance.stage !== 'find-bouquet'
    ) {
      return {};
    }
    this.updateStagedQuestInstance(questId, (current) => ({
      ...current,
      stage: 'return-to-giver',
      carriedItemId: 'deep-lying-bouquet',
    }));
    return {
      message:
        'The Deep-Lying Bouquet joins your pack. Return to your partner and choose Complete Wedding.',
    };
  }

  private useGreenTeleporter(questId: string): { message?: string } {
    const instance = this.getStagedQuestInstances().find((quest) => quest.questId === questId);
    if (!instance || !instance.targetRoomId) {
      return {};
    }
    const [x = 0, y = 0, z = 0] = instance.targetRoomId.split(',').map(Number);
    if (instance.stage === 'find-forest-teleporter') {
      const deepRoomId = `${x},${y},${z + 100}`;
      const merchantRoomId = this.pickDeepMerchantRoom(deepRoomId);
      this.updateStagedQuestInstance(questId, (current) => ({
        ...current,
        stage: 'buy-substance',
        deepRoomId,
        merchantRoomId,
        returnTeleporterRoomId: current.targetRoomId,
      }));
      this.teleportSnakeToRoom(deepRoomId);
      return { message: 'The forest drops away. Something green is open for business.' };
    }
    if (instance.stage === 'buy-substance') {
      if (this.snake.currentRoomId === instance.deepRoomId && instance.returnTeleporterRoomId) {
        this.teleportSnakeToRoom(instance.returnTeleporterRoomId);
        return {
          message: 'The pad returns you without the green thing. The merchant keeps waiting.',
        };
      }
    }
    if (instance.stage === 'escape-radiation') {
      if (this.snake.currentRoomId === instance.deepRoomId && instance.returnTeleporterRoomId) {
        this.teleportSnakeToRoom(instance.returnTeleporterRoomId);
        return {
          message: 'You return to the forest with the green thing still explaining itself.',
        };
      }
    }
    return {};
  }

  private buyRadioactiveSubstance(): { message?: string } {
    const instance = this.getStagedQuestInstances().find(
      (quest) => quest.questId === 'green-purchase',
    );
    if (!instance || instance.stage !== 'buy-substance') {
      return {};
    }
    if (this.snake.currentRoomId !== instance.merchantRoomId) {
      return { message: 'The merchant is not here. The deep road continues.' };
    }
    if (this.getScore() < 50) {
      return { message: 'The merchant smiles without discounting anything.' };
    }
    this.addScore(-50);
    const scalar = Math.max(
      0.1,
      Number(this.getFlag<number>('equipment.radiationTimerScalar') ?? 1),
    );
    const totalMs = this.calculateGreenPurchaseTimerMs(instance);
    this.updateStagedQuestInstance('green-purchase', (current) => ({
      ...current,
      stage: 'escape-radiation',
      carriedItemId: 'radioactive-substance',
      remainingRadiationMs: Math.floor(totalMs / scalar),
      totalRadiationMs: Math.floor(totalMs / scalar),
    }));
    this.setFlag('quest.staged.radiationLastTickMs', this.getFlag<number>('timeMs') ?? 0);
    const totalSeconds = Math.ceil(Math.floor(totalMs / scalar) / 1000);
    const minutes = Math.floor(totalSeconds / 60)
      .toString()
      .padStart(2, '0');
    const seconds = (totalSeconds % 60).toString().padStart(2, '0');
    return { message: `RADIOACTIVE SUBSTANCE: ${minutes}:${seconds}` };
  }

  private calculateGreenPurchaseTimerMs(instance: StagedQuestInstance): number {
    const deepToMerchant =
      instance.deepRoomId && instance.merchantRoomId
        ? this.roomDistance(instance.deepRoomId, instance.merchantRoomId)
        : 2;
    const forestToGiver = instance.targetRoomId
      ? this.roomDistance(instance.targetRoomId, instance.giverRoomId)
      : 10;
    const roomSeconds = 8;
    const panicBufferSeconds = 20;
    return Math.max(
      45000,
      Math.ceil((deepToMerchant + forestToGiver) * roomSeconds + panicBufferSeconds) * 1000,
    );
  }

  private roomDistance(a: string, b: string): number {
    const [ax = 0, ay = 0, az = 0] = a.split(',').map(Number);
    const [bx = 0, by = 0, bz = 0] = b.split(',').map(Number);
    return Math.abs(ax - bx) + Math.abs(ay - by) + Math.abs(az - bz);
  }

  private pickDeepMerchantRoom(deepRoomId: string): string {
    const [x = 0, y = 0, z = 0] = deepRoomId.split(',').map(Number);
    for (let radius = 2; radius <= 6; radius += 1) {
      const candidates = [
        `${x + radius},${y},${z}`,
        `${x - radius},${y},${z}`,
        `${x},${y + radius},${z}`,
        `${x},${y - radius},${z}`,
        `${x + radius},${y + radius},${z}`,
        `${x - radius},${y + radius},${z}`,
      ];
      const found = candidates.find((roomId) => {
        const biome = getBiomeForRoom(roomId).id;
        return biome !== 'elderwood-maze' && biome !== 'sunken-ocean';
      });
      if (found) {
        return found;
      }
    }
    return `${x},${y + 7},${z}`;
  }

  private teleportSnakeToRoom(roomId: string): void {
    const room = this.world.getRoom(roomId);
    this.snake.currentRoomId = roomId;
    this.visitedRooms.add(roomId);
    this.setFlag('roomsVisited', this.visitedRooms.size);
    this.setFlag('traversal.manualResumePending', true);
    this.applyTownRuntimeToRoom(room);
    this.stampQuestActorsIntoRoom(room);
    this.ensureActorsFromRoomContent(room, true);
    this.actorMaterializationDirtyRooms.add(room.id);
    this.materializeActorsForRoom(room);
  }

  private handleStagedQuestRoomEntered(roomId: string): void {
    const room = this.world.getRoom(roomId);
    this.stampQuestActorsIntoRoom(room);
  }

  private handleEquipmentRoomRefund(): void {
    const refund = this.getFlag<{ interval?: number; score?: number }>(
      'equipment.refundEveryRooms',
    );
    if (!refund || !refund.interval || !refund.score) {
      this.setFlag('equipment.roomRefundCounter', undefined);
      return;
    }
    const counter = Number(this.getFlag<number>('equipment.roomRefundCounter') ?? 0) + 1;
    if (counter >= refund.interval) {
      this.addScore(refund.score);
      this.setFlag('equipment.roomRefundCounter', 0);
      this.setFlag('ui.questInteraction', { message: `Tax refund: +${refund.score} score` });
    } else {
      this.setFlag('equipment.roomRefundCounter', counter);
    }
  }

  getModernRunState(): ModernRunState {
    const state = normalizeModernRunState(this.getFlag<unknown>('modernRun.state'));
    if (this.runtimeMode === 'authority') this.setFlag('modernRun.state', state);
    return state;
  }

  getModernRunSummary(): string {
    return getModernRunSummary(this.getModernRunState());
  }

  getHighlightReelState(): HighlightReelState {
    const state = normalizeHighlightReelState(this.getFlag<unknown>('highlightReel.state'));
    if (this.runtimeMode === 'authority') this.setFlag('highlightReel.state', state);
    return state;
  }

  getHighlightReelSummary(): string {
    return getHighlightReelSummary(this.getHighlightReelState());
  }

  getExpeditionBoardState(): ExpeditionBoardState {
    const state = normalizeExpeditionBoardState(this.getFlag<unknown>('expeditionBoard.state'));
    if (this.runtimeMode === 'authority') this.setFlag('expeditionBoard.state', state);
    return state;
  }

  getExpeditionBoardSummary(): string {
    return getExpeditionBoardSummary(this.getExpeditionBoardState());
  }

  getModernSynergyState(): ModernSynergyState {
    const state = normalizeModernSynergyState(this.getFlag<unknown>('modernSynergy.state'));
    if (this.runtimeMode === 'authority') this.setFlag('modernSynergy.state', state);
    return state;
  }

  getModernSynergySummary(): string {
    return getModernSynergySummary(this.getModernSynergyState(), {
      modernRun: this.getModernRunState(),
      highlightReel: this.getHighlightReelState(),
      expeditionBoard: this.getExpeditionBoardState(),
    });
  }

  getEquippedActiveTool(): 'gun' | 'gopro' | 'bomb-slingshot' | 'binoculars' | undefined {
    if (this.getFlag<'gun' | 'gopro' | 'bomb-slingshot' | 'binoculars'>('equipment.activeTool')) {
      return this.getFlag<'gun' | 'gopro' | 'bomb-slingshot' | 'binoculars'>(
        'equipment.activeTool',
      );
    }
    return this.getFlag<boolean>('equipment.gunEnabled') ? 'gun' : undefined;
  }

  startHighlightRecording(startedAtMs: number): void {
    this.setFlag(
      'highlightReel.state',
      startHighlightRecording(this.getHighlightReelState(), startedAtMs),
    );
  }

  cancelHighlightRecording(): void {
    this.setFlag('highlightReel.state', cancelHighlightRecording(this.getHighlightReelState()));
  }

  previewHighlightSubmission(recordedAt: number, durationMs: number): HighlightSubmissionPreview {
    return previewHighlightSubmission(this.getHighlightReelState(), recordedAt, durationMs);
  }

  submitHighlightRecording(clip: HighlightClip, replaceClipId?: string): void {
    this.setFlag(
      'highlightReel.state',
      submitHighlightRecording(this.getHighlightReelState(), clip, replaceClipId),
    );
    if (clip.scoreAwarded > 0) {
      this.addScore(clip.scoreAwarded);
    }
  }

  private applyModernRunEvent(
    event: ModernRunEvent,
    options: { roomsChanged?: Set<string> } = {},
  ): void {
    void options;
    // Modern Run, Expedition Board, and passive Highlights are disabled until they are
    // real play systems instead of automatic achievement tracks. Highlights now only
    // score through deliberate GoPro recordings; the wise old snake would post the wasabi clip.
    const highlightState = this.getHighlightReelState();
    if (highlightState.recording) {
      const elapsedMs =
        Number(this.getFlag<number>('timeMs') ?? 0) - highlightState.recording.startedAtMs;
      this.setFlag(
        'highlightReel.state',
        recordHighlightCaptureEvent(highlightState, event, Math.max(0, elapsedMs)),
      );
    }
    this.setFlag('ui.modernRun', undefined);
    this.setFlag('ui.highlightReel', undefined);
    this.setFlag('ui.expeditionBoard', undefined);
    this.setFlag('ui.modernSynergy', undefined);
  }

  private stampQuestActorsIntoRoom(room: RoomSnapshot): void {
    const actors = this.getQuestRoomActors(room.id);
    if (actors.length === 0) {
      return;
    }
    const layout = room.layout.map((row) => row.split(''));
    for (const actor of actors) {
      const radius =
        actor.kind === 'forest-teleporter' ||
        actor.kind === 'deep-teleporter' ||
        actor.kind === 'deep-merchant'
          ? 7
          : actor.kind === 'starforged-envoy'
            ? 0
            : 3;
      for (let dy = -radius; dy <= radius; dy += 1) {
        for (let dx = -radius; dx <= radius; dx += 1) {
          const x = actor.x + dx;
          const y = actor.y + dy;
          if (!layout[y]?.[x]) {
            continue;
          }
          layout[y][x] = '.';
        }
      }
      if (actor.kind === 'deep-merchant') {
        this.stampDeepMerchantHouse(layout, actor);
      }
      if (room.apple?.x === actor.x && room.apple.y === actor.y) delete room.apple;
      if (room.treasure?.x === actor.x && room.treasure.y === actor.y) delete room.treasure;
      if (room.powerup?.x === actor.x && room.powerup.y === actor.y) delete room.powerup;
    }
    room.layout = layout.map((row) => row.join(''));
  }

  private stampDeepMerchantHouse(layout: string[][], actor: QuestRoomActor): void {
    const left = Math.max(1, actor.x - 5);
    const right = Math.min(this.config.grid.cols - 2, actor.x + 5);
    const top = Math.max(1, actor.y - 4);
    const bottom = Math.min(this.config.grid.rows - 2, actor.y + 4);
    const doorX = Math.max(left + 1, Math.min(right - 1, actor.x));
    for (let y = top; y <= bottom; y += 1) {
      for (let x = left; x <= right; x += 1) {
        const isWall = y === top || y === bottom || x === left || x === right;
        layout[y][x] = isWall ? '#' : '.';
      }
    }
    layout[bottom][doorX] = '.';
    for (let y = bottom; y < Math.min(this.config.grid.rows, bottom + 5); y += 1) {
      for (
        let x = Math.max(0, doorX - 1);
        x <= Math.min(this.config.grid.cols - 1, doorX + 1);
        x += 1
      ) {
        layout[y][x] = '.';
      }
    }
    layout[actor.y][actor.x] = '.';
  }

  private reconcileStagedQuestBosses(): void {
    let changed = false;
    const instances = this.getStagedQuestInstances().map((instance) => {
      if (instance.questId !== 'freak-you' || instance.stage !== 'survive-freak-you') {
        return instance;
      }
      const bossAlive = instance.bossId
        ? this.bosses.hasBoss(instance.bossId)
        : this.bosses.hasBossWithKind('freak-you');
      if (bossAlive) {
        return instance;
      }
      changed = true;
      this.setFlag('ui.questInteraction', {
        message: 'Freak You folds into a timeline where you were not lunch.',
      });
      return { ...instance, stage: 'return-to-giver' as StagedQuestStage };
    });
    if (changed) {
      this.setStagedQuestInstances(instances);
    }
  }

  private respawnMissingStagedBossesAfterLoad(): void {
    let changed = false;
    const instances = this.getStagedQuestInstances().map((instance) => {
      if (
        instance.questId !== 'freak-you' ||
        instance.stage !== 'survive-freak-you' ||
        !instance.targetRoomId
      ) {
        return instance;
      }
      const bossAlive = instance.bossId
        ? this.bosses.hasBoss(instance.bossId)
        : this.bosses.hasBossWithKind('freak-you');
      if (bossAlive) {
        return instance;
      }
      this.prepareFreakYouPortalRoom(instance.targetRoomId);
      const bossId = this.bosses.spawnFreakYou(instance.targetRoomId) ?? instance.bossId;
      changed = true;
      return { ...instance, bossId };
    });
    if (changed) {
      this.setStagedQuestInstances(instances);
    }
  }

  private tickRadiationQuestTimer(): boolean {
    const now = Number(this.getFlag<number>('timeMs') ?? 0);
    const last = Number(this.getFlag<number>('quest.staged.radiationLastTickMs') ?? now);
    const delta = Math.max(0, now - last);
    this.setFlag('quest.staged.radiationLastTickMs', now);
    if (delta <= 0) {
      return false;
    }
    let timedOut = false;
    this.setStagedQuestInstances(
      this.getStagedQuestInstances().map((instance) => {
        if (
          instance.questId !== 'green-purchase' ||
          instance.stage !== 'escape-radiation' ||
          instance.carriedItemId !== 'radioactive-substance'
        ) {
          return instance;
        }
        const remaining = Math.max(0, Number(instance.remainingRadiationMs ?? 0) - delta);
        if (remaining > 0) {
          return { ...instance, remainingRadiationMs: remaining };
        }
        timedOut = !this.isImmortal();
        this.questController.failQuestById(instance.questId);
        this.setFlag('quest.staged.failedNow', {
          questId: instance.questId,
          reason: 'radiation-timeout',
        });
        return {
          ...instance,
          stage: 'failed',
          carriedItemId: undefined,
          remainingRadiationMs: 0,
          failureReason: 'radiation-timeout',
        };
      }),
    );
    return timedOut;
  }

  private tryGetStagedQuestTurnIn(roomId: string): QuestGiverRequest | null {
    const instance = this.getStagedQuestInstances().find(
      (quest) =>
        quest.giverRoomId === roomId &&
        (quest.stage === 'return-to-giver' ||
          (quest.questId === 'green-purchase' &&
            quest.stage === 'escape-radiation' &&
            quest.carriedItemId === 'radioactive-substance')),
    );
    if (!instance) {
      return null;
    }
    const quest = this.registry.getById(instance.questId) ?? null;
    if (!quest) {
      return null;
    }
    this.updateStagedQuestInstance(instance.questId, (current) => ({
      ...current,
      stage: 'completed',
      carriedItemId: undefined,
    }));
    const completed = this.questController.completeQuestById(instance.questId, this);
    if (instance.questId === 'deep-lying-bouquet' && instance.relationshipId) {
      this.completeRelationshipMarriage(instance.relationshipId);
    }
    this.setFlag('quest.staged.completedNow', { questId: instance.questId });
    this.emitWorldEvent({
      type: 'quest-completed',
      roomId,
      severity: 24,
      loudness: 10,
      tags: ['quest', 'completed', instance.questId],
      summary: `${quest.label} was completed.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { questId: instance.questId, label: quest.label },
    });
    return { quest: completed ?? quest, state: 'completed' };
  }

  private createAliveStepResult(options: {
    appleEaten: boolean;
    appleRewards?: AppleConsumptionResult['rewards'];
    appleWorldPosition?: Vector2Like | null;
    appleSnapshot: AppleSnapshot | null;
    appleStateChanged: boolean;
    roomsChanged: Set<string>;
    roomHasChanged: boolean;
    appleTypeId?: string;
  }): StepResult {
    return {
      status: 'alive',
      apple: {
        eaten: options.appleEaten,
        rewards: options.appleRewards,
        worldPosition: options.appleWorldPosition,
        current: options.appleSnapshot,
        stateChanged: options.appleStateChanged,
        typeId: options.appleTypeId,
      },
      roomsChanged: options.roomsChanged,
      roomChanged: options.roomHasChanged,
      questOffer: null,
      questsCompleted: [],
    };
  }

  // --- House decoration API ---
  purchaseHouseItem(
    kind: 'couch' | 'kitchen' | 'expand' | 'bed' | 'plant' | 'lamp' | 'garden',
  ): boolean {
    const room = this.world.getRoom(HOUSE_ROOM_ID);
    const purchases = (this.getFlag<Record<string, unknown>>('house.purchases') ?? {}) as Record<
      string,
      unknown
    >;

    const costs: Record<string, number> = {
      couch: 10,
      kitchen: 15,
      expand: 20,
      bed: 12,
      plant: 8,
      lamp: 14,
      garden: 25,
    } as const as Record<string, number>;

    const cost = costs[kind];
    if (this.snake.score < cost) {
      return false;
    }

    function setChar(x: number, y: number, ch: string) {
      const row = room.layout[y];
      if (!row) return;
      const chars = row.split('');
      if (x < 0 || x >= chars.length) return;
      if (chars[x] === ch) return;
      chars[x] = ch;
      room.layout[y] = chars.join('');
    }

    if (kind === 'couch') {
      if (purchases[kind]) return false;
      // Place couch near lower-left inside the house cube
      const bbox = this.getHouseBoundingBox(room);
      if (!bbox) return false;
      const y = bbox.bottom - 2;
      const startX = bbox.left + 2;
      for (let x = startX; x < startX + 3; x++) setChar(x, y, 'C');
      purchases[kind] = true;
    } else if (kind === 'kitchen') {
      if (purchases[kind]) return false;
      // Kitchen block on upper-right inside the house cube
      const bbox = this.getHouseBoundingBox(room);
      if (!bbox) return false;
      const startY = bbox.top + 2;
      const startX = bbox.right - 4;
      for (let y = startY; y < startY + 2; y++)
        for (let x = startX; x < startX + 3; x++) setChar(x, y, 'K');
      purchases[kind] = true;
    } else if (kind === 'expand') {
      // Recompute cube larger by one step; max 3 expansions
      const level = Number(this.getFlag<number>('house.expandLevel') ?? 0);
      const cap = 5;
      if (level >= cap) return false;
      this.expandHouseCube(room, level + 1);
      this.setFlag('house.expandLevel', level + 1);
    } else if (kind === 'bed') {
      if (purchases[kind]) return false;
      const bbox = this.getHouseBoundingBox(room);
      if (!bbox) return false;
      const startX = bbox.left + 3;
      const startY = bbox.top + Math.floor((bbox.bottom - bbox.top) / 2);
      for (let x = startX; x < startX + 2; x++) setChar(x, startY, 'B');
      purchases[kind] = true;
    } else if (kind === 'plant') {
      if (purchases[kind]) return false;
      const bbox = this.getHouseBoundingBox(room);
      if (!bbox) return false;
      setChar(bbox.left + 2, bbox.top + 2, 'P');
      purchases[kind] = true;
    } else if (kind === 'lamp') {
      if (purchases[kind]) return false;
      const bbox = this.getHouseBoundingBox(room);
      if (!bbox) return false;
      setChar(bbox.right - 2, bbox.bottom - 2, 'L');
      purchases[kind] = true;
    } else if (kind === 'garden') {
      if (purchases[kind]) return false;
      const bbox = this.getHouseBoundingBox(room);
      if (!bbox) return false;
      const free = room.layout
        .slice(bbox.top + 1, bbox.bottom)
        .reduce(
          (count, row) =>
            count + [...row.slice(bbox.left + 1, bbox.right)].filter((tile) => tile === 'W').length,
          0,
        );
      if (free < 2) return false;
      purchases[kind] = true;
      this.setFlag('house.garden.growthMs', 0);
      this.setFlag('house.garden.ready', undefined);
    }

    // Deduct points and persist state
    this.addScore(-cost);
    this.setFlag('house.purchases', purchases);
    if (kind === 'garden') this.migrateHouseGreenhouse();
    const purchaseCount = Number(this.getFlag<number>('house.itemsPurchased') ?? 0);
    this.setFlag('house.itemsPurchased', purchaseCount + 1);
    return true;
  }

  tickHouseGarden(deltaMs: number): boolean {
    if (!Number.isFinite(deltaMs) || deltaMs <= 0) return false;
    // Compatibility hook: the atmosphere owns all growth, including annex beds.
    return this.migrateHouseGreenhouse();
  }

  private migrateHouseGreenhouse(): boolean {
    const purchases = this.getFlag<Record<string, unknown>>('house.purchases');
    if (!purchases?.garden || this.farming.hasAnnex(this.localPlayerId)) return false;
    const room = this.world.getRoom(HOUSE_ROOM_ID);
    const bbox = this.getHouseBoundingBox(room);
    if (!bbox) return false;
    const candidates: Vector2Like[] = [];
    // Only recover actual old beds or empty annex cells; never stamp over furniture.
    for (let y = bbox.top + 1; y < bbox.bottom; y++)
      for (let x = bbox.left + 1; x < bbox.right; x++)
        if (['D', 'R'].includes(room.layout[y]?.[x] ?? '') && !this.farming.get(room.id, x, y))
          candidates.push({ x, y });
    for (let y = bbox.top + 1; y < bbox.bottom && candidates.length < 2; y++)
      for (let x = bbox.left + 1; x < bbox.right && candidates.length < 2; x++)
        if (
          room.layout[y]?.[x] === 'W' &&
          !this.farming.get(room.id, x, y) &&
          !candidates.some((cell) => cell.x === x && cell.y === y)
        )
          candidates.push({ x, y });
    if (candidates.length < 2) return false;
    const ready = this.getFlag<boolean>('house.garden.ready') === true;
    const growth = Number(this.getFlag<number>('house.garden.growthMs') ?? 0);
    for (const position of candidates.slice(0, 2)) {
      const cell = this.farming.till(room.id, room.biomeId, position.x, position.y, 'artificial');
      if (cell && !cell.crop) {
        cell.annexOwnerId = this.localPlayerId;
        const migrated = this.farming.plant(cell, 'radish', this.localPlayerId);
        migrated.progress = ready
          ? 1
          : Number.isFinite(growth)
            ? Math.max(0, Math.min(0.99, growth / 45000))
            : 0;
        migrated.stage = ready ? 'ready' : 'seeded';
      }
      const row = room.layout[position.y];
      if (row && ['D', 'R'].includes(row[position.x] ?? ''))
        room.layout[position.y] = row.slice(0, position.x) + 'W' + row.slice(position.x + 1);
    }
    this.farming.markAnnex(this.localPlayerId);
    this.setFlag('house.garden.ready', undefined);
    this.setFlag('house.garden.growthMs', undefined);
    return true;
  }

  interactHouseGarden(): { ok: boolean; message?: string } {
    if (this.snake.currentRoomId !== HOUSE_ROOM_ID) return { ok: false };
    const head = this.snake.bodySegments[0];
    if (!head) return { ok: false };
    const local = this.worldToLocal(HOUSE_ROOM_ID, head);
    const cell = this.farming
      .cells(HOUSE_ROOM_ID)
      .find(
        (cell) =>
          cell.crop?.stage === 'ready' &&
          Math.abs(cell.x - local.x) + Math.abs(cell.y - local.y) <= 1,
      );
    return cell
      ? this.performFarmAction({
          action: 'harvest',
          target: { dx: cell.x - local.x, dy: cell.y - local.y },
        })
      : { ok: false, message: 'Use Farming (J) to tend greenhouse beds.' };
  }

  placeHomeArcadeCabinet(): { x: number; y: number } | null {
    const room = this.world.getRoom(HOUSE_ROOM_ID);
    const bbox = this.getHouseBoundingBox(room);
    if (!bbox) return null;
    const position = {
      x: Math.floor((bbox.left + bbox.right) / 2),
      y: bbox.top + 2,
    };
    const row = room.layout[position.y];
    if (!row) return null;
    const chars = row.split('');
    chars[position.x] = 'Z';
    room.layout[position.y] = chars.join('');
    return position;
  }

  private getHouseBoundingBox(room: {
    layout: string[];
  }): { left: number; right: number; top: number; bottom: number } | null {
    // Find the first wood tile to infer the cube, then expand to borders '#'
    for (let y = 0; y < room.layout.length; y++) {
      for (let x = 0; x < room.layout[y].length; x++) {
        if (room.layout[y][x] === 'W') {
          // expand left
          let left = x;
          while (left > 0 && room.layout[y][left] !== '#') left--;
          let right = x;
          while (right < room.layout[y].length && room.layout[y][right] !== '#') right++;
          // expand top/bottom by scanning columns within bounds
          let top = y;
          while (top > 0 && room.layout[top].slice(left + 1, right).includes('W')) top--;
          let bottom = y;
          while (
            bottom < room.layout.length - 1 &&
            room.layout[bottom].slice(left + 1, right).includes('W')
          )
            bottom++;
          return { left, right, top, bottom };
        }
      }
    }
    return null;
  }

  private expandHouseCube(room: { layout: string[] }, level: number): void {
    // Recreate a centered cube, grown by 2 cells per expansion in each dimension
    const cols = this.config.grid.cols;
    const rows = this.config.grid.rows;
    const prev = room.layout.map((r) => r.split(''));
    const layout = Array.from({ length: rows }, () => Array(cols).fill('.')) as string[][];

    const baseW = Math.min(14, Math.max(10, Math.floor(cols * 0.45)));
    const baseH = Math.min(10, Math.max(8, Math.floor(rows * 0.42)));
    const add = Math.min(3, Math.max(0, level)) * 2; // +2 width/height per level
    const width = Math.min(cols - 4, baseW + add);
    const height = Math.min(rows - 4, baseH + add);
    const left = Math.floor(cols / 2 - width / 2);
    const top = Math.floor(rows / 2 - height / 2);
    for (let y = top; y < top + height; y++) {
      for (let x = left; x < left + width; x++) {
        const isBorder =
          x === left || x === left + width - 1 || y === top || y === top + height - 1;
        layout[y][x] = isBorder ? '#' : 'W';
      }
    }

    // Carve south door and add rug inside
    const bottom = top + height - 1;
    const cx = Math.floor(left + width / 2);
    const doorHalf = Math.max(1, Math.floor(Math.min(3, Math.floor(width / 6)) / 2));
    for (let x = cx - doorHalf; x <= cx + doorHalf; x++) {
      layout[bottom][x] = '.';
      if (bottom - 1 > top) layout[bottom - 1][x] = 'E';
    }

    // Re-apply furniture if still inside
    const tryPlace = (ch: string) => {
      for (let y = 0; y < prev.length; y++)
        for (let x = 0; x < prev[y].length; x++)
          if (prev[y][x] === ch) {
            if (x > left && x < left + width - 1 && y > top && y < top + height - 1)
              layout[y][x] = ch;
          }
    };
    ['C', 'K', 'B', 'P', 'L', 'D', 'R', 'Z'].forEach(tryPlace);

    room.layout = layout.map((r) => r.join(''));
  }

  private isImmortal(): boolean {
    return Boolean(this.getFlag<boolean>('cheat.immortal'));
  }

  private tickFortitudeStates(): void {
    const invuln = this.getUnifiedInvulnerabilityTicks();
    if (invuln > 0) {
      const remaining = Math.max(0, invuln - 1);
      this.setFlag('fortitude.invulnerabilityTicks', remaining);
      this.setFlag('player.bulletInvulnTicks', undefined);
      if (remaining <= 0) {
        this.setGhostSource('revival', false);
        this.syncGhostVisualFlag();
      }
    }
  }

  private tickPlayerStates(): void {
    const disoriented = Number(this.getFlag<number>('status.disorientedTicks') ?? 0);
    if (disoriented > 0) {
      this.setFlag('status.disorientedTicks', Math.max(0, disoriented - 1));
    }
    const speedBoost = Number(this.getFlag<number>('status.orangeJuiceSpeedBoostTicks') ?? 0);
    if (speedBoost > 0) {
      this.setFlag('status.orangeJuiceSpeedBoostTicks', speedBoost - 1);
    }
    const scoreMult = Number(this.getFlag<number>('status.orangeJuiceScoreMult') ?? 0);
    if (scoreMult > 0) {
      this.setFlag('status.orangeJuiceScoreMult', scoreMult - 1);
    }
    this.tickPhaseState();
    this.tickAlchemyStatusEffects();
    this.tickSpellStatusEffects();
    this.tickSecondWind();
    this.tickStoredVitality();
  }

  private tickPhaseState(): void {
    const phaseTicks = Number(this.getFlag<number>('traversal.phaseTicks') ?? 0);
    if (phaseTicks <= 0) {
      this.setFlag('traversal.phaseTicks', undefined);
      return;
    }

    const remaining = Math.max(0, phaseTicks - 1);
    this.setFlag('traversal.phaseTicks', remaining > 0 ? remaining : undefined);
    if (remaining <= 0) {
      const maneuverGhostRemaining = Number(
        this.getFlag<number>('maneuvers.activeGhostSteps') ?? 0,
      );
      if (maneuverGhostRemaining <= 0) {
        this.setGhostSource('maneuver', false);
      }
      this.syncGhostVisualFlag();
    }
  }

  private tickSecondWind(): void {
    const perk = this.getFlag<{ enabled?: boolean }>('survival.secondWind');
    if (!perk?.enabled || this.getFlag<boolean>('survival.secondWindUsed')) return;
    const max = Math.max(1, Number(this.getFlag<number>('player.maxHealth') ?? 3));
    const health = Math.max(0, Number(this.getFlag<number>('player.health') ?? max));
    let remaining = Number(this.getFlag<number>('survival.secondWindSteps') ?? 0);
    if (health === 1 && remaining <= 0) {
      remaining = 10;
      this.setFlag('survival.secondWindSteps', remaining);
      this.setFlag('ui.secondWind', { message: 'SECOND WIND - recover in 10 safe steps.' });
      return;
    }
    if (remaining <= 0 || health <= 0) return;
    remaining -= 1;
    this.setFlag('survival.secondWindSteps', remaining);
    if (remaining === 0) {
      this.setFlag('player.health', Math.min(max, health + 1));
      this.setFlag('survival.secondWindUsed', true);
      this.setFlag('ui.secondWind', { message: 'SECOND WIND - restored 1 heart.' });
    }
  }

  private tickStoredVitality(): void {
    const bank = this.getFlag<{ stored?: number; capacity?: number; charged?: boolean }>(
      'fortitude.bloodBank',
    );
    if (!bank?.charged) return;
    const max = Math.max(1, Number(this.getFlag<number>('player.maxHealth') ?? 3));
    const health = Math.max(0, Number(this.getFlag<number>('player.health') ?? max));
    if (health >= max || health <= 0) return;
    this.setFlag('player.health', max);
    this.setFlag('fortitude.bloodBank', { ...bank, stored: 0, charged: false });
    this.setFlag('ui.bloodBank', { message: 'STORED VITALITY - restored to full health.' });
  }

  getLightningStrikeView(roomId: string = this.snake.currentRoomId): LightningStrikeState | null {
    if (!this.lightningStrike || this.lightningStrike.roomId !== roomId) {
      return null;
    }
    return { ...this.lightningStrike };
  }

  queueLightningStrikeForTest(
    roomId: string,
    position: Vector2Like,
    options: { radius?: number; ticksRemaining?: number } = {},
  ): void {
    this.lightningStrike = {
      roomId,
      x: position.x,
      y: position.y,
      radius: Math.max(0, Math.floor(options.radius ?? 0)),
      ticksRemaining: Math.max(0, Math.floor(options.ticksRemaining ?? 2)),
      phase: 'warning',
    };
  }

  private tickLightningHazardState(options: {
    roomsChanged: Set<string>;
    previousRoom: string;
  }): boolean {
    const room = this.getCurrentRoom();
    const atmosphere = this.getAtmosphereForRoom(room);
    const profile = atmosphere.gameplay.lightningProfile;
    if (!profile.enabled || atmosphere.sheltered) {
      this.lightningStrike = null;
      this.setFlag('ui.lightningStrike', undefined);
      return false;
    }

    if (this.lightningStrike && this.lightningStrike.roomId !== this.snake.currentRoomId) {
      this.lightningStrike = null;
    }

    if (!this.lightningStrike) {
      const chance = Math.max(0, profile.strikeChancePerSnakeStep ?? 0);
      if (chance <= 0 || this._rng() >= chance) {
        return false;
      }
      const target = this.chooseLightningTarget(room, profile);
      if (!target) {
        return false;
      }
      this.lightningStrike = {
        roomId: this.snake.currentRoomId,
        x: target.x,
        y: target.y,
        radius: Math.max(0, Math.floor(profile.radius)),
        ticksRemaining: Math.max(1, Math.floor(profile.telegraphTicks)),
        phase: 'warning',
      };
      this.setFlag('ui.lightningStrike', this.lightningStrike);
      return false;
    }

    if (this.lightningStrike.ticksRemaining > 0) {
      this.lightningStrike = {
        ...this.lightningStrike,
        ticksRemaining: this.lightningStrike.ticksRemaining - 1,
        phase: 'warning',
      };
      this.setFlag('ui.lightningStrike', this.lightningStrike);
      return false;
    }

    const strike = { ...this.lightningStrike, phase: 'strike' as const };
    this.lightningStrike = null;
    this.setFlag('ui.lightningStrike', strike);
    options.roomsChanged.add(strike.roomId);
    return this.resolveLightningStrike(room, profile, strike);
  }

  private chooseLightningTarget(
    room: RoomSnapshot,
    profile: NonNullable<ResolvedAtmosphereView['gameplay']['lightningProfile']>,
  ): Vector2Like | null {
    const headLocal = this.getSnakeHeadLocal();
    if (profile.targetsMetalEquipment && headLocal && this.hasLightningAttractingEquipment()) {
      return headLocal;
    }
    const enemies = profile.canHitEnemies ? this.enemies.getEnemiesInRoom(room.id) : [];
    if (enemies.length > 0 && this._rng() < 0.55) {
      return { ...enemies[Math.floor(this._rng() * enemies.length)].position };
    }
    if (profile.canHitPlayer && headLocal && this._rng() < 0.45) {
      return headLocal;
    }
    for (let attempt = 0; attempt < 24; attempt += 1) {
      const x = Math.floor(this._rng() * this.config.grid.cols);
      const y = Math.floor(this._rng() * this.config.grid.rows);
      const tile = room.layout[y]?.[x] ?? '#';
      if (tile !== '#') {
        return { x, y };
      }
    }
    return headLocal;
  }

  private resolveLightningStrike(
    room: RoomSnapshot,
    profile: NonNullable<ResolvedAtmosphereView['gameplay']['lightningProfile']>,
    strike: LightningStrikeState,
  ): boolean {
    const radius = Math.max(0, strike.radius);
    let playerDied = false;
    if (profile.canHitEnemies) {
      for (const enemy of this.enemies.getEnemiesInRoom(strike.roomId)) {
        if (!this.isWithinLightningRadius(enemy.position, strike, radius)) {
          continue;
        }
        if (profile.safeUnderCover && this.isLightningCoveredTile(room, enemy.position)) {
          continue;
        }
        const defeated = this.enemies.damageEnemyAt(
          strike.roomId,
          this.localToWorld(strike.roomId, enemy.position),
          3,
        ).defeated;
        if (defeated) {
          this.setFlag('achievement.enemyDefeated', {
            enemyId: defeated.id,
            method: 'lightning',
          });
        }
      }
    }
    const headLocal = this.getSnakeHeadLocal();
    if (
      profile.canHitPlayer &&
      headLocal &&
      this.isWithinLightningRadius(headLocal, strike, radius) &&
      !(profile.safeUnderCover && this.isLightningCoveredTile(room, headLocal))
    ) {
      playerDied = this.applyLightningDamage();
    }
    return playerDied;
  }

  private applyLightningDamage(): boolean {
    if (!this.snake.bodySegments[0] || hasCollisionInvulnerability(this.snake.flags)) {
      return false;
    }
    const result = this.applyPlayerDamage({
      amount: 1,
      source: 'lightning',
      invulnTicks: 8,
      hitSource: 'lightning',
    });
    return result.killed;
  }

  private hasLightningAttractingEquipment(): boolean {
    if (this.getFlag<boolean>('equipment.gunEnabled')) {
      return true;
    }
    for (const [, itemId] of this.inventory.getAllEquipped()) {
      const key = itemId.toLowerCase();
      if (
        key.includes('metal') ||
        key.includes('iron') ||
        key.includes('steel') ||
        key.includes('gun') ||
        key.includes('revolver') ||
        key.includes('rod') ||
        key.includes('bell')
      ) {
        return true;
      }
    }
    return false;
  }

  getSnakeHeadLocal(): Vector2Like | null {
    const head = this.snake.bodySegments[0];
    if (!head) {
      return null;
    }
    return this.worldToLocal(this.snake.currentRoomId, head);
  }

  private isWithinLightningRadius(
    position: Vector2Like,
    strike: LightningStrikeState,
    radius: number,
  ): boolean {
    return Math.abs(position.x - strike.x) <= radius && Math.abs(position.y - strike.y) <= radius;
  }

  private isLightningCoveredTile(room: RoomSnapshot, position: Vector2Like): boolean {
    const tile = room.layout[position.y]?.[position.x] ?? '#';
    return '#WETCKBPLGODRZ'.includes(tile);
  }

  private tickTemperatureState(): boolean {
    const room = this.getCurrentRoom();
    const biome = getBiomeDefinition(room.biomeId);
    const head = this.snake.bodySegments[0];
    if (!head) {
      return false;
    }
    if (this.isImmortal()) {
      this.setFlag('player.temperatureExposureMs', 0);
      this.setFlag('player.temperatureHotExposureMs', 0);
      this.setFlag('player.temperatureColdExposureMs', 0);
      this.setFlag('player.temperatureDamageProgressMs', 0);
      this.setFlag('player.temperatureHotDamageProgressMs', 0);
      this.setFlag('player.temperatureColdDamageProgressMs', 0);
      this.setFlag('player.temperatureHazard', undefined);
      this.setFlag('player.temperatureLastTickMs', Number(this.getFlag<number>('timeMs') ?? 0));
      return false;
    }
    const timeMs = Number(this.getFlag<number>('timeMs') ?? 0);
    const lastTickMs = Number(this.getFlag<number>('player.temperatureLastTickMs') ?? 0);
    const deltaMs = Math.max(0, lastTickMs > 0 ? timeMs - lastTickMs : 0);
    this.setFlag('player.temperatureLastTickMs', timeMs);
    const [roomX, roomY] = this.snake.currentRoomId.split(',').map(Number);
    const localX = head.x - roomX * this.config.grid.cols;
    const localY = head.y - roomY * this.config.grid.rows;
    const tile = room.layout[localY]?.[localX] ?? '.';
    const sheltered = 'WETCKBPLGODRZ'.includes(tile);
    const mosaicExposure =
      room.biomeId === 'mosaic-coast'
        ? (room.mosaicCoast?.exposure.find((entry) => entry.x === localX && entry.y === localY)
            ?.kind ?? 'direct-sun')
        : null;
    if (!mosaicExposure) {
      this.setFlag('mosaicCoast.exposure', undefined);
    }
    const onRelief = room.temperatureReliefs?.find(
      (relief) => relief.x === localX && relief.y === localY,
    );
    const specialGameplay = this.specialStats.getGameplayModifiers();
    const thresholdMs =
      Math.max(1000, Number(this.getFlag<number>('player.temperatureThresholdMs') ?? 10000)) *
      specialGameplay.hazardTimerScalar;
    const damageIntervalMs =
      Math.max(1000, Number(this.getFlag<number>('player.temperatureDamageIntervalMs') ?? 5000)) *
      specialGameplay.hazardTimerScalar;
    const heatResistance = Math.max(
      0,
      Number(this.getFlag<number>('equipment.heatResistance') ?? 0),
      Number(this.getFlag<number>(HELL_ESCAPE_HEAT_RESISTANCE_FLAG) ?? 0),
    );
    const coldResistance = Math.max(
      0,
      Number(this.getFlag<number>('equipment.coldResistance') ?? 0),
    );
    const resistance =
      biome.temperatureHazard === 'hot'
        ? heatResistance
        : biome.temperatureHazard === 'cold'
          ? coldResistance
          : 0;
    const [, , roomZ = 0] = this.snake.currentRoomId.split(',').map(Number);
    const peakColdRate = biome.peakColdRate ?? 0;
    const peakZThreshold = biome.peakZThreshold ?? Infinity;
    const isAtPeakCold = roomZ <= peakZThreshold && peakColdRate > 0;
    const exposureRate =
      resistance >= 1
        ? 0
        : Math.max(
            0.05,
            ((biome.temperatureRate ?? 1) + (isAtPeakCold ? peakColdRate : 0)) *
              (biome.temperatureHazard === 'hot'
                ? this.getAtmosphereForRoom(room).gameplay.heatRateScalar
                : biome.temperatureHazard === 'cold'
                  ? this.getAtmosphereForRoom(room).gameplay.coldRateScalar
                  : 1) *
              Math.max(0, 1 - resistance) *
              specialGameplay.hazardDamageScalar,
          );
    const legacyExposureMs = Math.max(
      0,
      Number(this.getFlag<number>('player.temperatureExposureMs') ?? 0),
    );
    const legacyDamageProgressMs = Math.max(
      0,
      Number(this.getFlag<number>('player.temperatureDamageProgressMs') ?? 0),
    );
    let hotExposureMs = Math.max(
      0,
      Number(
        this.getFlag<number>('player.temperatureHotExposureMs') ??
          (this.getFlag<'hot' | 'cold'>('player.temperatureHazard') === 'hot'
            ? legacyExposureMs
            : 0),
      ),
    );
    let coldExposureMs = Math.max(
      0,
      Number(
        this.getFlag<number>('player.temperatureColdExposureMs') ??
          (this.getFlag<'hot' | 'cold'>('player.temperatureHazard') === 'cold'
            ? legacyExposureMs
            : 0),
      ),
    );
    let hotDamageProgressMs = Math.max(
      0,
      Number(
        this.getFlag<number>('player.temperatureHotDamageProgressMs') ??
          (this.getFlag<'hot' | 'cold'>('player.temperatureHazard') === 'hot'
            ? legacyDamageProgressMs
            : 0),
      ),
    );
    let coldDamageProgressMs = Math.max(
      0,
      Number(
        this.getFlag<number>('player.temperatureColdDamageProgressMs') ??
          (this.getFlag<'hot' | 'cold'>('player.temperatureHazard') === 'cold'
            ? legacyDamageProgressMs
            : 0),
      ),
    );

    const neutralTemperatureShelter = this.isNeutralTemperatureShelter(room, biome);
    if (!biome.temperatureHazard || neutralTemperatureShelter) {
      const exposureRecoveryRate = neutralTemperatureShelter ? 1.5 : 2.5;
      hotExposureMs = Math.max(0, hotExposureMs - deltaMs * exposureRecoveryRate);
      coldExposureMs = Math.max(0, coldExposureMs - deltaMs * exposureRecoveryRate);
      hotDamageProgressMs = 0;
      coldDamageProgressMs = 0;
      this.syncTemperatureFlags(
        null,
        hotExposureMs,
        coldExposureMs,
        hotDamageProgressMs,
        coldDamageProgressMs,
      );
      this.setFlag('player.temperatureHazard', undefined);
      return false;
    }

    this.setFlag('player.temperatureHazard', biome.temperatureHazard);

    if (mosaicExposure) {
      this.setFlag('mosaicCoast.exposure', mosaicExposure);
      if (mosaicExposure === 'cooling') {
        hotExposureMs = Math.max(0, hotExposureMs - deltaMs * 3.5);
        hotDamageProgressMs = Math.max(0, hotDamageProgressMs - deltaMs * 2);
      } else if (mosaicExposure === 'interior') {
        hotExposureMs = Math.max(0, hotExposureMs - deltaMs * 1.25);
        hotDamageProgressMs = Math.max(0, hotDamageProgressMs - deltaMs);
      } else if (
        mosaicExposure === 'direct-sun' &&
        this.getAtmosphereForRoom(room).state.dayPhase !== 'night'
      ) {
        hotExposureMs = Math.min(thresholdMs, hotExposureMs + deltaMs * exposureRate);
        coldExposureMs = Math.max(0, coldExposureMs - deltaMs * 1.8);
        coldDamageProgressMs = Math.max(0, coldDamageProgressMs - deltaMs * 2);
        if (hotExposureMs >= thresholdMs) {
          hotDamageProgressMs += deltaMs;
        }
      }
    } else if (onRelief) {
      if (onRelief.kind === 'warm' || onRelief.kind === 'onsen') {
        coldExposureMs = Math.max(0, coldExposureMs - deltaMs * 3.5);
        coldDamageProgressMs = Math.max(0, coldDamageProgressMs - deltaMs * 2);
      }
      if (onRelief.kind === 'cool' || onRelief.kind === 'onsen') {
        hotExposureMs = Math.max(0, hotExposureMs - deltaMs * 3.5);
        hotDamageProgressMs = Math.max(0, hotDamageProgressMs - deltaMs * 2);
      }
    } else if (sheltered) {
      hotExposureMs = Math.max(0, hotExposureMs - deltaMs * 2);
      coldExposureMs = Math.max(0, coldExposureMs - deltaMs * 2);
      hotDamageProgressMs = Math.max(0, hotDamageProgressMs - deltaMs * 2);
      coldDamageProgressMs = Math.max(0, coldDamageProgressMs - deltaMs * 2);
    } else {
      if (biome.temperatureHazard === 'hot') {
        hotExposureMs = Math.min(thresholdMs, hotExposureMs + deltaMs * exposureRate);
        coldExposureMs = Math.max(0, coldExposureMs - deltaMs * 1.8);
        coldDamageProgressMs = Math.max(0, coldDamageProgressMs - deltaMs * 2);
        if (hotExposureMs >= thresholdMs) {
          hotDamageProgressMs += deltaMs;
        }
      } else {
        coldExposureMs = Math.min(thresholdMs, coldExposureMs + deltaMs * exposureRate);
        hotExposureMs = Math.max(0, hotExposureMs - deltaMs * 1.8);
        hotDamageProgressMs = Math.max(0, hotDamageProgressMs - deltaMs * 2);
        if (coldExposureMs >= thresholdMs) {
          coldDamageProgressMs += deltaMs;
        }
      }
    }

    this.syncTemperatureFlags(
      biome.temperatureHazard,
      hotExposureMs,
      coldExposureMs,
      hotDamageProgressMs,
      coldDamageProgressMs,
    );
    const exposureMs = biome.temperatureHazard === 'hot' ? hotExposureMs : coldExposureMs;
    let damageProgressMs =
      biome.temperatureHazard === 'hot' ? hotDamageProgressMs : coldDamageProgressMs;

    if (exposureMs < thresholdMs) {
      return false;
    }

    if (damageProgressMs < damageIntervalMs) {
      return false;
    }

    if (hasCollisionInvulnerability(this.snake.flags)) {
      damageProgressMs = Math.min(damageProgressMs, damageIntervalMs);
      if (biome.temperatureHazard === 'hot') hotDamageProgressMs = damageProgressMs;
      else coldDamageProgressMs = damageProgressMs;
      this.syncTemperatureFlags(
        biome.temperatureHazard,
        hotExposureMs,
        coldExposureMs,
        hotDamageProgressMs,
        coldDamageProgressMs,
      );
      return false;
    }

    const maxHealth = Number(this.getFlag<number>('player.maxHealth') ?? 3);
    let currentHealth = Number(this.getFlag<number>('player.health') ?? maxHealth);
    const previousHealth = currentHealth;
    while (damageProgressMs >= damageIntervalMs && currentHealth > 0) {
      damageProgressMs -= damageIntervalMs;
      currentHealth -= 1;
    }
    if (biome.temperatureHazard === 'hot') {
      hotDamageProgressMs = damageProgressMs;
    } else {
      coldDamageProgressMs = damageProgressMs;
    }
    this.syncTemperatureFlags(
      biome.temperatureHazard,
      hotExposureMs,
      coldExposureMs,
      hotDamageProgressMs,
      coldDamageProgressMs,
    );
    const result = this.applyPlayerDamage({
      amount: previousHealth - Math.max(0, currentHealth),
      source: `temperature:${biome.temperatureHazard}`,
      extra: { hazard: biome.temperatureHazard },
      lowHealthSource: 'temperature',
    });
    this.setFlag('ui.temperatureDamageFlash', {
      x: head.x,
      y: head.y,
      roomId: this.snake.currentRoomId,
      hazard: biome.temperatureHazard,
    });
    return result.killed;
  }

  private isNeutralTemperatureShelter(
    room: RoomSnapshot,
    biome: ReturnType<typeof getBiomeDefinition>,
  ): boolean {
    if (room.town || room.snakeMcDonalds) {
      return true;
    }
    if (room.layer?.kind === 'townInterior') {
      return true;
    }
    if (room.cave) {
      return !biome.temperatureHazard;
    }
    return false;
  }

  private syncTemperatureFlags(
    activeHazard: 'hot' | 'cold' | null,
    hotExposureMs: number,
    coldExposureMs: number,
    hotDamageProgressMs: number,
    coldDamageProgressMs: number,
  ): void {
    this.setFlag('player.temperatureHotExposureMs', Math.max(0, hotExposureMs));
    this.setFlag('player.temperatureColdExposureMs', Math.max(0, coldExposureMs));
    this.setFlag('player.temperatureHotDamageProgressMs', Math.max(0, hotDamageProgressMs));
    this.setFlag('player.temperatureColdDamageProgressMs', Math.max(0, coldDamageProgressMs));
    const activeExposure =
      activeHazard === 'hot' ? hotExposureMs : activeHazard === 'cold' ? coldExposureMs : 0;
    const activeDamage =
      activeHazard === 'hot'
        ? hotDamageProgressMs
        : activeHazard === 'cold'
          ? coldDamageProgressMs
          : 0;
    this.setFlag('player.temperatureExposureMs', Math.max(0, activeExposure));
    this.setFlag('player.temperatureDamageProgressMs', Math.max(0, activeDamage));
  }

  private tickPowerupState(): void {
    const shedCooldown = Number(this.getFlag<number>('skill.tailcraft.shedCooldown') ?? 0);
    if (shedCooldown > 0) {
      this.setFlag('skill.tailcraft.shedCooldown', shedCooldown - 1);
    }
    // Sync active state
    const active = this.powerupState;
    if (active && active.remaining > 0) {
      active.remaining -= 1;
      this.setFlag('powerup.active', {
        kind: active.kind,
        remaining: active.remaining,
        total: active.total,
      });
      // Decrement smite runtime ticks mirror flag if present
      if (active.kind === 'smite') {
        const sm = Number(this.getFlag<number>('powerup.smiteTicks') ?? 0);
        if (sm > 0) {
          this.setFlag('powerup.smiteTicks', sm - 1);
        } else {
          this.setFlag('powerup.smiteTicks', undefined);
        }
      }
    } else if (active && active.remaining <= 0) {
      // Clear state
      this.powerupState = null;
      this.setFlag('powerup.active', undefined);
      this.setFlag('powerup.smiteTicks', undefined);
    } else {
      // Ensure flag cleared when no powerup
      this.setFlag('powerup.active', undefined);
    }
  }

  private applyBulletDamage(hits: number, style?: BulletInstance['style']): boolean {
    if (!this.isLocalPlayerInWorld() || hits <= 0) {
      return false;
    }
    if (hasCollisionInvulnerability(this.snake.flags)) {
      this.setFlag('ui.questInteraction', {
        message: 'Enemy hit ignored: protection is active.',
      });
      return false;
    }
    const result = this.applyPlayerDamage({
      amount: 1,
      source: style ?? 'bullet',
      extra: { hitStyle: style ?? 'bullet', hitCount: hits },
      invulnTicks: 10,
      hitSource: style,
    });
    return result.killed;
  }

  private maybeQueueFreakJoeyEncounter(roomId: string): void {
    if (this.getFlag<boolean>('npc.freakJoey.defeated')) {
      return;
    }
    if (this.enemies.hasEnemyWithId('freak-joey')) {
      return;
    }
    const room = this.world.getRoom(roomId);
    if (room.questGiver) {
      return;
    }
    if (this.queueRelationshipEncounter(roomId)) {
      return;
    }
    if (this._rng() > 1 / 15) {
      return;
    }
    if (this.visitedRooms.size - this.lastWandererEncounterRoomCount < 5) {
      return;
    }
    const roomsVisited = Number(this.getFlag<number>('roomsVisited') ?? this.visitedRooms.size);
    const encounter = chooseWandererEncounter(this._rng, {
      roomsVisited,
      zoneTags: getRoomEncounterTags(roomId),
      biomeId: room.biomeId,
      excludedIds: this.resolvedWandererEncounters,
      history: this.wandererHistory,
    });
    if (!encounter) {
      return;
    }
    const spawn = this.findEncounterSpawn(roomId);
    if (!spawn) {
      return;
    }
    if (
      encounter.id.startsWith('goblin-') &&
      this.getFactionAlignment('goblin-camps').standing === 'violent'
    ) {
      this.enemies.spawnGoblin(roomId, spawn, encounter.name, 4, this.visitedRooms.size);
      this.lastWandererEncounterRoomCount = this.visitedRooms.size;
      this.setFlag('ui.questInteraction', {
        message: `${encounter.name} sees the old debts on you and comes in biting.`,
      });
      return;
    }
    const history = this.wandererHistory.get(encounter.id);
    this.recordWandererSeen(encounter.id);
    this.lastWandererEncounterRoomCount = this.visitedRooms.size;
    const actor = this.actors.registry.ensureWandererActor({
      actorId: actorIdForWanderer(encounter.id),
      encounterId: encounter.id,
      displayName: encounter.name,
      roomId,
      portraitId: encounter.portraitId,
      createdAtRoomNumber: roomsVisited,
    });
    this.actors.setPresence(
      actor.id,
      createActorPresence({
        roomId,
        position: spawn,
        anchor: spawn,
        wanderRadius: Math.max(this.config.grid.cols, this.config.grid.rows),
      }),
      'wanderer-encounter',
    );
    this.actors.requestGoal(actor.id, {
      kind: 'seekPlayer',
      priority: 55,
      roomId,
      reason: 'wanderer-encounter',
    });
    this.actors.setActivity(
      actor.id,
      {
        kind: 'walking',
        source: 'brain',
        startedAtRoomNumber: roomsVisited,
      },
      'wanderer-encounter',
    );
    this.setFlag('npc.randomEncounter', {
      ...encounter,
      pages: getEncounterPages(encounter, history),
      roomId,
      x: spawn.x,
      y: spawn.y,
      actorId: actor.id,
      statsNote: getEncounterStatsNote(encounter.name),
    });
    const revealAtMs = Number(this.getFlag<number>('timeMs') ?? 0);
    this.setFlag('npc.randomEncounter.revealAtMs', revealAtMs);
    this.setFlag('ui.wandererReveal', {
      x: spawn.x,
      y: spawn.y,
      roomId,
      id: encounter.id,
    });
  }

  private queueRelationshipEncounter(roomId: string): boolean {
    if (this.visitedRooms.size - this.lastWandererEncounterRoomCount < 5) {
      return false;
    }
    if (this._rng() > 1 / 12) {
      return false;
    }
    const encounter = this.relationshipController.chooseRelationshipEncounter(
      this.getRoomsVisitedCount(),
      this._rng,
    );
    if (!encounter) {
      return false;
    }
    const spawn = this.findEncounterSpawn(roomId);
    if (!spawn) {
      return false;
    }
    const state = this.relationshipController.getState(encounter.relationshipId);
    if (!state) {
      return false;
    }
    if (encounter.kind === 'hostile') {
      this.spawnRelationshipHostile(roomId, state.id, state.displayName);
      this.lastWandererEncounterRoomCount = this.visitedRooms.size;
      return true;
    }
    this.lastWandererEncounterRoomCount = this.visitedRooms.size;
    const actor = this.actors.registry.ensureRelationshipActor({
      actorId: state.actorId ?? actorIdForRelationship(state.id),
      relationshipId: state.id,
      displayName: state.displayName,
      species: state.species,
      personality: state.personality,
      factionId: state.factionId,
      homeRoomId: state.homeRoomId,
      portraitId: state.portraitId,
      stage: state.stage,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
    });
    this.actors.setPresence(
      actor.id,
      createActorPresence({
        roomId,
        position: spawn,
        anchor: spawn,
        wanderRadius: Math.max(this.config.grid.cols, this.config.grid.rows),
      }),
      'relationship-encounter',
    );
    this.actors.requestGoal(actor.id, {
      kind: 'seekPlayer',
      priority: 55,
      roomId,
      reason: 'relationship-encounter',
    });
    this.actors.setActivity(
      actor.id,
      {
        kind: 'walking',
        source: 'brain',
        startedAtRoomNumber: this.getRoomsVisitedCount(),
      },
      'relationship-encounter',
    );
    this.setFlag('npc.randomEncounter', {
      id: `relationship-${state.id}`,
      relationshipId: state.id,
      actorId: actor.id,
      kind: 'flavor',
      name: encounter.title,
      pages: encounter.pages,
      roomId,
      x: spawn.x,
      y: spawn.y,
      statsNote: `Relationship: ${state.stage}. Affection ${state.affection}, Trust ${state.trust}, Jealousy ${state.jealousy}.`,
      acceptLabel: encounter.acceptLabel,
      rejectLabel: encounter.rejectLabel,
      portraitId: state.portraitId,
      rewardScore: encounter.rewardScore,
      relationshipEncounterKind: encounter.kind,
    });
    const revealAtMs = Number(this.getFlag<number>('timeMs') ?? 0);
    this.setFlag('npc.randomEncounter.revealAtMs', revealAtMs);
    this.setFlag('ui.wandererReveal', {
      x: spawn.x,
      y: spawn.y,
      roomId,
      id: state.id,
    });
    return true;
  }

  getWandererEncounterHistory(id: string): EncounterHistoryEntry | undefined {
    const history = this.wandererHistory.get(id);
    return history ? { ...history } : undefined;
  }

  private angerNpc(
    roomId: string,
    reason: 'insult' | 'shot',
  ): { anger: number; hostility: 'friendly' | 'warning' | 'hostile' } | null {
    const room = this.world.getRoom(roomId);
    const giver = room.questGiver;
    if (!giver) {
      return null;
    }
    this.ensureActorsFromRoomContent(room, true);
    const actorId = actorIdForTownResident(`quest:${roomId}`, giver.id, 'questGiver');
    const updated = this.actors.registry.update(actorId, (actor) => {
      const anger = reason === 'shot' ? 99 : Math.min(100, actor.mood.anger + 45);
      return {
        ...actor,
        hostility: anger >= 90 || reason === 'shot' ? 'hostile' : actor.hostility,
        mood: {
          ...actor.mood,
          anger,
          trust: Math.max(-100, actor.mood.trust - (reason === 'shot' ? 25 : 10)),
        },
      };
    });
    const anger = Math.max(0, Math.min(100, Math.floor(updated?.mood.anger ?? 0)));
    const hostility: 'friendly' | 'warning' | 'hostile' =
      updated?.hostility === 'hostile' || anger >= 90
        ? 'hostile'
        : anger >= 45
          ? 'warning'
          : 'friendly';
    return { anger, hostility };
  }

  private handleGoblinCampEntered(roomId: string, room: RoomSnapshot): void {
    if (!room.goblinCamp) {
      return;
    }
    const standing = this.getFactionAlignment('goblin-camps').standing;
    this.setFlag('ui.goblinCampReveal', {
      roomId,
      name: room.goblinCamp.name,
      x: room.goblinCamp.center.x,
      y: room.goblinCamp.center.y,
      standing,
    });
    if (standing !== 'violent') {
      return;
    }
    room.goblinCamp.guards.forEach((guard, index) => {
      this.enemies.spawnGoblin(roomId, { x: guard.x, y: guard.y }, guard.name, 2, index);
    });
  }

  private isNpcInLineOfFire(
    room: ReturnType<WorldService['getRoom']>,
    origin: Vector2Like,
    direction: Vector2Like,
    target: Vector2Like,
  ): boolean {
    if (direction.x !== 0) {
      if (origin.y !== target.y) {
        return false;
      }
      if ((target.x - origin.x) * direction.x <= 0) {
        return false;
      }
    } else {
      if (origin.x !== target.x) {
        return false;
      }
      if ((target.y - origin.y) * direction.y <= 0) {
        return false;
      }
    }

    let x = origin.x + direction.x;
    let y = origin.y + direction.y;
    while (x >= 0 && x < this.config.grid.cols && y >= 0 && y < this.config.grid.rows) {
      if (room.layout[y]?.[x] === '#') {
        return false;
      }
      if (x === target.x && y === target.y) {
        return true;
      }
      x += direction.x;
      y += direction.y;
    }
    return false;
  }

  private recordWandererSeen(id: string): void {
    const current = this.wandererHistory.get(id) ?? { seen: 0, accepted: 0, rejected: 0 };
    this.wandererHistory.set(id, {
      ...current,
      seen: current.seen + 1,
    });
  }

  /**
   * Meeting the trickster in the bamboo grove is finding it, even when the
   * player hesitates instead of accepting. The flipped flag would otherwise
   * block the quest offer (isCompleted returns true) and strand the reward
   * forever, so the quest is paid out directly when no offer is in flight.
   */
  private settleTanukiShenanigansQuest(): void {
    this.setFlag('tanuki.found', true);
    const quest = this.registry.getById('tanukis-shenanigans');
    if (!quest) {
      return;
    }
    const completed = this.questController.completeQuestById(quest.id, this);
    if (!completed) {
      return;
    }
    this.emitWorldEvent({
      type: 'quest-completed',
      roomId: this.snake.currentRoomId,
      severity: 20,
      loudness: 8,
      tags: ['quest', 'completed', quest.id],
      summary: `${quest.label} was completed.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { questId: quest.id, label: quest.label },
    });
  }

  private recordWandererOutcome(id: string, accepted: boolean): void {
    const current = this.wandererHistory.get(id) ?? { seen: 0, accepted: 0, rejected: 0 };
    this.wandererHistory.set(id, {
      seen: Math.max(1, current.seen),
      accepted: current.accepted + (accepted ? 1 : 0),
      rejected: current.rejected + (accepted ? 0 : 1),
    });
  }

  private findEncounterSpawn(roomId: string): Vector2Like | null {
    const room = this.world.getRoom(roomId);
    const [roomX, roomY] = roomId.split(',').map(Number);
    const head = this.snake.bodySegments[0];
    const headLocal = head
      ? {
          x: head.x - roomX * this.config.grid.cols,
          y: head.y - roomY * this.config.grid.rows,
        }
      : { x: Math.floor(this.config.grid.cols / 2), y: Math.floor(this.config.grid.rows / 2) };
    let best: Vector2Like | null = null;
    let bestDistance = -1;
    for (let y = 1; y < this.config.grid.rows - 1; y++) {
      for (let x = 1; x < this.config.grid.cols - 1; x++) {
        if (!this.isWalkableUnoccupiedActorTile(room, { x, y })) continue;
        if (this.isPlayerBodyAtLocal(roomId, { x, y })) continue;
        if (room.apple && room.apple.x === x && room.apple.y === y) continue;
        if (room.treasure && room.treasure.x === x && room.treasure.y === y) continue;
        if (room.powerup && room.powerup.x === x && room.powerup.y === y) continue;
        if (room.questGiver && room.questGiver.x === x && room.questGiver.y === y) continue;
        const distance = Math.abs(x - headLocal.x) + Math.abs(y - headLocal.y);
        if (distance < 5) continue;
        if (distance > bestDistance) {
          bestDistance = distance;
          best = { x, y };
        }
      }
    }
    return best;
  }

  private handleFortitudeOnApple(): void {
    this.activateFortitudeInvulnerability();
    this.processFortitudeBloodBank();
  }

  private handleGrowthOnApple(roomsChanged: Set<string>): void {
    const reserve = this.getFlag<{ stored?: number }>('growth.reserveNutrition');
    const capacity = Math.max(0, Number(this.getFlag<number>('derived.nutritionCapacity') ?? 0));
    const choice = this.getFlag<{ mode?: 'growth' | 'reserve' | 'recovery' }>(
      'growth.digestiveChoice',
    );
    if (choice?.mode === 'reserve' && reserve && capacity > 0) {
      const previous = Number(reserve.stored ?? 0);
      reserve.stored = Math.min(capacity, previous + 1);
      if (reserve.stored > previous) {
        this.snake.shrinkTail(1);
        this.setFlag('growth.reserveNutrition', reserve);
        this.setFlag('ui.digestiveApplied', {
          message: `Digest: STORE — Nutrition ${reserve.stored}/${capacity}`,
        });
      }
    } else if (choice?.mode === 'recovery') {
      const maxHealth = Math.max(1, Number(this.getFlag<number>('player.maxHealth') ?? 3));
      const health = Math.max(0, Number(this.getFlag<number>('player.health') ?? maxHealth));
      if (health < maxHealth) {
        this.snake.shrinkTail(1);
        this.setFlag('player.health', Math.min(maxHealth, health + 1));
        this.setFlag('ui.digestiveApplied', { message: 'Digest: HEAL — Restored 1 heart.' });
      }
    } else if (choice?.mode === 'growth') {
      this.setFlag('ui.digestiveApplied', { message: 'Digest: GROW — Gained 1 segment.' });
    }

    if (this.getFlag<boolean>('faith.islam.iftarReady')) {
      this.snake.grow(1);
      roomsChanged.add(this.snake.currentRoomId);
      const max = Math.max(1, Number(this.getFlag<number>('player.maxHealth') ?? 3));
      const health = Math.max(0, Number(this.getFlag<number>('player.health') ?? max));
      this.setFlag('player.health', Math.min(max, health + 1));
      this.setFlag('faith.islam.fastProgress', 0);
      this.setFlag('faith.islam.iftarReady', false);
      this.setFlag('ui.iftar', { message: 'IFTAR - +1 growth and +1 heart.' });
    }

    const regrowthTicks = Number(this.getFlag<number>('growth.rapidRegrowthTicks') ?? 0);
    if (regrowthTicks > 0) {
      this.snake.grow(2);
      roomsChanged.add(this.snake.currentRoomId);
      this.setFlag('growth.rapidRegrowthTicks', undefined);
    }

    const potential = Math.max(0, Number(this.getFlag<number>('growth.ouroborosPotential') ?? 0));
    if (potential > 0) {
      const bonus = Math.min(6, potential);
      this.snake.grow(bonus);
      roomsChanged.add(this.snake.currentRoomId);
      this.setFlag('growth.ouroborosPotential', undefined);
    }

    this.setFlag('ui.skillResources', {
      digestiveMode: choice?.mode,
      nutrition: Number(reserve?.stored ?? 0),
      nutritionCapacity: capacity,
      rapidRegrowthTicks: Number(this.getFlag<number>('growth.rapidRegrowthTicks') ?? 0),
      ouroborosPotential: Number(this.getFlag<number>('growth.ouroborosPotential') ?? 0),
    });
  }

  spendSafeSnakeLengthForProgression(segments: number): number {
    const cost = Math.max(0, Math.floor(segments));
    if (this.snake.bodySegments.length - 5 < cost) return 0;
    return this.removeSafeSnakeLength(cost).removed;
  }

  triggerProgressionShockwave(radius: number, wardTicks = 0): void {
    const head = this.snake.bodySegments[0];
    if (head) this.triggerSeismicPulse(head, Math.max(0, Math.floor(radius)), new Set<string>());
    const currentWard = Number(this.getFlag<number>('fortitude.invulnerabilityTicks') ?? 0);
    this.setFlag('fortitude.invulnerabilityTicks', Math.max(currentWard, wardTicks));
  }

  cycleDigestiveMode(): {
    ok: boolean;
    mode?: 'growth' | 'reserve' | 'recovery';
    message: string;
  } {
    const choice = this.getFlag<{ mode?: 'growth' | 'reserve' | 'recovery' }>(
      'growth.digestiveChoice',
    );
    if (!choice) return { ok: false, message: 'Digestive Choice is not unlocked.' };
    const modes = ['growth', 'reserve', 'recovery'] as const;
    const currentIndex = Math.max(0, modes.indexOf(choice.mode ?? 'growth'));
    const mode = modes[(currentIndex + 1) % modes.length] ?? 'growth';
    this.setFlag('growth.digestiveChoice', { ...choice, mode });
    this.setFlag('ui.skillResources', {
      ...(this.getFlag<Record<string, unknown>>('ui.skillResources') ?? {}),
      digestiveMode: mode,
    });
    const label = mode === 'reserve' ? 'STORE' : mode === 'recovery' ? 'HEAL' : 'GROW';
    return { ok: true, mode, message: `Digest: ${label}` };
  }

  private tickIslamFast(appleEaten: boolean): void {
    if (!this.getFlag<boolean>('faith.islam.fastEnabled')) return;
    if (appleEaten) {
      this.setFlag('faith.islam.foodOpportunity', undefined);
      return;
    }
    const apple = this.apples.getSnapshot(this.snake.currentRoomId);
    const head = this.snake.bodySegments[0];
    if (!apple || !head) return;
    const local = this.worldToLocal(this.snake.currentRoomId, head);
    const distance = Math.abs(local.x - apple.position.x) + Math.abs(local.y - apple.position.y);
    const opportunity = this.getFlag<{ key?: string; close?: boolean }>(
      'faith.islam.foodOpportunity',
    );
    const key = `${apple.roomId}:${apple.position.x},${apple.position.y}:${apple.typeId}`;
    if (distance <= 1) {
      this.setFlag('faith.islam.foodOpportunity', { key, close: true });
      return;
    }
    if (opportunity?.key === key && opportunity.close) {
      const progress = Math.min(
        3,
        Math.max(0, Number(this.getFlag<number>('faith.islam.fastProgress') ?? 0)) + 1,
      );
      this.setFlag('faith.islam.fastProgress', progress);
      this.setFlag('faith.islam.foodOpportunity', { key, close: false });
      if (progress >= 3) this.setFlag('faith.islam.iftarReady', true);
      this.setFlag('ui.fastProgress', {
        message: progress >= 3 ? 'IFTAR READY' : `FAST ${progress}/3`,
      });
    }
  }

  private processFortitudeBloodBank(): void {
    const bank = this.getFlag<{
      stored?: number;
      capacity?: number;
      charged?: boolean;
    }>('fortitude.bloodBank');
    if (!bank || bank.charged) return;
    const capacity = Math.max(
      1,
      Number(this.getFlag<number>('derived.storedVitalityCapacity') ?? bank.capacity ?? 1),
    );
    const stored = Math.min(capacity, (bank.stored ?? 0) + 1);
    bank.stored = stored;
    bank.charged = stored >= capacity;
    this.setFlag('fortitude.bloodBank', bank);
    this.setFlag('ui.bloodBank', {
      message: bank.charged ? 'STORED VITALITY READY' : `STORED VITALITY ${stored}/${capacity}`,
    });
  }

  private activateFortitudeInvulnerability(): void {
    const base = this.getFlag<{ enabled?: boolean; duration?: number }>(
      'fortitude.invulnerability',
    );
    if (!base) {
      // Still allow equipment-only bonus to have no effect without a base
      // invulnerability flag; so early return if no base present
      return;
    }
    const bonus =
      (this.getFlag<number>('fortitude.invulnerabilityBonus') ?? 0) +
      (this.getFlag<number>('equipment.invulnerabilityBonus') ?? 0);
    const derivedDuration = this.getFlag<number>('derived.wardDuration');
    const duration = Math.max(0, (derivedDuration ?? base.duration ?? 0) + bonus);
    if (duration <= 0) {
      return;
    }
    const current = this.getFlag<number>('fortitude.invulnerabilityTicks') ?? 0;
    const updated = Math.max(current, duration + 1);
    this.setFlag('fortitude.invulnerabilityTicks', updated);
  }

  private grantPostDeathInvulnerability(): void {
    this.grantUnifiedInvulnerability(POST_DEATH_INVULNERABILITY_TICKS + 1);
    this.setGhostSource('revival', true);
    this.syncGhostVisualFlag();
    this.setFlag('ui.drowning', undefined);
  }

  private getUnifiedInvulnerabilityTicks(): number {
    return getUnifiedProtectionTicks(this.snake.flags);
  }

  private grantUnifiedInvulnerability(ticks: number): void {
    this.setFlag(
      'fortitude.invulnerabilityTicks',
      Math.max(this.getUnifiedInvulnerabilityTicks(), Math.max(0, Math.floor(ticks))),
    );
    this.setFlag('player.bulletInvulnTicks', undefined);
  }

  private tryFortitudePhoenix(
    outcome: SnakeStepOutcome | { status: 'dead'; reason: StepResult['deathReason'] },
    roomsChanged: Set<string>,
    previousRoomId: string,
  ): boolean {
    if (this.hasWardForDeath(outcome.reason)) {
      return false;
    }
    const state = this.getFlag<{ charges?: number }>('fortitude.phoenix');
    const eqCharges = this.getFlag<number>('equipment.phoenixCharges') ?? 0;
    const charges = (state?.charges ?? 0) + eqCharges;
    if (charges <= 0) {
      return false;
    }

    const originalReason = outcome.reason ?? 'unknown';
    const healthBefore = Number(this.getFlag<number>('player.health') ?? 0);
    const collisionEntity = this.getCollisionEntityDebug(originalReason);
    this.emitNonTerminalDeathLifecycle(originalReason, collisionEntity);
    getDebugBus()?.emit({
      type: 'rescue.available',
      category: 'snake',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        source: 'phoenix',
        reason: originalReason,
        livesBefore: charges,
      },
    });
    getDebugBus()?.emit({
      type: 'rescue.selected',
      category: 'snake',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        source: 'phoenix',
        reason: originalReason,
      },
    });

    if ((state?.charges ?? 0) > 0) {
      const remaining = (state?.charges ?? 0) - 1;
      this.setFlag('fortitude.phoenix', { ...state, charges: remaining });
    } else {
      this.setFlag('equipment.phoenixCharges', Math.max(0, eqCharges - 1));
      this.consumeEquippedPhoenixItem();
    }
    this.snake.restorePreviousSnapshot();
    const maxHealth = Number(this.getFlag<number>('player.maxHealth') ?? 3);
    this.setFlag('player.health', maxHealth);
    this.grantPostDeathInvulnerability();
    this.setFlag('ui.healthRevealed', true);
    roomsChanged.add(previousRoomId);
    this.setFlag('fortitude.phoenixTriggered', { reason: originalReason });
    this.setFlag('traversal.manualResumePending', true);
    this.emitPlayerRevivalEvent(originalReason, 'phoenix');
    getDebugBus()?.emit({
      type: 'snake.revived',
      category: 'snake',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        source: 'phoenix',
        consumedChargeType: (state?.charges ?? 0) > 0 ? 'skill-phoenix' : 'equipment-phoenix',
        reason: originalReason,
        originalDeathReason: originalReason,
        healthBefore,
        healthAfter: maxHealth,
        health: maxHealth,
        maxHealth,
        livesBefore: charges,
        livesAfter: Math.max(0, charges - 1),
        skillPhoenixCharges: this.getFlag<{ charges?: number }>('fortitude.phoenix')?.charges ?? 0,
        equipmentPhoenixCharges: this.getFlag<number>('equipment.phoenixCharges') ?? 0,
        room: this.snake.currentRoomId,
        revivePosition: this.snake.bodySegments[0],
        reviveDirection: this.snake.directionVector,
        collisionEntity,
      },
    });
    getDebugBus()?.emit({
      type: 'game.continued',
      category: 'game',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        source: 'phoenix',
        reason: originalReason,
        roomId: this.snake.currentRoomId,
      },
    });

    const base = this.getFlag<{ duration?: number }>('fortitude.invulnerability');
    const bonus = this.getFlag<number>('fortitude.invulnerabilityBonus') ?? 0;
    if (base && (base.duration ?? 0) + bonus > 0) {
      const current = this.getFlag<number>('fortitude.invulnerabilityTicks') ?? 0;
      const refreshed = Math.max(current, (base.duration ?? 0) + bonus + 1);
      this.setFlag('fortitude.invulnerabilityTicks', refreshed);
    }

    return true;
  }

  reviveAfterExtraLife(reason?: string | null): void {
    const originalReason = reason ?? 'unknown';
    const healthBefore = Number(this.getFlag<number>('player.health') ?? 0);
    const collisionEntity = this.getCollisionEntityDebug(originalReason);
    this.snake.restorePreviousSnapshot();
    const growthLength = this.getFlag<number>('growth.pendingRevivalLength');
    if (growthLength !== undefined && this.getSnakeLength() > growthLength)
      this.snake.shrinkTail(this.getSnakeLength() - growthLength);
    this.setFlag('growth.pendingRevivalLength', undefined);
    const maxHealth = Number(this.getFlag<number>('player.maxHealth') ?? 3);
    this.setFlag('player.health', maxHealth);
    this.grantPostDeathInvulnerability();
    this.setFlag('ui.healthRevealed', true);
    this.setFlag('fortitude.phoenixTriggered', undefined);
    this.setFlag('traversal.manualResumePending', true);
    this.emitPlayerRevivalEvent(originalReason, 'extra-life');
    getDebugBus()?.emit({
      type: 'snake.revived',
      category: 'snake',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        source: 'extra-life',
        consumedChargeType: 'extra-life',
        reason: originalReason,
        originalDeathReason: originalReason,
        healthBefore,
        healthAfter: maxHealth,
        health: maxHealth,
        maxHealth,
        room: this.snake.currentRoomId,
        revivePosition: this.snake.bodySegments[0],
        reviveDirection: this.snake.directionVector,
        collisionEntity,
      },
    });
    getDebugBus()?.emit({
      type: 'game.continued',
      category: 'game',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        source: 'extra-life',
        reason: originalReason,
        roomId: this.snake.currentRoomId,
      },
    });
  }

  private emitNonTerminalDeathLifecycle(
    deathReason: StepResult['deathReason'] | string,
    collisionEntity: CollisionEntityDebug,
  ): void {
    const deathPosition = this.getFlag<Record<string, unknown>>('internal.lastDeathPosition');
    getDebugBus()?.emit({
      type: 'snake.collision',
      category: 'snake',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        collisionTarget: deathReason,
        collisionEntity,
        deathReason,
        roomId: this.snake.currentRoomId,
        deathPosition,
      },
    });
    getDebugBus()?.emit({
      type: 'snake.died',
      category: 'snake',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        reason: deathReason,
        roomId: this.snake.currentRoomId,
        snakeLength: this.getSnakeLength(),
        score: this.getScore(),
        deathPosition,
      },
    });
    getDebugBus()?.emit({
      type: 'death.resolution_started',
      category: 'game',
      verbosity: 'normal',
      roomId: this.snake.currentRoomId,
      data: {
        reason: deathReason,
        roomId: this.snake.currentRoomId,
        collisionEntity,
      },
    });
  }

  private emitPlayerRevivalEvent(reason: string, source: string): void {
    this.emitWorldEvent({
      type: 'player-revival',
      roomId: this.snake.currentRoomId,
      severity: 50,
      loudness: 25,
      tags: ['player', 'revival', source, reason],
      summary: `The snake revived after ${reason}.`,
      createdAtRoomNumber: this.getRoomsVisitedCount(),
      data: { reason, source },
    });
  }

  canReturnFromManualResumePause(): boolean {
    if (!this.getFlag<boolean>('traversal.manualResumePending')) return false;
    const room = this.getCurrentRoom();
    return Boolean(
      room.layer || room.cave || this.getFlag<string>('traversal.ladderReturnRoomId') === room.id,
    );
  }

  returnFromManualResumePause(): { ok: boolean; reason?: string } {
    if (!this.canReturnFromManualResumePause())
      return { ok: false, reason: 'There is no entrance to return through right now.' };
    const roomId = this.snake.currentRoomId;
    if (this.getCurrentRoom().layer) return this.exitCurrentLayer(new Set(), 'interaction');
    const caveRuntime = this.getFlag<CaveRuntimeState>('caves.active');
    if (caveRuntime && roomId === caveRuntime.caveId) {
      this.cavesRuntime.exit(new Set([caveRuntime.caveId, caveRuntime.parentRoomId]), 'manual');
      return { ok: true };
    }
    const previousRoomId = this.getFlag<{ roomId: string }>('internal.previousSnapshot')?.roomId;
    const previous = previousRoomId && parseCoordinateRoomId(previousRoomId);
    const current = parseCoordinateRoomId(roomId);
    if (!previous || !current || previous.z === current.z)
      return { ok: false, reason: 'There is no entrance to return through right now.' };
    this.snake.restorePreviousSnapshot();
    this.handlePlayerRoomTransition(roomId, this.snake.currentRoomId, {
      mode: 'snake',
      direction: this.snake.directionVector,
    });
    this.setFlag('traversal.manualResumePending', true);
    this.setFlag('traversal.ladderReturnRoomId', undefined);
    this.setFlag('ui.questInteraction', { message: 'You step back through the ladder.' });
    return { ok: true };
  }

  private consumeEquippedPhoenixItem(): void {
    for (const [slot, itemId] of this.inventory.getAllEquipped()) {
      const item = getItem(itemId);
      const charges = item?.kind === 'equipment' ? (item.modifiers?.phoenixCharges ?? 0) : 0;
      if (charges <= 0) {
        continue;
      }
      this.inventory.removeItem(itemId, 1);
      this.inventory.unequip(slot);
      this.setFlag('equipment.itemPhoenixConsumed', { itemId, slot });
      return;
    }
  }

  private hydrateMomentumConfig(): void {
    const contributions = Object.entries(this.snake.flags)
      .filter(([key]) => key.startsWith('momentum.config.'))
      .map(([, value]) => value)
      .filter(
        (value): value is Record<string, unknown> => Boolean(value) && typeof value === 'object',
      );

    if (contributions.length === 0) {
      this.momentumConfig = createDefaultMomentumConfig();
      return;
    }

    let enabled = false;

    let baseMaxStacks: number | null = null;
    let maxStacksBonus = 0;
    let baseGain: number | null = null;
    let gainBonus = 0;
    let baseDecayDelay: number | null = null;
    let decayDelayBonus = 0;
    let baseDecayLoss: number | null = null;
    let decayLossBonus = 0;
    let baseTurnRetention: number | null = null;
    let turnRetentionBonus = 0;
    let baseTurnForgiveness: number | null = null;
    let turnForgivenessBonus = 0;
    let baseSurgeThreshold: number | null = null;
    let surgeThresholdBonus = 0;
    let baseSurgeDuration: number | null = null;
    let surgeDurationBonus = 0;
    let baseSurgeCooldown: number | null = null;
    let surgeCooldownBonus = 0;
    let baseSurgeConsume: number | null = null;
    let surgeConsumeBonus = 0;
    let baseSurgeInvuln: number | null = null;
    let surgeInvulnBonus = 0;
    let basePhaseTicks: number | null = null;
    let phaseTicksBonus = 0;
    let baseScorePerStack: number | null = null;
    let scorePerStackBonus = 0;
    let baseSurgeScore: number | null = null;
    let surgeScoreBonus = 0;
    let baseTrailTicks: number | null = null;
    let trailTicksBonus = 0;
    let baseTrailScore: number | null = null;
    let trailScoreBonus = 0;

    for (const contribution of contributions) {
      if ((contribution as { enabled?: boolean }).enabled) {
        enabled = true;
      }

      const maxStacksValue = (contribution as { maxStacks?: unknown }).maxStacks;
      if (typeof maxStacksValue === 'number') {
        baseMaxStacks = Math.max(baseMaxStacks ?? maxStacksValue, maxStacksValue);
      }
      const maxStacksBonusValue = (contribution as { maxStacksBonus?: unknown }).maxStacksBonus;
      if (typeof maxStacksBonusValue === 'number') {
        maxStacksBonus += maxStacksBonusValue;
      }

      const gainValue = (contribution as { baseGain?: unknown }).baseGain;
      if (typeof gainValue === 'number') {
        baseGain = Math.max(baseGain ?? gainValue, gainValue);
      }
      const gainBonusValue = (contribution as { gainBonus?: unknown }).gainBonus;
      if (typeof gainBonusValue === 'number') {
        gainBonus += gainBonusValue;
      }

      const decayDelayValue = (contribution as { decayDelay?: unknown }).decayDelay;
      if (typeof decayDelayValue === 'number') {
        baseDecayDelay = Math.max(baseDecayDelay ?? decayDelayValue, decayDelayValue);
      }
      const decayDelayBonusValue = (contribution as { decayDelayBonus?: unknown }).decayDelayBonus;
      if (typeof decayDelayBonusValue === 'number') {
        decayDelayBonus += decayDelayBonusValue;
      }

      const decayLossValue = (contribution as { decayLoss?: unknown }).decayLoss;
      if (typeof decayLossValue === 'number') {
        baseDecayLoss = Math.max(baseDecayLoss ?? decayLossValue, decayLossValue);
      }
      const decayLossBonusValue = (contribution as { decayLossBonus?: unknown }).decayLossBonus;
      if (typeof decayLossBonusValue === 'number') {
        decayLossBonus += decayLossBonusValue;
      }

      const turnRetentionValue = (contribution as { turnRetention?: unknown }).turnRetention;
      if (typeof turnRetentionValue === 'number') {
        baseTurnRetention = Math.max(baseTurnRetention ?? turnRetentionValue, turnRetentionValue);
      }
      const turnRetentionBonusValue = (contribution as { turnRetentionBonus?: unknown })
        .turnRetentionBonus;
      if (typeof turnRetentionBonusValue === 'number') {
        turnRetentionBonus += turnRetentionBonusValue;
      }

      const turnForgivenessValue = (contribution as { turnForgiveness?: unknown }).turnForgiveness;
      if (typeof turnForgivenessValue === 'number') {
        baseTurnForgiveness = Math.max(
          baseTurnForgiveness ?? turnForgivenessValue,
          turnForgivenessValue,
        );
      }
      const turnForgivenessBonusValue = (contribution as { turnForgivenessBonus?: unknown })
        .turnForgivenessBonus;
      if (typeof turnForgivenessBonusValue === 'number') {
        turnForgivenessBonus += turnForgivenessBonusValue;
      }

      const surgeThresholdValue = (contribution as { surgeThreshold?: unknown }).surgeThreshold;
      if (typeof surgeThresholdValue === 'number') {
        baseSurgeThreshold = Math.max(
          baseSurgeThreshold ?? surgeThresholdValue,
          surgeThresholdValue,
        );
      }
      const surgeThresholdBonusValue = (contribution as { surgeThresholdBonus?: unknown })
        .surgeThresholdBonus;
      if (typeof surgeThresholdBonusValue === 'number') {
        surgeThresholdBonus += surgeThresholdBonusValue;
      }

      const surgeDurationValue = (contribution as { surgeDuration?: unknown }).surgeDuration;
      if (typeof surgeDurationValue === 'number') {
        baseSurgeDuration = Math.max(baseSurgeDuration ?? surgeDurationValue, surgeDurationValue);
      }
      const surgeDurationBonusValue = (contribution as { surgeDurationBonus?: unknown })
        .surgeDurationBonus;
      if (typeof surgeDurationBonusValue === 'number') {
        surgeDurationBonus += surgeDurationBonusValue;
      }

      const surgeCooldownValue = (contribution as { surgeCooldown?: unknown }).surgeCooldown;
      if (typeof surgeCooldownValue === 'number') {
        baseSurgeCooldown = Math.max(baseSurgeCooldown ?? surgeCooldownValue, surgeCooldownValue);
      }
      const surgeCooldownBonusValue = (contribution as { surgeCooldownBonus?: unknown })
        .surgeCooldownBonus;
      if (typeof surgeCooldownBonusValue === 'number') {
        surgeCooldownBonus += surgeCooldownBonusValue;
      }

      const surgeConsumeValue = (contribution as { surgeConsume?: unknown }).surgeConsume;
      if (typeof surgeConsumeValue === 'number') {
        baseSurgeConsume = Math.max(baseSurgeConsume ?? surgeConsumeValue, surgeConsumeValue);
      }
      const surgeConsumeBonusValue = (contribution as { surgeConsumeBonus?: unknown })
        .surgeConsumeBonus;
      if (typeof surgeConsumeBonusValue === 'number') {
        surgeConsumeBonus += surgeConsumeBonusValue;
      }

      const surgeInvulnValue = (contribution as { surgeInvulnerability?: unknown })
        .surgeInvulnerability;
      if (typeof surgeInvulnValue === 'number') {
        baseSurgeInvuln = Math.max(baseSurgeInvuln ?? surgeInvulnValue, surgeInvulnValue);
      }
      const surgeInvulnBonusValue = (contribution as { surgeInvulnerabilityBonus?: unknown })
        .surgeInvulnerabilityBonus;
      if (typeof surgeInvulnBonusValue === 'number') {
        surgeInvulnBonus += surgeInvulnBonusValue;
      }

      const phaseTicksValue = (contribution as { phaseTicksOnSurge?: unknown }).phaseTicksOnSurge;
      if (typeof phaseTicksValue === 'number') {
        basePhaseTicks = Math.max(basePhaseTicks ?? phaseTicksValue, phaseTicksValue);
      }
      const phaseTicksBonusValue = (contribution as { phaseTicksOnSurgeBonus?: unknown })
        .phaseTicksOnSurgeBonus;
      if (typeof phaseTicksBonusValue === 'number') {
        phaseTicksBonus += phaseTicksBonusValue;
      }

      const scorePerStackValue = (contribution as { scorePerStack?: unknown }).scorePerStack;
      if (typeof scorePerStackValue === 'number') {
        baseScorePerStack = Math.max(baseScorePerStack ?? scorePerStackValue, scorePerStackValue);
      }
      const scorePerStackBonusValue = (contribution as { scorePerStackBonus?: unknown })
        .scorePerStackBonus;
      if (typeof scorePerStackBonusValue === 'number') {
        scorePerStackBonus += scorePerStackBonusValue;
      }

      const surgeScoreValue = (contribution as { surgeScore?: unknown }).surgeScore;
      if (typeof surgeScoreValue === 'number') {
        baseSurgeScore = Math.max(baseSurgeScore ?? surgeScoreValue, surgeScoreValue);
      }
      const surgeScoreBonusValue = (contribution as { surgeScoreBonus?: unknown }).surgeScoreBonus;
      if (typeof surgeScoreBonusValue === 'number') {
        surgeScoreBonus += surgeScoreBonusValue;
      }

      const trailTicksValue = (contribution as { trailTicks?: unknown }).trailTicks;
      if (typeof trailTicksValue === 'number') {
        baseTrailTicks = Math.max(baseTrailTicks ?? trailTicksValue, trailTicksValue);
      }
      const trailTicksBonusValue = (contribution as { trailTicksBonus?: unknown }).trailTicksBonus;
      if (typeof trailTicksBonusValue === 'number') {
        trailTicksBonus += trailTicksBonusValue;
      }

      const trailScoreValue = (contribution as { trailScorePerTick?: unknown }).trailScorePerTick;
      if (typeof trailScoreValue === 'number') {
        baseTrailScore = Math.max(baseTrailScore ?? trailScoreValue, trailScoreValue);
      }
      const trailScoreBonusValue = (contribution as { trailScorePerTickBonus?: unknown })
        .trailScorePerTickBonus;
      if (typeof trailScoreBonusValue === 'number') {
        trailScoreBonus += trailScoreBonusValue;
      }
    }

    const config = createDefaultMomentumConfig();
    config.enabled = enabled;

    const gainBase = baseGain ?? (enabled ? 1 : 0);
    config.gainPerTick = Math.max(0, gainBase + gainBonus);

    let maxStacks = baseMaxStacks ?? (enabled ? 5 : 0);
    maxStacks = Math.max(0, maxStacks + maxStacksBonus);
    config.maxStacks = Math.round(maxStacks);

    const decayDelayBase = baseDecayDelay ?? (enabled ? 4 : 0);
    config.decayDelay = Math.max(0, Math.round(decayDelayBase + decayDelayBonus));

    const decayLossBase = baseDecayLoss ?? (enabled ? 1 : 0);
    config.decayLoss = Math.max(0, decayLossBase + decayLossBonus);

    const turnRetentionBase = baseTurnRetention ?? (enabled ? 0.25 : 0);
    config.turnRetention = Math.max(0, Math.min(1, turnRetentionBase + turnRetentionBonus));

    const turnForgivenessBase = baseTurnForgiveness ?? 0;
    config.turnForgiveness = Math.max(0, Math.round(turnForgivenessBase + turnForgivenessBonus));

    let surgeThreshold =
      baseSurgeThreshold ?? (config.maxStacks > 0 ? config.maxStacks : Number.POSITIVE_INFINITY);
    surgeThreshold += surgeThresholdBonus;
    if (surgeThreshold <= 0) {
      surgeThreshold = Number.POSITIVE_INFINITY;
    }
    config.surgeThreshold = surgeThreshold;

    const surgeDurationBase = baseSurgeDuration ?? 0;
    config.surgeDuration = Math.max(0, Math.round(surgeDurationBase + surgeDurationBonus));

    const surgeCooldownBase = baseSurgeCooldown ?? 0;
    config.surgeCooldown = Math.max(0, Math.round(surgeCooldownBase + surgeCooldownBonus));

    const surgeConsumeBase = baseSurgeConsume ?? (config.maxStacks > 0 ? 1 : 0);
    config.surgeConsume = Math.max(0, Math.round(surgeConsumeBase + surgeConsumeBonus));

    const surgeInvulnBase = baseSurgeInvuln ?? 0;
    config.surgeInvulnerability = Math.max(0, Math.round(surgeInvulnBase + surgeInvulnBonus));

    const phaseTicksBase = basePhaseTicks ?? 0;
    config.phaseTicksOnSurge = Math.max(0, Math.round(phaseTicksBase + phaseTicksBonus));

    const scorePerStackBase = baseScorePerStack ?? 0;
    config.scorePerStack = Math.max(0, scorePerStackBase + scorePerStackBonus);

    const surgeScoreBase = baseSurgeScore ?? 0;
    config.surgeScore = Math.max(0, Math.round(surgeScoreBase + surgeScoreBonus));

    const trailTicksBase = baseTrailTicks ?? 0;
    config.trailTicks = Math.max(0, Math.round(trailTicksBase + trailTicksBonus));

    const trailScoreBase = baseTrailScore ?? 0;
    config.trailScorePerTick = Math.max(0, Math.round(trailScoreBase + trailScoreBonus));

    this.momentumConfig = config;
  }

  private ensureMomentumState(): MomentumRuntimeState {
    return this.momentumState;
  }

  private syncMomentumFlags(): void {
    const state = this.momentumState;
    if (
      !this.momentumConfig.enabled &&
      state.stacks === 0 &&
      state.surgeTicks === 0 &&
      state.phasingTicks === 0 &&
      state.trailTicks === 0
    ) {
      this.setFlag('momentum.state', undefined);
    } else {
      this.setFlag('momentum.state', {
        stacks: state.stacks,
        surgeTicks: state.surgeTicks,
        cooldown: state.surgeCooldown,
      });
    }

    if (state.phasingTicks > 0) {
      this.setFlag('momentum.phasingTicks', state.phasingTicks);
    } else {
      this.setFlag('momentum.phasingTicks', undefined);
    }

    if (state.trailTicks > 0) {
      this.setFlag('momentum.trailActive', state.trailTicks);
    } else {
      this.setFlag('momentum.trailActive', undefined);
    }
  }

  tryActivateManualSurge(): { ok: boolean; message: string } {
    const manual = this.getFlag<{ manualSurge?: boolean; manualCost?: number }>(
      'momentum.config.overclock',
    );
    if (!manual?.manualSurge) return { ok: false, message: 'Unlock Overclock first.' };
    this.hydrateMomentumConfig();
    const state = this.ensureMomentumState();
    const cost = Math.max(1, Math.floor(manual.manualCost ?? 3));
    if (state.surgeTicks > 0) return { ok: false, message: 'Surge is already active.' };
    if (state.surgeCooldown > 0) {
      return { ok: false, message: `Surge cooldown: ${state.surgeCooldown} steps.` };
    }
    if (state.stacks < cost) {
      return { ok: false, message: `Manual Surge needs ${cost} Momentum.` };
    }
    state.surgeStartedAtFull = state.stacks >= this.momentumConfig.maxStacks;
    state.stacks -= cost;
    state.surgeTicks = Math.max(1, this.momentumConfig.surgeDuration);
    state.surgeCooldown = this.momentumConfig.surgeCooldown;
    state.endlessExtensions = 0;
    const phaseGrant =
      this.momentumConfig.phaseTicksOnSurge + this.momentumConfig.surgeInvulnerability;
    state.phasingTicks = Math.max(state.phasingTicks, phaseGrant);
    this.setFlag('momentum.surgeTriggered', {
      roomId: this.snake.currentRoomId,
      stacks: state.stacks,
      duration: state.surgeTicks,
      manual: true,
    });
    this.syncMomentumFlags();
    return { ok: true, message: `Manual Surge: spent ${cost} Momentum.` };
  }

  private handleMomentumStep(_previousDirection: Vector2Like, currentDirection: Vector2Like): void {
    const config = this.momentumConfig;
    const state = this.ensureMomentumState();
    if (!config.enabled) {
      return;
    }

    const moving = currentDirection.x !== 0 || currentDirection.y !== 0;
    const prev = state.previousDirection;
    const turned =
      Boolean(prev) && (prev!.x !== currentDirection.x || prev!.y !== currentDirection.y);

    if (state.surgeTicks > 0 && turned && this.getFlag('momentum.hardTurn')) {
      const fullRelease =
        state.surgeStartedAtFull && Boolean(this.getFlag('momentum.kineticRelease'));
      const hardTurn = this.getFlag<{ radius?: number }>('momentum.hardTurn');
      const kinetic = this.getFlag<{ radius?: number; wardTicks?: number }>(
        'momentum.kineticRelease',
      );
      const radius = fullRelease ? (kinetic?.radius ?? 4) : (hardTurn?.radius ?? 2);
      const head = this.snake.bodySegments[0];
      if (head) this.triggerSeismicPulse(head, radius, new Set<string>());
      if (fullRelease) {
        const ward = Math.max(0, kinetic?.wardTicks ?? 4);
        const currentWard = Number(this.getFlag<number>('fortitude.invulnerabilityTicks') ?? 0);
        this.setFlag('fortitude.invulnerabilityTicks', Math.max(currentWard, ward));
      }
      state.surgeTicks = 0;
      state.surgeStartedAtFull = false;
      this.setFlag('ui.momentumImpact', { radius, fullRelease });
    } else if (state.surgeTicks > 0 && moving && !turned) {
      const endless = this.getFlag<{ enabled?: boolean; maxExtensions?: number }>(
        'momentum.config.endlessRoad',
      );
      const maximum = Math.max(0, endless?.maxExtensions ?? 0);
      if (endless?.enabled && state.endlessExtensions < maximum) {
        state.surgeTicks += 1;
        state.endlessExtensions += 1;
        this.setFlag('ui.endlessRoadExtended', { extensions: state.endlessExtensions });
      }
    }

    if (moving && (!turned || state.forgivenessTimer > 0)) {
      state.stacks += config.gainPerTick;
      state.decayTimer = config.decayDelay;
      if (state.forgivenessTimer > 0) {
        state.forgivenessTimer -= 1;
      }
    } else if (turned) {
      const retention = Math.max(0, Math.min(1, config.turnRetention));
      state.stacks = Math.floor(state.stacks * retention);
      state.decayTimer = config.decayDelay;
      if (config.turnForgiveness > 0) {
        state.forgivenessTimer = Math.max(state.forgivenessTimer, config.turnForgiveness);
      }
      if (config.trailTicks > 0) {
        state.trailTicks = Math.max(state.trailTicks, config.trailTicks);
      }
    }

    if (moving) {
      state.previousDirection = { ...currentDirection };
    }

    if (state.stacks > config.maxStacks) {
      state.stacks = config.maxStacks;
    }
    if (state.stacks < 0) {
      state.stacks = 0;
    }

    const manualImpact = Boolean(
      this.getFlag<{ manualSurge?: boolean }>('momentum.config.overclock')?.manualSurge,
    );
    if (
      !manualImpact &&
      config.surgeThreshold !== Number.POSITIVE_INFINITY &&
      state.stacks >= config.surgeThreshold &&
      (config.surgeDuration > 0 || config.phaseTicksOnSurge > 0 || config.surgeInvulnerability > 0)
    ) {
      if (state.surgeCooldown <= 0) {
        state.surgeStartedAtFull = state.stacks >= config.maxStacks;
        state.endlessExtensions = 0;
        state.surgeTicks = config.surgeDuration;
        state.surgeCooldown = config.surgeCooldown;
        if (config.surgeConsume > 0) {
          state.stacks = Math.max(0, state.stacks - config.surgeConsume);
        }
        const phaseGrant = config.phaseTicksOnSurge + config.surgeInvulnerability;
        if (phaseGrant > 0) {
          state.phasingTicks = Math.max(state.phasingTicks, phaseGrant);
        }
        if (config.surgeScore > 0) {
          this.addScore(config.surgeScore, 'combo');
        }
        this.setFlag('momentum.surgeTriggered', {
          roomId: this.snake.currentRoomId,
          stacks: state.stacks,
          duration: state.surgeTicks,
        });
      }
    }

    this.syncMomentumFlags();
  }

  private tickMomentumState(): void {
    const config = this.momentumConfig;
    const state = this.ensureMomentumState();

    if (!config.enabled) {
      if (
        state.stacks !== 0 ||
        state.surgeTicks !== 0 ||
        state.phasingTicks !== 0 ||
        state.trailTicks !== 0
      ) {
        this.momentumState = createDefaultMomentumState();
        this.syncMomentumFlags();
      }
      return;
    }

    if (state.decayTimer > 0) {
      state.decayTimer -= 1;
    } else if (config.decayLoss > 0 && state.stacks > 0) {
      state.stacks = Math.max(0, state.stacks - config.decayLoss);
      state.decayTimer = config.decayDelay;
    }

    if (state.surgeCooldown > 0) {
      state.surgeCooldown -= 1;
    }

    if (state.surgeTicks > 0) {
      state.surgeTicks -= 1;
      if (state.surgeTicks <= 0) {
        this.setFlag('momentum.surgeTriggered', undefined);
      }
    }

    if (state.phasingTicks > 0) {
      state.phasingTicks -= 1;
    }

    if (state.forgivenessTimer > 0) {
      state.forgivenessTimer -= 1;
    }

    if (state.trailTicks > 0) {
      state.trailTicks -= 1;
      if (config.trailScorePerTick > 0) {
        this.addScore(config.trailScorePerTick, 'trail');
      }
    }

    if (state.stacks < 0) {
      state.stacks = 0;
    }
    if (state.stacks > config.maxStacks) {
      state.stacks = config.maxStacks;
    }

    this.syncMomentumFlags();
  }

  private shiftRoomId(roomId: string, axisX: number, axisY: number): string | null {
    if (axisX === 0 && axisY === 0) {
      return null;
    }
    const [roomX, roomY, roomZ = '0'] = roomId.split(',');
    const nextX = Number(roomX) + axisX;
    const nextY = Number(roomY) + axisY;
    if (!Number.isFinite(nextX) || !Number.isFinite(nextY)) {
      return null;
    }
    return `${nextX},${nextY},${roomZ}`;
  }
  private handlePredationOnHunt(
    roomsChanged: Set<string>,
    head: Vector2Like | undefined,
  ): { score: number; growth: number } {
    const config = this.predationConfig;
    if (!config.enabled) {
      return { score: 0, growth: 0 };
    }

    this.setFlag('predation.rendConsumed', undefined);
    this.setFlag('predation.apexTriggered', undefined);

    const state = this.ensurePredationState();
    const quickWindow = config.quickEatWindow;
    const quickEligible = quickWindow > 0 && state.ticksSinceLastApple <= quickWindow;
    const maxStacks = Math.max(config.maxStacks, state.stacks + Math.max(config.stackGain, 1));
    let stackGain = Math.max(1, config.stackGain);
    if (quickEligible && config.bonusStacksOnQuickEat > 0) {
      stackGain += config.bonusStacksOnQuickEat;
    }

    state.ticksSinceLastApple = 0;
    state.stacks = Math.min(maxStacks, state.stacks + stackGain);
    state.timer = config.window;
    state.decayHold = config.decayHold;
    state.lastRoomId = this.snake.currentRoomId;

    if (config.scentDuration > 0) {
      state.scentTicks = config.scentDuration;
    }

    const bonus = { score: 0, growth: 0 };

    if (config.scorePerStack > 0 && state.stacks > 0) {
      const scoreGain = Math.ceil(applyStackDiminishingReturns(config.scorePerStack, state.stacks));
      if (scoreGain > 0) {
        this.addScore(scoreGain, 'combo');
        bonus.score += scoreGain;
      }
    }

    if (config.rend.enabled) {
      const maxCharges = Math.max(0, config.rend.maxCharges);
      if (state.stacks >= config.rend.gainThreshold && maxCharges > 0) {
        state.rendCharges = Math.min(maxCharges, state.rendCharges + 1);
      }
      if (
        state.rendCharges > 0 &&
        (config.rend.scorePerCharge > 0 || config.rend.growthPerCharge > 0)
      ) {
        state.rendCharges -= 1;
        if (config.rend.scorePerCharge > 0) {
          this.addScore(config.rend.scorePerCharge);
          bonus.score += config.rend.scorePerCharge;
        }
        if (config.rend.growthPerCharge > 0) {
          for (let i = 0; i < config.rend.growthPerCharge; i += 1) {
            this.snake.grow(1);
          }
          bonus.growth += config.rend.growthPerCharge;
          roomsChanged.add(this.snake.currentRoomId);
        }
        this.setFlag('predation.rendConsumed', {
          roomId: this.snake.currentRoomId,
          head: head ? { x: head.x, y: head.y } : undefined,
        });
      }
    }

    const frenzyAvailable =
      Number.isFinite(config.frenzyThreshold) && state.stacks >= config.frenzyThreshold;
    if (frenzyAvailable && config.frenzyDuration > 0 && state.frenzyTicks <= 0) {
      state.frenzyTicks = config.frenzyDuration;
      this.setFlag('predation.frenzyTriggered', {
        roomId: this.snake.currentRoomId,
        stacks: state.stacks,
      });
    }

    if (
      config.apex.enabled &&
      state.frenzyTicks > 0 &&
      state.stacks >= config.apex.requiredStacks &&
      state.apexCooldown <= 0
    ) {
      state.apexCooldown = config.apex.cooldown;
      if (config.apex.score > 0) {
        this.addScore(config.apex.score);
        bonus.score += config.apex.score;
      }
      if (config.apex.growth > 0) {
        for (let i = 0; i < config.apex.growth; i += 1) {
          this.snake.grow(1);
        }
        bonus.growth += config.apex.growth;
        roomsChanged.add(this.snake.currentRoomId);
      }
      state.stacks = Math.max(0, state.stacks - config.apex.requiredStacks);
      this.setFlag('predation.apexTriggered', {
        roomId: this.snake.currentRoomId,
        stacks: state.stacks,
      });
    }

    this.syncPredationFlags();
    return bonus;
  }

  private tickAmbushPreparation(): void {
    if (!this.getFlag('predator.stillHunter')) return;
    const direction = this.snake.directionVector;
    const previous = this.getFlag<Vector2Like>('predator.ambushDirection');
    const clean = Boolean(previous && previous.x === direction.x && previous.y === direction.y);
    const steps = clean ? Number(this.getFlag<number>('predator.ambushSteps') ?? 0) + 1 : 1;
    this.setFlag('predator.ambushDirection', { ...direction });
    this.setFlag('predator.ambushSteps', steps);
    if (steps >= 6 && !this.getFlag('predator.ambushReady')) {
      this.setFlag('predator.ambushReady', true);
      this.setFlag('ui.ambushReady', { message: 'AMBUSH READY' });
    }
  }
  private resetPredation(): void {
    this.predationConfig = createDefaultPredationConfig();
    this.predationState = createDefaultPredationState();
    this.predationState.lastRoomId = this.snake.currentRoomId;
    this.syncPredationFlags();
    this.setFlag('predation.scentTicks', undefined);
    this.setFlag('predation.frenzyTriggered', undefined);
    this.setFlag('predation.rendConsumed', undefined);
    this.setFlag('predation.apexTriggered', undefined);
  }

  private hydratePredationConfig(): void {
    const contributions = Object.entries(this.snake.flags)
      .filter(([key]) => key.startsWith('predation.config.'))
      .map(([, value]) => value)
      .filter(
        (value): value is Record<string, unknown> => Boolean(value) && typeof value === 'object',
      );

    if (contributions.length === 0) {
      this.predationConfig = createDefaultPredationConfig();
      this.syncPredationFlags();
      return;
    }

    let enabled = false;
    let baseWindow = 0;
    let windowBonus = 0;
    let baseDecayHold = 0;
    let decayHoldBonus = 0;
    let decayStep = 1;
    let decayStepBonus = 0;
    let baseMaxStacks = 0;
    let maxStacksBonus = 0;
    let stackGain = 1;
    let stackGainBonus = 0;
    let baseScorePerStack = 0;
    let scorePerStackBonus = 0;
    let baseQuickWindow = 0;
    let quickWindowBonus = 0;
    let bonusStacksOnQuick = 0;
    let stackGainOnRoomEnter = 0;
    let scentDuration = 0;

    let frenzyThresholdBase = Number.POSITIVE_INFINITY;
    let frenzyThresholdBonus = 0;
    let frenzyDurationBase = 0;
    let frenzyDurationBonus = 0;
    let frenzyScoreBonus = 0;

    let rendEnabled = false;
    let rendGainThreshold = Number.POSITIVE_INFINITY;
    let rendMaxChargesBase = 0;
    let rendMaxChargesBonus = 0;
    let rendGrowthPerCharge = 0;
    let rendScorePerCharge = 0;

    let apexEnabled = false;
    let apexRequiredStacks = Number.POSITIVE_INFINITY;
    let apexScore = 0;
    let apexGrowth = 0;
    let apexCooldown = 0;

    for (const contribution of contributions) {
      if ((contribution as { enabled?: boolean }).enabled) {
        enabled = true;
      }

      const windowValue = (contribution as { window?: unknown }).window;
      if (typeof windowValue === 'number' && windowValue > baseWindow) {
        baseWindow = windowValue;
      }
      const windowBonusValue = (contribution as { windowBonus?: unknown }).windowBonus;
      if (typeof windowBonusValue === 'number') {
        windowBonus += windowBonusValue;
      }

      const decayHoldValue = (contribution as { decayHold?: unknown }).decayHold;
      if (typeof decayHoldValue === 'number' && decayHoldValue > baseDecayHold) {
        baseDecayHold = decayHoldValue;
      }
      const decayHoldBonusValue = (contribution as { decayHoldBonus?: unknown }).decayHoldBonus;
      if (typeof decayHoldBonusValue === 'number') {
        decayHoldBonus += decayHoldBonusValue;
      }

      const decayStepValue = (contribution as { decayStep?: unknown }).decayStep;
      if (typeof decayStepValue === 'number' && decayStepValue > 0) {
        decayStep = Math.max(decayStep, Math.floor(decayStepValue));
      }
      const decayStepBonusValue = (contribution as { decayStepBonus?: unknown }).decayStepBonus;
      if (typeof decayStepBonusValue === 'number') {
        decayStepBonus += decayStepBonusValue;
      }

      const stackGainValue = (contribution as { stackGain?: unknown }).stackGain;
      if (typeof stackGainValue === 'number' && stackGainValue > stackGain) {
        stackGain = stackGainValue;
      }
      const stackGainBonusValue = (contribution as { stackGainBonus?: unknown }).stackGainBonus;
      if (typeof stackGainBonusValue === 'number') {
        stackGainBonus += stackGainBonusValue;
      }

      const maxStacksValue = (contribution as { maxStacks?: unknown }).maxStacks;
      if (typeof maxStacksValue === 'number' && maxStacksValue > baseMaxStacks) {
        baseMaxStacks = maxStacksValue;
      }
      const maxStacksBonusValue = (contribution as { maxStacksBonus?: unknown }).maxStacksBonus;
      if (typeof maxStacksBonusValue === 'number') {
        maxStacksBonus += maxStacksBonusValue;
      }

      const scorePerStackValue = (contribution as { scorePerStack?: unknown }).scorePerStack;
      if (typeof scorePerStackValue === 'number') {
        baseScorePerStack += scorePerStackValue;
      }
      const scorePerStackBonusValue = (contribution as { scorePerStackBonus?: unknown })
        .scorePerStackBonus;
      if (typeof scorePerStackBonusValue === 'number') {
        scorePerStackBonus += scorePerStackBonusValue;
      }

      const quickEatWindowValue = (contribution as { quickEatWindow?: unknown }).quickEatWindow;
      if (typeof quickEatWindowValue === 'number' && quickEatWindowValue > baseQuickWindow) {
        baseQuickWindow = quickEatWindowValue;
      }
      const quickEatWindowBonusValue = (contribution as { quickEatWindowBonus?: unknown })
        .quickEatWindowBonus;
      if (typeof quickEatWindowBonusValue === 'number') {
        quickWindowBonus += quickEatWindowBonusValue;
      }

      const bonusStacksValue = (contribution as { bonusStacksOnQuickEat?: unknown })
        .bonusStacksOnQuickEat;
      if (typeof bonusStacksValue === 'number') {
        bonusStacksOnQuick += bonusStacksValue;
      }

      const stackGainOnRoomEnterValue = (contribution as { stackGainOnRoomEnter?: unknown })
        .stackGainOnRoomEnter;
      if (typeof stackGainOnRoomEnterValue === 'number') {
        stackGainOnRoomEnter += stackGainOnRoomEnterValue;
      }

      const scentDurationValue = (contribution as { scentDuration?: unknown }).scentDuration;
      if (typeof scentDurationValue === 'number' && scentDurationValue > scentDuration) {
        scentDuration = scentDurationValue;
      }

      const frenzyValue = (contribution as { frenzy?: unknown }).frenzy;
      if (frenzyValue && typeof frenzyValue === 'object') {
        const frenzy = frenzyValue as Record<string, unknown>;
        const threshold = frenzy.threshold;
        if (typeof threshold === 'number' && threshold < frenzyThresholdBase) {
          frenzyThresholdBase = threshold;
        }
        const thresholdBonus = frenzy.thresholdBonus;
        if (typeof thresholdBonus === 'number') {
          frenzyThresholdBonus += thresholdBonus;
        }
        const duration = frenzy.duration;
        if (typeof duration === 'number' && duration > frenzyDurationBase) {
          frenzyDurationBase = duration;
        }
        const durationBonus = frenzy.durationBonus;
        if (typeof durationBonus === 'number') {
          frenzyDurationBonus += durationBonus;
        }
        const scoreBonus = frenzy.scoreBonus;
        if (typeof scoreBonus === 'number') {
          frenzyScoreBonus += scoreBonus;
        }
      }

      const rendValue = (contribution as { rend?: unknown }).rend;
      if (rendValue && typeof rendValue === 'object') {
        const rend = rendValue as Record<string, unknown>;
        if (rend.enabled === true) {
          rendEnabled = true;
        }
        const gainThreshold = rend.gainThreshold;
        if (typeof gainThreshold === 'number' && gainThreshold < rendGainThreshold) {
          rendGainThreshold = gainThreshold;
        }
        const maxCharges = rend.maxCharges;
        if (typeof maxCharges === 'number' && maxCharges > rendMaxChargesBase) {
          rendMaxChargesBase = maxCharges;
        }
        const maxChargesBonusValue = rend.maxChargesBonus;
        if (typeof maxChargesBonusValue === 'number') {
          rendMaxChargesBonus += maxChargesBonusValue;
        }
        const growthPerCharge = rend.growthPerCharge;
        if (typeof growthPerCharge === 'number' && growthPerCharge > rendGrowthPerCharge) {
          rendGrowthPerCharge = growthPerCharge;
        }
        const scorePerChargeValue = rend.scorePerCharge;
        if (typeof scorePerChargeValue === 'number' && scorePerChargeValue > rendScorePerCharge) {
          rendScorePerCharge = scorePerChargeValue;
        }
      }

      const apexValue = (contribution as { apex?: unknown }).apex;
      if (apexValue && typeof apexValue === 'object') {
        const apex = apexValue as Record<string, unknown>;
        apexEnabled = true;
        const requiredStacks = apex.requiredStacks;
        if (typeof requiredStacks === 'number' && requiredStacks < apexRequiredStacks) {
          apexRequiredStacks = requiredStacks;
        }
        const apexScoreValue = apex.score;
        if (typeof apexScoreValue === 'number' && apexScoreValue > apexScore) {
          apexScore = apexScoreValue;
        }
        const apexGrowthValue = apex.growth;
        if (typeof apexGrowthValue === 'number' && apexGrowthValue > apexGrowth) {
          apexGrowth = apexGrowthValue;
        }
        const apexCooldownValue = apex.cooldown;
        if (typeof apexCooldownValue === 'number' && apexCooldownValue > apexCooldown) {
          apexCooldown = apexCooldownValue;
        }
      }
    }

    const config = createDefaultPredationConfig();
    config.enabled =
      enabled || baseWindow > 0 || baseScorePerStack > 0 || rendEnabled || apexEnabled;

    config.window = Math.max(0, Math.round(baseWindow + windowBonus));
    config.decayHold = Math.max(0, Math.round(baseDecayHold + decayHoldBonus));
    config.decayStep = Math.max(1, Math.round(decayStep + decayStepBonus));
    config.maxStacks = Math.max(0, Math.floor(baseMaxStacks + maxStacksBonus));
    config.stackGain = Math.max(1, Math.floor(stackGain + stackGainBonus));
    config.scorePerStack = Math.max(0, baseScorePerStack + scorePerStackBonus);
    config.quickEatWindow = Math.max(0, Math.round(baseQuickWindow + quickWindowBonus));
    config.bonusStacksOnQuickEat = Math.max(0, Math.floor(bonusStacksOnQuick));
    config.stackGainOnRoomEnter = Math.max(0, Math.floor(stackGainOnRoomEnter));
    config.scentDuration = Math.max(0, Math.round(scentDuration));

    const frenzyThreshold = frenzyThresholdBase + frenzyThresholdBonus;
    if (Number.isFinite(frenzyThreshold) && frenzyThreshold > 0) {
      config.frenzyThreshold = Math.max(1, Math.round(frenzyThreshold));
      config.frenzyDuration = Math.max(0, Math.round(frenzyDurationBase + frenzyDurationBonus));
      config.frenzyScoreBonus = Math.max(0, frenzyScoreBonus);
    }

    if (rendEnabled) {
      config.rend.enabled = true;
      config.rend.gainThreshold = Math.max(
        1,
        Math.round(Number.isFinite(rendGainThreshold) ? rendGainThreshold : 2),
      );
      config.rend.maxCharges = Math.max(0, Math.floor(rendMaxChargesBase + rendMaxChargesBonus));
      config.rend.growthPerCharge = Math.max(0, Math.floor(rendGrowthPerCharge));
      config.rend.scorePerCharge = Math.max(0, rendScorePerCharge);
    }

    if (apexEnabled) {
      config.apex.enabled = true;
      config.apex.requiredStacks = Math.max(
        1,
        Math.round(Number.isFinite(apexRequiredStacks) ? apexRequiredStacks : 6),
      );
      config.apex.score = Math.max(0, apexScore);
      config.apex.growth = Math.max(0, Math.floor(apexGrowth));
      config.apex.cooldown = Math.max(0, Math.round(apexCooldown));
    }

    if (config.maxStacks === 0 && config.enabled) {
      config.maxStacks = 1;
    }

    this.predationConfig = config;
    this.syncPredationFlags();
  }

  private ensurePredationState(): PredationRuntimeState {
    if (!this.predationState.lastRoomId) {
      this.predationState.lastRoomId = this.snake.currentRoomId;
    }
    return this.predationState;
  }

  private syncPredationFlags(): void {
    const state = this.predationState;
    const config = this.predationConfig;

    if (
      !config.enabled &&
      state.stacks === 0 &&
      state.rendCharges === 0 &&
      state.frenzyTicks === 0 &&
      state.scentTicks === 0
    ) {
      this.setFlag('predation.state', undefined);
      this.setFlag('predation.scentTicks', undefined);
      this.setFlag('predation.frenzyActive', undefined);
      return;
    }

    this.setFlag('predation.state', {
      stacks: state.stacks,
      timer: state.timer,
      decayHold: state.decayHold,
      frenzyTicks: state.frenzyTicks,
      frenzyCooldown: state.frenzyCooldown,
      rendCharges: state.rendCharges,
      apexCooldown: state.apexCooldown,
      scentTicks: state.scentTicks,
    });

    if (state.scentTicks > 0) {
      this.setFlag('predation.scentTicks', state.scentTicks);
    } else {
      this.setFlag('predation.scentTicks', undefined);
    }

    if (state.frenzyTicks > 0) {
      this.setFlag('predation.frenzyActive', state.frenzyTicks);
    } else {
      this.setFlag('predation.frenzyActive', undefined);
    }
  }

  private tickPredationTimers(): void {
    const config = this.predationConfig;
    const state = this.ensurePredationState();

    if (config.enabled && state.frenzyTicks > 0 && config.frenzyScoreBonus > 0) {
      this.addScore(config.frenzyScoreBonus, 'frenzy');
    }

    if (!config.enabled) {
      if (
        state.stacks !== 0 ||
        state.rendCharges !== 0 ||
        state.frenzyTicks !== 0 ||
        state.scentTicks !== 0
      ) {
        this.predationState = createDefaultPredationState();
        this.predationState.lastRoomId = this.snake.currentRoomId;
        this.syncPredationFlags();
      }
      return;
    }

    state.ticksSinceLastApple = Math.min(state.ticksSinceLastApple + 1, Number.MAX_SAFE_INTEGER);

    if (state.frenzyTicks > 0) {
      state.frenzyTicks -= 1;
    } else if (state.frenzyCooldown > 0) {
      state.frenzyCooldown -= 1;
    }

    if (state.apexCooldown > 0) {
      state.apexCooldown -= 1;
    }

    if (state.scentTicks > 0) {
      state.scentTicks -= 1;
    }

    if (state.stacks <= 0) {
      state.timer = 0;
      state.decayHold = 0;
      this.syncPredationFlags();
      return;
    }

    if (state.timer > 0) {
      state.timer -= 1;
      this.syncPredationFlags();
      return;
    }

    if (state.decayHold > 0) {
      state.decayHold -= 1;
      this.syncPredationFlags();
      return;
    }

    const loss = Math.max(1, config.decayStep);
    state.stacks = Math.max(0, state.stacks - loss);
    if (state.stacks > 0) {
      state.timer = config.window;
      state.decayHold = config.decayHold;
    } else {
      state.timer = 0;
      state.decayHold = 0;
      state.frenzyTicks = 0;
      this.setFlag('predation.frenzyActive', undefined);
    }

    this.syncPredationFlags();
  }
  private applyMasonry(
    lastTail: { x: number; y: number; roomId?: string },
    snake: readonly Vector2Like[],
    roomsChanged: Set<string>,
  ): void {
    const info = this.resolveRoomPosition(lastTail);
    if (!info) {
      return;
    }
    const { roomId, localX, localY } = info;
    if (this.isSnakeOccupying(lastTail, snake)) {
      return;
    }
    const room = this.world.getRoom(roomId);
    const tile = room.layout[localY]?.[localX];
    if (!tile || tile === '#' || tile === '%' || tile === 'H') {
      return;
    }
    if (room.apple && room.apple.x === localX && room.apple.y === localY) {
      this.world.setApple(roomId, undefined);
    }
    if (this.setRoomTile(roomId, localX, localY, '%')) {
      roomsChanged.add(roomId);
      // Notify the scene to track this block's creation time for crumbling animation
      this.setFlag('ui.masonryBlockCreated', { x: lastTail.x, y: lastTail.y, roomId });
    }
  }

  /**
   * Returns true if the given tile is a masonry building block.
   * Masonry blocks act like walls for entities but crumble after a short time
   * and can be passed through by the snake itself.
   */
  isMasonryBlock(tile: string): boolean {
    return tile === '%';
  }

  /**
   * Returns true if the tile is a wall or masonry block.
   * Used for entity collision checks.
   */
  isSolidTile(tile: string): boolean {
    return tile === '#' || tile === '%';
  }

  private applyFaultLine(head: Vector2Like, roomsChanged: Set<string>): void {
    const info = this.resolveRoomPosition(head);
    if (!info) {
      return;
    }
    const { roomId, localY } = info;
    const room = this.world.getRoom(roomId);
    const row = room.layout[localY];
    if (!row) {
      return;
    }
    const chars = row.split('');
    let changed = false;
    for (let x = 0; x < chars.length; x++) {
      if (chars[x] === '#') {
        chars[x] = '.';
        changed = true;
      }
    }
    if (changed) {
      room.layout[localY] = chars.join('');
      roomsChanged.add(roomId);
      // UI: horizontal sweep at the affected row
      this.setFlag('ui.faultLine', { roomId, y: localY });
    }
  }

  private triggerSeismicPulse(head: Vector2Like, radius: number, roomsChanged: Set<string>): void {
    if (radius <= 0) {
      return;
    }
    const info = this.resolveRoomPosition(head);
    if (!info) {
      return;
    }
    const { roomId, localX, localY } = info;
    const room = this.world.getRoom(roomId);
    let changed = false;
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const targetX = localX + dx;
        const targetY = localY + dy;
        if (
          targetX < 0 ||
          targetX >= this.config.grid.cols ||
          targetY < 0 ||
          targetY >= this.config.grid.rows
        ) {
          continue;
        }
        const tile = room.layout[targetY]?.[targetX];
        if (tile !== '#') {
          continue;
        }
        if (this.setRoomTile(roomId, targetX, targetY, '.')) {
          changed = true;
        }
      }
    }
    if (changed) {
      roomsChanged.add(roomId);
      // UI: seismic pulse burst at head position
      this.setFlag('ui.seismicPulse', { x: head.x, y: head.y, roomId, radius });
    }
  }

  private triggerCollapseControl(
    head: Vector2Like,
    snake: readonly Vector2Like[],
    roomsChanged: Set<string>,
  ): void {
    const info = this.resolveRoomPosition(head);
    if (!info) {
      return;
    }
    const { roomId, localX, localY } = info;
    const room = this.world.getRoom(roomId);
    const offsets: Vector2Like[] = [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: 1 },
      { x: 0, y: -1 },
    ];
    let changed = false;
    for (const offset of offsets) {
      const targetX = localX + offset.x;
      const targetY = localY + offset.y;
      const worldPos = { x: head.x + offset.x, y: head.y + offset.y };
      if (
        targetX < 0 ||
        targetX >= this.config.grid.cols ||
        targetY < 0 ||
        targetY >= this.config.grid.rows ||
        this.isSnakeOccupying(worldPos, snake)
      ) {
        continue;
      }
      const tile = room.layout[targetY]?.[targetX];
      if (!tile || tile === '#' || tile === 'H') {
        continue;
      }
      if (room.apple && room.apple.x === targetX && room.apple.y === targetY) {
        this.world.setApple(roomId, undefined);
      }
      if (this.setRoomTile(roomId, targetX, targetY, '#')) {
        changed = true;
      }
    }
    if (changed) {
      roomsChanged.add(roomId);
      // UI: construction sparks at head
      this.setFlag('ui.collapseControl', { x: head.x, y: head.y, roomId });
    }
  }

  private handleWallEaten(
    info: { x: number; y: number; roomId: string },
    roomsChanged: Set<string>,
  ): void {
    roomsChanged.add(info.roomId);
    const reward = this.getFlag<{ score?: number; growth?: number }>('geometry.worldEaterReward');
    const bonusScore = reward?.score ?? 1;
    const bonusGrowth = reward?.growth ?? 0;
    if (bonusScore !== 0) {
      this.addScore(bonusScore, 'worldEater');
    }
    if (bonusGrowth > 0) {
      this.snake.grow(bonusGrowth);
    }
    // UI: debris burst
    this.setFlag('ui.wallChomp', { x: info.x, y: info.y, roomId: info.roomId });
  }

  private rechargeTerraShield(): void {
    const shield = this.getFlag<{ charges: number; max?: number; recharge?: number }>(
      'geometry.terraShield',
    );
    if (!shield) {
      return;
    }
    const max = shield.max ?? shield.charges;
    if (shield.charges >= max) {
      return;
    }
    const recharge = shield.recharge ?? 1;
    const updated = {
      charges: Math.min(max, shield.charges + recharge),
      max,
      recharge,
    };
    this.setFlag('geometry.terraShield', updated);
  }

  resolveRoomPosition(position: { x: number; y: number; roomId?: string }): {
    roomId: string;
    localX: number;
    localY: number;
  } | null {
    const roomId = position.roomId ?? this.getRoomIdForPosition(position);
    const [roomX, roomY] = this.parseRoomCoordinates(roomId);
    const localX = position.x - roomX * this.config.grid.cols;
    const localY = position.y - roomY * this.config.grid.rows;
    if (
      localX < 0 ||
      localY < 0 ||
      localX >= this.config.grid.cols ||
      localY >= this.config.grid.rows
    ) {
      return null;
    }
    return { roomId, localX, localY };
  }

  private setRoomTile(roomId: string, localX: number, localY: number, tile: string): boolean {
    const room = this.world.getRoom(roomId);
    const row = room.layout[localY];
    if (!row || row[localX] === undefined || row[localX] === tile) {
      return false;
    }
    const chars = row.split('');
    chars[localX] = tile;
    room.layout[localY] = chars.join('');
    return true;
  }

  private isSnakeOccupying(position: Vector2Like, snake: readonly Vector2Like[]): boolean {
    return snake.some((segment) => segment.x === position.x && segment.y === position.y);
  }

  private getRoomIdForPosition(position: Vector2Like): string {
    if (!this.isCoordinateRoomId(this.snake.currentRoomId)) {
      return this.snake.currentRoomId;
    }
    const roomX = Math.floor(position.x / this.config.grid.cols);
    const roomY = Math.floor(position.y / this.config.grid.rows);
    const [, , roomZ = '0'] = this.snake.currentRoomId.split(',');
    return `${roomX},${roomY},${roomZ}`;
  }

  // === EMOTICON SYSTEM ===
  private initializeStartingEmoticon(): void {
    const startingEmoticon = ALL_EMOTICON_IDS[(this._rng() * ALL_EMOTICON_IDS.length) | 0];
    this.setFlag('emoticons.owned', [startingEmoticon]);
    this.setFlag('emoticons.active', null);
  }

  getEmoticonState(): { owned: string[]; active: string | null } {
    const owned = this.getFlag<string[]>('emoticons.owned') ?? [];
    const active = this.getFlag<string>('emoticons.active') ?? null;
    return { owned, active };
  }

  setActiveEmoticon(id: string): void {
    const owned = this.getFlag<string[]>('emoticons.owned') ?? [];
    if (!owned.includes(id)) {
      return;
    }
    this.setFlag('emoticons.active', owned.includes(id) ? id : null);
  }

  purchaseEmoticon(id: string): boolean {
    const owned = this.getFlag<string[]>('emoticons.owned') ?? [];
    if (owned.includes(id)) {
      return false;
    }
    const newOwned = [...owned, id];
    this.setFlag('emoticons.owned', newOwned);
    return true;
  }
}

function nextSoulReveal(actor: Actor): { key: ActorSoulRevealKey; text: string } | null {
  const soul = actor.soul;
  if (!soul) {
    return null;
  }
  const revealOrder: Array<{ key: ActorSoulRevealKey; text?: string }> = [
    { key: 'wound', text: soul.wound },
    { key: 'insecurity', text: soul.insecurity },
    { key: 'contradiction', text: soul.contradiction },
    { key: 'secret', text: soul.secret },
  ];
  const reveal = revealOrder.find((entry) => entry.text && !soul.revealed[entry.key]);
  return reveal?.text ? { key: reveal.key, text: reveal.text } : null;
}

function socialTieLine(
  actorName: string,
  link: ActorSocialLink,
  targetName = 'someone nearby',
): string {
  switch (link.relationship) {
    case 'family':
      return `${actorName} admits ${targetName} is family, which makes every public disaster personal.`;
    case 'rival':
      return `${actorName} says ${targetName} is a rival, then pretends that was not the main fact of the day.`;
    case 'creditor':
      return `${actorName} says ${targetName} is owed something. The word "something" does work here.`;
    case 'debtor':
      return `${actorName} says ${targetName} owes them, spiritually or financially. Possibly both.`;
    case 'lover':
    case 'spouse':
    case 'ex':
      return `${actorName} names ${targetName} carefully, like a cup already cracked.`;
    default:
      return `${actorName} says ${targetName} matters around here.`;
  }
}

function formatActorRumorLine(actorName: string, summary: string): string {
  const lines = [
    `${actorName} says, "People are saying this: ${summary}"`,
    `${actorName} lowers their voice. "The current rumor is simple: ${summary}"`,
    `${actorName} says the room has been chewing on this: ${summary}`,
    `${actorName} says, "I did not invent this rumor. I am only delivering it: ${summary}"`,
  ];
  return lines[Math.floor(Math.random() * lines.length)]!;
}

function formatActorKingLoreLine(
  actorName: string,
  place: string,
  institution: string,
  opinion?: string,
): string {
  const tone =
    opinion === 'loyal'
      ? 'with the careful pride of someone watched by a portrait'
      : opinion === 'mocking'
        ? 'like the crown is a joke with teeth'
        : opinion === 'bitter'
          ? 'like the sentence has old blood in it'
          : 'carefully';
  const lines = [
    `${actorName} speaks ${tone}: "The King reached ${place} through ${institution}. The official version leaves things out."`,
    `${actorName} says, "Ask ${institution} about ${place}. Then ask why the royal records disagree."`,
    `${actorName} says the King's story bends around ${place}, and ${institution} knows where it bent first.`,
    `${actorName} says, "The crown calls it order. Around ${place}, people remember it differently."`,
  ];
  return lines[Math.floor(Math.random() * lines.length)]!;
}

function formatLorePlace(place?: string): string {
  if (!place) return 'the old road';
  if (/^-?\d+,-?\d+,-?\d+$/.test(place) || place.includes(':')) {
    return 'this district';
  }
  return place;
}

function townRumorKindForModernRumor(
  rumor: Rumor,
): 'crime' | 'romance' | 'marriage' | 'divorce' | 'guild' | 'heroic' | 'weird' {
  if (rumor.tags.includes('marriage')) return 'marriage';
  if (rumor.tags.includes('divorce')) return 'divorce';
  if (rumor.type === 'romance') return 'romance';
  if (rumor.tags.includes('guild') || rumor.factionIds.includes('thieves-guild')) return 'guild';
  if (rumor.type === 'crime') return 'crime';
  if (rumor.tags.includes('heroic')) return 'heroic';
  return 'weird';
}

function rumorToWorldRumor(rumor: Rumor): WorldRumor {
  return {
    id: rumor.id,
    eventId: rumor.sourceEventId ?? rumor.id,
    roomId: rumor.roomId,
    townId: rumor.townId,
    summary: rumor.summary,
    tags: [...rumor.tags, rumor.type, rumor.sourceKind],
    severity: rumor.severity,
    createdAtRoomNumber: rumor.createdAt,
    heardByActorIds: [...rumor.knownByActorIds],
    truthLevel: rumor.truthLevel,
    exaggeration: rumor.exaggeration,
    sourceKind: rumor.sourceKind,
    public: rumor.public,
  };
}

function factionRelationForCurrentEvent(
  event: FactionCurrentEvent,
): ActorFactionConversationState['relation'] {
  if (event.phase === 'resolved') return 'neutral';
  switch (event.type) {
    case 'raid-active':
      return 'war';
    case 'raid-warning':
    case 'raid-aftermath':
    case 'skirmish':
      return 'skirmishing';
    case 'guard-crackdown':
    case 'market-shutdown':
      return event.severity >= 55 ? 'hostile' : 'tense';
    case 'inspection':
    case 'debt-collection':
    case 'trade-dispute':
    case 'guild-exposure':
      return 'tense';
    default:
      return event.severity >= 45 ? 'tense' : 'neutral';
  }
}

function conversationSocialRelationshipFor(
  actor: Actor,
  target: Actor,
): ActorSocialLink['relationship'] {
  if (actor.factionId && target.factionId && actor.factionId !== target.factionId) {
    return stableHash(`${actor.id}:rival:${target.id}`) % 3 === 0 ? 'rival' : 'factionAlly';
  }
  if (actor.role === 'shopkeeper' && target.role === 'guard') return 'creditor';
  if (actor.role === 'guard' && target.role === 'shopkeeper') return 'debtor';
  if (actor.personality.includes('romantic') && target.personality.includes('romantic')) {
    return stableHash(`${actor.id}:ex:${target.id}`) % 4 === 0 ? 'ex' : 'friend';
  }
  const roll = stableHash(`${actor.id}->${target.id}`) % 8;
  if (roll === 0) return 'family';
  if (roll === 1) return 'rival';
  if (roll === 2) return 'creditor';
  if (roll === 3) return 'debtor';
  if (roll === 4) return 'ex';
  return 'friend';
}

function reciprocalSocialRelationship(
  relationship: ActorSocialLink['relationship'],
): ActorSocialLink['relationship'] {
  switch (relationship) {
    case 'creditor':
      return 'debtor';
    case 'debtor':
      return 'creditor';
    case 'boss':
      return 'friend';
    default:
      return relationship;
  }
}

function stableHash(value: string): number {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) | 0;
  }
  return Math.abs(hash);
}

function summarizeActorMoodForJournal(actor: Actor): string {
  if (actor.hostility === 'hostile') return 'hostile';
  if (actor.mood.anger >= 60) return 'angry';
  if (actor.mood.fear >= 60) return 'afraid';
  if (actor.mood.grief >= 55) return 'grieving';
  if (actor.mood.affection >= 55) return 'fond';
  if (actor.mood.curiosity >= 55) return 'curious';
  if (actor.mood.trust >= 50) return 'trusting';
  return 'neutral';
}

function socialGriefFor(relationship: ActorSocialLink['relationship']): number {
  switch (relationship) {
    case 'family':
    case 'lover':
    case 'spouse':
      return 28;
    case 'friend':
      return 16;
    case 'rival':
      return 4;
    default:
      return 10;
  }
}

function socialAngerFor(relationship: ActorSocialLink['relationship']): number {
  switch (relationship) {
    case 'family':
    case 'lover':
    case 'spouse':
      return 24;
    case 'rival':
      return 6;
    case 'creditor':
    case 'debtor':
      return 14;
    default:
      return 10;
  }
}

function measureDebugTextBytes(value: string): number {
  return new TextEncoder().encode(value).length;
}
