import { activeConditions, statusLabel, words, type Condition } from '../status/statusView.js';
import { BOTTLE, CANTEEN, cooldown, hydration } from '../status/conditions.js';
import { drawFlask } from '../status/statusArt.js';
import Phaser from 'phaser';
import type SnakeScene from '../scenes/snakeScene.js';
import type {
  SkillTreeSystem,
  SkillPerkDefinition,
  SkillTreeStats,
  SkillPerkState,
} from '../systems/skillTree.js';
import { getItem } from '../inventory/itemRegistry.js';
import { CROPS, FARM_TOOLS } from '../farming/cropCatalog.js';
import { isLocatorItemId } from '../world/biomeLocators.js';
import { positiveMod } from '../world/generation/worldHash.js';
import {
  EQUIPMENT_SLOTS,
  type EquipableItem,
  type EquipmentSlot,
  type Item,
} from '../inventory/item.js';
import type { Quest } from '../quests/quest.js';
import { questJournalCategory, questRewardPreview } from '../quests/questPresentation.js';
import { i18n } from '../i18n/i18nManager.js';
import type { VillageShopHatId, VillageShopStyleId } from '../shops/villageShop.js';
import {
  COSMETIC_CATEGORIES,
  getAllThemeDefinitions,
  getAllHatDefinitions,
  getAllCowbellDefinitions,
  getAllUtilityDefinitions,
  getAllLanguageDefinitions,
  getAllEmoticonDefinitions,
} from '../cosmetics/index.js';
import type { CosmeticCategoryId } from '../cosmetics/cosmeticTypes.js';
import { CARD_DEFINITIONS, type CardCollection } from '../cards/cardGame.js';
import { getCheatsByCategory, getCategoryLabel } from '../cheats/cheatRegistry.js';
import {
  BIRTHDAYS,
  MONTH_NAMES,
  formatBirthdayCellNames,
  formatBirthdayMessage,
  formatBirthdayNames,
  formatDateLabel,
  getBirthdaysForDate,
} from '../features/birthdays.js';

import type { ActionAbilityView } from '../systems/actionSlots.js';
import type { DatingCandidateView } from '../relationships/relationshipTypes.js';
import type {
  ActorJournalEntry,
  CivicOfficeSummary,
  QuestObjectiveSummary,
} from '../game/snakeGame.js';
import type { ArtifactView } from '../artifacts/artifacts.js';
import type { AnimalCompanionView } from '../animals/companions.js';
import type { SpecialStatsView } from '../stats/chanceBreakdowns.js';
import type { SpecialStatId } from '../stats/specialTypes.js';
import type { DerivedStatId } from '../stats/derivedStats.js';
import { ensurePauseMenuGeneratedAssets } from './assets/pauseMenuGeneratedAssets.js';
import { uiTabIconKeys } from './assets/uiAtlasKeys.js';
import {
  addUiBadge,
  addUiButton,
  addUiText,
  drawUiCard,
  insetRect,
  type UiRect,
} from './core/UiLayout.js';
import {
  computePauseMenuLayoutForTest,
  DETAIL_PANEL_MARGIN,
  DETAIL_PANEL_WIDTH,
  TREE_PADDING,
  type PauseMenuLayout,
} from './core/PauseMenuLayout.js';
import { StructuredScrollScheduler } from './core/structuredScrollScheduler.js';
import { TouchScrollTracker } from './core/touchScrollTracker.js';
import { uiColors, uiMotion } from './theme/uiTokens.js';
import type { AchievementManager } from '../achievements/achievementManager.js';
import type { AchievementUnlockResult } from '../achievements/achievementTypes.js';
import { AchievementTreeOverlay } from './achievementTreeOverlay.js';
import { WorldMapOverlay } from './worldMapOverlay.js';
import type { AchievementZoomExtreme } from '../achievements/achievementZoomTracker.js';
import {
  CONTROL_CATEGORIES,
  INPUT_MODES,
  formatBindingsForDisplay,
  getBindingsForMode,
  getControlActionsByCategory,
  getKeyboardEventBindingLabel,
  getPrimaryBindingLabelForDisplay,
  resetAllBindingsForMode,
  resetBindingsForMode,
  setExclusiveControllerBinding,
  setBindingsForMode,
  type ControlCategoryId,
  type ControlActionId,
  type InputModeId,
} from '../input/controlActions.js';
import type { ControllerNavCommand } from '../input/controllerNavigation.js';
import { TextSearchState } from '../input/textSearch.js';
import { filterActors } from '../actors/journalFilter.js';
import {
  filterInventoryItems,
  nextInventorySortMode,
  INVENTORY_SORT_LABELS,
  type InventorySortMode,
} from '../inventory/inventorySearch.js';
import {
  cycleQualityPreset,
  loadPlayerSettings,
  nextCycledTouchDeckOpacity,
  nextCycledVolume,
  resetPlayerSettings,
  toggleDocumentFullscreen,
  updatePlayerSettings,
} from '../config/playerSettings.js';
import type { ResolvedAtmosphereView } from '../world/atmosphereTypes.js';
import { DAY_PHASE_DURATIONS_MS } from '../world/atmosphereTypes.js';
import { TreeViewportController, type TreePoint } from './core/TreeViewportController.js';
import { buildSkillTreeWorldLayout, getSkillTreeFoundationPoint } from './skillTreeWorldLayout.js';
import { MANEUVER_DEFINITIONS, getManeuverDefinition } from '../maneuvers/maneuverCatalog.js';
import type { ManeuverId, ManeuverSaveState } from '../maneuvers/maneuverTypes.js';
import { SpotifyPanel } from './spotify/spotifyPanel.js';
import { YouTubePanel } from './youtube/youtubePanel.js';

interface SkillTreeOverlayOptions {
  width?: number;
  height?: number;
  depth?: number;
}

interface NodeVisual {
  definition: SkillPerkDefinition;
  container: Phaser.GameObjects.Container;
  button: Phaser.GameObjects.Arc;
  label: Phaser.GameObjects.Text;
  rankText: Phaser.GameObjects.Text;
  costText: Phaser.GameObjects.Text;
  position: Phaser.Math.Vector2;
}

interface OverlayHandlers {
  onRequestPurchase: (perkId: string, state: SkillPerkState) => void;
  onTabChange?: (tabId: TabId) => void;
  getSpellSlotView?: () => readonly ActionAbilityView[];
  onBindSpellSlot?: (abilityId: string) => void;
  getDatingView?: () => readonly DatingCandidateView[];
  getPeopleView?: () => readonly ActorJournalEntry[];
  getCivicOfficeSummaries?: () => readonly CivicOfficeSummary[];
  getAnimalCompanionView?: () => readonly AnimalCompanionView[];
  onFeedAnimalCompanion?: (companionId: string) => boolean;
  onReleaseAnimalCompanion?: (companionId: string) => boolean;
  getDestinyView?: () => readonly string[];
  getAtmosphereView?: () => ResolvedAtmosphereView;
  getArtifactView?: () => readonly ArtifactView[];
  getSpecialView?: () => SpecialStatsView;
  onPreviewSpecialChange?: (statId: SpecialStatId, delta: number) => boolean;
  onApplySpecialChanges?: () => void;
  onResetSpecialPreview?: () => void;
  getManeuverState?: () => ManeuverSaveState;
  onEquipManeuver?: (
    id: ManeuverId,
  ) =>
    | { ok: boolean; message: string; color: string }
    | Promise<{ ok: boolean; message: string; color: string }>;
  getAchievementManager?: () => AchievementManager;
  onAchievementZoomExtreme?: (extreme: AchievementZoomExtreme) => void;
  /** Re-apply persisted player preferences after a Settings row changes them. */
  onPlayerSettingsChanged?: () => void;
  getRecent?: () => readonly string[];
}

interface FooterHint {
  icon?: string;
  key?: string;
  label: string;
}

interface DerivedStatRowView {
  id: string;
  label: string;
  value: string;
  breakdown?: string;
  accent?: number;
}

interface DerivedStatGroupView {
  id: string;
  title: string;
  accent: number;
  rows: DerivedStatRowView[];
}

interface EquipmentModifierView {
  label: string;
  value: string;
  description: string;
  accent: number;
}

const DEFAULT_OPTIONS: Required<SkillTreeOverlayOptions> = {
  width: 720,
  height: 580,
  depth: 200,
};

const DETAIL_PANEL_PADDING = 12;
const CLICK_ROW_TOP_BIAS = 8;
const MAIN_PANEL_X = TREE_PADDING.horizontal;
const MAIN_PANEL_Y = TREE_PADDING.top - 12;
const STATUS_TEXT_MAX_FONT_SIZE = 16;
const STATUS_TEXT_MIN_FONT_SIZE = 10;
const TAB_ACCENTS: Record<PrimaryTabId, number> = {
  growth: uiColors.accentGrowth,
  gear: uiColors.accentGear,
  world: uiColors.accentWorld,
  system: uiColors.accentSystem,
};

type PrimaryTabId = 'growth' | 'gear' | 'world' | 'system';
export type TabId =
  | 'skills'
  | 'special'
  | 'spells'
  | 'status'
  | 'maneuvers'
  | 'equipment'
  | 'items'
  | 'inventory'
  | 'cosmetics'
  | 'cards'
  | 'destiny'
  | 'artifacts'
  | 'map'
  | 'atmosphere'
  | 'people'
  | 'companions'
  | 'dating'
  | 'quests'
  | 'factions'
  | 'graph'
  | 'achievements'
  | 'controls'
  | 'settings'
  | 'calendar'
  | 'cheats'
  | 'spotify'
  | 'youtube'
  | 'info';

interface TabDefinition {
  id: TabId;
  i18nKey: string;
  label?: string;
  i18nPlaceholderKey?: string;
  group: PrimaryTabId;
}

const TAB_DEFINITIONS: readonly TabDefinition[] = [
  { id: 'skills', i18nKey: 'tabSkills', group: 'growth' },
  { id: 'special', i18nKey: 'tabSpecial', group: 'growth' },
  { id: 'status', i18nKey: 'tabInfo', group: 'growth' },
  { id: 'spells', i18nKey: 'tabSpells', group: 'growth' },
  { id: 'maneuvers', i18nKey: 'tabInfo', label: 'Maneuvers', group: 'growth' },
  { id: 'equipment', i18nKey: 'tabInventory', label: 'Equipment', group: 'gear' },
  { id: 'items', i18nKey: 'tabInventory', label: 'Items', group: 'gear' },
  {
    id: 'inventory',
    i18nKey: 'tabInventory',
    i18nPlaceholderKey: 'placeholderInventory',
    group: 'gear',
  },
  {
    id: 'cosmetics',
    i18nKey: 'tabCosmetics',
    i18nPlaceholderKey: 'placeholderCosmetics',
    group: 'gear',
  },
  { id: 'cards', i18nKey: 'tabCards', group: 'gear' },
  { id: 'destiny', i18nKey: 'tabDestiny', group: 'gear' },
  { id: 'artifacts', i18nKey: 'tabArtifacts', group: 'gear' },
  { id: 'map', i18nKey: 'tabMap', i18nPlaceholderKey: 'placeholderMap', group: 'world' },
  { id: 'atmosphere', i18nKey: 'tabInfo', label: 'Atmosphere', group: 'world' },
  { id: 'companions', i18nKey: 'tabPeople', label: 'Herd', group: 'world' },
  { id: 'dating', i18nKey: 'tabDating', group: 'world' },
  { id: 'quests', i18nKey: 'tabQuests', group: 'world' },
  { id: 'factions', i18nKey: 'tabFactions', group: 'world' },
  { id: 'graph', i18nKey: 'tabGraph', group: 'system' },
  { id: 'achievements', i18nKey: 'tabInfo', label: 'Progress', group: 'system' },
  { id: 'controls', i18nKey: 'tabInfo', label: 'Controls', group: 'system' },
  { id: 'settings', i18nKey: 'tabInfo', label: 'Settings', group: 'system' },
  { id: 'calendar', i18nKey: 'tabInfo', label: 'Calendar', group: 'system' },
  {
    id: 'cheats',
    i18nKey: 'tabCheats',
    i18nPlaceholderKey: 'placeholderCheats',
    group: 'system',
  },
  { id: 'spotify', i18nKey: 'tabInfo', label: 'Spotify', group: 'system' },
  { id: 'info', i18nKey: 'tabInfo', group: 'system' },
];

const PRIMARY_TAB_DEFINITIONS: readonly { id: PrimaryTabId; i18nKey: string }[] = [
  { id: 'growth', i18nKey: 'primaryGrowth' },
  { id: 'gear', i18nKey: 'primaryGear' },
  { id: 'world', i18nKey: 'primaryWorld' },
  { id: 'system', i18nKey: 'primarySystem' },
];

const PRIMARY_TAB_ICON_KEYS: Record<PrimaryTabId, string> = {
  growth: uiTabIconKeys.growth,
  gear: uiTabIconKeys.gear,
  world: uiTabIconKeys.world,
  system: uiTabIconKeys.system,
};

const TAB_ICON_KEYS: Record<TabId, string> = {
  skills: uiTabIconKeys.skills,
  special: uiTabIconKeys.special,
  spells: uiTabIconKeys.spells,
  status: uiTabIconKeys.info,
  maneuvers: uiTabIconKeys.info,
  equipment: uiTabIconKeys.equipment,
  items: uiTabIconKeys.items,
  inventory: uiTabIconKeys.inventory,
  cosmetics: uiTabIconKeys.customize,
  cards: uiTabIconKeys.cards,
  artifacts: uiTabIconKeys.artifacts,
  map: uiTabIconKeys.map,
  atmosphere: uiTabIconKeys.info,
  dating: uiTabIconKeys.dating,
  quests: uiTabIconKeys.quests,
  factions: uiTabIconKeys.factions,
  graph: uiTabIconKeys.graph,
  achievements: uiTabIconKeys.info,
  controls: uiTabIconKeys.info,
  settings: uiTabIconKeys.info,
  calendar: uiTabIconKeys.info,
  cheats: uiTabIconKeys.cheats,
  spotify: uiTabIconKeys.info,
  youtube: uiTabIconKeys.info,
  info: uiTabIconKeys.info,
  people: uiTabIconKeys.people,
  companions: uiTabIconKeys.companions,
  destiny: uiTabIconKeys.destiny,
};

function resolveTabLabel(tab: TabDefinition): string {
  if (tab.id === 'status') return statusLabel(i18n.getCurrentLanguage());
  if (tab.label) {
    return tab.label;
  }
  return i18n.getFeatureString(tab.i18nKey);
}

function resolvePrimaryLabel(id: PrimaryTabId): string {
  const entry = PRIMARY_TAB_DEFINITIONS.find((e) => e.id === id);
  return entry ? i18n.getFeatureString(entry.i18nKey) : id;
}

function resolvePlaceholder(tab: TabDefinition): string | undefined {
  return tab.i18nPlaceholderKey ? i18n.getFeatureString(tab.i18nPlaceholderKey) : undefined;
}

const LUCK_GRAPH_POINTS: readonly { outOf10: number; luck: number }[] = [
  { outOf10: 130, luck: -0.13 },
  { outOf10: 10.495, luck: 0.213 },
  { outOf10: 6.5, luck: 0 },
  { outOf10: 8.5, luck: 1.1 },
  { outOf10: 3, luck: 0 },
  { outOf10: 31.2, luck: 0.9705 },
  { outOf10: 6.2, luck: 6.022e-23 },
];

export class SkillTreeOverlay {
  private readonly options: Required<SkillTreeOverlayOptions>;
  private readonly container: Phaser.GameObjects.Container;
  private readonly shellGraphics: Phaser.GameObjects.Graphics;
  private readonly specialUiGraphics: Phaser.GameObjects.Graphics;
  private readonly specialMainContainer: Phaser.GameObjects.Container;
  private readonly specialMainGraphics: Phaser.GameObjects.Graphics;
  private readonly specialMainObjects: Phaser.GameObjects.GameObject[] = [];
  private readonly specialDerivedContainer: Phaser.GameObjects.Container;
  private readonly specialDerivedGraphics: Phaser.GameObjects.Graphics;
  private specialDerivedContentHeight = 0;
  private readonly footerHintObjects: Phaser.GameObjects.GameObject[] = [];
  private currentFooterHints: readonly FooterHint[] = [];
  private readonly skillTreeChromeObjects: Phaser.GameObjects.GameObject[] = [];
  private readonly styleContainer: Phaser.GameObjects.Container;
  private readonly styleGraphics: Phaser.GameObjects.Graphics;
  private readonly factionContainer: Phaser.GameObjects.Container;
  private readonly factionGraphics: Phaser.GameObjects.Graphics;
  private readonly structuredContainer: Phaser.GameObjects.Container;
  private readonly structuredGraphics: Phaser.GameObjects.Graphics;
  private readonly controllerFocusGraphics: Phaser.GameObjects.Graphics;
  private controllerActions: Array<{ rect: UiRect; onClick: () => void }> = [];
  private calendarMonthOffset = 0;
  private calendarSelectedDay: number | null = null;
  private controllerActionIndex = 0;
  private controllerSkillIndex = 0;
  private currentInputMode: InputModeId = 'keyboardMouse';
  private readonly background: Phaser.GameObjects.Rectangle;
  private readonly title: Phaser.GameObjects.Text;
  private readonly scoreText: Phaser.GameObjects.Text;
  private readonly manaText: Phaser.GameObjects.Text;
  private readonly hintText: Phaser.GameObjects.Text;
  private readonly connectionGraphics: Phaser.GameObjects.Graphics;
  private readonly connectionHighlight: Phaser.GameObjects.Graphics;
  private readonly skillViewportBackground: Phaser.GameObjects.Rectangle;
  private readonly skillTreeWorld: Phaser.GameObjects.Container;
  private readonly skillViewport: TreeViewportController;
  private readonly skillWorldPositions = new Map<string, TreePoint>();
  private skillViewportInitialized = false;
  private readonly worldMap: WorldMapOverlay;
  private readonly graphGraphics: Phaser.GameObjects.Graphics;
  private readonly graphBackground: Phaser.GameObjects.Rectangle;
  private readonly graphTitle: Phaser.GameObjects.Text;
  private readonly graphLabels: Phaser.GameObjects.Text;
  private readonly graphContainer: Phaser.GameObjects.Container;
  private readonly cheatContainer: Phaser.GameObjects.Container;
  private readonly cheatBackground: Phaser.GameObjects.Rectangle;
  private readonly cheatTitle: Phaser.GameObjects.Text;
  private readonly cheatInputText: Phaser.GameObjects.Text;
  private readonly cheatApplyButton: Phaser.GameObjects.Text;
  private cheatInputFocused = false;
  private cheatCode = '';
  private readonly nodeVisuals: Map<string, NodeVisual> = new Map();
  private readonly primaryTabLabels: Map<PrimaryTabId, Phaser.GameObjects.Text> = new Map();
  private readonly primaryTabIcons: Map<PrimaryTabId, Phaser.GameObjects.Image> = new Map();
  private readonly tabLabels: Map<TabId, Phaser.GameObjects.Text> = new Map();
  private readonly tabIcons: Map<TabId, Phaser.GameObjects.Image> = new Map();
  private readonly stubText: Phaser.GameObjects.Text | null;
  private readonly detailPanel: Phaser.GameObjects.Rectangle;
  private readonly detailTitle: Phaser.GameObjects.Text;
  private readonly detailSubtitle: Phaser.GameObjects.Text;
  private readonly detailRankText: Phaser.GameObjects.Text;
  private readonly detailBody: Phaser.GameObjects.Text;
  private detailButtonObjects: Phaser.GameObjects.GameObject[] = [];
  private readonly inventoryItemsText: Phaser.GameObjects.Text;
  private inventoryIndex: string[] = [];
  private readonly inventorySearch = new TextSearchState();
  private readonly peopleSearch = new TextSearchState();
  private inventorySort: InventorySortMode = 'name';
  private selectedInventoryItemId: string | null = null;
  private equipmentSlotFilter: EquipmentSlot | 'all' = 'all';
  private inventoryHighlight?: Phaser.GameObjects.Rectangle;
  private customizationHoverHighlight?: Phaser.GameObjects.Rectangle;
  private readonly customizationText: Phaser.GameObjects.Text;
  private readonly questListText: Phaser.GameObjects.Text;
  private questRowMap: Array<{ startRow: number; endRow: number; questId: string }> = [];
  private readonly specialStatsText: Phaser.GameObjects.Text;
  private readonly specialChanceText: Phaser.GameObjects.Text;
  private specialRowMap: Array<{
    startRow: number;
    endRow: number;
    action: 'increase' | 'decrease' | 'apply' | 'reset';
    statId?: SpecialStatId;
    enabled: boolean;
    minX?: number;
    maxX?: number;
  }> = [];
  private readonly cardsText: Phaser.GameObjects.Text;
  private readonly factionsText: Phaser.GameObjects.Text;
  private readonly spellsText: Phaser.GameObjects.Text;
  private spellRowMap: Array<{
    startRow: number;
    endRow: number;
    abilityId: string;
    canBind: boolean;
  }> = [];
  private readonly scrollMaskGraphics: Phaser.GameObjects.Graphics;
  private readonly equipmentListMaskGraphics: Phaser.GameObjects.Graphics;
  private readonly equipmentListMask: Phaser.Display.Masks.GeometryMask;
  private readonly overlayX: number;
  private readonly overlayY: number;
  private readonly touchScrollTracker = new TouchScrollTracker();
  // Scroll events only record their target offset; the per-frame shell tick
  // rebuilds the content at most once, so a 240 Hz touch flood costs one
  // rebuild per rendered frame instead of one per pointer event.
  private readonly structuredScrollScheduler = new StructuredScrollScheduler();
  private readonly specialScrollScheduler = new StructuredScrollScheduler();
  private readonly specialChanceMaskGraphics: Phaser.GameObjects.Graphics;
  private readonly scrollHintText: Phaser.GameObjects.Text;
  private readonly achievementTree: AchievementTreeOverlay | null;
  private readonly scrollOffsets: Partial<Record<TabId, number>> = {};
  private structuredContentHeight = 0;
  private specialChanceScrollOffset = 0;
  // Perf probe: counts scroll events against full content rebuilds so the
  // e2e suite can prove scrolling stays coalesced instead of rebuilding the
  // whole tab on every pointer event (the phone's slow-scroll bug).
  private readonly scrollPerf = { events: 0, rebuilds: 0, rebuildTimeMs: 0 };
  private customizationRowMap: Array<{ row: number; actionId: string }> = [];

  private hoveredPerkId: string | null = null;
  private detailPerkId: string | null = null;
  private detailPinned = false;

  private visible = false;
  private activePrimaryTab: PrimaryTabId = 'growth';
  private activeTab: TabId = 'skills';
  private selectedQuestId?: string;
  private activeControlsMode: InputModeId = 'keyboardMouse';
  private rebindingControlActionId: ControlActionId | null = null;
  private hintSticky = false;
  private hintTimer?: Phaser.Time.TimerEvent;
  private glintTimer?: Phaser.Time.TimerEvent;
  private shimmerAngle = 0;
  private vignettePhase = 0;
  private scanlinePhase = 0;
  private tabSwitchFlash = 0;
  private tabSwitchFlashColor = 0;
  private hoverTip?: {
    container: Phaser.GameObjects.Container;
    bg: Phaser.GameObjects.Rectangle;
    text: Phaser.GameObjects.Text;
    targetX: number;
    targetY: number;
    ticker?: Phaser.Time.TimerEvent;
  };
  private readonly spotifyPanel: SpotifyPanel | null;
  private readonly youtubePanel: YouTubePanel | null;
  private youtubePhoneActive = false;

  constructor(
    private readonly scene: SnakeScene,
    private readonly system: SkillTreeSystem,
    private readonly handlers: OverlayHandlers,
    options: SkillTreeOverlayOptions = {},
  ) {
    const responsiveWidth = Math.floor(
      Math.min(DEFAULT_OPTIONS.width, Math.max(420, this.scene.scale.width - 24)),
    );
    const responsiveHeight = Math.floor(
      Math.min(DEFAULT_OPTIONS.height, Math.max(360, this.scene.scale.height - 24)),
    );
    this.options = {
      width: options.width ?? responsiveWidth,
      height: options.height ?? responsiveHeight,
      depth: options.depth ?? DEFAULT_OPTIONS.depth,
    };
    const initialTreeBounds = this.getSkillTreeBounds();
    const initialTreeContent = insetRect(initialTreeBounds, 16);
    this.skillViewport = new TreeViewportController({
      width: initialTreeContent.width,
      height: initialTreeContent.height,
      minZoom: 0.42,
      maxZoom: 1.65,
      initialZoom: 0.95,
      padding: 80,
    });
    ensurePauseMenuGeneratedAssets(this.scene);

    const x = (this.scene.scale.width - this.options.width) / 2;
    const y = (this.scene.scale.height - this.options.height) / 2;
    this.overlayX = x;
    this.overlayY = y;
    this.spotifyPanel =
      typeof document !== 'undefined'
        ? new SpotifyPanel({
            document,
            canvas: this.scene.game.canvas,
          })
        : null;
    this.youtubePanel =
      typeof document !== 'undefined'
        ? new YouTubePanel({
            document,
            canvas: this.scene.game.canvas,
          })
        : null;
    this.scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.spotifyPanel?.destroy();
      this.youtubePanel?.destroy();
    });

    this.background = this.scene.add
      .rectangle(0, 0, this.options.width, this.options.height, 0x071019, 0.94)
      .setStrokeStyle(2, 0x4da3ff)
      .setOrigin(0, 0);
    this.shellGraphics = this.scene.add.graphics();
    this.specialUiGraphics = this.scene.add.graphics().setVisible(false);
    this.specialMainGraphics = this.scene.add.graphics();
    this.specialMainContainer = this.scene.add
      .container(0, 0, [this.specialMainGraphics])
      .setVisible(false);
    this.specialDerivedGraphics = this.scene.add.graphics();
    this.specialDerivedContainer = this.scene.add
      .container(0, 0, [this.specialDerivedGraphics])
      .setVisible(false);
    this.styleGraphics = this.scene.add.graphics();
    this.styleContainer = this.scene.add.container(0, 0, [this.styleGraphics]).setVisible(false);
    this.factionGraphics = this.scene.add.graphics();
    this.factionContainer = this.scene.add
      .container(0, 0, [this.factionGraphics])
      .setVisible(false);
    this.structuredGraphics = this.scene.add.graphics();
    this.controllerFocusGraphics = this.scene.add.graphics();
    this.structuredContainer = this.scene.add
      .container(0, 0, [this.structuredGraphics])
      .setVisible(false);
    this.drawShellFrame();

    this.connectionGraphics = this.scene.add.graphics();
    this.connectionHighlight = this.scene.add.graphics();
    this.skillViewportBackground = this.scene.add
      .rectangle(
        initialTreeBounds.x,
        initialTreeBounds.y,
        initialTreeBounds.width,
        initialTreeBounds.height,
        uiColors.panelBgSecondary,
        0.86,
      )
      .setOrigin(0)
      .setStrokeStyle(1, uiColors.accentGrowth, 0.62);
    this.skillTreeWorld = this.scene.add.container(0, 0, [
      this.connectionGraphics,
      this.connectionHighlight,
    ]);
    const graphX = TREE_PADDING.horizontal;
    const graphY = TREE_PADDING.top - 8;
    const graphW =
      this.options.width - DETAIL_PANEL_WIDTH - DETAIL_PANEL_MARGIN - TREE_PADDING.horizontal * 2;
    const graphH = this.options.height - graphY - TREE_PADDING.bottom + 4;
    this.graphBackground = this.scene.add
      .rectangle(graphX, graphY, graphW, graphH, 0x0b1622, 0.72)
      .setStrokeStyle(1, 0x244155)
      .setOrigin(0, 0)
      .setVisible(false);
    this.graphTitle = this.scene.add
      .text(graphX + 10, graphY + 8, '', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#9ad1ff',
      })
      .setVisible(false);
    this.graphGraphics = this.scene.add.graphics();
    this.graphLabels = this.scene.add
      .text(graphX + 12, graphY + graphH - 42, '', {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#c8ffe1',
        lineSpacing: 2,
      })
      .setVisible(false);
    this.graphContainer = this.scene.add
      .container(0, 0, [
        this.graphBackground,
        this.graphTitle,
        this.graphGraphics,
        this.graphLabels,
      ])
      .setVisible(false);

    const cheatX = TREE_PADDING.horizontal;
    const cheatY = TREE_PADDING.top - 8;
    const cheatW =
      this.options.width - DETAIL_PANEL_WIDTH - DETAIL_PANEL_MARGIN - TREE_PADDING.horizontal * 2;
    const cheatH = this.options.height - cheatY - TREE_PADDING.bottom + 4;
    this.cheatBackground = this.scene.add
      .rectangle(cheatX, cheatY, cheatW, cheatH, 0x0b1622, 0.72)
      .setStrokeStyle(1, 0x244155)
      .setOrigin(0, 0)
      .setVisible(false);
    this.cheatTitle = this.scene.add
      .text(cheatX + 10, cheatY + 8, '', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#9ad1ff',
      })
      .setVisible(false);
    this.cheatInputText = this.scene.add
      .text(cheatX + 14, cheatY + 54, '', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#ffffff',
        backgroundColor: '#071019',
        padding: { left: 10, right: 10, top: 8, bottom: 8 },
        fixedWidth: cheatW - 28,
      })
      .setVisible(false)
      .setInteractive({ useHandCursor: true });
    this.cheatInputText.on('pointerdown', () => {
      if (!this.visible || this.activeTab !== 'cheats') return;
      this.cheatInputFocused = true;
      this.refreshCheatInputText();
      this.announce(i18n.getFeatureString('skillTreeTypeCheat'), '#9ad1ff', 1600);
    });
    this.cheatApplyButton = this.scene.add
      .text(cheatX + 14, cheatY + 110, i18n.getFeatureString('cheatApply'), {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#5dd6a2',
        backgroundColor: '#224433',
        padding: { left: 12, right: 12, top: 6, bottom: 6 },
      })
      .setVisible(false)
      .setInteractive({ useHandCursor: true });
    this.cheatApplyButton.on('pointerdown', () => {
      if (!this.visible || this.activeTab !== 'cheats') return;
      this.applyCheatCode();
    });
    this.cheatContainer = this.scene.add
      .container(0, 0, [
        this.cheatBackground,
        this.cheatTitle,
        this.cheatInputText,
        this.cheatApplyButton,
      ])
      .setVisible(false);

    this.title = this.scene.add
      .text(this.options.width / 2, 24, '', {
        fontFamily: 'monospace',
        fontSize: '26px',
        color: '#9ad1ff',
        align: 'center',
      })
      .setOrigin(0.5, 0);

    this.scoreText = this.scene.add.text(24, 66, '', {
      fontFamily: 'monospace',
      fontSize: '18px',
      color: '#ffffff',
    });
    this.scoreText.setVisible(false);

    this.manaText = this.scene.add
      .text(this.options.width - 24, this.getPauseMenuLayout().status.y + 9, '', {
        fontFamily: 'monospace',
        fontSize: `${STATUS_TEXT_MAX_FONT_SIZE}px`,
        color: '#9ad1ff',
        align: 'right',
      })
      .setOrigin(1, 0);

    this.hintText = this.scene.add
      .text(this.options.width / 2, this.options.height - 36, '', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#5dd6a2',
        align: 'center',
      })
      .setOrigin(0.5, 0.5);

    const detailPanelX = this.options.width - DETAIL_PANEL_WIDTH - DETAIL_PANEL_MARGIN;
    const detailPanelY = this.getPauseMenuLayout().detail.y;
    const detailPanelHeight = this.getPauseMenuLayout().detail.height;
    const detailTextX = detailPanelX + DETAIL_PANEL_PADDING;
    const detailTextWidth = DETAIL_PANEL_WIDTH - DETAIL_PANEL_PADDING * 2;

    this.detailPanel = this.scene.add
      .rectangle(detailPanelX, detailPanelY, DETAIL_PANEL_WIDTH, detailPanelHeight, 0x0b1622, 0.92)
      .setStrokeStyle(1, 0x244155)
      .setOrigin(0, 0);

    const titleY = detailPanelY + 14;
    const subtitleY = titleY + 22;
    const rankY = subtitleY + 20;
    const bodyY = rankY + 22;

    this.detailTitle = this.scene.add
      .text(detailTextX, titleY, '', {
        fontFamily: 'monospace',
        fontSize: '18px',
        color: '#ffffff',
        wordWrap: { width: detailTextWidth },
      })
      .setOrigin(0, 0)
      .setVisible(false);

    this.detailSubtitle = this.scene.add
      .text(detailTextX, subtitleY, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#5dd6a2',
        wordWrap: { width: detailTextWidth },
      })
      .setOrigin(0, 0)
      .setVisible(false);

    this.detailRankText = this.scene.add
      .text(detailTextX, rankY, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#9ad1ff',
      })
      .setOrigin(0, 0)
      .setVisible(false);

    this.detailBody = this.scene.add
      .text(detailTextX, bodyY, '', {
        fontFamily: 'monospace',
        fontSize: '14px',
        color: '#c8ffe1',
        wordWrap: { width: detailTextWidth },
        lineSpacing: 4,
      })
      .setOrigin(0, 0)
      .setVisible(false);

    this.stubText =
      TAB_DEFINITIONS.length > 1
        ? this.scene.add
            .text(this.options.width / 2, this.options.height / 2 + 20, '', {
              fontFamily: 'monospace',
              fontSize: '18px',
              color: '#9ad1ff',
              align: 'center',
              wordWrap: {
                width: this.options.width - DETAIL_PANEL_WIDTH - DETAIL_PANEL_MARGIN - 160,
              },
            })
            .setOrigin(0.5, 0.5)
            .setVisible(false)
        : null;

    this.inventoryItemsText = this.scene.add
      .text(TREE_PADDING.horizontal, TREE_PADDING.top - 12, '', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#ffffff',
        lineSpacing: 8,
      })
      .setInteractive({ useHandCursor: true });
    this.customizationText = this.scene.add
      .text(TREE_PADDING.horizontal, TREE_PADDING.top, '', {
        fontFamily: 'monospace',
        fontSize: '16px',
        color: '#ffffff',
        lineSpacing: 8,
        wordWrap: {
          width:
            this.options.width -
            DETAIL_PANEL_WIDTH -
            DETAIL_PANEL_MARGIN -
            TREE_PADDING.horizontal * 2,
        },
      })
      .setInteractive({ useHandCursor: true })
      .setVisible(false);
    this.questListText = this.scene.add
      .text(TREE_PADDING.horizontal, TREE_PADDING.top - 12, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#e6f3ff',
        lineSpacing: 3,
        wordWrap: {
          width:
            this.options.width -
            DETAIL_PANEL_WIDTH -
            DETAIL_PANEL_MARGIN -
            TREE_PADDING.horizontal * 2,
        },
      })
      .setInteractive({ useHandCursor: true })
      .setVisible(false);
    this.specialStatsText = this.scene.add
      .text(TREE_PADDING.horizontal, TREE_PADDING.top - 12, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#e6f3ff',
        lineSpacing: 5,
        wordWrap: {
          width:
            this.options.width -
            DETAIL_PANEL_WIDTH -
            DETAIL_PANEL_MARGIN -
            TREE_PADDING.horizontal * 2,
        },
      })
      .setInteractive({ useHandCursor: true })
      .setVisible(false);
    this.specialChanceText = this.scene.add
      .text(detailTextX, detailPanelY + 14, '', {
        fontFamily: 'monospace',
        fontSize: '12px',
        color: '#e6f3ff',
        lineSpacing: 3,
        wordWrap: { width: detailTextWidth },
      })
      .setVisible(false);
    this.cardsText = this.scene.add
      .text(TREE_PADDING.horizontal, TREE_PADDING.top - 12, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#e6f3ff',
        lineSpacing: 3,
        wordWrap: {
          width:
            this.options.width -
            DETAIL_PANEL_WIDTH -
            DETAIL_PANEL_MARGIN -
            TREE_PADDING.horizontal * 2,
        },
      })
      .setVisible(false);
    this.factionsText = this.scene.add
      .text(TREE_PADDING.horizontal, TREE_PADDING.top - 12, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#e6f3ff',
        lineSpacing: 4,
        wordWrap: {
          width:
            this.options.width -
            DETAIL_PANEL_WIDTH -
            DETAIL_PANEL_MARGIN -
            TREE_PADDING.horizontal * 2,
        },
      })
      .setVisible(false);
    this.spellsText = this.scene.add
      .text(TREE_PADDING.horizontal, TREE_PADDING.top - 12, '', {
        fontFamily: 'monospace',
        fontSize: '13px',
        color: '#e6f3ff',
        lineSpacing: 4,
        wordWrap: {
          width:
            this.options.width -
            DETAIL_PANEL_WIDTH -
            DETAIL_PANEL_MARGIN -
            TREE_PADDING.horizontal * 2,
        },
      })
      .setInteractive({ useHandCursor: true })
      .setVisible(false);
    this.scrollMaskGraphics = this.scene.add.graphics().setVisible(false);
    this.scrollMaskGraphics.fillStyle(0xffffff, 1);
    const scrollMaskRect = this.getSkillTreeBounds();
    this.scrollMaskGraphics.fillRect(
      x + scrollMaskRect.x,
      y + scrollMaskRect.y,
      scrollMaskRect.width,
      scrollMaskRect.height,
    );
    const scrollMask = this.scrollMaskGraphics.createGeometryMask();
    this.questListText.setMask(scrollMask);
    this.spellsText.setMask(scrollMask);
    this.customizationText.setMask(scrollMask);
    this.inventoryItemsText.setMask(scrollMask);
    this.specialStatsText.setMask(scrollMask);
    this.structuredContainer.setMask(scrollMask);
    this.skillTreeWorld.setMask(scrollMask);
    this.equipmentListMaskGraphics = this.scene.add.graphics().setVisible(false);
    this.equipmentListMask = this.equipmentListMaskGraphics.createGeometryMask();
    this.specialChanceMaskGraphics = this.scene.add.graphics().setVisible(false);
    this.specialChanceMaskGraphics.fillStyle(0xffffff, 1);
    this.specialChanceMaskGraphics.fillRect(
      x + detailTextX,
      y + detailPanelY + 14,
      detailTextWidth,
      detailPanelHeight - 28,
    );
    this.specialChanceText.setMask(this.specialChanceMaskGraphics.createGeometryMask());
    this.scrollHintText = this.scene.add
      .text(
        this.options.width - DETAIL_PANEL_WIDTH - DETAIL_PANEL_MARGIN - TREE_PADDING.horizontal,
        this.options.height - 48,
        '',
        {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#6da8d8',
        },
      )
      .setOrigin(1, 0)
      .setVisible(false);

    this.inventoryItemsText.on('pointerdown', async (pointer: Phaser.Input.Pointer) => {
      if (!this.visible || this.activeTab !== 'inventory') return;
      const index = this.getTextRowIndex(
        pointer,
        this.inventoryItemsText.y,
        this.inventoryItemsText,
      );
      const itemId = this.inventoryIndex[index];
      if (!itemId) {
        this.selectedInventoryItemId = null;
        this.clearPerkDetails(true);
        return;
      }
      if (itemId.startsWith('unequip:')) {
        const slot = itemId.split(':')[1] as EquipmentSlot;
        const ok = await this.scene.unequipSlot(slot);
        if (ok) {
          this.announce(i18n.getFeatureString('skillTreeUnequipped') + ' ' + slot, '#9ad1ff', 1600);
          this.refresh();
        }
        return;
      }
      this.selectedInventoryItemId = itemId;
      const item = getItem(itemId) as Item | undefined;
      if (item && item.kind === 'equipment') {
        const currentlyEquipped = this.scene.inventory.getEquipped(item.slot as EquipmentSlot);
        if (currentlyEquipped === itemId) {
          const ok = await this.scene.unequipSlot(item.slot as EquipmentSlot);
          if (ok) {
            this.announce(`${item.name} unequipped.`, '#9ad1ff', 1600);
            this.refresh();
            this.highlightInventoryItem(this.selectedInventoryItemId ?? itemId);
          }
          return;
        }

        const ok = await this.scene.equipItem(itemId);
        if (ok) {
          this.announce(`${item.name} equipped.`, '#5dd6a2', 1600);
          this.refresh();
          this.highlightInventoryItem(this.selectedInventoryItemId ?? itemId);
        } else {
          this.announce(
            i18n.getFeatureString('skillTreeCannotEquip') + ' ' + item.name,
            '#ff6b6b',
            1600,
          );
        }
      } else {
        this.showInventoryItemDetails();
      }
    });
    this.customizationText.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.visible || this.activeTab !== 'cosmetics') return;
      const actionId = this.getCustomizationActionId(pointer);
      if (!actionId) return;

      if (actionId.startsWith('theme:')) {
        const themeId = actionId.split(':')[1] as VillageShopStyleId;
        const result = this.scene.equipOwnedSnakeTheme(themeId);
        this.announce(result.message, result.color, 1800);
        this.refresh();
        return;
      }

      if (actionId === 'hat') {
        const result = this.scene.toggleOwnedSnakeHat('cowboy');
        this.announce(result.message, result.color, 1800);
        this.refresh();
        return;
      }

      if (actionId.startsWith('hat:')) {
        const hatId = actionId.split(':')[1] as VillageShopHatId;
        const result = this.scene.toggleOwnedSnakeHat(hatId);
        this.announce(result.message, result.color, 1800);
        this.refresh();
        return;
      }

      if (actionId === 'walking-noise') {
        const result = this.scene.toggleDisableWalkingNoise();
        this.announce(result.message, result.color, 1800);
        this.refresh();
      }

      if (actionId === 'cowbell') {
        const result = this.scene.toggleCowbell();
        this.announce(result.message, result.color, 1800);
        this.refresh();
      }

      if (actionId === 'minimap') {
        const result = this.scene.purchaseOrToggleMinimap();
        this.announce(result.message, result.color, 1800);
        this.refresh();
      }

      if (actionId === 'language') {
        const result = this.scene.toggleLanguage();
        this.announce(result.message, result.color, 1800);
        this.refresh();
      }
    });
    this.customizationText.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.visible || this.activeTab !== 'cosmetics') return;
      const hovered = this.getCustomizationHoveredRow(pointer);
      if (!hovered) {
        this.clearCustomizationHover();
        return;
      }
      this.highlightCustomizationRow(hovered.row);
    });
    this.customizationText.on('pointerout', () => {
      this.clearCustomizationHover();
    });
    this.spellsText.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.visible || this.activeTab !== 'spells') return;
      const row = this.getTextRowIndex(pointer, this.spellsText.y, this.spellsText);
      const entry = this.spellRowMap.find(
        (candidate) => row >= candidate.startRow && row <= candidate.endRow,
      );
      if (!entry) return;
      if (!entry.canBind) {
        this.announce(i18n.getFeatureString('skillTreeQOptionUnavailable'), '#ff6b6b', 1800);
        return;
      }
      this.handlers.onBindSpellSlot?.(entry.abilityId);
    });
    this.questListText.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.visible || this.activeTab !== 'quests') return;
      const row = this.getTextRowIndex(pointer, this.questListText.y, this.questListText);
      const entry = this.questRowMap.find(
        (candidate) => row >= candidate.startRow && row <= candidate.endRow,
      );
      if (!entry) return;
      const setter = (
        this.scene as unknown as Record<string, (...args: unknown[]) => unknown | undefined>
      ).setActiveQuestMarkerQuestId;
      if (typeof setter !== 'function') return;
      const ok = setter.call(this.scene, entry.questId);
      this.announce(
        ok ? 'Tracking quest marker.' : 'Quest marker unavailable.',
        ok ? '#9ad1ff' : '#ff6b6b',
        1600,
      );
      this.refresh();
    });
    this.specialStatsText.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.visible || this.activeTab !== 'special') return;
      const row = this.getTextRowIndex(pointer, this.specialStatsText.y, this.specialStatsText, 0);
      const localX = pointer.worldX - this.container.x - this.specialStatsText.x;
      const entry = this.specialRowMap.find(
        (candidate) =>
          row >= candidate.startRow &&
          row <= candidate.endRow &&
          (candidate.minX === undefined || localX >= candidate.minX) &&
          (candidate.maxX === undefined || localX <= candidate.maxX),
      );
      if (!entry || !entry.enabled) return;
      if (entry.action === 'increase' && entry.statId) {
        this.handlers.onPreviewSpecialChange?.(entry.statId, 1);
      } else if (entry.action === 'decrease' && entry.statId) {
        this.handlers.onPreviewSpecialChange?.(entry.statId, -1);
      } else if (entry.action === 'apply') {
        this.handlers.onApplySpecialChanges?.();
      } else if (entry.action === 'reset') {
        this.handlers.onResetSpecialPreview?.();
      }
      this.refresh();
    });
    this.scene.input.on(
      'wheel',
      (_pointer: Phaser.Input.Pointer, _objects: unknown[], _dx: number, dy: number) => {
        if (this.visible && this.activeTab === 'skills') {
          if (this.isPointerInSkillViewport(_pointer)) {
            const bounds = insetRect(this.getSkillTreeBounds(), 16);
            const anchor = {
              x: _pointer.x - this.overlayX - bounds.x,
              y: _pointer.y - this.overlayY - bounds.y,
            };
            this.zoomSkillTree(this.skillViewport.zoom + (dy < 0 ? 0.12 : -0.12), anchor);
          }
          return;
        }
        if (
          this.visible &&
          this.activeTab === 'achievements' &&
          this.achievementTree?.handleWheel(_pointer, dy)
        ) {
          return;
        }
        if (this.visible && this.activeTab === 'map' && this.worldMap.handleWheel(_pointer, dy)) {
          return;
        }
        this.scrollActiveText(dy);
      },
    );
    this.scene.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      if (!this.visible) return;
      if (this.activeTab === 'skills') {
        if (this.isPointerInSkillViewport(pointer)) {
          this.skillViewport.beginDrag({ x: pointer.x, y: pointer.y });
        }
        return;
      }
      this.beginTouchScroll(pointer);
    });
    this.scene.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (!this.visible || !pointer.isDown) return;
      if (this.activeTab === 'skills') {
        if (this.skillViewport.moveDrag({ x: pointer.x, y: pointer.y })) {
          this.applySkillViewportTransform();
        }
        return;
      }
      this.updateTouchScroll(pointer);
    });
    this.scene.input.on('pointerup', () => {
      this.skillViewport.endDrag();
      this.touchScrollTracker.end();
    });
    this.scene.input.on('pointercancel', () => this.touchScrollTracker.end());

    const children: Phaser.GameObjects.GameObject[] = [
      this.background,
      this.shellGraphics,
      this.specialUiGraphics,
      this.detailPanel,
      this.specialMainContainer,
      this.specialDerivedContainer,
      this.controllerFocusGraphics,
      this.styleContainer,
      this.factionContainer,
      this.structuredContainer,
      this.skillViewportBackground,
      this.skillTreeWorld,
      this.graphContainer,
      this.cheatContainer,
      this.title,
      this.manaText,
      this.detailTitle,
      this.detailSubtitle,
      this.detailRankText,
      this.detailBody,
      this.hintText,
      this.inventoryItemsText,
      this.customizationText,
      this.questListText,
      this.specialStatsText,
      this.specialChanceText,
      this.cardsText,
      this.factionsText,
      this.spellsText,
      this.scrollHintText,
    ];
    if (this.stubText) {
      children.push(this.stubText);
    }

    this.container = this.scene.add
      .container(x, y, children)
      .setDepth(this.options.depth)
      .setVisible(false);

    const achievementManager = this.handlers.getAchievementManager?.();
    const achievementLayout = this.getPauseMenuLayout();
    this.achievementTree = achievementManager
      ? new AchievementTreeOverlay(this.scene, achievementManager, {
          parent: this.container,
          viewport: achievementLayout.main,
          detail: achievementLayout.detail,
          worldOffset: { x, y },
          onUserZoomExtreme: (extreme) => this.handlers.onAchievementZoomExtreme?.(extreme),
        })
      : null;
    this.worldMap = new WorldMapOverlay(this.scene, {
      parent: this.container,
      viewport: achievementLayout.main,
      detail: achievementLayout.detail,
      worldOffset: { x, y },
    });

    this.buildTabs();
    this.buildNodes();
    this.updateTabVisuals();
  }

  private drawShellFrame(): void {
    const g = this.shellGraphics;
    g.clear();
    const w = this.options.width;
    const h = this.options.height;
    const layout = this.getPauseMenuLayout();

    // Outer glow pulse — breathes between low and high
    const pulsePhase = Math.sin(this.scene.time.now / 600) * 0.5 + 0.5;
    const outerGlowAlpha = uiMotion.glowLow + pulsePhase * (uiMotion.glowHigh - uiMotion.glowLow);
    g.lineStyle(4, uiColors.panelBorder, outerGlowAlpha * 0.35).strokeRoundedRect(
      -2,
      -2,
      w + 4,
      h + 4,
      12,
    );

    // Main border
    g.fillStyle(uiColors.panelBgPrimary, 0.96).fillRoundedRect(0, 0, w, h, 10);
    g.lineStyle(3, uiColors.panelBorder, 0.9).strokeRoundedRect(1.5, 1.5, w - 3, h - 3, 10);

    // Inner glow — double layer for depth
    g.lineStyle(2, uiColors.panelGlow, uiMotion.glowMedium * 0.7).strokeRoundedRect(
      6,
      6,
      w - 12,
      h - 12,
      8,
    );
    g.lineStyle(1, uiColors.panelGlow, uiMotion.glowLow).strokeRoundedRect(
      10,
      10,
      w - 20,
      h - 20,
      5,
    );

    // Vignette — soft darkening at the four corners with inner glow
    this.vignettePhase += 0.008;
    const vignetteAlpha = 0.06 + Math.sin(this.vignettePhase) * 0.02;
    const vignetteSpread = 40;
    // Top-left corner
    g.fillStyle(0x000000, vignetteAlpha).fillRect(0, 0, vignetteSpread, vignetteSpread);
    g.fillStyle(0x000000, vignetteAlpha * 0.5).fillRect(0, 0, vignetteSpread * 2, 4);
    g.fillStyle(0x000000, vignetteAlpha * 0.5).fillRect(0, 0, 4, vignetteSpread * 2);
    // Top-right corner
    g.fillStyle(0x000000, vignetteAlpha).fillRect(
      w - vignetteSpread,
      0,
      vignetteSpread,
      vignetteSpread,
    );
    g.fillStyle(0x000000, vignetteAlpha * 0.5).fillRect(
      w - vignetteSpread * 2,
      0,
      vignetteSpread * 2,
      4,
    );
    g.fillStyle(0x000000, vignetteAlpha * 0.5).fillRect(w - 4, 0, 4, vignetteSpread * 2);
    // Bottom-left corner
    g.fillStyle(0x000000, vignetteAlpha).fillRect(
      0,
      h - vignetteSpread,
      vignetteSpread,
      vignetteSpread,
    );
    g.fillStyle(0x000000, vignetteAlpha * 0.5).fillRect(
      0,
      h - vignetteSpread * 2,
      vignetteSpread * 2,
      4,
    );
    g.fillStyle(0x000000, vignetteAlpha * 0.5).fillRect(
      0,
      h - vignetteSpread * 2,
      4,
      vignetteSpread * 2,
    );
    // Bottom-right corner
    g.fillStyle(0x000000, vignetteAlpha).fillRect(
      w - vignetteSpread,
      h - vignetteSpread,
      vignetteSpread,
      vignetteSpread,
    );
    g.fillStyle(0x000000, vignetteAlpha * 0.5).fillRect(
      w - vignetteSpread * 2,
      h - vignetteSpread * 2,
      vignetteSpread * 2,
      4,
    );
    g.fillStyle(0x000000, vignetteAlpha * 0.5).fillRect(
      w - 4,
      h - vignetteSpread * 2,
      4,
      vignetteSpread * 2,
    );

    // Top accent shimmer — a sweeping highlight on the top divider
    this.shimmerAngle += 0.015;
    const shimmerX = (Math.sin(this.shimmerAngle) * 0.5 + 0.5) * w;
    g.fillStyle(uiColors.panelGlow, 0.12).fillRect(shimmerX - 30, 42, 60, 1);
    g.fillStyle(uiColors.panelGlow, 0.06).fillRect(shimmerX - 50, 42, 100, 1);

    // Bottom shimmer — second sweep on the footer divider for symmetry
    const bottomShimmerX = (Math.sin(this.shimmerAngle * 0.7 + 2) * 0.5 + 0.5) * w;
    g.fillStyle(uiColors.panelGlow, 0.06).fillRect(bottomShimmerX - 20, layout.footer.y - 2, 40, 1);
    g.fillStyle(uiColors.panelGlow, 0.03).fillRect(bottomShimmerX - 35, layout.footer.y - 2, 70, 1);

    // Divider lines
    g.fillStyle(0x03070c, 0.38).fillRect(12, 42, w - 24, 1);
    g.fillStyle(uiColors.panelBorderMuted, 0.58).fillRect(18, 58, w - 36, 1);
    g.fillStyle(uiColors.panelBorderMuted, 0.5).fillRect(18, 90, w - 36, 1);

    // Subtle row grid
    for (let lineY = layout.content.y + 10; lineY < layout.footer.y - 8; lineY += 18) {
      g.fillStyle(uiColors.panelGlow, 0.03).fillRect(20, lineY, w - 40, 1);
    }

    // Breathing scanline overlay — very faint horizontal sweep
    this.scanlinePhase += 0.02;
    const scanlineY = ((this.scanlinePhase % (Math.PI * 2)) / (Math.PI * 2)) * h;
    const scanlineAlpha = 0.025 * (1 - Math.abs(scanlineY / h - 0.5) * 2);
    g.fillStyle(uiColors.panelGlow, scanlineAlpha).fillRect(20, scanlineY, w - 40, 1);

    // Content area breathing accent borders — left, right, bottom edges pulse
    const contentAccent = TAB_ACCENTS[this.activePrimaryTab];
    const contentBreath = Math.sin(this.scene.time.now / 800) * 0.5 + 0.5;
    const contentAlpha = 0.12 + contentBreath * 0.18;
    // Top accent line (breathing)
    g.fillStyle(contentAccent, contentAlpha).fillRect(
      layout.content.x,
      layout.content.y - 2,
      layout.content.width,
      2,
    );
    g.fillStyle(contentAccent, contentAlpha * 0.4).fillRect(
      layout.content.x,
      layout.content.y - 5,
      layout.content.width,
      3,
    );
    // Left accent border
    g.fillStyle(contentAccent, contentAlpha * 0.5).fillRect(
      layout.content.x - 1,
      layout.content.y,
      1,
      layout.content.height,
    );
    // Right accent border
    g.fillStyle(contentAccent, contentAlpha * 0.5).fillRect(
      layout.content.x + layout.content.width,
      layout.content.y,
      1,
      layout.content.height,
    );
    // Bottom accent border
    g.fillStyle(contentAccent, contentAlpha * 0.4).fillRect(
      layout.content.x,
      layout.content.y + layout.content.height,
      layout.content.width,
      1,
    );

    // Tab switch flash — brief overlay when switching tabs
    if (this.tabSwitchFlash > 0) {
      this.tabSwitchFlash -= 0.04;
      g.fillStyle(this.tabSwitchFlashColor, this.tabSwitchFlash * 0.12).fillRect(
        layout.topTabs.x,
        layout.topTabs.y,
        layout.topTabs.width,
        layout.topTabs.height + layout.subTabs.height - layout.topTabs.y,
      );
    }

    // Footer backplate
    g.fillStyle(uiColors.panelBgSecondary, 0.82).fillRoundedRect(
      layout.footer.x,
      layout.footer.y,
      layout.footer.width,
      layout.footer.height,
      6,
    );
    g.lineStyle(1, uiColors.panelBorderMuted, 0.82).strokeRoundedRect(
      layout.footer.x + 0.5,
      layout.footer.y + 0.5,
      layout.footer.width - 1,
      layout.footer.height - 1,
      6,
    );

    this.drawTabPlates(g, layout);
    this.drawFooterHintBackplates(g, layout, this.currentFooterHints);

    // Pixel corners + corner glints
    this.drawPixelCorner(g, 8, 8, 1);
    this.drawPixelCorner(g, w - 8, 8, -1);
    this.drawPixelCorner(g, 8, h - 8, 1, -1);
    this.drawPixelCorner(g, w - 8, h - 8, -1, -1);

    // Corner glint sprites for that extra sparkle
    const glintAlpha = 0.5 + pulsePhase * 0.35;
    this.addCornerGlint(g, 10, 10, 1, 1, glintAlpha);
    this.addCornerGlint(g, w - 10, 10, -1, 1, glintAlpha);
    this.addCornerGlint(g, 10, h - 10, 1, -1, glintAlpha);
    this.addCornerGlint(g, w - 10, h - 10, -1, -1, glintAlpha);
  }

  private addCornerGlint(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    dirX: 1 | -1,
    dirY: 1 | -1,
    alpha: number,
  ): void {
    const glintX = dirX > 0 ? x - 14 : x - 4;
    const glintY = dirY > 0 ? y - 14 : y - 4;
    g.fillStyle(uiColors.panelGlow, alpha * 0.6).fillRect(glintX, glintY, 18, 2);
    g.fillStyle(uiColors.panelGlow, alpha * 0.6).fillRect(glintX, glintY, 2, 18);
    g.fillStyle(0xfff3a8, alpha * 0.5).fillRect(glintX + (dirX > 0 ? 14 : 2), glintY, 3, 2);
    g.fillStyle(0xfff3a8, alpha * 0.5).fillRect(glintX, glintY + (dirY > 0 ? 14 : 2), 2, 3);
  }

  private drawPixelCorner(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    dirX: 1 | -1,
    dirY: 1 | -1 = 1,
  ): void {
    const hX = dirX > 0 ? x : x - 18;
    const hY = dirY > 0 ? y : y - 2;
    const vX = dirX > 0 ? x : x - 2;
    const vY = dirY > 0 ? y : y - 18;
    const innerX = dirX > 0 ? x + 5 : x - 13;
    const innerY = dirY > 0 ? y + 5 : y - 7;
    const innerVX = dirX > 0 ? x + 5 : x - 7;
    const innerVY = dirY > 0 ? y + 5 : y - 13;
    g.fillStyle(uiColors.panelGlow, 0.76);
    g.fillRect(hX, hY, 18, 2);
    g.fillRect(vX, vY, 2, 18);
    g.fillStyle(uiColors.panelBorder, 0.9);
    g.fillRect(innerX, innerY, 8, 2);
    g.fillRect(innerVX, innerVY, 2, 8);
    g.fillStyle(0xfff3a8, 0.78).fillRect(innerX + dirX * 9, innerY, 3, 2);
  }

  private getPauseMenuLayout(): PauseMenuLayout {
    return computePauseMenuLayoutForTest(this.options.width, this.options.height);
  }

  private setManaStatusText(text: string): void {
    const layout = this.getPauseMenuLayout().status;
    const maxWidth = layout.width - 20;
    this.manaText.setText(text);
    this.manaText.setScale(1, 1);

    for (
      let fontSize = STATUS_TEXT_MAX_FONT_SIZE;
      fontSize >= STATUS_TEXT_MIN_FONT_SIZE;
      fontSize--
    ) {
      this.manaText.setFontSize(`${fontSize}px`);
      if (this.manaText.width <= maxWidth) {
        return;
      }
    }

    this.manaText.setScale(Math.min(1, maxWidth / Math.max(1, this.manaText.width)), 1);
  }

  private drawTabPlates(g: Phaser.GameObjects.Graphics, layout: PauseMenuLayout): void {
    const primaryGap = 14;
    const primaryWidth = Math.min(106, Math.floor((layout.topTabs.width - primaryGap * 3) / 4));
    let x = layout.topTabs.x;
    for (const primary of PRIMARY_TAB_DEFINITIONS) {
      const active = primary.id === this.activePrimaryTab;
      const accent = TAB_ACCENTS[primary.id];
      g.fillStyle(active ? accent : uiColors.panelBgInset, active ? 0.28 : 0.66).fillRoundedRect(
        x,
        layout.topTabs.y,
        primaryWidth,
        34,
        6,
      );
      g.lineStyle(
        2,
        active ? accent : uiColors.panelBorderMuted,
        active ? 0.9 : 0.64,
      ).strokeRoundedRect(x + 1, layout.topTabs.y + 1, primaryWidth - 2, 32, 6);
      g.fillStyle(active ? accent : uiColors.panelBorderMuted, active ? 0.9 : 0.42).fillRect(
        x + 9,
        layout.topTabs.y + 5,
        2,
        24,
      );
      // Active primary tab — sweeping accent highlight across the top
      if (active) {
        const sweepX = (Math.sin(this.scene.time.now / 500) * 0.5 + 0.5) * primaryWidth;
        g.fillStyle(accent, 0.35).fillRect(x + sweepX - 12, layout.topTabs.y + 1, 24, 2);
        g.fillStyle(accent, 0.15).fillRect(x + sweepX - 20, layout.topTabs.y + 1, 40, 2);
      }
      x += primaryWidth + primaryGap;
    }

    const visibleTabs = TAB_DEFINITIONS.filter(
      (tab) => tab.group === this.activePrimaryTab && this.isTabAvailable(tab.id),
    );
    const gap = 14;
    const tabWidth = Math.min(
      112,
      Math.floor(
        (layout.subTabs.width - gap * (visibleTabs.length - 1)) / Math.max(1, visibleTabs.length),
      ),
    );
    x = layout.subTabs.x;
    for (const tab of visibleTabs) {
      const active = tab.id === this.activeTab;
      const accent = TAB_ACCENTS[tab.group];
      g.fillStyle(active ? accent : uiColors.panelBgInset, active ? 0.24 : 0.58).fillRoundedRect(
        x,
        layout.subTabs.y,
        tabWidth,
        28,
        5,
      );
      g.lineStyle(
        1,
        active ? accent : uiColors.panelBorderMuted,
        active ? 0.9 : 0.58,
      ).strokeRoundedRect(x + 0.5, layout.subTabs.y + 0.5, tabWidth - 1, 27, 5);
      if (active) {
        // Pulsing bottom indicator bar
        const pulse = Math.sin(this.scene.time.now / 350) * 0.5 + 0.5;
        g.fillStyle(accent, 0.92 + pulse * 0.08).fillRect(
          x + 8,
          layout.subTabs.y + 24,
          tabWidth - 16,
          2,
        );
        g.fillStyle(accent, 0.3 + pulse * 0.2).fillRect(
          x + 12,
          layout.subTabs.y + 27,
          tabWidth - 24,
          1,
        );
      }
      x += tabWidth + gap;
    }

    g.fillStyle(uiColors.panelBgInset, 0.7).fillRoundedRect(
      layout.status.x,
      layout.status.y,
      layout.status.width,
      34,
      6,
    );
    g.lineStyle(1, uiColors.panelBorderMuted, 0.68).strokeRoundedRect(
      layout.status.x + 0.5,
      layout.status.y + 0.5,
      layout.status.width - 1,
      33,
      6,
    );
  }

  private drawFooterHintBackplates(
    g: Phaser.GameObjects.Graphics,
    layout: PauseMenuLayout,
    hints: readonly FooterHint[],
  ): void {
    let x = layout.footer.x + 12;
    const y = layout.footer.y + 10;
    const hintPulse = Math.sin(this.scene.time.now / 450) * 0.5 + 0.5;
    const footerAccent = TAB_ACCENTS[this.activePrimaryTab];
    for (let i = 0; i < hints.slice(0, 5).length; i++) {
      const hint = hints[i];
      const key = hint.key ?? hint.icon ?? '';
      const label = hint.label;
      const width = Phaser.Math.Clamp(36 + key.length * 7 + label.length * 6, 92, 172);
      g.fillStyle(uiColors.panelBgInset, 0.72)
        .fillRoundedRect(x, y, width, 22, 5)
        .lineStyle(1, uiColors.panelBorderMuted, 0.72)
        .strokeRoundedRect(x + 0.5, y + 0.5, width - 1, 21, 5);
      // Pulsing key backplate with accent glow
      const keyPulse = 0.72 + hintPulse * 0.16;
      const keyGlow = hintPulse * 0.12;
      g.fillStyle(footerAccent, keyGlow).fillRoundedRect(
        x + 4,
        y + 4,
        Math.max(24, key.length * 7 + 12),
        14,
        4,
      );
      g.fillStyle(footerAccent, keyPulse).fillRoundedRect(
        x + 5,
        y + 5,
        Math.max(24, key.length * 7 + 10),
        12,
        3,
      );
      x += width + 8;
      if (x > layout.footer.x + layout.footer.width - 90) {
        break;
      }
    }
  }

  private drawSpecialUi(view: SpecialStatsView): void {
    void view;
    const g = this.specialUiGraphics;
    g.clear();
    const mainX = MAIN_PANEL_X - 12;
    const mainY = MAIN_PANEL_Y - 12;
    const mainW =
      this.options.width -
      DETAIL_PANEL_WIDTH -
      DETAIL_PANEL_MARGIN -
      TREE_PADDING.horizontal * 2 +
      24;
    const mainH = this.getScrollableViewportHeight() + 18;
    const detailX = this.detailPanel.x;
    const detailY = this.detailPanel.y;
    const detailW = this.detailPanel.width;
    const detailH = this.detailPanel.height;

    this.drawPanel(g, mainX, mainY, mainW, mainH, uiColors.accentGrowth, 0.88);
    this.drawPanel(g, detailX, detailY, detailW, detailH, uiColors.accentExploration, 0.88);

    this.drawScrollRail(
      g,
      detailX + detailW - 9,
      detailY + 12,
      detailH - 24,
      this.getSpecialChanceViewportHeight(),
      this.specialDerivedContentHeight,
      this.specialChanceScrollOffset,
    );
  }

  private drawPanel(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    w: number,
    h: number,
    accent: number,
    alpha: number,
  ): void {
    g.fillStyle(uiColors.panelBgSecondary, alpha).fillRoundedRect(x, y, w, h, 8);
    g.lineStyle(1, uiColors.panelBorderMuted, 0.92).strokeRoundedRect(
      x + 0.5,
      y + 0.5,
      w - 1,
      h - 1,
      8,
    );
    g.lineStyle(1, accent, 0.54).strokeRoundedRect(x + 4.5, y + 4.5, w - 9, h - 9, 5);
    // Accent header bar with subtle pulse
    const headerPulse = Math.sin(this.scene.time.now / 600) * 0.5 + 0.5;
    g.fillStyle(accent, 0.78 + headerPulse * 0.1).fillRect(x + 12, y + 9, 48, 2);
    g.fillStyle(accent, 0.25 + headerPulse * 0.1).fillRect(x + 12, y + 12, 48, 1);
  }

  private drawScrollRail(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    h: number,
    viewportH: number,
    contentH: number,
    offset: number,
  ): void {
    if (contentH <= viewportH) {
      return;
    }
    g.fillStyle(uiColors.panelBgInset, 0.84).fillRoundedRect(x, y, 4, h, 2);
    const thumbH = Math.max(24, (viewportH / Math.max(viewportH, contentH)) * h);
    const maxOffset = Math.max(1, contentH - viewportH);
    const thumbY = y + (offset / maxOffset) * (h - thumbH);
    // Thumb glow — breathes subtly
    const thumbPulse = Math.sin(this.scene.time.now / 500) * 0.5 + 0.5;
    g.fillStyle(uiColors.panelGlow, 0.15 + thumbPulse * 0.1).fillRoundedRect(
      x - 1,
      thumbY - 1,
      6,
      thumbH + 2,
      3,
    );
    g.fillStyle(uiColors.panelGlow, 0.9).fillRoundedRect(x, thumbY, 4, thumbH, 2);
  }

  private clearSpecialMainContent(): void {
    for (const child of [...this.specialMainContainer.list]) {
      if (child !== this.specialMainGraphics) {
        child.destroy();
      }
    }
    this.specialMainGraphics.clear();
    this.specialMainObjects.length = 0;
  }

  private clearSpecialDerivedContent(): void {
    for (const child of [...this.specialDerivedContainer.list]) {
      if (child !== this.specialDerivedGraphics) {
        child.destroy();
      }
    }
    this.specialDerivedGraphics.clear();
    this.specialDerivedContentHeight = 0;
  }

  private buildSpecialMainContent(view: SpecialStatsView): void {
    this.clearSpecialMainContent();
    this.controllerActions = [];
    const g = this.specialMainGraphics;
    const mainX = MAIN_PANEL_X - 12;
    const mainY = MAIN_PANEL_Y - 12;
    const mainW =
      this.options.width -
      DETAIL_PANEL_WIDTH -
      DETAIL_PANEL_MARGIN -
      TREE_PADDING.horizontal * 2 +
      24;
    const content = insetRect({ x: mainX, y: mainY, width: mainW, height: 330 }, 14);
    const headline = this.buildSpecialHeadlineRows(view);

    addUiText(this.scene, this.specialMainContainer, content.x, content.y, 'SPECIAL', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    const levelLabelX = content.x + 66;
    addUiText(
      this.scene,
      this.specialMainContainer,
      levelLabelX,
      content.y + 2,
      `LV ${view.progression.level}`,
      {
        color: uiColors.valuePrimary,
        fontSize: '11px',
        fontStyle: 'bold',
      },
    );
    const progressRect: UiRect = {
      x: content.x + 108,
      y: content.y + 1,
      width: Math.max(96, content.width - 108),
      height: 16,
    };
    g.fillStyle(uiColors.panelBgInset, 0.92).fillRoundedRect(
      progressRect.x,
      progressRect.y,
      progressRect.width,
      progressRect.height,
      4,
    );
    const progressFillWidth = Math.max(
      0,
      Math.floor((progressRect.width - 2) * view.progression.progress),
    );
    if (progressFillWidth > 0) {
      g.fillStyle(uiColors.success, 0.82).fillRoundedRect(
        progressRect.x + 1,
        progressRect.y + 1,
        progressFillWidth,
        progressRect.height - 2,
        3,
      );
    }
    g.lineStyle(1, uiColors.success, 0.72).strokeRoundedRect(
      progressRect.x + 0.5,
      progressRect.y + 0.5,
      progressRect.width - 1,
      progressRect.height - 1,
      4,
    );
    addUiText(
      this.scene,
      this.specialMainContainer,
      progressRect.x + progressRect.width / 2,
      progressRect.y + 3,
      `${Math.floor(view.progression.lifetimeScore)} / ${view.progression.nextLevelScore}`,
      {
        align: 'center',
        color: uiColors.textPrimary,
        fontSize: '9px',
        fontStyle: 'bold',
      },
    ).setOrigin(0.5, 0);

    const summaryRect: UiRect = {
      x: content.x,
      y: content.y + 28,
      width: content.width,
      height: 50,
    };
    g.fillStyle(uiColors.accentGrowth, 0.14).fillRoundedRect(
      summaryRect.x,
      summaryRect.y,
      summaryRect.width,
      summaryRect.height,
      6,
    );
    g.lineStyle(1, uiColors.accentGrowth, 0.58).strokeRoundedRect(
      summaryRect.x + 0.5,
      summaryRect.y + 0.5,
      summaryRect.width - 1,
      summaryRect.height - 1,
      6,
    );
    const chipColumns = summaryRect.width >= 460 ? 4 : 2;
    const chipW = Math.floor((summaryRect.width - 8 * (chipColumns + 1)) / chipColumns);
    headline.slice(0, 4).forEach((row, index) => {
      const col = index % chipColumns;
      const rowIndex = Math.floor(index / chipColumns);
      const x = summaryRect.x + 8 + col * (chipW + 8);
      const y = summaryRect.y + 8 + rowIndex * 22;
      drawUiCard(g, {
        rect: { x, y: y - 2, width: chipW, height: 20 },
        fill: uiColors.panelBgInset,
        stroke: uiColors.accentGrowth,
        alpha: 0.58,
        strokeAlpha: 0.58,
        radius: 5,
      });
      g.fillStyle(uiColors.accentGrowth, 0.8).fillRoundedRect(x + 5, y + 3, 12, 12, 3);
      addUiText(this.scene, this.specialMainContainer, x + 21, y + 3, row.label, {
        color: uiColors.textMuted,
        fontSize: '10px',
      });
      addUiText(this.scene, this.specialMainContainer, x + chipW - 7, y + 2, row.value, {
        align: 'right',
        color: uiColors.valuePrimary,
        fontSize: '11px',
        fontStyle: 'bold',
      });
    });

    addUiText(
      this.scene,
      this.specialMainContainer,
      content.x,
      summaryRect.y + summaryRect.height + 12,
      `UNSPENT POINTS: ${view.unspentPoints}`,
      { color: uiColors.valuePrimary, fontSize: '12px', fontStyle: 'bold' },
    );

    const rowTop = summaryRect.y + summaryRect.height + 32;
    const rowH = 26;
    const rowGap = 4;
    for (let i = 0; i < view.stats.length; i += 1) {
      const stat = view.stats[i];
      const y = rowTop + i * (rowH + rowGap);
      const rect: UiRect = { x: content.x, y, width: content.width, height: rowH };
      const changed = stat.value !== stat.committedValue;
      g.fillStyle(
        changed ? uiColors.accentCore : uiColors.panelBgInset,
        changed ? 0.16 : 0.58,
      ).fillRoundedRect(rect.x, rect.y, rect.width, rect.height, 4);
      g.lineStyle(
        1,
        changed ? uiColors.accentCore : uiColors.panelBorderMuted,
        changed ? 0.55 : 0.52,
      ).strokeRoundedRect(rect.x + 0.5, rect.y + 0.5, rect.width - 1, rect.height - 1, 4);

      const statValue =
        stat.value === stat.committedValue
          ? `${stat.value}`
          : `${stat.committedValue} -> ${stat.value}`;
      const iconAccent = this.getSpecialStatAccent(stat.id);
      g.fillStyle(iconAccent, 0.82).fillRoundedRect(rect.x + 7, rect.y + 4, 20, 18, 4);
      this.drawSpecialStatGlyph(g, stat.id, rect.x + 17, rect.y + 13, 0x101824);
      addUiText(this.scene, this.specialMainContainer, rect.x + 34, rect.y + 6, stat.label, {
        color: uiColors.textPrimary,
        fontSize: '12px',
        fontStyle: 'bold',
      });
      addUiText(
        this.scene,
        this.specialMainContainer,
        rect.x + rect.width - 124,
        rect.y + 5,
        statValue,
        { align: 'right', color: uiColors.valuePrimary, fontSize: '13px', fontStyle: 'bold' },
      );

      const decreaseRect = {
        x: rect.x + rect.width - 78,
        y: rect.y + 4,
        width: 30,
        height: 18,
      };
      const decrease = () => {
        this.handlers.onPreviewSpecialChange?.(stat.id, -1);
        this.refresh();
      };
      addUiButton(this.scene, this.specialMainContainer, g, {
        id: `${stat.id}:decrease`,
        rect: decreaseRect,
        label: '-',
        enabled: stat.canDecrease,
        fill: uiColors.danger,
        stroke: uiColors.danger,
        disabledFill: uiColors.disabled,
        disabledStroke: uiColors.locked,
        onClick: decrease,
      });
      if (stat.canDecrease) this.addControllerAction(decreaseRect, decrease);

      const increaseRect = {
        x: rect.x + rect.width - 38,
        y: rect.y + 4,
        width: 30,
        height: 18,
      };
      const increase = () => {
        this.handlers.onPreviewSpecialChange?.(stat.id, 1);
        this.refresh();
      };
      addUiButton(this.scene, this.specialMainContainer, g, {
        id: `${stat.id}:increase`,
        rect: increaseRect,
        label: '+',
        enabled: stat.canIncrease,
        fill: uiColors.success,
        stroke: uiColors.success,
        disabledFill: uiColors.disabled,
        disabledStroke: uiColors.locked,
        onClick: increase,
      });
      if (stat.canIncrease) this.addControllerAction(increaseRect, increase);
    }

    const actionY = rowTop + view.stats.length * (rowH + rowGap) + 12;
    const applyRect = { x: content.x, y: actionY, width: 126, height: 26 };
    const apply = () => {
      this.handlers.onApplySpecialChanges?.();
      this.refresh();
    };
    addUiButton(this.scene, this.specialMainContainer, g, {
      id: 'special:apply',
      rect: applyRect,
      label: '> Apply Points',
      enabled: view.hasPreviewChanges,
      fill: uiColors.success,
      stroke: uiColors.success,
      disabledFill: uiColors.disabled,
      disabledStroke: uiColors.locked,
      onClick: apply,
    });
    if (view.hasPreviewChanges) this.addControllerAction(applyRect, apply);

    const resetRect = { x: content.x + 138, y: actionY, width: 132, height: 26 };
    const reset = () => {
      this.handlers.onResetSpecialPreview?.();
      this.refresh();
    };
    addUiButton(this.scene, this.specialMainContainer, g, {
      id: 'special:reset',
      rect: resetRect,
      label: 'x Reset Preview',
      enabled: view.hasPreviewChanges,
      fill: uiColors.warning,
      stroke: uiColors.warning,
      disabledFill: uiColors.disabled,
      disabledStroke: uiColors.locked,
      onClick: reset,
    });
    if (view.hasPreviewChanges) this.addControllerAction(resetRect, reset);
    this.drawControllerFocus();
  }

  private getSpecialStatAccent(statId: string): number {
    const accents: Record<string, number> = {
      strength: uiColors.accentCommand,
      perception: uiColors.accentExploration,
      endurance: uiColors.accentSurvival,
      charisma: uiColors.accentSocial,
      intelligence: uiColors.accentArcana,
      agility: uiColors.accentFlow,
      luck: uiColors.accentCore,
    };
    return accents[statId] ?? uiColors.accentGrowth;
  }

  private drawSpecialStatGlyph(
    g: Phaser.GameObjects.Graphics,
    statId: string,
    cx: number,
    cy: number,
    color: number,
  ): void {
    g.lineStyle(2, color, 1);
    g.fillStyle(color, 1);
    switch (statId) {
      case 'strength':
        g.fillRoundedRect(cx - 8, cy - 5, 4, 8, 2);
        g.fillRoundedRect(cx - 4, cy - 7, 4, 10, 2);
        g.fillRoundedRect(cx, cy - 7, 4, 10, 2);
        g.fillRoundedRect(cx + 4, cy - 5, 4, 8, 2);
        g.fillRoundedRect(cx - 7, cy + 1, 14, 8, 3);
        g.fillRect(cx - 1, cy + 7, 5, 5);
        break;
      case 'perception':
        g.strokeEllipse(cx, cy, 16, 9);
        g.fillCircle(cx, cy, 3);
        break;
      case 'endurance':
        g.beginPath();
        g.moveTo(cx, cy - 8);
        g.lineTo(cx + 8, cy - 4);
        g.lineTo(cx + 6, cy + 6);
        g.lineTo(cx, cy + 9);
        g.lineTo(cx - 6, cy + 6);
        g.lineTo(cx - 8, cy - 4);
        g.closePath();
        g.strokePath();
        break;
      case 'charisma':
        g.strokeRoundedRect(cx - 8, cy - 6, 16, 11, 2);
        g.fillTriangle(cx - 2, cy + 5, cx + 3, cy + 5, cx - 2, cy + 9);
        break;
      case 'intelligence':
        g.fillRoundedRect(cx - 9, cy - 7, 8, 14, 1);
        g.fillRoundedRect(cx + 1, cy - 7, 8, 14, 1);
        g.lineStyle(1, uiColors.panelBgPrimary, 0.9);
        g.lineBetween(cx, cy - 7, cx, cy + 7);
        g.lineBetween(cx - 7, cy - 3, cx - 3, cy - 3);
        g.lineBetween(cx + 3, cy - 2, cx + 7, cy - 2);
        g.lineStyle(2, color, 1);
        break;
      case 'agility':
        g.fillRoundedRect(cx - 7, cy + 2, 15, 6, 2);
        g.fillTriangle(cx + 4, cy - 3, cx + 10, cy + 3, cx + 4, cy + 3);
        g.lineStyle(1, uiColors.panelBgPrimary, 0.75);
        g.lineBetween(cx - 4, cy + 1, cx, cy + 4);
        g.lineBetween(cx - 1, cy, cx + 3, cy + 4);
        g.lineStyle(2, color, 1);
        g.strokeTriangle(cx - 10, cy - 4, cx - 3, cy - 8, cx - 5, cy - 1);
        g.strokeTriangle(cx - 5, cy - 3, cx + 2, cy - 8, cx, cy - 1);
        break;
      case 'luck':
        g.fillCircle(cx - 4, cy - 4, 4);
        g.fillCircle(cx + 4, cy - 4, 4);
        g.fillCircle(cx - 4, cy + 4, 4);
        g.fillCircle(cx + 4, cy + 4, 4);
        break;
      default:
        g.fillCircle(cx, cy, 6);
        break;
    }
  }

  private clearStyleContent(): void {
    for (const child of [...this.styleContainer.list]) {
      if (child !== this.styleGraphics) {
        child.destroy();
      }
    }
    this.styleGraphics.clear();
    this.customizationRowMap = [];
  }

  private buildCosmeticsContent(): void {
    this.clearStyleContent();
    const g = this.structuredGraphics;
    const state = this.scene.getSnakeCustomizationState();
    const rect: UiRect = {
      x: TREE_PADDING.horizontal - 12,
      y: TREE_PADDING.top - 12,
      width:
        this.options.width -
        DETAIL_PANEL_WIDTH -
        DETAIL_PANEL_MARGIN -
        TREE_PADDING.horizontal * 2 +
        24,
      height: this.getScrollableViewportHeight() + 18,
    };
    const content = insetRect(rect, 14);
    drawUiCard(g, {
      rect,
      fill: uiColors.panelBgSecondary,
      stroke: uiColors.accentGear,
      alpha: 0.88,
      strokeAlpha: 0.7,
      radius: 8,
    });

    // Title + badge row
    addUiText(this.scene, this.structuredContainer, content.x, content.y, 'COSMETICS', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    const badgeRect: UiRect = {
      x: content.x + content.width - 98,
      y: content.y - 2,
      width: 86,
      height: 20,
    };
    const totalOwned =
      state.unlockedThemes.length +
        state.unlockedHats.length +
        (state.cowbellUnlocked || state.cowbellEquipped ? 1 : 0) +
        state.ownedEmoticons?.length || 0;
    addUiBadge(
      this.scene,
      this.structuredContainer,
      g,
      badgeRect,
      `${totalOwned} ITEMS`,
      uiColors.accentGear,
      uiColors.accentGear,
    );

    let y = content.y + 30 - this.getStructuredScrollOffset();

    // Themes section
    y += this.renderCategoryHeader(content.x, y, 'themes');
    const ownedThemes = getAllThemeDefinitions().filter(
      (t) =>
        state.unlockedThemes.includes(t.id as VillageShopStyleId) || state.activeTheme === t.id,
    );
    y = this.renderThemeCards(g, content, ownedThemes, state, y);

    // Hats section
    y += this.renderCategoryHeader(content.x, y, 'hats');
    const ownedHats = getAllHatDefinitions().filter(
      (h) => state.unlockedHats.includes(h.id as VillageShopHatId) || state.activeHat === h.id,
    );
    if (ownedHats.length === 0) {
      addUiText(
        this.scene,
        this.structuredContainer,
        content.x,
        y + 8,
        i18n.getFeatureString('noHatsOwned'),
        {
          color: uiColors.textMuted,
          fontSize: '12px',
        },
      );
      y += 24;
    } else {
      y = this.renderHatCards(g, content, ownedHats, state, y);
    }

    // Cowbells section
    y += this.renderCategoryHeader(content.x, y, 'cowbells');
    const ownedCowbells = getAllCowbellDefinitions().filter(
      () => state.cowbellUnlocked || state.cowbellEquipped,
    );
    y = this.renderCowbellCards(g, content, ownedCowbells, state, y);

    // Utilities section
    y += this.renderCategoryHeader(content.x, y, 'utilities');
    const ownedUtilities = getAllUtilityDefinitions().map((u) => {
      const unlocked =
        u.id === 'quiet-steps'
          ? state.loudWalkingNoiseUnlocked
          : u.id === 'minimap'
            ? this.scene.isMinimapUnlocked()
            : false;
      const enabled =
        u.id === 'quiet-steps'
          ? state.loudWalkingNoiseEnabled
          : u.id === 'minimap'
            ? this.scene.isMinimapEnabled()
            : false;
      return { ...u, unlocked, enabled };
    });
    y = this.renderUtilityCards(g, content, ownedUtilities, y);

    // Languages section
    y += this.renderCategoryHeader(content.x, y, 'languages');
    const ownedLanguages = getAllLanguageDefinitions().filter(
      (l) => state.languageSelected || l.id === 'en',
    );
    y = this.renderLanguageCards(g, content, ownedLanguages, state, y);

    // Emoticons section
    y += this.renderCategoryHeader(content.x, y, 'emoticons');
    const ownedEmoticonsList = getAllEmoticonDefinitions().filter(
      (e) => state.ownedEmoticons?.includes(e.id) || false,
    );
    if (ownedEmoticonsList.length === 0) {
      addUiText(this.scene, this.structuredContainer, content.x, y + 8, 'No emoticons owned yet.', {
        color: uiColors.textMuted,
        fontSize: '12px',
      });
      y += 24;
    } else {
      y = this.renderEmoticonCards(g, content, ownedEmoticonsList, state, y);
    }

    // Summary counters as badges
    const counterY = y + 16;
    const badgeGap = 10;
    const badgeW = 78;
    const badgeH = 20;
    const badges = [
      { label: `${ownedThemes.length} themes`, color: uiColors.accentGear },
      { label: `${ownedHats.length} hats`, color: 0x5dd6a2 },
      { label: `${ownedCowbells.length} cowbells`, color: 0xffd700 },
      { label: `${ownedEmoticonsList.length} emoticons`, color: 0xff6b9d },
    ];
    let bx = content.x;
    badges.forEach((badge) => {
      addUiBadge(
        this.scene,
        this.structuredContainer,
        g,
        { x: bx, y: counterY, width: badgeW, height: badgeH },
        badge.label,
        badge.color,
        badge.color,
      );
      bx += badgeW + badgeGap;
    });

    this.setStructuredContentHeight(content, counterY + 40);

    this.detailTitle.setText('Cosmetics').setVisible(true);
    this.detailSubtitle.setText('Click items to equip or toggle.').setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    this.detailBody
      .setText('Scroll to browse all cosmetic categories.')
      .setVisible(true)
      .setColor(uiColors.textPrimary);
  }

  // ---------------------------------------------------------------------------
  // Cosmetics rendering helpers (scrollable structured view)
  // ---------------------------------------------------------------------------

  private renderCategoryHeader(x: number, y: number, categoryId: CosmeticCategoryId): number {
    const cat = COSMETIC_CATEGORIES.find((c) => c.id === categoryId);
    if (!cat) return 24;
    const accentHex = '#' + cat.accentColor.toString(16).padStart(6, '0');
    addUiText(this.scene, this.structuredContainer, x, y, cat.label.toUpperCase(), {
      color: accentHex,
      fontSize: '11px',
      fontStyle: 'bold',
    });
    // Accent bar under header
    this.structuredGraphics.fillStyle(cat.accentColor, 0.9).fillRect(x, y + 14, 40, 2);
    return 28;
  }

  private renderThemeCards(
    g: Phaser.GameObjects.Graphics,
    content: UiRect,
    themes: readonly {
      id: string;
      label: string;
      cost: number;
      palette: { baseColor: string; bellyColor: string; patternColor: string };
    }[],
    state: ReturnType<SnakeScene['getSnakeCustomizationState']>,
    startY: number,
  ): number {
    let y = startY + 28;
    themes.forEach((theme) => {
      const card: UiRect = { x: content.x, y, width: content.width, height: 38 };
      const active = state.activeTheme === theme.id;
      drawUiCard(g, {
        rect: card,
        fill: active ? uiColors.accentGear : uiColors.panelBgInset,
        stroke: active ? uiColors.accentCore : uiColors.panelBorderMuted,
        alpha: active ? 0.18 : 0.62,
        strokeAlpha: active ? 0.9 : 0.58,
        radius: 5,
      });
      // Two-tone color swatch
      const swatchX = card.x + 8;
      const swatchY = card.y + 9;
      const swatchW = 16;
      const swatchH = 20;
      g.fillStyle(parseInt(theme.palette.baseColor.slice(1), 16), 1).fillRoundedRect(
        swatchX,
        swatchY,
        swatchW,
        swatchH,
        3,
      );
      g.fillStyle(parseInt(theme.palette.patternColor.slice(1), 16), 1).fillRoundedRect(
        swatchX + swatchW + 2,
        swatchY + 4,
        12,
        swatchH - 8,
        2,
      );
      addUiText(this.scene, this.structuredContainer, card.x + 50, card.y + 11, theme.label, {
        color: uiColors.textPrimary,
        fontSize: '12px',
      });
      const btnX = card.x + card.width - 68;
      const btnRect: UiRect = { x: btnX, y: card.y + 5, width: 60, height: 28 };
      addUiButton(this.scene, this.structuredContainer, g, {
        id: `theme-${theme.id}`,
        rect: btnRect,
        label: active ? 'EQUIP' : 'OWNED',
        enabled: true,
        fill: active ? uiColors.accentCore : uiColors.accentGear,
        stroke: active ? uiColors.accentCore : uiColors.accentGear,
        disabledFill: uiColors.disabled,
        disabledStroke: uiColors.locked,
        textColor: active ? '#101824' : '#ffffff',
        onClick: () => {
          const result = this.scene.equipOwnedSnakeTheme(theme.id as VillageShopStyleId);
          this.announce(result.message, result.color, 1800);
          this.refresh();
        },
      });
      y += 44;
    });
    return y;
  }

  private renderHatCards(
    g: Phaser.GameObjects.Graphics,
    content: UiRect,
    hats: readonly { id: string; label: string; cost: number }[],
    state: ReturnType<SnakeScene['getSnakeCustomizationState']>,
    startY: number,
  ): number {
    let y = startY + 28;
    hats.forEach((hat) => {
      const card: UiRect = { x: content.x, y, width: content.width, height: 38 };
      const equipped = state.activeHat === hat.id;
      drawUiCard(g, {
        rect: card,
        fill: equipped ? uiColors.accentGear : uiColors.panelBgInset,
        stroke: equipped ? uiColors.accentCore : uiColors.panelBorderMuted,
        alpha: equipped ? 0.18 : 0.62,
        strokeAlpha: equipped ? 0.9 : 0.58,
        radius: 5,
      });
      // Hat icon: a small circle (crown) with a flat top
      const iconX = card.x + 8;
      const iconY = card.y + 9;
      g.fillStyle(equipped ? uiColors.accentCore : uiColors.accentGear, 0.95)
        .fillRoundedRect(iconX + 2, iconY, 14, 12, 4)
        .fillRect(iconX, iconY + 12, 18, 4)
        .fillRoundedRect(iconX, iconY + 12, 18, 4, 2);
      addUiText(this.scene, this.structuredContainer, card.x + 32, card.y + 11, hat.label, {
        color: uiColors.textPrimary,
        fontSize: '12px',
      });
      const btnX = card.x + card.width - 68;
      const btnRect: UiRect = { x: btnX, y: card.y + 5, width: 60, height: 28 };
      addUiButton(this.scene, this.structuredContainer, g, {
        id: `hat-${hat.id}`,
        rect: btnRect,
        label: equipped ? 'ON' : 'OWNED',
        enabled: true,
        fill: equipped ? uiColors.accentCore : uiColors.accentGear,
        stroke: equipped ? uiColors.accentCore : uiColors.accentGear,
        disabledFill: uiColors.disabled,
        disabledStroke: uiColors.locked,
        textColor: equipped ? '#101824' : '#ffffff',
        onClick: () => {
          const result = this.scene.toggleOwnedSnakeHat(hat.id as VillageShopHatId);
          this.announce(result.message, result.color, 1800);
          this.refresh();
        },
      });
      y += 44;
    });
    return y;
  }

  private renderCowbellCards(
    g: Phaser.GameObjects.Graphics,
    content: UiRect,
    cowbells: readonly { id: string; label: string; cost: number; description: string }[],
    state: ReturnType<SnakeScene['getSnakeCustomizationState']>,
    startY: number,
  ): number {
    let y = startY + 28;
    cowbells.forEach((cowbell) => {
      const card: UiRect = { x: content.x, y, width: content.width, height: 52 };
      const equipped = state.cowbellEquipped;
      drawUiCard(g, {
        rect: card,
        fill: equipped ? uiColors.accentGear : uiColors.panelBgInset,
        stroke: equipped ? uiColors.accentCore : uiColors.panelBorderMuted,
        alpha: equipped ? 0.18 : 0.62,
        strokeAlpha: equipped ? 0.9 : 0.58,
        radius: 5,
      });
      // Bell icon
      const iconX = card.x + 8;
      const iconY = card.y + 8;
      g.fillStyle(equipped ? uiColors.accentCore : 0xffd700, 0.95)
        .fillEllipse(iconX + 10, iconY + 10, 8, 10)
        .fillRect(iconX + 6, iconY + 20, 8, 4)
        .fillRoundedRect(iconX + 6, iconY + 20, 8, 4, 2);
      addUiText(this.scene, this.structuredContainer, card.x + 32, card.y + 8, cowbell.label, {
        color: uiColors.textPrimary,
        fontSize: '12px',
        fontStyle: 'bold',
      });
      addUiText(
        this.scene,
        this.structuredContainer,
        card.x + 32,
        card.y + 24,
        cowbell.description,
        {
          color: uiColors.textSecondary,
          fontSize: '10px',
          wordWrapWidth: content.width - 100,
        },
      );
      const btnX = card.x + card.width - 68;
      const btnRect: UiRect = { x: btnX, y: card.y + 14, width: 60, height: 28 };
      addUiButton(this.scene, this.structuredContainer, g, {
        id: 'cowbell',
        rect: btnRect,
        label: equipped ? 'ON' : state.cowbellUnlocked ? 'OWNED' : '45',
        enabled: true,
        fill: equipped ? uiColors.accentCore : uiColors.accentGear,
        stroke: equipped ? uiColors.accentCore : uiColors.accentGear,
        disabledFill: uiColors.disabled,
        disabledStroke: uiColors.locked,
        textColor: equipped ? '#101824' : '#ffffff',
        onClick: () => {
          const result = this.scene.toggleCowbell();
          this.announce(result.message, result.color, 1800);
          this.refresh();
        },
      });
      y += 56;
    });
    return y;
  }

  private renderUtilityCards(
    g: Phaser.GameObjects.Graphics,
    content: UiRect,
    utilities: Array<{
      id: string;
      label: string;
      cost: number;
      description: string;
      unlocked: boolean;
      enabled: boolean;
    }>,
    startY: number,
  ): number {
    let y = startY + 28;
    utilities.forEach((utility) => {
      const card: UiRect = { x: content.x, y, width: content.width, height: 52 };
      const status = !utility.unlocked ? `${utility.cost}` : utility.enabled ? 'ON' : 'OWNED';
      drawUiCard(g, {
        rect: card,
        fill: utility.enabled ? 0x5dd6a2 : uiColors.panelBgInset,
        stroke: utility.enabled ? 0x5dd6a2 : uiColors.panelBorderMuted,
        alpha: utility.enabled ? 0.12 : 0.62,
        strokeAlpha: utility.enabled ? 0.7 : 0.58,
        radius: 5,
      });
      // Gear icon
      const iconX = card.x + 8;
      const iconY = card.y + 8;
      const gearColor = utility.enabled ? 0x5dd6a2 : uiColors.accentUtility;
      g.fillStyle(gearColor, 0.9).fillCircle(iconX + 8, iconY + 8, 6);
      g.fillStyle(gearColor, 0.9)
        .fillRect(iconX + 6, iconY, 4, 4)
        .fillRect(iconX + 6, iconY + 16, 4, 4);
      g.fillStyle(gearColor, 0.9)
        .fillRect(iconX, iconY + 6, 4, 4)
        .fillRect(iconX + 16, iconY + 6, 4, 4);
      g.fillStyle(gearColor, 0.9)
        .fillRect(iconX + 2, iconY + 2, 4, 4)
        .fillRect(iconX + 16, iconY + 2, 4, 4);
      g.fillStyle(gearColor, 0.9)
        .fillRect(iconX + 2, iconY + 16, 4, 4)
        .fillRect(iconX + 16, iconY + 16, 4, 4);
      // Inner circle (hole)
      g.fillStyle(uiColors.panelBgInset, 1).fillCircle(iconX + 8, iconY + 8, 3);
      addUiText(this.scene, this.structuredContainer, card.x + 32, card.y + 8, utility.label, {
        color: uiColors.textPrimary,
        fontSize: '12px',
        fontStyle: 'bold',
      });
      addUiText(
        this.scene,
        this.structuredContainer,
        card.x + 32,
        card.y + 24,
        utility.description,
        {
          color: uiColors.textSecondary,
          fontSize: '10px',
          wordWrapWidth: content.width - 100,
        },
      );
      const btnX = card.x + card.width - 68;
      const btnRect: UiRect = { x: btnX, y: card.y + 32, width: 60, height: 28 };
      addUiButton(this.scene, this.structuredContainer, g, {
        id: `utility-${utility.id}`,
        rect: btnRect,
        label: status,
        enabled: true,
        fill: utility.enabled ? 0x5dd6a2 : uiColors.accentGear,
        stroke: utility.enabled ? 0x5dd6a2 : uiColors.accentGear,
        disabledFill: uiColors.disabled,
        disabledStroke: uiColors.locked,
        textColor: '#ffffff',
        onClick: () => {
          if (utility.id === 'quiet-steps') {
            const result = this.scene.toggleDisableWalkingNoise();
            this.announce(result.message, result.color, 1800);
          } else if (utility.id === 'minimap') {
            const result = this.scene.purchaseOrToggleMinimap();
            this.announce(result.message, result.color, 1800);
          }
          this.refresh();
        },
      });
      y += 56;
    });
    return y;
  }

  private renderLanguageCards(
    g: Phaser.GameObjects.Graphics,
    content: UiRect,
    languages: readonly {
      id: string;
      label: string;
      cost: number;
      code: string;
      nativeName: string;
    }[],
    state: ReturnType<SnakeScene['getSnakeCustomizationState']>,
    startY: number,
  ): number {
    let y = startY + 28;
    languages.forEach((lang) => {
      const card: UiRect = { x: content.x, y, width: content.width, height: 38 };
      const active = i18n.getCurrentLanguage() === lang.id;
      const unlocked = state.languageSelected || lang.id === 'en';
      drawUiCard(g, {
        rect: card,
        fill: active ? uiColors.accentGear : uiColors.panelBgInset,
        stroke: active ? uiColors.accentCore : uiColors.panelBorderMuted,
        alpha: active ? 0.18 : 0.62,
        strokeAlpha: active ? 0.9 : 0.58,
        radius: 5,
      });
      // Globe icon
      const iconX = card.x + 8;
      const iconY = card.y + 9;
      g.fillStyle(active ? uiColors.accentCore : uiColors.accentWorld, 0.85)
        .fillCircle(iconX + 8, iconY + 8, 8)
        .fillStyle(0xffffff, 0.3)
        .fillEllipse(iconX + 8, iconY + 8, 2, 16)
        .fillEllipse(iconX + 8, iconY + 8, 16, 2);
      addUiText(this.scene, this.structuredContainer, card.x + 32, card.y + 6, lang.nativeName, {
        color: uiColors.textPrimary,
        fontSize: '12px',
        fontStyle: 'bold',
      });
      addUiText(this.scene, this.structuredContainer, card.x + 32, card.y + 22, lang.label, {
        color: uiColors.textSecondary,
        fontSize: '10px',
      });
      const btnX = card.x + card.width - 68;
      const btnRect: UiRect = { x: btnX, y: card.y + 5, width: 60, height: 28 };
      addUiButton(this.scene, this.structuredContainer, g, {
        id: `language-${lang.id}`,
        rect: btnRect,
        label: active ? 'ACTIVE' : unlocked ? 'OWNED' : `${lang.cost}`,
        enabled: true,
        fill: active ? uiColors.accentCore : uiColors.accentGear,
        stroke: active ? uiColors.accentCore : uiColors.accentGear,
        disabledFill: uiColors.disabled,
        disabledStroke: uiColors.locked,
        textColor: active ? '#101824' : '#ffffff',
        onClick: () => {
          const result = this.scene.toggleLanguage(lang.id);
          this.announce(result.message, result.color, 1800);
          this.refresh();
        },
      });
      y += 44;
    });
    return y;
  }

  private renderEmoticonCards(
    g: Phaser.GameObjects.Graphics,
    content: UiRect,
    emoticons: readonly {
      id: string;
      label: string;
      cost: number;
      symbol: string;
      description: string;
    }[],
    state: ReturnType<SnakeScene['getSnakeCustomizationState']>,
    startY: number,
  ): number {
    let y = startY + 28;
    emoticons.forEach((emoticon) => {
      const card: UiRect = { x: content.x, y, width: content.width, height: 38 };
      const active = state.activeEmoticon === emoticon.id;
      drawUiCard(g, {
        rect: card,
        fill: active ? uiColors.accentGear : uiColors.panelBgInset,
        stroke: active ? uiColors.accentCore : uiColors.panelBorderMuted,
        alpha: active ? 0.18 : 0.62,
        strokeAlpha: active ? 0.9 : 0.58,
        radius: 5,
      });
      // Emoticon symbol in a circular badge
      const badgeX = card.x + 8;
      const badgeY = card.y + 5;
      const badgeR = 14;
      g.fillStyle(active ? uiColors.accentCore : 0xff6b9d, active ? 0.35 : 0.15)
        .fillCircle(badgeX + badgeR, badgeY + badgeR, badgeR)
        .fillStyle(uiColors.panelBgInset, 1)
        .fillCircle(badgeX + badgeR, badgeY + badgeR, badgeR - 2);
      addUiText(this.scene, this.structuredContainer, card.x + 6, card.y + 4, emoticon.symbol, {
        color: active ? '#' + uiColors.accentCore.toString(16).padStart(6, '0') : '#ff6b9d',
        fontSize: '18px',
      });
      addUiText(this.scene, this.structuredContainer, card.x + 36, card.y + 11, emoticon.label, {
        color: uiColors.textPrimary,
        fontSize: '12px',
      });
      const btnX = card.x + card.width - 68;
      const btnRect: UiRect = { x: btnX, y: card.y + 5, width: 60, height: 28 };
      addUiButton(this.scene, this.structuredContainer, g, {
        id: `emoticon-${emoticon.id}`,
        rect: btnRect,
        label: active ? 'ACTIVE' : 'OWNED',
        enabled: true,
        fill: active ? uiColors.accentCore : uiColors.accentGear,
        stroke: active ? uiColors.accentCore : uiColors.accentGear,
        disabledFill: uiColors.disabled,
        disabledStroke: uiColors.locked,
        textColor: active ? '#101824' : '#ffffff',
        onClick: () => {
          const result = this.scene.setActiveEmoticon(emoticon.id);
          this.announce(result.message, result.color, 1800);
          this.refresh();
        },
      });
      y += 44;
    });
    return y;
  }

  private clearFactionContent(): void {
    for (const child of [...this.factionContainer.list]) {
      if (child !== this.factionGraphics) {
        child.destroy();
      }
    }
    this.factionGraphics.clear();
  }

  private buildFactionContent(): void {
    this.clearFactionContent();
    const g = this.factionGraphics;
    const factions = this.scene.getFactionCards().filter((faction) => faction.discovered);
    const wards = this.scene.getWardContractsForMenu();
    const karma = this.scene.getKarmaView();
    const mainRect: UiRect = {
      x: TREE_PADDING.horizontal - 12,
      y: TREE_PADDING.top - 12,
      width:
        this.options.width -
        DETAIL_PANEL_WIDTH -
        DETAIL_PANEL_MARGIN -
        TREE_PADDING.horizontal * 2 +
        24,
      height: this.getScrollableViewportHeight() + 18,
    };
    drawUiCard(g, {
      rect: mainRect,
      fill: uiColors.panelBgSecondary,
      stroke: uiColors.accentWorld,
      alpha: 0.88,
      strokeAlpha: 0.7,
      radius: 8,
    });
    const content = insetRect(mainRect, 14);
    addUiText(this.scene, this.factionContainer, content.x, content.y, 'FACTION STANDING', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    this.detailTitle.setVisible(false);
    this.detailSubtitle.setVisible(false);
    this.detailRankText.setVisible(false);
    this.detailBody.setVisible(false);
    this.drawKarmaCard(g, karma);

    if (factions.length === 0) {
      addUiText(
        this.scene,
        this.factionContainer,
        content.x,
        content.y + 34,
        'No factions discovered yet.',
        {
          color: uiColors.textMuted,
          fontSize: '13px',
        },
      );
      return;
    }

    factions.slice(0, 2).forEach((faction, index) => {
      const rect: UiRect = {
        x: content.x,
        y: content.y + 30 + index * 142,
        width: content.width,
        height: 126,
      };
      const friendly = faction.alignment >= 0;
      const accent = friendly ? uiColors.success : uiColors.danger;
      drawUiCard(g, {
        rect,
        fill: uiColors.panelBgInset,
        stroke: accent,
        alpha: 0.62,
        strokeAlpha: 0.72,
      });
      g.fillStyle(accent, 0.22).fillRoundedRect(rect.x + 10, rect.y + 12, 34, 34, 6);
      g.lineStyle(1, accent, 0.75).strokeRoundedRect(rect.x + 10.5, rect.y + 12.5, 33, 33, 6);
      addUiText(this.scene, this.factionContainer, rect.x + 54, rect.y + 10, faction.name, {
        color: uiColors.textPrimary,
        fontSize: '13px',
        fontStyle: 'bold',
      });
      const sign = faction.alignment > 0 ? '+' : '';
      addUiBadge(
        this.scene,
        this.factionContainer,
        g,
        { x: rect.x + rect.width - 112, y: rect.y + 10, width: 96, height: 20 },
        `${faction.standing.toUpperCase()} ${sign}${faction.alignment}`,
        accent,
        accent,
      );
      addUiText(this.scene, this.factionContainer, rect.x + 54, rect.y + 32, faction.subtitle, {
        color: uiColors.textMuted,
        fontSize: '11px',
        wordWrapWidth: rect.width - 170,
      });
      this.drawStandingBar(g, rect.x + 14, rect.y + 58, rect.width - 28, faction.alignment, accent);
      const effects = faction.effects.slice(0, 3);
      effects.forEach((effect, effectIndex) => {
        addUiText(
          this.scene,
          this.factionContainer,
          rect.x + 18,
          rect.y + 82 + effectIndex * 14,
          `- ${effect}`,
          { color: uiColors.textSecondary, fontSize: '11px', wordWrapWidth: rect.width - 36 },
        );
      });
    });

    const wardEntries = Object.entries(wards).filter(([, count]) => Number(count) > 0);
    const wardY = content.y + 318;
    addUiText(this.scene, this.factionContainer, content.x, wardY, 'WARD CONTRACTS', {
      color: '#9ad1ff',
      fontSize: '12px',
      fontStyle: 'bold',
    });
    if (wardEntries.length === 0) {
      addUiBadge(
        this.scene,
        this.factionContainer,
        g,
        { x: content.x, y: wardY + 22, width: 86, height: 20 },
        'NONE',
        uiColors.panelBorderMuted,
        uiColors.panelBorderMuted,
        uiColors.textMuted,
      );
    } else {
      wardEntries.slice(0, 4).forEach(([source, count], index) => {
        addUiBadge(
          this.scene,
          this.factionContainer,
          g,
          { x: content.x + index * 98, y: wardY + 22, width: 88, height: 20 },
          `${source} x${count}`,
          uiColors.accentWorld,
          uiColors.accentWorld,
        );
      });
    }

    this.detailTitle.setVisible(false);
    this.detailSubtitle.setVisible(false);
    this.detailRankText.setVisible(false);
    this.detailBody.setVisible(false);
  }

  private drawKarmaCard(
    g: Phaser.GameObjects.Graphics,
    karma: { value: number; disposition: 'bad' | 'neutral' | 'good' },
  ): void {
    const rect: UiRect = {
      x: this.detailPanel.x + 12,
      y: this.detailPanel.y + 12,
      width: this.detailPanel.displayWidth - 24,
      height: Math.min(210, this.detailPanel.displayHeight - 24),
    };
    const accent =
      karma.disposition === 'good'
        ? uiColors.success
        : karma.disposition === 'bad'
          ? uiColors.danger
          : uiColors.accentWorld;
    drawUiCard(g, {
      rect,
      fill: uiColors.panelBgInset,
      stroke: accent,
      alpha: 0.72,
      strokeAlpha: 0.78,
      radius: 8,
    });
    addUiText(this.scene, this.factionContainer, rect.x + 12, rect.y + 10, 'KARMA', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    const sign = karma.value > 0 ? '+' : '';
    addUiText(
      this.scene,
      this.factionContainer,
      rect.x + rect.width - 12,
      rect.y + 10,
      `${karma.disposition.toUpperCase()} ${sign}${karma.value}`,
      { color: `#${accent.toString(16).padStart(6, '0')}`, fontSize: '12px' },
    ).setOrigin(1, 0);

    const snakeX = rect.x + rect.width / 2;
    const snakeY = rect.y + 86;
    const snakeColor = 0x5dd6a2;
    for (let index = 0; index < 4; index += 1) {
      g.fillStyle(snakeColor, 0.72 + index * 0.06).fillCircle(snakeX - 38 + index * 17, snakeY, 9);
    }
    g.fillStyle(snakeColor, 1).fillCircle(snakeX + 24, snakeY - 2, 13);
    g.fillStyle(0x071019, 1).fillCircle(snakeX + 29, snakeY - 6, 2);
    if (karma.disposition === 'good') {
      g.lineStyle(3, 0xfff3a8, 0.95).strokeEllipse(snakeX + 24, snakeY - 24, 30, 9);
    } else if (karma.disposition === 'bad') {
      g.fillStyle(0xff4d5f, 0.98);
      g.fillTriangle(snakeX + 14, snakeY - 13, snakeX + 17, snakeY - 29, snakeX + 23, snakeY - 14);
      g.fillTriangle(snakeX + 27, snakeY - 14, snakeX + 35, snakeY - 29, snakeX + 36, snakeY - 10);
    }

    const barX = rect.x + 16;
    const barY = rect.y + 142;
    const barWidth = rect.width - 32;
    const half = barWidth / 2;
    g.fillStyle(0x8f2638, 0.9).fillRoundedRect(barX, barY, half, 14, 7);
    g.fillStyle(0x26784b, 0.9).fillRoundedRect(barX + half, barY, half, 14, 7);
    g.lineStyle(1, uiColors.panelBorder, 0.9).strokeRoundedRect(
      barX + 0.5,
      barY + 0.5,
      barWidth - 1,
      13,
      7,
    );
    g.lineStyle(2, 0xffffff, 0.55).lineBetween(barX + half, barY - 2, barX + half, barY + 16);
    const markerX = barX + ((Phaser.Math.Clamp(karma.value, -100, 100) + 100) / 200) * barWidth;
    g.fillStyle(0xffffff, 1).fillTriangle(
      markerX - 5,
      barY - 6,
      markerX + 5,
      barY - 6,
      markerX,
      barY + 1,
    );
    addUiText(this.scene, this.factionContainer, barX, barY + 22, 'BAD', {
      color: '#ff7a88',
      fontSize: '10px',
    });
    addUiText(this.scene, this.factionContainer, barX + barWidth, barY + 22, 'GOOD', {
      color: '#7dff9b',
      fontSize: '10px',
    }).setOrigin(1, 0);
  }

  private drawStandingBar(
    g: Phaser.GameObjects.Graphics,
    x: number,
    y: number,
    width: number,
    alignment: number,
    accent: number,
  ): void {
    g.fillStyle(0x03070c, 0.78).fillRoundedRect(x, y, width, 12, 6);
    g.lineStyle(1, uiColors.panelBorderMuted, 0.75).strokeRoundedRect(
      x + 0.5,
      y + 0.5,
      width - 1,
      11,
      6,
    );
    const normalized = Phaser.Math.Clamp((alignment + 100) / 200, 0, 1);
    g.fillStyle(accent, 0.86).fillRoundedRect(
      x + 2,
      y + 2,
      Math.max(4, (width - 4) * normalized),
      8,
      4,
    );
    for (const marker of [0, 0.25, 0.5, 0.75, 1]) {
      const mx = x + marker * width;
      g.lineStyle(1, 0xffffff, marker === 0.5 ? 0.58 : 0.28).lineBetween(mx, y - 2, mx, y + 14);
    }
  }

  private clearStructuredContent(): void {
    this.clearDetailButton();
    for (const child of [...this.structuredContainer.list]) {
      if (child !== this.structuredGraphics && child !== this.controllerFocusGraphics) {
        child.destroy();
      }
    }
    this.structuredGraphics.clear();
    this.controllerFocusGraphics.clear();
    this.controllerActions = [];
    this.inventoryIndex = [];
    this.questRowMap = [];
    this.spellRowMap = [];
    this.structuredContentHeight = 0;
  }

  private buildStructuredTabContent(tab: TabId): void {
    this.clearStructuredContent();
    const rect: UiRect = {
      x: TREE_PADDING.horizontal - 12,
      y: TREE_PADDING.top - 12,
      width:
        this.options.width -
        DETAIL_PANEL_WIDTH -
        DETAIL_PANEL_MARGIN -
        TREE_PADDING.horizontal * 2 +
        24,
      height: this.getScrollableViewportHeight() + 18,
    };
    drawUiCard(this.structuredGraphics, {
      rect,
      fill: uiColors.panelBgSecondary,
      stroke: TAB_ACCENTS[this.activePrimaryTab],
      alpha: 0.88,
      strokeAlpha: 0.7,
      radius: 8,
    });
    const renderRect =
      tab === 'equipment' || tab === 'items' || tab === 'inventory'
        ? rect
        : { ...rect, y: rect.y - this.getStructuredScrollOffset() };

    switch (tab) {
      case 'equipment':
        this.buildEquipmentCards(renderRect);
        break;
      case 'items':
        this.buildItemCards(renderRect);
        break;
      case 'inventory':
        this.buildItemCards(renderRect);
        break;
      case 'spells':
        this.buildSpellCards(renderRect);
        break;
      case 'status':
        this.buildConditions(renderRect);
        break;
      case 'maneuvers':
        this.buildManeuverCards(renderRect);
        break;
      case 'cards':
        this.buildCardCollectionCards(renderRect);
        break;
      case 'quests':
        this.buildQuestCards(renderRect);
        break;
      case 'dating':
        this.buildDatingCards(renderRect);
        break;
      case 'people':
        this.buildPeopleCards(renderRect);
        break;
      case 'companions':
        this.buildCompanionCards(renderRect);
        break;
      case 'destiny':
        this.buildLineCards(renderRect, 'DESTINY', this.handlers.getDestinyView?.() ?? []);
        break;
      case 'atmosphere':
        this.buildAtmospherePanel(renderRect, this.handlers.getAtmosphereView?.());
        break;
      case 'artifacts':
        this.buildArtifactCards(renderRect);
        break;
      case 'controls':
        this.buildControlsCards(renderRect);
        break;
      case 'settings':
        this.buildSettingsCards(renderRect);
        break;
      case 'calendar':
        this.buildCalendarPanel(renderRect);
        break;
      case 'cheats':
        this.buildCheatsCards(renderRect);
        break;
      case 'cosmetics':
        this.buildCosmeticsContent();
        break;
      case 'spotify':
        this.detailTitle.setText('Spotify').setVisible(true);
        this.detailSubtitle.setText('Embedded Player').setVisible(true);
        this.detailRankText.setText('').setVisible(false);
        this.detailBody
          .setText(
            'The player is parked off-screen when gameplay resumes so the same iframe survives.',
          )
          .setVisible(true);
        break;
      case 'youtube':
        this.detailTitle.setText('YouTube').setVisible(true);
        this.detailSubtitle.setText('Top-Right Video').setVisible(true);
        this.detailRankText.setText('').setVisible(false);
        this.detailBody
          .setText('Load a YouTube URL here, then resume to keep the video above the game UI.')
          .setVisible(true);
        break;
      case 'info': {
        const recent = this.handlers.getRecent?.() ?? [];
        this.buildLineCards(
          renderRect,
          recent.length > 0 ? 'RECENT HAPPENINGS' : 'SYSTEM INFO',
          recent.length > 0
            ? recent
            : [
                'Growth manages skills, SPECIAL, and spells.',
                'Gear manages inventory, cosmetics, cards, and artifacts.',
                'World manages map, relationships, quests, and factions.',
                'System stores technical and meta tools.',
              ],
        );
        this.detailTitle.setText('Info').setVisible(true);
        this.detailSubtitle.setText(i18n.getFeatureString('detailMenu')).setVisible(true);
        this.detailRankText.setText('').setVisible(false);
        this.detailBody
          .setText('The pause menu is the command center for the current run.')
          .setVisible(true);
        break;
      }
      default:
        this.buildLineCards(
          renderRect,
          resolveTabLabel(TAB_DEFINITIONS.find((entry) => entry.id === tab) ?? TAB_DEFINITIONS[0]),
          [
            resolvePlaceholder(
              TAB_DEFINITIONS.find((entry) => entry.id === tab) ?? TAB_DEFINITIONS[0],
            ) ?? 'No data available.',
          ],
        );
        break;
    }
    this.normalizeControllerActionIndex();
    this.drawControllerFocus();
  }

  private addStructuredZone(rect: UiRect, onClick: () => void): void {
    const zone = this.scene.add
      .zone(rect.x, rect.y, rect.width, rect.height)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true });
    zone.on('pointerdown', onClick);
    this.structuredContainer.add(zone);
    this.addControllerAction(rect, onClick);
  }

  private addControllerAction(rect: UiRect, onClick: () => void): void {
    this.controllerActions.push({ rect: { ...rect }, onClick });
  }

  private normalizeControllerActionIndex(): void {
    this.controllerActionIndex = Phaser.Math.Clamp(
      this.controllerActionIndex,
      0,
      Math.max(0, this.controllerActions.length - 1),
    );
  }

  setInputMode(mode: InputModeId): void {
    this.currentInputMode = mode;
    this.achievementTree?.setControllerMode(mode === 'controller');
    if (mode === 'controller') {
      this.activeControlsMode = 'controller';
    }
    this.drawControllerFocus();
    if (this.visible) {
      this.refresh();
    }
  }

  private getStructuredScrollOffset(): number {
    return this.scrollOffsets[this.activeTab] ?? 0;
  }

  private isStructuredRectVisible(rect: UiRect, viewport: UiRect): boolean {
    return rect.y + rect.height >= viewport.y && rect.y <= viewport.y + viewport.height;
  }

  private setStructuredContentHeight(content: UiRect, bottomY: number): void {
    this.structuredContentHeight = Math.max(0, bottomY - content.y + 14);
    this.drawStructuredScrollRail();
  }

  private drawStructuredScrollRail(): void {
    const viewport = this.getStructuredViewport();
    this.drawScrollRail(
      this.structuredGraphics,
      viewport.x + viewport.width - 7,
      viewport.y + 12,
      viewport.height - 24,
      viewport.height,
      this.structuredContentHeight,
      this.getStructuredScrollOffset(),
    );
  }

  private getStructuredViewport(): UiRect {
    return {
      x: TREE_PADDING.horizontal - 12,
      y: TREE_PADDING.top - 12,
      width:
        this.options.width -
        DETAIL_PANEL_WIDTH -
        DETAIL_PANEL_MARGIN -
        TREE_PADDING.horizontal * 2 +
        24,
      height: this.getScrollableViewportHeight() + 18,
    };
  }

  private getEquipmentSlots(): EquipmentSlot[] {
    return [...EQUIPMENT_SLOTS];
  }

  private formatSlotLabel(slot: EquipmentSlot | string): string {
    const value = String(slot);
    return value.charAt(0).toUpperCase() + value.slice(1);
  }

  private getEquipmentSlotAccent(slot: EquipmentSlot): number {
    const accents: Record<EquipmentSlot, number> = {
      weapon: uiColors.danger,
      boots: uiColors.accentFlow,
      helm: uiColors.accentExploration,
      ring: uiColors.accentArcana,
      gloves: uiColors.warning,
      cloak: uiColors.accentSocial,
      belt: uiColors.accentCommand,
      amulet: uiColors.accentCore,
      accessory: uiColors.accentWorld,
    };
    return accents[slot] ?? uiColors.accentGear;
  }

  private drawEquipmentSlotGlyph(
    g: Phaser.GameObjects.Graphics,
    slot: EquipmentSlot,
    cx: number,
    cy: number,
    color: number,
  ): void {
    g.lineStyle(2, color, 0.95);
    g.fillStyle(color, 0.9);
    switch (slot) {
      case 'weapon':
        g.lineBetween(cx - 7, cy + 7, cx + 7, cy - 7);
        g.fillRect(cx - 8, cy + 5, 8, 3);
        g.fillTriangle(cx + 4, cy - 9, cx + 9, cy - 9, cx + 8, cy - 4);
        break;
      case 'accessory':
        g.strokeRoundedRect(cx - 5, cy - 9, 10, 18, 2);
        g.fillRect(cx - 3, cy - 6, 6, 10);
        g.fillCircle(cx, cy + 6, 1);
        break;
      case 'boots':
        g.fillRoundedRect(cx - 7, cy + 1, 15, 6, 2);
        g.fillTriangle(cx + 3, cy - 4, cx + 10, cy + 1, cx + 3, cy + 1);
        break;
      case 'helm':
        g.fillTriangle(cx - 8, cy + 1, cx, cy - 8, cx + 8, cy + 1);
        g.fillRect(cx - 8, cy + 1, 16, 5);
        g.fillRect(cx - 4, cy - 5, 8, 2);
        break;
      case 'ring':
        g.strokeCircle(cx, cy, 7);
        g.fillCircle(cx, cy - 8, 3);
        break;
      case 'gloves':
        g.fillRoundedRect(cx - 7, cy - 2, 9, 10, 3);
        g.fillRoundedRect(cx + 1, cy - 6, 6, 11, 3);
        break;
      case 'cloak':
        g.fillTriangle(cx, cy - 8, cx + 9, cy + 8, cx - 9, cy + 8);
        g.lineStyle(1, uiColors.panelBgPrimary, 0.75).lineBetween(cx, cy - 4, cx, cy + 6);
        break;
      case 'belt':
        g.strokeRoundedRect(cx - 9, cy - 4, 18, 8, 2);
        g.fillRoundedRect(cx - 3, cy - 5, 6, 10, 2);
        break;
      case 'amulet':
        g.strokeCircle(cx, cy - 1, 7);
        g.fillTriangle(cx, cy - 6, cx + 5, cy + 4, cx - 5, cy + 4);
        break;
    }
  }

  private formatModifierPercent(value: number, signed = true): string {
    const rounded = Math.round(value * 100);
    return signed && rounded > 0 ? `+${rounded}%` : `${rounded}%`;
  }

  private getEquipmentModifierViews(item: EquipableItem): EquipmentModifierView[] {
    const modifiers = item.modifiers ?? {};
    const rows: EquipmentModifierView[] = [];
    const push = (
      label: string,
      value: string,
      description: string,
      accent: number = uiColors.accentGear,
    ) => rows.push({ label, value, description, accent });

    if (typeof modifiers.tickDelayScalar === 'number') {
      const speedDelta = 1 - modifiers.tickDelayScalar;
      const abs = Math.abs(Math.round(speedDelta * 100));
      push(
        'Speed',
        this.formatModifierPercent(speedDelta),
        speedDelta >= 0
          ? `Movement cadence improves by ${abs}%.`
          : `Movement cadence slows by ${abs}%.`,
        speedDelta >= 0 ? uiColors.accentFlow : uiColors.danger,
      );
    }
    if (typeof modifiers.wallSenseBonus === 'number') {
      push(
        'Wall Sense',
        `+${modifiers.wallSenseBonus}`,
        'Reveals nearby wall pressure before you commit to a line.',
        uiColors.accentExploration,
      );
    }
    if (typeof modifiers.seismicPulseBonus === 'number') {
      push(
        'Seismic Pulse',
        `+${modifiers.seismicPulseBonus}`,
        'Apple pickups send a wider pulse through hidden terrain.',
        uiColors.accentCore,
      );
    }
    if (modifiers.masonryEnabled) {
      push('Masonry', 'ON', 'Tail movement can lay temporary bricks behind you.', uiColors.warning);
    }
    if (typeof modifiers.invulnerabilityBonus === 'number') {
      push(
        'Invulnerability',
        `+${modifiers.invulnerabilityBonus}s`,
        'Apple safety windows last longer after pickup.',
        uiColors.accentSurvival,
      );
    }
    if (modifiers.regenerator) {
      push(
        'Regenerator',
        `+${modifiers.regenerator.amount}/${modifiers.regenerator.interval}`,
        'Passive length growth triggers after enough rooms or ticks.',
        uiColors.accentGrowth,
      );
    }
    if (typeof modifiers.phoenixCharges === 'number') {
      push(
        'Phoenix',
        `+${modifiers.phoenixCharges}`,
        'Stores an emergency revive charge for the run.',
        uiColors.accentSurvival,
      );
    }
    if (modifiers.gunEnabled) {
      push('Sidearm', 'ON', 'Enables the weapon action for ranged shots.', uiColors.danger);
    }
    if (modifiers.accessoryAction === 'gopro') {
      push(
        'Active tool',
        'GoPro',
        'Records a timed gameplay clip for optional posting.',
        uiColors.accentWorld,
      );
    }
    if (modifiers.accessoryAction === 'snakephone' || modifiers.accessoryAction === 'binoculars') {
      push(
        'Accessory',
        'USE',
        'Activate using the dedicated accessory binding.',
        uiColors.accentWorld,
      );
    }
    if (modifiers.activeTool === 'bomb-slingshot') {
      push(
        'Active tool',
        'Bombs',
        'Throws inventory bombs in any direction before they detonate.',
        uiColors.danger,
      );
    }
    if (typeof modifiers.heatResistance === 'number') {
      push(
        'Heat Resistance',
        this.formatModifierPercent(modifiers.heatResistance, false),
        'Reduces pressure from scorching hazard biomes.',
        uiColors.danger,
      );
    }
    if (typeof modifiers.coldResistance === 'number') {
      push(
        'Frost Resistance',
        this.formatModifierPercent(modifiers.coldResistance, false),
        'Reduces pressure from freezing hazard biomes.',
        uiColors.panelGlow,
      );
    }
    if (modifiers.swimmingEnabled) {
      push('Buoyancy', '+100%', 'Allows safe traversal across water tiles.', uiColors.panelGlow);
      push(
        'Water Routing',
        'OPEN',
        'Water paths become valid route options.',
        uiColors.accentWorld,
      );
    }
    if (modifiers.refundEveryRooms) {
      push(
        'Room Refund',
        `${modifiers.refundEveryRooms.score}/${modifiers.refundEveryRooms.interval}`,
        'Refunds score after clearing a regular room interval.',
        0xfff3a8,
      );
    }
    if (typeof modifiers.appleScorePenalty === 'number') {
      push(
        'Apple Score',
        this.formatModifierPercent(-modifiers.appleScorePenalty),
        'Apples pay less score while this tradeoff is active.',
        uiColors.danger,
      );
    }
    if (typeof modifiers.hazardMapSense === 'number') {
      push(
        'Hazard Sense',
        `+${modifiers.hazardMapSense}`,
        'Improves map awareness around dangerous rooms.',
        uiColors.accentExploration,
      );
    }
    if (typeof modifiers.radiationTimerScalar === 'number') {
      const delta = 1 - modifiers.radiationTimerScalar;
      push(
        'Radiation Timer',
        this.formatModifierPercent(delta),
        'Changes how quickly radiation pressure advances.',
        delta >= 0 ? uiColors.accentSurvival : uiColors.danger,
      );
    }
    if (modifiers.wallSmiteEnabled) {
      push('Wall Smite', 'ON', 'Weapon strikes can break through select walls.', uiColors.warning);
    }
    if (modifiers.shrineBlessing) {
      push(
        'Shrine Blessing',
        'ON',
        'Kami shrines can send passive aid during the run.',
        uiColors.accentCore,
      );
    }
    if (modifiers.yokaiInsight) {
      push(
        'Yokai Insight',
        'ON',
        'Reveals disguised yokai during encounters.',
        uiColors.accentArcana,
      );
    }
    if (modifiers.spiritualLength) {
      push(
        'Spirit Growth',
        'ON',
        'Spiritual discipline can add passive length.',
        uiColors.accentGrowth,
      );
    }
    if (modifiers.fishingEnabled) {
      push('Fishing Kit', 'ON', 'Enables the fishing minigame action.', uiColors.accentWorld);
    }
    if (typeof modifiers.fishingMod === 'number') {
      push(
        'Fishing Value',
        this.formatModifierPercent(modifiers.fishingMod - 1),
        'Improves fish sale value and fishing score payouts.',
        uiColors.accentWorld,
      );
    }
    if (modifiers.baseballEnabled) {
      push('Baseball Bat', 'ON', 'Enables the baseball minigame action.', uiColors.accentWorld);
    }
    if (typeof modifiers.baseballMod === 'number') {
      push(
        'Baseball Value',
        this.formatModifierPercent(modifiers.baseballMod - 1),
        'Improves baseball score payouts when hitting.',
        uiColors.accentWorld,
      );
    }

    return rows;
  }

  private buildEquipmentCards(rect: UiRect): void {
    const content = insetRect(rect, 14);
    const offset = this.getStructuredScrollOffset();
    const slots = this.getEquipmentSlots();
    const allEquipment = this.scene.inventory
      .getAllItems()
      .map(([id, count]) => ({ id, item: getItem(id) as EquipableItem | undefined, count }))
      .filter((entry): entry is { id: string; item: EquipableItem; count: number } => {
        return entry.item?.kind === 'equipment';
      })
      .sort((a, b) => {
        const aEquipped = this.scene.inventory.getEquipped(a.item.slot) === a.id ? 0 : 1;
        const bEquipped = this.scene.inventory.getEquipped(b.item.slot) === b.id ? 0 : 1;
        const slotDelta = slots.indexOf(a.item.slot) - slots.indexOf(b.item.slot);
        return aEquipped - bEquipped || slotDelta || a.item.name.localeCompare(b.item.name);
      });
    const filteredEquipment =
      this.equipmentSlotFilter === 'all'
        ? allEquipment
        : allEquipment.filter((entry) => entry.item.slot === this.equipmentSlotFilter);
    const selectedEntry = allEquipment.find((entry) => entry.id === this.selectedInventoryItemId);
    if (
      this.equipmentSlotFilter !== 'all' &&
      selectedEntry &&
      selectedEntry.item.slot !== this.equipmentSlotFilter
    ) {
      this.selectedInventoryItemId = filteredEquipment[0]?.id ?? null;
    } else if (!selectedEntry && allEquipment.length > 0) {
      this.selectedInventoryItemId = filteredEquipment[0]?.id ?? allEquipment[0]?.id ?? null;
    }

    addUiText(this.scene, this.structuredContainer, content.x, content.y, 'EQUIPMENT', {
      color: uiColors.textPrimary,
      fontSize: '13px',
      fontStyle: 'bold',
    });
    addUiBadge(
      this.scene,
      this.structuredContainer,
      this.structuredGraphics,
      { x: content.x + content.width - 98, y: content.y - 2, width: 86, height: 20 },
      `${allEquipment.length} GEAR`,
      uiColors.accentGear,
      uiColors.accentGear,
    );

    const slotTop = content.y + 28;
    addUiText(this.scene, this.structuredContainer, content.x + 2, slotTop, 'EQUIPPED SLOTS', {
      color: '#4da3ff',
      fontSize: '11px',
      fontStyle: 'bold',
    });
    addUiText(
      this.scene,
      this.structuredContainer,
      content.x + content.width - 54,
      slotTop,
      `${this.scene.inventory.getAllEquipped().length} / ${slots.length}`,
      { align: 'right', color: uiColors.textPrimary, fontSize: '11px', fontStyle: 'bold' },
    );

    const slotCardW = Math.floor((content.width - 18) / 4);
    const slotCardH = 38;
    slots.forEach((slot, index) => {
      const equippedId = this.scene.inventory.getEquipped(slot);
      const equipped = equippedId ? (getItem(equippedId) as EquipableItem | undefined) : undefined;
      const firstMatchingOwned = allEquipment.find((entry) => entry.item.slot === slot);
      const accent = this.getEquipmentSlotAccent(slot);
      const col = index % 4;
      const row = Math.floor(index / 4);
      const card: UiRect = {
        x: content.x + col * (slotCardW + 6),
        y: slotTop + 20 + row * (slotCardH + 7),
        width: slotCardW,
        height: slotCardH,
      };
      drawUiCard(this.structuredGraphics, {
        rect: card,
        fill: equipped ? uiColors.accentGear : uiColors.panelBgInset,
        stroke:
          this.equipmentSlotFilter === slot
            ? uiColors.accentCore
            : equipped
              ? accent
              : uiColors.panelBorderMuted,
        alpha: equipped ? 0.18 : 0.58,
        strokeAlpha: this.equipmentSlotFilter === slot ? 0.95 : equipped ? 0.78 : 0.52,
        radius: 5,
      });
      this.drawEquipmentSlotGlyph(this.structuredGraphics, slot, card.x + 15, card.y + 19, accent);
      addUiText(
        this.scene,
        this.structuredContainer,
        card.x + 30,
        card.y + 6,
        this.formatSlotLabel(slot),
        {
          color: uiColors.textMuted,
          fontSize: '9px',
          fontStyle: 'bold',
        },
      );
      addUiText(
        this.scene,
        this.structuredContainer,
        card.x + 30,
        card.y + 21,
        equipped?.name ?? 'Empty',
        {
          color: equipped ? uiColors.textPrimary : uiColors.textMuted,
          fontSize: '10px',
          fontStyle: equipped ? 'bold' : 'normal',
          wordWrapWidth: card.width - 34,
        },
      );
      this.addStructuredZone(card, () => {
        this.equipmentSlotFilter = slot;
        this.selectedInventoryItemId = equippedId ?? firstMatchingOwned?.id ?? null;
        this.refresh();
      });
    });

    const filterY = slotTop + 20 + Math.ceil(slots.length / 4) * (slotCardH + 7) + 10;
    addUiText(this.scene, this.structuredContainer, content.x + 2, filterY, 'OWNED GEAR', {
      color: '#4da3ff',
      fontSize: '11px',
      fontStyle: 'bold',
    });
    const visibilityRect: UiRect = {
      x: content.x + content.width - 146,
      y: filterY - 48,
      width: 134,
      height: 24,
    };
    const gearVisible = this.scene.gearVisible;
    addUiBadge(
      this.scene,
      this.structuredContainer,
      this.structuredGraphics,
      visibilityRect,
      gearVisible ? 'GEAR VISUALS: ON' : 'GEAR VISUALS: OFF',
      gearVisible ? uiColors.accentGear : uiColors.panelBorderMuted,
      uiColors.accentGear,
      gearVisible ? '#101824' : '#ffffff',
    );
    this.addStructuredZone(visibilityRect, () => {
      this.scene.toggleGearVisibility();
      this.refresh();
    });

    const allFilterRect: UiRect = {
      x: content.x + content.width - 82,
      y: filterY - 4,
      width: 70,
      height: 20,
    };
    addUiBadge(
      this.scene,
      this.structuredContainer,
      this.structuredGraphics,
      allFilterRect,
      this.equipmentSlotFilter === 'all' ? 'ALL' : this.formatSlotLabel(this.equipmentSlotFilter),
      this.equipmentSlotFilter === 'all' ? uiColors.accentCore : uiColors.accentGear,
      this.equipmentSlotFilter === 'all' ? uiColors.accentCore : uiColors.accentGear,
      this.equipmentSlotFilter === 'all' ? '#101824' : '#ffffff',
    );
    this.addStructuredZone(allFilterRect, () => {
      this.equipmentSlotFilter = 'all';
      this.refresh();
    });

    const listTop = filterY + 24;
    const listViewport: UiRect = {
      x: content.x,
      y: listTop,
      width: content.width,
      height: Math.max(0, content.y + content.height - listTop - 4),
    };
    this.equipmentListMaskGraphics
      .clear()
      .fillStyle(0xffffff, 1)
      .fillRect(
        this.overlayX + listViewport.x,
        this.overlayY + listViewport.y,
        listViewport.width,
        listViewport.height,
      );
    let y = listTop - offset;
    let unscrolledBottom = listTop;
    if (filteredEquipment.length === 0) {
      addUiText(
        this.scene,
        this.structuredContainer,
        content.x + 4,
        y + 8,
        'No owned gear matches this slot yet.',
        { color: uiColors.textMuted, fontSize: '12px' },
      );
      unscrolledBottom += 42;
    }

    for (const entry of filteredEquipment) {
      const { id: itemId, item, count } = entry;
      const equipped = this.scene.inventory.getEquipped(item.slot) === itemId;
      const selected = this.selectedInventoryItemId === itemId;
      const modifiers = this.getEquipmentModifierViews(item);
      const accent = this.getEquipmentSlotAccent(item.slot);
      const card: UiRect = { x: content.x, y, width: content.width, height: 58 };
      const clippedCard: UiRect = {
        x: Math.max(card.x, listViewport.x),
        y: Math.max(card.y, listViewport.y),
        width:
          Math.min(card.x + card.width, listViewport.x + listViewport.width) -
          Math.max(card.x, listViewport.x),
        height:
          Math.min(card.y + card.height, listViewport.y + listViewport.height) -
          Math.max(card.y, listViewport.y),
      };
      const visible =
        clippedCard.width > 0 &&
        clippedCard.height > 0 &&
        this.isStructuredRectVisible(clippedCard, rect);
      if (visible) {
        const rowGraphics = this.scene.add.graphics();
        const rowContainer = this.scene.add.container(0, 0, [rowGraphics]);
        rowContainer.setMask(this.equipmentListMask);
        this.structuredContainer.add(rowContainer);
        drawUiCard(rowGraphics, {
          rect: card,
          fill: selected
            ? uiColors.panelGlow
            : equipped
              ? uiColors.accentGear
              : uiColors.panelBgInset,
          stroke: selected ? uiColors.accentCore : equipped ? accent : uiColors.panelBorderMuted,
          alpha: selected ? 0.14 : equipped ? 0.16 : 0.62,
          strokeAlpha: selected ? 0.95 : equipped ? 0.8 : 0.56,
          radius: 5,
        });
        rowGraphics.fillStyle(accent, 0.2).fillRoundedRect(card.x + 8, card.y + 8, 34, 34, 5);
        this.drawEquipmentSlotGlyph(rowGraphics, item.slot, card.x + 25, card.y + 25, accent);
        addUiText(this.scene, rowContainer, card.x + 52, card.y + 8, item.name, {
          color: equipped
            ? uiColors.valuePositive
            : selected
              ? uiColors.valuePrimary
              : uiColors.textPrimary,
          fontSize: '13px',
          fontStyle: 'bold',
          wordWrapWidth: card.width - 190,
        });
        addUiText(
          this.scene,
          rowContainer,
          card.x + 52,
          card.y + 29,
          `${this.formatSlotLabel(item.slot)} // x${count}`,
          { color: uiColors.textMuted, fontSize: '10px' },
        );
        let modX = card.x + Math.max(170, card.width - 190);
        for (const modifier of modifiers.slice(0, 2)) {
          addUiText(this.scene, rowContainer, modX, card.y + 18, modifier.value, {
            color: `#${modifier.accent.toString(16).padStart(6, '0')}`,
            fontSize: '11px',
            fontStyle: 'bold',
          });
          modX += 48;
        }
        const actionRect: UiRect = {
          x: card.x + card.width - 72,
          y: card.y + 18,
          width: 60,
          height: 20,
        };
        addUiBadge(
          this.scene,
          rowContainer,
          rowGraphics,
          actionRect,
          equipped ? 'UNEQUIP' : 'EQUIP',
          equipped ? uiColors.warning : uiColors.accentGear,
          equipped ? uiColors.warning : uiColors.accentGear,
          equipped ? '#101824' : '#ffffff',
        );
      }
      if (visible) {
        this.addStructuredZone(clippedCard, () => {
          this.selectedInventoryItemId = itemId;
          this.showInventoryItemDetails();
          this.refresh();
        });
        const actionRect: UiRect = {
          x: card.x + card.width - 72,
          y: card.y + 18,
          width: 60,
          height: 20,
        };
        const clippedActionRect: UiRect = {
          x: Math.max(actionRect.x, listViewport.x),
          y: Math.max(actionRect.y, listViewport.y),
          width:
            Math.min(actionRect.x + actionRect.width, listViewport.x + listViewport.width) -
            Math.max(actionRect.x, listViewport.x),
          height:
            Math.min(actionRect.y + actionRect.height, listViewport.y + listViewport.height) -
            Math.max(actionRect.y, listViewport.y),
        };
        if (clippedActionRect.width > 0 && clippedActionRect.height > 0)
          this.addStructuredZone(clippedActionRect, () => {
            this.selectedInventoryItemId = itemId;
            this.toggleSelectedEquipment();
          });
      }
      y += 66;
      unscrolledBottom += 66;
    }

    if (
      this.selectedInventoryItemId &&
      getItem(this.selectedInventoryItemId)?.kind === 'equipment'
    ) {
      this.showInventoryItemDetails();
    } else {
      this.detailTitle.setText('Equipment').setVisible(true);
      this.detailSubtitle.setText('Build slots and owned gear').setVisible(true);
      this.detailRankText.setText('').setVisible(false);
      this.detailBody
        .setText('Select owned gear to inspect modifiers, compare slots, equip, or unequip.')
        .setVisible(true);
    }
    this.setStructuredContentHeight(content, unscrolledBottom);
  }

  private buildItemCards(rect: UiRect): void {
    const content = insetRect(rect, 14);
    const offset = this.getStructuredScrollOffset();
    addUiText(this.scene, this.structuredContainer, content.x, content.y, 'ITEMS', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    const items = filterInventoryItems(
      this.scene.inventory
        .getAllItems()
        .filter(([itemId]) => (getItem(itemId) as Item | undefined)?.kind !== 'equipment')
        .map(([itemId, count]) => {
          const item = getItem(itemId) as Item | undefined;
          return {
            id: itemId,
            name: item?.name ?? itemId,
            category: item?.category ?? item?.kind ?? 'misc',
            count,
          };
        }),
      this.inventorySearch.query,
      this.inventorySort,
    );
    this.inventoryIndex = items.map((entry) => entry.id);
    addUiBadge(
      this.scene,
      this.structuredContainer,
      this.structuredGraphics,
      { x: content.x + content.width - 98, y: content.y - 2, width: 86, height: 20 },
      `${items.length} STACKS`,
      uiColors.accentGear,
      uiColors.accentGear,
    );
    const filterCard: UiRect = {
      x: content.x,
      y: content.y + 28,
      width: content.width,
      height: 26,
    };
    drawUiCard(this.structuredGraphics, {
      rect: filterCard,
      fill: uiColors.panelBgInset,
      stroke: uiColors.panelBorderMuted,
      alpha: 0.48,
      strokeAlpha: 0.5,
    });
    addUiText(
      this.scene,
      this.structuredContainer,
      filterCard.x + 10,
      filterCard.y + 6,
      `Sort: ${INVENTORY_SORT_LABELS[this.inventorySort]}${this.inventorySearch.query ? ` · Search: ${JSON.stringify(this.inventorySearch.query)}` : ' · type to search'}`,
      { color: uiColors.textSecondary, fontSize: '11px', wordWrapWidth: filterCard.width - 20 },
    );
    this.addStructuredZone(filterCard, () => {
      this.inventorySort = nextInventorySortMode(this.inventorySort);
      this.refresh();
    });
    let y = content.y + 60 - offset;
    let unscrolledBottom = content.y + 60;
    if (items.length === 0) {
      addUiText(
        this.scene,
        this.structuredContainer,
        content.x,
        y,
        this.inventorySearch.query
          ? 'No items match that search.'
          : i18n.getFeatureString('noItemsInInventory'),
        { color: uiColors.textMuted, fontSize: '13px' },
      );
    }
    for (const { id: itemId, count } of items) {
      const item = getItem(itemId) as Item | undefined;
      const card: UiRect = { x: content.x, y, width: content.width, height: 48 };
      const visible = this.isStructuredRectVisible(card, rect);
      if (visible) {
        drawUiCard(this.structuredGraphics, {
          rect: card,
          fill: uiColors.panelBgInset,
          stroke: uiColors.panelBorderMuted,
          alpha: 0.62,
          strokeAlpha: 0.58,
        });
        addUiText(
          this.scene,
          this.structuredContainer,
          card.x + (itemId === CANTEEN ? 48 : 10),
          card.y + 8,
          item?.name ?? itemId,
          {
            color: uiColors.textPrimary,
            fontSize: '12px',
            fontStyle: 'bold',
          },
        );
        addUiText(
          this.scene,
          this.structuredContainer,
          card.x + (itemId === CANTEEN ? 48 : 10),
          card.y + 27,
          `${item?.category ?? item?.kind ?? 'misc'} // x${count}`,
          { color: uiColors.textMuted, fontSize: '10px' },
        );
        addUiBadge(
          this.scene,
          this.structuredContainer,
          this.structuredGraphics,
          { x: card.x + card.width - 62, y: card.y + 14, width: 50, height: 20 },
          item?.category === 'food' ||
            item?.kind === 'consumable' ||
            FARM_TOOLS.some((tool) => tool.id === itemId) ||
            CROPS.some((crop) => crop.seedItemId === itemId)
            ? 'USE'
            : 'VIEW',
          uiColors.accentGear,
          uiColors.accentGear,
        );
        if (itemId === CANTEEN) drawFlask(this.structuredGraphics, card.x + 8, card.y + 8);
        this.addStructuredZone(card, () => {
          this.selectedInventoryItemId = itemId;
          this.showInventoryItemDetails();
        });
      }
      y += 56;
      unscrolledBottom += 56;
    }
    this.detailTitle.setText('Items').setVisible(true);
    this.detailSubtitle.setText('Food, materials, quest goods').setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    this.detailBody
      .setText('Click an item row for details. Food and consumables can still use U.')
      .setVisible(true);
    this.setStructuredContentHeight(content, unscrolledBottom);
  }

  private buildSpellCards(rect: UiRect): void {
    const views = this.handlers.getSpellSlotView?.() ?? [];
    const content = insetRect(rect, 14);
    const bound = views.find((view) => view.bound);
    addUiText(this.scene, this.structuredContainer, content.x, content.y, 'SPELLS', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    addUiBadge(
      this.scene,
      this.structuredContainer,
      this.structuredGraphics,
      { x: content.x + content.width - 138, y: content.y - 2, width: 126, height: 20 },
      `${this.primaryAbilityKeyLabel()}: ${bound?.label ?? 'Empty'}`,
      uiColors.accentArcana,
      uiColors.accentArcana,
    );
    let y = content.y + 30;
    for (const view of views) {
      const card: UiRect = { x: content.x, y, width: content.width, height: 58 };
      drawUiCard(this.structuredGraphics, {
        rect: card,
        fill: view.bound ? uiColors.accentArcana : uiColors.panelBgInset,
        stroke: view.bound ? uiColors.accentCore : uiColors.panelBorderMuted,
        alpha: view.bound ? 0.15 : 0.62,
        strokeAlpha: view.bound ? 0.85 : 0.58,
      });
      addUiText(this.scene, this.structuredContainer, card.x + 10, card.y + 8, view.label, {
        color: uiColors.textPrimary,
        fontSize: '12px',
        fontStyle: 'bold',
      });
      addUiText(this.scene, this.structuredContainer, card.x + 10, card.y + 27, view.description, {
        color: uiColors.textMuted,
        fontSize: '10px',
        wordWrapWidth: card.width - 110,
      });
      addUiBadge(
        this.scene,
        this.structuredContainer,
        this.structuredGraphics,
        { x: card.x + card.width - 82, y: card.y + 16, width: 70, height: 20 },
        view.bound ? 'BOUND' : view.canBind ? 'BIND' : 'LOCKED',
        view.canBind || view.bound ? uiColors.accentArcana : uiColors.locked,
        view.canBind || view.bound ? uiColors.accentArcana : uiColors.locked,
      );
      this.addStructuredZone(card, () => {
        if (view.canBind) {
          this.handlers.onBindSpellSlot?.(view.id);
        } else {
          this.announce(
            view.disabledReason ?? i18n.getFeatureString('skillTreeQOptionUnavailable'),
            '#ff6b6b',
            1800,
          );
        }
      });
      y += 66;
    }
    if (views.length === 0) {
      addUiText(
        this.scene,
        this.structuredContainer,
        content.x,
        y,
        i18n.getFeatureString('noSpellAvailable'),
        {
          color: uiColors.textMuted,
          fontSize: '13px',
        },
      );
    }
    this.setStructuredContentHeight(content, y);
    this.detailTitle.setText(i18n.getFeatureString('detailQSlot')).setVisible(true);
    this.detailSubtitle.setText(i18n.getFeatureString('detailSpellsTitle')).setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    this.detailBody
      .setText(`Click an available ability to bind it to ${this.primaryAbilityKeyLabel()}.`)
      .setVisible(true);
  }

  private selectedCondition = '';
  private buildConditions(rect: UiRect): void {
    const lang = i18n.getCurrentLanguage();
    const t = (en: string, es: string, fr: string) => words(lang, en, es, fr);
    const content = insetRect(rect, 14);
    const { x, y, width } = content;
    const val = hydration(this.scene);
    const num = (key: string, fallback = 3) => Number(this.scene.getFlag(key) ?? fallback);
    const label = (dx: number, dy: number, value: string, color: string, size = 12) =>
      addUiText(this.scene, this.structuredContainer, x + dx, y + dy, value, {
        color,
        fontSize: size + 'px',
      });
    label(0, 0, '♥ ' + num('player.health') + '/' + num('player.maxHealth'), '#ff9999');
    label(
      75,
      0,
      t('Hydration', 'Hidratación', 'Hydratation') + '  ' + Math.floor(val) + '%',
      '#85dfff',
    );
    const g = this.structuredGraphics;
    g.fillStyle(0x233a50, 1).fillRoundedRect(x, y + 20, width, 5, 2);
    if (val > 0)
      g.fillStyle(val < 10 ? 0xff865e : 0x51d6fa, 1).fillRoundedRect(
        x,
        y + 20,
        (width * val) / 100,
        5,
        2,
      );
    const rows = activeConditions(this.scene, lang);
    label(
      0,
      36,
      t('Active effects', 'Efectos activos', 'Effets actifs') + '  ·  ' + rows.length,
      uiColors.textMuted,
      11,
    );
    const show = (e: Condition) => {
      this.selectedCondition = e.id;
      this.detailTitle.setText(e.title).setVisible(true);
      this.detailSubtitle.setText(e.source).setVisible(true);
      this.detailRankText.setText(e.duration).setVisible(true);
      const tip = ['hydrated', 'parched', 'thirsty'].includes(e.id)
        ? '\n\n' +
          t(
            'Pass a town well, visit a coastal fountain, use a sink or stay at an inn.',
            'Bebe en un pozo, una fuente, un fregadero o al dormir en una posada.',
            'Bois à un puits, à une fontaine, à un évier ou après une nuit à l’auberge.',
          )
        : '';
      this.detailBody.setText(e.detail + tip).setVisible(true);
    };
    rows.forEach((e, i) => {
      const top = 56 + 44 * i;
      const card = { x, y: y + top, width, height: 38 };
      drawUiCard(g, { rect: card, fill: uiColors.panelBgInset, stroke: uiColors.panelBorderMuted });
      label(9, top + 4, e.title, e.id === 'parched' || e.id === 'drunk' ? '#ffbf89' : '#97efdb');
      label(9, top + 20, e.source + '  ·  ' + e.duration, uiColors.textSecondary, 10);
      this.addStructuredZone(card, () => show(e));
    });
    const selected = rows.find((e) => e.id === this.selectedCondition) ?? rows[0];
    if (selected) show(selected);
    else {
      this.detailTitle.setText(statusLabel(lang)).setVisible(true);
      this.detailSubtitle.setText(t('Comfortable', 'Cómodo', 'À l’aise')).setVisible(true);
      this.detailRankText.setVisible(false);
      this.detailBody
        .setText(
          t(
            'You are in remarkably good health, considering everything.',
            'Estás muy bien, considerando las circunstancias.',
            'Tu es en pleine forme, vu les circonstances.',
          ),
        )
        .setVisible(true);
    }
    this.setStructuredContentHeight(content, y + 56 + rows.length * 44);
  }
  private buildManeuverCards(rect: UiRect): void {
    const state = this.handlers.getManeuverState?.();
    const learnedIds = new Set<ManeuverId>(state?.learnedIds ?? []);
    const equippedId = state?.equippedId ?? null;
    const cooldownRemaining = Math.max(0, Number(state?.cooldownRemaining ?? 0));
    const activeGhostSteps = Math.max(
      0,
      Number(this.scene.getFlag<number>('maneuvers.activeGhostSteps') ?? 0),
    );
    const control = getPrimaryBindingLabelForDisplay('maneuver.activate', this.currentInputMode);
    const content = insetRect(rect, 14);

    addUiText(this.scene, this.structuredContainer, content.x, content.y, 'MANEUVERS', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    addUiBadge(
      this.scene,
      this.structuredContainer,
      this.structuredGraphics,
      { x: content.x + content.width - 170, y: content.y - 2, width: 158, height: 20 },
      `${control}: ${equippedId ? getManeuverDefinition(equippedId).shortLabel : 'NONE'}`,
      uiColors.accentFlow,
      uiColors.accentFlow,
    );

    const statusLine =
      activeGhostSteps > 0
        ? `Ghost active: ${activeGhostSteps} steps`
        : equippedId && this.scene.getFlag('build.gear')
          ? `${state?.queuedCooldown ? 0 : cooldownRemaining ? 1 : 2}/2 charges ready${cooldownRemaining ? ' · Recharging' : ''}`
          : cooldownRemaining > 0
            ? `Shared cooldown: ${cooldownRemaining}/${cooldown(this.scene)} steps`
            : equippedId
              ? 'Ready'
              : 'No maneuver equipped';
    addUiText(this.scene, this.structuredContainer, content.x, content.y + 24, statusLine, {
      color: cooldownRemaining > 0 ? '#fff3a8' : '#9ad1ff',
      fontSize: '11px',
    });

    let y = content.y + 48;
    for (const definition of MANEUVER_DEFINITIONS) {
      const learned = learnedIds.has(definition.id);
      const equipped = equippedId === definition.id;
      const card: UiRect = { x: content.x, y, width: content.width, height: 70 };
      const accent = equipped
        ? uiColors.accentCore
        : learned
          ? uiColors.accentFlow
          : uiColors.panelBorderMuted;
      drawUiCard(this.structuredGraphics, {
        rect: card,
        fill: equipped ? uiColors.accentFlow : uiColors.panelBgInset,
        stroke: accent,
        alpha: equipped ? 0.16 : 0.62,
        strokeAlpha: learned ? 0.82 : 0.42,
        radius: 7,
      });
      addUiText(
        this.scene,
        this.structuredContainer,
        card.x + 10,
        card.y + 8,
        `${definition.name} ${equipped ? '(equipped)' : learned ? '(learned)' : '(locked)'}`,
        {
          color: uiColors.textPrimary,
          fontSize: '12px',
          fontStyle: 'bold',
        },
      );
      addUiText(
        this.scene,
        this.structuredContainer,
        card.x + 10,
        card.y + 27,
        definition.description,
        {
          color: learned ? uiColors.textSecondary : uiColors.textMuted,
          fontSize: '10px',
          wordWrapWidth: card.width - 116,
        },
      );
      const actionRect: UiRect = {
        x: card.x + card.width - 86,
        y: card.y + 13,
        width: 74,
        height: 20,
      };
      addUiBadge(
        this.scene,
        this.structuredContainer,
        this.structuredGraphics,
        actionRect,
        equipped ? 'ACTIVE' : learned ? 'EQUIP' : 'TRAIN',
        learned ? uiColors.accentFlow : uiColors.locked,
        learned ? uiColors.accentFlow : uiColors.locked,
      );
      addUiBadge(
        this.scene,
        this.structuredContainer,
        this.structuredGraphics,
        { x: card.x + card.width - 86, y: card.y + 39, width: 74, height: 18 },
        `${cooldown(this.scene)} STEP`,
        uiColors.panelBorderMuted,
        uiColors.panelBorderMuted,
        uiColors.textSecondary,
      );
      this.addStructuredZone(
        { x: card.x, y: card.y, width: card.width - 96, height: card.height },
        () => {
          this.populateManeuverDetails(definition.id, learned, equipped, control);
        },
      );
      this.addStructuredZone(actionRect, async () => {
        if (!learned) {
          this.populateManeuverDetails(definition.id, learned, equipped, control);
          this.announce('Find a gym in a human town to learn this maneuver.', '#ffd166');
          return;
        }
        const result = (await this.handlers.onEquipManeuver?.(definition.id)) ?? {
          ok: false,
          message: 'Maneuver equipment is unavailable.',
          color: '#ff6b6b',
        };
        this.announce(result.message, result.color, 1800);
        this.refresh();
      });
      y += 78;
    }

    this.setStructuredContentHeight(content, y);
    this.detailTitle
      .setText(equippedId ? getManeuverDefinition(equippedId).name : 'Maneuvers')
      .setVisible(true);
    this.detailSubtitle
      .setText(equippedId ? 'Equipped movement technique' : 'No maneuver equipped')
      .setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    this.detailBody
      .setText(
        [
          'Learn maneuvers from gyms in human towns.',
          'Click a maneuver for detailed controls and rules.',
          `Only one can be equipped. Use ${control} to activate the equipped maneuver.`,
          `All maneuvers share a ${cooldown(this.scene)}-ordinary-step cooldown that survives equipment swaps.`,
        ].join('\n\n'),
      )
      .setVisible(true);
  }

  private populateManeuverDetails(
    id: ManeuverId,
    learned: boolean,
    equipped: boolean,
    control: string,
  ): void {
    const definition = getManeuverDefinition(id);
    this.detailTitle.setText(definition.name).setVisible(true);
    this.detailSubtitle
      .setText(equipped ? 'Equipped maneuver' : learned ? 'Learned maneuver' : 'Locked maneuver')
      .setVisible(true);
    this.detailRankText
      .setText(`${definition.priceScore} SCORE TRAINING / ${cooldown(this.scene)} STEP COOLDOWN`)
      .setVisible(true);
    this.detailBody.setText(this.buildManeuverDetailText(id, control)).setVisible(true);
  }

  private buildManeuverDetailText(id: ManeuverId, control: string): string {
    const shared = `All maneuvers share a ${cooldown(this.scene)}-ordinary-step cooldown.`;
    switch (id) {
      case 'dash':
        return [
          'Burst straight ahead seven tiles.',
          'Dash ignores water, enemies, bullets, and your own body while checking the lane.',
          'It only fails if the lane crosses a room boundary or a barrier tile.',
          `${control} activates Dash immediately.`,
          shared,
        ].join('\n\n');
      case 'ghost':
        return [
          'Phase for eight normal movement steps with the same transparent snake look as revival.',
          'Ghost uses phase-style protection while active, then starts the shared cooldown when it ends.',
          `${control} activates Ghost immediately.`,
          shared,
        ].join('\n\n');
      case 'sidewinder':
        return [
          'Shift three tiles to your relative left or right while keeping your current facing.',
          `Press ${control} first to prime Sidewinder, then press a left or right direction relative to your current travel direction.`,
          'Example: while moving up, left shifts west and right shifts east.',
          'The side lane ignores water, enemies, bullets, and your own body, but not barrier tiles.',
          shared,
        ].join('\n\n');
      case 'rewind':
        return [
          'Restore your body, facing, room, and hearts from the stable same-length snapshot ten movement steps back.',
          `${control} activates Rewind immediately when enough history exists.`,
          shared,
        ].join('\n\n');
    }
  }

  private buildCardCollectionCards(rect: UiRect): void {
    const collection = this.scene.getCardCollectionForMenu();
    const owned = CARD_DEFINITIONS.map((card) => ({
      card,
      count: Number(collection[card.id] ?? 0),
    })).filter((entry) => entry.count > 0);
    const content = insetRect(rect, 14);
    addUiText(this.scene, this.structuredContainer, content.x, content.y, 'CARDS', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    let y = content.y + 30;
    if (owned.length === 0) {
      addUiText(
        this.scene,
        this.structuredContainer,
        content.x,
        y,
        i18n.getFeatureString('noCardsOwned'),
        {
          color: uiColors.textMuted,
          fontSize: '13px',
        },
      );
    }
    for (const { card, count } of owned.slice(0, 8)) {
      const cardRect: UiRect = { x: content.x, y, width: content.width, height: 42 };
      drawUiCard(this.structuredGraphics, {
        rect: cardRect,
        fill: uiColors.panelBgInset,
        stroke: uiColors.accentGear,
        alpha: 0.62,
        strokeAlpha: 0.58,
      });
      addUiText(this.scene, this.structuredContainer, cardRect.x + 10, cardRect.y + 7, card.name, {
        color: uiColors.textPrimary,
        fontSize: '12px',
      });
      addUiText(
        this.scene,
        this.structuredContainer,
        cardRect.x + 10,
        cardRect.y + 24,
        `${card.suit} // ${card.chips} chips // ${card.rarity}`,
        { color: uiColors.textMuted, fontSize: '10px' },
      );
      addUiBadge(
        this.scene,
        this.structuredContainer,
        this.structuredGraphics,
        { x: cardRect.x + cardRect.width - 58, y: cardRect.y + 11, width: 46, height: 18 },
        `x${count}`,
        uiColors.accentGear,
        uiColors.accentGear,
      );
      y += 48;
    }
    this.setStructuredContentHeight(content, y);
    this.detailTitle.setText(i18n.getFeatureString('cardDetailCollection')).setVisible(true);
    this.detailSubtitle.setText('Collection').setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    this.detailBody.setText(i18n.getFeatureString('cardCollectionInfo')).setVisible(true);
  }

  private buildQuestCards(rect: UiRect): void {
    const activeIds = new Set(this.scene.activeQuests.map((quest) => quest.id));
    const completedIds = new Set(this.scene.completedQuests);
    const tracked = this.scene.getActiveQuestMarkerQuestId();
    const quests = this.scene
      .getAcceptedQuestList()
      .sort(
        (a, b) =>
          Number(activeIds.has(b.id)) - Number(activeIds.has(a.id)) ||
          Number(completedIds.has(a.id)) - Number(completedIds.has(b.id)),
      );
    const selected =
      quests.find((quest) => quest.id === this.selectedQuestId) ??
      quests.find((quest) => quest.id === tracked) ??
      quests[0];
    this.selectedQuestId = selected?.id;
    const content = insetRect(rect, 14);
    let y = content.y;
    const heading = (label: string) => {
      addUiText(this.scene, this.structuredContainer, content.x, y, label, {
        color: uiColors.textPrimary,
        fontSize: '13px',
        fontStyle: 'bold',
      });
      y += 24;
    };
    const groups = [
      { label: 'ACTIVE', items: quests.filter((quest) => activeIds.has(quest.id)) },
      { label: 'COMPLETED', items: quests.filter((quest) => completedIds.has(quest.id)) },
      {
        label: 'INACTIVE / FAILED',
        items: quests.filter((quest) => !activeIds.has(quest.id) && !completedIds.has(quest.id)),
      },
    ];
    if (!quests.length) heading(i18n.getFeatureString('noAcceptedQuests'));
    for (const group of groups) {
      if (!group.items.length) continue;
      heading(group.label + ' (' + group.items.length + ')');
      for (const quest of group.items) {
        const name = i18n.getQuestString(quest.id)?.label ?? quest.label;
        const card: UiRect = { x: content.x, y, width: content.width, height: 42 };
        drawUiCard(this.structuredGraphics, {
          rect: card,
          fill: uiColors.panelBgInset,
          stroke: uiColors.accentWorld,
          alpha: selected?.id === quest.id ? 0.96 : 0.62,
          strokeAlpha: selected?.id === quest.id ? 1 : 0.45,
        });
        addUiText(
          this.scene,
          this.structuredContainer,
          card.x + 10,
          card.y + 8,
          (tracked === quest.id ? '[*] ' : completedIds.has(quest.id) ? '[x] ' : '') + name,
          {
            color: uiColors.textPrimary,
            fontSize: '12px',
            fontStyle: 'bold',
            wordWrapWidth: card.width - 20,
          },
        );
        this.addStructuredZone(card, () => {
          this.selectedQuestId = quest.id;
          if (activeIds.has(quest.id)) {
            this.scene.setActiveQuestMarkerQuestId(tracked === quest.id ? '' : quest.id);
          }
          this.refresh();
        });
        y += 50;
      }
      y += 8;
    }
    this.setStructuredContentHeight(content, y);
    this.detailTitle
      .setText(selected ? (i18n.getQuestString(selected.id)?.label ?? selected.label) : 'Quests')
      .setVisible(true);
    this.detailSubtitle
      .setText(
        selected
          ? questJournalCategory(selected.id) +
              ' | ' +
              (completedIds.has(selected.id)
                ? 'Completed'
                : activeIds.has(selected.id)
                  ? tracked === selected.id
                    ? 'Active | Tracked'
                    : 'Active'
                  : 'Inactive / failed')
          : 'Accepted tasks',
      )
      .setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    const origin = selected
      ? this.scene.getFlag<{ name?: string; roomId?: string }>('quest.giver.' + selected.id)
      : undefined;
    const subtasks = selected ? this.scene.getQuestSubtasks(selected.id) : [];
    const objectives = selected ? this.scene.getQuestObjectiveSummaries(selected.id) : [];
    this.detailBody
      .setText(
        selected
          ? [
              ...(origin?.name
                ? ['From: ' + origin.name + (origin.roomId ? ' (' + origin.roomId + ')' : '')]
                : []),
              ...(this.scene.getFlag<number>('quest.bounty.count.' + selected.id)
                ? [
                    'Contracts completed: ' +
                      this.scene.getFlag<number>('quest.bounty.count.' + selected.id),
                  ]
                : []),
              i18n.getQuestString(selected.id)?.description ?? selected.description,
              ...subtasks,
              ...(questRewardPreview(selected.id)
                ? ['Reward: ' + questRewardPreview(selected.id)]
                : []),
              ...objectives.map((objective) => this.formatQuestObjective(objective)),
              ...(activeIds.has(selected.id)
                ? [
                    objectives.length
                      ? 'Click card to toggle map tracking.'
                      : 'No fixed destination. Click card to toggle HUD tracking.',
                  ]
                : []),
            ].join('\n\n')
          : 'Accept work from NPCs or notice boards to begin.',
      )
      .setVisible(true);
  }

  private buildDatingCards(rect: UiRect): void {
    const views = this.handlers.getDatingView?.() ?? [];
    const content = insetRect(rect, 14);
    addUiText(this.scene, this.structuredContainer, content.x, content.y, 'DATING', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    let y = content.y + 30;
    if (views.length === 0) {
      addUiText(
        this.scene,
        this.structuredContainer,
        content.x,
        y,
        i18n.getFeatureString('noActiveRelationships'),
        {
          color: uiColors.textMuted,
          fontSize: '13px',
        },
      );
    }
    for (const view of views.slice(0, 5)) {
      const card: UiRect = { x: content.x, y, width: content.width, height: 58 };
      drawUiCard(this.structuredGraphics, {
        rect: card,
        fill: uiColors.panelBgInset,
        stroke: uiColors.accentSocial,
        alpha: 0.62,
        strokeAlpha: 0.58,
      });
      addUiText(this.scene, this.structuredContainer, card.x + 10, card.y + 8, view.displayName, {
        color: uiColors.textPrimary,
        fontSize: '12px',
        fontStyle: 'bold',
      });
      addUiText(
        this.scene,
        this.structuredContainer,
        card.x + 10,
        card.y + 28,
        `Aff ${view.affection} // Trust ${view.trust} // Jealousy ${view.jealousy}`,
        { color: uiColors.textMuted, fontSize: '10px' },
      );
      y += 66;
    }
    this.setStructuredContentHeight(content, y);
    this.detailTitle.setText(i18n.getFeatureString('datingTitle')).setVisible(true);
    this.detailSubtitle.setText(i18n.getFeatureString('detailRelationships')).setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    this.detailBody
      .setText('Relationships appear here after opt-in romance choices.')
      .setVisible(true);
  }

  private buildPeopleCards(rect: UiRect): void {
    const views = filterActors(this.handlers.getPeopleView?.() ?? [], this.peopleSearch.query);
    const content = insetRect(rect, 14);
    addUiText(this.scene, this.structuredContainer, content.x, content.y, 'PEOPLE', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    addUiText(
      this.scene,
      this.structuredContainer,
      content.x,
      content.y + 18,
      this.peopleSearch.query
        ? `Search: ${JSON.stringify(this.peopleSearch.query)}`
        : 'Type to search people by name, faction, role, or memory.',
      { color: uiColors.textMuted, fontSize: '11px' },
    );
    let y = content.y + 44;
    if (views.length === 0) {
      addUiText(this.scene, this.structuredContainer, content.x, y, 'No people known yet.', {
        color: uiColors.textMuted,
        fontSize: '13px',
      });
    }
    for (const view of views.slice(0, 30)) {
      const details = [
        view.faction ? `Faction: ${view.faction}` : '',
        view.memories[0] ? `Remembers: ${view.memories[0]}` : '',
        view.knownFacts[0] ? `Knows: ${view.knownFacts[0]}` : '',
      ].filter(Boolean);
      const cardHeight = details.length > 0 ? 64 : 48;
      const card: UiRect = { x: content.x, y, width: content.width, height: cardHeight };
      drawUiCard(this.structuredGraphics, {
        rect: card,
        fill: uiColors.panelBgInset,
        stroke: uiColors.accentWorld,
        alpha: 0.62,
        strokeAlpha: 0.58,
      });
      addUiText(this.scene, this.structuredContainer, card.x + 10, card.y + 7, view.name, {
        color: uiColors.textPrimary,
        fontSize: '12px',
      });
      addUiText(
        this.scene,
        this.structuredContainer,
        card.x + 10,
        card.y + 25,
        `${view.role} // ${view.mood}`,
        {
          color: uiColors.textMuted,
          fontSize: '10px',
        },
      );
      if (details.length > 0) {
        addUiText(
          this.scene,
          this.structuredContainer,
          card.x + 10,
          card.y + 42,
          details.join(' // '),
          {
            color: '#7895b4',
            fontSize: '9px',
            wordWrapWidth: card.width - 20,
          },
        );
      }
      y += cardHeight + 6;
    }
    this.setStructuredContentHeight(content, y);
    this.detailTitle.setText(i18n.getFeatureString('peopleTitle')).setVisible(true);
    this.detailSubtitle.setText(i18n.getFeatureString('detailActorJournal')).setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    this.detailBody
      .setText('NPC memories, social ties, reveals, and mood summaries.')
      .setVisible(true);
  }

  private buildCompanionCards(rect: UiRect): void {
    const companions = this.handlers.getAnimalCompanionView?.() ?? [];
    const content = insetRect(rect, 14);
    addUiText(this.scene, this.structuredContainer, content.x, content.y, 'COMPANION HERD', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    addUiText(
      this.scene,
      this.structuredContainer,
      content.x + content.width,
      content.y + 2,
      `${companions.length}/5`,
      { color: '#ffbdfd', fontSize: '10px', align: 'right' },
    );
    let y = content.y + 30;
    if (companions.length === 0) {
      addUiText(
        this.scene,
        this.structuredContainer,
        content.x,
        y,
        'No companions yet.\nApproach foxes, deer, jackalopes, wolves, or coyotes with the required rope or lead.',
        {
          color: uiColors.textMuted,
          fontSize: '12px',
          wordWrapWidth: content.width,
        },
      );
      y += 70;
    }

    for (const companion of companions) {
      const card: UiRect = { x: content.x, y, width: content.width, height: 82 };
      drawUiCard(this.structuredGraphics, {
        rect: card,
        fill: uiColors.panelBgInset,
        stroke: companion.bond >= 20 ? uiColors.accentArcana : uiColors.accentSocial,
        alpha: 0.68,
        strokeAlpha: 0.75,
      });
      addUiText(
        this.scene,
        this.structuredContainer,
        card.x + 10,
        card.y + 8,
        `${companion.name.toUpperCase()} // ${companion.bondTier}`,
        { color: uiColors.textPrimary, fontSize: '11px', fontStyle: 'bold' },
      );
      const progress = companion.nextBondAt
        ? `Bond ${companion.bond}/${companion.nextBondAt}`
        : `Bond ${companion.bond} MAX`;
      addUiText(
        this.scene,
        this.structuredContainer,
        card.x + 10,
        card.y + 30,
        `${progress} // Fed ${companion.timesFed} // Hunting +${companion.huntingBonusPercent}%`,
        { color: uiColors.textMuted, fontSize: '9px' },
      );
      addUiButton(this.scene, this.structuredContainer, this.structuredGraphics, {
        id: `feed-companion:${companion.id}`,
        rect: { x: card.x + 10, y: card.y + 52, width: 112, height: 22 },
        label: 'Feed',
        enabled: true,
        fill: uiColors.accentSocial,
        stroke: uiColors.accentSocial,
        disabledFill: uiColors.panelBgSecondary,
        disabledStroke: uiColors.panelBorderMuted,
        onClick: () => {
          this.handlers.onFeedAnimalCompanion?.(companion.id);
          this.buildStructuredTabContent('companions');
          this.structuredScrollScheduler.markBuilt(this.getStructuredScrollOffset());
        },
      });
      addUiButton(this.scene, this.structuredContainer, this.structuredGraphics, {
        id: `release-companion:${companion.id}`,
        rect: { x: card.x + 130, y: card.y + 52, width: 112, height: 22 },
        label: 'Release',
        enabled: true,
        fill: uiColors.warning,
        stroke: uiColors.warning,
        disabledFill: uiColors.panelBgSecondary,
        disabledStroke: uiColors.panelBorderMuted,
        onClick: () => {
          this.handlers.onReleaseAnimalCompanion?.(companion.id);
          this.buildStructuredTabContent('companions');
          this.structuredScrollScheduler.markBuilt(this.getStructuredScrollOffset());
        },
      });
      y += 88;
    }
    this.setStructuredContentHeight(content, y);
    this.detailTitle.setText('Companion Herd').setVisible(true);
    this.detailSubtitle.setText('Tame, feed, bond, and hunt together').setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    this.detailBody
      .setText(
        'Tamed animals follow between rooms. Feeding raises bond tiers; stronger bonds increase animal-drop chances for the entire herd.',
      )
      .setVisible(true);
  }

  private buildArtifactCards(rect: UiRect): void {
    const artifacts = this.handlers.getArtifactView?.() ?? [];
    const content = insetRect(rect, 14);
    addUiText(this.scene, this.structuredContainer, content.x, content.y, 'ARTIFACTS', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    let y = content.y + 30;
    if (artifacts.length === 0) {
      addUiText(
        this.scene,
        this.structuredContainer,
        content.x,
        y,
        i18n.getFeatureString('noArtifactsRecovery'),
        {
          color: uiColors.textMuted,
          fontSize: '13px',
        },
      );
    }
    for (const artifact of artifacts.slice(0, 6)) {
      const card: UiRect = { x: content.x, y, width: content.width, height: 52 };
      drawUiCard(this.structuredGraphics, {
        rect: card,
        fill: uiColors.panelBgInset,
        stroke: uiColors.accentExploration,
        alpha: 0.62,
        strokeAlpha: 0.58,
      });
      addUiText(
        this.scene,
        this.structuredContainer,
        card.x + 10,
        card.y + 7,
        `${artifact.icon} ${artifact.name}`,
        {
          color: uiColors.textPrimary,
          fontSize: '12px',
        },
      );
      addUiText(
        this.scene,
        this.structuredContainer,
        card.x + 10,
        card.y + 25,
        artifact.description,
        {
          color: uiColors.textMuted,
          fontSize: '10px',
          wordWrapWidth: card.width - 20,
        },
      );
      y += 60;
    }
    this.setStructuredContentHeight(content, y);
    this.detailTitle.setText(i18n.getFeatureString('artifactsTitle')).setVisible(true);
    this.detailSubtitle.setText(i18n.getFeatureString('detailRunModifiers')).setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    this.detailBody
      .setText('Passive run modifiers recovered from Moleman excavation caches.')
      .setVisible(true);
  }

  private buildLineCards(rect: UiRect, title: string, lines: readonly string[]): void {
    const content = insetRect(rect, 14);
    addUiText(this.scene, this.structuredContainer, content.x, content.y, title, {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    let y = content.y + 30;
    const usableLines = lines.length > 0 ? lines : ['No data available.'];
    for (const line of usableLines.slice(0, 10)) {
      const card: UiRect = { x: content.x, y, width: content.width, height: 34 };
      drawUiCard(this.structuredGraphics, {
        rect: card,
        fill: uiColors.panelBgInset,
        stroke: TAB_ACCENTS[this.activePrimaryTab],
        alpha: 0.56,
        strokeAlpha: 0.5,
      });
      addUiText(this.scene, this.structuredContainer, card.x + 10, card.y + 9, line, {
        color: uiColors.textSecondary,
        fontSize: '11px',
        wordWrapWidth: card.width - 20,
      });
      y += 40;
    }
    this.setStructuredContentHeight(content, y);
  }

  private buildAtmospherePanel(rect: UiRect, view: ResolvedAtmosphereView | undefined): void {
    const content = insetRect(rect, 14);
    addUiText(this.scene, this.structuredContainer, content.x, content.y, 'ATMOSPHERE', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    if (!view) {
      this.buildLineCards(rect, 'ATMOSPHERE', ['Atmosphere data is unavailable.']);
      return;
    }

    const clockTop = content.y + 30;
    const clockCardHeight = 132;
    const gap = 10;
    const clockWidth = Math.floor((content.width - gap) / 2);
    const dayRect: UiRect = {
      x: content.x,
      y: clockTop,
      width: clockWidth,
      height: clockCardHeight,
    };
    const seasonRect: UiRect = {
      x: content.x + clockWidth + gap,
      y: clockTop,
      width: content.width - clockWidth - gap,
      height: clockCardHeight,
    };
    this.drawAtmosphereClockCard(dayRect, 'DAY CLOCK', this.getDayClockProgress(view), [
      { angle: -90, label: 'Dawn', color: 0xffc9a0 },
      { angle: 0, label: 'Day', color: 0xfff3a8 },
      { angle: 90, label: 'Dusk', color: 0xff9f6e },
      { angle: 180, label: 'Night', color: 0x9ad1ff },
    ]);
    this.drawAtmosphereClockCard(seasonRect, 'SEASON CLOCK', this.getSeasonClockProgress(view), [
      { angle: -90, label: 'Spring', color: 0x8ff0a4 },
      { angle: 0, label: 'Summer', color: 0xffd166 },
      { angle: 90, label: 'Autumn', color: 0xff9f6e },
      { angle: 180, label: 'Winter', color: 0x9ad1ff },
    ]);

    const state = view.state;
    addUiText(
      this.scene,
      this.structuredContainer,
      dayRect.x + 12,
      dayRect.y + dayRect.height - 24,
      view.playerSummary.timeLabel,
      { color: uiColors.textPrimary, fontSize: '12px', fontStyle: 'bold' },
    );
    addUiText(
      this.scene,
      this.structuredContainer,
      seasonRect.x + 12,
      seasonRect.y + seasonRect.height - 24,
      `Day ${state.worldDay + 1} / ${view.playerSummary.seasonLabel}`,
      { color: uiColors.textPrimary, fontSize: '12px', fontStyle: 'bold' },
    );

    const weatherRect: UiRect = {
      x: content.x,
      y: clockTop + clockCardHeight + 10,
      width: content.width,
      height: 78,
    };
    this.drawAtmosphereWeatherCard(weatherRect, view);

    let y = weatherRect.y + weatherRect.height + 14;
    for (const line of this.formatAtmosphereInfo(view)) {
      const card: UiRect = { x: content.x, y, width: content.width, height: 34 };
      drawUiCard(this.structuredGraphics, {
        rect: card,
        fill: uiColors.panelBgInset,
        stroke: TAB_ACCENTS[this.activePrimaryTab],
        alpha: 0.56,
        strokeAlpha: 0.5,
      });
      addUiText(this.scene, this.structuredContainer, card.x + 10, card.y + 9, line, {
        color: uiColors.textSecondary,
        fontSize: '11px',
        wordWrapWidth: card.width - 20,
      });
      y += 40;
    }
    this.setStructuredContentHeight(content, y);
    this.detailTitle.setText('Atmosphere').setVisible(true);
    this.detailSubtitle
      .setText(view.sheltered ? 'Sheltered room' : 'Live world weather')
      .setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    this.detailBody
      .setText(
        view.sheltered
          ? 'This room is an interior or cave instance, so direct sky weather does not render here.'
          : 'Global weather rolls through the world, then the current biome translates it into a local visual.',
      )
      .setVisible(true);
  }

  private drawAtmosphereClockCard(
    rect: UiRect,
    title: string,
    progress: number,
    markers: readonly { angle: number; label: string; color: number }[],
  ): void {
    drawUiCard(this.structuredGraphics, {
      rect,
      fill: uiColors.panelBgInset,
      stroke: TAB_ACCENTS[this.activePrimaryTab],
      alpha: 0.66,
      strokeAlpha: 0.55,
    });
    addUiText(this.scene, this.structuredContainer, rect.x + 10, rect.y + 8, title, {
      color: uiColors.textPrimary,
      fontSize: '11px',
      fontStyle: 'bold',
    });
    const cx = rect.x + rect.width / 2;
    const cy = rect.y + 66;
    const radius = 36;
    this.structuredGraphics.fillStyle(0x071022, 0.9).fillCircle(cx, cy, radius + 6);
    this.structuredGraphics
      .lineStyle(2, TAB_ACCENTS[this.activePrimaryTab], 0.75)
      .strokeCircle(cx, cy, radius + 6);
    for (const marker of markers) {
      const radians = Phaser.Math.DegToRad(marker.angle);
      const mx = cx + Math.cos(radians) * radius;
      const my = cy + Math.sin(radians) * radius;
      this.structuredGraphics.fillStyle(marker.color, 0.9).fillCircle(mx, my, 4);
    }
    const handAngle = progress * Math.PI * 2 - Math.PI / 2;
    const hx = cx + Math.cos(handAngle) * (radius - 4);
    const hy = cy + Math.sin(handAngle) * (radius - 4);
    this.structuredGraphics.lineStyle(3, 0xfff3a8, 0.95).lineBetween(cx, cy, hx, hy);
    this.structuredGraphics.fillStyle(0xfff3a8, 1).fillCircle(cx, cy, 4);
  }

  private drawAtmosphereWeatherCard(rect: UiRect, view: ResolvedAtmosphereView): void {
    drawUiCard(this.structuredGraphics, {
      rect,
      fill: uiColors.panelBgInset,
      stroke: TAB_ACCENTS[this.activePrimaryTab],
      alpha: 0.66,
      strokeAlpha: 0.55,
    });
    addUiText(this.scene, this.structuredContainer, rect.x + 10, rect.y + 8, 'SKY', {
      color: uiColors.textPrimary,
      fontSize: '11px',
      fontStyle: 'bold',
    });
    const iconRect = { x: rect.x + 12, y: rect.y + 24, width: 44, height: 42 };
    this.drawWeatherIcon(view.weatherIcon, iconRect);
    addUiText(
      this.scene,
      this.structuredContainer,
      rect.x + 66,
      rect.y + 26,
      view.playerSummary.skyLabel,
      { color: uiColors.textPrimary, fontSize: '13px', fontStyle: 'bold' },
    );
    addUiText(
      this.scene,
      this.structuredContainer,
      rect.x + 66,
      rect.y + 45,
      `${view.playerSummary.localLabel} · ${view.playerSummary.lightLabel}`,
      { color: uiColors.textSecondary, fontSize: '11px', wordWrapWidth: rect.width - 80 },
    );
  }

  private drawWeatherIcon(
    icon: ResolvedAtmosphereView['weatherIcon'],
    rect: { x: number; y: number; width: number; height: number },
  ): void {
    const g = this.structuredGraphics;
    const cx = rect.x + rect.width / 2;
    const cy = rect.y + rect.height / 2;
    const cloud = (color = 0xbfd8e8) => {
      g.fillStyle(color, 0.95).fillCircle(cx - 9, cy, 9);
      g.fillStyle(color, 0.95).fillCircle(cx, cy - 5, 11);
      g.fillStyle(color, 0.95).fillCircle(cx + 11, cy, 8);
      g.fillStyle(color, 0.95).fillRoundedRect(cx - 18, cy, 36, 10, 3);
    };
    const rain = (color = 0x7ed6ff) => {
      g.lineStyle(2, color, 0.9);
      for (let i = 0; i < 4; i++) {
        const x = rect.x + 10 + i * 8;
        g.lineBetween(x, rect.y + 30, x - 4, rect.y + 40);
      }
    };
    if (icon === 'sunny') {
      g.fillStyle(0xffd166, 1).fillCircle(cx, cy, 11);
      g.lineStyle(2, 0xfff3a8, 0.9);
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8;
        g.lineBetween(
          cx + Math.cos(a) * 15,
          cy + Math.sin(a) * 15,
          cx + Math.cos(a) * 20,
          cy + Math.sin(a) * 20,
        );
      }
      return;
    }
    if (icon === 'clear-night') {
      g.fillStyle(0xdde8ff, 0.95).fillCircle(cx - 2, cy, 12);
      g.fillStyle(0x071022, 1).fillCircle(cx + 4, cy - 2, 12);
      g.fillStyle(0xfff3a8, 1).fillCircle(rect.x + 34, rect.y + 10, 2);
      return;
    }
    if (icon === 'storm' || icon === 'rain' || icon === 'neon-rain' || icon === 'oil-rain') {
      cloud(icon === 'oil-rain' ? 0x313031 : 0xbfd8e8);
      rain(icon === 'neon-rain' ? 0xff4fd8 : icon === 'oil-rain' ? 0xd28b45 : 0x7ed6ff);
      if (icon === 'storm') {
        g.fillStyle(0xfff3a8, 1);
        g.fillTriangle(cx + 2, cy + 10, cx - 4, cy + 27, cx + 8, cy + 18);
      }
      return;
    }
    if (icon === 'fog') {
      g.lineStyle(3, 0xcfe1ec, 0.85);
      for (let i = 0; i < 4; i++)
        g.lineBetween(
          rect.x + 5,
          rect.y + 12 + i * 8,
          rect.x + rect.width - 5,
          rect.y + 12 + i * 8,
        );
      return;
    }
    if (icon === 'heatwave' || icon === 'steam') {
      g.lineStyle(2, icon === 'steam' ? 0xffd4b8 : 0xff9f6e, 0.9);
      for (let i = 0; i < 4; i++) {
        const x = rect.x + 10 + i * 8;
        g.beginPath();
        g.moveTo(x, rect.y + 34);
        g.lineTo(x + 4, rect.y + 24);
        g.lineTo(x, rect.y + 14);
        g.stroke();
      }
      return;
    }
    if (icon === 'snow' || icon === 'whiteout' || icon === 'coldfront') {
      cloud(0xe8f7ff);
      g.fillStyle(0xf4fbff, 1);
      for (let i = 0; i < 5; i++) g.fillCircle(rect.x + 8 + i * 7, rect.y + 34 + (i % 2) * 4, 2);
      return;
    }
    if (icon === 'dry-lightning' || icon === 'eclipse' || icon === 'blood-moon') {
      g.fillStyle(
        icon === 'blood-moon' ? 0xa3152b : icon === 'eclipse' ? 0x11131a : 0xfff3a8,
        1,
      ).fillCircle(cx, cy, 14);
      if (icon === 'dry-lightning') g.fillTriangle(cx + 2, cy - 14, cx - 6, cy + 8, cx + 8, cy + 2);
      return;
    }
    if (icon === 'aurora' || icon === 'meteor-shower') {
      g.lineStyle(3, icon === 'aurora' ? 0x8ffff2 : 0xfff3a8, 0.9);
      for (let i = 0; i < 3; i++)
        g.lineBetween(rect.x + 6, rect.y + 14 + i * 9, rect.x + rect.width - 8, rect.y + 8 + i * 8);
      return;
    }
    cloud();
  }

  private buildCheatsCards(rect: UiRect): void {
    const content = insetRect(rect, 14);
    addUiText(this.scene, this.structuredContainer, content.x, content.y, 'CHEATS', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });

    const cardWidth = content.width - 80; // Reserve space for enable button
    let y = content.y + 30 - this.getStructuredScrollOffset();

    const grouped = getCheatsByCategory();
    for (const category of grouped.keys()) {
      const cheats = grouped.get(category)!;
      if (cheats.length === 0) continue;

      // Category section header
      addUiText(
        this.scene,
        this.structuredContainer,
        content.x + 6,
        y,
        getCategoryLabel(category),
        {
          color: uiColors.textPrimary,
          fontSize: '11px',
          fontStyle: 'bold',
        },
      );
      y += 18;

      for (const cheat of cheats) {
        const card: UiRect = { x: content.x, y, width: content.width, height: 30 };
        drawUiCard(this.structuredGraphics, {
          rect: card,
          fill: uiColors.panelBgInset,
          stroke: TAB_ACCENTS[this.activePrimaryTab],
          alpha: 0.56,
          strokeAlpha: 0.5,
        });
        addUiText(this.scene, this.structuredContainer, card.x + 10, card.y + 7, cheat.name, {
          color: uiColors.textPrimary,
          fontSize: '12px',
          fontStyle: 'bold',
        });
        addUiText(
          this.scene,
          this.structuredContainer,
          card.x + 10,
          card.y + 20,
          cheat.description,
          {
            color: uiColors.textSecondary,
            fontSize: '10px',
            wordWrapWidth: cardWidth - 20,
          },
        );

        // Card click zone (only the left portion, button area excluded)
        const zoneWidth = card.width - 72;
        const zone = this.scene.add
          .zone(card.x, card.y, zoneWidth, card.height)
          .setOrigin(0, 0)
          .setInteractive({ useHandCursor: true });
        zone.on('pointerdown', () => {
          this.announce(`Cheat: ${cheat.name}`, '#9ad1ff', 1600);
          this.detailTitle.setText(cheat.name).setVisible(true);
          this.detailSubtitle.setText('Cheat Code').setVisible(true);
          this.detailRankText.setText(cheat.code).setVisible(true);
          this.detailBody.setText(cheat.description).setVisible(true);
          this.detailBody.setColor(uiColors.textPrimary);
        });
        this.structuredContainer.add(zone);

        // Enable button on the right side of each card
        const btnX = card.x + zoneWidth;
        const btnRect: UiRect = { x: btnX, y: card.y + 2, width: 64, height: 26 };
        addUiButton(this.scene, this.structuredContainer, this.structuredGraphics, {
          id: `cheat-${cheat.primaryCode}`,
          rect: btnRect,
          label: 'Enable',
          enabled: true,
          fill: uiColors.success,
          stroke: uiColors.success,
          disabledFill: uiColors.disabled,
          disabledStroke: uiColors.locked,
          textColor: '#ffffff',
          disabledTextColor: uiColors.textMuted,
          onClick: () => {
            const result = this.scene.applyCheatCode(cheat.primaryCode);
            this.announce(result.message, result.color, 2000);
            this.detailTitle.setText(cheat.name).setVisible(true);
            this.detailSubtitle.setText('Cheat Code').setVisible(true);
            this.detailRankText.setText(cheat.code).setVisible(true);
            this.detailBody.setText(result.message).setVisible(true);
            this.detailBody.setColor(result.color);
          },
        });
        y += 36;
      }

      y += 6; // Extra gap between categories
    }

    this.setStructuredContentHeight(content, y + 10);

    this.detailTitle.setText('Cheats').setVisible(true);
    this.detailSubtitle.setText('Click a cheat to view details.').setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    this.detailBody
      .setText('Press the Enable button to activate a cheat. Press Back to close.')
      .setVisible(true);
    this.detailBody.setColor(uiColors.textPrimary);
  }

  private buildControlsCards(rect: UiRect): void {
    const content = insetRect(rect, 14);
    addUiText(this.scene, this.structuredContainer, content.x, content.y, 'CONTROLS', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    this.buildControlsModeButtons(content);

    const mode =
      INPUT_MODES.find((entry) => entry.id === this.activeControlsMode) ?? INPUT_MODES[0];
    addUiText(this.scene, this.structuredContainer, content.x, content.y + 46, mode.description, {
      color: uiColors.textSecondary,
      fontSize: '10px',
      wordWrapWidth: content.width - 8,
    });

    const categories: readonly ControlCategoryId[] = ['movement', 'actions', 'system'];
    let y = content.y + 72 - this.getStructuredScrollOffset();
    for (const category of categories) {
      y = this.buildControlsCategoryRows(content, y, this.activeControlsMode, category);
    }
    this.setStructuredContentHeight(content, y + this.getStructuredScrollOffset());

    this.detailTitle.setText('Controls').setVisible(true);
    this.detailSubtitle
      .setText(
        this.rebindingControlActionId
          ? this.activeControlsMode === 'controller'
            ? 'Press a controller button to bind'
            : 'Press a key to bind'
          : 'Custom bindings',
      )
      .setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    this.detailBody
      .setText(
        [
          'Move actions also cover arcade, fishing, and manual room movement.',
          'Confirm handles interaction and UI selection. Back closes screens and cancels minigames.',
          'Controller: A selects, B backs out, LB/RB move primary tabs, LT/RT move subtabs, Start opens menu.',
          'Inspect is intentionally contextual through hover, focus, or touch-hold.',
        ].join('\n\n'),
      )
      .setVisible(true);
  }

  private buildSettingsCards(rect: UiRect): void {
    const content = insetRect(rect, 14);
    const settings = loadPlayerSettings();
    addUiText(this.scene, this.structuredContainer, content.x, content.y, 'SETTINGS', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });
    const apply = (patch: Parameters<typeof updatePlayerSettings>[0]) => {
      updatePlayerSettings(patch);
      this.handlers.onPlayerSettingsChanged?.();
      this.refresh();
    };
    let y = content.y + 30 - this.getStructuredScrollOffset();
    const row = (label: string, action: () => void) => {
      const card: UiRect = { x: content.x, y, width: content.width, height: 40 };
      drawUiCard(this.structuredGraphics, {
        rect: card,
        fill: uiColors.panelBgInset,
        stroke: TAB_ACCENTS[this.activePrimaryTab],
        alpha: 0.56,
        strokeAlpha: 0.5,
      });
      addUiText(this.scene, this.structuredContainer, card.x + 10, card.y + 12, label, {
        color: uiColors.textPrimary,
        fontSize: '12px',
        wordWrapWidth: card.width - 20,
      });
      this.addStructuredZone(card, action);
      y += 46;
    };
    row(
      `Volume: ${Math.round(settings.masterVolume * 100)}%${settings.muted ? ' (muted)' : ''}  →  next`,
      () => apply({ masterVolume: nextCycledVolume(settings.masterVolume) }),
    );
    row(`Muted: ${settings.muted ? 'Yes' : 'No'}`, () => apply({ muted: !settings.muted }));
    row('Fullscreen: toggle', () => {
      if (typeof document !== 'undefined') void toggleDocumentFullscreen(document);
    });
    row(`Reduced motion (shake): ${settings.reducedMotion ? 'On' : 'Off'}`, () =>
      apply({ reducedMotion: !settings.reducedMotion }),
    );
    row(`Reduce screen flashes: ${settings.reduceFlash ? 'On' : 'Off'}`, () =>
      apply({ reduceFlash: !settings.reduceFlash }),
    );
    row(`Quest HUD: ${settings.showQuestHud ? 'On' : 'Off'}`, () =>
      apply({ showQuestHud: !settings.showQuestHud }),
    );
    row(`Minimap: ${settings.showMinimap ? 'On' : 'Off'} (needs unlock)`, () =>
      apply({ showMinimap: !settings.showMinimap }),
    );
    row(`Effects quality: ${settings.qualityPreset}  →  next`, () =>
      apply({ qualityPreset: cycleQualityPreset(settings.qualityPreset) }),
    );
    row(`Touch deck opacity: ${Math.round(settings.touchDeckOpacity * 100)}%  →  next`, () =>
      apply({ touchDeckOpacity: nextCycledTouchDeckOpacity(settings.touchDeckOpacity) }),
    );
    row('Reset all settings', () => {
      resetPlayerSettings();
      this.handlers.onPlayerSettingsChanged?.();
      this.refresh();
    });
    this.setStructuredContentHeight(content, y + this.getStructuredScrollOffset());
    this.detailTitle.setText('Settings').setVisible(true);
    this.detailSubtitle.setText('Saved across runs').setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    this.detailBody
      .setText(
        'Preferences are stored locally, not in the save file. Volume and the HUD toggles apply immediately; reduced motion and effects quality apply on the next shake, flash, or burst.',
      )
      .setVisible(true);
  }

  private buildCalendarPanel(rect: UiRect): void {
    const content = insetRect(rect, 14);
    const now = new Date();
    const baseMonthIndex = now.getFullYear() * 12 + now.getMonth();
    const monthIndex = baseMonthIndex + this.calendarMonthOffset;
    const year = Math.floor(monthIndex / 12);
    const month = ((monthIndex % 12) + 12) % 12;
    const monthNumber = month + 1;
    const monthLabel = MONTH_NAMES[month];
    const isCurrentMonth = this.calendarMonthOffset === 0;
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    addUiText(this.scene, this.structuredContainer, content.x, content.y, 'BIRTHDAY CALENDAR', {
      color: uiColors.textPrimary,
      fontSize: '14px',
      fontStyle: 'bold',
    });

    const navY = content.y + 24;
    const navWidth = 48;
    const prevRect: UiRect = { x: content.x, y: navY, width: navWidth, height: 24 };
    const nextRect: UiRect = {
      x: content.x + content.width - navWidth,
      y: navY,
      width: navWidth,
      height: 24,
    };
    drawUiCard(this.structuredGraphics, {
      rect: prevRect,
      fill: uiColors.panelBgInset,
      stroke: uiColors.accentSocial,
      alpha: 0.48,
      strokeAlpha: 0.5,
      radius: 6,
    });
    drawUiCard(this.structuredGraphics, {
      rect: nextRect,
      fill: uiColors.panelBgInset,
      stroke: uiColors.accentSocial,
      alpha: 0.48,
      strokeAlpha: 0.5,
      radius: 6,
    });
    addUiText(this.scene, this.structuredContainer, prevRect.x + navWidth / 2, navY + 6, '\u25c0', {
      align: 'center',
      color: uiColors.textSecondary,
      fontSize: '12px',
    }).setOrigin(0.5, 0);
    addUiText(this.scene, this.structuredContainer, nextRect.x + navWidth / 2, navY + 6, '\u25b6', {
      align: 'center',
      color: uiColors.textSecondary,
      fontSize: '12px',
    }).setOrigin(0.5, 0);
    addUiText(
      this.scene,
      this.structuredContainer,
      content.x + content.width / 2,
      navY + 6,
      `${monthLabel.toUpperCase()} ${year}`,
      { align: 'center', color: uiColors.textPrimary, fontSize: '12px', fontStyle: 'bold' },
    ).setOrigin(0.5, 0);
    this.addStructuredZone(prevRect, () => {
      this.calendarMonthOffset -= 1;
      this.calendarSelectedDay = null;
      this.refresh();
    });
    this.addStructuredZone(nextRect, () => {
      this.calendarMonthOffset += 1;
      this.calendarSelectedDay = null;
      this.refresh();
    });

    const gridTop = navY + 36;
    const gridGap = 3;
    const cellWidth = Math.floor((content.width - gridGap * 6) / 7);
    const cellHeight = 36;
    const weekdayLetters = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    for (let col = 0; col < 7; col += 1) {
      addUiText(
        this.scene,
        this.structuredContainer,
        content.x + col * (cellWidth + gridGap) + cellWidth / 2,
        gridTop,
        weekdayLetters[col],
        { align: 'center', color: uiColors.textMuted, fontSize: '10px', fontStyle: 'bold' },
      ).setOrigin(0.5, 0);
    }

    const rows = Math.ceil((firstWeekday + daysInMonth) / 7);
    let bottomY = gridTop + 16;
    for (let row = 0; row < rows; row += 1) {
      for (let col = 0; col < 7; col += 1) {
        const day = row * 7 + col - firstWeekday + 1;
        if (day < 1 || day > daysInMonth) {
          continue;
        }
        const x = content.x + col * (cellWidth + gridGap);
        const y = bottomY;
        const cellRect: UiRect = { x, y, width: cellWidth, height: cellHeight };
        const birthdays = getBirthdaysForDate(monthNumber, day);
        const isToday = isCurrentMonth && day === now.getDate();
        const isSelected = this.calendarSelectedDay === day;

        if (birthdays.length > 0) {
          drawUiCard(this.structuredGraphics, {
            rect: cellRect,
            fill: uiColors.accentSocial,
            stroke: isSelected ? uiColors.accentCore : uiColors.accentSocial,
            alpha: 0.3,
            strokeAlpha: isSelected ? 1 : 0.6,
            radius: 5,
          });
        } else if (isToday || isSelected) {
          drawUiCard(this.structuredGraphics, {
            rect: cellRect,
            fill: uiColors.panelBgInset,
            stroke: isToday ? uiColors.accentApples : uiColors.accentCore,
            alpha: 0.42,
            strokeAlpha: 0.9,
            radius: 5,
          });
        }

        addUiText(this.scene, this.structuredContainer, x + 5, y + 4, String(day), {
          color: isToday ? uiColors.valuePositive : uiColors.textSecondary,
          fontSize: '10px',
        });
        if (birthdays.length > 0) {
          addUiText(
            this.scene,
            this.structuredContainer,
            x + cellWidth / 2,
            y + 20,
            formatBirthdayCellNames(birthdays),
            { align: 'center', color: '#ffb3e6', fontSize: '8px', wordWrapWidth: cellWidth - 6 },
          ).setOrigin(0.5, 0);
        }

        this.addStructuredZone(cellRect, () => {
          this.calendarSelectedDay = isSelected ? null : day;
          this.refresh();
        });
      }
      bottomY += cellHeight + gridGap;
    }

    bottomY += 12;
    addUiText(
      this.scene,
      this.structuredContainer,
      content.x,
      bottomY,
      `BIRTHDAYS IN ${monthLabel.toUpperCase()}`,
      { color: uiColors.textPrimary, fontSize: '12px', fontStyle: 'bold' },
    );
    bottomY += 20;

    const monthBirthdays = BIRTHDAYS.filter((entry) => entry.month === monthNumber).sort(
      (a, b) => a.day - b.day,
    );
    if (monthBirthdays.length === 0) {
      addUiText(
        this.scene,
        this.structuredContainer,
        content.x,
        bottomY,
        'Nobody celebrates this month.',
        { color: uiColors.textMuted, fontSize: '10px' },
      );
      bottomY += 18;
    }
    for (const entry of monthBirthdays) {
      addUiText(
        this.scene,
        this.structuredContainer,
        content.x,
        bottomY,
        `${formatDateLabel(entry.month, entry.day)} \u2014 ${formatBirthdayNames(
          getBirthdaysForDate(entry.month, entry.day),
        )}`,
        { color: '#ffb3e6', fontSize: '10px' },
      );
      bottomY += 16;
    }

    bottomY += 8;
    addUiText(
      this.scene,
      this.structuredContainer,
      content.x,
      bottomY,
      `Today (${formatDateLabel(now.getMonth() + 1, now.getDate())}): ${formatBirthdayMessage(
        now.getMonth() + 1,
        now.getDate(),
      )}`,
      { color: uiColors.valueWarning, fontSize: '10px', wordWrapWidth: content.width - 8 },
    );
    bottomY += 26;

    this.setStructuredContentHeight(content, bottomY);

    this.detailTitle.setText('Calendar').setVisible(true);
    this.detailSubtitle.setText(`${monthLabel} ${year}`).setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    const selectedDay = this.calendarSelectedDay;
    let body: string;
    if (selectedDay !== null) {
      const selectedBirthdays = getBirthdaysForDate(monthNumber, selectedDay);
      body =
        selectedBirthdays.length > 0
          ? `${formatDateLabel(monthNumber, selectedDay)}: ${formatBirthdayNames(selectedBirthdays)}`
          : `${formatDateLabel(monthNumber, selectedDay)}: no birthdays, but the wise old snake still makes a wish.`;
    } else {
      body = `${formatBirthdayMessage(now.getMonth() + 1, now.getDate())}\n\nTap a day to inspect its birthdays. Pink cells celebrate the month; the green-outlined cell is today.`;
    }
    this.detailBody.setText(body).setVisible(true);
  }

  private buildControlsModeButtons(content: UiRect): void {
    const gap = 8;
    const resetWidth = 56;
    const modeWidth = Math.floor((content.width - resetWidth - gap * INPUT_MODES.length) / 3);
    let x = content.x;
    const y = content.y + 21;
    for (const mode of INPUT_MODES) {
      const active = mode.id === this.activeControlsMode;
      const rect: UiRect = { x, y, width: modeWidth, height: 26 };
      drawUiCard(this.structuredGraphics, {
        rect,
        fill: active ? TAB_ACCENTS.system : uiColors.panelBgInset,
        stroke: TAB_ACCENTS.system,
        alpha: active ? 0.76 : 0.52,
        strokeAlpha: active ? 0.88 : 0.42,
        radius: 6,
      });
      addUiText(
        this.scene,
        this.structuredContainer,
        rect.x + rect.width / 2,
        rect.y + 7,
        mode.label,
        {
          align: 'center',
          color: active ? uiColors.textPrimary : uiColors.textSecondary,
          fontSize: '10px',
          fontStyle: active ? 'bold' : 'normal',
        },
      ).setOrigin(0.5, 0);
      this.addStructuredZone(rect, () => {
        this.activeControlsMode = mode.id;
        this.rebindingControlActionId = null;
        this.scrollOffsets.controls = 0;
        this.refresh();
      });
      x += modeWidth + gap;
    }

    const resetRect: UiRect = { x, y, width: resetWidth, height: 26 };
    drawUiCard(this.structuredGraphics, {
      rect: resetRect,
      fill: uiColors.panelBgInset,
      stroke: uiColors.warning,
      alpha: 0.48,
      strokeAlpha: 0.5,
      radius: 6,
    });
    addUiText(
      this.scene,
      this.structuredContainer,
      resetRect.x + resetRect.width / 2,
      resetRect.y + 7,
      'Reset',
      {
        align: 'center',
        color: uiColors.textSecondary,
        fontSize: '10px',
      },
    ).setOrigin(0.5, 0);
    this.addStructuredZone(resetRect, () => {
      resetAllBindingsForMode(this.activeControlsMode);
      this.rebindingControlActionId = null;
      this.refresh();
    });
  }

  private buildControlsCategoryRows(
    content: UiRect,
    y: number,
    mode: InputModeId,
    category: ControlCategoryId,
  ): number {
    addUiText(
      this.scene,
      this.structuredContainer,
      content.x + 2,
      y,
      CONTROL_CATEGORIES[category].toUpperCase(),
      {
        color: uiColors.textMuted,
        fontSize: '10px',
        fontStyle: 'bold',
      },
    );
    let nextY = y + 18;
    for (const action of getControlActionsByCategory(category)) {
      const card: UiRect = { x: content.x, y: nextY, width: content.width, height: 42 };
      drawUiCard(this.structuredGraphics, {
        rect: card,
        fill: uiColors.panelBgPrimary,
        stroke: TAB_ACCENTS.system,
        alpha: 0.5,
        strokeAlpha: 0.38,
        radius: 6,
      });
      addUiText(this.scene, this.structuredContainer, card.x + 10, card.y + 7, action.label, {
        color: uiColors.textPrimary,
        fontSize: '11px',
        fontStyle: 'bold',
      });
      addUiText(
        this.scene,
        this.structuredContainer,
        card.x + 10,
        card.y + 22,
        action.description,
        {
          color: uiColors.textMuted,
          fontSize: '9px',
          wordWrapWidth: Math.floor(card.width * 0.42),
        },
      );
      const bindingLabel =
        this.rebindingControlActionId === action.id && mode === this.activeControlsMode
          ? mode === 'controller'
            ? 'Press any button...'
            : 'Press any key...'
          : formatBindingsForDisplay(getBindingsForMode(action.id, mode));
      addUiText(
        this.scene,
        this.structuredContainer,
        card.x + Math.floor(card.width * 0.47),
        card.y + 13,
        bindingLabel,
        {
          color: this.rebindingControlActionId === action.id ? '#fff3a8' : uiColors.textSecondary,
          fontSize: '10px',
          wordWrapWidth: Math.floor(card.width * 0.28),
        },
      );
      const canCapture = mode === 'keyboardMouse' || mode === 'controller';
      const bindRect: UiRect = {
        x: card.x + card.width - 92,
        y: card.y + 8,
        width: 46,
        height: 24,
      };
      const resetRect: UiRect = {
        x: card.x + card.width - 42,
        y: card.y + 8,
        width: 34,
        height: 24,
      };
      this.drawControlsActionButton(bindRect, canCapture ? 'Bind' : 'View', canCapture);
      this.drawControlsActionButton(resetRect, 'X', true);
      this.addStructuredZone(bindRect, () => {
        if (!canCapture) {
          this.announce(
            'Live capture for this mode is coming in a later input pass.',
            '#fff3a8',
            2200,
          );
          return;
        }
        this.rebindingControlActionId = action.id;
        this.refresh();
      });
      this.addStructuredZone(resetRect, () => {
        resetBindingsForMode(action.id, mode);
        if (this.rebindingControlActionId === action.id) {
          this.rebindingControlActionId = null;
        }
        this.refresh();
      });
      nextY += 48;
    }
    return nextY + 8;
  }

  private drawControlsActionButton(rect: UiRect, label: string, enabled: boolean): void {
    drawUiCard(this.structuredGraphics, {
      rect,
      fill: enabled ? uiColors.panelBgInset : uiColors.panelBgPrimary,
      stroke: enabled ? TAB_ACCENTS.system : uiColors.panelBorderMuted,
      alpha: enabled ? 0.72 : 0.42,
      strokeAlpha: enabled ? 0.58 : 0.28,
      radius: 5,
    });
    addUiText(this.scene, this.structuredContainer, rect.x + rect.width / 2, rect.y + 6, label, {
      align: 'center',
      color: enabled ? uiColors.textSecondary : uiColors.textMuted,
      fontSize: '9px',
    }).setOrigin(0.5, 0);
  }

  show(): void {
    if (this.visible) {
      return;
    }
    this.visible = true;
    this.container.setVisible(true);
    // Pop-in animation — starts slightly smaller and fades in
    this.container.setAlpha(0).setScale(0.94);
    this.scene.tweens.add({
      targets: this.container,
      alpha: 1,
      scale: 1,
      duration: 220,
      ease: 'Cubic.easeOut',
    });
    this.scene.time.delayedCall(0, () => this.container.setDepth(this.options.depth));
    this.clearPerkDetails(true);
    this.hoveredPerkId = null;
    this.refresh();
    this.updateSpotifyPanelVisibility();
    this.updateYouTubePanelVisibility();
    // Start background glints
    this.glintTimer?.remove(false);
    this.glintTimer = this.scene.time.addEvent({
      delay: 900,
      loop: true,
      callback: () => {
        const x = this.container.x + Phaser.Math.Between(40, this.options.width - 40);
        const y = this.container.y + Phaser.Math.Between(120, this.options.height - 80);
        (
          this.scene as unknown as Record<
            string,
            Record<string, (...args: unknown[]) => void> | undefined
          >
        ).juice?.uiSparkle?.(x, y);
      },
    });

    // Per-frame shell redraw for glow/shimmer animations
    this.scene.events.on('update', this.onShellUpdate, this);

    // Pointer-follow tick for hover tooltip
    if (this.hoverTip && !this.hoverTip.ticker) {
      this.hoverTip.ticker = this.scene.time.addEvent({
        delay: 16,
        loop: true,
        callback: () => this.updateHoverTipPosition(),
      });
    }
  }

  private onShellUpdate(): void {
    const started = performance.now();
    this.drawShellFrame();
    this.shellPerf.frames += 1;
    this.shellPerf.ms += performance.now() - started;
    this.flushCoalescedScrollRebuilds();
  }

  private updateSpotifyPanelVisibility(): void {
    if (!this.spotifyPanel) {
      return;
    }
    if (!this.visible || this.activeTab !== 'spotify') {
      this.spotifyPanel.hide();
      return;
    }
    const layout = this.getPauseMenuLayout();
    this.spotifyPanel.show({
      overlayX: this.overlayX,
      overlayY: this.overlayY,
      x: layout.main.x + 10,
      y: layout.main.y + 10,
      width: layout.main.width - 20,
      height: layout.main.height - 20,
    });
  }

  getPhoneYouTubeManager() {
    return this.youtubePanel?.getManager();
  }

  setPhoneYouTubeActive(active: boolean): void {
    this.youtubePhoneActive = active;
    if (!active) this.updateYouTubePanelVisibility();
  }

  private updateYouTubePanelVisibility(): void {
    if (!this.youtubePanel || this.youtubePhoneActive) {
      return;
    }
    if (!this.visible) {
      this.youtubePanel.showForGameplay();
      return;
    }
    if (this.activeTab !== 'youtube') {
      this.youtubePanel.hideForPauseMenu();
      return;
    }
    const layout = this.getPauseMenuLayout();
    this.youtubePanel.show({
      overlayX: this.overlayX,
      overlayY: this.overlayY,
      x: layout.main.x + 10,
      y: layout.main.y + 10,
      width: layout.main.width - 20,
      height: layout.main.height - 20,
    });
  }

  hide(): void {
    if (!this.visible) {
      return;
    }
    this.visible = false;
    // Fade-out then hide — shrinks slightly as it fades
    this.scene.tweens.add({
      targets: this.container,
      alpha: 0,
      scale: 0.96,
      duration: 160,
      ease: 'Cubic.easeIn',
      onComplete: () => {
        this.container.setVisible(false).setAlpha(1).setScale(1);
      },
    });
    this.hoveredPerkId = null;
    this.clearPerkDetails(true);
    this.clearDetailButton();
    this.glintTimer?.remove(false);
    this.glintTimer = undefined;
    this.scene.events.off('update', this.onShellUpdate, this);
    this.hideHoverTip();
    this.clearCustomizationHover();
    this.updateSpotifyPanelVisibility();
    this.updateYouTubePanelVisibility();
  }

  toggle(force?: boolean): void {
    if (force === true) {
      this.show();
      return;
    }
    if (force === false) {
      this.hide();
      return;
    }
    if (this.visible) {
      this.hide();
    } else {
      this.show();
    }
  }

  isVisible(): boolean {
    return this.visible;
  }

  getActiveTabId(): TabId {
    return this.activeTab;
  }

  isInventoryTabActive(): boolean {
    return (
      this.activeTab === 'items' || this.activeTab === 'equipment' || this.activeTab === 'inventory'
    );
  }

  showInventoryDetailsAtPointer(): boolean {
    if (
      !this.visible ||
      (this.activeTab !== 'items' &&
        this.activeTab !== 'equipment' &&
        this.activeTab !== 'inventory')
    ) {
      return false;
    }
    const pointer = this.scene.input.activePointer;
    if (!pointer) {
      return false;
    }
    if (this.activeTab === 'equipment') {
      return this.showInventoryItemDetails();
    }
    const index = this.getTextRowIndex(pointer, this.inventoryItemsText.y, this.inventoryItemsText);
    const id = this.inventoryIndex[index];
    if (!id || id.startsWith('unequip:')) {
      this.clearPerkDetails(true);
      return false;
    }
    this.selectedInventoryItemId = id;
    return this.showInventoryItemDetails();
  }

  announce(message: string, color = '#5dd6a2', duration = 2200): void {
    this.hintSticky = true;
    this.setFooterHints([]);
    this.hintText.setText(message);
    this.hintText.setVisible(true);
    this.hintText.setColor(color);
    this.hintTimer?.remove();
    this.hintTimer = this.scene.time.addEvent({
      delay: duration,
      callback: () => {
        this.hintSticky = false;
        this.updateDefaultHint(this.system.getStats());
      },
    });
  }

  showInventoryItemDetails(): boolean {
    if (!this.selectedInventoryItemId) {
      this.announce(i18n.getFeatureString('hintInspectItem'), '#9ad1ff', 2200);
      return false;
    }
    const item = getItem(this.selectedInventoryItemId);
    if (!item) {
      this.announce(i18n.getFeatureString('skillTreeUnknownItem'), '#ff6b6b', 1600);
      return false;
    }
    if (item.kind === 'equipment') {
      const equipped = this.scene.inventory.getEquipped(item.slot) === item.id;
      const actionHints = this.getInventoryActionHints(this.selectedInventoryItemId);
      this.detailTitle.setText(item.name ?? this.selectedInventoryItemId).setVisible(true);
      this.detailSubtitle
        .setText(`${this.formatSlotLabel(item.slot)} - ${equipped ? 'Equipped' : 'Owned'}`)
        .setVisible(true);
      this.detailRankText.setText('').setVisible(false);
      this.detailBody
        .setText(this.buildEquipmentDetailBody(item, equipped, actionHints))
        .setVisible(true);
      this.clearDetailButton();
      return true;
    }
    const lang = i18n.getCurrentLanguage();
    const flask = item.id === CANTEEN;
    const bottle = item.id === BOTTLE;
    const title = flask
      ? words(lang, 'Vault 34 Canteen', 'Cantimplora 34', 'Gourde 34')
      : bottle
        ? words(lang, 'Water bottle', 'Botella de agua', 'Bouteille d’eau')
        : item.name;
    const subtitle = flask
      ? words(lang, 'Legendary · Utility', 'Legendaria · Útil', 'Légendaire · Outil')
      : bottle
        ? words(lang, 'Drink', 'Bebida', 'Boisson')
        : 'Item';
    const body = flask
      ? words(
          lang,
          'Endless water. Carry it to sip below 70% hydration, or drink now for +30. No slot required.',
          'Agua infinita. Bebe automáticamente por debajo del 70% o toma +30 ahora. No ocupa ranura.',
          'Eau infinie. Boit sous 70 % ou rends 30 points maintenant. Aucun emplacement requis.',
        )
      : bottle
        ? words(
            lang,
            'Restores 60 hydration and relieves heat.',
            'Recupera 60 de hidratación y alivia el calor.',
            'Rend 60 points d’hydratation et apaise la chaleur.',
          )
        : [item.description ?? '', this.getInventoryActionHints(this.selectedInventoryItemId)]
            .filter(Boolean)
            .join('\n\n');

    this.detailTitle.setText(title).setVisible(true);
    this.detailSubtitle.setText(subtitle).setVisible(true);
    this.detailRankText.setText('').setVisible(false);
    this.detailBody.setText(body).setVisible(true);

    // Add a "Use" button for locator items.
    this.renderDetailUseButton();
    return true;
  }

  /** Render a clickable "Use" button at the bottom of the detail panel. */
  private renderDetailUseButton(): void {
    this.clearDetailButton();
    if (!this.selectedInventoryItemId) return;
    const item = getItem(this.selectedInventoryItemId);
    if (!item || item.kind === 'equipment') return;
    // Tools and seeds are actively usable; do not hide them behind the old J menu.
    if (
      item.id !== CANTEEN &&
      item.id !== BOTTLE &&
      !isLocatorItemId(item.id) &&
      !FARM_TOOLS.some((tool) => tool.id === item.id) &&
      !CROPS.some((crop) => crop.seedItemId === item.id)
    )
      return;

    const detailPanelX = this.detailPanel.x;
    const detailPanelY = this.detailPanel.y;
    const detailPanelWidth = this.detailPanel.width;
    const buttonY = detailPanelY + this.detailPanel.height - 36;
    const buttonX = detailPanelX + (detailPanelWidth - 160) / 2;
    const buttonWidth = 160;
    const buttonHeight = 28;

    // The left list is clipped to its viewport. Keep the detail control beside the detail text.
    const background = this.scene.add.graphics();
    background
      .fillStyle(uiColors.accentCore, 0.94)
      .fillRoundedRect(buttonX, buttonY, buttonWidth, buttonHeight, 6);
    const action =
      item.id === CANTEEN || item.id === BOTTLE
        ? words(i18n.getCurrentLanguage(), 'DRINK', 'BEBER', 'BOIRE')
        : 'USE';
    // Draw button label.
    const useLabel = this.scene.add
      .text(buttonX + buttonWidth / 2, buttonY + buttonHeight / 2, action, {
        fontFamily: 'monospace',
        fontSize: '13px',
        fontStyle: 'bold',
        color: '#101824',
        align: 'center',
      })
      .setOrigin(0.5, 0.5)
      .setDepth(35);
    const zone = this.scene.add
      .zone(buttonX, buttonY, buttonWidth, buttonHeight)
      .setOrigin(0, 0)
      .setInteractive({ useHandCursor: true })
      .setDepth(36);
    this.container.add([background, useLabel, zone]);
    zone.on('pointerdown', async () => {
      if (!this.selectedInventoryItemId) return;
      const result = await this.scene.useInventoryItem(this.selectedInventoryItemId);
      if (!(result.ok && this.selectedInventoryItemId === 'bomb')) {
        this.announce(result.message, result.color ?? (result.ok ? '#5dd6a2' : '#ff6b6b'), 2200);
      }
      this.refresh();
      this.showInventoryItemDetails();
    });
    this.detailButtonObjects = [background, useLabel, zone];
  }

  /** Remove the detail panel use button and its label. */
  private clearDetailButton(): void {
    for (const obj of this.detailButtonObjects) {
      obj.destroy();
    }
    this.detailButtonObjects = [];
  }

  private buildEquipmentDetailBody(
    item: EquipableItem,
    equipped: boolean,
    actionHints: string,
  ): string {
    const modifiers = this.getEquipmentModifierViews(item);
    const currentId = this.scene.inventory.getEquipped(item.slot);
    const current = currentId ? (getItem(currentId) as EquipableItem | undefined) : undefined;
    const currentModifiers =
      current && current.kind === 'equipment' ? this.getEquipmentModifierViews(current) : [];
    const lines: string[] = [];
    if (item.description) {
      lines.push(item.description);
    }
    lines.push('');
    lines.push('MODIFIERS');
    if (modifiers.length === 0) {
      lines.push('No stat modifiers. This gear is mostly cosmetic or utility-gated.');
    } else {
      for (const modifier of modifiers) {
        lines.push(`${modifier.label}: ${modifier.value}`);
        lines.push(`  ${modifier.description}`);
      }
    }
    lines.push('');
    lines.push('CURRENT SLOT');
    lines.push(current ? `${current.name}${equipped ? ' (this item)' : ''}` : 'Empty');

    if (!equipped && current && current.id !== item.id) {
      const currentByLabel = new Map(
        currentModifiers.map((modifier) => [modifier.label, modifier]),
      );
      const labels = new Set([
        ...currentModifiers.map((modifier) => modifier.label),
        ...modifiers.map((modifier) => modifier.label),
      ]);
      lines.push('');
      lines.push('IF EQUIPPED');
      for (const label of labels) {
        const from = currentByLabel.get(label)?.value ?? '0';
        const to = modifiers.find((modifier) => modifier.label === label)?.value ?? '0';
        lines.push(`${label}: ${from} -> ${to}`);
      }
    }

    lines.push('');
    lines.push(actionHints);
    return lines.join('\n');
  }

  toggleSelectedEquipment(): boolean {
    if (!this.visible || this.activeTab !== 'equipment' || !this.selectedInventoryItemId)
      return false;
    void this.toggleSelectedEquipmentAsync();
    return true;
  }

  private async toggleSelectedEquipmentAsync(): Promise<boolean> {
    if (!this.visible || this.activeTab !== 'equipment' || !this.selectedInventoryItemId) {
      return false;
    }
    const item = getItem(this.selectedInventoryItemId) as EquipableItem | undefined;
    if (!item || item.kind !== 'equipment') {
      this.announce('Select a gear item first.', '#ffd166', 1800);
      return true;
    }
    const equipped = this.scene.inventory.getEquipped(item.slot) === item.id;
    const ok = equipped
      ? await this.scene.unequipSlot(item.slot)
      : await this.scene.equipItem(item.id);
    this.announce(
      ok ? `${item.name} ${equipped ? 'unequipped' : 'equipped'}.` : `Cannot equip ${item.name}.`,
      ok ? (equipped ? '#9ad1ff' : '#5dd6a2') : '#ff6b6b',
      1600,
    );
    this.refresh();
    this.showInventoryItemDetails();
    return true;
  }

  useSelectedInventoryItem(): boolean {
    if (
      !this.visible ||
      (this.activeTab !== 'items' && this.activeTab !== 'inventory') ||
      !this.selectedInventoryItemId
    )
      return false;
    void this.useSelectedInventoryItemAsync();
    return true;
  }

  private async useSelectedInventoryItemAsync(): Promise<boolean> {
    if (
      !this.visible ||
      (this.activeTab !== 'items' && this.activeTab !== 'inventory') ||
      !this.selectedInventoryItemId
    ) {
      return false;
    }
    const itemId = this.selectedInventoryItemId;
    const result = await this.scene.useInventoryItem(itemId);
    if (
      result.ok &&
      (CROPS.some((crop) => crop.seedItemId === itemId) ||
        (FARM_TOOLS.some((tool) => tool.id === itemId) && itemId !== 'farm-water-refill') ||
        itemId === 'garden-watering-can' ||
        itemId === 'garden-fertilizer')
    ) {
      this.scene.togglePauseMenu(false);
      return true;
    }
    if (!(result.ok && itemId === 'bomb')) {
      this.announce(result.message, result.color ?? (result.ok ? '#5dd6a2' : '#ff6b6b'), 2200);
    }
    this.refresh();
    this.showInventoryItemDetails();
    return true;
  }

  cookSelectedInventoryItem(): boolean {
    if (
      !this.visible ||
      (this.activeTab !== 'items' && this.activeTab !== 'inventory') ||
      !this.selectedInventoryItemId
    ) {
      return false;
    }
    const recipeId =
      this.selectedInventoryItemId === 'raw-meat'
        ? 'cook-meat'
        : this.selectedInventoryItemId === 'fish-meat'
          ? 'cook-fish'
          : null;
    if (!recipeId) {
      this.announce('That item does not have a quick cooking recipe.', '#ffd166', 2000);
      return true;
    }
    void this.scene.cookRecipe(recipeId).then((result) => {
      this.announce(result.message, result.color ?? (result.ok ? '#5dd6a2' : '#ff6b6b'), 2200);
      this.refresh();
      this.showInventoryItemDetails();
    });
    return true;
  }

  private getInventoryActionHints(itemId: string): string {
    const item = getItem(itemId) as Item | undefined;
    if (!item || item.kind === 'equipment') {
      return `Click rows to inspect. Press ${this.confirmKeyLabel()} or use the action button to equip or unequip.`;
    }
    const hints = [i18n.getFeatureString('hintPressInspect')];
    if (item.category === 'food' || item.kind === 'consumable') {
      hints.push('Press U to use.');
    }
    if (
      FARM_TOOLS.some((tool) => tool.id === itemId) ||
      CROPS.some((crop) => crop.seedItemId === itemId)
    ) {
      hints.push('Press U or use the detail button to select for deliberate farming.');
    }
    if (itemId === 'raw-meat' || itemId === 'fish-meat') {
      hints.push('Press C to cook near a cooking source.');
    }
    return hints.join(' ');
  }

  private confirmKeyLabel(): string {
    return getPrimaryBindingLabelForDisplay('interact.confirm', this.currentInputMode);
  }

  private cancelKeyLabel(): string {
    return getPrimaryBindingLabelForDisplay('back.cancel', this.currentInputMode);
  }

  private primaryAbilityKeyLabel(): string {
    return getPrimaryBindingLabelForDisplay('ability.primary', this.currentInputMode);
  }

  handleCheatKeyDown(event: KeyboardEvent): boolean {
    if (this.visible && this.activeTab === 'controls') {
      return this.handleControlRebindKeyDown(event);
    }
    if (this.visible && this.activeTab === 'items') {
      if (this.inventorySearch.handleKey(event.key)) {
        this.refresh();
        return true;
      }
    }
    if (this.visible && this.activeTab === 'people') {
      if (this.peopleSearch.handleKey(event.key)) {
        this.refresh();
        return true;
      }
    }

    if (!this.visible || this.activeTab !== 'cheats') {
      return false;
    }

    this.cheatInputFocused = true;
    const key = event.key;
    if (key === 'Enter') {
      this.applyCheatCode();
      return true;
    }
    if (key === 'Backspace') {
      this.cheatCode = this.cheatCode.slice(0, -1);
      this.refreshCheatInputText();
      return true;
    }
    if (key === 'Escape') {
      this.cheatInputFocused = false;
      this.refreshCheatInputText();
      return true;
    }
    if (key.length === 1 && this.cheatCode.length < 64) {
      this.cheatCode += key;
      this.refreshCheatInputText();
      return true;
    }
    return key === ' ' || key === 'Tab';
  }

  private handleControlRebindKeyDown(event: KeyboardEvent): boolean {
    if (!this.rebindingControlActionId) {
      return false;
    }
    if (event.key === 'Escape') {
      this.rebindingControlActionId = null;
      this.refresh();
      return true;
    }
    if (event.key === 'Tab' || event.ctrlKey || event.metaKey || event.altKey) {
      return true;
    }

    const label = getKeyboardEventBindingLabel(event);
    setBindingsForMode(this.rebindingControlActionId, 'keyboardMouse', [{ label }]);
    this.announce(`Bound ${label}.`, '#9ad1ff', 1600);
    this.rebindingControlActionId = null;
    this.refresh();
    return true;
  }

  captureControllerBinding(label: string): boolean {
    if (
      !this.visible ||
      this.activeTab !== 'controls' ||
      this.activeControlsMode !== 'controller' ||
      !this.rebindingControlActionId
    ) {
      return false;
    }
    setExclusiveControllerBinding(this.rebindingControlActionId, { label });
    this.announce(`Bound ${label}.`, '#9ad1ff', 1600);
    this.rebindingControlActionId = null;
    this.refresh();
    return true;
  }

  handleControllerCommand(command: ControllerNavCommand): boolean {
    if (!this.visible) {
      return false;
    }
    switch (command) {
      case 'cancel':
      case 'menu':
        return false;
      case 'primaryTabPrevious':
        this.cyclePrimaryTab(-1);
        return true;
      case 'primaryTabNext':
        this.cyclePrimaryTab(1);
        return true;
      case 'subTabPrevious':
        this.cycleSecondaryTab(-1);
        return true;
      case 'subTabNext':
        this.cycleSecondaryTab(1);
        return true;
      case 'up':
        if (this.activeTab === 'map') return this.worldMap.handleControllerSelect(0, -1);
        if (this.activeTab === 'achievements') {
          return this.achievementTree?.handleControllerSelect(0, -1) ?? false;
        }
        if (this.activeTab === 'skills') {
          this.moveControllerSkillSpatial(0, -1);
        } else {
          this.moveControllerActionSpatial(0, -1);
        }
        return true;
      case 'down':
        if (this.activeTab === 'map') return this.worldMap.handleControllerSelect(0, 1);
        if (this.activeTab === 'achievements') {
          return this.achievementTree?.handleControllerSelect(0, 1) ?? false;
        }
        if (this.activeTab === 'skills') {
          this.moveControllerSkillSpatial(0, 1);
        } else {
          this.moveControllerActionSpatial(0, 1);
        }
        return true;
      case 'left':
        if (this.activeTab === 'map') return this.worldMap.handleControllerSelect(-1, 0);
        if (this.activeTab === 'achievements') {
          return this.achievementTree?.handleControllerSelect(-1, 0) ?? false;
        }
        if (this.activeTab === 'skills') {
          this.moveControllerSkillSpatial(-1, 0);
        } else {
          this.moveControllerActionSpatial(-1, 0);
        }
        return true;
      case 'right':
        if (this.activeTab === 'map') return this.worldMap.handleControllerSelect(1, 0);
        if (this.activeTab === 'achievements') {
          return this.achievementTree?.handleControllerSelect(1, 0) ?? false;
        }
        if (this.activeTab === 'skills') {
          this.moveControllerSkillSpatial(1, 0);
        } else {
          this.moveControllerActionSpatial(1, 0);
        }
        return true;
      case 'scrollUp':
        if (this.activeTab === 'map') return this.worldMap.handleControllerZoom(0.2);
        if (this.activeTab === 'achievements') {
          return this.achievementTree?.handleControllerPan(0, 48) ?? false;
        }
        if (this.activeTab === 'skills') {
          this.panSkillTree(-64, 0);
          return true;
        }
        this.scrollActiveText(-48);
        return true;
      case 'scrollDown':
        if (this.activeTab === 'map') return this.worldMap.handleControllerZoom(-0.2);
        if (this.activeTab === 'achievements') {
          return this.achievementTree?.handleControllerPan(0, -48) ?? false;
        }
        if (this.activeTab === 'skills') {
          this.panSkillTree(64, 0);
          return true;
        }
        this.scrollActiveText(48);
        return true;
      case 'scrollLeft':
        if (this.activeTab === 'map') {
          this.worldMap.stepFloor(-1);
          return true;
        }
        if (this.activeTab === 'achievements') {
          return this.achievementTree?.handleControllerPan(48, 0) ?? false;
        }
        if (this.activeTab === 'skills') this.panSkillTree(0, -64);
        return true;
      case 'scrollRight':
        if (this.activeTab === 'map') {
          this.worldMap.stepFloor(1);
          return true;
        }
        if (this.activeTab === 'achievements') {
          return this.achievementTree?.handleControllerPan(-48, 0) ?? false;
        }
        if (this.activeTab === 'skills') this.panSkillTree(0, 64);
        return true;
      case 'confirm': {
        if (this.activeTab === 'map') return this.worldMap.handleControllerConfirm();
        if (this.activeTab === 'achievements') {
          return this.achievementTree?.handleControllerConfirm() ?? false;
        }
        if (this.activeTab === 'skills') {
          return this.activateControllerSkill();
        }
        const action = this.controllerActions[this.controllerActionIndex];
        if (action) {
          action.onClick();
          return true;
        }
        return false;
      }
      default:
        return false;
    }
  }

  private applyCheatCode(): void {
    if (!this.scene.snakeGame || !this.scene.currentRoomId) {
      this.announce('Cannot use cheats in current game state', '#ff6b6b', 2000);
      return;
    }

    const result = this.scene.applyCheatCode(this.cheatCode);
    this.announce(result.message, result.color, 2200);
    if (result.ok) {
      this.cheatCode = '';
    }
    this.refreshCheatInputText();
    this.refresh();
  }

  private refreshCheatInputText(): void {
    const placeholder = this.cheatInputFocused ? '' : 'click here and type a cheat';
    const value = this.cheatCode || placeholder;
    const cursor = this.cheatInputFocused ? '_' : '';
    this.cheatInputText.setText(`> ${value}${cursor}`);
  }

  private highlightInventoryItem(itemId: string): void {
    if (
      !this.visible ||
      (this.activeTab !== 'items' &&
        this.activeTab !== 'equipment' &&
        this.activeTab !== 'inventory')
    )
      return;
    const index = this.inventoryIndex.indexOf(itemId);
    if (index < 0) return;
    const lineHeight = 24;
    const x = TREE_PADDING.horizontal;
    const y = TREE_PADDING.top + index * lineHeight - 2;
    const width =
      this.options.width - DETAIL_PANEL_WIDTH - DETAIL_PANEL_MARGIN - TREE_PADDING.horizontal * 2;
    const height = 20;

    // Cleanup old highlight
    if (this.inventoryHighlight) {
      this.inventoryHighlight.destroy();
    }

    const rect = this.scene.add.rectangle(x, y, width, height, 0x4da3ff, 0.22).setOrigin(0, 0);
    this.container.add(rect);
    this.inventoryHighlight = rect;
    this.scene.tweens.add({
      targets: rect,
      alpha: 0,
      duration: 520,
      ease: 'Cubic.easeOut',
      onComplete: () => rect.destroy(),
    });
  }

  private getTextRowIndex(
    pointer: Phaser.Input.Pointer,
    textY: number,
    text: Phaser.GameObjects.Text,
    topBias = CLICK_ROW_TOP_BIAS,
  ): number {
    const lineHeight = this.getTextLineHeight(text);
    const localY = pointer.worldY - this.container.y - textY - topBias;
    return Math.floor(localY / lineHeight);
  }

  private getTextLineHeight(text: Phaser.GameObjects.Text): number {
    const renderedLines = text.getWrappedText(text.text).length;
    if (renderedLines > 0 && text.height > 0) {
      return Math.max(1, text.height / renderedLines);
    }
    const style = text.style as unknown as {
      fontSize?: string | number;
      lineSpacing?: number;
      metrics?: { fontSize?: number; ascent?: number; descent?: number };
    };
    const parsedFontSize =
      typeof style.fontSize === 'string'
        ? Number.parseFloat(style.fontSize)
        : Number(style.fontSize ?? 16);
    const metricsHeight =
      typeof style.metrics?.fontSize === 'number'
        ? style.metrics.fontSize
        : typeof style.metrics?.ascent === 'number' && typeof style.metrics?.descent === 'number'
          ? style.metrics.ascent + style.metrics.descent
          : parsedFontSize;
    return Math.max(
      1,
      Math.ceil(
        (Number.isFinite(metricsHeight) ? metricsHeight : 16) + Number(style.lineSpacing ?? 0),
      ),
    );
  }

  private getScrollableViewportHeight(): number {
    return this.options.height - TREE_PADDING.top - TREE_PADDING.bottom + 12;
  }

  /**
   * Touch scrolling for the menu lists: drag anywhere in the content area
   * to scroll the active tab. Presses that start on a button or row
   * (controller action) are left as plain taps so scrolling never fires a
   * press, and the skills tab keeps its own viewport pan.
   */
  private beginTouchScroll(pointer: Phaser.Input.Pointer): void {
    if (this.activeTab === 'map' || this.activeTab === 'achievements') {
      return;
    }
    const local = this.toOverlayLocal(pointer);
    const content = this.getPauseMenuLayout().content;
    const inContent =
      local.x >= content.x &&
      local.x <= content.x + content.width &&
      local.y >= content.y &&
      local.y <= content.y + content.height;
    if (!inContent) {
      return;
    }
    const overAction = this.controllerActions.some(
      (action) =>
        local.x >= action.rect.x &&
        local.x <= action.rect.x + action.rect.width &&
        local.y >= action.rect.y &&
        local.y <= action.rect.y + action.rect.height,
    );
    if (overAction) {
      return;
    }
    this.touchScrollTracker.begin(pointer.id, pointer.y);
  }

  private updateTouchScroll(pointer: Phaser.Input.Pointer): void {
    const delta = this.touchScrollTracker.update(pointer.id, pointer.y, pointer.isDown);
    if (delta === null) {
      return;
    }
    // Dragging means "move the content with the finger", so the scroll
    // offset moves opposite to the pointer.
    this.scrollActiveText(-delta);
  }

  private toOverlayLocal(pointer: Phaser.Input.Pointer): { x: number; y: number } {
    return { x: pointer.x - this.overlayX, y: pointer.y - this.overlayY };
  }

  private scrollActiveText(deltaY: number): void {
    if (!this.visible) {
      return;
    }
    this.scrollPerf.events += 1;
    if (this.activeTab === 'special') {
      this.applySpecialChanceScrollOffset(this.specialChanceScrollOffset + deltaY);
      return;
    }
    if (this.isStructuredTab(this.activeTab)) {
      this.applyStructuredScrollOffset((this.scrollOffsets[this.activeTab] ?? 0) + deltaY);
      return;
    }
    const text =
      this.activeTab === 'inventory'
        ? this.inventoryItemsText
        : this.activeTab === 'equipment' || this.activeTab === 'items'
          ? this.questListText
          : this.activeTab === 'spells'
            ? this.spellsText
            : this.activeTab === 'cosmetics'
              ? this.customizationText
              : this.activeTab === 'cheats'
                ? this.questListText
                : this.questListText;
    const next = (this.scrollOffsets[this.activeTab] ?? 0) + deltaY;
    this.applyScrollableTextOffset(this.activeTab, text, next);
  }

  private moveControllerActionSpatial(directionX: number, directionY: number): void {
    if (this.controllerActions.length === 0) {
      if (this.activeTab === 'skills') {
        this.panSkillTree(directionY * 48, directionX * 48);
      } else if (directionY !== 0) {
        this.scrollActiveText(directionY * 42);
      }
      return;
    }
    const current = this.controllerActions[this.controllerActionIndex];
    if (!current) {
      this.controllerActionIndex = 0;
      this.drawControllerFocus();
      return;
    }
    const currentX = current.rect.x + current.rect.width / 2;
    const currentY = current.rect.y + current.rect.height / 2;
    let bestIndex = -1;
    let bestScore = Number.POSITIVE_INFINITY;
    this.controllerActions.forEach((action, index) => {
      if (index === this.controllerActionIndex) return;
      const dx = action.rect.x + action.rect.width / 2 - currentX;
      const dy = action.rect.y + action.rect.height / 2 - currentY;
      const forward = dx * directionX + dy * directionY;
      if (forward <= 0) return;
      const cross = Math.abs(dx * directionY - dy * directionX);
      const score = forward + cross * 2.4;
      if (score < bestScore) {
        bestScore = score;
        bestIndex = index;
      }
    });
    if (bestIndex >= 0) {
      this.controllerActionIndex = bestIndex;
      this.drawControllerFocus();
    }
  }

  private drawControllerFocus(): void {
    this.controllerFocusGraphics.clear();
    if (
      this.currentInputMode !== 'controller' ||
      !this.visible ||
      this.controllerActions.length === 0
    ) {
      return;
    }
    this.normalizeControllerActionIndex();
    const action = this.controllerActions[this.controllerActionIndex];
    if (!action) return;
    this.controllerFocusGraphics
      .lineStyle(2, uiColors.accentCore, 1)
      .strokeRoundedRect(
        action.rect.x - 2,
        action.rect.y - 2,
        action.rect.width + 4,
        action.rect.height + 4,
        6,
      );
  }

  private getControllerSkillVisuals(): NodeVisual[] {
    return [...this.nodeVisuals.values()].sort(
      (a, b) => a.position.y - b.position.y || a.position.x - b.position.x,
    );
  }

  private moveControllerSkillSpatial(directionX: number, directionY: number): void {
    const visuals = this.getControllerSkillVisuals();
    const current = visuals[this.controllerSkillIndex];
    if (!current) {
      this.controllerSkillIndex = 0;
      this.focusControllerSkill();
      return;
    }
    const currentX = current.position.x;
    const currentY = current.position.y;
    let bestIndex = -1;
    let bestScore = Number.POSITIVE_INFINITY;
    visuals.forEach((visual, index) => {
      if (index === this.controllerSkillIndex) return;
      const dx = visual.position.x - currentX;
      const dy = visual.position.y - currentY;
      const forward = dx * directionX + dy * directionY;
      if (forward <= 0) return;
      const cross = Math.abs(dx * directionY - dy * directionX);
      const score = forward + cross * 2;
      if (score < bestScore) {
        bestScore = score;
        bestIndex = index;
      }
    });
    if (bestIndex >= 0) {
      this.controllerSkillIndex = bestIndex;
      this.focusControllerSkill();
    }
  }

  private focusControllerSkill(): void {
    const visuals = this.getControllerSkillVisuals();
    visuals.forEach((visual, index) => {
      const selected =
        this.currentInputMode === 'controller' && index === this.controllerSkillIndex;
      visual.container.setScale(selected ? 1.12 : 1);
      visual.button.setStrokeStyle(
        selected ? 3 : 2,
        selected ? uiColors.accentCore : uiColors.panelBorderMuted,
      );
    });
    const selected = visuals[this.controllerSkillIndex];
    if (selected) {
      this.hoveredPerkId = selected.definition.id;
      this.populatePerkDetails(selected.definition.id);
      const content = insetRect(this.getSkillTreeBounds(), 16);
      const screen = this.skillViewport.worldToViewport(selected.position);
      const margin = 72;
      if (
        screen.x < margin ||
        screen.x > content.width - margin ||
        screen.y < margin ||
        screen.y > content.height - margin
      ) {
        this.skillViewport.centerOn(selected.position);
        this.applySkillViewportTransform();
      }
    }
  }

  private activateControllerSkill(): boolean {
    const visual = this.getControllerSkillVisuals()[this.controllerSkillIndex];
    if (!visual) return false;
    this.handlers.onRequestPurchase(
      visual.definition.id,
      this.system.getPurchaseState(visual.definition.id),
    );
    this.focusControllerSkill();
    return true;
  }

  private isStructuredTab(tab: TabId): boolean {
    return (
      tab === 'equipment' ||
      tab === 'items' ||
      tab === 'spells' ||
      tab === 'status' ||
      tab === 'maneuvers' ||
      tab === 'cards' ||
      tab === 'quests' ||
      tab === 'dating' ||
      tab === 'people' ||
      tab === 'companions' ||
      tab === 'destiny' ||
      tab === 'artifacts' ||
      tab === 'controls' ||
      tab === 'calendar' ||
      tab === 'spotify' ||
      tab === 'youtube' ||
      tab === 'info' ||
      tab === 'cheats' ||
      tab === 'cosmetics'
    );
  }

  private applyStructuredScrollOffset(rawOffset: number): void {
    const viewport = this.getStructuredViewport();
    const maxScroll = Math.max(0, this.structuredContentHeight - viewport.height);
    const offset = Phaser.Math.Clamp(rawOffset, 0, maxScroll);
    this.scrollOffsets[this.activeTab] = offset;
    if (this.activeTab === 'cheats' && maxScroll > 0) {
      this.scrollHintText
        .setText(
          i18n
            .getFeatureString('skillTreeScrollProgress')
            .replace('{current}', String(Math.ceil(offset)))
            .replace('{max}', String(Math.ceil(maxScroll))),
        )
        .setVisible(true);
    }
    this.structuredScrollScheduler.queue(offset);
  }

  /**
   * Per-frame flush for the coalesced scroll rebuilds. Runs from
   * onShellUpdate, which only ticks while the menu is visible.
   */
  private flushCoalescedScrollRebuilds(): void {
    if (this.isStructuredTab(this.activeTab) && this.structuredScrollScheduler.consume() !== null) {
      this.timeScrollRebuild(() => this.buildStructuredTabContent(this.activeTab));
    }
    if (this.activeTab === 'special' && this.specialScrollScheduler.consume() !== null) {
      const view = this.handlers.getSpecialView?.();
      if (view) {
        this.timeScrollRebuild(() => {
          this.buildSpecialDerivedContent(view);
          this.drawSpecialUi(view);
        });
      }
    }
  }

  private applyScrollableTextOffset(
    tab: TabId,
    text: Phaser.GameObjects.Text,
    rawOffset?: number,
  ): void {
    const maxScroll = Math.max(0, text.height - this.getScrollableViewportHeight());
    const offset = Phaser.Math.Clamp(rawOffset ?? this.scrollOffsets[tab] ?? 0, 0, maxScroll);
    this.scrollOffsets[tab] = offset;
    text.setY(TREE_PADDING.top - 12 - offset);
    this.scrollHintText
      .setText(
        maxScroll > 0
          ? i18n
              .getFeatureString('skillTreeScrollProgress')
              .replace('{current}', String(Math.ceil(offset)))
              .replace('{max}', String(Math.ceil(maxScroll)))
          : '',
      )
      .setVisible(
        (tab === 'spells' ||
          tab === 'quests' ||
          tab === 'people' ||
          tab === 'dating' ||
          tab === 'cosmetics' ||
          tab === 'equipment' ||
          tab === 'items' ||
          tab === 'inventory') &&
          maxScroll > 0,
      );
  }

  private resetScrollableText(text: Phaser.GameObjects.Text): void {
    text.setY(TREE_PADDING.top - 12);
    this.scrollHintText.setVisible(false).setText('');
  }

  private getSpecialChanceViewportHeight(): number {
    return this.detailPanel.height - 28;
  }

  private applySpecialChanceScrollOffset(rawOffset = this.specialChanceScrollOffset): void {
    const maxScroll = Math.max(
      0,
      this.specialDerivedContentHeight - this.getSpecialChanceViewportHeight(),
    );
    const offset = Phaser.Math.Clamp(rawOffset, 0, maxScroll);
    this.specialChanceScrollOffset = offset;
    this.specialChanceText.setY(this.detailPanel.y + 14 - offset);
    if (this.visible && this.activeTab === 'special') {
      this.specialScrollScheduler.queue(offset);
    }
    void maxScroll;
    this.scrollHintText.setVisible(false).setText('');
  }

  private highlightCustomizationRow(row: number): void {
    if (!this.visible || this.activeTab !== 'cosmetics') return;
    const lineHeight = this.getTextLineHeight(this.customizationText);
    const x = TREE_PADDING.horizontal - 4;
    const y = this.customizationText.y + row * lineHeight - 2;
    const availableWidth =
      this.options.width -
      DETAIL_PANEL_WIDTH -
      DETAIL_PANEL_MARGIN -
      TREE_PADDING.horizontal * 2 +
      8;
    const width = Math.min(390, availableWidth);
    const height = Math.max(20, lineHeight - 2);

    if (!this.customizationHoverHighlight) {
      this.customizationHoverHighlight = this.scene.add
        .rectangle(x, y, width, height, 0x244155, 0.72)
        .setStrokeStyle(1, 0x5dd6a2, 0.72)
        .setOrigin(0, 0);
      this.container.add(this.customizationHoverHighlight);
    }

    this.customizationHoverHighlight.setPosition(x, y).setSize(width, height).setVisible(true);
  }

  private clearCustomizationHover(): void {
    this.customizationHoverHighlight?.setVisible(false);
  }

  private getCustomizationHoveredRow(
    pointer: Phaser.Input.Pointer,
  ): { row: number; actionId: string } | null {
    const visualRow = this.getTextRowIndex(
      pointer,
      this.customizationText.y,
      this.customizationText,
      0,
    );
    for (const entry of this.customizationRowMap) {
      if (entry.row === visualRow) {
        return entry;
      }
    }
    return null;
  }

  private getCustomizationActionId(pointer: Phaser.Input.Pointer): string | null {
    return this.getCustomizationHoveredRow(pointer)?.actionId ?? null;
  }

  private countRenderedLinesFor(text: Phaser.GameObjects.Text, value: string): number {
    if (!value) {
      return 1;
    }
    const wrapped = text.getWrappedText(value);
    return Math.max(1, wrapped.length);
  }

  private refreshSpellsText(): void {
    const views = this.handlers.getSpellSlotView?.() ?? [];
    const bound = views.find((view) => view.bound);
    const qSlotLabel = i18n.getFeatureString('detailQSlot');
    const lines: string[] = [
      `${qSlotLabel}: ${bound?.label ?? i18n.getFeatureString('skillTreeUnequipped')}`,
      '',
    ];
    const rowMap: Array<{
      startRow: number;
      endRow: number;
      abilityId: string;
      canBind: boolean;
    }> = [];
    let visualRow = 2;

    if (views.length === 0) {
      lines.push(i18n.getFeatureString('noSpellAvailable'));
      this.spellRowMap = [];
      this.spellsText.setText(lines.join('\n'));
      return;
    }

    lines.push(i18n.getFeatureString('hintClickAvailableAbility'), '');
    visualRow += 2;

    for (const view of views) {
      const tags: string[] = [view.kind.toUpperCase()];
      if (view.bound) {
        tags.push('BOUND');
      } else if (!view.canBind) {
        tags.push('LOCKED');
      }
      if (view.manaCost !== undefined) {
        tags.push(`${view.manaCost} MANA`);
      }

      const startRow = visualRow;
      const line = `${view.bound ? '> ' : '  '}${view.label} [${tags.join(' / ')}]`;
      lines.push(line);
      visualRow += this.countRenderedLinesFor(this.spellsText, line);

      const description = `    ${view.description}`;
      lines.push(description);
      visualRow += this.countRenderedLinesFor(this.spellsText, description);

      if (view.disabledReason) {
        const disabledLine = `    ${view.disabledReason}`;
        lines.push(disabledLine);
        visualRow += this.countRenderedLinesFor(this.spellsText, disabledLine);
      }

      rowMap.push({
        startRow,
        endRow: Math.max(startRow, visualRow - 1),
        abilityId: view.id,
        canBind: view.canBind,
      });
      lines.push('');
      visualRow += 1;
    }

    this.spellRowMap = rowMap;
    this.spellsText.setText(lines.join('\n'));
  }

  private refreshSpecialPanel(): void {
    const view = this.handlers.getSpecialView?.();
    if (!view) {
      this.clearSpecialMainContent();
      this.clearSpecialDerivedContent();
      addUiText(
        this.scene,
        this.specialMainContainer,
        MAIN_PANEL_X,
        MAIN_PANEL_Y,
        'SPECIAL data unavailable.',
        { color: uiColors.valueNegative, fontSize: '13px' },
      );
      this.specialChanceText.setText('CHANCES\n\nNo stat service is connected.');
      this.specialRowMap = [];
      this.specialUiGraphics.clear();
      return;
    }

    this.drawSpecialUi(view);
    this.buildSpecialMainContent(view);
    this.buildSpecialDerivedContent(view);
    this.specialStatsText.setText('');
    this.specialChanceText.setText('');
    this.specialRowMap = [];
    this.applySpecialChanceScrollOffset();
    this.specialScrollScheduler.markBuilt(this.specialChanceScrollOffset);
    this.drawSpecialUi(view);
  }

  private buildSpecialHeadlineRows(
    view: SpecialStatsView,
  ): Array<{ label: string; value: string }> {
    const core = this.buildSpecialCoreDerivedRows(view);
    const findLine = (id: string) =>
      view.sections.flatMap((section) => section.lines).find((line) => line.id === id);
    const movementSpeed = findLine('movement-speed');
    const maxHearts = findLine('max-hearts');
    const invulnerability = findLine('invulnerability-window');
    const hazardStability = findLine('hazard-stability');
    return [
      movementSpeed ??
        core.find((row) => row.id === 'speed') ?? {
          id: 'speed',
          label: 'Speed',
          value: '+0%',
        },
      core.find((row) => row.id === 'max-hearts') ??
        maxHearts ?? {
          id: 'max-hearts',
          label: 'Hearts',
          value: '3',
        },
      invulnerability ??
        core.find((row) => row.id === 'apple-invulnerability') ?? {
          id: 'apple-invulnerability',
          label: 'Invuln.',
          value: '0.0s',
        },
      hazardStability ??
        core.find((row) => row.id === 'frost-resistance') ?? {
          id: 'hazard-stability',
          label: 'Hazard Timer',
          value: '100%',
        },
    ].map((row) => {
      if (row.id === 'movement-speed') return { ...row, label: 'Speed' };
      if (row.id === 'max-hearts') return { ...row, label: 'Hearts' };
      if (row.id === 'invulnerability-window') return { ...row, label: 'Invuln.' };
      if (row.id === 'hazard-stability') return { ...row, label: 'Hazard Timer' };
      if (row.id === 'apple-invulnerability') return { ...row, label: 'Apple Invuln.' };
      if (row.id === 'frost-resistance') return { ...row, label: 'Frost Resist' };
      return row;
    });
  }

  private buildSpecialCoreDerivedRows(
    view: SpecialStatsView,
  ): Array<{ id: string; label: string; value: string; detail?: string }> {
    const skillStats = this.system.getStats();
    const readFlagNumber = (key: string, fallback = 0): number => {
      const getter = (this.scene as unknown as { getFlag?: <T>(key: string) => T | undefined })
        .getFlag;
      const value = getter?.call(this.scene, key);
      return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
    };
    const readFlagBool = (key: string): boolean => {
      const getter = (this.scene as unknown as { getFlag?: <T>(key: string) => T | undefined })
        .getFlag;
      return getter?.call(this.scene, key) === true;
    };
    const maxHealth = readFlagNumber('player.maxHealth', 3);
    const actionStepMs =
      (
        this.scene as unknown as { getActionStepIntervalMs?: () => number }
      ).getActionStepIntervalMs?.() ?? 100;
    const appleInvulnerabilityTicks =
      readFlagNumber('fortitude.invulnerabilityTicks') +
      readFlagNumber('fortitude.invulnerabilityBonus') +
      readFlagNumber('equipment.invulnerabilityBonus');
    const formatPercent = (value: number) => `${Math.round(value * 100)}%`;
    const formatSignedPercent = (value: number) =>
      `${value >= 0 ? '+' : ''}${Math.round(value * 100)}%`;
    const findLine = (id: string) =>
      view.sections.flatMap((section) => section.lines).find((line) => line.id === id);
    const treasure = findLine('treasure-discovery');
    const powerup = findLine('powerup-discovery');
    const specialApple = findLine('special-apple');
    const rareApple = findLine('rare-apple');
    const fishing = findLine('fishing-control');
    const animalDrop = findLine('animal-bonus-drop');
    const suspicion = findLine('suspicionReduction');
    const derivedDetail = (stat: DerivedStatId): string => {
      const breakdown = this.system.getDerivedStatBreakdown(stat);
      const sourceCount = breakdown.additions.length + breakdown.multipliers.length;
      return sourceCount === 0
        ? `Base ${breakdown.base}`
        : `Base ${breakdown.base}; ${sourceCount} active modifier${sourceCount === 1 ? '' : 's'}`;
    };

    return [
      {
        id: 'speed',
        label: 'Speed',
        value: `+${skillStats.speedRank * 5}%`,
        detail: `${skillStats.speedRank} momentum rank${skillStats.speedRank === 1 ? '' : 's'}`,
      },
      {
        id: 'max-hearts',
        label: 'Max Hearts',
        value: `${maxHealth}`,
        detail: `${skillStats.extraLives} extra life charge${skillStats.extraLives === 1 ? '' : 's'}`,
      },
      {
        id: 'apple-invulnerability',
        label: 'Apple Invulnerability',
        value: `${((appleInvulnerabilityTicks * actionStepMs) / 1000).toFixed(1)}s`,
        detail: `${appleInvulnerabilityTicks} action ticks`,
      },
      {
        id: 'post-hit-invulnerability',
        label: 'Post-Hit Invulnerability',
        value: `${(readFlagNumber('damage.postHitInvulnerabilityMs') / 1000).toFixed(1)}s`,
      },
      {
        id: 'mana-max',
        label: 'Maximum Mana',
        value: `${Math.round(this.system.getDerivedStat('manaMax'))}`,
        detail: derivedDetail('manaMax'),
      },
      {
        id: 'mana-regen',
        label: 'Mana Regen',
        value: `${this.system.getDerivedStat('manaRegen').toFixed(2)}/tick`,
        detail: derivedDetail('manaRegen'),
      },
      {
        id: 'spell-slots',
        label: 'Prepared Spell Slots',
        value: `${Math.floor(this.system.getDerivedStat('spellSlotCapacity'))}`,
        detail: derivedDetail('spellSlotCapacity'),
      },
      {
        id: 'stored-nutrition',
        label: 'Stored Nutrition',
        value: `${Math.floor(this.system.getDerivedStat('nutritionCapacity'))} charges`,
        detail: derivedDetail('nutritionCapacity'),
      },
      {
        id: 'pickup-radius',
        label: 'Pickup Radius',
        value: `${this.system.getDerivedStat('pickupRadius').toFixed(2)} tiles`,
        detail: derivedDetail('pickupRadius'),
      },
      {
        id: 'companion-capacity',
        label: 'Companion Capacity',
        value: `${Math.floor(this.system.getDerivedStat('companionCapacity'))}`,
        detail: derivedDetail('companionCapacity'),
      },
      {
        id: 'frost-resistance',
        label: 'Frost Resistance',
        value: formatPercent(readFlagNumber('equipment.coldResistance')),
      },
      {
        id: 'heat-resistance',
        label: 'Heat Resistance',
        value: formatPercent(
          Math.max(
            readFlagNumber('equipment.heatResistance'),
            readFlagNumber('hellEscape.heatResistance'),
          ),
        ),
      },
      {
        id: 'buoyancy',
        label: 'Buoyancy',
        value: readFlagBool('equipment.swimmingEnabled')
          ? 'Unlimited'
          : `${Math.max(1, readFlagNumber('traversal.buoyancyCapacity') || 3)} tiles`,
        detail: readFlagBool('equipment.swimmingEnabled')
          ? 'Swimming gear prevents drowning.'
          : 'Consecutive water tiles before drowning; Endurance raises this limit.',
      },
      {
        id: 'water-speed',
        label: 'Water Speed',
        value: readFlagBool('equipment.swimmingEnabled') ? '85%' : '0%',
      },
      {
        id: 'treasure-discovery',
        label: 'Treasure Discovery',
        value: treasure?.value ?? '10%',
        detail: treasure?.detail,
      },
      {
        id: 'powerup-discovery',
        label: 'Powerup Discovery',
        value: powerup?.value ?? '10%',
        detail: powerup?.detail,
      },
      {
        id: 'special-apple',
        label: 'Special Apple Chance',
        value: specialApple?.value ?? '0%',
        detail: specialApple?.detail,
      },
      {
        id: 'rare-apple',
        label: 'Rare Apple Chance',
        value: rareApple?.value ?? '0%',
        detail: rareApple?.detail,
      },
      {
        id: 'fishing-control',
        label: 'Fishing Control',
        value: fishing?.value ?? '+0%',
      },
      {
        id: 'animal-bonus-drop',
        label: 'Animal Bonus Drop',
        value: animalDrop?.value ?? '+0%',
      },
      {
        id: 'suspicion-reduction',
        label: 'Suspicion Reduction',
        value: suspicion?.value ?? formatSignedPercent(0),
      },
    ];
  }

  private buildSpecialDerivedGroups(view: SpecialStatsView): DerivedStatGroupView[] {
    const rows = this.buildSpecialCoreDerivedRows(view);
    const byId = new Map(rows.map((row) => [row.id, row]));
    const fromCore = (id: string, label?: string): DerivedStatRowView | null => {
      const row = byId.get(id);
      return row
        ? { id: row.id, label: label ?? row.label, value: row.value, breakdown: row.detail }
        : null;
    };
    const fromSection = (id: string, fallbackLabel?: string): DerivedStatRowView | null => {
      const line = view.sections
        .flatMap((section) => section.lines)
        .find((entry) => entry.id === id);
      return line
        ? {
            id: line.id,
            label: fallbackLabel ?? line.label,
            value: line.value,
            breakdown: line.detail,
          }
        : null;
    };
    const compact = (rows: Array<DerivedStatRowView | null>) =>
      rows.filter(Boolean) as DerivedStatRowView[];
    const groups: DerivedStatGroupView[] = [
      {
        id: 'core',
        title: 'Core',
        accent: uiColors.accentCore,
        rows: compact([
          fromSection('movement-speed', 'Speed'),
          fromSection('turn-forgiveness'),
          fromSection('max-hearts', 'Max Hearts'),
          fromSection('invulnerability-window'),
          fromCore('post-hit-invulnerability'),
        ]),
      },
      {
        id: 'combat',
        title: 'Combat',
        accent: uiColors.accentCommand,
        rows: compact([
          fromSection('melee-damage'),
          fromSection('melee-crit'),
          fromSection('projectile-crit'),
        ]),
      },
      {
        id: 'weapons',
        title: 'Weapons',
        accent: uiColors.accentUtility,
        rows: compact([
          fromSection('weapon-cooldown'),
          fromSection('lock-on-range'),
          fromSection('lock-on-speed'),
        ]),
      },
      {
        id: 'arcane',
        title: 'Arcane',
        accent: uiColors.accentArcana,
        rows: compact([fromCore('mana-max'), fromCore('mana-regen'), fromCore('spell-slots')]),
      },
      {
        id: 'apples',
        title: 'Apples',
        accent: uiColors.accentGrowth,
        rows: compact([
          fromCore('apple-invulnerability'),
          fromSection('apple-bloom'),
          fromSection('bonus-apple-count'),
          fromCore('special-apple'),
          fromCore('rare-apple'),
          fromSection('apple-score-multiplier'),
          fromSection('apple-shockwave-radius'),
        ]),
      },
      {
        id: 'survival',
        title: 'Survival',
        accent: uiColors.accentSurvival,
        rows: compact([
          fromSection('hazard-stability'),
          fromSection('environmental-resistance'),
          fromCore('frost-resistance'),
          fromCore('heat-resistance'),
          fromSection('rare-outcomes'),
          fromSection('damage-reduction'),
          fromSection('powerup-invulnerability'),
          fromCore('stored-nutrition'),
        ]),
      },
      {
        id: 'terrain',
        title: 'Terrain',
        accent: uiColors.accentUtility,
        rows: compact([
          fromCore('buoyancy'),
          fromCore('water-speed'),
          fromSection('wall-eating-chance'),
          fromSection('seismic-radius'),
          fromSection('terra-shield-charges'),
        ]),
      },
      {
        id: 'exploration',
        title: 'Exploration',
        accent: uiColors.accentExploration,
        rows: compact([
          fromCore('treasure-discovery', 'Treasure Discovery Chance'),
          fromCore('powerup-discovery', 'Powerup Discovery Chance'),
          fromSection('hazard-sense'),
          fromSection('wall-sense-radius'),
          fromCore('pickup-radius'),
        ]),
      },
      {
        id: 'fishing',
        title: 'Fishing',
        accent: uiColors.accentFlow,
        rows: compact([
          fromCore('fishing-control'),
          fromSection('fishing-stability'),
          fromSection('fish-retention'),
          fromSection('rare-catch'),
        ]),
      },
      {
        id: 'hunting',
        title: 'Hunting',
        accent: uiColors.accentCommand,
        rows: compact([
          fromCore('animal-bonus-drop'),
          fromSection('animal-double-drop'),
          fromSection('meat-recovery'),
        ]),
      },
      {
        id: 'social',
        title: 'Social',
        accent: uiColors.accentSocial,
        rows: compact([
          fromCore('suspicion-reduction'),
          fromSection('fine-reduction'),
          fromSection('affection-gain'),
          fromSection('trust-gain'),
          fromSection('apology-effectiveness'),
          fromSection('intimidation-control'),
          fromCore('companion-capacity'),
        ]),
      },
    ];
    return groups.filter((group) => group.rows.length > 0);
  }

  private buildSpecialDerivedContent(view: SpecialStatsView): void {
    this.clearSpecialDerivedContent();
    const g = this.specialDerivedGraphics;
    const detailRect: UiRect = {
      x: this.detailPanel.x,
      y: this.detailPanel.y,
      width: this.detailPanel.width,
      height: this.detailPanel.height,
    };
    const content = insetRect(detailRect, 14);
    const groups = this.buildSpecialDerivedGroups(view);
    addUiText(this.scene, this.specialDerivedContainer, content.x, content.y, 'DERIVED STATS', {
      color: uiColors.textPrimary,
      fontSize: '15px',
      fontStyle: 'bold',
    });
    let y = content.y + 30 - this.specialChanceScrollOffset;
    const clipTop = content.y + 34;
    const clipBottom = detailRect.y + detailRect.height - 12;
    for (const group of groups) {
      const headerH = 24;
      if (y >= clipTop && y + headerH <= clipBottom) {
        drawUiCard(g, {
          rect: { x: content.x, y, width: content.width - 8, height: headerH },
          fill: group.accent,
          stroke: group.accent,
          alpha: 0.2,
          strokeAlpha: 0.82,
          radius: 5,
        });
        g.fillStyle(group.accent, 0.18).fillRect(
          content.x + 2,
          y + headerH - 3,
          content.width - 12,
          1,
        );
        g.fillStyle(group.accent, 0.86).fillRoundedRect(content.x + 8, y + 6, 12, 12, 3);
        addUiText(
          this.scene,
          this.specialDerivedContainer,
          content.x + 28,
          y + 5,
          group.title.toUpperCase(),
          {
            color: uiColors.textPrimary,
            fontSize: '11px',
            fontStyle: 'bold',
          },
        );
      }
      y += headerH + 6;
      for (const row of group.rows) {
        const rowH = row.breakdown ? 40 : 28;
        if (y >= clipTop && y + rowH <= clipBottom) {
          drawUiCard(g, {
            rect: { x: content.x, y, width: content.width - 8, height: rowH },
            fill: uiColors.panelBgInset,
            stroke: row.accent ?? group.accent,
            alpha: 0.58,
            strokeAlpha: 0.44,
            radius: 5,
          });
          addUiText(this.scene, this.specialDerivedContainer, content.x + 10, y + 7, row.label, {
            color: uiColors.textSecondary,
            fontSize: '11px',
            wordWrapWidth: content.width - 90,
          });
          addUiText(
            this.scene,
            this.specialDerivedContainer,
            content.x + content.width - 18,
            y + 7,
            row.value,
            {
              align: 'right',
              color: uiColors.valuePrimary,
              fontSize: '12px',
              fontStyle: 'bold',
            },
          );
          if (row.breakdown) {
            addUiText(
              this.scene,
              this.specialDerivedContainer,
              content.x + 10,
              y + 24,
              row.breakdown,
              {
                color: uiColors.textMuted,
                fontSize: '9px',
                wordWrapWidth: content.width - 24,
              },
            );
          }
        }
        y += rowH + 6;
      }
      y += 4;
    }
    this.specialDerivedContentHeight = Math.max(0, y + this.specialChanceScrollOffset - content.y);
  }

  refresh(): void {
    // Rebuilding the whole overlay while it is hidden is wasted work —
    // show() refreshes when the player actually looks. The wise old snake
    // never pays the cost of rendering an apple nobody can see.
    if (!this.visible) {
      return;
    }
    if (this.activeTab === 'inventory') {
      this.activeTab = 'items';
      this.activePrimaryTab = 'gear';
    }
    if (!this.isTabAvailable(this.activeTab)) {
      this.activeTab = 'skills';
      this.activePrimaryTab = 'growth';
      this.updateTabVisuals();
    }
    const stats = this.system.getStats();
    const perks = this.system.getPerks();

    this.scoreText.setText(i18n.getFeatureString('hudScore') + ': ' + this.scene.score);
    const nutrition = this.scene.getFlag<{ stored?: number }>('growth.reserveNutrition');
    const digestive = this.scene.getFlag<{ mode?: 'growth' | 'reserve' | 'recovery' }>(
      'growth.digestiveChoice',
    );
    const nutritionCapacity = this.system.getDerivedStat('nutritionCapacity');
    const vitality = this.scene.getFlag<{ stored?: number; charged?: boolean }>(
      'fortitude.bloodBank',
    );
    const vitalityCapacity = this.system.getDerivedStat('storedVitalityCapacity');
    const resourceSuffix = [
      digestive
        ? `Digest ${digestive.mode === 'reserve' ? 'STORE' : digestive.mode === 'recovery' ? 'HEAL' : 'GROW'}`
        : '',
      nutritionCapacity > 0
        ? `Nutrition ${Math.max(0, Number(nutrition?.stored ?? 0))}/${nutritionCapacity}`
        : '',
      vitalityCapacity > 0
        ? vitality?.charged
          ? 'Vitality READY'
          : `Vitality ${Math.max(0, Number(vitality?.stored ?? 0))}/${vitalityCapacity}`
        : '',
      stats.extraLives > 0 ? `Lives ${stats.extraLives}` : '',
    ]
      .filter(Boolean)
      .join('  |  ');
    if (stats.manaMax > 0) {
      const manaLine =
        'Mana: ' +
        stats.mana.toFixed(0) +
        '/' +
        stats.manaMax.toFixed(0) +
        ' (+' +
        stats.manaRegen.toFixed(1) +
        '/tick)';
      this.setManaStatusText(resourceSuffix ? `${manaLine}  |  ${resourceSuffix}` : manaLine);
    } else {
      const latent = i18n.getFeatureString('manaLatent');
      this.setManaStatusText(resourceSuffix ? `${latent}  |  ${resourceSuffix}` : latent);
    }

    if (!this.hintSticky) {
      this.updateDefaultHint(stats);
    }

    const skillsActive = this.activeTab === 'skills';
    const specialActive = this.activeTab === 'special';
    const equipmentActive = this.activeTab === 'equipment';
    const itemsActive = this.activeTab === 'items';
    const inventoryActive = equipmentActive || itemsActive;
    const cosmeticsActive = this.activeTab === 'cosmetics';
    const cardsActive = this.activeTab === 'cards';
    const spellsActive = this.activeTab === 'spells';
    const maneuversActive = this.activeTab === 'maneuvers' || this.activeTab === 'status';
    const cheatsActive = this.activeTab === 'cheats';
    const peopleActive = this.activeTab === 'people';
    const companionsActive = this.activeTab === 'companions';
    const atmosphereActive = this.activeTab === 'atmosphere';
    const datingActive = this.activeTab === 'dating';
    const questsActive = this.activeTab === 'quests';
    const factionsActive = this.activeTab === 'factions';
    const destinyActive = this.activeTab === 'destiny';
    const artifactsActive = this.activeTab === 'artifacts';
    const infoActive = this.activeTab === 'info';
    const graphActive = this.activeTab === 'graph';
    const achievementsActive = this.activeTab === 'achievements';
    const controlsActive = this.activeTab === 'controls';
    const calendarActive = this.activeTab === 'calendar';
    const spotifyActive = this.activeTab === 'spotify';
    const youtubeActive = this.activeTab === 'youtube';
    const structuredActive =
      inventoryActive ||
      equipmentActive ||
      itemsActive ||
      cardsActive ||
      spellsActive ||
      maneuversActive ||
      peopleActive ||
      companionsActive ||
      atmosphereActive ||
      datingActive ||
      questsActive ||
      destinyActive ||
      artifactsActive ||
      controlsActive ||
      calendarActive ||
      spotifyActive ||
      youtubeActive ||
      infoActive ||
      cheatsActive ||
      cosmeticsActive;
    this.skillTreeWorld.setVisible(skillsActive);
    this.skillViewportBackground.setVisible(skillsActive);
    this.specialUiGraphics.setVisible(specialActive);
    this.specialMainContainer.setVisible(specialActive);
    this.specialDerivedContainer.setVisible(specialActive);
    this.specialStatsText.setVisible(false);
    this.specialChanceText.setVisible(false);
    this.inventoryItemsText.setVisible(false);
    this.customizationText.setVisible(false);
    this.cardsText.setVisible(false);
    this.spellsText.setVisible(false);
    this.questListText.setVisible(false);
    this.factionsText.setVisible(false);
    this.factionContainer.setVisible(factionsActive);
    this.structuredContainer.setVisible(structuredActive);
    this.updateSpotifyPanelVisibility();
    this.updateYouTubePanelVisibility();
    this.styleContainer.setVisible(false);
    this.achievementTree?.setVisible(achievementsActive);
    if (
      !spellsActive &&
      !maneuversActive &&
      !specialActive &&
      !questsActive &&
      !datingActive &&
      !peopleActive &&
      !companionsActive &&
      !atmosphereActive &&
      !destinyActive &&
      !artifactsActive &&
      !cosmeticsActive &&
      !cheatsActive
    ) {
      this.scrollHintText.setVisible(false);
    }
    if (!spellsActive) {
      this.resetScrollableText(this.spellsText);
    }
    if (!specialActive) {
      this.specialUiGraphics.clear();
      this.clearSpecialMainContent();
      this.clearSpecialDerivedContent();
      this.resetScrollableText(this.specialStatsText);
      this.specialChanceText.setY(this.detailPanel.y + 14);
      this.specialChanceScrollOffset = 0;
    }
    if (
      !questsActive &&
      !datingActive &&
      !peopleActive &&
      !companionsActive &&
      !atmosphereActive &&
      !destinyActive &&
      !artifactsActive &&
      !spotifyActive &&
      !cheatsActive
    ) {
      this.resetScrollableText(this.questListText);
    }
    if (!cosmeticsActive) {
      this.resetScrollableText(this.customizationText);
      this.clearStyleContent();
    }
    if (!factionsActive) {
      this.clearFactionContent();
    }
    if (!structuredActive) {
      this.clearStructuredContent();
    }
    if (!inventoryActive) {
      this.resetScrollableText(this.inventoryItemsText);
    }
    if (!cosmeticsActive) {
      this.clearCustomizationHover();
    }
    const mapActive = this.activeTab === 'map';
    this.worldMap.setVisible(mapActive);
    if (mapActive) {
      this.detailTitle.setVisible(false);
      this.detailSubtitle.setVisible(false);
      this.detailRankText.setVisible(false);
      this.detailBody.setVisible(false);
    }
    this.graphContainer.setVisible(graphActive);
    this.graphBackground.setVisible(graphActive);
    this.graphTitle.setVisible(graphActive);
    this.graphGraphics.setVisible(graphActive);
    this.graphLabels.setVisible(graphActive);
    if (graphActive) {
      this.drawLuckGraphPanel();
    } else {
      this.graphGraphics.clear();
      this.graphLabels.setText('');
    }
    if (cheatsActive) {
      // Cheat input elements are no longer used; the new UI has Enable buttons on each card.
      this.cheatContainer.setVisible(false);
    } else {
      this.cheatInputFocused = false;
      this.cheatContainer.setVisible(false);
    }

    if (this.stubText) {
      const mapActive = this.activeTab === 'map';
      const showStub =
        !skillsActive &&
        !specialActive &&
        !inventoryActive &&
        !cosmeticsActive &&
        !cardsActive &&
        !spellsActive &&
        !maneuversActive &&
        !mapActive &&
        !graphActive &&
        !cheatsActive &&
        !peopleActive &&
        !companionsActive &&
        !atmosphereActive &&
        !datingActive &&
        !destinyActive &&
        !artifactsActive &&
        !questsActive &&
        !factionsActive &&
        !controlsActive &&
        !calendarActive &&
        !spotifyActive &&
        !infoActive &&
        !achievementsActive;
      this.stubText.setVisible(showStub);
      if (showStub) {
        const tab = TAB_DEFINITIONS.find((def) => def.id === this.activeTab);
        if (tab && tab.i18nPlaceholderKey) {
          const placeholderKey = tab.i18nPlaceholderKey;
          this.stubText.setText(i18n.getFeatureString(placeholderKey));
        } else {
          this.stubText.setText(i18n.getFeatureString('skillTreeStubText'));
        }
      }
    }

    if (achievementsActive) {
      this.detailPanel.setVisible(false);
      this.detailTitle.setVisible(false);
      this.detailSubtitle.setVisible(false);
      this.detailRankText.setVisible(false);
      this.detailBody.setVisible(false);
      this.achievementTree?.refresh();
      if (!this.hintSticky) {
        this.hintText.setText(
          this.currentInputMode === 'controller'
            ? 'Achievements: right stick pans the tree. Use the highlighted achievement for details.'
            : 'Achievements: drag to pan, mouse wheel to zoom, click portraits for details.',
        );
        this.hintText.setColor('#fff3a8');
      }
    } else if (specialActive) {
      this.detailPanel.setVisible(false);
      this.refreshSpecialPanel();
      this.detailTitle.setVisible(false);
      this.detailSubtitle.setVisible(false);
      this.detailRankText.setVisible(false);
      this.detailBody.setVisible(false);
      if (!this.hintSticky) {
        this.hintText.setText(
          this.currentInputMode === 'controller'
            ? `SPECIAL: left stick selects a stat control; ${this.confirmKeyLabel()} activates it.`
            : 'SPECIAL: click +/- to preview, then apply or reset.',
        );
        this.hintText.setColor('#9ad1ff');
      }
    } else {
      this.detailPanel.setVisible(true);
    }

    if (structuredActive) {
      this.buildStructuredTabContent(this.activeTab);
      this.structuredScrollScheduler.markBuilt(this.getStructuredScrollOffset());
      if (!this.hintSticky) {
        const hintByTab: Partial<Record<TabId, string>> = {
          inventory: i18n.getFeatureString('hintInventory'),
          equipment: `Equipment: select gear, compare modifiers, press ${this.confirmKeyLabel()} to equip or unequip.`,
          items: 'Items: click rows for details. Press U to use selected consumables.',
          cards: i18n.getFeatureString('cardHintCards'),
          spells: `Spells: click an available row to bind ${this.primaryAbilityKeyLabel()}.`,
          maneuvers: `Maneuvers: equip one learned technique; use ${getPrimaryBindingLabelForDisplay('maneuver.activate', this.currentInputMode)} during play.`,
          people: i18n.getFeatureString('hintPeople'),
          companions: 'Herd: feed companions to raise bond tiers and hunting bonuses.',
          atmosphere:
            'Atmosphere: inspect the current sky, season, local weather translation, and gameplay modifiers.',
          dating: i18n.getFeatureString('hintDating'),
          quests: i18n.getFeatureString('hintQuests'),
          destiny: i18n.getFeatureString('hintDestiny'),
          artifacts: i18n.getFeatureString('hintArtifacts'),
          calendar: 'Calendar: browse months and tap a day to see its birthdays.',
          controls: 'Controls: browse canonical actions and defaults by input mode.',
          cheats: 'Cheats: click to view codes, then type and apply.',
          spotify: 'Spotify: paste a link and use the embedded player controls.',
          youtube: 'YouTube: paste a link, then resume to watch it top-right.',
          info: 'Browse grouped menu systems and current run tools.',
        };
        this.hintText.setText(
          hintByTab[this.activeTab] ?? i18n.getFeatureString('skillTreeStubText'),
        );
        this.hintText.setColor('#9ad1ff');
      }
    }

    if (!structuredActive && inventoryActive) {
      const items = this.scene.inventory.getAllItems();
      if (items.length === 0) {
        this.inventoryItemsText.setText(i18n.getFeatureString('noItemsInInventory'));
        this.inventoryIndex = [];
      } else {
        const lines: string[] = [];
        const index: string[] = [];
        const slots = EQUIPMENT_SLOTS;
        for (const slot of slots) {
          const current = this.scene.inventory.getEquipped(slot as EquipmentSlot);
          if (current) {
            const label = (slot as string).charAt(0).toUpperCase() + (slot as string).slice(1);
            lines.push(`[Unequip ${label}]`);
            index.push(`unequip:${slot}`);
          }
        }
        for (const [itemId, count] of items) {
          const item = getItem(itemId) as Item | undefined;
          const name = item?.name ?? itemId;
          let suffix = '';
          if (item && item.kind === 'equipment') {
            const isEq = this.scene.inventory.getEquipped(item.slot as EquipmentSlot) === itemId;
            if (isEq) suffix = ` (${i18n.getFeatureString('labelEquipped')})`;
          }
          const category = item?.category ? String(item.category) : 'item';
          const prefix =
            item?.kind === 'equipment'
              ? `[${this.confirmKeyLabel()}] `
              : `[${category.charAt(0).toUpperCase()}] `;
          lines.push(`${prefix}${name} x${count}${suffix}`);
          index.push(itemId);
        }
        this.inventoryItemsText.setText(lines.join('\n'));
        this.inventoryIndex = index;
        if (!this.hintSticky) {
          this.hintText.setText(i18n.getFeatureString('hintInventory'));
          this.hintText.setColor('#9ad1ff');
        }
      }
    }

    if (!structuredActive && cardsActive) {
      this.cardsText.setText(this.formatCardCollection(this.scene.getCardCollectionForMenu()));
      this.detailTitle.setText(i18n.getFeatureString('cardDetailCollection')).setVisible(true);
      this.detailSubtitle.setText('Collection').setVisible(true);
      this.detailRankText.setText('').setVisible(false);
      this.detailBody.setText(i18n.getFeatureString('cardCollectionInfo')).setVisible(true);
      if (!this.hintSticky) {
        this.hintText.setText(i18n.getFeatureString('cardHintCards'));
        this.hintText.setColor('#9ad1ff');
      }
    }

    if (!structuredActive && spellsActive) {
      this.refreshSpellsText();
      this.applyScrollableTextOffset('spells', this.spellsText);
      this.detailTitle.setText(i18n.getFeatureString('detailQSlot')).setVisible(true);
      this.detailSubtitle.setText(i18n.getFeatureString('detailSpellsTitle')).setVisible(true);
      this.detailRankText.setText('').setVisible(false);
      this.detailBody
        .setText(
          `${this.primaryAbilityKeyLabel()} now resolves through a bindable action slot. Spell casts can share this tab with future follower commands.`,
        )
        .setVisible(true);
      if (!this.hintSticky) {
        this.hintText.setText(
          `Spells: click an available row to bind ${this.primaryAbilityKeyLabel()}.`,
        );
        this.hintText.setColor('#ffbdfd');
      }
    }

    if (!structuredActive && questsActive) {
      this.questListText.setText(this.formatQuestInfo(this.scene.getAcceptedQuestList()));
      this.applyScrollableTextOffset('quests', this.questListText);
      this.detailTitle.setText('Quests').setVisible(true);
      this.detailSubtitle.setText(i18n.getFeatureString('detailAcceptedTasks')).setVisible(true);
      this.detailRankText.setText('').setVisible(false);
      this.detailBody
        .setText(
          'Only quests accepted during this run appear here. Accepted or completed quests are not offered again.',
        )
        .setVisible(true);
      if (!this.hintSticky) {
        this.hintText.setText(i18n.getFeatureString('hintQuests'));
        this.hintText.setColor('#9ad1ff');
      }
    }

    if (!structuredActive && datingActive) {
      this.questListText.setText(this.formatDatingInfo(this.handlers.getDatingView?.() ?? []));
      this.applyScrollableTextOffset('dating', this.questListText);
      this.detailTitle.setText(i18n.getFeatureString('datingTitle')).setVisible(true);
      this.detailSubtitle.setText(i18n.getFeatureString('detailRelationships')).setVisible(true);
      this.detailRankText.setText('').setVisible(false);
      this.detailBody
        .setText(
          'Romance is opt-in. Flirt, gift, or ask someone out in dialogue to create a route. Jealousy and neglect only matter after that.',
        )
        .setVisible(true);
      if (!this.hintSticky) {
        this.hintText.setText(i18n.getFeatureString('hintDating'));
        this.hintText.setColor('#ffbdfd');
      }
    }

    if (!structuredActive && peopleActive) {
      this.questListText.setText(this.formatPeopleInfo(this.handlers.getPeopleView?.() ?? []));
      this.applyScrollableTextOffset('people', this.questListText);
      this.detailTitle.setText(i18n.getFeatureString('peopleTitle')).setVisible(true);
      this.detailSubtitle.setText(i18n.getFeatureString('detailActorJournal')).setVisible(true);
      this.detailRankText.setText('').setVisible(false);
      this.detailBody
        .setText(
          'People collects actor memories, social ties, revealed secrets, and current moods. Ask NPCs about rumors, family, the King, or themselves to fill it.',
        )
        .setVisible(true);
      if (!this.hintSticky) {
        this.hintText.setText(i18n.getFeatureString('hintPeople'));
        this.hintText.setColor('#9ad1ff');
      }
    }

    if (factionsActive) {
      this.buildFactionContent();
      if (!this.hintSticky) {
        this.hintText.setText(i18n.getFeatureString('hintFactions'));
        this.hintText.setColor('#9ad1ff');
      }
    }

    if (!structuredActive && destinyActive) {
      const lines = this.handlers.getDestinyView?.() ?? [];
      this.questListText.setText(
        lines.length > 0 ? lines.join('\n') : 'DESTINY 3 systems offline.',
      );
      this.applyScrollableTextOffset('destiny', this.questListText);
      this.detailTitle.setText(i18n.getFeatureString('destinyTitle')).setVisible(true);
      this.detailSubtitle.setText(i18n.getFeatureString('destinyGuardianState')).setVisible(true);
      this.detailRankText.setText('').setVisible(false);
      this.detailBody
        .setText(
          'Tracks current Starforged activity, power, equipment, ability charge, super charge, active surges, and recent rewards.',
        )
        .setVisible(true);
      if (!this.hintSticky) {
        this.hintText.setText(i18n.getFeatureString('hintDestiny'));
        this.hintText.setColor('#9df7ff');
      }
    }

    if (!structuredActive && artifactsActive) {
      const artifacts = this.handlers.getArtifactView?.() ?? [];
      this.questListText.setText(this.formatArtifactsInfo(artifacts));
      this.applyScrollableTextOffset('artifacts', this.questListText);
      this.detailTitle.setText(i18n.getFeatureString('artifactsTitle')).setVisible(true);
      this.detailSubtitle.setText(i18n.getFeatureString('detailRunModifiers')).setVisible(true);
      this.detailRankText.setText('').setVisible(false);
      this.detailBody
        .setText(
          'Artifacts are passive run modifiers recovered from Moleman excavation caches. No inventory management required.',
        )
        .setVisible(true);
      if (!this.hintSticky) {
        this.hintText.setText(i18n.getFeatureString('hintArtifacts'));
        this.hintText.setColor('#d8b4ff');
      }
    }

    if (!structuredActive && infoActive) {
      this.questListText.setVisible(true);
      this.questListText.setText(
        'Use the grouped tabs above to manage growth, gear, world state, and system tools.',
      );
      this.detailTitle.setText('Info').setVisible(true);
      this.detailSubtitle.setText(i18n.getFeatureString('detailMenu')).setVisible(true);
      this.detailRankText.setText('').setVisible(false);
      this.detailBody
        .setText(
          'Growth holds skills. Gear holds items, style, and cards. World holds map, quests, and factions.',
        )
        .setVisible(true);
    }

    if (cheatsActive) {
      if (!this.hintSticky) {
        this.hintText.setText(i18n.getFeatureString('hintCheats'));
        this.hintText.setColor('#9ad1ff');
      }
    }

    if (graphActive) {
      this.detailTitle.setText(i18n.getFeatureString('luckGraphTitle')).setVisible(true);
      this.detailSubtitle.setText(i18n.getFeatureString('luckGraphSubtitle')).setVisible(true);
      this.detailRankText.setText('').setVisible(false);
      this.detailBody
        .setText(
          'Plots the provided table. X uses a log scale so the 130 outlier can share the same graph with the smaller values.',
        )
        .setVisible(true);
      if (!this.hintSticky) {
        this.hintText.setText(i18n.getFeatureString('hintGraph'));
        this.hintText.setColor('#9ad1ff');
      }
    }

    if (cosmeticsActive) {
      this.buildCosmeticsContent();
      this.normalizeControllerActionIndex();
      this.drawControllerFocus();
      if (!this.hintSticky) {
        this.hintText.setText(i18n.getFeatureString('hintCustomization'));
        this.hintText.setColor('#9ad1ff');
      }
    } else if (
      !structuredActive &&
      this.activeTab !== 'equipment' &&
      this.activeTab !== 'items' &&
      this.activeTab !== 'skills' &&
      this.activeTab !== 'special' &&
      this.activeTab !== 'spells' &&
      this.activeTab !== 'cards' &&
      this.activeTab !== 'people' &&
      this.activeTab !== 'atmosphere' &&
      this.activeTab !== 'dating' &&
      this.activeTab !== 'destiny' &&
      this.activeTab !== 'quests' &&
      this.activeTab !== 'factions' &&
      this.activeTab !== 'map' &&
      this.activeTab !== 'info' &&
      this.activeTab !== 'controls' &&
      this.activeTab !== 'calendar' &&
      this.activeTab !== 'spotify' &&
      this.activeTab !== 'cheats' &&
      this.activeTab !== 'graph' &&
      this.activeTab !== 'achievements'
    ) {
      this.customizationRowMap = [];
      this.clearPerkDetails(true);
    }

    if (!skillsActive) {
      this.connectionGraphics.clear();
      for (const child of this.skillTreeChromeObjects.splice(0)) {
        child.destroy();
      }
      for (const visual of this.nodeVisuals.values()) {
        visual.container.setVisible(false);
      }
      this.skillTreeWorld.setVisible(false);
      return;
    }

    this.skillTreeWorld.setVisible(true);

    this.updateSkillTreeNodeLayout(perks);
    this.drawConnections(perks);

    for (const [perkId, visual] of this.nodeVisuals) {
      visual.container.setVisible(true);

      let state: SkillPerkState;
      try {
        state = this.system.getPurchaseState(perkId);
      } catch {
        visual.container.setVisible(false);
        continue;
      }

      const maxRank = visual.definition.costByRank.length;
      const nextCost = state.status === 'maxed' ? undefined : state.cost;

      visual.rankText.setText(
        i18n
          .getFeatureString('skillTreeRankLabel')
          .replace('{rank}', String(Math.min(state.rank, maxRank)))
          .replace('{max}', String(maxRank)),
      );
      if (state.status === 'maxed') {
        visual.costText.setText(i18n.getFeatureString('skillTreeMaxedLabel'));
      } else if (nextCost !== undefined) {
        visual.costText.setText(i18n.getFeatureString('skillTreeCostLabel') + ' ' + nextCost);
      } else {
        visual.costText.setText('');
      }

      let fillColor = 0x122031;
      let strokeColor = 0x244155;
      let textColor = '#7895b4';
      let costColor = '#7895b4';
      const branchAccent = this.getBranchAccent(visual.definition.branch);
      const branchAccentCss = `#${branchAccent.toString(16).padStart(6, '0')}`;

      if (state.rank > 0) {
        fillColor = branchAccent;
        strokeColor = 0xffffff;
        textColor = '#ffffff';
        costColor = '#cfe5ff';
      }

      switch (state.status) {
        case 'available':
          if (state.rank === 0) {
            fillColor = 0x101d2a;
            strokeColor = branchAccent;
            textColor = '#c8ffe1';
            costColor = '#c8ffe1';
          }
          break;
        case 'unaffordable':
          if (state.rank === 0) {
            fillColor = 0x1a2b40;
            strokeColor = branchAccent;
            textColor = branchAccentCss;
            costColor = '#9ad1ff';
          } else {
            costColor = '#9ad1ff';
          }
          break;
        case 'locked':
          fillColor = 0x101824;
          strokeColor = 0x202f40;
          textColor = '#546881';
          costColor = '#546881';
          break;
        case 'maxed':
          // already covered by rank > 0
          break;
      }

      visual.button.setFillStyle(fillColor, 1);
      visual.button.setStrokeStyle(2, strokeColor, 1);
      visual.label.setColor(textColor);
      visual.rankText.setColor(textColor);
      visual.costText.setColor(costColor);
      visual.rankText.setVisible(false);
      visual.costText.setVisible(false);

      if (visual.button.input) {
        visual.button.input.cursor = state.status === 'available' ? 'pointer' : 'default';
      }
    }
    if (this.detailPinned && this.detailPerkId) {
      if (!this.populatePerkDetails(this.detailPerkId)) {
        this.clearPerkDetails(true);
      }
    }
    if (this.currentInputMode === 'controller') {
      this.focusControllerSkill();
    }
  }

  private formatQuestInfo(quests: Quest[]): string {
    this.questRowMap = [];
    if (quests.length === 0) {
      return i18n.getFeatureString('noAcceptedQuests');
    }

    const activeIds = new Set(this.scene.activeQuests.map((quest) => quest.id));
    const completedIds = new Set(this.scene.completedQuests);
    const acceptedIds = new Set(this.scene.acceptedQuests);
    const trackedQuestId =
      typeof (this.scene as unknown as Record<string, (...args: unknown[]) => unknown | undefined>)
        .getActiveQuestMarkerQuestId === 'function'
        ? ((
            this.scene as unknown as Record<string, (...args: unknown[]) => unknown | undefined>
          ).getActiveQuestMarkerQuestId() as string | undefined)
        : undefined;
    let row = 0;

    const blocks = quests.map((quest) => {
      const marker = completedIds.has(quest.id)
        ? '[x]'
        : activeIds.has(quest.id)
          ? '[>]'
          : acceptedIds.has(quest.id)
            ? '[-]'
            : '[ ]';
      const trackingMarker = trackedQuestId === quest.id ? '[*]' : '[ ]';
      const subtasks =
        typeof (
          this.scene as unknown as Record<string, (...args: unknown[]) => unknown | undefined>
        ).getQuestSubtasks === 'function'
          ? ((
              this.scene as unknown as Record<string, (...args: unknown[]) => unknown | undefined>
            ).getQuestSubtasks(quest.id) as string[])
          : [];
      const objectives =
        typeof (
          this.scene as unknown as Record<string, (...args: unknown[]) => unknown | undefined>
        ).getQuestObjectiveSummaries === 'function'
          ? ((
              this.scene as unknown as Record<string, (...args: unknown[]) => unknown | undefined>
            ).getQuestObjectiveSummaries(quest.id) as QuestObjectiveSummary[])
          : [];
      const subtaskText =
        subtasks.length > 0 ? `\n${subtasks.map((line) => `  ${line}`).join('\n')}` : '';
      const objectiveText =
        objectives.length > 0
          ? `\n  Objective: ${objectives
              .map((objective) => this.formatQuestObjective(objective))
              .join(' / ')}`
          : '\n  Objective: no fixed room';
      const questStrings = i18n.getQuestString(quest.id) ?? {
        label: quest.label,
        description: quest.description,
      };
      const block = `${trackingMarker}${marker} ${questStrings.label}: ${questStrings.description}${objectiveText}${subtaskText}`;
      const lineCount = block.split('\n').length;
      this.questRowMap.push({ startRow: row, endRow: row + lineCount - 1, questId: quest.id });
      row += lineCount + 2;
      return block;
    });
    return blocks.join('\n\n');
  }

  private formatQuestObjective(objective: QuestObjectiveSummary): string {
    const { x, y, z } = objective.coordinates;
    return `${objective.label} (${x}, ${y}, ${z})`;
  }

  private formatDatingInfo(views: readonly DatingCandidateView[]): string {
    if (views.length === 0) {
      return [
        i18n.getFeatureString('noActiveRelationships'),
        '',
        'Talk to village residents, goblin guards, wanderers, or stranger things.',
        'Choose Flirt, Gift, or Ask out to opt in. Ignoring romance choices keeps this system quiet.',
      ].join('\n');
    }
    return views
      .map((view) => {
        const species = view.species
          .split('-')
          .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
          .join(' ');
        return [
          view.displayName,
          `${species} / ${view.factionLabel}`,
          `Stage: ${view.stage}`,
          `Affection ${view.affection} | Trust ${view.trust} | Jealousy ${view.jealousy} | Resentment ${view.resentment}`,
          `Fear ${view.fear} | Fascination ${view.fascination} | Last seen ${view.lastSeenRoomsAgo} rooms ago`,
          view.personality ? `Personality: ${view.personality}` : '',
          view.personalityDescription ?? '',
          `Likes: ${view.likes.length > 0 ? view.likes.join(', ') : 'unknown'}`,
          view.memories && view.memories.length > 0
            ? `Memories: ${view.memories.map((memory) => memory.summary).join(' / ')}`
            : '',
          view.warning ? `Warning: ${view.warning}` : '',
        ]
          .filter(Boolean)
          .join('\n');
      })
      .join('\n\n');
  }

  private formatPeopleInfo(views: readonly ActorJournalEntry[]): string {
    if (views.length === 0) {
      return [
        'No people known yet.',
        '',
        'Talk to town residents, witness events, ask rumors, or create relationship routes.',
        'The actor journal fills when the simulation has facts worth remembering.',
      ].join('\n');
    }

    return views
      .map((view) =>
        [
          view.name,
          `${view.role}${view.faction ? ` / ${view.faction}` : ''}${view.roomId ? ` / ${view.roomId}` : ''}`,
          `Mood: ${view.mood}${view.health ? ` | Health: ${view.health}` : ''}`,
          view.socialTies.length > 0 ? `Ties: ${view.socialTies.join(' / ')}` : '',
          view.reveals.length > 0 ? `Reveals: ${view.reveals.join(' / ')}` : '',
          view.knownFacts.length > 0 ? `Known: ${view.knownFacts.join(' / ')}` : '',
          view.memories.length > 0 ? `Memory: ${view.memories.join(' / ')}` : '',
        ]
          .filter(Boolean)
          .join('\n'),
      )
      .join('\n\n');
  }

  private formatArtifactsInfo(artifacts: readonly ArtifactView[]): string {
    if (artifacts.length === 0) {
      return [
        i18n.getFeatureString('noArtifactsRecovery'),
        '',
        'Find a Moleman Dig Site, expose Artifact Caches, and keep the strange little advantages for this run.',
      ].join('\n');
    }
    return artifacts
      .map((artifact) =>
        [
          `${artifact.icon} ${artifact.name}`,
          `Rarity: ${artifact.rarity}`,
          artifact.description,
        ].join('\n'),
      )
      .join('\n\n');
  }

  private formatAtmosphereInfo(view: ResolvedAtmosphereView | undefined): string[] {
    if (!view) {
      return ['Atmosphere data is unavailable.'];
    }
    const state = view.state;
    const intensity = `${Math.round(state.weatherIntensity * 100)}%`;
    const progress = `${Math.round(state.phaseProgress * 100)}%`;
    const nextRoll = state.remainingWeatherPhaseTicks <= 1 ? 'Shift soon' : 'Holding';
    const juice = view.activeJuice.length > 0 ? view.activeJuice.join(', ') : 'none';
    const bias = Object.entries(view.gameplay.animalSpawnBiasAdd)
      .filter(([, value]) => Number(value) !== 0)
      .map(([kind, value]) => `${kind} ${Number(value) > 0 ? '+' : ''}${value}`)
      .join(', ');
    return [
      view.playerSummary.oneLine ?? 'Sky, light, and body',
      `Sky: ${view.playerSummary.skyLabel}`,
      `Local Air: ${view.playerSummary.localLabel}`,
      `Light: ${view.playerSummary.lightLabel}${view.darkness.lanternRecommended ? ' - lantern helpful' : ''}`,
      `Shelter: ${view.playerSummary.shelterLabel}`,
      `Weather Shift: ${nextRoll}`,
      `Body: ${view.effects.includes('heat-pressure') ? 'Heat building' : view.effects.includes('cold-pressure') ? 'Cold building' : 'Stable'}`,
      `Debug: ${progress} phase, ${intensity} intensity, juice ${juice}`,
      `Debug: Visibility ${Math.round(view.gameplay.visibilityScalar * 100)}%, heat ${Math.round(view.gameplay.heatRateScalar * 100)}%, cold ${Math.round(view.gameplay.coldRateScalar * 100)}%`,
      `Debug: Animals ${Math.round(view.gameplay.animalSpawnChanceScalar * 100)}%${bias ? ` (${bias})` : ''}`,
      `Debug: Enemy Activity ${Math.round(view.gameplay.enemySpawnChanceScalar * 100)}%`,
      `Lightning: ${view.gameplay.lightningProfile.enabled ? 'telegraphed' : 'off'}`,
      'Shortcut: Shift+W cycles global weather for testing.',
    ];
  }

  private getDayClockProgress(view: ResolvedAtmosphereView): number {
    const order = ['dawn', 'day', 'dusk', 'night'] as const;
    const index = Math.max(0, order.indexOf(view.state.dayPhase));
    const completed = order
      .slice(0, index)
      .reduce((sum, phase) => sum + DAY_PHASE_DURATIONS_MS[phase], 0);
    const current = DAY_PHASE_DURATIONS_MS[view.state.dayPhase] ?? 1;
    const total = order.reduce((sum, phase) => sum + DAY_PHASE_DURATIONS_MS[phase], 0);
    return (completed + current * view.state.phaseProgress) / total;
  }

  private getSeasonClockProgress(view: ResolvedAtmosphereView): number {
    const order = ['spring', 'summer', 'autumn', 'winter'];
    const index = Math.max(0, order.indexOf(view.state.season));
    const dayInSeason = positiveMod(view.state.worldDay, 7) / 7;
    return (index + dayInSeason) / order.length;
  }

  private formatCardCollection(collection: CardCollection): string {
    const owned = CARD_DEFINITIONS.map((card) => ({
      card,
      count: Number(collection[card.id] ?? 0),
    })).filter((entry) => entry.count > 0);

    if (owned.length === 0) {
      return i18n.getFeatureString('noCardsOwned');
    }

    const total = owned.reduce((sum, entry) => sum + entry.count, 0);
    const lines = [`${i18n.getFeatureString('cardsOwnedHeader')} ${total}`, ''];
    for (const { card, count } of owned) {
      lines.push(
        `[x${count}] ${card.name}`,
        `  ${card.suit} / ${card.chips} chips / ${card.rarity}`,
        `  ${card.description}`,
        '',
      );
    }
    return lines.join('\n').trimEnd();
  }

  private drawLuckGraphPanel(): void {
    this.graphGraphics.clear();
    const left = this.graphBackground.x + 48;
    const top = this.graphBackground.y + 44;
    const width = this.graphBackground.width - 76;
    const height = this.graphBackground.height - 104;
    const bottom = top + height;
    const right = left + width;

    const xValues = LUCK_GRAPH_POINTS.map((point) => Math.log10(Math.max(0.001, point.outOf10)));
    const yValues = LUCK_GRAPH_POINTS.map((point) => point.luck);
    const minX = Math.min(...xValues);
    const maxX = Math.max(...xValues);
    const minY = Math.min(-0.2, ...yValues);
    const maxY = Math.max(1.2, ...yValues);
    const xRange = Math.max(0.001, maxX - minX);
    const yRange = Math.max(0.001, maxY - minY);
    const plotX = (value: number) =>
      left + ((Math.log10(Math.max(0.001, value)) - minX) / xRange) * width;
    const plotY = (value: number) => bottom - ((value - minY) / yRange) * height;

    this.graphGraphics.lineStyle(1, 0x244155, 0.8);
    for (let i = 0; i <= 4; i += 1) {
      const y = top + (height / 4) * i;
      this.graphGraphics.beginPath();
      this.graphGraphics.moveTo(left, y);
      this.graphGraphics.lineTo(right, y);
      this.graphGraphics.strokePath();
    }
    for (let i = 0; i <= 4; i += 1) {
      const x = left + (width / 4) * i;
      this.graphGraphics.beginPath();
      this.graphGraphics.moveTo(x, top);
      this.graphGraphics.lineTo(x, bottom);
      this.graphGraphics.strokePath();
    }

    this.graphGraphics.lineStyle(2, 0x9ad1ff, 0.95);
    this.graphGraphics.beginPath();
    this.graphGraphics.moveTo(left, bottom);
    this.graphGraphics.lineTo(right, bottom);
    this.graphGraphics.moveTo(left, top);
    this.graphGraphics.lineTo(left, bottom);
    this.graphGraphics.strokePath();

    const sorted = [...LUCK_GRAPH_POINTS].sort((a, b) => a.outOf10 - b.outOf10);
    this.graphGraphics.lineStyle(2, 0x5dd6a2, 0.78);
    this.graphGraphics.beginPath();
    sorted.forEach((point, index) => {
      const x = plotX(point.outOf10);
      const y = plotY(point.luck);
      if (index === 0) {
        this.graphGraphics.moveTo(x, y);
      } else {
        this.graphGraphics.lineTo(x, y);
      }
    });
    this.graphGraphics.strokePath();

    for (const point of LUCK_GRAPH_POINTS) {
      const x = plotX(point.outOf10);
      const y = plotY(point.luck);
      const highlight = point.luck >= 0.9 ? 0xffd166 : point.luck < 0 ? 0xff6b6b : 0x5dd6a2;
      this.graphGraphics.fillStyle(highlight, 0.95).fillCircle(x, y, 4);
      this.graphGraphics.lineStyle(1, 0xffffff, 0.8).strokeCircle(x, y, 4.5);
    }

    const zeroY = plotY(0);
    if (zeroY >= top && zeroY <= bottom) {
      this.graphGraphics.lineStyle(1, 0xffffff, 0.38);
      this.graphGraphics.beginPath();
      this.graphGraphics.moveTo(left, zeroY);
      this.graphGraphics.lineTo(right, zeroY);
      this.graphGraphics.strokePath();
    }

    this.graphLabels.setText(
      [
        `Y luck: ${minY.toFixed(2)} to ${maxY.toFixed(2)}`,
        `X out of 10: ${Math.min(...LUCK_GRAPH_POINTS.map((p) => p.outOf10)).toString()} to ${Math.max(...LUCK_GRAPH_POINTS.map((p) => p.outOf10)).toString()} (log)`,
      ].join('\n'),
    );
  }

  private buildTabs(): void {
    const layout = this.getPauseMenuLayout();
    const startX = layout.topTabs.x;
    const primaryY = layout.topTabs.y + 17;
    const secondaryY = layout.subTabs.y + 14;
    const showHand = TAB_DEFINITIONS.length > 1;
    const primaryGap = 14;
    const primaryTabWidth = Math.min(106, Math.floor((layout.topTabs.width - primaryGap * 3) / 4));
    const secondaryStartX = layout.subTabs.x;
    const secondaryTabWidth = 110;

    let primaryX = startX;
    for (const primary of PRIMARY_TAB_DEFINITIONS) {
      const icon = this.scene.add
        .image(primaryX + 14, primaryY, PRIMARY_TAB_ICON_KEYS[primary.id])
        .setOrigin(0.5)
        .setDisplaySize(18, 18)
        .setInteractive({ useHandCursor: true });
      const resolvedLabel = resolvePrimaryLabel(primary.id).toUpperCase();
      const label = this.scene.add
        .text(primaryX + 28, primaryY, resolvedLabel, {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#7895b4',
          backgroundColor: 'rgba(0,0,0,0)',
          fixedWidth: primaryTabWidth - 30,
          padding: { left: 4, right: 4, top: 4, bottom: 4 },
        })
        .setOrigin(0, 0.5)
        .setInteractive({ useHandCursor: true });

      const activate = () => {
        this.setActivePrimaryTab(primary.id);
      };
      const over = () => {
        if (primary.id !== this.activePrimaryTab) {
          label.setColor('#9ad1ff');
          icon.setTint(0x9ad1ff);
        }
      };
      const out = () => {
        this.updateTabVisuals();
      };
      label.on('pointerdown', activate);
      icon.on('pointerdown', activate);
      label.on('pointerover', over);
      icon.on('pointerover', over);
      label.on('pointerout', out);
      icon.on('pointerout', out);

      this.container.add(icon);
      this.container.add(label);
      this.primaryTabIcons.set(primary.id, icon);
      this.primaryTabLabels.set(primary.id, label);
      primaryX += primaryTabWidth + primaryGap;
    }

    let currentX = secondaryStartX;
    for (const tab of TAB_DEFINITIONS) {
      const icon = this.scene.add
        .image(currentX + 12, secondaryY, TAB_ICON_KEYS[tab.id])
        .setOrigin(0.5)
        .setDisplaySize(16, 16)
        .setInteractive({ useHandCursor: showHand });
      const resolvedLabel =
        resolveTabLabel(tab).toUpperCase() +
        (tab.id === 'status' && hydration(this.scene) < 10 ? ' !' : '');
      const label = this.scene.add
        .text(currentX + 26, secondaryY, resolvedLabel, {
          fontFamily: 'monospace',
          fontSize:
            Math.max(
              9,
              Math.min(13, Math.floor((secondaryTabWidth - 38) / (resolvedLabel.length * 0.61))),
            ) + 'px',
          color: '#7895b4',
          backgroundColor: 'rgba(0,0,0,0)',
          fixedWidth: secondaryTabWidth - 26,
          padding: { left: 6, right: 6, top: 4, bottom: 4 },
        })
        .setOrigin(0, 0.5)
        .setInteractive({ useHandCursor: showHand });

      const activate = () => {
        this.setActiveTab(tab.id);
      };
      const over = () => {
        if (tab.id !== this.activeTab) {
          label.setColor('#9ad1ff');
          icon.setTint(0x9ad1ff);
        }
      };
      const out = () => {
        this.updateTabVisuals();
      };
      label.on('pointerdown', activate);
      icon.on('pointerdown', activate);
      label.on('pointerover', over);
      icon.on('pointerover', over);
      label.on('pointerout', out);
      icon.on('pointerout', out);

      this.container.add(icon);
      this.container.add(label);
      this.tabIcons.set(tab.id, icon);
      this.tabLabels.set(tab.id, label);

      currentX += secondaryTabWidth + 12;
    }
    this.layoutSecondaryTabs();
  }

  private getSkillTreeBounds(): UiRect {
    return {
      x: TREE_PADDING.horizontal - 12,
      y: TREE_PADDING.top - 12,
      width:
        this.options.width -
        DETAIL_PANEL_WIDTH -
        DETAIL_PANEL_MARGIN -
        TREE_PADDING.horizontal * 2 +
        24,
      height: this.getScrollableViewportHeight() + 18,
    };
  }

  private getSkillBranches(perks: readonly SkillPerkDefinition[]): string[] {
    return [...new Set(perks.filter((perk) => perk.kind !== 'combo').map((perk) => perk.branch))];
  }

  private getBranchAccent(branch: string): number {
    const normalized = branch.toLowerCase();
    if (normalized.includes('survival') || normalized.includes('heart'))
      return uiColors.accentSurvival;
    if (normalized.includes('utility') || normalized.includes('fortitude'))
      return uiColors.accentUtility;
    if (normalized.includes('flow') || normalized.includes('momentum')) return uiColors.accentFlow;
    if (
      normalized.includes('predator') ||
      normalized.includes('command') ||
      normalized.includes('hunting')
    )
      return uiColors.accentCommand;
    if (
      normalized.includes('arcane') ||
      normalized.includes('arcana') ||
      normalized.includes('mana')
    )
      return uiColors.accentArcana;
    if (normalized.includes('growth')) return uiColors.accentGrowth;
    if (normalized.includes('fellowship')) return uiColors.accentSocial;
    return uiColors.accentCore;
  }

  private rebuildSkillWorldPositions(perks: readonly SkillPerkDefinition[]): void {
    this.skillWorldPositions.clear();
    for (const [id, point] of buildSkillTreeWorldLayout(perks)) {
      this.skillWorldPositions.set(id, point);
    }
    this.skillViewport.setWorldPoints([...this.skillWorldPositions.values()]);
    if (!this.skillViewportInitialized) {
      const root = getSkillTreeFoundationPoint(perks, this.skillWorldPositions);
      this.skillViewport.centerOn(root);
      this.skillViewportInitialized = true;
    }
  }

  private panSkillTree(deltaY: number, deltaX = 0): void {
    this.skillViewport.panBy(-deltaX, -deltaY);
    this.applySkillViewportTransform();
  }

  private zoomSkillTree(rawZoom: number, anchor?: TreePoint): void {
    const content = insetRect(this.getSkillTreeBounds(), 16);
    if (
      this.skillViewport.zoomAround(
        rawZoom,
        anchor ?? { x: content.width / 2, y: content.height / 2 },
      )
    ) {
      this.applySkillViewportTransform();
    }
  }

  private centerSkillTree(perkId?: string): void {
    const point = perkId
      ? this.skillWorldPositions.get(perkId)
      : getSkillTreeFoundationPoint(this.system.getPerks(), this.skillWorldPositions);
    if (!point) return;
    this.skillViewport.centerOn(point);
    this.applySkillViewportTransform();
  }

  private applySkillViewportTransform(): void {
    const content = insetRect(this.getSkillTreeBounds(), 16);
    this.skillTreeWorld
      .setPosition(content.x + this.skillViewport.pan.x, content.y + this.skillViewport.pan.y)
      .setScale(this.skillViewport.zoom);
  }

  private updateSkillTreeNodeLayout(perks: readonly SkillPerkDefinition[]): void {
    if (this.skillWorldPositions.size === 0) this.rebuildSkillWorldPositions(perks);
    for (const perk of perks) {
      const visual = this.nodeVisuals.get(perk.id);
      const point = this.skillWorldPositions.get(perk.id);
      if (!visual || !point) continue;
      visual.container.setPosition(point.x, point.y);
      visual.position.set(point.x, point.y);
    }
    this.applySkillViewportTransform();
  }

  private isPointerInSkillViewport(pointer: Phaser.Input.Pointer): boolean {
    const bounds = insetRect(this.getSkillTreeBounds(), 16);
    const x = pointer.x - this.overlayX;
    const y = pointer.y - this.overlayY;
    return (
      x >= bounds.x &&
      x <= bounds.x + bounds.width &&
      y >= bounds.y &&
      y <= bounds.y + bounds.height
    );
  }

  private buildNodes(): void {
    const perks = this.system.getPerks();
    this.rebuildSkillWorldPositions(perks);
    const radius = 16;

    for (const perk of perks) {
      const point = this.skillWorldPositions.get(perk.id) ?? { x: 0, y: 0 };
      const px = point.x;
      const py = point.y;
      const nodeContainer = this.scene.add.container(px, py);

      const button = this.scene.add.circle(0, 0, radius, 0x13233a).setStrokeStyle(2, 0x2b4a63);
      button.setInteractive({ useHandCursor: true });

      const label = this.scene.add
        .text(0, -4, perk.shortLabel, {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#9ad1ff',
        })
        .setOrigin(0.5);

      const rankText = this.scene.add
        .text(
          0,
          17,
          i18n.getFeatureString('skillTreeRankLabel').replace('{rank}', '0').replace('{max}', '0'),
          {
            fontFamily: 'monospace',
            fontSize: '10px',
            color: '#7d9bb8',
          },
        )
        .setOrigin(0.5, 0);

      const costText = this.scene.add
        .text(0, 30, i18n.getFeatureString('skillTreeCostLabel'), {
          fontFamily: 'monospace',
          fontSize: '10px',
          color: '#7d9bb8',
        })
        .setOrigin(0.5, 0);

      rankText.setVisible(false);
      costText.setVisible(false);
      nodeContainer.add([button, label, rankText, costText]);
      nodeContainer.setSize(radius * 2, radius * 2);

      button.on('pointerover', () => {
        nodeContainer.setScale(1.05);
        this.hoveredPerkId = perk.id;
        if (!this.detailPinned) {
          this.populatePerkDetails(perk.id);
        }
        const content = insetRect(this.getSkillTreeBounds(), 16);
        const screen = this.skillViewport.worldToViewport({ x: px, y: py });
        const absX = this.container.x + content.x + screen.x;
        const absY = this.container.y + content.y + screen.y;
        (
          this.scene as unknown as Record<
            string,
            Record<string, (...args: unknown[]) => void> | undefined
          >
        ).juice?.uiSparkle?.(absX, absY);
        this.showConnectionHighlight(perk.id);
        if (!this.hintSticky) {
          this.hintText.setText('Skill details update on hover. Click to invest when available.');
          this.hintText.setColor('#9ad1ff');
        }
        const state = this.system.getPurchaseState(perk.id);
        const cost = state?.cost;
        const label = perk.title + (Number.isFinite(cost) ? `  (Cost ${cost})` : '');
        this.showHoverTip(label);
      });
      button.on('pointerout', () => {
        nodeContainer.setScale(1);
        if (this.hoveredPerkId === perk.id) {
          this.hoveredPerkId = null;
        }
        if (!this.detailPinned) {
          this.clearPerkDetails();
        } else if (this.detailPerkId === perk.id) {
          this.clearPerkDetails(true);
        }
        if (!this.hintSticky) {
          this.updateDefaultHint(this.system.getStats());
        }
        this.hideHoverTip();
        this.clearConnectionHighlight();
      });
      button.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
        this.skillViewport.beginDrag({ x: pointer.x, y: pointer.y });
      });
      button.on('pointerup', () => {
        if (this.skillViewport.didDrag()) return;
        try {
          const state = this.system.getPurchaseState(perk.id);
          this.handlers.onRequestPurchase(perk.id, state);
        } catch (error) {
          console.error('Failed to resolve perk state', error);
        }
      });

      this.skillTreeWorld.add(nodeContainer);

      this.nodeVisuals.set(perk.id, {
        definition: perk,
        container: nodeContainer,
        button,
        label,
        rankText,
        costText,
        position: new Phaser.Math.Vector2(px, py),
      });
    }
    this.applySkillViewportTransform();
  }

  private showConnectionHighlight(perkId: string): void {
    this.connectionHighlight.clear();
    const perk = this.system.getDefinition(perkId);
    if (!perk) return;
    const reqs = perk.requires ?? [];
    const fromVisual = this.nodeVisuals.get(perkId);
    if (!fromVisual) return;
    for (const reqId of reqs) {
      const reqVisual = this.nodeVisuals.get(reqId);
      if (!reqVisual) continue;
      this.connectionHighlight
        .lineStyle(3, 0x9ad1ff, 0.9)
        .beginPath()
        .moveTo(reqVisual.position.x, reqVisual.position.y)
        .lineTo(fromVisual.position.x, fromVisual.position.y)
        .strokePath();
    }
  }

  private clearConnectionHighlight(): void {
    this.connectionHighlight.clear();
  }

  private ensureHoverTip(): void {
    if (this.hoverTip) return;
    const bg = this.scene.add
      .rectangle(0, 0, 180, 26, 0x0b1622, 0.9)
      .setStrokeStyle(1, 0x244155)
      .setOrigin(0.5);
    const text = this.scene.add
      .text(0, 0, '', { fontFamily: 'monospace', fontSize: '12px', color: '#cfe5ff' })
      .setOrigin(0.5);
    const container = this.scene.add
      .container(0, 0, [bg, text])
      .setDepth(this.options.depth + 2)
      .setVisible(false);
    this.container.add(container);
    this.hoverTip = { container, bg, text, targetX: 0, targetY: 0 };
  }

  private showHoverTip(text: string): void {
    this.ensureHoverTip();
    if (!this.hoverTip) return;
    this.hoverTip.text.setText(text);
    const pad = 12;
    const width = Math.max(120, this.hoverTip.text.width + pad * 2);
    this.hoverTip.bg.setSize(width, 26);
    this.hoverTip.container.setVisible(true).setAlpha(1);
    // Prime target to current pointer
    const p = this.scene.input.activePointer;
    const localX = p.worldX - this.container.x + 14;
    const localY = p.worldY - this.container.y - 14;
    this.hoverTip.targetX = localX;
    this.hoverTip.targetY = localY;
    this.hoverTip.container.setPosition(localX, localY);
    if (!this.hoverTip.ticker) {
      this.hoverTip.ticker = this.scene.time.addEvent({
        delay: 16,
        loop: true,
        callback: () => this.updateHoverTipPosition(),
      });
    }
  }

  private updateHoverTipPosition(): void {
    if (!this.hoverTip || !this.hoverTip.container.visible) return;
    const p = this.scene.input.activePointer;
    const targetX = p.worldX - this.container.x + 14;
    const targetY = p.worldY - this.container.y - 14;
    // Parallax: bias a touch toward center
    const centerX = this.options.width / 2;
    const centerY = this.options.height / 2;
    const parX = (targetX - centerX) * 0.02;
    const parY = (targetY - centerY) * 0.02;
    this.hoverTip.targetX = targetX - parX;
    this.hoverTip.targetY = targetY - parY;
    const cur = this.hoverTip.container;
    // Smooth follow
    cur.x += (this.hoverTip.targetX - cur.x) * 0.18;
    cur.y += (this.hoverTip.targetY - cur.y) * 0.18;
  }

  private hideHoverTip(): void {
    if (!this.hoverTip) return;
    if (this.hoverTip.ticker) {
      this.hoverTip.ticker.remove(false);
      this.hoverTip.ticker = undefined;
    }
    this.hoverTip.container.setVisible(false);
  }

  // Visual pulse for a purchased perk node
  pulsePerk(perkId: string): void {
    const visual = this.nodeVisuals.get(perkId);
    if (!visual) return;
    const target = visual.container;
    // Scale bounce
    this.scene.tweens.add({
      targets: target,
      scale: 1.12,
      duration: 120,
      ease: 'Cubic.easeOut',
      yoyo: true,
    });
    // Ring pulse around node
    const content = insetRect(this.getSkillTreeBounds(), 16);
    const screen = this.skillViewport.worldToViewport(visual.position);
    const absX = this.container.x + content.x + screen.x;
    const absY = this.container.y + content.y + screen.y;
    const g = this.scene.add.graphics().setDepth(this.options.depth + 1);
    this.skillTreeWorld.add(g);
    const state = { r: 16, a: 0.9 } as { r: number; a: number };
    this.scene.tweens.add({
      targets: state,
      r: 36,
      a: 0,
      duration: 240,
      ease: 'Cubic.easeOut',
      onUpdate: () => {
        g.clear();
        g.lineStyle(2, 0x9ad1ff, state.a);
        g.strokeCircle(target.x, target.y, state.r);
      },
      onComplete: () => g.destroy(),
    });
    (
      this.scene as unknown as Record<
        string,
        Record<string, (...args: unknown[]) => void> | undefined
      >
    ).juice?.uiSparkle?.(absX, absY);
  }

  private drawConnections(perks: SkillPerkDefinition[]): void {
    this.connectionGraphics.clear();
    for (const child of this.skillTreeChromeObjects.splice(0)) {
      child.destroy();
    }
    const entryPoints = perks
      .filter((perk) => perk.kind === 'entry')
      .map((perk) => this.skillWorldPositions.get(perk.id))
      .filter((point): point is TreePoint => Boolean(point));
    const orderedEntries = [...entryPoints].sort((left, right) => left.x - right.x);
    for (let index = 1; index < orderedEntries.length; index += 1) {
      const previous = orderedEntries[index - 1]!;
      const entry = orderedEntries[index]!;
      this.connectionGraphics
        .lineStyle(2, 0x5dd6a2, 0.32)
        .lineBetween(previous.x, previous.y, entry.x, entry.y);
    }
    const branches = this.getSkillBranches(perks);
    branches.forEach((branch) => {
      const branchPerks = perks.filter((perk) => perk.branch === branch && perk.kind !== 'combo');
      const points = branchPerks
        .map((perk) => this.skillWorldPositions.get(perk.id))
        .filter((point): point is TreePoint => Boolean(point));
      if (points.length === 0) return;
      const entryPerk = branchPerks.find((perk) => perk.kind === 'entry');
      const x =
        (entryPerk ? this.skillWorldPositions.get(entryPerk.id)?.x : undefined) ??
        points.reduce((sum, point) => sum + point.x, 0) / points.length;
      const minY = Math.min(...points.map((point) => point.y));
      const maxY = Math.max(...points.map((point) => point.y));
      const accent = this.getBranchAccent(branch);
      this.connectionGraphics.lineStyle(2, accent, 0.42).lineBetween(x, minY - 50, x, maxY + 28);
      this.connectionGraphics
        .fillStyle(accent, 0.16)
        .fillRoundedRect(x - 55, maxY + 24, 110, 36, 7);
      const branchLabel = this.scene.add
        .text(x, maxY + 42, branch.toUpperCase(), {
          fontFamily: 'monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: `#${accent.toString(16).padStart(6, '0')}`,
        })
        .setOrigin(0.5)
        .setDepth(this.options.depth + 1);
      this.skillTreeWorld.add(branchLabel);
      this.skillTreeChromeObjects.push(branchLabel);
    });

    for (const perk of perks) {
      const fromVisual = this.nodeVisuals.get(perk.id);
      if (!fromVisual) {
        continue;
      }
      const requirements = perk.requires ?? [];
      for (const reqId of requirements) {
        const reqVisual = this.nodeVisuals.get(reqId);
        if (!reqVisual) {
          continue;
        }
        const unlocked = this.system.hasPerk(reqId);
        const color = unlocked ? 0x84c3ff : 0x1f364a;
        const alpha = unlocked ? 0.9 : 0.35;
        this.connectionGraphics
          .lineStyle(unlocked ? 3 : 2, color, alpha)
          .beginPath()
          .moveTo(reqVisual.position.x, reqVisual.position.y)
          .lineTo(fromVisual.position.x, fromVisual.position.y)
          .strokePath();
      }
    }

    const bounds = insetRect(this.getSkillTreeBounds(), 16);
    const zoomLabel = addUiText(
      this.scene,
      this.container,
      bounds.x + 8,
      bounds.y + bounds.height - 24,
      `${Math.round(this.skillViewport.zoom * 100)}%  DRAG/WHEEL`,
      { color: uiColors.textMuted, fontSize: '10px' },
    ).setDepth(this.options.depth + 2);
    const makeViewportButton = (x: number, label: string, onClick: () => void) => {
      const button = this.scene.add
        .text(x, bounds.y + 7, ` ${label} `, {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#fff3a8',
          backgroundColor: '#244155',
          padding: { x: 4, y: 3 },
        })
        .setInteractive({ useHandCursor: true })
        .setDepth(this.options.depth + 2);
      button.on('pointerdown', onClick);
      this.container.add(button);
      return button;
    };
    const centerButton = makeViewportButton(bounds.x + bounds.width - 78, 'CENTER', () =>
      this.centerSkillTree(),
    );
    const zoomIn = makeViewportButton(bounds.x + 8, '+', () =>
      this.zoomSkillTree(this.skillViewport.zoom + 0.15),
    );
    const zoomOut = makeViewportButton(bounds.x + 42, '-', () =>
      this.zoomSkillTree(this.skillViewport.zoom - 0.15),
    );
    this.skillTreeChromeObjects.push(zoomLabel, centerButton, zoomIn, zoomOut);
  }

  getNavigationState() {
    return {
      visible: this.visible,
      activeTab: this.activeTab,
      availableTabs: TAB_DEFINITIONS.filter((tab) => this.isTabAvailable(tab.id)).map(
        (tab) => tab.id,
      ),
    };
  }

  /**
   * Dev-only perf probe for the e2e suite: how many scroll events arrived,
   * how many full content rebuilds they caused, and the time those rebuilds
   * cost. The whole point is that rebuilds must stay far below events.
   */
  getScrollPerf(): {
    events: number;
    rebuilds: number;
    rebuildTimeMs: number;
    tab: TabId;
    offset: number;
  } {
    return {
      events: this.scrollPerf.events,
      rebuilds: this.scrollPerf.rebuilds,
      rebuildTimeMs: this.scrollPerf.rebuildTimeMs,
      tab: this.activeTab,
      offset: this.scrollOffsets[this.activeTab] ?? 0,
    };
  }

  resetScrollPerf(): void {
    this.scrollPerf.events = 0;
    this.scrollPerf.rebuilds = 0;
    this.scrollPerf.rebuildTimeMs = 0;
  }

  /** Switch the open menu to a tab, mirroring controller tab cycling. */
  setTab(tabId: TabId): void {
    this.setActiveTab(tabId);
  }

  /**
   * Content rectangle of the active tab in canvas coordinates, or null while
   * hidden. Lets the e2e suite drive a real pointer drag through the list.
   */
  getScrollTargetRect(): { x: number; y: number; width: number; height: number } | null {
    if (!this.visible) {
      return null;
    }
    const content = this.getPauseMenuLayout().content;
    return {
      x: this.overlayX + content.x,
      y: this.overlayY + content.y,
      width: content.width,
      height: content.height,
    };
  }

  private timeScrollRebuild<T>(run: () => T): T {
    const started = performance.now();
    try {
      return run();
    } finally {
      this.scrollPerf.rebuilds += 1;
      this.scrollPerf.rebuildTimeMs += performance.now() - started;
    }
  }

  /**
   * Dev-only perf probe for the e2e suite: per-frame cost of the animated
   * shell redraw while the menu is open. The shell is the biggest steady
   * per-frame JS cost of the pause menu, so its share of the frame budget
   * has to stay small on phones.
   */
  private readonly shellPerf = { frames: 0, ms: 0 };

  getShellPerf(): { frames: number; ms: number; avgMsPerFrame: number } {
    return {
      frames: this.shellPerf.frames,
      ms: this.shellPerf.ms,
      avgMsPerFrame: this.shellPerf.frames > 0 ? this.shellPerf.ms / this.shellPerf.frames : 0,
    };
  }

  resetShellPerf(): void {
    this.shellPerf.frames = 0;
    this.shellPerf.ms = 0;
  }

  private setActiveTab(tabId: TabId): void {
    if (tabId === 'inventory') {
      tabId = 'items';
    }
    if (this.activeTab === tabId) {
      return;
    }
    if (!this.isTabAvailable(tabId)) {
      return;
    }
    this.activeTab = tabId;
    this.activePrimaryTab =
      TAB_DEFINITIONS.find((tab) => tab.id === tabId)?.group ?? this.activePrimaryTab;
    if (tabId === 'special') {
      this.specialChanceScrollOffset = 0;
    }
    (
      this.scene as unknown as Record<
        string,
        Record<string, (...args: unknown[]) => void> | undefined
      >
    ).juice?.uiTabSwitch?.();
    // Trigger tab switch flash
    this.tabSwitchFlash = 1;
    this.tabSwitchFlashColor = TAB_ACCENTS[this.activePrimaryTab];
    this.updateTabVisuals();
    this.hintSticky = false;
    this.hintTimer?.remove();
    this.hintTimer = undefined;
    this.refresh();
    this.handlers.onTabChange?.(tabId);
  }

  private setActivePrimaryTab(primaryTabId: PrimaryTabId): void {
    this.activePrimaryTab = primaryTabId;
    const firstChild = TAB_DEFINITIONS.find(
      (tab) => tab.group === primaryTabId && this.isTabAvailable(tab.id),
    );
    if (firstChild) {
      this.activeTab = firstChild.id;
      if (firstChild.id === 'special') {
        this.specialChanceScrollOffset = 0;
      }
    }
    (
      this.scene as unknown as Record<
        string,
        Record<string, (...args: unknown[]) => void> | undefined
      >
    ).juice?.uiTabSwitch?.();
    // Trigger tab switch flash
    this.tabSwitchFlash = 1;
    this.tabSwitchFlashColor = TAB_ACCENTS[primaryTabId];
    this.updateTabVisuals();
    this.hintSticky = false;
    this.hintTimer?.remove();
    this.hintTimer = undefined;
    this.refresh();
    if (firstChild) {
      this.handlers.onTabChange?.(firstChild.id);
    }
  }

  private cyclePrimaryTab(direction: number): void {
    const currentIndex = PRIMARY_TAB_DEFINITIONS.findIndex(
      (primary) => primary.id === this.activePrimaryTab,
    );
    const next =
      PRIMARY_TAB_DEFINITIONS[
        (currentIndex + direction + PRIMARY_TAB_DEFINITIONS.length) % PRIMARY_TAB_DEFINITIONS.length
      ];
    if (next) {
      this.setActivePrimaryTab(next.id);
    }
  }

  private cycleSecondaryTab(direction: number): void {
    const visibleTabs = TAB_DEFINITIONS.filter(
      (tab) => tab.group === this.activePrimaryTab && this.isTabAvailable(tab.id),
    );
    if (visibleTabs.length === 0) {
      return;
    }
    const currentIndex = Math.max(
      0,
      visibleTabs.findIndex((tab) => tab.id === this.activeTab),
    );
    const next = visibleTabs[(currentIndex + direction + visibleTabs.length) % visibleTabs.length];
    if (next) {
      this.setActiveTab(next.id);
    }
  }

  private layoutSecondaryTabs(): void {
    const layout = this.getPauseMenuLayout();
    const visibleTabs = TAB_DEFINITIONS.filter(
      (tab) => tab.group === this.activePrimaryTab && this.isTabAvailable(tab.id),
    );
    const gap = 14;
    const tabWidth = Math.min(
      112,
      Math.floor(
        (layout.subTabs.width - gap * (visibleTabs.length - 1)) / Math.max(1, visibleTabs.length),
      ),
    );
    const startX = layout.subTabs.x;
    let currentX = startX;
    for (const tab of TAB_DEFINITIONS) {
      const label = this.tabLabels.get(tab.id);
      const icon = this.tabIcons.get(tab.id);
      if (!label || !icon) continue;
      const visible = tab.group === this.activePrimaryTab && this.isTabAvailable(tab.id);
      label.setVisible(visible);
      icon.setVisible(visible);
      if (!visible) continue;
      icon.setPosition(currentX + 12, icon.y);
      label.setX(currentX + 26);
      label.setFixedSize(Math.max(40, tabWidth - 34), 0);
      currentX += tabWidth + gap;
    }
  }

  private updateTabVisuals(): void {
    this.drawShellFrame();
    for (const primary of PRIMARY_TAB_DEFINITIONS) {
      const label = this.primaryTabLabels.get(primary.id);
      const icon = this.primaryTabIcons.get(primary.id);
      if (!label || !icon) continue;
      const accent = TAB_ACCENTS[primary.id];
      if (primary.id === this.activePrimaryTab) {
        label.setColor('#ffffff');
        label.setFontStyle('bold');
        label.setBackgroundColor(this.rgbaCss(accent, 0.48));
        icon.setTint(accent);
      } else {
        label.setColor(uiColors.textMuted);
        label.setFontStyle('normal');
        label.setBackgroundColor('rgba(0,0,0,0)');
        icon.setTint(0x7895b4);
      }
    }
    this.layoutSecondaryTabs();
    for (const tab of TAB_DEFINITIONS) {
      const label = this.tabLabels.get(tab.id);
      const icon = this.tabIcons.get(tab.id);
      if (!label || !icon) {
        continue;
      }
      if (!this.isTabAvailable(tab.id)) {
        label.setVisible(false);
        icon.setVisible(false);
        continue;
      }
      const accent = TAB_ACCENTS[tab.group];
      if (tab.id === this.activeTab) {
        label.setColor('#ffffff');
        label.setFontStyle('bold');
        label.setBackgroundColor(this.rgbaCss(accent, 0.38));
        icon.setTint(accent);
      } else {
        label.setColor(uiColors.textMuted);
        label.setFontStyle('normal');
        label.setBackgroundColor('rgba(0,0,0,0)');
        icon.setTint(0x7895b4);
      }
    }
  }

  private rgbaCss(color: number, alpha: number): string {
    const r = (color >> 16) & 0xff;
    const g = (color >> 8) & 0xff;
    const b = color & 0xff;
    return `rgba(${r},${g},${b},${alpha})`;
  }

  private isTabAvailable(tabId: TabId): boolean {
    if (tabId === 'inventory' || tabId === 'youtube') {
      return false;
    }
    if (tabId !== 'destiny') {
      return true;
    }
    return (this.handlers.getDestinyView?.().length ?? 0) > 0;
  }

  getHoveredPerkId(): string | null {
    return this.hoveredPerkId;
  }

  showAchievementUnlock(unlock: AchievementUnlockResult): void {
    this.achievementTree?.showUnlock(unlock);
    this.achievementTree?.refresh();
  }

  refreshAchievements(): void {
    this.achievementTree?.refresh();
  }

  showPerkDetails(perkId: string): boolean {
    if (!this.populatePerkDetails(perkId)) {
      return false;
    }
    this.detailPinned = true;
    this.detailPerkId = perkId;
    if (!this.hintSticky) {
      const definition = this.system.getDefinition(perkId);
      const label = definition?.title ?? 'skill';
      this.hintText.setText('Inspecting ' + label);
      this.hintText.setColor('#9ad1ff');
    }
    return true;
  }

  private populatePerkDetails(perkId: string): boolean {
    const definition = this.system.getDefinition(perkId);
    if (!definition) {
      return false;
    }

    let state: SkillPerkState | undefined;
    try {
      state = this.system.getPurchaseState(perkId);
    } catch {
      state = undefined;
    }

    const rank = state?.rank ?? 0;
    const maxRank = Math.max(1, definition.costByRank.length);
    const clampedRank = Math.min(rank, maxRank);
    const status = state?.status ?? 'unavailable';
    const statusLabel = status.charAt(0).toUpperCase() + status.slice(1);

    const lines: string[] = [definition.description];
    if (definition.usageHint) {
      lines.push(`HOW TO USE\n${definition.usageHint}`);
    }
    if (definition.kind === 'combo' && definition.secondaryBranch) {
      lines.push(`Combo: ${definition.branch} + ${definition.secondaryBranch}`);
    } else if (definition.route) {
      lines.push(`Specialization: ${definition.route}`);
    }

    const ownership = this.system.getOwnership(perkId);
    if (ownership?.sources.length) {
      const sourceLabels = ownership.sources.map((source) => {
        if (source.type === 'class') return `Class: ${source.classId}`;
        if (source.type === 'faith') return `Faith: ${source.faithId}`;
        if (source.type === 'migration') return 'Legacy skill';
        if (source.type === 'debug') return 'Debug grant';
        return 'Purchased';
      });
      lines.push('Owned from: ' + sourceLabels.join(', '));
    }

    if (rank > 0 && definition.rankDescriptions.length > 0) {
      const currentIndex = Math.min(rank - 1, definition.rankDescriptions.length - 1);
      if (
        currentIndex >= 0 &&
        definition.rankDescriptions[currentIndex] !== definition.description
      ) {
        lines.push('Current: ' + definition.rankDescriptions[currentIndex]);
      }
    }

    if (rank < maxRank && definition.rankDescriptions.length > 0) {
      const nextIndex = Math.min(rank, definition.rankDescriptions.length - 1);
      const nextDescription = definition.rankDescriptions[nextIndex];
      const nextCost = definition.costByRank[rank];
      let nextLine =
        nextDescription === definition.description ? 'Purchase' : 'Next: ' + nextDescription;
      if (Number.isFinite(nextCost)) {
        nextLine += ' (Cost ' + nextCost + ')';
      }
      lines.push(nextLine);
    } else {
      lines.push('Next: Fully mastered.');
    }

    if (state?.status === 'locked' && (state.missing?.length ?? 0) > 0) {
      const missingTitles =
        state.missing?.map((reqId) => this.system.getDefinition(reqId)?.title ?? reqId) ?? [];
      if (missingTitles.length > 0) {
        lines.push('Requires: ' + missingTitles.join(', '));
      }
    }

    this.detailTitle.setText(definition.title).setVisible(true);
    this.detailSubtitle
      .setText(
        definition.secondaryBranch
          ? `${definition.branch} + ${definition.secondaryBranch}`
          : definition.branch,
      )
      .setVisible(true);
    this.detailRankText
      .setText('Rank ' + clampedRank + '/' + maxRank + ' - ' + statusLabel)
      .setVisible(true);
    this.detailBody.setText(lines.join('\n\n')).setVisible(true);

    return true;
  }

  private clearPerkDetails(force = false): void {
    if (!force && this.detailPinned) {
      return;
    }
    this.detailPinned = false;
    this.detailPerkId = null;
    this.detailTitle.setVisible(false).setText('');
    this.detailSubtitle.setVisible(false).setText('');
    this.detailRankText.setVisible(false).setText('');
    this.detailBody.setVisible(false).setText('');
  }

  private updateDefaultHint(stats: SkillTreeStats): void {
    this.hintText.setVisible(false);
    if (this.activeTab === 'spotify' || this.activeTab === 'youtube') {
      this.setFooterHints([
        { key: this.currentInputMode === 'controller' ? 'Touch' : 'Click', label: 'Load URL' },
        { key: this.cancelKeyLabel(), label: 'Resume' },
      ]);
      return;
    }

    if (this.activeTab === 'spells') {
      this.setFooterHints([
        {
          key: this.currentInputMode === 'controller' ? 'A' : 'Click',
          label: `Bind ${this.primaryAbilityKeyLabel()} slot`,
        },
        {
          key: this.currentInputMode === 'controller' ? 'Right Stick' : 'Wheel',
          label: 'Scroll spells',
        },
        { key: this.cancelKeyLabel(), label: 'Resume' },
      ]);
      return;
    }

    if (this.activeTab === 'special') {
      this.setFooterHints([
        {
          key: this.currentInputMode === 'controller' ? 'Left Stick' : '+/-',
          label: 'Select stat change',
        },
        {
          key: this.currentInputMode === 'controller' ? 'A' : 'Click',
          label: 'Activate',
        },
        {
          key: this.currentInputMode === 'controller' ? 'Right Stick' : 'Wheel',
          label: 'Scroll derived',
        },
        { key: this.cancelKeyLabel(), label: 'Resume' },
      ]);
      return;
    }

    if (this.activeTab !== 'skills') {
      if (this.stubText) {
        const tab = TAB_DEFINITIONS.find((def) => def.id === this.activeTab);
        if (tab && tab.i18nPlaceholderKey) {
          const placeholderKey = tab.i18nPlaceholderKey;
          this.stubText.setText(i18n.getFeatureString(placeholderKey));
        } else {
          this.stubText.setText(i18n.getFeatureString('skillTreeStubText'));
        }
      }
      if (this.activeTab === 'equipment') {
        this.setFooterHints([
          {
            key: this.currentInputMode === 'controller' ? 'Left Stick' : 'Click',
            label: 'Select gear',
          },
          { key: this.confirmKeyLabel(), label: 'Equip toggle' },
          {
            key: this.currentInputMode === 'controller' ? 'Right Stick' : 'Wheel',
            label: 'Scroll list',
          },
          { key: this.cancelKeyLabel(), label: 'Resume' },
        ]);
        return;
      }
      this.setFooterHints([
        {
          key: this.currentInputMode === 'controller' ? 'Left Stick' : 'Click',
          label: 'Select row/card',
        },
        {
          key: this.currentInputMode === 'controller' ? 'Right Stick' : 'Wheel',
          label: 'Scroll panel',
        },
        { key: this.cancelKeyLabel(), label: 'Resume' },
      ]);
      return;
    }

    if (stats.arcanePulseUnlocked) {
      this.setFooterHints([
        {
          key: this.currentInputMode === 'controller' ? 'Left Stick' : 'Hover',
          label: 'Inspect skill',
        },
        { key: this.confirmKeyLabel(), label: 'Invest points' },
        {
          key: this.currentInputMode === 'controller' ? 'Right Stick' : 'Wheel',
          label: 'Pan tree',
        },
        { key: this.primaryAbilityKeyLabel(), label: 'Arcane pulse ready' },
        { key: this.cancelKeyLabel(), label: 'Resume' },
      ]);
    } else if (stats.manaMax > 0) {
      this.setFooterHints([
        {
          key: this.currentInputMode === 'controller' ? 'Left Stick' : 'Hover',
          label: 'Inspect skill',
        },
        { key: this.confirmKeyLabel(), label: 'Invest points' },
        {
          key: this.currentInputMode === 'controller' ? 'Right Stick' : 'Wheel',
          label: 'Pan tree',
        },
        { key: 'Mana', label: `${Math.floor(stats.mana)}/${Math.floor(stats.manaMax)}` },
        { key: this.cancelKeyLabel(), label: 'Resume' },
      ]);
    } else {
      this.setFooterHints([
        {
          key: this.currentInputMode === 'controller' ? 'Left Stick' : 'Hover',
          label: 'Inspect skill',
        },
        { key: this.confirmKeyLabel(), label: 'Invest points' },
        {
          key: this.currentInputMode === 'controller' ? 'Right Stick' : 'Wheel',
          label: 'Pan tree',
        },
        { key: this.cancelKeyLabel(), label: 'Resume' },
      ]);
    }
  }

  private setFooterHints(hints: readonly FooterHint[]): void {
    this.currentFooterHints = hints;
    for (const object of this.footerHintObjects.splice(0)) {
      object.destroy();
    }
    this.drawShellFrame();
    if (hints.length === 0) {
      return;
    }
    const layout = this.getPauseMenuLayout();
    let x = layout.footer.x + 14;
    const y = layout.footer.y + 10;
    for (const hint of hints.slice(0, 5)) {
      const key = hint.key ?? hint.icon ?? '';
      const label = hint.label;
      const width = Phaser.Math.Clamp(36 + key.length * 7 + label.length * 6, 92, 172);
      const keyWidth = Math.max(24, key.length * 7 + 10);
      const keyText = this.scene.add
        .text(x + 5 + keyWidth / 2, y + 5, key, {
          fontFamily: 'monospace',
          fontSize: '9px',
          fontStyle: 'bold',
          color: '#101824',
        })
        .setOrigin(0.5, 0);
      const labelText = this.scene.add.text(x + keyWidth + 12, y + 5, label, {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: uiColors.textSecondary,
      });
      this.container.add([keyText, labelText]);
      this.footerHintObjects.push(keyText, labelText);
      x += width + 8;
      if (x > layout.footer.x + layout.footer.width - 120) {
        break;
      }
    }
  }
}
