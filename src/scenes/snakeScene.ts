import { DiscoveryDisplay } from '../ui/discoveryDisplay.js';
import { feedKey, phone } from '../inventory/discoveries.js';
import { developer, horseLicense, donation } from '../dlc/store.js';
import { lines as studioLines } from '../dlc/dialogue.js';
import { activeConditions, sip, words } from '../status/statusView.js';
import { hydration, tier, cooldown } from '../status/conditions.js';
import { drawStatus } from '../status/statusArt.js';
import { readSign, type Destination } from '../world/wayfinding.js';
import { vehicleLights } from '../ui/worldLights.js';
import { realtorTexture } from '../realty/art.js';
import { isRealtor } from '../realty/realtor.js';
import { doors, roomName } from '../realty/property.js';
import { BankPanel } from '../bank/panel.js';
import { bankDigest, bankFlag, type Account, type Channel } from '../bank/bank.js';
import { loadDynamicLighting, saveDynamicLighting } from '../ui/lightingSettings.js';
import { ManualHold, StepBudget } from '../input/manualPace.js';
import { copy, founders } from '../cult/church.js';
import { SettlementPanel } from '../ui/settlementPanel.js';
import { ChurchPanel } from '../ui/churchPanel.js';
import { frontierPropRecipe, frontierProps } from '../ui/spriteRecipes/frontierPropRecipe.js';
import { PhoneOverlay } from '../phone/phoneOverlay.js';
import { formatWantedStars } from '../world/regionalLaw.js';
import {
  drainAchievementEvents,
  HOSTED_ACHIEVEMENTS_FLAG,
} from '../session/AuthoritativeAchievements.js';
import {
  inChurch,
  isManualMovementArea,
  isManualMovementHoldActive,
} from '../world/manualMovementPolicy.js';
import { getMinecraftControllerAction, getMinecraftKeyAction } from '../minecraft/keyActions.js';
import { openComputerTerminal } from '../computers/computerTerminal.js';
import { PERSONAL_COMPUTER_ITEM_ID, type ComputerLocation } from '../computers/computerWorld.js';
import type {
  DatingSequencePage,
  DatingBranchResult,
} from '../relationships/datingScenarioDirector.js';
/**
 * Snake Scene
 */
import Phaser from 'phaser';
import type { ActorIntent } from '../session/ActorIntent.js';
import {
  describeActionOutcome,
  isGameplayFeedbackKey,
  type GameplayOutcome,
  type ActionOutcome,
} from '../session/GameplayOutcome.js';
import {
  getPhaserLifecycleDiagnostics,
  recordSnakeSceneCreate,
} from '../debug/lifecycleDiagnostics.js';
import { defaultGameConfig, type GameConfig } from '../config/gameConfig.js';
import type { CharacterMode } from '../player/raccoonMode.js';
import {
  RESOLUTION_SETTINGS,
  loadResolutionSetting,
  saveResolutionSetting,
  type ResolutionSettingId,
} from '../config/resolutionSettings.js';
import {
  effectiveMasterVolume,
  loadPlayerSettings,
  scaledShakeIntensity,
  shouldReduceShake,
} from '../config/playerSettings.js';
import { ArchipelagoClient } from '../archipelago/archipelagoClient.js';
import { ArchipelagoCheckTracker } from '../archipelago/archipelagoCheckTracker.js';
import {
  AP_ARTIFACT_LOCATION_KEY_BY_ARTIFACT_ID,
  AP_CARD_LOCATION_KEY_BY_CARD_ID,
  AP_ITEM_LOCATION_KEY_BY_ITEM_ID,
  AP_LOCATION_BY_KEY,
  AP_PHASE_2_GOAL_CHECK_KEY,
  type ArchipelagoTrapId,
} from '../archipelago/archipelagoCheckManifest.js';
import {
  BrowserArchipelagoStorage,
  type ArchipelagoRunSaveData,
} from '../archipelago/archipelagoStorage.js';
import {
  applyArchipelagoReceivedItem,
  getArchipelagoDurableReward,
  type ArchipelagoDurableReward,
} from '../archipelago/archipelagoItemHandlers.js';
import type {
  ArchipelagoConnectionDetails,
  ArchipelagoConnectionStatus,
  ArchipelagoDeathLink,
  ArchipelagoReceivedItem,
} from '../archipelago/archipelagoConnectionTypes.js';
import { calculateCaffeinatedAppleIntervalScalar } from '../apples/caffeinatedBoost.js';
import {
  applyRuntimeModifierSource,
  createRuntimeModifierTotals,
} from '../stats/gameplayModifierAccumulator.js';
import type { AnimalInstance } from '../animals/types.js';
import { getAlchemyDerivedStatSource } from '../alchemy/potionEffects.js';
import { getSpellStatusSource } from '../systems/spells/spellStatus.js';
import { SnakeGame } from '../game/snakeGame.js';
import type {
  ActorShopOfferCategory,
  ActorShopView,
  ActorJournalEntry,
  BombInstance,
  CivicOfficeSummary,
  FootballInstance,
  PresentRelationshipProfile,
  QuestObjectiveSummary,
  QuestRoomActor,
  TownBoardView,
} from '../game/snakeGame.js';
import type { HighlightClip } from '../systems/highlightReel.js';
import type { BulletInstance, EnemyInstance } from '../systems/enemies.js';
import type { GameConnection } from '../session/GameConnection.js';
import type {
  ClientRoomSnapshot,
  GameSnapshot,
  HostedCheckpointSummary,
} from '../session/GameSnapshot.js';
import type { LocalAuthoritativeRuntime } from '../session/GameRuntime.js';
import { LocalGameConnection } from '../session/LocalGameConnection.js';
import { LocalGameSession } from '../session/LocalGameSession.js';
import { SceneGameClient } from '../session/SceneGameClient.js';
import { SceneReadReplica } from '../session/SceneReadReplica.js';
import { RemoteCheckpointBrowser } from '../session/RemoteCheckpointBrowser.js';
import { RemoteSceneSession } from '../session/RemoteSceneSession.js';
import { mixColor } from '../ui/colorUtils.js';
import { setHudTextColor } from '../ui/hudTextColor.js';
import { PartyOverlay } from '../ui/partyOverlay.js';
import { WebSocketGameConnection } from '../session/WebSocketGameConnection.js';
import { PlayerHoldSynchronizer } from '../session/PlayerHoldSynchronizer.js';
import { AppleBitePresentation } from '../session/AppleBitePresentation.js';
import type { DeathEncounterView, DeathChoice } from '../players/playerLifecycle.js';
import type { ClientCommand, CommandResult } from '../session/ClientCommand.js';
import { ServerConnectionMenu } from '../ui/serverConnectionMenu.js';
import { FeatureManager } from '../systems/features.js';
import type { RadioFeature } from '../features/definitions/radio.js';
import {
  SimulationScheduler,
  type ClockDiagnostics,
  type ClockRule,
} from '../systems/simulationScheduler.js';
import { createQuestRegistry } from '../quests/questRuntime.js';
import { SkillTreeManager } from '../systems/skillTreeManager.js';
import type { OwnedSkillState } from '../systems/skillTypes.js';
import { QuestHud } from '../ui/questHud.js';
import { QuestPopup } from '../ui/questPopup.js';
import { ChoicePopup } from '../ui/choicePopup.js';
import { isVillageFarmPlot } from '../world/village.js';
import type { NormalizedChoiceOption } from '../ui/choicePopupModel.js';
import { FarmingMenu } from '../ui/farmingMenu.js';
import { CROPS, FARM_TOOLS } from '../farming/cropCatalog.js';
import { FarmOverlayRenderer } from '../ui/farmOverlayRenderer.js';
import { SnakeRenderer, type RoomRenderEntry } from '../ui/snakeRenderer.js';
import { FirstPersonRenderer } from '../ui/firstPerson/firstPersonRenderer.js';
import type { FirstPersonMovementPresentationState } from '../ui/firstPerson/firstPersonTypes.js';
import { applyMovementUpdate } from '../session/MovementUpdate.js';
import {
  directionToMoveAction,
  mapFirstPersonMoveAction,
} from '../ui/firstPerson/firstPersonInput.js';
import {
  buildWorldPresentationScene,
  PresentationRoomCache,
  type RuntimeNpcPresentation,
} from '../ui/presentation/worldPresentationBuilder.js';
import type { WorldRenderScene } from '../ui/presentation/worldRenderScene.js';
import { WorldVisualAssets } from '../ui/presentation/worldVisualAssets.js';
import {
  Dlss5PresentationProcessor,
  type Dlss5InterpolatedSprite,
} from '../ui/presentation/dlss5/dlss5PresentationProcessor.js';
import { Dlss5PortraitService } from '../ui/presentation/dlss5/dlss5PortraitService.js';
import {
  isDlss5Supported,
  loadDlss5Settings,
  saveDlss5Settings,
} from '../ui/presentation/dlss5/dlss5Settings.js';
import { MinimapRenderer } from '../ui/minimapRenderer.js';
import { JuiceManager } from '../ui/juice.js';
import { BossHud } from '../ui/bossHud.js';
import { moonAnnouncement } from '../world/moonEvents.js';
import type { Boss, BossEvent } from '../systems/boss.js';
import type { DuelBossDisplay } from '../systems/enemies.js';
import { SaveUI } from '../ui/saveUI.js';
import { PauseUI } from '../ui/pauseUI.js';
import { SaveLoadMenu } from '../ui/saveLoadMenu.js';
import { saveManagerV2, type GameSaveData } from '../game/saveManagerV2.js';
import { shouldEventAutosave } from '../game/autosavePolicy.js';
import { PositionalAudio } from '../audio/positionalAudio.js';
import { createPoliceSiren } from '../audio/policeSiren.js';
import { AtmosphereAudioManager } from './atmosphereAudioManager.js';
import {
  DatingScenePopup,
  type DatingSceneAction,
  type DatingSceneButton,
} from '../ui/datingScenePopup.js';
import { RuntimeSpriteFactory } from '../ui/runtimeSpriteFactory.js';
import { actorThreatColor } from '../ui/presentation/entityThreat.js';
import {
  actorWorldPalette,
  ensureActorWorldTextures,
  ensureActorRemainsTexture,
} from '../ui/presentation/actorWorldVisuals.js';
import {
  questGiverSpriteRecipe,
  type QuestGiverSpritePalette,
} from '../ui/spriteRecipes/questGiverRecipe.js';
import { actorIdForTownResident } from '../actors/actorFactory.js';
import { actorVisualIdentity } from '../actors/actorVisualIdentity.js';
import { getActorPresentation } from '../actors/actorPresentation.js';
import {
  actorActivityPropRecipe,
  type ActorActivityPropPalette,
} from '../ui/spriteRecipes/actorActivityPropRecipe.js';
import { getQuestDialogue } from '../quests/questDialogue.js';
import { i18n } from '../i18n/i18nManager.js';
import { AVAILABLE_LANGUAGES } from '../i18n/types.js';
import { createMobileControls, type MobileControls } from '../ui/mobileControls.js';
import {
  createBrowserTouchEnvironment,
  loadTouchControlsPreference,
  nextTouchControlsPreference,
  observeRuntimeTouch,
  saveTouchControlsPreference,
  shouldShowTouchControls,
  type TouchControlsPreference,
} from '../input/touchDetection.js';
import {
  getPrimaryBindingLabelForDisplay,
  isKeyboardEventForAction,
  type ControlActionId,
} from '../input/controlActions.js';
import { MANEUVER_IDS, getManeuverDefinition } from '../maneuvers/maneuverCatalog.js';
import type { ManeuverId } from '../maneuvers/maneuverTypes.js';
import { ControllerInput } from '../input/controllerInput.js';
import { ControllerFeedback, type ControllerFeedbackKind } from '../input/controllerFeedback.js';
import { InputModeManager } from '../input/inputModeManager.js';
import { keyboardEventToNavCommand } from '../input/navigationCommands.js';
import { EmoticonOverlay } from '../ui/emoticonOverlay.js';
import { getAllHatDefinitions } from '../cosmetics/index.js';
import type { ControllerNavCommand } from '../input/controllerNavigation.js';
import {
  shouldBlockPauseToggle,
  shouldResumeFromPauseOverlay,
} from '../input/controllerMenuRouting.js';
import type { Quest } from '../quests/quest.js';
import type { AppleSnapshot } from '../apples/types.js';
import { stableStringHashPositive, type Vector2Like } from '../core/math.js';
import { createRng, type RandomGenerator } from '../core/rng.js';
import { MAYORAL_PLATFORMS } from '../civic/mayoralPlatforms.js';
import type { MayoralPlatformId } from '../civic/civicTypes.js';
import {
  buildRelationshipPopupOptions,
  getSnakeSceneSpecialShop,
  hasSnakeSceneButcherSegmentSale,
} from './snakeSceneActorInteractionSupport.js';
import {
  GARAGE_BICYCLE_PRICE_SCORE,
  GARAGE_CAR_PRICE_SCORE,
  GARAGE_HELICOPTER_PRICE_SCORE,
  vehicleCenter,
  vehicleHeight,
  vehicleMaxHearts,
  vehicleWidth,
  type DrivingCarState,
  type ParkedCar,
} from '../vehicles/car.js';
import {
  createCarHeldInputState,
  resetCarHeldInputState,
  updateCarHeldInputFromDirection,
  updateCarHeldInputFromKey,
  type CarHeldInputState,
  type CarInputUpdate,
} from '../vehicles/carInput.js';
import { carForwardVector, carRightVector, distanceToCarHull } from '../vehicles/carPhysics.js';
import {
  raceHudText,
  UNDERGROUND_RACE_FLAG,
  type UndergroundRace,
} from '../vehicles/undergroundRace.js';
import type { AnimalCompanionView } from '../animals/companions.js';
import { isSnakeSceneRuntimeReady } from './snakeSceneStartup.js';
import type { InventorySystem } from '../inventory/inventory.js';
import type { BulletTrainStation } from '../world/bulletTrainTypes.js';
import { runBulletTrainRide } from '../world/bulletTrainScene.js';
import type { RollercoasterStation, RollercoasterTheme } from '../world/rollercoasterTypes.js';
import { runRollercoasterRide } from '../world/rollercoasterScene.js';
import type { SubwayStation } from '../world/subwayTypes.js';
import { runSubwayRide } from '../world/subwayScene.js';
import { RollercoasterRenderer } from '../world/rollercoasterRenderer.js';
import type { EquipmentModifiers, EquipmentSlot } from '../inventory/item.js';
import type { McDonaldsData } from '../world/snakeMcDonalds.js';
import type { SnakeCanesData } from '../world/snakeCanes.js';
import { ComboSpinner } from '../ui/comboSpinner.js';
import { Booth } from '../disco/booth.js';
import { onFloor } from '../disco/performance.js';
import { ArcadeSnakeRenderer } from '../arcade/arcadeSnakeRenderer.js';
import {
  createDefaultArcadeSnakeSaveData,
  normalizeArcadeSnakeSaveData,
  type ArcadeSnakeSaveData,
} from '../arcade/arcadeSnakeTypes.js';
import { purchaseHomeArcadeCabinet } from '../arcade/arcadeSnakeLogic.js';
import {
  formatTownMood,
  getTownDistrictForRoom,
  isTownGuildLocation,
  getTownRoom,
  type TownStructure,
} from '../world/town.js';
import { getItem, ITEMS } from '../inventory/itemRegistry.js';
import type { Item, EquipableItem } from '../inventory/item.js';
import type { SnakeSpritePalette } from '../ui/spriteRecipes/snakeRecipe.js';
import {
  VILLAGE_SHOP_EQUIPMENT,
  VILLAGE_SHOP_SOLD_HATS,
  VILLAGE_SHOP_STYLES,
  ALL_VILLAGE_SHOP_STYLE_IDS,
  ALL_VILLAGE_SHOP_HAT_IDS,
  BLACK_MARKET_STYLES,
  ensurePermanentBlackMarketSupplies,
  getBlackMarketDefinition,
  getVillageShopDefinition,
  type VillageShopDefinition,
  type VillageShopEquipmentOffer,
  type VillageShopHatId,
  type VillageShopHatOffer,
  type VillageShopStyleOffer,
  type VillageShopStyleId,
} from '../shops/villageShop.js';
import {
  GOBLIN_WARD_SCROLLS,
  GOBLIN_SNAKE_STYLE,
  getWardPrice,
  type WardDeathSource,
} from '../shops/goblinShop.js';
import {
  getRestaurantDefinition,
  getRestaurantFoodDefinition,
  isRestaurantFoodItemId,
  type RestaurantFoodDefinition,
  type RestaurantPurchaseOffer,
} from '../shops/restaurants.js';
import type { FactionCardView } from '../factions/factions.js';
import type { KarmaView } from '../stats/karma.js';
import type {
  DatingCandidateView,
  RelationshipCandidateProfile,
  RelationshipChoice,
  RelationshipEventResult,
  RelationshipReward,
  RelationshipState,
} from '../relationships/relationshipTypes.js';
import { getLibertyNpcLine, type LibertyNpcRole } from '../world/libertyBadlandsFlavor.js';
import { DATING_PORTRAIT_ASSETS } from '../relationships/datingPortraitManifest.js';
import {
  CARD_DEFINITIONS,
  CARD_TABLES,
  beginCardRound,
  countCards,
  createCompetitionState,
  drawCompetitionHand,
  finishCompetitionRound,
  getActiveHouseCardIds,
  getActiveScoreWindow,
  getCardDefinition,
  getCardTable,
  getCardTablePayout,
  getCardWagerOptions,
  getHandSizeForRound,
  getHouseCardDefinition,
  removeDestroyedCardsFromCollection,
  scoreCardHand,
  type CardCollection,
  type CardCompetitionState,
  type CardId,
  type CardScoreResult,
  type CardTableDefinition,
  type HouseCardId,
} from '../cards/cardGame.js';
import { findCheatByCode } from '../cheats/cheatRegistry.js';
import {
  ARCHAEOLOGY_TILE_DEFINITIONS,
  getDigSiteVariant,
  MolemanArchaeologySession,
  tArchaeology,
  type ArchaeologySessionEvent,
  type ArchaeologySessionSnapshot,
  type ArchaeologyTileKind,
  type DigSiteVariantId,
} from '../archaeology/molemanArchaeology.js';
import type { ArchaeologyRewardBundle } from '../archaeology/molemanArchaeology.js';
import { FishingRegistry } from '../fishing/fishingRegistry.js';
import type { SpecialStatsView } from '../stats/chanceBreakdowns.js';
import type { SpecialStatId } from '../stats/specialTypes.js';
import {
  getCharacterCreationOption,
  getCharacterCreationCardDescription,
  type CharacterCreationMods,
} from '../features/characterCreationDefinitions.js';
import type { LevelUpResult } from '../stats/levelProgression.js';
import { FishingMinigame } from '../fishing/fishingMinigame.js';
import { hasAdjacentWater } from '../fishing/waterDetection.js';
import type {
  FishingState as FishingGameState,
  FishingSessionResult,
  FishCatchResult,
  CatchEntry,
} from '../fishing/types.js';
import { getDebugBus, setDebugSnapshotProvider } from '../debug/debugRuntime.js';
import { serializeErrorLike } from '../debug/debugSerializers.js';

const ARCHAEOLOGY_ASCII_SYMBOLS = {
  dirt: 'D',
  stone: 'S',
  roots: 'R',
  clay: 'C',
  shell: 'H',
  bone: 'B',
  normal: 'A',
  skittish: 'K',
  pearl: 'P',
  yuzu: 'Y',
  gold: 'G',
  wasabi: 'W',
  'cold-beer': 'V',
  'artifact-cache': 'X',
} as const satisfies Record<ArchaeologyTileKind, string>;

const ARCHAEOLOGY_ASCII_LEGEND = Object.fromEntries(
  Object.entries(ARCHAEOLOGY_ASCII_SYMBOLS).map(([tileId, symbol]) => [
    symbol,
    {
      tileId,
      labelKey: ARCHAEOLOGY_TILE_DEFINITIONS[tileId as ArchaeologyTileKind].i18nLabel,
    },
  ]),
) as Record<string, { tileId: string; labelKey: string }>;

import { catchJournal, setPersistence } from '../fishing/catchJournal.js';
import { BaseballRegistry } from '../baseball/baseballRegistry.js';
import { BaseballMinigame } from '../baseball/baseballMinigame.js';
import type { BaseballSessionResult, BaseballStats } from '../baseball/types.js';
import {
  ACHIEVEMENT_DEFINITIONS,
  DISCOVERABLE_BIOME_IDS,
} from '../achievements/achievementDefinitions.js';
import type { ResolvedAtmosphereView } from '../world/atmosphereTypes.js';
import type { RoomSnapshot } from '../world/types.js';
import { parseCoordinateRoomId } from '../world/roomAddress.js';
import { SEATTLE_PHOTO } from '../world/seattlePhoto.js';
import { getAllBiomeDefinitions } from '../world/biomes.js';
import { getLocatorItemId, isLocatorItemId } from '../world/biomeLocators.js';
import {
  HELL_ESCAPE_HAT_ID,
  HELL_ESCAPE_HEAT_RESISTANCE_FLAG,
  HELL_ESCAPE_ITEM_ID,
  HELL_ESCAPE_THEME_ID,
} from '../world/hellDepth.js';
import { AchievementManager } from '../achievements/achievementManager.js';
import { getAchievementReward } from '../achievements/achievementRewards.js';
import {
  achievementGoalTarget,
  achievementLocationKey,
  getApAchievementDefinitions,
} from '../achievements/achievementApMapping.js';
import {
  BrowserAchievementStorage,
  MemoryAchievementStorage,
} from '../achievements/achievementStorage.js';
import type {
  AchievementEvent,
  AchievementSnapshot,
  AchievementState,
  AchievementUnlockResult,
} from '../achievements/achievementTypes.js';
import { shouldSendDeathLink, type DeathLinkMode } from '../archipelago/deathLink.js';

type CardTableVisualStyle = {
  wood: number;
  woodDark: number;
  cloth: number;
  clothDark: number;
  brass: number;
  accent: number;
  deckBack: number;
  prop: 'porch' | 'market' | 'dennis';
};

type SnakeThemeId = VillageShopStyleId;

type SnakeCosmeticState = {
  unlockedThemes: SnakeThemeId[];
  activeTheme: SnakeThemeId;
  unlockedHats: VillageShopHatId[];
  activeHat: VillageShopHatId | null;
  cowboyHatUnlocked: boolean;
  cowboyHatEquipped: boolean;
  cowbellUnlocked: boolean;
  cowbellEquipped: boolean;
  loudWalkingNoiseUnlocked: boolean;
  loudWalkingNoiseEnabled: boolean;
  minimapUnlocked: boolean;
  minimapEnabled: boolean;
  languageSelected: boolean;
  languageSet: boolean;
  activeLanguage: string;
  ownedEmoticons: string[];
  activeEmoticon: string | null;
};

type SnakeThemeDefinition = {
  id: SnakeThemeId;
  label: string;
  cost: number;
  palette: SnakeSpritePalette;
};

type DeathCutsceneMode = 'revive' | 'game-over';
type AfterlifeDestination = 'heaven' | 'hell';
type DeathRescuer = 'angel' | 'goblin-angel';

interface PendingNotification {
  notificationId: string;
  kind: string;
  title?: string;
  message: string;
  source: string;
  durationMs: number;
  screenPosition: string;
  color: string;
  transactionId?: string;
  notificationGroupId?: string;
  dedupeKey: string;
}

interface PendingNotificationGroup {
  notificationGroupId: string;
  transactionId: string;
  notices: PendingNotification[];
  timer: Phaser.Time.TimerEvent;
}

type VillageMarketStock = {
  version: 3;
  equipmentIds: string[];
  styleIds: VillageShopStyleId[];
  hatIds: VillageShopHatId[];
  cardIds: CardId[];
  supplyCounts: Record<string, number>;
};

type SupplyStock = {
  version: 1;
  supplyCounts: Record<string, number>;
};

type DeathCutscenePhase = 'intro' | 'angel-dialogue' | 'afterlife' | 'final' | 'revive';

type DeathCutsceneState = {
  mode: DeathCutsceneMode;
  reason?: string | null;
  container: Phaser.GameObjects.Container;
  canAdvance: boolean;
  completed: boolean;
  reviveOnComplete: boolean;
  taunts: number;
  angelBossOnRevive: boolean;
  slainByAngel: boolean;
  rescuer: DeathRescuer;
  afterlifeDestination?: AfterlifeDestination;
  phase: DeathCutscenePhase;
  afterlifeDialogueShown: boolean;
  continueChoiceShown: boolean;
};

type TitleMenuMode =
  | 'main'
  | 'settings'
  | 'settings-resolution'
  | 'settings-difficulty'
  | 'settings-dlss5'
  | 'credits'
  | 'multiplayer'
  | 'archipelago';
type ArchipelagoTitleField = 'serverUrl' | 'slotName' | 'password';
type ArchipelagoTitleControl = ArchipelagoTitleField | 'connect' | 'disconnect' | 'back';
const CHARACTER_MODE_STORAGE_KEY = 'snakeGameCharacterMode';

interface SnakeE2EWindowApi {
  getJuiceTrace(): Array<{ name: string; args: number[] }>;

  setAppearance(theme: 'classic' | 'midnight', hat: 'cowboy' | null): void;

  getExcavationPresentation(): { visible: boolean; state: ArchaeologySessionSnapshot | null };
  getPresentation(): {
    quest: ReturnType<QuestPopup['getPresentationState']>;
    choice: ReturnType<ChoicePopup['getPresentationState']>;
    players: ReturnType<SnakeRenderer['getPlayerPresentation']>;
    movement: import('../session/ClientMovementPredictor.js').PredictedSnake | null;
    movementDiagnostics: ReturnType<
      import('../session/ClientMovementPredictor.js').ClientMovementPredictor['getDiagnostics']
    > | null;
    lifecycle: GameSnapshot['lifecycle'];
  };

  getPauseState(): ReturnType<ReturnType<SkillTreeManager['getOverlay']>['getNavigationState']>;
  navigatePause(command: ControllerNavCommand): boolean;
  startRun(): Promise<void>;
  showTitle(): void;
  getLifecycle(): ReturnType<SnakeScene['getLifecycleDiagnostics']>;
  grantItem(itemId: string, count?: number): void;
  useItem(
    itemId: string,
  ):
    | { ok: boolean; message: string; color?: string }
    | Promise<{ ok: boolean; message: string; color?: string }>;
  equipItem(itemId: string): boolean | Promise<boolean>;
  loadCheckpoint(): Promise<boolean>;
  grantManaBloom(): boolean;
  castPrimary(): boolean;
  getFlag<T = unknown>(key: string): T | undefined;
  getInventoryCount(itemId: string): number;
  getScore(): number;
  syncMobileControls(): void;
  getTouchControlsPreference(): import('../input/touchDetection.js').TouchControlsPreference;
  getStartChoicesOpen(): boolean;
  setSeed(seed: string): void;
  getSeed(): string;
  getSnakeHead(): { x: number; y: number; roomId: string } | null;
  toggleMinecraftMode(): void;
  grantMinecraftItem(itemId: string, count?: number): void;
  getMinecraftItemCount(itemId: string): number;

  getScrollPerf(): ReturnType<
    import('../ui/skillTreeOverlay.js').SkillTreeOverlay['getScrollPerf']
  >;
  resetScrollPerf(): void;
  setPauseTab(tabId: import('../ui/skillTreeOverlay.js').TabId): void;
  getPauseScrollTarget(): { x: number; y: number; width: number; height: number } | null;

  getParticlePerf(): ReturnType<import('../ui/juice.js').JuiceManager['getParticlePerf']>;
  debugBurst(worldX: number, worldY: number, count: number): void;
  startUnicornGlitter(): void;
  stopUnicornGlitter(): void;

  getShellPerf(): ReturnType<import('../ui/skillTreeOverlay.js').SkillTreeOverlay['getShellPerf']>;
  resetShellPerf(): void;
}

declare global {
  interface Window {
    snakeE2E?: SnakeE2EWindowApi;
  }
}
const RACCOON_STASH_POPUP_TEXTURE_KEY = 'raccoon-popup-stash';
const RACCOON_SAD_POPUP_TEXTURE_KEY = 'raccoon-popup-sad';
const RACCOON_WEIGHT_THRESHOLD_TEXTURE_KEY = 'raccoon-weight-threshold';
const GITHUB_LOGO_TEXTURE_KEY = 'github-logo';
const RACCOON_STASH_POPUP_ASSET =
  'assets/raccoon_pics/raccoon-giving-a-thumbs-up-with-a-cheerful-expression-isolated-on-a-transparent-background-raccoon-giving-thumbsup-isolated-on-transparent-background-free-png.webp';
const RACCOON_SAD_POPUP_ASSET =
  'assets/raccoon_pics/pngtree-racoon-with-sad-face-png-image_13342713.png';
const RACCOON_WEIGHT_THRESHOLD_ASSET = 'assets/raccoon_pics/Gf6Vx1MWIAAkUrs.jpg';

type DatingSequence = {
  profile: RelationshipCandidateProfile;
  kind: Extract<RelationshipChoice, 'talk' | 'flirt' | 'date'>;
  pages: DatingSequencePage[];
  index: number;
  branchOutcome?: RelationshipChoice;
  branchText?: string;
  branchId?: string;
  branchResults: Record<string, DatingBranchResult>;
  terminalResult?: RelationshipEventResult;
};

const SNAKE_THEME_DEFINITIONS: readonly SnakeThemeDefinition[] = [
  {
    id: 'classic',
    label: 'Classic Green',
    cost: 0,
    palette: {
      baseColor: '#5dd6a2',
      bellyColor: '#c8ffe1',
      patternColor: '#2e8b68',
      outlineColor: '#3c8a69',
      eyeColor: '#f8ffef',
    },
  },
  {
    id: 'sunset',
    label: 'Sunset Coral',
    cost: 18,
    palette: {
      baseColor: '#ff8a5b',
      bellyColor: '#ffe2b8',
      patternColor: '#b84c2f',
      outlineColor: '#7c2f22',
      eyeColor: '#fff7ef',
    },
  },
  {
    id: 'midnight',
    label: 'Midnight Coil',
    cost: 30,
    palette: {
      baseColor: '#4f69ff',
      bellyColor: '#d4dcff',
      patternColor: '#26358f',
      outlineColor: '#18204a',
      eyeColor: '#f5f7ff',
    },
  },
  {
    id: 'bone',
    label: 'Bone White',
    cost: 44,
    palette: {
      baseColor: '#f0e7d8',
      bellyColor: '#fffaf0',
      patternColor: '#a99574',
      outlineColor: '#665744',
      eyeColor: '#221b15',
    },
  },
  {
    id: 'unicorn',
    label: 'Unicorn',
    cost: 88,
    palette: {
      baseColor: '#f5f0ff',
      bellyColor: '#fff8fc',
      patternColor: '#e8d5f5',
      outlineColor: '#b89fd4',
      eyeColor: '#ff69b4',
    },
  },
  {
    id: 'infernal',
    label: 'Infernal Coil',
    cost: 0,
    palette: {
      baseColor: '#c52b20',
      bellyColor: '#ff7a1a',
      patternColor: '#3b0808',
      outlineColor: '#120304',
      eyeColor: '#ffcf5a',
    },
  },
];

const COWBOY_HAT_COST = 36;
const MINIMAP_MODULE_COST = 50;
const LEGACY_COWBOY_HAT_ID: VillageShopHatId = 'cowboy';
const ANGEL_TEXTURE_KEY = 'death-angel-pixel';
const GOBLIN_ANGEL_TEXTURE_KEY = 'death-goblin-angel-pixel';
const HEAVEN_SNAKE_TEXTURE_KEY = 'afterlife-heaven-snake-pixel';
const HELL_SNAKE_TEXTURE_KEY = 'afterlife-hell-snake-pixel';

const DEATH_DIALOGUE_BRANCHES: readonly string[][] = [
  [
    'Thou hast come ashore upon a sea with no water.',
    'The body is a small oath. Death is the hand that collects it.',
  ],
  [
    'Behold the bright wound between one breath and the next.',
    'All crawling things learn, in time, the weight of stillness.',
  ],
  [
    'Little pilgrim, thy path was narrow, and yet thou filled it with hunger.',
    'Life is not spared because it is loved. It is spent because it was given.',
  ],
  [
    'The dark has counted thee and found thee present.',
    'Fear not the ending. Fear only the life that noticed nothing before it.',
  ],
];

const DEATH_REASON_DIALOGUE: Partial<Record<string, readonly string[]>> = {
  water: [
    'Water is a quiet executioner.',
    'Thou mistook depth for floor, and the lake accepted the compliment.',
  ],
  wall: [
    'The wall did not hate thee. It merely stood where truth had always stood.',
    'A soft body may argue with stone only once.',
  ],
  self: [
    'Few creatures are granted the honor of becoming their own calamity.',
    'Thou didst close the circle, and the circle answered.',
  ],
  boss: [
    'A greater hunger found thee.',
    'Predator and prey are titles the living borrow until the teeth arrive.',
  ],
  shark: [
    'The sea grew teeth and named thee supper.',
    'Thou crossed the blue chapel, and its oldest mouth opened.',
  ],
  bullet: [
    'A small piece of metal made a brief sermon of thy body.',
    'So ends many a proud pilgrimage: loudly, and from a distance.',
  ],
  temperature: [
    'The air itself judged thee wanting.',
    'Heat and cold are old gods. They do not need faces to be cruel.',
  ],
  starvation: [
    'The raccoon found no next bite, and hunger collected the debt.',
    'A light paw is not enough when the belly becomes a clock.',
  ],
  shielded: [
    'Even protection has its appetite.',
    'Thou reached for safety and found its hidden blade.',
  ],
  vehicle: [
    'The road was shared, but the wheels were unforgiving.',
    'Even a serpent must learn to look both ways.',
  ],
  'roaming-snake': [
    'A wild serpent claimed thee without ceremony.',
    'The untamed ones do not negotiate.',
  ],
};

const REVIVE_DIALOGUE_BRANCHES: readonly string[][] = [
  [
    'Yet a coal remains beneath the ash.',
    'Return now. Let the living world learn what it failed to finish.',
  ],
  [
    'One thread still binds thee to the warm and ruinous place.',
    'Go back through it. Spend thy mercy with greater care.',
  ],
  [
    'Thy grave has opened its mouth, but not yet swallowed.',
    'Rise, and carry this interruption like a scar.',
  ],
];

const GOBLIN_WARD_REVIVE_DIALOGUE: Partial<Record<string, readonly string[]>> = {
  wall: ['Stone had you fair and square.', 'Lucky for you, some idiot bought paperwork.'],
  self: ['You tied yourself into a funeral knot.', 'I cut it. You owe the camp a nicer story.'],
  boss: ['Big thing ate your future.', 'I reached in and pulled out the cheap part.'],
  shark: ['Teeth from below, clause from above.', 'Do not look grateful. It makes the ink bubble.'],
  bullet: [
    'Fast little metal thing. Very confident. Very wrong.',
    'Your contract caught it with its ugly little hands.',
  ],
  temperature: [
    'The air tried to repossess you.',
    'I repossessed you first. Different department.',
  ],
  water: ['The water signed for your body.', 'I forged a better signature.'],
  shielded: ['Protection bit you. Classic.', 'The ward bit back harder.'],
};

const FINAL_DIALOGUE_BRANCHES: readonly string[][] = [
  [
    'Well done, little serpent. Thy work is ended.',
    'Lay down thy score, thy hungers, and thy bright foolish errands.',
  ],
  [
    'The ledger closes, and it does not do so in anger.',
    'What was taken has been counted. What was learned may travel onward.',
  ],
  [
    'Thou didst serve life by moving through it until movement failed.',
    'May the next life greet thee with kinder walls and stranger fruit.',
  ],
];

const HEAVEN_DIALOGUE_BRANCHES: readonly string[][] = [
  [
    'Thy soul rises like incense on a still morning.',
    'The gates did not open for thee. They recognized thee.',
  ],
  [
    'A light took thee, and it was not unkind.',
    'Rest now, little serpent. Thy length has found its measure.',
  ],
  ['Thy body became dust. Thy length became light.', 'Even snakes dream of flying, at the end.'],
];

const HELL_DIALOGUE_BRANCHES: readonly string[][] = [
  [
    'Thy soul fell like a stone in a dry well.',
    'The fire did not rage. It merely opened and let thee through.',
  ],
  ['Down went the little serpent, all hunger and heat.', 'Hell does not punish. It receives.'],
  ['A darker current caught what the light would not.', 'Even descent has its own geometry.'],
];

const ANGEL_TAUNT_DIALOGUE: readonly string[][] = [
  [
    'Boldness is common among the recently dead.',
    'Mistake it not for courage. Courage requires the possibility of wisdom.',
  ],
  [
    'Thou barkest at the gate as though noise were a key.',
    'I have buried kings who made richer music with fewer teeth.',
  ],
  [
    'Again? Very well. Let mercy put on armor.',
    'Return to the living, little serpent. I shall meet thee there with hands unsoftened.',
  ],
];

const ANGEL_EXECUTION_DIALOGUE: readonly string[][] = [
  ['There. The mouth closes.', 'I have taken thy borrowed lives, every last bright coin of them.'],
  [
    'Look upon thy little score and call it a monument, if it comforts thee.',
    'The stone will not remember. I barely shall.',
  ],
  ['So much length, and still no reach.', 'Go now to the next life. Try arriving with less noise.'],
];

const LANGUAGE_SELECTOR_COST = 200;

const CREDITS_SECTION_HEADERS: string[] = [
  'CREDITS',
  'GAME DESIGN & CODE',
  'WANDERER ENCOUNTERS',
  'DUEL BOSSES',
  'QUEST GIVERS',
  'NAMED ENEMIES',
  'BOSS ENEMIES',
  'WORLD CHARACTERS',
  'PORTRAITS & SPRITES',
  'APPLE VARIETIES',
  'SUPPORTED LANGUAGES',
  'TECHNOLOGY',
  'THANK YOU',
];

const CREDITS_CONTENT: string[] = [
  '',
  '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  '',
  'CREDITS',
  '',
  '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  '',
  '',
  'GAME DESIGN & CODE',
  '',
  'Snake for the Modern Gamer',
  'was created, designed, and programmed',
  'by the developer behind this masterpiece.',
  '',
  'FREAK DENNIS FEARS IT. ANGELS PREORDERED IT.',
  '',
  '',
  '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  '',
  '',
  'WANDERER ENCOUNTERS',
  '',
  'Nackle the Receipt-Biter  —  "Take receipt-card.',
  '  It proves nothing, which makes it very flexible."',
  '',
  'Mott of the Split Nail  —  "Snake goes fast,',
  '  snake dies flat."',
  '',
  'Vellum-Fang  —  "Stamp first. Talking after.',
  '  That is civilized order."',
  '',
  'Maribel Cardwright  —  "Cards are honest',
  '  in the way knives are honest."',
  '',
  'Osric Window  —  "Too little score is cowardice.',
  '  Too much score is vanity."',
  '',
  'Lindsey  —  "The dark means to keep swallowing',
  '  memory. Make it choke on record-keeping."',
  '',
  'Ryan  —  "If gunfire starts, do not defend',
  '  your pride. Pride is plentiful down here.',
  '  Blood is not."',
  '',
  'Aurex  —  "Carry the old fast for me.',
  '  Twenty seconds beside an empty mouth',
  '  is not holiness, but it is long enough',
  '  for the soul to reveal whether it',
  '  still commands the body at all."',
  '',
  'Belisar  —  "No prayer. No bargain.',
  '  I have listened to both from the mouths',
  '  of dying things, and neither improved the ending."',
  '',
  'Cyrene  —  "Your gift is speed.',
  '  Guard it carefully. Velocity becomes stupidity',
  '  the moment it starts believing itself chosen."',
  '',
  'Shrine Maiden Miko  —  "Even the smallest gift',
  '  carries the weight of intention."',
  '',
  'The Ramen Master  —  "The best broth in all',
  '  the provinces. Or the dimension."',
  '',
  'Kappa of the Mountain Stream  —  "Hmph.',
  '  Bring me something I truly want.',
  '  Not that I care. It is just... refreshing."',
  '',
  'Tanuki the Trickster  —  "Find it.',
  '  I shall take credit either way."',
  '',
  'The Ronin  —  "I do not seek glory.',
  '  I seek clarity."',
  '',
  'Tengu of the Mountain  —  "The mountain',
  '  remembers. So do I."',
  '',
  '',
  '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  '',
  '',
  'DUEL BOSSES',
  '',
  'Freak Joey  —  "Not because I was born wrong.',
  '  Because I kept agreeing to become more wrong',
  '  each time the tunnels asked."',
  '',
  'Belisar  —  "Fight me. If your nerve is true,',
  '  let it ring. If it is false, let the stone',
  '  hear that as well."',
  '',
  'Kappa of the Mountain Stream  —  "Duel me',
  '  or bring me cucumber. Not that I care."',
  '',
  'The Ronin  —  "Draw steel.',
  '  Let the mountain decide who speaks first —',
  '  the victor or the wind."',
  '',
  '',
  '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  '',
  '',
  'QUEST GIVERS',
  '',
  'Lindsey  —  Explore 6 Rooms',
  'Aurex  —  Survive 20 Seconds Without Eating',
  'Vellum-Fang  —  The Goblin Ledger Debt',
  'The Ramen Master  —  Ramen Recipe Hunt',
  "Tanuki's Shenanigans",
  "Shrine Maiden's Request",
  "Kappa's Challenge",
  'Ryan  —  Listen (Flavor)',
  'Cyrene  —  Listen (Flavor)',
  'Maribel Cardwright  —  Take Card (Flavor)',
  'Mott of the Split Nail  —  Take Crumb (Flavor)',
  'Nackle the Receipt-Biter  —  Take Card (Flavor)',
  'Osric Window  —  Play Cards (Duel)',
  '',
  '',
  '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  '',
  '',
  'NAMED ENEMIES',
  '',
  'Shark  —  "The ocean has teeth."',
  'Cave Monster  —  "The dark below hungers."',
  'Raid Bandit  —  "Thieves of the underdark."',
  'Goblin  —  "Small. Fierce. Ledgers everywhere."',
  'Dread Revenant  —  "The dread that walks',
  '  the passages between rooms."',
  '',
  '',
  '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  '',
  '',
  'BOSS ENEMIES',
  '',
  'Freak Dennis  —  "The dread that walks',
  '  the passages between rooms."',
  '',
  'Freaker Dennis  —  "Freak Dennis\'s darker,',
  '  taller cousin."',
  '',
  'Freak You  —  "The mirror that hunts."',
  '',
  'The Angel, Insulted  —  "Even heavens',
  '  have tempers."',
  '',
  'Dread Revenant  —  "A boss born of',
  '  the deepest dark."',
  '',
  '',
  '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  '',
  '',
  'WORLD CHARACTERS',
  '',
  'Wise Old Snake  —  "To grow long,',
  '  one must eat many apples.',
  '  To grow wise, one must learn',
  '  to survive even when hungry."',
  '',
  '',
  '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  '',
  '',
  'PORTRAITS & SPRITES',
  '',
  'Villager  •  Villager (Old)  •  Villager (Young)',
  'Shopkeeper  •  Guard  •  Hunter',
  'Cook  •  Goblin (Clerk / Merchant)',
  'Angel  •  Forest Hermit •  Ocean Fisher',
  'Desert Peddler  •  Cold Trapper',
  'Badlands Ranger  •  Jade Monk',
  'Ramen Cook  •  Diner Worker  •  Tanuki',
  '',
  '',
  '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  '',
  '',
  'APPLE VARIETIES',
  '',
  'Normal Apple  •  Gold Apple  •  Shielded Apple',
  'Skittish Apple  •  Yuzu Apple  •  Koi Apple',
  'Amacha Apple  •  Mochi Apple  •  Wasabi Apple',
  '',
  '',
  '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  '',
  '',
  'SUPPORTED LANGUAGES',
  '',
  '🇺🇸  English  (English)',
  '🇪🇸  Español  (Spanish)',
  '🇫🇷  Français  (French)',
  '',
  '',
  '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  '',
  '',
  'TECHNOLOGY',
  '',
  'Phaser 3  —  The 2D game framework',
  'TypeScript  —  For type-safe development',
  'Vite  —  For blazing fast builds',
  'Vitest  —  For testing',
  'lambdaWalker/ds.photo_id  -  synthetic DLSS 5 portrait source',
  'Hugging Face dataset, licensed CC BY 4.0',
  '',
  '',
  '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  '',
  '',
  'THANK YOU',
  '',
  '',
  'Thank you, brave snake,',
  'for slithering through',
  'the dark and the beautiful.',
  '',
  'May your hunger be brief,',
  'your score be high,',
  'and Freak Dennis never catch you.',
  '',
  '',
  '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
  '',
  '  Press Enter or Space to continue',
  '',
  '━━━━━━━━━━━━━━━━━━━━━━━━━━━━',
];

type GameMode =
  | 'title'
  | 'action'
  | 'driving'
  | 'manual-room'
  | 'dialogue'
  | 'shop'
  | 'dating'
  | 'card-game'
  | 'arcade'
  | 'archaeology'
  | 'death-cutscene'
  | 'fishing'
  | 'baseball'
  | 'paused';

const SIMULATION_MODE_RULES: Record<GameMode, Record<string, ClockRule>> = {
  title: {
    boss: false,
    action: false,
    actor: false,
    bullet: false,
    hazard: false,
    'manual-world': false,
  },
  action: {
    boss: true,
    action: true,
    actor: true,
    bullet: true,
    hazard: true,
    'manual-world': false,
  },
  driving: {
    boss: true,
    action: false,
    actor: true,
    bullet: true,
    hazard: true,
    'manual-world': false,
  },
  'manual-room': {
    boss: false,
    action: 'manual',
    actor: true,
    bullet: true,
    hazard: false,
    'manual-world': true,
  },
  dialogue: {
    boss: false,
    action: false,
    actor: false,
    bullet: false,
    hazard: false,
    'manual-world': false,
  },
  shop: {
    boss: false,
    action: false,
    actor: false,
    bullet: false,
    hazard: false,
    'manual-world': false,
  },
  dating: {
    boss: false,
    action: false,
    actor: false,
    bullet: false,
    hazard: false,
    'manual-world': false,
  },
  'card-game': {
    boss: false,
    action: false,
    actor: false,
    bullet: false,
    hazard: false,
    'manual-world': false,
  },
  arcade: {
    boss: false,
    action: false,
    actor: false,
    bullet: false,
    hazard: false,
    'manual-world': false,
  },
  archaeology: {
    boss: false,
    action: false,
    actor: false,
    bullet: false,
    hazard: false,
    'manual-world': false,
  },
  'death-cutscene': {
    boss: false,
    action: false,
    actor: false,
    bullet: false,
    hazard: false,
    'manual-world': false,
  },
  paused: {
    boss: false,
    action: false,
    actor: false,
    bullet: false,
    hazard: false,
    'manual-world': false,
  },
  fishing: {
    boss: false,
    action: false,
    actor: false,
    bullet: false,
    hazard: false,
    'manual-world': false,
  },
  baseball: {
    boss: false,
    action: false,
    actor: false,
    bullet: false,
    hazard: false,
    'manual-world': false,
  },
};

interface VillageResidentRetainedTarget {
  sprite: Phaser.GameObjects.Image;
  textures: { idle: string; blink: string; dig?: string };
  blinkOffset: number;
  indicator: Phaser.GameObjects.Text;
  speechText: Phaser.GameObjects.Text;
  sleepText: Phaser.GameObjects.Text;
  badgeText: Phaser.GameObjects.Text;
  activityPropSprite: Phaser.GameObjects.Image;
  index: number;
  actorId: string;
  auraColor: string;
  murmurColor: number | null;
}

interface PhaseBossAttackAnnouncement {
  key: string;
  color: string;
  gobble?: 'dash' | 'spiral' | 'gravy';
}

const PHASE_BOSS_ATTACK_ANNOUNCEMENTS: Record<
  'jason-statham' | 'freak-turkey',
  Record<string, PhaseBossAttackAnnouncement>
> = {
  'jason-statham': {
    charge: { key: 'jason_statham_attack_charge', color: '#ff6b6b' },
    spiral: { key: 'jason_statham_attack_spiral', color: '#ffd166' },
    dash: { key: 'jason_statham_attack_dash', color: '#ff8c42' },
  },
  'freak-turkey': {
    'pumpkin-dash': { key: 'freak_turkey_attack_dash', color: '#ff8c42', gobble: 'dash' },
    'stuffing-spiral': { key: 'freak_turkey_attack_spiral', color: '#ffd166', gobble: 'spiral' },
    'gravy-round': { key: 'freak_turkey_attack_gravy', color: '#ff6b6b', gobble: 'gravy' },
  },
};

export default class SnakeScene extends Phaser.Scene {
  graphics!: Phaser.GameObjects.Graphics;
  wallGraphics!: Phaser.GameObjects.Graphics;
  private structurePlacementGraphics!: Phaser.GameObjects.Graphics;
  readonly grid = defaultGameConfig.grid;

  public snakeGame!: SnakeGame;
  private gameSession!: LocalAuthoritativeRuntime;
  private gameConnection!: GameConnection;
  private currentSnapshot: GameSnapshot | null = null;
  private remoteDeath: DeathEncounterView | null = null;
  private remoteHellEscapeRewardSeen = false;
  private deathChoicePending = false;
  private remoteCreationStage = '';
  private surveyViewportTool: 'binoculars' | 'longshot' | null = null;

  private get surveyViewportActive(): boolean {
    return this.surveyViewportTool !== null;
  }
  private surveyScale = 1;
  private surveyFocus: Vector2Like | null = null;
  private surveyLayer: number | null = null;
  private surveyAnimating = false;
  private surveyRooms: readonly RoomRenderEntry[] = [];
  private aircraftGraphics: Phaser.GameObjects.Graphics | null = null;
  private groundVehicleGraphics: Phaser.GameObjects.Graphics | null = null;
  private unsubscribeSnapshot: (() => void) | null = null;
  private unsubscribeMovement: (() => void) | null = null;
  private unsubscribeEvents: (() => void) | null = null;
  private closeComputerTerminal: (() => void) | null = null;
  private phoneLight = false;
  private phone: PhoneOverlay | null = null;
  private questHud!: QuestHud;
  private questPopup!: QuestPopup;
  private villageShopPopup!: ChoicePopup;
  private farmingMenu: FarmingMenu | null = null;
  private farmOverlay: FarmOverlayRenderer | null = null;
  private datingScenePopup!: DatingScenePopup;
  private emoticonOverlay!: EmoticonOverlay;
  private partyOverlay: PartyOverlay | null = null;
  private emoticonActivationTime: number = 0;
  private snakeRenderer!: SnakeRenderer;
  private firstPersonRenderer!: FirstPersonRenderer;
  private readonly dlss5PresentationProcessor = new Dlss5PresentationProcessor();
  private readonly dlss5PortraitService = new Dlss5PortraitService(this);
  private readonly villageResidentRetainedTargets = new Map<
    string,
    VillageResidentRetainedTarget
  >();
  private residentPresentationKey = '';
  private residentRoomId = '';
  private residentPresentationAtMs = -Infinity;
  private dlss5ReconstructionOverlay: Phaser.GameObjects.Graphics | null = null;
  private dlss5CanvasFilterApplied = false;
  private dlss5ColorMatrixFx: Phaser.FX.ColorMatrix | null = null;
  private daggerfellPresentationActive = false;
  private firstPersonInputFacing: Vector2Like | null = null;
  private worldVisualAssets!: WorldVisualAssets;
  private minimapRenderer: MinimapRenderer | null = null;
  juice!: JuiceManager;
  skillTree!: SkillTreeManager;
  private bossHud!: BossHud;
  private announcedMoonSeed?: string;
  private saveUI!: SaveUI;
  private pauseUI!: PauseUI;
  private autosaveTimer: Phaser.Time.TimerEvent | null = null;
  private lastEventAutosaveAt: number | null = null;
  private lastAutosaveAt: number | null = null;

  getLastAutosaveAt(): number | null {
    return this.lastAutosaveAt;
  }
  private mobileControls: MobileControls | null = null;
  /** The Minecraft-mode state the mounted touch deck was built for; a mismatch
   *  rebuilds the deck so the action diamond tracks the current mode. */
  private mobileControlsMode: boolean | null = null;
  private runtimeTouchUnsubscribe: (() => void) | null = null;
  private dynamicLighting = loadDynamicLighting();
  private titleTouchControlsButton: Phaser.GameObjects.Container | null = null;
  private readonly inputModeManager = new InputModeManager();
  private readonly controllerInput = new ControllerInput();
  private readonly controllerFeedback = new ControllerFeedback();
  private inputModeUnsubscribe: (() => void) | null = null;
  private activeBossId: string | null = null;
  private lastBossHealth: Map<string, number> = new Map();
  private jasonDefeatTimer: Phaser.Time.TimerEvent | null = null;
  private jasonTrail: { x: number; y: number }[] = [];
  private turkeyAuraAtMs = 0;
  private jasonIntroOverlay: {
    top: Phaser.GameObjects.Rectangle;
    bottom: Phaser.GameObjects.Rectangle;
    banner: Phaser.GameObjects.Text;
  } | null = null;
  private powerupMusicActive = false;
  private houseMusicActive = false;
  private townMusicActive = false;
  private _hasCherryBlossomAmbient = false;
  private _hasJadePeakAmbient = false;
  private _hasUnicornGlitter = false;
  private cosmeticRng: RandomGenerator | null = null;
  private cosmeticRngSeed: string | null = null;
  private atmosphereAudioManager!: AtmosphereAudioManager;
  private positionalAudio?: PositionalAudio;
  private nextPositionalAudioAt = 0;
  private intoxicationOverlay: Phaser.GameObjects.Rectangle | null = null;
  private drowningOverlay: Phaser.GameObjects.Rectangle | null = null;
  private revivalGhostVisualActive = false;
  private nextRevivalGhostWispAtMs = 0;
  private caffeinatedAppleBoostExpirationsMs: number[] = [];
  private static readonly CAFFEINATED_APPLE_SPEED_SOURCE = 'apple:caffeinated';
  private static readonly CAFFEINATED_APPLE_BOOST_MS = 2000;
  private static readonly CAFFEINATED_APPLE_BASE_SPEED_BONUS = 0.25;
  private static readonly SWIMMING_TERRAIN_DRAG_SOURCE = 'terrain:swimming';
  private static readonly SWIMMING_TERRAIN_DRAG_SCALAR = 1.15;
  private debugTwoSnakesRequested = false;
  private readonly featureManager = new FeatureManager();
  private readonly baseActionStepIntervalMs = 100;
  private readonly baseBossStepIntervalMs = 100;
  private readonly baseActorStepIntervalMs = 100;
  private readonly baseBulletStepIntervalMs = 100;
  private readonly baseHazardStepIntervalMs = 100;
  private townBannerEntranceId?: string;
  private bulletTrainPromptVisible = false;
  private subwayPromptVisible = false;
  private subwayStationActive = false;
  private subwayPromptText: Phaser.GameObjects.Text | null = null;
  private bulletTrainStationActive = false;
  private rollercoasterPromptVisible = false;
  private rollercoasterStationActive = false;
  private actionStepIntervalMs = this.baseActionStepIntervalMs;
  private bossStepIntervalMs = this.baseBossStepIntervalMs;
  private actorStepIntervalMs = this.baseActorStepIntervalMs;
  private bulletStepIntervalMs = this.baseBulletStepIntervalMs;
  private hazardStepIntervalMs = this.baseHazardStepIntervalMs;
  private lastEnemySnakeNearFxAtMs = 0;
  private drivingCar: DrivingCarState | null = null;
  private vehicleMovementReconciliations = 0;
  private carThrottle = 0;
  private carSteering = 0;
  private carInputHeld: CarHeldInputState = createCarHeldInputState();
  private carLastTrailAtMs = 0;
  private carLastCollisionFxAtMs = 0;
  private readonly carTireTracks: {
    roomId: string;
    x: number;
    y: number;
    angle: number;
    createdAtMs: number;
  }[] = [];
  private readonly simulationScheduler = new SimulationScheduler([
    {
      id: 'boss',
      intervalMs: this.bossStepIntervalMs,
      step: () => this.runBossClockStep(),
    },
    {
      id: 'action',
      intervalMs: this.actionStepIntervalMs,
      step: (stepMs) => this.runActionClockStep(stepMs),
    },
    {
      id: 'actor',
      intervalMs: this.actorStepIntervalMs,
      step: (stepMs) => this.runActorClockStep(stepMs),
    },
    {
      id: 'bullet',
      intervalMs: this.bulletStepIntervalMs,
      step: () => this.runBulletClockStep(),
    },
    {
      id: 'hazard',
      intervalMs: this.hazardStepIntervalMs,
      step: () => this.runHazardClockStep(),
    },
    {
      id: 'manual-world',
      intervalMs: this.actionStepIntervalMs,
      step: (stepMs) => this.runManualRoomClockStep(stepMs),
    },
  ]);
  private houseHud!: Phaser.GameObjects.Text;
  private housePanel!: Phaser.GameObjects.Rectangle;
  private questHint!: Phaser.GameObjects.Text;
  private questHintPanel!: Phaser.GameObjects.Rectangle;
  private bulletTrainPromptText: Phaser.GameObjects.Text | null = null;
  private rollercoasterPromptText: Phaser.GameObjects.Text | null = null;
  private raccoonHungerTimerBar!: Phaser.GameObjects.Graphics;
  private conditionIcons!: Phaser.GameObjects.Graphics;
  private conditionOverflow!: Phaser.GameObjects.Text;
  private lastSip?: number;
  private previousTier?: string;
  private nextConditionDraw = 0;
  private readonly boonUntil = new Map<string, number>();
  private drawConditions(): void {
    const visible = this.heartsHud.visible;
    this.conditionIcons.setVisible(visible);
    this.conditionOverflow.setVisible(visible && !!this.conditionOverflow.text);
    if (!visible || this.time.now < this.nextConditionDraw) return;
    this.nextConditionDraw = this.time.now + 90;
    const lang = i18n.getCurrentLanguage();
    const sips = Number(this.getFlag('status.sips') ?? 0);
    const level = tier(hydration(this));
    if (this.lastSip !== undefined && sips > this.lastSip)
      this.showQuestHintPopup(sip(lang), '#92e7ff');
    else if (this.previousTier && this.previousTier !== level && level === 'thirsty')
      this.showQuestHintPopup(
        words(
          lang,
          'Thirsty · water restores hydration',
          'Sed · bebe agua',
          'Soif · bois de l’eau',
        ),
        '#ffcb80',
      );
    this.lastSip = sips;
    this.previousTier = level;
    const icons = this.conditionIcons.clear();
    const all = activeConditions(this, lang);
    for (const id of ['rest', 'hydrated', 'fed']) {
      if (!all.some((e) => e.id === id)) this.boonUntil.delete(id);
      else if (!this.boonUntil.has(id)) this.boonUntil.set(id, this.time.now + 2200);
    }
    const conditions = all.filter(
      (e) => e.priority > 0 || (this.boonUntil.get(e.id) ?? 0) > this.time.now,
    );
    const left = Math.ceil(this.heartsHud.getBounds().right) + 6;
    const slots = Math.max(0, Math.floor((this.scale.width / 2 - left) / 19));
    const count = Math.min(
      3,
      conditions.length,
      Math.max(0, slots - (conditions.length > slots ? 1 : 0)),
    );
    conditions
      .slice(0, count)
      .forEach((e, i) => drawStatus(icons, e, left + 19 * i, 10, this.time.now));
    const extra = conditions.length - count;
    this.conditionOverflow
      .setText(extra > 0 && slots > count ? '+' + extra : '')
      .setPosition(left + count * 19, 12)
      .setVisible(extra > 0 && slots > count);
  }
  private heartsHud!: Phaser.GameObjects.Text;
  private carHud!: Phaser.GameObjects.Text;
  private livesHud!: Phaser.GameObjects.Text;
  private maneuverHud!: Phaser.GameObjects.Text;
  private sidewinderPrimed = false;
  private thermalVignette: Phaser.GameObjects.Graphics | null = null;
  private thermalVignetteLevel = 0;
  private thermalVignetteHazard: 'hot' | 'cold' = 'cold';
  private nextThermalWarningAtMs = 0;
  private radiationHud!: Phaser.GameObjects.Text;
  private villageHud!: Phaser.GameObjects.Text;
  private wantedHud!: Phaser.GameObjects.Text;
  private biomeHud!: Phaser.GameObjects.Text;
  private performanceHud: Phaser.GameObjects.Text | null = null;
  private questGiverSprite!: Phaser.GameObjects.Sprite;
  private starforgedEnvoySprite: Phaser.GameObjects.Sprite | null = null;
  private archaeologySession: Pick<MolemanArchaeologySession, 'getSnapshot'> | null = null;
  private localArchaeologySession: MolemanArchaeologySession | null = null;
  private remoteArchaeologyId: number | null = null;
  private remoteArchaeologyResultId: number | null = null;
  private remoteArchaeologySequence = 0;
  private archaeologyOverlay: Phaser.GameObjects.Container | null = null;
  private archaeologyBoardGraphics: Phaser.GameObjects.Graphics | null = null;
  private archaeologyText: Phaser.GameObjects.Text | null = null;
  private readonly archaeologySymbolTexts: Phaser.GameObjects.Text[] = [];
  private readonly archaeologyLogMessages: string[] = [];
  private archaeologyLastTickMs = 0;
  private archaeologyLastPresentationMs = 0;
  private ambientAccumulatorMs = 0;
  private ambientFrameMs = 1000 / 60;
  private archaeologyLastTensionPulseMs = 0;
  private archaeologyLastDebugSnapshotMs = 0;
  private archaeologyFinalRewards: ArchaeologyRewardBundle | null = null;
  private archaeologyReturnRoomId: string | null = null;
  private archaeologyReturnForemanId: string | null = null;
  private choicePopupVisible = false;
  private debugSnapshotTimer: Phaser.Time.TimerEvent | null = null;
  private debugInputInteractionCounter = 0;
  private debugNotificationCounter = 0;
  private visibleNotificationCount = 0;
  private maxVisibleNotificationCount = 0;
  private currentNotificationTransactionId: string | null = null;
  private actionStepTransactionCounter = 0;
  private readonly pendingNotificationGroups = new Map<string, PendingNotificationGroup>();
  private readonly seenNotificationDedupeKeys = new Map<string, number>();
  private persistentAutosaveFailureKey: string | null = null;
  private highlightRecorder: MediaRecorder | null = null;
  private highlightStream: MediaStream | null = null;
  private highlightChunks: Blob[] = [];
  private highlightCountdownEvent: Phaser.Time.TimerEvent | null = null;
  private highlightStopEvent: Phaser.Time.TimerEvent | null = null;
  private highlightCountdownText: Phaser.GameObjects.Text | null = null;
  private highlightReviewElement: HTMLDivElement | null = null;
  private highlightVideoUrl: string | null = null;
  private highlightRecordingStartedAtMs = 0;
  private highlightRecordingDurationMs = 0;
  private highlightCountdownRemaining = 0;
  private highlightMode: 'idle' | 'countdown' | 'recording' | 'review' = 'idle';
  private lastDerivedStatsDebugSnapshotMs = 0;
  private readonly choicePopups = new Set<ChoicePopup>();
  private readonly villageResidentSprites: Phaser.GameObjects.Sprite[] = [];
  private readonly villageResidentIndicatorTexts: Phaser.GameObjects.Text[] = [];
  private readonly villageResidentSpeechTexts: Phaser.GameObjects.Text[] = [];
  private readonly villageResidentSleepTexts: Phaser.GameObjects.Text[] = [];
  private readonly villageResidentActivityPropSprites: Phaser.GameObjects.Sprite[] = [];
  private readonly villageResidentBadgeTexts: Phaser.GameObjects.Text[] = [];
  private runtimeSpriteFactory!: RuntimeSpriteFactory;
  private houseRestCounter = 0;
  // Religion choice state
  private chosenReligionId: string | null = null;
  private religionMods: CharacterCreationMods = {};
  // Background and Class choice state
  private chosenBackgroundId: string | null = null;
  private backgroundMods: CharacterCreationMods = {};
  private chosenClassId: string | null = null;
  private classMods: CharacterCreationMods = {};

  paused = true;
  private isDirty = false;
  private currentApple: AppleSnapshot | null = null;
  private snakeCosmetics: Omit<SnakeCosmeticState, 'minimapUnlocked' | 'minimapEnabled'> = {
    unlockedThemes: ['classic'],
    activeTheme: 'classic',
    unlockedHats: [],
    activeHat: null,
    cowboyHatUnlocked: false,
    cowboyHatEquipped: false,
    cowbellUnlocked: false,
    cowbellEquipped: false,
    loudWalkingNoiseUnlocked: false,
    loudWalkingNoiseEnabled: false,
    languageSelected: false,
    languageSet: false,
    activeLanguage: 'en',
    ownedEmoticons: [],
    activeEmoticon: null,
  };
  private pendingFlags: Record<string, unknown> = {};
  private readonly flagsProxy: Record<string, unknown>;
  private lastVisibleLifeCharges = 0;
  private lastJuicedScore = 0;
  private lastJuicedLength = 0;
  private levelUpPrompt: Phaser.GameObjects.Container | null = null;
  private awaitingLevelUpDirection = false;
  private levelUpDirectionUnlocked = false;
  private levelUpDirectionUnlockTimer: Phaser.Time.TimerEvent | null = null;
  private nextDangerPulseAtMs = 0;
  private nextThermalJuiceAtMs = 0;
  private nextPowerupSparkAtMs = 0;
  private nextBabyCryAtMs = 0;
  private deathCutscene: DeathCutsceneState | null = null;
  private activeDatingSequence: DatingSequence | null = null;
  private titleContainer: Phaser.GameObjects.Container | null = null;
  private titleMainContainer: Phaser.GameObjects.Container | null = null;
  private titleSettingsContainer: Phaser.GameObjects.Container | null = null;
  private titleResolutionSettingsContainer: Phaser.GameObjects.Container | null = null;
  private titleDifficultySettingsContainer: Phaser.GameObjects.Container | null = null;
  private titleDlss5SettingsContainer: Phaser.GameObjects.Container | null = null;
  private titleDlss5CurrentText: Phaser.GameObjects.Text | null = null;
  private titleDlss5ToggleButton: Phaser.GameObjects.Container | null = null;
  private titleMultiplayerContainer: Phaser.GameObjects.Container | null = null;
  private titleArchipelagoContainer: Phaser.GameObjects.Container | null = null;
  private serverConnectionMenu: ServerConnectionMenu | null = null;
  private titleGitHubButton: Phaser.GameObjects.Container | null = null;
  private titleHeadingText: Phaser.GameObjects.Text | null = null;
  private titleMessageText: Phaser.GameObjects.Text | null = null;
  private titleCharacterModeText: Phaser.GameObjects.Text | null = null;
  private titleNormalModeButton: Phaser.GameObjects.Container | null = null;
  private titleRaccoonModeButton: Phaser.GameObjects.Container | null = null;
  private titleVisible = true;
  private sceneReady = false;
  private selectedCharacterMode: CharacterMode = this.loadCharacterModeSetting();
  private selectedSeed = '';
  private seedInputText: Phaser.GameObjects.Text | null = null;
  private seedLabel: Phaser.GameObjects.Text | null = null;
  private seedFocused = false;
  private raccoonColorMuteFx: Phaser.FX.ColorMatrix | null = null;
  private readonly archipelagoStorage = new BrowserArchipelagoStorage();
  private archipelagoRunSave: ArchipelagoRunSaveData | null = null;
  private readonly archipelagoClient = new ArchipelagoClient({
    onStatusChanged: (status, message) => this.handleArchipelagoStatus(status, message),
    onConnected: (details) => this.handleArchipelagoConnected(details),
    onReceivedItem: (item) => this.handleArchipelagoReceivedItem(item),
    onPrint: (message) => this.appendArchipelagoLog(message.text),
    onLog: (message) => this.appendArchipelagoLog(message),
    onDeathLink: (deathLink) => this.handleIncomingDeathLink(deathLink),
  });
  private readonly archipelagoCheckTracker = new ArchipelagoCheckTracker({
    onCheck: (locationId, locationName) => this.handleArchipelagoCheck(locationId, locationName),
    onGoalComplete: () => this.handleArchipelagoGoalComplete(),
  });
  private archipelagoServerUrl = 'ws://localhost:38281';
  private archipelagoSlotName = 'Player';
  private archipelagoPassword = '';
  private archipelagoStatus: ArchipelagoConnectionStatus = 'disconnected';
  private archipelagoModeActive = false;
  private archipelagoFocusedControl: ArchipelagoTitleControl = 'serverUrl';
  private archipelagoCarets: Record<ArchipelagoTitleField, number> = {
    serverUrl: 0,
    slotName: 0,
    password: 0,
  };
  private archipelagoServerUrlText: Phaser.GameObjects.Text | null = null;
  private archipelagoSlotNameText: Phaser.GameObjects.Text | null = null;
  private archipelagoPasswordText: Phaser.GameObjects.Text | null = null;
  private archipelagoStatusText: Phaser.GameObjects.Text | null = null;
  private archipelagoLogText: Phaser.GameObjects.Text | null = null;
  private archipelagoConnectButton: Phaser.GameObjects.Container | null = null;
  private archipelagoDisconnectButton: Phaser.GameObjects.Container | null = null;
  private archipelagoBackButton: Phaser.GameObjects.Container | null = null;
  private readonly archipelagoLogLines: string[] = [];
  private readonly archipelagoTrapQueue: ArchipelagoTrapId[] = [];
  private readonly hostedAchievementManager = new AchievementManager(
    ACHIEVEMENT_DEFINITIONS,
    new MemoryAchievementStorage(),
  );
  private hostedAchievementProjection = '';
  private readonly achievementManager = new AchievementManager(
    ACHIEVEMENT_DEFINITIONS,
    new BrowserAchievementStorage(),
  );
  private achievementEnabledApKeys = new Set<string>();
  private achievementGoalPercentage = 60;
  private lastAchievementTownId: string | null = null;
  private lastAchievementWaterTile = '';
  private lastAchievementCowbellTile = '';
  private lastAchievementRoomId = '';
  private achievementRelationshipStages = new Map<string, string>();
  private achievementChildren = new Map<string, number>();
  private achievementMotherLove = new Set<string>();
  private achievementHotSurvivalMs = 0;
  private achievementColdSurvivalMs = 0;
  private achievementCowbellTilesWalked = 0;
  private achievementTrainZonesTraveled = 0;
  private achievementLastEvaluationMs = 0;
  private deathLinkMode: DeathLinkMode = 'off';
  private handlingIncomingDeathLink = false;
  private titleCreditsMode = false;
  private saveLoadMenu: SaveLoadMenu | SaveLoadMenu<HostedCheckpointSummary> | null = null;
  /**
   * The unique session ID for the active game run. Mints a new ID on
   * "New Game"; re-adopts the session of the save when loading.
   */
  private currentSessionId: string | null = null;
  private titleControllerIndex = 0;
  private titleKeyboardNavigation = false;
  private creditsTextLines: Phaser.GameObjects.Text[] = [];
  private creditsContainer: Phaser.GameObjects.Container | null = null;
  private creditsScrollContainer: Phaser.GameObjects.Container | null = null;
  private creditsScrollDistance = 0;
  private creditsScrollTween: Phaser.Tweens.Tween | null = null;
  private creditsDismissZone: Phaser.GameObjects.Container | null = null;
  private cardGameContainer: Phaser.GameObjects.Container | null = null;
  private cardTooltipText: Phaser.GameObjects.Text | null = null;
  private cardControllerItems: Array<{
    id: string;
    container: Phaser.GameObjects.Container;
    onConfirm: () => void;
    enabled: () => boolean;
  }> = [];
  private cardControllerIndex = 0;
  private cardKeyboardFocus = false;
  private booth?: Booth;
  private projection?: Phaser.GameObjects.Image;
  private filmTexture?: Phaser.Textures.CanvasTexture;
  private lastProjection = -1;
  private arcadeSnakeRenderer: ArcadeSnakeRenderer | null = null;
  private comboSpinner: ComboSpinner | null = null;
  private arcadeSnakeSaveData: ArcadeSnakeSaveData = createDefaultArcadeSnakeSaveData();
  private performanceHudVisible = false;
  private performanceSampleMs = 0;
  private performanceSampleFrames = 0;
  private displayedFps = 0;
  private lastRaccoonHungerForPopup: number | null = null;
  minecraftMode = false;
  private minecraftFeature: import('../minecraft/MinecraftFeature.js').MinecraftFeature | null =
    null;
  // Fishing state
  private fishingRegistry!: FishingRegistry;
  private fishingActive = false;
  private fishingGameState: FishingGameState | null = null;
  private fishingMinigame!: FishingMinigame;
  // Baseball state
  private baseballRegistry!: BaseballRegistry;
  private baseballActive = false;
  private baseballMinigame!: BaseballMinigame;

  constructor() {
    super('SnakeScene');
    this.flagsProxy = new Proxy<Record<string, unknown>>({} as Record<string, unknown>, {
      get: (_target, prop) => (typeof prop === 'string' ? this.getFlag(prop) : undefined),
      set: (_target, prop, value) => {
        if (typeof prop === 'string') {
          this.setFlag(prop, value);
        }
        return true;
      },
      deleteProperty: (_target, prop) => {
        if (typeof prop === 'string') {
          this.setFlag(prop, undefined);
        }
        return true;
      },
    });
  }

  private loadDatingPortraitAssets(): Promise<void> {
    const assets = DATING_PORTRAIT_ASSETS.filter(
      (asset) => !asset.onDemand && !this.textures.exists(asset.key),
    );
    if (assets.length === 0) return Promise.resolve();

    return new Promise((resolve) => {
      this.load.once(Phaser.Loader.Events.COMPLETE, () => resolve());
      for (const asset of assets) {
        this.load.svg(asset.key, asset.url, { width: 512, height: 512 });
      }
      this.load.start();
    });
  }

  preload(): void {
    this.load.image(RACCOON_STASH_POPUP_TEXTURE_KEY, RACCOON_STASH_POPUP_ASSET);
    this.load.image(RACCOON_SAD_POPUP_TEXTURE_KEY, RACCOON_SAD_POPUP_ASSET);
    this.load.image(RACCOON_WEIGHT_THRESHOLD_TEXTURE_KEY, RACCOON_WEIGHT_THRESHOLD_ASSET);
    this.load.image(GITHUB_LOGO_TEXTURE_KEY, 'assets/github-logo.png');
    this.load.image(SEATTLE_PHOTO.textureKey, SEATTLE_PHOTO.assetUrl);
  }

  private renderCallsThisFrame = 0;
  private readonly resetRenderCount = () => {
    this.renderCallsThisFrame = 0;
  };
  private readonly countRenderCall = () => {
    this.renderCallsThisFrame += 1;
  };

  getLifecycleDiagnostics() {
    // Phaser exposes no public timer enumeration. Read its clock queues for
    // diagnostics only, accounting for insertion/removal at frame boundaries.
    const timers = new Set<unknown>();
    for (const key of ['_active', '_pendingInsertion']) {
      const queue: unknown = Reflect.get(this.time, key);
      if (Array.isArray(queue)) for (const timer of queue) timers.add(timer);
    }
    const removals: unknown = Reflect.get(this.time, '_pendingRemoval');
    if (Array.isArray(removals)) for (const timer of removals) timers.delete(timer);
    return {
      ...getPhaserLifecycleDiagnostics(this.game),
      updateListeners: this.events.listenerCount(Phaser.Scenes.Events.UPDATE),
      postUpdateListeners: this.events.listenerCount(Phaser.Scenes.Events.POST_UPDATE),
      timers: timers.size,
      actorClocks: this.runtimeReady
        ? this.simulationScheduler.getDiagnostics().clocks.filter((clock) => clock.id === 'actor')
            .length
        : 0,
      actorTicks: this.snakeGame?.getActorSystem().getTickCount() ?? 0,
      generatedRooms: this.snakeGame?.getGeneratedRoomCount() ?? 0,
      renderCallsPerFrame: this.renderCallsThisFrame,
      mode: this.getGameMode(),
      movement: {
        sceneVehicle: Boolean(this.drivingCar),
        activeVehicle: Boolean(this.snakeGame?.getFlag('vehicle.active')),
        manualResumePending: Boolean(this.snakeGame?.getFlag('traversal.manualResumePending')),
        awaitingLevelUpDirection: this.awaitingLevelUpDirection,
        sidewinderPrimed: this.sidewinderPrimed,
        vehicleReconciliations: this.vehicleMovementReconciliations,
      },
    };
  }

  async create() {
    const connectionParams = new URLSearchParams(window.location.search);
    const backend =
      connectionParams.get('multiplayer') === 'server'
        ? null
        : (connectionParams.get('server') ??
          (connectionParams.get('connection') === 'local' ? 'local' : null));

    this.performanceHudVisible =
      new URLSearchParams(window.location.search).get('lifecycle') === '1';
    recordSnakeSceneCreate(this.game);
    this.game.events.on(Phaser.Core.Events.BLUR, this.clearManualHold);
    this.game.events.on(Phaser.Core.Events.HIDDEN, this.clearManualHold);
    this.game.events.on(Phaser.Core.Events.PRE_RENDER, this.resetRenderCount);
    this.events.on(Phaser.Scenes.Events.RENDER, this.countRenderCall);
    this.graphics = this.add.graphics();
    this.wallGraphics = this.add.graphics().setDepth(15);
    this.structurePlacementGraphics = this.add.graphics().setDepth(27);
    // Reduce subpixel jitter and keep lines crisp during shake/zoom
    this.cameras.main.setRoundPixels(true);
    this.runtimeSpriteFactory = new RuntimeSpriteFactory(this);
    this.worldVisualAssets = new WorldVisualAssets(this);
    this.snakeRenderer = new SnakeRenderer(this, this.graphics, this.wallGraphics, this.grid);
    this.firstPersonRenderer = new FirstPersonRenderer(this);
    this.minimapRenderer = new MinimapRenderer(
      {
        x: this.grid.cols * this.grid.cell - 222,
        y: 14,
        width: 216,
        height: 162,
        grid: this.grid,
        getRoom: (roomId) => this.snakeGame.peekCachedRoom(roomId),
      },
      this,
    );
    this.juice = new JuiceManager(this);
    this.applyPlayerSettings();
    this.skillTree = new SkillTreeManager(this, this.juice, {
      baseActionStepIntervalMs: this.baseActionStepIntervalMs,
    });
    this.bossHud = new BossHud(this);
    console.log('[SnakeScene] About to create SaveUI');
    this.saveUI = new SaveUI(this);
    console.log('[SnakeScene] SaveUI created:', this.saveUI);
    console.log('[SnakeScene] saveUI exists:', !!this.saveUI);
    this.pauseUI = new PauseUI(this);

    this.setupInputHandlers();

    this.syncMobileControls();
    // Some browsers (e.g. WebKitGTK on KDE Plasma Mobile) expose no static
    // touch signals at all. The first real tap proves the device has a
    // touchscreen, so grow the deck on demand when auto-detect said "no".
    this.runtimeTouchUnsubscribe = observeRuntimeTouch(() => {
      this.syncMobileControls();
    });

    this.events.once(Phaser.Scenes.Events.SHUTDOWN, this.handleShutdown, this);
    this.events.once(Phaser.Scenes.Events.DESTROY, this.handleShutdown, this);

    this.questHud = new QuestHud(this, {
      position: { x: this.grid.cols * this.grid.cell - 10, y: 8 },
    });
    this.questPopup = new QuestPopup(this);
    this.villageShopPopup = new ChoicePopup(this);
    this.farmingMenu = new FarmingMenu(
      () => this.snakeGame,
      () => this.gameConnection,
      this.villageShopPopup,
      (message) => {
        this.showQuestHintPopup(message, '#a8df9a');
        this.isDirty = true;
      },
    );
    this.farmOverlay = new FarmOverlayRenderer(this, this.grid);
    await this.loadDatingPortraitAssets();
    this.datingScenePopup = new DatingScenePopup(this);
    this.emoticonOverlay = new EmoticonOverlay(this);
    this.inputModeUnsubscribe = this.inputModeManager.onChange((mode) => {
      this.skillTree.setInputMode(mode);
      const controller = mode === 'controller';
      for (const popup of this.choicePopups) popup.setControllerMode(controller);
      this.questPopup.setControllerMode(controller);
      this.datingScenePopup.setControllerMode(controller);
      this.emoticonOverlay.setControllerMode(controller);
      this.saveLoadMenu?.setControllerMode(controller);
      this.saveUI?.setInputMode(mode);
      this.pauseUI?.setInputMode(mode);
      this.arcadeSnakeRenderer?.setInputMode(mode);
      this.fishingMinigame?.setInputMode(mode);
      this.baseballMinigame?.setInputMode(mode);
      this.refreshCardControllerFocus();
      this.refreshTitleControllerSelection();
    });
    this.skillTree.setInputMode(this.inputModeManager.getMode());
    for (const popup of this.choicePopups) {
      popup.setControllerMode(this.inputModeManager.getMode() === 'controller');
    }
    this.questPopup.setControllerMode(this.inputModeManager.getMode() === 'controller');
    this.datingScenePopup.setControllerMode(this.inputModeManager.getMode() === 'controller');
    this.emoticonOverlay.setControllerMode(this.inputModeManager.getMode() === 'controller');
    this.saveUI.setInputMode(this.inputModeManager.getMode());
    this.pauseUI.setInputMode(this.inputModeManager.getMode());
    this.graphics.setDepth(10);

    getDebugBus()?.setRunPhase('title');
    setDebugSnapshotProvider({
      snapshot: () => ({
        scene: this.scene.key,
        paused: this.paused,
        modalState: this.getDebugModalState(),
        titleVisible: this.titleVisible,
        deathCutscene: Boolean(this.deathCutscene),
        lives: this.getDebugLivesState(),
        lifecycle: this.getLifecycleDiagnostics(),
        movementAuthority: this.gameConnection?.getMovementDiagnostics?.() ?? null,
        multiplayerProfile: this.gameConnection?.getMultiplayerProfile?.(),
        game: this.snakeGame && !this.titleVisible ? this.snakeGame.getDebugSnapshot() : null,
      }),
    });
    this.installE2EBridge();

    // Autosave timer: save every 30 seconds during gameplay
    if (!this.sceneClient)
      this.autosaveTimer = this.time.addEvent({
        delay: 30000,
        callback: this.triggerAutosave,
        callbackScope: this,
        repeat: -1,
      });
    this.debugSnapshotTimer = this.time.addEvent({
      delay: 10000,
      callback: this.emitPeriodicDebugSnapshot,
      callbackScope: this,
      repeat: -1,
    });

    // House HUD overlay (hidden by default)
    this.houseHud = this.add
      .text(8, 8, '', { fontFamily: 'monospace', fontSize: '14px', color: '#f5f5f5' })
      .setDepth(30)
      .setVisible(false);
    this.housePanel = this.add
      .rectangle(0, 0, 160, 70, 0x000000, 0.35)
      .setOrigin(0, 0)
      .setDepth(29)
      .setVisible(false)
      .setStrokeStyle(1, 0xcfa77a, 0.6);

    this.questHint = this.add
      .text(8, 8, '', { fontFamily: 'monospace', fontSize: '14px', color: '#e8ffe8' })
      .setDepth(28)
      .setVisible(false);
    this.questHintPanel = this.add
      .rectangle(0, 0, 160, 40, 0x000000, 0.35)
      .setOrigin(0, 0)
      .setDepth(27)
      .setVisible(false)
      .setStrokeStyle(1, 0x6fd9b7, 0.6);
    this.raccoonHungerTimerBar = this.add.graphics().setDepth(28).setVisible(false);
    this.conditionIcons = this.add.graphics().setDepth(28).setVisible(false);
    this.conditionOverflow = this.add
      .text(0, 0, '', { fontFamily: 'monospace', fontSize: '12px', color: '#acf2ff' })
      .setDepth(28)
      .setVisible(false);
    this.heartsHud = this.add
      .text(10, 10, '', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#ff8f8f',
      })
      .setDepth(28)
      .setVisible(false);
    this.carHud = this.add
      .text(10, 30, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#9ad1ff',
        stroke: '#06111a',
        strokeThickness: 2,
      })
      .setDepth(28)
      .setVisible(false);
    this.livesHud = this.add
      .text(10, 30, '', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#fff3a8',
      })
      .setDepth(28)
      .setVisible(false);
    this.maneuverHud = this.add
      .text(10, 52, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#9ad1ff',
        stroke: '#06111a',
        strokeThickness: 2,
      })
      .setDepth(28)
      .setVisible(false);
    this.radiationHud = this.add
      .text((this.grid.cols * this.grid.cell) / 2, 8, '', {
        fontFamily: 'monospace',
        fontSize: '28px',
        color: '#7cff3a',
        stroke: '#06240b',
        strokeThickness: 4,
      })
      .setOrigin(0.5, 0)
      .setDepth(34)
      .setVisible(false);
    this.wantedHud = this.add
      .text(10, 80, '', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#ffd166',
        stroke: '#21140d',
        strokeThickness: 2,
      })
      .setDepth(32)
      .setVisible(false);
    this.villageHud = this.add
      .text((this.grid.cols * this.grid.cell) / 2, 18, '', {
        fontFamily: "Georgia, 'Times New Roman', serif",
        fontSize: '20px',
        color: '#f6e7c1',
        stroke: '#21140d',
        strokeThickness: 2,
      })
      .setOrigin(0.5, 0)
      .setDepth(32)
      .setVisible(false);
    this.biomeHud = this.add
      .text((this.grid.cols * this.grid.cell) / 2, 42, '', {
        fontFamily: "Georgia, 'Times New Roman', serif",
        fontSize: '18px',
        color: '#dfe8ff',
        stroke: '#140d21',
        strokeThickness: 2,
      })
      .setOrigin(0.5, 0)
      .setDepth(32)
      .setVisible(false);

    this.initQuestGiverSprite();

    // Initialize fishing registry and minigame
    this.fishingRegistry = new FishingRegistry({
      rng: () => this.random(),
      getModifiers: () => this.snakeGame.getFishingSpecialModifiers(),
    });

    this.fishingMinigame = new FishingMinigame({
      scene: this,
      authority: backend
        ? {
            pull: (direction) => {
              void this.submitRemote({
                type: 'minigameAction',
                action: 'pull',
                direction,
                playerId: this.snakeGame.getLocalPlayerId(),
              });
            },
            abort: () => {
              void this.submitRemote({
                type: 'minigameAction',
                action: 'abort',
                playerId: this.snakeGame.getLocalPlayerId(),
              });
            },
          }
        : undefined,
      fishingRegistry: this.fishingRegistry,
      onComplete: (result) => {
        this.endFishing(result);
      },
      playSound: (key: string) => {
        try {
          this.sound.play(key, { volume: 0.4 });
        } catch {
          // Sound not available
        }
      },
    });

    // Initialize baseball registry and minigame
    this.baseballRegistry = new BaseballRegistry({ rng: () => this.random() });
    this.baseballMinigame = new BaseballMinigame({
      scene: this,
      authority: backend
        ? {
            swing: () => {
              void this.submitRemote({
                type: 'minigameAction',
                action: 'swing',
                playerId: this.snakeGame.getLocalPlayerId(),
              });
            },
            abort: () => {
              void this.submitRemote({
                type: 'minigameAction',
                action: 'abort',
                playerId: this.snakeGame.getLocalPlayerId(),
              });
            },
          }
        : undefined,
      baseballRegistry: this.baseballRegistry,
      onComplete: (result) => {
        this.endBaseball(result);
      },
    });

    // Set up catchJournal persistence — syncs with snakeGame's flags
    setPersistence({
      get: () => {
        const saved = this.getFlag<CatchEntry[]>('fishing.catchJournal');
        return Array.isArray(saved) ? saved : [];
      },
      set: (newEntries) => {
        this.setFlag('fishing.catchJournal', newEntries);
      },
    });

    // Load saved journal entries
    const savedJournal = this.getFlag<unknown>('fishing.catchJournal');
    if (Array.isArray(savedJournal)) {
      // Entries are already in the persistence layer; no need to load into memory
      // The get() callback above handles reading from persistence
    }

    this.showTitleScreen('main');
    if (backend)
      await this.initializeConnectedClient(backend, connectionParams.get('playerName') ?? 'Player');
    if (connectionParams.get('multiplayer') === 'server') {
      this.showTitleScreen('multiplayer');
      this.showServerConnectionMenu();
    }
    this.sceneReady = true;
  }

  private runtimeInitialization: Promise<void> | null = null;
  private runtimeReady = false;
  private sceneClient: SceneGameClient | null = null;
  private readReplica: SceneReadReplica | null = null;
  private stopLocalAuthority: (() => void) | null = null;
  private nextShotPresentationId = 0;
  private readonly predictedShots = new Set<number>();
  private automaticFirePointer: Phaser.Input.Pointer | null = null;
  private automaticFireAt = 0;
  private longshotScope: Phaser.GameObjects.Graphics | null = null;
  private longshotScopeKey = '';
  private readonly appleBites = new AppleBitePresentation();
  private readonly remoteHold = new PlayerHoldSynchronizer();
  private remoteConnectionStatus: 'connected' | 'reconnecting' | 'closed' = 'connected';
  private readonly presentationFlags = new Map<string, unknown>();
  private actorInteractionContext: { actorId: string; revision: number } | null = null;
  private actorIntentPending = false;

  private async beginActorInteraction(
    actorId: string,
    includeBark: boolean,
  ): Promise<CommandResult> {
    const result = await this.gameConnection.send({
      type: 'actorAction',
      action: 'begin',
      actorId,
      includeBark,
      playerId: this.snakeGame.getLocalPlayerId(),
    });
    if (result.actorOutcome)
      this.actorInteractionContext = { actorId, revision: result.actorOutcome.revision };
    if (!result.ok) this.showQuestHintPopup(result.reason ?? 'Interaction unavailable.', '#ff6b6b');
    return result;
  }

  private async actorIntent(action: Exclude<ActorIntent, 'begin'>): Promise<CommandResult> {
    const context = this.actorInteractionContext;
    if (!context || this.actorIntentPending)
      return { ok: false, reason: 'Interaction unavailable.' };
    this.actorIntentPending = true;
    try {
      const result = await this.gameConnection.send({
        type: 'actorAction',
        action,
        ...context,
        playerId: this.snakeGame.getLocalPlayerId(),
      });
      if (!result.ok)
        this.showQuestHintPopup(
          result.reason ?? result.message ?? 'Interaction unavailable.',
          '#ff6b6b',
        );
      return result;
    } catch (error) {
      console.error('Actor interaction failed:', error);
      const reason = 'Interaction failed. You can retry or leave.';
      this.showQuestHintPopup(reason, '#ff6b6b');
      return { ok: false, reason };
    } finally {
      this.actorIntentPending = false;
    }
  }

  private async datingIntent(
    intent:
      | { action: 'start'; kind: 'talk' | 'flirt' | 'date' }
      | { action: 'choose'; branchId?: string }
      | { action: 'gift'; itemId: string }
      | {
          action: 'arrangement';
          choice: 'monogamy' | 'open-honesty' | 'transactional' | 'reassure';
        },
  ): Promise<CommandResult> {
    const context = this.actorInteractionContext;
    if (!context || this.actorIntentPending)
      return { ok: false, reason: 'Interaction unavailable.' };
    this.actorIntentPending = true;
    try {
      const result = await this.gameConnection.send({
        type: 'datingAction',
        ...context,
        ...intent,
        playerId: this.snakeGame.getLocalPlayerId(),
      });
      if (!result.ok)
        this.showQuestHintPopup(
          result.reason ?? result.actorOutcome?.relationship?.message ?? 'Interaction unavailable.',
          '#ff6b6b',
        );
      return result;
    } finally {
      this.actorIntentPending = false;
    }
  }
  private presentationFeedback: Map<string, unknown> | null = null;
  private localOutcomeSequence = 0;
  private lastRemoteOutcomeSequence = 0;
  private publishedAppearance = '';

  private presentAuthoritativeOutcome(outcome: GameplayOutcome): void {
    if (outcome.playerId !== this.snakeGame.getLocalPlayerId()) return;
    if (this.sceneClient) {
      if (outcome.sequence <= this.lastRemoteOutcomeSequence) return;
      this.lastRemoteOutcomeSequence = outcome.sequence;
    }
    if (outcome.action) this.presentActionOutcome(outcome.action);
    if (outcome.delta)
      this.handleRunDeltaFeedback(
        outcome.delta.scoreBefore,
        outcome.delta.lengthBefore,
        outcome.delta.scoreAfter,
        outcome.delta.lengthAfter,
        outcome.delta.head,
      );
    this.presentGameplayFeedback(outcome.feedback);
  }

  private presentGameplayFeedback(events: GameplayOutcome['feedback']): void {
    try {
      for (const feedback of events) {
        this.presentationFeedback = new Map([[feedback.key, feedback.value]]);
        this.presentStepNotifications();
        this.presentPowerupFeedback();
        this.handlePredationFeedback();
      }
      if (events.length === 0) {
        this.presentationFeedback = new Map();
        this.presentStepNotifications();
      }
    } finally {
      this.presentationFeedback = null;
    }
    this.isDirty = true;
  }

  private presentRoomTransition(roomId: string, head?: Vector2Like): void {
    if (
      !head ||
      this.drivingCar?.kind === 'helicopter' ||
      this.surveyViewportActive ||
      this.surveyAnimating
    )
      return;
    const position = this.tileToWorldInRoom(head, roomId);
    this.juice.roomTransition(position.x, position.y);
  }
  private readonly presentationFlagInputs = new Map<string, string | undefined>();
  get isMultiplayer(): boolean {
    return this.sceneClient !== null;
  }

  get canManageWorld(): boolean {
    return !this.sceneClient || Boolean(this.sceneClient.getSnapshot().permissions?.manageWorld);
  }

  leaveServer(): void {
    if (!this.sceneClient) return;
    this.gameConnection?.disconnect();
    this.stopLocalAuthority?.();
    const url = new URL(window.location.href);
    for (const key of ['server', 'connection', 'enter']) url.searchParams.delete(key);
    url.searchParams.set('multiplayer', 'server');
    window.location.assign(url);
  }

  private ensureGameRuntime(): Promise<void> {
    this.runtimeInitialization ??= this.initializeGameRuntime();
    return this.runtimeInitialization;
  }

  private async initializeGameRuntime(): Promise<void> {
    const registry = await createQuestRegistry();
    this.snakeGame = new SnakeGame(this.createGameConfigForCharacterMode(), registry, this);
    this.snakeGame.setLevelUpCallback((result) => this.presentLevelUp(result));
    this.saveUI.setSeed(this.snakeGame.worldSeed);
    this.atmosphereAudioManager = new AtmosphereAudioManager({
      snakeGame: this.snakeGame,
      getTime: () => this.time.now as number,
      showQuestHintPopup: (message, color) => this.showQuestHintPopup(message, color),
      setIsDirty: (value: boolean) => {
        this.isDirty = value;
      },
      isTitleVisible: () => this.titleVisible,
      isPaused: () => this.paused,
    });
    this.debugTwoSnakesRequested = this.isDebugTwoSnakeRequested();
    this.snakeGame.setJasonDamageCallback((bossId, defeated, scoreBonus) => {
      this.recordAchievementEvent({ type: 'boss:jasonVulnerableDamaged', bossId });
      if (defeated) {
        this.handleJasonDefeat(bossId, scoreBonus);
      }
    });
    this.snakeGame.setFreakTurkeyDamageCallback((bossId, defeated, scoreBonus) => {
      this.recordAchievementEvent({ type: 'boss:freakTurkeyVulnerableDamaged', bossId });
      if (defeated) {
        this.handleFreakTurkeyDefeat(bossId, scoreBonus);
      }
    });
    await this.featureManager.load(this, defaultGameConfig.features.enabled);

    // Wire up minecraft feature instance from the feature registry
    this.minecraftFeature =
      this.featureManager.getFeature<import('../minecraft/MinecraftFeature.js').MinecraftFeature>(
        'minecraft',
      ) ?? null;

    this.runtimeReady = true;
  }

  private async initializeConnectedClient(backend: string, name: string): Promise<void> {
    try {
      let connection: GameConnection;
      if (backend === 'local') {
        const session = await LocalGameSession.create();
        session.registerConnection('local', name, {
          playerId: session.getSnapshot().localPlayerId,
          admin: true,
        });
        connection = new LocalGameConnection(session, (command) => session.executeCommand(command));
        this.stopLocalAuthority = () => session.stop();
        session.start((error) => this.showQuestHintPopup(String(error), '#ff6b6b'));
      } else {
        const remote = new WebSocketGameConnection(backend, name);
        connection = remote;
        this.sceneClient = new SceneGameClient(connection);
        await remote.ready;
      }
      this.gameConnection = connection;
      if (backend !== 'local') {
        this.autosaveTimer?.remove();
        this.autosaveTimer = null;
      }
      this.sceneClient ??= new SceneGameClient(connection);
      const registry = await createQuestRegistry();
      this.readReplica = new SceneReadReplica(
        defaultGameConfig,
        registry,
        this.sceneClient.getSnapshot(),
      );
      this.snakeGame = this.readReplica.game;
      this.gameSession = new RemoteSceneSession(this.sceneClient, connection);
      const initialSnapshot = this.sceneClient.getSnapshot();
      this.remoteHellEscapeRewardSeen = Boolean(
        initialSnapshot.clientState?.flags['cosmetics.hellEscapeUnlocked'],
      );
      if (this.remoteHellEscapeRewardSeen) this.grantHellEscapeRewards(false);
      const restoredAppearance = initialSnapshot.players[initialSnapshot.localPlayerId]?.appearance;
      if (restoredAppearance) {
        const theme = ALL_VILLAGE_SHOP_STYLE_IDS.find((id) => id === restoredAppearance.themeId);
        const hat = ALL_VILLAGE_SHOP_HAT_IDS.find((id) => id === restoredAppearance.activeHat);
        if (theme) {
          this.snakeCosmetics.unlockedThemes = [
            ...new Set([...this.snakeCosmetics.unlockedThemes, theme]),
          ];
          this.snakeCosmetics.activeTheme = theme;
        }
        if (hat)
          this.snakeCosmetics.unlockedHats = [
            ...new Set([...this.snakeCosmetics.unlockedHats, hat]),
          ];
        this.snakeCosmetics.activeHat = hat ?? null;
      }
      this.pendingFlags = {};
      this.saveUI.setSeed(this.snakeGame.worldSeed);
      this.atmosphereAudioManager = new AtmosphereAudioManager({
        snakeGame: this.sceneClient,
        getTime: () => this.time.now,
        showQuestHintPopup: (message, color) => this.showQuestHintPopup(message, color),
        setIsDirty: (value) => {
          this.isDirty = value;
        },
        isTitleVisible: () => this.titleVisible,
        isPaused: () => this.paused,
      });
      await this.featureManager.load(this, ['coreScore', 'coordinates', 'bonusApple']);
      this.runtimeReady = true;
      this.paused = false;
      this.hideTitleScreen();
      if (backend !== 'local') {
        this.partyOverlay = new PartyOverlay(backend, () => this.leaveServer());
        connection.onStatus?.((status) => {
          this.remoteConnectionStatus = status;
          if (status !== 'connected') {
            this.appleBites.reset();
            this.predictedShots.clear();
          }
          this.partyOverlay?.setStatus(status);
        });
      }
      this.unsubscribeSnapshot = connection.onSnapshot((snapshot) => {
        this.partyOverlay?.update(snapshot);
        this.readReplica?.hydrate(snapshot);
        for (const [key, input] of this.presentationFlagInputs) {
          if (JSON.stringify(snapshot.clientState?.flags[key]) !== input) {
            this.presentationFlags.delete(key);
            this.presentationFlagInputs.delete(key);
          }
        }
        this.drivingCar = this.snakeGame.getFlag<DrivingCarState>('vehicle.active') ?? null;
        this.currentSnapshot = snapshot;
        const achievements = this.snakeGame.getFlag<AchievementState>(HOSTED_ACHIEVEMENTS_FLAG);
        const projection = achievements ? JSON.stringify(achievements) : '';
        if (projection !== this.hostedAchievementProjection) {
          this.hostedAchievementProjection = projection;
          if (achievements) this.hostedAchievementManager.restoreState(achievements);
          else this.hostedAchievementManager.resetForNewRun();
          this.skillTree.getOverlay().refreshAchievements();
        }
        this.syncRemoteArchaeology(snapshot.archaeology ?? null);
        this.updateBossEncounter();
        this.maybePresentRandomEncounter();
        const minigame = snapshot.minigame;
        this.fishingActive = minigame?.kind === 'fishing';
        this.baseballActive = minigame?.kind === 'baseball';
        this.fishingMinigame.syncAuthority(
          minigame?.kind === 'fishing' ? minigame.state : null,
          minigame?.kind === 'fishing' ? minigame.result : undefined,
        );
        this.baseballMinigame.syncAuthority(
          minigame?.kind === 'baseball' ? minigame.state : null,
          minigame?.kind === 'baseball' ? minigame.result : undefined,
        );
        this.syncRemoteDeath(
          snapshot.lifecycle?.kind === 'death' ? snapshot.lifecycle.encounter : null,
        );
        this.syncRemoteCreation(snapshot.lifecycle);
        const escapedHell = Boolean(snapshot.clientState?.flags['cosmetics.hellEscapeUnlocked']);
        if (escapedHell && !this.remoteHellEscapeRewardSeen) this.grantHellEscapeRewards();
        this.remoteHellEscapeRewardSeen = escapedHell;
        const skillState =
          this.getFlag<import('../systems/skillTree.js').SkillTreeClientState>(
            'skills.clientState',
          );
        if (skillState) this.skillTree.hydrateClientState(skillState);
        this.currentApple = snapshot.viewport.rooms[snapshot.viewport.centerRoomId]?.apples ?? null;
        this.isDirty = true;
      });
      this.unsubscribeMovement =
        connection.onMovement?.((update) => {
          if (!this.currentSnapshot) return;
          const merged = applyMovementUpdate(this.currentSnapshot, update);
          if (merged === this.currentSnapshot) return;
          this.currentSnapshot = merged;
          this.readReplica?.hydrateMovement(update);
          this.isDirty = true;
        }) ?? null;
      this.unsubscribeEvents = connection.onEvent((event) => {
        if (event.type === 'party.presence' || event.type === 'party.activity') {
          this.partyOverlay?.showNotice(`${event.name} ${event.status}.`);
          return;
        }
        if (event.type === 'archaeology.outcome') {
          if (
            event.playerId === this.snakeGame.getLocalPlayerId() &&
            event.outcome.id === this.remoteArchaeologyId &&
            event.outcome.sequence > this.remoteArchaeologySequence
          ) {
            this.remoteArchaeologySequence = event.outcome.sequence;
            this.presentArchaeologyUpdates(
              event.outcome.state,
              event.outcome.events,
              event.outcome.messages,
            );
          }
          return;
        }
        if (event.type === 'apple.bite') {
          if (event.epoch !== this.currentSnapshot?.replication?.epoch) return;
          this.appleBites.useEpoch(event.epoch);
          if (event.roomId === this.currentRoomId) {
            const playBite = this.appleBites.confirm(event.spawnId, event.revision);
            const position = this.appleEffectPosition(event.position, event.roomId);
            if (playBite) this.playAppleBite(position, event.typeId, event.violenceLevel);
            if (event.streak !== undefined && this.appleBites.claimOutcome(event.spawnId)) {
              this.showSpecialAppleEffectNotification(event.typeId);
              this.juice.appleStreak(position.x, position.y, event.streak, event.typeId);
            }
          }
          this.isDirty = true;
          return;
        }
        if (
          event.type === 'achievement.unlocked' &&
          event.playerId === this.snakeGame.getLocalPlayerId()
        ) {
          this.presentAchievementUnlocks(event.unlocks);
          return;
        }
        if (event.type === 'gameplay.outcome') {
          this.presentAuthoritativeOutcome(event.outcome);
          return;
        }
        if (event.type === 'gameplay.presentation') {
          if (
            event.playerId === this.sceneClient?.getLocalPlayerId() &&
            event.roomId === this.currentRoomId
          )
            this.presentGameplayFeedback(event.feedback);
          return;
        }
        if ('playerId' in event && event.playerId !== this.sceneClient?.getLocalPlayerId()) return;
        if (event.type === 'boss.outcome') this.handleBossEvent(event.event);
        if (event.type === 'toast') this.showQuestHintPopup(event.message, '#9ad1ff');
        if (event.type === 'sound.play') this.playRuntimeSoundCue(event.soundId);
        if (event.type === 'screen.shake')
          this.cameras.main.shake(event.durationMs, event.intensity);
        if (event.type === 'quest.completed')
          this.showQuestHintPopup(`Quest complete: ${event.label}`, '#fff3a8');
        if (event.type === 'item.picked_up') {
          return;
        }
        if (event.type === 'room.changed') this.presentRoomTransition(event.toRoomId, event.head);
        if (event.type === 'player.died') {
          this.isDirty = true;
        }
        if (event.type === 'player.revived') {
          this.isDirty = true;
        }
      });
      connection.onDisconnect?.((reason) => {
        this.paused = true;
        this.showTitleScreen('multiplayer', reason);
        this.showServerConnectionMenu();
      });
      this.isDirty = true;
    } catch (error) {
      this.showTitleScreen('multiplayer', String(error));
      this.showServerConnectionMenu();
    }
  }

  private async submitRemote(command: ClientCommand): Promise<CommandResult> {
    try {
      const result = await this.sceneClient!.send(command);
      if (!result.ok && result.reason) this.showQuestHintPopup(result.reason, '#ff6b6b');
      this.isDirty = true;
      this.skillTree.getOverlay().refresh();
      return result;
    } catch (error) {
      this.showQuestHintPopup(String(error), '#ff6b6b');
      return { ok: false, reason: String(error) };
    }
  }

  requestRemoteProgression(action: 'purchase' | 'cast', id: string): void {
    void this.submitRemote(
      action === 'purchase'
        ? {
            type: 'progressionAction',
            action,
            perkId: id,
            playerId: this.snakeGame.getLocalPlayerId(),
          }
        : {
            type: 'progressionAction',
            action,
            spellId: id,
            playerId: this.snakeGame.getLocalPlayerId(),
          },
    );
  }

  requestRemotePrimaryAbility(): void {
    void this.submitRemote({
      type: 'progressionAction',
      action: 'usePrimary',
      playerId: this.snakeGame.getLocalPlayerId(),
    });
  }

  requestRemoteAbilityBinding(abilityId: string): void {
    void this.submitRemote({
      type: 'progressionAction',
      action: 'bind',
      abilityId,
      playerId: this.snakeGame.getLocalPlayerId(),
    });
  }

  private connectGameSession(): void {
    if (this.gameSession) return;
    this.gameSession = new LocalGameSession({ game: this.snakeGame, allowDebugCommands: true });
    this.gameConnection = new LocalGameConnection(this.gameSession);
    this.unsubscribeSnapshot = this.gameConnection.onSnapshot((snapshot) => {
      this.currentSnapshot = snapshot;
    });
    this.unsubscribeEvents = this.gameConnection.onEvent((event) => {
      if ('playerId' in event && event.playerId === this.snakeGame.getLocalPlayerId()) {
        const value =
          event.type === 'item.picked_up'
            ? event.itemId
            : event.type === 'quest.completed'
              ? event.questId
              : event.type === 'room.changed'
                ? event.toRoomId
                : undefined;
        if (
          value !== undefined &&
          (event.type === 'item.picked_up' ||
            event.type === 'quest.completed' ||
            event.type === 'room.changed')
        ) {
          try {
            const errors = this.snakeGame.dispatchHomeComputerEvent(event.type, value, (message) =>
              this.showQuestHintPopup(message, '#9ad1ff'),
            );
            for (const error of errors) this.showQuestHintPopup(error, '#ff6b6b');
          } catch (error) {
            this.showQuestHintPopup(
              error instanceof Error ? error.message : 'SnekOS hook failed.',
              '#ff6b6b',
            );
          }
        }
      }
      if (event.type === 'room.changed' && event.playerId === this.snakeGame.getLocalPlayerId()) {
        this.presentRoomTransition(event.toRoomId, event.head);
        this.triggerEventAutosave();
      }
      if (event.type === 'toast') {
        this.showQuestHintPopup(event.message, '#9ad1ff');
      }
      if (event.type === 'quest.completed') {
        this.showQuestHintPopup(`Quest complete: ${event.label}`, '#fff3a8');
        this.triggerEventAutosave();
      }
      if (event.type === 'sound.play') {
        this.playRuntimeSoundCue(event.soundId);
      }
      if (event.type === 'screen.shake') {
        const reduced = shouldReduceShake(loadPlayerSettings());
        this.cameras.main.shake(
          reduced ? Math.max(30, Math.floor(event.durationMs / 2)) : event.durationMs,
          scaledShakeIntensity(event.intensity, reduced),
        );
      }
    });
  }

  private setupInputHandlers(): void {
    this.input.keyboard?.on('keydown', (event: KeyboardEvent) => {
      if (this.discoveries.blocking || this.settlementPanel || this.churchPanel || this.bankPanel)
        return;
      if (this.closeComputerTerminal || this.serverConnectionMenu?.visible) return;
      this.emitRawKeyboardDebug(event, 'down');
      this.inputModeManager.markKeyboardInput();
      const key = event.key.toLowerCase();
      if (this.phone?.isOpen()) {
        if (this.phone.isTextInputActive()) return;
        const actions: ControlActionId[] = [
          'move.up',
          'move.down',
          'move.left',
          'move.right',
          'interact.confirm',
          'back.cancel',
          'menu.pause',
          'accessory.activate',
        ];
        const action = actions.find((id) => isKeyboardEventForAction(event, id));
        if (
          action &&
          !(event.repeat && ['interact.confirm', 'accessory.activate'].includes(action))
        ) {
          this.routePhoneAction(action);
        }
        event.preventDefault();
        return;
      }
      if (
        this.sceneClient &&
        !this.remoteDeath &&
        key === 'enter' &&
        !this.sceneClient.getSnapshot().players[this.sceneClient.getLocalPlayerId()].alive
      ) {
        void this.submitRemote({
          type: 'restartRun',
          playerId: this.sceneClient.getLocalPlayerId(),
        }).then((result) => {
          if (result.ok) {
            this.paused = false;
            this.skillTree.hideOverlay();
          }
        });
        return;
      }
      if (
        isKeyboardEventForAction(event, 'accessory.activate') &&
        !event.repeat &&
        this.activateAccessory()
      ) {
        event.preventDefault();
        return;
      }
      const controlDirection = this.getKeyboardControlDirection(event);
      if (this.arcadeSnakeRenderer?.isOpen()) {
        if (this.arcadeSnakeRenderer.handleKeyDown(key)) {
          event.preventDefault();
        }
        return;
      }
      if (this.titleCreditsMode) {
        if (key === 'enter' || key === ' ') {
          event.preventDefault();
          this.hideCreditsScreen();
          this.showTitleScreen('main');
        }
        return;
      }
      if (this.titleVisible) {
        if (this.handleTitleMultiplayerKey(event)) {
          event.preventDefault();
          return;
        }
        if (!this.serverConnectionMenu?.visible) {
          const command = keyboardEventToNavCommand(event);
          if (command && command !== 'scrollUp' && command !== 'scrollDown') {
            this.titleKeyboardNavigation = true;
            if (this.handleTitleControllerCommand(command)) event.preventDefault();
          }
        }
        event.preventDefault();
        return;
      }
      if (this.cardGameContainer) {
        const cardCommand = keyboardEventToNavCommand(event);
        if (cardCommand) {
          this.cardKeyboardFocus = true;
          this.handleCardControllerCommand(cardCommand);
          event.preventDefault();
        }
        return;
      }
      if (this.baseballActive) {
        const baseballCommand = keyboardEventToNavCommand(event);
        if (baseballCommand) {
          this.baseballMinigame.handleControllerCommand(baseballCommand);
          event.preventDefault();
        }
        return;
      }
      if (
        this.datingScenePopup?.handleKeyboardEvent(event) ||
        this.getActiveChoicePopup()?.handleKeyboardEvent(event) ||
        this.questPopup?.handleKeyboardEvent(event) ||
        this.saveLoadMenu?.handleKeyboardEvent(event)
      ) {
        event.preventDefault();
        return;
      }
      if (this.skillTree?.isOverlayVisible()) {
        // Escape closes the pause menu, mirroring controller cancel/menu.
        // Space stays menu.pause (close) rather than confirm; Enter confirms.
        if (event.key === 'Escape' || event.key === ' ') {
          event.preventDefault();
          this.togglePauseMenu(false);
          return;
        }
        // Tab cycles the primary tabs, like the controller shoulders, except
        // on the cheats/controls tabs where Tab belongs to text entry and
        // rebinding (handleTextInput below).
        if (
          event.key === 'Tab' &&
          !['cheats', 'controls'].includes(this.skillTree.getActiveTabId())
        ) {
          event.preventDefault();
          this.skillTree.handleControllerCommand(
            event.shiftKey ? 'primaryTabPrevious' : 'primaryTabNext',
            this.paused,
          );
          return;
        }
        const menuCommand = keyboardEventToNavCommand(event);
        if (menuCommand && this.skillTree.handleControllerCommand(menuCommand, this.paused)) {
          event.preventDefault();
          return;
        }
      }
      if (this.emoticonOverlay?.handleKeyboardEvent(event)) {
        event.preventDefault();
        return;
      }
      if (this.deathCutscene) {
        if (this.questPopup.isVisible() || this.villageShopPopup.isVisible()) {
          return;
        }
        if ([' ', 'enter', 'e'].includes(key)) {
          event.preventDefault();
          this.advanceDeathCutscene();
        }
        return;
      }

      if (this.archaeologySession) {
        if (this.handleArchaeologyKey(key)) {
          event.preventDefault();
        }
        return;
      }

      if (this.skillTree.handleTextInput(event)) {
        event.preventDefault();
        return;
      }

      if (this.awaitingLevelUpDirection && controlDirection) {
        event.preventDefault();
        if (!this.resumeAfterLevelUpDirection()) {
          return;
        }
      }

      // Minecraft mode claims its keys before the skill tree, ability bindings,
      // and fishing can swallow them: Q is ability.primary (always consumed),
      // R is ability.context, and F is the fishing rod. Keys Minecraft does not
      // claim (pause, inventory, tabs) fall through to the shared handlers.
      if (this.minecraftMode && !this.deathCutscene && !this.skillTree?.isOverlayVisible()) {
        if (controlDirection && event.repeat) return;
        if (this.handleMinecraftKey(key, event.shiftKey, controlDirection)) {
          if (controlDirection)
            this.manualHold.press(event.code, controlDirection, performance.now());
          // Minecraft actions run outside the action-step outcome pipeline, so
          // present the feedback they flag right away instead of waiting for
          // the player's next move.
          this.presentMinecraftFeedback();
          this.isDirty = true;
          // Minecraft owns a claimed key outright. Without this return the key
          // falls through to the shared handlers and fires twice: WASD hit the
          // manual-hold branch for a second step, and R (ability.context)
          // announced "Digestive Choice is not unlocked" after placing.
          event.preventDefault();
          return;
        }
      }

      if (!this.paused && this.snakeGame.getFarmTool()) {
        if (isKeyboardEventForAction(event, 'back.cancel')) {
          this.exitFarmTool();
          event.preventDefault();
          return;
        }
        if (isKeyboardEventForAction(event, 'interact.confirm')) {
          void this.performInteractAction();
          event.preventDefault();
          return;
        }
        if (controlDirection) {
          if (!event.repeat) {
            this.manualHold.press(event.code, controlDirection, performance.now());
            this.moveFarmTool(controlDirection);
          }
          event.preventDefault();
          return;
        }
      }

      if (!this.paused && this.snakeGame.getStructurePlacement()) {
        if (isKeyboardEventForAction(event, 'back.cancel')) {
          this.cancelStructurePlacement();
          event.preventDefault();
          return;
        }
        if (isKeyboardEventForAction(event, 'interact.confirm')) {
          this.confirmStructurePlacement();
          event.preventDefault();
          return;
        }
        if (controlDirection) {
          this.moveStructurePlacement(controlDirection);
          event.preventDefault();
          return;
        }
      }

      if (isKeyboardEventForAction(event, 'menu.pause')) {
        this.emitInputActionDebug('menu.pause', 'keyboard', event.code);
        this.togglePauseMenu();
        event.preventDefault();
        return;
      }

      // Tab: Cycle through emoticons
      if (
        key === 'j' &&
        !this.paused &&
        !this.deathCutscene &&
        !this.titleVisible &&
        !this.minecraftMode
      ) {
        event.preventDefault();
        void this.farmingMenu?.open();
        return;
      }
      if (key === 'tab' && !this.paused && !this.deathCutscene && !this.titleVisible) {
        const owned = this.snakeGame.getEmoticonState()?.owned ?? [];
        if (owned.length > 0) {
          this.emoticonOverlay.setOwnedEmoticonIds(owned);
          if (!this.emoticonOverlay.isVisible()) {
            this.emoticonOverlay.show((id) => {
              if (this.sceneClient)
                void this.submitRemote({
                  type: 'emote',
                  playerId: this.sceneClient.getLocalPlayerId(),
                  emoticonId: id,
                });
              else this.snakeGame.setActiveEmoticon(id);
              this.emoticonActivationTime = performance.now();
            });
          } else {
            // Overlay is already visible — Tab cycles via handleKeyboardEvent
            this.emoticonOverlay.handleKeyboardEvent(new KeyboardEvent('keydown', { key: 'Tab' }));
          }
        }
        event.preventDefault();
        return;
      }

      if (this.skillTree.handleKeyDown(key, this.paused)) {
        return;
      }

      if (!this.paused && isKeyboardEventForAction(event, 'ability.context')) {
        this.emitInputActionDebug('ability.context', 'keyboard', event.code);
        this.useContextProgressionAbility();
        event.preventDefault();
        return;
      }

      if (!this.paused && this.sidewinderPrimed && controlDirection) {
        this.tryActivateManeuver(controlDirection);
        this.sidewinderPrimed = false;
        event.preventDefault();
        return;
      }

      if (
        !this.paused &&
        isKeyboardEventForAction(event, 'maneuver.activate') &&
        this.getManeuverState().equippedId
      ) {
        this.emitInputActionDebug('maneuver.activate', 'keyboard', event.code);
        if (this.getManeuverState().equippedId === 'sidewinder') {
          this.sidewinderPrimed = true;
        } else {
          this.tryActivateManeuver();
        }
        event.preventDefault();
        return;
      }

      // Fishing input (F key in action mode)
      if (key === 'f' && !this.fishingActive && !this.paused && !this.titleVisible) {
        const result = this.startFishing();
        if (!result.ok) {
          this.showQuestHintPopup(result.message, '#ff6b6b');
        }
        return;
      }

      // Baseball input (B key in action mode)
      if (key === 'b' && !this.baseballActive && !this.paused && !this.titleVisible) {
        const result = this.startBaseball();
        if (!result.ok) {
          this.showQuestHintPopup(result.message, '#ff6b6b');
        }
        return;
      }

      if (this.drivingCar) {
        if (isKeyboardEventForAction(event, 'interact.confirm')) {
          this.exitCar();
          event.preventDefault();
          return;
        }
        if (controlDirection) {
          this.updateCarInputFromDirection(controlDirection);
          event.preventDefault();
          return;
        }
      }

      if (this.isManualHouseMovementActive()) {
        if (
          isKeyboardEventForAction(event, 'interact.confirm') &&
          this.returnFromManualResumePause()
        ) {
          event.preventDefault();
          this.isDirty = true;
          return;
        }
        if (controlDirection) {
          if (event.repeat) return;
          this.manualHold.press(event.code, controlDirection, performance.now());
          this.takeManualTurn(controlDirection);
          return;
        }
      }

      if (controlDirection) {
        this.emitInputActionDebug('move', 'keyboard', event.code);
        this.setDir(controlDirection.x, controlDirection.y);
      }

      if (isKeyboardEventForAction(event, 'save.quick')) {
        this.emitInputActionDebug('save.quick', 'keyboard', event.code);
        this.saveUI?.save();
      }
      if (isKeyboardEventForAction(event, 'map.toggle')) {
        this.emitInputActionDebug('map.toggle', 'keyboard', event.code);
        const result = this.toggleMinimap();
        if (result) {
          this.showQuestHintPopup(result.message ?? 'Unavailable.', result.color);
        }
      }

      // Shift+C: Toggle Minecraft mode
      if (key === 'c' && event.shiftKey) {
        event.preventDefault();
        if (this.deathCutscene || this.paused) return;
        this.toggleMinecraftMode();
      }

      // Shift+M: Toggle creative mode (only in Minecraft mode)
      if (key === 'm' && event.shiftKey) {
        event.preventDefault();
        if (this.deathCutscene || this.paused) return;
        if (this.minecraftMode && this.minecraftFeature) {
          this.minecraftFeature.toggleCreativeMode(this);
          this.isDirty = true;
          return;
        }
        if (!this.minecraftMode) {
          this.toggleMinecraftMode();
        }
      }

      if (key === '2' && event.shiftKey) {
        event.preventDefault();
        const enabled = !this.snakeGame.isDebugSecondPlayerEnabled();
        this.debugTwoSnakesRequested = enabled;
        this.snakeGame.setDebugSecondPlayerEnabled(enabled);
        this.currentSnapshot = this.gameSession.getSnapshot();
        this.isDirty = true;
        this.showQuestHintPopup(
          enabled ? 'Debug second snake enabled.' : 'Debug second snake disabled.',
          '#9ad1ff',
        );
      }

      if (key === 'w' && event.shiftKey) {
        event.preventDefault();
        void this.gameConnection.send({
          type: 'debugAction',
          action: 'cycleWeather',
          playerId: this.snakeGame.getLocalPlayerId(),
        });
        this.isDirty = true;
        return;
      }

      if (isKeyboardEventForAction(event, 'interact.confirm')) {
        this.performInteractAction();
      }

      // Item equip/test keys removed; equipping is handled in the menu

      // House shop hotkeys (only when in house and not paused)
      if (!this.paused && this.isInHouse()) {
        if (key === '1') this.tryBuyHouse('couch');
        if (key === '2') this.tryBuyHouse('kitchen');
        if (key === '3') this.tryBuyHouse('expand');
        if (key === '4') this.tryBuyHouse('bed');
        if (key === '5') this.tryBuyHouse('plant');
        if (key === '6') this.tryBuyHouse('lamp');
        if (key === '7') this.tryBuyHomeArcadeFromHouse();
        if (key === '8') this.tryBuyHouse('garden');
      }

      // Radio tuning (T key)
      if (key === 't' && !this.paused && !this.deathCutscene && !this.titleVisible) {
        const radioFeature = this.featureManager.getFeature<RadioFeature>('radio');
        if (radioFeature) {
          const station = radioFeature.tuneNext(this);
          const stationName =
            i18n.getFeatureString(`radioStation${station.label}`) ?? station.label;
          const message = i18n
            .getFeatureString('radioStationChanged')
            ?.replace('{station}', stationName);
          this.showQuestHintPopup(message ?? `Station: ${stationName}`, station.color);
          this.isDirty = true;
        }
      }
    });

    this.input.keyboard?.on('keyup', (event: KeyboardEvent) => {
      this.manualHold.release(event.code);
      if (this.closeComputerTerminal) return;
      this.emitRawKeyboardDebug(event, 'up');
      if (this.drivingCar) {
        this.releaseCarInput(event.key.toLowerCase());
      }
    });

    this.input.mouse?.disableContextMenu();
    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.markPointerInputMode(pointer);
      if (this.phone?.isOpen()) return;
      if (this.deathCutscene) {
        if (this.questPopup.isVisible() || this.villageShopPopup.isVisible()) {
          return;
        }
        this.advanceDeathCutscene();
        return;
      }
      if (this.paused || this.questPopup.isVisible()) {
        return;
      }
      if (pointer.button === 2 && this.isLongshotScopeAvailable()) {
        pointer.event.preventDefault();
        this.surveyViewportTool = this.surveyViewportTool === 'longshot' ? null : 'longshot';
        this.showQuestHintPopup(
          this.surveyViewportTool === 'longshot'
            ? 'Longshot: scope raised.'
            : 'Longshot: scope lowered.',
          '#9ad1ff',
        );
        this.isDirty = true;
        return;
      }
      // Minecraft block editing is keyboard-only (Q places, R breaks on the
      // facing tile); past the longshot toggle above, the mouse is left-click
      // mob fighting only, so every other button is ignored.
      if (pointer.button !== 0) {
        return;
      }
      if (!this.sceneClient && !this.minecraftMode && !this.choicePopupVisible) {
        const computer = this.snakeGame.getNearbyComputer();
        if (
          computer &&
          Math.floor(pointer.worldX / this.grid.cell) === computer.x &&
          Math.floor(pointer.worldY / this.grid.cell) === computer.y &&
          this.tryInteractComputer()
        )
          return;
      }
      // Handle Minecraft mode pointer events
      if (this.minecraftMode && this.minecraftFeature) {
        this.minecraftFeature.handlePointerDown(
          this,
          pointer.worldX,
          pointer.worldY,
          pointer.button,
        );
        this.isDirty = true;
        return;
      }
      if (
        !this.snakeGame.hasAdvancedFirearmEquipped() &&
        !this.snakeGame.hasPlayerMeleeEquipped()
      ) {
        const actor = this.snakeGame
          .getActorsInCurrentRoom()
          .find(
            (entry) =>
              entry.presence &&
              (isRealtor(entry.id)
                ? Math.abs((entry.presence.position.x + 0.5) * this.grid.cell - pointer.worldX) <=
                    this.grid.cell &&
                  Math.abs((entry.presence.position.y + 0.05) * this.grid.cell - pointer.worldY) <=
                    this.grid.cell
                : Math.abs((entry.presence.position.x + 0.5) * this.grid.cell - pointer.worldX) <=
                    this.grid.cell / 2 &&
                  Math.abs((entry.presence.position.y + 0.5) * this.grid.cell - pointer.worldY) <=
                    this.grid.cell / 2),
          );
        if (actor) {
          const profile = this.snakeGame
            .getPresentRelationshipProfilesForRoom()
            .find((profile) => profile.actorId === actor.id);
          if (profile && this.snakeGame.canInteractWithActor(actor.id))
            void this.showRelationshipRoot(profile);
          return;
        }
      }
      const head = this.snakeGame?.getSnakeBody?.()[0];
      if (!head) {
        return;
      }
      const aim = this.getToolPointerAim(pointer, head);
      if (!aim) return;
      const { x: dx, y: dy } = aim;
      if (dx === 0 && dy === 0) {
        return;
      }
      const direction =
        Math.abs(dx) >= Math.abs(dy)
          ? { x: dx >= 0 ? 1 : -1, y: 0 }
          : { x: 0, y: dy >= 0 ? 1 : -1 };
      this.handleActiveToolClick(direction, { x: dx, y: dy });
      if (this.snakeGame.getInventory().getEquipped('weapon') === 'weapon-machine-gun') {
        this.automaticFirePointer = pointer;
        this.automaticFireAt = this.time.now + 160;
      }
    });
    this.input.on('pointerup', () => {
      this.automaticFirePointer = null;
    });
    this.input.on('pointerupoutside', () => {
      this.automaticFirePointer = null;
    });

    // Minecraft mode is keyboard-driven, but a stray right-click during play
    // must not pop the browser context menu over the game. preventDefault on
    // pointerdown does not stop the contextmenu event; listen for it on the
    // canvas directly.
    const contextMenuCanvas = this.game.canvas;
    const suppressMinecraftContextMenu = (domEvent: Event): void => {
      if (this.minecraftMode) domEvent.preventDefault();
    };
    contextMenuCanvas.addEventListener('contextmenu', suppressMinecraftContextMenu);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      contextMenuCanvas.removeEventListener('contextmenu', suppressMinecraftContextMenu);
    });
    this.input.on('wheel', (pointer: Phaser.Input.Pointer) => {
      this.markPointerInputMode(pointer);
    });
  }

  private handleActiveToolClick(direction: Vector2Like, aim: Vector2Like): void {
    const aimLength = Math.hypot(aim.x, aim.y);
    const shotAim =
      Number.isFinite(aimLength) && aimLength > 0
        ? { x: aim.x / aimLength, y: aim.y / aimLength }
        : direction;
    if (this.sceneClient) {
      const tool = this.snakeGame.getEquippedActiveTool();
      const head = this.snakeGame.getSnakeBody()[0];
      const powerup = this.snakeGame.getFlag<{ kind: string; remaining: number }>('powerup.active');
      const gun =
        Boolean(this.snakeGame.getFlag('equipment.gunEnabled')) ||
        (powerup?.kind === 'gun' && powerup.remaining > 0);
      const bomb = tool === 'bomb-slingshot';
      const armed =
        bomb || gun || Number(this.snakeGame.getFlag('equipment.libertyFootballCharges') ?? 0) > 0;
      let presentationId: number | undefined;
      if (head && armed && this.remoteConnectionStatus === 'connected') {
        const world = this.tileToWorld(head);
        if (
          gun &&
          !bomb &&
          !this.snakeGame.hasAdvancedFirearmEquipped() &&
          !this.snakeGame.hasPlayerMeleeEquipped()
        ) {
          presentationId = ++this.nextShotPresentationId;
          this.predictedShots.add(presentationId);
          if (this.predictedShots.size > 64) {
            const oldest = this.predictedShots.values().next().value;
            if (oldest !== undefined) this.predictedShots.delete(oldest);
          }
          this.juice.playerShot(world.x, world.y, direction.x, direction.y);
        } else if (!gun || bomb)
          this.juice.attackWindup(world.x, world.y, direction.x, direction.y);
      }
      void this.submitRemote({
        type: 'combatAction',
        action: bomb ? 'bomb' : 'fire',
        direction,
        aim: bomb ? undefined : shotAim,
        aimDistance: bomb ? undefined : Math.min(100, aimLength / this.grid.cell),
        presentationId,
        playerId: this.snakeGame.getLocalPlayerId(),
      }).then((result) => {
        if (!result.ok && presentationId !== undefined) this.predictedShots.delete(presentationId);
      });
      return;
    }
    const activeTool = this.snakeGame.getEquippedActiveTool();
    if (activeTool === 'bomb-slingshot') {
      const result = this.snakeGame.throwBombToward(aim);
      if (!result.ok) {
        this.showQuestHintPopup(result.message, result.color ?? '#ffd166');
      }
      if (result.ok) {
        if (result.roomsChanged) {
          this.markStaticRoomsDirty(new Set(result.roomsChanged));
        }
        this.isDirty = true;
      }
      return;
    }
    if (this.snakeGame.firePlayerShot(direction, undefined, shotAim, aimLength / this.grid.cell)) {
      this.isDirty = true;
    }
  }

  private updateAutomaticFire(): void {
    const pointer = this.automaticFirePointer;
    if (!pointer) return;
    if (
      !pointer.isDown ||
      this.paused ||
      this.titleVisible ||
      this.deathCutscene ||
      this.remoteDeath ||
      this.drivingCar ||
      this.minecraftMode ||
      this.isModalPopupVisible() ||
      this.villageShopPopup?.isVisible() ||
      (this.sceneClient && this.remoteConnectionStatus !== 'connected') ||
      this.snakeGame.getInventory().getEquipped('weapon') !== 'weapon-machine-gun'
    ) {
      this.automaticFirePointer = null;
      return;
    }
    if (this.time.now < this.automaticFireAt) return;
    this.automaticFireAt = this.time.now + 160;
    const head = this.snakeGame.getSnakeBody()[0];
    if (!head) return;
    const origin = this.tileToWorld(head);
    const dx = pointer.worldX - origin.x;
    const dy = pointer.worldY - origin.y;
    if (!dx && !dy) return;
    const direction =
      Math.abs(dx) >= Math.abs(dy) ? { x: Math.sign(dx), y: 0 } : { x: 0, y: Math.sign(dy) };
    this.handleActiveToolClick(direction, { x: dx, y: dy });
  }

  private isLongshotScopeAvailable(): boolean {
    return (
      !this.paused &&
      !this.titleVisible &&
      !this.deathCutscene &&
      !this.remoteDeath &&
      !this.drivingCar &&
      !this.minecraftMode &&
      !this.isModalPopupVisible() &&
      !this.villageShopPopup?.isVisible() &&
      this.snakeGame.getInventory().getEquipped('weapon') === 'weapon-sniper' &&
      Boolean(parseCoordinateRoomId(this.snakeGame.getCurrentRoom().id))
    );
  }

  private updateSurveyToolState(): void {
    if (
      (this.surveyViewportTool === 'longshot' &&
        (this.snakeGame.getInventory().getEquipped('weapon') !== 'weapon-sniper' ||
          this.deathCutscene ||
          this.remoteDeath ||
          this.drivingCar ||
          this.minecraftMode ||
          !parseCoordinateRoomId(this.snakeGame.getCurrentRoom().id))) ||
      (this.surveyViewportTool === 'binoculars' &&
        this.snakeGame.getEquippedAccessoryAction() !== 'binoculars')
    ) {
      this.surveyViewportTool = null;
      this.isDirty = true;
    }
  }

  /** Project combat into the exact room placement used by the survey renderer. */
  private projectToolTile(roomId: string, local: Vector2Like): Vector2Like | undefined {
    if (!this.surveyRooms.length) {
      return roomId === this.currentRoomId ? this.tileToWorldLocalInRoom(local) : undefined;
    }
    const entry = this.surveyRooms.find((candidate) => candidate.roomId === roomId);
    if (!entry) return undefined;
    const cell = this.grid.cell * this.surveyScale;
    return {
      x: (entry.offset.x + local.x + 0.5) * cell,
      y: (entry.offset.y + local.y + 0.5) * cell,
    };
  }

  private getToolPointerAim(
    pointer: Phaser.Input.Pointer,
    head: Vector2Like,
  ): Vector2Like | undefined {
    if (!this.surveyRooms.length) {
      const origin = this.tileToWorld(head);
      return { x: pointer.worldX - origin.x, y: pointer.worldY - origin.y };
    }
    const roomId = this.snakeGame.getCurrentRoom().id;
    const address = parseCoordinateRoomId(roomId);
    const local = {
      x: head.x - (address?.x ?? 0) * this.grid.cols,
      y: head.y - (address?.y ?? 0) * this.grid.rows,
    };
    const origin = this.projectToolTile(roomId, local);
    if (!origin) return undefined;
    const scale = this.surveyRooms.length ? this.surveyScale : 1;
    return { x: (pointer.worldX - origin.x) / scale, y: (pointer.worldY - origin.y) / scale };
  }

  /** Retained range guide shares the shot's swept room traversal and the survey transform. */
  private updateLongshotScope(): void {
    const head = this.snakeGame.getSnakeBody()[0];
    const scoped = this.surveyViewportTool === 'longshot';
    const available =
      head &&
      !this.paused &&
      !this.titleVisible &&
      !this.deathCutscene &&
      !this.remoteDeath &&
      !this.drivingCar &&
      !this.minecraftMode &&
      !this.isModalPopupVisible() &&
      !this.villageShopPopup?.isVisible() &&
      !this.isFirstPersonPresentationActive() &&
      this.snakeGame.getInventory().getEquipped('weapon') === 'weapon-sniper';
    const aim =
      available && head ? this.getToolPointerAim(this.input.activePointer, head) : undefined;
    if (!aim) {
      this.longshotScope?.setVisible(false);
      this.longshotScopeKey = '';
      return;
    }
    const preview = this.snakeGame.previewLongshotAim(aim);
    const cell = this.grid.cell * (this.surveyRooms.length ? this.surveyScale : 1);
    const points = preview.cells.flatMap((entry) => {
      const point = this.projectToolTile(entry.roomId, entry.position);
      return point &&
        point.x >= 0 &&
        point.y >= 0 &&
        point.x <= this.grid.cols * this.grid.cell &&
        point.y <= this.grid.rows * this.grid.cell
        ? [point]
        : [];
    });
    const key = [
      scoped,
      cell,
      preview.blocked,
      ...points.map((point) => `${point.x},${point.y}`),
    ].join(':');
    if (key === this.longshotScopeKey) return;
    this.longshotScopeKey = key;
    const graphics = this.longshotScope ?? (this.longshotScope = this.add.graphics().setDepth(29));
    graphics.clear().setVisible(true);
    if (!points.length) return;
    const tint = preview.blocked ? 0xf5b35b : 0xbce7ff;
    graphics.fillStyle(tint, 0.42);
    for (const point of points) {
      graphics.fillCircle(point.x, point.y, Math.max(1, cell * 0.065));
    }
    const end = points[points.length - 1]!;
    const radius = Math.max(4, cell * 0.34);
    graphics.lineStyle(1.5, tint, 0.85);
    graphics.strokeCircle(end.x, end.y, radius);
    graphics.lineBetween(end.x - radius * 1.4, end.y, end.x + radius * 1.4, end.y);
    graphics.lineBetween(end.x, end.y - radius * 1.4, end.x, end.y + radius * 1.4);
  }

  private activateAccessory(): boolean {
    if (
      !this.runtimeReady ||
      this.isControllerUiContext() ||
      this.isModalPopupVisible() ||
      this.deathCutscene ||
      this.remoteDeath ||
      this.drivingCar ||
      this.minecraftMode ||
      this.snakeGame.getFarmTool() ||
      this.snakeGame.getStructurePlacement()
    )
      return false;
    switch (this.snakeGame.getEquippedAccessoryAction()) {
      case 'snakephone':
        return this.openPhone();
      case 'gopro':
        if (this.sceneClient) {
          this.showQuestHintPopup('GoPro recording is unavailable on this server.', '#ffd166');
        } else {
          this.toggleGoProRecording();
        }
        this.isDirty = true;
        return true;
      case 'binoculars':
        this.surveyViewportTool = this.surveyViewportTool === 'binoculars' ? null : 'binoculars';
        this.showQuestHintPopup(
          this.surveyViewportTool ? 'Binoculars: 3x3 survey active.' : 'Binoculars lowered.',
          '#9ad1ff',
        );
        this.isDirty = true;
        return true;
      default:
        return false;
    }
  }

  private openPhone(): boolean {
    if (
      this.paused ||
      this.titleVisible ||
      this.deathCutscene ||
      this.drivingCar ||
      this.isModalPopupVisible()
    )
      return false;
    if (this.snakeGame.getEquippedAccessoryAction() !== 'snakephone') return false;
    this.ensurePhoneOverlay().show();
    return true;
  }

  private ensurePhoneOverlay(): PhoneOverlay {
    this.phone ??= new PhoneOverlay({
      flashlight: (toggle) => {
        if (toggle) {
          this.phoneLight = !this.phoneLight;
          this.isDirty = true;
        }
        return this.phoneLight;
      },
      read: () => ({
        weather: this.snakeGame.getAtmosphereForRoom(),
        score: this.snakeGame.getScore(),
        state: this.snakeGame.getPhoneState(),
        vehicles: this.snakeGame.getPhoneVehicles(),
        remote: Boolean(this.sceneClient),
        controls: [
          getPrimaryBindingLabelForDisplay('interact.confirm', this.inputModeManager.getMode()) +
            ' Select',
          getPrimaryBindingLabelForDisplay('back.cancel', this.inputModeManager.getMode()) +
            ' Back',
        ].join(' · '),
      }),
      setCart: (cart) => this.snakeGame.setPhoneCart(cart),
      checkout: (tier) => {
        const result = this.snakeGame.checkoutPhoneCart(tier);
        this.isDirty = true;
        return result;
      },
      sendText: (actorId, intent) => {
        const result = this.snakeGame.sendPhoneText(actorId, intent);
        this.isDirty = true;
        return result;
      },
      markRead: (actorId) => this.snakeGame.markPhoneNotificationsRead(actorId),
      setPreviews: (enabled) => this.snakeGame.setPhonePreviews(enabled),
      openBank: () => this.openBank('phone'),
      bankNotice: () => {
        const account = this.snakeGame.getFlag<Account>(bankFlag);
        if (!account?.alerts) return '';
        const notice = this.snakeGame.getDeed()?.notices[0];
        if (notice?.startsWith('Day ' + this.snakeGame.getAtmosphereState().worldDay + ' ·'))
          return notice;
        return bankDigest(account, this.snakeGame.getBankMarket());
      },
      openTerminal: () =>
        this.snakeGame.openPhoneTerminal((message) => this.showQuestHintPopup(message, '#9ad1ff')),
      saveTerminal: (runtime) => {
        if (this.snakeGame.persistPhoneTerminal(runtime)) this.isDirty = true;
      },
      youtube: () => this.skillTree.getOverlay().getPhoneYouTubeManager(),
      youtubeActive: (active) => this.skillTree.getOverlay().setPhoneYouTubeActive(active),
      deliverVehicle: (id, repair) => {
        const result = this.snakeGame.deliverPhoneVehicle(id, repair);
        if (result.ok) {
          this.isDirty = true;
          this.gameSession.refreshSnapshot();
        }
        return result;
      },
    });
    return this.phone;
  }

  private routePhoneAction(action: ControlActionId): boolean {
    if (action === 'accessory.activate') {
      this.phone?.close();
      return true;
    }
    const commands: Partial<Record<ControlActionId, ControllerNavCommand>> = {
      'move.up': 'up',
      'move.down': 'down',
      'move.left': 'left',
      'move.right': 'right',
      'interact.confirm': 'confirm',
      'back.cancel': 'cancel',
      'menu.pause': 'menu',
    };
    const command = commands[action];
    return command ? (this.phone?.navigate(command) ?? false) : false;
  }

  private toggleGoProRecording(): void {
    if (this.highlightMode === 'countdown') {
      this.cancelGoProCountdown('GoPro countdown canceled.');
      return;
    }
    if (this.highlightMode === 'recording') {
      this.finishGoProRecording();
      return;
    }
    if (this.highlightMode !== 'idle') return;
    if (!this.canRecordCanvas()) {
      this.showQuestHintPopup('GoPro unsupported in this browser.', '#ff6b6b');
      return;
    }
    this.highlightMode = 'countdown';
    this.highlightCountdownRemaining = 3;
    this.showGoProCountdown(3);
    this.highlightCountdownEvent = this.time.addEvent({
      delay: 1000,
      repeat: 2,
      callback: () => {
        this.highlightCountdownRemaining -= 1;
        if (this.highlightCountdownRemaining > 0) {
          this.showGoProCountdown(this.highlightCountdownRemaining);
        } else {
          this.startGoProRecording();
        }
      },
    });
  }

  private canRecordCanvas(): boolean {
    const canvas = this.game.canvas as HTMLCanvasElement & {
      captureStream?: (frameRate?: number) => MediaStream;
    };
    return typeof canvas.captureStream === 'function' && typeof MediaRecorder !== 'undefined';
  }

  private showGoProCountdown(value: number): void {
    if (!this.highlightCountdownText) {
      this.highlightCountdownText = this.add
        .text(this.scale.width / 2, this.scale.height / 2, '', {
          fontFamily: 'Arial Black, Arial, sans-serif',
          fontSize: '96px',
          color: '#ffffff',
          stroke: '#111111',
          strokeThickness: 10,
        })
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(2000);
    }
    this.highlightCountdownText.setText(String(value)).setVisible(true).setAlpha(1);
    this.tweens.add({
      targets: this.highlightCountdownText,
      alpha: 0.35,
      scale: 1.25,
      duration: 820,
      ease: 'Cubic.easeOut',
      onComplete: () => this.highlightCountdownText?.setScale(1),
    });
  }

  private startGoProRecording(): void {
    if (this.sceneClient) {
      this.showQuestHintPopup('GoPro recording is unavailable on this server.', '#ffcf70');
      return;
    }
    this.highlightCountdownText?.setVisible(false);
    this.highlightCountdownEvent?.remove(false);
    this.highlightCountdownEvent = null;
    const canvas = this.game.canvas as HTMLCanvasElement & {
      captureStream?: (frameRate?: number) => MediaStream;
    };
    const stream = canvas.captureStream?.(20);
    if (!stream) {
      this.highlightMode = 'idle';
      this.showQuestHintPopup('GoPro could not access the canvas.', '#ff6b6b');
      return;
    }
    const mimeType = this.chooseSupportedVideoType();
    const recorder = mimeType ? new MediaRecorder(stream, { mimeType }) : new MediaRecorder(stream);
    this.highlightStream = stream;
    this.highlightRecorder = recorder;
    this.highlightChunks = [];
    this.highlightRecordingStartedAtMs = this.time.now;
    this.highlightMode = 'recording';
    this.snakeGame.startHighlightRecording(Number(this.getFlag<number>('timeMs') ?? 0));
    recorder.addEventListener('dataavailable', (event) => {
      if (event.data.size > 0) this.highlightChunks.push(event.data);
    });
    recorder.addEventListener('stop', () => this.openGoProReview(recorder.mimeType));
    recorder.start();
    this.showQuestHintPopup('GoPro recording. Click again to finish.', '#ffd166');
    this.highlightStopEvent = this.time.delayedCall(6000, () => this.finishGoProRecording());
  }

  private chooseSupportedVideoType(): string | undefined {
    for (const type of ['video/webm;codecs=vp9', 'video/webm;codecs=vp8', 'video/webm']) {
      if (MediaRecorder.isTypeSupported(type)) return type;
    }
    return undefined;
  }

  private finishGoProRecording(): void {
    if (this.highlightMode !== 'recording') return;
    this.highlightRecordingDurationMs = Math.max(
      0,
      this.time.now - this.highlightRecordingStartedAtMs,
    );
    this.highlightStopEvent?.remove(false);
    this.highlightStopEvent = null;
    if (this.highlightRecorder?.state === 'recording') {
      this.highlightRecorder.stop();
    }
    this.highlightMode = 'review';
  }

  private cancelGoProCountdown(message?: string): void {
    this.highlightCountdownEvent?.remove(false);
    this.highlightCountdownEvent = null;
    this.highlightCountdownText?.setVisible(false);
    this.highlightCountdownRemaining = 0;
    this.highlightMode = 'idle';
    this.snakeGame.cancelHighlightRecording();
    if (message) this.showQuestHintPopup(message, '#9ad1ff');
  }

  private openGoProReview(mimeType: string): void {
    this.stopGoProStream();
    const blob = new Blob(this.highlightChunks, { type: mimeType || 'video/webm' });
    const preview = this.snakeGame.previewHighlightSubmission(
      Date.now(),
      this.highlightRecordingDurationMs,
    );
    const url = URL.createObjectURL(blob);
    this.highlightVideoUrl = url;
    this.paused = true;
    getDebugBus()?.setRunPhase('paused');
    this.highlightReviewElement?.remove();
    const root = document.createElement('div');
    root.style.cssText =
      'position:fixed;inset:0;z-index:9999;background:rgba(2,6,12,.82);display:flex;align-items:center;justify-content:center;font-family:Arial,sans-serif;color:#f8fafc;';
    const panel = document.createElement('section');
    panel.style.cssText =
      'width:min(860px,92vw);max-height:88vh;overflow:auto;background:#111827;border:1px solid #64748b;border-radius:8px;padding:18px;box-shadow:0 24px 70px rgba(0,0,0,.5);';
    const video = document.createElement('video');
    video.src = url;
    video.controls = true;
    video.muted = true;
    video.autoplay = true;
    video.loop = true;
    video.style.cssText = 'width:100%;max-height:48vh;background:#020617;border-radius:6px;';
    const title = document.createElement('h2');
    title.textContent = preview.clip.title;
    title.style.cssText = 'margin:14px 0 6px;font-size:24px;';
    const details = document.createElement('p');
    details.textContent = `${preview.clip.views} predicted views • ${preview.clip.likes} likes • +${preview.clip.followersGained} followers • +${preview.clip.scoreAwarded} score`;
    details.style.cssText = 'margin:0 0 8px;color:#cbd5e1;';
    const tags = document.createElement('p');
    tags.textContent = `Tags: ${preview.clip.tags.join(', ') || 'none'}`;
    tags.style.cssText = 'margin:0 0 14px;color:#93c5fd;';
    const note = document.createElement('p');
    note.textContent =
      'Prototype note: long-term clips need IndexedDB blob storage, three-slot replacement UI, and pause-menu channel/challenge tabs before this graduates from prototype.';
    note.style.cssText = 'margin:0 0 14px;color:#fbbf24;font-size:13px;';
    const actions = document.createElement('div');
    actions.style.cssText = 'display:flex;gap:10px;justify-content:flex-end;';
    const submit = this.createGoProReviewButton('Submit', '#16a34a');
    const del = this.createGoProReviewButton('Delete', '#dc2626');
    submit.addEventListener('click', () => this.submitGoProClip(preview.clip));
    del.addEventListener('click', () => this.deleteGoProClip());
    actions.append(del, submit);
    panel.append(video, title, details, tags, note, actions);
    root.append(panel);
    document.body.append(root);
    this.highlightReviewElement = root;
  }

  private createGoProReviewButton(label: string, color: string): HTMLButtonElement {
    const button = document.createElement('button');
    button.textContent = label;
    button.style.cssText = `border:0;border-radius:6px;background:${color};color:white;padding:10px 16px;font-weight:700;cursor:pointer;`;
    return button;
  }

  private submitGoProClip(clip: HighlightClip): void {
    const state = this.snakeGame.getHighlightReelState();
    const replaceClipId = state.clips.length >= 3 ? state.clips[0]?.id : undefined;
    this.snakeGame.submitHighlightRecording(clip, replaceClipId);
    this.recordAchievementEvent({
      type: 'streaming:followersReached',
      followers: this.snakeGame.getHighlightReelState().channel.followers,
    });
    this.closeGoProReview();
    this.showQuestHintPopup(
      `POSTED: ${clip.title}. ${clip.views} views, ${clip.likes} likes, +${clip.followersGained} followers, +${clip.scoreAwarded} score.`,
      '#ffd166',
    );
    this.isDirty = true;
  }

  private deleteGoProClip(): void {
    this.snakeGame.cancelHighlightRecording();
    this.closeGoProReview();
    this.showQuestHintPopup('GoPro clip deleted.', '#9ad1ff');
  }

  private closeGoProReview(): void {
    this.highlightReviewElement?.remove();
    this.highlightReviewElement = null;
    if (this.highlightVideoUrl) {
      URL.revokeObjectURL(this.highlightVideoUrl);
      this.highlightVideoUrl = null;
    }
    this.highlightChunks = [];
    this.highlightRecorder = null;
    this.highlightMode = 'idle';
    this.paused = false;
    getDebugBus()?.setRunPhase('playing');
  }

  private stopGoProStream(): void {
    for (const track of this.highlightStream?.getTracks() ?? []) {
      track.stop();
    }
    this.highlightStream = null;
  }

  private markPointerInputMode(pointer: Phaser.Input.Pointer): void {
    const pointerType = (pointer.event as PointerEvent | undefined)?.pointerType;
    if (pointerType === 'touch') {
      this.inputModeManager.markTouchInput();
    } else {
      this.inputModeManager.markMouseInput();
    }
  }

  private getKeyboardControlDirection(event: KeyboardEvent): { x: number; y: number } | null {
    const actionId = this.getKeyboardMoveAction(event);
    if (!actionId) return null;
    if (this.isFirstPersonPresentationRequested()) {
      return this.resolveFirstPersonAction(actionId);
    }
    if (actionId === 'move.up') return { x: 0, y: -1 };
    if (actionId === 'move.down') return { x: 0, y: 1 };
    if (actionId === 'move.left') return { x: -1, y: 0 };
    if (actionId === 'move.right') return { x: 1, y: 0 };
    return null;
  }

  private getKeyboardMoveAction(event: KeyboardEvent): ControlActionId | null {
    if (isKeyboardEventForAction(event, 'move.up')) return 'move.up';
    if (isKeyboardEventForAction(event, 'move.down')) return 'move.down';
    if (isKeyboardEventForAction(event, 'move.left')) return 'move.left';
    if (isKeyboardEventForAction(event, 'move.right')) return 'move.right';
    return null;
  }

  private resolveFirstPersonDirection(direction: Vector2Like): Vector2Like | null {
    const actionId = directionToMoveAction(direction);
    return actionId ? this.resolveFirstPersonAction(actionId) : null;
  }

  private resolveFirstPersonAction(actionId: ControlActionId): Vector2Like | null {
    if (!this.isFirstPersonControlsActive()) return null;
    const mapped = mapFirstPersonMoveAction(
      actionId,
      this.firstPersonInputFacing ?? this.snakeGame.getDirection(),
    );
    if (mapped) {
      this.firstPersonInputFacing = mapped;
    }
    return mapped;
  }

  private isFirstPersonPresentationRequested(): boolean {
    return !this.booth && Boolean(this.getFlag<boolean>('equipment.firstPersonView'));
  }

  private isFirstPersonControlsActive(): boolean {
    return (
      this.isFirstPersonPresentationRequested() &&
      !this.surveyViewportActive &&
      !this.surveyAnimating &&
      !this.drivingCar &&
      !this.minecraftMode &&
      this.snakeGame.getCharacterMode() !== 'raccoon'
    );
  }

  private isFirstPersonPresentationActive(): boolean {
    return (
      this.isFirstPersonPresentationRequested() &&
      !this.surveyViewportActive &&
      !this.surveyAnimating &&
      !this.drivingCar &&
      !this.minecraftMode &&
      this.snakeGame.getCharacterMode() !== 'raccoon'
    );
  }

  private readonly presentationRoomCache = new PresentationRoomCache();

  private buildCurrentWorldPresentationScene(
    roomSnapshot: ClientRoomSnapshot,
    options: {
      snakeBody: readonly Vector2Like[];
      direction: Vector2Like;
      apple?: AppleSnapshot | null;
      hiddenAppleTile?: Vector2Like;
      enemies: readonly EnemyInstance[];
      followers: readonly EnemyInstance[];
      animals: readonly AnimalInstance[];
      bullets: readonly BulletInstance[];
      footballs: readonly FootballInstance[];
      bombs: readonly BombInstance[];
      alchemyStation?: { roomId: string; x: number; y: number } | null;
      computer?: ComputerLocation;
      atmosphere?: ResolvedAtmosphereView;
    },
  ): WorldRenderScene {
    return buildWorldPresentationScene({
      roomCache: this.presentationRoomCache,
      rooms: [
        {
          room: roomSnapshot,
          apple: options.apple,
          hiddenAppleTile: options.hiddenAppleTile,
          enemies: options.enemies,
          followers: options.followers,
          animals: options.animals,
          bullets: options.bullets,
          footballs: options.footballs,
          bombs: options.bombs,
          alchemyStation: options.alchemyStation,
          computer: options.computer,
          runtimeNpcs: this.getFirstPersonRuntimeNpcs(roomSnapshot.id),
        },
      ],
      currentRoomId: roomSnapshot.id,
      grid: this.grid,
      snakeBody: options.snakeBody,
      direction: options.direction,
      assets: this.worldVisualAssets,
      atmosphere: options.atmosphere,
    });
  }

  private buildFirstPersonMovementPresentationState(
    roomSnapshot: ClientRoomSnapshot,
    snakeBody: readonly Vector2Like[],
    direction: Vector2Like,
  ): FirstPersonMovementPresentationState | undefined {
    const currentHead = snakeBody[0];
    if (!currentHead) {
      return undefined;
    }
    const previous = this.getFlag<{
      body?: Vector2Like[];
      roomId?: string;
      direction?: Vector2Like;
    }>('internal.previousSnapshot');
    const previousHead = previous?.body?.[0];
    if (!previousHead || previous.roomId !== roomSnapshot.id) {
      return undefined;
    }
    const actionClock = this.getActionClockDiagnostics();
    const phase =
      actionClock.intervalMs > 0
        ? Phaser.Math.Clamp(actionClock.accumulatorMs / actionClock.intervalMs, 0, 1)
        : 1;
    return {
      previousHead: this.toRoomLocalTile(previousHead, roomSnapshot.id),
      currentHead: this.toRoomLocalTile(currentHead, roomSnapshot.id),
      previousDirection: previous.direction ?? direction,
      currentDirection: direction,
      phase,
    };
  }

  private toRoomLocalTile(point: Vector2Like, roomId: string): Vector2Like {
    const address = parseCoordinateRoomId(roomId);
    if (!address) {
      return { ...point };
    }
    return {
      x: point.x - address.x * this.grid.cols,
      y: point.y - address.y * this.grid.rows,
    };
  }

  private handleMobileControlAction(actionId: ControlActionId): void {
    this.inputModeManager.markTouchInput();
    this.emitInputActionDebug(actionId, 'touch');
    if (this.phone?.isOpen()) {
      this.routePhoneAction(actionId);
      return;
    }
    if (actionId === 'accessory.activate') {
      this.activateAccessory();
      return;
    }

    if (this.snakeGame.getFarmTool()) {
      if (actionId === 'interact.confirm') void this.performInteractAction();
      else if (actionId === 'back.cancel') this.exitFarmTool();
      return;
    }
    if (this.snakeGame.getStructurePlacement()) {
      if (actionId === 'interact.confirm') {
        this.confirmStructurePlacement();
      } else if (actionId === 'back.cancel') {
        this.cancelStructurePlacement();
      }
      return;
    }

    // Minecraft mode on touch: X breaks and Y places — the same facing-tile
    // actions the controller carries, so the deck needs no mode-specific
    // wiring beyond this intercept (the deck itself swaps M for Y; see
    // getMobileActionButtons). The wise old snake mines what it looks at.
    if (
      this.minecraftMode &&
      !this.deathCutscene &&
      !this.skillTree?.isOverlayVisible() &&
      this.minecraftFeature
    ) {
      const minecraftAction = getMinecraftControllerAction(actionId);
      if (minecraftAction === 'break') {
        this.minecraftFeature.handleKeyboardBreak(this);
        this.presentMinecraftFeedback();
        return;
      }
      if (minecraftAction === 'place') {
        this.minecraftFeature.handleKeyboardPlace(this);
        this.presentMinecraftFeedback();
        return;
      }
    }

    if (actionId === 'interact.confirm') {
      this.performInteractAction();
      return;
    }

    if (actionId === 'ability.context') {
      this.useContextProgressionAbility();
      return;
    }

    if (actionId === 'ability.primary') {
      this.skillTree.handleControllerCommand('primary', this.paused);
      return;
    }

    if (actionId === 'maneuver.activate') {
      this.tryActivateManeuver();
      return;
    }

    if (actionId === 'map.toggle') {
      const result = this.toggleMinimap();
      if (result) {
        this.showQuestHintPopup(result.message ?? 'Unavailable.', result.color);
      }
      return;
    }

    if (actionId === 'back.cancel') {
      if (this.paused) {
        this.togglePauseMenu(false);
      }
      return;
    }
  }

  /**
   * Creates or destroys the touch control deck according to the saved
   * preference (auto/on/off) and the browser's touch signals.
   */
  syncMobileControls(): void {
    // The deck never exists while the title screen is up: it would eat the
    // play area on a phone, and the shell sizing watches for the deck.
    const shouldShow =
      !this.titleVisible &&
      shouldShowTouchControls(loadTouchControlsPreference(), createBrowserTouchEnvironment());
    if (shouldShow && (!this.mobileControls || this.mobileControlsMode !== this.minecraftMode)) {
      // Toggling Minecraft mode rebuilds the deck: the action diamond swaps
      // M (maneuver) for Y (place) so every MC action has a touch binding.
      this.mobileControls?.destroy();
      this.mobileControls = createMobileControls(
        this.buildMobileControlsCallbacks(),
        this.minecraftMode,
      );
      this.mobileControlsMode = this.minecraftMode;
    } else if (!shouldShow && this.mobileControls) {
      this.mobileControls.destroy();
      this.mobileControls = null;
      this.mobileControlsMode = null;
    }
  }

  private buildMobileControlsCallbacks() {
    return {
      onDirection: (x: number, y: number) => {
        if (this.titleVisible || !this.runtimeReady) return;
        this.inputModeManager.markTouchInput();
        if (this.phone?.isOpen()) {
          const action = directionToMoveAction({ x, y });
          if (action) this.routePhoneAction(action);
          return;
        }
        if (this.awaitingLevelUpDirection && !this.resumeAfterLevelUpDirection()) {
          return;
        }
        const mappedDirection = this.resolveFirstPersonDirection({ x, y });
        if (this.isFirstPersonPresentationRequested() && !mappedDirection) return;
        const direction = mappedDirection ?? { x, y };
        if (this.snakeGame.getStructurePlacement()) {
          this.moveStructurePlacement(direction);
          return;
        }
        if (this.snakeGame.getFarmTool()) {
          this.moveFarmTool(direction);
          return;
        }
        if (this.isManualHouseMovementActive() || (this.minecraftMode && !this.deathCutscene)) {
          this.takeManualTurn(direction);
        } else {
          this.setDir(direction.x, direction.y);
        }
      },
      onTogglePause: () => {
        if (this.titleVisible || !this.runtimeReady) return;
        this.inputModeManager.markTouchInput();
        this.emitInputActionDebug('menu.pause', 'touch');
        if (this.phone?.isOpen()) {
          this.phone.close();
          return;
        }
        if (this.snakeGame.getStructurePlacement()) {
          this.cancelStructurePlacement();
          return;
        }
        if (this.snakeGame.getFarmTool()) {
          this.exitFarmTool();
          return;
        }
        this.togglePauseMenu();
      },
      onAction: (actionId: ControlActionId) => {
        this.handleMobileControlAction(actionId);
      },
    };
  }

  private setTouchControlsPreference(preference: TouchControlsPreference): void {
    saveTouchControlsPreference(preference);
    this.syncMobileControls();
    this.refreshTitleTouchControlsButton();
  }

  private refreshTitleTouchControlsButton(): void {
    const button = this.titleTouchControlsButton;
    if (!button) {
      return;
    }
    const preference = loadTouchControlsPreference();
    const label =
      preference === 'on'
        ? 'Touch Controls: On'
        : preference === 'off'
          ? 'Touch Controls: Off'
          : 'Touch Controls: Auto';
    button.setData('titleBaseLabel', label);
    const text = button.getData('titleLabelText') as Phaser.GameObjects.Text | undefined;
    this.setTitleButtonSelected(button, preference !== 'auto');
    text?.setText(label);
  }

  private useContextProgressionAbility(): boolean {
    if (this.paused || this.titleVisible || this.deathCutscene) return false;
    if (this.sceneClient) {
      void this.submitRemote({
        type: 'maneuverAction',
        action: 'digest',
        playerId: this.snakeGame.getLocalPlayerId(),
      }).then((result) => {
        if (result.message)
          this.showQuestHintPopup(
            result.message ?? 'Unavailable.',
            result.ok ? '#5dd6a2' : '#ffd166',
          );
      });
      return true;
    }
    const result = this.snakeGame.cycleDigestiveMode();
    this.showQuestHintPopup(result.message ?? 'Unavailable.', result.ok ? '#5dd6a2' : '#ffd166');
    this.skillTree.getOverlay().refresh();
    return result.ok;
  }

  private tryActivateManeuver(relativeDirection?: { x: number; y: number }): boolean {
    const state = this.snakeGame.getManeuverState();
    if (!state.equippedId || !state.learnedIds.includes(state.equippedId)) return false;
    if (this.drivingCar || this.paused || this.titleVisible || this.deathCutscene) return false;
    if (this.sceneClient) {
      void this.submitRemote({
        type: 'maneuverAction',
        action: 'activate',
        direction: relativeDirection,
        playerId: this.snakeGame.getLocalPlayerId(),
      }).then((result) => {
        const id = this.snakeGame.getManeuverState().equippedId;
        if (result.ok && id) this.playManeuverJuice(id);
        else this.playManeuverRejectedJuice();
      });
      return true;
    }
    const result = this.snakeGame.activateManeuver(relativeDirection);
    if (result.ok && result.id) {
      this.playManeuverJuice(result.id);
    } else {
      this.playManeuverRejectedJuice();
      if (result.reason === 'form') {
        this.showQuestHintPopup(result.message, '#ff9f1c');
      }
    }
    this.skillTree.getOverlay().refresh();
    this.isDirty = true;
    return result.ok;
  }

  private playManeuverJuice(id: ManeuverId): void {
    const path = this.getFlag<{
      id?: ManeuverId;
      path?: { x: number; y: number }[];
      roomId?: string;
    }>('ui.maneuver.path');
    const head = this.snakeGame.getSnakeBody()[0];
    const fallback = head ? this.tileToWorld(head) : this.cameras.main.midPoint;
    const worldPath =
      path?.id === id && path.path && path.roomId
        ? path.path.map((point) => this.tileToWorldInRoom(point, path.roomId!))
        : undefined;
    this.juice.maneuverUse(id, fallback.x, fallback.y, worldPath);
    this.setFlag('ui.maneuver.path', undefined);
  }

  private playManeuverRejectedJuice(): void {
    const head = this.snakeGame.getSnakeBody()[0];
    const world = head ? this.tileToWorld(head) : this.cameras.main.midPoint;
    this.juice.maneuverRejected(world.x, world.y);
  }

  /**
   * Minecraft-mode "use" action for the Interact binding (South button, touch
   * A button): use the special block in front of the snake first, then fall
   * back to eating. Returns false when the facing tile is ordinary and there
   * is nothing edible, so the generic interaction chain (NPCs, quest boards,
   * shops) still runs in Minecraft mode. The wise old snake uses what it
   * looks at, one tile ahead.
   */
  private tryMinecraftUseAction(): boolean {
    const feature = this.minecraftFeature;
    if (!this.minecraftMode || !feature) return false;
    if (this.skillTree?.isOverlayVisible()) return false;
    if (feature.interactFacingSpecialBlock(this)) {
      this.presentMinecraftFeedback();
      return true;
    }
    if (!feature.hasEdibleFood()) return false;
    feature.tryEatFood(this);
    this.presentMinecraftFeedback();
    return true;
  }

  private projectFilm() {
    const video = this.booth?.video;
    if (!video) {
      if (this.projection) {
        this.projection.destroy();
        this.projection = undefined;
        this.textures.remove('disco-screen');
        this.filmTexture = undefined;
        this.lastProjection = -1;
      }
      return;
    }
    if (video.readyState < 2 || Math.abs(video.currentTime - this.lastProjection) < 1 / 30) return;
    if (!this.filmTexture) {
      this.filmTexture = this.textures.createCanvas('disco-screen', 640, 480) ?? undefined;
      if (!this.filmTexture) return;
      const c = this.grid.cell;
      this.projection = this.add
        .image(
          (Math.floor(this.grid.cols / 2) + 0.5) * c,
          (Math.floor(this.grid.rows / 2) + 0.5) * c,
          'disco-screen',
        )
        .setDisplaySize(12 * c, 9 * c)
        .setDepth(16)
        .setAlpha(0.88);
    }
    this.lastProjection = video.currentTime;
    this.filmTexture.context.drawImage(video, 0, 0, 640, 480);
    this.filmTexture.refresh();
  }
  private danceFloor() {
    return (
      this.snakeGame.getCurrentRoom().layer?.templateId === 'disco' &&
      onFloor(this.getHeadLocalPosition(), this.grid)
    );
  }
  private openDance() {
    if (this.sceneClient) {
      this.showQuestHintPopup('Dancing is available in local games.', '#ffcf70');
      return;
    }
    this.paused = true;
    const { context, output } = this.juice.danceAudio;
    this.booth = new Booth(
      context,
      output,
      (score, film) => {
        if (score) this.addScoreDirect(score, 'encounter');
        if (film) this.recordAchievementEvent({ type: 'disco:screening' });
        this.persistSessionProgress();
      },
      () => {
        this.booth = undefined;
        this.projectFilm();
        this.paused = false;
        this.isDirty = true;
        this.updateTownMusic();
      },
    );
    this.updateTownMusic();
  }
  private async performInteractAction(): Promise<void> {
    if (this.booth) return;
    if (!this.paused && !this.choicePopupVisible && !this.offeredQuest && this.danceFloor()) {
      this.openDance();
      return;
    }
    if (this.settlementPanel || this.closeComputerTerminal || this.churchPanel || this.bankPanel)
      return;
    if (this.tryMinecraftUseAction()) return;
    if (this.tryPlaceAlchemyStation()) return;
    if (await this.interactFarmTarget()) return;
    if (this.snakeGame.getStructurePlacement()) {
      this.confirmStructurePlacement();
      return;
    }
    const property = this.snakeGame.getPropertyView();
    if (property.target?.direct && !this.paused && !this.choicePopupVisible && !this.offeredQuest) {
      this.openBank('property');
      return;
    }
    if (this.tryInteractComputer()) return;
    if (this.tryEnterCar()) return;
    if (await this.tryInteractHouseGarden()) return;
    if (
      this.snakeGame.getChurchInvite(founders[0]) === 'disciple' &&
      this.snakeGame.canInteractWithActor(founders[0]) &&
      this.tryInteractRelationshipNpc()
    )
      return;
    if (this.tryInteractQuestTarget()) return;
    if (this.tryInteractArcadeCabinet()) return;
    if (this.tryInteractMcDonaldsCashier()) return;
    if (this.tryInteractMcDonaldsToilet()) return;
    if (this.tryInteractSnakeCanesCashier()) return;
    const bank = this.snakeGame.getNearbyBank();
    if (bank && !this.paused && !this.choicePopupVisible && !this.offeredQuest) {
      this.openBank(bank);
      return;
    }
    if (
      !this.paused &&
      !this.choicePopupVisible &&
      !this.offeredQuest &&
      this.snakeGame.isNearWorkbench()
    ) {
      this.openWorkbench();
      return;
    }
    if (this.tryChurch()) return;
    if (this.tryInteractArcaneShrine()) return;
    if (this.tryInteractAlchemyStation()) return;
    if (
      (property.target || property.sign || property.nearCollector) &&
      !this.paused &&
      !this.choicePopupVisible &&
      !this.offeredQuest
    ) {
      this.openBank('property');
      return;
    }
    if (this.tryInteractTownQuestBoard()) return;
    if (await this.tryInteractTownBuildingDoor()) return;
    if (await this.tryInteractTownGuildGrate()) return;
    if (this.tryReadSign()) return;
    if (this.tryInteractLibertyStructure()) return;
    if (this.tryInteractMolemanDigSite()) return;
    // A merchant is an NPC first: their actor menu owns Talk, Pick Pocket, and Shop.
    // The legacy scenery shop handlers remain fallbacks for unmaterialized actors.
    if (await this.tryInteractFrontierRemains()) return;
    if (this.tryInteractRelationshipNpc()) return;
    if (this.tryInteractGarageMechanic()) return;
    if (this.tryInteractVillageShopkeeper()) return;
    if (this.tryInteractGoblinShopkeeper()) return;
    if (await this.tryInteractQuestGiver()) return;
    if (this.tryInteractBulletTrain()) return;
    if (this.tryInteractRollercoaster()) return;
    if (this.tryInteractSubway()) return;
    if (this.isInHouse()) this.openHouseUpgradeMenu();
  }

  private async interactFarmTarget(): Promise<boolean> {
    const tool = this.snakeGame.getFarmTool();
    const head = this.snakeGame.getSnakeBody()[0];
    const pos = head && this.snakeGame.resolveRoomPosition(head);
    const farmingMenu = this.farmingMenu;
    if (!pos || !head || !farmingMenu) return false;
    const facing = this.snakeGame.getFarmToolTarget();
    const target = { dx: facing.x, dy: facing.y };
    const cell = this.snakeGame
      .getFarmCells()
      .find((entry) => entry.x === pos.localX + facing.x && entry.y === pos.localY + facing.y);
    let action:
      | 'till'
      | 'plant'
      | 'water'
      | 'harvest'
      | 'compost'
      | 'magicBed'
      | 'toggleGate'
      | undefined;
    let seed: string | undefined;
    if (tool === 'farm-hoe') action = 'till';
    else if (tool === 'watering-can' || tool === 'garden-watering-can') action = 'water';
    else if (tool === 'farm-compost' || tool === 'garden-fertilizer') action = 'compost';
    else if (tool === 'farm-magic-bed') action = 'magicBed';
    else if (tool?.startsWith('seed-')) {
      action = 'plant';
      seed = tool;
    } else if (cell?.crop?.stage === 'ready') action = 'harvest';
    if (
      !action &&
      !tool &&
      this.snakeGame
        .placedStructures(this.currentRoomId)
        .some((structure) =>
          structure.cells.some(
            (part) =>
              part.localX === pos.localX + facing.x &&
              part.localY === pos.localY + facing.y &&
              part.tile === 'D',
          ),
        )
    )
      action = 'toggleGate';
    if (!action) return false;
    const room = this.snakeGame.getCurrentRoom();
    if (action === 'harvest' && cell?.crop && isVillageFarmPlot(room, cell.x, cell.y)) {
      const cropInstanceId = cell.crop.instanceId;
      const contextToken = this.snakeGame.getFarmContextToken();
      this.villageShopPopup.show(
        `${room.village?.name ?? 'Village'} — private field`,
        [
          { id: 'leave', title: 'Leave', description: 'The crop belongs to the villagers.' },
          {
            id: 'steal',
            title: 'Steal harvest',
            description: 'Take the produce. Anyone nearby may witness the theft.',
          },
        ],
        (id) => {
          if (id !== 'steal') return;
          if (this.snakeGame.getFarmContextToken() !== contextToken) {
            this.showQuestHintPopup('You moved. Select the crop again.', '#ffd166');
            return;
          }
          void farmingMenu.perform('harvest', target, undefined, cropInstanceId).then((result) => {
            this.showQuestHintPopup(result.message, result.ok ? '#5dd6a2' : '#ffd166');
            this.isDirty = true;
          });
        },
      );
      return true;
    }
    const result = await farmingMenu.perform(action, target, seed);
    this.showQuestHintPopup(result.message, result.ok ? '#5dd6a2' : '#ffd166');
    this.isDirty = true;
    if (result.ok && seed && this.snakeGame.getInventory().getItemCount(seed) === 0) {
      this.exitFarmTool();
    }
    return true;
  }

  private moveFarmTool(direction: Vector2Like): boolean {
    if (this.pendingSteps >= 2 || !this.stepBudget.take(performance.now())) return true;
    if (this.sceneClient) {
      this.pendingSteps++;
      void this.submitRemote({
        type: 'farmToolAction',
        action: 'step',
        direction,
        playerId: this.snakeGame.getLocalPlayerId(),
      }).then((result) => {
        this.pendingSteps--;
        if (!result.ok && (result.message || result.reason))
          this.showQuestHintPopup(result.message ?? result.reason ?? 'Blocked.', '#ffd166');
        this.isDirty = true;
      });
    } else {
      const result = this.snakeGame.stepFarmToolMode(direction);
      if (!result.ok) this.showQuestHintPopup(result.message, '#ffd166');
      this.gameSession.refreshSnapshot();
      this.isDirty = true;
    }
    return true;
  }

  private exitFarmTool(): void {
    this.manualHold.release();
    if (this.sceneClient) {
      void this.submitRemote({
        type: 'farmToolAction',
        action: 'exit',
        playerId: this.snakeGame.getLocalPlayerId(),
      }).then(() =>
        this.submitRemote({
          type: 'playerInteraction',
          mode: 'playing',
          playerId: this.snakeGame.getLocalPlayerId(),
        }),
      );
    } else {
      this.snakeGame.exitFarmToolMode();
      this.gameSession.refreshSnapshot();
    }
    this.isDirty = true;
  }

  private moveStructurePlacement(direction: Vector2Like): boolean {
    if (this.sceneClient) {
      void this.submitRemote({
        type: 'construction',
        action: 'step',
        direction,
        playerId: this.snakeGame.getLocalPlayerId(),
      });
      return true;
    }
    this.snakeGame.stepStructurePlacement(direction);
    this.gameSession.refreshSnapshot();
    this.isDirty = true;
    return true;
  }

  private confirmStructurePlacement(): void {
    if (this.sceneClient) {
      void this.submitRemote({
        type: 'construction',
        action: 'confirm',
        playerId: this.snakeGame.getLocalPlayerId(),
      });
      return;
    }
    const result = this.snakeGame.confirmStructurePlacement();
    if (result.ok) {
      this.snakeRenderer.markStaticRoomDirty(result.structure.roomId);
      this.showQuestHintPopup('Small House placed.', '#5dd6a2');
    } else {
      const reasons = result.validation?.reasons.join(', ') ?? 'no placement preview';
      this.showQuestHintPopup(`Cannot build here: ${reasons}.`, '#ff6b6b');
    }
    this.isDirty = true;
  }

  private cancelStructurePlacement(): void {
    if (this.sceneClient) {
      void this.submitRemote({
        type: 'construction',
        action: 'cancel',
        playerId: this.snakeGame.getLocalPlayerId(),
      });
      return;
    }
    this.snakeGame.cancelStructurePlacement();
    this.showQuestHintPopup('Construction canceled.', '#9ad1ff');
    this.isDirty = true;
  }

  private drawStructurePlacementPreview(visible: boolean): void {
    const head = this.snakeGame.getSnakeBody()[0];
    const local = head && this.snakeGame.resolveRoomPosition(head);
    const target = this.farmingMenu?.getTarget();
    this.farmOverlay?.render(
      this.currentRoomId,
      this.snakeGame.getFarmCells(),
      this.snakeGame.placedStructures(this.currentRoomId),
      visible,
      local && target ? { x: local.localX + target.dx, y: local.localY + target.dy } : undefined,
    );
    const graphics = this.structurePlacementGraphics;
    graphics.clear().setVisible(false);
    if (!visible || !this.snakeGame.getStructurePlacement()) return;

    const preview = this.snakeGame.previewStructurePlacement();
    if (!preview) return;

    const cellSize = this.grid.cell;
    for (const cell of preview.cells) {
      const color = cell.valid ? 0x43d17a : 0xff5b66;
      const inset = 2;
      const x = cell.x * cellSize;
      const y = cell.y * cellSize;
      graphics
        .fillStyle(color, 0.38)
        .fillRect(x + inset, y + inset, cellSize - inset * 2, cellSize - inset * 2);
      graphics
        .lineStyle(2, color, 0.95)
        .strokeRect(x + inset, y + inset, cellSize - inset * 2, cellSize - inset * 2);
    }
    graphics.setVisible(true);
  }

  private runActionClockStep(stepMs: number): void {
    void stepMs;
    if (this.paused) {
      return;
    }
    this.runActionStep();
  }

  private runBossClockStep(): void {
    if (this.paused) {
      return;
    }
    this.gameSession.bossStep((event) => this.handleBossEvent(event), this.bossStepIntervalMs);
  }

  private handleBossEvent(event: BossEvent): void {
    const head = this.snakeGame.getSnakeBody()[0];
    const world = this.tileToWorld(head);
    const worldX = world.x;
    const worldY = world.y;
    if (event.kind === 'jason-statham' && event.phase === 'vulnerable-entered') {
      this.announcePhaseBossVulnerable('jason-statham', worldX, worldY);
    } else if (event.kind === 'jason-statham-move-started') {
      // Play warning sound and announce attack type
      this.announcePhaseBossMove('jason-statham', event.moveType, worldX, worldY);
    } else if (event.kind === 'jason-statham-attacking') {
      this.announcePhaseBossAttacking('jason-statham', worldX, worldY);
    } else if (event.kind === 'jason-statham-defeated') {
      this.handleJasonDefeat(event.bossId, event.score);
    } else if (event.kind === 'freak-turkey' && event.phase === 'vulnerable-entered') {
      this.announcePhaseBossVulnerable('freak-turkey', worldX, worldY);
    } else if (event.kind === 'freak-turkey-move-started') {
      // Thanksgiving attack warning + announcement
      this.announcePhaseBossMove('freak-turkey', event.moveType, worldX, worldY);
    } else if (event.kind === 'freak-turkey-attacking') {
      this.announcePhaseBossAttacking('freak-turkey', worldX, worldY);
    }
  }

  private handlePhaseBossDefeat(
    kind: 'jason-statham' | 'freak-turkey',
    bossId: string,
    rawScore: number,
  ): void {
    const isTurkey = kind === 'freak-turkey';
    this.recordAchievementEvent({
      type: 'boss:defeated',
      bossKind: kind,
      bossName: isTurkey ? 'Freak Turkey' : 'Jason Statham',
    });
    if (this.archipelagoModeActive) {
      this.archipelagoCheckTracker.processBossDefeat(bossId);
      this.saveArchipelagoRunState();
    }

    // Stop boss music
    this.juice.stopBossMusic();

    // Hide boss HUD
    this.bossHud.hide();

    // Juice
    const head = this.snakeGame.getSnakeBody()[0];
    const world = this.tileToWorld(head);
    if (isTurkey) this.juice.turkeyDefeated(world.x, world.y);
    else this.juice.stathamDefeated(world.x, world.y);

    // Show defeat announcements
    const prefix = isTurkey ? 'freak_turkey' : 'jason_statham';
    this.showQuestHintPopup(i18n.getFeatureString(`${prefix}_defeated`)!, '#ffd166');
    this.showQuestHintPopup(i18n.getFeatureString(`${prefix}_victory`)!, '#5dd6a2');
    this.showQuestHintPopup(
      `${i18n.getFeatureString(`${prefix}_score_bonus`)}: +${rawScore}`,
      '#5dd6a2',
    );

    // Clean up defeat timer if set (jason-only)
    if (!isTurkey) {
      this.jasonDefeatTimer?.remove(false);
    }
  }

  private handleJasonDefeat(bossId: string, rawScore: number): void {
    this.handlePhaseBossDefeat('jason-statham', bossId, rawScore);
  }

  private handleFreakTurkeyDefeat(bossId: string, rawScore: number): void {
    this.handlePhaseBossDefeat('freak-turkey', bossId, rawScore);
  }

  private async runActorClockStep(stepMs: number): Promise<void> {
    if (SIMULATION_MODE_RULES[this.getGameMode()].actor !== true) {
      return;
    }
    const result = await this.gameSession.actorClockStep(stepMs);
    if (!result) {
      return;
    }
    if (this.handleStepDeath(result)) {
      return;
    }
    if (this.handlePhoenixReviveTrigger()) {
      return;
    }
    if (result.apple.stateChanged || result.roomChanged || result.roomsChanged.size > 0) {
      this.markStaticRoomsDirty(result.roomsChanged);
      this.isDirty = true;
    }
  }

  private runHazardClockStep(): void {
    if (this.paused) {
      return;
    }
    const result = this.gameSession.hazardClockStep();
    if (!result) {
      return;
    }
    if (this.handleStepDeath(result) || this.handlePhoenixReviveTrigger()) {
      return;
    }
    if (result.apple.stateChanged || result.roomChanged || result.roomsChanged.size > 0) {
      this.markStaticRoomsDirty(result.roomsChanged);
      this.isDirty = true;
    }
  }

  private runBulletClockStep(): void {
    if (this.paused) {
      return;
    }
    const result = this.gameSession.bulletClockStep();
    if (!result) {
      return;
    }
    if (this.handleStepDeath(result) || this.handlePhoenixReviveTrigger()) {
      return;
    }
    if (result.apple.stateChanged || result.roomChanged || result.roomsChanged.size > 0) {
      this.markStaticRoomsDirty(result.roomsChanged);
      this.isDirty = true;
    }
  }

  private runManualRoomClockStep(stepMs: number): void {
    if (this.paused) {
      return;
    }
    this.updateHouseAmbience();
    if (this.snakeGame.tickHouseGarden(stepMs)) {
      this.isDirty = true;
    }
    this.tickHouseAmbientEffects();
    this.skillTree.tick();
  }

  private toggleMinecraftMode(): void {
    this.minecraftMode = !this.minecraftMode;
    this.minecraftFeature?.toggleMode(this);
    // Rebuild the touch deck for the new mode (the M ↔ Y swap on the action
    // diamond lives in getMobileActionButtons).
    this.syncMobileControls();

    if (this.minecraftMode) {
      // Switch to Minecraft mode - enter manual movement mode
      this.setFlag('traversal.manualResumePending', true);
    } else {
      // Switch back to snake mode - resume auto-movement
      this.setFlag('traversal.manualResumePending', undefined);
    }
  }

  /**
   * Minecraft-mode key handling, extracted from the keydown chain so the scene
   * can present feedback and repaint once per claimed action. Returns true when
   * Minecraft mode owns the key; unclaimed keys fall through to the shared
   * handlers (pause, inventory, tabs).
   */
  private handleMinecraftKey(
    key: string,
    shiftKey: boolean,
    controlDirection: { x: number; y: number } | null,
  ): boolean {
    const action = getMinecraftKeyAction(key, shiftKey);
    if (action) {
      switch (action.kind) {
        case 'break':
          this.minecraftFeature?.handleKeyboardBreak(this);
          return true;
        case 'place':
          this.minecraftFeature?.handleKeyboardPlace(this);
          return true;
        case 'eat': {
          // E is the eat key first; when nothing is edible it falls through
          // to the special block in front of the snake, so the keyboard
          // reaches furnace/chest/bed/crafting without resorting to Q.
          const feature = this.minecraftFeature;
          if (feature?.hasEdibleFood()) {
            feature.tryEatFood(this);
          } else if (!feature?.interactFacingSpecialBlock(this)) {
            feature?.tryEatFood(this);
          }
          return true;
        }
        case 'craft':
          this.minecraftFeature?.toggleHandCraftingUI(this);
          return true;
        case 'cycle-palette':
          // Palette cycling is a creative-mode affordance.
          if (!this.minecraftFeature?.isCreativeMode()) return false;
          this.minecraftFeature.cyclePaletteSlot(action.direction);
          return true;
        case 'armor':
          if (action.unequip) {
            this.minecraftFeature?.autoUnequipArmorBySlot(action.slot, this);
          } else {
            this.minecraftFeature?.autoEquipArmorBySlot(action.slot, this);
          }
          return true;
      }
    }
    if (controlDirection) {
      this.takeManualTurn(controlDirection);
      return true;
    }
    return false;
  }

  /**
   * Minecraft interactions run outside the action-step outcome pipeline, so the
   * flags they set (loot popups, interaction messages) would otherwise sit
   * unread until the player's next move. Present them immediately after a
   * Minecraft action — and drain them out of the game's feedback queue while
   * there. SnakeGame queues every gameplay-feedback flag it receives and the
   * next authoritative outcome hands that queue straight back to the screen;
   * without the drain, the player's next move replays the same popup and
   * jingle a second time.
   */
  private presentMinecraftFeedback(): void {
    const drained = this.snakeGame?.drainGameplayFeedback() ?? [];
    if (drained.length > 0) {
      this.presentGameplayFeedback(drained);
    }
  }

  private markStaticRoomsDirty(roomIds: ReadonlySet<string>): void {
    for (const roomId of roomIds) {
      this.snakeRenderer.markStaticRoomDirty(roomId);
    }
  }

  private initGame(startPaused = true, resetAchievements = false): void {
    this.closeBank();
    this.closeChurchPanel();
    this.closeComputerTerminal?.();
    this.phone?.destroy();
    this.phone = null;
    this.setBossStepIntervalMs(this.baseBossStepIntervalMs);
    this.setActorStepIntervalMs(this.baseActorStepIntervalMs);
    this.setBulletStepIntervalMs(this.baseBulletStepIntervalMs);
    this.setHazardStepIntervalMs(this.baseHazardStepIntervalMs);
    this.simulationScheduler.resetClock('boss');
    this.simulationScheduler.resetClock('action');
    this.simulationScheduler.resetClock('actor');
    this.simulationScheduler.resetClock('bullet');
    this.simulationScheduler.resetClock('hazard');
    this.simulationScheduler.resetClock('manual-world');
    this.skillTree.reset(startPaused);
    // Reset equipment effects (no equipment contributes to tick delay until equipped)
    this.skillTree.applyActionStepIntervalScalar(1, 'equipment:boots');
    this.caffeinatedAppleBoostExpirationsMs = [];
    this.skillTree.applyActionStepIntervalScalar(1, SnakeScene.CAFFEINATED_APPLE_SPEED_SOURCE);
    this.skillTree.applyActionStepIntervalScalar(1, SnakeScene.SWIMMING_TERRAIN_DRAG_SOURCE);
    this.snakeGame.setCharacterModeForNewRun(this.selectedCharacterMode);
    this.snakeGame.reset();
    this.connectGameSession();
    this.minecraftMode = false;
    this.minecraftFeature?.restoreFromScene(this);
    this.syncMobileControls();
    if (resetAchievements) this.achievementManager.resetForNewRun(Boolean(this.archipelagoRunSave));
    this.lastAchievementTownId = null;
    this.lastAchievementWaterTile = '';
    this.lastAchievementCowbellTile = '';
    this.lastAchievementRoomId = '';
    this.achievementRelationshipStages.clear();
    this.achievementChildren.clear();
    this.achievementMotherLove.clear();
    this.achievementHotSurvivalMs = 0;
    this.achievementColdSurvivalMs = 0;
    this.achievementCowbellTilesWalked = 0;
    this.achievementTrainZonesTraveled = 0;
    this.achievementLastEvaluationMs = Number(this.getFlag<number>('timeMs') ?? 0);
    this.applyRaccoonActionStepInterval();
    this.juice.stopBossMusic();
    this.juice.stopHeavenMusic();
    this.juice.stopPowerupMusic();
    if (this.bossHud) {
      this.bossHud.hide();
    }
    this.activeBossId = null;
    if (Object.keys(this.pendingFlags).length > 0) {
      for (const [key, value] of Object.entries(this.pendingFlags)) {
        this.setFlag(key, value);
      }
    }
    if (this.debugTwoSnakesRequested) {
      this.snakeGame.setDebugSecondPlayerEnabled(true);
    }
    this.currentSnapshot = this.gameSession.getSnapshot();
    this.currentApple = this.snakeGame.getApple(this.snakeGame.getCurrentRoom().id);
    this.lastJuicedScore = this.snakeGame.getScore();
    this.lastJuicedLength = this.snakeGame.getSnakeLength();
    if (this.archipelagoModeActive && this.archipelagoRunSave) {
      this.setFlag('archipelago.modeActive', true);
      this.archipelagoCheckTracker.hydrate(this.archipelagoRunSave);
      this.backfillArchipelagoDurableRewards();
      this.backfillArchipelagoAchievementScore();
      this.archipelagoCheckTracker.reconcileCurrentState(this.snakeGame);
      this.saveArchipelagoRunState();
    }
    this.nextDangerPulseAtMs = 0;
    this.nextPowerupSparkAtMs = 0;
    this.lastRaccoonHungerForPopup = null;
    this.snakeCosmetics = {
      unlockedThemes: ['classic'],
      activeTheme: 'classic',
      unlockedHats: [],
      activeHat: null,
      cowboyHatUnlocked: false,
      cowboyHatEquipped: false,
      cowbellUnlocked: false,
      cowbellEquipped: false,
      loudWalkingNoiseUnlocked: false,
      loudWalkingNoiseEnabled: false,
      languageSelected: false,
      languageSet: false,
      activeLanguage: 'en',
      ownedEmoticons: [],
      activeEmoticon: null,
    };
    i18n.setLanguage('en');
    this.juice.setMovementNoiseMultiplier(1);
    this.paused = startPaused;
    this.isDirty = true;
    this.questPopup.hide();
    this.lastVisibleLifeCharges = 0;
    if (!this.titleVisible) {
      getDebugBus()?.setRunPhase(this.paused ? 'paused' : 'playing');
    }
  }

  private installE2EBridge(): void {
    if (!import.meta.env.DEV) return;
    const juiceTrace: Array<{ name: string; args: number[] }> = [];
    const observedEffects = new Set([
      'movementTick',
      'appleChomp',
      'perkPurchased',
      'roomTransition',
      'wandererApproach',
      'archaeologySwap',
      'bombExplosion',
      'questOffered',
      'questAccepted',
      'questCompleted',
      'playerShot',
      'playerHit',
    ]);
    this.juice = new Proxy(this.juice, {
      get(target, property, receiver) {
        const value: unknown = Reflect.get(target, property, receiver);
        if (typeof value !== 'function') return value;
        return (...args: unknown[]) => {
          if (observedEffects.has(String(property))) {
            juiceTrace.push({
              name: String(property),
              args: args.filter((arg): arg is number => typeof arg === 'number'),
            });
            if (juiceTrace.length > 200) juiceTrace.shift();
          }
          return Reflect.apply(value, target, args);
        };
      },
    });
    window.snakeE2E = {
      getJuiceTrace: () => structuredClone(juiceTrace),
      setAppearance: (theme, hat) => {
        this.snakeCosmetics.unlockedThemes = [
          ...new Set([...this.snakeCosmetics.unlockedThemes, theme]),
        ];
        this.snakeCosmetics.activeTheme = theme;
        this.snakeCosmetics.activeHat = hat;
        this.isDirty = true;
      },
      getExcavationPresentation: () => ({
        visible: Boolean(this.archaeologyOverlay?.visible),
        state: this.archaeologySession
          ? structuredClone(this.archaeologySession.getSnapshot())
          : null,
      }),
      getPresentation: () => ({
        quest: this.questPopup.getPresentationState(),
        choice: this.villageShopPopup.getPresentationState(),
        players: this.snakeRenderer.getPlayerPresentation(),
        movement: this.gameConnection?.getMovementPresentation?.() ?? null,
        movementDiagnostics: this.gameConnection?.getMovementDiagnostics?.() ?? null,
        lifecycle: this.currentSnapshot?.lifecycle,
      }),
      getPauseState: () => this.skillTree.getOverlay().getNavigationState(),
      navigatePause: (command) => this.skillTree.getOverlay().handleControllerCommand(command),
      equipItem: (itemId) => this.equipItem(itemId),
      loadCheckpoint: () => this.loadGameFromSession(),
      startRun: () => this.startNewGameFromTitle(),
      showTitle: () => this.showTitleScreen(),
      getLifecycle: () => this.getLifecycleDiagnostics(),
      grantItem: (itemId, count = 1) => {
        this.snakeGame.grantInventoryItem(itemId, count, 'silent');
      },
      useItem: (itemId) => {
        return this.useInventoryItem(itemId);
      },
      grantManaBloom: () => this.skillTree.grantStartingPerk('manaBloom', { type: 'debug' }),
      castPrimary: () => this.skillTree.handleKeyDown('q', false),
      getFlag: (key) => this.snakeGame.getFlag(key),
      getInventoryCount: (itemId) => this.snakeGame.getInventory().getItemCount(itemId),
      getScore: () => this.snakeGame.getScore(),
      syncMobileControls: () => this.syncMobileControls(),
      getTouchControlsPreference: () => loadTouchControlsPreference(),
      getStartChoicesOpen: () => Boolean(this.getFlag('run.startChoicesReady')),
      setSeed: (seed) => {
        // Dev-only: seed the run for deterministic profiling/tests. Must be
        // called before the first startRun; the runtime is created once and
        // memoized, so re-seating the seed after boot has no effect.
        this.selectedSeed = seed;
        this.seedInputText?.setText(seed);
      },
      getSeed: () => this.snakeGame?.worldSeed ?? this.selectedSeed,
      getSnakeHead: () => {
        const head = this.snakeGame?.getSnakeBody?.()[0];
        if (!head || !this.snakeGame) return null;
        return { x: head.x, y: head.y, roomId: this.snakeGame.getCurrentRoom().id };
      },
      toggleMinecraftMode: () => this.toggleMinecraftMode(),
      grantMinecraftItem: (itemId: string, count = 1) => {
        this.minecraftFeature?.grantItem(itemId, count);
      },
      getMinecraftItemCount: (itemId: string) =>
        this.minecraftFeature?.getInventoryCount(itemId) ?? 0,
      getScrollPerf: () => this.skillTree.getOverlay().getScrollPerf(),
      resetScrollPerf: () => this.skillTree.getOverlay().resetScrollPerf(),
      setPauseTab: (tabId) => this.skillTree.getOverlay().setTab(tabId),
      getPauseScrollTarget: () => this.skillTree.getOverlay().getScrollTargetRect(),
      getParticlePerf: () => this.juice.getParticlePerf(),
      debugBurst: (worldX, worldY, count) => this.juice.debugBurst(worldX, worldY, count),
      startUnicornGlitter: () => this.juice.startUnicornGlitter(),
      stopUnicornGlitter: () => this.juice.stopUnicornGlitter(),
      getShellPerf: () => this.skillTree.getOverlay().getShellPerf(),
      resetShellPerf: () => this.skillTree.getOverlay().resetShellPerf(),
    };
  }

  private runActionStep(): void {
    if (this.drivingCar) {
      return;
    }
    this.currentNotificationTransactionId = `action_${(++this.actionStepTransactionCounter).toString(36)}`;
    const scoreBefore = this.snakeGame.getScore();
    const lengthBefore = this.snakeGame.getSnakeLength();
    const result = this.gameSession.actionStep(this.paused);
    this.updateHouseAmbience();
    this.updateSwimmingTerrainDrag();
    if (
      this.snakeGame.getEntranceScalar() !== Number(this.getFlag('build.speedScalar') ?? 1) ||
      this.snakeGame.getLengthHearts() !== Number(this.getFlag('build.bonusHearts') ?? 0)
    )
      this.applyEquipmentEffects();
    if (this.getFlag<boolean>('status.alchemyEffectsDirty')) {
      this.applyEquipmentEffects();
      this.setFlag('status.alchemyEffectsDirty', undefined);
    }
    if (this.getFlag<boolean>('status.spellsEffectsDirty')) {
      this.applyEquipmentEffects();
      this.setFlag('status.spellsEffectsDirty', undefined);
    }

    if (this.handleStepDeath(result) || this.handlePhoenixReviveTrigger()) {
      this.skillTree.applyActionStepIntervalScalar(1, SnakeScene.SWIMMING_TERRAIN_DRAG_SOURCE);
      this.currentNotificationTransactionId = null;
      return;
    }

    this.featureManager.call('onActionStep', this);

    if (this.archipelagoModeActive && this.archipelagoRunSave) {
      this.archipelagoCheckTracker.processStep(this.snakeGame, result);
      this.drainArchipelagoLocalRewardChecks();
      this.saveArchipelagoRunState();
    }
    if (result.apple.eaten) {
      this.featureManager.call('onAppleEaten', this);
      this.applyJadePeakAppleEffects(result.apple.typeId);
      if (result.apple.typeId === 'caffeinated') this.activateCaffeinatedAppleBoost();
      this.applyRaccoonActionStepInterval();
    }
    this.skillTree.tick();
    this.evaluateAchievements();
    if (this.getFlag('equipment.itemPhoenixConsumed')) this.applyEquipmentEffects();
    if (result.questsCompleted.length > 0) this.applyPendingQuestCosmeticRewards();
    this.maybePresentRandomEncounter();
    this.presentAuthoritativeOutcome({
      sequence: ++this.localOutcomeSequence,
      playerId: this.snakeGame.getLocalPlayerId(),
      action: describeActionOutcome(result, {
        scoreBefore,
        lengthBefore,
        scoreAfter: this.snakeGame.getScore(),
        lengthAfter: this.snakeGame.getSnakeLength(),
        head: this.snakeGame.getSnakeBody()[0] ?? null,
        roomId: this.currentRoomId,
      }),
      feedback: this.snakeGame.drainGameplayFeedback(),
    });
  }

  private appleEffectPosition(position: Vector2Like, roomId: string): Vector2Like {
    const [roomX, roomY] = this.parseRoomCoordinates(roomId);
    return {
      x: position.x - roomX * this.grid.cols * this.grid.cell,
      y: position.y - roomY * this.grid.rows * this.grid.cell,
    };
  }

  private playAppleBite(position: Vector2Like, typeId = 'normal', violenceLevel = 0): void {
    this.juice.appleChomp(position.x, position.y, violenceLevel, typeId);
    this.playControllerFeedback('reward');
    if (typeId === 'treat') this.playTreatDance(position);
  }

  private presentActionOutcome(result: ActionOutcome): void {
    this.updateBossEncounter();
    this.currentApple = result.apple.current ?? null;

    if (result.apple.eaten) {
      const { consumedSpawnId, typeId, worldPosition } = result.apple;
      let playBite = true;
      let showOutcome = true;
      if (
        this.sceneClient &&
        consumedSpawnId !== undefined &&
        result.movementRevision !== undefined
      ) {
        playBite = this.appleBites.confirm(consumedSpawnId, result.movementRevision);
        showOutcome = this.appleBites.claimOutcome(consumedSpawnId);
      }
      this.recordAchievementEvent({
        type: 'apple:eaten',
        appleTypeId: typeId ?? 'normal',
      });
      if (showOutcome) this.showSpecialAppleEffectNotification(typeId);
      if (worldPosition) {
        const position = this.appleEffectPosition(worldPosition, result.roomId);
        const violenceLevel = Number(this.getFlag<number>('killstreak.appleJuiceLevel') ?? 0);
        if (playBite) this.playAppleBite(position, typeId, violenceLevel);
        if (showOutcome) {
          const streak = Number(this.getFlag<number>('appleStreak') ?? 0);
          this.juice.appleStreak(position.x, position.y, streak, typeId);
        }
        this.showRaccoonForageFeedbackAt(position.x, position.y);
        const room = this.snakeGame.getCurrentRoom();
        if (room.biomeId === 'liberty-badlands' && room.archetypeId === 'gridiron-yard') {
          this.juice.gridironCrowdRoar(position.x, position.y);
        }
        this.setFlag('killstreak.appleJuiceLevel', undefined);
      }
      if (this.snakeGame.isRaccoonMode()) {
        this.setFlag('ui.raccoonForageFeedback', undefined);
      }
    }

    this.tickHouseAmbientEffects();

    this.tickFreakYouPortalFx();

    // Idle apple sparkle
    const currentRoomForAppleFx = this.snakeGame.getCurrentRoom();
    if (
      this.currentApple &&
      !result.apple.eaten &&
      !currentRoomForAppleFx.town &&
      currentRoomForAppleFx.layer?.kind !== 'townInterior'
    ) {
      // Apple snapshots store room-local tile positions, so the room offset
      // must not be stripped again (tileToWorld expects global coordinates
      // and would shift the sparkle by a whole room outside room 0,0,0).
      const world = this.tileToWorldLocalInRoom(this.currentApple.position);
      if (this.random() < 0.06) {
        this.juice.appleIdle(world.x, world.y);
      }
    }

    // Idle treasure sparkle
    const roomForTreasure = this.snakeGame.getCurrentRoom();
    if (roomForTreasure.treasure) {
      const cell = this.grid.cell;
      const tx = roomForTreasure.treasure.x * cell + cell / 2;
      const ty = roomForTreasure.treasure.y * cell + cell / 2;
      if (this.random() < 0.05) {
        this.juice.treasureSparkle(tx, ty);
      }
      if (this.random() < 0.02) {
        this.juice.treasureBeacon(tx, ty);
      }
    }

    if (result.apple.stateChanged || result.roomChanged || result.roomsChanged.length > 0) {
      this.markStaticRoomsDirty(new Set(result.roomsChanged));
      this.isDirty = true;
    }

    // Movement tick juice with optional head world position for trails
    const head = this.snakeGame.getSnakeBody()[0];
    if (head) {
      const world = this.tileToWorld(head);
      this.juice.movementTick(world.x, world.y);
    } else {
      this.juice.movementTick();
    }

    if (result.questOfferId) {
      const quest = this.snakeGame.getAllQuests().find((quest) => quest.id === result.questOfferId);
      if (quest) this.offerQuest(quest);
    }

    if (result.questsCompleted.length > 0) {
      this.isDirty = true;
      this.juice.questCompleted();
    }

    this.handleRunDeltaFeedback(
      result.scoreBefore,
      result.lengthBefore,
      result.scoreAfter,
      result.lengthAfter,
      result.head,
    );

    this.isDirty = true;
  }

  private presentStepNotifications(): void {
    if (this.getFlag('ui.houseRestPulse')) {
      const cam = this.cameras.main;
      this.juice.houseRestPulse(cam.midPoint.x, cam.midPoint.y + 10);
      this.setFlag('ui.houseRestPulse', undefined);
    }
    const consumedPhoenix = this.getFlag<{ itemId: string }>('equipment.itemPhoenixConsumed');
    if (consumedPhoenix) {
      const item = getItem(consumedPhoenix.itemId);
      this.showQuestHintPopup(`${item?.name ?? 'Phoenix charm'} burned away.`, '#fff3a8');
      this.setFlag('equipment.itemPhoenixConsumed', undefined);
    }

    if (this.getFlag<boolean>('ui.chasmFall')) {
      this.playDaggerfellTransition();
      this.setFlag('ui.chasmFall', undefined);
    }
    const questInteraction = this.getFlag<{ message?: string }>('ui.questInteraction');
    if (questInteraction?.message) {
      this.showQuestHintPopup(questInteraction.message, '#9ad1ff');
      this.setFlag('ui.questInteraction', undefined);
    }
    const karmaShift = this.getFlag<{ extreme?: 'good' | 'bad' }>('ui.karmaShift');
    if (karmaShift?.extreme) {
      const bad = karmaShift.extreme === 'bad';
      this.showQuestHintPopup(
        bad ? '/// THE LEDGER DARKENS ///' : '+++ THE LEDGER SHINES +++',
        bad ? '#ff4d5f' : '#7dff9b',
      );
      if (bad) {
        const head = this.snakeGame.getSnakeBody()[0];
        if (head) {
          const world = this.tileToWorld(head);
          this.juice.dangerPulse(world.x, world.y, 1);
        }
      }
      this.setFlag('ui.karmaShift', undefined);
      this.skillTree.getOverlay().refresh();
    }
    const digestiveApplied = this.getFlag<{ message?: string }>('ui.digestiveApplied');
    if (digestiveApplied?.message) {
      this.showQuestHintPopup(digestiveApplied.message, '#5dd6a2');
      this.setFlag('ui.digestiveApplied', undefined);
      this.skillTree.getOverlay().refresh();
    }
    for (const [flag, color] of [
      ['ui.bloodBank', '#ff8f8f'],
      ['ui.secondWind', '#9ad1ff'],
      ['ui.hardenedScales', '#9ad1ff'],
      ['ui.rootedColossus', '#5dd6a2'],
      ['ui.modernRun', '#ffbdfd'],
      ['ui.highlightReel', '#ffd166'],
      ['ui.expeditionBoard', '#9ad1ff'],
      ['ui.modernSynergy', '#d8b4ff'],
    ] as const) {
      const feedback = this.getFlag<{ message?: string; messages?: string[] }>(flag);
      const messages = feedback?.messages ?? (feedback?.message ? [feedback.message] : []);
      if (messages.length > 0) {
        for (const message of messages) {
          this.showQuestHintPopup(message, color);
        }
        this.setFlag(flag, undefined);
        this.skillTree.getOverlay().refresh();
      }
    }
    const fellowshipRecharge = this.getFlag<{ message?: string }>('ui.fellowshipRecharge');
    if (fellowshipRecharge?.message) {
      this.showQuestHintPopup(fellowshipRecharge.message, '#ffbdfd');
      this.setFlag('ui.fellowshipRecharge', undefined);
    }
    this.currentNotificationTransactionId = null;
    this.handleRaccoonPopupFlag();
    const relationshipEvent = this.getFlag<{
      title?: string;
      message?: string;
      color?: string;
    }>('ui.relationshipEvent');
    if (relationshipEvent?.message) {
      this.showQuestHintPopup(relationshipEvent.message, relationshipEvent.color ?? '#ffbdfd');
      this.setFlag('ui.relationshipEvent', undefined);
      this.skillTree.getOverlay().refresh();
    }
    const animalHunted = this.getFlag<boolean | { message?: string; x?: number; y?: number }>(
      'ui.animalHunted',
    );
    if (typeof animalHunted === 'object' && animalHunted?.message) {
      const world = this.tileToWorld(
        animalHunted.x !== undefined && animalHunted.y !== undefined
          ? { x: animalHunted.x, y: animalHunted.y }
          : this.snakeGame.getSnakeBody()[0],
      );
      this.juice.animalDeath(world.x, world.y);
      this.showQuestHintPopup(animalHunted.message, '#b6ff6a');
      this.setFlag('ui.animalHunted', undefined);
      this.skillTree.getOverlay().refresh();
    } else if (animalHunted === true) {
      this.showQuestHintPopup('Animal hunted.', '#b6ff6a');
      this.setFlag('ui.animalHunted', undefined);
    }
    const animalStartled = this.getFlag<{ count?: number; x?: number; y?: number }>(
      'ui.animalStartled',
    );
    if (animalStartled) {
      const world = this.tileToWorld(
        animalStartled.x !== undefined && animalStartled.y !== undefined
          ? { x: animalStartled.x, y: animalStartled.y }
          : this.snakeGame.getSnakeBody()[0],
      );
      this.juice.animalStartled(world.x, world.y);
      this.showQuestHintPopup(
        'The animal startles away. Unlock Predator I or use a weapon to hunt harmless animals.',
        '#ffd166',
      );
      this.setFlag('ui.animalStartled', undefined);
    }
    const animalTamable = this.getFlag<{
      animalId?: string;
      animalName?: string;
      requiredItem?: string;
      requiredScore?: number;
      x?: number;
      y?: number;
    }>('ui.animalTamable');
    if (animalTamable?.animalId && !this.villageShopPopup.isVisible()) {
      this.setFlag('ui.animalTamable', undefined);
      this.showAnimalTamingPopup({ ...animalTamable, animalId: animalTamable.animalId });
    }
  }

  private presentPowerupFeedback(): void {
    // Powerup pickup FX and music start
    const pfx = this.getFlag<{
      x: number;
      y: number;
      roomId: string;
      kind: 'phase' | 'smite' | 'gun';
    }>('ui.powerupPickup');
    if (pfx) {
      const world = this.tileToWorldInRoom({ x: pfx.x, y: pfx.y }, pfx.roomId);
      this.juice.powerupPickup(world.x, world.y, pfx.kind);
      // Start powerup music with duration derived from active ticks if available
      const active = this.getFlag<{ kind: string; remaining: number; total: number }>(
        'powerup.active',
      );
      if (active && typeof active.total === 'number') {
        const durationMs = Math.max(1, active.total) * this.actionStepIntervalMs;
        this.juice.startPowerupMusic(durationMs);
        this.powerupMusicActive = true;
      }
      // Popup text announcing the powerup
      const name = pfx.kind === 'phase' ? 'Phase' : pfx.kind === 'smite' ? 'Smite' : 'Gun';
      const message = `+ Powerup: ${name}`;
      this.emitNotificationShown({
        kind: 'status-effect',
        title: 'Powerup',
        message,
        source: 'powerup.picked_up',
        durationMs: 1600,
        screenPosition: 'world-anchored',
        color: '#9b5de5',
        metadata: pfx,
      });
      const text = this.add
        .text(world.x, world.y - 12, message, {
          fontFamily: 'monospace',
          fontSize: '20px',
          color: '#9b5de5',
        })
        .setDepth(26)
        .setOrigin(0.5, 1)
        .setAlpha(0.98)
        .setScale(1.0);
      this.tweens.add({
        targets: text,
        y: world.y - 60,
        alpha: 0,
        scale: 1.15,
        duration: 1600,
        ease: 'Cubic.easeOut',
        onComplete: () => text.destroy(),
      });
      this.setFlag('ui.powerupPickup', undefined);
    }

    // Stop powerup music when effect ends
    const active = this.getFlag<{ kind: string; remaining: number; total: number }>(
      'powerup.active',
    );
    if (!active && this.powerupMusicActive) {
      this.juice.stopPowerupMusic();
      this.powerupMusicActive = false;
    }

    // Boss smite FX on collision
    const smite = this.getFlag<{ x: number; y: number; roomId: string }>('ui.bossSmite');
    if (smite) {
      const world = this.tileToWorldInRoom({ x: smite.x, y: smite.y }, smite.roomId);
      this.juice.bossHit(world.x, world.y);
      this.setFlag('ui.bossSmite', undefined);
    }
  }

  getSpecialStatsView(): SpecialStatsView {
    return this.snakeGame.getSpecialStatsView();
  }

  previewSpecialStatChange(statId: SpecialStatId, delta: number): boolean {
    if (this.sceneClient) {
      if (delta === 1 || delta === -1)
        void this.submitRemote({
          type: 'specialAction',
          action: 'preview',
          statId,
          delta,
          playerId: this.snakeGame.getLocalPlayerId(),
        });
      return false;
    }
    const changed = this.snakeGame.previewSpecialStatChange(statId, delta);
    if (changed) {
      this.skillTree?.getOverlay().refresh();
    }
    return changed;
  }

  applySpecialStatPreview(): void {
    if (this.sceneClient) {
      void this.submitRemote({
        type: 'specialAction',
        action: 'apply',
        playerId: this.snakeGame.getLocalPlayerId(),
      });
      return;
    }
    const before = this.snakeGame.getSpecialStatsView();
    this.snakeGame.applySpecialStatPreview();
    const after = this.snakeGame.getSpecialStatsView();
    const requestedStatChanges = before.stats
      .filter((stat) => stat.delta !== 0)
      .map((stat) => ({
        statId: stat.id,
        label: stat.label,
        requestedDelta: stat.delta,
        previousValue: stat.committedValue,
      }));
    const appliedStatChanges = requestedStatChanges.map((requested) => {
      const committed = after.stats.find((candidate) => candidate.id === requested.statId);
      return {
        ...requested,
        appliedDelta:
          committed && typeof requested.previousValue === 'number'
            ? committed.committedValue - requested.previousValue
            : undefined,
        newValue: committed?.committedValue,
      };
    });
    getDebugBus()?.emit({
      type: 'progression.upgrade_selected',
      category: 'progression',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.snakeGame.getCurrentRoom().id,
      data: {
        source: 'special-points',
        selectedUpgrades: appliedStatChanges,
        requestedStatChanges,
        appliedStatChanges,
        resultingStatChanges: appliedStatChanges,
        previousUnspentPoints: before.unspentPoints,
        newUnspentPoints: after.unspentPoints,
      },
    });
    this.applyEquipmentEffects();
    this.isDirty = true;
    this.skillTree?.getOverlay().refresh();
  }

  resetSpecialStatPreview(): void {
    if (this.sceneClient) {
      void this.submitRemote({
        type: 'specialAction',
        action: 'reset',
        playerId: this.snakeGame.getLocalPlayerId(),
      });
      return;
    }
    this.snakeGame.resetSpecialStatPreview();
    this.skillTree?.getOverlay().refresh();
  }

  private presentLevelUp(result: LevelUpResult): void {
    if (
      this.paused ||
      this.titleVisible ||
      this.deathCutscene ||
      this.isModalPopupVisible() ||
      this.getGameMode() !== 'action'
    ) {
      this.skillTree?.getOverlay().refresh();
      this.isDirty = true;
      return;
    }
    const head = this.snakeGame.getSnakeBody()[0];
    const world = head
      ? this.tileToWorld(head)
      : { x: this.scale.width / 2, y: this.scale.height / 2 };
    this.juice.levelUp(world.x, world.y, result.levelsGained);
    this.playControllerFeedback('reward');
    this.skillTree?.getOverlay().refresh();
    this.isDirty = true;

    this.paused = true;
    getDebugBus()?.emit({
      type: 'game.paused',
      category: 'game',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.snakeGame.getCurrentRoom().id,
      data: {
        pauseSource: 'level-up',
        activeScene: this.scene.key,
        activeRoom: this.snakeGame.getCurrentRoom().id,
        previousPauseState: false,
        causedByPopupOrMenu: true,
      },
    });
    this.emitPopupDebug('popup.opened', 'level-up', {
      popupType: 'level-up',
      title: 'Level Up',
      openingReason: 'progression.level_up',
      level: result.level,
      levelsGained: result.levelsGained,
    });
    getDebugBus()?.emit({
      type: 'progression.upgrade_offered',
      category: 'progression',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.snakeGame.getCurrentRoom().id,
      data: {
        source: 'level-up',
        offeredUpgrades: this.snakeGame
          .getSpecialStatsView()
          .stats.filter((stat) => stat.canIncrease)
          .map((stat) => ({ statId: stat.id, label: stat.label, value: stat.value })),
        level: result.level,
        unspentPoints: this.snakeGame.getSpecialStatsView().unspentPoints,
      },
    });
    this.awaitingLevelUpDirection = true;
    this.levelUpDirectionUnlocked = false;
    this.levelUpDirectionUnlockTimer?.remove(false);
    this.levelUpDirectionUnlockTimer = null;
    this.gameConnection.send({
      type: 'pause',
      playerId: this.snakeGame.getLocalPlayerId(),
    });
    this.levelUpPrompt?.destroy();

    const centerX = this.scale.width / 2;
    const centerY = this.scale.height / 2;
    const prompt = this.add.container(0, 0).setDepth(260).setScrollFactor(0);
    const veil = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0x07120c, 0.38)
      .setOrigin(0, 0);
    const title = this.add
      .text(centerX, centerY - 32, 'LEVEL UP!', {
        fontFamily: 'monospace',
        fontSize: '64px',
        fontStyle: 'bold',
        color: '#fff3a8',
        stroke: '#153d25',
        strokeThickness: 10,
        shadow: { offsetX: 0, offsetY: 8, color: '#000000', blur: 10, fill: true },
      })
      .setOrigin(0.5);
    const pointsLabel =
      result.levelsGained === 1 ? '+1 SPECIAL POINT' : `+${result.levelsGained} SPECIAL POINTS`;
    const subtitle = this.add
      .text(centerX, centerY + 32, `LEVEL ${result.level}  •  ${pointsLabel}`, {
        fontFamily: 'monospace',
        fontSize: '20px',
        fontStyle: 'bold',
        color: '#5dd6a2',
        stroke: '#07120c',
        strokeThickness: 5,
      })
      .setOrigin(0.5);
    const instruction = this.add
      .text(
        centerX,
        centerY + 72,
        this.inputModeManager.getMode() === 'controller'
          ? 'MOVE LEFT STICK OR D-PAD TO CONTINUE'
          : 'PRESS A DIRECTION TO CONTINUE',
        {
          fontFamily: 'monospace',
          fontSize: '13px',
          color: '#ffffff',
          stroke: '#07120c',
          strokeThickness: 4,
        },
      )
      .setOrigin(0.5)
      .setVisible(false);
    prompt.add([veil, title, subtitle, instruction]);
    prompt.setScale(0.35).setAlpha(0);
    this.tweens.add({
      targets: prompt,
      scale: 1,
      alpha: 1,
      duration: 320,
      ease: 'Back.easeOut',
    });
    this.levelUpDirectionUnlockTimer = this.time.delayedCall(1000, () => {
      this.levelUpDirectionUnlockTimer = null;
      if (!prompt.active || !this.awaitingLevelUpDirection) return;
      this.levelUpDirectionUnlocked = true;
      instruction.setVisible(true);
      this.tweens.add({
        targets: instruction,
        alpha: { from: 0.35, to: 1 },
        duration: 620,
        yoyo: true,
        repeat: -1,
      });
    });
    this.levelUpPrompt = prompt;
  }

  private resumeAfterLevelUpDirection(): boolean {
    if (!this.awaitingLevelUpDirection || !this.levelUpDirectionUnlocked) {
      return false;
    }
    this.awaitingLevelUpDirection = false;
    this.levelUpDirectionUnlocked = false;
    this.levelUpDirectionUnlockTimer?.remove(false);
    this.levelUpDirectionUnlockTimer = null;
    this.paused = false;
    getDebugBus()?.emit({
      type: 'game.resumed',
      category: 'game',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.snakeGame.getCurrentRoom().id,
      data: {
        pauseSource: 'level-up',
        activeScene: this.scene.key,
        activeRoom: this.snakeGame.getCurrentRoom().id,
        previousPauseState: true,
        causedByPopupOrMenu: true,
      },
    });
    this.emitPopupDebug('popup.closed', 'level-up', {
      popupType: 'level-up',
      closingReason: 'direction-selected',
    });
    this.gameConnection.send({
      type: 'resume',
      playerId: this.snakeGame.getLocalPlayerId(),
    });
    const prompt = this.levelUpPrompt;
    this.levelUpPrompt = null;
    if (prompt) {
      this.tweens.killTweensOf(prompt);
      this.tweens.add({
        targets: prompt,
        alpha: 0,
        scale: 1.2,
        duration: 160,
        ease: 'Cubic.easeIn',
        onComplete: () => prompt.destroy(),
      });
    }
    return true;
  }

  private handleStepDeath(result: ReturnType<SnakeGame['actionStep']>): boolean {
    if (result.status !== 'dead') {
      return false;
    }
    // A lethal action can earn a final achievement before a revive or game over.
    if (!this.sceneClient) {
      for (const event of drainAchievementEvents(this.snakeGame))
        this.recordAchievementEvent(event);
    }
    try {
      this.reportDeathDebug(result.deathReason);
    } catch (error) {
      // Diagnostics must never interrupt life consumption or the death sequence.
      console.warn('Death debug snapshot failed', error);
    }
    if (this.wasKilledByInsultedAngel(result.deathReason)) {
      this.clearAllLifeSources();
      this.startDeathSequence('game-over', result.deathReason, { slainByAngel: true });
      return true;
    }
    if (this.snakeGame.tryConsumeWardForDeath(result.deathReason)) {
      this.setFlag('fortitude.phoenixTriggered', undefined);
      this.skillTree.hideOverlay();
      this.startDeathSequence('revive', result.deathReason, {
        reviveOnComplete: true,
        rescuer: 'goblin-angel',
      });
      return true;
    }
    if (this.snakeGame.tryConsumeFellowshipRescue()) {
      const rescue = this.getFlag<{ message?: string }>('ui.fellowshipRescue');
      if (rescue?.message) this.showQuestHintPopup(rescue.message, '#ffbdfd');
      this.skillTree.hideOverlay();
      this.startDeathSequence('revive', result.deathReason, { reviveOnComplete: true });
      return true;
    }
    if (this.snakeGame.tryConsumeGrowthForDeath(result.deathReason)) {
      this.skillTree.hideOverlay();
      this.startDeathSequence('revive', result.deathReason, { reviveOnComplete: true });
      return true;
    }
    if (this.skillTree.tryConsumeExtraLife()) {
      this.skillTree.hideOverlay();
      this.startDeathSequence('revive', result.deathReason, { reviveOnComplete: true });
      return true;
    }
    if (shouldSendDeathLink(this.deathLinkMode, this.handlingIncomingDeathLink, true)) {
      this.archipelagoClient.sendDeathLink(
        this.archipelagoSlotName,
        `Snake died: ${result.deathReason ?? 'unknown'}`,
      );
    }
    this.startDeathSequence('game-over', result.deathReason);
    return true;
  }

  private handleIncomingDeathLink(deathLink: ArchipelagoDeathLink): void {
    if (this.deathLinkMode === 'off' || this.deathCutscene || this.titleVisible) return;
    this.handlingIncomingDeathLink = true;
    const message = `DeathLink received from ${deathLink.source}: ${deathLink.cause}`;
    if (this.skillTree.tryConsumeExtraLife()) {
      this.skillTree.hideOverlay();
      this.showQuestHintPopup(`${message}\nA life was lost.`, '#ff8f8f');
      this.handlingIncomingDeathLink = false;
      return;
    }
    this.showQuestHintPopup(`${message}\nThe run ends.`, '#ff6b6b');
    this.startDeathSequence('game-over', 'deathlink');
    this.handlingIncomingDeathLink = false;
  }

  private handlePhoenixReviveTrigger(): boolean {
    const phoenixTriggered = this.getFlag<{ reason?: string | null }>('fortitude.phoenixTriggered');
    if (!phoenixTriggered) {
      return false;
    }
    this.setFlag('fortitude.phoenixTriggered', undefined);
    this.startDeathSequence('revive', phoenixTriggered.reason ?? 'extra-life', {
      reviveOnComplete: false,
    });
    return true;
  }

  private offerQuest(quest: Quest) {
    this.paused = true;
    this.skillTree.hideOverlay();
    this.juice.questOffered();
    this.emitPopupDebug('popup.opened', 'quest-offer', {
      popupType: 'quest',
      title: quest.label,
      openingReason: 'quest-offer',
      questId: quest.id,
    });

    this.questPopup.show(quest, {
      onAccept: async () => {
        this.emitPopupDebug('popup.button_pressed', 'quest-offer', {
          selectedOption: 'accept',
          questId: quest.id,
        });
        const result = await this.gameConnection.send({
          type: 'questDecision',
          action: 'accept',
          questId: quest.id,
          playerId: this.snakeGame.getLocalPlayerId(),
        });
        if (result.ok) {
          this.juice.questAccepted();
          this.isDirty = true;
          if (!this.sceneClient) this.applyPendingQuestCosmeticRewards();
        }
        this.closeQuestPopup();
      },
      onReject: async () => {
        this.emitPopupDebug('popup.button_pressed', 'quest-offer', {
          selectedOption: 'reject',
          questId: quest.id,
        });
        this.juice.questRejected();
        await this.gameConnection.send({
          type: 'questDecision',
          action: 'reject',
          questId: quest.id,
          playerId: this.snakeGame.getLocalPlayerId(),
        });
        this.closeQuestPopup();
      },
    });
  }

  private closeQuestPopup() {
    this.emitPopupDebug('popup.closed', 'quest-popup', {
      popupType: 'quest',
      closingReason: 'closeQuestPopup',
    });
    this.questPopup.hide();
    this.skillTree.hideOverlay();
    this.resumeGameplayAfterModal();
  }

  private tickHouseAmbientEffects(): void {
    const insideInterior = this.isInPlayerHouseInterior();
    if (!insideInterior) {
      this.houseRestCounter = 0;
      return;
    }

    if (!this.sceneClient) {
      this.setFlag('timeSinceEat', 0);
      this.houseRestCounter++;
      if (this.houseRestCounter >= 60) {
        this.houseRestCounter = 0;
        this.addScoreDirect(1);
        this.growSnake(1);
        this.isDirty = true;
        const cam = this.cameras.main;
        this.juice.houseRestPulse(cam.midPoint.x, cam.midPoint.y + 10);
      }
    } else {
      this.houseRestCounter = 0;
    }

    const w = this.grid.cols * this.grid.cell;
    const h = this.grid.rows * this.grid.cell;
    const room = this.snakeGame.getCurrentRoom();
    let lampCenter: { x: number; y: number } | null = null;
    outer: for (let yy = 0; yy < room.layout.length; yy++) {
      for (let xx = 0; xx < room.layout[yy].length; xx++) {
        if (room.layout[yy][xx] === 'L') {
          lampCenter = this.tileToWorldLocalInRoom({ x: xx, y: yy });
          break outer;
        }
      }
    }

    if (this.random() < 0.1) {
      let x: number;
      let y: number;
      if (lampCenter && this.random() < 0.7) {
        x = lampCenter.x + (this.random() - 0.5) * 40;
        y = lampCenter.y - this.random() * 40;
      } else {
        x = 20 + this.random() * (w - 40);
        y = h - 30 - this.random() * (h * 0.6);
      }
      this.juice.houseMote(x, y);
    }
    if (this.random() < 0.045) {
      const pulseOrigin = lampCenter ?? { x: w / 2, y: h / 2 };
      this.juice.interiorPulse(pulseOrigin.x, pulseOrigin.y);
    }
  }

  private reportDeathDebug(reason?: string | null): void {
    const snapshot = this.snakeGame.createDeathDebugSnapshot(reason);
    this.setFlag('debug.lastDeathSnapshot', snapshot);
    console.groupCollapsed(
      `[Death Debug] ${snapshot.reason ?? 'unknown'} at ${snapshot.roomId} local (${snapshot.local.x}, ${snapshot.local.y}) world (${snapshot.world.x}, ${snapshot.world.y}) tile "${snapshot.tile ?? '?'}"`,
    );
    console.log('summary', {
      reason: snapshot.reason,
      roomId: snapshot.roomId,
      world: snapshot.world,
      local: snapshot.local,
      tile: snapshot.tile,
      direction: snapshot.direction,
      selfCollision: snapshot.selfCollision,
    });
    if (snapshot.selfCollision) {
      console.log('selfCollision', JSON.stringify(snapshot.selfCollision));
    }
    for (const room of snapshot.rooms) {
      console.log(`${room.roomId} ${room.biomeTitle} (${room.biomeId})\n${room.layout.join('\n')}`);
    }
    console.groupEnd();
  }

  private showQuestDialogue(
    title: string,
    pages: string[],
    callbacks: { onAccept?: () => void; onReject?: () => void; onClose?: () => void },
    labels?: {
      acceptLabel?: string;
      rejectLabel?: string;
      nextLabel?: string;
      closeLabel?: string;
    },
    speaker?: { portraitId?: string; actorId?: string; species?: string },
  ): void {
    this.paused = true;
    getDebugBus()?.setRunPhase('modal');
    this.skillTree.hideOverlay();
    this.emitPopupDebug('popup.opened', 'quest-dialogue', {
      popupType: 'dialogue',
      title,
      openingReason: 'showQuestDialogue',
    });
    this.questPopup.showDialogue(title, pages, callbacks, labels, speaker);
    this.isDirty = true;
  }

  private speakerForRelationshipProfile(
    profile: RelationshipCandidateProfile,
    portraitId?: string,
  ): { portraitId?: string; actorId?: string; species?: string } {
    return {
      portraitId: portraitId ?? profile.portraitId,
      actorId: profile.actorId,
      species: profile.species,
    };
  }

  showQuestHintPopup(message: string, color = '#ffe58a'): void {
    const normalizedMessage = message.trim();
    const dedupeKey = this.getNotificationDedupeKey(normalizedMessage);
    const repeatCount = this.seenNotificationDedupeKeys.get(dedupeKey) ?? 0;
    this.seenNotificationDedupeKeys.delete(dedupeKey);
    while (this.seenNotificationDedupeKeys.size >= 512) {
      const oldest = this.seenNotificationDedupeKeys.keys().next().value;
      if (oldest === undefined) break;
      this.seenNotificationDedupeKeys.delete(oldest);
    }
    if (this.shouldSuppressNotification(normalizedMessage, repeatCount)) {
      this.seenNotificationDedupeKeys.set(dedupeKey, repeatCount + 1);
      this.emitNotificationLifecycle('notification.dropped', {
        notificationId: `dropped_${(++this.debugNotificationCounter).toString(36)}`,
        kind: this.inferNotificationKind(normalizedMessage),
        title: this.inferNotificationTitle(normalizedMessage),
        message: normalizedMessage,
        source: this.inferNotificationSource(normalizedMessage),
        durationMs: 0,
        screenPosition: 'top-center',
        dedupeKey,
        repeatCount: repeatCount + 1,
        isFirstOccurrence: repeatCount === 0,
        queueDepth: this.pendingNotificationGroups.size,
        visibleNotificationCount: this.visibleNotificationCount,
      });
      return;
    }
    this.seenNotificationDedupeKeys.set(dedupeKey, repeatCount + 1);
    const notification: PendingNotification = {
      notificationId: `notice_${(++this.debugNotificationCounter).toString(36)}`,
      kind: this.inferNotificationKind(normalizedMessage),
      title: this.inferNotificationTitle(normalizedMessage),
      message: normalizedMessage,
      source: this.inferNotificationSource(normalizedMessage),
      durationMs: 1960,
      screenPosition: 'top-center',
      color,
      transactionId: this.currentNotificationTransactionId ?? undefined,
      dedupeKey,
    };
    this.emitNotificationLifecycle('notification.queued', {
      ...notification,
      isFirstOccurrence: repeatCount === 0,
      repeatCount: repeatCount + 1,
      queueDepth: this.pendingNotificationGroups.size,
      visibleNotificationCount: this.visibleNotificationCount,
    });
    if (notification.transactionId) {
      this.queueGroupedNotification(notification);
      return;
    }
    this.renderQuestHintPopup(notification);
  }

  private renderQuestHintPopup(notification: PendingNotification): void {
    const { message, color } = notification;
    const maxWidth = Math.min(720, this.scale.width - 48);
    const x = this.scale.width / 2;
    const y = 76;
    this.emitNotificationShown({
      kind: notification.kind,
      title: notification.title,
      message,
      source: notification.source,
      durationMs: notification.durationMs,
      screenPosition: notification.screenPosition,
      color,
      notificationId: notification.notificationId,
      transactionId: notification.transactionId,
      notificationGroupId: notification.notificationGroupId,
      dedupeKey: notification.dedupeKey,
    });
    const noticeColor = Phaser.Display.Color.HexStringToColor(color).color;
    const urgent = color.toLowerCase() === '#ff6b6b' || color.toLowerCase() === '#ff3b3b';
    this.juice.notice(x, y, noticeColor, urgent);
    const text = this.add
      .text(0, 0, message, {
        fontFamily: 'monospace',
        fontSize: '24px',
        color,
        align: 'center',
        stroke: '#05070b',
        strokeThickness: 5,
        wordWrap: { width: maxWidth - 34 },
      })
      .setOrigin(0.5, 0.5);
    const bounds = text.getBounds();
    const panel = this.add
      .rectangle(0, 0, Math.min(maxWidth, bounds.width + 46), bounds.height + 28, 0x071019, 0.88)
      .setStrokeStyle(3, 0x5dd6a2, 0.82)
      .setOrigin(0.5, 0.5);
    const popup = this.add.container(x, y, [panel, text]).setDepth(250).setAlpha(0).setScale(0.86);
    this.tweens.add({
      targets: popup,
      alpha: 1,
      scale: 1,
      duration: 130,
      ease: 'Back.easeOut',
    });
    this.tweens.add({
      targets: popup,
      y: y - 28,
      alpha: 0,
      duration: 1050,
      delay: 780,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        popup.destroy();
        this.visibleNotificationCount = Math.max(0, this.visibleNotificationCount - 1);
        this.emitNotificationLifecycle('notification.expired', {
          ...notification,
          queueDepth: this.pendingNotificationGroups.size,
          visibleNotificationCount: this.visibleNotificationCount,
        });
      },
    });
    this.visibleNotificationCount += 1;
    this.maxVisibleNotificationCount = Math.max(
      this.maxVisibleNotificationCount,
      this.visibleNotificationCount,
    );
  }

  private emitNotificationShown(input: {
    kind: string;
    title?: string;
    message: string;
    source: string;
    durationMs: number;
    screenPosition: string;
    color?: string;
    notificationId?: string;
    transactionId?: string;
    notificationGroupId?: string;
    dedupeKey?: string;
    metadata?: Record<string, unknown>;
  }): void {
    const notificationId =
      input.notificationId ?? `notice_${(++this.debugNotificationCounter).toString(36)}`;
    const queueDepth = Array.from(this.pendingNotificationGroups.values()).reduce(
      (sum, group) => sum + group.notices.length,
      0,
    );
    getDebugBus()?.emit({
      type: 'notification.shown',
      category: 'ui',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.snakeGame ? this.currentRoomId : undefined,
      data: {
        notificationId,
        kind: input.kind,
        title: input.title,
        message: input.message,
        source: input.source,
        durationMs: input.durationMs,
        screenPosition: input.screenPosition,
        triggerEventId: undefined,
        transactionId: input.transactionId,
        notificationGroupId: input.notificationGroupId,
        dedupeKey: input.dedupeKey,
        isFirstOccurrence: input.dedupeKey
          ? (this.seenNotificationDedupeKeys.get(input.dedupeKey) ?? 0) <= 1
          : true,
        repeatCount: input.dedupeKey
          ? (this.seenNotificationDedupeKeys.get(input.dedupeKey) ?? 1)
          : 1,
        queueDepth,
        visibleNotificationCount: this.visibleNotificationCount + 1,
        visibleStackIndex: this.visibleNotificationCount,
        color: input.color,
        metadata: input.metadata,
      },
    });
  }

  private emitNotificationLifecycle(
    type:
      | 'notification.queued'
      | 'notification.merged'
      | 'notification.replaced'
      | 'notification.expired'
      | 'notification.dismissed'
      | 'notification.dropped',
    data: Record<string, unknown>,
  ): void {
    getDebugBus()?.emit({
      type,
      category: 'ui',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.snakeGame ? this.currentRoomId : undefined,
      data,
    });
  }

  private queueGroupedNotification(notification: PendingNotification): void {
    const transactionId = notification.transactionId;
    if (!transactionId) {
      this.renderQuestHintPopup(notification);
      return;
    }
    const existing = this.pendingNotificationGroups.get(transactionId);
    if (existing) {
      const duplicate = existing.notices.find(
        (notice) => notice.dedupeKey === notification.dedupeKey,
      );
      if (duplicate) {
        this.emitNotificationLifecycle('notification.dropped', {
          ...notification,
          notificationGroupId: existing.notificationGroupId,
          reason: 'duplicate-in-transaction',
          repeatCount: this.seenNotificationDedupeKeys.get(notification.dedupeKey) ?? 1,
          queueDepth: existing.notices.length,
          visibleNotificationCount: this.visibleNotificationCount,
        });
        return;
      }
      existing.notices.push(notification);
      this.emitNotificationLifecycle('notification.merged', {
        ...notification,
        notificationGroupId: existing.notificationGroupId,
        mergedCount: existing.notices.length,
        queueDepth: existing.notices.length,
        visibleNotificationCount: this.visibleNotificationCount,
      });
      return;
    }
    const notificationGroupId = `group_${(++this.debugNotificationCounter).toString(36)}`;
    const timer = this.time.delayedCall(90, () => this.flushNotificationGroup(transactionId));
    this.pendingNotificationGroups.set(transactionId, {
      notificationGroupId,
      transactionId,
      notices: [notification],
      timer,
    });
  }

  private flushNotificationGroup(transactionId: string): void {
    const group = this.pendingNotificationGroups.get(transactionId);
    if (!group) return;
    this.pendingNotificationGroups.delete(transactionId);
    group.timer.remove(false);
    const [primary] = group.notices;
    if (!primary) return;
    const summary = this.composeGroupedNotification(primary, group.notices);
    this.renderQuestHintPopup({
      ...primary,
      notificationId: group.notificationGroupId,
      notificationGroupId: group.notificationGroupId,
      message: summary,
      kind: primary.kind === 'achievement' ? 'achievement' : 'transaction-summary',
      dedupeKey: `${transactionId}:summary`,
    } as PendingNotification);
  }

  private composeGroupedNotification(
    primary: PendingNotification,
    notices: readonly PendingNotification[],
  ): string {
    const title = this.normalizeNotificationTitle(primary.title ?? primary.message);
    const lines = notices
      .map((notice) => this.normalizeNotificationLine(notice.message))
      .filter((line, index, arr) => line && arr.indexOf(line) === index);
    return [title, '', ...lines.slice(0, 8)].join('\n').trim();
  }

  private normalizeNotificationTitle(value: string): string {
    const beforeColon = value.split(':')[0] ?? value;
    return beforeColon.replace(/\.+$/, '').toUpperCase();
  }

  private normalizeNotificationLine(value: string): string {
    return value.replace(/^HIGHLIGHT:\s*/i, '').replace(/^APPLE PASSPORT:\s*/i, 'Apple Passport: ');
  }

  private getNotificationDedupeKey(message: string): string {
    if (/^Skittish Apple:/i.test(message)) return 'apple-explanation:skittish';
    if (/^Room Tour\. \+\d+ subscribers\.$/i.test(message.replace(/^HIGHLIGHT:\s*/i, ''))) {
      return 'highlight:room-tour';
    }
    return message.toLowerCase().replace(/\s+/g, ' ').trim();
  }

  private shouldSuppressNotification(message: string, repeatCount: number): boolean {
    if (/^Game autosaved\.$/i.test(message)) return true;
    if (/^STORED VITALITY [123]\/4$/i.test(message)) return true;
    if (/^Skittish Apple:/i.test(message) && repeatCount > 0) return true;
    if (/^HIGHLIGHT:\s*Room Tour\. \+\d+ subscribers\.$/i.test(message) && repeatCount > 0) {
      return true;
    }
    return false;
  }

  private inferNotificationKind(message: string): string {
    if (/achievement/i.test(message)) return 'achievement';
    if (/passport/i.test(message)) return 'passport';
    if (/quest/i.test(message)) return 'quest-update';
    if (/equipped|unequipped|bought|purchased|costs|received/i.test(message)) {
      return 'item-acquired';
    }
    if (/karma|ledger/i.test(message)) return 'karma';
    if (/faction|wanted|hostile|crime|guard/i.test(message)) return 'faction';
    if (/relationship|date|married|divorced|affection|trust|jealousy|resentment/i.test(message)) {
      return 'relationship';
    }
    if (/heat|cold|radioactive|cave collapse|disorient|boost|shield|ward/i.test(message)) {
      return 'status-effect';
    }
    if (/apple|wasabi|yuzu|mochi|caffeinated|golden|shielded/i.test(message)) {
      return 'special-apple';
    }
    if (/town|village|district|store|tavern|market|guild|diner|stand|station/i.test(message)) {
      return 'location';
    }
    return 'gameplay-message';
  }

  private inferNotificationTitle(message: string): string | undefined {
    const [firstLine] = message.split('\n');
    if (!firstLine) return undefined;
    const [beforeColon] = firstLine.split(':');
    if (beforeColon && beforeColon.length < firstLine.length && beforeColon.length <= 32) {
      return beforeColon;
    }
    if (/^\W*[A-Z0-9][A-Z0-9\s/+.-]{4,}\W*$/.test(firstLine) && firstLine.length <= 40) {
      return firstLine.trim();
    }
    return undefined;
  }

  private inferNotificationSource(message: string): string {
    const kind = this.inferNotificationKind(message);
    if (kind === 'special-apple') return 'apple.effect';
    if (kind === 'quest-update') return 'quest.update';
    if (kind === 'item-acquired') return 'inventory.change';
    if (kind === 'status-effect') return 'status.effect';
    if (kind === 'karma') return 'karma.changed';
    if (kind === 'faction') return 'faction.changed';
    if (kind === 'relationship') return 'relationship.changed';
    if (kind === 'location') return 'location.entered';
    return 'ui.message';
  }

  private handleRaccoonPopupFlag(): void {
    const popup = this.getFlag<{ kind?: 'stash' | 'sad' }>('ui.raccoonPopup');
    if (!popup?.kind) {
      return;
    }
    this.setFlag('ui.raccoonPopup', undefined);
    this.showRaccoonImagePopup(popup.kind);
  }

  private showRaccoonImagePopup(kind: 'stash' | 'sad'): void {
    const textureKey =
      kind === 'stash' ? RACCOON_STASH_POPUP_TEXTURE_KEY : RACCOON_SAD_POPUP_TEXTURE_KEY;
    if (!this.textures.exists(textureKey)) {
      return;
    }

    this.juice.raccoonPopup(kind);

    const targetSize = Math.min(this.scale.width, this.scale.height) * 0.5;
    const startY = this.scale.height + targetSize * 0.65;
    const targetY = this.scale.height - targetSize * 0.56;
    const image = this.add
      .image(this.scale.width * 0.5, startY, textureKey)
      .setDepth(80)
      .setScrollFactor(0)
      .setOrigin(0.5, 0.5)
      .setAlpha(0);
    const source = this.textures.get(textureKey).getSourceImage() as
      | HTMLCanvasElement
      | HTMLImageElement;
    const scale = targetSize / Math.max(1, source.width, source.height);
    image.setScale(scale);

    this.tweens.add({
      targets: image,
      y: targetY,
      alpha: 1,
      scale: scale * 1.04,
      duration: 260,
      ease: 'Back.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: image,
          y: targetY + targetSize * 0.12,
          alpha: 0,
          scale,
          delay: 1000,
          duration: 260,
          ease: 'Cubic.easeIn',
          onComplete: () => image.destroy(),
        });
      },
    });
  }

  /** First Emerald Sound visit: show the supplied Seattle photograph as a postcard. */
  private showSeattlePhotoPopup(): void {
    if (!this.textures.exists(SEATTLE_PHOTO.textureKey)) {
      return;
    }
    const source = this.textures.get(SEATTLE_PHOTO.textureKey).getSourceImage() as
      | HTMLCanvasElement
      | HTMLImageElement;
    const maxHeight = this.scale.height * 0.72;
    const maxWidth = this.scale.width * 0.72;
    const scale = Math.min(
      maxHeight / Math.max(1, source.height),
      maxWidth / Math.max(1, source.width),
    );
    const centerX = this.scale.width * 0.5;
    const centerY = this.scale.height * 0.44;
    const image = this.add
      .image(centerX, centerY, SEATTLE_PHOTO.textureKey)
      .setDepth(80)
      .setScrollFactor(0)
      .setOrigin(0.5, 0.5)
      .setScale(scale)
      .setAlpha(0);
    const caption = this.add
      .text(centerX, centerY + (source.height * scale) / 2 + 18, SEATTLE_PHOTO.caption, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#f5f5f5',
        align: 'center',
        wordWrap: { width: Math.min(this.scale.width - 32, 560) },
      })
      .setDepth(81)
      .setScrollFactor(0)
      .setOrigin(0.5, 0)
      .setAlpha(0);
    this.tweens.add({
      targets: [image, caption],
      alpha: 1,
      duration: 320,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: [image, caption],
          alpha: 0,
          delay: 2200,
          duration: 360,
          ease: 'Cubic.easeIn',
          onComplete: () => {
            image.destroy();
            caption.destroy();
          },
        });
      },
    });
  }

  private showRaccoonForageFeedbackAt(worldX: number, worldY: number): void {
    const raccoonForage = this.getFlag<{
      weightGain?: number;
      weight?: number;
      nextThreshold?: number;
      tierChanged?: boolean;
      tierLabel?: string;
    }>('ui.raccoonForageFeedback');
    if (!this.snakeGame.isRaccoonMode() || !raccoonForage) {
      return;
    }

    const label =
      raccoonForage.tierChanged && raccoonForage.tierLabel
        ? `+${raccoonForage.weightGain ?? 1} wt  ${raccoonForage.tierLabel}`
        : `+${raccoonForage.weightGain ?? 1} wt`;
    this.juice.raccoonForagePickup(worldX, worldY, label, Boolean(raccoonForage.tierChanged));
    if (raccoonForage.tierChanged) {
      this.showRaccoonWeightThresholdFlash();
    }
    this.setFlag('ui.raccoonForageFeedback', undefined);
  }

  private showRaccoonWeightThresholdFlash(): void {
    if (!this.textures.exists(RACCOON_WEIGHT_THRESHOLD_TEXTURE_KEY)) {
      return;
    }

    this.juice.raccoonWeightThreshold();

    const source = this.textures.get(RACCOON_WEIGHT_THRESHOLD_TEXTURE_KEY).getSourceImage() as
      | HTMLCanvasElement
      | HTMLImageElement;
    const scaleX = this.scale.width / Math.max(1, source.width);
    const scaleY = this.scale.height / Math.max(1, source.height);
    const image = this.add
      .image(this.scale.width * 0.5, this.scale.height * 0.5, RACCOON_WEIGHT_THRESHOLD_TEXTURE_KEY)
      .setDepth(76)
      .setScrollFactor(0)
      .setOrigin(0.5, 0.5)
      .setScale(scaleX * 1.03, scaleY * 1.03)
      .setAlpha(0);

    this.tweens.add({
      targets: image,
      alpha: 0.56,
      scaleX,
      scaleY,
      duration: 90,
      ease: 'Cubic.easeOut',
      onComplete: () => {
        this.tweens.add({
          targets: image,
          alpha: 0,
          delay: 140,
          duration: 360,
          ease: 'Cubic.easeIn',
          onComplete: () => image.destroy(),
        });
      },
    });
  }

  private drawRaccoonHungerTimerBar(healthVisible: boolean): void {
    const bar = this.raccoonHungerTimerBar;
    bar.clear();
    const visible = healthVisible && this.snakeGame.isRaccoonMode();
    bar.setVisible(visible);
    if (!visible) {
      return;
    }

    const x = 10;
    const y = this.grid.rows * this.grid.cell - 36;
    const width = 132;
    const height = 5;
    const ratio = this.snakeGame.getRaccoonHungerTimerRatio();
    const fill = ratio <= 0.28 ? 0xff6b6b : ratio <= 0.55 ? 0xffd166 : 0x5dd6a2;

    bar.fillStyle(0x05090c, 0.78);
    bar.fillRect(x, y, width, height);
    bar.lineStyle(1, 0xff8f8f, 0.75);
    bar.strokeRect(x - 1, y - 1, width + 2, height + 2);
    bar.fillStyle(fill, 0.95);
    bar.fillRect(x, y, Math.round(width * ratio), height);
  }

  private showPendingActorKnownFact(): void {
    const fact = this.getFlag<{ actorId: string; text: string }>('ui.actorKnownFact');
    if (!fact) {
      return;
    }
    this.setFlag('ui.actorKnownFact', undefined);
    this.showQuestHintPopup(`Known fact learned: ${fact.text}`, '#9ad1ff');
  }

  private gameOver(reason?: string | null) {
    getDebugBus()?.setRunPhase('game-over');
    getDebugBus()?.emit({
      type: 'game.over',
      category: 'game',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.snakeGame.getCurrentRoom().id,
      data: {
        reason: reason ?? 'unknown',
        roomId: this.snakeGame.getCurrentRoom().id,
        score: this.snakeGame.getScore(),
        length: this.snakeGame.getSnakeLength(),
      },
    });
    this.playControllerFeedback('death');
    this.juice.gameOver();
    this.featureManager.call('onGameOver', this);
    this.initGame(true, true);
    this.showTitleScreen('main');
    this.skillTree.hideOverlay();
    this.paused = true;
    console.log('Game over:', reason);
  }

  private syncRemoteCreation(lifecycle: GameSnapshot['lifecycle']): void {
    if (lifecycle?.kind !== 'creating') {
      if (this.remoteCreationStage) {
        this.remoteCreationStage = '';
        this.villageShopPopup.hide();
        this.setChoicePopupVisible(false);
        this.paused = Boolean(this.remoteDeath);
      }
      return;
    }
    this.paused = true;
    this.skillTree.hideOverlay();
    const signature = `${lifecycle.stage}:${lifecycle.offers[lifecycle.stage].join(',')}`;
    if (signature === this.remoteCreationStage) return;
    this.remoteCreationStage = signature;
    const title = i18n.getFeatureString(
      lifecycle.stage === 'faith'
        ? 'faithTitle'
        : lifecycle.stage === 'background'
          ? 'backgroundTitle'
          : 'classTitle',
    );
    const options = lifecycle.offers[lifecycle.stage].flatMap((id) => {
      const option = getCharacterCreationOption(lifecycle.stage, id);
      return option
        ? [
            {
              id: option.id,
              title: option.name,
              description: getCharacterCreationCardDescription(option),
            },
          ]
        : [];
    });
    this.villageShopPopup.show(title, options, (id) => {
      void this.submitRemote({
        type: 'characterCreationAction',
        playerId: this.snakeGame.getLocalPlayerId(),
        stage: lifecycle.stage,
        optionId: id,
      });
    });
    this.villageShopPopup.setDepth(95);
  }

  private syncRemoteDeath(encounter: DeathEncounterView | null): void {
    const previous = this.remoteDeath;
    this.remoteDeath = encounter;
    if (!encounter) {
      if (previous) {
        const cutscene = this.deathCutscene;
        this.deathCutscene = null;
        this.questPopup.hide();
        this.villageShopPopup.hide();
        this.setChoicePopupVisible(false);
        if (cutscene) {
          this.tweens.add({
            targets: cutscene.container,
            alpha: 0,
            duration: 260,
            onComplete: () => cutscene.container.destroy(true),
          });
        }
        this.questPopup.setDepth(70);
        this.juice.stopHeavenMusic();
        this.juice.stopHellMusic();
        this.clearDeathReturnControls();
        this.paused = false;
        this.syncRemoteMovementHold();
        getDebugBus()?.setRunPhase('playing');
        const position = this.tileToWorld(this.snakeGame.getSnakeBody()[0] ?? null);
        this.juice.revivalGhostStart(position.x, position.y);
        this.isDirty = true;
      }
      return;
    }
    this.paused = true;
    if (previous?.id !== encounter.id) {
      this.deathCutscene?.container.destroy(true);
      this.deathCutscene = null;
      this.startDeathSequence(encounter.terminal ? 'game-over' : 'revive', encounter.reason, {
        reviveOnComplete: false,
        rescuer: encounter.rescuer,
        slainByAngel: Boolean(encounter.specialExecution),
      });
    } else if (previous?.stage !== encounter.stage || previous.phase !== encounter.phase)
      this.presentRemoteDeathStage();
  }

  private presentRemoteDeathStage(): void {
    const encounter = this.remoteDeath;
    const cutscene = this.deathCutscene;
    if (!encounter || !cutscene) return;
    this.questPopup.hide();
    if (encounter.phase === 'awaiting-respawn') {
      this.setChoicePopupVisible(true);
      this.villageShopPopup.show(
        'Return to the shared world',
        [
          {
            id: 'return',
            title: 'Return to origin',
            description:
              'Keep your score, inventory, skills, quests and relationships. Your friends and the shared world continue.',
          },
        ],
        () => {
          void this.submitDeathChoice('return');
        },
      );
      this.villageShopPopup.setDepth(95);
    } else if (encounter.stage === 'afterlife') {
      cutscene.phase = 'afterlife';
      this.startAfterlifeCutscene();
    } else if (encounter.stage === 'ledger') {
      if (!cutscene.afterlifeDialogueShown) {
        // The server already walked past the afterlife stage, but the
        // Light/Dark ending still owes the player a showing before the
        // ledger and any resume — present it now, then the ledger follows
        // when the player accepts it.
        cutscene.phase = 'afterlife';
        this.startAfterlifeCutscene();
        return;
      }
      cutscene.phase = 'final';
      this.showFinalDialogue();
    }
  }

  private async submitDeathChoice(choice: DeathChoice): Promise<boolean> {
    const encounter = this.remoteDeath;
    if (!encounter || this.deathChoicePending) return false;
    this.deathChoicePending = true;
    try {
      const result = await this.submitRemote({
        type: 'deathEncounterAction',
        playerId: this.snakeGame.getLocalPlayerId(),
        encounterId: encounter.id,
        revision: encounter.revision,
        choice,
      });
      return result.ok;
    } finally {
      this.deathChoicePending = false;
    }
  }

  private startDeathSequence(
    mode: DeathCutsceneMode,
    reason?: string | null,
    options: { reviveOnComplete?: boolean; slainByAngel?: boolean; rescuer?: DeathRescuer } = {},
  ): void {
    getDebugBus()?.setRunPhase('death-resolution');
    // Auto-escape from fishing/baseball before death
    if (!this.sceneClient) {
      this.autoEscapeFromFishing();
      this.autoEscapeFromBaseball();
    }

    if (reason === 'water') {
      this.playDrowningAnimation(() => this.startDeathCutscene(mode, reason, options));
      return;
    }
    this.startDeathCutscene(mode, reason, options);
  }

  private playDrowningAnimation(onComplete: () => void): void {
    this.paused = true;
    this.skillTree.hideOverlay();

    const head = this.snakeGame.getSnakeBody()[0] ?? null;
    const world = this.tileToWorld(head);
    const puddle = this.add
      .ellipse(
        world.x + this.grid.cell / 2,
        world.y + this.grid.cell / 2,
        this.grid.cell * 0.2,
        this.grid.cell * 0.1,
        0x7edcff,
        0.75,
      )
      .setDepth(70)
      .setBlendMode(Phaser.BlendModes.ADD);
    const ring = this.add
      .ellipse(
        world.x + this.grid.cell / 2,
        world.y + this.grid.cell / 2,
        this.grid.cell * 0.7,
        this.grid.cell * 0.26,
        0x0b4f7a,
        0,
      )
      .setDepth(69)
      .setStrokeStyle(2, 0xa7e8ff, 0.85);
    const bubbles: Phaser.GameObjects.Ellipse[] = [];

    for (let i = 0; i < 7; i += 1) {
      const bubble = this.add
        .ellipse(
          world.x + this.grid.cell / 2 + (this.random() - 0.5) * this.grid.cell * 0.7,
          world.y + this.grid.cell / 2 + (this.random() - 0.5) * this.grid.cell * 0.35,
          3,
          3,
          0xd8fbff,
          0.85,
        )
        .setDepth(71);
      bubbles.push(bubble);
      this.tweens.add({
        targets: bubble,
        y: bubble.y - 18 - this.random() * 12,
        alpha: 0,
        scale: 1.8,
        duration: 520 + i * 65,
        delay: i * 55,
        ease: 'Sine.easeOut',
      });
    }

    this.tweens.add({
      targets: puddle,
      scaleX: 4.2,
      scaleY: 2.6,
      alpha: 0.95,
      duration: 360,
      ease: 'Back.easeOut',
    });
    this.tweens.add({
      targets: ring,
      scaleX: 1.8,
      scaleY: 1.45,
      alpha: 0,
      duration: 720,
      ease: 'Sine.easeOut',
    });
    this.time.delayedCall(780, () => {
      puddle.destroy();
      ring.destroy();
      bubbles.forEach((bubble) => bubble.destroy());
      onComplete();
    });
  }

  private startDeathCutscene(
    mode: DeathCutsceneMode,
    reason?: string | null,
    options: { reviveOnComplete?: boolean; slainByAngel?: boolean; rescuer?: DeathRescuer } = {},
  ): void {
    if (this.deathCutscene) {
      return;
    }

    this.paused = true;
    this.skillTree.hideOverlay();
    this.ensureAngelTexture();
    this.ensureGoblinAngelTexture();
    this.juice.startHeavenMusic();

    const width = this.grid.cols * this.grid.cell;
    const height = this.grid.rows * this.grid.cell;
    const rescuer = options.rescuer ?? 'angel';
    const isGoblinAngel = rescuer === 'goblin-angel';
    const container = this.add.container(0, 0).setDepth(80);
    const fade = this.add
      .rectangle(0, 0, width, height, isGoblinAngel ? 0xd8ff9a : 0xffffff, 1)
      .setOrigin(0, 0)
      .setAlpha(0);
    const angel = this.add
      .image(width / 2, height * 0.38, isGoblinAngel ? GOBLIN_ANGEL_TEXTURE_KEY : ANGEL_TEXTURE_KEY)
      .setOrigin(0.5)
      .setScale(8.5)
      .setAlpha(0)
      .setTint(isGoblinAngel ? 0xcaff76 : 0xfffbdf);
    const halo = this.add
      .ellipse(
        width / 2,
        height * 0.17,
        width * 0.42,
        44,
        isGoblinAngel ? 0x93d146 : 0xfff4a8,
        0.35,
      )
      .setAlpha(0)
      .setBlendMode(Phaser.BlendModes.ADD);

    container.add([fade, halo, angel]);
    const afterlifeDestination: AfterlifeDestination | undefined =
      this.remoteDeath?.afterlifeDestination ??
      (mode === 'game-over' ? this.snakeGame.getKarmaAfterlifeDestination() : undefined);
    this.deathCutscene = {
      mode,
      reason,
      container,
      canAdvance: false,
      completed: false,
      reviveOnComplete: options.reviveOnComplete ?? mode === 'revive',
      taunts: 0,
      angelBossOnRevive: false,
      slainByAngel: options.slainByAngel ?? false,
      rescuer,
      afterlifeDestination,
      phase: 'angel-dialogue',
      afterlifeDialogueShown: false,
      continueChoiceShown: false,
    };

    this.tweens.add({ targets: fade, alpha: 1, duration: 650, ease: 'Sine.easeInOut' });
    this.tweens.add({ targets: halo, alpha: 1, duration: 900, delay: 350, ease: 'Sine.easeOut' });
    this.tweens.add({
      targets: angel,
      alpha: 1,
      scale: 9.25,
      y: height * 0.35,
      duration: 1100,
      delay: 420,
      ease: 'Cubic.easeOut',
    });
    this.time.delayedCall(1250, () => this.showAngelDeathDialogue());
  }

  private advanceDeathCutscene(): void {
    const cutscene = this.deathCutscene;
    if (!cutscene || !cutscene.canAdvance || cutscene.completed) {
      return;
    }
    if (this.sceneClient && this.remoteDeath) {
      // Lock advancement while the choice is in flight: a second advance
      // before the stage sync arrives would submit 'continue' twice and
      // walk the server past the afterlife straight to the ledger, leaving
      // the pending Light/Dark fade to fire after the resume choice.
      cutscene.canAdvance = false;
      void this.submitDeathChoice(this.remoteDeath.terminal ? 'continue' : 'return').then((ok) => {
        if (!ok && this.deathCutscene === cutscene) cutscene.canAdvance = true;
      });
      return;
    }

    if (cutscene.mode === 'revive') {
      this.finalizeDeathCutscene(cutscene);
      return;
    }

    const phase = cutscene.phase;
    if (phase === 'angel-dialogue') {
      cutscene.phase = 'afterlife';
      cutscene.canAdvance = false;
      this.startAfterlifeCutscene();
      return;
    }

    if (phase === 'afterlife') {
      if (!cutscene.afterlifeDialogueShown) {
        // The Light/Dark ending must be presented before the ledger and
        // before any resume/menu resolution — never skip ahead past it.
        cutscene.canAdvance = false;
        this.startAfterlifeCutscene();
        return;
      }
      cutscene.phase = 'final';
      cutscene.canAdvance = false;
      this.showFinalDialogue();
      return;
    }

    if (phase === 'final') {
      if (this.sceneClient) {
        this.finalizeDeathCutscene(cutscene);
        return;
      }
      cutscene.canAdvance = false;
      void this.showDeathContinueChoice(cutscene);
      return;
    }
  }

  /** Clear presentation-only locks left by a previous action/level-up. */
  private clearDeathReturnControls(): void {
    this.sidewinderPrimed = false;
    this.awaitingLevelUpDirection = false;
    this.levelUpDirectionUnlocked = false;
    this.levelUpDirectionUnlockTimer?.remove(false);
    this.levelUpDirectionUnlockTimer = null;
    if (this.levelUpPrompt) {
      this.tweens.killTweensOf(this.levelUpPrompt);
      this.levelUpPrompt.destroy(true);
      this.levelUpPrompt = null;
    }
    this.drivingCar = this.snakeGame.getFlag<DrivingCarState>('vehicle.active') ?? null;
    this.resetCarControls();
    this.setChoicePopupVisible(false);
    this.simulationScheduler.resetClock('action');
  }

  private finalizeDeathCutscene(cutscene: DeathCutsceneState): void {
    if (this.sceneClient) {
      void this.submitDeathChoice('return');
      return;
    }
    if (cutscene.completed) return;
    cutscene.completed = true;
    this.questPopup.hide();
    this.villageShopPopup.hide();
    this.setChoicePopupVisible(false);
    this.tweens.add({
      targets: cutscene.container,
      alpha: 0,
      duration: 260,
      ease: 'Sine.easeIn',
      onComplete: () => {
        cutscene.container.destroy(true);
        this.deathCutscene = null;
        this.questPopup.setDepth(70);
        this.juice.stopHeavenMusic();
        this.juice.stopHellMusic();
        if (cutscene.mode === 'revive') {
          this.setFlag('fortitude.phoenixTriggered', undefined);
          if (cutscene.reviveOnComplete) {
            this.snakeGame.reviveAfterExtraLife(cutscene.reason);
          }
          if (this.snakeGame.getPlayerHealth().current > 0) {
            this.recordAchievementEvent({
              type: 'divine:angelEncountered',
              angelKind: cutscene.rescuer === 'goblin-angel' ? 'goblin' : 'normal',
            });
          }
          this.gameSession.finishLocalDeathRecovery();
          this.clearDeathReturnControls();
          // A deliberate direction is still required after a local rescue.
          this.setFlag('traversal.manualResumePending', true);
          this.setChoicePopupVisible(false);
          this.resetCarControls();
          this.paused = false;
          getDebugBus()?.setRunPhase('playing');
          this.currentApple = this.snakeGame.getApple(this.snakeGame.getCurrentRoom().id);
          this.isDirty = true;
          return;
        }
        if (
          cutscene.afterlifeDestination === 'hell' &&
          this.snakeGame.tryEscapeHellEnding(cutscene.reason)
        ) {
          this.skillTree.setExtraLifeCharges(1);
          this.grantHellEscapeRewards();
          this.gameSession.finishLocalDeathRecovery();
          this.clearDeathReturnControls();
          this.setChoicePopupVisible(false);
          this.recordAchievementEvent({
            type: 'divine:escapedHell',
            itemId: HELL_ESCAPE_ITEM_ID,
          });
          this.paused = false;
          getDebugBus()?.setRunPhase('playing');
          this.currentApple = this.snakeGame.getApple(this.snakeGame.getCurrentRoom().id);
          this.isDirty = true;
          return;
        }
        this.gameOver(cutscene.reason);
      },
    });
  }

  /**
   * Local game-over only: after the ledger, the angel offers a choice
   * between continuing from the newest manual/autosave of this run and
   * quitting to the title screen. Remote (authoritative) deaths never
   * reach here — their resolution belongs to the server. When there is
   * no playable save to continue from, the cutscene finalizes straight
   * to the title screen as before.
   */
  private async showDeathContinueChoice(cutscene: DeathCutsceneState): Promise<void> {
    if (cutscene.continueChoiceShown || cutscene.completed) return;
    cutscene.continueChoiceShown = true;
    // Lock advancement and dismiss the ledger up front so a second accept
    // during the async save lookup cannot re-enter the cutscene or
    // re-show the afterlife after the choice is already on screen.
    cutscene.canAdvance = false;
    this.questPopup.hide();
    const saved = await saveManagerV2.loadLatestPlayableSaveForRun(this.currentSessionId);
    if (this.deathCutscene !== cutscene || cutscene.completed || cutscene.phase !== 'final') {
      return;
    }
    if (!saved) {
      this.finalizeDeathCutscene(cutscene);
      return;
    }
    this.setChoicePopupVisible(true);
    this.villageShopPopup.show(
      cutscene.rescuer === 'goblin-angel' ? 'The Goblin Angel' : 'The Angel',
      [
        {
          id: 'continue',
          title: 'Continue from last save',
          description: saveManagerV2.getSaveLabel(saved.timestamp, saved.data.score, saved.kind),
        },
        {
          id: 'quit',
          title: 'Quit to menu',
          description: 'Leave the board and return to the title screen.',
        },
      ],
      (id) => {
        this.setChoicePopupVisible(false);
        this.villageShopPopup.hide();
        if (id === 'continue') this.continueFromDeathSave(cutscene, saved);
        else this.finalizeDeathCutscene(cutscene);
      },
    );
    this.villageShopPopup.setDepth(95);
  }

  private continueFromDeathSave(
    cutscene: DeathCutsceneState,
    saved: { sessionId: string; data: GameSaveData },
  ): void {
    if (cutscene.completed) return;
    cutscene.completed = true;
    this.deathCutscene = null;
    // Kill the cutscene's tweens before destroying it: a surviving
    // afterlife fade tween would otherwise fire its Light/Dark dialogue
    // over the freshly loaded save.
    for (const child of [...cutscene.container.list]) this.tweens.killTweensOf(child);
    this.tweens.killTweensOf(cutscene.container);
    this.questPopup.hide();
    cutscene.container.destroy(true);
    this.questPopup.setDepth(70);
    this.juice.stopHeavenMusic();
    this.juice.stopHellMusic();
    this.setChoicePopupVisible(false);
    this.clearDeathReturnControls();
    if (!this.applyLoadedGame(saved.sessionId, saved.data)) {
      this.gameOver(cutscene.reason);
    }
  }

  private showFinalDialogue(): void {
    const cutscene = this.deathCutscene;
    if (!cutscene) return;

    this.questPopup.hide();
    this.questPopup.setDepth(90);
    cutscene.canAdvance = false;
    const pages = this.composeRunSummary();
    this.questPopup.showDialogue(
      'The Ledger',
      pages,
      {
        onAccept: () => {
          cutscene.canAdvance = true;
          this.advanceDeathCutscene();
        },
      },
      { nextLabel: 'Listen', closeLabel: 'Close the ledger' },
      { portraitId: 'sage-3' },
    );
  }

  private showAngelDeathDialogue(): void {
    const cutscene = this.deathCutscene;
    if (!cutscene || cutscene.completed) {
      return;
    }
    if (this.remoteDeath && this.remoteDeath.phase !== 'death-presentation') {
      this.presentRemoteDeathStage();
      return;
    }

    this.questPopup.setDepth(90);
    cutscene.canAdvance = false;

    const pages =
      cutscene.rescuer === 'goblin-angel'
        ? this.composeGoblinWardReviveDialogue()
        : cutscene.slainByAngel
          ? this.composeAngelExecutionDialogue()
          : this.composeDeathDialogue(
              cutscene.mode,
              cutscene.mode === 'game-over' ? this.composeRunSummary() : [],
            );

    if (cutscene.mode === 'revive') {
      this.questPopup.showDialogue(
        cutscene.rescuer === 'goblin-angel' ? 'The Goblin Angel' : 'The Angel',
        pages,
        {
          onClose: () => this.showDeathRescuerChoice(),
        },
        {
          nextLabel: 'Listen',
          closeLabel: 'Answer',
        },
        { portraitId: cutscene.rescuer === 'goblin-angel' ? 'goblin-hostile' : 'sage-3' },
      );
      return;
    }

    this.questPopup.showDialogue(
      'The Angel',
      pages,
      {
        onClose: () => {
          cutscene.canAdvance = true;
          this.advanceDeathCutscene();
        },
      },
      { nextLabel: 'Listen', closeLabel: 'Begin again' },
      { portraitId: 'sage-3' },
    );
  }

  private showDeathRescuerChoice(): void {
    const cutscene = this.deathCutscene;
    if (!cutscene || cutscene.mode !== 'revive' || cutscene.completed) {
      return;
    }
    if (this.remoteDeath?.romance) {
      this.resolveDeathRescuerRomance(cutscene.rescuer, true);
      return;
    }
    if (this.remoteDeath && this.remoteDeath.taunts > 0) {
      if (cutscene.rescuer === 'goblin-angel') this.complainToGoblinAngel(true);
      else this.tauntAngel(true);
      return;
    }
    this.questPopup.hide();
    const isGoblinAngel = cutscene.rescuer === 'goblin-angel';
    this.setChoicePopupVisible(true);
    this.villageShopPopup.show(
      isGoblinAngel ? 'The Goblin Angel' : 'The Angel',
      [
        {
          id: 'return',
          title: isGoblinAngel ? 'Pay the debt' : 'Return',
          description: 'Accept the rescue and go back to the living board.',
        },
        {
          id: 'defy',
          title: isGoblinAngel ? 'Complain' : 'Taunt',
          description: 'Make the supernatural authority reconsider mercy.',
        },
        {
          id: 'romance',
          title: isGoblinAngel ? 'Flirt with the fine print' : 'Romance',
          description: 'Explicitly open the death-rescuer romance route.',
        },
      ],
      (id) => {
        this.setChoicePopupVisible(false);
        if (id === 'return') {
          cutscene.canAdvance = true;
          this.advanceDeathCutscene();
          return;
        }
        if (id === 'defy') {
          if (isGoblinAngel) {
            this.complainToGoblinAngel();
          } else {
            this.tauntAngel();
          }
          return;
        }
        this.resolveDeathRescuerRomance(cutscene.rescuer);
      },
    );
    this.villageShopPopup.setDepth(95);
  }

  private resolveDeathRescuerRomance(rescuer: DeathRescuer, acknowledged = false): void {
    const cutscene = this.deathCutscene;
    if (!cutscene || cutscene.completed) {
      return;
    }
    if (this.sceneClient && !acknowledged) {
      void this.submitDeathChoice('romance').then((ok) => {
        if (ok) this.resolveDeathRescuerRomance(rescuer, true);
      });
      return;
    }
    const result = this.sceneClient
      ? this.remoteDeath?.romance
      : this.snakeGame.romanceDeathRescuer(rescuer);
    if (!result) return;
    const strong =
      'strong' in result
        ? result.strong
        : result.state?.stage === 'dating' || result.state?.stage === 'lover';
    this.questPopup.showDialogue(
      rescuer === 'goblin-angel' ? 'The Goblin Angel' : 'The Angel',
      [
        result.message,
        strong
          ? rescuer === 'goblin-angel'
            ? 'A clause unfolds where a threat used to be. Somehow, this is worse and better.'
            : 'The light does not soften. It simply makes room for you inside its judgment.'
          : 'The offer survives as a dangerous annotation in the ledger of death.',
      ],
      {
        onClose: () => {
          cutscene.canAdvance = true;
          this.advanceDeathCutscene();
        },
      },
      { nextLabel: 'Listen', closeLabel: strong ? 'Live, somehow' : 'Return' },
      { portraitId: rescuer === 'goblin-angel' ? 'goblin-hostile' : 'sage-3' },
    );
  }

  private tauntAngel(acknowledged = false): void {
    const cutscene = this.deathCutscene;
    if (!cutscene || cutscene.mode !== 'revive' || cutscene.completed) {
      return;
    }
    if (this.sceneClient && !acknowledged) {
      void this.submitDeathChoice('taunt').then((ok) => {
        if (ok) this.tauntAngel(true);
      });
      return;
    }

    cutscene.taunts = this.remoteDeath?.taunts ?? cutscene.taunts + 1;
    const tauntIndex = Math.min(cutscene.taunts - 1, ANGEL_TAUNT_DIALOGUE.length - 1);
    const pages = ANGEL_TAUNT_DIALOGUE[tauntIndex] ?? ANGEL_TAUNT_DIALOGUE[0];

    if (cutscene.taunts >= ANGEL_TAUNT_DIALOGUE.length) {
      cutscene.angelBossOnRevive = true;
      if (!this.sceneClient) this.snakeGame.setKarmaToMinimum('angel-provoked');
      this.questPopup.showDialogue(
        'The Angel',
        [...pages],
        {
          onClose: () => {
            cutscene.canAdvance = true;
            this.advanceDeathCutscene();
          },
        },
        { nextLabel: 'Listen', closeLabel: 'Return' },
        { portraitId: 'sage-2' },
      );
      return;
    }

    this.questPopup.showDialogue(
      'The Angel',
      [...pages],
      {
        onAccept: () => {
          cutscene.canAdvance = true;
          this.advanceDeathCutscene();
        },
        onReject: () => this.tauntAngel(),
      },
      { acceptLabel: 'Return', rejectLabel: 'Taunt again', nextLabel: 'Listen' },
      { portraitId: 'sage-2' },
    );
  }

  private complainToGoblinAngel(acknowledged = false): void {
    const cutscene = this.deathCutscene;
    if (!cutscene || cutscene.mode !== 'revive' || cutscene.completed) {
      return;
    }
    if (this.sceneClient && !acknowledged) {
      void this.submitDeathChoice('complain').then((ok) => {
        if (ok) this.complainToGoblinAngel(true);
      });
      return;
    }
    cutscene.taunts = this.remoteDeath?.taunts ?? cutscene.taunts + 1;
    const pages =
      cutscene.taunts <= 1
        ? [
            'Complain? Wonderful. The contract includes listening fees.',
            'I will add them to the imaginary invoice I keep inside your terror.',
          ]
        : [
            'No more appeals. No more squeaking.',
            'Back to life with you before I start charging interest in organs.',
          ];
    this.questPopup.showDialogue(
      'The Goblin Angel',
      pages,
      {
        onClose: () => {
          cutscene.canAdvance = true;
          this.advanceDeathCutscene();
        },
      },
      { nextLabel: 'Listen', closeLabel: 'Pay the debt' },
      { portraitId: 'goblin-hostile' },
    );
  }

  private clearAllLifeSources(): void {
    this.skillTree.clearExtraLifeCharges();
    this.setFlag('equipment.phoenixCharges', 0);
    this.setFlag('fortitude.phoenix', { charges: 0 });
    this.setFlag('fortitude.phoenixTriggered', undefined);
    this.setFlag('ui.livesRevealed', true);
    this.lastVisibleLifeCharges = 0;
  }

  private wasKilledByInsultedAngel(reason?: string | null): boolean {
    if (this.getFlag<boolean>('boss.insultedAngel')) {
      return true;
    }
    if (this.getFlag<string>('internal.killedByBossKind') === 'angel') {
      return true;
    }
    return (
      reason === 'boss' &&
      this.snakeGame.getBosses(this.currentRoomId).some((boss) => boss.kind === 'angel')
    );
  }

  private composeAngelExecutionDialogue(): string[] {
    const score = this.score;
    const length = this.snakeGame.getSnakeLength();
    return [
      ...this.pickDialogueBranch(ANGEL_EXECUTION_DIALOGUE),
      `Score ${score}. A number small enough to fit in a beggar's palm.`,
      `Length ${length}. So much body, so little consequence.`,
    ];
  }

  private composeGoblinWardReviveDialogue(): string[] {
    const reason = this.deathCutscene?.reason ?? 'unknown';
    const reasonLines = GOBLIN_WARD_REVIVE_DIALOGUE[reason] ?? [
      'Something killed you. Very sad. Very billable.',
      'The ward fired first, so your regular lives stay in their little pouch.',
    ];
    return [
      'Hold still. Your soul is slippery and badly labeled.',
      ...reasonLines,
      'The goblins have honored the contract. Try not to make that our mistake.',
    ];
  }

  private composeDeathDialogue(mode: DeathCutsceneMode, runSummary: readonly string[]): string[] {
    const opening = this.pickDialogueBranch(DEATH_DIALOGUE_BRANCHES);
    const reasonLines = this.getDeathReasonDialogue(this.deathCutscene?.reason);
    if (mode === 'revive') {
      return [...opening, ...reasonLines, ...this.pickDialogueBranch(REVIVE_DIALOGUE_BRANCHES)];
    }
    return [
      ...opening,
      ...reasonLines,
      ...this.pickDialogueBranch(FINAL_DIALOGUE_BRANCHES),
      ...runSummary,
    ];
  }

  private getDeathReasonDialogue(reason?: string | null): string[] {
    if (!reason) {
      return [];
    }
    return [...(DEATH_REASON_DIALOGUE[reason] ?? [])];
  }

  private pickDialogueBranch(branches: readonly (readonly string[])[]): string[] {
    const index = Math.floor(this.random() * branches.length);
    return [...(branches[index] ?? branches[0])];
  }

  private composeRunSummary(): string[] {
    const length = this.snakeGame.getSnakeLength();
    const rooms = Math.max(
      this.getGeneratedRoomsOnCurrentLevel().length,
      Number(this.getFlag<number>('roomsVisited') ?? 1),
    );
    const quests = this.completedQuests;
    const treasure = Number(this.getFlag<number>('treasurePicked') ?? 0);
    const powerups = Number(this.getFlag<number>('powerupsPicked') ?? 0);
    const streak = Number(this.getFlag<number>('appleStreakMax') ?? 0);
    const summary = [`Score ${this.score}. Length ${length}. Rooms crossed ${rooms}.`];

    if (quests.length > 0) {
      summary.push(
        `Vows fulfilled: ${quests.slice(0, 3).join(', ')}${quests.length > 3 ? ', and more' : ''}.`,
      );
    }
    if (treasure > 0 || powerups > 0) {
      summary.push(`Relics claimed ${treasure}; brief miracles taken ${powerups}.`);
    }
    if (streak > 1) {
      summary.push(`Longest hunger-chain: ${streak}.`);
    }
    const synergy = this.snakeGame.getModernSynergyState();
    if (synergy.unlockedIds.length > 0 || synergy.bestTier > 0) {
      summary.push(
        `${synergy.activeTitle}: ${synergy.unlockedIds.length} synergies, identity tier ${synergy.bestTier}.`,
      );
    }
    const reel = this.snakeGame.getHighlightReelState();
    if (reel.clips.length > 0) {
      summary.push(
        `Highlight reel: ${reel.channel.followers} followers, ${reel.clips.length} clips kept.`,
      );
    }
    const expedition = this.snakeGame.getExpeditionBoardState();
    if (expedition.completedChapters > 0) {
      summary.push(`Expedition chapters cleared: ${expedition.completedChapters}.`);
    }
    if (summary.length === 1) {
      summary.push('No great deed is wasted merely because it was small.');
    }

    return summary;
  }

  private ensureAngelTexture(): void {
    if (this.textures.exists(ANGEL_TEXTURE_KEY)) {
      return;
    }

    const texture = this.textures.createCanvas(ANGEL_TEXTURE_KEY, 48, 48);
    if (!texture) return;
    const context = texture.getContext();
    context.imageSmoothingEnabled = false;

    const px = (x: number, y: number, w: number, h: number, color: string): void => {
      context.fillStyle = color;
      context.fillRect(x, y, w, h);
    };
    const mirror = (points: readonly [number, number, number, number][], color: string): void => {
      for (const [x, y, w, h] of points) {
        px(x, y, w, h, color);
        px(48 - x - w, y, w, h, color);
      }
    };

    context.clearRect(0, 0, 48, 48);
    px(17, 2, 14, 3, '#f8d76a');
    px(14, 5, 20, 2, '#fff2a8');
    mirror(
      [
        [9, 9, 9, 4],
        [6, 13, 13, 5],
        [3, 18, 16, 7],
        [0, 25, 17, 8],
        [5, 33, 12, 5],
      ],
      '#eef8ff',
    );
    mirror(
      [
        [12, 13, 7, 4],
        [9, 19, 9, 5],
        [5, 27, 11, 4],
      ],
      '#cfe4ff',
    );
    px(18, 10, 12, 10, '#f4d0a3');
    px(16, 18, 16, 4, '#d8a97f');
    px(14, 22, 20, 18, '#fff7dc');
    px(17, 24, 14, 13, '#eadfac');
    px(20, 13, 2, 2, '#1c1920');
    px(26, 13, 2, 2, '#1c1920');
    px(22, 17, 4, 1, '#6f4f52');
    px(20, 40, 3, 6, '#e7dca8');
    px(25, 40, 3, 6, '#e7dca8');
    mirror(
      [
        [12, 24, 3, 12],
        [9, 29, 3, 8],
      ],
      '#fffaf0',
    );
    texture.refresh();
  }

  private ensureGoblinAngelTexture(): void {
    if (this.textures.exists(GOBLIN_ANGEL_TEXTURE_KEY)) {
      return;
    }

    const texture = this.textures.createCanvas(GOBLIN_ANGEL_TEXTURE_KEY, 48, 48);
    if (!texture) return;
    const context = texture.getContext();
    context.imageSmoothingEnabled = false;

    const px = (x: number, y: number, w: number, h: number, color: string): void => {
      context.fillStyle = color;
      context.fillRect(x, y, w, h);
    };
    const mirror = (points: readonly [number, number, number, number][], color: string): void => {
      for (const [x, y, w, h] of points) {
        px(x, y, w, h, color);
        px(48 - x - w, y, w, h, color);
      }
    };

    context.clearRect(0, 0, 48, 48);
    px(15, 3, 18, 3, '#b6d94a');
    px(11, 6, 26, 2, '#6f8f22');
    mirror(
      [
        [7, 10, 10, 5],
        [4, 16, 13, 6],
        [1, 23, 15, 8],
        [5, 33, 10, 6],
      ],
      '#9fb35c',
    );
    mirror(
      [
        [10, 15, 7, 4],
        [7, 23, 8, 5],
      ],
      '#5d6f2d',
    );
    px(17, 10, 14, 10, '#7db24a');
    px(15, 18, 18, 4, '#405719');
    px(14, 22, 20, 18, '#5b6f28');
    px(18, 24, 12, 13, '#28350f');
    px(20, 13, 3, 2, '#0b1005');
    px(26, 13, 3, 2, '#0b1005');
    px(22, 17, 6, 1, '#d8f08a');
    px(19, 20, 3, 3, '#d8f08a');
    px(27, 20, 3, 3, '#d8f08a');
    px(19, 40, 4, 6, '#28350f');
    px(25, 40, 4, 6, '#28350f');
    mirror(
      [
        [11, 25, 3, 11],
        [8, 31, 3, 7],
      ],
      '#6f8f22',
    );
    texture.refresh();
  }

  private ensureHeavenSnakeTexture(): void {
    if (this.textures.exists(HEAVEN_SNAKE_TEXTURE_KEY)) {
      return;
    }
    const texture = this.textures.createCanvas(HEAVEN_SNAKE_TEXTURE_KEY, 16, 16);
    if (!texture) return;
    const context = texture.getContext();
    context.imageSmoothingEnabled = false;
    const p = (x: number, y: number, w: number, h: number, color: string): void => {
      context.fillStyle = color;
      context.fillRect(x, y, w, h);
    };
    context.clearRect(0, 0, 16, 16);
    const body = '#ffe066';
    const light = '#fff4a8';
    const dark = '#c9a824';
    const eye = '#fff';
    for (let i = 0; i < 6; i++) {
      p(5 + i, 5 + (i % 2), 2, 2, body);
      p(5 + i, 6 + (i % 2) * 0, 1, 1, light);
    }
    p(10, 5, 2, 2, eye);
    p(10, 6, 1, 1, '#1a1a2e');
    for (let i = 0; i < 4; i++) {
      p(6 + i, 4, 1, 1, dark);
      p(6 + i, 8, 1, 1, dark);
    }
    p(11, 5, 2, 1, light);
    texture.refresh();
  }

  private ensureHellSnakeTexture(): void {
    if (this.textures.exists(HELL_SNAKE_TEXTURE_KEY)) {
      return;
    }
    const texture = this.textures.createCanvas(HELL_SNAKE_TEXTURE_KEY, 16, 16);
    if (!texture) return;
    const context = texture.getContext();
    context.imageSmoothingEnabled = false;
    const p = (x: number, y: number, w: number, h: number, color: string): void => {
      context.fillStyle = color;
      context.fillRect(x, y, w, h);
    };
    context.clearRect(0, 0, 16, 16);
    const body = '#cc2222';
    const light = '#ff5555';
    const dark = '#661111';
    const eye = '#ffcc00';
    for (let i = 0; i < 6; i++) {
      p(5 + i, 5 + (i % 2), 2, 2, body);
      p(5 + i, 6, 1, 1, light);
    }
    p(10, 5, 2, 2, eye);
    p(10, 6, 1, 1, '#1a0000');
    for (let i = 0; i < 4; i++) {
      p(6 + i, 4, 1, 1, dark);
      p(6 + i, 8, 1, 1, dark);
    }
    p(11, 5, 2, 1, light);
    texture.refresh();
  }

  private startAfterlifeCutscene(): void {
    const cutscene = this.deathCutscene;
    if (!cutscene) return;

    const destination = cutscene.afterlifeDestination;
    if (!destination) return;
    // Slot the ending between the angel and the ledger: dismiss the
    // previous dialogue before the fade begins, so the Light/Dark never
    // rises on top of the angel's lines.
    this.questPopup.hide();
    cutscene.afterlifeDialogueShown = false;
    // The ending is on its way; nothing may advance past it until the
    // fade completes and the Light/Dark dialogue actually is shown.
    cutscene.canAdvance = false;
    cutscene.phase = 'afterlife';

    this.juice.stopHeavenMusic();
    if (destination === 'hell') {
      this.juice.startHellMusic();
    }

    const container = cutscene.container;
    const width = this.grid.cols * this.grid.cell;
    const height = this.grid.rows * this.grid.cell;

    // Kill a previous fade before replacing it: a re-presented ending
    // (for instance, the server already moved to the ledger) must not
    // leave two fade tweens racing, one of which pops the dialogue late.
    for (const child of [...container.list]) this.tweens.killTweensOf(child);
    this.tweens.killTweensOf(container);
    for (const child of [...container.list]) child.destroy();

    let snakeKey: string;
    let snakeTint: number;
    let backgroundColor: number;

    if (destination === 'heaven') {
      snakeKey = HEAVEN_SNAKE_TEXTURE_KEY;
      snakeTint = 0xffe066;
      backgroundColor = 0xfff8e0;
    } else {
      snakeKey = HELL_SNAKE_TEXTURE_KEY;
      snakeTint = 0xff3333;
      backgroundColor = 0x2a0a0a;
    }

    this.ensureHeavenSnakeTexture();
    this.ensureHellSnakeTexture();

    const bg = this.add
      .rectangle(0, 0, width, height, backgroundColor, 0)
      .setOrigin(0, 0)
      .setDepth(78);
    container.add(bg);

    const snake = this.add
      .image(width / 2, height / 2, snakeKey)
      .setOrigin(0.5)
      .setDepth(80)
      .setScale(4)
      .setAlpha(0);
    container.add(snake);

    const glow = this.add
      .ellipse(width / 2, height / 2, width * 0.6, height * 0.7, snakeTint, 0.12)
      .setDepth(79)
      .setAlpha(0)
      .setBlendMode(Phaser.BlendModes.ADD);
    container.add(glow);

    container.setAlpha(0);
    // Restore the container itself: the children fade in on their own,
    // but a container left at alpha 0 hides the whole Light/Dark scene.
    this.tweens.add({ targets: container, alpha: 1, duration: 1100, ease: 'Cubic.easeIn' });
    const fadeOverlay = this.add
      .rectangle(0, 0, width, height, backgroundColor, 1)
      .setOrigin(0, 0)
      .setDepth(95)
      .setAlpha(0);
    container.add(fadeOverlay);

    const shake = { x: 0, y: 0 };
    this.cameras.main.shake(320, 0.025);
    this.tweens.add({ targets: shake, x: 4, y: 4, duration: 100, yoyo: true, repeat: 2 });

    this.tweens.add({
      targets: bg,
      alpha: 0.95,
      duration: 1100,
      ease: 'Cubic.easeIn',
    });
    this.tweens.add({
      targets: glow,
      alpha: 0.28,
      duration: 1200,
      ease: 'Cubic.easeOut',
    });

    this.tweens.add({
      targets: snake,
      alpha: 1,
      scale: 5,
      y: height / 2 - 20,
      duration: 1100,
      ease: 'Cubic.easeOut',
      delay: 280,
    });

    this.tweens.add({
      targets: fadeOverlay,
      alpha: 0,
      duration: 1400,
      ease: 'Cubic.easeInOut',
      delay: 550,
      onComplete: () => {
        // Only the cutscene that started this afterlife, still in the
        // afterlife phase, may present the Light/Dark ending. A tween
        // outliving its phase (or teardown) must never surface the
        // ending after the ledger, the resume choice, or a loaded save.
        if (this.deathCutscene !== cutscene || cutscene.phase !== 'afterlife') return;
        const dialog =
          destination === 'heaven'
            ? this.pickDialogueBranch(HEAVEN_DIALOGUE_BRANCHES)
            : this.pickDialogueBranch(HELL_DIALOGUE_BRANCHES);
        cutscene.afterlifeDialogueShown = true;
        cutscene.canAdvance = true;
        this.questPopup.setDepth(90);
        this.questPopup.showDialogue(
          destination === 'heaven' ? 'The Light' : 'The Dark',
          [...dialog],
          {
            onAccept: () => {
              cutscene.canAdvance = true;
              this.advanceDeathCutscene();
            },
          },
          { nextLabel: 'Listen', closeLabel: 'Accept fate' },
          { portraitId: destination === 'heaven' ? 'sage-3' : 'sage-2' },
        );
      },
    });
  }

  setDir(x: number, y: number) {
    this.emitInputActionDebug('move', this.inputModeManager.getMode(), `${x},${y}`);
    const command = {
      type: 'setDirection',
      playerId: this.snakeGame.getLocalPlayerId(),
      direction: { x, y },
    } satisfies ClientCommand;
    if (this.sceneClient) {
      this.syncRemoteMovementHold();
      void this.sceneClient.send(command).catch((error: unknown) => {
        this.showQuestHintPopup(error instanceof Error ? error.message : String(error), '#ff6b6b');
      });
    } else this.gameConnection.send(command);
  }

  private isDebugTwoSnakeRequested(): boolean {
    const search = globalThis.location?.search ?? '';
    return new URLSearchParams(search).get('debugTwoSnakes') === '1';
  }

  setManualResumeDir(x: number, y: number) {
    this.emitInputActionDebug('move.manual_resume', this.inputModeManager.getMode(), `${x},${y}`);
    const head = this.snakeGame.getSnakeBody()[0];
    if (
      this.getFlag<boolean>('traversal.manualResumePending') ||
      (head && inChurch(this.snakeGame.getCurrentRoom(), head, this.grid))
    ) {
      this.gameConnection.send({
        type: 'forceDirection',
        playerId: this.snakeGame.getLocalPlayerId(),
        direction: { x, y },
      });
    } else {
      this.setDir(x, y);
    }
  }

  togglePauseMenu(force?: boolean): void {
    if (this.discoveries.blocking) return;
    const requestedPause = typeof force === 'boolean' ? force : !this.paused;
    if (requestedPause && this.highlightMode === 'countdown') {
      this.cancelGoProCountdown();
    } else if (requestedPause && this.highlightMode === 'recording') {
      this.finishGoProRecording();
      return;
    }
    if (
      shouldBlockPauseToggle({
        offeredQuest: Boolean(this.offeredQuest),
        modalVisible: this.isModalPopupVisible(),
        pauseOverlayVisible: this.skillTree.isOverlayVisible(),
        paused: this.paused,
        force,
      })
    ) {
      return;
    }
    const nextState = requestedPause;
    if (nextState === this.paused) {
      if (!nextState && this.skillTree.isOverlayVisible()) {
        this.skillTree.hideOverlay();
      }
      return;
    }

    const previousPauseState = this.paused;
    this.paused = nextState;
    getDebugBus()?.setRunPhase(this.paused ? 'paused' : 'playing');
    this.gameConnection.send({
      type: this.sceneClient ? 'playerInteraction' : this.paused ? 'pause' : 'resume',
      mode: this.paused ? 'paused' : 'playing',
      playerId: this.snakeGame.getLocalPlayerId(),
    });
    getDebugBus()?.emit({
      type: this.paused ? 'game.paused' : 'game.resumed',
      category: 'game',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.snakeGame.getCurrentRoom().id,
      data: {
        pauseSource: 'pause-menu',
        activeScene: this.scene.key,
        activeRoom: this.snakeGame.getCurrentRoom().id,
        previousPauseState,
        causedByPopupOrMenu: true,
        modalState: this.getDebugModalState(),
      },
    });
    this.skillTree.toggleOverlay(this.paused ? true : false);
    if (this.paused) {
      this.emitPopupDebug('popup.opened', 'pause-menu', {
        popupType: 'pause-menu',
        title: 'Pause',
        openingReason: 'pause-toggle',
      });
      this.juice.skillTreeOpened();
    } else {
      this.emitPopupDebug('popup.closed', 'pause-menu', {
        popupType: 'pause-menu',
        closingReason: 'resume-toggle',
      });
      this.juice.skillTreeClosed();
    }
    this.isDirty = true;
  }

  private triggerAutosave(): void {
    if (this.paused || this.titleVisible || this.deathCutscene) {
      return;
    }
    this.lastAutosaveAt = Date.now();
    this.persistSessionProgress();
  }

  /** Autosave on room changes and quest completions, throttled by autosavePolicy. */
  private triggerEventAutosave(): void {
    if (this.paused || this.titleVisible || this.deathCutscene) {
      return;
    }
    if (!shouldEventAutosave(this.time.now, this.lastEventAutosaveAt)) {
      return;
    }
    this.lastEventAutosaveAt = this.time.now;
    this.lastAutosaveAt = Date.now();
    this.persistSessionProgress();
  }

  private persistSessionProgress(): void {
    if (this.sceneClient) {
      if (this.gameConnection instanceof LocalGameConnection)
        void this.submitRemote({ type: 'saveGame', playerId: this.snakeGame.getLocalPlayerId() });
      return;
    }
    // Autosaves live inside the active session; no session yet, no save.
    const sessionId = this.currentSessionId;
    if (!sessionId) {
      return;
    }
    this.prepareCharacterSave();
    const data = this.snakeGame.getSaveData();
    const saveSize = this.measureDebugPayloadSize(data);
    const startedAt = performance.now();
    getDebugBus()?.emit({
      type: 'save.started',
      category: 'save',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.snakeGame.getCurrentRoom().id,
      data: {
        saveSlot: sessionId,
        saveType: 'autosave',
        version: data.version,
        saveSizeBytes: saveSize.bytes,
        saveSizeChars: saveSize.chars,
        saveSizeBreakdown: saveSize.breakdown,
      },
    });
    saveManagerV2
      .appendSave(sessionId, data, 'autosave')
      .then(() => {
        this.persistentAutosaveFailureKey = null;
        getDebugBus()?.emit({
          type: 'save.completed',
          category: 'save',
          verbosity: 'normal',
          scene: this.scene.key,
          roomId: this.snakeGame.getCurrentRoom().id,
          data: {
            saveSlot: sessionId,
            saveType: 'autosave',
            durationMs: performance.now() - startedAt,
            version: data.version,
            saveSizeBytes: saveSize.bytes,
            saveSizeChars: saveSize.chars,
            saveSizeBreakdown: saveSize.breakdown,
            success: true,
          },
        });
      })
      .catch((error: unknown) => {
        this.showSaveFailureWarning(sessionId, 'autosave', error);
        getDebugBus()?.emit({
          type: 'save.failed',
          category: 'save',
          verbosity: 'normal',
          scene: this.scene.key,
          roomId: this.snakeGame.getCurrentRoom().id,
          data: {
            saveSlot: sessionId,
            saveType: 'autosave',
            durationMs: performance.now() - startedAt,
            version: data.version,
            success: false,
            error: serializeErrorLike(error),
          },
        });
      });
  }

  private showSaveFailureWarning(
    slotId: string,
    saveType: 'autosave' | 'manual',
    error: unknown,
  ): void {
    const serialized = serializeErrorLike(error);
    const key = `${saveType}:${serialized.name ?? 'Error'}`;
    if (this.persistentAutosaveFailureKey === key) {
      this.emitNotificationLifecycle('notification.replaced', {
        notificationId: 'save-failure-warning',
        kind: 'save-failure',
        title: 'Save failed',
        message: 'Recent progress may not be saved.',
        source: 'save',
        saveSlot: slotId,
        saveType,
        error: serialized,
        dedupeKey: key,
        queueDepth: this.pendingNotificationGroups.size,
        visibleNotificationCount: this.visibleNotificationCount,
      });
      return;
    }
    this.persistentAutosaveFailureKey = key;
    const previousTransactionId = this.currentNotificationTransactionId;
    this.currentNotificationTransactionId = null;
    this.showQuestHintPopup(
      'SAVE FAILED\nRecent progress may not be saved.\nOpen Save/Load to retry, export, or manage saves.',
      '#ff6b6b',
    );
    this.currentNotificationTransactionId = previousTransactionId;
  }

  private handleShutdown(): void {
    this.longshotScope?.destroy();
    this.longshotScope = null;
    this.longshotScopeKey = '';
    this.aircraftGraphics?.destroy();
    this.aircraftGraphics = null;
    this.groundVehicleGraphics?.destroy();
    this.groundVehicleGraphics = null;
    this.surveyViewportTool = null;
    this.surveyScale = 1;
    this.surveyRooms = [];
    this.surveyFocus = null;
    this.surveyLayer = null;
    this.surveyAnimating = false;
    this.thermalVignette?.destroy();
    this.thermalVignette = null;
    this.thermalVignetteLevel = 0;
    this.nextThermalWarningAtMs = 0;
    this.positionalAudio?.destroy();
    this.positionalAudio = undefined;
    this.closeBank();
    this.closeChurchPanel();
    this.closeComputerTerminal?.();
    this.phone?.destroy();
    this.phone = null;
    this.partyOverlay?.destroy();
    this.partyOverlay = null;
    this.serverConnectionMenu?.destroy();
    this.serverConnectionMenu = null;
    this.sceneReady = false;
    this.discoveries.reset();
    this.game.events.off(Phaser.Core.Events.BLUR, this.clearManualHold);
    this.game.events.off(Phaser.Core.Events.HIDDEN, this.clearManualHold);
    this.game.events.off(Phaser.Core.Events.PRE_RENDER, this.resetRenderCount);
    this.events.off(Phaser.Scenes.Events.RENDER, this.countRenderCall);
    // Auto-escape from fishing/baseball
    this.autoEscapeFromFishing();
    this.autoEscapeFromBaseball();
    setDebugSnapshotProvider(null);

    this.unsubscribeSnapshot?.();
    this.unsubscribeSnapshot = null;
    this.unsubscribeMovement?.();
    this.unsubscribeMovement = null;
    this.unsubscribeEvents?.();
    this.unsubscribeEvents = null;
    this.inputModeUnsubscribe?.();
    this.inputModeUnsubscribe = null;
    this.gameConnection?.disconnect();
    this.stopLocalAuthority?.();
    this.dlss5PortraitService.clear();
    this.updateDlss5Reconstruction(false);
    if (this.creditsScrollTween) {
      this.creditsScrollTween.destroy();
    }
    this.creditsTextLines.forEach((t) => {
      t.destroy();
    });
    this.creditsTextLines = [];
    this.creditsContainer?.destroy();
    this.creditsContainer = null;
    this.creditsScrollContainer?.destroy();
    this.creditsScrollContainer = null;
    this.creditsDismissZone?.destroy();
    this.creditsDismissZone = null;

    this.seedLabel?.destroy();
    this.seedLabel = null;
    this.seedInputText?.destroy();
    this.seedInputText = null;

    this.mobileControls?.destroy();
    this.mobileControls = null;
    this.runtimeTouchUnsubscribe?.();
    this.runtimeTouchUnsubscribe = null;
    this.minimapRenderer?.destroy();
    this.farmOverlay?.destroy();
    this.farmOverlay = null;
    this.farmingMenu = null;
    this.minimapRenderer = null;
    this.levelUpDirectionUnlockTimer?.remove(false);
    this.levelUpDirectionUnlockTimer = null;
    this.booth?.destroy();
    this.booth = undefined;
    this.projectFilm();
    this.arcadeSnakeRenderer?.destroy();
    this.arcadeSnakeRenderer = null;
    this.autosaveTimer?.remove();
    this.autosaveTimer = null;
    this.debugSnapshotTimer?.remove();
    this.debugSnapshotTimer = null;
    this.juice.stopCherryBlossomAmbient();
    this._hasCherryBlossomAmbient = false;
    this.juice.stopJadePeakAmbient();
    this._hasJadePeakAmbient = false;
    this.juice.stopUnicornGlitter();
    this._hasUnicornGlitter = false;
    this.atmosphereAudioManager?.destroy();
  }

  getAchievementManager(): AchievementManager {
    return this.sceneClient ? this.hostedAchievementManager : this.achievementManager;
  }

  recordAchievementEvent(event: AchievementEvent): void {
    if (this.sceneClient) return;
    this.handleAchievementUnlocks(
      this.achievementManager.recordEvent(event, this.createAchievementSnapshot()),
    );
  }

  private evaluateAchievements(): void {
    for (const event of drainAchievementEvents(this.snakeGame)) this.recordAchievementEvent(event);
    const achievementNowMs = Number(this.getFlag<number>('timeMs') ?? 0);
    const achievementDeltaMs = Math.max(0, achievementNowMs - this.achievementLastEvaluationMs);
    this.achievementLastEvaluationMs = achievementNowMs;
    const temperatureHazard = this.getFlag<'hot' | 'cold'>('player.temperatureHazard');
    this.achievementHotSurvivalMs = Math.max(
      this.achievementHotSurvivalMs,
      Number(this.getFlag<number>('achievement.hotSurvivalMs') ?? 0),
    );
    this.achievementColdSurvivalMs = Math.max(
      this.achievementColdSurvivalMs,
      Number(this.getFlag<number>('achievement.coldSurvivalMs') ?? 0),
    );
    if (temperatureHazard === 'hot') this.achievementHotSurvivalMs += achievementDeltaMs;
    if (temperatureHazard === 'cold') this.achievementColdSurvivalMs += achievementDeltaMs;
    this.setFlag('achievement.hotSurvivalMs', this.achievementHotSurvivalMs);
    this.setFlag('achievement.coldSurvivalMs', this.achievementColdSurvivalMs);
    const room = this.snakeGame.getCurrentRoom();
    if (room.id !== this.lastAchievementRoomId) {
      this.lastAchievementRoomId = room.id;
      if (room.layer?.templateId === 'thievesGuild') {
        this.recordAchievementEvent({
          type: 'guild:enteredHideout',
          townId: room.layer.townId ?? 'unknown-town',
        });
      }
    }
    const town = this.snakeGame.getCurrentTown();
    if (town && town.id !== this.lastAchievementTownId) {
      this.lastAchievementTownId = town.id;
      this.recordAchievementEvent({ type: 'town:entered', townId: town.id, name: town.name });
      if (
        Boolean(this.getFlag<boolean>('equipment.gunEnabled')) &&
        this.snakeCosmetics.cowboyHatEquipped
      ) {
        this.recordAchievementEvent({ type: 'town:enteredBigIron', townId: town.id });
      }
    } else if (!town) {
      this.lastAchievementTownId = null;
    }

    const head = this.snakeGame.getSnakeBody()[0];
    if (head) {
      const tileKey = `${room.id}:${head.x},${head.y}`;
      this.achievementCowbellTilesWalked = Math.max(
        this.achievementCowbellTilesWalked,
        Number(this.getFlag<number>('achievement.cowbellTilesWalked') ?? 0),
      );
      if (
        this.snakeCosmetics.cowbellEquipped &&
        this.lastAchievementCowbellTile &&
        tileKey !== this.lastAchievementCowbellTile
      ) {
        this.achievementCowbellTilesWalked += 1;
        this.setFlag('achievement.cowbellTilesWalked', this.achievementCowbellTilesWalked);
      }
      this.lastAchievementCowbellTile = tileKey;
    } else {
      this.lastAchievementCowbellTile = '';
    }
    if (head && this.snakeGame.isSnakeHeadOnWaterTile()) {
      const tileKey = `${room.id}:${head.x},${head.y}`;
      if (tileKey !== this.lastAchievementWaterTile) {
        this.lastAchievementWaterTile = tileKey;
        this.recordAchievementEvent({
          type: 'water:swamTile',
          roomId: room.id,
          biomeId: room.biomeId,
        });
      }
    } else {
      this.lastAchievementWaterTile = '';
    }

    const guild = town ? this.snakeGame.getCurrentTownGuildInitiationStatus() : null;
    if (town && guild?.state === 'complete')
      this.recordAchievementEvent({ type: 'guild:initiationCompleted', townId: town.id });

    const relationshipStates =
      this.getFlag<Record<string, RelationshipState>>('relationships.states') ?? {};
    for (const relationship of this.snakeGame.getDatingCandidateViews()) {
      const previousStage = this.achievementRelationshipStages.get(relationship.id);
      if (relationship.stage !== previousStage) {
        this.achievementRelationshipStages.set(relationship.id, relationship.stage);
        if (
          relationship.stage === 'dating' ||
          relationship.stage === 'lover' ||
          relationship.stage === 'married'
        ) {
          this.recordAchievementEvent({
            type: 'relationship:dated',
            relationshipId: relationship.id,
          });
        }
        if (relationship.stage === 'married')
          this.recordAchievementEvent({
            type: 'relationship:married',
            relationshipId: relationship.id,
          });
      }
      const childCount = relationshipStates[relationship.id]?.children.length ?? 0;
      if (childCount > (this.achievementChildren.get(relationship.id) ?? 0)) {
        this.recordAchievementEvent({
          type: 'relationship:child',
          relationshipId: relationship.id,
          childKind: relationship.species,
        });
      }
      this.achievementChildren.set(relationship.id, childCount);
    }

    const achievementEnemies = this.sceneClient
      ? (this.currentSnapshot?.viewport.rooms[room.id]?.enemies ?? [])
      : this.snakeGame.getEnemies(room.id);
    for (const enemy of achievementEnemies) {
      if (
        (enemy.encounterKind === 'rival-snake' || enemy.encounterKind === 'roaming-snake') &&
        enemy.body?.length
      ) {
        this.recordAchievementEvent({
          type: 'rivalSnake:lengthReached',
          enemyId: enemy.id,
          length: enemy.body.length,
        });
      }
    }

    this.handleAchievementUnlocks(
      this.achievementManager.evaluateSnapshot(this.createAchievementSnapshot()),
    );
    this.submitPendingAchievementChecks();
    this.evaluateAchievementApGoal();
  }

  private createAchievementSnapshot(): AchievementSnapshot {
    const rooms = this.snakeGame.getGeneratedRooms();
    const discoveredBiomeIds = [
      ...new Set(rooms.map((roomId) => this.snakeGame.getRoom(roomId)?.biomeId).filter(Boolean)),
    ];
    const inventory = this.snakeGame.getInventory();
    return {
      score: this.snakeGame.getScore(),
      length: this.snakeGame.getSnakeLength(),
      roomsVisited: rooms.length,
      waterTilesSwum: this.achievementManager.getWaterTilesSwum(),
      discoveredBiomeIds,
      discoverableBiomeIds: DISCOVERABLE_BIOME_IDS,
      wantedLevel: this.snakeGame.getCurrentTown()?.wantedLevel ?? 0,
      questsCompleted: this.completedQuests.length,
      treasuresCollected: Number(this.getFlag<number>('treasurePicked') ?? 0),
      equippedSlots: inventory.getAllEquipped().map(([slot]) => slot),
      cardIdsOwned: Object.entries(this.getFlag<Record<string, number>>('cards.collection') ?? {})
        .filter(([, count]) => Number(count) > 0)
        .map(([id]) => id),
      fishTypeIdsCaught: [...catchJournal.getUniqueTypeIds()],
      artifactsOwned: this.snakeGame.getRunArtifacts().map((artifact) => artifact.id),
      skillTreeCompletedBranchIds: this.skillTree.getCompletedBranchIds(),
      skillTreeBranchCount: this.skillTree.getBranchCount(),
      hotSurvivalMs: this.achievementHotSurvivalMs,
      coldSurvivalMs: this.achievementColdSurvivalMs,
      heatResistance: Math.max(
        Number(this.getFlag<number>('equipment.heatResistance') ?? 0),
        Number(this.getFlag<number>(HELL_ESCAPE_HEAT_RESISTANCE_FLAG) ?? 0),
      ),
      coldResistance: Number(this.getFlag<number>('equipment.coldResistance') ?? 0),
      cowbellTilesWalked: this.achievementCowbellTilesWalked,
      wardDamageTypesHeld: Object.values(this.snakeGame.getWardContracts()).filter(
        (count) => Number(count) > 0,
      ).length,
      trainZonesTraveled: this.achievementTrainZonesTraveled,
      highlightFollowers: this.snakeGame.getHighlightReelState().channel.followers,
      maxSpecialStat: Math.max(
        ...this.snakeGame.getSpecialStatsView().stats.map((stat) => stat.committedValue),
      ),
    };
  }

  private handleAchievementUnlocks(unlocks: readonly AchievementUnlockResult[]): void {
    if (this.sceneClient) return;
    for (const unlock of unlocks) this.addScoreDirect(unlock.scoreReward);
    this.presentAchievementUnlocks(unlocks);
  }

  private presentAchievementUnlocks(unlocks: readonly AchievementUnlockResult[]): void {
    for (const unlock of unlocks) {
      this.skillTree?.getOverlay().showAchievementUnlock(unlock);
      this.emitNotificationShown({
        kind: 'achievement',
        title: 'ACHIEVEMENT GET',
        message: `${unlock.name}\n${unlock.description}`,
        source: 'achievement.unlocked',
        durationMs: 3500,
        screenPosition: 'overlay-achievement-tree',
        color: '#fff3a8',
        notificationId: `achievement_${unlock.id}_${unlock.completedAtMs}`,
        metadata: {
          achievementId: unlock.id,
          name: unlock.name,
          description: unlock.description,
          scoreReward: unlock.scoreReward,
          completedAtMs: unlock.completedAtMs,
          archipelago: unlock.archipelago,
        },
      });
      getDebugBus()?.emit({
        type: 'achievement.unlocked',
        category: 'progression',
        verbosity: 'normal',
        scene: this.scene.key,
        roomId: this.snakeGame.getCurrentRoom().id,
        data: {
          achievementId: unlock.id,
          name: unlock.name,
          description: unlock.description,
          scoreReward: unlock.scoreReward,
          completedAtMs: unlock.completedAtMs,
          archipelago: unlock.archipelago,
        },
      });
      this.juice?.perkPurchased();
    }
    if (unlocks.length) this.skillTree?.getOverlay().refreshAchievements();
  }

  private submitPendingAchievementChecks(): void {
    if (!this.archipelagoModeActive) return;
    const enabled = this.achievementEnabledApKeys.size ? this.achievementEnabledApKeys : undefined;
    for (const id of this.achievementManager.getPendingApAchievementIds(enabled)) {
      const location = AP_LOCATION_BY_KEY[achievementLocationKey(id)];
      if (!location) continue;
      this.handleArchipelagoCheck(location.id, location.name);
      this.achievementManager.markApSubmitted(id);
      const current = this.ensureArchipelagoRunSave();
      current.rewardedAchievementIds = [...new Set([...current.rewardedAchievementIds, id])];
      this.saveArchipelagoRunState();
    }
  }

  private evaluateAchievementApGoal(): void {
    if (!this.archipelagoModeActive || this.ensureArchipelagoRunSave().completedGoal) return;
    const enabledDefinitions = getApAchievementDefinitions(ACHIEVEMENT_DEFINITIONS).filter(
      (definition) =>
        !this.achievementEnabledApKeys.size ||
        this.achievementEnabledApKeys.has(achievementLocationKey(definition.id)),
    );
    const completed = enabledDefinitions.filter((definition) =>
      this.achievementManager.isCompleted(definition.id),
    ).length;
    if (
      completed >= achievementGoalTarget(enabledDefinitions.length, this.achievementGoalPercentage)
    ) {
      const goalLocation = AP_LOCATION_BY_KEY.achievement_goal;
      if (goalLocation) this.handleArchipelagoCheck(goalLocation.id, goalLocation.name);
      this.handleArchipelagoGoalComplete();
    }
  }

  addScore(
    amount: number,
    category: import('../game/scoreNormalization.js').ScoreCategory = 'apple',
  ) {
    const applied = this.skillTree ? this.skillTree.modifyScoreGain(amount) : amount;
    this.addScoreDirect(applied, category);
  }

  addScoreDirect(
    amount: number,
    category?: import('../game/scoreNormalization.js').ScoreCategory,
  ): void {
    this.snakeGame.addScore(amount, category);
    this.isDirty = true;
    // Floating score popup at head
    const head = this.snakeGame.getSnakeBody()[0];
    if (head && amount !== 0) {
      const world = this.tileToWorld(head);
      const color = amount > 0 ? '#fff3a8' : '#ff6b6b';
      const text = this.add
        .text(world.x, world.y - 10, `${amount > 0 ? '+' : ''}${amount}`, {
          fontFamily: 'monospace',
          fontSize: '14px',
          color,
        })
        .setDepth(26)
        .setOrigin(0.5, 1)
        .setAlpha(0.95);
      this.tweens.add({
        targets: text,
        y: world.y - 38,
        alpha: 0,
        scale: 1.1,
        duration: 520,
        ease: 'Cubic.easeOut',
        onComplete: () => text.destroy(),
      });
      this.juice.scoreDelta(world.x, world.y, amount);
    }
  }

  applyCheatCode(rawCode: string): { ok: boolean; message: string; color: string } {
    if (this.sceneClient)
      return {
        ok: false,
        message: 'Cheats require server administrator authorization.',
        color: '#ff6b6b',
      };
    const code = rawCode.trim().toLowerCase().replace(/\s+/g, ' ');
    if (!code) {
      return { ok: false, message: 'Enter a cheat string.', color: '#ff6b6b' };
    }
    // Gate: only codes registered in the cheat registry are recognized.
    const cheatDef = findCheatByCode(code);
    if (!cheatDef) {
      return { ok: false, message: `Unknown cheat: ${rawCode.trim()}`, color: '#ff6b6b' };
    }
    if (this.archipelagoModeActive || this.archipelagoRunSave) {
      return {
        ok: false,
        message: 'Cheats are disabled for established Archipelago saves.',
        color: '#ff6b6b',
      };
    }
    if (code === 'special10' || code === 'special' || code === 'stats10') {
      this.snakeGame.setAllSpecialStatsToMax();
      this.applyEquipmentEffects();
      this.isDirty = true;
      this.skillTree.getOverlay().refresh();
      return {
        ok: true,
        message: 'Cheat active: SPECIAL stats set to 10. Yahoo!',
        color: '#5dd6a2',
      };
    }
    if (code === 'investingincrypto') {
      this.setFlag('cheat.appleScoreMultiplier', 100);
      this.isDirty = true;
      return { ok: true, message: 'Cheat active: apple score x100.', color: '#5dd6a2' };
    }
    if (code === 'ebaycollector') {
      const collection: CardCollection = {};
      for (const card of CARD_DEFINITIONS) {
        collection[card.id] = 3;
      }
      this.setCardCollection(collection);
      this.skillTree.getOverlay().refresh();
      return { ok: true, message: 'Cheat active: all cards acquired.', color: '#5dd6a2' };
    }
    if (code === 'maneuvers' || code === 'allmaneuvers') {
      const result = this.snakeGame.unlockAllManeuversForCheat();
      this.isDirty = true;
      this.skillTree.getOverlay().refresh();
      return {
        ok: true,
        message:
          result.learnedCount > 0
            ? `Cheat active: ${result.learnedCount} maneuvers learned.`
            : 'Cheat active: all maneuvers already learned.',
        color: '#5dd6a2',
      };
    }
    if (code === 'cardshark' || code === 'playcards') {
      this.setFlag('cheat.cardTablesUnlocked', true);
      this.isDirty = true;
      return {
        ok: true,
        message: 'Cheat active: card tables unlocked in interactions.',
        color: '#5dd6a2',
      };
    }
    if (code === 'homearcade' || code === 'installarcade') {
      this.arcadeSnakeSaveData.hasHomeCabinet = true;
      this.ensureHomeArcadeCabinet();
      this.persistSessionProgress();
      this.isDirty = true;
      return {
        ok: true,
        message: 'Cheat active: home arcade cabinet installed.',
        color: '#5dd6a2',
      };
    }
    if (code === '90fps240hz') {
      const nextVisible = !this.performanceHudVisible;
      this.setPerformanceHudVisible(nextVisible);
      return {
        ok: true,
        message: nextVisible ? 'Performance counter enabled.' : 'Performance counter disabled.',
        color: nextVisible ? '#5dd6a2' : '#9ad1ff',
      };
    }
    if (code === 'imawiddlebabywhoneedshelp') {
      this.skillTree.addExtraLifeCharge(100);
      this.setFlag('ui.livesRevealed', true);
      this.isDirty = true;
      return { ok: true, message: 'Cheat active: +100 lives.', color: '#5dd6a2' };
    }
    if (code === 'immortal' || code === 'mammamia' || code === 'starman' || code === 'mario') {
      const nextImmortal = !this.getFlag<boolean>('cheat.immortal');
      this.setFlag('cheat.immortal', nextImmortal ? true : undefined);
      this.applyEquipmentEffects();
      if (nextImmortal) {
        this.clearTemperatureState();
        this.setFlag('player.temperatureHazard', undefined);
        this.setFlag('ui.healthRevealed', true);
      }
      this.isDirty = true;
      return {
        ok: true,
        message: nextImmortal
          ? 'Cheat active: immortal mode. Yahoo!'
          : 'Cheat inactive: immortal mode off.',
        color: nextImmortal ? '#5dd6a2' : '#9ad1ff',
      };
    }
    if (code === 'molemandig' || code === 'archaeology') {
      this.openMolemanArchaeologyCheat();
      return { ok: true, message: 'Cheat active: Moleman Archaeology opened.', color: '#d8b4ff' };
    }
    if (code === 'navigator' || code === 'compassmaster') {
      // Navigator: grant every biome locator in the game.
      let addedCount = 0;
      for (const biome of getAllBiomeDefinitions()) {
        const locatorId = getLocatorItemId(biome.id);
        this.snakeGame.addItem(locatorId, 1);
        addedCount++;
      }
      this.isDirty = true;
      return {
        ok: true,
        message: `Cheat active: Navigator unlocked. All ${addedCount} biome locators acquired!`,
        color: '#5dd6a2',
      };
    }
    if (code === 'gopro' || code === 'snakecam') {
      this.snakeGame.addItem('weapon-gopro', 1, 'silent');
      this.snakeGame.getInventory().equip('weapon-gopro');
      this.applyEquipmentEffects();
      this.skillTree.getOverlay().refresh();
      this.isDirty = true;
      return {
        ok: true,
        message: 'Cheat active: GoPro equipped in the weapon slot.',
        color: '#5dd6a2',
      };
    }
    if (code === 'binoculars' || code === 'eagleeye') {
      this.snakeGame.addItem('weapon-binoculars', 1, 'silent');
      this.snakeGame.getInventory().equip('weapon-binoculars');
      this.applyEquipmentEffects();
      this.skillTree.getOverlay().refresh();
      this.isDirty = true;
      return {
        ok: true,
        message: 'Cheat active: Binoculars equipped in the weapon slot.',
        color: '#5dd6a2',
      };
    }
    if (code === 'bombs' || code === 'boomstick') {
      this.snakeGame.addItem('weapon-bomb-slingshot', 1, 'silent');
      this.snakeGame.addItem('bomb', 12);
      this.snakeGame.getInventory().equip('weapon-bomb-slingshot');
      this.applyEquipmentEffects();
      this.skillTree.getOverlay().refresh();
      this.isDirty = true;
      return {
        ok: true,
        message: 'Cheat active: Bomb Slingshot equipped with 12 bombs.',
        color: '#5dd6a2',
      };
    }
    if (code === 'teleporterquest' || code === 'greenpurchase') {
      const started = this.snakeGame.startGreenPurchaseCheat();
      if (started) {
        this.isDirty = true;
        return { ok: true, message: 'Cheat active: Green Purchase quest added.', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Green Purchase is already active or unavailable.',
        color: '#ff6b6b',
      };
    }
    if (code === 'findmybaby' || code === 'babyquest') {
      const started = this.snakeGame.startFindMyBabyCheat();
      if (started) {
        this.isDirty = true;
        return { ok: true, message: 'Cheat active: Find My Baby quest added.', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Find My Baby is already active or unavailable.',
        color: '#ff6b6b',
      };
    }
    if (code === 'freakyou' || code === 'timequest') {
      const started = this.snakeGame.startFreakYouCheat();
      if (started) {
        this.isDirty = true;
        return { ok: true, message: 'Cheat active: Freak You quest added.', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Freak You is already active or unavailable.',
        color: '#ff6b6b',
      };
    }
    if (code === 'freakdennis') {
      if (this.snakeGame && this.snakeGame.bosses && this.currentRoomId) {
        this.snakeGame.bosses.spawnBoss(this.currentRoomId, 'freak-dennis');
        return { ok: true, message: 'Spawned Freak Dennis!', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Cannot spawn boss - game not in valid state',
        color: '#ff6b6b',
      };
    }
    if (code === 'freakerdennis') {
      if (this.snakeGame && this.snakeGame.bosses && this.currentRoomId) {
        this.snakeGame.bosses.spawnBoss(this.currentRoomId, 'freaker-dennis');
        return { ok: true, message: 'Spawned Freaker Dennis!', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Cannot spawn boss - game not in valid state',
        color: '#ff6b6b',
      };
    }
    if (code === 'jasonstatham') {
      if (this.snakeGame && this.snakeGame.bosses && this.currentRoomId) {
        this.snakeGame.bosses.spawnJasonStatham(this.currentRoomId);
        return { ok: true, message: 'Spawned Jason Statham!', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Cannot spawn boss - game not in valid state',
        color: '#ff6b6b',
      };
    }
    if (code === 'freakturkey' || code === 'turkey') {
      if (this.snakeGame && this.snakeGame.bosses && this.currentRoomId) {
        this.snakeGame.bosses.spawnFreakTurkey(this.currentRoomId);
        return { ok: true, message: 'Spawned Freak Turkey!', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Cannot spawn boss - game not in valid state',
        color: '#ff6b6b',
      };
    }
    // === STRUCTURE SPAWNING CHEATS ===
    if (code === 'village') {
      if (this.snakeGame?.spawnVillage()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a village!', color: '#5dd6a2' };
      }
      return { ok: false, message: 'Could not place village - room too small.', color: '#ff6b6b' };
    }
    if (code === 'goblin') {
      if (this.snakeGame?.spawnGoblinCamp()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a goblin camp!', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Could not place goblin camp - room too small.',
        color: '#ff6b6b',
      };
    }
    if (code === 'quest') {
      if (this.snakeGame?.spawnQuestHouse()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a quest house!', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Could not place quest house - room too small.',
        color: '#ff6b6b',
      };
    }
    if (code === 'mcdonalds' || code === 'snakemcdonalds') {
      if (this.snakeGame?.spawnSnakeMcDonalds()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a Snake McDonalds!', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Could not place Snake McDonalds - room too small.',
        color: '#ff6b6b',
      };
    }
    if (code === 'canies' || code === 'snakecanies') {
      if (this.snakeGame?.spawnSnakeCanes()) {
        this.isDirty = true;
        return { ok: true, message: "Spawned a Snake Cane's!", color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: "Could not place Snake Cane's - room too small.",
        color: '#ff6b6b',
      };
    }
    if (code === 'shrine') {
      if (this.snakeGame?.spawnShrine()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a shrine!', color: '#5dd6a2' };
      }
      return { ok: false, message: 'Could not place shrine - room too small.', color: '#ff6b6b' };
    }
    if (code === 'ramen' || code === 'ramenstand') {
      if (this.snakeGame?.spawnRamenStand()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a ramen stand!', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Could not place ramen stand - room too small.',
        color: '#ff6b6b',
      };
    }
    if (code === 'koi' || code === 'koipond') {
      if (this.snakeGame?.spawnKoiPond()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a koi pond!', color: '#5dd6a2' };
      }
      return { ok: false, message: 'Could not place koi pond - room too small.', color: '#ff6b6b' };
    }
    if (code === 'tengu') {
      if (this.snakeGame?.spawnTenguCamp()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a tengu camp!', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Could not place tengu camp - room too small.',
        color: '#ff6b6b',
      };
    }
    if (code === 'monument') {
      if (this.snakeGame?.spawnRoadsideMonument()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a roadside monument!', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Could not place roadside monument - room too small.',
        color: '#ff6b6b',
      };
    }
    if (code === 'diner' || code === 'allnitediner') {
      if (this.snakeGame?.spawnAllNiteDiner()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned an all-nite diner!', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Could not place all-nite diner - room too small.',
        color: '#ff6b6b',
      };
    }
    if (code === 'fireworks' || code === 'fireworkstand') {
      if (this.snakeGame?.spawnFireworkStand()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a firework stand!', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Could not place firework stand - room too small.',
        color: '#ff6b6b',
      };
    }
    if (code === 'jackalope') {
      if (this.snakeGame?.spawnJackalopeLodge()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a jackalope lodge!', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Could not place jackalope lodge - room too small.',
        color: '#ff6b6b',
      };
    }
    if (code === 'moleman') {
      if (this.snakeGame?.spawnMolemanDigSite()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a moleman dig site!', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Could not place moleman dig site - room too small.',
        color: '#ff6b6b',
      };
    }
    if (code === 'garage') {
      if (this.snakeGame?.spawnGarage()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a garage!', color: '#5dd6a2' };
      }
      return {
        ok: false,
        message: 'Could not place garage - room too small.',
        color: '#ff6b6b',
      };
    }
    if (code === 'helicopter' || code === 'spawnhelicopter') {
      const car = this.snakeGame?.spawnCarNearSnake(true);
      if (car) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a helicopter nearby!', color: '#5dd6a2' };
      }
      return { ok: false, message: 'Find clear surface terrain.', color: '#ff6b6b' };
    }
    if (code === 'car' || code === 'spawncar') {
      const car = this.snakeGame?.spawnCarNearSnake();
      if (car) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a car nearby!', color: '#5dd6a2' };
      }
      return { ok: false, message: 'Could not place a car nearby.', color: '#ff6b6b' };
    }
    if (code === 'motelpool') {
      if (this.snakeGame?.spawnMotelPool()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a motel pool!', color: '#5dd6a2' };
      }
      return { ok: false, message: 'Could not place motel pool.', color: '#ff6b6b' };
    }
    if (code === 'gridiron') {
      if (this.snakeGame?.spawnGridironYard()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a gridiron yard!', color: '#5dd6a2' };
      }
      return { ok: false, message: 'Could not place gridiron yard.', color: '#ff6b6b' };
    }
    if (code === 'billboard') {
      if (this.snakeGame?.spawnBillboardOracle()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a billboard oracle!', color: '#5dd6a2' };
      }
      return { ok: false, message: 'Could not place billboard oracle.', color: '#ff6b6b' };
    }
    if (code === 'roadcrew') {
      if (this.snakeGame?.spawnRoadCrew()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned a road crew!', color: '#5dd6a2' };
      }
      return { ok: false, message: 'Could not place road crew.', color: '#ff6b6b' };
    }
    if (code === 'allstructures' || code === 'spawnall') {
      if (this.snakeGame?.spawnAllStructures()) {
        this.isDirty = true;
        return { ok: true, message: 'Spawned all possible structures!', color: '#5dd6a2' };
      }
      return { ok: false, message: 'Could not spawn any structures.', color: '#ff6b6b' };
    }
    if (code === 'construction' || code === 'buildmode') {
      if (this.snakeGame.getStructurePlacement()) {
        this.snakeGame.cancelStructurePlacement();
        this.isDirty = true;
        return {
          ok: true,
          message: 'Cheat inactive: construction placement canceled.',
          color: '#9ad1ff',
        };
      }
      this.snakeGame.claimRoom();
      const started = this.snakeGame.beginStructurePlacement('small-house');
      this.isDirty = true;
      return started
        ? {
            ok: true,
            message: 'Cheat active: construction mode. Small House preview ready.',
            color: '#5dd6a2',
          }
        : {
            ok: false,
            message: 'Could not enter construction mode.',
            color: '#ff6b6b',
          };
    }
    if (code === 'clearroom' || code === 'clear' || code === 'clearr') {
      this.snakeGame?.clearRoom();
      this.isDirty = true;
      return { ok: true, message: 'Room cleared of all structures and walls!', color: '#5dd6a2' };
    }
    if (code === "ryan's closet" || code === 'ryans closet') {
      // Ryan's Closet: give the player everything useful.
      // Excludes: Minecraft items (out of scope), beer/wine (movement debuffs)
      const excludedIds = new Set([
        // Movement debuffs
        'beer',
        'wine',
        // Minecraft items (out of scope for this game)
        'cobblestone',
        'torch_item',
        'raw_beef',
        'cooked_beef',
        'bread',
        'stick',
        'planks_item',
        'iron_ingot',
        'coal',
        'diamond',
        'wooden_pickaxe',
        'stone_pickaxe',
        'iron_pickaxe',
        'diamond_pickaxe',
        'wooden_sword',
        'stone_sword',
        'iron_sword',
        'rotten_flesh',
      ]);
      let addedCount = 0;
      for (const item of ITEMS) {
        if (!excludedIds.has(item.id)) {
          this.snakeGame.addItem(item.id, 1, 'silent');
          addedCount++;
        }
      }
      this.isDirty = true;
      // Auto-equip key equipment items.
      const marketRevolver = getItem('weapon-market-revolver');
      if (marketRevolver) {
        this.snakeGame.getInventory().equip(marketRevolver);
      }
      const leadFlippers = getItem('boots-lead-flippers');
      if (leadFlippers) {
        this.snakeGame.getInventory().equip(leadFlippers);
      }
      const phoenixCharm = getItem('amulet-phoenix');
      if (phoenixCharm) {
        this.snakeGame.getInventory().equip(phoenixCharm);
      }
      this.applyEquipmentEffects();
      return {
        ok: true,
        message: `Ryan's closet opened. All ${addedCount} items acquired!`,
        color: '#5dd6a2',
      };
    }
    if (code === "lindsey's closet" || code === 'lindsleys closet') {
      // Lindsey's Closet: give the player every cosmetic in the game.
      const allThemeIds: SnakeThemeId[] = [
        'classic',
        'sunset',
        'midnight',
        'bone',
        'unicorn',
        'market-moss',
        'charcoal-silk',
        'pearlwake',
        'goblin-hide',
        'retro-grid',
        'infernal',
      ];
      const allHatIds: VillageShopHatId[] = [
        'cowboy',
        'market-cap',
        'ember-cowl',
        'pearl-crown',
        'unicorn-horn',
        'demon-horns',
      ];

      const currentThemes = new Set(this.snakeCosmetics.unlockedThemes);
      const currentHats = new Set(this.snakeCosmetics.unlockedHats);

      let newThemes = 0;
      for (const themeId of allThemeIds) {
        if (!currentThemes.has(themeId)) {
          this.snakeCosmetics.unlockedThemes = [...this.snakeCosmetics.unlockedThemes, themeId];
          newThemes++;
        }
      }

      let newHats = 0;
      for (const hatId of allHatIds) {
        if (!currentHats.has(hatId)) {
          this.snakeCosmetics.unlockedHats = [...this.snakeCosmetics.unlockedHats, hatId];
          newHats++;
        }
      }

      // Unlock the cowbell and enable it.
      if (!this.snakeCosmetics.cowbellUnlocked) {
        this.snakeCosmetics.cowbellUnlocked = true;
        this.snakeCosmetics.cowbellEquipped = true;
      }

      // Unlock the loud walking noise.
      if (!this.snakeCosmetics.loudWalkingNoiseUnlocked) {
        this.snakeCosmetics.loudWalkingNoiseUnlocked = true;
        this.snakeCosmetics.loudWalkingNoiseEnabled = true;
      }

      this.isDirty = true;
      return {
        ok: true,
        message: `Lindsey's closet opened. Unlocked ${newThemes} themes, ${newHats} hats, and the cowbell!`,
        color: '#5dd6a2',
      };
    }
    // Should never reach here due to the registry gate at the top of this function.
    return { ok: false, message: `Unknown cheat: ${rawCode.trim()}`, color: '#ff6b6b' };
  }

  growSnake(extraSegments: number): void {
    if (extraSegments > 0) {
      this.snakeGame.growSnake(extraSegments);
      this.isDirty = true;
    }
  }

  setFlag(key: string, value: unknown): void {
    if (this.presentationFeedback && isGameplayFeedbackKey(key)) {
      if (value === undefined) this.presentationFeedback.delete(key);
      return;
    }
    if (this.sceneClient) {
      if (key.startsWith('ui.') || value === undefined) {
        this.presentationFlags.set(key, value);
        this.presentationFlagInputs.set(key, JSON.stringify(this.snakeGame?.getFlag(key)));
        return;
      }
      throw new Error('Gameplay flags belong to the authority: ' + key);
    }
    if (this.snakeGame) {
      this.snakeGame.setFlag(key, value);
    } else {
      if (value === undefined) {
        delete this.pendingFlags[key];
      } else {
        this.pendingFlags[key] = value;
      }
    }
  }

  getFlag<T = unknown>(key: string): T | undefined {
    if (this.presentationFeedback && isGameplayFeedbackKey(key))
      return this.presentationFeedback.get(key) as T | undefined;
    if (this.sceneClient && this.presentationFlags.has(key)) {
      const value = this.presentationFlags.get(key);
      return value as T | undefined;
    }
    if (this.snakeGame) {
      const value = this.snakeGame.getFlag<T>(key);
      if (value !== undefined) {
        return value;
      }
    }
    return this.pendingFlags[key] as T | undefined;
  }

  private readonly discoveries = new DiscoveryDisplay();
  private setDiscoveryPause(paused: boolean): void {
    this.paused = paused;
    if (this.sceneClient) this.syncRemoteMovementHold();
    else
      void this.gameConnection.send({
        type: paused ? 'pause' : 'resume',
        playerId: this.snakeGame.getLocalPlayerId(),
      });
  }
  private readonly manualHold = new ManualHold();
  // Phaser starts with hasFocus=false even when the tab already accepts keyboard input.
  private readonly clearManualHold = () => this.manualHold.release();
  private readonly stepBudget = new StepBudget();
  private pendingSteps = 0;
  private takeManualTurn(direction: Vector2Like): void {
    if (this.pendingSteps >= 2 || !this.stepBudget.take(performance.now())) return;
    if (this.sceneClient) {
      this.syncRemoteMovementHold();
      this.pendingSteps++;
      void this.submitRemote({
        type: 'manualStep',
        playerId: this.snakeGame.getLocalPlayerId(),
        direction,
      }).finally(() => {
        this.pendingSteps--;
      });
      return;
    }
    if (this.isManualHouseMovementActive()) {
      this.setManualResumeDir(direction.x, direction.y);
      // Minecraft mode holds manual movement for the whole mode. The one-shot
      // resume token has to survive until the mode ends, or the action clock
      // takes the snake back over after the very first step.
      if (!this.minecraftMode) this.consumeManualResumePause();
    } else {
      this.setDir(direction.x, direction.y);
    }
    if (!this.paused) this.runActionStep();
  }

  hasFollowers(): boolean {
    return this.snakeGame?.hasFollowers() ?? false;
  }

  hasRatFamiliar(): boolean {
    return this.snakeGame?.hasRatFamiliar() ?? false;
  }

  commandFollowers(): { ok: boolean; message: string; color: string } {
    const result = this.snakeGame?.commandFollowers() ?? {
      ok: false,
      message: 'No mercenary to command.',
      color: '#ff6b6b',
    };
    this.showQuestHintPopup(result.message ?? 'Unavailable.', result.color);
    return result;
  }

  recallFollowers(): { ok: boolean; message: string; color: string } {
    const result = this.snakeGame?.recallFollowers() ?? {
      ok: false,
      message: 'No mercenary to recall.',
      color: '#ff6b6b',
    };
    this.showQuestHintPopup(result.message ?? 'Unavailable.', result.color);
    return result;
  }

  random(): number {
    if (!this.snakeGame) {
      return Math.random();
    }
    const seed = `${this.snakeGame.worldSeed}:presentation`;
    if (this.cosmeticRngSeed !== seed || !this.cosmeticRng) {
      this.cosmeticRngSeed = seed;
      this.cosmeticRng = createRng(seed);
    }
    return this.cosmeticRng();
  }

  setTeleport(flag: boolean): void {
    this.snakeGame.enableTeleport(flag);
  }

  setTickDelay(delay: number): void {
    this.setActionStepIntervalMs(delay);
  }

  setActionStepIntervalMs(intervalMs: number): void {
    this.actionStepIntervalMs = Math.max(20, intervalMs);
    this.simulationScheduler.setClockInterval('action', this.actionStepIntervalMs);
    this.simulationScheduler.setClockInterval('manual-world', this.actionStepIntervalMs);
  }

  getActionStepIntervalMs(): number {
    return this.actionStepIntervalMs;
  }

  getActionClockDiagnostics(): ClockDiagnostics {
    const actionClock = this.simulationScheduler
      .getDiagnostics()
      .clocks.find((clock) => clock.id === 'action');
    return (
      actionClock ?? {
        id: 'action',
        intervalMs: this.actionStepIntervalMs,
        accumulatorMs: 0,
        droppedStepsLastUpdate: 0,
        stepsLastUpdate: 0,
      }
    );
  }

  private updateSwimmingTerrainDrag(): void {
    const swimming =
      !this.paused &&
      this.snakeGame.isSnakeHeadOnWaterTile() &&
      Boolean(
        this.getFlag<boolean>('equipment.swimmingEnabled') ||
        this.getFlag<boolean>('cheat.immortal'),
      );
    this.skillTree.applyActionStepIntervalScalar(
      swimming ? SnakeScene.SWIMMING_TERRAIN_DRAG_SCALAR : 1,
      SnakeScene.SWIMMING_TERRAIN_DRAG_SOURCE,
    );
  }

  private applyRaccoonActionStepInterval(): void {
    if (!this.skillTree || !this.snakeGame) {
      return;
    }
    const speedMultiplier = this.snakeGame.getRaccoonSpeedMultiplier();
    const scalar = this.snakeGame.isRaccoonMode() ? 1 / Math.max(0.1, speedMultiplier) : 1;
    this.skillTree.applyActionStepIntervalScalar(scalar, 'character:raccoon');
    this.applyRaccoonColorMuteFilter(this.snakeGame.isRaccoonMode() && !this.titleVisible);
  }

  private applyRaccoonColorMuteFilter(enabled: boolean): void {
    const postFx = this.cameras.main.postFX;
    if (!enabled) {
      if (this.raccoonColorMuteFx) {
        (
          postFx as Phaser.GameObjects.Components.FX & {
            remove(fx: Phaser.FX.ColorMatrix): Phaser.GameObjects.Components.FX;
          }
        ).remove(this.raccoonColorMuteFx);
        this.raccoonColorMuteFx = null;
      }
      return;
    }
    if (this.raccoonColorMuteFx) {
      return;
    }
    this.raccoonColorMuteFx = postFx.addColorMatrix().grayscale(1);
  }

  setBossStepIntervalMs(intervalMs: number): void {
    this.bossStepIntervalMs = Math.max(20, intervalMs);
    this.simulationScheduler.setClockInterval('boss', this.bossStepIntervalMs);
  }

  getBossStepIntervalMs(): number {
    return this.bossStepIntervalMs;
  }

  setActorStepIntervalMs(intervalMs: number): void {
    this.actorStepIntervalMs = Math.max(20, intervalMs);
    this.simulationScheduler.setClockInterval('actor', this.actorStepIntervalMs);
  }

  getActorStepIntervalMs(): number {
    return this.actorStepIntervalMs;
  }

  setBulletStepIntervalMs(intervalMs: number): void {
    this.bulletStepIntervalMs = Math.max(20, intervalMs);
    this.simulationScheduler.setClockInterval('bullet', this.bulletStepIntervalMs);
  }

  getBulletStepIntervalMs(): number {
    return this.bulletStepIntervalMs;
  }

  setHazardStepIntervalMs(intervalMs: number): void {
    this.hazardStepIntervalMs = Math.max(20, intervalMs);
    this.simulationScheduler.setClockInterval('hazard', this.hazardStepIntervalMs);
  }

  getHazardStepIntervalMs(): number {
    return this.hazardStepIntervalMs;
  }

  get teleport(): boolean {
    return this.snakeGame.getTeleport();
  }

  get flags(): Record<string, unknown> {
    return this.flagsProxy;
  }

  set flags(value: Record<string, unknown>) {
    for (const [key, val] of Object.entries(value)) {
      this.setFlag(key, val);
    }
  }

  get score(): number {
    return this.snakeGame?.getScore() ?? 0;
  }

  get snake(): readonly Vector2Like[] {
    return this.gameConnection?.getMovementPresentation?.()?.body ?? this.snakeGame.getSnakeBody();
  }

  get currentRoomId(): string {
    if (this.drivingCar) return this.drivingCar.roomId;
    if (this.sceneClient)
      return (
        this.gameConnection?.getMovementPresentation?.()?.roomId ??
        this.sceneClient.getCurrentRoom().id
      );
    return (
      this.snakeGame?.getPlayer(this.snakeGame.getLocalPlayerId())?.snake.currentRoomId ??
      defaultGameConfig.world.originRoomId
    );
  }

  getGeneratedRoomsOnCurrentLevel(): string[] {
    return this.snakeGame.getGeneratedRooms();
  }

  get activeQuests(): Quest[] {
    return this.snakeGame.getActiveQuests();
  }

  get completedQuests(): string[] {
    return this.snakeGame.getCompletedQuestIds();
  }

  setChoicePopupVisible(visible: boolean): void {
    this.choicePopupVisible = visible;
  }

  registerChoicePopup(popup: ChoicePopup): void {
    this.choicePopups.add(popup);
    popup.setControllerMode(this.inputModeManager.getMode() === 'controller');
  }

  private getActiveChoicePopup(): ChoicePopup | null {
    return [...this.choicePopups].reverse().find((popup) => popup.isVisible()) ?? null;
  }

  prepareCharacterSave(): void {
    if (this.sceneClient) return;
    this.setFlag('skills.ranks', this.skillTree.exportRanks());
    this.setFlag('skills.ownership', this.skillTree.exportOwnership());
    this.setFlag('skills.extraLifeCharges', this.skillTree.getStats().extraLives);
    this.minecraftFeature?.saveToScene(this);
  }

  restoreCharacterSaveState(): void {
    this.minecraftMode = false;
    this.minecraftFeature?.restoreFromScene(this);
    this.syncMobileControls();
    this.skillTree.reset(this.paused);
    this.chosenReligionId = this.getFlag<string>('religion.id') ?? null;
    this.religionMods = this.getFlag<CharacterCreationMods>('religion.mods') ?? {};
    this.chosenBackgroundId = this.getFlag<string>('background.id') ?? null;
    this.backgroundMods = this.getFlag<CharacterCreationMods>('background.mods') ?? {};
    this.chosenClassId = this.getFlag<string>('class.id') ?? null;
    this.classMods = this.getFlag<CharacterCreationMods>('class.mods') ?? {};
    const ranks = this.getFlag<Record<string, number>>('skills.ranks');
    if (ranks) {
      const ownership = this.getFlag<Record<string, OwnedSkillState>>('skills.ownership');
      this.skillTree.restoreRanks(ranks, ownership);
    }
    const savedLifeCharges = this.getFlag<number>('skills.extraLifeCharges');
    if (savedLifeCharges !== undefined) {
      this.skillTree.setExtraLifeCharges(savedLifeCharges);
    } else if (this.chosenReligionId === 'christianity') {
      // Legacy saves predate explicit life-charge persistence.
      this.skillTree.setExtraLifeCharges(this.skillTree.getStats().extraLives + 1);
    }
    this.applyEquipmentEffects();
    const savedAchievements = this.getFlag<AchievementState>('save.loadedAchievements');
    if (savedAchievements && !this.archipelagoModeActive && !this.archipelagoRunSave) {
      this.achievementManager.restoreState(savedAchievements);
    }
    this.setFlag('save.loadedAchievements', undefined);
    this.achievementHotSurvivalMs = Number(this.getFlag<number>('achievement.hotSurvivalMs') ?? 0);
    this.achievementColdSurvivalMs = Number(
      this.getFlag<number>('achievement.coldSurvivalMs') ?? 0,
    );
    this.achievementTrainZonesTraveled = Number(
      this.getFlag<number>('achievement.trainZonesTraveled') ?? 0,
    );
    this.achievementLastEvaluationMs = Number(this.getFlag<number>('timeMs') ?? 0);
    this.updateHouseAmbience();
    this.currentApple = this.snakeGame.getApple(this.snakeGame.getCurrentRoom().id);
    this.ensureHomeArcadeCabinet();
    this.isDirty = true;
  }

  getArcadeSnakeSaveData(): ArcadeSnakeSaveData {
    return normalizeArcadeSnakeSaveData(this.arcadeSnakeSaveData);
  }

  setArcadeSnakeSaveData(value: unknown): void {
    this.arcadeSnakeSaveData = normalizeArcadeSnakeSaveData(value);
    this.ensureHomeArcadeCabinet();
  }

  setActiveVehicleSaveData(value: unknown): void {
    this.drivingCar = this.snakeGame.getFlag<DrivingCarState>('vehicle.active') ?? null;
    this.resetCarControls();
    if (value && this.drivingCar)
      this.currentApple = this.snakeGame.getApple(this.drivingCar.roomId);
  }

  getAchievementSaveState(): AchievementState | undefined {
    if (this.archipelagoModeActive || this.archipelagoRunSave) return undefined;
    return this.achievementManager.getState();
  }

  async saveGameToSession(
    _religionChoice?: unknown,
    _classChoice?: unknown,
    _backgroundChoice?: unknown,
  ): Promise<boolean> {
    if (this.sceneClient) return this.saveRemoteCheckpoint();
    void _religionChoice;
    void _classChoice;
    void _backgroundChoice;
    // Auto-escape from fishing/baseball before saving
    this.autoEscapeFromFishing();
    this.autoEscapeFromBaseball();
    this.prepareCharacterSave();

    const data = this.snakeGame.getSaveData();
    const saveSize = this.measureDebugPayloadSize(data);
    // Manual saves append to the current session; mint one if, somehow, none exists yet.
    const sessionId =
      this.currentSessionId ?? (this.currentSessionId = saveManagerV2.createSessionId());
    const startedAt = performance.now();
    getDebugBus()?.emit({
      type: 'save.started',
      category: 'save',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.snakeGame.getCurrentRoom().id,
      data: {
        saveSlot: sessionId,
        saveType: 'manual',
        version: data.version,
        saveSizeBytes: saveSize.bytes,
        saveSizeChars: saveSize.chars,
        saveSizeBreakdown: saveSize.breakdown,
      },
    });
    const saved = await saveManagerV2
      .appendSave(sessionId, data, 'manual')
      .then(() => {
        this.persistentAutosaveFailureKey = null;
        getDebugBus()?.emit({
          type: 'save.completed',
          category: 'save',
          verbosity: 'normal',
          scene: this.scene.key,
          roomId: this.snakeGame.getCurrentRoom().id,
          data: {
            saveSlot: sessionId,
            saveType: 'manual',
            durationMs: performance.now() - startedAt,
            version: data.version,
            saveSizeBytes: saveSize.bytes,
            saveSizeChars: saveSize.chars,
            saveSizeBreakdown: saveSize.breakdown,
            success: true,
          },
        });
        this.showQuestHintPopup('Game saved.', '#5dd6a2');
        return true;
      })
      .catch((err: unknown) => {
        console.error('[SnakeScene] Failed to save game:', err);
        this.showSaveFailureWarning(sessionId, 'manual', err);
        getDebugBus()?.emit({
          type: 'save.failed',
          category: 'save',
          verbosity: 'normal',
          scene: this.scene.key,
          roomId: this.snakeGame.getCurrentRoom().id,
          data: {
            saveSlot: sessionId,
            saveType: 'manual',
            durationMs: performance.now() - startedAt,
            version: data.version,
            success: false,
            error: serializeErrorLike(err),
          },
        });
        return false;
      });
    this.currentSnapshot = this.gameSession.getSnapshot();
    return saved;
  }

  async saveRemoteCheckpoint(): Promise<boolean> {
    const result = await this.submitRemote({
      type: 'saveGame',
      playerId: this.snakeGame.getLocalPlayerId(),
    });
    if (result.ok) this.showQuestHintPopup('World checkpoint saved.', '#5dd6a2');
    return result.ok;
  }

  hasSessionSave(): boolean {
    return this.gameSession.hasSaveSync();
  }

  async loadGameFromSession(
    getReligionChoice?: () => import('../game/saveManager.js').ChoiceWithMods | undefined,
    getClassChoice?: () => import('../game/saveManager.js').ChoiceWithMods | undefined,
    getBackgroundChoice?: () => import('../game/saveManager.js').ChoiceWithMods | undefined,
  ): Promise<boolean> {
    const startedAt = performance.now();
    // Bounty #33: local runs read back through the pipeline that wrote them —
    // SaveManagerV2 session records — so the pause menu's "load checkpoint"
    // and the save button can never disagree. Multiplayer keeps the command
    // path against the authoritative session.
    const remote = this.sceneClient !== null;
    const saveSlot = remote ? 'session' : (this.currentSessionId ?? 'latest');
    getDebugBus()?.emit({
      type: 'load.started',
      category: 'save',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.snakeGame.getCurrentRoom().id,
      data: { saveSlot, saveType: 'manual' },
    });
    let loaded: boolean;
    if (remote) {
      const result = await this.gameConnection.send({
        type: 'loadGame',
        playerId: this.snakeGame.getLocalPlayerId(),
        religionChoice: getReligionChoice?.(),
        classChoice: getClassChoice?.(),
        backgroundChoice: getBackgroundChoice?.(),
      });
      loaded = Boolean(result.loaded);
      if (loaded) {
        this.currentSnapshot = this.gameSession.getSnapshot();
      }
    } else {
      const savedRun = await saveManagerV2.loadLatestSaveForRun(this.currentSessionId);
      loaded = savedRun
        ? this.applyLoadedGame(
            savedRun.sessionId,
            savedRun.data,
            getReligionChoice,
            getClassChoice,
            getBackgroundChoice,
          )
        : false;
    }
    getDebugBus()?.emit({
      type: loaded ? 'load.completed' : 'load.failed',
      category: 'save',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.snakeGame.getCurrentRoom().id,
      data: {
        saveSlot,
        saveType: 'manual',
        durationMs: performance.now() - startedAt,
        success: loaded,
      },
    });
    return loaded;
  }

  clearSessionSave(): void {
    this.gameConnection.send({
      type: 'clearSave',
      playerId: this.snakeGame.getLocalPlayerId(),
    });
  }

  private showTitleScreen(mode: TitleMenuMode = 'main', message = ''): void {
    this.paused = true;
    this.titleVisible = true;
    this.syncMobileControls();
    getDebugBus()?.setRunPhase('title');
    this.skillTree.hideOverlay();
    this.questPopup.hide();
    this.villageShopPopup?.hide();
    this.emitPopupDebug('popup.opened', 'title-screen', {
      popupType: 'title',
      title: mode,
      openingReason: message || 'showTitleScreen',
    });
    this.applyRaccoonColorMuteFilter(false);

    if (this.titleCreditsMode) {
      this.hideCreditsScreen();
    }

    if (mode === 'credits') {
      this.showCreditsScreen();
      return;
    }

    if (!this.titleContainer) {
      this.buildTitleScreen();
    }

    this.titleContainer?.setVisible(true).setAlpha(1);
    this.showTitleMode(mode);
    this.titleMessageText?.setText(message);
    this.setFlag('ui.suppressHud', true);
    this.saveUI.updateVisibility();
    this.pauseUI.updateVisibility();
    this.juice.startTitleMusic();
  }

  private hideTitleScreen(): void {
    if (this.titleCreditsMode) {
      this.hideCreditsScreen();
    }

    this.titleVisible = false;
    this.syncMobileControls();
    getDebugBus()?.setRunPhase(this.paused ? 'paused' : 'playing');
    this.titleContainer?.setVisible(false);
    this.titleGitHubButton?.setVisible(false);
    this.titleMessageText?.setText('');
    this.setFlag('ui.suppressHud', false);
    this.saveUI.updateVisibility();
    this.pauseUI.updateVisibility();
    this.juice.stopTitleMusic();
  }

  private showTitleMode(mode: TitleMenuMode): void {
    this.titleMainContainer?.setVisible(mode === 'main');
    this.titleSettingsContainer?.setVisible(mode === 'settings');
    this.titleResolutionSettingsContainer?.setVisible(mode === 'settings-resolution');
    this.titleDifficultySettingsContainer?.setVisible(mode === 'settings-difficulty');
    this.titleDlss5SettingsContainer?.setVisible(mode === 'settings-dlss5');
    this.titleMultiplayerContainer?.setVisible(mode === 'multiplayer');
    this.titleArchipelagoContainer?.setVisible(mode === 'archipelago');
    const isMain = mode === 'main';
    this.titleGitHubButton?.setVisible(isMain);
    const btn = this.titleGitHubButton;
    const children = (btn as Phaser.GameObjects.Container)?.list ?? [];
    const bg = children[0] as Phaser.GameObjects.Graphics | undefined;
    const icon = children[1] as Phaser.GameObjects.Image | undefined;
    const zone = children[2] as Phaser.GameObjects.Zone | undefined;
    const parent = btn?.parentContainer;

    // Walk up the parent chain to check depths
    let depthChain = '';
    let p: Phaser.GameObjects.GameObject | undefined = btn as Phaser.GameObjects.GameObject;
    for (let i = 0; i < 10; i++) {
      const pc: Phaser.GameObjects.Container | undefined = p?.parentContainer;
      if (!pc) break;
      depthChain += ` [${pc.constructor?.name ?? '?'} depth:${pc?.depth ?? '?'} visible:${pc?.visible ?? '?'} alpha:${pc?.alpha ?? '?'}]`;
      p = pc;
    }

    // Check if button is in scene's display list
    const sceneList = this.children?.list ?? [];
    const listIndex = sceneList.indexOf(btn as Phaser.GameObjects.GameObject);

    // Absolute screen position (walk up parent chain)
    let absX = 0,
      absY = 0;
    let cur: Phaser.GameObjects.Container | undefined = btn as Phaser.GameObjects.Container;
    for (let i = 0; i < 10; i++) {
      absX += cur?.x ?? 0;
      absY += cur?.y ?? 0;
      cur = cur?.parentContainer as Phaser.GameObjects.Container | undefined;
      if (!cur) break;
    }
    const worldX = absX;
    const worldY = absY;

    console.log(
      '[TitleScreen] GitHub button:',
      'visible:',
      btn?.visible,
      'alpha:',
      btn?.alpha,
      'x:',
      btn?.x,
      'y:',
      btn?.y,
      'width:',
      btn?.width,
      'height:',
      btn?.height,
      'depth:',
      btn?.depth,
      'scrollFactor:',
      btn?.scrollFactorX,
      btn?.scrollFactorY,
      'parent:',
      parent?.constructor?.name ?? 'none',
      'parent.x:',
      parent?.x,
      'parent.y:',
      parent?.y,
      'parent.depth:',
      parent?.depth,
      'parent.visible:',
      parent?.visible,
      'parent.alpha:',
      parent?.alpha,
      'parentChain:',
      depthChain,
      'sceneListIndex:',
      listIndex,
      'worldX:',
      worldX,
      'worldY:',
      worldY,
      'screenW:',
      this.scale.width,
      'screenH:',
      this.scale.height,
      'mode:',
      mode,
      'isMain:',
      isMain,
      '--- children ---',
      'bg.visible:',
      bg?.visible,
      'bg.alpha:',
      bg?.alpha,
      'icon.visible:',
      icon?.visible,
      'icon.alpha:',
      icon?.alpha,
      'icon.x:',
      icon?.x,
      'icon.y:',
      icon?.y,
      'icon.texture.key:',
      (icon?.texture?.key as string) ?? 'none',
      'zone.visible:',
      zone?.visible,
      'zone.width:',
      zone?.width,
      'zone.height:',
      zone?.height,
    );
    if (mode === 'archipelago') {
      this.refreshArchipelagoTitleText();
    }

    if (mode === 'credits') {
      this.showCreditsScreen();
    }
    this.titleControllerIndex = 0;
    this.titleKeyboardNavigation = false;
    this.refreshTitleControllerSelection();
  }

  private loadCharacterModeSetting(): CharacterMode {
    try {
      return globalThis.localStorage?.getItem(CHARACTER_MODE_STORAGE_KEY) === 'raccoon'
        ? 'raccoon'
        : 'snake';
    } catch {
      return 'snake';
    }
  }

  private saveCharacterModeSetting(mode: CharacterMode): void {
    try {
      globalThis.localStorage?.setItem(CHARACTER_MODE_STORAGE_KEY, mode);
    } catch {
      // Settings persistence is best-effort in private or restricted contexts.
    }
  }

  private createGameConfigForCharacterMode(): GameConfig {
    return {
      ...defaultGameConfig,
      rng: { seed: this.selectedSeed || undefined },
      character: {
        ...defaultGameConfig.character,
        mode: this.selectedCharacterMode,
        raccoon: {
          ...defaultGameConfig.character.raccoon,
          weightTiers: [...defaultGameConfig.character.raccoon.weightTiers],
          stashMultipliers: [...defaultGameConfig.character.raccoon.stashMultipliers],
          bandit: { ...defaultGameConfig.character.raccoon.bandit },
        },
      },
    };
  }

  private setTitleCharacterMode(mode: CharacterMode): void {
    this.selectedCharacterMode = mode;
    this.saveCharacterModeSetting(mode);
    this.refreshTitleCharacterModeText();
    this.setTitleButtonSelected(this.titleNormalModeButton, mode === 'snake');
    this.setTitleButtonSelected(this.titleRaccoonModeButton, mode === 'raccoon');
  }

  private refreshTitleCharacterModeText(): void {
    const label = this.selectedCharacterMode === 'raccoon' ? 'Raccoon' : 'Normal';
    const description =
      this.selectedCharacterMode === 'raccoon'
        ? 'Raccoon: Apples increase weight. Stash apples before hunger and weight become a problem.'
        : 'Normal: Apples increase length.';
    this.titleCharacterModeText?.setText(`Current: ${label}\n${description}`);
    this.titleHeadingText?.setText(
      this.selectedCharacterMode === 'raccoon'
        ? 'Raccoon for the Modern Gamer'
        : 'Snake for the Modern Gamer',
    );
  }

  private showCreditsScreen(): void {
    if (this.titleCreditsMode) return;

    this.titleCreditsMode = true;

    this.titleMainContainer?.setVisible(false);
    this.titleSettingsContainer?.setVisible(false);
    this.titleResolutionSettingsContainer?.setVisible(false);
    this.titleDifficultySettingsContainer?.setVisible(false);
    this.titleDlss5SettingsContainer?.setVisible(false);
    this.titleMultiplayerContainer?.setVisible(false);
    this.titleArchipelagoContainer?.setVisible(false);

    if (!this.creditsContainer) {
      this.buildCreditsScreen();
    }

    this.creditsContainer?.setVisible(true).setAlpha(1);

    this.startCreditsScroll();
  }

  private hideCreditsScreen(): void {
    this.titleCreditsMode = false;

    if (this.creditsScrollTween) {
      this.creditsScrollTween.destroy();
      this.creditsScrollTween = null;
    }

    // The dismiss zone is hidden with the container (Phaser skips hidden
    // ancestors for input) and intentionally kept alive so re-entering the
    // credits does not need a rebuild.
    this.creditsContainer?.setVisible(false);
  }

  private buildCreditsScreen(): void {
    const width = this.scale.width;
    const height = this.scale.height;

    const root = this.add.container(0, 0).setDepth(220).setScrollFactor(0);

    const backdrop = this.add
      .rectangle(0, 0, width, height, 0x02030a, 0.7)
      .setOrigin(0, 0)
      .setDepth(219);
    root.add(backdrop);

    const scrollContainer = this.add.container(0, 0).setDepth(225);

    const contentWidth = width - 120;
    const centerX = width / 2;
    let yPos = -200;

    for (const line of CREDITS_CONTENT) {
      if (line === '') continue;

      let fontSize = 14;
      let color = '#c8d6e5';
      let strokeThickness = 2;

      if (line.length < 40 && CREDITS_SECTION_HEADERS.includes(line.trim())) {
        fontSize = 16;
        color = '#d4a843';
        strokeThickness = 3;
      } else if (line.trim().startsWith('━')) {
        fontSize = 12;
        color = '#8b6914';
      } else if (
        line.includes('Thank you') ||
        line.includes('brave snake') ||
        line.includes('May your hunger') ||
        line.includes('Freak Dennis never catch')
      ) {
        fontSize = 16;
        color = '#fff4cf';
      } else if (line.includes('Press Enter') || line.includes('Space to continue')) {
        fontSize = 13;
        color = '#b89a5c';
      }

      const text = this.add
        .text(centerX, yPos, line, {
          fontFamily: "Georgia, 'Times New Roman', serif",
          fontSize: `${fontSize}px`,
          color: color,
          stroke: '#0a0f1a',
          strokeThickness: strokeThickness,
          align: 'center',
          wordWrap: { width: contentWidth },
        })
        .setOrigin(0.5, 0);

      scrollContainer.add(text);
      this.creditsTextLines.push(text);

      const lines = line.split('\n');
      const lineH = fontSize + 10;
      yPos += lines.length * lineH + 4;
    }

    const totalHeight = Math.abs(yPos) + 40;
    const scrollDistance = Math.max(0, totalHeight - height + 100);

    scrollContainer.y = -scrollDistance;

    root.add(scrollContainer);
    this.creditsContainer = root;
    this.creditsScrollContainer = scrollContainer;
    this.creditsScrollDistance = scrollDistance;

    const dismissZone = this.add
      .zone(0, 0, width, height)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    dismissZone.on('pointerdown', () => {
      this.hideCreditsScreen();
      this.showTitleScreen('main');
    });
    this.creditsDismissZone = this.add.container(0, 0, [dismissZone]).setDepth(230);
    root.add(this.creditsDismissZone);
  }

  private startCreditsScroll(): void {
    const scrollContainer = this.creditsScrollContainer;
    if (!scrollContainer) return;

    const scrollDistance = this.creditsScrollDistance;
    if (scrollDistance <= 0) {
      scrollContainer.y = 0;
      return;
    }

    // Every visit replays the scroll from the top, and Enter, Space, and
    // clicks skip it whenever the snake is done watching. The wise old
    // snake has seen credits shorter than a wasabi apple and never once
    // skipped the end.
    scrollContainer.y = -scrollDistance;

    const pixelsPerSecond = 60;
    const duration = (scrollDistance / pixelsPerSecond) * 1000;

    this.creditsScrollTween = this.tweens.add({
      targets: scrollContainer,
      y: 0,
      duration: duration,
      ease: 'Linear',
    });
  }

  private startingNewGame = false;

  private async startNewGameFromTitle(): Promise<void> {
    if (this.startingNewGame) return;
    this.startingNewGame = true;
    try {
      await this.ensureGameRuntime();
      this.initGame(true, true);
      this.backfillArchipelagoDurableRewards();
      this.backfillArchipelagoAchievementScore();
      this.resetStartingChoices();
      this.paused = true;
      // "New Game" always starts a fresh unique session; the initial
      // game state becomes its first save. Loading any save re-adopts
      // that save's session, so one run, one session — no crosstowns.
      const sessionId = saveManagerV2.createSessionId();
      this.currentSessionId = sessionId;
      this.prepareCharacterSave();
      const data = this.snakeGame.getSaveData();
      await saveManagerV2.appendSave(sessionId, data, 'initial');
      this.setFlag('run.startChoicesReady', true);
      this.hideTitleScreen();
      this.featureManager.call('onRunStarted', this);
    } catch (error) {
      this.paused = true;
      this.showTitleScreen('main');
      this.titleMessageText?.setText('Could not save the new run. Free storage and try again.');
      if (this.currentSessionId) {
        this.showSaveFailureWarning(this.currentSessionId, 'manual', error);
      }
    } finally {
      this.startingNewGame = false;
    }
  }

  private loadGameFromTitle(): void {
    this.saveLoadMenu?.destroy();
    this.saveLoadMenu = new SaveLoadMenu(this, saveManagerV2);
    this.saveLoadMenu.setControllerMode(this.inputModeManager.getMode() === 'controller');
    this.saveLoadMenu.setDepth(9999);
    this.saveLoadMenu.show(
      async (sessionId: string, data: GameSaveData) => {
        await this.ensureGameRuntime();
        if (!this.applyLoadedGame(sessionId, data)) {
          this.titleMessageText?.setText('Failed to load game.');
          this.showTitleScreen('main');
          return;
        }
        this.hideTitleScreen();
        this.saveLoadMenu?.destroy();
        this.saveLoadMenu = null;
      },
      () => {
        this.saveLoadMenu?.destroy();
        this.saveLoadMenu = null;
        this.showTitleScreen('main');
      },
    );
  }

  /**
   * In-game "Save/Load" button entry: opens the same Load Game menu over the
   * live game (paused while open) and resumes the run with the chosen save.
   */
  openSaveLoadMenuFromGame(): void {
    if (this.sceneClient) {
      this.paused = true;
      this.saveLoadMenu?.destroy();
      this.saveLoadMenu = new SaveLoadMenu(this, new RemoteCheckpointBrowser(this.sceneClient));
      void this.saveLoadMenu.show(
        () => {
          void this.submitRemote({
            type: 'loadGame',
            playerId: this.snakeGame.getLocalPlayerId(),
          }).then((result) => {
            if (result.ok) {
              this.saveLoadMenu?.destroy();
              this.saveLoadMenu = null;
              this.paused = false;
            }
          });
        },
        () => {
          this.saveLoadMenu?.destroy();
          this.saveLoadMenu = null;
          this.paused = false;
        },
      );
      return;
    }
    this.saveLoadMenu?.destroy();
    this.saveLoadMenu = new SaveLoadMenu(this, saveManagerV2);
    this.saveLoadMenu.setControllerMode(this.inputModeManager.getMode() === 'controller');
    this.saveLoadMenu.setDepth(9999);
    this.paused = true;
    this.saveLoadMenu.show(
      async (sessionId: string, data: GameSaveData) => {
        const menu = this.saveLoadMenu;
        this.saveLoadMenu = null;
        menu?.destroy();
        if (!this.applyLoadedGame(sessionId, data)) {
          this.titleMessageText?.setText('Failed to load game.');
          this.showTitleScreen('main');
          return;
        }
      },
      () => {
        // No back target in-game: just close the menu and keep playin' on.
        const menu = this.saveLoadMenu;
        this.saveLoadMenu = null;
        menu?.destroy();
        this.paused = false;
      },
    );
  }

  /** Apply a loaded save to the live game; returns false when the load fails. */
  private applyLoadedGame(
    sessionId: string,
    data: GameSaveData,
    getReligionChoice?: () => import('../game/saveManager.js').ChoiceWithMods | undefined,
    getClassChoice?: () => import('../game/saveManager.js').ChoiceWithMods | undefined,
    getBackgroundChoice?: () => import('../game/saveManager.js').ChoiceWithMods | undefined,
  ): boolean {
    this.closeBank();
    this.closeChurchPanel();
    this.closeComputerTerminal?.();
    this.phone?.destroy();
    this.phone = null;
    // Loading reuses the unique session this save belongs to.
    this.currentSessionId = sessionId;
    const success = this.snakeGame.loadFromSaveData(
      data,
      getReligionChoice,
      getClassChoice,
      getBackgroundChoice,
    );
    if (!success) {
      return false;
    }
    this.resetCarControls();
    this.connectGameSession();
    this.currentSnapshot = this.gameSession.getSnapshot();
    this.restoreCharacterSaveState();
    this.applyRaccoonActionStepInterval();
    this.backfillArchipelagoDurableRewards();
    this.backfillArchipelagoAchievementScore();
    this.paused = false;
    this.isDirty = true;
    return true;
  }

  private buildTitleScreen(): void {
    const width = this.scale.width;
    const height = this.scale.height;
    const root = this.add.container(0, 0).setDepth(220).setScrollFactor(0);
    const art = this.add.graphics();
    this.drawTitleArtwork(art, width, height);

    const veil = this.add.rectangle(0, 0, width, height, 0x02030a, 0.18).setOrigin(0, 0);
    this.titleGitHubButton = this.buildGitHubLogoButton(root, width, height);
    const title = this.add
      .text(width / 2, 38, '', {
        fontFamily: "Georgia, 'Times New Roman', serif",
        fontSize: '38px',
        color: '#fff4cf',
        stroke: '#150712',
        strokeThickness: 5,
      })
      .setOrigin(0.5, 0);
    this.titleHeadingText = title;
    const subtitle = this.add
      .text(
        width / 2,
        82,
        'THE FIRST AAAA SNAKE-LIKE. 11/10 IGN. BEST GAME EVER MADE.\nFREAK DENNIS FEARS IT. ANGELS PREORDERED IT.',
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#fff3a8',
          stroke: '#09111d',
          strokeThickness: 2,
          align: 'center',
        },
      )
      .setOrigin(0.5, 0);

    const main = this.add.container(0, 0);
    const buttonX = width - 238;
    const buttonY = 285;
    const buttons = [
      this.createTitleButton(buttonX, buttonY, 'New Game', () => this.startNewGameFromTitle()),
      this.createTitleButton(buttonX, buttonY + 46, 'Load Game', () => this.loadGameFromTitle()),
      this.createTitleButton(buttonX, buttonY + 92, 'Learn More', () => {
        window.location.href = 'https://www.youtube.com/watch?v=WGvH11I6Rnk';
      }),
      this.createTitleButton(buttonX, buttonY + 138, 'Multiplayer', () =>
        this.showTitleScreen('multiplayer'),
      ),
      this.createTitleButton(buttonX, buttonY + 184, 'Settings', () =>
        this.showTitleScreen('settings'),
      ),
      // --- Credits button placed below the error text area ---
      this.createTitleButton(buttonX, buttonY + 230, 'Credits', () => this.showCreditsScreen()),
    ];
    main.add(buttons);

    const settings = this.add.container(0, 0).setVisible(false);
    const lightingLabel = () => (this.dynamicLighting ? 'Lighting: On' : 'Lighting: Off');
    const lightingButton = this.createTitleButton(
      width / 2 - 105,
      height / 2 + 118,
      lightingLabel(),
      () => {
        this.dynamicLighting = !this.dynamicLighting;
        saveDynamicLighting(this.dynamicLighting);
        lightingButton.setData('titleBaseLabel', lightingLabel());
        this.setTitleButtonSelected(lightingButton, false);
      },
    );
    const touchControlsButton = this.createTitleButton(
      width / 2 - 105,
      height / 2 + 72,
      'Touch Controls',
      () =>
        this.setTouchControlsPreference(nextTouchControlsPreference(loadTouchControlsPreference())),
    );
    const settingsPanel = this.add
      .rectangle(width / 2, height / 2 + 96, 330, 360, 0x071019, 0.88)
      .setStrokeStyle(2, 0x8fb7ff)
      .setOrigin(0.5);
    const settingsTitle = this.add
      .text(width / 2, height / 2 - 54, 'Settings', {
        fontFamily: "Georgia, 'Times New Roman', serif",
        fontSize: '26px',
        color: '#fff4cf',
      })
      .setOrigin(0.5);
    settings.add([
      settingsPanel,
      settingsTitle,
      this.createTitleButton(width / 2 - 105, height / 2 - 20, 'Resolution', () =>
        this.showTitleScreen('settings-resolution'),
      ),
      this.createTitleButton(width / 2 - 105, height / 2 + 26, 'Difficulty', () =>
        this.showTitleScreen('settings-difficulty'),
      ),
      touchControlsButton,
      lightingButton,
      isDlss5Supported()
        ? this.createTitleButton(width / 2 - 105, height / 2 + 164, 'DLSS 5', () =>
            this.showTitleScreen('settings-dlss5'),
          )
        : this.createTitleButton(width / 2 - 105, height / 2 + 164, 'DLSS 5', () => undefined, {
            disabled: true,
          }),
      this.createTitleButton(width / 2 - 105, height / 2 + 210, 'Back', () =>
        this.showTitleScreen('main'),
      ),
    ]);
    this.titleTouchControlsButton = touchControlsButton;
    this.refreshTitleTouchControlsButton();

    const resolutionSettings = this.add.container(0, 0).setVisible(false);
    const resolutionPanel = this.add
      .rectangle(width / 2, height / 2 + 44, 330, 336, 0x071019, 0.88)
      .setStrokeStyle(2, 0x8fb7ff)
      .setOrigin(0.5);
    const resolutionTitle = this.add
      .text(width / 2, height / 2 - 86, 'Resolution', {
        fontFamily: "Georgia, 'Times New Roman', serif",
        fontSize: '26px',
        color: '#fff4cf',
      })
      .setOrigin(0.5);
    const currentResolution = loadResolutionSetting();
    const settingsBody = this.add
      .text(width / 2, height / 2 - 44, `Current: ${currentResolution.label}`, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#c8ffe1',
      })
      .setOrigin(0.5);
    const resolutionButtons = RESOLUTION_SETTINGS.map((setting, index) =>
      this.createTitleButton(
        width / 2 - 105,
        height / 2 - 12 + index * 48,
        setting.label,
        () => this.applyTitleResolutionSetting(setting.id),
        { selected: setting.id === currentResolution.id },
      ),
    );
    resolutionSettings.add([
      resolutionPanel,
      resolutionTitle,
      settingsBody,
      ...resolutionButtons,
      this.createTitleButton(width / 2 - 105, height / 2 + 146, 'Back', () =>
        this.showTitleScreen('settings'),
      ),
    ]);

    const difficultySettings = this.add.container(0, 0).setVisible(false);
    const difficultyPanel = this.add
      .rectangle(width / 2, height / 2 + 44, 330, 360, 0x071019, 0.88)
      .setStrokeStyle(2, 0x8fb7ff)
      .setOrigin(0.5);
    const difficultyTitle = this.add
      .text(width / 2, height / 2 - 76, 'Difficulty', {
        fontFamily: "Georgia, 'Times New Roman', serif",
        fontSize: '26px',
        color: '#fff4cf',
      })
      .setOrigin(0.5);
    this.titleCharacterModeText = this.add
      .text(width / 2, height / 2 - 32, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#fff3a8',
        align: 'center',
        wordWrap: { width: 250 },
      })
      .setOrigin(0.5);
    this.titleNormalModeButton = this.createTitleButton(
      width / 2 - 105,
      height / 2 + 28,
      'Normal',
      () => this.setTitleCharacterMode('snake'),
      { selected: this.selectedCharacterMode === 'snake' },
    );
    this.titleRaccoonModeButton = this.createTitleButton(
      width / 2 - 105,
      height / 2 + 80,
      'Raccoon',
      () => this.setTitleCharacterMode('raccoon'),
      { selected: this.selectedCharacterMode === 'raccoon' },
    );
    this.refreshTitleCharacterModeText();
    this.seedLabel = this.add
      .text(width / 2, height / 2 + 176, 'World Seed:', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#8b939f',
      })
      .setOrigin(0.5);
    this.seedInputText = this.add
      .text(width / 2, height / 2 + 198, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#ffffff',
        backgroundColor: '#0b1626',
        padding: { left: 12, right: 12, top: 6, bottom: 6 },
        fixedWidth: 280,
        align: 'left',
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true });
    this.seedInputText.on('pointerdown', () => {
      this.seedFocused = true;
    });
    difficultySettings.add([
      difficultyPanel,
      difficultyTitle,
      this.titleCharacterModeText,
      this.titleNormalModeButton,
      this.titleRaccoonModeButton,
      this.seedLabel,
      this.seedInputText,
      this.createTitleButton(width / 2 - 105, height / 2 + 132, 'Back', () =>
        this.showTitleScreen('settings'),
      ),
    ]);

    const dlss5Settings = this.add.container(0, 0).setVisible(false);
    const dlss5Panel = this.add
      .rectangle(width / 2, height / 2 + 44, 430, 336, 0x071019, 0.9)
      .setStrokeStyle(2, 0x5dd6a2)
      .setOrigin(0.5);
    const dlss5Title = this.add
      .text(width / 2, height / 2 - 94, 'DLSS 5', {
        fontFamily: "Georgia, 'Times New Roman', serif",
        fontSize: '28px',
        color: '#fff4cf',
      })
      .setOrigin(0.5);
    const dlss5Subtitle = this.add
      .text(width / 2, height / 2 - 58, 'Deep Learning Snake Supersampling', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#c8ffe1',
      })
      .setOrigin(0.5);
    this.titleDlss5CurrentText = this.add
      .text(width / 2, height / 2 - 18, '', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#fff3a8',
      })
      .setOrigin(0.5);
    this.titleDlss5ToggleButton = this.createTitleButton(
      width / 2 - 105,
      height / 2 + 22,
      'Enable DLSS 5',
      () => this.toggleTitleDlss5Setting(),
    );
    const dlss5Warning = this.add
      .text(
        width / 2,
        height / 2 + 90,
        'Advanced neural rendering technologies may alter movement smoothness and perceived humanity.',
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#8fb7ff',
          align: 'center',
          wordWrap: { width: 340 },
        },
      )
      .setOrigin(0.5);
    dlss5Settings.add([
      dlss5Panel,
      dlss5Title,
      dlss5Subtitle,
      this.titleDlss5CurrentText,
      this.titleDlss5ToggleButton,
      dlss5Warning,
      this.createTitleButton(width / 2 - 105, height / 2 + 140, 'Back', () =>
        this.showTitleScreen('settings'),
      ),
    ]);
    this.refreshTitleDlss5Text();

    const multiplayer = this.add.container(0, 0).setVisible(false);
    const multiplayerPanel = this.add
      .rectangle(width / 2, height / 2 + 38, 430, 400, 0x071019, 0.9)
      .setStrokeStyle(2, 0x5dd6a2)
      .setOrigin(0.5);
    const multiplayerTitle = this.add
      .text(width / 2, height / 2 - 132, 'Archipelago', {
        fontFamily: "Georgia, 'Times New Roman', serif",
        fontSize: '26px',
        color: '#fff4cf',
      })
      .setOrigin(0.5);
    const onlineDisabled = this.add
      .text(width / 2, height / 2 - 101, 'Connect an Archipelago multiworld', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#8b939f',
      })
      .setOrigin(0.5);
    const storedArchipelago = this.archipelagoStorage.loadConnection();
    this.archipelagoServerUrl = storedArchipelago.serverUrl;
    this.archipelagoSlotName = storedArchipelago.slotName;
    this.archipelagoPassword = '';
    this.archipelagoFocusedControl = 'serverUrl';
    this.syncArchipelagoCaretToValue('serverUrl');
    this.syncArchipelagoCaretToValue('slotName');
    this.syncArchipelagoCaretToValue('password');
    const createApField = (
      field: ArchipelagoTitleField,
      label: string,
      y: number,
    ): Phaser.GameObjects.Text => {
      const text = this.add
        .text(width / 2, y, '', {
          fontFamily: 'monospace',
          fontSize: '14px',
          color: '#ffffff',
          backgroundColor: '#0b1626',
          padding: { left: 12, right: 12, top: 7, bottom: 7 },
          fixedWidth: 330,
          align: 'left',
        })
        .setOrigin(0.5)
        .setInteractive({ useHandCursor: true });
      text.setData('apLabel', label);
      text.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        this.archipelagoFocusedControl = field;
        this.setArchipelagoCaretFromPointer(field, pointer.worldX);
        this.refreshArchipelagoTitleText();
      });
      return text;
    };
    this.archipelagoServerUrlText = createApField('serverUrl', 'Server', height / 2 - 66);
    this.archipelagoSlotNameText = createApField('slotName', 'Slot', height / 2 - 24);
    this.archipelagoPasswordText = createApField('password', 'Password', height / 2 + 18);
    this.archipelagoStatusText = this.add
      .text(width / 2, height / 2 + 58, 'Status: Disconnected', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#c8ffe1',
        align: 'center',
        wordWrap: { width: 360 },
      })
      .setOrigin(0.5);
    this.archipelagoLogText = this.add
      .text(width / 2, height / 2 + 84, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#d7f7ff',
        align: 'center',
        wordWrap: { width: 360 },
      })
      .setOrigin(0.5, 0);
    this.archipelagoConnectButton = this.createTitleButton(
      width / 2 - 215,
      height / 2 + 142,
      'Connect',
      () => {
        this.archipelagoFocusedControl = 'connect';
        this.refreshArchipelagoTitleText();
        this.connectArchipelagoFromTitle();
      },
    );
    this.archipelagoDisconnectButton = this.createTitleButton(
      width / 2 + 5,
      height / 2 + 142,
      'Disconnect',
      () => {
        this.archipelagoFocusedControl = 'disconnect';
        this.refreshArchipelagoTitleText();
        this.disconnectArchipelagoFromTitle();
      },
    );
    this.archipelagoBackButton = this.createTitleButton(
      width / 2 - 105,
      height / 2 + 192,
      'Back',
      () => {
        this.archipelagoFocusedControl = 'back';
        this.refreshArchipelagoTitleText();
        this.showTitleScreen('multiplayer');
      },
    );
    this.refreshArchipelagoTitleText();
    multiplayer.add([
      multiplayerPanel,
      multiplayerTitle,
      onlineDisabled,
      this.archipelagoServerUrlText,
      this.archipelagoSlotNameText,
      this.archipelagoPasswordText,
      this.archipelagoStatusText,
      this.archipelagoLogText,
      this.archipelagoConnectButton,
      this.archipelagoDisconnectButton,
      this.archipelagoBackButton,
    ]);

    const multiplayerHub = this.add.container(0, 0).setVisible(false);
    multiplayerHub.add([
      this.add
        .rectangle(width / 2, height / 2 + 25, 430, 330, 0x071019, 0.95)
        .setStrokeStyle(2, 0x5dd6a2),
      this.add
        .text(width / 2, height / 2 - 100, 'Multiplayer', {
          fontFamily: "Georgia, 'Times New Roman', serif",
          fontSize: '28px',
          color: '#fff4cf',
        })
        .setOrigin(0.5),
      this.createTitleButton(width / 2 - 105, height / 2 - 48, 'Server', () =>
        this.showServerConnectionMenu(),
      ),
      this.createTitleButton(width / 2 - 105, height / 2 + 10, 'Archipelago', () =>
        this.showTitleScreen('archipelago'),
      ),
      this.createTitleButton(width / 2 - 105, height / 2 + 90, 'Back', () =>
        this.showTitleScreen('main'),
      ),
    ]);

    this.titleMessageText = this.add
      .text(buttonX + 105, buttonY + 196, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#ffb3a8',
        align: 'center',
        wordWrap: { width: 200 },
      })
      .setOrigin(0.5, 0);

    const glint = this.add
      .rectangle(188, 371, 5, 22, 0xffffff, 0.0)
      .setAngle(42)
      .setBlendMode(Phaser.BlendModes.ADD);
    const dennisPulse = this.add
      .circle(width / 2 + 34, 314, 80, 0x9b5de5, 0.0)
      .setBlendMode(Phaser.BlendModes.ADD);
    const angelGlow = this.add
      .circle(width - 154, 76, 52, 0xfff4cf, 0.0)
      .setBlendMode(Phaser.BlendModes.ADD);
    const smokeWisps = [
      this.add.circle(width / 2 - 12, 278, 12, 0x8a3dff, 0.18).setBlendMode(Phaser.BlendModes.ADD),
      this.add.circle(width / 2 + 44, 264, 10, 0x8a3dff, 0.16).setBlendMode(Phaser.BlendModes.ADD),
      this.add.circle(width / 2 + 74, 286, 8, 0x8a3dff, 0.14).setBlendMode(Phaser.BlendModes.ADD),
    ];
    const titleRays = [
      this.add
        .rectangle(width / 2 - 170, 70, 160, 5, 0xfff3a8, 0.0)
        .setBlendMode(Phaser.BlendModes.ADD),
      this.add
        .rectangle(width / 2 + 170, 70, 160, 5, 0xfff3a8, 0.0)
        .setBlendMode(Phaser.BlendModes.ADD),
      this.add.rectangle(width / 2, 112, 220, 4, 0x9ad1ff, 0.0).setBlendMode(Phaser.BlendModes.ADD),
    ];
    titleRays[0].setAngle(-8);
    titleRays[1].setAngle(8);
    const sparkles = [
      this.add
        .rectangle(buttonX - 16, buttonY + 16, 5, 5, 0xfff3a8, 0.0)
        .setBlendMode(Phaser.BlendModes.ADD),
      this.add
        .rectangle(buttonX + 224, buttonY + 62, 5, 5, 0xfff3a8, 0.0)
        .setBlendMode(Phaser.BlendModes.ADD),
      this.add
        .rectangle(buttonX - 10, buttonY + 116, 4, 4, 0x9ad1ff, 0.0)
        .setBlendMode(Phaser.BlendModes.ADD),
      this.add
        .rectangle(buttonX + 220, buttonY + 160, 4, 4, 0xfff3a8, 0.0)
        .setBlendMode(Phaser.BlendModes.ADD),
    ];
    const comets = [
      this.add
        .rectangle(90, 128, 46, 3, 0xd8f2ff, 0.0)
        .setAngle(-18)
        .setBlendMode(Phaser.BlendModes.ADD),
      this.add
        .rectangle(610, 188, 64, 3, 0xfff3a8, 0.0)
        .setAngle(-14)
        .setBlendMode(Phaser.BlendModes.ADD),
    ];
    const birds = [
      this.add
        .text(118, 202, 'v', { fontFamily: 'monospace', fontSize: '12px', color: '#cbd7e8' })
        .setAlpha(0.0),
      this.add
        .text(138, 212, 'v', { fontFamily: 'monospace', fontSize: '10px', color: '#cbd7e8' })
        .setAlpha(0.0),
      this.add
        .text(650, 240, 'v', { fontFamily: 'monospace', fontSize: '11px', color: '#cbd7e8' })
        .setAlpha(0.0),
    ];
    const embers = [
      this.add.circle(156, 344, 3, 0xffa84d, 0.0).setBlendMode(Phaser.BlendModes.ADD),
      this.add.circle(252, 346, 3, 0xffd36b, 0.0).setBlendMode(Phaser.BlendModes.ADD),
      this.add.circle(496, 358, 3, 0xffa84d, 0.0).setBlendMode(Phaser.BlendModes.ADD),
      this.add.circle(580, 354, 3, 0xffd36b, 0.0).setBlendMode(Phaser.BlendModes.ADD),
    ];
    const crownBurst = this.add
      .star(width / 2, 32, 8, 6, 24, 0xfff3a8, 0.0)
      .setBlendMode(Phaser.BlendModes.ADD);

    root.add([
      art,
      veil,
      dennisPulse,
      angelGlow,
      ...smokeWisps,
      ...titleRays,
      ...comets,
      ...birds,
      ...embers,
      glint,
      crownBurst,
      ...sparkles,
      title,
      subtitle,
      main,
      settings,
      resolutionSettings,
      difficultySettings,
      dlss5Settings,
      multiplayer,
      multiplayerHub,
      this.titleMessageText,
    ]);
    this.titleContainer = root;
    this.titleMainContainer = main;
    this.titleSettingsContainer = settings;
    this.titleResolutionSettingsContainer = resolutionSettings;
    this.titleDifficultySettingsContainer = difficultySettings;
    this.titleDlss5SettingsContainer = dlss5Settings;
    this.titleMultiplayerContainer = multiplayerHub;
    this.titleArchipelagoContainer = multiplayer;
    this.refreshTitleCharacterModeText();
    this.startTitleTweens(
      title,
      subtitle,
      glint,
      dennisPulse,
      angelGlow,
      smokeWisps,
      titleRays,
      sparkles,
      comets,
      birds,
      embers,
      crownBurst,
    );
  }

  private buildGitHubLogoButton(
    _root: Phaser.GameObjects.Container,
    _width: number,
    height: number,
  ): Phaser.GameObjects.Container {
    const size = 44;
    const radius = size / 2;
    const x = 16;
    const y = height - size - 16; // bounding box top-left: 16px from left and bottom edges

    const bg = this.add.graphics();
    bg.fillStyle(0xffffff, 1);
    bg.fillCircle(radius, radius, radius);
    bg.lineStyle(2, 0x1a1a2e, 1);
    bg.strokeCircle(radius, radius, radius - 3);
    bg.setDepth(1);

    const icon = this.add
      .image(radius, radius, GITHUB_LOGO_TEXTURE_KEY)
      .setScale((size * 0.7) / 1280);
    icon.setDepth(2);

    const zone = this.add.zone(0, 0, size, size).setOrigin(0, 0);
    zone.setInteractive({ useHandCursor: true });
    zone.setDepth(3);

    // Add directly to scene (not nested in root container) so depth works correctly
    const btn = this.add
      .container(x, y, [bg, icon, zone])
      .setDepth(9999)
      .setScrollFactor(0)
      .setSize(size, size);

    zone.on('pointerover', () => {
      bg.clear();
      bg.fillStyle(0xe8e8e8, 1);
      bg.fillCircle(radius, radius, radius);
      bg.lineStyle(2, 0x5dd6a2, 1);
      bg.strokeCircle(radius, radius, radius - 3);
    });
    zone.on('pointerout', () => {
      bg.clear();
      bg.fillStyle(0xffffff, 1);
      bg.fillCircle(radius, radius, radius);
      bg.lineStyle(2, 0x1a1a2e, 1);
      bg.strokeCircle(radius, radius, radius - 3);
    });
    zone.on('pointerdown', () => {
      console.log('[GitHubButton] pointerdown fired — navigating to GitHub');
      window.open('https://github.com/Sterfry42/snake-for-the-modern-gamer', '_blank');
    });

    return btn;
  }

  private createTitleButton(
    x: number,
    y: number,
    label: string,
    onClick: () => void,
    options: { disabled?: boolean; selected?: boolean } = {},
  ): Phaser.GameObjects.Container {
    const disabled = options.disabled ?? false;
    const selected = options.selected ?? false;
    const buttonWidth = 210;
    const buttonHeight = 42;
    const shadow = this.add
      .rectangle(4, 5, buttonWidth, buttonHeight, 0x02040a, 0.48)
      .setOrigin(0, 0);
    const bg = this.add
      .rectangle(0, 0, buttonWidth, buttonHeight, disabled || selected ? 0x1e232b : 0x0b1626, 0.94)
      .setStrokeStyle(2, disabled || selected ? 0x5a6470 : 0x4da3ff)
      .setOrigin(0, 0);
    const stripe = this.add
      .rectangle(
        10,
        buttonHeight - 8,
        buttonWidth - 20,
        2,
        disabled || selected ? 0x6b7280 : 0x5dd6a2,
        0.58,
      )
      .setOrigin(0, 0);
    const text = this.add
      .text(buttonWidth / 2, 10, selected ? `${label} *` : label, {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: disabled || selected ? '#8b939f' : '#fff4cf',
      })
      .setOrigin(0.5, 0);
    const zone = this.add.zone(0, 0, buttonWidth, buttonHeight).setOrigin(0, 0);
    if (!disabled) {
      zone.setInteractive({ useHandCursor: true });
    }
    const button = this.add
      .container(x, y, [shadow, bg, stripe, text, zone])
      .setSize(buttonWidth, buttonHeight);
    button.setData('titleBaseLabel', label);
    button.setData('titleLabelText', text);
    button.setData('titleButtonBg', bg);
    button.setData('titleButtonStripe', stripe);
    button.setData('titleSelected', selected);
    button.setData('titleAction', onClick);
    if (disabled) {
      button.setAlpha(0.78);
      return button;
    }
    zone.on('pointerover', () => {
      if (button.getData('titleSelected')) {
        return;
      }
      this.juice.startTitleMusic();
      bg.setFillStyle(0x243653, 0.98);
      bg.setStrokeStyle(2, 0x5dd6a2);
      stripe.setFillStyle(0xfff3a8, 0.9);
      text.setColor('#ffffff');
      this.tweens.add({
        targets: button,
        scaleX: 1.04,
        scaleY: 1.04,
        duration: 90,
        ease: 'Sine.easeOut',
      });
    });
    zone.on('pointerout', () => {
      if (button.getData('titleSelected')) {
        return;
      }
      bg.setFillStyle(0x0b1626, 0.94);
      bg.setStrokeStyle(2, 0x4da3ff);
      stripe.setFillStyle(0x5dd6a2, 0.58);
      text.setColor('#fff4cf');
      this.tweens.add({
        targets: button,
        scaleX: 1,
        scaleY: 1,
        duration: 90,
        ease: 'Sine.easeOut',
      });
    });
    zone.on('pointerdown', onClick);
    return button;
  }

  private getVisibleTitleControllerButtons(): Phaser.GameObjects.Container[] {
    const containers = [
      this.titleMainContainer,
      this.titleSettingsContainer,
      this.titleResolutionSettingsContainer,
      this.titleDifficultySettingsContainer,
      this.titleDlss5SettingsContainer,
      this.titleMultiplayerContainer,
      this.titleArchipelagoContainer,
    ];
    const active = containers.find((container) => container?.visible);
    if (!active) return [];
    return active.list.filter(
      (child): child is Phaser.GameObjects.Container =>
        child instanceof Phaser.GameObjects.Container &&
        typeof child.getData('titleAction') === 'function' &&
        child.alpha > 0,
    );
  }

  private handleTitleControllerCommand(command: ControllerNavCommand): boolean {
    if (this.serverConnectionMenu?.visible)
      return this.serverConnectionMenu.handleController(command);
    if (this.titleCreditsMode) {
      if (command === 'confirm' || command === 'cancel' || command === 'menu') {
        this.hideCreditsScreen();
        this.showTitleScreen('main');
        return true;
      }
      return false;
    }
    const buttons = this.getVisibleTitleControllerButtons();
    if (buttons.length === 0) return false;
    if (command === 'up' || command === 'left') {
      this.titleControllerIndex = (this.titleControllerIndex - 1 + buttons.length) % buttons.length;
      this.refreshTitleControllerSelection();
      return true;
    }
    if (command === 'down' || command === 'right') {
      this.titleControllerIndex = (this.titleControllerIndex + 1) % buttons.length;
      this.refreshTitleControllerSelection();
      return true;
    }
    if (command === 'confirm') {
      const action = buttons[this.titleControllerIndex]?.getData('titleAction') as
        | (() => void)
        | undefined;
      action?.();
      return true;
    }
    if (command === 'cancel') {
      const back = buttons.find((button) =>
        /back/i.test(String(button.getData('titleBaseLabel') ?? '')),
      );
      const action = back?.getData('titleAction') as (() => void) | undefined;
      action?.();
      return Boolean(action);
    }
    return false;
  }

  private refreshTitleControllerSelection(): void {
    const buttons = this.getVisibleTitleControllerButtons();
    this.titleControllerIndex = Phaser.Math.Clamp(
      this.titleControllerIndex,
      0,
      Math.max(0, buttons.length - 1),
    );
    buttons.forEach((button, index) => {
      const focused =
        (this.inputModeManager.getMode() === 'controller' || this.titleKeyboardNavigation) &&
        index === this.titleControllerIndex;
      const bg = button.getData('titleButtonBg') as Phaser.GameObjects.Rectangle | undefined;
      bg?.setStrokeStyle(2, focused ? 0xfff3a8 : 0x4da3ff);
      button.setScale(focused ? 1.04 : 1);
    });
  }

  private setTitleButtonSelected(
    button: Phaser.GameObjects.Container | null,
    selected: boolean,
  ): void {
    if (!button) {
      return;
    }
    const label = String(button.getData('titleBaseLabel') ?? '');
    const text = button.getData('titleLabelText') as Phaser.GameObjects.Text | undefined;
    const bg = button.getData('titleButtonBg') as Phaser.GameObjects.Rectangle | undefined;
    const stripe = button.getData('titleButtonStripe') as Phaser.GameObjects.Rectangle | undefined;
    button.setData('titleSelected', selected);
    button.setAlpha(selected ? 0.78 : 1);
    button.setScale(1);
    text?.setText(selected ? `${label} *` : label);
    text?.setColor(selected ? '#8b939f' : '#fff4cf');
    bg?.setFillStyle(selected ? 0x1e232b : 0x0b1626, 0.94);
    bg?.setStrokeStyle(2, selected ? 0x5a6470 : 0x4da3ff);
    stripe?.setFillStyle(selected ? 0x6b7280 : 0x5dd6a2, 0.58);
  }

  private showServerConnectionMenu(): void {
    this.serverConnectionMenu ??= new ServerConnectionMenu(() =>
      this.showTitleScreen('multiplayer'),
    );
    this.serverConnectionMenu.show();
  }

  private handleTitleMultiplayerKey(event: KeyboardEvent): boolean {
    if (this.titleMultiplayerContainer?.visible && !this.serverConnectionMenu?.visible) {
      const command = keyboardEventToNavCommand(event);
      if (command && command !== 'scrollUp' && command !== 'scrollDown') {
        this.titleKeyboardNavigation = true;
        return this.handleTitleControllerCommand(command);
      }
      return true;
    }
    if (this.seedFocused) {
      if (event.key === 'Enter' || event.key === 'Escape') {
        this.seedFocused = false;
        return true;
      }
      if (event.key === 'Backspace') {
        this.selectedSeed = this.selectedSeed.slice(0, -1);
        this.seedInputText?.setText(this.selectedSeed || '');
        return true;
      }
      if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
        if (this.selectedSeed.length < 100) {
          this.selectedSeed += event.key;
          this.seedInputText?.setText(this.selectedSeed);
        }
        return true;
      }
      return true;
    }

    if (!this.titleArchipelagoContainer?.visible) {
      return false;
    }

    if (event.key === 'Enter') {
      if (this.archipelagoFocusedControl === 'disconnect') {
        this.disconnectArchipelagoFromTitle();
      } else if (this.archipelagoFocusedControl === 'back') {
        this.showTitleScreen('multiplayer');
      } else {
        this.connectArchipelagoFromTitle();
      }
      return true;
    }

    if (event.key === 'Escape') {
      if (this.getFocusedArchipelagoTextField()) {
        this.archipelagoFocusedControl = 'back';
        this.refreshArchipelagoTitleText();
      } else {
        this.showTitleScreen('multiplayer');
      }
      return true;
    }

    if (event.key === 'ArrowUp') {
      this.focusNextArchipelagoControl(-1);
      return true;
    }

    if (event.key === 'ArrowDown' || event.key === 'Tab') {
      this.focusNextArchipelagoControl(event.shiftKey ? -1 : 1);
      return true;
    }

    const field = this.getFocusedArchipelagoTextField();
    if (!field) {
      return ['ArrowLeft', 'ArrowRight', 'Home', 'End', 'Backspace', 'Delete'].includes(event.key);
    }
    if (event.ctrlKey && event.key.toLowerCase() === 'v') {
      void navigator.clipboard
        ?.readText()
        .then((text) => {
          this.insertArchipelagoText(field, text.replace(/[\r\n]+/g, ' '));
        })
        .catch(() => undefined);
      return true;
    }

    if (event.key === 'Backspace') {
      this.deleteArchipelagoText(field, -1);
      return true;
    }
    if (event.key === 'Delete') {
      this.deleteArchipelagoText(field, 1);
      return true;
    }
    if (event.key === 'ArrowLeft') {
      this.moveArchipelagoCaret(field, -1);
      return true;
    }
    if (event.key === 'ArrowRight') {
      this.moveArchipelagoCaret(field, 1);
      return true;
    }
    if (event.key === 'Home') {
      this.archipelagoCarets[field] = 0;
      this.refreshArchipelagoTitleText();
      return true;
    }
    if (event.key === 'End') {
      this.syncArchipelagoCaretToValue(field);
      this.refreshArchipelagoTitleText();
      return true;
    }
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
      this.insertArchipelagoText(field, event.key);
      return true;
    }

    return true;
  }

  private getFocusedArchipelagoTextField(): ArchipelagoTitleField | null {
    return this.archipelagoFocusedControl === 'serverUrl' ||
      this.archipelagoFocusedControl === 'slotName' ||
      this.archipelagoFocusedControl === 'password'
      ? this.archipelagoFocusedControl
      : null;
  }

  private focusNextArchipelagoControl(direction: 1 | -1): void {
    const controls: ArchipelagoTitleControl[] = [
      'serverUrl',
      'slotName',
      'password',
      'connect',
      'disconnect',
      'back',
    ];
    const index = controls.indexOf(this.archipelagoFocusedControl);
    this.archipelagoFocusedControl =
      controls[(index + direction + controls.length) % controls.length] ?? 'serverUrl';
    const field = this.getFocusedArchipelagoTextField();
    if (field) {
      this.clampArchipelagoCaret(field);
    }
    this.refreshArchipelagoTitleText();
  }

  private getArchipelagoFieldValue(field: ArchipelagoTitleField): string {
    if (field === 'serverUrl') return this.archipelagoServerUrl;
    if (field === 'slotName') return this.archipelagoSlotName;
    return this.archipelagoPassword;
  }

  private setArchipelagoFieldValue(field: ArchipelagoTitleField, value: string): void {
    if (field === 'serverUrl') {
      this.archipelagoServerUrl = value;
    } else if (field === 'slotName') {
      this.archipelagoSlotName = value;
    } else {
      this.archipelagoPassword = value;
    }
  }

  private getArchipelagoFieldMaxLength(field: ArchipelagoTitleField): number {
    return field === 'serverUrl' ? 128 : 48;
  }

  private clampArchipelagoCaret(field: ArchipelagoTitleField): void {
    const value = this.getArchipelagoFieldValue(field);
    this.archipelagoCarets[field] = Phaser.Math.Clamp(
      this.archipelagoCarets[field],
      0,
      value.length,
    );
  }

  private syncArchipelagoCaretToValue(field: ArchipelagoTitleField): void {
    this.archipelagoCarets[field] = this.getArchipelagoFieldValue(field).length;
  }

  private insertArchipelagoText(field: ArchipelagoTitleField, text: string): void {
    const value = this.getArchipelagoFieldValue(field);
    const caret = Phaser.Math.Clamp(this.archipelagoCarets[field], 0, value.length);
    const available = Math.max(0, this.getArchipelagoFieldMaxLength(field) - value.length);
    const inserted = text.slice(0, available);
    this.setArchipelagoFieldValue(
      field,
      `${value.slice(0, caret)}${inserted}${value.slice(caret)}`,
    );
    this.archipelagoCarets[field] = caret + inserted.length;
    this.refreshArchipelagoTitleText();
  }

  private deleteArchipelagoText(field: ArchipelagoTitleField, direction: -1 | 1): void {
    const value = this.getArchipelagoFieldValue(field);
    const caret = Phaser.Math.Clamp(this.archipelagoCarets[field], 0, value.length);
    if (direction < 0 && caret > 0) {
      this.setArchipelagoFieldValue(field, `${value.slice(0, caret - 1)}${value.slice(caret)}`);
      this.archipelagoCarets[field] = caret - 1;
    } else if (direction > 0 && caret < value.length) {
      this.setArchipelagoFieldValue(field, `${value.slice(0, caret)}${value.slice(caret + 1)}`);
    }
    this.refreshArchipelagoTitleText();
  }

  private moveArchipelagoCaret(field: ArchipelagoTitleField, direction: -1 | 1): void {
    this.archipelagoCarets[field] += direction;
    this.clampArchipelagoCaret(field);
    this.refreshArchipelagoTitleText();
  }

  private setArchipelagoCaretFromPointer(field: ArchipelagoTitleField, pointerX: number): void {
    const textObject =
      field === 'serverUrl'
        ? this.archipelagoServerUrlText
        : field === 'slotName'
          ? this.archipelagoSlotNameText
          : this.archipelagoPasswordText;
    const bounds = textObject?.getBounds();
    if (!bounds) {
      this.syncArchipelagoCaretToValue(field);
      return;
    }
    const prefixLength =
      `${this.archipelagoFocusedControl === field ? '> ' : '  '}${field === 'serverUrl' ? 'Server' : field === 'slotName' ? 'Slot' : 'Password'}: `
        .length;
    const charWidth = 8.4;
    const textLeft = bounds.x + 12 + prefixLength * charWidth;
    this.archipelagoCarets[field] = Math.round((pointerX - textLeft) / charWidth);
    this.clampArchipelagoCaret(field);
    this.refreshArchipelagoTitleText();
  }

  private refreshArchipelagoTitleText(): void {
    const renderField = (field: ArchipelagoTitleField, label: string, value: string): string => {
      const selected = this.archipelagoFocusedControl === field;
      const displayValue = field === 'password' ? '*'.repeat(value.length) : value;
      const caret = Phaser.Math.Clamp(this.archipelagoCarets[field], 0, displayValue.length);
      const displayWithCaret = selected
        ? `${displayValue.slice(0, caret)}|${displayValue.slice(caret)}`
        : displayValue;
      return `${selected ? '> ' : '  '}${label}: ${displayWithCaret}`;
    };
    this.archipelagoServerUrlText?.setText(
      renderField('serverUrl', 'Server', this.archipelagoServerUrl),
    );
    this.archipelagoSlotNameText?.setText(
      renderField('slotName', 'Slot', this.archipelagoSlotName),
    );
    this.archipelagoPasswordText?.setText(
      renderField('password', 'Password', this.archipelagoPassword),
    );
    this.archipelagoStatusText?.setText(
      `Status: ${this.archipelagoStatus}${
        this.archipelagoRunSave
          ? ` | Checked ${this.archipelagoRunSave.checkedLocationIds.length}/5`
          : ''
      }`,
    );
    this.archipelagoLogText?.setText(this.archipelagoLogLines.slice(-4).join('\n'));
    this.setTitleButtonSelected(
      this.archipelagoConnectButton,
      this.archipelagoFocusedControl === 'connect',
    );
    this.setTitleButtonSelected(
      this.archipelagoDisconnectButton,
      this.archipelagoFocusedControl === 'disconnect',
    );
    this.setTitleButtonSelected(
      this.archipelagoBackButton,
      this.archipelagoFocusedControl === 'back',
    );
  }

  private connectArchipelagoFromTitle(): void {
    const config = {
      serverUrl: this.archipelagoServerUrl.trim(),
      slotName: this.archipelagoSlotName.trim(),
      password: this.archipelagoPassword.trim() || undefined,
    };
    this.archipelagoStorage.saveConnection(config);
    this.archipelagoClient.connect(config);
  }

  private disconnectArchipelagoFromTitle(): void {
    this.archipelagoClient.disconnect();
  }

  private appendArchipelagoLog(message: string): void {
    const trimmed = message.trim();
    if (!trimmed) return;
    this.archipelagoLogLines.push(trimmed);
    while (this.archipelagoLogLines.length > 20) {
      this.archipelagoLogLines.shift();
    }
    this.refreshArchipelagoTitleText();
  }

  private handleArchipelagoStatus(status: ArchipelagoConnectionStatus, message?: string): void {
    this.archipelagoStatus = status;
    if (status !== 'connected') {
      this.archipelagoModeActive = false;
      this.setFlag('archipelago.modeActive', false);
    }
    if (message) {
      this.appendArchipelagoLog(message);
    }
    this.refreshArchipelagoTitleText();
  }

  private handleArchipelagoConnected(details: ArchipelagoConnectionDetails): void {
    this.archipelagoModeActive = true;
    this.setFlag('archipelago.modeActive', true);
    this.archipelagoRunSave = this.archipelagoStorage.loadRun({
      serverUrl: this.archipelagoServerUrl,
      slotName: this.archipelagoSlotName,
      seedName: details.seedName,
      team: details.team,
      slot: details.slot,
    });
    const mergedCheckedLocationIds = [
      ...new Set([...this.archipelagoRunSave.checkedLocationIds, ...details.checkedLocationIds]),
    ];
    this.archipelagoRunSave = {
      ...this.archipelagoRunSave,
      seedName: details.seedName,
      team: details.team,
      slot: details.slot,
      checkedLocationIds: mergedCheckedLocationIds,
    };
    this.archipelagoCheckTracker.setGoalCheckKey(
      typeof details.slotData?.goal === 'string'
        ? details.slotData.goal
        : AP_PHASE_2_GOAL_CHECK_KEY,
    );
    const enabledAchievementKeys = details.slotData?.enabledAchievementLocationKeys;
    this.achievementEnabledApKeys = new Set(
      Array.isArray(enabledAchievementKeys)
        ? enabledAchievementKeys.filter((key): key is string => typeof key === 'string')
        : getApAchievementDefinitions(ACHIEVEMENT_DEFINITIONS).map((definition) =>
            achievementLocationKey(definition.id),
          ),
    );
    this.achievementGoalPercentage = Math.max(
      1,
      Math.min(100, Number(details.slotData?.achievementGoalPercentage) || 60),
    );
    this.deathLinkMode = Number(details.slotData?.deathLink) === 1 ? 'soft' : 'off';
    this.archipelagoClient.setDeathLinkEnabled(this.deathLinkMode !== 'off');
    const importedAchievements = this.achievementManager.reconcileApProgress(
      new Set(mergedCheckedLocationIds),
      (id) => AP_LOCATION_BY_KEY[achievementLocationKey(id)]?.id,
    );
    if (importedAchievements.length) this.skillTree?.getOverlay().refreshAchievements();
    this.archipelagoCheckTracker.hydrate(this.archipelagoRunSave);
    this.backfillArchipelagoDurableRewards();
    if (!this.titleVisible) {
      this.backfillArchipelagoAchievementScore();
      this.archipelagoCheckTracker.reconcileCurrentState(this.snakeGame);
    }
    this.saveArchipelagoRunState();
    this.archipelagoClient.sendLocationChecks(this.archipelagoRunSave.checkedLocationIds);
    this.submitPendingAchievementChecks();
    this.evaluateAchievementApGoal();
    this.archipelagoClient.sync();
    this.appendArchipelagoLog('Connected to Archipelago.');
  }

  private handleArchipelagoCheck(locationId: number, locationName: string): void {
    const current = this.ensureArchipelagoRunSave();
    current.checkedLocationIds = [...new Set([...current.checkedLocationIds, locationId])];
    this.saveArchipelagoRunState();
    this.archipelagoClient.sendLocationChecks([locationId]);
    const message = `Checked: ${locationName}`;
    this.appendArchipelagoLog(message);
    this.showQuestHintPopup(message, '#5dd6a2');
  }

  private handleArchipelagoGoalComplete(): void {
    const current = this.ensureArchipelagoRunSave();
    if (current.completedGoal) {
      return;
    }
    current.completedGoal = true;
    this.saveArchipelagoRunState();
    this.archipelagoClient.sendGoalComplete();
    this.appendArchipelagoLog('Goal complete.');
  }

  private handleArchipelagoReceivedItem(item: ArchipelagoReceivedItem): void {
    const current = this.ensureArchipelagoRunSave();
    if (item.index <= current.lastReceivedItemIndex) {
      const seeded = this.persistArchipelagoDurableReward(
        getArchipelagoDurableReward(item.itemId),
        item.index,
      );
      if (seeded) {
        this.backfillArchipelagoDurableRewards();
        this.saveArchipelagoRunState();
        this.appendArchipelagoLog(`Synced AP reward: ${item.itemName}`);
      }
      this.appendArchipelagoLog(`Skipped duplicate item: ${item.itemName}`);
      return;
    }
    current.lastReceivedItemIndex = item.index;
    const result = applyArchipelagoReceivedItem(this.snakeGame, item);
    this.persistArchipelagoDurableReward(result.durableReward, item.index);
    if (result.trapId) {
      this.archipelagoTrapQueue.push(result.trapId);
      this.flushArchipelagoTrapQueue();
    }
    this.archipelagoCheckTracker.reconcileCurrentState(this.snakeGame);
    this.saveArchipelagoRunState();
    const source = item.playerName ? ` from ${item.playerName}` : '';
    const message = `Received ${item.itemName}${source}`;
    this.appendArchipelagoLog(`${message}. ${result.message}`);
    this.showQuestHintPopup(
      `${message}\n${result.message}`,
      result.applied ? '#9ad1ff' : '#ffd166',
    );
    this.isDirty = true;
  }

  private markArchipelagoCheckByKey(key: string | undefined): boolean {
    if (!this.archipelagoModeActive || !key) {
      return false;
    }
    this.archipelagoCheckTracker.markChecked(key);
    this.saveArchipelagoRunState();
    return true;
  }

  private isArchipelagoCheckCompleteByKey(key: string | undefined): boolean {
    if (!this.archipelagoModeActive || !key) {
      return false;
    }
    const location = AP_LOCATION_BY_KEY[key];
    if (!location) {
      return false;
    }
    const current = this.ensureArchipelagoRunSave();
    return current.checkedLocationIds.includes(location.id);
  }

  private persistArchipelagoDurableReward(
    reward: ArchipelagoDurableReward | undefined,
    itemIndex: number,
  ): boolean {
    if (!reward) {
      return false;
    }
    const current = this.ensureArchipelagoRunSave();
    if (current.receivedDurableItemIndices.includes(itemIndex)) {
      return false;
    }
    current.receivedDurableItemIndices = [...current.receivedDurableItemIndices, itemIndex].sort(
      (a, b) => a - b,
    );
    const count = Math.max(1, Math.floor(reward.count));
    if (reward.kind === 'inventory') {
      current.receivedDurableRewards.inventory[reward.id] =
        (current.receivedDurableRewards.inventory[reward.id] ?? 0) + count;
    } else if (reward.kind === 'card') {
      current.receivedDurableRewards.cards[reward.id] =
        (current.receivedDurableRewards.cards[reward.id] ?? 0) + count;
    } else {
      current.receivedDurableRewards.artifacts = [
        ...new Set([...current.receivedDurableRewards.artifacts, reward.id]),
      ];
    }
    return true;
  }

  private backfillArchipelagoDurableRewards(): void {
    if (!this.snakeGame || !this.archipelagoModeActive || !this.archipelagoRunSave) {
      return;
    }
    const applied = this.snakeGame.ensureArchipelagoDurableRewards(
      this.archipelagoRunSave.receivedDurableRewards,
    );
    const totalApplied = applied.inventory + applied.cards + applied.artifacts;
    if (totalApplied <= 0) {
      return;
    }
    this.appendArchipelagoLog(
      `Backfilled AP rewards: ${applied.inventory} items, ${applied.cards} cards, ${applied.artifacts} artifacts.`,
    );
    this.isDirty = true;
  }

  private backfillArchipelagoAchievementScore(): void {
    if (!this.archipelagoModeActive || !this.archipelagoRunSave) return;
    const checked = new Set(this.archipelagoRunSave.checkedLocationIds);
    const alreadyRewarded = new Set(this.archipelagoRunSave.rewardedAchievementIds);
    const pending = ACHIEVEMENT_DEFINITIONS.filter((definition) => {
      const location = AP_LOCATION_BY_KEY[achievementLocationKey(definition.id)];
      return location && checked.has(location.id) && !alreadyRewarded.has(definition.id);
    });
    if (!pending.length) return;

    const reward = pending.reduce(
      (total, definition) => total + getAchievementReward(definition),
      0,
    );
    this.archipelagoRunSave.rewardedAchievementIds = [
      ...alreadyRewarded,
      ...pending.map((definition) => definition.id),
    ];
    this.addScoreDirect(reward);
    this.saveArchipelagoRunState();
    this.appendArchipelagoLog(
      `Backfilled ${pending.length} achievement reward${pending.length === 1 ? '' : 's'} (+${reward} score).`,
    );
  }

  private markArchipelagoInventoryItem(itemId: string): boolean {
    return this.markArchipelagoCheckByKey(AP_ITEM_LOCATION_KEY_BY_ITEM_ID[itemId]);
  }

  private markArchipelagoCard(cardId: CardId): boolean {
    return this.markArchipelagoCheckByKey(AP_CARD_LOCATION_KEY_BY_CARD_ID[cardId]);
  }

  private markArchipelagoArtifact(artifactId: string): boolean {
    return this.markArchipelagoCheckByKey(AP_ARTIFACT_LOCATION_KEY_BY_ARTIFACT_ID[artifactId]);
  }

  private drainArchipelagoLocalRewardChecks(): void {
    for (const check of this.snakeGame.drainArchipelagoLocalRewardChecks()) {
      if (check.kind === 'item') {
        this.markArchipelagoInventoryItem(check.id);
      } else if (check.kind === 'card') {
        this.markArchipelagoCard(check.id as CardId);
      } else {
        this.markArchipelagoArtifact(check.id);
      }
    }
  }

  private isArchipelagoTrapSafeNow(): boolean {
    return (
      this.archipelagoModeActive &&
      this.getGameMode() === 'action' &&
      !this.paused &&
      !this.deathCutscene
    );
  }

  private flushArchipelagoTrapQueue(): void {
    if (!this.isArchipelagoTrapSafeNow()) {
      return;
    }
    while (this.archipelagoTrapQueue.length > 0 && this.isArchipelagoTrapSafeNow()) {
      const trapId = this.archipelagoTrapQueue.shift()!;
      if (this.snakeGame.spawnArchipelagoTrap(trapId)) {
        const label =
          trapId === 'freak-dennis'
            ? 'Freak Dennis'
            : trapId === 'freaker-dennis'
              ? 'Freaker Dennis'
              : 'Jason Statham';
        const message = `${label} has entered the multiworld.`;
        this.appendArchipelagoLog(message);
        this.showQuestHintPopup(message, '#ff8fb3');
      }
    }
  }

  private ensureArchipelagoRunSave(): ArchipelagoRunSaveData {
    if (!this.archipelagoRunSave) {
      this.archipelagoRunSave = this.archipelagoStorage.loadRun({
        serverUrl: this.archipelagoServerUrl,
        slotName: this.archipelagoSlotName,
      });
      this.archipelagoCheckTracker.hydrate(this.archipelagoRunSave);
    }
    return this.archipelagoRunSave;
  }

  private saveArchipelagoRunState(): void {
    if (!this.archipelagoRunSave) return;
    const trackerState = this.archipelagoCheckTracker.snapshot();
    this.archipelagoRunSave = {
      ...this.archipelagoRunSave,
      checkedLocationIds: trackerState.checkedLocationIds,
      completedGoal: trackerState.completedGoal || this.archipelagoRunSave.completedGoal,
    };
    this.archipelagoStorage.saveRun(this.archipelagoRunSave);
    this.refreshArchipelagoTitleText();
  }

  private playRuntimeSoundCue(soundId: string): void {
    if (soundId === 'death') {
      this.juice.gameOver();
      return;
    }
    if (soundId === 'quest.completed') {
      this.juice.questCompleted();
    }
  }

  private applyTitleResolutionSetting(id: ResolutionSettingId): void {
    saveResolutionSetting(id);
    this.titleMessageText?.setText('Resolution saved. Reloading...');
    this.time.delayedCall(120, () => window.location.reload());
  }

  private toggleTitleDlss5Setting(): void {
    if (!isDlss5Supported()) {
      return;
    }

    const current = loadDlss5Settings();
    saveDlss5Settings({ enabled: !current.enabled });
    this.dlss5PresentationProcessor.reset();
    if (current.enabled) {
      this.updateDlss5Reconstruction(false);
    }
    this.refreshTitleDlss5Text();
  }

  private refreshTitleDlss5Text(): void {
    const supported = isDlss5Supported();
    const enabled = supported && loadDlss5Settings().enabled;
    this.titleDlss5CurrentText?.setText(`Current: ${enabled ? 'ON' : 'OFF'}`);
    const text = this.titleDlss5ToggleButton?.getData('titleLabelText') as
      | Phaser.GameObjects.Text
      | undefined;
    text?.setText(enabled ? 'Disable DLSS 5' : 'Enable DLSS 5');
    this.setTitleButtonSelected(this.titleDlss5ToggleButton, enabled);
    if (text) {
      text.setText(enabled ? 'Disable DLSS 5 *' : 'Enable DLSS 5');
    }
  }

  private startTitleTweens(
    title: Phaser.GameObjects.Text,
    subtitle: Phaser.GameObjects.Text,
    glint: Phaser.GameObjects.Rectangle,
    dennisPulse: Phaser.GameObjects.Arc,
    angelGlow: Phaser.GameObjects.Arc,
    smokeWisps: Phaser.GameObjects.Arc[],
    titleRays: Phaser.GameObjects.Rectangle[],
    sparkles: Phaser.GameObjects.Rectangle[],
    comets: Phaser.GameObjects.Rectangle[],
    birds: Phaser.GameObjects.Text[],
    embers: Phaser.GameObjects.Arc[],
    crownBurst: Phaser.GameObjects.Star,
  ): void {
    this.tweens.add({
      targets: title,
      y: title.y - 3,
      duration: 1800,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: subtitle,
      alpha: 0.72,
      duration: 760,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: glint,
      alpha: 0.85,
      x: glint.x + 18,
      y: glint.y - 20,
      duration: 900,
      delay: 400,
      yoyo: true,
      repeat: -1,
      repeatDelay: 900,
      ease: 'Cubic.easeInOut',
    });
    this.tweens.add({
      targets: dennisPulse,
      alpha: 0.26,
      scale: 1.45,
      duration: 1400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    this.tweens.add({
      targets: angelGlow,
      alpha: 0.18,
      scale: 1.25,
      duration: 1600,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
    smokeWisps.forEach((wisp, index) => {
      this.tweens.add({
        targets: wisp,
        y: wisp.y - 22 - index * 4,
        x: wisp.x + (index % 2 === 0 ? -10 : 12),
        alpha: 0.02,
        scale: 1.8,
        duration: 1800 + index * 260,
        repeat: -1,
        yoyo: true,
        ease: 'Sine.easeInOut',
      });
    });
    titleRays.forEach((ray, index) => {
      this.tweens.add({
        targets: ray,
        alpha: index === 2 ? 0.32 : 0.24,
        scaleX: 1.28,
        duration: 900 + index * 220,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });
    sparkles.forEach((sparkle, index) => {
      this.tweens.add({
        targets: sparkle,
        alpha: 0.95,
        scale: 1.8,
        angle: 180,
        duration: 520 + index * 90,
        delay: index * 180,
        yoyo: true,
        repeat: -1,
        repeatDelay: 300,
        ease: 'Cubic.easeInOut',
      });
    });
    comets.forEach((comet, index) => {
      this.tweens.add({
        targets: comet,
        x: comet.x + 120,
        y: comet.y - 34,
        alpha: 0.9,
        duration: 1200 + index * 360,
        delay: 600 + index * 900,
        yoyo: true,
        repeat: -1,
        repeatDelay: 1400,
        ease: 'Cubic.easeInOut',
      });
    });
    birds.forEach((bird, index) => {
      this.tweens.add({
        targets: bird,
        x: bird.x + (index === 2 ? -140 : 170),
        y: bird.y - 18 + index * 5,
        alpha: 0.72,
        duration: 4200 + index * 600,
        delay: index * 500,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    });
    embers.forEach((ember, index) => {
      this.tweens.add({
        targets: ember,
        y: ember.y - 14,
        alpha: 0.95,
        scale: 1.8,
        duration: 580 + index * 80,
        yoyo: true,
        repeat: -1,
        repeatDelay: 140,
        ease: 'Sine.easeInOut',
      });
    });
    this.tweens.add({
      targets: crownBurst,
      alpha: 0.38,
      angle: 360,
      scale: 1.35,
      duration: 1500,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private drawTitleArtwork(g: Phaser.GameObjects.Graphics, width: number, height: number): void {
    g.fillGradientStyle(0x18294a, 0x18294a, 0x6e7fa2, 0x283958, 1);
    g.fillRect(0, 0, width, height);

    g.fillStyle(0xf8fbff, 0.9);
    for (const star of [
      [58, 42],
      [92, 86],
      [180, 58],
      [244, 122],
      [474, 72],
      [612, 46],
      [708, 116],
      [664, 168],
    ] as const) {
      g.fillRect(star[0], star[1], 2, 2);
      g.fillRect(star[0] - 1, star[1] + 1, 4, 1);
    }
    g.fillStyle(0xc8d8ff, 0.22);
    g.fillRect(0, 150, width, 8);
    g.fillRect(0, 176, width, 5);

    g.fillStyle(0xd8e6ff, 0.82);
    g.fillTriangle(width - 152, 34, width - 122, 92, width - 186, 92);
    g.fillStyle(0xffffff, 0.28);
    g.fillCircle(width - 154, 76, 46);
    g.lineStyle(3, 0xfff4cf, 0.82);
    g.strokeCircle(width - 154, 76, 30);
    g.fillStyle(0xfff4cf, 0.78);
    g.fillTriangle(width - 154, 45, width - 168, 78, width - 140, 78);
    g.fillRect(width - 158, 78, 8, 42);
    g.lineStyle(2, 0xfff4cf, 0.6);
    g.beginPath();
    g.moveTo(width - 184, 102);
    g.lineTo(width - 198, 126);
    g.moveTo(width - 124, 102);
    g.lineTo(width - 110, 126);
    g.strokePath();

    g.fillStyle(0x4b5973, 1);
    g.fillTriangle(0, 256, 120, 118, 260, 256);
    g.fillTriangle(142, 268, 308, 96, 468, 268);
    g.fillTriangle(390, 264, 566, 124, 768, 264);
    g.fillStyle(0xcbd7e8, 0.95);
    g.fillTriangle(308, 96, 270, 138, 346, 138);
    g.fillTriangle(566, 124, 528, 156, 606, 156);
    g.fillTriangle(120, 118, 92, 152, 148, 152);
    g.lineStyle(2, 0x31415c, 0.8);
    for (const ridge of [
      [72, 214, 132, 158],
      [226, 230, 312, 142],
      [484, 226, 568, 154],
    ] as const) {
      g.beginPath();
      g.moveTo(ridge[0], ridge[1]);
      g.lineTo(ridge[2], ridge[3]);
      g.strokePath();
    }

    g.fillStyle(0x5e7f58, 1);
    g.fillEllipse(width / 2, 326, 860, 190);
    g.fillStyle(0x426143, 1);
    g.fillEllipse(width / 2 + 20, 370, 880, 170);
    g.lineStyle(3, 0x2d5538, 0.55);
    for (const path of [
      [190, 362, 262, 336, 360, 326],
      [508, 370, 452, 346, 390, 326],
      [560, 384, 636, 372, 718, 346],
    ] as const) {
      g.beginPath();
      g.moveTo(path[0], path[1]);
      g.lineTo(path[2], path[3]);
      g.lineTo(path[4], path[5]);
      g.strokePath();
    }
    g.fillStyle(0x2d4d37, 1);
    g.fillRect(0, 390, width, 186);

    const village = (x: number, y: number, scale = 1) => {
      g.fillStyle(0x6e4528, 1);
      g.fillRect(x, y, 22 * scale, 16 * scale);
      g.fillRect(x + 32 * scale, y + 8 * scale, 18 * scale, 12 * scale);
      g.fillRect(x + 58 * scale, y + 2 * scale, 14 * scale, 17 * scale);
      g.fillStyle(0xb85b35, 1);
      g.fillTriangle(x - 3 * scale, y, x + 11 * scale, y - 12 * scale, x + 25 * scale, y);
      g.fillTriangle(
        x + 29 * scale,
        y + 8 * scale,
        x + 41 * scale,
        y - 2 * scale,
        x + 53 * scale,
        y + 8 * scale,
      );
      g.fillTriangle(
        x + 55 * scale,
        y + 2 * scale,
        x + 65 * scale,
        y - 8 * scale,
        x + 75 * scale,
        y + 2 * scale,
      );
      g.fillStyle(0xffe9a8, 1);
      g.fillRect(x + 7 * scale, y + 6 * scale, 5 * scale, 5 * scale);
      g.fillRect(x + 63 * scale, y + 8 * scale, 4 * scale, 5 * scale);
      g.lineStyle(1, 0xcab07a, 0.8);
      g.beginPath();
      g.moveTo(x + 10 * scale, y + 20 * scale);
      g.lineTo(x + 42 * scale, y + 26 * scale);
      g.lineTo(x + 68 * scale, y + 21 * scale);
      g.strokePath();
    };
    village(170, 326, 1.1);
    village(506, 340, 0.95);
    g.fillStyle(0xe8d69b, 0.95);
    for (const torch of [
      [156, 348],
      [252, 350],
      [496, 362],
      [580, 358],
    ] as const) {
      g.fillRect(torch[0], torch[1], 3, 12);
      g.fillStyle(0xffa84d, 0.9);
      g.fillRect(torch[0] - 2, torch[1] - 5, 7, 5);
      g.fillStyle(0xe8d69b, 0.95);
    }

    g.fillStyle(0x4e1984, 0.52);
    g.fillCircle(width / 2 + 34, 314, 70);
    g.fillCircle(width / 2 + 12, 288, 46);
    g.fillCircle(width / 2 + 66, 292, 36);
    g.fillStyle(0x8a3dff, 0.24);
    g.fillCircle(width / 2 + 28, 312, 112);
    g.fillStyle(0x1e102b, 1);
    g.fillRect(width / 2 + 18, 284, 28, 50);
    g.fillStyle(0xe8ccff, 0.9);
    g.fillRect(width / 2 + 24, 294, 4, 4);
    g.fillRect(width / 2 + 36, 294, 4, 4);
    g.lineStyle(2, 0xa060ff, 0.42);
    for (const plume of [
      [378, 300, 350, 254],
      [408, 288, 414, 232],
      [432, 304, 470, 258],
    ] as const) {
      g.beginPath();
      g.moveTo(plume[0], plume[1]);
      g.lineTo(plume[2], plume[3]);
      g.strokePath();
    }

    g.fillStyle(0x1c2630, 1);
    g.fillTriangle(0, 402, 224, 312, 424, 576);
    g.fillStyle(0x11191f, 1);
    g.fillTriangle(0, 444, 230, 332, 352, 576);
    g.fillStyle(0x33404a, 1);
    g.fillRect(0, 482, 300, 94);
    g.fillStyle(0x56636e, 1);
    g.fillRect(34, 482, 18, 8);
    g.fillRect(76, 468, 26, 8);
    g.fillRect(128, 484, 20, 8);
    g.fillRect(206, 454, 30, 8);
    g.fillStyle(0x22303a, 1);
    g.fillRect(12, 536, 72, 10);
    g.fillRect(98, 524, 116, 9);

    g.lineStyle(12, 0x203d24, 1);
    g.beginPath();
    g.moveTo(74, 430);
    g.lineTo(102, 414);
    g.lineTo(136, 420);
    g.lineTo(160, 404);
    g.strokePath();
    g.lineStyle(6, 0x6fbf73, 1);
    g.beginPath();
    g.moveTo(74, 430);
    g.lineTo(102, 414);
    g.lineTo(136, 420);
    g.lineTo(160, 404);
    g.strokePath();
    g.fillStyle(0x6fbf73, 1);
    g.fillRect(158, 392, 24, 18);
    g.fillStyle(0x356a3a, 1);
    g.fillRect(82, 424, 10, 6);
    g.fillRect(112, 414, 10, 6);
    g.fillRect(144, 414, 10, 6);
    g.fillStyle(0xf8ffef, 1);
    g.fillRect(173, 397, 4, 4);
    g.fillStyle(0xcfa77a, 1);
    g.fillRect(162, 384, 16, 8);
    g.fillStyle(0x7a4b2a, 1);
    g.fillRect(160, 392, 20, 4);
    g.lineStyle(4, 0xe6edf7, 1);
    g.beginPath();
    g.moveTo(170, 395);
    g.lineTo(206, 360);
    g.strokePath();
    g.fillStyle(0xe6edf7, 1);
    g.fillTriangle(206, 360, 210, 374, 194, 366);
    g.fillStyle(0x8fb7ff, 0.8);
    g.fillRect(200, 358, 5, 5);
    g.fillRect(192, 366, 4, 4);
  }

  private isModalPopupVisible(): boolean {
    return Boolean(
      this.closeComputerTerminal ||
      this.phone?.isOpen() ||
      this.questPopup?.isVisible() ||
      this.choicePopupVisible ||
      this.datingScenePopup?.isVisible() ||
      this.skillTree?.isOverlayVisible() ||
      this.cardGameContainer ||
      this.archaeologySession ||
      this.arcadeSnakeRenderer?.isOpen(),
    );
  }

  get acceptedQuests(): string[] {
    return this.snakeGame.getAcceptedQuestIds();
  }

  getAllQuests(): Quest[] {
    return this.snakeGame.getAllQuests();
  }

  getAcceptedQuestList(): Quest[] {
    return this.snakeGame.getAcceptedQuests();
  }

  getDatingCandidateViews(): DatingCandidateView[] {
    return this.snakeGame.getDatingCandidateViews();
  }

  getQuestMapMarkers() {
    const markers = this.snakeGame.getQuestMapMarkers();
    const pin = this.getFlag<Destination>('ui.signpostPin');
    return pin
      ? [...markers, { ...pin, questId: 'signpost', kind: 'target' as const, color: 0xffc279 }]
      : markers;
  }

  getQuestObjectiveSummaries(questId: string): QuestObjectiveSummary[] {
    return this.snakeGame.getQuestObjectiveSummaries(questId);
  }

  getActiveQuestMarkerQuestId(): string | undefined {
    return this.snakeGame.getActiveQuestMarkerQuestId();
  }

  setActiveQuestMarkerQuestId(questId: string): boolean {
    if (this.sceneClient) {
      void this.submitRemote({
        type: 'questAction',
        action: 'track',
        questId,
        playerId: this.snakeGame.getLocalPlayerId(),
      });
      return true;
    }
    const ok = this.snakeGame.setActiveQuestMarkerQuestId(questId);
    if (ok) {
      this.showQuestHintPopup('Quest marker updated.', '#9ad1ff');
    }
    return ok;
  }

  getStarforgedPauseMenuLines(): readonly string[] {
    if (!this.getFlag<boolean>('starforged.active')) {
      return [];
    }
    const lines = this.getFlag<string[]>('starforged.pauseMenuLines');
    return Array.isArray(lines) ? lines : [];
  }

  getAtmospherePauseMenuView(): ResolvedAtmosphereView {
    return this.snakeGame.getAtmosphereForRoom(this.snakeGame.getCurrentRoom());
  }

  getFactionCards(): FactionCardView[] {
    return this.snakeGame.getFactionCards();
  }

  getKarmaView(): KarmaView {
    return this.snakeGame.getKarmaView();
  }

  getPeopleJournalView(): ActorJournalEntry[] {
    return this.snakeGame.getPeopleJournalView();
  }

  getPlayerCivicOfficeSummaries(): CivicOfficeSummary[] {
    return this.snakeGame.getPlayerCivicOfficeSummaries();
  }

  getAnimalCompanionViews(): AnimalCompanionView[] {
    return this.snakeGame.getAnimalCompanions();
  }

  feedAnimalCompanion(companionId: string): boolean {
    if (this.sceneClient) {
      void this.submitRemote({
        type: 'companionAction',
        action: 'feed',
        companionId,
        playerId: this.snakeGame.getLocalPlayerId(),
      }).then((result) => {
        if (result.message)
          this.showQuestHintPopup(
            result.message ?? 'Unavailable.',
            result.ok ? '#5dd6a2' : '#ff8f8f',
          );
      });
      return true;
    }
    const result = this.snakeGame.feedAnimalCompanionById(companionId);
    const head = this.tileToWorld(this.snakeGame.getSnakeBody()[0] ?? null);
    if (result.ok) {
      if (result.milestone) this.juice.animalBond(head.x, head.y);
      else this.juice.animalFed(head.x, head.y);
    } else {
      this.juice.animalHuntFail(head.x, head.y);
    }
    this.showQuestHintPopup(result.message ?? 'Unavailable.', result.ok ? '#5dd6a2' : '#ff8f8f');
    return result.ok;
  }

  releaseAnimalCompanion(companionId: string): boolean {
    if (this.sceneClient) {
      void this.submitRemote({
        type: 'companionAction',
        action: 'release',
        companionId,
        playerId: this.snakeGame.getLocalPlayerId(),
      }).then((result) => {
        if (result.message) this.showQuestHintPopup(result.message, '#ffd166');
      });
      return true;
    }
    const result = this.snakeGame.releaseAnimalCompanion(companionId);
    const head = this.tileToWorld(this.snakeGame.getSnakeBody()[0] ?? null);
    if (result.ok) this.juice.animalStartled(head.x, head.y);
    this.showQuestHintPopup(result.message ?? 'Unavailable.', result.ok ? '#ffd166' : '#ff8f8f');
    return result.ok;
  }

  getArtifactViews() {
    return this.snakeGame.getArtifactViews();
  }

  getManeuverState() {
    return this.snakeGame.getManeuverState();
  }

  equipManeuver(
    id: ManeuverId,
  ):
    | { ok: boolean; message: string; color: string }
    | Promise<{ ok: boolean; message: string; color: string }> {
    if (this.sceneClient)
      return this.submitRemote({
        type: 'maneuverAction',
        action: 'equip',
        id,
        playerId: this.snakeGame.getLocalPlayerId(),
      }).then((result) => ({
        ok: result.ok,
        message: result.message ?? result.reason ?? 'Maneuver updated.',
        color: result.ok ? '#5dd6a2' : '#ff8f8f',
      }));
    const result = this.snakeGame.equipManeuver(id);
    getDebugBus()?.emit({
      type: result.ok ? 'maneuver.equipped' : 'maneuver.equip_failed',
      category: 'progression',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.snakeGame.getCurrentRoom().id,
      data: {
        maneuverId: id,
        ok: result.ok,
        message: result.message,
      },
    });
    return result;
  }

  getCardCollectionForMenu(): CardCollection {
    return this.getCardCollection();
  }

  getWardContractsForMenu(): Partial<Record<WardDeathSource, number>> {
    return this.snakeGame.getWardContracts();
  }

  getQuestSubtasks(questId: string): string[] {
    return this.snakeGame.getQuestSubtasks(questId);
  }

  get offeredQuest(): Quest | null {
    return this.snakeGame.getOfferedQuest();
  }

  get inventory(): InventorySystem {
    return this.snakeGame.getInventory();
  }

  // Equips an item by id from the menu and applies effects
  async cookRecipe(recipeId: string): Promise<{ ok: boolean; message: string; color?: string }> {
    if (!this.sceneClient) return this.snakeGame.cookRecipe(recipeId);
    const result = await this.submitRemote({
      type: 'inventoryAction',
      action: 'cook',
      recipeId,
      playerId: this.snakeGame.getLocalPlayerId(),
    });
    return {
      ok: result.ok,
      message: result.message ?? result.reason ?? 'Cooking finished.',
      color: result.color,
    };
  }

  equipItem(itemId: string): boolean | Promise<boolean> {
    if (this.sceneClient)
      return this.submitRemote({
        type: 'inventoryAction',
        action: 'equip',
        itemId,
        playerId: this.snakeGame.getLocalPlayerId(),
      }).then((result) => {
        if (result.ok) this.juice.equipmentEquip();
        return result.ok;
      });
    const item = getItem(itemId) as Item | undefined;
    if (!item || item.kind !== 'equipment') return false;
    if (this.snakeGame.getInventory().getItemCount(itemId) <= 0) return false;
    const success = this.snakeGame.getInventory().equip(item);
    if (success) {
      this.recordAchievementEvent({ type: 'equipment:equipped', itemId, slot: item.slot });
      this.applyEquipmentEffects();
      this.juice.equipmentEquip();
      getDebugBus()?.emit({
        type: 'equipment.equipped',
        category: 'game',
        verbosity: 'normal',
        scene: this.scene.key,
        roomId: this.snakeGame.getCurrentRoom().id,
        data: {
          itemId,
          itemName: item.name,
          slot: item.slot,
          equipped: Object.fromEntries(this.snakeGame.getInventory().getAllEquipped()),
        },
      });
    }
    return success;
  }

  useInventoryItem(
    itemId: string,
  ):
    | { ok: boolean; message: string; color?: string }
    | Promise<{ ok: boolean; message: string; color?: string }> {
    if (this.sceneClient)
      return this.submitRemote({
        type: 'useItem',
        itemId,
        playerId: this.snakeGame.getLocalPlayerId(),
      }).then(async (result) => {
        if (
          result.ok &&
          (CROPS.some((crop) => crop.seedItemId === itemId) ||
            (FARM_TOOLS.some((tool) => tool.id === itemId) && itemId !== 'farm-water-refill') ||
            itemId === 'garden-watering-can' ||
            itemId === 'garden-fertilizer')
        ) {
          await this.submitRemote({
            type: 'playerInteraction',
            mode: 'manual',
            playerId: this.snakeGame.getLocalPlayerId(),
          });
        }
        return {
          ok: result.ok,
          message:
            result.message ?? result.reason ?? (result.ok ? 'Item used.' : 'Cannot use item.'),
          color: result.color,
        };
      });
    if (itemId === PERSONAL_COMPUTER_ITEM_ID) {
      const result = this.snakeGame.placeHomeComputer();
      if (result.ok) {
        this.gameSession.refreshSnapshot();
        this.isDirty = true;
      }
      return result;
    }
    const result = this.snakeGame.useInventoryItem(itemId);
    if (result.ok && this.snakeGame.getFarmTool() === itemId) {
      this.showQuestHintPopup(result.message, '#5dd6a2');
      this.gameSession.refreshSnapshot();
      this.isDirty = true;
    }
    if (result.ok) {
      if (result.consume !== false) this.recordAchievementEvent({ type: 'item:consumed', itemId });
      this.applyEquipmentEffects();
      this.setFlag('status.alchemyEffectsDirty', undefined);
    }
    getDebugBus()?.emit({
      type: result.ok ? 'item.consumed' : 'item.consume_failed',
      category: 'game',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.snakeGame.getCurrentRoom().id,
      data: {
        itemId,
        itemName: getItem(itemId)?.name ?? itemId,
        ok: result.ok,
        message: result.message,
      },
    });
    // Show "Locating..." feedback for locator items.
    if (result.ok && isLocatorItemId(itemId)) {
      this.showQuestHintPopup('Locating...', '#aec4ff');
    }
    return result;
  }

  // Unequip a slot and apply effects
  unequipSlot(slot: EquipmentSlot): boolean | Promise<boolean> {
    if (this.sceneClient)
      return this.submitRemote({
        type: 'inventoryAction',
        action: 'unequip',
        slot,
        playerId: this.snakeGame.getLocalPlayerId(),
      }).then((result) => {
        if (result.ok) this.juice.equipmentUnequip();
        return result.ok;
      });
    const success = this.snakeGame.getInventory().unequip(slot);
    if (success) {
      this.applyEquipmentEffects();
      this.juice.equipmentUnequip();
      getDebugBus()?.emit({
        type: 'equipment.unequipped',
        category: 'game',
        verbosity: 'normal',
        scene: this.scene.key,
        roomId: this.snakeGame.getCurrentRoom().id,
        data: {
          slot,
          equipped: Object.fromEntries(this.snakeGame.getInventory().getAllEquipped()),
        },
      });
    }
    return success;
  }

  private applyEquipmentEffects(): void {
    if (this.sceneClient) return;
    if (!this.snakeGame) return;
    const inv = this.snakeGame.getInventory();
    const equipped = inv.getAllEquipped();
    const totals = createRuntimeModifierTotals();
    const equipmentTotals = createRuntimeModifierTotals();
    const specialGameplay = this.snakeGame.getSpecialGameplayModifiers();
    this.skillTree.refreshSpecialDerivedStats(specialGameplay);

    for (const [, itemId] of equipped) {
      const item = getItem(itemId) as Item | undefined;
      applyRuntimeModifierSource(
        totals,
        item?.kind === 'equipment' ? (item as EquipableItem)?.modifiers : undefined,
        {
          countPhoenixAsItem: true,
        },
      );
      applyRuntimeModifierSource(
        equipmentTotals,
        item?.kind === 'equipment' ? (item as EquipableItem)?.modifiers : undefined,
        { countPhoenixAsItem: true },
      );
    }
    applyRuntimeModifierSource(totals, this.religionMods as EquipmentModifiers);
    applyRuntimeModifierSource(totals, this.backgroundMods as EquipmentModifiers);
    applyRuntimeModifierSource(totals, this.classMods as EquipmentModifiers);

    // Orange Juice speed boost
    const orangeJuiceSpeedBoost = this.getFlag<number>('status.orangeJuiceSpeedBoostTicks') ?? 0;
    const setProgressionSource = (
      id: string,
      category: 'background' | 'class' | 'faith' | 'equipment' | 'status',
      actionScalar: number,
      wardBonus: number,
      extraModifiers: CharacterCreationMods['derivedModifiers'] = [],
    ) =>
      this.skillTree.setDerivedStatSource({
        id,
        category,
        modifiers: [
          ...(actionScalar !== 1
            ? ([
                {
                  stat: 'actionStepIntervalScalar',
                  operation: 'multiply',
                  value: actionScalar,
                },
              ] as const)
            : []),
          ...(wardBonus !== 0
            ? ([{ stat: 'wardDuration', operation: 'add', value: wardBonus }] as const)
            : []),
          ...extraModifiers,
        ],
      });
    setProgressionSource(
      'equipment.loadout',
      'equipment',
      equipmentTotals.tickDelayScalar * this.snakeGame.getEntranceScalar(),
      equipmentTotals.invulnerabilityBonus,
    );
    setProgressionSource(
      'faith.identity',
      'faith',
      this.religionMods.tickDelayScalar ?? 1,
      this.religionMods.invulnerabilityBonus ?? 0,
      this.religionMods.derivedModifiers,
    );
    setProgressionSource(
      'background.identity',
      'background',
      this.backgroundMods.tickDelayScalar ?? 1,
      this.backgroundMods.invulnerabilityBonus ?? 0,
      this.backgroundMods.derivedModifiers,
    );
    setProgressionSource(
      'class.identity',
      'class',
      this.classMods.tickDelayScalar ?? 1,
      this.classMods.invulnerabilityBonus ?? 0,
      this.classMods.derivedModifiers,
    );
    setProgressionSource('status.orangeJuice', 'status', orangeJuiceSpeedBoost > 0 ? 0.75 : 1, 0);
    this.skillTree.setDerivedStatSource(
      getAlchemyDerivedStatSource(this.snakeGame.getAlchemyState().activeEffects),
    );
    this.skillTree.setDerivedStatSource(
      getSpellStatusSource(this.snakeGame.getSpellStatusEffects()),
    );
    if (orangeJuiceSpeedBoost > 0) {
      totals.tickDelayScalar *= 0.75;
    }
    totals.invulnerabilityBonus += specialGameplay.invulnerabilityTickBonus;

    // The shared resolver owns the complete speed scalar; clear legacy sources.
    this.skillTree.applyActionStepIntervalScalar(1, 'equipment:boots');
    this.skillTree.applyActionStepIntervalScalar(1, 'special:agility');
    this.skillTree.applyActionStepIntervalScalar(
      this.skillTree.getDerivedStat('actionStepIntervalScalar'),
      'derived:progression',
    );

    // Set equipment flags for game logic to combine with skill-based flags
    this.setFlag(
      'equipment.wallSenseRadiusBonus',
      totals.wallSenseBonus > 0 ? totals.wallSenseBonus : undefined,
    );
    this.setFlag(
      'equipment.seismicPulseRadiusBonus',
      totals.seismicPulseBonus > 0 ? totals.seismicPulseBonus : undefined,
    );
    this.setFlag('equipment.masonryEnabled', totals.masonryEnabled ? true : undefined);
    this.setFlag(
      'equipment.invulnerabilityBonus',
      totals.invulnerabilityBonus > 0 ? totals.invulnerabilityBonus : undefined,
    );
    this.setFlag('equipment.regenerator', totals.regenerator ?? undefined);
    this.setFlag(
      'equipment.phoenixCharges',
      totals.phoenixCharges > 0 ? totals.phoenixCharges : undefined,
    );
    this.setFlag(
      'equipment.itemPhoenixCharges',
      totals.itemPhoenixCharges > 0 ? totals.itemPhoenixCharges : undefined,
    );
    this.setFlag('equipment.gunEnabled', totals.gunEnabled ? true : undefined);
    this.setFlag('equipment.activeTool', totals.activeTool);
    if (
      this.snakeGame.getEquippedAccessoryAction() !== 'binoculars' &&
      this.surveyViewportTool === 'binoculars'
    ) {
      this.surveyViewportTool = null;
    }
    if (this.snakeGame.getEquippedAccessoryAction() !== 'gopro') {
      if (this.highlightMode === 'countdown') {
        this.cancelGoProCountdown();
      } else if (this.highlightMode === 'recording') {
        this.finishGoProRecording();
      }
    }
    this.setFlag('equipment.wallSmiteEnabled', totals.wallSmiteEnabled ? true : undefined);
    const immortalCheat = Boolean(this.getFlag<boolean>('cheat.immortal'));
    this.setFlag(
      'equipment.heatResistance',
      immortalCheat
        ? 1
        : totals.heatResistance > 0
          ? Math.min(0.9, totals.heatResistance)
          : undefined,
    );
    this.setFlag(
      'equipment.coldResistance',
      immortalCheat
        ? 1
        : totals.coldResistance > 0
          ? Math.min(0.9, totals.coldResistance)
          : undefined,
    );
    this.setFlag(
      'equipment.swimmingEnabled',
      totals.swimmingEnabled || immortalCheat ? true : undefined,
    );
    this.setFlag('equipment.refundEveryRooms', totals.refundEveryRooms);
    this.setFlag(
      'equipment.appleScorePenalty',
      totals.appleScorePenalty > 0 ? totals.appleScorePenalty : undefined,
    );
    this.setFlag(
      'equipment.hazardMapSense',
      totals.hazardMapSense > 0 ? totals.hazardMapSense : undefined,
    );
    this.setFlag(
      'equipment.lightRadiusTiles',
      totals.lightRadiusTiles > 0 ? totals.lightRadiusTiles : undefined,
    );
    const firstPersonActive = totals.firstPersonView ? true : undefined;
    this.setFlag('equipment.firstPersonView', firstPersonActive);
    if (this.daggerfellPresentationActive !== Boolean(firstPersonActive)) {
      this.daggerfellPresentationActive = Boolean(firstPersonActive);
      this.playDaggerfellTransition();
    }
    const currentMaxHealth = Number(this.getFlag<number>('player.maxHealth') ?? 3);
    const nextMaxHealth = Math.max(
      1,
      this.skillTree.getDerivedStat('maxHealth') + this.snakeGame.getLengthHearts(),
    );
    this.setFlag('build.bonusHearts', this.snakeGame.getLengthHearts());
    this.setFlag('build.speedScalar', this.snakeGame.getEntranceScalar());
    const currentHealth = Number(this.getFlag<number>('player.health') ?? currentMaxHealth);
    this.setFlag(
      'special.maxHeartBonus',
      specialGameplay.maxHeartBonus !== 0 ? specialGameplay.maxHeartBonus : undefined,
    );
    this.setFlag('player.maxHealth', nextMaxHealth);
    if (currentHealth >= currentMaxHealth && nextMaxHealth > currentMaxHealth) {
      this.setFlag('player.health', nextMaxHealth);
    } else if (currentHealth > nextMaxHealth) {
      this.setFlag('player.health', nextMaxHealth);
    }
    this.setFlag(
      'equipment.radiationTimerScalar',
      totals.radiationTimerScalar * specialGameplay.hazardTimerScalar !== 1
        ? totals.radiationTimerScalar * specialGameplay.hazardTimerScalar
        : undefined,
    );
    this.setFlag('special.weaponCooldownScalar', specialGameplay.weaponCooldownScalar);
    this.setFlag('special.lockOnRangeBonus', specialGameplay.lockOnRangeBonus);
    this.setFlag('special.lockOnTimeScalar', specialGameplay.lockOnTimeScalar);
    this.setFlag('special.projectileCritChance', specialGameplay.projectileCritChance);
    this.setFlag('special.rareLootScalar', specialGameplay.rareLootScalar);
    this.setFlag('special.weirdOutcomeChanceBonus', specialGameplay.weirdOutcomeChanceBonus);

    // Refresh overlay to reflect any equipped status in inventory view
    this.skillTree.getOverlay().refresh();
  }

  refreshProgressionDerivedStats(): void {
    this.applyEquipmentEffects();
  }

  private clearTemperatureState(): void {
    this.setFlag('player.temperatureExposureMs', 0);
    this.setFlag('player.temperatureDamageProgressMs', 0);
    this.setFlag('player.temperatureHotExposureMs', 0);
    this.setFlag('player.temperatureColdExposureMs', 0);
    this.setFlag('player.temperatureHotDamageProgressMs', 0);
    this.setFlag('player.temperatureColdDamageProgressMs', 0);
  }

  private applyJadePeakAppleEffects(typeId: string | undefined): void {
    if (!typeId) return;

    const nowMs = Number(this.getFlag<number>('timeMs') ?? 0);
    const currentRoomId = this.snakeGame.getCurrentRoom().id;
    const head = this.snakeGame.getSnakeBody()[0];

    if (typeId === 'mochi') {
      this.setFlag('jadePeak.mochiWideEnd', nowMs + 5000);
      this.showQuestHintPopup('The snake grows wide and squishy!', '#f5d5e8');
    }

    if (typeId === 'wasabi') {
      this.setFlag('jadePeak.wasabiBurnEnd', nowMs + 3000);
      this.setFlag('jadePeak.wasabiDamageTaken', 1);
      if (head) {
        const enemies = this.snakeGame.getEnemies(currentRoomId);
        for (let i = 0; i < enemies.length; i++) {
          const enemy = enemies[i];
          if (!enemy) continue;
          const dx = Math.abs(enemy.position.x - head.x);
          const dy = Math.abs(enemy.position.y - head.y);
          if (dx <= 5 && dy <= 5) {
            (
              this.snakeGame as unknown as Record<
                string,
                Record<string, (...args: unknown[]) => void> | undefined
              >
            ).enemies?.damageEnemyAt(currentRoomId, enemy.position, 1);
          }
        }
      }
      this.showQuestHintPopup('Wasabi burns through you and the nearby foes!', '#9acd32');
    }

    if (typeId === 'yuzu') {
      this.setFlag('jadePeak.yuzuWallSenseEnd', nowMs + 8000);
      this.setFlag('jadePeak.yuzuSpeedEnd', nowMs + 4000);
      this.showQuestHintPopup('Citrus clarity reveals the walls ahead!', '#f0e68c');
    }

    if (typeId === 'koi') {
      this.setFlag('jadePeak.koiFlowEnd', nowMs + 6000);
      this.showQuestHintPopup('You enter the flowing current!', '#ff6b35');
    }

    if (typeId === 'amacha') {
      this.showQuestHintPopup('A tanuki materializes from the shadows...', '#8b4513');
      this.setFlag('jadePeak.amachaTanukiSpawned', true);
    }
  }

  private setPerformanceHudVisible(visible: boolean): void {
    this.performanceHudVisible = visible;
    if (!visible) {
      this.performanceHud?.setVisible(false);
      return;
    }
    this.ensurePerformanceHud();
    this.performanceHud?.setVisible(true);
  }

  private ensurePerformanceHud(): Phaser.GameObjects.Text {
    if (this.performanceHud) {
      return this.performanceHud;
    }
    this.performanceHud = this.add
      .text(this.scale.width - 10, this.scale.height - 10, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#d7f7ff',
        align: 'right',
        backgroundColor: 'rgba(0,0,0,0.58)',
        padding: { left: 8, right: 8, top: 5, bottom: 5 },
      })
      .setOrigin(1, 1)
      .setScrollFactor(0)
      .setDepth(240)
      .setVisible(false);
    return this.performanceHud;
  }

  private updatePerformanceHud(deltaMs: number): void {
    if (!this.performanceHudVisible) {
      return;
    }
    const hud = this.ensurePerformanceHud();
    this.performanceSampleMs += Math.max(0, deltaMs);
    this.performanceSampleFrames += 1;
    if (this.performanceSampleMs >= 500) {
      this.displayedFps = (this.performanceSampleFrames * 1000) / this.performanceSampleMs;
      this.performanceSampleMs = 0;
      this.performanceSampleFrames = 0;
    }
    const stepMs = this.getActionStepIntervalMs();
    const tilesPerSecond = stepMs > 0 ? 1000 / stepMs : 0;
    const room = this.snakeGame?.peekCachedRoom(this.currentRoomId);
    const lifecycle = this.getLifecycleDiagnostics();
    const render = this.snakeRenderer.getRenderDiagnostics();
    const cache = this.snakeRenderer.getStaticCacheCounters();
    const scheduler = this.simulationScheduler.getDiagnostics();
    const clockLines = scheduler.clocks
      .filter(
        (clock) =>
          clock.id === 'action' ||
          clock.id === 'actor' ||
          clock.id === 'bullet' ||
          clock.id === 'hazard',
      )
      .map(
        (clock) =>
          `${clock.id}: ${clock.accumulatorMs.toFixed(0)}/${clock.intervalMs}ms steps ${clock.stepsLastUpdate}`,
      );
    hud
      .setText(
        [
          `FPS: ${this.displayedFps.toFixed(1)}`,
          `Delta: ${scheduler.clampedDeltaMs.toFixed(1)}ms`,
          `Clamped: ${scheduler.wasDeltaClamped ? 'yes' : 'no'}`,
          `Phaser games: ${lifecycle.phaserGames}`,
          `SnakeScene creates: ${lifecycle.snakeSceneCreates} active: ${lifecycle.snakeScenesActive}`,
          `Listeners: update ${lifecycle.updateListeners} POST_UPDATE ${lifecycle.postUpdateListeners}`,
          `Timers: ${lifecycle.timers} Actor clocks: ${lifecycle.actorClocks}`,
          `Render calls/frame: ${lifecycle.renderCallsPerFrame}`,
          `Room: ${room?.id ?? 'none'}`,
          `Biome: ${room?.biomeId ?? 'none'}`,
          `Static: ${render.staticCacheStatus} (${cache.rooms} rooms)`,
          `Cache: ${cache.hits} hits / ${cache.rebuilds} builds / ${cache.evictions} evictions`,
          `Tiles: ${render.staticTileCount}`,
          `Dynamic: ${render.dynamicObjectCount}`,
          `Forest: trees ${render.treeTileCount} detailed ${render.detailedTreeTileCount} cheap ${render.cheapForestTileCount}`,
          `Speed: ${tilesPerSecond.toFixed(2)} tiles/s (${Math.round(stepMs)}ms)`,
          ...clockLines,
        ].join('\n'),
      )
      .setPosition(this.scale.width - 10, this.scale.height - 10)
      .setVisible(true);
  }

  update(_time: number, delta: number): void {
    // Title input stays available before the gameplay runtime is requested.
    if (
      !this.sceneReady ||
      (!this.titleVisible && (!this.runtimeReady || !isSnakeSceneRuntimeReady(this.snakeGame)))
    ) {
      return;
    }
    if (this.titleVisible) this.discoveries.reset();
    else
      this.discoveries.update(
        this.getFlag<string[]>(feedKey) ?? [],
        this.time.now,
        () =>
          !this.booth &&
          !this.closeComputerTerminal &&
          !this.serverConnectionMenu?.visible &&
          !this.phone?.isOpen() &&
          !this.settlementPanel &&
          !this.bankPanel &&
          !this.churchPanel &&
          !this.choicePopupVisible &&
          !this.farmingMenu?.isOpen() &&
          ['manual-room', 'action', 'driving'].includes(this.getGameMode()),
        (id) => {
          this.manualHold.release();
          this.setDiscoveryPause(true);
          this.juice.discoveryFanfare(id === phone);
          return () => {
            this.setDiscoveryPause(false);
            this.isDirty = true;
          };
        },
      );
    if (this.discoveries.blocking) return;
    if (
      this.titleVisible ||
      this.paused ||
      this.choicePopupVisible ||
      this.booth ||
      this.phone?.isOpen() ||
      this.settlementPanel ||
      this.churchPanel ||
      this.bankPanel ||
      this.closeComputerTerminal ||
      this.serverConnectionMenu?.visible
    )
      this.manualHold.release();
    else {
      const held = this.manualHold.poll(performance.now());
      if (held) {
        if (this.snakeGame.getFarmTool()) this.moveFarmTool(held);
        else if (this.isManualHouseMovementActive() || this.minecraftMode)
          this.takeManualTurn(held);
        else this.manualHold.release();
      }
    }
    if (this.booth) {
      this.booth.update();
      this.updateVillageResidentSprites();
      this.updateResidentFramePresentation(true);
      this.draw();
      this.projectFilm();
      return;
    }
    if (!this.titleVisible && this.currentRoomId?.endsWith(':disco')) this.isDirty = true;
    this.ambientFrameMs = Math.max(0, Math.min(delta, 250));
    this.pollControllerInput();
    if (this.titleVisible) {
      this.graphics?.clear();
      this.aircraftGraphics?.clear();
      this.groundVehicleGraphics?.clear();
      this.longshotScope?.setVisible(false);
      this.longshotScopeKey = '';
      this.questHud?.setVisible(false);
      this.bossHud?.hide();
      this.questHint?.setVisible(false);
      this.questHintPanel?.setVisible(false);
      this.heartsHud?.setVisible(false);
      this.conditionIcons?.setVisible(false);
      this.conditionOverflow?.setVisible(false);
      this.carHud?.setVisible(false);
      this.livesHud?.setVisible(false);
      this.maneuverHud?.setVisible(false);
      this.thermalVignette?.setVisible(false);
      this.thermalVignetteLevel = 0;
      this.surveyViewportTool = null;
      this.surveyRooms = [];
      this.surveyScale = 1;
      this.surveyFocus = null;
      this.surveyAnimating = false;
      this.radiationHud?.setVisible(false);
      this.villageHud?.setVisible(false);
      this.wantedHud?.setVisible(false);
      this.biomeHud?.setVisible(false);
      this.minimapRenderer?.setVisible(false);
      this.drowningOverlay?.setVisible(false);
      this.questGiverSprite?.setVisible(false);
      this.villageResidentSprites.forEach((sprite) => sprite.setVisible(false));
      this.villageResidentIndicatorTexts.forEach((text) => text.setVisible(false));
      this.villageResidentSpeechTexts.forEach((text) => text.setVisible(false));
      this.villageResidentSleepTexts.forEach((text) => text.setVisible(false));
      this.villageResidentActivityPropSprites.forEach((sprite) => sprite.setVisible(false));
      this.updatePerformanceHud(delta);
      this.isDirty = false;
      return;
    }
    if (this.archaeologySession) {
      this.updateArchaeologyOverlay();
    }
    if (
      this.paused ||
      this.skillTree?.isOverlayVisible() ||
      this.questPopup?.isVisible() ||
      this.villageShopPopup?.isVisible() ||
      this.datingScenePopup?.isVisible()
    ) {
      this.bossHud?.hide();
    }
    if (
      this.gameConnection?.getMovementPresentation?.() ||
      this.gameConnection?.hasPeerMovementPresentation?.()
    )
      this.isDirty = true;
    this.partyOverlay?.setPredictionExhausted(
      this.gameConnection?.isPredictionExhausted?.() ?? false,
    );
    this.updateSimulation(delta);
    this.updateSurveyToolState();
    const accessory = this.snakeGame.getEquippedAccessoryAction();
    this.mobileControls?.setAccessory(accessory);
    this.updateAutomaticFire();
    this.updateThermalVignette(delta);
    if (this.snakeGame.getInventory().getItemCount('weapon-snakephone') > 0) {
      const phone = this.ensurePhoneOverlay();
      if (
        this.deathCutscene ||
        this.remoteDeath ||
        this.paused ||
        this.snakeGame.getEquippedAccessoryAction() !== 'snakephone'
      ) {
        phone.close();
      }
      phone.update(this.time.now);
    } else if (this.phone) {
      this.phone.destroy();
      this.phone = null;
    }
    this.updatePerformanceHud(delta);
    const firstPersonActive = this.isFirstPersonPresentationActive();
    const dlss5PresentationActive = this.shouldUseDlss5Presentation();
    const dlss5TopDownRetainedActive =
      dlss5PresentationActive &&
      !firstPersonActive &&
      !this.surveyViewportActive &&
      this.drivingCar?.kind !== 'helicopter' &&
      !this.surveyAnimating;
    this.juice.setWorldEffectsVisible(
      !firstPersonActive &&
        !this.surveyViewportActive &&
        this.drivingCar?.kind !== 'helicopter' &&
        !this.surveyAnimating,
    );
    if (dlss5PresentationActive) {
      this.prewarmDlss5PortraitsForCurrentRoom();
    }
    const surveyFrame =
      this.surveyViewportActive ||
      this.drivingCar?.kind === 'helicopter' ||
      this.surveyAnimating ||
      this.surveyScale < 1 ||
      this.surveyRooms.length > 0;
    // Survey draw() advances the camera before projecting residents. Doing
    // the ordinary pass here too projects every actor against yesterday's camera.
    if (!surveyFrame) {
      if (
        !dlss5TopDownRetainedActive ||
        this.isDirty ||
        !this.residentPresentationKey ||
        this.residentRoomId !== this.currentRoomId
      ) {
        this.updateVillageResidentSprites();
      }
      this.updateResidentFramePresentation(!dlss5TopDownRetainedActive);
    }
    if (!firstPersonActive && !this.paused) {
      this.ambientAccumulatorMs += Math.min(this.ambientFrameMs, 1000 / 12);
      while (this.ambientAccumulatorMs + 0.000001 >= 1000 / 60) {
        this.ambientAccumulatorMs = Math.max(0, this.ambientAccumulatorMs - 1000 / 60);
        this.tickVillageJuice();
        this.tickBiomeHazardJuice();
      }
    } else {
      this.ambientAccumulatorMs = 0;
    }
    this.tickQuestBabyCry();
    if (!this.sceneClient) {
      this.snakeGame.tickCustomerServiceHarassment();
      this.maybePresentCustomerServiceEncounter();
      this.flushArchipelagoTrapQueue();
      this.cleanupExpiredMasonryBlocks();
    }
    if (
      this.isDirty ||
      this.surveyAnimating ||
      this.surveyRooms.length > 0 ||
      (dlss5PresentationActive && firstPersonActive)
    ) {
      this.draw();
      this.isDirty = false;
    }
    this.updateLongshotScope();
    if (dlss5TopDownRetainedActive) {
      this.updateDlss5RetainedPresentation();
    } else if (!dlss5PresentationActive) {
      this.dlss5PresentationProcessor.reset();
    }
    this.snakeRenderer.syncResidentShadows(
      this.villageResidentRetainedTargets.values(),
      this.questGiverSprite,
    );
    this.updateDlss5Reconstruction(dlss5TopDownRetainedActive);
    this.gameConnection?.recordAuthorityFrame?.();
  }

  private isDlss5PresentationEnabled(): boolean {
    return !this.booth && isDlss5Supported() && loadDlss5Settings().enabled;
  }

  getDlss5PortraitService(): Dlss5PortraitService {
    return this.dlss5PortraitService;
  }

  private shouldUseDlss5Presentation(): boolean {
    return (
      this.isDlss5PresentationEnabled() &&
      !this.paused &&
      !this.titleVisible &&
      !this.skillTree?.isOverlayVisible() &&
      !this.questPopup?.isVisible() &&
      !this.villageShopPopup?.isVisible() &&
      !this.datingScenePopup?.isVisible()
    );
  }

  private updateDlss5RetainedPresentation(): void {
    const sprites = this.dlss5PresentationProcessor.getInterpolatedSprites(this.getDlss5Clocks());
    this.snakeRenderer.applyDlss5RetainedSpritePositions(sprites);
    this.applyDlss5VillageResidentInterpolation(sprites);
  }

  private getDlss5Clocks(): readonly ClockDiagnostics[] {
    const clocks = this.simulationScheduler.getDiagnostics().clocks;
    if (!this.isManualHouseMovementActive()) {
      return clocks;
    }
    return clocks.map((clock) =>
      clock.id === 'action' || clock.id === 'manual-world'
        ? { ...clock, accumulatorMs: clock.intervalMs }
        : clock,
    );
  }

  private applyDlss5VillageResidentInterpolation(
    sprites: readonly Dlss5InterpolatedSprite[],
  ): void {
    for (const sprite of sprites) {
      if (sprite.kind !== 'npc') {
        continue;
      }
      const target = this.villageResidentRetainedTargets.get(sprite.id);
      if (!target) {
        continue;
      }

      const actor = this.snakeGame.getActorSystem().getActor(target.actorId);
      if (
        !target.sprite.visible ||
        actor?.presence?.roomId !== this.currentRoomId ||
        actor.flags.source === 'church'
      )
        continue;
      const worldX = sprite.x * this.grid.cell;
      const worldY = sprite.y * this.grid.cell;
      const bobOffset = Math.sin(this.time.now / (220 + target.index * 17)) * 1.8;
      const agent = isRealtor(actor.id);
      target.sprite.setPosition(worldX, worldY - (agent ? this.grid.cell * 0.45 : 2) + bobOffset);
      target.indicator.setPosition(
        worldX,
        worldY - this.grid.cell * (agent ? 1.65 : 0.58) + bobOffset,
      );
      target.sleepText.setPosition(worldX, worldY - this.grid.cell * 0.66 + bobOffset);
      target.speechText.setPosition(
        worldX,
        worldY - this.grid.cell * (agent ? 1.85 : 0.78) + bobOffset,
      );
      target.badgeText.setPosition(
        worldX - this.grid.cell * 0.2,
        worldY + this.grid.cell * 0.18 + bobOffset,
      );
      target.activityPropSprite.setPosition(
        worldX + this.grid.cell * 0.28,
        worldY + this.grid.cell * 0.24 + bobOffset,
      );
    }
  }

  private updateDlss5Reconstruction(active: boolean): void {
    const canvas = this.game.canvas;
    this.updateDlss5GpuReconstruction(active);
    this.snakeRenderer.setDlss5EmissiveBloom(active);
    if (active && !this.dlss5CanvasFilterApplied) {
      canvas.style.filter =
        this.game.renderer.type === Phaser.WEBGL
          ? 'brightness(1.01) contrast(1.04) saturate(1.03)'
          : 'brightness(1.02) contrast(1.08) saturate(1.08)';
      this.dlss5CanvasFilterApplied = true;
    } else if (!active && this.dlss5CanvasFilterApplied) {
      canvas.style.filter = '';
      this.dlss5CanvasFilterApplied = false;
    }

    if (!active) {
      this.dlss5ReconstructionOverlay?.clear().setVisible(false);
      return;
    }

    const overlay = this.ensureDlss5ReconstructionOverlay();
    const width = this.scale.width;
    const height = this.scale.height;
    const edgeX = Math.max(28, Math.floor(width * 0.08));
    const edgeY = Math.max(24, Math.floor(height * 0.08));
    overlay
      .clear()
      .fillStyle(0x050812, 0.18)
      .fillRect(0, 0, width, edgeY)
      .fillRect(0, height - edgeY, width, edgeY)
      .fillRect(0, edgeY, edgeX, height - edgeY * 2)
      .fillRect(width - edgeX, edgeY, edgeX, height - edgeY * 2)
      .setBlendMode(Phaser.BlendModes.NORMAL)
      .fillStyle(0xffffff, 0.035)
      .fillRect(0, 0, width, Math.max(1, Math.floor(height * 0.018)))
      .fillRect(
        0,
        height - Math.max(1, Math.floor(height * 0.014)),
        width,
        Math.max(1, Math.floor(height * 0.014)),
      )
      .setBlendMode(Phaser.BlendModes.ADD)
      .fillStyle(0x9ad1ff, 0.025)
      .fillRect(0, Math.floor(height * 0.18), width, Math.max(2, Math.floor(height * 0.012)))
      .fillRect(0, Math.floor(height * 0.72), width, Math.max(2, Math.floor(height * 0.01)))
      .lineStyle(1, 0xfff3a8, 0.08)
      .strokeRect(2, 2, width - 4, height - 4)
      .lineStyle(1, 0x9ad1ff, 0.13)
      .strokeRect(1, 1, width - 2, height - 2)
      .setVisible(true);
  }

  private updateDlss5GpuReconstruction(active: boolean): void {
    const postFx = this.cameras.main.postFX;
    if (!active) {
      if (this.dlss5ColorMatrixFx) {
        (
          postFx as Phaser.GameObjects.Components.FX & {
            remove(fx: Phaser.FX.ColorMatrix): Phaser.GameObjects.Components.FX;
          }
        ).remove(this.dlss5ColorMatrixFx);
        this.dlss5ColorMatrixFx = null;
      }
      return;
    }
    if (this.dlss5ColorMatrixFx || this.game.renderer.type !== Phaser.WEBGL) {
      return;
    }
    try {
      this.dlss5ColorMatrixFx = postFx
        .addColorMatrix()
        .brightness(1.01)
        .contrast(1.04)
        .saturate(1.03);
    } catch {
      this.dlss5ColorMatrixFx = null;
    }
  }

  private ensureDlss5ReconstructionOverlay(): Phaser.GameObjects.Graphics {
    if (!this.dlss5ReconstructionOverlay) {
      this.dlss5ReconstructionOverlay = this.add
        .graphics()
        .setDepth(28)
        .setScrollFactor(0)
        .setVisible(false);
    }
    return this.dlss5ReconstructionOverlay;
  }

  private pollControllerInput(): void {
    const snapshot = this.controllerInput.poll();
    if (snapshot.modeActivity) {
      this.inputModeManager.markControllerInput();
    }
    if (this.settlementPanel) {
      for (const e of snapshot.events) if (e.command) this.settlementPanel?.navigate(e.command);
      return;
    }
    if (this.bankPanel) {
      for (const e of snapshot.events) if (e.command) this.bankPanel?.navigate(e.command);
      return;
    }
    if (this.churchPanel) {
      for (const event of snapshot.events)
        if (event.command) this.churchPanel?.navigate(event.command);
      return;
    }
    if (this.closeComputerTerminal) return;
    if (this.fishingActive) {
      this.fishingMinigame?.setControllerPullDirection(snapshot.move?.x ?? 0);
    }
    if (!snapshot.active) {
      return;
    }
    if (this.drivingCar && !this.isControllerUiContext()) {
      this.carSteering = snapshot.move?.x ?? 0;
      this.carThrottle = -(snapshot.move?.y ?? 0);
    }
    if (snapshot.modeActivity) {
      this.inputModeManager.markControllerInput();
    }
    for (const event of snapshot.events) {
      if (event.bindingLabel && this.skillTree.captureControllerBinding(event.bindingLabel)) {
        this.playControllerFeedback('confirm');
        continue;
      }
      if (this.phone?.isOpen()) {
        if (event.actionId) this.routePhoneAction(event.actionId);
        else if (!event.bindingLabel && event.command) this.phone.navigate(event.command);
        continue;
      }
      const wasUiContext = this.isControllerUiContext();
      if (!wasUiContext && event.actionId && this.handleControllerAction(event.actionId)) {
        this.playControllerFeedback('confirm');
        continue;
      }
      if (!event.command) continue;
      const handled = this.handleControllerCommand(event.command);
      if (handled) {
        this.playControllerCommandFeedback(event.command, wasUiContext);
      }
    }
  }

  private handleControllerAction(actionId: ControlActionId): boolean {
    this.emitInputActionDebug(actionId, 'controller');
    if (this.snakeGame.getStructurePlacement()) {
      if (actionId === 'interact.confirm') {
        this.confirmStructurePlacement();
        return true;
      }
      if (actionId === 'back.cancel') {
        this.cancelStructurePlacement();
        return true;
      }
    }
    // Minecraft mode: West places and North breaks, mirroring the keyboard.
    // Those controller buttons are the ability bindings outside this mode, and
    // block editing is keyboard/controller-only now, so the controller carries
    // the full action set.
    if (this.minecraftMode && !this.skillTree?.isOverlayVisible() && this.minecraftFeature) {
      const minecraftAction = getMinecraftControllerAction(actionId);
      if (minecraftAction === 'break') {
        this.minecraftFeature.handleKeyboardBreak(this);
        this.presentMinecraftFeedback();
        return true;
      }
      if (minecraftAction === 'place') {
        this.minecraftFeature.handleKeyboardPlace(this);
        this.presentMinecraftFeedback();
        return true;
      }
    }
    switch (actionId) {
      case 'interact.confirm':
        if (this.drivingCar) {
          this.exitCar();
          return true;
        }
        this.performInteractAction();
        return true;
      case 'back.cancel':
        if (!this.paused) return false;
        this.togglePauseMenu(false);
        return true;
      case 'ability.primary':
        return this.skillTree.handleControllerCommand('primary', this.paused);
      case 'ability.context':
        return this.useContextProgressionAbility();
      case 'maneuver.activate':
        return this.tryActivateManeuver();
      case 'menu.pause':
        this.togglePauseMenu();
        return true;
      case 'map.toggle': {
        const result = this.toggleMinimap();
        if (result) this.showQuestHintPopup(result.message ?? 'Unavailable.', result.color);
        return true;
      }
      case 'save.quick':
        this.saveUI.save();
        return true;
      case 'accessory.activate':
        return this.activateAccessory();
      case 'aim.fire': {
        if (this.isModalPopupVisible() || this.drivingCar || this.minecraftMode) return false;
        const direction = this.snakeGame.getDirection();
        this.handleActiveToolClick(direction, {
          x: direction.x * this.grid.cell * 8,
          y: direction.y * this.grid.cell * 8,
        });
        return true;
      }
      case 'starforged.panel':
      case 'starforged.ability':
      case 'starforged.super':
      case 'move.up':
      case 'move.down':
      case 'move.left':
      case 'move.right':
        return false;
    }
  }

  private isControllerUiContext(): boolean {
    return Boolean(
      this.phone?.isOpen() ||
      this.titleVisible ||
      this.paused ||
      this.saveLoadMenu?.isVisible() ||
      this.archaeologySession ||
      this.arcadeSnakeRenderer?.isOpen() ||
      this.fishingActive ||
      this.baseballActive ||
      this.datingScenePopup?.isVisible() ||
      this.villageShopPopup?.isVisible() ||
      this.questPopup?.isVisible() ||
      this.skillTree?.isOverlayVisible(),
    );
  }

  private playControllerCommandFeedback(
    command: ControllerNavCommand,
    wasUiContext: boolean,
  ): void {
    if (
      wasUiContext &&
      [
        'up',
        'down',
        'left',
        'right',
        'scrollUp',
        'scrollDown',
        'scrollLeft',
        'scrollRight',
        'primaryTabPrevious',
        'primaryTabNext',
        'subTabPrevious',
        'subTabNext',
      ].includes(command)
    ) {
      this.playControllerFeedback('navigate');
      return;
    }
    if (command === 'confirm' || command === 'primary') {
      this.playControllerFeedback('confirm');
      return;
    }
    if (command === 'cancel' || command === 'menu') {
      this.playControllerFeedback('cancel');
    }
  }

  private playControllerFeedback(kind: ControllerFeedbackKind): void {
    if (this.inputModeManager.getMode() === 'controller') {
      this.controllerFeedback.play(kind);
    }
  }

  private handleControllerCommand(command: ControllerNavCommand): boolean {
    if (this.saveLoadMenu?.isVisible()) {
      return this.saveLoadMenu.handleControllerCommand(command);
    }
    if (this.titleVisible) {
      return this.handleTitleControllerCommand(command);
    }
    if (this.archaeologySession) {
      return this.handleArchaeologyControllerCommand(command);
    }
    if (this.arcadeSnakeRenderer?.isOpen()) {
      const keyByCommand: Partial<Record<ControllerNavCommand, string>> = {
        up: 'arrowup',
        down: 'arrowdown',
        left: 'arrowleft',
        right: 'arrowright',
        confirm: 'enter',
        cancel: 'q',
        menu: ' ',
      };
      const key = keyByCommand[command];
      return key ? this.arcadeSnakeRenderer.handleKeyDown(key) : false;
    }
    if (this.fishingActive) {
      return this.fishingMinigame.handleControllerCommand(command);
    }
    if (this.baseballActive) {
      return this.baseballMinigame.handleControllerCommand(command);
    }
    if (this.cardGameContainer) {
      return this.handleCardControllerCommand(command);
    }
    if (this.datingScenePopup?.isVisible()) {
      return this.datingScenePopup.handleControllerCommand(command);
    }
    const activeChoicePopup = this.getActiveChoicePopup();
    if (activeChoicePopup) {
      return activeChoicePopup.handleControllerCommand(command);
    }
    if (this.questPopup?.isVisible()) {
      return this.questPopup.handleControllerCommand(command);
    }
    if (this.skillTree?.isOverlayVisible()) {
      if (shouldResumeFromPauseOverlay(command, true)) {
        this.togglePauseMenu(false);
        return true;
      }
      return this.skillTree.handleControllerCommand(command, this.paused);
    }
    if (this.snakeGame.getFarmTool()) {
      if (command === 'confirm' || command === 'primary') {
        void this.performInteractAction();
        return true;
      }
      if (command === 'cancel') {
        this.exitFarmTool();
        return true;
      }
      if (command === 'up') return this.moveFarmTool({ x: 0, y: -1 });
      if (command === 'down') return this.moveFarmTool({ x: 0, y: 1 });
      if (command === 'left') return this.moveFarmTool({ x: -1, y: 0 });
      if (command === 'right') return this.moveFarmTool({ x: 1, y: 0 });
    }
    if (this.snakeGame.getStructurePlacement()) {
      if (command === 'confirm' || command === 'primary') {
        this.confirmStructurePlacement();
        return true;
      }
      if (command === 'cancel' || command === 'menu') {
        this.cancelStructurePlacement();
        return true;
      }
      if (command === 'up') return this.moveStructurePlacement({ x: 0, y: -1 });
      if (command === 'down') return this.moveStructurePlacement({ x: 0, y: 1 });
      if (command === 'left') return this.moveStructurePlacement({ x: -1, y: 0 });
      if (command === 'right') return this.moveStructurePlacement({ x: 1, y: 0 });
    }
    if (command === 'menu') {
      this.togglePauseMenu();
      return true;
    }
    if (command === 'map') {
      const result = this.toggleMinimap();
      if (result) {
        this.showQuestHintPopup(result.message ?? 'Unavailable.', result.color);
      }
      return true;
    }
    if (command === 'primary') {
      return this.skillTree.handleControllerCommand(command, this.paused);
    }
    if (command === 'confirm') {
      this.performInteractAction();
      return true;
    }
    if (command === 'up') return this.applyControllerMove(0, -1);
    if (command === 'down') return this.applyControllerMove(0, 1);
    if (command === 'left') return this.applyControllerMove(-1, 0);
    if (command === 'right') return this.applyControllerMove(1, 0);
    return false;
  }

  private applyControllerMove(x: number, y: number): boolean {
    if (this.awaitingLevelUpDirection && !this.resumeAfterLevelUpDirection()) {
      return true;
    }
    if (this.drivingCar) {
      this.carSteering = x;
      this.carThrottle = -y;
      return true;
    }
    const mappedDirection = this.resolveFirstPersonDirection({ x, y });
    if (this.isFirstPersonPresentationRequested() && !mappedDirection) {
      return true;
    }
    const direction = mappedDirection ?? { x, y };
    if (this.snakeGame.getStructurePlacement()) {
      return this.moveStructurePlacement(direction);
    }
    if (this.snakeGame.getFarmTool()) {
      return this.moveFarmTool(direction);
    }
    this.emitInputActionDebug('move', 'controller', `${direction.x},${direction.y}`);
    if (this.isManualHouseMovementActive() || (this.minecraftMode && !this.deathCutscene)) {
      this.takeManualTurn(direction);
    } else {
      this.setDir(direction.x, direction.y);
    }
    return true;
  }

  private syncRemoteMovementHold(): void {
    if (!this.sceneClient || this.remoteConnectionStatus !== 'connected') return;
    const mode = this.getGameMode();
    const hold =
      mode === 'manual-room'
        ? 'manual'
        : mode === 'action' || mode === 'driving'
          ? 'playing'
          : mode === 'paused'
            ? 'paused'
            : 'dialogue';
    if (
      this.remoteHold.shouldSend(hold, this.sceneClient.getPlayerInteraction(), performance.now())
    ) {
      void this.submitRemote({
        type: 'playerInteraction',
        playerId: this.snakeGame.getLocalPlayerId(),
        mode: hold,
      });
    }
  }

  private updatePositionalAudio(): void {
    if (this.time.now < this.nextPositionalAudioAt) return;
    this.nextPositionalAudioAt = this.time.now + 65;
    if (!(this.sound instanceof Phaser.Sound.WebAudioSoundManager)) return;
    this.positionalAudio ??= new PositionalAudio(this.sound.context, this.sound.destination);
    const listener =
      this.titleVisible || this.isInHouse() || this.sound.mute || this.sound.volume === 0
        ? undefined
        : this.getHeadLocalPosition();
    const emitters = listener
      ? this.snakeGame.getCars(this.snakeGame.getCurrentRoom().id).flatMap((car) =>
          car.policeSiren
            ? [
                {
                  id: car.id,
                  position: vehicleCenter(car),
                  range: 17,
                  volume: 0.19,
                  createSource: createPoliceSiren,
                },
              ]
            : [],
        )
      : [];
    this.positionalAudio.update(listener ?? undefined, emitters);
  }

  private updateSimulation(deltaMs: number): void {
    this.updatePositionalAudio();
    if (this.sceneClient) {
      this.syncRemoteMovementHold();
      this.atmosphereAudioManager.refresh();
      return;
    }
    this.reconcileLocalVehicleMovement();
    const mode = this.getGameMode();
    if (this.shouldAdvanceAtmosphereForMode(mode)) {
      const before = Math.floor(Number(this.getFlag<number>('timeMs') ?? 0) / 50);
      this.gameSession.advanceEnvironment(Math.max(0, Math.min(deltaMs, 250)));
      const after = Math.floor(Number(this.getFlag<number>('timeMs') ?? 0) / 50);
      if (before !== after && this.snakeGame.getCars().some((car) => car.roadTraffic))
        this.isDirty = true;
      this.atmosphereAudioManager.refresh();
    }
    if (mode === 'driving') {
      this.updateCarDriving(Math.max(0, Math.min(deltaMs, 250)));
    }
    this.tickCaffeinatedAppleBoost();
    // Several clocks can fire inside one frame; coalesce their snapshot
    // emissions so the world is materialized once per frame, not once per
    // clock. The wise old snake considers this the most delicious budget.
    this.gameSession.beginSnapshotBatch();
    try {
      this.simulationScheduler.update(deltaMs, () => SIMULATION_MODE_RULES[this.getGameMode()]);
    } finally {
      this.gameSession.endSnapshotBatch();
    }
  }

  private reconcileLocalVehicleMovement(): void {
    const active = this.snakeGame.getFlag<DrivingCarState>('vehicle.active') ?? null;
    if (Boolean(active) === Boolean(this.drivingCar)) return;
    this.drivingCar = active;
    this.vehicleMovementReconciliations += 1;
    this.resetCarControls();
    this.isDirty = true;
  }

  private shouldAdvanceAtmosphereForMode(mode: GameMode): boolean {
    return (
      this.farmingMenu?.isOpen() === true ||
      (Boolean(this.snakeGame.getFarmTool()) && !this.paused) ||
      mode === 'action' ||
      mode === 'driving' ||
      (mode === 'fishing' && Boolean(this.snakeGame.getFlag('fishing.derby'))) ||
      mode === 'manual-room'
    );
  }

  private getGameMode(): GameMode {
    if (this.titleVisible) {
      return 'title';
    }
    if (this.deathCutscene) {
      return 'death-cutscene';
    }
    if (this.cardGameContainer) {
      return 'card-game';
    }
    if (this.archaeologySession) {
      return 'archaeology';
    }
    if (this.arcadeSnakeRenderer?.isOpen()) {
      return 'arcade';
    }
    if (this.datingScenePopup?.isVisible()) {
      return 'dating';
    }
    if (this.farmingMenu?.isOpen()) return 'manual-room';
    if (this.villageShopPopup?.isVisible()) {
      return 'shop';
    }
    if (this.questPopup?.isVisible()) {
      return 'dialogue';
    }
    if (this.getActiveChoicePopup()) {
      return 'dialogue';
    }
    if (this.fishingActive) {
      return 'fishing';
    }
    if (this.baseballActive) {
      return 'baseball';
    }
    if (this.paused || this.skillTree?.isOverlayVisible() || this.saveLoadMenu) {
      return 'paused';
    }
    if (this.drivingCar) {
      return 'driving';
    }
    if (this.snakeGame.getFarmTool() || this.isManualHouseMovementActive()) {
      return 'manual-room';
    }
    return 'action';
  }

  private tickQuestBabyCry(): void {
    if (!this.snakeGame?.isCarryingQuestBaby()) {
      this.nextBabyCryAtMs = 0;
      return;
    }
    if (this.deathCutscene || this.titleVisible) {
      return;
    }
    if (this.time.now < this.nextBabyCryAtMs) {
      return;
    }
    this.juice.babyCry();
    this.nextBabyCryAtMs = this.time.now + 3600;
  }

  private clearJasonStathamIntro(): void {
    if (this.jasonIntroOverlay) {
      this.jasonIntroOverlay.top.destroy();
      this.jasonIntroOverlay.bottom.destroy();
      this.jasonIntroOverlay.banner.destroy();
      this.jasonIntroOverlay = null;
    }
  }

  /** Cinematic letterbox + movie-title banner when Jason enters the room. */
  private playJasonStathamIntro(): void {
    this.clearJasonStathamIntro();
    const width = this.scale.width;
    const height = this.scale.height;
    const barHeight = Math.max(30, Math.round(height * 0.075));

    const top = this.add
      .rectangle(width / 2, 0, width, barHeight, 0x000000, 0.96)
      .setOrigin(0.5, 0)
      .setDepth(41)
      .setScale(1, 0);
    const bottom = this.add
      .rectangle(width / 2, height, width, barHeight, 0x000000, 0.96)
      .setOrigin(0.5, 1)
      .setDepth(41)
      .setScale(1, 0);
    const banner = this.add
      .text(width / 2, height / 2 - Math.round(height * 0.05), 'JASON STATHAM', {
        fontFamily: 'monospace',
        fontSize: '34px',
        fontStyle: 'bold',
        color: '#ff5533',
        stroke: '#000000',
        strokeThickness: 7,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(42)
      .setAlpha(0)
      .setScale(1.45);

    const overlay = { top, bottom, banner };
    this.jasonIntroOverlay = overlay;

    const inState = { p: 0 };
    this.tweens.add({
      targets: inState,
      p: 1,
      duration: 240,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        top.setScale(1, inState.p);
        bottom.setScale(1, inState.p);
        banner.setAlpha(inState.p).setScale(1.45 - 0.45 * inState.p);
      },
      onComplete: () => {
        const outState = { p: 0 };
        this.tweens.add({
          targets: outState,
          p: 1,
          delay: 1000,
          duration: 300,
          ease: 'Cubic.easeIn',
          onUpdate: () => {
            const out = 1 - outState.p;
            top.setScale(1, out);
            bottom.setScale(1, out);
            banner.setAlpha(out).setScale(1 + 0.4 * outState.p);
          },
          onComplete: () => {
            if (this.jasonIntroOverlay === overlay) {
              this.clearJasonStathamIntro();
            }
          },
        });
      },
    });
    this.juice.jasonStathamSting();
    this.cameras.main.shake(260, 0.012);
  }

  private phaseBossStyle(
    boss: Boss | DuelBossDisplay,
    timeMs: number,
  ): { color: number; alpha: number } | null {
    if (boss.kind === 'jason-statham') {
      const jasonPhase = boss.jasonPhase ?? 'calm';
      if (jasonPhase === 'vulnerable') {
        const pulse = Math.sin(timeMs / 200) * 0.3 + 0.7;
        return { color: 0xff2d2d, alpha: Math.max(0.5, pulse) };
      }
      if (jasonPhase === 'attacking') return { color: 0xcc0000, alpha: 0.95 };
      if (jasonPhase === 'calm') {
        const breath = Math.sin(timeMs / 700) * 0.12 + 0.5;
        return { color: 0x881111, alpha: Math.max(0.3, breath) };
      }
      return { color: 0x333333, alpha: 0.3 };
    }
    if (boss.kind === 'freak-turkey') {
      const turkeyPhase = boss.turkeyPhase ?? 'calm';
      if (turkeyPhase === 'vulnerable') {
        const pulse = Math.sin(timeMs / 180) * 0.35 + 0.65;
        return { color: 0xffa726, alpha: Math.max(0.55, pulse) };
      }
      if (turkeyPhase === 'attacking') return { color: 0xff7b24, alpha: 0.95 };
      if (turkeyPhase === 'calm') return { color: 0x6b3f1d, alpha: 0.6 };
      return { color: 0x3a2e20, alpha: 0.3 };
    }
    return null;
  }

  private drawJasonAttackFx(boss: Boss, roomId: string): void {
    const head = boss.body[0];
    if (boss.jasonPhase === 'attacking' && head) {
      const { x: headX, y: headY } = this.snakeRenderer.getWorldPosition(head, roomId);
      this.jasonTrail.unshift({ x: headX, y: headY });
      if (this.jasonTrail.length > 7) this.jasonTrail.pop();
    } else {
      this.jasonTrail.length = 0;
    }
    for (let i = 1; i < this.jasonTrail.length; i += 1) {
      const pos = this.jasonTrail[i];
      const alpha = Math.max(0.05, 0.24 * (1 - i / this.jasonTrail.length));
      this.graphics
        .fillStyle(0x4a0d0d, alpha)
        .fillRect(pos.x, pos.y, this.grid.cell, this.grid.cell);
    }
    if (boss.jasonPhase === 'attacking') {
      // Film double-exposure: a ghosted ink frame of the whole body
      const [roomX, roomY] = this.parseRoomCoordinates(roomId);
      const cell = this.grid.cell;
      for (const ghost of boss.body) {
        const localX = ghost.x - roomX * this.grid.cols;
        const localY = ghost.y - roomY * this.grid.rows;
        if (localX >= 0 && localX < this.grid.cols && localY >= 0 && localY < this.grid.rows) {
          const { x: ghostX, y: ghostY } = this.snakeRenderer.getWorldPosition(ghost, roomId);
          this.graphics.fillStyle(0x0d0a0a, 0.4).fillRect(ghostX + 3, ghostY + 3, cell, cell);
        }
      }
    }
  }

  private drawTurkeyDizzyAura(boss: Boss, roomId: string, timeMs: number): void {
    if (boss.turkeyPhase === 'vulnerable') {
      const headSeg = boss.body[0];
      if (headSeg && timeMs - this.turkeyAuraAtMs > 480) {
        const { x: auraX, y: auraY } = this.snakeRenderer.getWorldPosition(headSeg, roomId);
        this.juice.featherPuff(auraX + this.grid.cell / 2, auraY + this.grid.cell / 2, 3);
        this.turkeyAuraAtMs = timeMs;
      }
    } else {
      this.turkeyAuraAtMs = 0;
    }
  }

  private phaseBossSegmentMetrics(
    boss: Boss | DuelBossDisplay,
    timeMs: number,
    index: number,
  ): { size: number; grow: number; bobY: number } {
    if (boss.kind !== 'freak-turkey' || boss.turkeyPhase !== 'attacking') {
      return { size: this.grid.cell, grow: 0, bobY: 0 };
    }
    const wobble = 1 + 0.13 * Math.sin(timeMs / 150 + index * 0.9);
    const size = this.grid.cell * wobble;
    return {
      size,
      grow: (this.grid.cell - size) / 2,
      bobY: Math.sin(timeMs / 130 + 0.6) * 3,
    };
  }

  private phaseBossHudPhaseText(boss: Boss | DuelBossDisplay): string | undefined {
    if (boss.kind !== 'jason-statham' && boss.kind !== 'freak-turkey') return undefined;
    const isTurkey = boss.kind === 'freak-turkey';
    const phase = (isTurkey ? boss.turkeyPhase : boss.jasonPhase) ?? 'calm';
    if (phase === 'attacking') return isTurkey ? 'GOBBLING!' : 'ATTACKING!';
    if (phase === 'vulnerable') {
      const remaining = Math.max(
        0,
        (15000 - ((isTurkey ? boss.turkeyVulnerableTimer : boss.jasonVulnerableTimer) ?? 0)) / 1000,
      );
      return isTurkey
        ? `STUFFED & TIRED! ${remaining.toFixed(1)}s`
        : `VULNERABLE! ${remaining.toFixed(1)}s`;
    }
    if (phase === 'defeated') return 'DEFEATED';
    return undefined;
  }

  private playPhaseBossEncounterFane(boss: Boss | DuelBossDisplay): void {
    if (boss.kind === 'jason-statham') {
      // Cinematic movie-title intro when Jason enters the room
      this.playJasonStathamIntro();
      return;
    }
    if (boss.kind === 'freak-turkey') {
      // Thanksgiving spawn fanfare the moment the turkey enters the room
      const headSeg = boss.body[0];
      if (headSeg) {
        const { x, y } = this.snakeRenderer.getWorldPosition(headSeg, this.currentRoomId);
        this.juice.turkeySpawn(x + this.grid.cell / 2, y + this.grid.cell / 2);
        this.showQuestHintPopup(
          i18n.getFeatureString('freak_turkey_spawn') ?? 'Gobble Gobble!',
          '#ffb347',
        );
      }
    }
  }

  private announcePhaseBossMove(
    kind: 'jason-statham' | 'freak-turkey',
    moveType: string | undefined,
    worldX: number,
    worldY: number,
  ): void {
    const ui = moveType ? PHASE_BOSS_ATTACK_ANNOUNCEMENTS[kind][moveType] : undefined;
    if (kind === 'jason-statham') {
      this.juice.stathamAttackCharge(worldX, worldY);
    } else {
      this.juice.turkeyAttackCharge(worldX, worldY);
      this.juice.gobble(worldX, worldY, ui?.gobble ?? 'dash');
    }
    if (ui) {
      this.showQuestHintPopup(i18n.getFeatureString(ui.key)!, ui.color);
    }
  }

  private announcePhaseBossAttacking(
    kind: 'jason-statham' | 'freak-turkey',
    worldX: number,
    worldY: number,
  ): void {
    if (kind === 'jason-statham') {
      this.juice.stathamAttackCharge(worldX, worldY);
      this.showQuestHintPopup(i18n.getFeatureString('jason_statham_intro')!, '#ff6b6b');
      return;
    }
    this.juice.turkeyAttackCharge(worldX, worldY);
    this.juice.gobble(worldX, worldY);
    this.showQuestHintPopup(i18n.getFeatureString('freak_turkey_intro')!, '#ff8c42');
  }

  private announcePhaseBossVulnerable(
    kind: 'jason-statham' | 'freak-turkey',
    worldX: number,
    worldY: number,
  ): void {
    if (kind === 'jason-statham') {
      this.juice.stathamVulnerable(worldX, worldY);
      this.showQuestHintPopup(i18n.getFeatureString('jason_statham_tired')!, '#ff6b6b');
      this.showQuestHintPopup(i18n.getFeatureString('jason_statham_tired_sub')!, '#ffd166');
      return;
    }
    this.juice.turkeyVulnerable(worldX, worldY);
    this.showQuestHintPopup(i18n.getFeatureString('freak_turkey_stuffed')!, '#ffb347');
    this.showQuestHintPopup(i18n.getFeatureString('freak_turkey_stuffed_sub')!, '#ffd166');
  }

  private updateBossEncounter(): void {
    const bosses = this.snakeGame.getBosses(this.currentRoomId);
    const boss = bosses[0];

    if (boss) {
      const hudPhaseText = this.phaseBossHudPhaseText(boss);
      this.bossHud.show({
        name: boss.name ?? 'Nameless Horror',
        health: boss.health ?? 0,
        maxHealth: boss.maxHealth ?? Math.max(1, boss.health ?? 1),
        phaseText: hudPhaseText,
      });
      const previous = this.lastBossHealth.get(boss.id);
      if (typeof previous === 'number' && boss.health !== undefined && boss.health < previous) {
        const headSeg = boss.body[0];
        if (headSeg) {
          const { x, y } = this.snakeRenderer.getWorldPosition(headSeg, this.currentRoomId);
          this.juice.bossHit(x + this.grid.cell / 2, y + this.grid.cell / 2);
        }
      }
      this.lastBossHealth.set(boss.id, boss.health ?? boss.maxHealth ?? 0);

      if (this.activeBossId !== boss.id) {
        this.juice.startBossMusic(boss.kind ?? 'default');
        this.activeBossId = boss.id;
        this.playPhaseBossEncounterFane(boss);
      }
      // Danger vignette based on boss presence
      this.juice.setDangerLevel(0.22);
    } else {
      if (this.activeBossId) {
        this.juice.stopBossMusic();
        this.lastBossHealth.delete(this.activeBossId);
        this.activeBossId = null;
      }
      this.bossHud.hide();
      this.juice.setDangerLevel(0);
    }
  }
  /**
   * Canonical global-tile → scene-pixel conversion for the current room.
   * Snake body segments are stored in global grid coordinates (room offset
   * included), so callers must route head/world positions through this
   * helper instead of multiplying by `grid.cell` directly — direct
   * multiplication only renders correctly in room 0,0,0.
   */
  tileToWorld(position?: Vector2Like | null): { x: number; y: number } {
    const cell = this.grid.cell;
    const fallback = this.snakeGame.getSnakeBody()[0] ?? {
      x: this.grid.cols / 2,
      y: this.grid.rows / 2,
    };
    const point = position ?? fallback;
    const [roomX, roomY] = this.parseRoomCoordinates(this.currentRoomId);
    const localX = point.x - roomX * this.grid.cols;
    const localY = point.y - roomY * this.grid.rows;
    return { x: localX * cell + cell / 2, y: localY * cell + cell / 2 };
  }

  private tileToWorldInRoom(position: Vector2Like, roomId: string): { x: number; y: number } {
    const cell = this.grid.cell;
    const [roomX, roomY] = this.parseRoomCoordinates(roomId);
    const localX = position.x - roomX * this.grid.cols;
    const localY = position.y - roomY * this.grid.rows;
    return { x: localX * cell + cell / 2, y: localY * cell + cell / 2 };
  }

  private tileToWorldLocalInRoom(position: Vector2Like): { x: number; y: number } {
    const cell = this.grid.cell;
    return { x: position.x * cell + cell / 2, y: position.y * cell + cell / 2 };
  }

  private parseRoomCoordinates(roomId: string): [number, number, number] {
    const parsed = parseCoordinateRoomId(roomId);
    return parsed ? [parsed.x, parsed.y, parsed.z] : [0, 0, 0];
  }

  private handlePredationFeedback(): void {
    if (!this.snakeGame) {
      return;
    }

    const impact = this.getFlag<{ radius?: number; fullRelease?: boolean }>('ui.momentumImpact');
    if (impact) {
      this.showQuestHintPopup(
        impact.fullRelease
          ? `KINETIC RELEASE — radius ${impact.radius ?? 4}`
          : `HARD TURN — radius ${impact.radius ?? 2}`,
        '#9ad1ff',
      );
      this.setFlag('ui.momentumImpact', undefined);
    }
    const endless = this.getFlag<{ extensions?: number }>('ui.endlessRoadExtended');
    if (endless && (endless.extensions ?? 0) % 3 === 0) {
      this.skillTree
        .getOverlay()
        .announce(`Endless Road x${endless.extensions ?? 0}`, '#9ad1ff', 900);
      this.setFlag('ui.endlessRoadExtended', undefined);
    }
    const overcast = this.getFlag<{ segments?: number; missingMana?: number }>('ui.overcast');
    if (overcast) {
      this.showQuestHintPopup(
        `OVERCAST — ${overcast.segments ?? 0} tail for ${overcast.missingMana ?? 0} mana`,
        '#ffbdfd',
      );
      this.setFlag('ui.overcast', undefined);
    }
    const ambush = this.getFlag<{ message?: string }>('ui.ambushReady');
    if (ambush?.message) {
      this.showQuestHintPopup(ambush.message, '#ff8f8f');
      this.setFlag('ui.ambushReady', undefined);
    }
    const firstBlood = this.getFlag<{ message?: string }>('ui.firstBlood');
    if (firstBlood?.message) {
      this.showQuestHintPopup(firstBlood.message, '#ff8f8f');
      this.setFlag('ui.firstBlood', undefined);
    }

    const frenzy = this.getFlag<{ head?: Vector2Like | null }>('predation.frenzyTriggered');
    if (frenzy) {
      const world = this.tileToWorld(frenzy.head ?? null);
      this.juice.predationFrenzy(world.x, world.y);
      this.setFlag('predation.frenzyTriggered', undefined);
    }

    const rend = this.getFlag<{ head?: Vector2Like | null }>('predation.rendConsumed');
    if (rend) {
      const world = this.tileToWorld(rend.head ?? null);
      this.juice.predationRend(world.x, world.y);
      this.setFlag('predation.rendConsumed', undefined);
    }

    const apex = this.getFlag<{ head?: Vector2Like | null }>('predation.apexTriggered');
    if (apex) {
      const world = this.tileToWorld(apex.head ?? null);
      this.juice.predationApex(world.x, world.y);
      this.setFlag('predation.apexTriggered', undefined);
    }

    const loot = this.getFlag<{ head?: Vector2Like | null; itemName?: string }>('loot.itemPicked');
    if (loot) {
      const world = this.tileToWorld(loot.head ?? null);
      this.juice.itemPickup(world.x, world.y);
      const enriched = this.getFlag<{ itemId?: string }>('loot.itemPicked');
      if (enriched?.itemId) {
        this.juice.itemRarityJingle(enriched.itemId);
      }
      // Also surface a hint if overlay is visible
      const name = loot.itemName ? `: ${loot.itemName}` : '';
      this.skillTree.getOverlay().announce(`Item acquired${name}`, '#5dd6a2', 1800);
      this.emitNotificationShown({
        kind: 'item-acquired',
        title: 'Item acquired',
        message: `+ Item${name}`,
        source: 'loot.item_picked',
        durationMs: 1800,
        screenPosition: 'world-anchored',
        color: '#9ad1ff',
        metadata: loot,
      });
      // Floating popup text at pickup location
      const popup = this.add
        .text(world.x, world.y - 14, `+ Item${name}`, {
          fontFamily: 'monospace',
          fontSize: '14px',
          color: '#9ad1ff',
        })
        .setDepth(26)
        .setOrigin(0.5, 1);
      this.tweens.add({
        targets: popup,
        y: world.y - 40,
        alpha: 0,
        duration: 640,
        ease: 'Cubic.easeOut',
        onComplete: () => popup.destroy(),
      });
      this.setFlag('loot.itemPicked', undefined);
    }

    // Treasure pickup FX
    const treasureFx = this.getFlag<{ x: number; y: number; roomId: string }>('ui.treasurePickup');
    if (treasureFx) {
      const world = this.tileToWorldInRoom({ x: treasureFx.x, y: treasureFx.y }, treasureFx.roomId);
      this.juice.treasurePickup(world.x, world.y);
      this.setFlag('ui.treasurePickup', undefined);
    }

    // Geometry feedback
    const seismic = this.getFlag<{
      x: number;
      y: number;
      roomId: string;
      radius: number;
    }>('ui.seismicPulse');
    if (seismic) {
      const world = this.tileToWorldInRoom({ x: seismic.x, y: seismic.y }, seismic.roomId);
      this.juice.seismicPulse(world.x, world.y, seismic.radius);
      this.setFlag('ui.seismicPulse', undefined);
    }

    // Track newly created masonry blocks for crumbling animation
    const masonryCreated = this.getFlag<{ x: number; y: number; roomId: string }>(
      'ui.masonryBlockCreated',
    );
    if (masonryCreated) {
      const info = this.snakeGame.resolveRoomPosition({
        x: masonryCreated.x,
        y: masonryCreated.y,
        roomId: masonryCreated.roomId,
      });
      if (info) {
        this.snakeRenderer.registerMasonryBlock(masonryCreated.roomId, info.localX, info.localY);
      }
      this.setFlag('ui.masonryBlockCreated', undefined);
    }

    const caveTransition = this.getFlag<{
      caveId: string;
      parentRoomId: string;
      collapsed: boolean;
      reason: 'manual' | 'timer' | 'reward';
    }>('ui.caveTransition');
    if (caveTransition) {
      const world = this.tileToWorld(this.snakeGame.getSnakeBody()[0] ?? null);
      this.juice.caveEjection(world.x, world.y, caveTransition.collapsed, caveTransition.reason);
      this.setFlag('ui.caveTransition', undefined);
    }

    const bombExplosion = this.getFlag<{
      x: number;
      y: number;
      roomId: string;
      radius: number;
      damage: number;
    }>('ui.bombExplosion');
    if (bombExplosion) {
      const world = this.tileToWorldLocalInRoom({ x: bombExplosion.x, y: bombExplosion.y });
      this.juice.bombExplosion(world.x, world.y, bombExplosion.radius * this.grid.cell);
      this.setFlag('ui.bombExplosion', undefined);
    }

    const swimSplash = this.getFlag<{ x: number; y: number; roomId: string }>('ui.swimSplash');
    if (swimSplash) {
      const world = this.tileToWorldInRoom({ x: swimSplash.x, y: swimSplash.y }, swimSplash.roomId);
      this.juice.swimSplash(world.x, world.y);
      const drowning = this.getFlag<{ ratio?: number }>('ui.drowning');
      if (drowning) this.juice.drowningWarning(Number(drowning.ratio ?? 0));
      this.setFlag('ui.swimSplash', undefined);
    }

    // Turn skid dust
    const skid = this.getFlag<{
      x: number;
      y: number;
      roomId: string;
      dx: number;
      dy: number;
    }>('ui.turnSkid');
    if (skid) {
      const world = this.tileToWorldInRoom({ x: skid.x, y: skid.y }, skid.roomId);
      this.juice.turnSkid(world.x, world.y, skid.dx, skid.dy);
      this.setFlag('ui.turnSkid', undefined);
    }

    // Wall graze sparks
    const graze = this.getFlag<{
      x: number;
      y: number;
      roomId: string;
      nx: number;
      ny: number;
    }>('ui.wallGraze');
    if (graze) {
      const world = this.tileToWorldInRoom({ x: graze.x, y: graze.y }, graze.roomId);
      this.juice.wallGraze(world.x, world.y, graze.nx, graze.ny);
      this.setFlag('ui.wallGraze', undefined);
    }

    const enemyEaten = this.getFlag<{
      x: number;
      y: number;
      roomId: string;
      name?: string;
      kind?: string;
      healed?: number;
    }>('ui.enemyEaten');
    if (enemyEaten) {
      const world = this.tileToWorldInRoom({ x: enemyEaten.x, y: enemyEaten.y }, enemyEaten.roomId);
      this.juice.enemyEaten(world.x, world.y);
      this.showRaccoonForageFeedbackAt(world.x, world.y);
      const label = enemyEaten.name ? `+ ${enemyEaten.name}` : '+ Enemy';
      const popup = this.add
        .text(
          world.x,
          world.y - 14,
          enemyEaten.healed ? `${label}  +${enemyEaten.healed} heart` : label,
          {
            fontFamily: 'monospace',
            fontSize: '14px',
            color: '#ffcf8a',
          },
        )
        .setDepth(26)
        .setOrigin(0.5, 1);
      this.tweens.add({
        targets: popup,
        y: world.y - 40,
        alpha: 0,
        duration: 620,
        ease: 'Cubic.easeOut',
        onComplete: () => popup.destroy(),
      });
      this.setFlag('ui.enemyEaten', undefined);
    }

    const enemySnakeDefeated = this.getFlag<{
      x: number;
      y: number;
      roomId: string;
      kind?: string;
      reason?: string;
      length?: number;
    }>('ui.enemySnakeDefeated');
    if (enemySnakeDefeated) {
      const world = this.tileToWorldInRoom(
        { x: enemySnakeDefeated.x, y: enemySnakeDefeated.y },
        enemySnakeDefeated.roomId,
      );
      this.juice.enemySnakeDefeated(world.x, world.y, enemySnakeDefeated.length ?? 1);
      const popup = this.add
        .text(world.x, world.y - 16, '+ Snake Down', {
          fontFamily: 'monospace',
          fontSize: '14px',
          color: '#ffd166',
          stroke: '#1a0810',
          strokeThickness: 3,
        })
        .setDepth(27)
        .setOrigin(0.5, 1);
      this.tweens.add({
        targets: popup,
        y: world.y - 46,
        alpha: 0,
        scale: 1.08,
        duration: 700,
        ease: 'Cubic.easeOut',
        onComplete: () => popup.destroy(),
      });
      this.setFlag('ui.enemySnakeDefeated', undefined);
    }

    const enemySnakeNear = this.getFlag<{
      x: number;
      y: number;
      roomId: string;
      distance?: number;
      kind?: string;
    }>('ui.enemySnakeNear');
    if (enemySnakeNear) {
      const interval =
        enemySnakeNear.distance !== undefined && enemySnakeNear.distance <= 1 ? 260 : 520;
      if (this.time.now - this.lastEnemySnakeNearFxAtMs >= interval) {
        const world = this.tileToWorldInRoom(
          { x: enemySnakeNear.x, y: enemySnakeNear.y },
          enemySnakeNear.roomId,
        );
        this.juice.enemySnakeNear(world.x, world.y, enemySnakeNear.distance ?? 3);
        this.lastEnemySnakeNearFxAtMs = this.time.now;
      }
      this.setFlag('ui.enemySnakeNear', undefined);
    }

    const wandererReveal = this.getFlag<{
      x: number;
      y: number;
      roomId: string;
      id: string;
    }>('ui.wandererReveal');
    if (wandererReveal) {
      const world = this.tileToWorldLocalInRoom({ x: wandererReveal.x, y: wandererReveal.y });
      this.juice.wandererReveal(world.x, world.y);
      this.setFlag('ui.wandererReveal', undefined);
    }

    const relationshipReward = this.getFlag<{ reward: RelationshipReward }>(
      'ui.relationshipReward',
    );
    if (relationshipReward) {
      this.showQuestHintPopup(
        this.describeRelationshipReward(relationshipReward.reward),
        '#ffbdfd',
      );
      this.setFlag('ui.relationshipReward', undefined);
    }

    const playerShot = this.getFlag<{
      x: number;
      y: number;
      roomId: string;
      dx: number;
      dy: number;
      style?: 'bullet' | 'football' | 'sword';
      cells?: Vector2Like[];
      presentationId?: number;
    }>('ui.playerShot');
    if (playerShot) {
      const world = this.tileToWorldInRoom({ x: playerShot.x, y: playerShot.y }, playerShot.roomId);
      if (playerShot.style === 'football') {
        this.juice.footballShot(world.x, world.y, playerShot.dx, playerShot.dy);
      } else if (playerShot.style === 'sword') {
        if (playerShot.roomId === this.currentRoomId) {
          this.juice.playerSword(
            (playerShot.cells ?? []).map((cell) => this.tileToWorldLocalInRoom(cell)),
            this.grid.cell,
          );
        }
      } else if (
        playerShot.presentationId === undefined ||
        !this.predictedShots.delete(playerShot.presentationId)
      ) {
        this.juice.playerShot(world.x, world.y, playerShot.dx, playerShot.dy);
      }
      this.setFlag('ui.playerShot', undefined);
    }
    const footballPass = this.getFlag<{
      roomId: string;
      from: Vector2Like;
      to: Vector2Like;
    }>('ui.footballPass');
    if (footballPass) {
      const from = this.tileToWorldInRoom(footballPass.from, footballPass.roomId);
      const to = this.tileToWorldInRoom(footballPass.to, footballPass.roomId);
      this.juice.footballPass(from.x, from.y, to.x, to.y);
      this.setFlag('ui.footballPass', undefined);
    }
    const footballCatch = this.getFlag<{
      roomId: string;
      x: number;
      y: number;
      score: number;
    }>('ui.footballCatch');
    if (footballCatch) {
      const world = this.tileToWorldInRoom(
        { x: footballCatch.x, y: footballCatch.y },
        footballCatch.roomId,
      );
      this.juice.footballCatch(world.x, world.y);
      this.showQuestHintPopup(`Football caught. +${footballCatch.score} score.`, '#f3eee2');
      this.setFlag('ui.footballCatch', undefined);
    }
    const footballFumble = this.getFlag<{
      roomId: string;
      x: number;
      y: number;
    }>('ui.footballFumble');
    if (footballFumble) {
      const world = this.tileToWorldInRoom(
        { x: footballFumble.x, y: footballFumble.y },
        footballFumble.roomId,
      );
      this.juice.footballFumble(world.x, world.y);
      this.setFlag('ui.footballFumble', undefined);
    }

    const playerHit = this.getFlag<{
      x: number;
      y: number;
      roomId: string;
      health: number;
      maxHealth: number;
      source?: 'enemy' | 'npc-hostile' | 'duelist' | 'freak-joey' | 'player';
    }>('ui.playerHit');
    if (playerHit) {
      const world = this.tileToWorldInRoom({ x: playerHit.x, y: playerHit.y }, playerHit.roomId);
      this.juice.playerHit(
        world.x,
        world.y,
        playerHit.health,
        playerHit.maxHealth,
        playerHit.source,
      );
      this.setFlag('ui.playerHit', undefined);
    }

    const villageReveal = this.getFlag<{
      roomId: string;
      name: string;
      x: number;
      y: number;
    }>('ui.villageReveal');
    if (villageReveal) {
      const world = this.tileToWorldLocalInRoom({ x: villageReveal.x, y: villageReveal.y });
      this.juice.villageReveal(world.x, world.y);
      const title = villageReveal.name.toUpperCase();
      this.emitNotificationShown({
        kind: 'town-entry',
        title,
        message: title,
        source: 'village.entered',
        durationMs: 2920,
        screenPosition: 'top-left',
        color: '#f6e7c1',
        metadata: villageReveal,
      });
      this.villageHud.setText(title).setAlpha(0).setY(12).setVisible(true);
      this.tweens.add({
        targets: this.villageHud,
        alpha: 1,
        y: 18,
        duration: 320,
        ease: 'Cubic.easeOut',
      });
      this.tweens.add({
        targets: this.villageHud,
        alpha: 0,
        y: 26,
        delay: 1700,
        duration: 900,
        ease: 'Cubic.easeIn',
        onComplete: () => this.villageHud.setVisible(false),
      });
      this.showQuestHintPopup(`${villageReveal.name} stirs around you.`, '#f6e7c1');
      this.setFlag('ui.villageReveal', undefined);
    }
    const townReveal = this.getFlag<{
      roomId: string;
      name: string;
      mood: string;
      law?: string;
      wantedLevel: number;
      x: number;
      y: number;
    }>('ui.townReveal');
    if (townReveal) {
      const world = this.tileToWorldLocalInRoom({ x: townReveal.x, y: townReveal.y });
      this.juice.villageReveal(world.x, world.y);
      const title = townReveal.name.toUpperCase();
      const message = `${title}\n${formatTownMood(townReveal.mood as never)} | Wanted ${townReveal.wantedLevel}`;
      this.emitNotificationShown({
        kind: 'town-entry',
        title,
        message,
        source: 'town.entered',
        durationMs: 3420,
        screenPosition: 'top-left',
        color: '#f6e7c1',
        metadata: townReveal,
      });
      this.villageHud.setText(message).setAlpha(0).setY(12).setVisible(true);
      this.tweens.add({
        targets: this.villageHud,
        alpha: 1,
        y: 18,
        duration: 320,
        ease: 'Cubic.easeOut',
      });
      this.tweens.add({
        targets: this.villageHud,
        alpha: 0,
        y: 32,
        delay: 2200,
        duration: 900,
        ease: 'Cubic.easeIn',
        onComplete: () => this.villageHud.setVisible(false),
      });
      this.showQuestHintPopup(
        `${townReveal.name}: ${townReveal.law ?? 'Mind the notice board.'}`,
        '#f6e7c1',
      );
      this.setFlag('ui.townReveal', undefined);
    }
    const libertyLandmarkReveal = this.getFlag<{
      roomId: string;
      name: string;
      subtitle: string;
      x: number;
      y: number;
      kind: string;
    }>('ui.libertyLandmarkReveal');
    if (libertyLandmarkReveal) {
      const world = this.tileToWorldInRoom(
        { x: libertyLandmarkReveal.x, y: libertyLandmarkReveal.y },
        libertyLandmarkReveal.roomId,
      );
      this.juice.villageReveal(world.x, world.y);
      this.juice.neonFlicker(world.x, world.y - 18);
      const message = `${libertyLandmarkReveal.name.toUpperCase()}\n${libertyLandmarkReveal.subtitle}`;
      this.emitNotificationShown({
        kind: 'building-entry',
        title: libertyLandmarkReveal.name,
        message,
        source: 'landmark.entered',
        durationMs: 3320,
        screenPosition: 'top-left',
        color: '#f6e7c1',
        metadata: libertyLandmarkReveal,
      });
      this.villageHud.setText(message).setAlpha(0).setY(12).setVisible(true);
      this.tweens.add({
        targets: this.villageHud,
        alpha: 1,
        y: 18,
        duration: 320,
        ease: 'Cubic.easeOut',
      });
      this.tweens.add({
        targets: this.villageHud,
        alpha: 0,
        y: 34,
        delay: 2100,
        duration: 900,
        ease: 'Cubic.easeIn',
        onComplete: () => this.villageHud.setVisible(false),
      });
      this.showQuestHintPopup(
        `${libertyLandmarkReveal.subtitle}: ${libertyLandmarkReveal.name}`,
        '#f6e7c1',
      );
      this.setFlag('ui.libertyLandmarkReveal', undefined);
    }
    const townHostility = this.getFlag<{
      roomId: string;
      x: number;
      y: number;
      label: string;
    }>('ui.townHostility');
    if (townHostility) {
      const world = this.tileToWorldInRoom(
        { x: townHostility.x, y: townHostility.y },
        townHostility.roomId,
      );
      this.juice.notice(world.x, world.y, 0xff6b6b, true);
      this.showQuestHintPopup(townHostility.label, '#ff6b6b');
      this.setFlag('ui.townHostility', undefined);
    }
    const biomeReveal = this.getFlag<{
      roomId: string;
      biomeId: string;
      title: string;
      temperature: string;
      dangerLevel: number;
    }>('ui.biomeReveal');
    if (biomeReveal) {
      const room = this.snakeGame.getCurrentRoom();
      const color = room.backgroundColor;
      const center = {
        x: (this.grid.cols * this.grid.cell) / 2,
        y: (this.grid.rows * this.grid.cell) / 2,
      };
      this.juice.biomeReveal(center.x, center.y, color);
      const message = `${biomeReveal.title.toUpperCase()}\nTemp: ${biomeReveal.temperature}  Danger: ${biomeReveal.dangerLevel}/10`;
      this.emitNotificationShown({
        kind: 'biome-entry',
        title: biomeReveal.title,
        message,
        source: 'biome.entered',
        durationMs: 2740,
        screenPosition: 'upper-center',
        metadata: biomeReveal,
      });
      this.biomeHud.setText(message).setAlpha(0).setY(36).setVisible(true);
      this.tweens.add({
        targets: this.biomeHud,
        alpha: 1,
        y: 42,
        duration: 340,
        ease: 'Cubic.easeOut',
      });
      this.tweens.add({
        targets: this.biomeHud,
        alpha: 0,
        y: 50,
        delay: 1500,
        duration: 900,
        ease: 'Cubic.easeIn',
        onComplete: () => this.biomeHud.setVisible(false),
      });
      if (
        biomeReveal.biomeId === 'mosaic-coast' &&
        !this.getFlag<boolean>('ui.mosaicCoastTutorialShown')
      ) {
        this.showQuestHintPopup(
          'Mosaic Coast: direct sun raises HEAT. Blue shade pauses it. Fountains cool you down.',
          '#9ad1ff',
        );
        this.setFlag('ui.mosaicCoastTutorialShown', true);
      }
      if (
        biomeReveal.biomeId === 'emerald-sound' &&
        !this.getFlag<boolean>('ui.seattlePhotoShown')
      ) {
        this.showSeattlePhotoPopup();
        this.setFlag('ui.seattlePhotoShown', true);
      }
      this.setFlag('ui.biomeReveal', undefined);
    }
  }

  private handleRunDeltaFeedback(
    scoreBefore: number,
    lengthBefore: number,
    scoreAfter = this.snakeGame.getScore(),
    lengthAfter = this.snakeGame.getSnakeLength(),
    head: Vector2Like | null = this.snakeGame.getSnakeBody()[0] ?? null,
  ): void {
    if (!head) {
      this.lastJuicedScore = this.snakeGame.getScore();
      this.lastJuicedLength = this.snakeGame.getSnakeLength();
      return;
    }

    const world = this.tileToWorld(head);
    const scoreDelta = scoreAfter - scoreBefore;
    const lengthDelta = lengthAfter - lengthBefore;

    if (scoreDelta !== 0 && scoreAfter !== this.lastJuicedScore) {
      this.juice.scoreDelta(world.x, world.y, scoreDelta);
    }
    if (lengthDelta > 0 && lengthAfter !== this.lastJuicedLength) {
      this.juice.lengthGain(world.x, world.y, lengthDelta);
    } else if (lengthDelta < 0 && lengthAfter !== this.lastJuicedLength) {
      this.playControllerFeedback('impact');
    }
    this.lastJuicedScore = scoreAfter;
    this.lastJuicedLength = lengthAfter;
  }

  private showSpecialAppleEffectNotification(typeId?: string): void {
    if (!typeId || typeId === 'normal' || typeId === 'caffeinated') return;
    const type = defaultGameConfig.apples.types.find((candidate) => candidate.id === typeId);
    if (!type) return;
    const rewards = this.describeAppleRewards(type.behavior);
    const message = rewards.length > 0 ? `${type.label}: ${rewards.join(', ')}.` : type.label;
    this.showQuestHintPopup(message, '#fff3a8');
  }

  private describeAppleRewards(
    behavior: GameConfig['apples']['types'][number]['behavior'],
  ): string[] {
    switch (behavior) {
      case 'shielded':
        return ['dangerous bite', 'revival or death check'];
      case 'gold':
        return ['bonus growth', 'bonus score'];
      case 'skittish':
        return ['moves away until caught'];
      case 'mochi':
        return ['extra stretch'];
      case 'wasabi':
        return ['spicy blast'];
      case 'yuzu':
        return ['wall clarity'];
      case 'koi':
        return ['flowing current'];
      case 'coldBeer':
        return ['chill recovery'];
      case 'love':
        return ['relationship warmth'];
      case 'treat':
        return ['treat dance'];
      default:
        return ['special effect applied'];
    }
  }

  private activateCaffeinatedAppleBoost(): void {
    this.caffeinatedAppleBoostExpirationsMs = [
      ...this.caffeinatedAppleBoostExpirationsMs.filter((expiresAt) => this.time.now < expiresAt),
      this.time.now + SnakeScene.CAFFEINATED_APPLE_BOOST_MS,
    ];
    this.applyCaffeinatedAppleBoostScalar();
    const stacks = this.caffeinatedAppleBoostExpirationsMs.length;
    this.showQuestHintPopup(
      stacks > 1 ? `Caffeinated apple: speed boost x${stacks}!` : 'Caffeinated apple: speed boost!',
      '#c47a3a',
    );
  }

  private applyCaffeinatedAppleBoostScalar(): void {
    this.skillTree.applyActionStepIntervalScalar(1, SnakeScene.CAFFEINATED_APPLE_SPEED_SOURCE);
    const stacks = this.caffeinatedAppleBoostExpirationsMs.length;
    if (stacks <= 0) {
      return;
    }
    const currentIntervalMs = this.getActionStepIntervalMs();
    const scalar = calculateCaffeinatedAppleIntervalScalar({
      currentIntervalMs,
      baseIntervalMs: this.baseActionStepIntervalMs,
      stackCount: stacks,
      baseSpeedBonus: SnakeScene.CAFFEINATED_APPLE_BASE_SPEED_BONUS,
    });

    this.skillTree.applyActionStepIntervalScalar(scalar, SnakeScene.CAFFEINATED_APPLE_SPEED_SOURCE);
  }

  private tickCaffeinatedAppleBoost(): void {
    if (this.caffeinatedAppleBoostExpirationsMs.length === 0) {
      return;
    }
    const active = this.caffeinatedAppleBoostExpirationsMs.filter(
      (expiresAt) => this.time.now < expiresAt,
    );
    if (active.length === this.caffeinatedAppleBoostExpirationsMs.length) {
      return;
    }
    this.caffeinatedAppleBoostExpirationsMs = active;
    this.applyCaffeinatedAppleBoostScalar();
  }

  private playTreatDance(worldPosition: { x: number; y: number } | null): void {
    if (!worldPosition) return;

    // Sparkle burst at the treat location
    const sparkleCount = 12;
    const sparkles: Phaser.GameObjects.Rectangle[] = [];
    for (let i = 0; i < sparkleCount; i++) {
      const angle = (Math.PI * 2 * i) / sparkleCount;
      const distance = 16 + this.random() * 12;
      const sparkle = this.add
        .rectangle(worldPosition.x, worldPosition.y, 4, 4, 0xffb7ff, 1)
        .setOrigin(0.5)
        .setDepth(100);
      sparkles.push(sparkle);
      this.tweens.add({
        targets: sparkle,
        x: worldPosition.x + Math.cos(angle) * distance,
        y: worldPosition.y + Math.sin(angle) * distance,
        alpha: 0,
        scaleX: 0.3,
        scaleY: 0.3,
        duration: 400 + this.random() * 200,
        ease: 'Cubic.easeOut',
        onComplete: () => sparkle.destroy(),
      });
    }

    // Floating "TREAT!" text that bounces
    const treatText = this.add
      .text(worldPosition.x, worldPosition.y - 20, 'TREAT!', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#ffb7ff',
        stroke: '#4a0040',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0)
      .setDepth(100);
    this.tweens.add({
      targets: treatText,
      y: worldPosition.y - 60,
      alpha: 0,
      duration: 900,
      ease: 'Cubic.easeOut',
      onComplete: () => treatText.destroy(),
    });

    // Happy wiggle on the camera (subtle)
    const wiggle = { angle: 0 };
    this.tweens.add({
      targets: wiggle,
      angle: 0.02,
      duration: 80,
      yoyo: true,
      repeat: 4,
      ease: 'Sine.easeInOut',
    });
  }

  private draw(): void {
    // Suppress generic HUDs in house
    this.setFlag(
      'ui.suppressHud',
      this.titleVisible ||
        this.isInHouse() ||
        this.deathCutscene !== null ||
        this.choicePopupVisible ||
        Boolean(this.booth || this.arcadeSnakeRenderer?.isOpen()),
    );
    const session = this.gameSession;
    // Local commands can mutate the live game between publications. Use the
    // lightweight live render projection, not a full replication snapshot or
    // potentially stale last-published state. Keep currentSnapshot reserved
    // for the complete session publications consumed elsewhere.
    const localRender = !this.sceneClient && session instanceof LocalGameSession;
    const snapshot =
      localRender && session instanceof LocalGameSession
        ? session.getLocalRenderSnapshot()
        : this.sceneClient && this.currentSnapshot
          ? this.currentSnapshot
          : session.getSnapshot();
    if (!localRender) this.currentSnapshot = snapshot;
    const authoritativePlayer = snapshot.players[snapshot.localPlayerId];
    const predictedMovement = this.drivingCar
      ? undefined
      : this.gameConnection.getMovementPresentation?.();
    const localPlayer =
      authoritativePlayer && predictedMovement
        ? { ...authoritativePlayer, ...predictedMovement }
        : authoritativePlayer;
    const theme = this.getActiveSnakeTheme();
    const appearance: import('../players/playerTypes.js').PlayerAppearance = {
      themeId: theme.id,
      palette: theme.palette,
      activeHat: theme.id === 'unicorn' ? 'unicorn-horn' : this.snakeCosmetics.activeHat,
      renderStyle: theme.id === 'retro-grid' ? 'retro-grid' : 'sprite',
    };
    // Field-joined signature: same coverage as the old JSON.stringify, but
    // no serialization pass on the hot draw path.
    const appearanceSignature = [
      appearance.themeId,
      appearance.palette.baseColor,
      appearance.palette.bellyColor,
      appearance.palette.patternColor,
      appearance.palette.outlineColor,
      appearance.palette.eyeColor,
      appearance.activeHat ?? '',
      appearance.renderStyle,
    ].join('|');
    if (this.publishedAppearance !== appearanceSignature) {
      this.publishedAppearance = appearanceSignature;
      void this.gameConnection.send({
        type: 'cosmeticAction',
        appearance,
        playerId: this.snakeGame.getLocalPlayerId(),
      });
    }
    const visibleRoomId = localPlayer?.roomId ?? snapshot.viewport.centerRoomId;
    const cachedPredictedRoom = predictedMovement
      ? this.snakeGame.peekCachedRoom(visibleRoomId)
      : undefined;
    const roomSnapshot: GameSnapshot['viewport']['rooms'][string] | undefined =
      snapshot.viewport.rooms[visibleRoomId] ??
      (cachedPredictedRoom
        ? { id: visibleRoomId, room: cachedPredictedRoom, layout: cachedPredictedRoom.layout }
        : undefined);
    const binocularsView =
      (this.surveyViewportActive ||
        this.drivingCar?.kind === 'helicopter' ||
        this.surveyScale < 1) &&
      localPlayer
        ? this.buildBinocularsRenderView(localPlayer.roomId, localPlayer.body[0], roomSnapshot)
        : null;
    const hadSurveyRooms = this.surveyRooms.length > 0;
    this.surveyRooms = binocularsView?.rooms ?? [];
    const room = roomSnapshot?.room ?? this.snakeGame.getCurrentRoom();
    const snakeBody = localPlayer?.body ?? Array.from(this.snakeGame.getSnakeBody());
    const renderedSnakeBody = this.drivingCar?.roomId === room.id ? [] : snakeBody;
    const mountedPeers = new Set(
      localRender
        ? this.snakeGame
            .getPlayers()
            .filter((player) => Boolean(player.snake.flags['vehicle.active']))
            .map((player) => player.id)
        : (snapshot.clientState?.cars ?? []).flatMap((car) =>
            car.driver?.kind === 'player' ? [car.driver.id] : [],
          ),
    );
    let currentApple = roomSnapshot ? (roomSnapshot.apples ?? null) : this.currentApple;
    let visibleAppleSnapshots =
      roomSnapshot?.appleSnapshots ?? this.snakeGame.getAppleSnapshots(room.id);
    let hiddenAppleTile: Vector2Like | undefined;
    if (this.sceneClient && !binocularsView) {
      this.appleBites.useEpoch(snapshot.replication?.epoch);
      const now = performance.now();
      const revision = authoritativePlayer?.movementRevision ?? 0;
      const predictedRevision = this.gameConnection.getMovementPresentationRevision?.() ?? revision;
      const head = predictedMovement?.body[0];
      const eligible =
        this.remoteConnectionStatus === 'connected' &&
        Boolean(authoritativePlayer?.alive && authoritativePlayer.movementPredictionAllowed) &&
        room.id === authoritativePlayer?.roomId;
      const [roomX, roomY] = this.parseRoomCoordinates(room.id);
      const actualHead = authoritativePlayer?.body[0];
      const apples = visibleAppleSnapshots ?? (currentApple ? [currentApple] : []);
      this.appleBites.pruneExpired(now);
      const visible = apples.filter((apple) => {
        const authoritativeAtApple =
          actualHead?.x === apple.position.x + roomX * this.grid.cols &&
          actualHead?.y === apple.position.y + roomY * this.grid.rows;
        const localEligible = eligible && apple.roomId === room.id;
        let hidden = this.appleBites.hidden(
          apple,
          revision,
          now,
          localEligible,
          authoritativeAtApple,
        );
        if (!hidden && localEligible && head && predictedMovement && predictedRevision > revision) {
          const tile = { x: head.x - roomX * this.grid.cols, y: head.y - roomY * this.grid.rows };
          if (
            this.appleBites.predict(
              apple,
              tile,
              predictedRevision,
              now,
              predictedMovement.direction,
            )
          ) {
            this.playAppleBite(this.tileToWorldLocalInRoom(tile), apple.typeId);
            hidden = true;
          }
        }
        if (
          hidden &&
          currentApple &&
          apple.position.x === currentApple.position.x &&
          apple.position.y === currentApple.position.y
        ) {
          hiddenAppleTile = apple.position;
          currentApple = null;
        }
        return !hidden;
      });
      if (visibleAppleSnapshots !== undefined) visibleAppleSnapshots = visible;
    }
    const placedAlchemyStation = this.snakeGame.getAlchemyState().placedStation;
    const wallSenseRadius = Math.max(
      0,
      this.getFlag<number>('equipment.wallSenseRadiusBonus') ?? 0,
    );
    const pActive = this.getFlag<{ kind: string; remaining: number; total?: number }>(
      'powerup.active',
    );
    const drowning = this.getFlag<{ remaining: number; total: number; ratio: number }>(
      'ui.drowning',
    );
    const ghostly = Boolean(this.getFlag<boolean>('player.revivalGhostActive'));
    const drowningDanger = drowning ? 1 - Math.max(0, Math.min(1, drowning.ratio)) : 0;
    const snakeColor = drowning
      ? Phaser.Display.Color.GetColor(
          Math.round(78 - drowningDanger * 68),
          Math.round(156 - drowningDanger * 132),
          Math.round(132 - drowningDanger * 92),
        )
      : pActive
        ? 0x9b5de5
        : undefined;
    const temperature = this.snakeGame.getPlayerTemperature();
    const starforgedSnakePalette = this.getFlag<SnakeSpritePalette>('starforged.snakePalette');
    // getActiveSnakeTheme() rebuilds the theme definition table (Map + Set +
    // village style objects) on every call; draw() used to pay that twice.
    const activeSnakeTheme = theme;
    const visibleBombs =
      binocularsView?.rooms.flatMap((entry) => [...(entry.bombs ?? [])]) ??
      roomSnapshot?.bombs ??
      this.snakeGame.getBombs(room.id);
    const direction = localPlayer?.direction ?? this.snakeGame.getDirection();
    const bullets = roomSnapshot?.bullets ?? this.snakeGame.getEnemyBullets(room.id);
    const baseAtmosphere = this.snakeGame.getAtmosphereForRoom(room);
    this.snakeRenderer.deed = this.snakeGame.getDeed();
    const visibleCars = new Map<string, readonly ParkedCar[]>();
    for (const entry of binocularsView?.rooms ?? [{ roomId: room.id }])
      visibleCars.set(entry.roomId, this.snakeGame.getCars(entry.roomId));
    const atmosphere = this.dynamicLighting
      ? this.withRoomLightSources(
          baseAtmosphere,
          snakeBody,
          room.id,
          this.firstPersonInputFacing ?? direction,
          visibleCars,
          bullets,
        )
      : baseAtmosphere;
    this.atmosphereAudioManager.updateAudio(atmosphere);
    const moon = atmosphere.state.skyEvent;
    const announcement = moonAnnouncement(atmosphere.state);
    if (moon && announcement) {
      const key = `${atmosphere.state.worldDay}:${moon.seed}:${moon.current}`;
      if (this.announcedMoonSeed !== key) {
        this.announcedMoonSeed = key;
        this.showQuestHintPopup(announcement.title, announcement.color);
        this.showQuestHintPopup(announcement.subtitle, '#f4dfff');
      }
    }
    this.cameras.main.setZoom(1);
    this.cameras.main.setScroll(0, 0);
    const enemies = roomSnapshot?.enemies ?? this.snakeGame.getEnemies(room.id);
    const followers = roomSnapshot?.followers ?? [];
    const animals = roomSnapshot?.animals ?? this.snakeGame.getAnimals(room.id);
    const footballs = roomSnapshot?.footballs ?? this.snakeGame.getFootballs(room.id);
    const alchemyStation = placedAlchemyStation
      ? {
          roomId: placedAlchemyStation.roomId,
          x: placedAlchemyStation.position.x,
          y: placedAlchemyStation.position.y,
        }
      : null;
    const computer = this.sceneClient ? undefined : this.snakeGame.getComputerInRoom(room.id);
    const dlss5PresentationEnabled = this.isDlss5PresentationEnabled();
    const firstPersonRendered = this.shouldRenderFirstPerson({
      localPlayer: Boolean(localPlayer),
      roomSnapshot: Boolean(roomSnapshot),
      binocularsActive: Boolean(binocularsView),
    });
    const presentationScene =
      roomSnapshot && (firstPersonRendered || (dlss5PresentationEnabled && !binocularsView))
        ? this.buildCurrentWorldPresentationScene(
            { ...roomSnapshot, appleSnapshots: visibleAppleSnapshots },
            {
              snakeBody,
              direction,
              apple: currentApple,
              hiddenAppleTile,
              enemies,
              followers,
              animals,
              bullets,
              footballs,
              bombs: visibleBombs,
              alchemyStation,
              computer,
              atmosphere,
            },
          )
        : null;
    const displayPresentationScene =
      presentationScene && dlss5PresentationEnabled
        ? this.dlss5PresentationProcessor.process(
            presentationScene,
            this.time.now,
            this.actionStepIntervalMs,
          )
        : presentationScene;
    if (!dlss5PresentationEnabled) {
      this.dlss5PresentationProcessor.reset();
    }
    if (firstPersonRendered) {
      this.firstPersonInputFacing ??= direction;
      this.snakeRenderer.hide();
      const movement = this.buildFirstPersonMovementPresentationState(
        roomSnapshot!,
        snakeBody,
        direction,
      );
      this.firstPersonRenderer.render({
        dynamicLighting: this.dynamicLighting,
        roomSnapshot: {
          ...roomSnapshot!,
          enemies,
          followers,
          animals,
        },
        snakeBody,
        direction,
        apple: currentApple,
        atmosphere,
        renderTimeMs: this.time.now,
        manualStepActive: this.isManualHouseMovementActive(),
        presentationScene: displayPresentationScene!,
        movement,
      });
    } else {
      this.firstPersonInputFacing = null;
      this.firstPersonRenderer.hide();
      const townDoorBanner = binocularsView
        ? undefined
        : this.snakeGame.getTownDoorBanner(this.townBannerEntranceId);
      this.townBannerEntranceId = townDoorBanner?.entranceId;

      this.snakeRenderer.render(room, renderedSnakeBody, room.id, currentApple, {
        dynamicLighting: this.dynamicLighting,
        townDoorBanner,
        dance: this.booth?.frame,
        arcaneAction: this.getFlag<{
          sequence: number;
          kind: 'firebolt' | 'drink';
          itemId?: string;
          direction?: Vector2Like;
          roomId: string;
        }>('ui.arcaneAction'),
        hiddenAppleTile,
        appleSnapshots: visibleAppleSnapshots,
        wallSenseRadius,
        snakeColor,
        poweredUp: Boolean(pActive),
        ghostly,
        direction,
        characterMode: this.snakeGame.getCharacterMode(),
        equippedWeaponId: this.drivingCar
          ? undefined
          : this.snakeGame.getInventory().getEquipped('weapon'),
        snakeRenderStyle: activeSnakeTheme.id === 'retro-grid' ? 'retro-grid' : 'sprite',
        otherPlayers: Object.values(snapshot.players)
          .filter(
            (player) =>
              !player.isLocal &&
              player.alive &&
              !mountedPeers.has(player.id) &&
              (binocularsView
                ? binocularsView.roomIds.has(player.roomId)
                : player.roomId === room.id),
          )
          .map((player) => ({
            id: player.id,
            name: player.name,
            body: player.body,
            presentationBody: this.gameConnection.getPeerMovementPresentation?.(player.id)?.body,
            direction: player.direction,
            appearance: player.appearance,
            equippedWeaponId: binocularsView ? null : player.equippedWeaponId,
            activeEmoticon: player.activeEmoticon,
          })),
        localPlayerName: this.sceneClient ? localPlayer?.name : undefined,
        snakePalette: starforgedSnakePalette ?? activeSnakeTheme.palette,
        activeHat:
          activeSnakeTheme.id === 'unicorn' ? 'unicorn-horn' : this.snakeCosmetics.activeHat,
        activeEmoticon: this.getActiveEmoticonForRender(),
        enemies,
        followers,
        bullets,
        footballs,
        bombs: visibleBombs,
        animals,
        alchemyStation,
        computer,
        atmosphere,
        presentationScene:
          !binocularsView && dlss5PresentationEnabled && displayPresentationScene
            ? displayPresentationScene
            : undefined,
        thermalBody: temperature,
        lightningStrike: binocularsView ? null : this.snakeGame.getLightningStrikeView(room.id),
        wallCollisionHold: binocularsView ? null : this.snakeGame.getWallCollisionHold(),
        renderTimeMs: this.time.now,
        renderRooms: binocularsView?.rooms,
        renderScale: binocularsView?.scale ?? 1,
        surveyBackgroundColor: binocularsView
          ? (roomId) => this.snakeGame.getRoomBackgroundColor(roomId)
          : undefined,
      });
    }
    if (predictedMovement) this.gameConnection.recordMovementFrame?.(direction);
    this.drawStructurePlacementPreview(!binocularsView && !firstPersonRendered);
    this.aircraftGraphics?.clear();
    this.groundVehicleGraphics?.clear();
    if (!firstPersonRendered) {
      if (binocularsView) {
        for (const entry of binocularsView.rooms) {
          for (const car of visibleCars.get(entry.roomId) ?? []) {
            if (car.id !== this.drivingCar?.id)
              this.drawCar(car, false, entry.offset, binocularsView.scale);
          }
          if (this.drivingCar?.roomId === entry.roomId)
            this.drawCar(this.drivingCar, true, entry.offset, binocularsView.scale);
        }
      } else {
        this.drawCars(room.id, visibleCars.get(room.id) ?? []);
      }
    }
    this.juice.setBombFuseActive(visibleBombs.length > 0);
    this.updateDrowningVisuals(drowningDanger);
    this.updateRevivalGhostVisuals(ghostly, snakeBody[0]);

    // Ambient cherry blossom particles for cherry-garden rooms AND jade-peak-province biome
    const isCherryGarden = room.archetypeId === 'cherry-garden';
    const isJadePeak = room.biomeId === 'jade-peak-province';
    if (isCherryGarden && !this._hasCherryBlossomAmbient) {
      this.juice.startCherryBlossomAmbient();
      this._hasCherryBlossomAmbient = true;
    } else if (!isCherryGarden && this._hasCherryBlossomAmbient) {
      this.juice.stopCherryBlossomAmbient();
      this._hasCherryBlossomAmbient = false;
    }
    // Jade Peak Province: full Japanese ambient effects
    if (isJadePeak && !this._hasJadePeakAmbient) {
      this.juice.startJadePeakAmbient();
      this._hasJadePeakAmbient = true;
    } else if (!isJadePeak && this._hasJadePeakAmbient) {
      this.juice.stopJadePeakAmbient();
      this._hasJadePeakAmbient = false;
    }

    // Unicorn theme: rainbow glitter particles
    const isUnicorn = activeSnakeTheme.id === 'unicorn';
    if (isUnicorn && !this._hasUnicornGlitter) {
      this.juice.startUnicornGlitter();
      this._hasUnicornGlitter = true;
    } else if (!isUnicorn && this._hasUnicornGlitter) {
      this.juice.stopUnicornGlitter();
      this._hasUnicornGlitter = false;
    }

    this.updateIntoxicationVisuals();
    const minimapVisible = this.isMinimapEnabled();
    this.minimapRenderer?.setVisible(minimapVisible);
    if (minimapVisible) {
      this.minimapRenderer?.render({
        localPlayerId: this.snakeGame.getLocalPlayerId(),
        claims: this.snakeGame.getRoomClaims(),
        farmRoomIds: this.snakeGame.getFarmRoomIds(),
        currentRoomId: room.id,
        snakeSegments: renderedSnakeBody,
        otherPlayers: Object.values(snapshot.players).filter(
          (player) =>
            !player.isLocal &&
            player.alive &&
            Object.values(snapshot.connections ?? {}).some((peer) => peer.playerId === player.id),
        ),
      });
    }
    this.questHud.update(this.snakeGame.getActiveQuests(), this.grid.cols * this.grid.cell);
    this.questHud.setVisible(!this.isInHouse() && loadPlayerSettings().showQuestHud);
    this.saveUI.updateVisibility();
    this.pauseUI.updateVisibility();
    const health = snapshot.ui.health ?? this.snakeGame.getPlayerHealth();
    const healthRevealed =
      Boolean(this.getFlag<boolean>('ui.healthRevealed')) || health.current < health.max;
    if (health.current < health.max) {
      this.setFlag('ui.healthRevealed', true);
    }
    const heartsText = `Hearts: ${'♥'.repeat(Math.max(0, health.current))}${'♡'.repeat(Math.max(0, health.max - health.current))}`;
    const head = this.snakeGame.getSnakeBody()[0];
    if (this.snakeGame.isRaccoonMode()) {
      this.heartsHud.setText(heartsText.replace('Hearts:', 'Hunger:'));
      if (health.current === 1 && this.lastRaccoonHungerForPopup !== 1) {
        this.showRaccoonImagePopup('sad');
      }
      this.lastRaccoonHungerForPopup = health.current;
    } else {
      this.heartsHud.setText(heartsText);
      this.lastRaccoonHungerForPopup = null;
    }
    this.heartsHud.setPosition(10, 10);
    this.heartsHud.setVisible(!this.isInHouse());
    this.drawConditions();
    const raceHud = raceHudText(
      this.getFlag<UndergroundRace>(UNDERGROUND_RACE_FLAG),
      room.id,
      Number(this.getFlag<number>('timeMs') ?? 0),
    );
    const carHudVisible = Boolean((this.drivingCar || raceHud) && !this.isInHouse());
    if (this.drivingCar) {
      const maxHearts = vehicleMaxHearts(this.drivingCar.kind);
      const carHearts = `${'♥'.repeat(Math.max(0, this.drivingCar.health))}${'♡'.repeat(
        Math.max(0, maxHearts - this.drivingCar.health),
      )}`;
      setHudTextColor(this.carHud, this.drivingCar.health <= 2 ? '#c9ced6' : '#d5d9df');
      this.carHud
        .setText(
          `${this.drivingCar.kind === 'helicopter' ? 'Helicopter' : this.drivingCar.kind === 'bicycle' ? 'Bicycle' : 'Car'}: ${carHearts} ${this.drivingCar.speed.toFixed(1)}${raceHud ? '\n' + raceHud : ''}`,
        )
        .setPosition(10, this.heartsHud.getBounds().bottom + 3)
        .setVisible(carHudVisible);
    } else {
      this.carHud
        .setText(raceHud ?? '')
        .setPosition(10, this.heartsHud.getBounds().bottom + 3)
        .setVisible(carHudVisible);
    }
    const heartsBounds = carHudVisible ? this.carHud.getBounds() : this.heartsHud.getBounds();
    const livesGap = 4;
    this.livesHud.setPosition(10, heartsBounds.bottom + livesGap);
    this.drawRaccoonHungerTimerBar(!this.isInHouse() && !this.titleVisible);
    if (!this.isInHouse() && head && healthRevealed && health.current < health.max) {
      const missingRatio = health.max > 0 ? (health.max - health.current) / health.max : 0;
      if (this.time.now >= this.nextDangerPulseAtMs) {
        const world = this.tileToWorld(head);
        this.juice.dangerPulse(world.x, world.y, missingRatio);
        this.nextDangerPulseAtMs = this.time.now + Math.max(260, 920 - missingRatio * 430);
      }
    }
    const lifeCharges = this.getVisibleLifeCharges();
    if (lifeCharges > 0) {
      this.setFlag('ui.livesRevealed', true);
    }
    if (this.lastVisibleLifeCharges > 0 && lifeCharges < this.lastVisibleLifeCharges) {
      this.juice.extraLifeSpent();
    }
    if (lifeCharges !== this.lastVisibleLifeCharges) {
      getDebugBus()?.emit({
        type: 'snake.lives_changed',
        category: 'snake',
        verbosity: 'normal',
        scene: this.scene.key,
        roomId: room.id,
        data: {
          previousVisibleLifeCharges: this.lastVisibleLifeCharges,
          currentVisibleLifeCharges: lifeCharges,
          previousDisplayedLives: this.lastVisibleLifeCharges + 1,
          currentDisplayedLives: lifeCharges + 1,
          lives: this.getDebugLivesState(),
        },
      });
    }
    this.lastVisibleLifeCharges = lifeCharges;
    this.livesHud.setText(`Lives: ${lifeCharges + 1}`);
    this.livesHud.setVisible(!this.isInHouse() && !this.snakeGame.isRaccoonMode());
    this.updateManeuverHud();
    const pursuit = this.getFlag<import('../world/regionalLaw.js').RegionalPursuit>('law.pursuit');
    const recordKey = room.town ? `town.runtime.${room.town.id}` : undefined;
    const record = recordKey
      ? this.getFlag<import('../world/townRuntime.js').TownRuntimeState>(recordKey)
      : undefined;
    const wanted = pursuit?.wantedLevel ?? record?.wantedLevel ?? 0;
    const searching =
      pursuit &&
      (pursuit.lastKnownRoomId !== room.id ||
        Number(this.getFlag<number>('timeMs') ?? 0) - pursuit.lastSeenAtMs > 1500);
    this.wantedHud
      .setPosition(
        10,
        this.maneuverHud.visible
          ? this.maneuverHud.getBounds().bottom + 4
          : this.livesHud.getBounds().bottom + 4,
      )
      .setText(`${formatWantedStars(wanted)}${searching ? ' SEARCHING' : ''}`)
      .setColor(wanted >= 3 ? '#ff6b6b' : '#ffd166')
      .setVisible(wanted > 0 && !this.isInHouse());
    if (!this.isInHouse()) {
      this.tickThermalBodyJuice(temperature, head);
    }

    if (!this.isInHouse() && head && pActive && this.time.now >= this.nextPowerupSparkAtMs) {
      const world = this.tileToWorld(head);
      this.juice.powerupTick(
        world.x,
        world.y,
        pActive.kind,
        pActive.remaining,
        pActive.total ?? pActive.remaining,
      );
      const progress = pActive.remaining / Math.max(1, pActive.total ?? pActive.remaining);
      this.nextPowerupSparkAtMs = this.time.now + (progress < 0.22 ? 90 : 150);
    }

    const radiation = this.snakeGame.getRadiationTimer();
    const caveTimer = this.getFlag<{ remaining: number; total: number }>('caves.timer');
    if (!this.isInHouse() && radiation) {
      const remainingSeconds = Math.ceil(radiation.remainingMs / 1000);
      const minutes = Math.floor(remainingSeconds / 60)
        .toString()
        .padStart(2, '0');
      const seconds = (remainingSeconds % 60).toString().padStart(2, '0');
      const color =
        remainingSeconds <= 15 ? '#ff3b3b' : remainingSeconds <= 45 ? '#ff9f1c' : '#7cff3a';
      setHudTextColor(this.radiationHud, color);
      this.radiationHud.setText(`RADIOACTIVE SUBSTANCE: ${minutes}:${seconds}`);
      this.radiationHud.setVisible(true);
      if (head && remainingSeconds <= 30 && this.time.now >= this.nextDangerPulseAtMs) {
        const world = this.tileToWorld(head);
        this.juice.dangerPulse(world.x, world.y, remainingSeconds <= 15 ? 1 : 0.72);
        this.nextDangerPulseAtMs = this.time.now + (remainingSeconds <= 15 ? 260 : 420);
      }
    } else if (!this.isInHouse() && caveTimer) {
      const remainingSeconds = Math.ceil(caveTimer.remaining / 10);
      const minutes = Math.floor(remainingSeconds / 60)
        .toString()
        .padStart(2, '0');
      const seconds = (remainingSeconds % 60).toString().padStart(2, '0');
      const progress = caveTimer.remaining / Math.max(1, caveTimer.total);
      const color = progress <= 0.25 ? '#ff3b3b' : progress <= 0.5 ? '#ff9f1c' : '#ffd166';
      setHudTextColor(this.radiationHud, color);
      this.radiationHud.setText(`CAVE COLLAPSE: ${minutes}:${seconds}`);
      this.radiationHud.setVisible(true);
      if (head && remainingSeconds <= 10 && this.time.now >= this.nextDangerPulseAtMs) {
        const world = this.tileToWorld(head);
        this.juice.dangerPulse(world.x, world.y, progress <= 0.15 ? 1 : 0.72);
        this.nextDangerPulseAtMs = this.time.now + (progress <= 0.15 ? 220 : 360);
      }
    } else {
      this.radiationHud.setVisible(false);
    }

    if (binocularsView) {
      // Boss bodies use global tiles, while this graphics layer already applies the survey scale.
      for (const entry of binocularsView.rooms) {
        for (const boss of this.snakeGame.getBosses(entry.roomId)) {
          const style = this.phaseBossStyle(boss, this.time.now);
          for (const [index, segment] of boss.body.entries()) {
            const point = this.snakeRenderer.getWorldPosition(segment, entry.roomId);
            const x = point.x + entry.offset.x * this.grid.cell;
            const y = point.y + entry.offset.y * this.grid.cell;
            const { size, grow, bobY } = this.phaseBossSegmentMetrics(boss, this.time.now, index);
            this.graphics
              .fillStyle(
                style?.color ??
                  (boss.kind === 'angel'
                    ? 0xfff2a8
                    : boss.kind === 'freak-you'
                      ? 0xff2d55
                      : 0xff00ff),
                style?.alpha ?? 0.9,
              )
              .fillRect(x + grow, y + grow + bobY, size, size);
          }
        }
      }
    }
    if (!binocularsView && !firstPersonRendered) {
      // Render bosses
      this.drawFreakYouPortalFx(room.id);
      const bosses = this.snakeGame.getBosses(room.id);
      const timeMs = this.time.now;
      if (!bosses.some((boss) => boss.kind === 'jason-statham')) {
        this.jasonTrail.length = 0;
        this.turkeyAuraAtMs = 0;
      }
      for (const boss of bosses) {
        let bossColor: number;
        let bossAlpha: number;

        const phaseStyle = this.phaseBossStyle(boss, timeMs);
        if (phaseStyle) {
          bossColor = phaseStyle.color;
          bossAlpha = phaseStyle.alpha;
        } else if (boss.kind === 'angel') {
          bossColor = 0xfff2a8;
          bossAlpha = 0.92;
        } else if (boss.kind === 'freak-you') {
          bossColor = 0xff2d55;
          bossAlpha = 0.9;
        } else if (boss.kind === 'freaker-dennis' && boss.rainbowPalette) {
          const palette = defaultGameConfig.freakerDennis?.rainbowPalette;
          if (palette && palette.enabled) {
            const colors = palette.colors;
            const speed = palette.speed ?? 1;
            const tickInterval = speed * 1000;
            const colorIndex = Math.floor(timeMs / tickInterval) % colors.length;
            bossColor = parseInt(colors[colorIndex].replace('#', '0x'), 16);
            bossAlpha = 0.85;
          } else {
            bossColor = 0xff00ff;
            bossAlpha = 0.8;
          }
        } else {
          bossColor = 0xff00ff;
          bossAlpha = 0.8;
        }

        if (boss.kind === 'freak-turkey') {
          this.drawTurkeyDizzyAura(boss, room.id, timeMs);
        }
        if (boss.kind === 'jason-statham') {
          this.drawJasonAttackFx(boss, room.id);
        }

        const isTurkey = boss.kind === 'freak-turkey';
        const cellSize = this.grid.cell;
        for (let index = 0; index < boss.body.length; index += 1) {
          const segment = boss.body[index];
          const [roomX, roomY] = this.parseRoomCoordinates(room.id);
          const localX = segment.x - roomX * this.grid.cols;
          const localY = segment.y - roomY * this.grid.rows;
          if (localX >= 0 && localX < this.grid.cols && localY >= 0 && localY < this.grid.rows) {
            const { x, y } = this.snakeRenderer.getWorldPosition(segment, room.id);
            const isFreakYouHead = boss.kind === 'freak-you' && index < 3;
            const isFreakYouHeadCenter =
              isFreakYouHead &&
              (boss.headCenter
                ? segment.x === boss.headCenter.x && segment.y === boss.headCenter.y
                : index === 1);
            const { size, grow, bobY } = this.phaseBossSegmentMetrics(boss, timeMs, index);
            this.graphics
              .fillStyle(isFreakYouHead ? 0xff7a8f : bossColor, isFreakYouHead ? 0.98 : bossAlpha)
              .fillRect(x + grow, y + grow + bobY, size, size);
            if (isTurkey && index === 0) {
              // Signature gold ring around the turkey head
              this.graphics
                .lineStyle(2, 0xffd166, 0.85)
                .strokeRect(x - 1, y - 1 + bobY, cellSize + 2, cellSize + 2);
            }
            if (isFreakYouHeadCenter) {
              const noseSize = Math.max(3, this.grid.cell * 0.28);
              const noseX =
                x + this.grid.cell / 2 + (boss.direction?.x ?? 0) * this.grid.cell * 0.32;
              const noseY =
                y + this.grid.cell / 2 + (boss.direction?.y ?? 0) * this.grid.cell * 0.32;
              this.graphics.fillStyle(0x7dffe0, 0.95).fillCircle(noseX, noseY, noseSize);
            }
            if (isFreakYouHead) {
              this.graphics
                .lineStyle(2, 0x0b2b25, 0.9)
                .strokeRect(x + 2, y + 2, this.grid.cell - 4, this.grid.cell - 4);
            }
          }
        }
      }

      // Draw bullet train station if present
      if (room.bulletTrainStation) {
        this.drawBulletTrainStation(room.bulletTrainStation);
      }

      // Draw rollercoaster station if present
      if (room.rollercoasterStation) {
        this.drawRollercoasterStation(room.rollercoasterStation);
      }

      if (room.subway) {
        this.drawSubwayStation(room.subway);
      }

      this.drawQuestRoomActors(this.snakeGame.getQuestRoomActors(room.id));
    }

    if (!firstPersonRendered) this.featureManager.call('onRender', this, this.graphics);
    // Only survey frames require a second projection after camera interpolation.
    if (binocularsView || hadSurveyRooms) {
      this.updateVillageResidentSprites();
      this.updateResidentFramePresentation(true);
    }

    // Update simple house HUD
    if (this.isInHouse()) {
      const purchases = (this.getFlag<Record<string, unknown>>('house.purchases') ?? {}) as Record<
        string,
        unknown
      >;
      const expandLevel = Number(this.getFlag<number>('house.expandLevel') ?? 0);
      const expandCap = 5;
      const lines = [
        `House Shop — Score: ${this.score}`,
        `1) Couch (10) ${purchases['couch'] ? '✓' : ''}`,
        `2) Kitchen (15) ${purchases['kitchen'] ? '✓' : ''}`,
        `3) Expand (20) level ${expandLevel}/${expandCap}`,
        `4) Bed (12) ${purchases['bed'] ? '✓' : ''}`,
        `5) Plant (8) ${purchases['plant'] ? '✓' : ''}`,
        `6) Lamp (14) ${purchases['lamp'] ? '✓' : ''}`,
        `7) Arcade Cabinet (200) ${this.arcadeSnakeSaveData.hasHomeCabinet ? '✓' : ''}`,
        `8) Garden plot (6) ${this.getHouseGardenLabel(purchases)}`,
        this.inputModeManager.getMode() === 'controller'
          ? `${this.getPrimaryInteractKey()}: Open house upgrades`
          : `Press 1-8 or ${this.getPrimaryInteractKey()} to buy; interact to harvest`,
      ];
      this.houseHud.setText(lines.join('\n'));
      this.houseHud.setVisible(true);
      const b = this.houseHud.getBounds();
      this.housePanel.setPosition(b.x - 6, b.y - 6);
      this.housePanel.setSize(b.width + 12, b.height + 12);
      this.housePanel.setVisible(true);
    } else {
      this.houseHud.setVisible(false);
      this.housePanel.setVisible(false);
    }

    this.updateQuestGiverSprite();

    const hint = this.getQuestGiverHint();
    if (hint) {
      this.questHint.setText(hint.text);
      const churchHint = Boolean(this.snakeGame.getNearbyChurch());
      this.questHint.setPosition(
        churchHint ? (this.scale.width - this.questHint.width) / 2 : 8,
        churchHint ? this.scale.height - 69 : 8,
      );
      this.questHint.setVisible(true);
      const b = this.questHint.getBounds();
      this.questHintPanel.setPosition(b.x - 6, b.y - 6);
      this.questHintPanel.setSize(b.width + 12, b.height + 12);
      this.questHintPanel.setVisible(true);
    } else {
      this.questHint.setVisible(false);
      this.questHintPanel.setVisible(false);
    }
  }

  private shouldRenderFirstPerson(options: {
    localPlayer: boolean;
    roomSnapshot: boolean;
    binocularsActive: boolean;
  }): boolean {
    return (
      this.isFirstPersonPresentationRequested() &&
      options.localPlayer &&
      options.roomSnapshot &&
      !options.binocularsActive &&
      !this.drivingCar &&
      !this.minecraftMode &&
      this.snakeGame.getCharacterMode() !== 'raccoon'
    );
  }

  private playDaggerfellTransition(): void {
    if (!this.scene.isActive()) return;
    const overlay = this.add
      .rectangle(0, 0, this.scale.width, this.scale.height, 0x050505, 0)
      .setOrigin(0, 0)
      .setDepth(240)
      .setScrollFactor(0);
    this.tweens.add({
      targets: overlay,
      alpha: 0.88,
      duration: 90,
      yoyo: true,
      hold: 70,
      ease: 'Sine.easeInOut',
      onComplete: () => overlay.destroy(),
    });
  }

  private buildBinocularsRenderView(
    centerRoomId: string,
    head: Vector2Like | undefined,
    centerSnapshot?: ClientRoomSnapshot,
  ): {
    roomIds: ReadonlySet<string>;
    rooms: readonly RoomRenderEntry[];
    scale: number;
  } | null {
    const center = parseCoordinateRoomId(centerRoomId);
    if (!center) {
      this.surveyScale = 1;
      this.surveyFocus = null;
      this.surveyLayer = null;
      this.surveyAnimating = false;
      return null;
    }
    const { cols, rows } = this.grid;
    const roomCenter = { x: (center.x + 0.5) * cols, y: (center.y + 0.5) * rows };
    const aircraft = this.drivingCar?.kind === 'helicopter' ? this.drivingCar : null;
    const surveying = this.surveyViewportActive || Boolean(aircraft);
    const targetScale = surveying ? 1 / 3 : 1;
    const targetFocus =
      aircraft && aircraft.roomId === centerRoomId
        ? {
            x: center.x * cols + vehicleWidth(aircraft.kind) / 2 + aircraft.x,
            y: center.y * rows + vehicleHeight(aircraft.kind) / 2 + aircraft.y,
          }
        : surveying && head
          ? { x: head.x + 0.5, y: head.y + 0.5 }
          : roomCenter;
    if (
      !this.surveyFocus ||
      this.surveyLayer !== center.z ||
      Math.abs(this.surveyFocus.x - targetFocus.x) > cols * 2 ||
      Math.abs(this.surveyFocus.y - targetFocus.y) > rows * 2
    ) {
      this.surveyFocus = roomCenter;
      this.surveyLayer = center.z;
    }
    const blend = 1 - Math.exp(-Math.min(this.ambientFrameMs, 100) / 105);
    this.surveyScale += (targetScale - this.surveyScale) * blend;
    this.surveyFocus.x += (targetFocus.x - this.surveyFocus.x) * blend;
    this.surveyFocus.y += (targetFocus.y - this.surveyFocus.y) * blend;
    const scaleSettled = Math.abs(this.surveyScale - targetScale) < 0.002;
    const focusSettled =
      Math.hypot(this.surveyFocus.x - targetFocus.x, this.surveyFocus.y - targetFocus.y) < 0.04;
    if (scaleSettled) this.surveyScale = targetScale;
    if (focusSettled) this.surveyFocus = targetFocus;
    this.surveyAnimating = !scaleSettled || !focusSettled;
    if (!surveying && scaleSettled && focusSettled) {
      this.surveyFocus = null;
      return null;
    }
    // Use world coordinates: crossing a seam changes room IDs, not camera position.
    // Binary fractions keep room-local tile lookups exact while allowing sub-tile motion.
    const left = Math.round((this.surveyFocus.x - cols / (2 * this.surveyScale)) * 16) / 16;
    const top = Math.round((this.surveyFocus.y - rows / (2 * this.surveyScale)) * 16) / 16;
    const right = left + cols / this.surveyScale;
    const bottom = top + rows / this.surveyScale;
    const minX = Math.min(center.x, Math.floor(left / cols));
    const maxX = Math.max(center.x, Math.ceil(right / cols) - 1);
    const minY = Math.min(center.y, Math.floor(top / rows));
    const maxY = Math.max(center.y, Math.ceil(bottom / rows) - 1);
    const roomIds = new Set<string>();
    const rooms: RoomRenderEntry[] = [];
    for (let y = minY; y <= maxY; y += 1) {
      for (let x = minX; x <= maxX; x += 1) {
        const roomId = `${x},${y},${center.z}`;
        const room =
          (roomId === centerRoomId ? centerSnapshot?.room : undefined) ??
          (this.sceneClient
            ? this.snakeGame.peekCachedRoom(roomId)
            : this.snakeGame.getRoom(roomId));
        if (!room) continue;
        roomIds.add(roomId);
        rooms.push({
          room,
          roomId,
          offset: {
            x: x * cols - left,
            y: y * rows - top,
          },
          apple:
            roomId === centerRoomId
              ? (centerSnapshot?.apples ?? this.currentApple)
              : this.snakeGame.getApple(roomId),
          appleSnapshots:
            roomId === centerRoomId
              ? (centerSnapshot?.appleSnapshots ?? this.snakeGame.getAppleSnapshots(roomId))
              : this.snakeGame.getAppleSnapshots(roomId),
          enemies:
            roomId === centerRoomId
              ? (centerSnapshot?.enemies ?? this.snakeGame.getEnemies(roomId))
              : this.snakeGame.getEnemies(roomId),
          followers: roomId === centerRoomId ? (centerSnapshot?.followers ?? []) : [],
          bullets:
            roomId === centerRoomId
              ? (centerSnapshot?.bullets ?? this.snakeGame.getEnemyBullets(roomId))
              : this.snakeGame.getEnemyBullets(roomId),
          footballs:
            roomId === centerRoomId
              ? (centerSnapshot?.footballs ?? this.snakeGame.getFootballs(roomId))
              : this.snakeGame.getFootballs(roomId),
          bombs:
            roomId === centerRoomId
              ? (centerSnapshot?.bombs ?? this.snakeGame.getBombs(roomId))
              : this.snakeGame.getBombs(roomId),
          animals:
            roomId === centerRoomId
              ? (centerSnapshot?.animals ?? this.snakeGame.getAnimals(roomId))
              : this.snakeGame.getAnimals(roomId),
        });
      }
    }

    return {
      roomIds,
      rooms,
      scale: this.surveyScale,
    };
  }

  /** Screen-space body warning, independent of the current world render scale. */
  private updateThermalVignette(delta: number): void {
    const temperature = this.snakeGame.getPlayerTemperature();
    const target =
      !this.isInHouse() && !this.deathCutscene && !this.remoteDeath && temperature.active
        ? Phaser.Math.Clamp(temperature.current / Math.max(1, temperature.max), 0, 1)
        : 0;
    if (temperature.hazard && target > 0) {
      this.thermalVignetteHazard = temperature.hazard;
    }
    const dt = Math.max(0, Math.min(delta, 100));
    this.thermalVignetteLevel += (target - this.thermalVignetteLevel) * (1 - Math.exp(-dt / 300));
    const level = this.thermalVignetteLevel;
    if (level < 0.015) {
      this.thermalVignette?.setVisible(false);
      return;
    }
    const cold = this.thermalVignetteHazard === 'cold';
    const color = cold ? 0xa3dfff : 0xff7135;
    const width = this.grid.cols * this.grid.cell;
    const height = this.grid.rows * this.grid.cell;
    const depth = Math.min(width, height) * (0.09 + level * 0.15);
    const graphics =
      this.thermalVignette ??
      (this.thermalVignette = this.add.graphics().setScrollFactor(0).setDepth(27));
    graphics.clear().setVisible(true);
    const pulse = 0.92 + 0.08 * Math.sin(this.time.now / 260);
    const bands = 24;
    for (let i = 0; i < bands; i += 1) {
      const inset = (i / bands) * depth;
      const band = depth / bands + 1;
      const alpha = level * pulse * 0.65 * (1 - i / bands) ** 2;
      graphics.fillStyle(color, alpha);
      graphics.fillRect(inset, inset, width - inset * 2, band);
      graphics.fillRect(inset, height - inset - band, width - inset * 2, band);
      graphics.fillRect(inset, inset + band, band, height - 2 * (inset + band));
      graphics.fillRect(width - inset - band, inset + band, band, height - 2 * (inset + band));
    }
    const count = Math.ceil(level * 24);
    for (let i = 0; i < count; i += 1) {
      const side = i % 4;
      const fraction = ((i * 37 + 13) % 97) / 97;
      const inward = depth * (0.15 + ((i * 17) % 53) / 100);
      const x = side === 0 ? inward : side === 1 ? width - inward : fraction * width;
      const y = side === 2 ? inward : side === 3 ? height - inward : fraction * height;
      const radius = 3 + level * (3 + (i % 4) * 2);
      if (cold) {
        graphics.lineStyle(1.3, 0xeafaff, level * 0.8);
        for (let arm = 0; arm < 6; arm += 1) {
          const angle = (arm * Math.PI) / 3;
          const dx = Math.cos(angle);
          const dy = Math.sin(angle);
          graphics.lineBetween(x, y, x + dx * radius, y + dy * radius);
          for (const branch of [-1, 1]) {
            const a = angle + (branch * Math.PI) / 3;
            graphics.lineBetween(
              x + dx * radius * 0.55,
              y + dy * radius * 0.55,
              x + dx * radius * 0.55 + Math.cos(a) * radius * 0.36,
              y + dy * radius * 0.55 + Math.sin(a) * radius * 0.36,
            );
          }
        }
      } else {
        graphics.fillStyle(0xffc17f, level * (0.25 + 0.18 * Math.sin(this.time.now / 500 + i)));
        graphics.fillCircle(x, y, radius * 0.25);
      }
    }
    if (!this.paused && target >= 0.3 && this.time.now >= this.nextThermalWarningAtMs) {
      this.juice.thermalWarning(cold ? 'cold' : 'hot', target);
      this.nextThermalWarningAtMs = this.time.now + 2600 - target * 1500;
    }
  }

  private updateDrowningVisuals(danger: number): void {
    if (danger <= 0) {
      this.drowningOverlay?.setVisible(false);
      return;
    }
    const width = this.grid.cols * this.grid.cell;
    const height = this.grid.rows * this.grid.cell;
    if (!this.drowningOverlay) {
      this.drowningOverlay = this.add
        .rectangle(0, 0, width, height, 0x075c96, 0)
        .setOrigin(0, 0)
        .setDepth(28);
    }
    this.drowningOverlay
      .setSize(width, height)
      .setFillStyle(0x075c96, 0.08 + Math.min(0.58, danger * 0.58))
      .setVisible(true);
  }

  private updateRevivalGhostVisuals(ghostly: boolean, head?: Vector2Like): void {
    if (!ghostly || !head || this.deathCutscene) {
      this.revivalGhostVisualActive = false;
      return;
    }
    const world = this.tileToWorld(head);
    const centerX = world.x + this.grid.cell / 2;
    const centerY = world.y + this.grid.cell / 2;
    if (!this.revivalGhostVisualActive) {
      this.revivalGhostVisualActive = true;
      this.juice.revivalGhostStart(centerX, centerY);
    }
    if (this.time.now >= this.nextRevivalGhostWispAtMs) {
      this.juice.revivalGhostTrail(centerX, centerY);
      this.nextRevivalGhostWispAtMs = this.time.now + 140;
    }
  }

  private withRoomLightSources(
    atmosphere: ResolvedAtmosphereView,
    snakeBody: readonly Vector2Like[],
    roomId: string,
    facing: Vector2Like,
    visibleCars: ReadonlyMap<string, readonly ParkedCar[]>,
    bullets: readonly import('../systems/enemies.js').BulletInstance[],
  ): ResolvedAtmosphereView {
    const lightSources = [...atmosphere.darkness.lightSources];
    const night = atmosphere.darkness.darknessAlpha >= 0.1;
    const d = this.snakeRenderer.deed;
    for (const [id, cars] of visibleCars) {
      for (const car of cars)
        if (car.id !== this.drivingCar?.id) vehicleLights(car, id, false, night, lightSources);
      if (this.drivingCar?.roomId === id)
        vehicleLights(this.drivingCar, id, true, night, lightSources);
      for (const f of d?.furniture ?? [])
        if (f.room === id && f.kind === 'lamp' && !f.off)
          lightSources.push({
            roomId: id,
            id: 'furniture:' + f.x + ',' + f.y,
            x: f.x,
            y: f.y,
            kind: 'lantern',
            radiusTiles: 6,
            intensity: 1,
            color: 0xffca74,
          });
      const actors = this.snakeGame.getActorSystem().registry.getByRoom(id);
      for (const prop of frontierProps(actors))
        if (prop.kind === 'campfire')
          lightSources.push({
            roomId: id,
            id: prop.id,
            x: prop.x,
            y: prop.y,
            kind: 'campfire',
            radiusTiles: 5,
            intensity: 0.92,
            color: 0xff9849,
            flicker: true,
          });
      if (night)
        for (const a of actors) {
          if (
            !a.presence?.materialized ||
            a.presence.roomId !== id ||
            !(a.kind === 'guard' || a.role === 'wizard')
          )
            continue;
          const wizard = a.role === 'wizard';
          lightSources.push({
            roomId: id,
            id: 'actor:' + a.id,
            ...a.presence.position,
            kind: wizard ? 'magic' : 'lantern',
            radiusTiles: 3.6,
            intensity: 0.61,
            color: wizard ? 0xc899ff : 0xffcd7b,
          });
        }
    }
    for (const shot of bullets)
      if (shot.magic === 'firebolt')
        lightSources.push({
          roomId: shot.roomId,
          id: 'bolt:' + shot.id,
          ...shot.position,
          kind: 'magic',
          radiusTiles: 3,
          intensity: 0.95,
          color: 0xff8430,
        });
    const radiusTiles = Number(this.getFlag<number>('equipment.lightRadiusTiles') ?? 0);
    const head = snakeBody[0];
    if ((radiusTiles > 0 || this.phoneLight) && head) {
      const [roomX, roomY] = this.parseRoomCoordinates(roomId);
      const x = head.x - roomX * this.grid.cols;
      const y = head.y - roomY * this.grid.rows;
      if (radiusTiles > 0)
        lightSources.push({
          id: 'player-lantern',
          roomId,
          x,
          y,
          kind: 'lantern',
          radiusTiles: radiusTiles * 1.5,
          intensity: 1,
          color: 0xffd48a,
        });
      if (this.phoneLight)
        lightSources.push({
          id: 'snakephone',
          roomId,
          x,
          y,
          kind: 'player',
          radiusTiles: 4.5,
          intensity: 1,
          color: 0xe3f2ff,
          cone: facing,
        });
    }
    if (lightSources.length === atmosphere.darkness.lightSources.length) {
      return atmosphere;
    }
    return {
      ...atmosphere,
      darkness: {
        ...atmosphere.darkness,
        lanternRecommended: radiusTiles > 0 ? false : atmosphere.darkness.lanternRecommended,
        lightSources,
      },
      playerSummary: {
        ...atmosphere.playerSummary,
        lightLabel:
          atmosphere.darkness.level === 'bright'
            ? atmosphere.playerSummary.lightLabel
            : `${atmosphere.playerSummary.lightLabel} - local lights`,
      },
    };
  }

  private updateManeuverHud(): void {
    if (this.isInHouse() || this.snakeGame.isRaccoonMode()) {
      this.maneuverHud.setVisible(false);
      return;
    }
    const state = this.snakeGame.getManeuverState();
    if (!state.equippedId) {
      this.maneuverHud.setVisible(false);
      return;
    }
    const definition = getManeuverDefinition(state.equippedId);
    const activeGhostSteps = Math.max(
      0,
      Number(this.getFlag<number>('maneuvers.activeGhostSteps') ?? 0),
    );
    const cooldown = Math.max(0, state.cooldownRemaining);
    const status =
      activeGhostSteps > 0
        ? `GHOST ${activeGhostSteps}`
        : this.getFlag('build.gear') && !state.queuedCooldown
          ? cooldown
            ? '1/2'
            : '2/2'
          : cooldown > 0
            ? `CD ${cooldown}`
            : 'READY';
    const y = this.livesHud.visible
      ? this.livesHud.getBounds().bottom + 4
      : this.carHud.visible
        ? this.carHud.getBounds().bottom + 4
        : this.heartsHud.getBounds().bottom + 4;
    setHudTextColor(this.maneuverHud, cooldown > 0 ? '#fff3a8' : '#9ad1ff');
    this.maneuverHud
      .setPosition(10, y)
      .setText(`Maneuver: ${definition.shortLabel} ${status}`)
      .setVisible(true);
  }

  getLeftHudBottomY(): number {
    if (this.maneuverHud.visible) {
      return this.maneuverHud.getBounds().bottom + 4;
    }
    if (!this.livesHud.visible) {
      const heartsBounds = this.carHud.visible
        ? this.carHud.getBounds()
        : this.heartsHud.getBounds();
      return heartsBounds.bottom + 4;
    }
    return this.livesHud.getBounds().bottom + 4;
  }

  getFeature<
    T extends import('../features/feature.js').Feature = import('../features/feature.js').Feature,
  >(id: string): T | undefined {
    return this.featureManager.getFeature<T>(id);
  }

  private updateIntoxicationVisuals(): void {
    const ticks = Number(this.getFlag<number>('status.disorientedTicks') ?? 0);
    const active = ticks > 0 && !this.paused;
    if (!active) {
      this.intoxicationOverlay?.setVisible(false);
      this.cameras.main.setRotation(0);
      return;
    }
    if (!this.intoxicationOverlay) {
      this.intoxicationOverlay = this.add
        .rectangle(0, 0, this.scale.width, this.scale.height, 0x6f4ab8, 0)
        .setOrigin(0, 0)
        .setScrollFactor(0)
        .setDepth(90)
        .setBlendMode(Phaser.BlendModes.ADD);
    }
    this.intoxicationOverlay
      .setSize(this.scale.width, this.scale.height)
      .setFillStyle(this.time.now % 900 < 450 ? 0x6f4ab8 : 0x3abf8f, 0.08)
      .setVisible(true);
    const wobble = Math.sin(this.time.now / 170) * 0.006;
    this.cameras.main.setRotation(wobble);
  }

  // Called by the religion feature to persist the choice for this run
  setReligionChoice(id: string, mods: Partial<typeof this.religionMods>): void {
    const previousLifeCharges = this.getFaithStartingLifeCharges(
      this.chosenReligionId,
      this.religionMods,
    );
    const nextLifeCharges = this.getFaithStartingLifeCharges(id, mods);
    this.replaceStartingSpecialModifiers(this.religionMods.specialModifiers, mods.specialModifiers);
    this.chosenReligionId = id;
    this.religionMods = { ...mods };
    this.snakeGame.startFaith(id);
    this.setFlag('religion.mods', this.religionMods);
    this.applyEquipmentEffects();
    if (previousLifeCharges !== nextLifeCharges) {
      this.skillTree.setExtraLifeCharges(
        this.skillTree.getStats().extraLives + nextLifeCharges - previousLifeCharges,
      );
    }
    this.applyStartingMechanicFlags(mods.mechanicFlags);
    if (mods.startingPerkId) {
      this.skillTree.grantStartingPerk(mods.startingPerkId, { type: 'faith', faithId: id });
    }
    this.skillTree.getOverlay().announce(`Chosen faith: ${id}`, '#fff3a8', 2000);
  }

  // Called by character creation flow
  setBackgroundChoice(id: string, mods: Partial<typeof this.backgroundMods>): void {
    this.replaceStartingSpecialModifiers(
      this.backgroundMods.specialModifiers,
      mods.specialModifiers,
    );
    this.chosenBackgroundId = id;
    this.backgroundMods = { ...mods };
    this.setFlag('background.id', id);
    this.setFlag('background.mods', this.backgroundMods);
    if (mods.startingEquipment)
      this.snakeGame.grantStartingGear('background', mods.startingEquipment);
    this.applyEquipmentEffects();
    this.applyStartingMechanicFlags(mods.mechanicFlags);
    this.skillTree.getOverlay().announce(`Background: ${id}`, '#9ad1ff', 1800);
  }

  setClassChoice(id: string, mods: Partial<typeof this.classMods>): void {
    this.replaceStartingSpecialModifiers(this.classMods.specialModifiers, mods.specialModifiers);
    this.chosenClassId = id;
    this.classMods = { ...mods };
    this.setFlag('class.id', id);
    this.setFlag('class.mods', this.classMods);
    if (mods.startingEquipment) this.snakeGame.grantStartingGear('class', mods.startingEquipment);
    this.applyEquipmentEffects();
    this.applyStartingMechanicFlags(mods.mechanicFlags);
    if (mods.startingPerkId) {
      this.skillTree.grantStartingPerk(mods.startingPerkId, { type: 'class', classId: id });
    }
    this.skillTree.getOverlay().announce(`Class: ${id}`, '#c8ffe1', 1800);
  }

  getChosenReligionId(): string | null {
    return this.chosenReligionId;
  }

  private applyStartingMechanicFlags(
    flags: Readonly<Record<string, boolean | number | string>> | undefined,
  ): void {
    for (const [key, value] of Object.entries(flags ?? {})) this.setFlag(key, value);
  }

  private getFaithStartingLifeCharges(
    id: string | null,
    mods: Partial<CharacterCreationMods>,
  ): number {
    if (mods.startingLifeCharges !== undefined) {
      return Math.max(0, Math.floor(mods.startingLifeCharges));
    }
    return id === 'christianity' ? 1 : 0;
  }

  private replaceStartingSpecialModifiers(
    previous: CharacterCreationMods['specialModifiers'],
    next: CharacterCreationMods['specialModifiers'],
  ): void {
    if (previous) {
      this.snakeGame.applyStartingSpecialModifiers(
        Object.fromEntries(Object.entries(previous).map(([stat, value]) => [stat, -Number(value)])),
      );
    }
    if (next) this.snakeGame.applyStartingSpecialModifiers(next);
  }

  getReligionMods(): typeof this.religionMods {
    return this.religionMods;
  }

  getChosenBackgroundId(): string | null {
    return this.chosenBackgroundId;
  }

  getBackgroundMods(): typeof this.backgroundMods {
    return this.backgroundMods;
  }

  getChosenClassId(): string | null {
    return this.chosenClassId;
  }

  getClassMods(): typeof this.classMods {
    return this.classMods;
  }

  resetStartingChoices(): void {
    this.replaceStartingSpecialModifiers(this.religionMods.specialModifiers, undefined);
    this.replaceStartingSpecialModifiers(this.backgroundMods.specialModifiers, undefined);
    this.replaceStartingSpecialModifiers(this.classMods.specialModifiers, undefined);
    const faithLifeCharges = this.getFaithStartingLifeCharges(
      this.chosenReligionId,
      this.religionMods,
    );
    if (faithLifeCharges > 0) {
      this.skillTree.setExtraLifeCharges(this.skillTree.getStats().extraLives - faithLifeCharges);
    }
    this.chosenReligionId = null;
    this.chosenBackgroundId = null;
    this.chosenClassId = null;
    this.religionMods = {};
    this.backgroundMods = {};
    this.classMods = {};
  }

  getSnakeCustomizationState(): SnakeCosmeticState {
    return {
      unlockedThemes: [...this.snakeCosmetics.unlockedThemes],
      activeTheme: this.snakeCosmetics.activeTheme,
      unlockedHats: [...this.snakeCosmetics.unlockedHats],
      activeHat: this.snakeCosmetics.activeHat,
      cowboyHatUnlocked: this.snakeCosmetics.cowboyHatUnlocked,
      cowboyHatEquipped: this.snakeCosmetics.cowboyHatEquipped,
      cowbellUnlocked: this.snakeCosmetics.cowbellUnlocked,
      cowbellEquipped: this.snakeCosmetics.cowbellEquipped,
      loudWalkingNoiseUnlocked: this.snakeCosmetics.loudWalkingNoiseUnlocked,
      loudWalkingNoiseEnabled: this.snakeCosmetics.loudWalkingNoiseEnabled,
      minimapUnlocked: this.isMinimapUnlocked(),
      minimapEnabled: this.isMinimapEnabled(),
      languageSelected: this.snakeCosmetics.languageSelected,
      languageSet: this.snakeCosmetics.languageSet,
      activeLanguage: this.snakeCosmetics.activeLanguage,
      ownedEmoticons: [...this.snakeCosmetics.ownedEmoticons],
      activeEmoticon: this.snakeCosmetics.activeEmoticon,
    };
  }

  setSnakeCosmeticState(state: SnakeCosmeticState): void {
    this.snakeCosmetics = {
      unlockedThemes: state.unlockedThemes,
      activeTheme: state.activeTheme,
      unlockedHats: state.unlockedHats,
      activeHat: state.activeHat,
      cowboyHatUnlocked: state.cowboyHatUnlocked,
      cowboyHatEquipped: state.cowboyHatEquipped,
      cowbellUnlocked: state.cowbellUnlocked,
      cowbellEquipped: state.cowbellEquipped,
      loudWalkingNoiseUnlocked: state.loudWalkingNoiseUnlocked,
      loudWalkingNoiseEnabled: state.loudWalkingNoiseEnabled,
      languageSelected: state.languageSelected,
      languageSet: state.languageSet,
      activeLanguage: state.activeLanguage,
      ownedEmoticons: state.ownedEmoticons,
      activeEmoticon: state.activeEmoticon,
    };
    // Flags are canonical; cosmetic fields are only a fallback for older saves.
    const unlocked = this.getFlag<boolean>('ui.minimap.unlocked') ?? state.minimapUnlocked;
    const enabled = this.getFlag<boolean>('ui.minimap.enabled') ?? state.minimapEnabled;
    this.setFlag('ui.minimap.unlocked', unlocked);
    this.setFlag('ui.minimap.enabled', unlocked && enabled);
    i18n.setLanguage(state.activeLanguage);
  }

  isMinimapUnlocked(): boolean {
    return Boolean(this.getFlag<boolean>('ui.minimap.unlocked'));
  }

  isMinimapEnabled(): boolean {
    return (
      this.isMinimapUnlocked() &&
      Boolean(this.getFlag<boolean>('ui.minimap.enabled')) &&
      loadPlayerSettings().showMinimap
    );
  }

  /** Apply persisted player preferences to live audio (and anything else
   *  that reads them imperatively). HUD/minimap toggles are read per frame
   *  from the cached settings, so they take effect without a restart. */
  applyPlayerSettings(): void {
    const settings = loadPlayerSettings();
    this.sound.mute = settings.muted;
    this.sound.volume = effectiveMasterVolume(settings);
  }

  purchaseOrToggleMinimap(): { ok: boolean; message: string; color: string } {
    if (!this.isMinimapUnlocked()) {
      if (this.score < MINIMAP_MODULE_COST) {
        return {
          ok: false,
          message: `Minimap Module costs ${MINIMAP_MODULE_COST} score.`,
          color: '#ff6b6b',
        };
      }
      this.addScoreDirect(-MINIMAP_MODULE_COST);
      this.setFlag('ui.minimap.unlocked', true);
      this.setFlag('ui.minimap.enabled', true);
      this.isDirty = true;
      return {
        ok: true,
        message: 'Minimap Module unlocked.',
        color: '#5dd6a2',
      };
    }

    return (
      this.toggleMinimap() ?? {
        ok: false,
        message: 'Minimap Module is not unlocked.',
        color: '#ff6b6b',
      }
    );
  }

  toggleMinimap(): { ok: boolean; message: string; color: string } | null {
    if (!this.isMinimapUnlocked()) {
      return null;
    }
    const enabled = !this.isMinimapEnabled();
    this.setFlag('ui.minimap.enabled', enabled);
    this.isDirty = true;
    return {
      ok: true,
      message: `Minimap ${enabled ? 'enabled' : 'disabled'}.`,
      color: '#9ad1ff',
    };
  }

  getSnakeThemeDefinitions(): readonly SnakeThemeDefinition[] {
    const merged = new Map<SnakeThemeId, SnakeThemeDefinition>();
    const unlocked = new Set(this.snakeCosmetics.unlockedThemes);
    for (const theme of SNAKE_THEME_DEFINITIONS) {
      if (theme.id === HELL_ESCAPE_THEME_ID && !unlocked.has(theme.id)) {
        continue;
      }
      merged.set(theme.id, theme);
    }
    const villageStyles = getVillageShopDefinition(this.snakeGame.getCurrentRoom().biomeId).styles;
    for (const style of villageStyles.filter((entry) => unlocked.has(entry.id))) {
      merged.set(style.id, {
        id: style.id,
        label: style.label,
        cost: style.price,
        palette: style.palette,
      });
    }
    if (unlocked.has(GOBLIN_SNAKE_STYLE.id)) {
      merged.set(GOBLIN_SNAKE_STYLE.id, {
        id: GOBLIN_SNAKE_STYLE.id,
        label: GOBLIN_SNAKE_STYLE.label,
        cost: GOBLIN_SNAKE_STYLE.price,
        palette: GOBLIN_SNAKE_STYLE.palette,
      });
    }
    for (const style of BLACK_MARKET_STYLES.filter((entry) => unlocked.has(entry.id))) {
      merged.set(style.id, {
        id: style.id,
        label: style.label,
        cost: style.price,
        palette: style.palette,
      });
    }
    return Array.from(merged.values());
  }

  getSnakeHatDefinitions(): readonly { id: VillageShopHatId; label: string; price: number }[] {
    // The equip menu lists the full hat catalog filtered to what the player
    // owns, so non-sale hats (demon horns, quest-exclusive helm and broth)
    // are equippable once unlocked. The cowboy hat stays visible as the
    // default purchase option.
    const unlocked = new Set<string>(this.snakeCosmetics.unlockedHats);
    const hats = getAllHatDefinitions()
      .filter((hat) => hat.id === LEGACY_COWBOY_HAT_ID || unlocked.has(hat.id))
      .map((hat) => ({ id: hat.id as VillageShopHatId, label: hat.label, price: hat.cost }));
    return hats.length > 0
      ? hats
      : [{ id: LEGACY_COWBOY_HAT_ID, label: 'Cowboy Hat', price: COWBOY_HAT_COST }];
  }

  private grantHellEscapeRewards(equip = true): void {
    if (!this.snakeCosmetics.unlockedThemes.includes(HELL_ESCAPE_THEME_ID)) {
      this.snakeCosmetics.unlockedThemes = [
        ...this.snakeCosmetics.unlockedThemes,
        HELL_ESCAPE_THEME_ID,
      ];
    }
    if (!this.snakeCosmetics.unlockedHats.includes(HELL_ESCAPE_HAT_ID)) {
      this.snakeCosmetics.unlockedHats = [...this.snakeCosmetics.unlockedHats, HELL_ESCAPE_HAT_ID];
    }
    if (equip) {
      this.snakeCosmetics.activeTheme = HELL_ESCAPE_THEME_ID;
      this.snakeCosmetics.activeHat = HELL_ESCAPE_HAT_ID;
      this.snakeCosmetics.cowboyHatEquipped = false;
    }
    this.isDirty = true;
  }

  getCurrentVillageShop(): VillageShopDefinition | null {
    const room = this.snakeGame.getCurrentRoom();
    if (!room.village && !room.town) {
      return null;
    }
    const stock = this.getCurrentVillageMarketStock();
    const townDistrict = room.town ? getTownDistrictForRoom(room.town, room.id) : undefined;
    if (townDistrict === 'guildHideout') {
      const blackMarket = getBlackMarketDefinition();
      const blackMarketStock = this.getCurrentBlackMarketSupplyStock();
      return {
        ...blackMarket,
        supplies: blackMarket.supplies.filter(
          (offer) => (blackMarketStock.supplyCounts[offer.itemId] ?? 0) > 0,
        ),
      };
    }
    const definition = getVillageShopDefinition(room.biomeId);
    return {
      equipment: definition.equipment.filter((offer) =>
        stock.equipmentIds.includes(offer.id),
      ) as VillageShopEquipmentOffer[],
      styles: definition.styles.filter((offer) =>
        stock.styleIds.includes(offer.id),
      ) as VillageShopStyleOffer[],
      hats: definition.hats.filter((offer) =>
        stock.hatIds.includes(offer.id),
      ) as VillageShopHatOffer[],
      cowbells: definition.cowbells.filter(() => true),
      supplies: definition.supplies.filter((offer) => (stock.supplyCounts[offer.itemId] ?? 0) > 0),
      emoticons: definition.emoticons,
      fishSales: definition.fishSales,
    };
  }

  private getCurrentVillageMarketStock(): VillageMarketStock {
    const room = this.snakeGame.getCurrentRoom();
    const key = room.town ? `town.market.stock.${room.town.id}` : `market.stock.${room.id}`;
    const saved = this.getFlag<VillageMarketStock>(key);
    if (
      saved?.version === 3 &&
      Array.isArray(saved.equipmentIds) &&
      Array.isArray(saved.styleIds) &&
      Array.isArray(saved.hatIds) &&
      Array.isArray(saved.cardIds) &&
      saved.supplyCounts &&
      typeof saved.supplyCounts === 'object'
    ) {
      if (
        room.town &&
        (saved.supplyCounts.beer === undefined || saved.supplyCounts.wine === undefined)
      ) {
        const migrated = {
          ...saved,
          supplyCounts: {
            ...saved.supplyCounts,
            beer: saved.supplyCounts.beer ?? 3,
            wine: saved.supplyCounts.wine ?? 2,
          },
        };
        this.setFlag(key, migrated);
        return migrated;
      }
      return saved;
    }
    const stock: VillageMarketStock = {
      version: 3,
      equipmentIds: this.pickMarketOffers(
        VILLAGE_SHOP_EQUIPMENT.map((offer) => offer.id),
        room.town ? Math.min(4, VILLAGE_SHOP_EQUIPMENT.length) : 2,
      ),
      styleIds: this.pickMarketOffers(
        VILLAGE_SHOP_STYLES.map((offer) => offer.id),
        room.town ? Math.min(3, VILLAGE_SHOP_STYLES.length) : 2,
      ) as VillageShopStyleId[],
      hatIds: this.pickMarketOffers(
        VILLAGE_SHOP_SOLD_HATS.map((offer) => offer.id),
        room.town ? Math.min(4, VILLAGE_SHOP_SOLD_HATS.length) : 2,
      ) as VillageShopHatId[],
      cardIds: this.pickMarketCardOffers(room.town ? 8 : undefined),
      supplyCounts: this.rollVillageSupplyStock(room.town ? 'town' : 'village'),
    };
    this.setFlag(key, stock);
    return stock;
  }

  private rollVillageSupplyStock(kind: 'village' | 'town'): Record<string, number> {
    const stock: Record<string, number> = {
      'healing-potion': 1,
      senbei: kind === 'town' ? 2 : 1,
      beer: kind === 'town' ? 3 : 0,
      wine: kind === 'town' ? 2 : 0,
    };
    if (this.random() < 0.5) {
      stock['healing-potion'] += 1;
    }
    if (this.random() < 1 / 3) {
      stock['life-tonic'] = 1;
    }
    if (this.random() < (kind === 'town' ? 0.7 : 0.45)) {
      stock.ramen = 1;
    }
    if (this.random() < 0.5) {
      stock['animal-bait'] = 1;
    }
    if (this.random() < (kind === 'town' ? 0.85 : 0.55)) {
      stock.bomb = kind === 'town' ? 4 : 2;
    }
    return stock;
  }

  private setCurrentVillageMarketStock(stock: VillageMarketStock): void {
    const room = this.snakeGame.getCurrentRoom();
    this.setFlag(
      room.town ? `town.market.stock.${room.town.id}` : `market.stock.${room.id}`,
      stock,
    );
  }

  private getCurrentMarketCardOffers(): CardId[] {
    return this.getCurrentVillageMarketStock().cardIds;
  }

  private getCurrentBlackMarketSupplyStock(): SupplyStock {
    const room = this.snakeGame.getCurrentRoom();
    const townId = room.town?.id ?? room.id;
    const key = `town.blackMarket.supplies.${townId}`;
    const saved = this.getFlag<SupplyStock>(key);
    if (saved?.version === 1 && saved.supplyCounts && typeof saved.supplyCounts === 'object') {
      const normalized = {
        ...saved,
        supplyCounts: ensurePermanentBlackMarketSupplies(saved.supplyCounts),
      };
      this.setFlag(key, normalized);
      return normalized;
    }
    const stock: SupplyStock = {
      version: 1,
      supplyCounts: ensurePermanentBlackMarketSupplies({
        'healing-potion': 1,
        ...(this.random() < 1 / 3 ? { 'life-tonic': 1 } : {}),
        ...(this.random() < 0.5 ? { ofuda: 1 } : {}),
      }),
    };
    this.setFlag(key, stock);
    return stock;
  }

  private setCurrentBlackMarketSupplyStock(stock: SupplyStock): void {
    const room = this.snakeGame.getCurrentRoom();
    const townId = room.town?.id ?? room.id;
    this.setFlag(`town.blackMarket.supplies.${townId}`, stock);
  }

  private pickMarketOffers<T extends string>(ids: readonly T[], count: number): T[] {
    const pool = [...ids];
    const picked: T[] = [];
    while (picked.length < count && pool.length > 0) {
      const index = Math.floor(this.random() * pool.length);
      const [id] = pool.splice(index, 1);
      if (id) {
        picked.push(id);
      }
    }
    return picked;
  }

  private pickMarketCardOffers(forcedCount?: number): CardId[] {
    const count = forcedCount ?? (this.random() < 0.42 ? 1 : 2);
    const pool = [...CARD_DEFINITIONS];
    const picked: CardId[] = [];
    while (picked.length < count && pool.length > 0) {
      const totalWeight = pool.reduce((sum, card) => sum + this.cardShopWeight(card.rarity), 0);
      let roll = this.random() * totalWeight;
      let index = 0;
      for (; index < pool.length; index += 1) {
        roll -= this.cardShopWeight(pool[index]!.rarity);
        if (roll <= 0) {
          break;
        }
      }
      const [card] = pool.splice(Math.max(0, Math.min(pool.length - 1, index)), 1);
      if (card) {
        picked.push(card.id);
      }
    }
    return picked;
  }

  private cardShopWeight(rarity: 'common' | 'uncommon' | 'rare'): number {
    if (rarity === 'common') {
      return 10;
    }
    if (rarity === 'uncommon') {
      return 4;
    }
    return 1;
  }

  purchaseOrApplySnakeTheme(themeId: SnakeThemeId): {
    ok: boolean;
    message: string;
    color: string;
  } {
    const theme = this.getSnakeThemeDefinitions().find((entry) => entry.id === themeId);
    if (!theme) {
      return { ok: false, message: 'Unknown snake palette.', color: '#ff6b6b' };
    }

    const unlocked = this.snakeCosmetics.unlockedThemes.includes(themeId);
    if (!unlocked) {
      if (this.score < theme.cost) {
        return {
          ok: false,
          message: `${theme.label} costs ${theme.cost} score.`,
          color: '#ff6b6b',
        };
      }
      this.addScoreDirect(-theme.cost);
      this.snakeCosmetics.unlockedThemes = [...this.snakeCosmetics.unlockedThemes, themeId];
    }

    this.snakeCosmetics.activeTheme = themeId;
    this.isDirty = true;
    return {
      ok: true,
      message: unlocked ? `${theme.label} equipped.` : `${theme.label} unlocked.`,
      color: '#5dd6a2',
    };
  }

  equipOwnedSnakeTheme(themeId: SnakeThemeId): {
    ok: boolean;
    message: string;
    color: string;
  } {
    const theme = this.getSnakeThemeDefinitions().find((entry) => entry.id === themeId);
    if (!theme) {
      return { ok: false, message: 'Unknown snake palette.', color: '#ff6b6b' };
    }
    if (!this.snakeCosmetics.unlockedThemes.includes(themeId)) {
      return {
        ok: false,
        message: `${theme.label} is sold in town and village shops.`,
        color: '#ff6b6b',
      };
    }
    this.snakeCosmetics.activeTheme = themeId;
    this.isDirty = true;
    return {
      ok: true,
      message: `${theme.label} equipped.`,
      color: '#5dd6a2',
    };
  }

  private getFellowshipShopPrice(basePrice: number): number {
    const scalar = Number(this.getFlag<number>('derived.shopPriceScalar') ?? 1);
    return Math.max(1, Math.ceil(basePrice * scalar));
  }

  purchaseVillageEquipment(itemId: string): { ok: boolean; message: string; color: string } {
    const shop = this.getCurrentVillageShop();
    if (!shop) {
      return { ok: false, message: 'Village shops only open in villages.', color: '#ff6b6b' };
    }
    const offer = shop.equipment.find((entry) => entry.itemId === itemId);
    if (!offer) {
      return { ok: false, message: 'That gear is not stocked here.', color: '#ff6b6b' };
    }
    const item = getItem(offer.itemId) as Item | undefined;
    if (!item || item.kind !== 'equipment') {
      return { ok: false, message: 'That gear does not exist.', color: '#ff6b6b' };
    }
    if (this.snakeGame.getInventory().getItemCount(itemId) > 0) {
      return { ok: false, message: `${item.name} is already in your pack.`, color: '#9ad1ff' };
    }
    if (this.isArchipelagoCheckCompleteByKey(AP_ITEM_LOCATION_KEY_BY_ITEM_ID[itemId])) {
      return { ok: false, message: `${item.name} is already checked.`, color: '#9ad1ff' };
    }
    const price = this.getFellowshipShopPrice(offer.price);
    if (this.score < price) {
      return { ok: false, message: `${item.name} costs ${price} score.`, color: '#ff6b6b' };
    }
    this.addScoreDirect(-price);
    if (this.markArchipelagoInventoryItem(itemId)) {
      this.isDirty = true;
      return { ok: true, message: `Checked: ${item.name}`, color: '#5dd6a2' };
    }
    this.snakeGame.addItem(itemId, 1, 'purchase');
    this.equipItem(itemId);
    this.isDirty = true;
    return { ok: true, message: `${item.name} bought and equipped.`, color: '#5dd6a2' };
  }

  // ===== FISHING =====

  /** Start fishing if conditions are met */
  startFishing(): { ok: boolean; message: string; color: string } {
    if (this.sceneClient) {
      void this.submitRemote({
        type: 'minigameAction',
        action: 'start',
        kind: 'fishing',
        playerId: this.snakeGame.getLocalPlayerId(),
      });
      return { ok: true, message: 'Casting your line...', color: '#44ddff' };
    }
    // Check if player has fishing rod equipped
    const rod = this.snakeGame.getInventory().getEquipped('gloves');
    if (!rod) {
      return { ok: false, message: 'You need a fishing rod equipped.', color: '#ff6b6b' };
    }
    const rodItem = getItem(rod);
    if (!rodItem || rodItem.kind !== 'equipment' || !rodItem.modifiers?.fishingEnabled) {
      return { ok: false, message: 'That equipment does not support fishing.', color: '#ff6b6b' };
    }

    // Check if we are already fishing
    if (this.fishingActive) {
      return { ok: false, message: 'You are already fishing.', color: '#ff6b6b' };
    }

    // Check if player has adjacent water (4-directional)
    const room = this.snakeGame.getCurrentRoom();
    const body = this.snakeGame.getSnakeBody();
    const head = body[0];
    if (!head) {
      return { ok: false, message: 'No position available.', color: '#ff6b6b' };
    }

    const [roomX, roomY] = this.parseRoomCoordinates(room.id);
    const localHead = {
      x: head.x - roomX * this.grid.cols,
      y: head.y - roomY * this.grid.rows,
    };

    if (!hasAdjacentWater(localHead.x, localHead.y, room)) {
      return { ok: false, message: 'There is no water nearby.', color: '#ff6b6b' };
    }

    // Check if biome has fish
    const biomeId = room.biomeId;
    const fish = this.fishingRegistry.pickRandomFish(biomeId);
    if (!fish) {
      return { ok: false, message: 'No fish available in this area.', color: '#ff6b6b' };
    }

    // Create initial fishing state
    const fishingState = this.fishingRegistry.startFishing(biomeId, fish);
    this.fishingGameState = fishingState;
    this.fishingActive = true;

    // Start the minigame
    this.fishingMinigame?.setInputMode(this.inputModeManager.getMode());
    this.fishingMinigame?.start(fishingState);

    return { ok: true, message: 'You cast your line into the water.', color: '#44ddff' };
  }

  /** End the fishing minigame and process the result */
  endFishing(result: FishingSessionResult): void {
    this.fishingActive = false;
    this.fishingMinigame?.stop();

    if (result.caught && result.result) {
      this.handleFishCaught(result.result);
    } else {
      this.handleFishEscape(result.reason);
    }

    this.fishingGameState = null;
  }

  /** Handle a caught fish */
  private handleFishCaught(result: FishCatchResult): void {
    const itemId = `fish-${result.fish.typeId}`;
    this.snakeGame.addItem(itemId, 1);

    this.snakeGame.recordFishingCatch(this.snakeGame.getCurrentRoom().id, {
      typeId: result.fish.typeId,
      biomeId: result.fish.biomeId,
      rarity: result.fish.rarity,
      weight: result.weight,
    });
    this.recordAchievementEvent({
      type: 'fishing:caught',
      fishTypeId: result.fish.typeId,
      rarity: result.fish.rarity,
      weight: result.weight,
      biomeId: result.fish.biomeId,
    });

    // Calculate adjusted score with fishingMod from equipped rod
    const equippedRodId = this.snakeGame.getInventory().getEquipped('gloves');
    const equippedRodItem = equippedRodId
      ? ((getItem(equippedRodId) as Item | undefined) ?? null)
      : null;
    const fishingMod = (equippedRodItem as EquipableItem | null)?.modifiers?.fishingMod ?? 1.0;
    const adjustedScore = Math.max(
      1,
      Math.floor(
        result.fish.baseScore *
          (result.fish.rarity === 'common'
            ? 0.5
            : result.fish.rarity === 'uncommon'
              ? 0.7
              : result.fish.rarity === 'rare'
                ? 1.0
                : 1.5) *
          fishingMod,
      ),
    );

    // Add adjusted score to the game
    this.addScoreDirect(adjustedScore);

    // Show toast
    this.showQuestHintPopup(`Caught ${result.fish.name}! (+${adjustedScore} score)`, '#44ddff');

    // Check if inventory is full
    const totalItems = this.snakeGame
      .getInventory()
      .getAllItems()
      .reduce((sum, [, count]) => sum + count, 0);
    if (totalItems >= 30) {
      this.showInventoryFullPopup(result, fishingMod);
    }
  }

  /** Show popup when inventory is full */
  private showInventoryFullPopup(result: FishCatchResult, fishingMod: number = 1.0): void {
    const sellPrice = this.fishingRegistry.calculateSellPrice(
      result.fish.baseScore,
      result.fish.rarity,
      fishingMod,
    );
    const fish = result.fish;

    this.villageShopPopup.show(
      'Inventory Full!',
      [
        {
          id: 'sell',
          title: `Sell for ${sellPrice} score`,
          description: `Sell the ${fish.name} for ${sellPrice} score.`,
        },
        {
          id: 'discard',
          title: 'Discard',
          description: 'Discard the fish to make room.',
        },
        {
          id: 'keep',
          title: 'Keep (overwrites oldest)',
          description: 'Keep the fish and auto-discard oldest item.',
        },
      ],
      (choiceId: string) => {
        const itemId = `fish-${fish.typeId}`;
        if (choiceId === 'sell') {
          // Sell the fish
          this.snakeGame.getInventory().removeItem(itemId, 1);
          this.addScoreDirect(sellPrice);
          this.showQuestHintPopup(`Sold ${fish.name} for ${sellPrice} score.`, '#ffd700');
        } else if (choiceId === 'discard') {
          this.snakeGame.getInventory().removeItem(itemId, 1);
          this.showQuestHintPopup(`Discarded ${fish.name}.`, '#ff8888');
        } else {
          // Keep - auto-discard oldest
          this.showQuestHintPopup(`Kept ${fish.name}. Auto-discard activated.`, '#44ff44');
        }
      },
    );
  }

  /** Handle fish escape */
  private handleFishEscape(reason: 'escape' | 'lineBroken' | 'playerAbort' | undefined): void {
    switch (reason) {
      case 'lineBroken':
        this.showQuestHintPopup('Your line snapped!', '#ff8800');
        break;
      case 'escape':
        this.showQuestHintPopup('The fish got away!', '#ff6666');
        break;
      case 'playerAbort':
        this.showQuestHintPopup('You pulled the line back.', '#aabbcc');
        break;
      default:
        this.showQuestHintPopup('The fishing attempt ended.', '#aabbcc');
    }
  }

  /** Auto-escape from fishing on death or save */
  autoEscapeFromFishing(): void {
    if (!this.fishingActive) return;

    this.fishingRegistry.abortFishing(this.fishingGameState!);
    this.fishingMinigame?.stop();
    this.fishingActive = false;
    this.fishingGameState = null;

    // Don't show message during death - it will be handled by death sequence
  }

  autoEscapeFromBaseball(): void {
    if (!this.baseballActive) return;

    this.baseballMinigame?.stop();
    this.baseballActive = false;

    // Don't show message during death - it will be handled by death sequence
  }

  // ===== BASEBALL =====

  /** Start baseball if conditions are met */
  startBaseball(): { ok: boolean; message: string; color: string } {
    if (this.sceneClient) {
      void this.submitRemote({
        type: 'minigameAction',
        action: 'start',
        kind: 'baseball',
        playerId: this.snakeGame.getLocalPlayerId(),
      });
      return { ok: true, message: 'Stepping up to the plate...', color: '#aef7c0' };
    }
    // Check if player has a baseball bat equipped
    const bat = this.snakeGame.getInventory().getEquipped('gloves');
    if (!bat) {
      return {
        ok: false,
        message: i18n.getFeatureString('baseballNoBat'),
        color: '#ff6b6b',
      };
    }
    const batItem = getItem(bat);
    if (!batItem || batItem.kind !== 'equipment' || !batItem.modifiers?.baseballEnabled) {
      return {
        ok: false,
        message: i18n.getFeatureString('baseballNoBat'),
        color: '#ff6b6b',
      };
    }

    // Check if we are already at the plate
    if (this.baseballActive) {
      return {
        ok: false,
        message: i18n.getFeatureString('baseballAlreadyPlaying'),
        color: '#ff6b6b',
      };
    }

    // Create initial pitch state
    const pitch = this.baseballRegistry.pickRandomPitch();
    const state = this.baseballRegistry.startPitch(pitch);
    this.baseballActive = true;

    // Start the minigame
    this.baseballMinigame?.setInputMode(this.inputModeManager.getMode());
    this.baseballMinigame?.start(state);

    return {
      ok: true,
      message: i18n.getFeatureString('baseballReady'),
      color: '#aef7c0',
    };
  }

  /** End the baseball minigame and process the result */
  endBaseball(result: BaseballSessionResult): void {
    this.baseballActive = false;
    this.baseballMinigame?.stop();

    if (!result.hit && result.reason === 'playerAbort') {
      return;
    }

    this.trackBaseballStats(result);

    if (result.hit) {
      const batMod = this.getEquippedBaseballMod();
      const score = this.baseballRegistry.calculateScore(result.distance, batMod);
      if (score > 0) {
        this.addScoreDirect(score);
      }
      const label = this.baseballOutcomeLabel(result.outcome);
      this.showQuestHintPopup(
        result.outcome === 'home-run'
          ? `${label}! ${result.distance} ft (+${score} score)`
          : `${label}: ${result.distance} ft (+${score} score)`,
        result.outcome === 'home-run' ? '#ffd700' : '#aef7c0',
      );
    } else {
      const label = this.baseballOutcomeLabel(result.outcome);
      this.showQuestHintPopup(label, '#ff6b6b');
    }
  }

  /** Get the baseballMod from the equipped bat (default 1.0) */
  private getEquippedBaseballMod(): number {
    const batId = this.snakeGame.getInventory().getEquipped('gloves');
    const batItem = batId ? ((getItem(batId) as Item | undefined) ?? null) : null;
    return (batItem as EquipableItem | null)?.modifiers?.baseballMod ?? 1.0;
  }

  /** Localized outcome label for toasts */
  private baseballOutcomeLabel(outcome: BaseballSessionResult['outcome']): string {
    const key = `baseball${outcome.charAt(0).toUpperCase() + outcome.slice(1)}`;
    const resolved = i18n.getFeatureString(key);
    return resolved !== key ? resolved : outcome.toUpperCase();
  }

  /** Update cumulative baseball stats stored in a game flag */
  private trackBaseballStats(result: BaseballSessionResult): void {
    const stats = this.getFlag<BaseballStats>('baseball.stats') ?? {
      swings: 0,
      hits: 0,
      homeRuns: 0,
      totalDistance: 0,
      bestDistance: 0,
    };
    stats.swings += 1;
    if (result.hit) {
      stats.hits += 1;
      if (result.outcome === 'home-run') stats.homeRuns += 1;
      stats.totalDistance += result.distance;
      stats.bestDistance = Math.max(stats.bestDistance, result.distance);
    }
    this.setFlag('baseball.stats', stats);
  }

  purchaseVillageSupply(itemId: string): { ok: boolean; message: string; color: string } {
    const shop = this.getCurrentVillageShop();
    if (!shop) {
      return { ok: false, message: 'No shop is open here.', color: '#ff6b6b' };
    }
    const offer = shop.supplies.find((entry) => entry.itemId === itemId);
    if (!offer) {
      return { ok: false, message: 'That supply is not stocked here.', color: '#ff6b6b' };
    }
    const room = this.snakeGame.getCurrentRoom();
    const isBlackMarket = Boolean(
      room.town && getTownDistrictForRoom(room.town, room.id) === 'guildHideout',
    );
    const blackMarketStock = isBlackMarket ? this.getCurrentBlackMarketSupplyStock() : null;
    const stock = isBlackMarket ? null : this.getCurrentVillageMarketStock();
    const available = stock ? (stock.supplyCounts[itemId] ?? 0) : 1;
    const blackMarketAvailable = blackMarketStock
      ? (blackMarketStock.supplyCounts[itemId] ?? 0)
      : 1;
    if ((stock && available <= 0) || (blackMarketStock && blackMarketAvailable <= 0)) {
      return { ok: false, message: 'That shelf is sold out.', color: '#ff6b6b' };
    }
    const item = getItem(offer.itemId) as Item | undefined;
    if (!item) {
      return { ok: false, message: 'That supply does not exist.', color: '#ff6b6b' };
    }
    if (this.isArchipelagoCheckCompleteByKey(AP_ITEM_LOCATION_KEY_BY_ITEM_ID[itemId])) {
      return { ok: false, message: `${item.name} is already checked.`, color: '#9ad1ff' };
    }
    const price = this.getFellowshipShopPrice(offer.price);
    if (this.score < price) {
      return { ok: false, message: `${item.name} costs ${price} score.`, color: '#ff6b6b' };
    }
    this.addScoreDirect(-price);
    const checkedByArchipelago = this.markArchipelagoInventoryItem(itemId);
    if (!checkedByArchipelago) {
      this.snakeGame.addItem(itemId, 1, 'purchase');
    }
    if (stock) {
      this.setCurrentVillageMarketStock({
        ...stock,
        supplyCounts: {
          ...stock.supplyCounts,
          [itemId]: Math.max(0, available - 1),
        },
      });
    } else if (blackMarketStock) {
      this.setCurrentBlackMarketSupplyStock({
        ...blackMarketStock,
        supplyCounts: {
          ...blackMarketStock.supplyCounts,
          [itemId]: Math.max(0, blackMarketAvailable - 1),
        },
      });
    }
    this.isDirty = true;
    if (checkedByArchipelago) {
      return { ok: true, message: `Checked: ${item.name}`, color: '#5dd6a2' };
    }
    return { ok: true, message: `${item.name} bought. Use it from your pack.`, color: '#5dd6a2' };
  }

  purchaseVillageStyle(
    styleId: VillageShopStyleId,
    shop = this.getCurrentVillageShop(),
  ): {
    ok: boolean;
    message: string;
    color: string;
  } {
    if (!shop) {
      return {
        ok: false,
        message: 'Village styles are sold by village shopkeepers.',
        color: '#ff6b6b',
      };
    }
    const offer = shop.styles.find((entry) => entry.id === styleId);
    if (!offer) {
      return { ok: false, message: 'That style is not stocked here.', color: '#ff6b6b' };
    }
    const unlocked = this.snakeCosmetics.unlockedThemes.includes(styleId);
    if (!unlocked) {
      if (this.score < offer.price) {
        return {
          ok: false,
          message: `${offer.label} costs ${offer.price} score.`,
          color: '#ff6b6b',
        };
      }
      this.addScoreDirect(-offer.price);
      this.snakeCosmetics.unlockedThemes = [...this.snakeCosmetics.unlockedThemes, styleId];
    }
    this.snakeCosmetics.activeTheme = styleId;
    this.isDirty = true;
    return {
      ok: true,
      message: unlocked ? `${offer.label} equipped.` : `${offer.label} bought and equipped.`,
      color: '#5dd6a2',
    };
  }

  purchaseOrToggleVillageHat(
    hatId: VillageShopHatId,
    shop = this.getCurrentVillageShop(),
  ): {
    ok: boolean;
    message: string;
    color: string;
  } {
    const offer = shop?.hats.find((entry) => entry.id === hatId);
    if (!offer && hatId !== LEGACY_COWBOY_HAT_ID) {
      return { ok: false, message: 'That hat is not sold here.', color: '#ff6b6b' };
    }
    const label = offer?.label ?? 'Cowboy Hat';
    const price = offer?.price ?? COWBOY_HAT_COST;
    const unlocked = this.snakeCosmetics.unlockedHats.includes(hatId);
    if (!unlocked) {
      if (!shop && hatId !== LEGACY_COWBOY_HAT_ID) {
        return { ok: false, message: 'Village hats are sold in villages.', color: '#ff6b6b' };
      }
      if (this.score < price) {
        return { ok: false, message: `${label} costs ${price} score.`, color: '#ff6b6b' };
      }
      this.addScoreDirect(-price);
      this.snakeCosmetics.unlockedHats = [...this.snakeCosmetics.unlockedHats, hatId];
    }

    this.snakeCosmetics.activeHat = this.snakeCosmetics.activeHat === hatId ? null : hatId;
    this.snakeCosmetics.cowboyHatUnlocked =
      this.snakeCosmetics.unlockedHats.includes(LEGACY_COWBOY_HAT_ID);
    this.snakeCosmetics.cowboyHatEquipped = this.snakeCosmetics.activeHat === LEGACY_COWBOY_HAT_ID;
    this.isDirty = true;
    return {
      ok: true,
      message: this.snakeCosmetics.activeHat === hatId ? `${label} equipped.` : `${label} stowed.`,
      color: unlocked ? '#9ad1ff' : '#5dd6a2',
    };
  }

  purchaseOrToggleCowboyHat(): { ok: boolean; message: string; color: string } {
    return this.purchaseOrToggleVillageHat(LEGACY_COWBOY_HAT_ID);
  }

  toggleOwnedSnakeHat(hatId: VillageShopHatId): { ok: boolean; message: string; color: string } {
    const hat = this.getSnakeHatDefinitions().find((entry) => entry.id === hatId);
    const label = hat?.label ?? 'Hat';
    if (!this.snakeCosmetics.unlockedHats.includes(hatId)) {
      return {
        ok: false,
        message: `${label} is sold in town and village shops.`,
        color: '#ff6b6b',
      };
    }
    this.snakeCosmetics.activeHat = this.snakeCosmetics.activeHat === hatId ? null : hatId;
    this.snakeCosmetics.cowboyHatUnlocked =
      this.snakeCosmetics.unlockedHats.includes(LEGACY_COWBOY_HAT_ID);
    this.snakeCosmetics.cowboyHatEquipped = this.snakeCosmetics.activeHat === LEGACY_COWBOY_HAT_ID;
    this.isDirty = true;
    return {
      ok: true,
      message: this.snakeCosmetics.activeHat === hatId ? `${label} equipped.` : `${label} stowed.`,
      color: '#9ad1ff',
    };
  }

  private getCardCollection(): CardCollection {
    const saved = this.getFlag<Record<string, unknown>>('cards.collection') ?? {};
    const collection: CardCollection = {};
    for (const { id: cardId } of CARD_DEFINITIONS) {
      const count = Number(saved[cardId] ?? 0);
      if (Number.isFinite(count) && count > 0) {
        collection[cardId] = Math.floor(count);
      }
    }
    return collection;
  }

  private setCardCollection(collection: CardCollection): void {
    this.setFlag('cards.collection', collection);
    this.isDirty = true;
  }

  purchaseVillageCard(cardId: CardId): { ok: boolean; message: string; color: string } {
    const card = getCardDefinition(cardId);
    const stock = this.getCurrentVillageMarketStock();
    if (!stock.cardIds.includes(cardId)) {
      return { ok: false, message: `${card.name} is sold out here.`, color: '#ff6b6b' };
    }
    if (this.score < card.price) {
      return { ok: false, message: `${card.name} costs ${card.price} score.`, color: '#ff6b6b' };
    }
    if (this.isArchipelagoCheckCompleteByKey(AP_CARD_LOCATION_KEY_BY_CARD_ID[cardId])) {
      return { ok: false, message: `${card.name} is already checked.`, color: '#9ad1ff' };
    }
    const collection = this.getCardCollection();
    this.addScoreDirect(-card.price);
    const checkedByArchipelago = this.markArchipelagoCard(cardId);
    if (!checkedByArchipelago) {
      collection[cardId] = Number(collection[cardId] ?? 0) + 1;
      this.setCardCollection(collection);
    }
    this.setCurrentVillageMarketStock({
      ...stock,
      cardIds: stock.cardIds.filter((id) => id !== cardId),
    });
    this.juice.cardPurchased(this.scale.width / 2, 94, card.rarity);
    if (checkedByArchipelago) {
      return { ok: true, message: `Checked: ${card.name}`, color: '#5dd6a2' };
    }
    return { ok: true, message: `${card.name} added to your deck.`, color: '#5dd6a2' };
  }

  private applyPendingQuestCosmeticRewards(): void {
    const rewards = this.getFlag<
      Array<{ type: 'style' | 'hat'; id: SnakeThemeId | VillageShopHatId }>
    >('quest.pendingCosmeticRewards');
    if (!Array.isArray(rewards) || rewards.length === 0) {
      return;
    }
    const themes = this.getSnakeThemeDefinitions();
    // Quest cosmetic rewards validate against the full catalogs, not the
    // current biome's shop stock: quest-exclusive hats (dragon helm,
    // master broth, demon horns) are never on sale.
    const hats = getAllHatDefinitions();
    for (const reward of rewards) {
      if (reward.type === 'style') {
        const styleId = reward.id as SnakeThemeId;
        if (
          themes.some((theme) => theme.id === styleId) &&
          !this.snakeCosmetics.unlockedThemes.includes(styleId)
        ) {
          this.snakeCosmetics.unlockedThemes = [...this.snakeCosmetics.unlockedThemes, styleId];
          this.snakeCosmetics.activeTheme = styleId;
        }
      } else {
        const hatId = reward.id as VillageShopHatId;
        if (
          hats.some((hat) => hat.id === hatId) &&
          !this.snakeCosmetics.unlockedHats.includes(hatId)
        ) {
          this.snakeCosmetics.unlockedHats = [...this.snakeCosmetics.unlockedHats, hatId];
          this.snakeCosmetics.activeHat = hatId;
        }
      }
    }
    this.snakeCosmetics.cowboyHatUnlocked =
      this.snakeCosmetics.unlockedHats.includes(LEGACY_COWBOY_HAT_ID);
    this.snakeCosmetics.cowboyHatEquipped = this.snakeCosmetics.activeHat === LEGACY_COWBOY_HAT_ID;
    this.setFlag('quest.pendingCosmeticRewards', undefined);
  }

  toggleDisableWalkingNoise(): { ok: boolean; message: string; color: string } {
    const cost = 100;
    if (!this.snakeCosmetics.loudWalkingNoiseUnlocked) {
      if (this.score < cost) {
        return {
          ok: false,
          message: `Disable Walking Noise costs ${cost} score.`,
          color: '#ff6b6b',
        };
      }
      this.addScoreDirect(-cost);
      this.snakeCosmetics.loudWalkingNoiseUnlocked = true;
    }

    this.snakeCosmetics.loudWalkingNoiseEnabled = !this.snakeCosmetics.loudWalkingNoiseEnabled;
    this.juice.setMovementNoiseMultiplier(this.snakeCosmetics.loudWalkingNoiseEnabled ? 5 : 1);
    this.isDirty = true;
    return {
      ok: true,
      message: this.snakeCosmetics.loudWalkingNoiseEnabled
        ? 'Walking noise disabled.'
        : 'Walking noise restored.',
      color: '#9ad1ff',
    };
  }

  toggleCowbell(): { ok: boolean; message: string; color: string } {
    const cost = 45;
    if (!this.snakeCosmetics.cowbellUnlocked) {
      if (this.score < cost) {
        return {
          ok: false,
          message: `Cowbell costs ${cost} score.`,
          color: '#ff6b6b',
        };
      }
      this.addScoreDirect(-cost);
      this.snakeCosmetics.cowbellUnlocked = true;
    }

    this.snakeCosmetics.cowbellEquipped = !this.snakeCosmetics.cowbellEquipped;
    this.juice.setCowbellEnabled(this.snakeCosmetics.cowbellEquipped);
    this.isDirty = true;
    return {
      ok: true,
      message: this.snakeCosmetics.cowbellEquipped
        ? 'Cowbell equipped. Let every step jingle.'
        : 'Cowbell stowed.',
      color: '#5dd6a2',
    };
  }

  /**
   * Returns the active emoticon for rendering, clearing it after 5 seconds.
   */
  private getActiveEmoticonForRender(): string | null {
    if (this.sceneClient)
      return (
        this.sceneClient.getSnapshot().players[this.sceneClient.getLocalPlayerId()]
          ?.activeEmoticon ?? null
      );
    const state = this.snakeGame.getEmoticonState();
    const active = state.active;
    if (active && this.emoticonActivationTime > 0) {
      const elapsed = performance.now() - this.emoticonActivationTime;
      if (elapsed >= 5000) {
        // 5 seconds elapsed — clear the active emoticon
        this.setFlag('emoticons.active', null);
        this.emoticonActivationTime = 0;
        return null;
      }
    }
    return active;
  }

  private handleEmoticonPurchase(
    emoticonId: string,
    shop = this.getCurrentVillageShop(),
  ): {
    ok: boolean;
    message: string;
    color: string;
  } {
    if (!shop) {
      return { ok: false, message: 'No shop available.', color: '#ff6b6b' };
    }
    const emoticon = shop.emoticons.find((e) => e.id === emoticonId);
    if (!emoticon) {
      return { ok: false, message: 'Emoticon not found in shop.', color: '#ff6b6b' };
    }
    const emoticonState = this.snakeGame.getEmoticonState();
    const isOwned = emoticonState.owned.includes(emoticonId);
    const isActive = emoticonState.active === emoticonId;

    if (isOwned) {
      // Toggle active state
      if (isActive) {
        this.snakeGame.setActiveEmoticon('');
        return {
          ok: true,
          message: `Emoticon deactivated.`,
          color: '#9ad1ff',
        };
      }
      this.snakeGame.setActiveEmoticon(emoticonId);
      return {
        ok: true,
        message: `${emoticon.symbol} ${emoticon.label} is now active!`,
        color: '#5dd6a2',
      };
    }

    // Purchase
    if (this.score < emoticon.price) {
      return {
        ok: false,
        message: `${emoticon.label} costs ${emoticon.price} score.`,
        color: '#ff6b6b',
      };
    }
    this.addScoreDirect(-emoticon.price);
    this.snakeGame.purchaseEmoticon(emoticonId);
    return {
      ok: true,
      message: `${emoticon.symbol} ${emoticon.label} purchased! Press Tab to use it.`,
      color: '#5dd6a2',
    };
  }

  private getActiveSnakeTheme(): SnakeThemeDefinition {
    return (
      this.getSnakeThemeDefinitions().find(
        (entry) => entry.id === this.snakeCosmetics.activeTheme,
      ) ?? SNAKE_THEME_DEFINITIONS[0]
    );
  }

  private isInHouse(): boolean {
    return this.currentRoomId === '0,-1,0';
  }

  private getVisibleLifeCharges(): number {
    if (this.sceneClient && this.currentSnapshot?.lives)
      return this.currentSnapshot.lives.skill + this.currentSnapshot.lives.equipmentPhoenix;
    const skillLives = Math.max(0, Number(this.skillTree?.getStats().extraLives ?? 0));
    const phoenixLives = Math.max(0, Number(this.getFlag<number>('equipment.phoenixCharges') ?? 0));
    return skillLives + phoenixLives;
  }

  private getHouseGardenLabel(purchases: Record<string, unknown>): string {
    if (!purchases['garden']) {
      return '';
    }
    const cells = this.snakeGame.getFarmCells('0,-1,0');
    const ready = cells.filter((cell) => cell.crop?.stage === 'ready').length;
    return ready ? `${ready} ready` : `${cells.length} greenhouse beds`;
  }

  private async tryInteractHouseGarden(): Promise<boolean> {
    if (!this.isInHouse()) return false;
    const result = await this.gameConnection.send({
      type: 'worldInteraction',
      action: 'garden',
      playerId: this.snakeGame.getLocalPlayerId(),
    });
    if (!result.ok) {
      return false;
    }
    this.isDirty = true;
    this.showQuestHintPopup(result.message ?? 'Garden harvested.', '#7ee082');
    return true;
  }

  private tryBuyHouse(
    kind: 'couch' | 'kitchen' | 'expand' | 'bed' | 'plant' | 'lamp' | 'garden',
  ): void {
    if (this.sceneClient) {
      void this.farmingMenu?.purchaseHouse(kind).then((result) => {
        this.showQuestHintPopup(
          result.message ?? 'House purchase rejected.',
          result.ok ? '#9cff9c' : '#ff8578',
        );
        this.isDirty = true;
      });
      return;
    }
    const ok = this.snakeGame.purchaseHouseItem(kind);
    if (ok) {
      this.playControllerFeedback('reward');
      if (kind === 'expand')
        this.recordAchievementEvent({
          type: 'house:expanded',
          level: Number(this.getFlag<number>('house.expandLevel') ?? 1),
        });
      this.isDirty = true;
      // Small confirmation popup near top-left
      const popup = this.add
        .text(120, 8, `${kind} purchased`, {
          fontFamily: 'monospace',
          fontSize: '14px',
          color: '#9ad1ff',
        })
        .setDepth(31)
        .setOrigin(0, 0)
        .setAlpha(0.95);
      this.tweens.add({
        targets: popup,
        y: 26,
        alpha: 0,
        duration: 700,
        ease: 'Cubic.easeOut',
        onComplete: () => popup.destroy(),
      });
    } else {
      this.playControllerFeedback('error');
      // Error popup
      const popup = this.add
        .text(120, 8, `Cannot purchase ${kind}`, {
          fontFamily: 'monospace',
          fontSize: '14px',
          color: '#ff8578',
        })
        .setDepth(31)
        .setOrigin(0, 0)
        .setAlpha(0.95);
      this.tweens.add({
        targets: popup,
        y: 26,
        alpha: 0,
        duration: 700,
        ease: 'Cubic.easeOut',
        onComplete: () => popup.destroy(),
      });
    }
  }

  private openHouseUpgradeMenu(): void {
    if (!this.isInHouse()) return;
    this.paused = true;
    const purchases = this.getFlag<Record<string, unknown>>('house.purchases') ?? {};
    const expandLevel = Number(this.getFlag<number>('house.expandLevel') ?? 0);
    const options: NormalizedChoiceOption[] = [
      ['couch', 'Couch — 10 score', Boolean(purchases['couch'])],
      ['kitchen', 'Kitchen — 15 score', Boolean(purchases['kitchen'])],
      ['expand', `Expand — 20 score (${expandLevel}/5)`, expandLevel >= 5],
      ['bed', 'Bed — 12 score', Boolean(purchases['bed'])],
      ['plant', 'Plant — 8 score', Boolean(purchases['plant'])],
      ['lamp', 'Lamp — 14 score', Boolean(purchases['lamp'])],
      ['garden', 'Garden Plot — 6 score', Boolean(purchases['garden'])],
      ['arcade', 'Arcade Cabinet — 200 score', this.arcadeSnakeSaveData.hasHomeCabinet],
    ].map(([id, title, owned]) => ({
      id: String(id),
      title: `${title}${owned ? ' ✓' : ''}`,
      description: owned ? 'Already installed.' : 'Purchase and install this house upgrade.',
    }));
    options.push({ id: 'leave', title: 'Leave', description: 'Close the house upgrade menu.' });
    this.villageShopPopup.show('House Upgrades', options, (id) => {
      if (id === 'leave') {
        this.paused = false;
        return;
      }
      if (id === 'arcade') {
        this.tryBuyHomeArcadeFromHouse();
      } else if (
        id === 'couch' ||
        id === 'kitchen' ||
        id === 'expand' ||
        id === 'bed' ||
        id === 'plant' ||
        id === 'lamp' ||
        id === 'garden'
      ) {
        this.tryBuyHouse(id);
      }
      this.time.delayedCall(0, () => {
        if (this.isInHouse()) this.openHouseUpgradeMenu();
        else this.paused = false;
      });
    });
  }

  private tryBuyHomeArcadeFromHouse(): void {
    const result = purchaseHomeArcadeCabinet(this.arcadeSnakeSaveData, this.score);
    if (!result.ok) {
      this.playControllerFeedback('error');
      this.showQuestHintPopup(
        this.arcadeSnakeSaveData.hasHomeCabinet
          ? 'Home arcade cabinet already installed.'
          : 'Need 200 score.',
        '#ff6b6b',
      );
      return;
    }
    this.addScoreDirect(result.score - this.score);
    this.playControllerFeedback('reward');
    this.ensureHomeArcadeCabinet();
    this.persistSessionProgress();
    this.juice.perkPurchased();
    this.showQuestHintPopup('Home arcade cabinet installed.', '#5dd6a2');
    this.isDirty = true;
  }

  // Monitor room transitions to start/stop house ambience
  private updateHouseAmbience(): void {
    const insideInterior = this.isInPlayerHouseInterior();
    const shouldPlayHouseAmbience = insideInterior && !this.arcadeSnakeRenderer?.isOpen();
    if (shouldPlayHouseAmbience && !this.houseMusicActive) {
      this.juice.startHouseAmbience();
      this.houseMusicActive = true;
    } else if (!shouldPlayHouseAmbience && this.houseMusicActive) {
      this.juice.stopHouseAmbience();
      this.houseMusicActive = false;
    }
    // Apply slowdown only when snake is actually inside an interior.
    this.skillTree.applyActionStepIntervalScalar(insideInterior ? 1.6 : 1.0, 'house');
    this.updateTownMusic();
  }

  private updateTownMusic(): void {
    const room = this.snakeGame.getCurrentRoom();
    const district = room.town ? getTownDistrictForRoom(room.town, room.id) : undefined;
    const insideTownInterior = Boolean(
      !this.booth &&
      district &&
      district !== 'outskirts' &&
      district !== 'gate' &&
      district !== 'townExit',
    );
    if (insideTownInterior && !this.townMusicActive) {
      this.juice.startTownMusic();
      this.townMusicActive = true;
    } else if (!insideTownInterior && this.townMusicActive) {
      this.juice.stopTownMusic();
      this.townMusicActive = false;
    }
  }

  private isInPlayerHouseInterior(): boolean {
    return this.snakeGame.isInPlayerHouseInterior();
  }

  private isManualHouseMovementActive(): boolean {
    return isManualMovementHoldActive({
      paused: this.paused,
      questOffered: Boolean(this.offeredQuest),
      minecraftMode: this.minecraftMode,
      manualResumePending: Boolean(this.getFlag<boolean>('traversal.manualResumePending')),
      inTurnBasedFreeZone: this.isTurnBasedFreeZone(),
    });
  }

  private isTurnBasedFreeZone(): boolean {
    const head = this.snakeGame.getSnakeBody()[0];
    const room = this.sceneClient
      ? this.currentSnapshot?.viewport.rooms[this.currentSnapshot.viewport.centerRoomId]?.room
      : this.snakeGame.getCurrentRoom();
    return Boolean(head && room && isManualMovementArea(room, head, this.grid));
  }

  private getHeadLocalInCurrentRoom(): { x: number; y: number } | null {
    const head = this.snakeGame.getSnakeBody()[0];
    if (!head) return null;
    const room = this.snakeGame.getCurrentRoom();
    const [rx, ry] = this.parseRoomCoordinates(room.id);
    const local = {
      x: head.x - rx * this.grid.cols,
      y: head.y - ry * this.grid.rows,
    };
    if (local.x < 0 || local.y < 0 || local.x >= this.grid.cols || local.y >= this.grid.rows) {
      return null;
    }
    return local;
  }

  private consumeManualResumePause(): void {
    if (this.sceneClient) return;
    if (this.getFlag<boolean>('traversal.manualResumePending')) {
      this.setFlag('traversal.manualResumePending', undefined);
    }
  }

  private returnFromManualResumePause(): boolean {
    if (!this.sceneClient) return this.snakeGame.returnFromManualResumePause().ok;
    if (!this.snakeGame.canReturnFromManualResumePause()) return false;
    void this.submitRemote({ type: 'manualReturn', playerId: this.snakeGame.getLocalPlayerId() });
    return true;
  }

  private tryInteractGarageMechanic(): boolean {
    if (this.paused || this.offeredQuest || this.choicePopupVisible) {
      return false;
    }
    const room = this.snakeGame.getCurrentRoom();
    const garage = room.garage;
    if (!garage || this.distanceFromHeadToLocal(garage.mechanic) > 1) {
      return false;
    }
    this.showGarageMechanicShop();
    return true;
  }

  private showGarageMechanicShop(): void {
    const room = this.snakeGame.getCurrentRoom();
    const garage = room.garage;
    if (!garage) {
      this.showQuestHintPopup('No garage nearby.', '#ff6b6b');
      return;
    }
    const hasCar = this.snakeGame.getCars(room.id).some((car) => car.id === `${garage.id}:car`);
    const hasBicycle = this.snakeGame
      .getCars(room.id)
      .some((car) => car.id === `${garage.id}:bicycle`);
    const option: NormalizedChoiceOption = {
      id: 'buy-car',
      title: hasCar
        ? 'Car already purchased'
        : `Buy Car - ${GARAGE_CAR_PRICE_SCORE.toString()} score`,
      description: hasCar
        ? 'Your car is parked in the garage bay.'
        : 'A fast 2x3 top-down ride with five hearts.',
    };
    const bicycleOption: NormalizedChoiceOption = {
      id: 'buy-bicycle',
      title: hasBicycle
        ? 'Bicycle already purchased'
        : `Buy Bicycle - ${GARAGE_BICYCLE_PRICE_SCORE} score`,
      description: hasBicycle
        ? 'Your bicycle is parked in the garage bay.'
        : 'A slim 1x2 ride. Slower than a car, cheaper, and easier to squeeze through.',
    };
    this.paused = true;
    this.setChoicePopupVisible(true);
    const helicopterOption: NormalizedChoiceOption = {
      id: 'buy-helicopter',
      title: `Buy Helicopter - ${GARAGE_HELICOPTER_PRICE_SCORE} score`,
      description: 'Fly over surface terrain. Interact again over clear ground to land.',
    };
    this.villageShopPopup.show(
      `${garage.name} SHOP`,
      [option, bicycleOption, helicopterOption],
      async (id) => {
        this.villageShopPopup.hide();
        this.setChoicePopupVisible(false);
        this.paused = false;
        this.syncRemoteMovementHold();
        try {
          if (id === 'buy-car' || id === 'buy-helicopter' || id === 'buy-bicycle') {
            const purchase =
              id === 'buy-helicopter' ? 'helicopter' : id === 'buy-bicycle' ? 'bicycle' : 'car';
            const result = await this.gameConnection.send({
              type: 'vehicleAction',
              action:
                purchase === 'helicopter'
                  ? 'buyGarageHelicopter'
                  : purchase === 'bicycle'
                    ? 'buyGarageBicycle'
                    : 'buyGarageCar',
              playerId: this.snakeGame.getLocalPlayerId(),
            });
            const car = this.snakeGame
              .getCars(room.id)
              .find((entry) => entry.id === `${garage.id}:${purchase}`);
            this.showQuestHintPopup(
              result.message ?? 'Unavailable.',
              result.ok ? '#5dd6a2' : '#ff6b6b',
            );
            if (result.ok && car) {
              const world = this.carCenterToWorld(car);
              this.cameras.main.shake(120, 0.0025);
              this.spawnCarSpark(world.x, world.y, 0x9ad1ff);
            }
          }
        } finally {
          this.setChoicePopupVisible(false);
          this.paused = false;
          this.syncRemoteMovementHold();
          this.isDirty = true;
        }
      },
    );
  }

  private tryEnterCar(): boolean {
    if (this.drivingCar || this.paused || this.offeredQuest) {
      return false;
    }
    const car = this.getNearbyCar();
    if (!car) {
      return false;
    }
    void this.sendVehicleAction({
      type: 'vehicleAction',
      action: 'enter',
      carId: car.id,
      playerId: this.snakeGame.getLocalPlayerId(),
    });
    return true;
  }

  private exitCar(): void {
    void this.sendVehicleAction({
      type: 'vehicleAction',
      action: 'exit',
      playerId: this.snakeGame.getLocalPlayerId(),
    });
  }

  private async sendVehicleAction(
    command: Extract<ClientCommand, { type: 'vehicleAction' }>,
  ): Promise<void> {
    if (this.sceneClient) {
      await this.submitRemote(command);
      return;
    }
    const result = await this.gameConnection.send(command);
    if (!result.ok) {
      this.showQuestHintPopup(result.reason ?? 'Car unavailable.', '#ff6b6b');
      return;
    }
    this.drivingCar = this.snakeGame.getFlag<DrivingCarState>('vehicle.active') ?? null;
    this.resetCarControls();
    this.cameras.main.shake(90, 0.0018);
    if (this.drivingCar) {
      const world = this.carCenterToWorld(this.drivingCar);
      this.spawnCarSpark(world.x, world.y, 0xfff3a8);
    }
    this.isDirty = true;
  }

  private getNearbyCar(): ParkedCar | null {
    const head = this.getHeadLocalPosition();
    if (!head) {
      return null;
    }
    return (
      this.snakeGame
        .getCars(this.snakeGame.getCurrentRoom().id)
        .find((car) => car.driver?.kind !== 'player' && this.distanceToCar(head, car) <= 1.35) ??
      null
    );
  }

  private updateCarInputFromDirection(direction: Vector2Like): void {
    this.applyCarInputUpdate(updateCarHeldInputFromDirection(this.carInputHeld, direction, true), {
      phase: 'down',
      key: this.directionToCarInputKey(direction),
    });
  }

  private releaseCarInput(key: string): void {
    this.applyCarInputUpdate(updateCarHeldInputFromKey(this.carInputHeld, key, false), {
      phase: 'up',
      key,
    });
  }

  private updateCarDriving(deltaMs: number): void {
    const previous = this.drivingCar ? { ...this.drivingCar } : null;
    this.gameSession.stepLocalVehicle(
      deltaMs,
      { throttle: this.carThrottle, steering: this.carSteering },
      (apple) => this.presentVehicleApple(apple),
    );
    const car = this.snakeGame.getFlag<DrivingCarState>('vehicle.active') ?? null;
    this.drivingCar = car;
    if (previous && !car) {
      this.resetCarControls();
      this.cameras.main.shake(280, 0.011);
    } else if (previous && car) {
      if (previous.roomId !== car.roomId) {
        if (car.kind !== 'helicopter') {
          this.markStaticRoomsDirty(new Set([previous.roomId, car.roomId]));
        }
        this.currentApple = this.snakeGame.getApple(car.roomId);
      }
      if (previous.health > car.health && this.time.now - this.carLastCollisionFxAtMs > 90) {
        this.carLastCollisionFxAtMs = this.time.now;
        const world = this.carCenterToWorld(car);
        this.spawnCarSpark(world.x, world.y, 0xff6b6b);
        this.cameras.main.shake(150, 0.005);
      }
      if (
        car.kind !== 'helicopter' &&
        Math.abs(car.speed) > 2 &&
        this.time.now - this.carLastTrailAtMs > 95
      ) {
        this.carLastTrailAtMs = this.time.now;
        this.addCarTireTracks(car);
      }
    }
    this.isDirty = true;
  }

  private presentVehicleApple(result: ReturnType<SnakeGame['consumeAppleAtForVehicle']>): void {
    this.currentApple = result.current;
    this.recordAchievementEvent({
      type: 'apple:eaten',
      appleTypeId: result.typeId ?? 'normal',
    });
    this.applyJadePeakAppleEffects(result.typeId);
    this.showSpecialAppleEffectNotification(result.typeId);
    if (result.worldPosition) {
      const violenceLevel = Number(this.getFlag<number>('killstreak.appleJuiceLevel') ?? 0);
      this.juice.appleChomp(
        result.worldPosition.x,
        result.worldPosition.y,
        violenceLevel,
        result.typeId,
      );
      this.juice.appleStreak(result.worldPosition.x, result.worldPosition.y, 1, result.typeId);
      this.spawnCarSpark(result.worldPosition.x, result.worldPosition.y, 0xb6ff6a);
    }
    this.markStaticRoomsDirty(result.roomsChanged);
  }

  private resetCarControls(): void {
    const update = resetCarHeldInputState(this.carInputHeld);
    this.carInputHeld = update.held;
    this.carThrottle = update.throttle;
    this.carSteering = update.steering;
  }

  private applyCarInputUpdate(
    update: CarInputUpdate,
    event: { key: string; phase: 'down' | 'up' },
  ): void {
    this.carInputHeld = update.held;
    this.carThrottle = update.throttle;
    this.carSteering = update.steering;
    if (!update.changed) {
      return;
    }
    if (this.sceneClient) {
      void this.submitRemote({
        type: 'vehicleAction',
        action: 'input',
        throttle: update.throttle < 0 ? -1 : update.throttle > 0 ? 1 : 0,
        steering: update.steering < 0 ? -1 : update.steering > 0 ? 1 : 0,
        playerId: this.snakeGame.getLocalPlayerId(),
      });
    }
    getDebugBus()?.emit({
      type: 'vehicle.input_changed',
      category: 'input',
      verbosity: 'verbose',
      scene: this.scene.key,
      roomId: this.drivingCar?.roomId ?? this.snakeGame.getCurrentRoom().id,
      data: {
        key: event.key,
        phase: event.phase,
        held: update.held,
        throttle: update.throttle,
        steering: update.steering,
      },
    });
  }

  private directionToCarInputKey(direction: Vector2Like): string {
    if (direction.y < 0) return 'w';
    if (direction.y > 0) return 's';
    if (direction.x < 0) return 'a';
    if (direction.x > 0) return 'd';
    return 'unknown';
  }

  private distanceToCar(position: Vector2Like, car: ParkedCar): number {
    return distanceToCarHull(position, car);
  }

  private carCenterToWorld(car: Pick<ParkedCar, 'x' | 'y' | 'kind'>): Vector2Like {
    const center = vehicleCenter(car);
    return { x: center.x * this.grid.cell, y: center.y * this.grid.cell };
  }

  private spawnCarSpark(worldX: number, worldY: number, color: number): void {
    const spark = this.add.circle(worldX, worldY, 4, color, 0.85).setDepth(35);
    this.tweens.add({
      targets: spark,
      scale: 3.2,
      alpha: 0,
      duration: 260,
      ease: 'Cubic.easeOut',
      onComplete: () => spark.destroy(),
    });
  }

  private addCarTireTracks(car: DrivingCarState): void {
    const center = this.carCenterToWorld(car);
    const right = carRightVector(car.angle);
    const forward = carForwardVector(car.angle);
    const backX = -forward.x * this.grid.cell * 1.2;
    const backY = -forward.y * this.grid.cell * 1.2;
    const halfTrack = this.grid.cell * 0.32;
    for (const side of [-1, 1] as const) {
      this.carTireTracks.push({
        roomId: car.roomId,
        x: center.x + backX + right.x * halfTrack * side,
        y: center.y + backY + right.y * halfTrack * side,
        angle: car.angle,
        createdAtMs: this.time.now,
      });
    }
    const cutoff = this.time.now - 2600;
    while (this.carTireTracks.length > 160 || this.carTireTracks[0]?.createdAtMs < cutoff) {
      this.carTireTracks.shift();
    }
  }

  private drawCarTireTracks(roomId: string): void {
    const now = this.time.now;
    const g = this.graphics;
    for (const track of this.carTireTracks) {
      if (track.roomId !== roomId) continue;
      const age = now - track.createdAtMs;
      if (age >= 2600) continue;
      const alpha = Math.max(0, 1 - age / 2600) * 0.34;
      g.save();
      g.translateCanvas(track.x, track.y);
      g.rotateCanvas(track.angle);
      g.fillStyle(0x12161c, alpha);
      g.fillRoundedRect(-this.grid.cell * 0.22, -2, this.grid.cell * 0.44, 4, 2);
      g.restore();
    }
  }

  private drawCars(roomId: string, cars: readonly ParkedCar[]): void {
    this.drawCarTireTracks(roomId);
    for (const car of cars) {
      this.drawCar(car, false);
    }
    if (this.drivingCar?.roomId === roomId) {
      this.drawCar(this.drivingCar, true);
    }
  }

  private drawCar(
    car: ParkedCar,
    occupied: boolean,
    offset: Vector2Like = { x: 0, y: 0 },
    scale = 1,
  ): void {
    const cell = this.grid.cell;
    const local = this.carCenterToWorld(car);
    const center = { x: local.x + offset.x * cell, y: local.y + offset.y * cell };
    if (car.kind === 'helicopter') {
      this.drawHelicopter(car, occupied || Boolean(car.policeAirborne), center, scale);
      return;
    }
    if (car.kind === 'bicycle') {
      this.drawBicycle(car, occupied, center, scale);
      return;
    }
    const width = vehicleWidth(car.kind) * cell * scale;
    const height = vehicleHeight(car.kind) * cell * scale;
    const g =
      this.groundVehicleGraphics ?? (this.groundVehicleGraphics = this.add.graphics().setDepth(23));
    const impactPulse =
      occupied && this.time.now - this.carLastCollisionFxAtMs < 160
        ? 1 + (160 - (this.time.now - this.carLastCollisionFxAtMs)) / 640
        : 1;
    const police = car.kind === 'police';
    const normalBodyColor = car.raceRival?.color ?? (occupied ? 0x2f7fb4 : 0x2f6f9e);
    const bodyColor = car.health <= 2 ? 0xa93a3a : police ? 0xe9edf3 : normalBodyColor;
    const hoodColor =
      car.health <= 2 ? 0x7f2525 : police ? 0x15273c : (car.raceRival?.color ?? 0x235878);
    g.save();
    g.translateCanvas(center.x * scale, center.y * scale);
    g.rotateCanvas(car.angle);
    this.snakeRenderer.drawCarShadow(
      center,
      car.angle,
      vehicleWidth(car.kind) * cell * impactPulse,
      vehicleHeight(car.kind) * cell,
    );
    g.fillStyle(bodyColor, 1);
    g.fillRoundedRect((-width / 2) * impactPulse, -height / 2, width * impactPulse, height, 5);
    g.fillStyle(hoodColor, 1);
    g.fillRoundedRect(-width * 0.42, -height * 0.45, width * 0.84, height * 0.32, 4);
    g.fillStyle(0x163349, 1);
    g.fillRoundedRect(-width * 0.34, -height * 0.15, width * 0.68, height * 0.34, 4);
    g.fillStyle(0xc9efff, occupied ? 0.92 : 0.62);
    g.fillRoundedRect(-width * 0.25, -height * 0.1, width * 0.5, height * 0.2, 3);
    if (car.driverActorId || car.raceRival) {
      g.fillStyle(0xe7c19a, 1);
      g.fillCircle(-width * 0.12, -height * 0.025, cell * 0.17);
    }
    g.fillStyle(0x83c8e8, 0.75);
    g.fillRect(-width * 0.26, height * 0.02, width * 0.52, height * 0.08);
    g.fillStyle(0xfff3a8, occupied ? 0.9 : 0.45);
    g.fillRect(-width * 0.35, -height * 0.48, width * 0.18, height * 0.06);
    g.fillRect(width * 0.17, -height * 0.48, width * 0.18, height * 0.06);
    const braking = car.roadTraffic && car.roadTrafficSpeed === 0;
    g.fillStyle(0xff6b6b, braking ? 1 : occupied ? 0.75 : 0.38);
    g.fillRect(-width * 0.35, height * 0.42, width * 0.18, height * 0.06);
    g.fillRect(width * 0.17, height * 0.42, width * 0.18, height * 0.06);
    if (braking) {
      g.lineStyle(2, 0xffe9a0, 0.9);
      g.strokeLineShape(
        new Phaser.Geom.Line(-width * 0.27, -height * 0.58, -width * 0.4, -height * 0.75),
      );
      g.strokeLineShape(
        new Phaser.Geom.Line(width * 0.27, -height * 0.58, width * 0.4, -height * 0.75),
      );
    }
    if (police) {
      g.fillStyle(0x15273c, 1);
      g.fillRect(-width * 0.47, height * 0.12, width * 0.94, height * 0.16);
      const phase = Math.floor(this.time.now / 150) % 2;
      const red = car.policeSiren && phase === 0;
      const blue = car.policeSiren && phase === 1;
      g.fillStyle(0xff3b48, red ? 1 : 0.45);
      g.fillRoundedRect(-width * 0.36, -height * 0.19, width * 0.34, height * 0.09, 2);
      g.fillStyle(0x448fff, blue ? 1 : 0.45);
      g.fillRoundedRect(width * 0.02, -height * 0.19, width * 0.34, height * 0.09, 2);
      if (car.policeSiren) {
        g.fillStyle(red ? 0xff3b48 : 0x448fff, 0.2);
        g.fillCircle(0, -height * 0.12, width * 0.85);
      }
    } else {
      g.fillStyle(0xf7d15c, 0.9);
      g.fillRect(-width * 0.04, -height * 0.42, width * 0.08, height * 0.84);
    }
    g.fillStyle(0x10141c, 1);
    g.fillRoundedRect(-width * 0.5, -height * 0.56, width * 0.28, height * 0.12, 3);
    g.fillRoundedRect(-width * 0.5, height * 0.44, width * 0.28, height * 0.12, 3);
    g.fillRoundedRect(width * 0.2, -height * 0.56, width * 0.28, height * 0.12, 3);
    g.fillRoundedRect(width * 0.2, height * 0.44, width * 0.28, height * 0.12, 3);
    if (occupied) {
      g.lineStyle(2, 0xe7f5ff, 0.55);
      g.strokeLineShape(
        new Phaser.Geom.Line(-width * 0.28, -height * 0.5, -width * 0.34, -height * 0.72),
      );
      g.strokeLineShape(
        new Phaser.Geom.Line(width * 0.28, -height * 0.5, width * 0.34, -height * 0.72),
      );
    }
    g.restore();
  }

  /** Top-down bicycle: a slim frame with two wheels along the heading. */
  private drawBicycle(car: ParkedCar, occupied: boolean, center: Vector2Like, scale: number): void {
    const cell = this.grid.cell * scale;
    const g =
      this.groundVehicleGraphics ?? (this.groundVehicleGraphics = this.add.graphics().setDepth(23));
    g.save();
    g.translateCanvas(center.x * scale, center.y * scale);
    g.rotateCanvas(car.angle);
    this.snakeRenderer.drawCarShadow(
      center,
      car.angle,
      vehicleWidth(car.kind) * this.grid.cell,
      vehicleHeight(car.kind) * this.grid.cell,
    );
    const frameColor = car.health <= 1 ? 0xa93a3a : 0xd94f4f;
    // Wheels run along the local Y axis (the heading direction).
    g.fillStyle(0x10141c, 1);
    g.fillCircle(0, -cell * 0.78, cell * 0.24);
    g.fillCircle(0, cell * 0.78, cell * 0.24);
    g.lineStyle(Math.max(1, cell * 0.1), 0xd8dee3, 0.9);
    g.lineBetween(0, -cell * 0.78, 0, cell * 0.78);
    g.lineStyle(Math.max(1, cell * 0.09), frameColor, 1);
    g.lineBetween(-cell * 0.22, -cell * 0.62, cell * 0.22, cell * 0.45);
    g.lineBetween(cell * 0.22, cell * 0.45, -cell * 0.22, cell * 0.62);
    g.lineBetween(-cell * 0.22, -cell * 0.62, cell * 0.22, -cell * 0.62);
    if (occupied || car.driverActorId) {
      g.fillStyle(0xe7c19a, 1);
      g.fillCircle(0, -cell * 0.08, cell * 0.19);
      g.fillStyle(0x2f6f9e, 1);
      g.fillRoundedRect(-cell * 0.2, cell * 0.1, cell * 0.4, cell * 0.42, 2);
    }
    g.fillStyle(0xfff3a8, occupied ? 0.9 : 0.45);
    g.fillCircle(0, -cell * 0.92, cell * 0.07);
    g.fillStyle(0xff6b6b, occupied ? 0.8 : 0.4);
    g.fillCircle(0, cell * 0.92, cell * 0.07);
    g.restore();
  }

  private drawHelicopter(
    car: ParkedCar,
    flying: boolean,
    center: Vector2Like,
    scale: number,
  ): void {
    const g = this.aircraftGraphics ?? (this.aircraftGraphics = this.add.graphics().setDepth(25));
    const groundCell = this.grid.cell * scale;
    const cell = groundCell * (flying ? 1.65 : 1);
    g.save();
    g.translateCanvas(center.x * scale, center.y * scale);
    g.fillStyle(0x101820, 0.28);
    g.fillEllipse(
      flying ? groundCell * 1.2 : 0,
      flying ? groundCell * 1.4 : 0,
      groundCell * 2.6,
      groundCell * 2,
    );
    g.rotateCanvas(car.angle);
    g.fillStyle(0xb7c3c6, 1);
    g.fillRoundedRect(-cell * 0.13, cell * 0.55, cell * 0.26, cell * 1.4, 3);
    g.fillRect(-cell * 0.48, cell * 1.65, cell * 0.96, cell * 0.16);
    g.fillStyle(car.health <= 2 ? 0xaa4848 : car.policeAirborne ? 0xe9edf3 : 0xe0b74e, 1);
    g.fillRoundedRect(-cell * 0.65, -cell * 1.05, cell * 1.3, cell * 2.1, 5);
    g.fillStyle(0x284b61, 1);
    g.fillRoundedRect(-cell * 0.48, -cell * 0.85, cell * 0.96, cell * 0.72, 4);
    g.fillStyle(0x34424a, 0.8);
    g.fillRect(-cell * 0.8, -cell * 0.6, cell * 0.12, cell * 1.6);
    g.fillRect(cell * 0.68, -cell * 0.6, cell * 0.12, cell * 1.6);
    if (car.policeAirborne) {
      const phase = Math.floor(this.time.now / 150) % 2;
      g.fillStyle(0xff3b48, phase === 0 ? 1 : 0.4);
      g.fillCircle(-cell * 0.48, 0, cell * 0.16);
      g.fillStyle(0x448fff, phase === 1 ? 1 : 0.4);
      g.fillCircle(cell * 0.48, 0, cell * 0.16);
    }
    if (flying) {
      g.fillStyle(0xc9d9df, 0.16);
      g.fillCircle(0, 0, cell * 1.65);
      g.rotateCanvas(this.time.now * 0.035);
    }
    g.lineStyle(Math.max(1, cell * 0.12), 0xdce5e7, 0.85);
    g.lineBetween(-cell * 1.65, 0, cell * 1.65, 0);
    g.lineBetween(0, -cell * 1.65, 0, cell * 1.65);
    g.fillStyle(0x41494d, 1);
    g.fillCircle(0, 0, cell * 0.2);
    g.restore();
  }

  private getQuestGiverHint(): { text: string } | null {
    if (this.paused || this.offeredQuest) return null;
    if (this.danceFloor()) return { text: 'Dance (' + this.getInteractPromptText() + ')' };
    const estate = this.snakeGame.getPropertyView();
    if (estate.target?.direct)
      return { text: estate.target.label + ' (' + this.getInteractPromptText() + ')' };
    const computer = !this.sceneClient && this.snakeGame.getNearbyComputer();
    if (computer) {
      return {
        text: `${computer.template === 'home' ? 'Use' : 'Inspect'} ${computer.hostname} (${this.getInteractPromptText()})`,
      };
    }
    if (this.isInHouse()) return null;
    const questActorHint = this.snakeGame.getNearbyQuestActorHint();
    if (questActorHint) {
      return { text: questActorHint };
    }
    const room = this.snakeGame.getCurrentRoom();
    const interact = this.getInteractPromptText();
    const head = this.getHeadLocalPosition();
    if (head && room.village?.archetype === 'farming' && !this.snakeGame.getFarmTool()) {
      const direction = this.snakeGame.getFarmToolTarget();
      const x = head.x + direction.x,
        y = head.y + direction.y;
      if (
        isVillageFarmPlot(room, x, y) &&
        this.snakeGame
          .getFarmCells()
          .some((cell) => cell.x === x && cell.y === y && cell.crop?.stage === 'ready')
      )
        return { text: `Inspect village harvest (${interact})` };
    }
    const shopkeeper = room.village?.shopkeeper;
    if (shopkeeper && this.distanceFromHeadToLocal(shopkeeper) <= 1) {
      return { text: `Shop with ${shopkeeper.name ?? 'shopkeeper'} (${interact})` };
    }
    const goblinShopkeeper = room.goblinCamp?.shopkeeper;
    if (goblinShopkeeper && this.distanceFromHeadToLocal(goblinShopkeeper) <= 1) {
      const standing = this.snakeGame.getFactionAlignment('goblin-camps').standing;
      return {
        text:
          standing === 'violent'
            ? `${goblinShopkeeper.name ?? 'Goblin'} is violent`
            : `Trade wards with ${goblinShopkeeper.name ?? 'goblin'} (${interact})`,
      };
    }
    const mc = room.snakeMcDonalds;
    if (
      (room.layer?.templateId === 'abandonedArcade' && this.isNearTile('Z')) ||
      (mc && this.distanceFromHeadToLocal(mc.arcade) <= 1)
    ) {
      return { text: `Play Snake for the Modern Snake (${interact})` };
    }
    if (mc && this.distanceFromHeadToLocal(mc.toilet) <= 1) {
      return { text: `${this.getPrimaryInteractKey()} to flush` };
    }
    const sc = room.snakeCanes;
    if (sc && this.distanceFromHeadToLocal(sc.cashier) <= 1) {
      return { text: `Talk to ${sc.cashier.name} (${interact})` };
    }
    if (this.isInHouse() && this.arcadeSnakeSaveData.hasHomeCabinet && this.isNearTile('Z')) {
      return { text: `Play home arcade (${interact})` };
    }
    if (room.signpost && this.distanceFromHeadToLocal(room.signpost) <= 1)
      return { text: `Read signpost (${interact})` };
    const libertyHint = this.getLibertyStructureHint(room);
    if (libertyHint) {
      return { text: libertyHint };
    }
    const car = this.getNearbyCar();
    if (car && !this.drivingCar) {
      const driver = car.driverActorId
        ? this.snakeGame.getActorSystem().getActor(car.driverActorId)
        : undefined;
      const vehicleNoun = car.kind === 'bicycle' ? 'bicycle' : 'car';
      const civilianLabel = driver
        ? `Steal ${driver.displayName}'s ${vehicleNoun}`
        : `Steal occupied ${vehicleNoun}`;
      const label =
        car.kind === 'police'
          ? car.roadTraffic
            ? 'Steal police cruiser'
            : 'Enter police cruiser'
          : car.roadTraffic
            ? civilianLabel
            : `Drive ${vehicleNoun}`;
      return { text: `${label} (${interact})` };
    }
    const garage = room.garage;
    if (garage && this.distanceFromHeadToLocal(garage.mechanic) <= 1) {
      return { text: `Shop with ${garage.mechanic.name} (${interact})` };
    }
    const digSite = room.molemanDigSite;
    if (digSite && this.distanceFromHeadToLocal(digSite.foreman) <= 2) {
      return { text: `Start excavation with ${digSite.foreman.name} (${interact})` };
    }
    const bank = this.snakeGame.getNearbyBank();
    if (bank)
      return {
        text:
          (bank === 'atm'
            ? 'ATM'
            : this.snakeGame.atBankVault()
              ? 'Vault · Safe deposit boxes'
              : 'Bank with Gerald') +
          ' (' +
          interact +
          ')',
      };
    if (this.snakeGame.isNearWorkbench()) return { text: 'Town workbench (' + interact + ')' };
    if (this.snakeGame.getNearbyChurch()) return { text: copy('pedestal') + ' (' + interact + ')' };
    if (this.snakeGame.getNearbyArcaneShrine()) return { text: `Arcane Shrine (${interact})` };
    const alchemyStation = this.snakeGame.getNearbyAlchemyStationInteraction();
    if (alchemyStation) {
      return { text: `${alchemyStation.title} (${interact})` };
    }
    const deed = this.snakeGame.getDeed();
    if (deed && estate.inside && !estate.collection && estate.head.y === 7) {
      const doorway = doors(deed, estate.inside).find((d) => d.x === estate.head.x);
      if (doorway) return { text: '↑ Walk to ' + roomName(deed, doorway.id) };
    }
    const prompt =
      estate.target?.label ??
      (estate.nearCollector
        ? 'Settle with collectors'
        : estate.shop
          ? 'Talk to Reginald Rummage'
          : estate.sign
            ? 'For sale · 14 Acorn Lane'
            : '');
    if (prompt) return { text: prompt + ' (' + interact + ')' };
    if (this.snakeGame.isNearTownQuestBoard()) {
      return { text: `Read town board (${interact})` };
    }
    const townDoor = this.snakeGame.getNearbyTownBuildingDoor();
    if (townDoor) {
      return { text: `${townDoor.prompt} (${interact})` };
    }
    const giver = room.questGiver;
    if (!giver) {
      return null;
    }
    const dist = this.distanceFromHeadToLocal(giver);
    if (dist > 1) {
      return null;
    }
    const disposition = this.snakeGame.getNpcDisposition(room.id);
    if (disposition.hostility === 'hostile') {
      return { text: `${giver.name ?? 'NPC'} is hostile` };
    }
    const name = giver.name ? `Talk to ${giver.name}` : 'Talk to quest giver';
    return { text: `${name} (${interact})` };
  }

  private getPrimaryInteractKey(): string {
    return getPrimaryBindingLabelForDisplay('interact.confirm', this.inputModeManager.getMode());
  }

  private getInteractPromptText(): string {
    return `press ${this.getPrimaryInteractKey()}`;
  }

  private distanceFromHeadToLocal(target: { x: number; y: number }): number {
    const local = this.getHeadLocalPosition();
    if (!local) {
      return Number.POSITIVE_INFINITY;
    }
    return Math.abs(local.x - target.x) + Math.abs(local.y - target.y);
  }

  private tryInteractVillageShopkeeper(): boolean {
    if (this.paused || this.offeredQuest || this.choicePopupVisible) {
      return false;
    }
    const room = this.snakeGame.getCurrentRoom();
    const shopkeeper = room.village?.shopkeeper;
    if (!shopkeeper || this.distanceFromHeadToLocal(shopkeeper) > 1) {
      return false;
    }
    if (this.snakeGame.isCurrentRoomRaidActive()) {
      this.showQuestHintPopup(
        this.snakeGame.getCurrentRoomRaidMessage() ?? 'The shop is closed during the raid.',
        '#ffce7a',
      );
      return true;
    }
    this.showVillageShopRoot(shopkeeper.name ?? 'Village Shopkeeper');
    return true;
  }

  private tryInteractTownQuestBoard(): boolean {
    if (
      this.paused ||
      this.offeredQuest ||
      this.choicePopupVisible ||
      !this.snakeGame.isNearTownQuestBoard()
    ) {
      return false;
    }
    const town = this.snakeGame.getCurrentTown();
    if (!town) {
      return false;
    }
    const board = this.snakeGame.getTownBoardView();
    if (!board) {
      return false;
    }
    this.showTownBoardRoot(board);
    return true;
  }

  private showTownBoardRoot(board: TownBoardView): void {
    this.paused = true;
    this.skillTree.hideOverlay();
    const options: NormalizedChoiceOption[] = [
      {
        id: 'quests',
        title: 'Quests',
        description:
          board.quests.length > 0
            ? `${board.quests.length} notices posted.`
            : 'No work posted right now.',
      },
    ];
    if (board.campaignStatus) {
      options.push({
        id: 'campaign-status',
        title: 'Campaign Status',
        description: `${board.campaignStatus.playerName} ${board.campaignStatus.playerPercent}% / ${board.campaignStatus.incumbentName} ${board.campaignStatus.incumbentPercent}%`,
      });
    }
    if (board.latestResult) {
      options.push({
        id: 'election-results',
        title: 'Election Results',
        description: board.latestResult.lastElectionLine,
      });
    }
    if (board.mayorOffice) {
      options.push({
        id: 'mayors-office',
        title: "Mayor's Office",
        description: board.mayorOffice.platformLabel
          ? `Mayor: ${board.mayorOffice.mayorName}. Platform: ${board.mayorOffice.platformLabel}.`
          : `Mayor: ${board.mayorOffice.mayorName}.`,
      });
    }
    options.push({ id: 'leave', title: 'Leave', description: 'Step away from the board.' });
    this.villageShopPopup.show(`${board.townName} Town Board`, options, (id) => {
      if (id === 'leave') {
        this.closeVillageShop();
        return;
      }
      if (id === 'quests') {
        this.showTownBoardQuests(board);
        return;
      }
      if (id === 'campaign-status') {
        this.showTownBoardInfo(board, 'Campaign Status', this.townBoardCampaignLines(board));
        return;
      }
      if (id === 'election-results') {
        this.showTownBoardInfo(board, 'Election Results', this.townBoardResultLines(board));
        return;
      }
      if (id === 'mayors-office') {
        this.showTownBoardInfo(board, "Mayor's Office", this.townBoardOfficeLines(board));
      }
    });
  }

  private showTownBoardQuests(board: TownBoardView): void {
    const options: NormalizedChoiceOption[] =
      board.quests.length > 0
        ? board.quests.map((quest) => ({
            id: `quest:${quest.id}`,
            title: quest.label,
            description: this.townQuestBoardDescription(quest),
          }))
        : [
            {
              id: 'empty',
              title: 'No Work Posted',
              description: 'Every useful notice has already been claimed.',
              disabled: true,
            },
          ];
    options.push({ id: 'back', title: 'Back', description: 'Return to the Town Board.' });
    this.villageShopPopup.show(`${board.townName} Quests`, options, async (id) => {
      if (id === 'back' || id === 'empty') {
        this.showTownBoardRoot(this.snakeGame.getTownBoardView() ?? board);
        return;
      }
      const questId = id.replace(/^quest:/, '');
      const result = await this.gameConnection.send({
        type: 'worldInteraction',
        action: 'town-bounty',
        optionId: questId,
        playerId: this.snakeGame.getLocalPlayerId(),
      });
      this.showQuestHintPopup(
        result.message ?? result.reason ?? 'Unavailable.',
        result.ok ? '#b6ff6a' : '#ff6b6b',
      );
      this.closeVillageShop();
      if (result.ok) {
        this.isDirty = true;
        if (!this.sceneClient) this.applyPendingQuestCosmeticRewards();
      }
    });
  }

  private showTownBoardInfo(board: TownBoardView, title: string, lines: readonly string[]): void {
    const options: NormalizedChoiceOption[] = lines.map((line, index) => ({
      id: `line:${index}`,
      title: line,
      description: '',
      disabled: true,
    }));
    options.push({ id: 'back', title: 'Back', description: 'Return to the Town Board.' });
    this.villageShopPopup.show(`${board.townName} ${title}`, options, (id) => {
      if (id === 'back') {
        this.showTownBoardRoot(this.snakeGame.getTownBoardView() ?? board);
      }
    });
  }

  private townBoardCampaignLines(board: TownBoardView): string[] {
    const status = board.campaignStatus;
    if (!status) return ['No active campaign.'];
    return [
      `${status.incumbentName} ${status.incumbentPercent}%`,
      `${status.playerName} ${status.playerPercent}%`,
      status.summary,
    ];
  }

  private townBoardResultLines(board: TownBoardView): string[] {
    const result = board.latestResult;
    if (!result) return ['No election results posted.'];
    return [
      `Mayor: ${result.mayorName}`,
      `Platform: ${result.platformLabel}`,
      `Last Election: ${result.lastElectionLine}`,
    ];
  }

  private townBoardOfficeLines(board: TownBoardView): string[] {
    const office = board.mayorOffice;
    if (!office) return ['No Mayor currently seated.'];
    return [
      `Mayor: ${office.mayorName}`,
      ...(office.platformLabel ? [`Platform: ${office.platformLabel}`] : []),
    ];
  }

  /** The station is selected in inventory, then deployed through a validated world intent. */
  private tryInteractComputer(): boolean {
    if (
      this.sceneClient ||
      this.paused ||
      this.offeredQuest ||
      this.choicePopupVisible ||
      this.villageShopPopup.isVisible() ||
      this.questPopup.isVisible()
    )
      return false;
    const location = this.snakeGame.getNearbyComputer();
    if (!location) return false;
    if (location.template !== 'home') {
      this.villageShopPopup.show(
        location.hostname,
        [
          { id: 'leave', title: 'Leave', description: 'Respect the owner’s computer.' },
          {
            id: 'access',
            title: 'Access computer',
            description: 'Use the terminal with write access. Unauthorized access is a crime.',
          },
        ],
        (id) => {
          if (id === 'access') this.openComputerSession(location.id);
        },
      );
      return true;
    }
    this.openComputerSession();
    return true;
  }

  private openComputerSession(confirmedUnauthorizedAccess?: string): boolean {
    if (this.sceneClient || this.closeComputerTerminal) return false;
    try {
      const runtime = this.snakeGame.openNearbyComputer(
        (message) => this.showQuestHintPopup(message, '#9ad1ff'),
        confirmedUnauthorizedAccess,
      );
      if (!runtime) return false;
      this.paused = true;
      const keyboard = this.input.keyboard;
      const keyboardWasEnabled = keyboard?.enabled ?? false;
      if (keyboard) keyboard.enabled = false;
      const resume = (): void => {
        if (keyboard) keyboard.enabled = keyboardWasEnabled;
        this.closeComputerTerminal = null;
        this.paused = false;
        this.isDirty = true;
      };
      try {
        this.closeComputerTerminal = openComputerTerminal({
          runtime,
          onChange: () => {
            if (this.snakeGame.persistNearbyComputer(runtime)) {
              this.gameSession.refreshSnapshot();
            }
          },
          onClose: resume,
        });
      } catch (error) {
        resume();
        throw error;
      }
    } catch (error) {
      this.showQuestHintPopup(
        error instanceof Error ? error.message : 'Could not start SnekOS.',
        '#ff6b6b',
      );
    }
    return true;
  }

  private tryPlaceAlchemyStation(): boolean {
    if (!this.snakeGame.getFlag<boolean>('alchemy.placementArmed')) return false;
    if (this.paused || this.offeredQuest || this.choicePopupVisible) return true;
    const head = this.snakeGame.getSnakeBody()[0];
    const local = head ? this.snakeGame.resolveRoomPosition(head) : null;
    if (!local) return false;

    const directions = [
      { id: 'north', title: 'North', dx: 0, dy: -1 },
      { id: 'east', title: 'East', dx: 1, dy: 0 },
      { id: 'south', title: 'South', dx: 0, dy: 1 },
      { id: 'west', title: 'West', dx: -1, dy: 0 },
    ];
    this.paused = true;
    this.villageShopPopup.show(
      'Deploy Alchemy Station',
      [
        ...directions.map((direction) => ({
          id: direction.id,
          title: `Place ${direction.title}`,
          description: 'Place the station on the neighboring tile.',
        })),
        { id: 'cancel', title: 'Cancel', description: 'Put the station away without placing it.' },
      ],
      async (id) => {
        if (id === 'cancel') {
          await this.gameConnection.send({
            type: 'worldInteraction',
            action: 'alchemy-cancel',
            playerId: this.snakeGame.getLocalPlayerId(),
          });
          this.paused = false;
          return;
        }
        const direction = directions.find((entry) => entry.id === id);
        if (!direction) {
          this.paused = false;
          return;
        }
        const result = await this.gameConnection.send({
          type: 'worldInteraction',
          action: 'alchemy-place',
          target: { x: local.localX + direction.dx, y: local.localY + direction.dy },
          playerId: this.snakeGame.getLocalPlayerId(),
        });
        this.showQuestHintPopup(
          result.message ?? result.reason ?? 'Could not place the station.',
          result.ok ? '#5dd6a2' : '#ff6b6b',
        );
        this.skillTree.getOverlay().refresh();
        this.isDirty = true;
        this.paused = false;
      },
    );
    return true;
  }

  private bankPanel?: BankPanel;
  private closeBank() {
    if (!this.bankPanel) return;
    this.bankPanel.destroy();
    this.bankPanel = undefined;
    this.setChoicePopupVisible(false);
  }
  private openBank(channel: Channel | 'property') {
    if (this.bankPanel) return;
    this.phone?.close();
    this.paused = true;
    this.setChoicePopupVisible(true);
    this.bankPanel = new BankPanel(
      this.snakeGame,
      channel,
      async (optionId) => {
        if (optionId.startsWith('property:cook:'))
          return (await this.cookRecipe(optionId.slice('property:cook:'.length))).message;
        const result = await this.gameConnection.send({
          type: 'worldInteraction',
          action: optionId.startsWith('property:') ? 'property' : 'bank',
          optionId: optionId.replace(/^property:/, ''),
          playerId: this.snakeGame.getLocalPlayerId(),
        });
        this.isDirty = true;
        if (
          result.ok &&
          (optionId.startsWith('property:bench:') ||
            ['branch:rob', 'branch:raid'].includes(optionId))
        ) {
          this.showQuestHintPopup(result.message ?? 'Alarm!', '#ffad77');
          this.closeBank();
          this.resumeGameplayAfterModal();
        }
        return result.message ?? result.reason ?? (result.ok ? 'Complete.' : 'Bank unavailable.');
      },
      () => {
        this.closeBank();
        this.resumeGameplayAfterModal();
      },
    );
  }
  private settlementPanel?: SettlementPanel;
  private openWorkbench(actorId?: string) {
    this.paused = true;
    this.setChoicePopupVisible(true);
    this.settlementPanel = new SettlementPanel(
      this.snakeGame,
      async (order) => {
        const result = await this.gameConnection.send({
          type: 'worldInteraction',
          action: 'settle',
          optionId: JSON.stringify(order),
          playerId: this.snakeGame.getLocalPlayerId(),
        });
        this.isDirty = true;
        this.markStaticRoomsDirty(new Set([this.snakeGame.getCurrentRoom().id]));
        return result;
      },
      () => {
        this.settlementPanel?.destroy();
        this.settlementPanel = undefined;
        this.setChoicePopupVisible(false);
        this.resumeGameplayAfterModal();
      },
      actorId,
    );
  }
  private churchPanel?: ChurchPanel;
  private closeChurchPanel() {
    if (this.settlementPanel) {
      this.settlementPanel.destroy();
      this.settlementPanel = undefined;
      this.setChoicePopupVisible(false);
    }
    if (!this.churchPanel) return;
    this.churchPanel.destroy();
    this.churchPanel = undefined;
    this.setChoicePopupVisible(false);
  }
  private openChurchPanel() {
    this.closeChurchPanel();
    this.paused = true;
    this.setChoicePopupVisible(true);
    const panel = new ChurchPanel((key) => {
      this.churchPanel = undefined;
      this.setChoicePopupVisible(false);
      void this.submitChurch(key);
    });
    this.churchPanel = panel;
    return panel;
  }
  private tryChurch() {
    if (this.paused || this.offeredQuest || this.choicePopupVisible) return false;
    const view = this.snakeGame.getNearbyChurch();
    if (!view) return false;
    this.openChurchPanel().pedestal(view);
    return true;
  }

  private async submitChurch(optionId: string) {
    let continuing = false;
    try {
      if (optionId === 'leave') return;
      this.paused = true;
      const result = await this.gameConnection.send({
        type: 'worldInteraction',
        action: 'church',
        optionId,
        playerId: this.snakeGame.getLocalPlayerId(),
      });
      this.isDirty = true;
      const s = result.sermon;
      if (s) {
        this.openChurchPanel().sermon(s, this.snakeGame.getChurchName());
        continuing = true;
      } else if (optionId.startsWith('say:') && result.ok && result.message) {
        this.openChurchPanel().result(result.message);
        continuing = true;
      } else
        this.showQuestHintPopup(
          result.message ?? result.reason ?? copy('unavailable'),
          result.ok ? '#ffd166' : '#ff6b6b',
        );
    } finally {
      if (!continuing) this.resumeGameplayAfterModal();
    }
  }

  private tryInteractArcaneShrine(): boolean {
    if (this.paused || this.offeredQuest || this.choicePopupVisible) return false;
    const view = this.snakeGame.getNearbyArcaneShrine();
    if (!view) return false;
    const options: NormalizedChoiceOption[] = [
      {
        id: 'study',
        title: 'Study the inscriptions',
        description: view.canStudy ? 'Discover the secret of the crystal.' : 'Already studied.',
        disabled: !view.canStudy,
      },
      {
        id: 'meditate',
        title: 'Meditate',
        description: !view.hasMana
          ? 'Learn a spell or unlock mana first.'
          : view.canMeditate
            ? 'Restore up to 30 mana.'
            : 'Return another day.',
        disabled: !view.hasMana || !view.canMeditate,
      },
      { id: 'leave', title: 'Leave', description: 'Step away from the shrine.' },
    ];
    this.paused = true;
    this.villageShopPopup.show('Arcane Shrine', options, async (id) => {
      if (id === 'leave') {
        this.closeVillageShop();
        return;
      }
      try {
        const result = await this.gameConnection.send({
          type: 'worldInteraction',
          action: 'arcane-shrine',
          optionId: id,
          playerId: this.snakeGame.getLocalPlayerId(),
        });
        this.showQuestHintPopup(
          result.message ?? result.reason ?? 'Shrine interaction.',
          result.ok ? '#c3a6ff' : '#ff6b6b',
        );
        this.skillTree.getOverlay().refresh();
        this.isDirty = true;
      } finally {
        this.paused = false;
      }
    });
    return true;
  }

  private tryInteractAlchemyStation(): boolean {
    if (this.paused || this.offeredQuest || this.choicePopupVisible) {
      return false;
    }
    const station = this.snakeGame.getNearbyAlchemyStationInteraction();
    if (!station) {
      return false;
    }
    const options: NormalizedChoiceOption[] = station.options.map((option) => ({
      id: option.id,
      title: option.title,
      description: option.enabled ? 'Ready.' : (option.reason ?? 'Not ready.'),
      disabled: !option.enabled,
    }));
    if (options.length === 0) {
      options.push({
        id: 'empty',
        title: 'No Known Brews',
        description: 'Learn a recipe scroll first.',
        disabled: true,
      });
    }
    options.push({ id: 'leave', title: 'Leave', description: 'Step away from the station.' });
    this.paused = true;
    this.villageShopPopup.show(station.title, options, async (id) => {
      if (id === 'leave' || id === 'empty') {
        this.closeVillageShop();
        return;
      }
      const result = await this.gameConnection.send({
        type: 'worldInteraction',
        action: 'alchemy',
        optionId: id,
        playerId: this.snakeGame.getLocalPlayerId(),
      });
      this.showQuestHintPopup(
        result.message ?? result.reason ?? 'Action completed.',
        result.ok ? '#5dd6a2' : '#ff6b6b',
      );
      this.skillTree.getOverlay().refresh();
      this.isDirty = true;
      this.paused = false;
    });
    return true;
  }

  private async tryInteractTownBuildingDoor(): Promise<boolean> {
    if (this.paused || this.offeredQuest || this.choicePopupVisible) return false;
    const door = this.snakeGame.getNearbyTownBuildingDoor();
    if (!door) return false;
    const enter = async (doorAction: 'enter' | 'break-in' = 'enter') => {
      const result = await this.gameConnection.send({
        type: 'worldInteraction',
        action: 'town-door',
        playerId: this.snakeGame.getLocalPlayerId(),
        optionId: door.entranceId,
        doorAction,
      });
      this.showQuestHintPopup(
        result.message ?? result.reason ?? 'Action completed.',
        result.ok ? '#b6ff6a' : '#ff6b6b',
      );
      this.isDirty = this.isDirty || result.ok;
    };
    if (this.snakeGame.resolveNearbyTownDoorAccess()?.actions.includes('break-in')) {
      this.villageShopPopup.show(
        door.displayName,
        [
          { id: 'leave', title: 'Leave', description: 'Respect the owner’s property.' },
          { id: 'break-in', title: 'Break in', description: 'Force entry. This is a crime.' },
        ],
        (id) => {
          if (id === 'break-in') void enter('break-in');
        },
      );
      return true;
    }
    await enter();
    return true;
  }

  private townQuestBoardDescription(quest: { id: string; description: string }): string {
    const summaries = this.snakeGame.getQuestObjectiveSummaries(quest.id);
    const objective = summaries[0];
    if (!objective) {
      return `${quest.description} The notice is smudged, but official enough to pay out.`;
    }
    return `${quest.description} Objective: ${objective.label} near X=${objective.coordinates.x}, Y=${objective.coordinates.y}, Z=${objective.coordinates.z}.`;
  }

  private isNearTownTile(symbol: string | readonly string[]): boolean {
    const room = this.snakeGame.getCurrentRoom();
    if (!room.town) {
      return false;
    }
    const symbols = new Set(Array.isArray(symbol) ? symbol : [symbol]);
    const local = this.getHeadLocalPosition();
    if (!local) {
      return false;
    }
    for (let y = Math.max(0, local.y - 1); y <= Math.min(this.grid.rows - 1, local.y + 1); y++) {
      const row = room.layout[y] ?? '';
      for (let x = Math.max(0, local.x - 1); x <= Math.min(this.grid.cols - 1, local.x + 1); x++) {
        if (Math.abs(local.x - x) + Math.abs(local.y - y) <= 1 && symbols.has(row[x] ?? '')) {
          return true;
        }
      }
    }
    return false;
  }

  private async tryInteractTownGuildGrate(): Promise<boolean> {
    if (this.paused || this.offeredQuest || this.choicePopupVisible) {
      return false;
    }
    const town = this.snakeGame.getCurrentTown();
    if (!town || !this.isNearTownGuildGrate(town)) {
      return false;
    }
    const result = await this.gameConnection.send({
      type: 'worldInteraction',
      action: 'town-grate',
      playerId: this.snakeGame.getLocalPlayerId(),
    });
    this.showQuestHintPopup(
      result.message ?? result.reason ?? 'Action completed.',
      result.ok ? '#b6ff6a' : '#ff6b6b',
    );
    return true;
  }

  private isNearTownGuildGrate(town: TownStructure): boolean {
    const room = this.snakeGame.getCurrentRoom();
    if (!isTownGuildLocation(town, room.id) || room.layer) return false;
    if (town.modularPlan) {
      const door = this.snakeGame.getNearbyTownBuildingDoor();
      return door?.doorKind === 'guildGrateClosed' || door?.doorKind === 'guildGrateOpen';
    }
    return this.isNearTownTile(['U', 'Y']);
  }

  private getHeadLocalPosition(): Vector2Like | null {
    const head = this.snakeGame.getSnakeBody()[0];
    if (!head) {
      return null;
    }
    const room = this.snakeGame.getCurrentRoom();
    if (room.cave) {
      return { x: head.x, y: head.y };
    }
    const [roomX, roomY] = this.parseRoomCoordinates(room.id);
    return {
      x: head.x - roomX * this.grid.cols,
      y: head.y - roomY * this.grid.rows,
    };
  }

  private showTownGuild(town: TownStructure): void {
    this.paused = true;
    const freshTown = this.snakeGame.getCurrentTown() ?? town;
    const guild = freshTown.thievesGuild;
    if (!freshTown.discoveredGuild && !guild?.discovered) {
      this.showQuestHintPopup('The guild is still only a rumor.', '#ff6b6b');
      return;
    }
    const options: NormalizedChoiceOption[] = [
      {
        id: 'guild-lower-wanted',
        title: 'Lower Wanted',
        description:
          freshTown.wantedLevel > 0
            ? 'Pay the guild to make posters less accurate.'
            : 'You are not wanted here yet.',
      },
      {
        id: 'guild-fence',
        title: 'Fence Stolen Goods',
        description: 'Convert suspicious flowers and imaginary contraband into 6 score.',
      },
      {
        id: 'guild-black-market',
        title: 'Find Black Market',
        description: 'Browse contraband and specialized equipment from the guild’s stock.',
      },
    ];
    for (const job of freshTown.guildJobs.filter((entry) => entry.status === 'available')) {
      options.push({
        id: `guild-job:${job.id}`,
        title: this.guildJobTitle(job.kind),
        description: `Target: ${getTownRoom(freshTown, job.targetRoomId)?.displayName ?? 'unknown district'}. Karma +${job.karmaReward}, risk +${job.wantedRisk} wanted if botched.`,
      });
    }
    options.push({ id: 'back', title: 'Back', description: 'Return to the district.' });
    this.villageShopPopup.show(`${freshTown.name} Thieves Guild`, options, async (id) => {
      if (id === 'back') {
        this.closeVillageShop();
        return;
      }
      if (id === 'guild-lower-wanted') {
        const result = await this.gameConnection.send({
          type: 'guildAction',
          action: 'lower-wanted',
          townId: freshTown.id,
          playerId: this.snakeGame.getLocalPlayerId(),
        });
        this.showQuestHintPopup(
          result.message ?? 'Unavailable.',
          result.ok ? '#b6ff6a' : '#ff6b6b',
        );
        this.showTownGuild(this.snakeGame.getCurrentTown() ?? freshTown);
        return;
      }
      if (id === 'guild-fence') {
        const result = await this.gameConnection.send({
          type: 'guildAction',
          action: 'fence',
          townId: freshTown.id,
          playerId: this.snakeGame.getLocalPlayerId(),
        });
        this.showQuestHintPopup(
          result.message ?? result.reason ?? 'Unavailable.',
          result.ok ? '#b6ff6a' : '#ff6b6b',
        );
        this.showTownGuild(this.snakeGame.getCurrentTown() ?? freshTown);
        return;
      }
      if (id === 'guild-black-market') {
        const result = await this.gameConnection.send({
          type: 'guildAction',
          action: 'market',
          townId: freshTown.id,
          playerId: this.snakeGame.getLocalPlayerId(),
        });
        if (result.ok && result.shop) this.showActorShopRoot(result.shop, freshTown.id);
        else {
          this.showQuestHintPopup(result.reason ?? 'The market is closed.', '#ff6b6b');
          this.showTownGuild(this.snakeGame.getCurrentTown() ?? freshTown);
        }
        return;
      }
      if (id.startsWith('guild-job:')) {
        const jobId = id.slice('guild-job:'.length);
        const result = await this.gameConnection.send({
          type: 'guildAction',
          action: 'job',
          jobId,
          townId: freshTown.id,
          playerId: this.snakeGame.getLocalPlayerId(),
        });
        this.showQuestHintPopup(
          result.message ?? 'Unavailable.',
          result.color ?? (result.ok ? '#b6ff6a' : '#ff6b6b'),
        );
        this.showTownGuild(this.snakeGame.getCurrentTown() ?? freshTown);
      }
    });
  }

  private emitRawKeyboardDebug(event: KeyboardEvent, phase: 'down' | 'up'): void {
    getDebugBus()?.emit({
      type: 'input.raw',
      category: 'input',
      verbosity: 'trace',
      scene: this.scene.key,
      roomId: this.snakeGame ? this.currentRoomId : undefined,
      data: {
        deviceType: 'keyboard',
        phase,
        key: event.key,
        code: event.code,
        repeat: event.repeat,
        inputMode: this.inputModeManager.getMode(),
      },
    });
  }

  private emitInputActionDebug(action: string, source: string, binding?: string): void {
    const interactionId = `${source}:${action}:${++this.debugInputInteractionCounter}`;
    const verbosity =
      action === 'move' ? 'trace' : action === 'move.manual_resume' ? 'verbose' : 'normal';
    getDebugBus()?.emit({
      type: 'input.action',
      category: 'input',
      verbosity,
      scene: this.scene.key,
      roomId: this.snakeGame ? this.currentRoomId : undefined,
      interactionId,
      data: {
        interactionId,
        action,
        source,
        binding,
        inputMode: this.inputModeManager.getMode(),
      },
    });
  }

  private emitPeriodicDebugSnapshot(): void {
    const debug = getDebugBus();
    if (!debug) return;
    if (!this.runtimeReady || this.titleVisible) {
      debug.emit({
        type: 'debug.lifecycle_snapshot',
        category: 'debug',
        verbosity: 'normal',
        scene: this.scene.key,
        data: this.getLifecycleDiagnostics(),
      });
      return;
    }
    if (this.time.now - this.lastDerivedStatsDebugSnapshotMs >= 60000) {
      this.lastDerivedStatsDebugSnapshotMs = this.time.now;
      const special = this.snakeGame.getSpecialStatsView();
      debug.emit({
        type: 'stats.derived_snapshot',
        category: 'progression',
        verbosity: 'verbose',
        scene: this.scene.key,
        roomId: this.snakeGame.getCurrentRoom().id,
        data: {
          source: 'periodic',
          special: {
            stats: special.stats,
            unspentPoints: special.unspentPoints,
            hasPreviewChanges: special.hasPreviewChanges,
            sections: special.sections,
            progression: special.progression,
          },
          gameplayModifiers: this.snakeGame.getSpecialGameplayModifiers(),
          health: this.snakeGame.getPlayerHealth(),
          lives: this.getDebugLivesState(),
          score: this.snakeGame.getScore(),
          length: this.snakeGame.getSnakeLength(),
        },
      });
    }
    debug.emitLazy(
      {
        type: 'debug.authoritative_snapshot',
        category: 'debug',
        verbosity: 'verbose',
        scene: this.scene.key,
        roomId: this.snakeGame.getCurrentRoom().id,
      },
      () => ({
        scene: this.scene.key,
        paused: this.paused,
        titleVisible: this.titleVisible,
        deathCutscene: Boolean(this.deathCutscene),
        modalState: this.getDebugModalState(),
        lives: this.getDebugLivesState(),
        lifecycle: this.getLifecycleDiagnostics(),
        movementAuthority: this.gameConnection?.getMovementDiagnostics?.() ?? null,
        game: this.snakeGame.getDebugSnapshot(),
        archaeology: this.archaeologySession
          ? this.serializeArchaeologyDebugSnapshot(this.archaeologySession.getSnapshot())
          : null,
      }),
    );
  }

  private getDebugModalState(): {
    stack: string[];
    panel: string | null;
    pauseOwner: string | null;
    visibleModalStack: string[];
    mountedPanels: string[];
    activePanel: string | null;
    pauseOwners: string[];
  } {
    const stack: string[] = [];
    if (this.titleVisible) stack.push('title');
    if (this.deathCutscene) stack.push('death-cutscene');
    if (this.pauseUI?.isVisible()) stack.push('pause-menu');
    if (this.levelUpPrompt) stack.push('level-up');
    if (this.archaeologySession) stack.push('archaeology');
    if (this.cardGameContainer) stack.push('card-game');
    if (this.fishingActive) stack.push('fishing');
    if (this.questPopup?.isVisible()) stack.push('quest-popup');
    if (this.villageShopPopup?.isVisible()) stack.push('choice-popup');
    if (this.datingScenePopup?.isVisible()) stack.push('dating-popup');
    if (this.saveLoadMenu) stack.push('save-load-menu');
    if (this.skillTree?.isOverlayVisible()) stack.push('skill-tree');
    if (this.closeComputerTerminal) stack.push('computer-terminal');
    if (this.phone?.isOpen()) stack.push('snakephone');
    const panel = stack[stack.length - 1] ?? null;
    const pauseOwner = this.deathCutscene
      ? 'death-cutscene'
      : this.titleVisible
        ? 'title'
        : this.paused
          ? (panel ?? 'unattributed-pause')
          : null;
    const mountedPanels = [
      this.pauseUI ? 'pause-menu' : null,
      this.questPopup ? 'quest-popup' : null,
      this.villageShopPopup ? 'choice-popup' : null,
      this.datingScenePopup ? 'dating-popup' : null,
      this.skillTree ? 'skill-tree' : null,
      this.saveLoadMenu ? 'save-load-menu' : null,
    ].filter((value): value is string => value !== null);
    return {
      stack,
      panel,
      pauseOwner,
      visibleModalStack: [...stack],
      mountedPanels,
      activePanel: panel,
      pauseOwners: pauseOwner ? [pauseOwner] : [],
    };
  }

  private getDebugLivesState(): Record<string, unknown> {
    const visibleCharges = this.getVisibleLifeCharges();
    return {
      visibleLifeCharges: visibleCharges,
      displayedLives: visibleCharges + (this.currentSnapshot?.lives?.ordinary ?? 1),
      authoritativeSources: this.currentSnapshot?.lives,
      phoenixSkillCharges:
        this.snakeGame?.getFlag<{ charges?: number }>('fortitude.phoenix')?.charges ?? 0,
      phoenixEquipmentCharges: this.snakeGame?.getFlag<number>('equipment.phoenixCharges') ?? 0,
      extraLifeSkillCharges: this.skillTree?.getStats().extraLives ?? 0,
    };
  }

  private measureDebugPayloadSize(value: unknown): {
    bytes: number;
    chars: number;
    breakdown: {
      totalBytes: number;
      sections: Record<
        | 'player'
        | 'world'
        | 'rooms'
        | 'entities'
        | 'inventory'
        | 'quests'
        | 'relationships'
        | 'progression'
        | 'other',
        number
      >;
      existingSaveSlots: number;
      estimatedOriginUsage: number;
    };
  } {
    const serialized = JSON.stringify(value);
    const asRecord = value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
    const groups = {
      player: [
        'snake',
        'score',
        'length',
        'health',
        'characterMode',
        'snakeBody',
        'snakeDirection',
        'snakeLength',
        'playerHealth',
        'playerMaxHealth',
        'snakeRoomId',
      ],
      world: [
        'worldGeneration',
        'atmosphere',
        'dreamWorld',
        'rngState',
        'roadTraffic',
        'layerInstances',
        'arcaneShrines',
      ],
      rooms: ['currentRoomId', 'visitedRooms', 'construction', 'farming', 'hosted'],
      entities: ['animals', 'actors.save', 'events.save', 'activeVehicle'],
      inventory: ['inventory', 'equipment', 'cosmetics', 'minecraftPlayerState'],
      quests: [
        'quests',
        'questsActive',
        'questsAccepted',
        'questsCompleted',
        'fishing',
        'arcadeSnake',
      ],
      relationships: ['relationships', 'rumors.save', 'factions.v2.save'],
      progression: [
        'achievements',
        'skills',
        'special',
        'levelProgression',
        'modernRun',
        'highlightReel',
      ],
      other: [],
    } as const;
    type Section = keyof typeof groups;
    const sections = Object.fromEntries(Object.keys(groups).map((key) => [key, {}])) as Record<
      Section,
      Record<string, unknown>
    >;
    const sectionFor = (key: string): Section =>
      (Object.keys(groups) as Section[]).find((group) =>
        (groups[group] as readonly string[]).includes(key),
      ) ?? 'other';
    for (const [key, entry] of Object.entries(asRecord)) {
      if (key === 'flags' && entry && typeof entry === 'object') {
        for (const [flag, flagValue] of Object.entries(entry)) {
          const group: Section = /^(actors\.|events\.|animals\.|npc\.)/.test(flag)
            ? 'entities'
            : /^(rumors\.|factions\.|relationship\.)/.test(flag)
              ? 'relationships'
              : /^quest\./.test(flag)
                ? 'quests'
                : /^(caves\.|layers\.|world\.|town\.)/.test(flag)
                  ? 'world'
                  : 'progression';
          sections[group]['flags.' + flag] = flagValue;
        }
      } else sections[sectionFor(key)][key] = entry;
    }
    const totalBytes = this.measureDebugTextBytes(serialized);
    const sizes = Object.fromEntries(
      Object.entries(sections).map(([key, entries]) => [
        key,
        Object.keys(entries).length ? this.measureDebugTextBytes(JSON.stringify(entries)) : 0,
      ]),
    ) as Record<Section, number>;
    return {
      bytes: totalBytes,
      chars: serialized.length,
      breakdown: {
        totalBytes,
        sections: sizes,
        existingSaveSlots: this.countExistingSaveSlots(),
        estimatedOriginUsage: this.estimateLocalStorageUsageBytes(),
      },
    };
  }

  private measureDebugTextBytes(value: string): number {
    return new TextEncoder().encode(value).length;
  }

  private countExistingSaveSlots(): number {
    const storage = typeof localStorage === 'undefined' ? null : localStorage;
    if (!storage) return 0;
    let count = 0;
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (key?.includes('snake') || key?.includes('save')) count += 1;
    }
    return count;
  }

  private estimateLocalStorageUsageBytes(): number {
    const storage = typeof localStorage === 'undefined' ? null : localStorage;
    if (!storage) return 0;
    let bytes = 0;
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index);
      if (!key) continue;
      bytes += this.measureDebugTextBytes(key);
      bytes += this.measureDebugTextBytes(storage.getItem(key) ?? '');
    }
    return bytes;
  }

  private emitPopupDebug(
    type: 'popup.opened' | 'popup.closed' | 'popup.button_pressed',
    popupId: string,
    data: Record<string, unknown> = {},
  ): void {
    getDebugBus()?.emit({
      type,
      category: 'ui',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.snakeGame ? this.currentRoomId : undefined,
      data: {
        popupId,
        activeRoom: this.snakeGame?.getCurrentRoom().id,
        activeScene: this.scene.key,
        gameplayPaused: this.paused,
        modalState: this.getDebugModalState(),
        ...data,
      },
    });
  }

  private guildJobTitle(kind: 'pickpocket' | 'houseJob' | 'smugglePackage'): string {
    switch (kind) {
      case 'pickpocket':
        return 'Pickpocket in Market';
      case 'houseJob':
        return 'Break Into Residence';
      case 'smugglePackage':
        return 'Smuggle Package';
    }
  }

  private tryInteractGoblinShopkeeper(): boolean {
    if (this.paused || this.offeredQuest || this.choicePopupVisible) {
      return false;
    }
    const room = this.snakeGame.getCurrentRoom();
    const shopkeeper = room.goblinCamp?.shopkeeper;
    if (!shopkeeper || this.distanceFromHeadToLocal(shopkeeper) > 1) {
      return false;
    }
    if (this.snakeGame.isCurrentRoomRaidActive()) {
      this.showQuestHintPopup(
        this.snakeGame.getCurrentRoomRaidMessage() ??
          'The contract stump is closed during the raid.',
        '#ffce7a',
      );
      return true;
    }
    const profile = this.snakeGame
      .getPresentRelationshipProfilesForRoom(room.id)
      .find((entry) => entry.id === `resident:${room.id}:${shopkeeper.id}`);
    if (!profile) return false;
    void this.showRelationshipRoot(profile);
    return true;
  }

  private showGoblinShopRoot(
    shopkeeperName: string,
    category?: 'ward' | 'style' | 'supply' | 'hire',
  ): void {
    this.paused = true;
    this.skillTree.hideOverlay();
    const standing = this.snakeGame.getFactionAlignment('goblin-camps').standing;
    if (standing === 'violent' || standing === 'angry') {
      this.villageShopPopup.show(
        `${shopkeeperName}'s Contract Stump`,
        [
          {
            id: 'leave',
            title: standing === 'violent' ? 'Leave quickly' : 'No Sale',
            description:
              standing === 'violent'
                ? 'The goblins are done pricing miracles and have moved to murder.'
                : 'The clerk recognizes you and closes the ledger with insulting care.',
          },
        ],
        () => this.closeVillageShop(),
      );
      return;
    }

    const contracts = this.snakeGame.getWardContracts();
    const usage = this.snakeGame.getWardUsage();
    const options: NormalizedChoiceOption[] = GOBLIN_WARD_SCROLLS.map((offer) => {
      const price =
        getWardPrice(offer, standing, Number(usage[offer.source] ?? 0)) ?? offer.basePrice;
      const owned = Number(contracts[offer.source] ?? 0);
      const used = Number(usage[offer.source] ?? 0);
      return {
        id: `ward:${offer.id}`,
        title: `${offer.label} - ${price} score${owned > 0 ? `, held x${owned}` : ''}`,
        description: `${offer.description}${used > 0 ? ` Used ${used} times; goblin price is uglier now.` : ''}`,
      };
    });
    const styleOwned = this.snakeCosmetics.unlockedThemes.includes(GOBLIN_SNAKE_STYLE.id);
    const styleEquipped = this.snakeCosmetics.activeTheme === GOBLIN_SNAKE_STYLE.id;
    options.push({
      id: `style:${GOBLIN_SNAKE_STYLE.id}`,
      title: `${GOBLIN_SNAKE_STYLE.label} - ${styleOwned ? (styleEquipped ? 'equipped' : 'owned') : `${GOBLIN_SNAKE_STYLE.price} score`}`,
      description: 'A green, sharp-eyed snake style sold only by goblin merchants.',
    });
    // Goblin fishing rod supply
    const rodOwned = this.snakeGame.getInventory().getItemCount('fishing-rod') > 0;
    options.push({
      id: 'supply:fishing-rod',
      title: `Fishing Rod - ${42} score${rodOwned ? ' (owned)' : ''}`,
      description: 'A goblin-modified rod. The line is frayed but serviceable.',
    });
    const hasMercenary = this.snakeGame.hasFollowers();
    options.push({
      id: 'hire:goblin-mercenary',
      title: hasMercenary ? 'Mercenary Contract - active' : 'Hire Goblin Mercenary - 55 score',
      description: hasMercenary
        ? 'Your hired goblin is already following, guarding, and making poor choices nearby.'
        : `A contract fighter follows you, attacks enemies, kills animals, and accepts ${getPrimaryBindingLabelForDisplay('ability.primary')}-slot commands.`,
    });
    options.push({
      id: 'leave',
      title: 'Leave',
      description: 'Step away before the fine print learns your name.',
    });
    if (!category) {
      this.villageShopPopup.show(
        `${shopkeeperName}'s Contract Stump`,
        [
          { id: 'ward', title: 'Wards & protection', description: 'Contracts against death.' },
          { id: 'style', title: 'Cosmetics', description: 'Goblin styles.' },
          { id: 'supply', title: 'Tools & equipment', description: 'Useful merchandise.' },
          { id: 'hire', title: 'Mercenary services', description: 'Hire a contract fighter.' },
          { id: 'leave', title: 'Leave', description: 'Step away from the counter.' },
        ],
        (id) => {
          if (id === 'ward' || id === 'style' || id === 'supply' || id === 'hire')
            this.showGoblinShopRoot(shopkeeperName, id);
          else this.closeVillageShop();
        },
      );
      return;
    }
    const categoryOptions = options.filter((option) => option.id.startsWith(category + ':'));
    categoryOptions.push({ id: 'back', title: 'Back', description: 'Browse other categories.' });
    this.villageShopPopup.show(
      `${shopkeeperName}'s Contract Stump`,
      categoryOptions,
      async (id) => {
        if (id === 'back') {
          this.showGoblinShopRoot(shopkeeperName);
          return;
        }
        if (id === 'leave') {
          this.closeVillageShop();
          return;
        }
        const [, offerId] = id.split(':');
        if (id.startsWith('style:')) {
          const result = await this.purchaseGoblinStyle();
          this.showQuestHintPopup(result.message ?? 'Unavailable.', result.color);
          this.showGoblinShopRoot(shopkeeperName);
          return;
        }
        if (id.startsWith('hire:')) {
          const result = await this.gameConnection.send({
            type: 'specialShopAction',
            action: 'goblin-hire',
            playerId: this.snakeGame.getLocalPlayerId(),
          });
          this.showQuestHintPopup(result.message ?? 'Unavailable.', result.color);
          this.showGoblinShopRoot(shopkeeperName);
          return;
        }
        if (id.startsWith('supply:')) {
          const supplyId = id.split(':')[1];
          if (supplyId === 'fishing-rod') {
            const item = getItem('fishing-rod');
            if (!item || item.kind !== 'equipment') {
              this.showQuestHintPopup('That item does not exist.', '#ff6b6b');
              this.showGoblinShopRoot(shopkeeperName);
              return;
            }
            if (this.snakeGame.getInventory().getItemCount('fishing-rod') > 0) {
              this.showQuestHintPopup('You already have a fishing rod.', '#9ad1ff');
              this.showGoblinShopRoot(shopkeeperName);
              return;
            }
            if (this.score < 42) {
              this.showQuestHintPopup('A goblin fishing rod costs 42 score.', '#ff6b6b');
              this.showGoblinShopRoot(shopkeeperName);
              return;
            }
            const result = await this.gameConnection.send({
              type: 'specialShopAction',
              action: 'goblin-rod',
              playerId: this.snakeGame.getLocalPlayerId(),
            });
            this.showQuestHintPopup(
              result.message ?? result.reason ?? 'Unavailable.',
              result.ok ? '#5dd6a2' : '#ff6b6b',
            );
            this.showGoblinShopRoot(shopkeeperName);
            return;
          }
        }
        const result = await this.purchaseGoblinWard(offerId);
        this.showQuestHintPopup(result.message ?? 'Unavailable.', result.color);
        this.showGoblinShopRoot(shopkeeperName);
      },
    );
  }

  private async purchaseGoblinWard(offerId: string): Promise<CommandResult> {
    return this.gameConnection.send({
      type: 'specialShopAction',
      action: 'ward',
      offerId,
      playerId: this.snakeGame.getLocalPlayerId(),
    });
  }

  private async purchaseGoblinStyle(): Promise<CommandResult> {
    const result = await this.gameConnection.send({
      type: 'specialShopAction',
      action: 'goblin-style',
      playerId: this.snakeGame.getLocalPlayerId(),
    });
    if (result.ok) {
      this.snakeCosmetics.unlockedThemes = [
        ...new Set([...this.snakeCosmetics.unlockedThemes, GOBLIN_SNAKE_STYLE.id]),
      ];
      this.snakeCosmetics.activeTheme = GOBLIN_SNAKE_STYLE.id;
      this.isDirty = true;
    }
    return result;
  }

  private async showVillageShopRoot(shopkeeperName: string, skipBark = false): Promise<void> {
    if (!this.archipelagoModeActive) {
      const profile = this.getNearbyRelationshipProfile();
      if (!profile?.actorId) return;
      this.paused = true;
      const begun = await this.beginActorInteraction(profile.actorId, !skipBark);
      if (!begun.ok) return;
      if (!skipBark && begun.actorOutcome?.bark) {
        const bark = begun.actorOutcome.bark;
        this.showQuestDialogue(
          shopkeeperName,
          [`"${bark.text}"`],
          {
            onClose: () => {
              this.closeQuestPopup();
              void this.showVillageShopRoot(shopkeeperName, true);
            },
          },
          { closeLabel: 'Shop', nextLabel: 'Listen' },
          this.speakerForRelationshipProfile(profile, bark.portraitId),
        );
      } else {
        const response = await this.actorIntent('shop');
        if (response.actorOutcome?.shop) this.showActorShopRoot(response.actorOutcome.shop);
      }
      return;
    }
    this.paused = true;
    this.skillTree.hideOverlay();
    const bark = this.snakeGame.getNpcBark('shopkeeper');
    if (!skipBark) {
      this.showQuestDialogue(
        shopkeeperName,
        [`"${bark.text}"`],
        {
          onClose: () => {
            this.closeQuestPopup();
            this.showVillageShopRoot(shopkeeperName, true);
          },
        },
        { closeLabel: 'Shop', nextLabel: 'Listen' },
        { portraitId: bark.portraitId },
      );
      return;
    }
    const title = shopkeeperName;
    const shop = this.getCurrentVillageShop();
    const options: NormalizedChoiceOption[] = [];
    if ((shop?.equipment.length ?? 0) > 0) {
      options.push({
        id: 'equipment',
        title: 'Equipment',
        description: 'Weapons, flippers, and weather gear.',
      });
    }
    if ((shop?.supplies.length ?? 0) > 0) {
      options.push({
        id: 'supplies',
        title: 'Supplies',
        description: 'Potions, charms, and little bottles of not dying.',
      });
    }
    if ((shop?.styles.length ?? 0) > 0) {
      options.push({
        id: 'styles',
        title: 'Styles',
        description: 'Local palettes for your snake.',
      });
    }
    if ((shop?.hats.length ?? 0) > 0) {
      options.push({
        id: 'hats',
        title: 'Hats',
        description: 'Village headwear with no tactical justification.',
      });
    }
    if ((shop?.cowbells.length ?? 0) > 0) {
      options.push({
        id: 'cowbells',
        title: 'Cowbells',
        description: 'For snakes who like their footsteps to clatter.',
      });
    }
    if ((shop?.emoticons.length ?? 0) > 0) {
      options.push({
        id: 'emoticons',
        title: 'Emoticons',
        description: 'Thought bubbles for your snake. Press Tab to use them.',
      });
    }
    const room = this.snakeGame.getCurrentRoom();
    const isBlackMarket = Boolean(
      room.town && getTownDistrictForRoom(room.town, room.id) === 'guildHideout',
    );
    const cardOffers = isBlackMarket || room.town ? [] : this.getCurrentMarketCardOffers();
    if (cardOffers.length > 0) {
      options.push({
        id: 'cards',
        title: 'Cards',
        description: 'Buy tiny competition cards for your personal deck.',
      });
    }
    if (room.village) {
      const trimKey = this.villageTrimServiceKey();
      const remaining = Number(this.getFlag<number>(`village.trim.remaining.${trimKey}`) ?? 2);
      if (remaining > 0) {
        options.push({
          id: 'trim-length',
          title: 'Trim Length',
          description: `Shorten safely without payment. Uses left: ${remaining}.`,
        });
      }
    }
    if (this.currentShopActorIdForRole('butcher')) {
      options.push({
        id: 'sell-length',
        title: 'Sell Snake Segments',
        description: 'Sell safe tail length to the butcher for score.',
      });
    }
    options.push({ id: 'leave', title: 'Leave', description: 'Step away from the counter.' });
    this.villageShopPopup.show(title, options, (id) => {
      if (id === 'leave') {
        this.closeVillageShop();
        return;
      }
      if (id === 'sell-length') {
        const result = this.snakeGame.sellSnakeLengthToButcher(
          this.currentShopActorIdForRole('butcher'),
        );
        this.showQuestHintPopup(result.message ?? 'Unavailable.', result.color);
        this.showVillageShopRoot(shopkeeperName, true);
        return;
      }
      if (id === 'stash-apples') {
        const result = this.snakeGame.stashRaccoonApples(undefined);
        this.showQuestHintPopup(result.message ?? 'Unavailable.', result.color);
        this.applyRaccoonActionStepInterval();
        this.showVillageShopRoot(shopkeeperName, true);
        return;
      }
      if (id === 'trim-length') {
        const result = this.snakeGame.trimSnakeLengthAtVillageShop(this.villageTrimServiceKey());
        this.showQuestHintPopup(result.message ?? 'Unavailable.', result.color);
        this.showVillageShopRoot(shopkeeperName, true);
        return;
      }
      if (
        id === 'equipment' ||
        id === 'supplies' ||
        id === 'styles' ||
        id === 'hats' ||
        id === 'cowbells' ||
        id === 'emoticons' ||
        id === 'cards'
      ) {
        this.showVillageShopCategory(shopkeeperName, id, 0);
      }
    });
  }

  private showManeuverTrainerShop(trainerName: string, feedback = ''): void {
    const offer = this.snakeGame.getManeuverOfferForCurrentTown();
    if (!offer) {
      this.closeVillageShop();
      return;
    }
    const definition = getManeuverDefinition(offer.id);
    const state = this.snakeGame.getManeuverState();
    const learned = state.learnedIds.includes(offer.id);
    const equipped = state.equippedId === offer.id;
    const control = getPrimaryBindingLabelForDisplay(
      'maneuver.activate',
      this.inputModeManager.getMode(),
    );
    const baseDescription = `${definition.description} ${control} activates it. Cooldown: ${cooldown(this)} steps.`;
    const options: NormalizedChoiceOption[] = [];
    if (learned) {
      options.push({
        id: 'equip',
        title: equipped ? `${definition.name} - equipped` : `Equip ${definition.name}`,
        description: baseDescription,
      });
    } else if (state.equippedId) {
      options.push(
        {
          id: 'buy-equip',
          title: `Buy + Equip ${definition.name} - ${definition.priceScore} score`,
          description: baseDescription,
        },
        {
          id: 'buy-learn',
          title: `Buy + Learn Only - ${definition.priceScore} score`,
          description: 'Add it permanently, but keep your current maneuver equipped.',
        },
      );
    } else {
      options.push({
        id: 'buy-equip',
        title: `${definition.name} - ${definition.priceScore} score`,
        description: `${baseDescription} First maneuver auto-equips.`,
      });
    }
    options.push({
      id: 'lesson',
      title: 'Free walkthrough',
      description: 'Ask the trainer when to use ' + definition.name + '.',
    });
    options.push({ id: 'leave', title: 'Leave', description: 'Step away from the training mat.' });
    this.villageShopPopup.show(
      feedback || `${trainerName}'s Maneuver Training`,
      options,
      async (id) => {
        if (id === 'leave') {
          this.closeVillageShop();
          return;
        }
        if (id === 'lesson') {
          const examples = {
            dash: [
              'See that apple seven tiles ahead? Line up a clear lane.',
              'Press ' +
                control +
                ' once. You burst straight ahead. A wall in the lane blocks the dash.',
            ],
            ghost: [
              'Boxed in? Activate just before you need protection.',
              'Watch the Ghost counter. Get back onto a safe tile before your eight steps run out.',
            ],
            rewind: [
              'Imagine taking a hit right after turning into an alley.',
              'Press ' +
                control +
                ' to restore your position, heading and hearts from ten tiles ago. You need that much history first.',
            ],
            sidewinder: [
              'Face north. Picture an opening three tiles to your right.',
              'Hold ' +
                control +
                ' and steer right. You shift three tiles east and keep facing north.',
            ],
          };
          this.showQuestDialogue(
            trainerName,
            examples[offer.id],
            {
              onClose: () => {
                this.closeQuestPopup();
                this.showManeuverTrainerShop(trainerName);
              },
            },
            { closeLabel: 'Back', nextLabel: 'Next' },
          );
          return;
        }
        const result = await this.gameConnection.send(
          id === 'equip'
            ? {
                type: 'maneuverAction',
                action: 'equip',
                id: offer.id,
                playerId: this.snakeGame.getLocalPlayerId(),
              }
            : {
                type: 'worldInteraction',
                action: id === 'buy-equip' ? 'trainer-equip' : 'trainer-learn',
                playerId: this.snakeGame.getLocalPlayerId(),
              },
        );
        if (result.ok && id !== 'equip') {
          const nextState = this.snakeGame.getManeuverState();
          this.recordAchievementEvent({
            type: 'maneuver:learned',
            maneuverId: offer.id,
            learnedCount: nextState.learnedIds.length,
            totalCount: MANEUVER_IDS.length,
          });
          if (nextState.learnedIds.length >= MANEUVER_IDS.length) {
            this.recordAchievementEvent({
              type: 'maneuver:allLearned',
              learnedCount: nextState.learnedIds.length,
              totalCount: MANEUVER_IDS.length,
            });
          }
        }
        if (result.ok) this.showQuestHintPopup(result.message ?? 'Trained.', result.color);
        this.skillTree.getOverlay().refresh();
        this.showManeuverTrainerShop(
          trainerName,
          result.ok ? '' : (result.message ?? 'Unavailable.'),
        );
      },
    );
  }

  private villageTrimServiceKey(): string {
    const room = this.snakeGame.getCurrentRoom();
    return room.village ? room.id : (room.town?.id ?? room.id);
  }

  private currentShopActorIdForRole(role: string): string | undefined {
    const room = this.snakeGame.getCurrentRoom();
    return room.town?.residents.find((resident) => resident.role === role)?.actorId;
  }

  private showVillageShopCategory(
    shopkeeperName: string,
    category: 'equipment' | 'supplies' | 'styles' | 'hats' | 'cowbells' | 'emoticons' | 'cards',
    page = 0,
  ): void {
    this.paused = true;
    const shop = this.getCurrentVillageShop();
    if (!shop) {
      this.closeVillageShop();
      return;
    }
    const options: NormalizedChoiceOption[] = [];
    if (category === 'equipment') {
      for (const offer of shop.equipment) {
        const item = getItem(offer.itemId) as Item | undefined;
        const owned = this.snakeGame.getInventory().getItemCount(offer.itemId) > 0;
        options.push({
          id: `equipment:${offer.itemId}`,
          title: `${item?.name ?? offer.itemId} - ${owned ? 'owned' : `${this.getFellowshipShopPrice(offer.price)} score`}`,
          description: offer.note,
        });
      }
    } else if (category === 'supplies') {
      const room = this.snakeGame.getCurrentRoom();
      const isBlackMarket = Boolean(
        room.town && getTownDistrictForRoom(room.town, room.id) === 'guildHideout',
      );
      const blackMarketStock = isBlackMarket ? this.getCurrentBlackMarketSupplyStock() : null;
      const stock = isBlackMarket ? null : this.getCurrentVillageMarketStock();
      for (const offer of shop.supplies) {
        const item = getItem(offer.itemId);
        const owned = this.snakeGame.getInventory().getItemCount(offer.itemId);
        const stocked = stock
          ? (stock.supplyCounts[offer.itemId] ?? 0)
          : blackMarketStock
            ? (blackMarketStock.supplyCounts[offer.itemId] ?? 0)
            : 1;
        options.push({
          id: `supply:${offer.itemId}`,
          title: `${item?.name ?? offer.itemId} - ${this.getFellowshipShopPrice(offer.price)} score, stock x${stocked}${owned > 0 ? `, owned x${owned}` : ''}`,
          description: offer.note,
        });
      }
    } else if (category === 'styles') {
      for (const style of shop.styles) {
        const owned = this.snakeCosmetics.unlockedThemes.includes(style.id);
        options.push({
          id: `style:${style.id}`,
          title: `${style.label} - ${owned ? 'owned' : `${style.price} score`}`,
          description: owned ? 'Equip this village style.' : 'Buy and equip this village style.',
        });
      }
    } else if (category === 'hats') {
      for (const hat of shop.hats) {
        const owned = this.snakeCosmetics.unlockedHats.includes(hat.id);
        const equipped = this.snakeCosmetics.activeHat === hat.id;
        options.push({
          id: `hat:${hat.id}`,
          title: `${hat.label} - ${owned ? (equipped ? 'equipped' : 'owned') : `${hat.price} score`}`,
          description: owned ? 'Toggle this hat.' : 'Buy and equip this hat.',
        });
      }
    } else if (category === 'cowbells') {
      for (const cowbell of shop.cowbells) {
        const owned = this.snakeCosmetics.cowbellUnlocked;
        const equipped = this.snakeCosmetics.cowbellEquipped;
        options.push({
          id: `cowbell:${cowbell.id}`,
          title: `${cowbell.label} - ${owned ? (equipped ? 'equipped' : 'owned') : `${cowbell.price} score`}`,
          description: owned
            ? equipped
              ? 'Toggle cowbell off.'
              : 'Toggle cowbell on.'
            : cowbell.description,
        });
      }
    } else if (category === 'emoticons') {
      const emoticonState = this.snakeGame.getEmoticonState();
      for (const emoticon of shop.emoticons) {
        const owned = emoticonState.owned.includes(emoticon.id);
        const active = emoticonState.active === emoticon.id;
        const statusText = owned ? (active ? 'active' : 'owned') : `${emoticon.price} score`;
        const descriptionText = owned
          ? active
            ? 'This emoticon is currently active. Tap to deactivate.'
            : 'Tap to activate this emoticon.'
          : emoticon.description;
        options.push({
          id: `emoticon:${emoticon.id}`,
          title: `${emoticon.symbol} ${emoticon.label} - ${statusText}`,
          description: descriptionText,
        });
      }
    } else {
      const collection = this.getCardCollection();
      const cardOffers = this.getCurrentMarketCardOffers();
      const pageSize = 5;
      const pageCount = Math.max(1, Math.ceil(cardOffers.length / pageSize));
      const safePage = Math.max(0, Math.min(page, pageCount - 1));
      const pageOffers = cardOffers.slice(safePage * pageSize, safePage * pageSize + pageSize);
      for (const cardId of pageOffers) {
        const card = getCardDefinition(cardId);
        const owned = Number(collection[card.id] ?? 0);
        options.push({
          id: `card:${card.id}`,
          title: `${card.name} - ${card.price} score${owned > 0 ? `, owned x${owned}` : ''}`,
          description: `${card.suit} / ${card.chips} chips / ${card.rarity}. ${card.description}`,
        });
      }
      if (safePage > 0) {
        options.push({
          id: `cards-page:${safePage - 1}`,
          title: 'Previous Cards',
          description: 'Browse the previous shelf.',
        });
      }
      if (safePage < pageCount - 1) {
        options.push({
          id: `cards-page:${safePage + 1}`,
          title: 'More Cards',
          description: 'Browse the next shelf.',
        });
      }
    }
    options.push({ id: 'back', title: 'Back', description: 'Return to the shop counter.' });
    this.villageShopPopup.show(shopkeeperName, options, (id) => {
      if (id === 'back') {
        this.showVillageShopRoot(shopkeeperName, true);
        return;
      }
      if (id.startsWith('cards-page:')) {
        const [, nextPage] = id.split(':');
        this.showVillageShopCategory(shopkeeperName, category, Number(nextPage));
        return;
      }
      const [kind, value] = id.split(':');
      const result =
        kind === 'equipment'
          ? this.purchaseVillageEquipment(value)
          : kind === 'supply'
            ? this.purchaseVillageSupply(value)
            : kind === 'style'
              ? this.purchaseVillageStyle(value as VillageShopStyleId)
              : kind === 'hat'
                ? this.purchaseOrToggleVillageHat(value as VillageShopHatId)
                : kind === 'cowbell'
                  ? this.toggleCowbell()
                  : kind === 'emoticon'
                    ? this.handleEmoticonPurchase(value)
                    : kind === 'card'
                      ? this.purchaseVillageCard(value as CardId)
                      : null;
      if (result) {
        if (result.ok) this.maybeCompleteGeneralShopBuyout();
        this.showQuestHintPopup(result.message ?? 'Unavailable.', result.color);
        this.showVillageShopCategory(shopkeeperName, category, page);
      }
    });
  }

  private showActorShopRoot(shop: ActorShopView, guildTownId?: string): void {
    this.paused = true;
    const options: NormalizedChoiceOption[] = shop.categories.map((category) => ({
      id: `actor-category:${category}`,
      title:
        actorShopCategoryTitle(category) +
        ' (' +
        shop.offers.filter((o) => o.category === category).length +
        ')',
      description: actorShopCategoryDescription(category),
    }));
    const saleOffers = this.snakeGame.getMerchantSellOffers(shop.actorId);
    options.push({
      id: 'sell-inventory',
      title: `Sell inventory (${saleOffers.length} items)`,
      description: 'All merchants buy goods; specialists pay more for their specialties.',
      disabled: saleOffers.length === 0,
    });
    if (hasSnakeSceneButcherSegmentSale(shop.role)) {
      options.push({
        id: 'sell-length',
        title: 'Sell Snake Segments',
        description: 'Sell safe tail length to the butcher for score.',
      });
    }
    options.push({ id: 'leave', title: 'Leave', description: 'Step away from the counter.' });
    this.villageShopPopup.show(shop.title, options, async (id) => {
      if (id === 'leave') {
        this.closeVillageShop();
        return;
      }
      if (id === 'sell-inventory') {
        this.showActorShopSelling(shop.actorId, 0, guildTownId);
        return;
      }
      if (id === 'sell-length') {
        const result = await this.gameConnection.send({
          type: 'specialShopAction',
          action: 'butcher',
          actorId: shop.actorId,
          playerId: this.snakeGame.getLocalPlayerId(),
        });
        this.showQuestHintPopup(result.message ?? 'Unavailable.', result.color);
        const updatedShop = this.snakeGame.getActorShopView(shop.actorId);
        if (updatedShop?.open) {
          this.showActorShopRoot(updatedShop, guildTownId);
        } else {
          this.closeVillageShop();
        }
        return;
      }
      if (id.startsWith('actor-category:')) {
        const [, category] = id.split(':');
        this.showActorShopCategory(
          shop.actorId,
          category as ActorShopOfferCategory,
          0,
          guildTownId,
        );
      }
    });
  }

  private showActorShopSelling(actorId: string, page = 0, guildTownId?: string): void {
    const shop = this.snakeGame.getActorShopView(actorId);
    if (!shop?.open) {
      this.closeVillageShop();
      return;
    }
    const offers = this.snakeGame.getMerchantSellOffers(actorId);
    const pageSize = 5;
    const pages = Math.max(1, Math.ceil(offers.length / pageSize));
    const index = Math.max(0, Math.min(page, pages - 1));
    const options: NormalizedChoiceOption[] = offers
      .slice(index * pageSize, (index + 1) * pageSize)
      .map((offer) => ({
        id: `sell:${offer.itemId}`,
        title: `${offer.label} ×${offer.count} — ${offer.price} score each`,
        description: offer.specialty
          ? 'Specialty merchant bonus included.'
          : 'General resale price.',
      }));
    if (index > 0)
      options.push({
        id: `page:${index - 1}`,
        title: 'Previous',
        description: 'Earlier goods.',
      });
    if (index < pages - 1)
      options.push({
        id: `page:${index + 1}`,
        title: 'More',
        description: 'More goods.',
      });
    options.push({ id: 'back', title: 'Back', description: 'Return to merchant.' });
    this.villageShopPopup.show(`${shop.title} — Sell`, options, (id) => {
      if (id === 'back') {
        this.showActorShopRoot(shop, guildTownId);
        return;
      }
      if (id.startsWith('page:')) {
        this.showActorShopSelling(actorId, Number(id.slice(5)), guildTownId);
        return;
      }
      const offer = offers.find((entry) => id === `sell:${entry.itemId}`);
      if (!offer) return;
      const quantities = [...new Set([1, 5, offer.count])].filter((n) => n <= offer.count);
      this.villageShopPopup.show(
        `Sell ${offer.label}`,
        [
          ...quantities.map((count) => ({
            id: String(count),
            title: `Sell ${count} — +${count * offer.price} score`,
            description: `Receive ${offer.price} per item.`,
          })),
          { id: 'back', title: 'Back', description: 'Keep goods.' },
        ],
        (choice) => {
          if (choice === 'back') {
            this.showActorShopSelling(actorId, index, guildTownId);
            return;
          }
          const count = Number(choice);
          if (!Number.isSafeInteger(count) || !quantities.includes(count)) return;
          void this.farmingMenu?.sellToMerchant(actorId, offer.itemId, count).then((result) => {
            this.showQuestHintPopup(
              result.message ?? result.reason ?? 'Sale complete.',
              result.ok ? '#5dd6a2' : '#ff6b6b',
            );
            this.showActorShopSelling(actorId, index, guildTownId);
          });
        },
      );
    });
  }

  private showActorShopCategory(
    actorId: string,
    category: ActorShopOfferCategory,
    page = 0,
    guildTownId?: string,
  ): void {
    this.paused = true;
    const shop = this.snakeGame.getActorShopView(actorId);
    if (!shop?.open) {
      this.closeVillageShop();
      return;
    }
    const offers = shop.offers.filter((offer) => offer.category === category);
    const pageSize = 5;
    const pageCount = Math.max(1, Math.ceil(offers.length / pageSize));
    const safePage = Math.max(0, Math.min(page, pageCount - 1));
    const pageOffers = offers.slice(safePage * pageSize, safePage * pageSize + pageSize);
    const ownedCosmetics = new Set([
      ...this.snakeCosmetics.unlockedThemes.map((id) => 'styles:' + id),
      ...this.snakeCosmetics.unlockedHats.map((id) => 'hats:' + id),
      ...this.snakeGame.getEmoticonState().owned.map((id) => 'emoticons:' + id),
      ...(this.snakeCosmetics.cowbellUnlocked ? ['cowbells:cowbell'] : []),
    ]);
    const options: NormalizedChoiceOption[] = pageOffers.map((offer) => ({
      id: `actor-offer:${offer.id}`,
      title: ownedCosmetics.has(offer.id)
        ? offer.label + ' - owned'
        : `${offer.label} - ${offer.price} score${offer.itemId ? actorOfferOwnedText(this.snakeGame.getInventory().getItemCount(offer.itemId)) : ''}`,
      description:
        offer.quantity === undefined ? offer.note : `${offer.quantity} in stock · ${offer.note}`,
    }));
    if (safePage > 0) {
      options.push({
        id: `actor-page:${safePage - 1}`,
        title: 'Previous',
        description: 'Browse the previous shelf.',
      });
    }
    if (safePage < pageCount - 1) {
      options.push({
        id: `actor-page:${safePage + 1}`,
        title: 'More',
        description: 'Browse the next shelf.',
      });
    }
    options.push({ id: 'back', title: 'Back', description: 'Return to the shop counter.' });
    this.villageShopPopup.show(shop.title, options, async (id) => {
      if (id === 'back') {
        this.showActorShopRoot(shop, guildTownId);
        return;
      }
      if (id.startsWith('actor-page:')) {
        const [, nextPage] = id.split(':');
        this.showActorShopCategory(actorId, category, Number(nextPage), guildTownId);
        return;
      }
      if (!id.startsWith('actor-offer:')) {
        return;
      }
      const offerId = id.slice('actor-offer:'.length);
      const chosenOffer = offers.find((entry) => entry.id === offerId);
      if (chosenOffer && ['styles', 'hats', 'emoticons', 'cowbells'].includes(category)) {
        const fresh = this.snakeGame.getActorShopView(actorId);
        if (
          !fresh?.open ||
          !fresh.offers.some((o) => o.id === offerId && o.category === category)
        ) {
          this.closeVillageShop();
          return;
        }
        const catalog = getVillageShopDefinition(this.snakeGame.getCurrentRoom().biomeId);
        const value = offerId.slice(category.length + 1);
        const purchase =
          category === 'styles'
            ? this.purchaseVillageStyle(value as VillageShopStyleId, catalog)
            : category === 'hats'
              ? this.purchaseOrToggleVillageHat(value as VillageShopHatId, catalog)
              : category === 'cowbells'
                ? this.toggleCowbell()
                : this.handleEmoticonPurchase(value, catalog);
        this.showQuestHintPopup(purchase.message, purchase.color);
        this.showActorShopCategory(actorId, category, safePage, guildTownId);
        return;
      }
      if (
        chosenOffer?.itemId?.startsWith('seed-') &&
        !guildTownId &&
        (chosenOffer.quantity ?? 1) > 1
      ) {
        this.showActorShopSeedQuantity(actorId, category, chosenOffer, safePage, guildTownId);
        return;
      }
      const result = await this.gameConnection.send(
        guildTownId
          ? {
              type: 'guildAction',
              action: 'purchase',
              townId: guildTownId,
              offerId,
              playerId: this.snakeGame.getLocalPlayerId(),
            }
          : { type: 'purchase', actorId, offerId, playerId: this.snakeGame.getLocalPlayerId() },
      );
      this.isDirty = true;
      this.showQuestHintPopup(
        result.message ?? result.reason ?? 'Purchased.',
        result.ok ? '#5dd6a2' : '#ff6b6b',
      );
      this.skillTree.getOverlay().refresh();
      this.showActorShopCategory(actorId, category, safePage, guildTownId);
    });
  }

  private showActorShopSeedQuantity(
    actorId: string,
    category: ActorShopOfferCategory,
    offer: { id: string; label: string; price: number; quantity?: number },
    page: number,
    guildTownId?: string,
  ): void {
    const stock = offer.quantity ?? 1;
    const affordable =
      offer.price > 0 ? Math.floor(this.snakeGame.getScore() / offer.price) : stock;
    const quantities = [...new Set([1, 5, 10, stock])].filter(
      (n) => n <= stock && n <= affordable && n > 0,
    );
    this.villageShopPopup.show(
      `Buy ${offer.label}`,
      [
        ...quantities.map((count) => ({
          id: String(count),
          title: `Buy ${count} — ${offer.price * count} score`,
          description: `${stock} available today.`,
        })),
        { id: 'back', title: 'Back', description: 'Return to shop shelves.' },
      ],
      (id) => {
        if (id === 'back') {
          this.showActorShopCategory(actorId, category, page, guildTownId);
          return;
        }
        const count = Number(id);
        if (!quantities.includes(count)) return;
        void Promise.resolve(
          this.gameConnection.send({
            type: 'purchase',
            actorId,
            offerId: offer.id,
            count,
            playerId: this.snakeGame.getLocalPlayerId(),
          }),
        ).then((result) => {
          this.showQuestHintPopup(
            result.message ?? result.reason ?? 'Purchase complete.',
            result.ok ? '#5dd6a2' : '#ff6b6b',
          );
          this.showActorShopCategory(actorId, category, page, guildTownId);
        });
      },
    );
  }

  private maybeCompleteGeneralShopBuyout(actorRole?: string): void {
    if (actorRole && actorRole !== 'shopkeeper') return;
    const room = this.snakeGame.getCurrentRoom();
    if (!room.village && !room.town) return;
    if (room.town && getTownDistrictForRoom(room.town, room.id) === 'guildHideout') return;

    const stock = this.getCurrentVillageMarketStock();
    const inventory = this.snakeGame.getInventory();
    const ownsOrChecked = (itemId: string): boolean =>
      inventory.getItemCount(itemId) > 0 ||
      this.isArchipelagoCheckCompleteByKey(AP_ITEM_LOCATION_KEY_BY_ITEM_ID[itemId]);
    const equipmentCleared = stock.equipmentIds.every((offerId) => {
      const offer = VILLAGE_SHOP_EQUIPMENT.find((entry) => entry.id === offerId);
      return Boolean(offer && ownsOrChecked(offer.itemId));
    });
    const suppliesCleared = Object.entries(stock.supplyCounts).every(
      ([itemId, count]) =>
        count <= 0 || this.isArchipelagoCheckCompleteByKey(AP_ITEM_LOCATION_KEY_BY_ITEM_ID[itemId]),
    );
    const cardsCleared = stock.cardIds.every((cardId) =>
      this.isArchipelagoCheckCompleteByKey(AP_CARD_LOCATION_KEY_BY_CARD_ID[cardId]),
    );
    const stylesCleared = stock.styleIds.every((id) =>
      this.snakeCosmetics.unlockedThemes.includes(id),
    );
    const hatsCleared = stock.hatIds.every((id) => this.snakeCosmetics.unlockedHats.includes(id));
    const cowbellsCleared =
      getVillageShopDefinition(room.biomeId).cowbells.length === 0 ||
      this.snakeCosmetics.cowbellUnlocked;
    if (
      equipmentCleared &&
      suppliesCleared &&
      cardsCleared &&
      stylesCleared &&
      hatsCleared &&
      cowbellsCleared
    ) {
      this.recordAchievementEvent({
        type: 'shop:generalBoughtOut',
        shopId: room.town?.id ?? room.id,
      });
    }
  }

  private showCardTableRoot(
    shopkeeperName: string,
    fromVillageShop = Boolean(this.snakeGame.getCurrentRoom().village),
    highStakes = false,
    actorRole?: string,
  ): void {
    this.paused = true;
    const collection = this.getCardCollection();
    const ownedCount = countCards(collection);
    const options: NormalizedChoiceOption[] = CARD_TABLES.map((table) => ({
      id: `table:${table.id}`,
      title: highStakes ? `${table.name} - Sharp Table` : table.name,
      description: `Best of 3. Target ${table.minScore}-${table.maxScore}. ${this.describeHouseMode(table)} ${table.id === 'porch-table' ? 'Fixed wagers: 10, 25, or 50.' : 'No wager limit.'} Payout ${table.payoutMultiplier}x. ${table.riskLabel ?? 'Risky'}. ${ownedCount} cards owned.`,
    }));
    options.push({
      id: 'back',
      title: fromVillageShop ? 'Back' : 'Leave',
      description: fromVillageShop
        ? 'Return to the shop counter.'
        : 'Step away from the card table.',
    });
    this.villageShopPopup.show(`${shopkeeperName}'s Card Table`, options, (id) => {
      if (id === 'back') {
        if (fromVillageShop) {
          this.showVillageShopRoot(shopkeeperName, true);
        } else {
          this.closeVillageShop();
        }
        return;
      }
      const [, tableId] = id.split(':');
      this.showCardBetMenu(shopkeeperName, tableId, fromVillageShop, highStakes, actorRole);
    });
  }

  private showCardBetMenu(
    shopkeeperName: string,
    tableId: string,
    fromVillageShop = Boolean(this.snakeGame.getCurrentRoom().village),
    highStakes = false,
    actorRole?: string,
  ): void {
    const table = getCardTable(tableId);
    const wagers = this.getCardBetOptions(tableId);
    if (wagers.length === 0) {
      this.showQuestHintPopup('You need at least 10 score to sit at this table.', '#ff6b6b');
      this.showCardTableRoot(shopkeeperName, fromVillageShop, highStakes, actorRole);
      return;
    }
    const options: NormalizedChoiceOption[] = wagers.map((wager, index) => ({
      id: `bet:${index}:${wager.amount}`,
      title: wager.label,
      description: `Risk ${wager.amount} score. Win the match to receive ${getCardTablePayout(wager.amount, table)} score back.`,
    }));
    options.push({ id: 'back', title: 'Back', description: 'Choose a different card table.' });
    this.villageShopPopup.show(`${table.name} Wager`, options, (id) => {
      if (id === 'back') {
        this.showCardTableRoot(shopkeeperName, fromVillageShop, highStakes, actorRole);
        return;
      }
      const idParts = id.split(':');
      const amount = idParts[idParts.length - 1];
      this.startCardCompetition(
        shopkeeperName,
        tableId,
        Number(amount),
        fromVillageShop,
        highStakes,
      );
    });
  }

  private describeHouseMode(table: (typeof CARD_TABLES)[number]): string {
    if (table.houseMode.kind === 'fixed') {
      return table.houseMode.persistent
        ? `House: ${table.houseMode.cardsPerRound} card each round; cards stay active.`
        : `House: ${table.houseMode.cardsPerRound} card each round.`;
    }
    return `House: ${table.houseMode.minCardsPerRound}-${table.houseMode.maxCardsPerRound} cards each round.`;
  }

  private getCardBetOptions(tableId: string): Array<{ label: string; amount: number }> {
    return getCardWagerOptions(this.score, getCardTable(tableId));
  }

  private startCardCompetition(
    shopkeeperName: string,
    tableId: string,
    wagerScore: number,
    fromVillageShop = Boolean(this.snakeGame.getCurrentRoom().village),
    highStakes = false,
  ): void {
    getCardTable(tableId);
    if (
      wagerScore <= 0 ||
      this.score < wagerScore ||
      !this.getCardBetOptions(tableId).some((option) => option.amount === wagerScore)
    ) {
      this.showQuestHintPopup('That wager is not available.', '#ff6b6b');
      this.showCardBetMenu(shopkeeperName, tableId, fromVillageShop, highStakes);
      return;
    }
    this.addScoreDirect(-wagerScore);
    this.juice.startCardMusic();
    this.juice.cardWager(wagerScore);
    const state = createCompetitionState(
      tableId,
      this.getCardCollection(),
      () => this.random(),
      wagerScore,
    );
    this.showNextCardRound(shopkeeperName, state);
  }

  private showNextCardRound(shopkeeperName: string, state: CardCompetitionState): void {
    const table = getCardTable(state.tableId);
    beginCardRound(state, table, () => this.random());
    const hand = drawCompetitionHand(
      state,
      () => this.random(),
      getHandSizeForRound(getActiveHouseCardIds(state)),
    );
    this.showHouseCardDealAnimation(shopkeeperName, state, hand);
  }

  private showHouseCardDealAnimation(
    shopkeeperName: string,
    state: CardCompetitionState,
    hand: CardId[],
  ): void {
    const table = getCardTable(state.tableId);
    const houseCardIds = getActiveHouseCardIds(state);
    const activeWindow = getActiveScoreWindow(table, houseCardIds);
    this.hideCardGamePopup();
    this.villageShopPopup.hide();
    this.setChoicePopupVisible(true);

    const width = Math.min(this.scale.width - 44, 720);
    const height = Math.min(this.scale.height - 44, 500);
    const x = (this.scale.width - width) / 2;
    const y = (this.scale.height - height) / 2;
    const visualStyle = this.getCardTableVisualStyle(state.tableId);
    const root = this.add.container(x, y).setDepth(60).setScrollFactor(0);
    const dimmer = this.add
      .rectangle(-x, -y, this.scale.width, this.scale.height, 0x030207, 0.72)
      .setOrigin(0, 0);
    const surface = this.createCardTableSurface(width, height, visualStyle);
    const title = this.add
      .text(width / 2, 12, `${table.name} R${state.round} (${state.wins}-${state.losses})`, {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#fff3a8',
      })
      .setOrigin(0.5, 0);
    const target = this.add
      .text(
        width / 2,
        48,
        `Target ${activeWindow.minScore}-${activeWindow.maxScore}   Deck ${state.deck.length}   Spent ${state.spentCards.length}`,
        {
          fontFamily: 'monospace',
          fontSize: '14px',
          color: '#9ad1ff',
        },
      )
      .setOrigin(0.5, 0);
    root.add([dimmer, surface, title, target]);
    this.addCardTableProps(root, width, height, visualStyle);

    const houseStartX = 84;
    const houseDeckShadow = this.add
      .rectangle(houseStartX + 3, 105, 38, 52, 0x02040a, 0.38)
      .setOrigin(0, 0);
    const houseDeck = this.add
      .rectangle(houseStartX, 101, 38, 52, visualStyle.deckBack, 0.98)
      .setStrokeStyle(2, visualStyle.brass)
      .setOrigin(0, 0);
    const houseDeckInner = this.add
      .rectangle(houseStartX + 5, 107, 28, 40, 0x101018, 0.32)
      .setStrokeStyle(1, visualStyle.accent)
      .setOrigin(0, 0);
    const houseDeckIcon = this.add.graphics();
    this.drawHouseDeckIcon(houseDeckIcon, state.tableId, houseStartX + 19, 127, 11);
    root.add([houseDeckShadow, houseDeck, houseDeckInner, houseDeckIcon]);

    this.cardGameContainer = root;
    const newlyPlayed =
      state.houseCardsThisRound.length > 0 ? state.houseCardsThisRound : houseCardIds;
    let longestDelay = 260;
    newlyPlayed.forEach((houseCardId, index) => {
      const card = this.createHouseCardSprite(houseCardId, true, table, activeWindow);
      const targetX = houseStartX + 52 + houseCardIds.indexOf(houseCardId) * 58;
      const targetY = 98;
      card
        .setPosition(houseStartX + 2, 98)
        .setAlpha(0)
        .setScale(0.52);
      root.add(card);
      const delay = 140 + index * 220;
      longestDelay = Math.max(longestDelay, delay + 360);
      this.time.delayedCall(delay, () => {
        this.juice.cardRuleTrigger(x + targetX + 38, y + targetY + 52, houseCardId, index);
        this.tweens.add({
          targets: card,
          x: targetX,
          y: targetY,
          alpha: 1,
          scale: 0.72,
          duration: 260,
          ease: 'Back.easeOut',
        });
      });
    });

    this.time.delayedCall(longestDelay + 180, () => {
      this.showCardHand(shopkeeperName, state, hand, new Set<number>());
    });
  }

  private showCardHand(
    shopkeeperName: string,
    state: CardCompetitionState,
    hand: CardId[],
    selected: Set<number>,
  ): void {
    const table = getCardTable(state.tableId);
    const houseCardIds = getActiveHouseCardIds(state);
    const activeWindow = getActiveScoreWindow(table, houseCardIds);
    const selectedState = new Set(selected);
    this.cardControllerItems = [];
    this.cardControllerIndex = 0;
    this.cardKeyboardFocus = false;
    this.hideCardGamePopup();
    this.villageShopPopup.hide();
    this.setChoicePopupVisible(true);

    const width = Math.min(this.scale.width - 44, 720);
    const height = Math.min(this.scale.height - 44, 500);
    const x = (this.scale.width - width) / 2;
    const y = (this.scale.height - height) / 2;
    const visualStyle = this.getCardTableVisualStyle(state.tableId);
    const root = this.add.container(x, y).setDepth(60).setScrollFactor(0);
    const dimmer = this.add
      .rectangle(-x, -y, this.scale.width, this.scale.height, 0x030207, 0.72)
      .setOrigin(0, 0);
    const surface = this.createCardTableSurface(width, height, visualStyle);
    const title = this.add
      .text(width / 2, 12, `${table.name} R${state.round} (${state.wins}-${state.losses})`, {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#fff3a8',
      })
      .setOrigin(0.5, 0);
    const target = this.add
      .text(
        width / 2,
        48,
        `Target ${activeWindow.minScore}-${activeWindow.maxScore}   Deck ${state.deck.length}   Spent ${state.spentCards.length}`,
        {
          fontFamily: 'monospace',
          fontSize: '14px',
          color: '#9ad1ff',
        },
      )
      .setOrigin(0.5, 0);
    const tooltipWidth = Math.min(width - 180, 500);
    const tooltipPanel = this.add
      .rectangle(width / 2, height - 116, tooltipWidth, 66, 0x2b2117, 0.96)
      .setStrokeStyle(2, visualStyle.brass)
      .setOrigin(0.5, 0);
    const tooltipTrim = this.add
      .rectangle(width / 2, height - 110, tooltipWidth - 24, 2, visualStyle.accent, 0.5)
      .setOrigin(0.5, 0);
    this.cardTooltipText = this.add.text(
      width / 2 - (tooltipWidth - 34) / 2,
      height - 100,
      'Hover a card to read it.',
      {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#fff4cf',
        wordWrap: { width: tooltipWidth - 34 },
      },
    );
    root.add([dimmer, surface, title, target, tooltipPanel, tooltipTrim, this.cardTooltipText]);
    this.addCardTableProps(root, width, height, visualStyle);
    this.juice.cardHandDealt(x + width / 2, y + 250, hand.length);

    const houseStartX = 84;
    const houseDeckShadow = this.add
      .rectangle(houseStartX + 3, 105, 38, 52, 0x02040a, 0.38)
      .setOrigin(0, 0);
    const houseDeck = this.add
      .rectangle(houseStartX, 101, 38, 52, visualStyle.deckBack, 0.98)
      .setStrokeStyle(2, visualStyle.brass)
      .setOrigin(0, 0);
    const houseDeckInner = this.add
      .rectangle(houseStartX + 5, 107, 28, 40, 0x101018, 0.32)
      .setStrokeStyle(1, visualStyle.accent)
      .setOrigin(0, 0);
    const houseDeckIcon = this.add.graphics();
    this.drawHouseDeckIcon(houseDeckIcon, state.tableId, houseStartX + 19, 127, 11);
    root.add([houseDeckShadow, houseDeck, houseDeckInner, houseDeckIcon]);
    houseCardIds.forEach((houseCardId, index) => {
      const card = this.createHouseCardSprite(
        houseCardId,
        state.houseCardsThisRound.includes(houseCardId),
        table,
        activeWindow,
      );
      card.setPosition(houseStartX + 52 + index * 58, 98).setScale(0.72);
      root.add(card);
    });

    const scoreButton = this.createCardTableButton(
      72,
      height - 38,
      'Score Hand',
      () => {
        if (selectedState.size === 0) {
          this.showQuestHintPopup('Select at least one card to score.', '#ffb3a8');
          return;
        }
        this.juice.cardScoreCommit(x + width / 2, y + height / 2, selectedState.size);
        this.hideCardGamePopup(false);
        this.resolveCardRound(shopkeeperName, state, hand, [...selectedState]);
      },
      selectedState.size > 0,
      'primary',
      162,
    );

    if (hand.length === 0) {
      const empty = this.add
        .text(width / 2, 240, 'No cards in the deck.', {
          fontFamily: 'monospace',
          fontSize: '18px',
          color: '#ffb3a8',
        })
        .setOrigin(0.5, 0);
      root.add(empty);
    } else {
      const cardWidth = 102;
      const gap = Math.min(
        18,
        Math.max(8, (width - 70 - cardWidth * hand.length) / Math.max(1, hand.length - 1)),
      );
      const totalWidth = cardWidth * hand.length + gap * Math.max(0, hand.length - 1);
      let cardX = (width - totalWidth) / 2;
      const slotGraphics = this.add.graphics();
      slotGraphics.lineStyle(1, visualStyle.brass, 0.22);
      for (let i = 0; i < hand.length; i += 1) {
        slotGraphics.strokeRect(cardX + i * (cardWidth + gap) + 6, 208, 90, 126);
      }
      root.add(slotGraphics);
      hand.forEach((cardId, index) => {
        const toggleCard = () => {
          const willSelect = !selectedState.has(index);
          const cardDefinition = getCardDefinition(cardId);
          this.juice.cardSelect(
            x + card.x + 51,
            y + card.y + 75,
            willSelect,
            cardDefinition.rarity,
          );
          if (selectedState.has(index)) {
            selectedState.delete(index);
          } else {
            selectedState.add(index);
          }
          this.updateCardSpriteSelection(card, selectedState.has(index));
          this.setCardTableButtonEnabled(scoreButton, selectedState.size > 0);
          this.refreshCardControllerFocus();
        };
        const card = this.createCardSprite(cardId, selectedState.has(index), toggleCard);
        const targetCardY = selectedState.has(index) ? 184 : 198;
        card.setPosition(cardX, targetCardY);
        card.setData('restY', 198);
        card.setData('selectedY', 184);
        if (selected.size === 0) {
          card.setAlpha(0).setY(168);
          this.tweens.add({
            targets: card,
            y: targetCardY,
            alpha: 1,
            duration: 180,
            delay: index * 55,
            ease: 'Back.easeOut',
          });
        }
        root.add(card);
        this.registerCardControllerItem(`card:${index}`, card, toggleCard);
        cardX += cardWidth + gap;
      });
    }
    const allButton = this.createCardTableButton(
      266,
      height - 36,
      'Play All',
      () => {
        this.juice.cardScoreCommit(x + width / 2, y + height / 2, hand.length);
        this.hideCardGamePopup(false);
        this.resolveCardRound(
          shopkeeperName,
          state,
          hand,
          hand.map((_, index) => index),
        );
      },
      hand.length > 0,
      'secondary',
      98,
    );
    const foldButton = this.createCardTableButton(
      width - 138,
      height - 36,
      'Fold',
      () => {
        this.confirmCardFold(shopkeeperName, state, hand, selectedState);
      },
      true,
      'danger',
      98,
    );
    root.add([scoreButton, allButton, foldButton]);
    this.registerCardControllerItem(
      'score',
      scoreButton,
      () => (scoreButton.getData('onConfirm') as (() => void) | undefined)?.(),
      () => Boolean(scoreButton.getData('enabled')),
    );
    this.registerCardControllerItem(
      'all',
      allButton,
      () => (allButton.getData('onConfirm') as (() => void) | undefined)?.(),
      () => Boolean(allButton.getData('enabled')),
    );
    this.registerCardControllerItem(
      'fold',
      foldButton,
      () => (foldButton.getData('onConfirm') as (() => void) | undefined)?.(),
      () => Boolean(foldButton.getData('enabled')),
    );
    this.cardGameContainer = root;
    const firstEnabledCardAction = this.cardControllerItems.findIndex((item) => item.enabled());
    this.cardControllerIndex = Math.max(0, firstEnabledCardAction);
    this.refreshCardControllerFocus();
  }

  private updateCardSpriteSelection(card: Phaser.GameObjects.Container, selected: boolean): void {
    const restY = Number(card.getData('restY') ?? card.y);
    const selectedY = Number(card.getData('selectedY') ?? restY - 14);
    card.setData('selected', selected);
    card.setY(selected ? selectedY : restY);
    const body = card.getByName('card-body') as Phaser.GameObjects.Rectangle | null;
    const check = card.getByName('card-check') as Phaser.GameObjects.Text | null;
    const glow = card.getByName('card-selection-glow') as Phaser.GameObjects.Rectangle | null;
    body?.setFillStyle(selected ? 0xfff3a8 : 0xf4ead2, 1);
    body?.setStrokeStyle(3, selected ? 0x5dd6a2 : Number(card.getData('suitColor') ?? 0x4da3ff));
    check?.setText(selected ? 'SEL' : '');
    glow?.setAlpha(selected ? 0.24 : Number(card.getData('rarityGlowAlpha') ?? 0));
  }

  private setCardTableButtonEnabled(button: Phaser.GameObjects.Container, enabled: boolean): void {
    button.setData('enabled', enabled);
    const bg = button.getByName('button-bg') as Phaser.GameObjects.Rectangle | null;
    const text = button.getByName('button-text') as Phaser.GameObjects.Text | null;
    const inset = button.getByName('button-inset') as Phaser.GameObjects.Rectangle | null;
    bg?.setFillStyle(enabled ? 0x3b291c : 0x17130f, 0.96);
    bg?.setStrokeStyle(2, enabled ? 0xffd166 : 0x66513b);
    inset?.setFillStyle(0x0d1118, enabled ? 0.24 : 0.12);
    text?.setColor(enabled ? '#fff4cf' : '#9a8570');
  }

  private getCardTableVisualStyle(tableId: string): CardTableVisualStyle {
    if (tableId === 'market-table') {
      return {
        wood: 0x52311d,
        woodDark: 0x26130b,
        cloth: 0x293d35,
        clothDark: 0x111c19,
        brass: 0xd6a94c,
        accent: 0xf0b64a,
        deckBack: 0x4a2530,
        prop: 'market',
      };
    }
    if (tableId === 'dennis-dare') {
      return {
        wood: 0x2a1418,
        woodDark: 0x0d0709,
        cloth: 0x23182e,
        clothDark: 0x0c0710,
        brass: 0xb55d63,
        accent: 0xff6b6b,
        deckBack: 0x190914,
        prop: 'dennis',
      };
    }
    return {
      wood: 0x5a371f,
      woodDark: 0x241207,
      cloth: 0x263f31,
      clothDark: 0x101c16,
      brass: 0xcfa77a,
      accent: 0xffd166,
      deckBack: 0x2f1c14,
      prop: 'porch',
    };
  }

  private createCardTableSurface(
    width: number,
    height: number,
    style: CardTableVisualStyle,
  ): Phaser.GameObjects.Container {
    const container = this.add.container(0, 0);
    const shadow = this.add.rectangle(8, 10, width, height, 0x02040a, 0.45).setOrigin(0, 0);
    const wood = this.add
      .rectangle(0, 0, width, height, style.wood, 0.99)
      .setStrokeStyle(3, style.brass)
      .setOrigin(0, 0);
    const graphics = this.add.graphics();
    graphics.fillStyle(style.woodDark, 0.24);
    for (let i = 0; i < 7; i += 1) {
      const y = 36 + i * 58;
      graphics.fillRect(18, y, width - 36, 2);
    }
    graphics.lineStyle(1, 0xf6d29a, 0.12);
    for (let i = 0; i < 16; i += 1) {
      const startX = 24 + ((i * 43) % Math.max(1, width - 70));
      const startY = 28 + ((i * 31) % Math.max(1, height - 88));
      graphics.lineBetween(startX, startY, Math.min(width - 24, startX + 28), startY + (i % 3) - 1);
    }
    graphics.fillStyle(0x120905, 0.2);
    for (let i = 0; i < 10; i += 1) {
      const markX = 34 + ((i * 61) % Math.max(1, width - 90));
      const markY = 72 + ((i * 47) % Math.max(1, height - 170));
      graphics.fillRect(markX, markY, 2 + (i % 4), 1);
    }
    graphics.fillStyle(style.clothDark, 0.62);
    graphics.fillRoundedRect(52, 76, width - 104, 292, 12);
    graphics.fillStyle(style.cloth, 0.94);
    graphics.fillRoundedRect(58, 82, width - 116, 280, 10);
    graphics.lineStyle(2, style.brass, 0.45);
    graphics.strokeRoundedRect(58, 82, width - 116, 280, 10);
    graphics.lineStyle(1, 0x050704, 0.18);
    graphics.strokeRect(70, 96, width - 140, 252);
    graphics.fillStyle(0x050704, 0.12);
    graphics.fillEllipse(width * 0.42, 178, 42, 14);
    graphics.fillEllipse(width * 0.66, 306, 58, 16);
    graphics.lineStyle(1, 0xf4ead2, 0.08);
    graphics.strokeEllipse(width * 0.21, 306, 46, 18);
    container.add([shadow, wood, graphics]);
    return container;
  }

  private addCardTableProps(
    root: Phaser.GameObjects.Container,
    width: number,
    _height: number,
    style: CardTableVisualStyle,
  ): void {
    const props = this.add.graphics();
    props.fillStyle(0x130b08, 0.35);
    props.fillEllipse(88, 426, 50, 12);
    props.fillStyle(style.accent, 0.95);
    props.fillRect(78, 386, 16, 36);
    props.fillStyle(0xfff3a8, 0.9);
    props.fillTriangle(86, 376, 80, 390, 92, 390);
    props.fillStyle(0xf7d9aa, 0.82);
    props.fillCircle(98, 416, 5);
    props.fillStyle(style.brass, 0.85);
    props.fillCircle(width - 86, 408, 11);
    props.fillCircle(width - 62, 392, 8);
    props.fillStyle(style.woodDark, 0.72);
    props.fillRect(width - 132, 74, 44, 7);
    props.fillRect(width - 128, 66, 44, 7);
    props.fillRect(width - 124, 58, 44, 7);
    props.lineStyle(1, style.brass, 0.7);
    props.strokeRect(width - 124, 58, 44, 23);

    if (style.prop === 'market') {
      props.fillStyle(0xf2dfb0, 0.78);
      props.fillRect(112, 76, 34, 46);
      props.lineStyle(1, 0x5a371f, 0.45);
      props.lineBetween(118, 86, 140, 86);
      props.lineBetween(118, 96, 134, 96);
      props.fillStyle(style.brass, 0.9);
      props.fillCircle(156, 118, 7);
      props.fillCircle(170, 110, 6);
    } else if (style.prop === 'dennis') {
      props.lineStyle(2, style.accent, 0.45);
      props.lineBetween(112, 92, 150, 118);
      props.lineBetween(130, 86, 118, 132);
      props.fillStyle(0xe8d7c2, 0.75);
      props.fillCircle(width - 164, 106, 13);
      props.fillStyle(0x16070c, 0.9);
      props.fillCircle(width - 168, 103, 3);
      props.fillCircle(width - 160, 103, 3);
      props.fillRect(width - 168, 112, 8, 2);
    } else {
      props.fillStyle(0x9d8f78, 0.8);
      props.fillCircle(142, 112, 8);
      props.fillStyle(style.brass, 0.75);
      props.fillCircle(160, 104, 6);
      props.fillStyle(0xd8c39c, 0.62);
      props.fillRect(width - 164, 104, 24, 16);
      props.fillStyle(0x120905, 0.18);
      props.fillCircle(width - 152, 112, 6);
    }

    root.add(props);
  }

  private drawHouseDeckIcon(
    graphics: Phaser.GameObjects.Graphics,
    tableId: string,
    cx: number,
    cy: number,
    size: number,
  ): void {
    const accent =
      tableId === 'dennis-dare' ? 0xff6b6b : tableId === 'market-table' ? 0xffd166 : 0xc8ffe1;
    const dark = tableId === 'dennis-dare' ? 0x2a0714 : 0x130b08;
    graphics.lineStyle(2, accent, 0.95);
    this.strokeDiamond(graphics, cx, cy, size * 0.75, size * 0.92);
    graphics.lineStyle(1, 0xfff3a8, 0.45);
    this.strokeDiamond(graphics, cx, cy, size * 0.48, size * 0.6);
    if (tableId === 'market-table') {
      graphics.fillStyle(accent, 0.9);
      graphics.fillCircle(cx, cy, size * 0.48);
      graphics.lineStyle(2, dark, 0.9);
      graphics.lineBetween(cx, cy - size * 0.7, cx, cy + size * 0.7);
      graphics.lineBetween(cx - size * 0.42, cy - size * 0.32, cx + size * 0.42, cy - size * 0.32);
      graphics.lineBetween(cx - size * 0.42, cy + size * 0.32, cx + size * 0.42, cy + size * 0.32);
      return;
    }
    if (tableId === 'dennis-dare') {
      graphics.fillStyle(accent, 0.75);
      graphics.fillRect(cx - size * 0.44, cy - size * 0.44, size * 0.88, size * 0.88);
      graphics.fillStyle(dark, 0.95);
      graphics.fillRect(cx - size * 0.22, cy - size * 0.22, size * 0.44, size * 0.44);
      return;
    }
    graphics.fillStyle(0xfff3a8, 0.9);
    graphics.fillEllipse(cx, cy, size * 1.35, size * 0.78);
    graphics.fillStyle(dark, 0.95);
    graphics.fillCircle(cx, cy, size * 0.28);
    graphics.lineStyle(1, accent, 0.85);
    graphics.strokeEllipse(cx, cy, size * 1.48, size * 0.88);
  }

  private drawHouseCardIcon(
    graphics: Phaser.GameObjects.Graphics,
    houseCardId: HouseCardId,
    cx: number,
    cy: number,
    size: number,
  ): void {
    graphics.fillStyle(0x2b170d, 0.9);
    graphics.lineStyle(2, 0x8a4f2c, 0.9);
    switch (houseCardId) {
      case 'tighten-the-gap':
        graphics.lineBetween(cx - size, cy, cx - size * 0.25, cy);
        graphics.lineBetween(cx - size * 0.25, cy, cx - size * 0.55, cy - size * 0.3);
        graphics.lineBetween(cx - size * 0.25, cy, cx - size * 0.55, cy + size * 0.3);
        graphics.lineBetween(cx + size, cy, cx + size * 0.25, cy);
        graphics.lineBetween(cx + size * 0.25, cy, cx + size * 0.55, cy - size * 0.3);
        graphics.lineBetween(cx + size * 0.25, cy, cx + size * 0.55, cy + size * 0.3);
        break;
      case 'short-hand':
        graphics.strokeRoundedRect(cx - size * 0.75, cy - size * 0.58, size * 1.1, size * 1.45, 3);
        graphics.strokeRoundedRect(cx - size * 0.28, cy - size * 0.74, size * 1.1, size * 1.45, 3);
        graphics.lineBetween(cx - size, cy + size * 0.88, cx + size, cy + size * 0.88);
        break;
      case 'chip-tax':
        graphics.fillCircle(cx, cy, size * 0.82);
        graphics.lineStyle(2, 0xf4ead2, 0.85);
        graphics.lineBetween(cx, cy - size * 0.58, cx, cy + size * 0.58);
        graphics.lineBetween(cx - size * 0.4, cy - size * 0.22, cx + size * 0.38, cy - size * 0.22);
        graphics.lineBetween(cx - size * 0.4, cy + size * 0.22, cx + size * 0.38, cy + size * 0.22);
        break;
      case 'dealer-skims':
        graphics.fillRoundedRect(cx - size * 0.85, cy - size * 0.55, size * 1.2, size * 1.5, 3);
        graphics.lineStyle(3, 0xf4ead2, 0.9);
        graphics.lineBetween(cx - size * 0.9, cy + size * 0.75, cx + size * 0.9, cy - size * 0.65);
        break;
      case 'big-blind':
        graphics.fillCircle(cx, cy, size * 0.78);
        graphics.lineStyle(2, 0xf4ead2, 0.9);
        graphics.lineBetween(cx - size * 0.45, cy, cx + size * 0.45, cy);
        graphics.lineBetween(cx, cy - size * 0.45, cx, cy + size * 0.45);
        break;
      case 'no-cowards':
        graphics.fillTriangle(
          cx,
          cy - size,
          cx - size * 0.8,
          cy + size * 0.8,
          cx + size * 0.8,
          cy + size * 0.8,
        );
        graphics
          .fillStyle(0xf4ead2, 0.9)
          .fillRect(cx - size * 0.08, cy - size * 0.45, size * 0.16, size * 0.7);
        graphics.fillCircle(cx, cy + size * 0.48, size * 0.12);
        break;
      case 'two-pair':
        graphics.strokeRoundedRect(cx - size, cy - size * 0.72, size * 0.9, size * 1.25, 3);
        graphics.strokeRoundedRect(cx + size * 0.1, cy - size * 0.5, size * 0.9, size * 1.25, 3);
        graphics.fillCircle(cx - size * 0.55, cy - size * 0.1, size * 0.16);
        graphics.fillCircle(cx + size * 0.55, cy + size * 0.08, size * 0.16);
        break;
      case 'burn-notice':
        graphics.fillStyle(0x8a1f3d, 0.92);
        graphics.fillTriangle(
          cx,
          cy - size,
          cx - size * 0.68,
          cy + size * 0.62,
          cx + size * 0.68,
          cy + size * 0.62,
        );
        graphics.fillStyle(0xffd166, 0.95);
        graphics.fillTriangle(
          cx + size * 0.05,
          cy - size * 0.48,
          cx - size * 0.32,
          cy + size * 0.52,
          cx + size * 0.38,
          cy + size * 0.46,
        );
        break;
    }
  }

  private strokeDiamond(
    graphics: Phaser.GameObjects.Graphics,
    cx: number,
    cy: number,
    halfWidth: number,
    halfHeight: number,
  ): void {
    graphics.beginPath();
    graphics.moveTo(cx, cy - halfHeight);
    graphics.lineTo(cx + halfWidth, cy);
    graphics.lineTo(cx, cy + halfHeight);
    graphics.lineTo(cx - halfWidth, cy);
    graphics.closePath();
    graphics.strokePath();
  }

  private createHouseCardSprite(
    houseCardId: HouseCardId,
    newlyPlayed: boolean,
    table: CardTableDefinition,
    activeWindow: { minScore: number; maxScore: number },
  ): Phaser.GameObjects.Container {
    const houseCard = getHouseCardDefinition(houseCardId);
    const container = this.add.container(0, 0).setSize(78, 104);
    const inactiveAlpha = newlyPlayed ? 1 : 0.78;
    const shadow = this.add.rectangle(4, 6, 78, 104, 0x02040a, 0.38).setOrigin(0, 0);
    const body = this.add
      .rectangle(0, 0, 78, 104, newlyPlayed ? 0xfff3a8 : 0xf3dec0, 1)
      .setStrokeStyle(2, newlyPlayed ? 0xffd166 : 0xcfa77a)
      .setOrigin(0, 0);
    const header = this.add.rectangle(5, 6, 68, 34, 0x351b23, 0.96).setOrigin(0, 0);
    const title = this.add
      .text(39, 9, houseCard.name, {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#fff4cf',
        align: 'center',
        wordWrap: { width: 66 },
      })
      .setOrigin(0.5, 0);
    const icon = this.add.graphics();
    this.drawHouseCardIcon(icon, houseCardId, 39, 70, 21);
    const newestGlow = this.add
      .rectangle(3, 3, 72, 98, 0xffd166, newlyPlayed ? 0.1 : 0)
      .setStrokeStyle(1, 0xfff3a8, newlyPlayed ? 0.45 : 0)
      .setOrigin(0, 0);
    const hit = this.add
      .zone(0, 0, 78, 104)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => {
      this.cardKeyboardFocus = false;
      body.setFillStyle(0xffffff, 1);
      this.cardTooltipText?.setText(
        `${houseCard.name} | House Card | ${houseCard.rarity}\n${houseCard.description}\nBase: ${table.minScore}-${table.maxScore} -> Active: ${activeWindow.minScore}-${activeWindow.maxScore}`,
      );
    });
    hit.on('pointerout', () => {
      body.setFillStyle(newlyPlayed ? 0xfff3a8 : 0xf3dec0, 1);
    });
    container.add([shadow, body, newestGlow, header, title, icon, hit]);
    container.setAlpha(inactiveAlpha);
    return container;
  }

  private confirmCardFold(
    shopkeeperName: string,
    state: CardCompetitionState,
    hand: CardId[],
    selected: Set<number>,
  ): void {
    this.hideCardGamePopup(false);
    this.setChoicePopupVisible(false);
    this.villageShopPopup.show(
      'Fold this table?',
      [
        {
          id: 'fold',
          title: 'Fold',
          description: 'You will lose your wager.',
        },
        {
          id: 'keep',
          title: 'Keep Playing',
          description: 'Return to the table.',
        },
      ],
      (id) => {
        if (id === 'fold') {
          this.juice.stopCardMusic();
          this.showQuestHintPopup('You folded. The house keeps your wager.', '#9ad1ff');
          this.closeVillageShop();
          return;
        }
        this.showCardHand(shopkeeperName, state, hand, selected);
      },
    );
  }

  private createCardSprite(
    cardId: CardId,
    selected: boolean,
    onClick: () => void,
  ): Phaser.GameObjects.Container {
    const card = getCardDefinition(cardId);
    const suitColor = this.getCardSuitColor(card.suit);
    const suitDark = this.getCardSuitDarkColor(card.suit);
    const container = this.add.container(0, 0).setSize(102, 150);
    container.setData('suitColor', suitColor);
    container.setData('selected', selected);
    const shadow = this.add.rectangle(5, 8, 102, 150, 0x02040a, 0.45).setOrigin(0, 0);
    const body = this.add
      .rectangle(0, 0, 102, 150, selected ? 0xfff3a8 : 0xf4ead2, 1)
      .setStrokeStyle(3, selected ? 0x5dd6a2 : suitColor)
      .setOrigin(0, 0)
      .setName('card-body');
    const inner = this.add
      .rectangle(7, 7, 88, 136, 0xfff8e8, selected ? 0.72 : 0.5)
      .setStrokeStyle(1, suitColor, 0.35)
      .setOrigin(0, 0);
    const header = this.add.rectangle(8, 8, 86, 28, suitDark, 0.98).setOrigin(0, 0);
    const name = this.add
      .text(51, 13, card.name, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#ffffff',
        align: 'center',
        wordWrap: { width: 78 },
      })
      .setOrigin(0.5, 0);
    const cornerValue = this.add
      .text(14, 40, String(card.chips), {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: suitDark === 0xf4ead2 ? '#17202a' : '#17202a',
      })
      .setOrigin(0.5, 0);
    const cornerIcon = this.add.graphics();
    this.drawCardSuitIcon(cornerIcon, card.suit, 88, 46, 7);
    const motifBacking = this.add
      .rectangle(26, 45, 50, 52, suitColor, 0.13)
      .setStrokeStyle(1, suitColor, 0.22)
      .setOrigin(0, 0);
    const motif = this.add.graphics();
    this.drawCardSuitIcon(motif, card.suit, 51, 68, 19);
    const chips = this.add
      .text(51, 73, String(card.chips), {
        fontFamily: "Georgia, 'Times New Roman', serif",
        fontSize: '34px',
        color: '#17202a',
        stroke: '#ffffff',
        strokeThickness: 2,
      })
      .setOrigin(0.5, 0);
    const suit = this.add
      .text(51, 108, card.suit.toUpperCase(), {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: this.toHexColor(suitDark),
      })
      .setOrigin(0.5, 0);
    const footer = this.add.rectangle(8, 124, 86, 18, suitColor, 0.16).setOrigin(0, 0);
    const rarity = this.add
      .text(51, 128, card.rarity.toUpperCase(), {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: selected ? '#12543a' : '#42505c',
      })
      .setOrigin(0.5, 0);
    const shine = this.add
      .text(13, 123, card.rarity === 'rare' ? '*' : card.rarity === 'uncommon' ? '+' : '', {
        fontFamily: 'monospace',
        fontSize: card.rarity === 'rare' ? '20px' : '16px',
        color: card.rarity === 'rare' ? '#ffd166' : '#4da3ff',
        stroke: '#17202a',
        strokeThickness: 2,
      })
      .setOrigin(0.5, 0);
    const rarityGlowAlpha = card.rarity === 'common' ? 0 : 0.14;
    container.setData('rarityGlowAlpha', rarityGlowAlpha);
    const glow = this.add
      .rectangle(
        8,
        123,
        86,
        20,
        card.rarity === 'rare' ? 0xffd166 : 0x4da3ff,
        selected ? 0.24 : rarityGlowAlpha,
      )
      .setOrigin(0, 0)
      .setName('card-selection-glow');
    const check = this.add
      .text(88, 126, selected ? 'SEL' : '', {
        fontFamily: 'monospace',
        fontSize: '9px',
        color: '#12543a',
      })
      .setOrigin(0.5, 0)
      .setName('card-check');
    const hit = this.add
      .zone(0, 0, 102, 150)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    hit.on('pointerover', () => {
      this.cardKeyboardFocus = false;
      body.setFillStyle(0xffffff, 1);
      this.cardTooltipText?.setText(
        `${card.name} | ${card.suit} | ${card.chips} chips | ${card.rarity}\n${card.description}`,
      );
    });
    hit.on('pointerout', () => {
      body.setFillStyle(Boolean(container.getData('selected')) ? 0xfff3a8 : 0xf4ead2, 1);
    });
    hit.on('pointerdown', onClick);
    container.add([
      shadow,
      body,
      inner,
      header,
      name,
      cornerValue,
      cornerIcon,
      motifBacking,
      motif,
      chips,
      suit,
      glow,
      footer,
      rarity,
      shine,
      check,
      hit,
    ]);
    return container;
  }

  private createCardTableButton(
    x: number,
    y: number,
    label: string,
    onClick: () => void,
    enabled = true,
    tone: 'primary' | 'secondary' | 'danger' = 'secondary',
    buttonWidth = 112,
  ): Phaser.GameObjects.Container {
    const buttonHeight = 28;
    const container = this.add.container(x, y).setSize(buttonWidth, buttonHeight);
    container.setData('enabled', enabled);
    container.setData('tone', tone);
    container.setData('onConfirm', onClick);
    const shadow = this.add
      .rectangle(3, 4, buttonWidth, buttonHeight, 0x02040a, 0.35)
      .setOrigin(0, 0);
    const activeFill = tone === 'primary' ? 0x3b291c : tone === 'danger' ? 0x2c1614 : 0x2b2117;
    const activeStroke = tone === 'primary' ? 0xffd166 : tone === 'danger' ? 0xb55d63 : 0xcfa77a;
    const bg = this.add
      .rectangle(0, 0, buttonWidth, buttonHeight, enabled ? activeFill : 0x17130f, 0.96)
      .setStrokeStyle(2, enabled ? activeStroke : 0x66513b)
      .setOrigin(0, 0)
      .setName('button-bg');
    const inset = this.add
      .rectangle(5, 5, buttonWidth - 10, buttonHeight - 10, 0x0d1118, enabled ? 0.24 : 0.12)
      .setOrigin(0, 0)
      .setName('button-inset');
    const text = this.add
      .text(buttonWidth / 2, 6, label, {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: enabled ? '#fff4cf' : '#9a8570',
      })
      .setOrigin(0.5, 0)
      .setName('button-text');
    const hit = this.add
      .zone(0, -8, buttonWidth, buttonHeight + 16)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: enabled });
    hit.on('pointerover', () => {
      this.cardKeyboardFocus = false;
      if (!container.getData('enabled')) return;
      bg.setFillStyle(tone === 'danger' ? 0x4a2020 : 0x4b3524, 1);
      text.setColor('#ffffff');
    });
    hit.on('pointerout', () => {
      const currentEnabled = Boolean(container.getData('enabled'));
      bg.setFillStyle(currentEnabled ? activeFill : 0x17130f, 0.96);
      bg.setStrokeStyle(2, currentEnabled ? activeStroke : 0x66513b);
      text.setColor(currentEnabled ? '#fff4cf' : '#9a8570');
    });
    hit.on('pointerdown', () => {
      if (!container.getData('enabled')) return;
      onClick();
    });
    container.add([shadow, bg, inset, text, hit]);
    return container;
  }

  private getCardSuitColor(suit: string): number {
    switch (suit) {
      case 'moss':
        return 0x3d8f48;
      case 'teeth':
        return 0xa84242;
      case 'lanterns':
        return 0xd79234;
      case 'moons':
        return 0x596bb8;
      case 'smoke':
        return 0x6b4c88;
      case 'jade':
        return 0x5bb88a;
      default:
        return 0x4da3ff;
    }
  }

  private getCardSuitDarkColor(suit: string): number {
    switch (suit) {
      case 'moss':
        return 0x1f5f32;
      case 'teeth':
        return 0x7a2020;
      case 'lanterns':
        return 0x9b5d1e;
      case 'moons':
        return 0x34447f;
      case 'smoke':
        return 0x46315f;
      case 'jade':
        return 0x247b61;
      default:
        return 0x24496f;
    }
  }

  private drawCardSuitIcon(
    graphics: Phaser.GameObjects.Graphics,
    suit: string,
    cx: number,
    cy: number,
    size: number,
  ): void {
    const color = this.getCardSuitColor(suit);
    const dark = this.getCardSuitDarkColor(suit);
    graphics.fillStyle(color, 0.92);
    graphics.lineStyle(Math.max(1, Math.floor(size * 0.16)), dark, 0.92);
    switch (suit) {
      case 'moss':
        graphics.fillCircle(cx - size * 0.38, cy + size * 0.05, size * 0.52);
        graphics.fillCircle(cx + size * 0.38, cy + size * 0.05, size * 0.52);
        graphics.fillCircle(cx, cy - size * 0.42, size * 0.52);
        graphics.fillRect(cx - size * 0.08, cy + size * 0.1, size * 0.16, size * 0.7);
        graphics.strokeCircle(cx - size * 0.38, cy + size * 0.05, size * 0.52);
        graphics.strokeCircle(cx + size * 0.38, cy + size * 0.05, size * 0.52);
        graphics.strokeCircle(cx, cy - size * 0.42, size * 0.52);
        break;
      case 'teeth':
        graphics.fillStyle(0xf2e7d4, 0.98);
        graphics.fillTriangle(
          cx,
          cy - size * 0.9,
          cx - size * 0.48,
          cy + size * 0.74,
          cx + size * 0.48,
          cy + size * 0.74,
        );
        graphics.strokeTriangle(
          cx,
          cy - size * 0.9,
          cx - size * 0.48,
          cy + size * 0.74,
          cx + size * 0.48,
          cy + size * 0.74,
        );
        graphics.fillStyle(color, 0.9).fillCircle(cx, cy + size * 0.56, size * 0.14);
        break;
      case 'lanterns':
        graphics.fillStyle(color, 0.95);
        graphics.fillRoundedRect(cx - size * 0.52, cy - size * 0.42, size * 1.04, size * 0.98, 3);
        graphics.lineStyle(Math.max(1, Math.floor(size * 0.14)), dark, 0.95);
        graphics.strokeRoundedRect(cx - size * 0.52, cy - size * 0.42, size * 1.04, size * 0.98, 3);
        graphics.lineBetween(
          cx - size * 0.35,
          cy - size * 0.68,
          cx + size * 0.35,
          cy - size * 0.68,
        );
        graphics.lineBetween(cx, cy - size * 0.68, cx, cy - size * 0.42);
        graphics.fillStyle(0xfff3a8, 0.92);
        graphics.fillTriangle(
          cx,
          cy - size * 0.16,
          cx - size * 0.18,
          cy + size * 0.34,
          cx + size * 0.18,
          cy + size * 0.34,
        );
        break;
      case 'moons':
        graphics.fillCircle(cx, cy, size * 0.78);
        graphics.fillStyle(0xf4ead2, 1).fillCircle(cx + size * 0.34, cy - size * 0.08, size * 0.72);
        graphics.fillStyle(color, 0.95).fillCircle(cx + size * 0.58, cy - size * 0.58, size * 0.12);
        break;
      case 'smoke':
        graphics.fillStyle(color, 0.82);
        graphics.fillCircle(cx - size * 0.42, cy + size * 0.14, size * 0.44);
        graphics.fillCircle(cx, cy - size * 0.18, size * 0.56);
        graphics.fillCircle(cx + size * 0.42, cy + size * 0.12, size * 0.42);
        graphics.lineStyle(Math.max(1, Math.floor(size * 0.1)), dark, 0.75);
        graphics.lineBetween(cx - size * 0.8, cy + size * 0.58, cx + size * 0.7, cy + size * 0.58);
        graphics.lineBetween(cx - size * 0.5, cy + size * 0.86, cx + size * 0.44, cy + size * 0.86);
        break;
      case 'jade':
        graphics.fillStyle(color, 0.92);
        graphics.fillTriangle(cx, cy - size * 0.9, cx + size * 0.8, cy, cx, cy + size * 0.9);
        graphics.fillTriangle(cx, cy - size * 0.9, cx - size * 0.8, cy, cx, cy + size * 0.9);
        graphics.strokeTriangle(cx, cy - size * 0.9, cx + size * 0.8, cy, cx, cy + size * 0.9);
        graphics.strokeTriangle(cx, cy - size * 0.9, cx - size * 0.8, cy, cx, cy + size * 0.9);
        break;
      default:
        graphics.fillCircle(cx, cy, size * 0.55);
        break;
    }
  }

  private toHexColor(color: number): string {
    return `#${color.toString(16).padStart(6, '0')}`;
  }

  private drawBulletTrainStation(station: BulletTrainStation): void {
    const cell = this.grid.cell;
    const { entranceX, entranceY, decorations } = station;
    this.snakeGame.getCurrentRoom();
    const roomWidth = this.grid.cols;

    // === BALLAST / GRAVEL BED ===
    // Dark gravel background under the tracks (extend to room edges)
    this.graphics.fillStyle(0x3d3528, 0.4);
    for (let dx = -roomWidth; dx <= roomWidth; dx++) {
      for (let dy = -2; dy <= 2; dy++) {
        const bx = entranceX + dx;
        const by = entranceY + dy;
        if (Math.abs(dy) <= 1 && bx >= 0 && bx < roomWidth) {
          this.graphics.fillRect(bx * cell, by * cell, cell, cell);
        }
      }
    }

    // === TRACK TIES (sleepers) ===
    this.graphics.lineStyle(2, 0x5a4a3a, 0.6);
    for (let dx = -roomWidth; dx <= roomWidth; dx += 1.5) {
      const tx = (entranceX + dx) * cell + cell / 2;
      this.graphics.lineBetween(tx, (entranceY - 1.3) * cell, tx, (entranceY + 1.3) * cell);
    }

    // === RAILS (extend to room edges) ===
    const railLeft = (entranceX - roomWidth) * cell + cell / 2;
    const railRight = (entranceX + roomWidth) * cell + cell / 2;
    this.graphics.lineStyle(3, 0x4a4a4a, 0.9);
    // Top rail
    this.graphics.lineBetween(
      railLeft,
      (entranceY - 1) * cell + cell / 2,
      railRight,
      (entranceY - 1) * cell + cell / 2,
    );
    // Bottom rail
    this.graphics.lineBetween(
      railLeft,
      (entranceY + 1) * cell + cell / 2,
      railRight,
      (entranceY + 1) * cell + cell / 2,
    );
    // Rail highlights
    this.graphics.lineStyle(1, 0x6a6a6a, 0.5);
    this.graphics.lineBetween(
      railLeft,
      (entranceY - 1) * cell + cell / 2 - 1,
      railRight,
      (entranceY - 1) * cell + cell / 2 - 1,
    );
    this.graphics.lineBetween(
      railLeft,
      (entranceY + 1) * cell + cell / 2 + 1,
      railRight,
      (entranceY + 1) * cell + cell / 2 + 1,
    );

    // === PLATFORM ===
    // Platform base with tile grid
    this.graphics.fillStyle(0x7a7a7a, 0.55);
    for (let dx = -4; dx <= 4; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const px = entranceX + dx;
        const py = entranceY + dy;
        if (px === entranceX && py === entranceY) continue;
        this.graphics.fillRect(px * cell, py * cell, cell, cell);
        // Tile grid lines
        this.graphics.lineStyle(1, 0x5a5a5a, 0.3);
        this.graphics.strokeRect(px * cell, py * cell, cell, cell);
      }
    }

    // Platform edge with yellow safety line
    this.graphics.lineStyle(3, 0xd4a017, 0.8);
    for (let dx = -4; dx <= 4; dx++) {
      const ex = (entranceX + dx) * cell + cell / 2;
      this.graphics.lineBetween(ex, entranceY * cell + cell - 3, ex, entranceY * cell + cell + 1);
    }
    // Dashed pattern on safety line
    this.graphics.lineStyle(2, 0xffd166, 0.6);
    for (let dx = -3; dx <= 3; dx += 2) {
      const ex = (entranceX + dx) * cell + cell / 2;
      this.graphics.lineBetween(
        ex,
        entranceY * cell + cell - 1,
        ex + 5,
        entranceY * cell + cell - 1,
      );
    }

    // === CANOPY / ROOF OVER ENTRANCE ===
    // Support pillars
    const pillarColor = 0x4a3a2a;
    const roofColor = 0x8b2020;
    // Left pillar
    this.graphics.fillStyle(pillarColor, 0.85);
    this.graphics.fillRect((entranceX - 1.5) * cell + 2, (entranceY - 2) * cell, 6, cell * 2);
    // Right pillar
    this.graphics.fillRect((entranceX + 1.5) * cell - 8, (entranceY - 2) * cell, 6, cell * 2);
    // Roof canopy
    this.graphics.fillStyle(roofColor, 0.75);
    this.graphics.fillRect((entranceX - 2) * cell, (entranceY - 2) * cell, cell * 4, 6);
    // Roof trim
    this.graphics.fillStyle(0xffd166, 0.5);
    this.graphics.fillRect((entranceX - 2) * cell, (entranceY - 2) * cell + 4, cell * 4, 2);
    // Roof scalloped edge
    this.graphics.fillStyle(roofColor, 0.75);
    for (let dx = -2; dx <= 2; dx++) {
      this.graphics.fillCircle((entranceX + dx) * cell + cell / 2, (entranceY - 2) * cell + 8, 4);
    }

    // === DECORATIONS ===
    for (const deco of decorations) {
      switch (deco.type) {
        case 'lantern':
          // Hanging wire from canopy
          this.graphics.lineStyle(1, 0x555555, 0.5);
          this.graphics.lineBetween(
            (deco.x + 0.5) * cell,
            (entranceY - 2) * cell,
            (deco.x + 0.5) * cell,
            deco.y * cell,
          );
          // Lantern body with traditional shape
          this.graphics.fillStyle(deco.color, 0.85);
          this.graphics.fillCircle((deco.x + 0.5) * cell, (deco.y + 0.5) * cell, 5);
          // Top cap
          this.graphics.fillStyle(0x2a2a2a, 0.7);
          this.graphics.fillRect((deco.x + 0.35) * cell, (deco.y + 0.3) * cell, cell * 0.3, 2);
          // Bottom cap
          this.graphics.fillRect((deco.x + 0.35) * cell, (deco.y + 0.7) * cell, cell * 0.3, 2);

          break;
        case 'ticket-booth':
          // Booth base
          this.graphics.fillStyle(0x6b4513, 0.8);
          this.graphics.fillRect(deco.x * cell + 2, deco.y * cell + 2, cell - 4, cell - 4);
          // Counter
          this.graphics.fillStyle(0x8b6914, 0.7);
          this.graphics.fillRect(deco.x * cell + 4, deco.y * cell + cell * 0.5, cell - 8, 4);
          // Roof
          this.graphics.fillStyle(0xcc3333, 0.85);
          this.graphics.fillRect(deco.x * cell - 2, deco.y * cell - 2, cell + 4, 5);
          // Roof overhang
          this.graphics.fillStyle(0xaa2222, 0.7);
          this.graphics.fillRect(deco.x * cell - 3, deco.y * cell + 3, cell + 6, 2);
          // Window
          this.graphics.fillStyle(0xffd166, 0.5);
          this.graphics.fillRect(deco.x * cell + 6, deco.y * cell + 8, cell - 12, 5);
          break;
        case 'bench':
          // Bench seat
          this.graphics.fillStyle(0x8b6914, 0.75);
          this.graphics.fillRect(deco.x * cell + 2, (deco.y + 0.2) * cell, cell - 4, 5);
          // Back rest
          this.graphics.fillRect(deco.x * cell + 2, (deco.y - 0.1) * cell, cell - 4, 3);
          // Legs
          this.graphics.fillStyle(0x5a4a10, 0.7);
          this.graphics.fillRect(deco.x * cell + 3, (deco.y + 0.6) * cell, 3, 5);
          this.graphics.fillRect((deco.x + 1) * cell - 6, (deco.y + 0.6) * cell, 3, 5);
          break;
        case 'sign':
          // Sign post
          this.graphics.lineStyle(2, 0x555555, 0.7);
          this.graphics.lineBetween(
            (deco.x + 0.5) * cell,
            (deco.y + 1) * cell,
            (deco.x + 0.5) * cell,
            (deco.y + 0.5) * cell,
          );
          // Sign board
          this.graphics.fillStyle(0x2a2a2a, 0.85);
          this.graphics.fillRect(deco.x * cell - 10, deco.y * cell - 2, 20, 12);
          // Gold trim
          this.graphics.lineStyle(1, 0xffd166, 0.6);
          this.graphics.strokeRect(deco.x * cell - 10, deco.y * cell - 2, 20, 12);
          // Station name text (simple line representation)
          this.graphics.lineStyle(1, 0xffffff, 0.4);
          this.graphics.lineBetween(
            deco.x * cell - 6,
            deco.y * cell + 2,
            deco.x * cell + 6,
            deco.y * cell + 2,
          );
          this.graphics.lineBetween(
            deco.x * cell - 6,
            deco.y * cell + 5,
            deco.x * cell + 6,
            deco.y * cell + 5,
          );
          break;
        case 'platform-edge':
          // Yellow edge markers
          this.graphics.fillStyle(0xffd166, 0.35);
          this.graphics.fillCircle((deco.x + 0.5) * cell, (deco.y + 0.5) * cell, 3);
          break;
      }
    }

    // === ENTRANCE TILE ===
    // Pulsing glow
    const pulse = 0.35 + Math.sin(this.time.now * 0.005) * 0.15;
    // Entrance platform
    this.graphics.fillStyle(0xf8a0c2, pulse);
    this.graphics.fillRect(entranceX * cell, entranceY * cell, cell, cell);
    // Inner glow circle
    this.graphics.fillStyle(0xff6b9d, 0.5);
    this.graphics.fillCircle((entranceX + 0.5) * cell, (entranceY + 0.5) * cell, cell / 3);
    // Outer glow
    this.graphics.fillStyle(0xff6b9d, 0.08);
    this.graphics.fillCircle((entranceX + 0.5) * cell, (entranceY + 0.5) * cell, cell / 1.5);
    // Train icon (simplified)
    this.graphics.fillStyle(0xffffff, 0.7);
    // Train body
    this.graphics.fillRect(
      (entranceX + 0.3) * cell,
      (entranceY + 0.3) * cell,
      cell * 0.4,
      cell * 0.4,
    );
    // Train front
    this.graphics.fillRect(
      (entranceX + 0.55) * cell,
      (entranceY + 0.2) * cell,
      cell * 0.2,
      cell * 0.6,
    );
    // Train windows
    this.graphics.fillStyle(0x87ceeb, 0.6);
    this.graphics.fillRect(
      (entranceX + 0.35) * cell,
      (entranceY + 0.35) * cell,
      cell * 0.12,
      cell * 0.15,
    );
    this.graphics.fillRect(
      (entranceX + 0.5) * cell,
      (entranceY + 0.35) * cell,
      cell * 0.12,
      cell * 0.15,
    );
    // Wheels
    this.graphics.fillStyle(0x333333, 0.7);
    this.graphics.fillCircle((entranceX + 0.35) * cell, (entranceY + 0.75) * cell, 2);
    this.graphics.fillCircle((entranceX + 0.65) * cell, (entranceY + 0.75) * cell, 2);

    // Draw the @ entrance marker using text object
    this.add
      .text((entranceX + 0.5) * cell, (entranceY + 0.5) * cell, '@', {
        fontFamily: 'monospace',
        fontSize: `${Math.floor(cell * 0.6)}px`,
        color: '#ffffff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(50);
  }

  private drawQuestRoomActors(actors: QuestRoomActor[]): void {
    const cell = this.grid.cell;
    const envoy = actors.find((actor) => actor.kind === 'starforged-envoy') ?? null;
    this.updateStarforgedEnvoySprite(envoy);
    for (const actor of actors) {
      const x = actor.x * cell;
      const y = actor.y * cell;
      if (actor.kind === 'tax-office') {
        this.graphics
          .fillStyle(0x2b2117, 0.95)
          .fillRoundedRect(x + 2, y + 4, cell - 4, cell - 7, 3);
        this.graphics.fillStyle(0xffd166, 0.95).fillRect(x + 5, y + 7, cell - 10, 3);
      } else if (actor.kind === 'forest-teleporter' || actor.kind === 'deep-teleporter') {
        this.graphics
          .lineStyle(3, 0x7cff3a, 0.95)
          .strokeCircle(x + cell / 2, y + cell / 2, cell * 0.38);
        this.graphics
          .lineStyle(1, 0xd8ffd0, 0.9)
          .strokeCircle(x + cell / 2, y + cell / 2, cell * 0.22);
      } else if (actor.kind === 'deep-merchant') {
        this.graphics.fillStyle(0x142414, 0.96).fillRect(x + 4, y + 4, cell - 8, cell - 8);
        this.graphics.fillStyle(0x7cff3a, 0.9).fillCircle(x + cell / 2, y + cell / 2, cell * 0.18);
      } else if (actor.kind === 'quest-baby') {
        this.graphics
          .fillStyle(0x10261f, 0.95)
          .fillRoundedRect(x + 3, y + 5, cell - 6, cell - 8, 4);
        this.graphics
          .fillStyle(0xa8ffe0, 0.95)
          .fillRoundedRect(x + 5, y + 7, cell - 10, cell - 12, 3);
        this.graphics.fillStyle(0xffd7b8, 1).fillCircle(x + cell / 2, y + cell * 0.42, cell * 0.16);
        this.graphics.fillStyle(0x18352d, 1).fillCircle(x + cell * 0.45, y + cell * 0.39, 1.5);
        this.graphics.fillStyle(0x18352d, 1).fillCircle(x + cell * 0.55, y + cell * 0.39, 1.5);
      } else if (actor.kind === 'deep-lying-bouquet') {
        this.graphics
          .lineStyle(2, 0xe8f7ff, 0.95)
          .strokeCircle(x + cell / 2, y + cell / 2, cell * 0.42);
        this.graphics
          .fillStyle(0xbde6ff, 0.9)
          .fillRoundedRect(x + cell * 0.38, y + cell * 0.48, cell * 0.24, cell * 0.38, 3);
        this.graphics
          .lineStyle(2, 0x6be3ff, 0.85)
          .lineBetween(x + cell * 0.5, y + cell * 0.82, x + cell * 0.32, y + cell * 0.26)
          .lineBetween(x + cell * 0.5, y + cell * 0.82, x + cell * 0.5, y + cell * 0.2)
          .lineBetween(x + cell * 0.5, y + cell * 0.82, x + cell * 0.68, y + cell * 0.26);
        this.graphics
          .fillStyle(0xffbdfd, 1)
          .fillCircle(x + cell * 0.32, y + cell * 0.24, cell * 0.12);
        this.graphics
          .fillStyle(0xffffff, 1)
          .fillCircle(x + cell * 0.5, y + cell * 0.18, cell * 0.13);
        this.graphics
          .fillStyle(0xaec4ff, 1)
          .fillCircle(x + cell * 0.68, y + cell * 0.24, cell * 0.12);
      } else if (actor.kind === 'heliopause-artifact') {
        const pulse = 0.75 + Math.sin(this.time.now / 120) * 0.22;
        this.graphics
          .lineStyle(3, 0x9df7ff, pulse)
          .strokeCircle(x + cell / 2, y + cell / 2, cell * 0.48);
        this.graphics
          .lineStyle(1, 0xf2f7ff, 0.78)
          .strokeCircle(x + cell / 2, y + cell / 2, cell * 0.28);
        this.graphics.fillStyle(0xe8f8ff, 0.92).fillCircle(x + cell / 2, y + cell / 2, cell * 0.2);
        this.graphics.fillStyle(0x5dd6a2, 0.78).fillCircle(x + cell / 2, y + cell / 2, cell * 0.1);
      }
    }
  }

  private updateStarforgedEnvoySprite(actor: QuestRoomActor | null): void {
    if (!actor) {
      this.starforgedEnvoySprite?.setVisible(false);
      return;
    }
    if (!this.starforgedEnvoySprite) {
      const textures = this.runtimeSpriteFactory.ensureRecipe(
        questGiverSpriteRecipe,
        Math.max(19, Math.floor(this.grid.cell * 0.98)),
        {
          robeColor: '#172044',
          trimColor: '#9df7ff',
          outlineColor: '#050812',
          eyeColor: '#e8f8ff',
        },
      );
      this.starforgedEnvoySprite = this.add
        .sprite(0, 0, textures.idle)
        .setDepth(25)
        .setVisible(false);
    }
    const textures = this.runtimeSpriteFactory.ensureRecipe(
      questGiverSpriteRecipe,
      Math.max(19, Math.floor(this.grid.cell * 0.98)),
      {
        robeColor: '#172044',
        trimColor: '#9df7ff',
        outlineColor: '#050812',
        eyeColor: '#e8f8ff',
      },
    );
    const animKey = 'starforged-envoy-idle';
    if (!this.anims.exists(animKey)) {
      this.anims.create({
        key: animKey,
        frames: [{ key: textures.idle }, { key: textures.blink }],
        frameRate: 3,
        repeat: -1,
      });
    }
    if (this.starforgedEnvoySprite.anims.currentAnim?.key !== animKey) {
      this.starforgedEnvoySprite.play(animKey);
    }
    const world = this.tileToWorldLocalInRoom({ x: actor.x, y: actor.y });
    const bobOffset = Math.sin(this.time.now / 180) * 2;
    this.starforgedEnvoySprite
      .setTexture(textures.idle)
      .setPosition(world.x, world.y - 2 + bobOffset)
      .setAlpha(0.92 + Math.sin(this.time.now / 220) * 0.08)
      .setVisible(!this.questPopup.isVisible());
  }

  private hideCardGamePopup(updateChoiceState = true): void {
    this.cardGameContainer?.destroy(true);
    this.cardGameContainer = null;
    this.cardTooltipText = null;
    this.cardControllerItems = [];
    this.cardControllerIndex = 0;
    this.cardKeyboardFocus = false;
    if (updateChoiceState) {
      this.setChoicePopupVisible(false);
    }
  }

  private registerCardControllerItem(
    id: string,
    container: Phaser.GameObjects.Container,
    onConfirm: () => void,
    enabled: () => boolean = () => true,
  ): void {
    this.cardControllerItems.push({ id, container, onConfirm, enabled });
  }

  private handleCardControllerCommand(command: ControllerNavCommand): boolean {
    if (!this.cardGameContainer || this.cardControllerItems.length === 0) return false;
    if (command === 'cancel') {
      const fold = this.cardControllerItems.find((item) => item.id === 'fold' && item.enabled());
      fold?.onConfirm();
      return Boolean(fold);
    }
    if (command === 'confirm') {
      const item = this.cardControllerItems[this.cardControllerIndex];
      if (item?.enabled()) item.onConfirm();
      return Boolean(item);
    }
    if (command !== 'left' && command !== 'right' && command !== 'up' && command !== 'down') {
      return false;
    }
    const delta = command === 'left' || command === 'up' ? -1 : 1;
    let next = this.cardControllerIndex;
    for (let attempts = 0; attempts < this.cardControllerItems.length; attempts += 1) {
      next = (next + delta + this.cardControllerItems.length) % this.cardControllerItems.length;
      if (this.cardControllerItems[next]?.enabled()) {
        this.cardControllerIndex = next;
        break;
      }
    }
    this.refreshCardControllerFocus();
    return true;
  }

  private refreshCardControllerFocus(): void {
    this.cardControllerItems.forEach((item, index) => {
      const focused =
        (this.inputModeManager.getMode() === 'controller' || this.cardKeyboardFocus) &&
        index === this.cardControllerIndex &&
        item.enabled();
      item.container.setScale(focused ? 1.06 : 1);
      const buttonBg = item.container.getByName('button-bg') as Phaser.GameObjects.Rectangle | null;
      if (buttonBg) {
        const tone = item.container.getData('tone') as 'primary' | 'secondary' | 'danger';
        const baseStroke = tone === 'primary' ? 0xffd166 : tone === 'danger' ? 0xb55d63 : 0xcfa77a;
        buttonBg.setStrokeStyle(focused ? 4 : 2, focused ? 0xffffff : baseStroke);
      }
      const cardBody = item.container.getByName('card-body') as Phaser.GameObjects.Rectangle | null;
      if (cardBody) {
        const selected = Boolean(item.container.getData('selected'));
        cardBody.setStrokeStyle(
          focused ? 5 : 3,
          focused
            ? 0xffffff
            : selected
              ? 0x5dd6a2
              : Number(item.container.getData('suitColor') ?? 0x4da3ff),
        );
      }
    });
  }

  private showCardScoringCutscene(
    cardIds: CardId[],
    result: CardScoreResult,
    won: boolean,
    onComplete: () => void,
  ): void {
    this.hideCardGamePopup(false);
    this.setChoicePopupVisible(true);
    const width = Math.min(this.scale.width - 44, 720);
    const height = Math.min(this.scale.height - 44, 430);
    const x = (this.scale.width - width) / 2;
    const y = (this.scale.height - height) / 2;
    const root = this.add.container(x, y).setDepth(62).setScrollFactor(0);
    const background = this.add
      .rectangle(0, 0, width, height, 0x071019, 0.97)
      .setStrokeStyle(2, won ? 0x5dd6a2 : 0xff6b6b)
      .setOrigin(0, 0);
    const title = this.add
      .text(width / 2, 18, 'Scoring Hand', {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#fff3a8',
      })
      .setOrigin(0.5, 0);
    const scoreText = this.add
      .text(width / 2, height - 116, 'Chips: 0', {
        fontFamily: 'monospace',
        fontSize: '22px',
        color: '#ffffff',
      })
      .setOrigin(0.5, 0);
    const multText = this.add
      .text(width / 2, height - 82, 'Multiplier: x1', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#9ad1ff',
      })
      .setOrigin(0.5, 0);
    const finalText = this.add
      .text(width / 2, height - 48, '', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: won ? '#5dd6a2' : '#ffb3a8',
      })
      .setOrigin(0.5, 0);
    root.add([background, title, scoreText, multText, finalText]);

    const cardWidth = 102;
    const visibleCards = cardIds.length > 0 ? cardIds : [];
    const gap = Math.min(
      18,
      Math.max(
        8,
        (width - 70 - cardWidth * Math.max(1, visibleCards.length)) /
          Math.max(1, visibleCards.length - 1),
      ),
    );
    const totalWidth = cardWidth * visibleCards.length + gap * Math.max(0, visibleCards.length - 1);
    let cardX = visibleCards.length > 0 ? (width - totalWidth) / 2 : width / 2 - cardWidth / 2;
    const cardSprites: Phaser.GameObjects.Container[] = [];
    if (visibleCards.length === 0) {
      const empty = this.add
        .text(width / 2, 138, 'Empty hand', {
          fontFamily: 'monospace',
          fontSize: '20px',
          color: '#ffb3a8',
        })
        .setOrigin(0.5, 0);
      root.add(empty);
      this.time.delayedCall(180, () => this.juice.cardBust(x + width / 2, y + 154, 'empty'));
    } else {
      for (const cardId of visibleCards) {
        const sprite = this.createCardSprite(cardId, true, () => undefined);
        sprite.setPosition(cardX, 92).setAlpha(0.72).setScale(0.92);
        root.add(sprite);
        cardSprites.push(sprite);
        cardX += cardWidth + gap;
      }
    }

    this.cardGameContainer = root;
    let runningChips = 0;
    let delay = 160;
    cardSprites.forEach((sprite, index) => {
      const card = getCardDefinition(visibleCards[index]!);
      this.time.delayedCall(delay, () => {
        runningChips += card.chips;
        this.juice.cardScoreTick(card.chips);
        this.juice.cardSuitSpark(x + sprite.x + 51, y + sprite.y + 75, card.suit);
        scoreText.setText(`Chips: ${runningChips}`);
        this.tweens.add({
          targets: sprite,
          y: 62,
          scale: 1.16,
          alpha: 1,
          duration: 150,
          yoyo: true,
          ease: 'Back.easeOut',
        });
        const pop = this.add
          .text(sprite.x + 51, sprite.y - 18, `+${card.chips}`, {
            fontFamily: 'monospace',
            fontSize: '18px',
            color: '#fff3a8',
            stroke: '#071019',
            strokeThickness: 3,
          })
          .setOrigin(0.5, 0);
        root.add(pop);
        this.tweens.add({
          targets: pop,
          y: pop.y - 34,
          alpha: 0,
          duration: 420,
          ease: 'Cubic.easeOut',
          onComplete: () => pop.destroy(),
        });
      });
      delay += 260;
    });

    this.time.delayedCall(delay, () => {
      runningChips = result.chips;
      this.juice.cardModifierTick(result.multiplier);
      scoreText.setText(`Chips: ${result.chips}`);
      multText.setText(`Multiplier: x${result.multiplier.toFixed(2).replace(/\.00$/, '')}`);
      const detail = result.details[0] ?? 'Modifiers resolve.';
      const modifierText = this.add
        .text(width / 2, 64, detail, {
          fontFamily: 'monospace',
          fontSize: '14px',
          color: '#c8ffe1',
          wordWrap: { width: width - 80 },
          align: 'center',
        })
        .setOrigin(0.5, 0);
      root.add(modifierText);
      this.tweens.add({
        targets: modifierText,
        scale: 1.08,
        duration: 120,
        yoyo: true,
        ease: 'Sine.easeInOut',
      });
      result.details.slice(0, 4).forEach((detail, index) => {
        this.time.delayedCall(index * 120, () =>
          this.juice.cardRuleTrigger(x + width / 2, y + 92 + index * 18, detail, index),
        );
      });
    });
    delay += 520;

    this.time.delayedCall(delay, () => {
      this.juice.cardRoundResult(won);
      if (!won) {
        this.juice.cardBust(
          x + width / 2,
          y + height - 38,
          result.finalScore < result.minScore ? 'low' : 'high',
        );
      }
      finalText.setText(
        `Final ${result.finalScore} / Window ${result.minScore}-${result.maxScore} / ${won ? 'Round won' : result.finalScore < result.minScore ? 'Too low' : 'Too high'}`,
      );
      this.tweens.add({
        targets: finalText,
        scale: 1.12,
        duration: 160,
        yoyo: true,
        ease: 'Back.easeOut',
      });
    });
    delay += 780;

    this.time.delayedCall(delay, () => {
      this.hideCardGamePopup(false);
      onComplete();
    });
  }

  private resolveCardRound(
    shopkeeperName: string,
    state: CardCompetitionState,
    hand: CardId[],
    selectedIndexes: number[],
  ): void {
    const table = getCardTable(state.tableId);
    const selectedCards = selectedIndexes
      .sort((a, b) => a - b)
      .map((index) => hand[index])
      .filter((cardId): cardId is CardId => Boolean(cardId));
    const result = scoreCardHand(selectedCards, table, {
      houseCards: getActiveHouseCardIds(state),
    });
    const won = result.finalScore >= result.minScore && result.finalScore <= result.maxScore;
    this.showCardScoringCutscene(selectedCards, result, won, () => {
      this.finishResolvedCardRound(shopkeeperName, state, selectedCards, result, won);
    });
  }

  private finishResolvedCardRound(
    shopkeeperName: string,
    state: CardCompetitionState,
    selectedCards: CardId[],
    result: CardScoreResult,
    won: boolean,
  ): void {
    if (won) {
      state.wins += 1;
    } else {
      state.losses += 1;
    }
    if (result.destroyedCards.length > 0) {
      this.setCardCollection(
        removeDestroyedCardsFromCollection(this.getCardCollection(), result.destroyedCards),
      );
      state.destroyedCards.push(...result.destroyedCards);
    }
    finishCompetitionRound(state, selectedCards);

    const played =
      selectedCards.length > 0
        ? selectedCards.map((cardId) => getCardDefinition(cardId).name).join(', ')
        : 'no cards';
    const reason = won
      ? 'Round won.'
      : result.finalScore < result.minScore
        ? 'Too low.'
        : 'Too high.';
    const destroyedText =
      result.destroyedCards.length > 0
        ? ` Burn Notice destroyed ${result.destroyedCards.map((cardId) => getCardDefinition(cardId).name).join(', ')}.`
        : '';
    const detailText =
      result.details.length > 0 ? ` ${result.details.join(' ')}${destroyedText}` : destroyedText;

    if (state.wins >= 2) {
      this.recordAchievementEvent({ type: 'cards:tableWon', tableId: state.tableId });
      const table = getCardTable(state.tableId);
      const payout = getCardTablePayout(state.wagerScore, table);
      this.addScoreDirect(payout);
      if (this.archipelagoModeActive) {
        this.archipelagoCheckTracker.processCardTableWin(state.tableId);
        this.saveArchipelagoRunState();
      }
      this.juice.stopCardMusic();
      this.juice.cardMatchResult(true, payout);
      this.setChoicePopupVisible(false);
      this.villageShopPopup.show(
        'Card Victory',
        [
          {
            id: 'done',
            title: `${payout} score paid out`,
            description: `${played}. Final ${result.finalScore}, window ${result.minScore}-${result.maxScore}. ${reason} Net profit +${payout - state.wagerScore}.${detailText}`,
          },
        ],
        () => this.closeVillageShop(),
      );
      return;
    }

    if (state.losses >= 2 || state.round > 3) {
      this.juice.stopCardMusic();
      this.juice.cardMatchResult(false);
      this.setChoicePopupVisible(false);
      this.villageShopPopup.show(
        'Card Defeat',
        [
          {
            id: 'done',
            title: 'Leave Table',
            description: `${played}. Final ${result.finalScore}, window ${result.minScore}-${result.maxScore}. ${reason} ${state.tableId === 'dennis-dare' ? 'Freak Dennis smiles. ' : ''}The house keeps your wager.${detailText}`,
          },
        ],
        () => this.closeVillageShop(),
      );
      return;
    }

    this.setChoicePopupVisible(false);
    this.villageShopPopup.show(
      won ? 'Round Won' : 'Round Lost',
      [
        {
          id: 'continue',
          title: 'Next Round',
          description: `${played}. Final ${result.finalScore}, window ${result.minScore}-${result.maxScore}. ${reason}${detailText}`,
        },
      ],
      () => this.showNextCardRound(shopkeeperName, state),
    );
  }

  private closeVillageShop(): void {
    this.juice.stopCardMusic();
    this.hideCardGamePopup();
    this.villageShopPopup.hide();
    this.resumeGameplayAfterModal();
  }

  private showAnimalTamingPopup(encounter: {
    animalId: string;
    animalName?: string;
    requiredItem?: string;
    requiredScore?: number;
    x?: number;
    y?: number;
  }): void {
    this.paused = true;
    this.setChoicePopupVisible(true);
    const name = encounter.animalName ?? 'Wild animal';
    const requiredItem = getItem(encounter.requiredItem ?? '')?.name ?? encounter.requiredItem;
    const requirement = [
      requiredItem ? `Requires ${requiredItem}` : '',
      encounter.requiredScore ? `${encounter.requiredScore} score` : '',
    ]
      .filter(Boolean)
      .join(' and ');
    this.villageShopPopup.show(
      `Tame ${name}?`,
      [
        {
          id: 'tame',
          title: 'Offer the lead',
          description: requirement || 'Try to earn its trust.',
        },
        {
          id: 'leave',
          title: 'Leave it wild',
          description: 'Step back without consuming anything.',
        },
      ],
      (id) => {
        if (id === 'tame') {
          const result = this.snakeGame.attemptTameAnimal(encounter.animalId);
          const world = this.tileToWorld(
            encounter.x !== undefined && encounter.y !== undefined
              ? { x: encounter.x, y: encounter.y }
              : this.snakeGame.getSnakeBody()[0],
          );
          if (result.ok) {
            this.juice.animalTamed(world.x, world.y, result.companion?.type ?? 'animal');
          } else {
            this.juice.animalHuntFail(world.x, world.y);
          }
          this.showQuestHintPopup(
            result.message ?? 'Unavailable.',
            result.ok ? '#5dd6a2' : '#ff8f8f',
          );
          this.skillTree.getOverlay().refresh();
        }
        this.resumeGameplayAfterModal();
      },
    );
  }

  private resumeGameplayAfterModal(): void {
    const context = this.actorInteractionContext;
    this.actorInteractionContext = null;
    if (context)
      void this.gameConnection.send({
        type: 'actorAction',
        action: 'close',
        ...context,
        playerId: this.snakeGame.getLocalPlayerId(),
      });
    this.paused = false;
    getDebugBus()?.setRunPhase('playing');
    this.skillTree.hideOverlay();
    this.updateHouseAmbience();
    this.isDirty = true;
  }

  private hideSaveUI(): void {
    this.setFlag('ui.suppressHud', true);
    this.saveUI.updateVisibility();
  }

  private tickFreakYouPortalFx(): void {
    const portal = this.getFlag<{
      roomId: string;
      x: number;
      y: number;
      durationMs?: number;
      sceneStartedAtMs?: number;
    }>('ui.freakYouPortal');
    if (!portal) {
      return;
    }
    if (typeof portal.sceneStartedAtMs !== 'number') {
      this.setFlag('ui.freakYouPortal', {
        ...portal,
        sceneStartedAtMs: this.time.now,
      });
      return;
    }
    const duration = Math.max(1, portal.durationMs ?? 3500);
    if (this.time.now - portal.sceneStartedAtMs > duration) {
      this.setFlag('ui.freakYouPortal', undefined);
    }
  }

  private drawFreakYouPortalFx(roomId: string): void {
    const portal = this.getFlag<{
      roomId: string;
      x: number;
      y: number;
      durationMs?: number;
      sceneStartedAtMs?: number;
    }>('ui.freakYouPortal');
    if (!portal || portal.roomId !== roomId) {
      return;
    }
    const startedAt = portal.sceneStartedAtMs ?? this.time.now;
    const duration = Math.max(1, portal.durationMs ?? 3500);
    const progress = Math.max(0, Math.min(1, (this.time.now - startedAt) / duration));
    const pulse = 1 + Math.sin(this.time.now / 80) * 0.16;
    const world = this.tileToWorldInRoom({ x: portal.x, y: portal.y }, roomId);
    const cx = world.x + this.grid.cell / 2;
    const cy = world.y + this.grid.cell / 2;
    const radius = this.grid.cell * (2.1 + progress * 1.6) * pulse;
    this.graphics.lineStyle(4, 0xff3bff, 0.82 * (1 - progress * 0.3));
    this.graphics.strokeCircle(cx, cy, radius);
    this.graphics.lineStyle(2, 0x5dd6ff, 0.72 * (1 - progress * 0.2));
    this.graphics.strokeCircle(cx, cy, radius * 0.58);
    this.graphics.fillStyle(0x1a061f, 0.28 * (1 - progress));
    this.graphics.fillCircle(cx, cy, radius * 0.44);
  }

  private tryInteractQuestTarget(): boolean {
    if (this.paused || this.offeredQuest) {
      return false;
    }
    const interaction = this.snakeGame.getNearbyQuestInteraction();
    if (!interaction) {
      return false;
    }
    if (interaction.kind === 'choice') {
      this.paused = true;
      this.setChoicePopupVisible(true);
      this.villageShopPopup.show(interaction.title, interaction.options, async (id) => {
        const response = await this.gameConnection.send({
          type: 'worldInteraction',
          action: 'quest-target',
          optionId: id,
          playerId: this.snakeGame.getLocalPlayerId(),
        });
        const result = response.questInteractionResult;
        if (!result) return;
        this.paused = false;
        if (result.message) {
          this.showQuestHintPopup(result.message, result.failed ? '#ff6b6b' : '#9ad1ff');
        }
        if (result.completed) {
          this.juice.questCompleted();
          this.applyPendingQuestCosmeticRewards();
        }
        this.applyEquipmentEffects();
        this.isDirty = true;
      });
      return true;
    }
    this.showQuestDialogue(
      interaction.title,
      interaction.pages,
      {
        onClose: async () => {
          const response = await this.gameConnection.send({
            type: 'worldInteraction',
            action: 'quest-target',
            playerId: this.snakeGame.getLocalPlayerId(),
          });
          const result = response.questInteractionResult;
          if (!result) return;
          if (result.message) {
            this.showQuestHintPopup(result.message, '#9ad1ff');
          }
          this.closeQuestPopup();
        },
      },
      { closeLabel: interaction.closeLabel ?? 'Close' },
    );
    return true;
  }

  private async tryInteractQuestGiver(): Promise<boolean> {
    if (this.paused || this.offeredQuest) {
      return false;
    }
    const room = this.snakeGame.getCurrentRoom();
    const giver = room.questGiver;
    if (!giver) {
      return false;
    }
    const local = this.getHeadLocalPosition();
    if (!local) {
      return false;
    }
    const dist = Math.abs(local.x - giver.x) + Math.abs(local.y - giver.y);
    if (dist > 1) {
      return false;
    }
    const disposition = this.snakeGame.getNpcDisposition(room.id);
    if (disposition.hostility === 'hostile') {
      return true;
    }
    const giverName = giver.name ?? 'Quest Giver';
    const speaker = { portraitId: giver.portraitId };

    if (room.cave?.templateId === 'caveDweller') {
      const response = await this.gameConnection.send({
        type: 'worldInteraction',
        action: 'cave-gift',
        playerId: this.snakeGame.getLocalPlayerId(),
      });
      const result = response.caveGift;
      if (!result) return true;
      this.showQuestDialogue(
        giverName,
        result.pages.length > 0
          ? result.pages
          : ['The cave dweller listens to the stone, then shakes their head. Nothing answers.'],
        {
          onClose: () => {
            this.closeQuestPopup();
            if (result.state === 'available') {
              this.applyEquipmentEffects();
              this.isDirty = true;
            }
          },
        },
        {
          closeLabel: result.state === 'available' ? 'Take Gift' : 'Close',
        },
        speaker,
      );
      return true;
    }

    const response = await this.gameConnection.send({
      type: 'worldInteraction',
      action: 'quest-giver',
      playerId: this.snakeGame.getLocalPlayerId(),
    });
    const request = response.questRequest;
    if (!request) return true;

    if (request.state === 'available' && request.quest) {
      const quest = request.quest;
      const dialogue = getQuestDialogue(request.quest);
      this.juice.questOffered();
      this.showQuestDialogue(
        giverName,
        dialogue.pages,
        {
          onAccept: async () => {
            const accepted = await this.gameConnection.send({
              type: 'questDecision',
              action: 'accept',
              questId: quest.id,
              playerId: this.snakeGame.getLocalPlayerId(),
            });
            if (accepted.ok) this.juice.questAccepted();
            if (accepted.ok) {
              this.isDirty = true;
              if (!this.sceneClient) this.applyPendingQuestCosmeticRewards();
            }
            this.closeQuestPopup();
          },
          onReject: async () => {
            this.juice.questRejected();
            await this.gameConnection.send({
              type: 'questDecision',
              action: 'reject',
              questId: quest.id,
              playerId: this.snakeGame.getLocalPlayerId(),
            });
            await this.handleNpcInsult(room.id, giverName, giver.portraitId);
          },
        },
        {
          acceptLabel: i18n.getCommon('quest.accept'),
          rejectLabel: i18n.getCommon('quest.refuse'),
          nextLabel: 'Next',
        },
        speaker,
      );
      return true;
    }

    if (request.state === 'active' && request.quest) {
      const dialogue = getQuestDialogue(request.quest);
      this.showQuestDialogue(
        giverName,
        [
          ...dialogue.pages.slice(0, 1),
          `${i18n.getFeatureString('alreadyCarriesThis')} ${request.quest.label}. Finish it, then come slither back to me.`,
        ],
        {
          onClose: () => this.closeQuestPopup(),
        },
        {
          closeLabel: 'Close',
        },
        speaker,
      );
      return true;
    }

    if (request.state === 'completed' && request.quest) {
      this.showQuestDialogue(
        giverName,
        [
          `${i18n.getFeatureString('taskAlreadyDone')} ${request.quest.label}.`,
          'Come back when the tunnels have another favor to ask of your scales.',
        ],
        {
          onClose: () => this.closeQuestPopup(),
        },
        {
          closeLabel: 'Close',
        },
        speaker,
      );
      return true;
    }

    this.showQuestHintPopup('No quests right now');
    return true;
  }

  private tryInteractMcDonaldsCashier(): boolean {
    if (this.paused || this.offeredQuest || this.choicePopupVisible) {
      return false;
    }
    const room = this.snakeGame.getCurrentRoom();
    const mc = room.snakeMcDonalds;
    if (!mc) {
      return false;
    }
    if (this.distanceFromHeadToLocal(mc.cashier) > 1) {
      return false;
    }

    this.openMcDonaldsMenu(mc);
    return true;
  }

  private tryInteractArcadeCabinet(): boolean {
    if (
      this.paused ||
      this.offeredQuest ||
      this.choicePopupVisible ||
      this.arcadeSnakeRenderer?.isOpen()
    ) {
      return false;
    }
    const room = this.snakeGame.getCurrentRoom();
    const mc = room.snakeMcDonalds;
    if (mc && this.distanceFromHeadToLocal(mc.arcade) <= 1) {
      this.openArcadeSnakeMenu('mcdonalds');
      return true;
    }
    if (room.layer?.templateId === 'abandonedArcade' && this.isNearTile('Z')) {
      this.openArcadeSnakeMenu('abandoned');
      return true;
    }
    if (this.isInHouse() && this.arcadeSnakeSaveData.hasHomeCabinet && this.isNearTile('Z')) {
      this.openArcadeSnakeMenu('home');
      return true;
    }
    return false;
  }

  private openArcadeSnakeMenu(context: 'mcdonalds' | 'home' | 'abandoned'): void {
    if (this.sceneClient) {
      this.showQuestHintPopup('Home arcade play is unavailable on this server.', '#ffcf70');
      return;
    }
    this.paused = true;
    this.hideSaveUI();
    this.skillTree.hideOverlay();
    const options: NormalizedChoiceOption[] = [
      {
        id: 'play',
        title: 'Play',
        description: `Start a run. ${getPrimaryBindingLabelForDisplay('move.up', this.inputModeManager.getMode())}/${getPrimaryBindingLabelForDisplay('move.down', this.inputModeManager.getMode())}/${getPrimaryBindingLabelForDisplay('move.left', this.inputModeManager.getMode())}/${getPrimaryBindingLabelForDisplay('move.right', this.inputModeManager.getMode())} move; ${getPrimaryBindingLabelForDisplay('menu.pause', this.inputModeManager.getMode())} pauses; ${getPrimaryBindingLabelForDisplay('back.cancel', this.inputModeManager.getMode())} quits.`,
      },
      {
        id: 'stats',
        title: 'Stats',
        description: 'Inspect the machine damage and your extremely important arcade career.',
      },
    ];
    if (context === 'mcdonalds' && !this.arcadeSnakeSaveData.hasHomeCabinet) {
      options.push({
        id: 'buy-home',
        title:
          this.score >= 200
            ? 'Buy Home Arcade Cabinet - 200 score'
            : 'Buy Home Arcade Cabinet - Need 200 score',
        description: 'Put a functional cabinet in the player home.',
      });
    }
    options.push({ id: 'leave', title: 'Leave', description: 'Step away from the cabinet.' });
    this.villageShopPopup.show('Snake for the Modern Snake', options, (id) => {
      if (id === 'play') {
        this.startArcadeSnakeRun();
        return;
      }
      if (id === 'stats') {
        this.showArcadeSnakeStats(context);
        return;
      }
      if (id === 'buy-home') {
        const result = purchaseHomeArcadeCabinet(this.arcadeSnakeSaveData, this.score);
        if (!result.ok) {
          this.showQuestHintPopup(
            this.arcadeSnakeSaveData.hasHomeCabinet
              ? 'You already own the home cabinet.'
              : 'Need 200 score.',
            '#ff6b6b',
          );
        } else {
          this.addScoreDirect(result.score - this.score);
          this.ensureHomeArcadeCabinet();
          this.persistSessionProgress();
          this.showQuestHintPopup('Home arcade cabinet purchased.', '#5dd6a2');
          this.juice.perkPurchased();
        }
        this.openArcadeSnakeMenu(context);
        return;
      }
      this.closeVillageShop();
    });
  }

  private showArcadeSnakeStats(context: 'mcdonalds' | 'home' | 'abandoned'): void {
    const stats = this.arcadeSnakeSaveData.stats;
    this.villageShopPopup.show(
      'Snake for the Modern Snake - Stats',
      [
        {
          id: 'back',
          title: 'Arcade Record',
          description: [
            `High Score: ${stats.highScore}`,
            `Lifetime Score: ${stats.lifetimeScore}`,
            `Times Played: ${stats.playCount}`,
            `Quests Completed: ${stats.questsCompleted}`,
            `Screen Loops: ${stats.totalLoops}`,
          ].join('\n'),
        },
      ],
      () => this.openArcadeSnakeMenu(context),
    );
  }

  private startArcadeSnakeRun(): void {
    if (this.sceneClient) return;
    this.villageShopPopup.hide();
    this.paused = true;
    this.hideSaveUI();
    this.juice.stopHouseAmbience();
    this.houseMusicActive = false;
    this.arcadeSnakeRenderer?.destroy();
    this.arcadeSnakeRenderer = new ArcadeSnakeRenderer(this, {
      saveData: this.arcadeSnakeSaveData,
      hatName: this.snakeCosmetics.activeHat ?? 'None',
      onBankScore: (payout) => {
        if (payout > 0) {
          this.addScoreDirect(payout);
          this.currentSnapshot = this.gameSession.refreshSnapshot();
          this.persistSessionProgress();
          this.isDirty = true;
        }
      },
      onRunStarted: () => {
        this.recordAchievementEvent({ type: 'arcade:played' });
      },
      onBlueScreen: () => {
        this.recordAchievementEvent({ type: 'arcade:blueScreen' });
      },
      onSaveDataChanged: (save) => {
        this.arcadeSnakeSaveData = normalizeArcadeSnakeSaveData(save);
        this.persistSessionProgress();
      },
      onClose: () => {
        this.arcadeSnakeRenderer = null;
        this.resumeGameplayAfterModal();
      },
      playEffect: (effect) => {
        this.juice.arcadeEffect(effect);
        if (['apple', 'golden', 'scurry', 'barrier', 'quest', 'level'].includes(effect)) {
          this.playControllerFeedback('reward');
        } else if (effect === 'input-lost' || effect === 'input-rejected') {
          this.playControllerFeedback('error');
        } else if (effect === 'blue-screen' || effect === 'dennis') {
          this.playControllerFeedback('impact');
        } else if (effect === 'game-over') {
          this.playControllerFeedback('death');
        }
      },
      setMusicState: (state) => this.juice.setArcadeMusicState(state),
      setDennisBossMusic: (active) => {
        if (active) {
          this.juice.startBossMusic('freak-dennis');
        } else {
          this.juice.stopBossMusic();
        }
      },
    });
    this.arcadeSnakeRenderer.setInputMode(this.inputModeManager.getMode());
    this.arcadeSnakeRenderer.startRun();
  }

  private ensureHomeArcadeCabinet(): void {
    if (this.sceneClient) return;
    if (!this.arcadeSnakeSaveData.hasHomeCabinet || !this.snakeGame) return;
    const position = this.snakeGame.placeHomeArcadeCabinet();
    if (position) this.snakeRenderer?.markStaticRoomDirty('0,-1,0');
  }

  private isNearTile(symbol: string): boolean {
    const local = this.getHeadLocalPosition();
    if (!local) return false;
    const room = this.snakeGame.getCurrentRoom();
    for (let y = Math.max(0, local.y - 1); y <= Math.min(this.grid.rows - 1, local.y + 1); y++) {
      for (let x = Math.max(0, local.x - 1); x <= Math.min(this.grid.cols - 1, local.x + 1); x++) {
        if (Math.abs(local.x - x) + Math.abs(local.y - y) <= 1 && room.layout[y]?.[x] === symbol) {
          return true;
        }
      }
    }
    return false;
  }

  private openMcDonaldsMenu(mc: McDonaldsData): void {
    this.paused = true;
    this.skillTree.hideOverlay();

    const restaurant = getRestaurantDefinition('snake-mcdonalds');
    const purchaseOptions = restaurant.purchaseOffers.map((offer) =>
      this.createRestaurantPurchaseOption(offer),
    );
    const foodOptions = restaurant.food.map((food) => this.createRestaurantEatOption(food));

    const options: NormalizedChoiceOption[] = [
      ...purchaseOptions,
      ...foodOptions,
      {
        id: 'leave',
        title: 'Leave',
        description: 'Slither away.',
      },
    ];

    this.villageShopPopup.show(`${mc.cashier.name}'s Counter`, options, (id) => {
      this.handleMcDonaldsChoice(id, mc);
    });
  }

  private createRestaurantPurchaseOption(offer: RestaurantPurchaseOffer): NormalizedChoiceOption {
    const owned = offer.itemIds
      .map((itemId) => {
        const food = getRestaurantFoodDefinition(itemId);
        if (!food || this.snakeGame.getInventory().getItemCount(itemId) <= 0) return null;
        return `(Already have ${food.name.toLowerCase().replace(/\n/g, ' ')})`;
      })
      .filter((label): label is string => Boolean(label));
    return {
      id: offer.id,
      title: `${offer.title} - ${offer.priceScore} score`,
      description: `${this.describeRestaurantPurchaseReward(offer)} ${owned.join(' ')}`.trim(),
    };
  }

  private createRestaurantEatOption(food: RestaurantFoodDefinition): NormalizedChoiceOption {
    const owned = this.snakeGame.getInventory().getItemCount(food.id) > 0;
    return {
      id: `eat:${food.id}`,
      title: food.name,
      description: `Consume for ${this.describeRestaurantReward(food)}. ${
        owned ? 'In inventory.' : 'Not owned.'
      }`,
    };
  }

  private describeRestaurantPurchaseReward(offer: RestaurantPurchaseOffer): string {
    const foods = offer.itemIds
      .map((itemId) => getRestaurantFoodDefinition(itemId))
      .filter((food): food is RestaurantFoodDefinition => Boolean(food));
    if (foods.length === 2 && this.haveSameRestaurantReward(foods[0], foods[1])) {
      return `Both items. ${this.describeRestaurantReward(foods[0])} each.`;
    }
    return foods.map((food) => this.describeRestaurantReward(food)).join(' + ');
  }

  private haveSameRestaurantReward(
    a: RestaurantFoodDefinition,
    b: RestaurantFoodDefinition,
  ): boolean {
    return (
      a.reward.lengthGained === b.reward.lengthGained &&
      a.reward.invulnerabilityTicks === b.reward.invulnerabilityTicks
    );
  }

  private describeRestaurantReward(food: RestaurantFoodDefinition): string {
    return `+${food.reward.lengthGained} length, ${this.formatRestaurantInvulnerability(food.reward.invulnerabilityTicks)} invulnerability`;
  }

  private formatRestaurantInvulnerability(ticks: number): string {
    if (ticks === 300) return '30 seconds';
    if (ticks === 600) return '1 minute';
    if (ticks % 600 === 0) return `${ticks / 600} minutes`;
    return `${ticks} ticks`;
  }

  private handleMcDonaldsChoice(
    id: string,
    mc: NonNullable<ReturnType<SnakeGame['getCurrentRoom']>['snakeMcDonalds']>,
  ): void {
    if (id === 'leave') {
      this.closeVillageShop();
      return;
    }

    const restaurant = getRestaurantDefinition('snake-mcdonalds');
    const offer = restaurant.purchaseOffers.find((entry) => entry.id === id);
    if (offer) {
      this.handleRestaurantPurchase(offer, () => this.openMcDonaldsMenu(mc));
      return;
    }

    if (id.startsWith('eat:')) {
      const itemId = id.slice('eat:'.length);
      if (isRestaurantFoodItemId(itemId)) {
        this.handleRestaurantFoodConsumption(itemId, () => this.openMcDonaldsMenu(mc));
      } else {
        this.closeVillageShop();
      }
      return;
    }

    this.closeVillageShop();
  }

  private handleRestaurantPurchase(offer: RestaurantPurchaseOffer, reopen: () => void): void {
    if (this.score < offer.priceScore) {
      this.showQuestHintPopup(`You don't have ${offer.priceScore} score.`, '#ff6b6b');
      reopen();
      return;
    }
    this.addScoreDirect(-offer.priceScore);
    const inventory = this.snakeGame.getInventory();
    for (const itemId of offer.itemIds) {
      inventory.addItem(itemId, 1);
    }
    this.showQuestHintPopup(offer.successMessage, '#5dd6a2');
    this.juice.perkPurchased();
    reopen();
  }

  private handleRestaurantFoodConsumption(itemId: string, reopen: () => void): void {
    const food = getRestaurantFoodDefinition(itemId);
    const result =
      food?.restaurantId === 'snake-canes'
        ? this.snakeGame.consumeSnakeCanesFood(itemId)
        : this.snakeGame.consumeMcDonaldsFood(itemId);
    if (result.success) {
      this.recordAchievementEvent({ type: 'item:consumed', itemId });
      this.showQuestHintPopup(result.message, '#5dd6a2');
      this.juice.appleChomp(0, 0, 2);
    } else {
      this.showQuestHintPopup(result.message, '#ff6b6b');
    }
    reopen();
  }

  private tryInteractMcDonaldsToilet(): boolean {
    if (this.paused || this.offeredQuest || this.choicePopupVisible) {
      return false;
    }
    const room = this.snakeGame.getCurrentRoom();
    const mc = room.snakeMcDonalds;
    if (!mc) {
      return false;
    }
    if (this.distanceFromHeadToLocal(mc.toilet) > 1) {
      return false;
    }

    this.juice.toiletFlush();
    this.snakeGame.flushToilet();

    this.showQuestHintPopup('The toilet gurgles and flushes. It sounds very satisfied.', '#9ad1ff');
    return true;
  }

  private tryInteractSnakeCanesCashier(): boolean {
    if (
      this.paused ||
      this.offeredQuest ||
      this.choicePopupVisible ||
      this.comboSpinner?.isVisible()
    ) {
      return false;
    }
    const room = this.snakeGame.getCurrentRoom();
    const sc = room.snakeCanes;
    if (!sc) {
      return false;
    }
    if (this.distanceFromHeadToLocal(sc.cashier) > 1) {
      return false;
    }

    this.openSnakeCanesSpinner(sc);
    return true;
  }

  private openSnakeCanesSpinner(sc: SnakeCanesData): void {
    this.paused = true;
    this.skillTree.hideOverlay();

    // Opening dialogue
    const openingLines = [
      "Welcome to Snake Cane's.",
      'You hungry?',
      "Let's see what fate has in store.",
      'Time for the combo spinner.',
    ];
    const openingLine = openingLines[Math.floor(Math.random() * openingLines.length)]!;
    this.showQuestHintPopup(openingLine, '#ff8c42');

    // Start spinner after a brief delay
    const centerX = this.scale.width / 2;
    const centerY = this.scale.height / 2 - 40;
    const radius = Math.min(120, Math.floor(this.scale.width / 6));

    if (!this.comboSpinner) {
      this.comboSpinner = new ComboSpinner(this, centerX, centerY, radius);
    }

    const entries: import('../ui/comboSpinner.js').ComboSpinnerEntry[] = getRestaurantDefinition(
      'snake-canes',
    ).food.map((food) => ({
      id: food.id,
      label: food.spinner?.label ?? food.name,
      color: food.spinner?.color ?? '#ff8c42',
      textColor: food.spinner?.textColor ?? '#ffffff',
    }));

    this.comboSpinner.spin(entries, (entry) => {
      this.handleSnakeCanesResult(entry, sc);
    });
  }

  private handleSnakeCanesResult(
    entry: import('../ui/comboSpinner.js').ComboSpinnerEntry,
    sc: SnakeCanesData,
  ): void {
    void sc;
    const inventory = this.snakeGame.getInventory();
    const item = getItem(entry.id);

    if (!item) {
      this.showQuestHintPopup('Something went wrong with the spinner...', '#ff6b6b');
      this.closeSnakeCanesSpinner();
      return;
    }

    inventory.addItem(entry.id, 1);

    // Show received popup
    this.showQuestHintPopup(`You received: ${item.name}!`, '#5dd6a2');
    this.juice.perkPurchased();

    // Closing dialogue (delayed so it doesn't overlap with the received popup)
    const closingLines = [
      'Enjoy.',
      'Come back soon.',
      "That's a good one.",
      "Can't argue with the spinner.",
      'The wheel never lies.',
    ];
    const closingLine = closingLines[Math.floor(Math.random() * closingLines.length)]!;
    this.time.delayedCall(1200, () => {
      if (!this.paused) {
        this.showQuestHintPopup(closingLine, '#ff8c42');
      }
    });

    this.closeSnakeCanesSpinner();
  }

  private closeSnakeCanesSpinner(): void {
    this.comboSpinner?.hide();
    this.paused = false;
  }

  private async tryInteractFrontierRemains(): Promise<boolean> {
    const position = this.getHeadLocalInCurrentRoom();
    if (!position || this.paused || this.choicePopupVisible) return false;
    const roomId = this.snakeGame.getCurrentRoom().id;
    const actor = this.snakeGame
      .getActorSystem()
      .registry.getByRoom(roomId, true)
      .find(
        (candidate) =>
          candidate.remains &&
          candidate.presence &&
          Math.abs(candidate.presence.position.x - position.x) +
            Math.abs(candidate.presence.position.y - position.y) <=
            1,
      );
    if (!actor?.remains) return false;
    this.paused = true;
    const result = await this.beginActorInteraction(actor.id, false);
    if (!result.ok) {
      this.resumeGameplayAfterModal();
      return true;
    }
    const remains = actor.remains;
    this.setChoicePopupVisible(true);
    this.villageShopPopup.show(
      remains.kind === 'grave'
        ? `Here lies ${actor.displayName}`
        : `${actor.displayName} — deceased`,
      [
        ...(remains.kind === 'body'
          ? [
              {
                id: 'loot-remains',
                title: 'Loot body',
                description: `${remains.score} score and ${Object.keys(remains.inventory).length} kinds of possessions.`,
                disabled: remains.score === 0 && Object.keys(remains.inventory).length === 0,
              },
              { id: 'eat-remains', title: 'Eat body', description: 'Consume the remains.' },
              { id: 'bury-remains', title: 'Bury body', description: 'Leave a grave.' },
            ]
          : []),
        { id: 'leave', title: 'Leave', description: 'Move on.' },
      ],
      async (id) => {
        if (id === 'loot-remains' || id === 'eat-remains' || id === 'bury-remains') {
          const outcome = await this.actorIntent(id);
          if (outcome.ok && outcome.message) this.showQuestHintPopup(outcome.message, '#fff1bd');
        }
        this.resumeGameplayAfterModal();
      },
    );
    return true;
  }

  private tryInteractRelationshipNpc(): boolean {
    if (this.paused || this.offeredQuest || this.choicePopupVisible) {
      return false;
    }
    // Ensure scenery-backed NPC actors are materialized before looking up verbs.
    this.snakeGame.getActorsInCurrentRoom();
    const profile = this.getNearbyRelationshipProfile();
    if (!profile) {
      return false;
    }
    this.showRelationshipRoot(profile);
    return true;
  }

  private tryInteractMolemanDigSite(): boolean {
    if (this.paused || this.offeredQuest || this.choicePopupVisible || this.archaeologySession) {
      return false;
    }
    const room = this.snakeGame.getCurrentRoom();
    const digSite = room.molemanDigSite;
    if (!digSite || this.distanceFromHeadToLocal(digSite.foreman) > 2) {
      return false;
    }
    this.snakeGame.getActorsInCurrentRoom();
    if (!this.canUseMolemanForeman(room)) return false;
    this.openMolemanInteractionMenu(room);
    return true;
  }

  private tryInteractBulletTrain(): boolean {
    if (this.paused || this.offeredQuest || this.choicePopupVisible) {
      return false;
    }
    const room = this.snakeGame.getCurrentRoom();
    const station = room.bulletTrainStation;
    if (!station || station.used) {
      this.bulletTrainPromptVisible = false;
      // If station is used, allow the snake to move again
      if (this.bulletTrainStationActive) {
        this.bulletTrainStationActive = false;
        this.paused = false;
      }
      return false;
    }
    const local = this.getHeadLocalPosition();
    if (!local) {
      this.bulletTrainPromptVisible = false;
      return false;
    }
    // Check if the snake head is on or adjacent to the entrance tile
    const dist = Math.abs(local.x - station.entranceX) + Math.abs(local.y - station.entranceY);

    // If near the station, pause the snake and show the prompt
    if (dist <= 1) {
      if (this.sceneClient) {
        this.showQuestHintPopup('Transit rides are unavailable on this server.', '#ffcf70');
        return true;
      }
      // Pause the snake so it stops moving at the station (house-like behavior)
      this.bulletTrainStationActive = true;
      this.paused = true;

      // Show prompt when near but not yet interacting
      if (!this.bulletTrainPromptVisible) {
        this.bulletTrainPromptVisible = true;
        this.showBulletTrainPrompt(station);
      }

      // If already showing prompt, opening destination selection
      this.openBulletTrainDestinationMenu(station);
      return true;
    }

    // If the snake moved away from the station, unpause and resume movement
    if (this.bulletTrainStationActive) {
      this.bulletTrainStationActive = false;
      this.bulletTrainPromptVisible = false;
      this.hideBulletTrainPrompt();
      this.paused = false;
    }

    return false;
  }

  /** Show a floating prompt when the player is near the bullet train station. */
  private showBulletTrainPrompt(station: BulletTrainStation): void {
    const cell = this.grid.cell;
    const worldX = (station.entranceX + 0.5) * cell;
    const worldY = (station.entranceY - 0.5) * cell;

    // Create floating prompt text
    const promptText = i18n.getBulletTrain('boardTrain') ?? 'BOARD TRAIN';
    this.bulletTrainPromptText = this.add
      .text(worldX, worldY, promptText, {
        fontFamily: 'monospace',
        fontSize: `${cell * 0.4}px`,
        color: '#f8a0c2',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(100)
      .setScrollFactor(0);

    // Animate the prompt
    this.tweens.add({
      targets: this.bulletTrainPromptText,
      alpha: 0.5,
      duration: 400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  /** Hide the floating bullet train prompt. */
  private hideBulletTrainPrompt(): void {
    if (this.bulletTrainPromptText) {
      this.tweens.add({
        targets: this.bulletTrainPromptText,
        alpha: 0,
        duration: 200,
        onComplete: () => {
          this.bulletTrainPromptText?.destroy();
          this.bulletTrainPromptText = null;
        },
      });
    }
    this.bulletTrainPromptVisible = false;
  }

  /** Open a destination selection menu for the bullet train. */
  private openBulletTrainDestinationMenu(station: BulletTrainStation): void {
    const destinations = this.snakeGame.getBulletTrainDestinations(station.stationId);
    if (destinations.length === 0) {
      this.showQuestHintPopup('No destinations available.', '#ff6b6b');
      this.hideBulletTrainPrompt();
      return;
    }

    // Build choice options with coordinates
    const options: NormalizedChoiceOption[] = destinations.map((dest, index) => {
      const coordStr = dest.coordinates ?? '???';
      return {
        id: `dest-${index}`,
        title: `${dest.displayName} [${coordStr}]`,
        description: dest.arrivalFlavor,
      };
    });

    // Add a "Go back" option
    options.push({
      id: 'cancel',
      title: 'Go Back',
      description: 'Stay at this station.',
    });

    this.paused = true;
    this.skillTree.hideOverlay();
    this.villageShopPopup.show('Jade Peak Express', options, (selectedId) => {
      if (selectedId === 'cancel') {
        this.paused = false;
        this.hideBulletTrainPrompt();
        return;
      }

      const destIndex = parseInt(selectedId.replace('dest-', ''), 10);
      const chosen = destinations[destIndex];
      if (!chosen) {
        this.showQuestHintPopup('Invalid destination.', '#ff6b6b');
        this.paused = false;
        return;
      }

      this.hideBulletTrainPrompt();
      this.startBulletTrainRide(station, chosen);
    });
  }

  /** Start the bullet train ride to a specific destination. */
  private startBulletTrainRide(
    station: BulletTrainStation,
    chosen: {
      roomId: string;
      exitX: number;
      exitY: number;
      arrivalFlavor: string;
      displayName: string;
      weight: number;
      coordinates?: string;
    },
  ): void {
    // Create journey
    const journey = this.snakeGame.createBulletTrainJourney(
      this.snakeGame.getCurrentRoom().id,
      chosen.roomId,
    );
    if (!journey) {
      this.showQuestHintPopup('The train is not ready.', '#ff6b6b');
      this.paused = false;
      return;
    }
    const zonesTraveled = this.getBulletTrainZoneDistance(
      journey.stationRoomId,
      journey.destinationRoomId,
    );
    this.achievementTrainZonesTraveled = Math.max(
      this.achievementTrainZonesTraveled,
      Number(this.getFlag<number>('achievement.trainZonesTraveled') ?? 0),
      zonesTraveled,
    );
    this.setFlag('achievement.trainZonesTraveled', this.achievementTrainZonesTraveled);
    this.handleAchievementUnlocks(
      this.achievementManager.evaluateSnapshot(this.createAchievementSnapshot()),
    );

    // Set the journey flag
    this.setFlag('bulletTrain.journey', journey);
    this.snakeGame.markBulletTrainStationUsed(this.snakeGame.getCurrentRoom().id);

    // Pause the game so the snake doesn't move during the ride
    // We keep the scene running so tweens and time-based animations work
    this.paused = true;

    // Play departure juice
    const entranceWorld = this.tileToWorld({
      x:
        station.entranceX +
        this.parseRoomCoordinates(this.snakeGame.getCurrentRoom().id)[0] * this.grid.cols,
      y:
        station.entranceY +
        this.parseRoomCoordinates(this.snakeGame.getCurrentRoom().id)[1] * this.grid.rows,
    });
    this.juice.bulletTrainDepart(entranceWorld.x, entranceWorld.y);

    // Show departure announcement with destination name and coordinates
    const coordStr = chosen.coordinates ?? '';
    const departureMsg =
      i18n.getBulletTrain('departureAnnouncement')?.replace('{destination}', chosen.displayName) ??
      `The Jade Peak Express departs for ${chosen.displayName}!`;
    const coordAnnouncement = coordStr ? ` → ${coordStr}` : '';
    this.showQuestHintPopup(`${departureMsg}${coordAnnouncement}`, '#f8a0c2');

    // Run the bullet train ride animation inline (avoids scene lifecycle issues)
    runBulletTrainRide(this, {
      journey,
      arrivalFlavor: chosen.arrivalFlavor,
      destinationRoomId: chosen.roomId,
      // The journey holds the arrival-safe exit (snapped off walls/water);
      // the menu entry still carries the nominal center tile.
      destinationExitX: journey.destinationExitX,
      destinationExitY: journey.destinationExitY,
      stationRoomId: journey.stationRoomId,
      destinationCoordinates: chosen.coordinates,
      onArrival: (arrivalData) => this.handleBulletTrainArrival(arrivalData),
    });
  }

  private getBulletTrainZoneDistance(stationRoomId: string, destinationRoomId: string): number {
    const [stationX = 0, stationY = 0, stationZ = 0] = this.parseRoomCoordinates(stationRoomId);
    const [destinationX = 0, destinationY = 0, destinationZ = 0] =
      this.parseRoomCoordinates(destinationRoomId);
    return (
      Math.abs(destinationX - stationX) +
      Math.abs(destinationY - stationY) +
      Math.abs(destinationZ - stationZ)
    );
  }

  private handleBulletTrainArrival(arrivalData: {
    destinationRoomId: string;
    destinationExitX: number;
    destinationExitY: number;
    arrivalFlavor: string;
    displayName?: string;
  }): void {
    // Teleport snake to destination
    this.snakeGame.moveToRoom(arrivalData.destinationRoomId, {
      x: arrivalData.destinationExitX,
      y: arrivalData.destinationExitY,
    });

    // Grant brief invincibility to avoid wall damage after teleport
    this.setFlag('fortitude.invulnerabilityTicks', 120); // ~2 seconds at 60fps

    // Clear the journey flag
    this.setFlag('bulletTrain.journey', undefined);

    // Show arrival flavor text (essential - always runs)
    this.showQuestHintPopup(arrivalData.arrivalFlavor, '#f8a0c2');

    // Try to play arrival juice effects, but don't let failures block the game
    try {
      const [destRoomX, destRoomY] = this.parseRoomCoordinates(arrivalData.destinationRoomId);
      const exitWorldX = destRoomX * this.grid.cols + arrivalData.destinationExitX;
      const exitWorldY = destRoomY * this.grid.rows + arrivalData.destinationExitY;
      this.juice.bulletTrainArrive(
        exitWorldX * this.grid.cell + this.grid.cell / 2,
        exitWorldY * this.grid.cell + this.grid.cell / 2,
      );
    } catch {
      // Juice effects failed (e.g., corrupted layers) - continue without them
    }

    // Resume the game (this must always run)
    this.paused = false;
    this.isDirty = true;
  }

  // === ROLLERCOASTER ===

  private drawRollercoasterStation(station: RollercoasterStation): void {
    const cell = this.grid.cell;
    const renderer = new RollercoasterRenderer(this.graphics, cell);
    renderer.drawStation(station, station.entranceX, station.entranceY);
  }

  private tryInteractRollercoaster(): boolean {
    if (this.paused || this.offeredQuest || this.choicePopupVisible) {
      return false;
    }
    const room = this.snakeGame.getCurrentRoom();
    const station = room.rollercoasterStation;
    if (!station || station.used) {
      this.rollercoasterPromptVisible = false;
      if (this.rollercoasterStationActive) {
        this.rollercoasterStationActive = false;
        this.paused = false;
      }
      return false;
    }
    const local = this.getHeadLocalPosition();
    if (!local) {
      this.rollercoasterPromptVisible = false;
      return false;
    }
    const dist = Math.abs(local.x - station.entranceX) + Math.abs(local.y - station.entranceY);

    if (dist <= 1) {
      if (this.sceneClient) {
        this.showQuestHintPopup('Transit rides are unavailable on this server.', '#ffcf70');
        return true;
      }
      this.rollercoasterStationActive = true;
      this.paused = true;

      if (!this.rollercoasterPromptVisible) {
        this.rollercoasterPromptVisible = true;
        this.showRollercoasterPrompt(station);
      }

      this.openRollercoasterDestinationMenu(station);
      return true;
    }

    if (this.rollercoasterStationActive) {
      this.rollercoasterStationActive = false;
      this.rollercoasterPromptVisible = false;
      this.hideRollercoasterPrompt();
      this.paused = false;
    }

    return false;
  }

  private showRollercoasterPrompt(station: RollercoasterStation): void {
    const cell = this.grid.cell;
    const worldX = (station.entranceX + 0.5) * cell;
    const worldY = (station.entranceY - 0.5) * cell;

    const promptText = i18n.getRollercoaster('boardCoaster') ?? '🎢 BOARD COASTER';
    this.rollercoasterPromptText = this.add
      .text(worldX, worldY, promptText, {
        fontFamily: 'monospace',
        fontSize: `${cell * 0.4}px`,
        color: '#ff6b44',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(100)
      .setScrollFactor(0);

    this.tweens.add({
      targets: this.rollercoasterPromptText,
      alpha: 0.5,
      duration: 400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private hideRollercoasterPrompt(): void {
    if (this.rollercoasterPromptText) {
      this.tweens.add({
        targets: this.rollercoasterPromptText,
        alpha: 0,
        duration: 200,
        onComplete: () => {
          this.rollercoasterPromptText?.destroy();
          this.rollercoasterPromptText = null;
        },
      });
    }
    this.rollercoasterPromptVisible = false;
  }

  private openRollercoasterDestinationMenu(station: RollercoasterStation): void {
    const destinations = this.snakeGame.getRollercoasterDestinations(station.stationId);
    if (destinations.length === 0) {
      this.showQuestHintPopup('No destinations available.', '#ff6b6b');
      this.hideRollercoasterPrompt();
      return;
    }

    const options: NormalizedChoiceOption[] = destinations.map((dest, index) => {
      const coordStr = dest.coordinates ?? '???';
      return {
        id: `dest-${index}`,
        title: `${dest.displayName} [${coordStr}]`,
        description: dest.arrivalFlavor,
      };
    });

    options.push({
      id: 'cancel',
      title: 'Go Back',
      description: 'Stay at this station.',
    });

    this.paused = true;
    this.skillTree.hideOverlay();
    this.villageShopPopup.show(station.stationName, options, (selectedId) => {
      if (selectedId === 'cancel') {
        this.paused = false;
        this.hideRollercoasterPrompt();
        return;
      }

      const destIndex = parseInt(selectedId.replace('dest-', ''), 10);
      const chosen = destinations[destIndex];
      if (!chosen) {
        this.showQuestHintPopup('Invalid destination.', '#ff6b6b');
        this.paused = false;
        return;
      }

      this.hideRollercoasterPrompt();
      this.startRollercoasterRide(station, chosen);
    });
  }

  private startRollercoasterRide(
    station: RollercoasterStation,
    chosen: {
      roomId: string;
      exitX: number;
      exitY: number;
      arrivalFlavor: string;
      displayName: string;
      weight: number;
      coordinates?: string;
    },
  ): void {
    const journey = this.snakeGame.createRollercoasterJourney(
      this.snakeGame.getCurrentRoom().id,
      chosen.roomId,
    );
    if (!journey) {
      this.showQuestHintPopup('The coaster is not ready.', '#ff6b6b');
      this.paused = false;
      return;
    }

    this.setFlag('rollercoaster.journey', journey);
    this.snakeGame.markRollercoasterStationUsed(this.snakeGame.getCurrentRoom().id);
    this.paused = true;

    const theme = station.theme;

    // Play departure juice
    const entranceWorld = this.tileToWorld({
      x:
        station.entranceX +
        this.parseRoomCoordinates(this.snakeGame.getCurrentRoom().id)[0] * this.grid.cols,
      y:
        station.entranceY +
        this.parseRoomCoordinates(this.snakeGame.getCurrentRoom().id)[1] * this.grid.rows,
    });
    this.juice.rollercoasterDepart(entranceWorld.x, entranceWorld.y);

    // Show departure announcement
    const coordStr = chosen.coordinates ?? '';
    const departureMsg =
      i18n
        .getRollercoaster('departureAnnouncement')
        ?.replace('{coasterName}', station.stationName)
        ?.replace('{destination}', chosen.displayName) ??
      `🎢 The ${station.stationName} departs for ${chosen.displayName}!`;
    const coordAnnouncement = coordStr ? ` → ${coordStr}` : '';
    this.showQuestHintPopup(`${departureMsg}${coordAnnouncement}`, '#ff6b44');

    // Run the rollercoaster ride animation inline
    runRollercoasterRide(this, {
      journey,
      arrivalFlavor: chosen.arrivalFlavor,
      destinationRoomId: chosen.roomId,
      // The journey holds the arrival-safe exit (snapped off walls/water);
      // the menu entry still carries the nominal center tile.
      destinationExitX: journey.destinationExitX,
      destinationExitY: journey.destinationExitY,
      stationRoomId: journey.stationRoomId,
      destinationCoordinates: chosen.coordinates,
      theme,
      onArrival: (arrivalData) => this.handleRollercoasterArrival(arrivalData),
    });
  }

  private handleRollercoasterArrival(arrivalData: {
    destinationRoomId: string;
    destinationExitX: number;
    destinationExitY: number;
    arrivalFlavor: string;
    displayName?: string;
    theme?: RollercoasterTheme;
  }): void {
    this.snakeGame.moveToRoom(arrivalData.destinationRoomId, {
      x: arrivalData.destinationExitX,
      y: arrivalData.destinationExitY,
    });

    this.setFlag('fortitude.invulnerabilityTicks', 120);
    this.setFlag('rollercoaster.journey', undefined);
    this.showQuestHintPopup(arrivalData.arrivalFlavor, '#ff6b44');

    try {
      const [destRoomX, destRoomY] = this.parseRoomCoordinates(arrivalData.destinationRoomId);
      const exitWorldX = destRoomX * this.grid.cols + arrivalData.destinationExitX;
      const exitWorldY = destRoomY * this.grid.rows + arrivalData.destinationExitY;
      this.juice.rollercoasterArrive(
        exitWorldX * this.grid.cell + this.grid.cell / 2,
        exitWorldY * this.grid.cell + this.grid.cell / 2,
      );
    } catch {
      // Juice effects failed - continue without them
    }

    this.paused = false;
    this.isDirty = true;
  }

  // === SUBWAY ===

  private drawSubwayStation(station: SubwayStation): void {
    const cell = this.grid.cell;
    const { entranceX, entranceY } = station;
    // Grate on the S tile.
    this.graphics.fillStyle(0x1a1a22, 0.9).fillRect(entranceX * cell, entranceY * cell, cell, cell);
    this.graphics.lineStyle(2, 0x7ec8ff, 0.8);
    for (let i = 0; i <= 4; i++) {
      const x = entranceX * cell + (i / 4) * cell;
      this.graphics.lineBetween(x, entranceY * cell + 3, x, (entranceY + 1) * cell - 3);
    }
    // Yellow edge ring.
    this.graphics.lineStyle(3, 0xd4a017, 0.9);
    this.graphics.strokeRect(entranceX * cell + 2, entranceY * cell + 2, cell - 4, cell - 4);
    // Line-color pylon on the tile north of the entrance.
    const colors: Record<SubwayStation['line'], number> = {
      red: 0xff4444,
      blue: 0x4488ff,
      green: 0x44cc66,
      purple: 0xaa66ff,
    };
    const px = entranceX * cell + cell / 2;
    const py = entranceY * cell - cell / 2;
    if (py >= 0)
      this.graphics.fillStyle(colors[station.line], 0.9).fillRect(px - 6, py - 6, 12, 12);
  }

  private tryInteractSubway(): boolean {
    if (this.paused || this.offeredQuest || this.choicePopupVisible) return false;
    const room = this.snakeGame.getCurrentRoom();
    const station = room.subway;
    if (!station) {
      if (this.subwayStationActive) {
        this.subwayStationActive = false;
        this.paused = false;
        this.hideSubwayPrompt();
      }
      return false;
    }
    const local = this.getHeadLocalPosition();
    if (!local) {
      this.subwayPromptVisible = false;
      return false;
    }
    const dist = Math.abs(local.x - station.entranceX) + Math.abs(local.y - station.entranceY);
    if (dist <= 1) {
      if (this.sceneClient) {
        this.showQuestHintPopup('Transit rides are unavailable on this server.', '#ffcf70');
        return true;
      }
      this.subwayStationActive = true;
      this.paused = true;
      if (!this.subwayPromptVisible) {
        this.subwayPromptVisible = true;
        this.showSubwayPrompt(station);
      }
      this.openSubwayDestinationMenu(station);
      return true;
    }
    if (this.subwayStationActive) {
      this.subwayStationActive = false;
      this.subwayPromptVisible = false;
      this.hideSubwayPrompt();
      this.paused = false;
    }
    return false;
  }

  private showSubwayPrompt(station: SubwayStation): void {
    const cell = this.grid.cell;
    const worldX = (station.entranceX + 0.5) * cell;
    const worldY = (station.entranceY - 0.5) * cell;
    this.subwayPromptText = this.add
      .text(worldX, worldY, '🚇 TAKE SUBWAY', {
        fontFamily: 'monospace',
        fontSize: `${cell * 0.4}px`,
        color: '#7ec8ff',
        fontStyle: 'bold',
      })
      .setOrigin(0.5)
      .setDepth(100)
      .setScrollFactor(0);
    this.tweens.add({
      targets: this.subwayPromptText,
      alpha: 0.5,
      duration: 400,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  private hideSubwayPrompt(): void {
    if (this.subwayPromptText) {
      this.tweens.add({
        targets: this.subwayPromptText,
        alpha: 0,
        duration: 200,
        onComplete: () => {
          this.subwayPromptText?.destroy();
          this.subwayPromptText = null;
        },
      });
    }
    this.subwayPromptVisible = false;
  }

  private openSubwayDestinationMenu(station: SubwayStation): void {
    const destinations = this.snakeGame.getSubwayDestinations(station.stationId);
    if (destinations.length === 0) {
      this.showQuestHintPopup('No destinations available.', '#ff6b6b');
      this.hideSubwayPrompt();
      return;
    }
    const options: NormalizedChoiceOption[] = destinations.map((dest, index) => ({
      id: `dest-${index}`,
      title: `${dest.displayName} [${dest.coordinates ?? '???'}]`,
      description: dest.arrivalFlavor,
    }));
    options.push({ id: 'cancel', title: 'Go Back', description: 'Stay at this station.' });
    this.paused = true;
    this.skillTree.hideOverlay();
    this.villageShopPopup.show(station.stationName, options, (selectedId) => {
      if (selectedId === 'cancel') {
        this.paused = false;
        this.hideSubwayPrompt();
        return;
      }
      const destIndex = parseInt(selectedId.replace('dest-', ''), 10);
      const chosen = destinations[destIndex];
      if (!chosen) {
        this.showQuestHintPopup('Invalid destination.', '#ff6b6b');
        this.paused = false;
        return;
      }
      this.hideSubwayPrompt();
      this.startSubwayRide(station, chosen);
    });
  }

  private startSubwayRide(
    station: SubwayStation,
    chosen: {
      roomId: string;
      exitX: number;
      exitY: number;
      arrivalFlavor: string;
      displayName: string;
      weight: number;
      coordinates?: string;
    },
  ): void {
    const journey = this.snakeGame.createSubwayJourney(
      this.snakeGame.getCurrentRoom().id,
      chosen.roomId,
    );
    if (!journey) {
      this.showQuestHintPopup('The train is not ready.', '#ff6b6b');
      this.paused = false;
      return;
    }
    this.setFlag('subway.journey', journey);
    this.paused = true;
    this.showQuestHintPopup(
      `🚇 The ${station.stationName} departs for ${chosen.displayName}!`,
      '#7ec8ff',
    );
    runSubwayRide(this, {
      journey,
      arrivalFlavor: chosen.arrivalFlavor,
      destinationRoomId: chosen.roomId,
      destinationExitX: journey.destinationExitX,
      destinationExitY: journey.destinationExitY,
      stationRoomId: journey.stationRoomId,
      destinationCoordinates: chosen.coordinates,
      onArrival: (arrivalData) => this.handleSubwayArrival(arrivalData),
    });
  }

  private handleSubwayArrival(arrivalData: {
    destinationRoomId: string;
    destinationExitX: number;
    destinationExitY: number;
    arrivalFlavor: string;
    displayName?: string;
  }): void {
    this.snakeGame.moveToRoom(arrivalData.destinationRoomId, {
      x: arrivalData.destinationExitX,
      y: arrivalData.destinationExitY,
    });
    this.setFlag('fortitude.invulnerabilityTicks', 120);
    this.setFlag('subway.journey', undefined);
    this.showQuestHintPopup(arrivalData.arrivalFlavor, '#7ec8ff');
    this.paused = false;
    this.isDirty = true;
  }

  private canUseMolemanForeman(room = this.snakeGame.getCurrentRoom()): boolean {
    if (!room.molemanDigSite) return false;
    const actorId = this.getMolemanRelationshipProfile(room).actorId;
    return Boolean(actorId && this.snakeGame.canInteractWithActor(actorId));
  }

  private openMolemanInteractionMenu(room = this.snakeGame.getCurrentRoom()): void {
    const digSite = room.molemanDigSite;
    if (!digSite || !this.canUseMolemanForeman(room)) {
      this.paused = false;
      return;
    }
    this.paused = true;
    this.skillTree.hideOverlay();
    const options: NormalizedChoiceOption[] = [
      {
        id: 'dig',
        title: tArchaeology('digWarningTitle'),
        description: tArchaeology('digDescription'),
      },
      {
        id: 'talk',
        title: tArchaeology('talkTitle'),
        description: tArchaeology('talkDescription'),
      },
      {
        id: 'leave',
        title: tArchaeology('leaveTitle'),
        description: tArchaeology('leaveDescription'),
      },
    ];
    this.villageShopPopup.show(digSite.foreman.name, options, (id) => {
      if (id === 'dig') {
        this.startMolemanExcavation(digSite.variantId);
        return;
      }
      if (id === 'talk' && this.canUseMolemanForeman(room)) {
        void this.showRelationshipRoot(this.getMolemanRelationshipProfile(room));
        return;
      }
      this.paused = false;
    });
  }

  private getMolemanRelationshipProfile(
    room = this.snakeGame.getCurrentRoom(),
  ): RelationshipCandidateProfile {
    const digSite = room.molemanDigSite;
    if (!digSite) {
      throw new Error('Moleman relationship profile requested without a dig site');
    }
    const foreman = digSite.foreman;
    return {
      id: `moleman:${room.id}:${foreman.id}`,
      actorId: `relationship:moleman:${room.id}:${foreman.id}`,
      displayName: foreman.name,
      species: 'moleman',
      portraitId: 'moleman-date',
      homeRoomId: room.id,
      factionId: 'hearthbound-remnant' as const,
      personality: 'deadpan' as const,
    };
  }

  private openMolemanArchaeologyCheat(): void {
    if (this.archaeologySession) {
      return;
    }
    this.closeQuestPopup();
    this.villageShopPopup.hide();
    this.datingScenePopup?.hide();
    this.skillTree.hideOverlay();
    const room = this.snakeGame.getCurrentRoom();
    const variantId = room.molemanDigSite?.variantId ?? 'forest';
    this.startMolemanExcavation(variantId, true);
    this.showQuestHintPopup('Cheat opened Moleman Archaeology.', '#d8b4ff');
  }

  private async startMolemanExcavation(variantId: DigSiteVariantId, debug = false): Promise<void> {
    if (!debug && !this.canUseMolemanForeman()) {
      this.paused = false;
      this.showQuestHintPopup('The dig foreman is unavailable.', '#ff6b6b');
      return;
    }
    if (this.sceneClient) {
      const result = await this.gameConnection.send({
        type: 'archaeologyAction',
        action: 'start',
        playerId: this.snakeGame.getLocalPlayerId(),
      });
      if (!result.ok)
        this.showQuestHintPopup(result.reason ?? 'Excavation unavailable.', '#ff6b6b');
      return;
    }
    const room = this.snakeGame.getCurrentRoom();
    this.localArchaeologySession = new MolemanArchaeologySession(
      getDigSiteVariant(variantId),
      () => this.snakeGame.random(),
      this.snakeGame.getArtifactTuning(),
    );
    this.localArchaeologySession.setI18nResolver((key) => i18n.getFeatureString(key));
    this.archaeologySession = this.localArchaeologySession;
    this.snakeGame.recordArchaeologyStarted();
    this.beginArchaeologyPresentation(room.id, room.molemanDigSite?.foreman.id ?? null);
  }

  private beginArchaeologyPresentation(roomId: string, foremanId: string | null): void {
    this.archaeologyFinalRewards = null;
    this.archaeologyReturnRoomId = roomId;
    this.archaeologyReturnForemanId = foremanId;
    this.archaeologyLogMessages.length = 0;
    this.archaeologyLastTickMs = this.time.now;
    this.archaeologyLastDebugSnapshotMs = this.time.now;
    this.paused = true;
    getDebugBus()?.setRunPhase('modal');
    this.ensureArchaeologyOverlay();
    this.archaeologyOverlay?.setVisible(true);
    this.juice.startArchaeologyMusic();
    this.showQuestHintPopup(tArchaeology('started'), '#d8b4ff');
    this.emitArchaeologyDebugState('archaeology.started', 'session-started', 'normal');
  }

  private handleArchaeologyKey(key: string): boolean {
    if (!this.archaeologySession) return false;
    const action = ['arrowup', 'w'].includes(key)
      ? 'up'
      : ['arrowdown', 's'].includes(key)
        ? 'down'
        : ['arrowleft', 'a'].includes(key)
          ? 'left'
          : ['arrowright', 'd'].includes(key)
            ? 'right'
            : [' ', 'enter', 'e'].includes(key)
              ? 'swap'
              : ['escape', 'q'].includes(key)
                ? 'leave'
                : null;
    if (!action) return false;
    this.applyArchaeologyInput(action);
    return true;
  }

  private handleArchaeologyControllerCommand(command: ControllerNavCommand): boolean {
    if (!this.archaeologySession) return false;
    const action =
      command === 'up' || command === 'down' || command === 'left' || command === 'right'
        ? command
        : command === 'confirm' || command === 'primary'
          ? 'swap'
          : command === 'cancel' || command === 'menu'
            ? 'leave'
            : null;
    if (!action) return false;
    this.applyArchaeologyInput(action);
    return true;
  }

  private async applyArchaeologyInput(
    action: 'up' | 'down' | 'left' | 'right' | 'swap' | 'leave',
  ): Promise<void> {
    const direction =
      action === 'up'
        ? { x: 0, y: -1 }
        : action === 'down'
          ? { x: 0, y: 1 }
          : action === 'left'
            ? { x: -1, y: 0 }
            : { x: 1, y: 0 };
    if (this.sceneClient) {
      if (this.remoteArchaeologyId === null) return;
      const id = this.remoteArchaeologyId;
      const result = await this.gameConnection.send(
        action === 'swap' || action === 'leave'
          ? { type: 'archaeologyAction', action, id, playerId: this.snakeGame.getLocalPlayerId() }
          : {
              type: 'archaeologyAction',
              action: 'move',
              id,
              direction,
              playerId: this.snakeGame.getLocalPlayerId(),
            },
      );
      if (!result.ok && action === 'swap') this.juice.archaeologyBlocked();
      return;
    }
    const session = this.localArchaeologySession;
    if (!session) return;
    if (action === 'leave') {
      this.finishMolemanExcavation('leave');
      return;
    }
    if (action === 'swap') {
      if (!session.swap()) this.juice.archaeologyBlocked();
    } else session.moveCursor(direction.x, direction.y);
    this.renderArchaeologyOverlay(session.getSnapshot());
    this.emitArchaeologyDebugState('archaeology.state', `input:${action}`, 'verbose');
  }

  private syncRemoteArchaeology(
    view: import('../session/AuthoritativeArchaeology.js').ArchaeologyView | null,
  ): void {
    if (!view) {
      if (this.remoteArchaeologyId !== null) {
        if (this.remoteArchaeologyResultId === this.remoteArchaeologyId) {
          this.villageShopPopup.hide();
          this.setChoicePopupVisible(false);
        }
        this.remoteArchaeologyId = null;
        this.archaeologySession = null;
        this.hideArchaeologyPresentation();
        if (this.snakeGame.getPlayer(this.snakeGame.getLocalPlayerId())?.alive)
          this.resumeGameplayAfterModal();
      }
      return;
    }
    const isNew = this.remoteArchaeologyId !== view.id;
    this.remoteArchaeologyId = view.id;
    if (view.result) {
      if (this.remoteArchaeologyResultId === view.id) return;
      this.remoteArchaeologyResultId = view.id;
      this.archaeologySession = null;
      this.hideArchaeologyPresentation();
      this.archaeologyReturnRoomId = view.roomId;
      this.archaeologyReturnForemanId = view.foremanId;
      this.paused = true;
      this.showMolemanExcavationSummary(
        view.result.reason,
        view.state,
        view.state.rewards,
        view.result.payout,
      );
      return;
    }
    this.archaeologySession = { getSnapshot: () => view.state };
    if (isNew) this.beginArchaeologyPresentation(view.roomId, view.foremanId);
  }

  private hideArchaeologyPresentation(): void {
    this.archaeologyOverlay?.setVisible(false);
    for (const symbol of this.archaeologySymbolTexts) symbol.setVisible(false);
    this.juice.stopArchaeologyMusic();
  }

  private updateArchaeologyOverlay(): void {
    if (!this.archaeologySession) return;
    const now = this.time.now;
    const local = this.localArchaeologySession;
    if (local) {
      const delta = Math.max(0, now - this.archaeologyLastTickMs);
      this.archaeologyLastTickMs = now;
      local.tick(delta);
      this.presentArchaeologyUpdates(
        local.getSnapshot(),
        local.consumeEvents(),
        local.consumeMessages(),
      );
    } else if (now - this.archaeologyLastPresentationMs >= 1000 / 30) {
      this.archaeologyLastPresentationMs = now;
      const snapshot = this.archaeologySession.getSnapshot();
      this.updateArchaeologyTension(snapshot);
      this.renderArchaeologyOverlay(snapshot);
    }
  }

  private presentArchaeologyUpdates(
    eventSnapshot: ArchaeologySessionSnapshot,
    events: ArchaeologySessionEvent[],
    messages: string[],
  ): void {
    const now = this.time.now;
    this.archaeologyLogMessages.push(...messages);
    this.archaeologyLogMessages.splice(0, Math.max(0, this.archaeologyLogMessages.length - 6));
    if (events.length === 0 && now - this.archaeologyLastPresentationMs < 1000 / 30) return;
    this.archaeologyLastPresentationMs = now;
    for (const event of events) {
      if (!this.sceneClient) this.snakeGame.recordArchaeologyEvent(event);
      this.emitArchaeologySessionEventDebug(event, eventSnapshot);
      if (event.kind === 'swap') this.juice.archaeologySwap();
      else if (event.kind === 'match') {
        this.juice.archaeologyMatch(event.chain, event.cells.length);
        this.showArchaeologyMatchFlare(eventSnapshot, event.cells, event.chain);
        this.showArchaeologyFloatingText(
          `${event.cells.length} blocks`,
          event.chain > 1 ? '#fff3a8' : '#d8b4ff',
          eventSnapshot,
          event.cells,
        );
      } else if (event.kind === 'pop') this.juice.archaeologyPop(event.index, event.total);
      else if (event.kind === 'blast') {
        this.juice.archaeologyBlast(event.cells.length);
        this.showArchaeologyMatchFlare(eventSnapshot, event.cells, 3);
        this.showArchaeologyFloatingText(
          'ARTIFACT BLAST!',
          '#ffd166',
          eventSnapshot,
          event.origins,
        );
      } else if (event.kind === 'gravity') this.juice.archaeologyGravity(event.moves.length);
      else if (event.kind === 'raise') this.juice.archaeologyRaise(event.depth);
      else if (event.kind === 'cache') this.juice.archaeologyCache();
      else if (event.kind === 'reward') {
        this.juice.archaeologyReward();
        this.showArchaeologyFloatingText(event.label, '#9dffcb', eventSnapshot, event.cells);
      }
      if (event.kind === 'raise')
        this.recordAchievementEvent({ type: 'archaeology:depthReached', depth: event.depth });
      if (event.kind === 'match')
        this.recordAchievementEvent({ type: 'archaeology:chainReached', chain: event.chain });
    }
    const snapshot = eventSnapshot;
    this.updateArchaeologyTension(snapshot);
    this.renderArchaeologyOverlay(snapshot);
    if (now - this.archaeologyLastDebugSnapshotMs >= 2000) {
      this.archaeologyLastDebugSnapshotMs = now;
      this.emitArchaeologyDebugState('archaeology.state', 'periodic', 'verbose');
    }
    if (snapshot.gameOver && !this.sceneClient) {
      this.finishMolemanExcavation('failure');
    }
  }

  private emitArchaeologySessionEventDebug(
    event: ArchaeologySessionEvent,
    snapshot: ArchaeologySessionSnapshot,
  ): void {
    getDebugBus()?.emitLazy(
      {
        type: 'archaeology.event',
        category: 'archaeology',
        verbosity: 'normal',
        scene: this.scene.key,
        roomId: this.archaeologyReturnRoomId ?? this.snakeGame.getCurrentRoom().id,
      },
      () => ({
        event: this.serializeArchaeologySessionEvent(event),
        // Periodic, input and terminal snapshots carry the full board; each
        // animation event needs only the evolving counters and its own cells.
        state: {
          score: snapshot.score,
          depth: snapshot.depth,
          chain: snapshot.chain,
          maxChain: snapshot.maxChain,
          resolving: snapshot.resolving,
          gameOver: snapshot.gameOver,
          cursor: snapshot.cursor,
        },
      }),
    );
  }

  private emitArchaeologyDebugState(
    type: 'archaeology.started' | 'archaeology.state',
    reason: string,
    verbosity: 'normal' | 'verbose',
  ): void {
    const debug = getDebugBus();
    if (!this.archaeologySession || !debug?.shouldEmit(verbosity)) return;
    const snapshot = this.archaeologySession.getSnapshot();
    debug.emit({
      type,
      category: 'archaeology',
      verbosity,
      scene: this.scene.key,
      roomId: this.archaeologyReturnRoomId ?? this.snakeGame.getCurrentRoom().id,
      data: {
        reason,
        state: this.serializeArchaeologyDebugSnapshot(snapshot, type === 'archaeology.started'),
      },
    });
  }

  private serializeArchaeologySessionEvent(
    event: ArchaeologySessionEvent,
  ): Record<string, unknown> {
    if (event.kind === 'match') {
      return {
        kind: event.kind,
        chain: event.chain,
        score: event.score,
        cells: event.cells,
      };
    }
    if (event.kind === 'blast') {
      return {
        kind: event.kind,
        cells: event.cells,
        origins: event.origins,
      };
    }
    if (event.kind === 'pop') {
      return {
        kind: event.kind,
        cell: event.cell,
        index: event.index,
        total: event.total,
        chain: event.chain,
      };
    }
    if (event.kind === 'gravity') {
      return { kind: event.kind, moves: event.moves };
    }
    return { ...event };
  }

  private serializeArchaeologyDebugSnapshot(
    snapshot: ArchaeologySessionSnapshot,
    includeLegend = false,
  ): Record<string, unknown> {
    return {
      variantId: snapshot.variant.id,
      boardAscii: this.formatArchaeologyBoardAscii(snapshot.board),
      incomingRowAscii: this.formatArchaeologyRowAscii(snapshot.incomingRow),
      tileLegendVersion: 1,
      ...(includeLegend ? { tileLegend: ARCHAEOLOGY_ASCII_LEGEND } : {}),
      cursor: snapshot.cursor,
      score: snapshot.score,
      depth: snapshot.depth,
      chain: snapshot.chain,
      maxChain: snapshot.maxChain,
      resolving: snapshot.resolving,
      gameOver: snapshot.gameOver,
      riseProgress: snapshot.riseProgress,
      stackDanger: snapshot.stackDanger,
      topGraceActive: snapshot.topGraceActive,
      topGraceProgress: snapshot.topGraceProgress,
      rewards: snapshot.rewards,
      highlightedCells: snapshot.highlightedCells,
      poppingCell: snapshot.poppingCell,
      fallingMoves: snapshot.fallingMoves,
      gravityProgress: snapshot.gravityProgress,
    };
  }

  private formatArchaeologyBoardAscii(board: readonly (ArchaeologyTileKind | null)[][]): string[] {
    return board.map((row) => this.formatArchaeologyRowAscii(row));
  }

  private formatArchaeologyRowAscii(row: readonly (ArchaeologyTileKind | null)[]): string {
    return row.map((tile) => (tile ? ARCHAEOLOGY_ASCII_SYMBOLS[tile] : '.')).join('');
  }

  private showArchaeologyMatchFlare(
    snapshot: ArchaeologySessionSnapshot,
    cells: readonly { x: number; y: number }[],
    chain: number,
  ): void {
    if (!this.archaeologyOverlay || cells.length === 0) return;
    const metrics = this.getArchaeologyBoardMetrics(snapshot);
    const color = chain > 1 ? 0xfff3a8 : 0xd8b4ff;
    for (const cell of cells) {
      const x = metrics.boardX + cell.x * metrics.boardCell;
      const y = metrics.boardY + cell.y * metrics.boardCell - metrics.riseOffset;
      const flare = this.add
        .rectangle(
          x + metrics.boardCell / 2,
          y + metrics.boardCell / 2,
          metrics.boardCell + 4,
          metrics.boardCell + 4,
          color,
          0.34,
        )
        .setStrokeStyle(2, 0xffffff, 0.62)
        .setOrigin(0.5)
        .setDepth(121);
      this.archaeologyOverlay.add(flare);
      this.tweens.add({
        targets: flare,
        scale: 1.18,
        alpha: 0,
        duration: 360,
        ease: 'Cubic.easeOut',
        onComplete: () => flare.destroy(),
      });
    }
  }

  private showArchaeologyFloatingText(
    text: string,
    color: string,
    snapshot?: ArchaeologySessionSnapshot,
    cells?: readonly { x: number; y: number }[],
  ): void {
    const anchor =
      snapshot && cells && cells.length > 0 ? this.getArchaeologyCellAnchor(snapshot, cells) : null;
    const x = Math.floor(anchor?.x ?? this.scale.width / 2 - 185 + this.snakeGame.random() * 48);
    const y = Math.floor(anchor?.y ?? this.scale.height / 2 - 175 + this.snakeGame.random() * 34);
    const label = this.add
      .text(x, y, text, {
        fontFamily: 'monospace',
        fontSize: '14px',
        color,
        stroke: '#060912',
        strokeThickness: 4,
        wordWrap: { width: 190 },
      })
      .setDepth(122)
      .setOrigin(0.5);
    this.archaeologyOverlay?.add(label);
    this.tweens.add({
      targets: label,
      y: y - 38,
      alpha: 0,
      scale: 1.12,
      duration: 720,
      ease: 'Cubic.easeOut',
      onComplete: () => label.destroy(),
    });
  }

  private getArchaeologyBoardMetrics(snapshot: ArchaeologySessionSnapshot): {
    boardCell: number;
    boardWidth: number;
    boardHeight: number;
    boardX: number;
    boardY: number;
    riseOffset: number;
  } {
    const boardCell = Math.max(24, Math.min(38, Math.floor(this.scale.height / 15)));
    const boardWidth = snapshot.board[0]!.length * boardCell;
    const boardHeight = snapshot.board.length * boardCell;
    const boardX = Math.floor(this.scale.width / 2 - boardWidth / 2 - 110);
    const boardY = Math.floor(this.scale.height / 2 - boardHeight / 2 + 18);
    const riseOffset = Math.floor(snapshot.riseProgress * boardCell);
    return { boardCell, boardWidth, boardHeight, boardX, boardY, riseOffset };
  }

  private getArchaeologyCellAnchor(
    snapshot: ArchaeologySessionSnapshot,
    cells: readonly { x: number; y: number }[],
  ): { x: number; y: number } {
    const metrics = this.getArchaeologyBoardMetrics(snapshot);
    const avgX = cells.reduce((total, cell) => total + cell.x, 0) / cells.length;
    const avgY = cells.reduce((total, cell) => total + cell.y, 0) / cells.length;
    return {
      x: Phaser.Math.Clamp(
        metrics.boardX + (avgX + 0.5) * metrics.boardCell,
        metrics.boardX + metrics.boardCell,
        metrics.boardX + metrics.boardWidth - metrics.boardCell,
      ),
      y: Phaser.Math.Clamp(
        metrics.boardY + (avgY + 0.5) * metrics.boardCell - metrics.riseOffset,
        metrics.boardY + metrics.boardCell * 0.8,
        metrics.boardY + metrics.boardHeight - metrics.boardCell * 0.7,
      ),
    };
  }

  private ensureArchaeologyOverlay(): void {
    if (this.archaeologyOverlay) {
      return;
    }
    const width = this.scale.width;
    const height = this.scale.height;
    const shade = this.add.rectangle(0, 0, width, height, 0x03070b, 0.9).setOrigin(0, 0);
    const panel = this.add
      .rectangle(
        width / 2,
        height / 2,
        Math.min(680, width - 28),
        Math.min(520, height - 28),
        0x11161f,
        0.96,
      )
      .setStrokeStyle(2, 0xb784ff);
    this.archaeologyBoardGraphics = this.add.graphics();
    this.archaeologyText = this.add.text(0, 0, '', {
      fontFamily: 'monospace',
      fontSize: '14px',
      color: '#f4f0ff',
      lineSpacing: 4,
      wordWrap: { width: Math.min(300, width * 0.42) },
    });
    this.archaeologyOverlay = this.add
      .container(0, 0, [shade, panel, this.archaeologyBoardGraphics, this.archaeologyText])
      .setDepth(120)
      .setVisible(false);
  }

  private updateArchaeologyTension(snapshot: ArchaeologySessionSnapshot): void {
    this.juice.setArchaeologyTension(snapshot.stackDanger);
    if (snapshot.stackDanger <= 0) {
      return;
    }
    const intervalMs = Phaser.Math.Linear(760, 210, snapshot.stackDanger);
    if (this.time.now - this.archaeologyLastTensionPulseMs < intervalMs) {
      return;
    }
    this.archaeologyLastTensionPulseMs = this.time.now;
    this.juice.archaeologyTension(snapshot.stackDanger);
  }

  private renderArchaeologyOverlay(snapshot: ArchaeologySessionSnapshot): void {
    this.ensureArchaeologyOverlay();
    const graphics = this.archaeologyBoardGraphics;
    const text = this.archaeologyText;
    if (!graphics || !text) return;
    for (const symbol of this.archaeologySymbolTexts) {
      symbol.setVisible(false);
    }
    const { boardCell, boardWidth, boardHeight, boardX, boardY, riseOffset } =
      this.getArchaeologyBoardMetrics(snapshot);
    const pulse = 0.72 + 0.28 * Math.sin(this.time.now / 70);
    const highlightKeys = new Set(snapshot.highlightedCells.map((cell) => `${cell.x},${cell.y}`));
    const fallingDestinations = new Map(
      snapshot.fallingMoves.map((move) => [`${move.toX},${move.toY}`, move] as const),
    );
    const dangerShake =
      snapshot.stackDanger > 0
        ? Math.sin(this.time.now / 34) * Math.min(3.5, snapshot.stackDanger * 4)
        : 0;
    const compressed = snapshot.topGraceActive;
    graphics.clear();
    graphics
      .fillStyle(0x080c12, 1)
      .fillRoundedRect(boardX - 8, boardY - 8, boardWidth + 16, boardHeight + 16, 8);
    graphics
      .lineStyle(2, 0x43315c, 1)
      .strokeRoundedRect(boardX - 8, boardY - 8, boardWidth + 16, boardHeight + 16, 8);
    for (let y = -1; y <= snapshot.board.length; y += 1) {
      for (let x = 0; x < snapshot.board[0]!.length; x += 1) {
        const px = boardX + x * boardCell;
        const py = boardY + y * boardCell - riseOffset;
        if (py >= boardY + boardHeight || py + boardCell <= boardY) continue;
        const visibleY = Math.max(py, boardY);
        const visibleHeight = Math.min(py + boardCell, boardY + boardHeight) - visibleY;
        const fade = py < boardY ? Phaser.Math.Clamp(visibleHeight / boardCell, 0, 1) : 1;
        graphics
          .fillStyle(0x151d27, fade)
          .fillRect(px + 1, visibleY + 1, boardCell - 2, Math.max(0, visibleHeight - 2));
      }
    }
    snapshot.board.forEach((row, y) => {
      row.forEach((tile, x) => {
        const px = boardX + x * boardCell;
        const py = boardY + y * boardCell - riseOffset;
        if (py < boardY - boardCell || py > boardY + boardHeight) return;
        if (tile) {
          if (fallingDestinations.has(`${x},${y}`)) {
            return;
          }
          const popping = snapshot.poppingCell?.x === x && snapshot.poppingCell.y === y;
          const highlighted = highlightKeys.has(`${x},${y}`);
          this.drawArchaeologyTile(graphics, tile, px + dangerShake, py, boardCell, {
            highlighted,
            popping,
            pulse,
            compressed,
          });
        }
      });
    });
    snapshot.incomingRow.forEach((tile, x) => {
      const px = boardX + x * boardCell;
      const py = boardY + boardHeight - riseOffset;
      if (py < boardY || py >= boardY + boardHeight) return;
      const revealProgress = Phaser.Math.Clamp(snapshot.riseProgress, 0, 1);
      graphics
        .fillStyle(0x050811, 0.82 - revealProgress * 0.38)
        .fillRect(px + 1, py + 1, boardCell - 2, boardCell - 2);
      if (!tile) return;
      this.drawArchaeologyTile(graphics, tile, px + dangerShake, py, boardCell, {
        highlighted: false,
        popping: false,
        pulse,
        compressed,
        revealProgress,
      });
    });
    const gravityEase = Phaser.Math.Easing.Bounce.Out(snapshot.gravityProgress);
    for (const move of snapshot.fallingMoves) {
      const px = boardX + move.toX * boardCell + dangerShake;
      const fromY = boardY + move.fromY * boardCell - riseOffset;
      const toY = boardY + move.toY * boardCell - riseOffset;
      const py = Phaser.Math.Linear(fromY, toY, gravityEase);
      if (py < boardY - boardCell || py > boardY + boardHeight) continue;
      this.drawArchaeologyTile(graphics, move.tile, px, py, boardCell, {
        highlighted: false,
        popping: false,
        pulse,
        compressed,
      });
    }
    const cursorX = boardX + snapshot.cursor.x * boardCell + dangerShake;
    const cursorY = boardY + snapshot.cursor.y * boardCell - riseOffset;
    graphics
      .lineStyle(3, 0xfff3a8, 1)
      .strokeRoundedRect(cursorX, cursorY, boardCell * 2, boardCell, 6);
    graphics
      .lineStyle(1, 0x1b1024, 0.85)
      .strokeRoundedRect(cursorX + 3, cursorY + 3, boardCell * 2 - 6, boardCell - 6, 4);
    graphics
      .fillStyle(0xb784ff, 0.85)
      .fillRect(
        boardX - 8,
        boardY + boardHeight + 10,
        Math.floor((boardWidth + 16) * snapshot.riseProgress),
        5,
      );
    const logLines = this.archaeologyLogMessages.slice(-4);
    const graceSeconds = Math.max(0, 3 - snapshot.topGraceProgress * 3).toFixed(1);
    const statusLine = snapshot.topGraceActive
      ? tArchaeology('ceilingJam', { seconds: graceSeconds })
      : snapshot.resolving
        ? tArchaeology('resolving')
        : tArchaeology('rising');
    const controllerMode = this.inputModeManager.getMode() === 'controller';
    text
      .setPosition(boardX + boardWidth + 38, boardY - 6)
      .setText(
        [
          tArchaeology('title'),
          tArchaeology(`${snapshot.variant.id}Name`),
          tArchaeology('depthScore', { depth: snapshot.depth, score: snapshot.score }),
          tArchaeology('chainBest', { chain: snapshot.chain, best: snapshot.maxChain }),
          '',
          controllerMode ? 'LEFT STICK / D-PAD: Move cursor' : tArchaeology('moveHelp'),
          controllerMode ? 'A / X: Swap pair' : tArchaeology('swapHelp'),
          controllerMode ? 'B / START: Leave dig' : tArchaeology('leaveHelp'),
          statusLine,
          '',
          ...logLines,
        ].join('\n'),
      );
  }

  private drawArchaeologyTile(
    graphics: Phaser.GameObjects.Graphics,
    tile: ArchaeologyTileKind,
    x: number,
    y: number,
    size: number,
    state: {
      highlighted: boolean;
      popping: boolean;
      pulse: number;
      compressed?: boolean;
      revealProgress?: number;
    },
  ): void {
    const def = ARCHAEOLOGY_TILE_DEFINITIONS[tile];
    const inset = state.popping ? 7 : 4;
    const highlightFill = state.highlighted
      ? mixColor(def.color, 0xfff3a8, 0.42 + 0.18 * state.pulse)
      : def.color;
    const revealProgress = state.revealProgress ?? 1;
    const revealedFill = mixColor(highlightFill, 0x050811, (1 - revealProgress) * 0.52);
    const fill = state.compressed
      ? mixColor(revealedFill, 0xffffff, 0.16 + state.pulse * 0.08)
      : revealedFill;
    const tileAlpha = state.highlighted ? 1 : state.popping ? 0.72 : 0.34 + revealProgress * 0.66;
    const face = state.popping ? size - inset * 2 : size - inset * 2 - 1;
    const faceHeight = state.compressed ? Math.max(8, Math.floor(face * 0.78)) : face;
    const faceY = y + inset + (state.compressed ? Math.floor((face - faceHeight) / 2) : 0);
    graphics.fillStyle(0x07101a, 0.72).fillRoundedRect(x + 2, y + 3, size - 4, size - 3, 5);
    if (state.highlighted) {
      graphics
        .fillStyle(0xfff3a8, 0.12 + state.pulse * 0.12)
        .fillRoundedRect(x - 3, y - 3, size + 6, size + 6, 8);
    }
    graphics.fillStyle(fill, tileAlpha).fillRoundedRect(x + inset, faceY, face, faceHeight, 5);
    graphics
      .fillStyle(this.scaleColor(fill, 1.16), 0.55 * tileAlpha)
      .fillRoundedRect(x + inset + 2, faceY + 2, face - 4, Math.max(4, size * 0.16), 3);
    graphics
      .fillStyle(this.scaleColor(fill, 0.78), 0.42 * tileAlpha)
      .fillRoundedRect(
        x + inset + 2,
        faceY + faceHeight - Math.max(4, size * 0.15) - 2,
        face - 4,
        Math.max(4, size * 0.15),
        3,
      );
    graphics
      .lineStyle(3, 0x06101a, tileAlpha)
      .strokeRoundedRect(x + inset, faceY, face, faceHeight, 5);
    graphics
      .lineStyle(1, 0xffffff, (state.highlighted || state.compressed ? 0.95 : 0.38) * tileAlpha)
      .strokeRoundedRect(x + inset + 3, faceY + 3, face - 6, faceHeight - 6, 3);
    if (revealProgress > 0.22) {
      this.drawArchaeologyTileIcon(graphics, tile, x + size / 2, y + size / 2, size, def.textColor);
    }
    if (state.highlighted) {
      graphics
        .lineStyle(4, 0xfff3a8, 0.52 + state.pulse * 0.44)
        .strokeRoundedRect(x + 1, y + 1, size - 2, size - 2, 6);
      graphics.lineStyle(2, 0xffffff, 0.36).strokeRoundedRect(x - 2, y - 2, size + 4, size + 4, 8);
    }
  }

  private drawArchaeologyTileIcon(
    graphics: Phaser.GameObjects.Graphics,
    tile: ArchaeologyTileKind,
    cx: number,
    cy: number,
    size: number,
    colorText: string,
  ): void {
    const color = Phaser.Display.Color.HexStringToColor(colorText).color;
    const dark = this.scaleColor(color, 0.72);
    const r = size * 0.18;
    graphics.fillStyle(color, 0.96);
    graphics.lineStyle(Math.max(2, Math.floor(size * 0.07)), dark, 0.9);
    switch (tile) {
      case 'normal':
      case 'skittish':
      case 'pearl':
      case 'yuzu':
      case 'gold':
      case 'wasabi':
        graphics.fillCircle(cx - r * 0.35, cy + r * 0.2, r * 0.98);
        graphics.fillCircle(cx + r * 0.35, cy + r * 0.2, r * 0.98);
        graphics.fillTriangle(
          cx - r * 1.2,
          cy + r * 0.25,
          cx,
          cy + r * 1.45,
          cx + r * 1.2,
          cy + r * 0.25,
        );
        graphics.strokeCircle(cx - r * 0.35, cy + r * 0.2, r * 0.98);
        graphics
          .lineStyle(Math.max(2, Math.floor(size * 0.055)), dark, 0.95)
          .lineBetween(cx, cy - r * 0.95, cx + r * 0.45, cy - r * 1.55);
        graphics.fillStyle(dark, 0.95).fillEllipse(cx + r * 0.9, cy - r * 1.45, r * 0.9, r * 0.45);
        break;
      case 'roots':
        graphics.lineStyle(Math.max(3, Math.floor(size * 0.09)), color, 1);
        graphics.beginPath();
        graphics.moveTo(cx - r * 1.35, cy + r * 1.2);
        graphics.lineTo(cx - r * 0.4, cy + r * 0.25);
        graphics.lineTo(cx, cy - r * 1.25);
        graphics.lineTo(cx + r * 0.55, cy + r * 0.25);
        graphics.lineTo(cx + r * 1.35, cy + r * 1.1);
        graphics.strokePath();
        graphics
          .fillStyle(color, 0.95)
          .fillEllipse(cx - r * 0.72, cy - r * 0.45, r * 1.25, r * 0.65);
        graphics.fillEllipse(cx + r * 0.72, cy - r * 0.45, r * 1.25, r * 0.65);
        break;
      case 'stone':
        graphics
          .fillStyle(color, 0.95)
          .fillTriangle(cx, cy - r * 1.7, cx + r * 1.55, cy, cx, cy + r * 1.65);
        graphics.fillTriangle(cx, cy - r * 1.7, cx - r * 1.55, cy, cx, cy + r * 1.65);
        graphics
          .lineStyle(Math.max(2, Math.floor(size * 0.06)), dark, 0.9)
          .strokeTriangle(cx, cy - r * 1.7, cx + r * 1.55, cy, cx, cy + r * 1.65);
        graphics.strokeTriangle(cx, cy - r * 1.7, cx - r * 1.55, cy, cx, cy + r * 1.65);
        break;
      case 'dirt':
        graphics.fillStyle(color, 0.95).fillEllipse(cx, cy + r * 0.55, r * 3.0, r * 1.6);
        graphics.fillStyle(dark, 0.9).fillCircle(cx - r * 0.8, cy + r * 0.35, r * 0.22);
        graphics.fillCircle(cx + r * 0.25, cy + r * 0.6, r * 0.18);
        graphics.fillCircle(cx + r * 0.95, cy + r * 0.25, r * 0.16);
        break;
      case 'clay':
        graphics
          .fillStyle(color, 0.95)
          .fillRoundedRect(cx - r * 1.1, cy - r * 0.9, r * 2.2, r * 2.2, 4);
        graphics.fillStyle(dark, 0.8).fillRect(cx - r * 1.1, cy - r * 0.1, r * 2.2, r * 0.28);
        break;
      case 'shell':
        graphics.fillStyle(color, 0.95).fillEllipse(cx, cy + r * 0.15, r * 2.65, r * 2.05);
        graphics.lineStyle(Math.max(2, Math.floor(size * 0.045)), dark, 0.78);
        graphics.lineBetween(cx, cy - r * 0.85, cx, cy + r * 1.1);
        graphics.lineBetween(cx - r * 0.75, cy - r * 0.62, cx, cy + r * 1.1);
        graphics.lineBetween(cx + r * 0.75, cy - r * 0.62, cx, cy + r * 1.1);
        break;
      case 'bone':
        graphics
          .lineStyle(Math.max(4, Math.floor(size * 0.11)), color, 1)
          .lineBetween(cx - r, cy + r, cx + r, cy - r);
        graphics.fillStyle(color, 1).fillCircle(cx - r * 1.25, cy + r * 1.25, r * 0.45);
        graphics.fillCircle(cx - r * 0.75, cy + r * 1.55, r * 0.45);
        graphics.fillCircle(cx + r * 1.25, cy - r * 1.25, r * 0.45);
        graphics.fillCircle(cx + r * 0.75, cy - r * 1.55, r * 0.45);
        break;
      case 'artifact-cache':
        graphics
          .fillStyle(color, 0.96)
          .fillRoundedRect(cx - r * 1.35, cy - r * 0.8, r * 2.7, r * 1.9, 4);
        graphics.fillStyle(dark, 0.9).fillRect(cx - r * 0.18, cy - r * 0.8, r * 0.36, r * 1.9);
        graphics.fillRect(cx - r * 1.35, cy - r * 0.15, r * 2.7, r * 0.28);
        break;
    }
  }

  private scaleColor(color: number, scalar: number): number {
    const r = Phaser.Math.Clamp(Math.round(((color >> 16) & 0xff) * scalar), 0, 255);
    const g = Phaser.Math.Clamp(Math.round(((color >> 8) & 0xff) * scalar), 0, 255);
    const b = Phaser.Math.Clamp(Math.round((color & 0xff) * scalar), 0, 255);
    return (r << 16) | (g << 8) | b;
  }

  private formatArchaeologyRewardLines(rewards: ArchaeologyRewardBundle): string[] {
    const lines: string[] = [];
    for (const [itemId, count] of Object.entries(rewards.apples)) {
      lines.push(`${getItem(itemId)?.name ?? itemId} x${count}`);
    }
    for (const [itemId, count] of Object.entries(rewards.supplies)) {
      lines.push(`${getItem(itemId)?.name ?? itemId} x${count}`);
    }
    for (const [itemId, count] of Object.entries(rewards.equipment)) {
      lines.push(`${getItem(itemId)?.name ?? itemId} x${count}`);
    }
    if (rewards.artifacts.length > 0) {
      lines.push(tArchaeology('artifacts', { count: rewards.artifacts.length }));
    }
    if (rewards.score > 0) {
      lines.push(tArchaeology('scoreReward', { score: rewards.score }));
    }
    return lines;
  }

  private finishMolemanExcavation(reason: 'leave' | 'failure'): void {
    if (this.sceneClient) {
      if (this.remoteArchaeologyId !== null)
        void this.gameConnection.send({
          type: 'archaeologyAction',
          action: 'leave',
          id: this.remoteArchaeologyId,
          playerId: this.snakeGame.getLocalPlayerId(),
        });
      return;
    }
    const session = this.archaeologySession;
    if (!session) return;
    const snapshot = session.getSnapshot();
    const rewards = this.archaeologyFinalRewards ?? snapshot.rewards;
    this.archaeologyFinalRewards = rewards;
    this.archaeologySession = null;
    this.localArchaeologySession = null;
    this.archaeologyOverlay?.setVisible(false);
    for (const symbol of this.archaeologySymbolTexts) {
      symbol.setVisible(false);
    }
    this.juice.stopArchaeologyMusic();
    const scoreBefore = this.snakeGame.getScore();
    const lengthBefore = this.snakeGame.getSnakeLength();
    const archipelagoArtifactIds = this.archipelagoModeActive
      ? rewards.artifacts.filter(
          (artifactId) => AP_ARTIFACT_LOCATION_KEY_BY_ARTIFACT_ID[artifactId],
        )
      : [];
    const localRewards =
      archipelagoArtifactIds.length > 0
        ? {
            ...rewards,
            artifacts: rewards.artifacts.filter(
              (artifactId) => !AP_ARTIFACT_LOCATION_KEY_BY_ARTIFACT_ID[artifactId],
            ),
          }
        : rewards;
    const payout = this.snakeGame.applyArchaeologyRewards(localRewards);
    for (const artifactId of rewards.artifacts) {
      this.recordAchievementEvent({ type: 'archaeology:artifactRecovered', artifactId });
    }
    if (this.archipelagoModeActive) {
      this.drainArchipelagoLocalRewardChecks();
      this.archipelagoCheckTracker.processArchaeologyMilestones(
        snapshot,
        archipelagoArtifactIds.length + localRewards.artifacts.length,
      );
      for (const artifactId of archipelagoArtifactIds) {
        this.markArchipelagoArtifact(artifactId);
      }
      this.saveArchipelagoRunState();
    }
    this.handleRunDeltaFeedback(scoreBefore, lengthBefore);
    this.isDirty = true;
    this.paused = true;
    getDebugBus()?.emit({
      type: 'archaeology.ended',
      category: 'archaeology',
      verbosity: 'normal',
      scene: this.scene.key,
      roomId: this.archaeologyReturnRoomId ?? this.snakeGame.getCurrentRoom().id,
      data: {
        reason,
        state: this.serializeArchaeologyDebugSnapshot(snapshot, true),
        rewards,
        appliedRewards: localRewards,
        payout,
        rewardTransaction: {
          scoreBefore,
          scoreAfter: this.snakeGame.getScore(),
          scoreDelta: this.snakeGame.getScore() - scoreBefore,
          lengthBefore,
          lengthAfter: this.snakeGame.getSnakeLength(),
          lengthDelta: this.snakeGame.getSnakeLength() - lengthBefore,
        },
      },
    });
    this.showMolemanExcavationSummary(reason, snapshot, localRewards, payout);
  }

  private showMolemanExcavationSummary(
    reason: 'leave' | 'failure',
    snapshot: ArchaeologySessionSnapshot,
    rewards: ArchaeologyRewardBundle,
    payout: {
      score: number;
      itemCount: number;
      artifactCount: number;
      appleCount: number;
      appleLengthGained: number;
      appleScoreGained: number;
    },
  ): void {
    const rewardLines = this.formatArchaeologyRewardLines(rewards);
    const summaryLines = [
      `${tArchaeology(`${snapshot.variant.id}Name`)}  ${tArchaeology('depthScore', { depth: snapshot.depth, score: snapshot.score })}`,
      tArchaeology('digScore', { score: snapshot.score }),
      tArchaeology('runScore', { score: payout.score }),
      tArchaeology('applesRecovered', { count: payout.appleCount }),
      tArchaeology('appleResolution', {
        length: payout.appleLengthGained,
        score: payout.appleScoreGained,
      }),
      tArchaeology('itemsRecovered', { count: payout.itemCount }),
      tArchaeology('artifactsRecovered', { count: payout.artifactCount }),
      '',
      ...(rewardLines.length ? rewardLines.slice(0, 10) : [tArchaeology('noFinds')]),
      '',
      tArchaeology('appleRule'),
    ];
    const title = reason === 'failure' ? tArchaeology('gameOverSummary') : tArchaeology('summary');
    this.villageShopPopup.show(
      title,
      [
        {
          id: 'continue',
          title: tArchaeology('continue'),
          description: summaryLines.join('\n'),
        },
      ],
      async () => {
        if (this.sceneClient && this.remoteArchaeologyId !== null) {
          const result = await this.gameConnection.send({
            type: 'archaeologyAction',
            action: 'close',
            id: this.remoteArchaeologyId,
            playerId: this.snakeGame.getLocalPlayerId(),
          });
          if (!result.ok) return;
        }
        this.reopenMolemanInteractionAfterSummary();
      },
    );
  }

  private reopenMolemanInteractionAfterSummary(): void {
    const room = this.snakeGame.getCurrentRoom();
    const digSite = room.molemanDigSite;
    if (
      digSite &&
      room.id === this.archaeologyReturnRoomId &&
      digSite.foreman.id === this.archaeologyReturnForemanId
    ) {
      this.openMolemanInteractionMenu(room);
      return;
    }
    this.archaeologyReturnRoomId = null;
    this.archaeologyReturnForemanId = null;
    this.paused = false;
  }

  private getNearbyRelationshipProfile(): RelationshipCandidateProfile | null {
    const room = this.snakeGame.getCurrentRoom();
    const local = this.getHeadLocalInCurrentRoom();
    if (!local) {
      return null;
    }
    const candidates: Array<RelationshipCandidateProfile & { x: number; y: number }> =
      this.snakeGame.getPresentRelationshipProfilesForRoom(room.id);
    const nearest = candidates
      .filter((candidate) => {
        const state = this.snakeGame.getRelationshipState(candidate);
        return !(state?.stage === 'dead' || state?.flags.dead || state?.flags.eatenByPlayer);
      })
      .map((candidate) => ({
        candidate,
        distance: Math.abs(candidate.x - local.x) + Math.abs(candidate.y - local.y),
      }))
      .filter(
        (entry) =>
          entry.distance <= 1 ||
          (entry.distance <= 2 &&
            (isRealtor(entry.candidate.actorId) || developer(entry.candidate.actorId))) ||
          (entry.distance <= 2 &&
            entry.candidate.actorId === founders[0] &&
            this.snakeGame.getChurchInvite(founders[0]) === 'disciple'),
      )
      .sort(
        (a, b) =>
          Number(b.candidate.actorId === founders[0]) -
            Number(a.candidate.actorId === founders[0]) || a.distance - b.distance,
      )[0]?.candidate;
    if (!nearest) {
      return null;
    }
    const { x, y, ...profile } = nearest;
    void x;
    void y;
    return profile;
  }

  private showDeveloper(
    profile: RelationshipCandidateProfile,
    actorId: string,
    dev: keyof typeof studioLines,
    mode: 'greet' | 'talk' | 'flirt' | 'menu' | 'shop',
    introduction?: string,
  ): void {
    const script = studioLines[dev];
    const back = () => this.showDeveloper(profile, actorId, dev, 'menu');
    if (mode === 'greet' || mode === 'talk' || mode === 'flirt') {
      const pool = mode === 'flirt' ? [script.flirt] : script[mode];
      this.setChoicePopupVisible(false);
      this.showQuestDialogue(
        profile.displayName,
        [introduction ?? pool[Math.floor(Math.random() * pool.length)]!],
        {
          onClose: () => {
            this.closeQuestPopup();
            back();
          },
        },
        { closeLabel: 'Back', nextLabel: 'Listen' },
        this.speakerForRelationshipProfile(profile, profile.portraitId),
      );
      return;
    }
    this.paused = true;
    this.setChoicePopupVisible(true);
    const shop = this.snakeGame.getActorShopView(actorId);
    const license = shop?.offers.find((o) => o.id === horseLicense);
    const tip = shop?.offers.find((o) => o.id === donation);
    const options: NormalizedChoiceOption[] =
      mode === 'shop'
        ? [
            {
              id: horseLicense,
              title: license
                ? license.label + ' — ' + license.price + ' Score'
                : 'Horse Armor DLC — Owned',
              description:
                license?.note ??
                'Available now at village and general stores. You still need a horse.',
              disabled: !license,
            },
            { id: 'back', title: 'Back', description: 'Return to the developers.' },
          ]
        : [
            { id: 'talk', title: 'Talk', description: 'Ask about development.' },
            {
              id: 'shop',
              title: 'Shop',
              description: shop?.open
                ? 'Official Snake downloadable content.'
                : 'Closed during the raid.',
              disabled: !shop?.open,
            },
            { id: 'flirt', title: 'Flirt', description: 'Try your luck.' },
            {
              id: donation,
              title: 'Give 100 Score',
              description: tip?.note ?? 'Closed.',
              disabled: !tip,
            },
            { id: 'leave', title: 'Leave', description: 'Keep your remaining Score.' },
          ];
    this.villageShopPopup.show(
      profile.displayName + ' · ' + this.snakeGame.getScore() + ' Score',
      options,
      async (id) => {
        if (id === 'leave') {
          this.setChoicePopupVisible(false);
          this.closeVillageShop();
          return;
        }
        if (id === 'back') {
          back();
          return;
        }
        if (id === 'talk' || id === 'flirt' || id === 'shop') {
          this.showDeveloper(profile, actorId, dev, id);
          return;
        }
        if (id !== horseLicense && id !== donation) return;
        const result = await this.gameConnection.send({
          type: 'purchase',
          actorId,
          offerId: id,
          playerId: this.snakeGame.getLocalPlayerId(),
        });
        this.isDirty = true;
        this.skillTree.getOverlay().refresh();
        this.showQuestHintPopup(
          result.message ?? result.reason ?? 'Thanks!',
          result.ok ? '#5dd6a2' : '#ff6b6b',
        );
        back();
      },
    );
  }

  private async showRelationshipRoot(
    profile: RelationshipCandidateProfile,
    skipBark = false,
  ): Promise<void> {
    const dev = developer(profile.actorId);
    if (dev && profile.actorId) {
      if (!this.snakeGame.canInteractWithActor(profile.actorId)) return;
      this.paused = true;
      const begun = await this.beginActorInteraction(profile.actorId, !skipBark);
      if (!begun.ok) {
        this.paused = false;
        return;
      }
      this.showDeveloper(
        profile,
        profile.actorId,
        dev,
        skipBark ? 'menu' : 'greet',
        begun.actorOutcome?.bark?.text,
      );
      return;
    }
    this.paused = true;
    this.setChoicePopupVisible(true);
    const currentTown = this.snakeGame.getCurrentTown();
    const canPickpocket = Boolean(
      currentTown &&
      this.snakeGame.canPickpocketForCurrentTownGuild() &&
      (profile.id.startsWith(`resident:${currentTown.id}:`) ||
        Boolean(
          profile.actorId &&
          this.snakeGame.getActorSystem().getActor(profile.actorId)?.presence?.roomId ===
            this.snakeGame.getCurrentRoom().id,
        )),
    );
    if (!profile.actorId) {
      this.setChoicePopupVisible(false);
      this.paused = false;
      return;
    }
    const begun = await this.beginActorInteraction(profile.actorId, !skipBark);
    if (!begun.ok) {
      this.setChoicePopupVisible(false);
      this.paused = false;
      return;
    }
    const bark = begun.actorOutcome?.bark;
    const conversationPortraitId = bark?.portraitId ?? profile.portraitId;
    if (!skipBark && bark?.text.trim() !== '') {
      this.setChoicePopupVisible(false);
      this.showQuestDialogue(
        profile.displayName,
        [`"${bark?.text ?? 'They watch you with careful uncertainty.'}"`],
        {
          onClose: () => {
            this.closeQuestPopup();
            this.showRelationshipRoot(profile, true);
          },
        },
        { closeLabel: 'Talk', nextLabel: 'Listen' },
        this.speakerForRelationshipProfile(profile, conversationPortraitId),
      );
      return;
    }
    this.villageShopPopup.show(
      this.actorInteractionTitle(profile),
      this.actorInteractionOptions(profile, canPickpocket),
      async (id) => {
        if (id === 'town-invite' && profile.actorId) {
          this.openWorkbench(profile.actorId);
          return;
        }
        if (id === 'cult-invite' && profile.actorId) {
          const action = 'invite:' + profile.actorId;
          if (this.snakeGame.getChurchInvite(profile.actorId) === 'disciple') {
            this.showQuestDialogue(
              profile.displayName,
              [copy('story1'), copy('story2'), copy('story3')],
              {
                onClose: () => {
                  this.questPopup.hide();
                  this.villageShopPopup.show(
                    copy('quest'),
                    [
                      { id: action, title: copy('welcome'), description: copy('invite') },
                      { id: 'leave', title: copy('leave'), description: '' },
                    ],
                    (key) => void this.submitChurch(key),
                  );
                },
              },
              { closeLabel: copy('quest'), nextLabel: '…' },
              this.speakerForRelationshipProfile(profile, profile.portraitId),
            );
          } else await this.submitChurch(action);
          return;
        }
        this.setChoicePopupVisible(false);
        const actorRole = profile.actorId
          ? this.snakeGame.getActorRole(profile.actorId)
          : undefined;
        if (id === 'leave') {
          this.resumeGameplayAfterModal();
          return;
        }
        if (id === 'exchange-numbers' && profile.actorId && !this.sceneClient) {
          const reply = this.snakeGame.exchangePhoneNumbers(profile.actorId);
          this.showQuestDialogue(
            profile.displayName,
            [reply],
            {
              onClose: () => {
                this.closeQuestPopup();
                void this.showRelationshipRoot(profile, true);
              },
            },
            { closeLabel: 'Talk', nextLabel: 'Listen' },
            this.speakerForRelationshipProfile(profile, conversationPortraitId),
          );
          return;
        }
        if (
          id === 'wake' ||
          id === 'talk' ||
          id === 'ask-rumor' ||
          id === 'ask-personal' ||
          id === 'apologize' ||
          id === 'road-first-aid' ||
          id === 'road-restitution' ||
          id === 'threaten' ||
          id === 'parley' ||
          id === 'eat' ||
          id === 'spare'
        ) {
          const response = await this.actorIntent(id);
          if (!response.ok) return;
          this.showQuestDialogue(
            profile.displayName,
            response.actorOutcome?.pages ?? ['Not now.'],
            {
              onClose: () => {
                this.closeQuestPopup();
                if (id === 'wake') void this.showRelationshipRoot(profile, true);
                else this.showPendingActorKnownFact();
              },
            },
            { closeLabel: id === 'wake' ? 'Talk' : 'Leave', nextLabel: 'Listen' },
            this.speakerForRelationshipProfile(profile, conversationPortraitId),
          );
          return;
        }
        if (id === 'take-quest') {
          const response = await this.actorIntent('take-quest');
          const quest = response.actorOutcome?.quest;
          if (!response.ok || !quest) return;
          if (quest.state !== 'available') {
            this.showQuestDialogue(
              profile.displayName,
              [
                `${quest.state === 'completed' ? 'Completed' : 'Already accepted'}: ${quest.label}.`,
              ],
              { onClose: () => this.closeQuestPopup() },
              { closeLabel: 'Leave' },
              this.speakerForRelationshipProfile(profile, conversationPortraitId),
            );
            return;
          }
          this.juice.questOffered();
          this.showQuestDialogue(
            profile.displayName,
            quest.pages,
            {
              onAccept: async () => {
                const accepted = await this.actorIntent('accept-quest');
                if (accepted.ok) {
                  this.juice.questAccepted();
                  if (accepted.actorOutcome?.pages?.length) {
                    this.showQuestDialogue(
                      profile.displayName,
                      accepted.actorOutcome.pages,
                      { onClose: () => this.closeQuestPopup() },
                      { closeLabel: 'Leave' },
                      this.speakerForRelationshipProfile(profile, conversationPortraitId),
                    );
                  } else this.closeQuestPopup();
                }
              },
              onReject: async () => {
                if (this.actorIntentPending) return;
                try {
                  const rejected = await this.actorIntent('reject-quest');
                  if (rejected.ok) this.juice.questRejected();
                } finally {
                  // A stale or failed offer must never trap the player in dialogue.
                  this.closeQuestPopup();
                }
              },
            },
            {
              acceptLabel: i18n.getCommon('quest.accept'),
              rejectLabel: i18n.getCommon('quest.refuse'),
              nextLabel: 'Next',
            },
            this.speakerForRelationshipProfile(profile, conversationPortraitId),
          );
          return;
        }
        if (id === 'open-gate') {
          const result = await this.gameConnection.send({
            type: 'worldInteraction',
            action: 'open-gate',
            playerId: this.snakeGame.getLocalPlayerId(),
          });
          if (result.ok)
            this.recordAchievementEvent({
              type: 'town:gateOpened',
              townId: this.snakeGame.getCurrentTown()?.id ?? 'unknown-town',
            });
          this.showQuestHintPopup(
            result.message ?? 'Unavailable.',
            result.ok ? '#b6ff6a' : '#ff6b6b',
          );
          this.closeVillageShop();
          this.paused = false;
          return;
        }
        if (id.startsWith('pay-fine:') || id === 'refuse-fine') {
          const response = await this.actorIntent(
            id === 'refuse-fine' ? 'refuse-fine' : 'pay-fine',
          );
          this.showQuestHintPopup(
            response.message ?? response.reason ?? 'Unavailable.',
            response.ok ? '#b6ff6a' : '#ff6b6b',
          );
          this.closeVillageShop();
          return;
        }
        if (id === 'card-table') {
          this.paused = false;
          this.showCardTableRoot(profile.displayName, false, actorRole === 'cardDealer', actorRole);
          return;
        }
        if (id === 'tavern-rest') {
          void this.actorIntent(id).then((result) => {
            this.showQuestHintPopup(
              result.message ?? result.reason ?? 'Not now.',
              result.ok ? '#b6ff6a' : '#ff6b6b',
            );
            this.skillTree.getOverlay().refresh();
            this.resumeGameplayAfterModal();
          });
          return;
        }
        if (id === 'run-for-mayor') {
          this.showMayoralPlatformChoice(profile, conversationPortraitId);
          return;
        }
        if (
          id === 'campaign-shake-hands' ||
          id === 'campaign-button' ||
          id === 'campaign-smear' ||
          id === 'campaign-buy-round' ||
          id === 'mayor-free-beer'
        ) {
          void this.actorIntent(id).then((result) => {
            this.showQuestHintPopup(
              result.message ?? result.reason ?? 'Not now.',
              result.ok ? '#b6ff6a' : '#ff6b6b',
            );
            this.skillTree.getOverlay().refresh();
            this.resumeGameplayAfterModal();
          });
          return;
        }
        if (id === 'buy-rumor') {
          this.showQuestHintPopup(this.currentTownActorLine(profile.displayName), '#fff3a8');
          this.closeVillageShop();
          this.paused = false;
          return;
        }
        if (id === 'guild-menu') {
          const town = this.snakeGame.getCurrentTown();
          this.paused = false;
          if (town) {
            this.showTownGuild(town);
          }
          return;
        }
        if (id === 'shop-closed') {
          const line = this.snakeGame.getActorClosedServiceLine(profile.actorId ?? '');
          this.showQuestDialogue(
            profile.displayName,
            [`"${line}"`],
            {
              onClose: () => {
                this.closeQuestPopup();
                this.showRelationshipRoot(profile, true);
              },
            },
            { closeLabel: 'Leave', nextLabel: 'Listen' },
            this.speakerForRelationshipProfile(profile, conversationPortraitId),
          );
          return;
        }
        if (id === 'shop') {
          this.paused = false;
          if (this.snakeGame.isCurrentRoomRaidActive()) {
            this.showQuestHintPopup(
              this.snakeGame.getCurrentRoomRaidMessage() ?? 'The shop is closed during the raid.',
              '#ffce7a',
            );
            return;
          }
          if (isRealtor(profile.actorId)) {
            this.openBank('property');
            return;
          }
          switch (getSnakeSceneSpecialShop(actorRole, this.isGarageMechanicProfile(profile))) {
            case 'garage':
              this.showGarageMechanicShop();
              return;
            case 'maneuver-trainer':
              this.showManeuverTrainerShop(profile.displayName);
              return;
            case 'generic':
              break;
          }
          if (this.isVillageShopkeeperProfile(profile)) {
            this.showVillageShopRoot(profile.displayName || 'Village Shopkeeper');
            return;
          }
          if (this.isGoblinShopkeeperProfile(profile)) {
            this.showGoblinShopRoot(profile.displayName || 'Goblin Clerk');
            return;
          }
          void this.actorIntent(id).then((result) => {
            if (result.ok && result.actorOutcome?.shop) {
              this.showActorShopRoot(result.actorOutcome.shop);
              return;
            }
            this.showQuestHintPopup(result.message ?? result.reason ?? 'Not now.', '#ff6b6b');
          });
          return;
        }
        if (id === 'pickpocket' || id === 'complete-wedding') {
          const response = await this.actorIntent(id);
          const result = response.actorOutcome?.relationship;
          if (result) {
            this.showQuestHintPopup(result.message ?? 'Unavailable.', result.color);
            if (id === 'complete-wedding') void this.showDatingScene(profile, result);
          }
          if (id === 'pickpocket') this.resumeGameplayAfterModal();
          return;
        }
        this.showDatingScene(profile);
      },
    );
  }

  private isGarageMechanicProfile(profile: RelationshipCandidateProfile): boolean {
    const room = this.snakeGame.getCurrentRoom();
    const mechanic = room.garage?.mechanic;
    return Boolean(
      mechanic &&
      (profile.id === this.snakeGame.getGarageMechanicRelationshipId(room.id, mechanic.id) ||
        profile.actorId === actorIdForTownResident(`garage:${room.id}`, mechanic.id, 'shopkeeper')),
    );
  }

  private isVillageShopkeeperProfile(profile: RelationshipCandidateProfile): boolean {
    const room = this.snakeGame.getCurrentRoom();
    const shopkeeper = room.village?.shopkeeper;
    return Boolean(
      shopkeeper &&
      (profile.id === `resident:${room.id}:${shopkeeper.id}` ||
        profile.actorId ===
          actorIdForTownResident(`village:${room.id}`, shopkeeper.id, 'shopkeeper')),
    );
  }

  private isGoblinShopkeeperProfile(profile: RelationshipCandidateProfile): boolean {
    const room = this.snakeGame.getCurrentRoom();
    const camp = room.goblinCamp;
    const shopkeeper = camp?.shopkeeper;
    return Boolean(
      camp &&
      shopkeeper &&
      (profile.id === `resident:${room.id}:${shopkeeper.id}` ||
        profile.actorId === actorIdForTownResident(camp.id, shopkeeper.id, 'shopkeeper')),
    );
  }

  private actorInteractionOptions(
    profile: RelationshipCandidateProfile,
    canPickpocket: boolean,
  ): Array<{ id: string; title: string; description: string }> {
    // The scene gathers inputs; the canonical assembler owns the shape, the
    // order, and every fallback.
    const fineOffer = profile.actorId ? this.snakeGame.getActorFineOffer(profile.actorId) : null;
    const actorMenu = profile.actorId
      ? this.snakeGame.getActorInteractionMenu(profile.actorId)
      : null;
    return buildRelationshipPopupOptions({
      menuOptions: actorMenu?.options ?? null,
      fineOffer: fineOffer
        ? {
            pursuing: fineOffer.pursuing,
            cost: fineOffer.cost,
            refusalEscalates: fineOffer.refusalEscalates,
          }
        : null,
      weddingAvailable: this.snakeGame.canCompleteWeddingWithProfile(profile),
      phoneExchangeAvailable:
        !this.sceneClient &&
        Boolean(profile.actorId) &&
        this.snakeGame.getInventory().getItemCount('weapon-snakephone') > 0 &&
        !this.snakeGame
          .getPhoneState()
          .contacts.some((contact) => contact.actorId === profile.actorId),
      canPickpocket,
      specialistOptions: this.townSpecialistInteractionOptions(profile),
      describeOption: (id) =>
        id === 'shop' && isRealtor(profile.actorId)
          ? 'Homes, financing and the furniture showroom.'
          : actorInteractionDescription(id),
    });
  }

  private townSpecialistInteractionOptions(
    profile: RelationshipCandidateProfile,
  ): Array<{ id: string; title: string; description: string }> {
    const actorRole = profile.actorId ? this.snakeGame.getActorRole(profile.actorId) : undefined;
    const room = this.snakeGame.getCurrentRoom();
    const town = room.town;
    const district = town ? getTownDistrictForRoom(town, room.id) : undefined;
    const guildActor =
      String(profile.factionId) === 'thieves-guild' ||
      actorRole === 'thiefContact' ||
      actorRole === 'thief' ||
      /Guild\b/.test(profile.displayName);
    const options: Array<{ id: string; title: string; description: string }> = [];
    if (
      profile.actorId &&
      this.snakeGame.getSettlements().length &&
      !this.snakeGame.getActorSystem().getActor(profile.actorId)?.flags.settled &&
      !this.snakeGame.getActorSystem().getActor(profile.actorId)?.schedule?.permanentDuty
    )
      options.push({
        id: 'town-invite',
        title: 'Invite to town',
        description: 'Offer a home or a shop in your settlement.',
      });
    const invitation = profile.actorId && this.snakeGame.getChurchInvite(profile.actorId);
    if (invitation)
      options.push({
        id: 'cult-invite',
        title: copy(invitation),
        description:
          invitation === 'disciple'
            ? copy('description')
            : copy('inviteHint', { name: this.snakeGame.getChurchName() }),
      });
    if (actorRole === 'bartender') {
      options.push({
        id: 'buy-rumor',
        title: 'Buy Rumor',
        description: 'Hear what the town thinks happened before it becomes true.',
      });
    }
    const cardTablesUnlocked = Boolean(this.getFlag<boolean>('cheat.cardTablesUnlocked'));
    if (
      actorRole === 'cardDealer' ||
      (room.village && actorRole === 'shopkeeper') ||
      (cardTablesUnlocked && profile.actorId)
    ) {
      options.push({
        id: 'card-table',
        title: 'Play Cards',
        description: 'Sit at the table and chase the score window.',
      });
    }
    if (town && (actorRole === 'guard' || actorRole === 'gateGuard')) {
      const nearbyGate = this.snakeGame.getNearbyTownGate();
      if (nearbyGate) {
        options.push({
          id: 'open-gate',
          title: nearbyGate.kind === 'exit' ? 'Open Back Gate' : 'Open Gate',
          description: nearbyGate.prompt,
        });
      }
    }
    if (town && district === 'guildHideout' && guildActor) {
      options.push({
        id: 'guild-menu',
        title: 'Guild Business',
        description: 'Talk jobs, fences, wanted posters, and black-market access.',
      });
    }
    return options;
  }

  private showMayoralPlatformChoice(
    profile: RelationshipCandidateProfile,
    portraitId?: string,
  ): void {
    this.paused = true;
    this.setChoicePopupVisible(true);
    this.villageShopPopup.show(
      `${profile.displayName}: Mayor Papers`,
      MAYORAL_PLATFORMS.map((platform) => ({
        id: platform.id,
        title: platform.label,
        description: platform.description,
      })),
      (platformId) => {
        this.setChoicePopupVisible(false);
        void this.snakeGame
          .chooseActorInteraction(
            profile.actorId ?? '',
            `run-for-mayor:${platformId as MayoralPlatformId}`,
          )
          .then((result) => {
            this.showQuestDialogue(
              profile.displayName,
              [
                result.ok
                  ? `"Filed. ${result.message} The Mayor's seal looks personally offended."`
                  : `"Denied. ${result.message}"`,
              ],
              {
                onClose: () => {
                  this.closeQuestPopup();
                  this.skillTree.getOverlay().refresh();
                  this.paused = false;
                },
              },
              { closeLabel: 'Leave', nextLabel: 'Listen' },
              { portraitId },
            );
          });
      },
    );
  }

  private actorInteractionTitle(profile: RelationshipCandidateProfile): string {
    const actorMenu = profile.actorId
      ? this.snakeGame.getActorInteractionMenu(profile.actorId)
      : null;
    return actorMenu ? `${actorMenu.title} (${actorMenu.moodSummary})` : profile.displayName;
  }

  private currentTownActorLine(displayName: string): string {
    const town = this.snakeGame.getCurrentTown();
    return town
      ? this.townGossipLine(town)
      : `${displayName} says this place has not organized itself enough to gossip properly.`;
  }

  private tryReadSign() {
    const room = this.snakeGame.getCurrentRoom();
    if (
      this.paused ||
      this.offeredQuest ||
      this.choicePopupVisible ||
      !room.signpost ||
      this.distanceFromHeadToLocal(room.signpost) > 1
    )
      return false;
    const routes = readSign(room, (id) => this.snakeGame.peekCachedRoom(id));
    const pin = this.getFlag<Destination>('ui.signpostPin');
    const choices: NormalizedChoiceOption[] = routes.map(({ label, arrow, distance, roomId }) => ({
      id: roomId,
      title: `${arrow} ${label} · ${distance} room${distance === 1 ? '' : 's'}`,
      description: pin?.roomId === roomId ? 'Remove map pin' : 'Mark on map',
    }));
    if (pin && !routes.some((r) => r.roomId === pin.roomId))
      choices.push({
        id: 'clear',
        title: 'Remove pin · ' + pin.label,
        description: 'Clear the signpost marker.',
      });
    choices.push({ id: 'leave', title: 'Leave', description: 'Keep walking.' });
    this.paused = true;
    this.setChoicePopupVisible(true);
    this.villageShopPopup.show('Signpost', choices, (id) => {
      const target = routes.find((r) => r.roomId === id);
      if (id === 'clear' || target)
        this.setFlag(
          'ui.signpostPin',
          target && target.roomId !== pin?.roomId
            ? { roomId: target.roomId, label: target.label }
            : undefined,
        );
      this.paused = false;
      this.setChoicePopupVisible(false);
      this.isDirty = true;
    });
    return true;
  }

  private getLibertyStructureHint(room: ReturnType<SnakeGame['getCurrentRoom']>): string | null {
    const interact = this.getInteractPromptText();
    if (
      room.gridironYard &&
      [room.gridironYard.coach, ...room.gridironYard.players].some(
        (npc) => this.distanceFromHeadToLocal(npc) <= 2,
      )
    ) {
      return `Play football at ${room.gridironYard.fieldName} (${interact})`;
    }
    if (
      room.allNiteDiner &&
      [room.allNiteDiner.cook, room.allNiteDiner.waitress, room.allNiteDiner.regular].some(
        (npc) => this.distanceFromHeadToLocal(npc) <= 2,
      )
    ) {
      return `Order at ${room.allNiteDiner.dinerName} (${interact})`;
    }
    if (
      room.fireworkStand &&
      [room.fireworkStand.vendor, room.fireworkStand.inspector].some(
        (npc) => this.distanceFromHeadToLocal(npc) <= 2,
      )
    ) {
      return `Shop at ${room.fireworkStand.standName} (${interact})`;
    }
    if (
      room.roadsideMonument &&
      [room.roadsideMonument.docent, room.roadsideMonument.ranger].some(
        (npc) => this.distanceFromHeadToLocal(npc) <= 2,
      )
    ) {
      return `Visit ${room.roadsideMonument.monumentName} (${interact})`;
    }
    if (
      room.jackalopeLodge &&
      [room.jackalopeLodge.elder, ...room.jackalopeLodge.witnesses].some(
        (npc) => this.distanceFromHeadToLocal(npc) <= 2,
      )
    ) {
      return `Hear a tall tale at ${room.jackalopeLodge.lodgeName} (${interact})`;
    }
    if (
      room.motelPool &&
      [room.motelPool.clerk, room.motelPool.maintenance].some(
        (npc) => this.distanceFromHeadToLocal(npc) <= 2,
      )
    ) {
      return `Check in at ${room.motelPool.poolName} (${interact})`;
    }
    if (
      room.billboardOracle &&
      this.distanceFromHeadToLocal(room.billboardOracle.signPainter) <= 2
    ) {
      return `Read the billboard prophecy (${interact})`;
    }
    if (room.roadCrew && this.distanceFromHeadToLocal(room.roadCrew.ranger) <= 2) {
      return `Ask for roadside assistance on ${room.roadCrew.roadName} (${interact})`;
    }
    return null;
  }

  private libertyLine(role: LibertyNpcRole, seed = 0): string {
    return getLibertyNpcLine(role, seed + this.snakeGame.getScore());
  }

  private tryInteractLibertyStructure(): boolean {
    if (this.paused || this.offeredQuest || this.choicePopupVisible) {
      return false;
    }
    const room = this.snakeGame.getCurrentRoom();
    const option = this.getLibertyStructureHint(room);
    if (!option) {
      return false;
    }
    const choices: NormalizedChoiceOption[] = [];
    let title = 'Liberty Badlands';
    if (
      room.gridironYard &&
      [room.gridironYard.coach, ...room.gridironYard.players].some(
        (npc) => this.distanceFromHeadToLocal(npc) <= 2,
      )
    ) {
      title = room.gridironYard.fieldName;
      choices.push(
        {
          id: 'liberty-football',
          title: 'Hail Mary Drill',
          description: this.libertyLine('coach', 1),
        },
        {
          id: 'liberty-football-blitz',
          title: 'Blitz Drill',
          description: this.libertyLine('coach', 2),
        },
      );
    } else if (
      room.allNiteDiner &&
      [room.allNiteDiner.cook, room.allNiteDiner.waitress, room.allNiteDiner.regular].some(
        (npc) => this.distanceFromHeadToLocal(npc) <= 2,
      )
    ) {
      title = room.allNiteDiner.dinerName;
      choices.push(
        {
          id: 'liberty-diner-pie',
          title: 'Pie Slice - 12 score',
          description: this.libertyLine('waitress', 1),
        },
        {
          id: 'liberty-diner-coffee',
          title: 'Bottomless Coffee - 8 score',
          description: this.libertyLine('regular', 2),
        },
        {
          id: 'liberty-diner-blue-plate',
          title: 'Blue Plate Special - 20 score',
          description: this.libertyLine('cook', 3),
        },
        {
          id: 'liberty-diner-hashbrowns',
          title: 'Hash Browns - 10 score',
          description: this.libertyLine('cook', 4),
        },
      );
    } else if (
      room.fireworkStand &&
      [room.fireworkStand.vendor, room.fireworkStand.inspector].some(
        (npc) => this.distanceFromHeadToLocal(npc) <= 2,
      )
    ) {
      title = room.fireworkStand.standName;
      choices.push(
        {
          id: 'liberty-firework-football',
          title: 'Bottle-Rocket Football - 18 score',
          description: this.libertyLine('fireworkVendor', 1),
        },
        {
          id: 'liberty-firework-roman-candle',
          title: 'Roman Candle Pack - 28 score',
          description: this.libertyLine('inspector', 2),
        },
        {
          id: 'liberty-firework-sparkler',
          title: 'Sparkler Trail - 12 score',
          description: this.libertyLine('fireworkVendor', 3),
        },
      );
    } else if (
      room.roadsideMonument &&
      [room.roadsideMonument.docent, room.roadsideMonument.ranger].some(
        (npc) => this.distanceFromHeadToLocal(npc) <= 2,
      )
    ) {
      title = room.roadsideMonument.monumentName;
      choices.push(
        {
          id: 'liberty-monument-blessing',
          title: 'Read the Plaque',
          description: this.libertyLine('docent', 1),
        },
        {
          id: 'liberty-monument-donate',
          title: 'Donate to the Gift Shop - 15 score',
          description: this.libertyLine('ranger', 2),
        },
      );
    } else if (
      room.jackalopeLodge &&
      [room.jackalopeLodge.elder, ...room.jackalopeLodge.witnesses].some(
        (npc) => this.distanceFromHeadToLocal(npc) <= 2,
      )
    ) {
      title = room.jackalopeLodge.lodgeName;
      choices.push(
        {
          id: 'liberty-lodge-tale',
          title: 'Hear the Tall Tale',
          description: this.libertyLine('elder', 1),
        },
        {
          id: 'liberty-lodge-whistle',
          title: 'Buy Antler Whistle - 16 score',
          description: this.libertyLine('witness', 2),
        },
      );
    } else if (
      room.motelPool &&
      [room.motelPool.clerk, room.motelPool.maintenance].some(
        (npc) => this.distanceFromHeadToLocal(npc) <= 2,
      )
    ) {
      title = room.motelPool.poolName;
      choices.push(
        {
          id: 'liberty-motel-cooldown',
          title: 'Chlorine Cooldown - 8 score',
          description: this.libertyLine('motelClerk', 1),
        },
        {
          id: 'liberty-motel-lost-found',
          title: 'Lost & Found Dive - 14 score',
          description: this.libertyLine('maintenance', 2),
        },
      );
    } else if (
      room.billboardOracle &&
      this.distanceFromHeadToLocal(room.billboardOracle.signPainter) <= 2
    ) {
      title = room.billboardOracle.slogan;
      choices.push({
        id: 'liberty-billboard-contract',
        title: 'Sign the Ad Contract',
        description: this.libertyLine('signPainter', 1),
      });
    } else if (room.roadCrew && this.distanceFromHeadToLocal(room.roadCrew.ranger) <= 2) {
      title = room.roadCrew.roadName;
      choices.push({
        id: 'liberty-roadside-assistance',
        title: 'Roadside Assistance - 10 score',
        description: this.libertyLine('roadCrew', 1),
      });
    }
    if (choices.length === 0) {
      return false;
    }
    choices.push({ id: 'liberty-leave', title: 'Leave', description: 'Return to the red dirt.' });
    this.paused = true;
    this.setChoicePopupVisible(true);
    this.villageShopPopup.show(title, choices, (id) => {
      this.handleLibertyChoice(id);
      this.paused = false;
      this.setChoicePopupVisible(false);
      this.isDirty = true;
    });
    return true;
  }

  private handleLibertyChoice(id: string): void {
    if (id === 'liberty-leave') {
      return;
    }
    if (id === 'liberty-football') {
      this.runFootballCatchPlay();
      return;
    }
    if (id === 'liberty-football-blitz') {
      this.runFootballCatchPlay();
      this.grantFootballThrow(1);
      this.snakeGame.addScore(20);
      this.juice.gridironCrowdRoar(this.scale.width / 2, 90);
      this.showQuestHintPopup('Blitz survived. +20 score and an extra football throw.', '#f3eee2');
      return;
    }
    if (id === 'liberty-diner-pie') {
      if (!this.spendScore(12, 'Pie Slice')) return;
      this.snakeGame.growSnake(2);
      this.clearTemperatureState();
      this.showQuestHintPopup(
        'Pie acquired. +2 length. The heat looks briefly embarrassed.',
        '#9ad1ff',
      );
      return;
    }
    if (id === 'liberty-diner-coffee') {
      if (!this.spendScore(8, 'Bottomless Coffee')) return;
      this.setFlag('liberty.caffeineCatches', 2);
      this.juice.neonFlicker(this.scale.width / 2, 80);
      this.showQuestHintPopup(
        'Coffee hits like a legal document with caffeine. Next two football catches pay double.',
        '#9ad1ff',
      );
      return;
    }
    if (id === 'liberty-diner-blue-plate') {
      if (!this.spendScore(20, 'Blue Plate Special')) return;
      const roll = Math.floor(this.random() * 3);
      if (roll === 0) {
        this.snakeGame.growSnake(3);
        this.showQuestHintPopup('Blue Plate Special: Monumental Appetite. +3 length.', '#f3eee2');
      } else if (roll === 1) {
        this.grantFootballThrow(2);
        this.showQuestHintPopup(
          'Blue Plate Special: Fourth Quarter Arm. +2 football throws.',
          '#9ad1ff',
        );
      } else {
        this.clearTemperatureState();
        this.setFlag('liberty.nextAppleBonus', 35);
        this.showQuestHintPopup(
          'Blue Plate Special: Long Weekend. Heat reset and next apple gets +35 score.',
          '#f3eee2',
        );
      }
      this.juice.neonFlicker(this.scale.width / 2, 80);
      return;
    }
    if (id === 'liberty-diner-hashbrowns') {
      if (!this.spendScore(10, 'Hash Browns')) return;
      this.snakeGame.growSnake(1);
      this.grantFootballThrow(1);
      this.showQuestHintPopup('Hash browns acquired. +1 length and one football throw.', '#f3eee2');
      return;
    }
    if (id === 'liberty-firework-football') {
      if (!this.spendScore(18, 'Bottle-Rocket Football')) return;
      this.grantFootballThrow(1);
      this.juice.fireworkPop(this.scale.width / 2, 90);
      this.showQuestHintPopup(
        'One bottle-rocket football ready. Click or tap to throw it.',
        '#9ad1ff',
      );
      return;
    }
    if (id === 'liberty-firework-roman-candle') {
      if (!this.spendScore(28, 'Roman Candle Pack')) return;
      this.grantFootballThrow(3);
      this.juice.fireworkPop(this.scale.width / 2 - 24, 90);
      this.juice.fireworkPop(this.scale.width / 2 + 24, 100);
      this.showQuestHintPopup('Roman candle pack armed. Three football throws ready.', '#9ad1ff');
      return;
    }
    if (id === 'liberty-firework-sparkler') {
      if (!this.spendScore(12, 'Sparkler Trail')) return;
      this.setFlag('liberty.nextAppleBonus', 26);
      this.juice.fireworkPop(this.scale.width / 2, 90);
      this.showQuestHintPopup('Sparkler trail pops safely. Next apple gets +26 score.', '#f3eee2');
      return;
    }
    if (id === 'liberty-monument-blessing') {
      this.snakeGame.addScore(25);
      this.clearTemperatureState();
      this.juice.monumentSparkle(this.scale.width / 2, 86);
      this.showQuestHintPopup('The plaque makes several claims. +25 score. Heat reset.', '#f3eee2');
      return;
    }
    if (id === 'liberty-monument-donate') {
      if (!this.spendScore(15, 'Gift Shop Donation')) return;
      this.setFlag('liberty.nextAppleBonus', 45);
      this.grantFootballThrow(1);
      this.juice.monumentSparkle(this.scale.width / 2, 86);
      this.showQuestHintPopup(
        'Donation receipt blessed. Next apple gets +45 score and one commemorative football.',
        '#f3eee2',
      );
      return;
    }
    if (id === 'liberty-lodge-tale') {
      this.snakeGame.addScore(12);
      this.snakeGame.growSnake(1);
      this.showQuestHintPopup(
        'The story grows in the telling. So do you. +1 length, +12 score.',
        '#f3eee2',
      );
      return;
    }
    if (id === 'liberty-lodge-whistle') {
      if (!this.spendScore(16, 'Antler Whistle')) return;
      this.snakeGame.growSnake(2);
      this.snakeGame.addScore(10);
      this.juice.monumentSparkle(this.scale.width / 2, 86);
      this.showQuestHintPopup(
        'The whistle makes a sound only witnesses understand. +2 length.',
        '#f3eee2',
      );
      return;
    }
    if (id === 'liberty-motel-cooldown') {
      if (!this.spendScore(8, 'Chlorine Cooldown')) return;
      this.clearTemperatureState();
      this.snakeGame.addScore(12);
      this.juice.neonFlicker(this.scale.width / 2, 80);
      this.showQuestHintPopup('Pool rules observed. Heat reset, +12 score.', '#9ad1ff');
      return;
    }
    if (id === 'liberty-motel-lost-found') {
      if (!this.spendScore(14, 'Lost & Found Dive')) return;
      this.grantFootballThrow(1);
      this.snakeGame.addScore(22);
      this.showQuestHintPopup(
        'You skim up a room key and a football. +22 score, +1 throw.',
        '#9ad1ff',
      );
      return;
    }
    if (id === 'liberty-billboard-contract') {
      this.snakeGame.addScore(30);
      this.juice.neonFlicker(this.scale.width / 2, 80);
      this.showQuestHintPopup('The billboard nods in vinyl. +30 score.', '#9ad1ff');
      return;
    }
    if (id === 'liberty-roadside-assistance') {
      if (!this.spendScore(10, 'Roadside Assistance')) return;
      this.clearTemperatureState();
      this.grantFootballThrow(1);
      this.showQuestHintPopup(
        'Detour approved. Heat reset and one football throw ready.',
        '#f3eee2',
      );
    }
  }

  private spendScore(cost: number, label: string): boolean {
    if (this.snakeGame.getScore() < cost) {
      this.showQuestHintPopup(`${label} costs ${cost} score.`, '#ff6b6b');
      return false;
    }
    this.snakeGame.addScore(-cost);
    return true;
  }

  private grantFootballThrow(amount: number): void {
    const current = Number(this.getFlag<number>('equipment.libertyFootballCharges') ?? 0);
    this.setFlag('equipment.libertyFootballCharges', current + amount);
  }

  private runFootballCatchPlay(): void {
    const room = this.snakeGame.getCurrentRoom();
    const head = this.snakeGame.getSnakeBody()[0];
    if (!room.gridironYard || !head) {
      return;
    }
    const [roomX, roomY] = this.parseRoomCoordinates(room.id);
    const local = { x: head.x - roomX * this.grid.cols, y: head.y - roomY * this.grid.rows };
    const coachWorld = this.tileToWorldLocalInRoom(room.gridironYard.coach);
    const catchWorld = this.tileToWorldLocalInRoom(local);
    this.juice.footballPass(coachWorld.x, coachWorld.y, catchWorld.x, catchWorld.y);
    const direction =
      Math.abs(local.x - room.gridironYard.coach.x) >= Math.abs(local.y - room.gridironYard.coach.y)
        ? { x: Math.sign(local.x - room.gridironYard.coach.x), y: 0 }
        : { x: 0, y: Math.sign(local.y - room.gridironYard.coach.y) };
    const spawned = this.snakeGame.spawnFootball(room.id, room.gridironYard.coach, direction, {
      target: local,
      maxAge: 12,
    });
    if (spawned) {
      this.showQuestHintPopup(
        'Ball is live. Run it down and catch it before the desert does.',
        '#f3eee2',
      );
    } else {
      this.grantFootballThrow(1);
      this.showQuestHintPopup('Coach hands you the ball. One football throw ready.', '#f3eee2');
    }
  }

  private townGossipLine(town: TownStructure): string {
    if (town.wantedLevel >= 3 || (town.suspicion ?? 0) >= 65) {
      return 'Keep your head down. The guards are counting shadows and calling half of them snakes.';
    }
    switch (town.mood) {
      case 'festival':
        return 'Festival lanterns are up. Even the bailiff is pretending to have a soul.';
      case 'foodShortage':
        return 'Food is short. People are smiling with their teeth closed.';
      case 'crimeWave':
        return 'Everyone has lost something this week. Some people lost patience first.';
      case 'curfew':
        return 'Curfew bell rings early now. The guards like the sound too much.';
      case 'weddingSeason':
        return 'Half the town is marrying, feuding, or buying flowers for both.';
      case 'funeralWeek':
        return 'Speak softly. The town has been burying more names than usual.';
      case 'plagueScare':
        return 'People are washing coins before touching them. It has not improved the coins.';
      default:
        return 'Town is town. Notice board lies, market complains, guards stare.';
    }
  }

  private describeRelationshipReward(reward: RelationshipReward): string {
    switch (reward.kind) {
      case 'item':
        return `Relationship reward: ${reward.itemId} x${reward.count}.`;
      case 'card':
        return `Relationship reward: ${reward.cardId === 'random' ? 'a card' : reward.cardId}.`;
      case 'perk':
        return 'Relationship perk unlocked.';
      case 'temporaryBuff':
        return `Relationship buff active for ${reward.durationRooms} rooms.`;
      case 'shopDiscount':
        return `Relationship discount active for ${reward.rooms} rooms.`;
      case 'mapHint':
        return 'Relationship map hint recorded.';
      case 'rescueChance':
        return `Relationship rescue chance improved by ${reward.percent}%.`;
      case 'cosmetic':
        return 'Relationship cosmetic unlocked.';
      case 'score':
        return `Relationship reward: +${reward.amount} score.`;
    }
  }

  private async showDatingScene(
    profile: RelationshipCandidateProfile,
    result?: RelationshipEventResult,
  ): Promise<void> {
    this.paused = true;
    this.skillTree.hideOverlay();
    const response = await this.actorIntent(result ? 'dating-refresh' : 'dating');
    const facts = response.actorOutcome?.dating;
    if (!facts) return;
    if (!result && facts.cutscene) {
      this.showDatingCutscenePage(profile, facts.cutscene, 0);
      return;
    }
    const talk = facts.talk;
    this.datingScenePopup.show({
      profile,
      state: result?.state ?? this.snakeGame.getRelationshipState(profile) ?? talk.state,
      line: this.extractFirstQuotedLine(result?.message) ?? talk.line,
      result: result,
      actions: this.getDatingSceneActions(
        profile,
        result?.state ?? this.snakeGame.getRelationshipState(profile) ?? talk.state,
      ),
      onAction: (action) => this.handleDatingSceneAction(profile, action),
    });
    this.playRelationshipResultJuice(result);
  }

  private showDatingCutscenePage(
    profile: RelationshipCandidateProfile,
    pages: readonly string[],
    index: number,
  ): void {
    const state = this.snakeGame.getRelationshipState(profile);
    const page = pages[index] ?? pages[pages.length - 1] ?? '';
    const isSpoken = /^".*"$/.test(page.trim());
    this.datingScenePopup.show({
      profile,
      state,
      line: isSpoken ? page.replace(/^"|"$/g, '') : page,
      lineIsNarration: !isSpoken,
      actions: [
        { id: 'continue', label: index < pages.length - 1 ? 'Continue' : 'Back' },
        { id: 'leave', label: 'Leave', tone: 'quiet' },
      ],
      onAction: (action) => {
        if (action === 'leave') {
          this.datingScenePopup.hide();
          this.resumeGameplayAfterModal();
          return;
        }
        if (index < pages.length - 1) {
          this.showDatingCutscenePage(profile, pages, index + 1);
          return;
        }
        this.showDatingScene(profile, {
          ok: true,
          title: profile.displayName,
          message: '',
          color: '#ffbdfd',
          state,
        });
      },
    });
  }

  private playRelationshipResultJuice(result?: RelationshipEventResult): void {
    if (!result?.message) return;
    const tier = this.relationshipTierFromMessage(result.message);
    if (!tier) return;
    this.juice.relationshipChoice(tier);
    this.playControllerFeedback(
      tier === 'loved' || tier === 'liked'
        ? 'reward'
        : tier === 'disliked' || tier === 'hated'
          ? 'error'
          : 'confirm',
    );
  }

  private relationshipTierFromMessage(
    message: string,
  ): 'loved' | 'liked' | 'neutral' | 'disliked' | 'hated' | null {
    if (/^Loved:/m.test(message)) return 'loved';
    if (/^Liked:/m.test(message)) return 'liked';
    if (/^Neutral:/m.test(message)) return 'neutral';
    if (/^Disliked:/m.test(message)) return 'disliked';
    if (/^Hated:/m.test(message)) return 'hated';
    return null;
  }

  private getDatingSceneActions(
    profile: RelationshipCandidateProfile,
    state?: { stage?: string; romanceOptIn?: boolean; resentment?: number; jealousy?: number },
  ): readonly DatingSceneButton[] {
    const stage = state?.stage ?? 'stranger';
    const needsApology =
      Number(state?.resentment ?? 0) > 0 ||
      Number(state?.jealousy ?? 0) > 0 ||
      stage === 'estranged';
    const labels: Record<string, string> = {
      talk: 'Talk',
      gift: 'Gift',
      flirt: 'Flirt',
      'ask-out': 'Ask Out',
      date: 'Date',
      propose: 'Propose',
      reassure: 'Reassure',
      apologize: 'Apologize',
      explain: 'Explain',
      family: 'Family',
      'discuss-arrangement': 'Arrangement',
      divorce: 'Divorce',
      'break-up': 'Break Up',
      plead: 'Plead',
      fight: 'Fight',
      run: 'Run',
    };
    const danger = new Set(['divorce', 'break-up', 'fight', 'run']);
    const available = this.snakeGame.getRelationshipActions(profile);
    const actions = available
      .filter((id) => id !== 'talk' || !available.includes('flirt'))
      .map((id) => ({
        id: id as DatingSceneAction,
        label:
          id === 'talk' && (stage === 'dating' || stage === 'lover' || stage === 'married')
            ? 'Flirt'
            : (labels[id] ?? id),
        tone: danger.has(id) ? ('danger' as const) : undefined,
        disabled: id === 'apologize' && !needsApology,
        reason: id === 'apologize' && !needsApology ? 'no hurt' : undefined,
      }));
    return [...actions, { id: 'leave', label: 'Leave' }];
  }

  private async handleDatingSceneAction(
    profile: RelationshipCandidateProfile,
    action: DatingSceneAction,
  ): Promise<void> {
    if (this.activeDatingSequence) {
      this.handleDatingSequenceAction(action);
      return;
    }
    if (action === 'leave') {
      this.datingScenePopup.hide();
      this.resumeGameplayAfterModal();
      this.activeDatingSequence = null;
      this.skillTree.getOverlay().refresh();
      return;
    }
    if (action === 'gift') {
      this.showRelationshipGiftPicker(profile);
      return;
    }
    if (action === 'discuss-arrangement') {
      this.showRelationshipArrangementPicker(profile);
      return;
    }
    if (action === 'talk' || action === 'flirt' || action === 'date') {
      this.startDatingSequence(profile, action);
      return;
    }
    const response = await this.gameConnection.send({
      type: 'relationshipAction',
      actorId: profile.actorId ?? '',
      choice: action as RelationshipChoice,
      playerId: this.snakeGame.getLocalPlayerId(),
    });
    const result = response.relationshipResult;
    if (!result) return;
    if (action === 'divorce')
      this.recordAchievementEvent({ type: 'relationship:divorced', relationshipId: profile.id });
    if (action === 'child-hug' && result.ok) {
      this.juice.childHug();
      if (!this.achievementMotherLove.has(profile.id)) {
        this.achievementMotherLove.add(profile.id);
        this.recordAchievementEvent({
          type: 'relationship:motherLove',
          relationshipId: profile.id,
        });
      }
    }
    this.showDatingScene(profile, result);
    this.skillTree.getOverlay().refresh();
  }

  private async startDatingSequence(
    profile: RelationshipCandidateProfile,
    kind: Extract<RelationshipChoice, 'talk' | 'flirt' | 'date'>,
  ): Promise<void> {
    const response = await this.datingIntent({ action: 'start', kind });
    const event = response.actorOutcome?.sequence;
    if (!event) return;
    this.activeDatingSequence = {
      profile,
      kind,
      pages: event.pages,
      index: 0,
      branchResults: event.branchResults,
    };
    this.renderDatingSequence();
  }

  private handleDatingSequenceAction(action: DatingSceneAction): void {
    const sequence = this.activeDatingSequence;
    if (!sequence) return;
    if (action === 'leave') {
      this.activeDatingSequence = null;
      this.showDatingScene(sequence.profile);
      return;
    }
    if (sequence.kind === 'date' && String(action).startsWith('branch-')) {
      if (this.actorIntentPending) return;
      void this.datingIntent({ action: 'choose', branchId: action }).then((response) => {
        if (this.activeDatingSequence !== sequence) return;
        const event = response.actorOutcome?.sequence;
        if (!event) return;
        sequence.pages = event.pages;
        sequence.branchResults = event.branchResults;
        sequence.index = 0;
        sequence.terminalResult = response.actorOutcome?.relationship;
        this.renderDatingSequence();
      });
      return;
    }
    if (String(action).startsWith('branch-')) {
      const result = sequence.branchResults[action];
      sequence.branchOutcome = result?.outcome;
      sequence.branchId = String(action);
      sequence.branchText = undefined;
      if (result?.followUpPages?.length) {
        sequence.pages.splice(sequence.index + 1, 0, ...result.followUpPages);
      }
      sequence.index += 1;
      this.renderDatingSequence();
      return;
    }
    if (action === 'continue') {
      sequence.index += 1;
      this.renderDatingSequence();
    }
  }

  private renderDatingSequence(): void {
    const sequence = this.activeDatingSequence;
    if (!sequence) return;
    if (sequence.index >= sequence.pages.length) {
      this.activeDatingSequence = null;
      if (sequence.kind === 'date') {
        void this.showDatingScene(sequence.profile, sequence.terminalResult);
        this.skillTree.getOverlay().refresh();
        return;
      }
      void this.datingIntent({ action: 'choose', branchId: sequence.branchId }).then((response) => {
        const result = response.actorOutcome?.relationship;
        if (result) void this.showDatingScene(sequence.profile, result);
        this.skillTree.getOverlay().refresh();
      });
      return;
    }
    const page = sequence.pages[sequence.index]!;
    const state = this.snakeGame.getRelationshipState(sequence.profile);
    this.datingScenePopup.show({
      profile: sequence.profile,
      state,
      line: page.line,
      lineIsNarration: page.lineIsNarration,
      backdrop: page.backdrop,
      dateTitle: page.dateTitle,
      chemistry: page.chemistry,
      result: {
        ok: true,
        title: sequence.profile.displayName,
        message: page.result ?? '',
        color: '#ffbdfd',
        state,
        outcome: page.juiceTier
          ? {
              tier: page.juiceTier,
              mood:
                page.juiceTier === 'loved' || page.juiceTier === 'liked'
                  ? 'happy'
                  : page.juiceTier === 'hated'
                    ? 'angry'
                    : page.juiceTier === 'disliked'
                      ? 'sad'
                      : 'neutral',
            }
          : undefined,
      },
      actions: page.actions ?? [
        { id: 'continue', label: 'Continue' },
        ...(sequence.kind === 'date'
          ? []
          : [{ id: 'leave' as const, label: 'Back', tone: 'quiet' as const }]),
      ],
      onAction: (action) => this.handleDatingSceneAction(sequence.profile, action),
    });
    if (page.juiceTier) {
      this.juice.relationshipChoice(page.juiceTier);
    }
  }

  private extractFirstQuotedLine(message?: string): string | null {
    if (!message) return null;
    const match = message.match(/"([^"]+)"/);
    return match?.[1] ?? null;
  }

  private showRelationshipGiftPicker(profile: RelationshipCandidateProfile): void {
    const gifts = this.snakeGame.getGiftableItems();
    if (gifts.length === 0) {
      this.showDatingScene(profile, {
        ok: false,
        title: profile.displayName,
        message: 'You have nothing giftable. Romance, like war, resents empty hands.',
        color: '#ff6b6b',
      });
      return;
    }
    this.datingScenePopup.hide();
    this.setChoicePopupVisible(true);
    this.villageShopPopup.show(
      `${profile.displayName}: Gift`,
      [
        ...gifts.slice(0, 12).map((gift) => ({
          id: gift.itemId,
          title: `${gift.name} x${gift.count}`,
          description: 'Give one. The reaction depends on taste, memory, and mood.',
        })),
        { id: 'cancel', title: 'Cancel', description: 'Do not give a gift.' },
      ],
      async (itemId) => {
        this.setChoicePopupVisible(false);
        if (itemId === 'cancel') {
          this.showDatingScene(profile);
          return;
        }
        const response = await this.datingIntent({ action: 'gift', itemId });
        const result = response.actorOutcome?.relationship;
        if (!result) return;
        this.showDatingScene(profile, result);
        this.skillTree.getOverlay().refresh();
      },
    );
  }

  private showRelationshipArrangementPicker(profile: RelationshipCandidateProfile): void {
    this.datingScenePopup.hide();
    this.setChoicePopupVisible(true);
    this.villageShopPopup.show(
      `${profile.displayName}: Arrangement`,
      [
        {
          id: 'monogamy',
          title: 'Exclusive Vow',
          description: 'Promise that the marriage is exclusive. Possessive spouses may love this.',
        },
        {
          id: 'open-honesty',
          title: 'Open Honesty',
          description: 'Ask for honest freedom to love others without secrets.',
        },
        {
          id: 'transactional',
          title: 'Written Terms',
          description: 'Draft practical terms, boundaries, and disclosure rules.',
        },
        {
          id: 'reassure',
          title: 'Reassure',
          description: 'Drop the negotiation and make them feel chosen.',
        },
        { id: 'cancel', title: 'Cancel', description: 'Leave the arrangement alone.' },
      ],
      async (choiceId) => {
        this.setChoicePopupVisible(false);
        if (choiceId === 'cancel') {
          this.showDatingScene(profile);
          return;
        }
        const choice = ['monogamy', 'open-honesty', 'transactional', 'reassure'].find(
          (entry) => entry === choiceId,
        );
        if (
          choice !== 'monogamy' &&
          choice !== 'open-honesty' &&
          choice !== 'transactional' &&
          choice !== 'reassure'
        )
          return;
        const response = await this.datingIntent({ action: 'arrangement', choice });
        const result = response.actorOutcome?.relationship;
        if (!result) return;
        this.showDatingScene(profile, result);
        this.skillTree.getOverlay().refresh();
      },
    );
  }

  private async handleNpcInsult(
    _roomId: string,
    giverName: string,
    portraitId?: string,
  ): Promise<void> {
    const response = await this.gameConnection.send({
      type: 'worldInteraction',
      action: 'insult',
      playerId: this.snakeGame.getLocalPlayerId(),
    });
    const insult = response.npcDisposition;
    if (!insult) {
      this.closeQuestPopup();
      return;
    }
    if (insult.hostility === 'warning') {
      this.showQuestDialogue(
        giverName,
        [
          'The air around them hardens. Even the room seems to draw back a little, as if it has seen this turn before and remembers the cost of it.',
          `"Mind your tongue, snake. I have buried kinder creatures for less, and the ground did not trouble itself to call me unjust."`,
          `"Slight me again and this conversation will have to continue in the uglier language kept by powder, blood, and ringing tile."`,
        ],
        {
          onClose: () => this.closeQuestPopup(),
        },
        {
          closeLabel: 'Back off',
        },
        { portraitId },
      );
      return;
    }
    if (insult.hostility === 'hostile') {
      this.showQuestDialogue(
        giverName,
        [
          `${giverName} goes still in the way a drawn blade is still: not restful, only decided.`,
          `"That is enough. I offered you the dignity of words first. Do not complain now that the lesson has been translated into something your nerves can understand."`,
          'Their hand moves toward the weapon with the grim familiarity of ritual.',
        ],
        {
          onClose: () => this.closeQuestPopup(),
        },
        {
          closeLabel: 'Fight',
        },
        { portraitId },
      );
      return;
    }
    this.closeQuestPopup();
  }

  private customerServicePopupActive = false;
  private customerServiceLine: string | null = null;

  /**
   * Presents the pesky big-corp customer-service agent dialog when one has
   * walked up next to the player. Local-mode only: the harassment is a
   * cosmetic nuisance with zero authoritative state, so hosted sessions keep
   * their serenity (and we keep our survey quota).
   */
  private maybePresentCustomerServiceEncounter(): void {
    if (this.sceneClient) return;
    const view = this.snakeGame.getCustomerServiceEncounterView();
    if (!view) {
      if (this.customerServicePopupActive) {
        this.customerServicePopupActive = false;
        this.customerServiceLine = null;
        if (this.questPopup.isVisible()) {
          this.closeQuestPopup();
        }
      }
      return;
    }
    if (this.customerServicePopupActive && this.questPopup.isVisible()) {
      if (view.line !== this.customerServiceLine) {
        this.customerServiceLine = view.line;
        this.questPopup.replaceDialogueLine(view.line);
      }
      return;
    }
    if (this.customerServicePopupActive && !this.questPopup.isVisible()) {
      this.customerServicePopupActive = false;
      this.customerServiceLine = null;
      return;
    }
    if (
      this.paused ||
      this.questPopup.isVisible() ||
      this.villageShopPopup?.isVisible() ||
      this.datingScenePopup?.isVisible() ||
      this.skillTree?.isOverlayVisible()
    ) {
      return;
    }
    if (!view.prompted) {
      return;
    }
    this.customerServicePopupActive = true;
    this.customerServiceLine = view.line;
    this.showQuestDialogue(
      `${view.agent.name} — ${view.agent.corporation}`,
      [view.line],
      {
        onClose: () => this.handleCustomerServiceNext(),
      },
      { nextLabel: 'Next' },
      { portraitId: view.agent.portraitId, actorId: view.actorId },
    );
  }

  private handleCustomerServiceNext(): void {
    const speakerActorId = this.snakeGame.getCustomerServiceEncounterView()?.actorId;
    const outcome = this.snakeGame.pressCustomerServiceNext();
    if (outcome.status === 'escaped') {
      this.customerServicePopupActive = false;
      this.customerServiceLine = null;
      this.showQuestDialogue(
        `${outcome.encounter.agent.name} — ${outcome.encounter.agent.corporation}`,
        [...outcome.encounter.surveyLines],
        {
          onClose: () => {
            this.closeQuestPopup();
            this.snakeGame.finishCustomerServiceSurvey();
          },
        },
        { nextLabel: 'Next' },
        {
          portraitId: outcome.encounter.agent.portraitId,
          actorId: speakerActorId,
        },
      );
      return;
    }
    const view = this.snakeGame.getCustomerServiceEncounterView();
    if (view && this.questPopup.isVisible()) {
      this.customerServiceLine = view.line;
      this.questPopup.replaceDialogueLine(view.line);
    }
  }

  private lastPresentedEncounterToken: number | null = null;
  private encounterDecisionPending = false;
  private lastLawPromptKey = '';
  private lastLawPromptAtMs = -Infinity;

  private maybePresentLawEncounter(): void {
    const pursuit =
      this.snakeGame.getFlag<import('../world/regionalLaw.js').RegionalPursuit>('law.pursuit');
    if (!pursuit || pursuit.responseLevel >= 3) {
      this.lastLawPromptKey = '';
      this.lastLawPromptAtMs = -Infinity;
      return;
    }
    if (
      this.paused ||
      this.offeredQuest ||
      this.choicePopupVisible ||
      this.questPopup.isVisible() ||
      this.villageShopPopup.isVisible()
    ) {
      return;
    }
    const profile = this.snakeGame
      .getPresentRelationshipProfilesForRoom()
      .find(
        (candidate) =>
          pursuit.officerIds.includes(candidate.actorId) &&
          this.distanceFromHeadToLocal(candidate) <= 1 &&
          this.snakeGame.canInteractWithActor(candidate.actorId) &&
          this.snakeGame.getActorFineOffer(candidate.actorId)?.pursuing,
      );
    if (!profile) return;
    const key = `${pursuit.originTownId}:${pursuit.responseLevel}`;
    if (key === this.lastLawPromptKey && this.time.now - this.lastLawPromptAtMs < 10_000) return;
    this.lastLawPromptKey = key;
    this.lastLawPromptAtMs = this.time.now;
    void this.showRelationshipRoot(profile);
  }

  private maybePresentRandomEncounter(): void {
    const forced = this.sceneClient
      ? this.sceneClient.getSnapshot().forcedEncounter
      : this.snakeGame.beginAdjacentRandomEncounter();
    if (!forced) {
      this.lastPresentedEncounterToken = null;
      this.maybePresentLawEncounter();
      return;
    }
    if (
      this.paused ||
      this.questPopup.isVisible() ||
      this.lastPresentedEncounterToken === forced.token
    )
      return;
    this.lastPresentedEncounterToken = forced.token;
    const encounter = forced.encounter;
    this.juice.wandererApproach(
      this.tileToWorldLocalInRoom(forced.position).x,
      this.tileToWorldLocalInRoom(forced.position).y,
    );
    this.showQuestDialogue(
      encounter.name,
      [...encounter.pages, encounter.statsNote],
      {
        onAccept: async () => {
          if (this.encounterDecisionPending) return;
          this.encounterDecisionPending = true;
          const response = await this.gameConnection.send({
            type: 'randomEncounterAction',
            action: 'accept',
            token: forced.token,
            playerId: this.snakeGame.getLocalPlayerId(),
          });
          this.encounterDecisionPending = false;
          if (!response.ok || !response.encounterResult) {
            this.showQuestHintPopup(response.reason ?? 'Encounter unavailable.', '#ff6b6b');
            return;
          }
          const result = response.encounterResult;
          const world = this.tileToWorldLocalInRoom(forced.position);
          if (result.kind === 'duel' && result.accepted) {
            this.juice.duelAccepted(world.x, world.y);
          }
          this.closeQuestPopup();
          if (result.kind === 'quest' && result.accepted) {
            const offered = this.snakeGame.getOfferedQuest();
            if (offered) {
              this.offerQuest(offered);
            }
          } else if (result.kind === 'flavor' && result.accepted) {
            if (result.rewardCardName) {
              this.showQuestHintPopup(
                `${encounter.name} gives you ${result.rewardCardName}.`,
                '#5dd6a2',
              );
            } else if (result.startCardGame) {
              this.showQuestHintPopup(`${encounter.name} deals you in.`, '#9ad1ff');
            } else {
              this.showQuestHintPopup(
                `${encounter.name} leaves you with a little hard-won advice.`,
                '#9ad1ff',
              );
            }
            if (result.startCardGame) {
              this.paused = true;
              this.showCardTableRoot(encounter.name);
            }
          }
        },
        onReject: async () => {
          if (this.encounterDecisionPending) return;
          this.encounterDecisionPending = true;
          const response = await this.gameConnection.send({
            type: 'randomEncounterAction',
            action: 'reject',
            token: forced.token,
            playerId: this.snakeGame.getLocalPlayerId(),
          });
          this.encounterDecisionPending = false;
          if (response.ok) this.closeQuestPopup();
        },
      },
      {
        acceptLabel: encounter.acceptLabel ?? i18n.getCommon('quest.accept'),
        rejectLabel: encounter.rejectLabel ?? i18n.getCommon('quest.refuse'),
        nextLabel: 'Next',
      },
      {
        portraitId: encounter.portraitId,
        actorId: encounter.actorId,
        species: forced.species,
      },
    );
  }

  private initQuestGiverSprite(): void {
    const textures = this.getDefaultNpcTextures(Math.max(18, Math.floor(this.grid.cell * 0.92)));

    if (!this.anims.exists('quest-giver-idle')) {
      this.anims.create({
        key: 'quest-giver-idle',
        frames: [{ key: textures.idle }, { key: textures.blink }],
        frameRate: 2,
        repeat: -1,
      });
    }

    this.questGiverSprite = this.add.sprite(0, 0, textures.idle).setDepth(25).setVisible(false);
    this.questGiverSprite.play('quest-giver-idle');
  }

  private ensureVillageResidentSprite(index: number): Phaser.GameObjects.Sprite {
    let sprite = this.villageResidentSprites[index];
    if (sprite) {
      return sprite;
    }
    const textures = this.getDefaultNpcTextures(Math.max(16, Math.floor(this.grid.cell * 0.84)));
    sprite = this.add.sprite(0, 0, textures.idle).setDepth(24).setVisible(false);
    this.villageResidentSprites[index] = sprite;
    return sprite;
  }

  private ensureVillageResidentIndicatorText(index: number): Phaser.GameObjects.Text {
    let text = this.villageResidentIndicatorTexts[index];
    if (text) {
      return text;
    }
    text = this.add
      .text(0, 0, '', {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#fff4a8',
        stroke: '#1b1024',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1)
      .setDepth(30)
      .setVisible(false);
    this.villageResidentIndicatorTexts[index] = text;
    return text;
  }

  private ensureVillageResidentSpeechText(index: number): Phaser.GameObjects.Text {
    let text = this.villageResidentSpeechTexts[index];
    if (text) {
      return text;
    }
    text = this.add
      .text(0, 0, '', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: `${Math.max(6, Math.floor(this.grid.cell * 0.15))}px`,
        color: '#f8fff2',
        backgroundColor: 'rgba(18, 18, 24, 0.78)',
        padding: { x: 4, y: 3 },
        align: 'center',
        wordWrap: { width: Math.max(90, this.grid.cell * 3.8), useAdvancedWrap: true },
      })
      .setOrigin(0.5, 1)
      .setDepth(31)
      .setVisible(false);
    this.villageResidentSpeechTexts[index] = text;
    return text;
  }

  private ensureVillageResidentSleepText(index: number): Phaser.GameObjects.Text {
    let text = this.villageResidentSleepTexts[index];
    if (text) {
      return text;
    }
    text = this.add
      .text(0, 0, 'Zzz', {
        fontFamily: '"Press Start 2P", monospace',
        fontSize: `${Math.max(7, Math.floor(this.grid.cell * 0.16))}px`,
        color: '#dff5ff',
        stroke: '#203040',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 1)
      .setDepth(31)
      .setVisible(false);
    this.villageResidentSleepTexts[index] = text;
    return text;
  }

  private ensureVillageResidentActivityPropSprite(index: number): Phaser.GameObjects.Sprite {
    let sprite = this.villageResidentActivityPropSprites[index];
    if (sprite) {
      return sprite;
    }
    const textures = this.runtimeSpriteFactory.ensureRecipe(
      actorActivityPropRecipe,
      Math.max(8, Math.floor(this.grid.cell * 0.5)),
      this.actorActivityPropPalette(),
    );
    sprite = this.add.sprite(0, 0, textures.sword).setDepth(29).setVisible(false);
    this.villageResidentActivityPropSprites[index] = sprite;
    return sprite;
  }

  private ensureVillageResidentBadgeText(index: number): Phaser.GameObjects.Text {
    let text = this.villageResidentBadgeTexts[index];
    if (text) {
      return text;
    }
    text = this.add
      .text(0, 0, '●', {
        fontFamily: 'monospace',
        fontSize: `${Math.max(7, Math.floor(this.grid.cell * 0.22))}px`,
        color: '#ffd34d',
        stroke: '#401c12',
        strokeThickness: 3,
      })
      .setOrigin(0.5, 0.5)
      .setDepth(32)
      .setVisible(false);
    this.villageResidentBadgeTexts[index] = text;
    return text;
  }

  private getDefaultNpcTextures(size: number): Record<'idle' | 'blink', string> {
    const palette: QuestGiverSpritePalette = {
      robeColor: '#2f7f5f',
      trimColor: '#5dd6a2',
      outlineColor: '#1e3a2d',
      eyeColor: '#e8ffe8',
    };
    return this.runtimeSpriteFactory.ensureRecipe(questGiverSpriteRecipe, size, palette);
  }

  private updateQuestGiverSprite(): void {
    if (!this.questGiverSprite) {
      return;
    }
    const room = this.snakeGame.getCurrentRoom();
    const giver = room.questGiver;
    if (!giver) {
      this.questGiverSprite.setVisible(false);
      return;
    }
    if (room.questGiver && this.isQuestGiverActorMaterialized(room.id, room.questGiver.id)) {
      this.questGiverSprite.setVisible(false);
      return;
    }
    const disposition = this.snakeGame.getNpcDisposition(room.id);
    if (
      disposition.hostility === 'hostile' &&
      this.snakeGame.getEnemies(room.id).some((enemy) => enemy.id === `npc-hostile:${room.id}`)
    ) {
      this.questGiverSprite.setVisible(false);
      return;
    }
    const palette = giver.portraitId?.startsWith('goblin-')
      ? this.paletteForGoblinResident(
          disposition.hostility === 'hostile'
            ? 'violent'
            : disposition.hostility === 'warning'
              ? 'wary'
              : this.snakeGame.getFactionAlignment('goblin-camps').standing,
        )
      : this.paletteForQuestGiverDisposition(disposition.hostility);
    const spriteSize = Math.max(18, Math.floor(this.grid.cell * 0.92));
    const textures = this.runtimeSpriteFactory.ensureRecipe(
      questGiverSpriteRecipe,
      spriteSize,
      palette,
    );
    const animKey = `quest-giver-${disposition.hostility}-idle`;
    const animFrames = [{ key: textures.idle }, { key: textures.blink }];
    if (!this.anims.exists(animKey)) {
      this.anims.create({
        key: animKey,
        frames: animFrames,
        frameRate: disposition.hostility === 'hostile' ? 4 : 2,
        repeat: -1,
      });
    }
    if (this.questGiverSprite.anims.currentAnim?.key !== animKey) {
      this.questGiverSprite.play(animKey);
    }
    this.questGiverSprite.setTexture(textures.idle);
    const world = this.tileToWorldLocalInRoom({ x: giver.x, y: giver.y });
    const bobSpeed =
      disposition.hostility === 'hostile' ? 110 : disposition.hostility === 'warning' ? 180 : 260;
    const bobAmount = disposition.hostility === 'hostile' ? 3 : 2;
    const bobOffset = Math.sin(this.time.now / bobSpeed) * bobAmount;
    const hostileJitterX =
      disposition.hostility === 'hostile' ? Math.sin(this.time.now / 45) * 0.9 : 0;
    const hostileAlpha =
      disposition.hostility === 'hostile' ? 0.82 + 0.18 * Math.sin(this.time.now / 95) : 1;
    const head = this.snakeGame.getSnakeBody()[0];
    let flipX = false;
    if (head) {
      const [roomX] = this.parseRoomCoordinates(room.id);
      const headLocalX = head.x - roomX * this.grid.cols;
      if (disposition.hostility !== 'friendly' && headLocalX !== giver.x) {
        flipX = headLocalX < giver.x;
      }
    }
    this.questGiverSprite
      .setPosition(world.x + hostileJitterX, world.y - 2 + bobOffset)
      .setAlpha(hostileAlpha)
      .setFlipX(flipX)
      .setVisible(true);
  }

  private actorWorldTextureAt(
    textures: VillageResidentRetainedTarget['textures'],
    blinkOffset: number,
  ): string {
    const phase = this.time.now + blinkOffset;
    if (textures.dig) {
      const frame = Math.floor(phase / 333) % 4;
      return frame === 1 ? textures.dig : frame === 3 ? textures.blink : textures.idle;
    }
    return phase % 4_500 < 180 ? textures.blink : textures.idle;
  }

  private updateVillageResidentSprites(): void {
    const currentRoom = this.snakeGame.getCurrentRoom();
    const roomIds = this.surveyRooms.length
      ? this.surveyRooms.map((entry) => entry.roomId)
      : [currentRoom.id];
    const presentationKey = `${this.snakeGame.getChurchInvite(founders[0])}:${roomIds.join('|')}:${this.snakeGame.getActorSystem().registry.getMutationCount()}:${this.questPopup.isVisible()}:${this.isFirstPersonPresentationActive()}`;
    if (
      presentationKey === this.residentPresentationKey &&
      this.time.now - this.residentPresentationAtMs < 100
    )
      return;
    this.residentRoomId = currentRoom.id;
    this.residentPresentationKey = presentationKey;
    this.residentPresentationAtMs = this.time.now;
    this.villageResidentRetainedTargets.clear();
    this.villageResidentSprites.forEach((sprite) => sprite.setVisible(false));
    this.villageResidentIndicatorTexts.forEach((text) => text.setVisible(false));
    this.villageResidentSpeechTexts.forEach((text) => text.setVisible(false));
    this.villageResidentSleepTexts.forEach((text) => text.setVisible(false));
    this.villageResidentActivityPropSprites.forEach((sprite) => sprite.setVisible(false));
    this.villageResidentBadgeTexts.forEach((text) => text.setVisible(false));
    if (!this.snakeGame) {
      return;
    }
    if (this.isFirstPersonPresentationActive()) {
      return;
    }
    const residents = roomIds.flatMap((roomId) =>
      this.snakeGame.getPresentActorRenderProfilesForRoom(roomId),
    );
    residents.forEach((resident, index) => {
      const sprite = this.ensureVillageResidentSprite(index).setDepth(24);
      const indicator = this.ensureVillageResidentIndicatorText(index);
      const speechText = this.ensureVillageResidentSpeechText(index);
      const sleepText = this.ensureVillageResidentSleepText(index);
      const activityPropSprite = this.ensureVillageResidentActivityPropSprite(index);
      const badgeText = this.ensureVillageResidentBadgeText(index);
      const isGoblin = resident.factionId === 'goblin-camps' || resident.species === 'goblin';
      const relationshipProfile: PresentRelationshipProfile = resident;
      const actor = relationshipProfile.actorId
        ? this.snakeGame.getActorSystem().getActor(relationshipProfile.actorId)
        : undefined;
      const actorPresence = actor?.presence;
      if (
        !actor ||
        !actorPresence ||
        !roomIds.includes(actorPresence.roomId) ||
        !actorPresence.materialized ||
        actor.health?.state === 'dead' ||
        actor.hostility === 'dead' ||
        actor.flags.dead === true ||
        actor.flags.eaten === true
      ) {
        sprite.setVisible(false);
        indicator.setVisible(false);
        speechText.setVisible(false);
        sleepText.setVisible(false);
        activityPropSprite.setVisible(false);
        badgeText.setVisible(false);
        return;
      }
      const relationshipState = this.snakeGame.getRelationshipState(relationshipProfile);
      if (relationshipState?.stage === 'dead') {
        sprite.setVisible(false);
        indicator.setVisible(false);
        speechText.setVisible(false);
        sleepText.setVisible(false);
        activityPropSprite.setVisible(false);
        badgeText.setVisible(false);
        return;
      }
      this.prewarmDlss5PortraitForResident(resident);
      const identity = actorVisualIdentity(actor) ?? actor;
      const palette = actorWorldPalette(identity);
      const agent = isRealtor(actor.id);
      const custom = agent ? realtorTexture(this, this.grid.cell) : undefined;
      const textures = custom
        ? { idle: custom, blink: custom }
        : ensureActorWorldTextures(
            this.runtimeSpriteFactory,
            identity,
            this.grid.cell,
            actorThreatColor(actor, this.snakeGame.getLocalPlayerId()),
          );
      const blinkOffset = stableStringHashPositive(resident.actorId) % 4_500;
      const world = this.tileToWorldLocalInRoom(actorPresence.position);
      const bobOffset = Math.sin(this.time.now / (220 + index * 17)) * 1.8;
      sprite
        .setTexture(this.actorWorldTextureAt(textures, blinkOffset))
        .setPosition(world.x, world.y - (agent ? this.grid.cell * 0.45 : 2) + bobOffset)
        .setAngle(0)
        .setVisible(true);
      const presentation = actor ? getActorPresentation(actor) : null;
      const activityProp = presentation?.activityProp ?? null;
      const disciple =
        actor.id === founders[0] && this.snakeGame.getChurchInvite(actor.id) === 'disciple';
      const glyphs = disciple
        ? '◆ Elias ◆'
        : presentation?.indicators.map((entry) => entry.glyph).join(' ');
      indicator
        .setColor(disciple ? '#ffda71' : '#fff4a8')
        .setFontSize(disciple ? 14 : 10)
        .setBackgroundColor(disciple ? '#191628' : 'transparent');
      indicator
        .setText(glyphs ?? '')
        .setPosition(world.x, world.y - this.grid.cell * (agent ? 1.65 : 0.58) + bobOffset)
        .setVisible(Boolean(glyphs));
      const sleepMarker = presentation?.sleepMarker;
      sleepText
        .setText(sleepMarker ? 'Zzz' : '')
        .setPosition(world.x, world.y - this.grid.cell * 0.66 + bobOffset)
        .setVisible(Boolean(sleepMarker));
      const speech = presentation?.speech;
      const nowMs = Number(this.getFlag<number>('timeMs') ?? 0);
      const roomNumber = Number(this.getFlag<number>('roomsVisited') ?? 0);
      const speechVisible = Boolean(
        speech?.text &&
        (speech.expiresAtMs !== undefined
          ? speech.expiresAtMs > nowMs
          : !speech.expiresAtRoomNumber || speech.expiresAtRoomNumber >= roomNumber),
      );
      speechText
        .setText(speechVisible ? speech!.text : '')
        .setPosition(world.x, world.y - this.grid.cell * (agent ? 1.85 : 0.78) + bobOffset)
        .setVisible(speechVisible && !disciple);
      const badges = this.snakeGame.getCivicBadgesForActor(actor.id);
      badgeText
        .setPosition(world.x - this.grid.cell * 0.2, world.y + this.grid.cell * 0.18 + bobOffset)
        .setVisible(badges.includes('campaign-button'));
      if (activityProp) {
        const propSize = Math.max(8, Math.floor(this.grid.cell * activityProp.maxTileWidth));
        const propTextures = this.runtimeSpriteFactory.ensureRecipe(
          actorActivityPropRecipe,
          propSize,
          this.actorActivityPropPalette(),
        );
        activityPropSprite
          .setTexture(propTextures[activityProp.kind])
          .setPosition(world.x + this.grid.cell * 0.28, world.y + this.grid.cell * 0.24 + bobOffset)
          .setDisplaySize(
            propSize,
            Math.max(8, Math.floor(this.grid.cell * activityProp.maxTileHeight)),
          )
          .setVisible(true);
      } else {
        activityPropSprite.setVisible(false);
      }
      this.villageResidentRetainedTargets.set(`actor-npc:${actor.id}`, {
        sprite,
        textures,
        blinkOffset,
        indicator,
        speechText,
        sleepText,
        badgeText,
        activityPropSprite,
        index,
        actorId: actor.id,
        auraColor: palette.trimColor,
        murmurColor: isGoblin
          ? null
          : Phaser.Display.Color.HexStringToColor(palette.trimColor).color,
      });
    });
    const registry = this.snakeGame.getActorSystem().registry;
    const textures = this.runtimeSpriteFactory.ensureRecipe(frontierPropRecipe, this.grid.cell, {});
    let propIndex = residents.length;
    for (const roomId of roomIds) {
      const entry = this.surveyRooms.find((candidate) => candidate.roomId === roomId);
      const scale = entry ? this.surveyScale : 1;
      for (const prop of frontierProps(registry.getByRoom(roomId, true))) {
        const local = this.tileToWorldLocalInRoom(prop);
        const texture =
          prop.identity && (prop.kind === 'body' || prop.kind === 'grave')
            ? ensureActorRemainsTexture(
                this.runtimeSpriteFactory,
                prop.identity,
                prop.kind,
                Boolean(prop.hasLoot),
                this.grid.cell,
              )
            : textures[prop.kind];
        this.ensureVillageResidentSprite(propIndex++)
          .setDepth(prop.kind === 'body' || prop.kind === 'grave' ? 21 : 24)
          .setTexture(texture)
          .setPosition(
            (local.x + (entry?.offset.x ?? 0) * this.grid.cell) * scale,
            (local.y + (entry?.offset.y ?? 0) * this.grid.cell) * scale,
          )
          .setScale(scale)
          .setAngle(0)
          .setVisible(true);
      }
    }
  }

  private updateResidentFramePresentation(updatePositions: boolean): void {
    const club = this.currentRoomId?.endsWith(':disco');
    const dance = this.booth?.frame;
    for (const target of this.villageResidentRetainedTargets.values()) {
      const actor = this.snakeGame.getActorSystem().getActor(target.actorId);
      if (!target.sprite.visible) continue;
      const presence = actor?.presence;
      const entry = this.surveyRooms.find((room) => room.roomId === presence?.roomId);
      if (
        !actor ||
        !presence?.materialized ||
        (this.surveyRooms.length ? !entry : presence.roomId !== this.currentRoomId)
      ) {
        for (const object of [
          target.sprite,
          target.indicator,
          target.sleepText,
          target.speechText,
          target.badgeText,
          target.activityPropSprite,
        ])
          object.setVisible(false);
        this.residentPresentationKey = '';
        continue;
      }
      const scale = entry ? this.surveyScale : 1;
      for (const object of [
        target.sprite,
        target.indicator,
        target.sleepText,
        target.speechText,
        target.badgeText,
        target.activityPropSprite,
      ]) {
        if (object === target.activityPropSprite) continue; // prop dimensions are set by its authored presentation
        object.setScale(scale);
      }
      const texture = this.actorWorldTextureAt(target.textures, target.blinkOffset);
      if (target.sprite.texture.key !== texture) target.sprite.setTexture(texture);
      const local = this.tileToWorldLocalInRoom(presence.position);
      const world = {
        x: (local.x + (entry?.offset.x ?? 0) * this.grid.cell) * scale,
        y: (local.y + (entry?.offset.y ?? 0) * this.grid.cell) * scale,
      };
      if (updatePositions || actor.flags.source === 'church') {
        const phase = (dance?.beat ?? this.time.now / 550) * Math.PI + target.index * 1.8;
        const bob = club
          ? dance?.attention
            ? 0
            : -Math.abs(Math.sin(phase)) * 5
          : Math.sin(this.time.now / (220 + target.index * 17)) * 1.8 * scale;
        if (club) {
          target.sprite.setAngle(dance?.attention ? 0 : Math.cos(phase) * 12);
          if (!dance?.attention) world.x += Math.cos(phase) * 4;
        }
        const agent = isRealtor(actor.id);
        target.sprite.setPosition(
          world.x,
          world.y - (agent ? this.grid.cell * 0.45 : 2) * scale + bob,
        );
        target.indicator.setPosition(
          world.x,
          world.y - this.grid.cell * (agent ? 1.65 : 0.58) * scale + bob,
        );
        target.sleepText.setPosition(world.x, world.y - this.grid.cell * 0.66 * scale + bob);
        target.speechText.setPosition(
          world.x,
          world.y - this.grid.cell * (agent ? 1.85 : 0.78) * scale + bob,
        );
        target.badgeText.setPosition(
          world.x - this.grid.cell * 0.2 * scale,
          world.y + this.grid.cell * 0.18 * scale + bob,
        );
        target.activityPropSprite.setPosition(
          world.x + this.grid.cell * 0.28 * scale,
          world.y + this.grid.cell * 0.24 * scale + bob,
        );
        const prop = getActorPresentation(actor).activityProp;
        if (prop)
          target.activityPropSprite.setDisplaySize(
            Math.max(8, Math.floor(this.grid.cell * prop.maxTileWidth)) * scale,
            Math.max(8, Math.floor(this.grid.cell * prop.maxTileHeight)) * scale,
          );
      }
      if (this.paused || entry) continue;
      if (this.random() < 1 - Math.pow(0.96, this.ambientFrameMs / (1000 / 60))) {
        this.juice.wandererAura(world.x, world.y - 4, target.auraColor);
      }
      if (
        target.murmurColor !== null &&
        this.random() < 1 - Math.pow(0.98, this.ambientFrameMs / (1000 / 60))
      ) {
        this.juice.villageResidentMurmur(world.x, world.y - 2, target.murmurColor);
      }
    }
  }

  private isQuestGiverActorMaterialized(roomId: string, giverId: string): boolean {
    const actorId = actorIdForTownResident(`quest:${roomId}`, giverId, 'questGiver');
    const actor = this.snakeGame.getActorSystem().getActor(actorId);
    return Boolean(
      actor?.presence?.roomId === roomId &&
      actor.presence.materialized &&
      actor.health?.state !== 'dead' &&
      actor.hostility !== 'dead' &&
      actor.flags.dead !== true &&
      actor.flags.eaten !== true,
    );
  }

  private getFirstPersonRuntimeNpcs(roomId: string): readonly RuntimeNpcPresentation[] {
    const living = this.snakeGame
      .getPresentActorRenderProfilesForRoom(roomId)
      .flatMap((profile): RuntimeNpcPresentation[] => {
        const actor = profile.actorId
          ? this.snakeGame.getActorSystem().getActor(profile.actorId)
          : undefined;
        const actorPresence = actor?.presence;
        if (
          !profile.actorId ||
          !actor ||
          actorPresence?.roomId !== roomId ||
          !actorPresence.materialized ||
          actor.health?.state === 'dead' ||
          actor.hostility === 'dead' ||
          actor.flags.dead === true ||
          actor.flags.eaten === true
        ) {
          return [];
        }
        const relationshipState = this.snakeGame.getRelationshipState(profile);
        if (relationshipState?.stage === 'dead') {
          return [];
        }
        const textures = ensureActorWorldTextures(
          this.runtimeSpriteFactory,
          actorVisualIdentity(actor) ?? actor,
          64,
          actorThreatColor(actor, this.snakeGame.getLocalPlayerId()),
        );
        return [
          {
            id: profile.actorId,
            x: actorPresence.position.x,
            y: actorPresence.position.y,
            visual: {
              textureKey: isRealtor(actor.id) ? realtorTexture(this, 64) : textures.idle,
              factionId: profile.factionId,
              species: profile.species,
            },
            badges: this.snakeGame.getCivicBadgesForActor(actor.id),
          },
        ];
      });
    const textures = this.runtimeSpriteFactory.ensureRecipe(frontierPropRecipe, this.grid.cell, {});
    const props: RuntimeNpcPresentation[] = frontierProps(
      this.snakeGame.getActorSystem().registry.getByRoom(roomId, true),
    ).map((prop) => ({
      id: prop.id,
      x: prop.x,
      y: prop.y,
      width: prop.kind === 'body' ? 0.95 : prop.kind === 'outpost' ? 0.8 : 0.55,
      height: prop.kind === 'body' ? 0.3 : prop.kind === 'campfire' ? 0.45 : 0.65,
      visual: {
        textureKey:
          prop.identity && (prop.kind === 'body' || prop.kind === 'grave')
            ? ensureActorRemainsTexture(
                this.runtimeSpriteFactory,
                prop.identity,
                prop.kind,
                Boolean(prop.hasLoot),
                64,
              )
            : textures[prop.kind],
      },
    }));
    return [...living, ...props];
  }

  private prewarmDlss5PortraitForResident(resident: PresentRelationshipProfile): void {
    if (!this.isDlss5PresentationEnabled()) {
      return;
    }

    this.dlss5PortraitService.prefetchCandidate(
      {
        id: resident.actorId,
        actorId: resident.actorId,
        portraitId: resident.portraitId,
        species: resident.species,
      },
      { size: 192 },
    );
  }

  private prewarmDlss5PortraitsForCurrentRoom(): void {
    const room = this.snakeGame.getCurrentRoom();
    for (const resident of this.snakeGame.getPresentRelationshipProfilesForRoom(room.id)) {
      const actor = this.snakeGame.getActorSystem().getActor(resident.actorId);
      const actorPresence = actor?.presence;
      if (
        !actor ||
        actorPresence?.roomId !== room.id ||
        !actorPresence.materialized ||
        actor.health?.state === 'dead' ||
        actor.hostility === 'dead' ||
        actor.flags.dead === true ||
        actor.flags.eaten === true
      ) {
        continue;
      }
      this.prewarmDlss5PortraitForResident(resident);
    }
  }

  private actorActivityPropPalette(): ActorActivityPropPalette {
    return {
      outlineColor: '#1b1024',
      metalColor: '#f0f6ff',
      leatherColor: '#8a5638',
      clothColor: '#4f7fb8',
      accentColor: '#ffd166',
    };
  }

  private tickVillageJuice(): void {
    if (!this.snakeGame || this.paused) {
      return;
    }
    const room = this.snakeGame.getCurrentRoom();
    const villageLike = room.village ?? room.town;
    if (!villageLike) {
      return;
    }
    if (this.random() < 0.08) {
      const lantern = villageLike.lanterns[Math.floor(this.random() * villageLike.lanterns.length)];
      if (lantern) {
        const world = this.tileToWorldLocalInRoom(lantern);
        this.juice.villageLantern(world.x, world.y);
      }
    }
    if (this.random() < 0.03) {
      const world = this.tileToWorldLocalInRoom(villageLike.center);
      this.juice.villageBreath(world.x, world.y);
    }
  }

  private tickThermalBodyJuice(
    temperature: { current: number; max: number; hazard: 'hot' | 'cold' | null; active: boolean },
    head?: Vector2Like | null,
  ): void {
    const damageFlash = this.getFlag<{
      x: number;
      y: number;
      roomId: string;
      hazard: 'hot' | 'cold';
    }>('ui.temperatureDamageFlash');
    if (damageFlash) {
      const world = this.tileToWorld({ x: damageFlash.x, y: damageFlash.y });
      if (damageFlash.hazard === 'hot') {
        this.juice.heatBodyDamage(world.x, world.y);
      } else {
        this.juice.coldBodyDamage(world.x, world.y);
      }
      this.setFlag('ui.temperatureDamageFlash', undefined);
      this.nextThermalJuiceAtMs = this.time.now + 120;
      return;
    }
    if (!head || !temperature.active || !temperature.hazard || temperature.max <= 0) {
      return;
    }
    const ratio = Phaser.Math.Clamp(temperature.current / temperature.max, 0, 1);
    if (ratio < 0.18 || this.time.now < this.nextThermalJuiceAtMs) {
      return;
    }
    const world = this.tileToWorld(head);
    const critical = ratio >= 0.85;
    if (temperature.hazard === 'hot') {
      this.juice.heatBodyStage(world.x, world.y, ratio);
      if (critical) {
        this.cameras.main.shake(90, 0.0025);
        this.juice.dangerPulse(world.x, world.y, ratio);
      }
    } else {
      this.juice.coldBodyStage(world.x, world.y, ratio);
      if (critical) this.cameras.main.shake(90, 0.002);
    }
    this.nextThermalJuiceAtMs = this.time.now + Math.max(160, 520 - ratio * 260);
  }

  private tickBiomeHazardJuice(): void {
    if (!this.snakeGame || this.paused) {
      return;
    }
    const room = this.snakeGame.getCurrentRoom();
    this.tickAtmosphereAmbientJuice(room);
    if (room.biomeId === 'sable-depths' && this.random() < 0.28) {
      this.juice.snowDrift(
        Phaser.Math.Between(8, this.grid.cols * this.grid.cell - 8),
        Phaser.Math.Between(0, this.grid.rows * this.grid.cell),
      );
    } else if (room.biomeId === 'ember-waste' && this.random() < 0.24) {
      this.juice.heatHaze(
        Phaser.Math.Between(12, this.grid.cols * this.grid.cell - 12),
        Phaser.Math.Between(
          (this.grid.rows * this.grid.cell) / 2,
          this.grid.rows * this.grid.cell - 12,
        ),
      );
    } else if (room.biomeId === 'moonlit-parish' && this.random() < 0.12) {
      this.juice.snowDrift(
        Phaser.Math.Between(8, this.grid.cols * this.grid.cell - 8),
        Phaser.Math.Between(0, this.grid.rows * this.grid.cell),
      );
    } else if (room.biomeId === 'gloam-garden' && this.random() < 0.1) {
      this.juice.temperatureReliefPulse(
        Phaser.Math.Between(12, this.grid.cols * this.grid.cell - 12),
        Phaser.Math.Between(12, this.grid.rows * this.grid.cell - 12),
        this.random() < 0.5 ? 'warm' : 'cool',
      );
    } else if (room.biomeId === 'liberty-badlands') {
      if (this.random() < 0.05) {
        this.juice.eagleFlyover();
      }
      if (this.random() < 0.12) {
        this.juice.dustDevil(
          Phaser.Math.Between(12, this.grid.cols * this.grid.cell - 12),
          Phaser.Math.Between(12, this.grid.rows * this.grid.cell - 12),
        );
      }
      if (this.random() < 0.08) {
        this.juice.tumbleweed();
      }
      if (this.random() < 0.14) {
        this.juice.libertyHeatShimmer(
          Phaser.Math.Between(12, this.grid.cols * this.grid.cell - 12),
          Phaser.Math.Between(this.grid.cell * 3, this.grid.rows * this.grid.cell - 12),
        );
      }
      if (
        (room.archetypeId === 'firework-field' || room.fireworkStand || room.roadsideMonument) &&
        this.random() < 0.16
      ) {
        this.juice.fireworkPop(
          Phaser.Math.Between(24, this.grid.cols * this.grid.cell - 24),
          Phaser.Math.Between(24, this.grid.rows * this.grid.cell - 24),
        );
      }
      if (
        (room.allNiteDiner ||
          room.fireworkStand ||
          room.archetypeId === 'billboard-maze' ||
          room.archetypeId === 'motel-pool-ruins') &&
        this.random() < 0.12
      ) {
        this.juice.neonFlicker(
          Phaser.Math.Between(24, this.grid.cols * this.grid.cell - 24),
          Phaser.Math.Between(24, this.grid.rows * this.grid.cell - 24),
        );
      }
      if ((room.roadsideMonument || room.archetypeId === 'monument-plaza') && this.random() < 0.1) {
        this.juice.monumentSparkle(
          Phaser.Math.Between(24, this.grid.cols * this.grid.cell - 24),
          Phaser.Math.Between(24, this.grid.rows * this.grid.cell - 24),
        );
      }
    } else if (room.biomeId === 'jade-peak-province') {
      // Jade Peak Province — maximum Japanese ambient juice
      if (this.random() < 0.18) {
        const world = {
          x: Phaser.Math.Between(12, this.grid.cols * this.grid.cell - 12),
          y: Phaser.Math.Between(12, this.grid.rows * this.grid.cell - 12),
        };
        this.juice.jadePeakAmbientRandom(world.x, world.y);
      }
      // Special structure effects
      if ((room.shrine || room.archetypeId === 'shrine') && this.random() < 0.15) {
        const world = {
          x: Phaser.Math.Between(24, this.grid.cols * this.grid.cell - 24),
          y: Phaser.Math.Between(24, this.grid.rows * this.grid.cell - 24),
        };
        this.juice.shrineLanternGlow(world.x, world.y);
        this.juice.ofudaFloat(world.x, world.y);
      }
      if ((room.ramenStand || room.archetypeId === 'ramen-stand') && this.random() < 0.12) {
        const world = {
          x: Phaser.Math.Between(24, this.grid.cols * this.grid.cell - 24),
          y: Phaser.Math.Between(24, this.grid.rows * this.grid.cell - 24),
        };
        this.juice.ramenSteam(world.x, world.y);
        this.juice.mochiPound(world.x, world.y);
      }
      if ((room.koiPond || room.archetypeId === 'koi-pond') && this.random() < 0.15) {
        const world = {
          x: Phaser.Math.Between(24, this.grid.cols * this.grid.cell - 24),
          y: Phaser.Math.Between(24, this.grid.rows * this.grid.cell - 24),
        };
        this.juice.koiRipple(world.x, world.y);
        this.juice.kappaSplash(world.x, world.y);
      }
      if (room.tenguCamp && this.random() < 0.1) {
        const world = {
          x: Phaser.Math.Between(24, this.grid.cols * this.grid.cell - 24),
          y: Phaser.Math.Between(24, this.grid.rows * this.grid.cell - 24),
        };
        this.juice.tanukiShadow(world.x, world.y);
        this.juice.onpuClapper(world.x, world.y);
      }
      // Special biome-wide effects
      if (this.random() < 0.06) {
        this.juice.origamiCraneFly();
      }
      if (this.random() < 0.08) {
        const world = {
          x: Phaser.Math.Between(24, this.grid.cols * this.grid.cell - 24),
          y: Phaser.Math.Between(24, this.grid.rows * this.grid.cell - 24),
        };
        this.juice.toriiSparkle(world.x, world.y);
      }
      if (this.random() < 0.05) {
        const world = {
          x: Phaser.Math.Between(24, this.grid.cols * this.grid.cell - 24),
          y: Phaser.Math.Between(24, this.grid.rows * this.grid.cell - 24),
        };
        this.juice.sakuraPetalBurst(world.x, world.y);
      }
      if (this.random() < 0.07) {
        const world = {
          x: Phaser.Math.Between(24, this.grid.cols * this.grid.cell - 24),
          y: Phaser.Math.Between(24, this.grid.rows * this.grid.cell - 24),
        };
        this.juice.zenRipple(world.x, world.y);
      }
      if (this.random() < 0.06) {
        const world = {
          x: Phaser.Math.Between(24, this.grid.cols * this.grid.cell - 24),
          y: Phaser.Math.Between(24, this.grid.rows * this.grid.cell - 24),
        };
        this.juice.shimenawaGlow(world.x, world.y);
      }
      if (this.random() < 0.05) {
        const world = {
          x: Phaser.Math.Between(24, this.grid.cols * this.grid.cell - 24),
          y: Phaser.Math.Between(24, this.grid.rows * this.grid.cell - 24),
        };
        this.juice.wasabiMist(world.x, world.y);
      }
      if (this.random() < 0.04) {
        const world = {
          x: Phaser.Math.Between(24, this.grid.cols * this.grid.cell - 24),
          y: Phaser.Math.Between(24, this.grid.rows * this.grid.cell - 24),
        };
        this.juice.craneWingFlap(world.x, world.y);
      }
      if (this.random() < 0.06) {
        const world = {
          x: Phaser.Math.Between(24, this.grid.cols * this.grid.cell - 24),
          y: Phaser.Math.Between(24, this.grid.rows * this.grid.cell - 24),
        };
        this.juice.bambooSway(world.x, world.y);
      }
    }

    if (room.temperatureReliefs && this.random() < 0.08) {
      const relief =
        room.temperatureReliefs[Math.floor(this.random() * room.temperatureReliefs.length)];
      if (relief) {
        const world = this.tileToWorldLocalInRoom({ x: relief.x, y: relief.y });
        this.juice.temperatureReliefPulse(world.x, world.y, relief.kind as 'warm' | 'cool');
      }
    }
  }

  private tickAtmosphereAmbientJuice(room: RoomSnapshot): void {
    const atmosphere = this.snakeGame.getAtmosphereForRoom(room);
    if (atmosphere.sheltered || atmosphere.localVisual === 'clear') {
      return;
    }
    const head = this.getHeadLocalPosition();
    const nearHead = head
      ? this.tileToWorldLocalInRoom({
          x: Phaser.Math.Clamp(head.x + Phaser.Math.Between(-4, 4), 0, this.grid.cols - 1),
          y: Phaser.Math.Clamp(head.y + Phaser.Math.Between(-3, 3), 0, this.grid.rows - 1),
        })
      : {
          x: Phaser.Math.Between(12, this.grid.cols * this.grid.cell - 12),
          y: Phaser.Math.Between(12, this.grid.rows * this.grid.cell - 12),
        };
    const tags = new Set(atmosphere.activeJuice);
    const intensity = Phaser.Math.Clamp(atmosphere.state.weatherIntensity, 0.35, 1);
    const chance = 0.035 + intensity * 0.065;
    if (this.random() > chance) {
      return;
    }

    if (
      tags.has('leaf-drips') ||
      tags.has('canopy-drips') ||
      tags.has('gear-drips') ||
      tags.has('sea-spray')
    ) {
      this.juice.koiRipple(nearHead.x, nearHead.y);
      this.juice.notice(nearHead.x, nearHead.y - 4, 0x9ccfff);
      return;
    }
    if (
      tags.has('soft-mist') ||
      tags.has('ghost-breath') ||
      tags.has('bone-condensation') ||
      atmosphere.localVisual === 'fog' ||
      atmosphere.localVisual === 'mist'
    ) {
      this.juice.villageBreath(nearHead.x, nearHead.y);
      return;
    }
    if (tags.has('heat-haze') || atmosphere.localVisual === 'heatHaze') {
      this.juice.heatHaze(nearHead.x, nearHead.y);
      return;
    }
    if (
      tags.has('dust-gusts') ||
      tags.has('ash-gusts') ||
      tags.has('bone-dust') ||
      tags.has('leaf-fall')
    ) {
      this.juice.dustDevil(nearHead.x, nearHead.y);
      return;
    }
    if (
      tags.has('neon-reflections') ||
      tags.has('sign-flicker') ||
      tags.has('oil-sheen') ||
      tags.has('geiger-sparkle')
    ) {
      this.juice.neonFlicker(nearHead.x, nearHead.y);
      return;
    }
    if (tags.has('snow-caps') || tags.has('aurora') || tags.has('ice-shimmer')) {
      this.juice.snowDrift(nearHead.x, nearHead.y);
      return;
    }
    if (tags.has('lantern-reflections') || tags.has('fireflies') || tags.has('moon-reflection')) {
      this.juice.notice(nearHead.x, nearHead.y - 4, 0xfff3a8);
      return;
    }
    if (tags.has('spore-motes') || tags.has('petals')) {
      this.juice.notice(nearHead.x, nearHead.y - 4, tags.has('petals') ? 0xffa6c8 : 0xf2a8ff);
    }
  }

  private paletteForGoblinResident(standing: string): QuestGiverSpritePalette {
    if (standing === 'angry') {
      return {
        robeColor: '#59611f',
        trimColor: '#ffd166',
        outlineColor: '#161a08',
        eyeColor: '#fff2c6',
      };
    }
    if (standing === 'wary') {
      return {
        robeColor: '#4f6f2a',
        trimColor: '#b6d94a',
        outlineColor: '#101908',
        eyeColor: '#f8ffd0',
      };
    }
    return {
      robeColor: '#3d7a2f',
      trimColor: '#b6ff6a',
      outlineColor: '#10220b',
      eyeColor: '#f8ffd0',
    };
  }

  private paletteForQuestGiverDisposition(
    hostility: 'friendly' | 'warning' | 'hostile',
  ): QuestGiverSpritePalette {
    switch (hostility) {
      case 'warning':
        return {
          robeColor: '#8b6a2b',
          trimColor: '#ffd27d',
          outlineColor: '#35240c',
          eyeColor: '#fff6d6',
        };
      case 'hostile':
        return {
          robeColor: '#8a2430',
          trimColor: '#ff8e7a',
          outlineColor: '#26070c',
          eyeColor: '#fff0ea',
        };
      case 'friendly':
      default:
        return {
          robeColor: '#2f7f5f',
          trimColor: '#5dd6a2',
          outlineColor: '#1e3a2d',
          eyeColor: '#e8ffe8',
        };
    }
  }

  /**
   * Periodically cleans up expired masonry blocks from the room layout.
   * Masonry blocks crumble after 4 seconds.
   */
  private cleanupExpiredMasonryBlocks(): void {
    const now = (this.wallGraphics.scene as Phaser.Scene).time?.now ?? performance.now();
    const roomsChanged = new Set<string>();
    for (const { roomId, localX, localY } of this.snakeRenderer.consumeExpiredMasonryBlocks(now)) {
      const room = this.snakeGame.getRoom(roomId);
      if (!room) {
        this.snakeRenderer.unregisterMasonryBlock(roomId, localX, localY);
        continue;
      }
      const tile = room.layout[localY]?.[localX];
      if (tile === '%') {
        // Remove the masonry block
        const chars = room.layout[localY].split('');
        chars[localX] = '.';
        room.layout[localY] = chars.join('');
        roomsChanged.add(roomId);
      }
      this.snakeRenderer.unregisterMasonryBlock(roomId, localX, localY);
    }

    if (roomsChanged.size > 0) {
      this.markStaticRoomsDirty(roomsChanged);
      this.isDirty = true;
    }
  }

  toggleLanguage(targetLangId?: string): { ok: boolean; message: string; color: string } {
    const cost = LANGUAGE_SELECTOR_COST;
    if (!this.snakeCosmetics.languageSelected) {
      if (this.score < cost) {
        return {
          ok: false,
          message: `Language selector costs ${cost} score.`,
          color: '#ff6b6b',
        };
      }
      this.addScoreDirect(-cost);
      this.snakeCosmetics.languageSelected = true;
      this.isDirty = true;
    }

    let targetId = targetLangId;
    if (!targetId) {
      const langs = AVAILABLE_LANGUAGES;
      const current = i18n.getCurrentLanguage();
      const currentIdx = langs.findIndex((l) => l.id === current);
      const nextIdx = (currentIdx + 1) % langs.length;
      const nextLang = langs[nextIdx];
      targetId = nextLang.id;
    }

    i18n.setLanguage(targetId);
    this.snakeCosmetics.languageSet = true;
    this.snakeCosmetics.activeLanguage = targetId;

    this.isDirty = true;
    return {
      ok: true,
      message: `Language set to ${targetId}.`,
      color: '#5dd6a2',
    };
  }

  setActiveEmoticon(emoticonId: string): { ok: boolean; message: string; color: string } {
    if (!this.snakeCosmetics.ownedEmoticons.includes(emoticonId)) {
      return {
        ok: false,
        message: 'Emoticon not owned.',
        color: '#ff6b6b',
      };
    }
    this.snakeCosmetics.activeEmoticon = emoticonId;
    this.isDirty = true;
    return {
      ok: true,
      message: `Emoticon set. The wise old snake considers this the most delicious mutation ever.`,
      color: '#5dd6a2',
    };
  }
}

function actorInteractionDescription(id: string): string {
  switch (id) {
    case 'wake':
      return 'Wake them and interrupt their sleep.';
    case 'talk':
      return 'Get a line from them. This does not start romance.';
    case 'tavern-rest':
      return 'Rent a quiet room, pass time, and wake at dawn.';
    case 'ask-rumor':
      return 'Ask about rumors, town trouble, and the official story.';
    case 'ask-personal':
      return 'Ask about their ties, fears, and private life.';
    case 'take-quest':
      return 'Hear the job they are standing here to make your problem.';
    case 'shop':
      return 'Open their shop after the social contract has been acknowledged.';
    case 'apologize':
      return 'Try to lower resentment before it becomes policy.';
    case 'threaten':
      return 'Apply pressure. Witnesses and rumors may object.';
    case 'parley':
      return 'Try to turn hostility back into a conversation.';
    case 'romance':
      return 'Open the dating scene and opt into dating-game nonsense.';
    case 'pickpocket':
      return 'Lift score or contraband. Trust is also in the pocket, unfortunately.';
    case 'run-for-mayor':
      return 'File candidacy papers and choose a platform.';
    case 'campaign-shake-hands':
      return 'Make the pitch directly. Once per voter.';
    case 'campaign-button':
      return 'Ask for a public campaign endorsement.';
    case 'campaign-smear':
      return 'Attack the incumbent. It can land, stall, or backfire.';
    case 'campaign-buy-round':
      return 'Buy the tavern a campaign round. Once per campaign.';
    case 'mayor-free-beer':
      return 'Claim today’s Community & Celebration tavern beer.';
    case 'leave':
      return 'Keep things safely ordinary.';
    default:
      return 'Do the available actor interaction.';
  }
}

function actorShopCategoryTitle(category: ActorShopOfferCategory): string {
  switch (category) {
    case 'equipment':
      return 'Equipment';
    case 'consumables':
      return 'Consumables';
    case 'items':
      return 'Items';
    case 'locators':
      return 'Locators';
    case 'food':
      return 'Food';
    case 'services':
      return 'Services';
    case 'styles':
      return 'Styles';
    case 'hats':
      return 'Hats';
    case 'cowbells':
      return 'Cowbells';
    case 'emoticons':
      return 'Emoticons';
    case 'cards':
      return 'Cards';
  }
}

function actorShopCategoryDescription(category: ActorShopOfferCategory): string {
  switch (category) {
    case 'equipment':
      return 'Role-specific tools and gear.';
    case 'consumables':
      return 'Potions, food, scrolls, bombs, and other usable goods.';
    case 'items':
      return 'Ingredients, stations, tools, and other inventory objects.';
    case 'locators':
      return 'Maps and directions for nearby oddities.';
    case 'food':
      return 'Something edible enough to sell.';
    case 'services':
      return 'Table stakes, favors, and professional nonsense.';
    case 'styles':
      return 'Palettes and patterns.';
    case 'hats':
      return 'Headwear with questionable aerodynamics.';
    case 'cowbells':
      return 'Noisy accessories.';
    case 'emoticons':
      return 'Thought bubbles for the road.';
    case 'cards':
      return 'Tiny competition cards for your deck.';
  }
}

function actorOfferOwnedText(owned: number): string {
  return owned > 0 ? `, owned x${owned}` : '';
}
