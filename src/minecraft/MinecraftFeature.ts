import { Feature } from '../features/feature.js';
import type { RandomGenerator } from '../core/rng.js';
import type { RoomSnapshot } from '../world/types.js';
import type SnakeScene from '../scenes/snakeScene.js';
import { MinecraftPlayer } from './player.js';
import { ChunkManager } from './chunk.js';
import { MinecraftRenderLayer } from './renderLayer.js';
import { MobManager } from './mobManager.js';
import { DayNightCycle } from './dayNight.js';
import { LightingSystem } from './lighting.js';
import {
  tryBreakBlock,
  tryPlaceBlock,
  tryBreakBlockCreative,
  tryPlaceBlockCreative,
  getEffectiveBlock,
} from './blockInteraction.js';
import { blockCellKey } from './cellKey.js';
import { parseRoomCoordinates } from './roomCoordinates.js';
import {
  getRecipeById,
  canCraft,
  craft as craftRecipe,
  getInventoryRecipes,
  RECIPES,
} from './crafting.js';
import type { CraftingRecipe } from './types.js';
import type { MinecraftSaveData } from './types.js';
import { serializeMinecraftState, deserializeMinecraftState } from './save.js';
import { CHUNK_SIZE, HUNGER_DAMAGE_INTERVAL_TICKS } from './config.js';
import { blockIdToColor, getBlockHardness, isPlaceableSpecialBlock } from './blockRegistry.js';
import { getMinecraftItem } from './itemRegistry.js';
import {
  tryPlaceFurnace,
  tryLoadFurnace,
  tickFurnaces,
  tryCollectFurnaceOutput,
  getSmeltingTime,
  SMELTING_RECIPES,
  FUEL_MAP,
} from './furnace.js';
import {
  tryPlaceChest,
  tryDepositToChest,
  tryWithdrawFromChest,
  getChestContents,
} from './chest.js';
import { tryPlaceBed, trySleep } from './bed.js';
import {
  tryPlantSeeds,
  tryPlantPumpkin,
  tickCrops,
  tryHarvestCrop,
  tryCreateFarmland,
} from './farming.js';

// Food items the MC hunger loop eats, in order of preference. Shared by
// tryEatFood (the eating path) and hasEdibleFood (the "is there anything to
// eat" gate), so the two can never drift apart. The wise old snake approves
// of every one of them; the caffeinated ones it watches with concern.
const EDIBLE_FOOD_ITEMS = ['cooked_beef', 'bread', 'raw_beef'] as const;

export class MinecraftFeature extends Feature {
  private _rng: RandomGenerator | null = null;
  private player: MinecraftPlayer | null = null;
  private chunkManager: ChunkManager | null = null;
  private renderLayer: MinecraftRenderLayer | null = null;
  private mobManager: MobManager | null = null;
  private dayNight: DayNightCycle | null = null;
  private lighting: LightingSystem | null = null;
  private minecraftMode = false;
  private craftingUI: Phaser.GameObjects.Container | null = null;
  private craftingUIOpen = false;
  private skyOverlay: Phaser.GameObjects.Graphics | null = null;
  private hudGraphics: Phaser.GameObjects.Graphics | null = null;
  private controlsText: Phaser.GameObjects.Text | null = null;
  private hudText: Phaser.GameObjects.Text | null = null;
  private paletteText: Phaser.GameObjects.Text | null = null;
  private furnaces: Map<string, import('./furnace.js').FurnaceState> = new Map();
  private chests: Map<string, import('./chest.js').ChestState> = new Map();
  private beds: Map<string, import('./bed.js').BedState> = new Map();
  private borderOverlay: Phaser.GameObjects.Graphics | null = null;

  private creativeMode = false;
  private hungerElapsedTicks = 0;
  private _rngInjected = false;
  lastActionStep = 0;
  craftingTableNearby = false;
  private craftingUIMode: 'hand' | 'table' | null = null;

  // Survival placement table: crafting yields item ids (planks_item, torch_item,
  // pumpkin_item) while the world places block ids (planks, torch, pumpkin).
  // This mapping is the only bridge between the two vocabularies.
  private static readonly HELD_BLOCK_SOURCES: ReadonlyArray<{ item: string; block: string }> = [
    { item: 'dirt', block: 'dirt' },
    { item: 'cobblestone', block: 'cobblestone' },
    { item: 'stone', block: 'stone' },
    { item: 'sand', block: 'sand' },
    { item: 'planks_item', block: 'planks' },
    { item: 'torch_item', block: 'torch' },
    { item: 'furnace', block: 'furnace' },
    { item: 'chest', block: 'chest' },
    { item: 'bed', block: 'bed' },
    { item: 'crafting_table', block: 'crafting_table' },
    { item: 'pumpkin_item', block: 'pumpkin' },
  ] as const;

  constructor() {
    super('minecraft', 'Minecraft block building mode');
  }

  private get rng(): RandomGenerator {
    if (!this._rng) {
      this._rng = () => Math.random();
    }
    return this._rng;
  }

  initFromGame(scene: SnakeScene): void {
    if (this._rngInjected || !scene.snakeGame) return;
    this._rng = scene.snakeGame.rng;
    this._rngInjected = true;
    if (this.mobManager) {
      this.mobManager.setRng(this.rng);
    }
  }

  override onRegister(scene: SnakeScene): void {
    this.player = new MinecraftPlayer();
    this.chunkManager = new ChunkManager();
    // Natural lava glows: every freshly generated chunk seeds its lava tiles
    // as light sources, so lava lakes light their surroundings and keep mobs
    // off them exactly like placed torches do.
    this.chunkManager.onChunkGenerated = (roomId, chunkX, chunkY, blocks) => {
      this.seedLavaLightForChunk(roomId, chunkX, chunkY, blocks);
    };
    this.renderLayer = new MinecraftRenderLayer(scene, this.chunkManager);
    this.mobManager = new MobManager();
    this.mobManager.init();
    this.dayNight = new DayNightCycle();
    this.lighting = new LightingSystem();
    // The day/night sky tint sits just above the opaque room floor (depth 9.99)
    // but below every obstacle layer (mobs 10, MC blocks 12, walls 15, snake 22),
    // so it washes the ground without ever hiding a real obstacle.
    // Screen-space HUD pieces are pinned with scrollFactor(0) so they stay put
    // while the camera scrolls the world underneath them.
    this.skyOverlay = scene.add.graphics().setDepth(9.995).setAlpha(0).setScrollFactor(0);
    this.borderOverlay = scene.add.graphics().setDepth(100).setAlpha(0).setScrollFactor(0);
    this.hudGraphics = scene.add.graphics().setDepth(35).setScrollFactor(0);
    this.minecraftMode = false;
    this.creativeMode = false;
    this.hungerElapsedTicks = 0;

    // Initialize from saved data if available
    this.initFromSave(scene);
  }

  override onActionStep(scene: SnakeScene): void {
    if (!this.minecraftMode || !this.player) return;

    this.initFromGame(scene);

    const tick = Number(scene.snakeGame.getFlag<number>('timeMs') ?? 0);
    const elapsedTicks = Math.max(0, tick - this.lastActionStep);
    this.lastActionStep = tick;

    // Day/night tick
    this.dayNight?.tick();

    // Hunger tick
    this.hungerElapsedTicks += elapsedTicks;
    while (this.hungerElapsedTicks >= HUNGER_DAMAGE_INTERVAL_TICKS) {
      this.hungerElapsedTicks -= HUNGER_DAMAGE_INTERVAL_TICKS;
      if (!this.creativeMode) {
        this.player.state.hunger = Math.max(0, this.player.state.hunger - 1);
        if (this.player.state.hunger <= 0) {
          this.player.takeDamage(1);
        }
      }
    }

    // Furnace tick
    tickFurnaces(this.furnaces);

    // Crop growth tick
    const room = scene.snakeGame.getCurrentRoom();
    tickCrops(room, this.dayNight!, this.rng);

    // Mob tick with combat
    const head = scene.snakeGame.getSnakeBody()[0];
    if (head) {
      this.lighting?.calculateLightMap(room.id);
      this.mobManager?.tickMobs(
        Math.floor(tick / 100),
        head.x,
        head.y,
        room.id,
        (x, y, roomId) => this.lighting?.getLightLevel(x, y, roomId) ?? 0,
        (mobId, mx, my, roomId) => this.handleMobDeath(mobId, mx, my, roomId, scene),
        (damage) => {
          const actualDamage = this.player?.takeDamageWithArmor(damage) ?? damage;
          scene.setFlag('ui.questInteraction', { message: `You took ${actualDamage} damage!` });
        },
        (cx, cy) => this.handleCreeperExplosion(scene, cx, cy),
      );
    }

    // Mob spawning
    if (head && this.dayNight) {
      const currentTime = Math.floor(tick / 100);
      const isNight = this.dayNight.isNight();
      const lightLevelAt = (x: number, y: number, rId: string) =>
        this.lighting?.getLightLevel(x, y, rId) ?? 0;

      this.mobManager?.spawnMobsForRoom(
        room.id,
        isNight,
        scene.grid.cols,
        scene.grid.rows,
        lightLevelAt,
        head.x,
        head.y,
        currentTime,
      );
    }

    // Check for crafting table
    this.craftingTableNearby = false;
    if (head) {
      const blockAt = room.minecraftBlocks?.[`${head.x},${head.y}`];
      this.craftingTableNearby = blockAt === 'crafting_table';
    }
  }

  override onRender(scene: SnakeScene): void {
    if (!this.minecraftMode) {
      this.skyOverlay?.setAlpha(0);
      this.borderOverlay?.clear().setAlpha(0);
      this.controlsText?.setVisible(false);
      this.hudText?.setVisible(false);
      this.paletteText?.setVisible(false);
      this.hudGraphics?.clear();
      // Clean break: the block grid lives on its own depth-12 Graphics object
      // that only render() touches, so without this the last frame of Minecraft
      // blocks stays painted over the snake room after you leave. The wise old
      // snake leaves no trace.
      this.renderLayer?.clear();
      return;
    }

    // Draw green border to indicate Minecraft mode
    const width = scene.scale.width;
    const height = scene.scale.height;
    const borderWidth = 16;
    this.borderOverlay?.clear();
    this.borderOverlay?.fillStyle(0x33ff33, 0.6);
    // Top
    this.borderOverlay?.fillRect(0, 0, width, borderWidth);
    // Bottom
    this.borderOverlay?.fillRect(0, height - borderWidth, width, borderWidth);
    // Left
    this.borderOverlay?.fillRect(0, 0, borderWidth, height);
    // Right
    this.borderOverlay?.fillRect(width - borderWidth, 0, borderWidth, height);
    this.borderOverlay?.setAlpha(1);

    // Render creative mode palette bar
    if (this.creativeMode && this.player) {
      this.renderCreativePalette(scene);
    } else {
      this.paletteText?.setVisible(false);
    }

    // Persistent controls display in bottom left
    this.controlsText ??= scene.add.text(
      12,
      height - 110,
      [
        'WASD: Move',
        'Q: Place | R: Break | X: Craft',
        'E: Eat',
        'F/G/H/J: Armor',
        this.creativeMode ? '[/]: Cycle blocks' : '',
      ]
        .filter(Boolean)
        .join('\n'),
      {
        fontFamily: 'monospace',
        fontSize: '11px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 3,
      },
    );
    this.controlsText.setPosition(12, height - 110).setVisible(true);
    this.controlsText.setText(
      [
        'WASD: Move',
        'Q: Place | R: Break | X: Craft',
        'E: Eat',
        'F/G/H/J: Armor',
        this.creativeMode ? '[/]: Cycle blocks' : '',
      ]
        .filter(Boolean)
        .join('\n'),
    );
    this.controlsText.setOrigin(0, 1);
    this.controlsText.setDepth(45);
    this.controlsText.setScrollFactor(0);

    // The highlight marks the tile directly in front of the snake — the only
    // tile Q and R can act on. Block editing is facing-based and mouse-free,
    // so the outline follows the head and direction every frame, and the render
    // layer tints it by breakability so the player can read "can R break this?"
    // before wasting a swing.
    this.updateFacingTarget(scene);

    // Render minecraft layer — mobs ride along in the context so the render
    // layer paints them in the room's local screen space, over the terrain.
    this.renderLayer?.render(scene, {
      player: this.player ?? null,
      creativeMode: this.creativeMode,
      mobs: this.mobManager?.getMobsInRoom(scene.snakeGame.getCurrentRoom().id) ?? [],
    });

    // Sky overlay
    if (this.dayNight && this.skyOverlay) {
      // Object alpha is the master on/off switch; getSkyAlpha() supplies the
      // day/night fill alpha, so the overlay must be enabled while MC mode renders
      // (it is created at alpha 0 and zeroed again on exit).
      this.skyOverlay.setAlpha(1);
      const alpha = this.dayNight.getSkyAlpha();
      const color = this.dayNight.getSkyColor();
      this.skyOverlay.clear();
      this.skyOverlay.fillStyle(color, alpha);
      this.skyOverlay.fillRect(0, 0, scene.scale.width, scene.scale.height);
    }

    // Player health/hunger/XP UI
    if (this.player && scene.snakeGame.getFlag<boolean>('ui.livesRevealed')) {
      this.hudText ??= scene.add
        .text(scene.scale.width - 120, 8, this.buildHUDText(), {
          fontFamily: 'monospace',
          fontSize: '12px',
          color: '#ffffff',
          stroke: '#000000',
          strokeThickness: 3,
        })
        .setDepth(35)
        .setScrollFactor(0);

      this.hudText.setPosition(scene.scale.width - 120, 8).setVisible(true);
      this.hudText.setText(this.buildHUDText());
      this.renderPlayerBars(scene);
    } else {
      this.hudText?.setVisible(false);
      this.hudGraphics?.clear();
    }
  }

  override onGameOver(scene: SnakeScene): void {
    if (!this.minecraftMode) return;

    // In creative mode, Minecraft-specific death is a no-op
    if (this.creativeMode) {
      scene.setFlag('ui.questInteraction', {
        message:
          'Creative mode: You cannot die from hunger or mobs. The snake game still has its own death conditions.',
      });
      return;
    }

    // Death flow (survival mode): reset health and hunger, retain inventory and world
    this.minecraftMode = false;
    this.player?.resetHealth();
    this.player?.resetHunger();

    scene.setFlag('ui.questInteraction', {
      message: 'You died. Your Minecraft world was preserved.',
    });
  }

  toggleMode(scene: SnakeScene): void {
    this.minecraftMode = !this.minecraftMode;

    if (this.minecraftMode) {
      // Switch to Minecraft mode
      scene.setFlag('ui.suppressHud', true);
      scene.setFlag('ui.questInteraction', {
        message:
          'Minecraft mode: Shift+C to toggle. Shift+M for creative mode. Q places or interacts with the tile in front of you, R breaks it. WASD to move. E to eat. F/G/H/J to equip armor.',
      });

      // Set player spawn to current position
      const head = scene.snakeGame.getSnakeBody()[0];
      if (head) {
        const room = scene.snakeGame.getCurrentRoom();
        this.player?.setSpawn(head.x, head.y, room.id);
      }
    } else {
      this.creativeMode = false;
      // Bank the world on the way out: inventory, blocks, mobs, and time of day
      // are staged into the save flag so nothing is lost when Minecraft mode
      // closes. The block grid is wiped on the next onRender (clean break).
      this.saveToScene(scene);
      // Switch back to snake mode
      scene.setFlag('ui.suppressHud', undefined);
      scene.setFlag('ui.questInteraction', undefined);
    }
  }

  getMode(): boolean {
    return this.minecraftMode;
  }

  toggleCreativeMode(scene: SnakeScene): void {
    if (!this.minecraftMode) {
      scene.setFlag('ui.questInteraction', {
        message: 'Enable Minecraft mode first with Shift+C.',
      });
      return;
    }

    this.creativeMode = !this.creativeMode;

    if (this.creativeMode) {
      this.player!.creativePaletteSlot = 0;
      scene.setFlag('ui.questInteraction', {
        message:
          'Creative mode: Break and place blocks freely. Press [ or ] to cycle blocks. Shift+M to toggle creative.',
      });
    } else {
      scene.setFlag('ui.questInteraction', {
        message: 'Creative mode disabled.',
      });
    }
  }

  isCreativeMode(): boolean {
    return this.creativeMode;
  }

  cyclePaletteSlot(delta: number): void {
    this.player?.cyclePaletteSlot(delta);
  }

  /**
   * Points the highlight at the tile directly in front of the snake — the only
   * tile Q (place) and R (break) can act on. A facing tile outside the room
   * gets no highlight, matching the no-op it is.
   */
  updateFacingTarget(scene: SnakeScene): void {
    if (!this.renderLayer) return;

    const head = scene.snakeGame.getSnakeBody()[0];
    const facing = scene.snakeGame.getDirection();
    const targetX = head ? head.x + Math.round(facing.x) : -1;
    const targetY = head ? head.y + Math.round(facing.y) : -1;

    // Room-local bounds: head coordinates already carry the room offset, so
    // subtract it before checking the tile against the room grid.
    const room = scene.snakeGame.getCurrentRoom();
    const [roomX, roomY] = parseRoomCoordinates(room.id);
    const localX = targetX - roomX * scene.grid.cols;
    const localY = targetY - roomY * scene.grid.rows;
    if (localX < 0 || localY < 0 || localX >= scene.grid.cols || localY >= scene.grid.rows) {
      this.renderLayer.setHoveredBlock(-1, -1);
      return;
    }

    this.renderLayer.setHoveredBlock(targetX, targetY);
  }

  autoEquipArmorBySlot(slotName: string, scene: SnakeScene): boolean {
    if (!this.player) return false;
    const success = this.player.autoEquipArmor(slotName);
    if (success) {
      const armorItem = this.player.armorSlots[this.getSlotKey(slotName)] ?? '';
      const itemName = getMinecraftItem(armorItem)?.name ?? slotName;
      scene.setFlag('ui.questInteraction', { message: `Equipped ${itemName}!` });
    } else {
      scene.setFlag('ui.questInteraction', { message: `No ${slotName} in inventory.` });
    }
    return success;
  }

  autoUnequipArmorBySlot(slotName: string, scene: SnakeScene): boolean {
    if (!this.player) return false;
    const success = this.player.autoUnequipArmor(slotName);
    if (success) {
      const itemName =
        getMinecraftItem(this.player.armorSlots[this.getSlotKey(slotName)] ?? '')?.name ?? slotName;
      scene.setFlag('ui.questInteraction', { message: `Unequipped ${itemName}.` });
    } else {
      scene.setFlag('ui.questInteraction', { message: `Nothing equipped in ${slotName}.` });
    }
    return success;
  }

  private getSlotKey(suffix: string): string {
    const map: Record<string, string> = {
      helmet: 'head',
      chestplate: 'torso',
      leggings: 'legs',
      boots: 'feet',
    };
    return map[suffix] ?? '';
  }

  handlePointerDown(scene: SnakeScene, worldX: number, worldY: number, button: number): boolean {
    if (!this.minecraftMode || !this.player) return false;
    // Block editing is facing-tile-only now (Q places, R breaks); the mouse
    // is left-click mob fighting only, so every other button is ignored.
    if (button !== 0) return false;

    const room: RoomSnapshot = scene.snakeGame.getCurrentRoom();
    const [roomX, roomY] = parseRoomCoordinates(room.id);
    const localX = Math.floor(
      (worldX - roomX * scene.grid.cols * scene.grid.cell) / scene.grid.cell,
    );
    const localY = Math.floor(
      (worldY - roomY * scene.grid.rows * scene.grid.cell) / scene.grid.cell,
    );

    // Convert to world coordinates in room
    const worldTileX = localX + roomX * scene.grid.cols;
    const worldTileY = localY + roomY * scene.grid.rows;

    // Clamp to room bounds — in LOCAL tile space. The old check compared
    // offset-inclusive world tiles against the room width, so every room but
    // the origin rejected all clicks (world x ≥ cols is always true there).
    if (localX < 0 || localY < 0 || localX >= scene.grid.cols || localY >= scene.grid.rows) {
      return false;
    }

    // Left click: fight mobs standing on the clicked tile.
    const mobsAtPos = this.mobManager
      ?.getMobsInRoom(room.id)
      .filter((m) => m.x === worldTileX && m.y === worldTileY);
    if (mobsAtPos && mobsAtPos.length > 0) {
      const mob = mobsAtPos[0];
      const mobDef = mob.type === 'cow' ? { hostile: false } : { hostile: true };
      if (!mobDef.hostile) {
        scene.setFlag('ui.questInteraction', { message: "That's a friendly cow!" });
        return true;
      }
      this.mobManager!.damageMob(mob.id, 5, (mobId, mx, my, mroomId) => {
        this.handleMobDeath(mobId, mx, my, mroomId, scene);
      });
      const hit = scene.tileToWorld({ x: worldTileX, y: worldTileY });
      scene.juice.mobHit(hit.x, hit.y);
      return true;
    }

    return false;
  }

  private interactWithFurnace(scene: SnakeScene, x: number, y: number): string {
    if (!this.player) return 'No player.';

    // Try to collect output first
    const collectResult = tryCollectFurnaceOutput(
      this.furnaces,
      this.player,
      x,
      y,
      scene.snakeGame.getCurrentRoom().id,
    );
    if (collectResult.success) {
      return 'Collected smelted items!';
    }
    if (collectResult.message && collectResult.message !== 'Nothing to collect.') {
      return collectResult.message;
    }

    // Try to load item
    const blockType = scene.snakeGame.getCurrentRoom().minecraftBlocks?.[`${x},${y}`];
    if (blockType !== 'furnace') return 'No furnace here.';

    // Try to load an input item to smelt first (data-driven from SMELTING_RECIPES)
    const smeltableItems = [...new Set(SMELTING_RECIPES.map((r) => r.input))];
    for (const itemId of smeltableItems) {
      if (this.player.getItemCount(itemId) > 0) {
        const result = tryLoadFurnace(
          this.furnaces,
          this.player,
          x,
          y,
          scene.snakeGame.getCurrentRoom().id,
          itemId,
        );
        if (result.success) {
          const smeltTime = getSmeltingTime(itemId);
          return `Loaded ${itemId} into furnace! (${smeltTime} ticks). Add fuel to start.`;
        }
      }
    }

    // Try to add fuel (data-driven from FUEL_MAP)
    const fuelItems = Object.keys(FUEL_MAP);
    for (const itemId of fuelItems) {
      if (this.player.getItemCount(itemId) > 0) {
        const result = tryLoadFurnace(
          this.furnaces,
          this.player,
          x,
          y,
          scene.snakeGame.getCurrentRoom().id,
          itemId,
        );
        if (result.success) {
          return `Added ${itemId} as fuel!`;
        }
      }
    }

    const smeltableNames = smeltableItems.map((id) => getMinecraftItem(id)?.name ?? id).join(', ');
    const fuelNames = fuelItems.map((id) => getMinecraftItem(id)?.name ?? id).join(', ');
    return `Add fuel (${fuelNames}) or items to smelt (${smeltableNames}).`;
  }

  private interactWithChest(scene: SnakeScene, x: number, y: number): string {
    if (!this.player) return 'No player.';

    // Check what's in the chest
    const contents = getChestContents(this.chests, x, y, scene.snakeGame.getCurrentRoom().id);
    if (!contents) return 'No chest here.';

    // Show contents summary
    const items: string[] = [];
    for (const slot of contents) {
      if (slot.itemId && slot.count > 0) {
        items.push(`${slot.itemId}: ${slot.count}`);
      }
    }

    // Auto-deposit: try to store a held item in the chest
    const heldItems = ['cobblestone', 'dirt', 'stone', 'wood', 'coal', 'raw_iron'];
    for (const itemId of heldItems) {
      if (this.player.getItemCount(itemId) > 0) {
        const result = tryDepositToChest(
          this.chests,
          this.player,
          x,
          y,
          scene.snakeGame.getCurrentRoom().id,
          itemId,
          this.player.getItemCount(itemId),
        );
        if (result.success) {
          return `Stored ${itemId} in chest!`;
        }
        if (result.message && !result.message.includes("You don't have")) {
          return result.message;
        }
      }
    }

    // Auto-withdraw: try to withdraw common items
    const wantedItems = [
      'iron_ingot',
      'gold_ingot',
      'cooked_beef',
      'bread',
      'diamond',
      'torch_item',
    ];
    for (const itemId of wantedItems) {
      if (contents.some((s) => s.itemId === itemId)) {
        const result = tryWithdrawFromChest(
          this.chests,
          this.player,
          x,
          y,
          scene.snakeGame.getCurrentRoom().id,
          itemId,
          1,
        );
        if (result.success) {
          return `Took ${itemId} from chest!`;
        }
      }
    }

    return `Chest contents: ${items.length > 0 ? items.join(', ') : 'Empty'}`;
  }

  private tryBedSleep(scene: SnakeScene, x: number, y: number): string {
    if (!this.player || !this.dayNight) return 'Cannot sleep.';
    const result = trySleep(
      this.beds,
      this.player,
      x,
      y,
      scene.snakeGame.getCurrentRoom().id,
      this.dayNight,
      () => {
        this.dayNight!.skipNight();
      },
      (bx, by, bRoomId) => {
        this.player!.setSpawn(bx, by, bRoomId);
      },
    );
    return result.message || 'Done.';
  }

  private tryFarmInteraction(
    _scene: SnakeScene,
    x: number,
    y: number,
    room: import('../world/types.js').RoomSnapshot,
  ): string | null {
    if (!this.player) return null;

    const blockType = room.minecraftBlocks?.[`${x},${y}`];

    // If farmland, try to plant seeds
    if (blockType === 'farmland') {
      if (this.player.getItemCount('seeds') > 0) {
        const result = tryPlantSeeds(room, this.player, x, y, blockType);
        if (result.success) return 'Planted seeds!';
        return result.message ?? null;
      }
      if (this.player.getItemCount('pumpkin_item') > 0) {
        const result = tryPlantPumpkin(room, this.player, x, y, blockType);
        if (result.success) return 'Planted pumpkin!';
        return result.message ?? null;
      }
      return 'Q on farmland with seeds to plant.';
    }

    return null;
  }

  private toggleCraftingUI(scene: SnakeScene): void {
    if (this.craftingUIOpen) {
      this.closeCraftingUI(scene);
      return;
    }
    this.openCraftingUI(scene, 'table');
  }

  /**
   * Hand crafting: the survival-mode crafting surface for recipes that do not
   * need a table. Without this, the ten basic recipes (including the crafting
   * table itself) had no way to be reached.
   */
  toggleHandCraftingUI(scene: SnakeScene): void {
    if (this.craftingUIOpen) {
      this.closeCraftingUI(scene);
      return;
    }
    this.openCraftingUI(scene, 'hand');
  }

  private openCraftingUI(scene: SnakeScene, mode: 'hand' | 'table'): void {
    if (!this.player) return;

    // Remove existing UI if any
    if (this.craftingUI) {
      this.craftingUI.destroy();
    }

    const recipes: CraftingRecipe[] = mode === 'table' ? [...RECIPES] : getInventoryRecipes();
    const width = 340;
    const entryHeight = 52;
    const headerHeight = 40;
    const padding = 10;
    const height = headerHeight + recipes.length * entryHeight + padding * 2;
    const x = (scene.scale.width - width) / 2;
    const y = (scene.scale.height - height) / 2;

    const container = scene.add.container(x, y);
    // The crafting UI is a modal screen-space panel: pin it so it cannot drift
    // when the camera scrolls while it is open.
    container.setScrollFactor(0);

    // Background
    const bg = scene.add.graphics();
    bg.fillStyle(0x1a1a1a, 0.95);
    bg.fillRect(0, 0, width, height);
    bg.lineStyle(2, 0x888888, 1);
    bg.strokeRect(0, 0, width, height);
    bg.setDepth(55);
    container.add(bg);

    // Title
    const titleText = scene.add
      .text(width / 2, 22, mode === 'table' ? 'Crafting Table' : 'Hand Crafting', {
        fontFamily: 'monospace',
        fontSize: '16px',
        fontStyle: 'bold',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 3,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(51);
    container.add(titleText);

    // Close button
    const closeBtn = scene.add
      .text(width - 24, 16, 'X', {
        fontFamily: 'monospace',
        fontSize: '14px',
        fontStyle: 'bold',
        color: '#ff6b6b',
        stroke: '#000000',
        strokeThickness: 2,
      })
      .setOrigin(0.5)
      .setInteractive({ useHandCursor: true })
      .setDepth(51);
    container.add(closeBtn);
    closeBtn.on('pointerdown', () => {
      this.closeCraftingUI(scene);
    });

    // Recipe list
    const listX = 10;
    const listY = headerHeight + padding;

    for (let i = 0; i < recipes.length; i++) {
      const recipe = recipes[i];
      const entryY = listY + i * entryHeight;

      // Entry background
      const entryBg = scene.add.graphics();
      const canCraftNow = canCraft(recipe.id, this.player.state.inventory);
      const bgColor = canCraftNow ? 0x2a2a2a : 0x1e1e1e;
      entryBg.fillStyle(bgColor, 1);
      entryBg.fillRect(0, entryY, width - padding * 2, entryHeight - 2);
      entryBg.lineStyle(1, canCraftNow ? 0x5dd6a2 : 0x444444, 1);
      entryBg.strokeRect(0, entryY, width - padding * 2, entryHeight - 2);
      entryBg.setDepth(51);
      container.add(entryBg);

      // Recipe name
      const nameText = scene.add
        .text(listX + 4, entryY + 6, recipe.name, {
          fontFamily: 'monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: canCraftNow ? '#ffffff' : '#666666',
          stroke: '#000000',
          strokeThickness: 2,
        })
        .setDepth(51);
      container.add(nameText);

      // Result item
      const resultItem = getMinecraftItem(recipe.result.itemId);
      const resultText = scene.add
        .text(
          listX + 4,
          entryY + 20,
          `→ ${recipe.result.count}x ${resultItem?.name ?? recipe.result.itemId}`,
          {
            fontFamily: 'monospace',
            fontSize: '10px',
            color: '#5dd6a2',
            stroke: '#000000',
            strokeThickness: 2,
          },
        )
        .setDepth(51);
      container.add(resultText);

      // Ingredients text (truncated if too long)
      const ingreds = recipe.ingredients.map((ing) => {
        const item = getMinecraftItem(ing.itemId);
        return `${ing.count}x ${item?.name ?? ing.itemId}`;
      });
      const ingText = ingreds.join(', ');
      const ingLabel = scene.add
        .text(listX + 4, entryY + 34, `Need: ${ingText}`, {
          fontFamily: 'monospace',
          fontSize: '9px',
          color: canCraftNow ? '#aaaacc' : '#555555',
          stroke: '#000000',
          strokeThickness: 1,
          wordWrap: { width: width - padding * 2 - 70 },
        })
        .setDepth(51);
      container.add(ingLabel);

      // Craft button
      const craftBtnWidth = 60;
      const craftBtnHeight = 20;
      const craftBtnX = width - padding - craftBtnWidth - 4;
      const craftBtnY = entryY + (entryHeight - craftBtnHeight) / 2;

      const craftBtnBg = scene.add.graphics();
      const btnColor = canCraftNow ? 0x3a7a3a : 0x2a2a2a;
      craftBtnBg.fillStyle(btnColor, 1);
      craftBtnBg.fillRect(craftBtnX, craftBtnY, craftBtnWidth, craftBtnHeight);
      craftBtnBg.lineStyle(1, canCraftNow ? 0x5dd6a2 : 0x444444, 1);
      craftBtnBg.strokeRect(craftBtnX, craftBtnY, craftBtnWidth, craftBtnHeight);
      craftBtnBg.setDepth(51);
      container.add(craftBtnBg);

      const craftBtnText = scene.add
        .text(craftBtnX + craftBtnWidth / 2, craftBtnY + craftBtnHeight / 2, 'Craft', {
          fontFamily: 'monospace',
          fontSize: '11px',
          fontStyle: 'bold',
          color: canCraftNow ? '#ffffff' : '#555555',
          stroke: '#000000',
          strokeThickness: 2,
          align: 'center',
        })
        .setOrigin(0.5)
        .setDepth(52);
      container.add(craftBtnText);

      if (canCraftNow) {
        const btnRect = {
          x: craftBtnX,
          y: craftBtnY,
          width: craftBtnWidth,
          height: craftBtnHeight,
        };

        const btnHitArea = scene.add.graphics();
        btnHitArea.fillStyle(0x000000, 0);
        btnHitArea.fillRect(btnRect.x, btnRect.y, btnRect.width, btnRect.height);
        btnHitArea.setName(`craft_${recipe.id}`);
        btnHitArea.setDepth(53);
        btnHitArea.setInteractive({ useHandCursor: true }, (x: number, y: number) => {
          void x;
          void y;
          return true;
        });
        container.add(btnHitArea);
        btnHitArea.on('pointerdown', () => {
          this.craftRecipe(scene, recipe.id);
        });
      }
    }

    // Click outside to close
    const closeArea = scene.add.graphics();
    closeArea.fillStyle(0x000000, 0);
    closeArea.fillRect(x, y, width, height);
    closeArea.setDepth(49);
    closeArea.setInteractive({ useHandCursor: true });
    closeArea.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      // Check if click is outside the main content area
      const isHeader = pointer.y >= y && pointer.y <= y + headerHeight;
      const isFooter = pointer.y >= y + height - padding && pointer.y <= y + height;
      const isSidebar = pointer.x < x + padding || pointer.x > x + width - padding;
      if (!isHeader && !isFooter && !isSidebar) {
        this.closeCraftingUI(scene);
      }
    });
    container.add(closeArea);
    closeArea.on('pointerdown', () => {
      this.closeCraftingUI(scene);
    });

    this.craftingUI = container;
    this.craftingUIOpen = true;
    this.craftingUIMode = mode;
    scene.setFlag('ui.questInteraction', {
      message:
        mode === 'table'
          ? 'Crafting table. Click a recipe to craft.'
          : 'Hand crafting. Click a recipe to craft.',
    });
  }

  private closeCraftingUI(scene: SnakeScene): void {
    if (this.craftingUI) {
      this.craftingUI.destroy();
      this.craftingUI = null;
    }
    this.craftingUIOpen = false;
    const closedMode = this.craftingUIMode;
    this.craftingUIMode = null;
    scene.setFlag('ui.questInteraction', {
      message: closedMode === 'table' ? 'Crafting table closed.' : 'Crafting closed.',
    });
  }

  private buildHUDText(): string {
    if (!this.player) return '';
    const { state } = this.player;
    let text = `HP: ${state.health}/${state.maxHealth}  Food: ${state.hunger}/${state.maxHunger}`;

    // Add XP/level if available
    if (state.xpLevel > 0 || state.xp > 0) {
      const xpForNext = this.getXpForLevel(state.xpLevel);
      text += `  Lv${state.xpLevel}(${state.xp}/${xpForNext})`;
    }

    // Add armor info if wearing anything
    const armorPieces = Object.values(this.player.armorSlots).filter((s) => s !== null);
    if (armorPieces.length > 0) {
      text += `  Armor: ${this.player.state.armorPoints}`;
    }

    return text;
  }

  private getXpForLevel(level: number): number {
    if (level < 16) return level * 7;
    if (level < 32) return level * 7 + 40;
    return level * 7 + 120;
  }

  private craftRecipe(scene: SnakeScene, recipeId: string): void {
    if (!this.player) return;

    const result = craftRecipe(recipeId, this.player.state.inventory);
    if (result.success) {
      const recipe = getRecipeById(recipeId);
      if (recipe) {
        const resultItem = getMinecraftItem(recipe.result.itemId);
        scene.setFlag('ui.questInteraction', {
          message: `Crafted ${recipe.result.count}x ${resultItem?.name ?? recipe.result.itemId}!`,
        });
      }
      // Refresh the UI
      this.openCraftingUI(scene, this.craftingUIMode ?? 'hand');
    } else {
      scene.setFlag('ui.questInteraction', { message: result.message ?? 'Failed to craft.' });
    }
  }

  private getCreativeBlockType(): string {
    const blockTypes = MinecraftPlayer.CREATIVE_BLOCK_TYPES;
    const slot = this.player?.creativePaletteSlot ?? 0;
    return blockTypes[slot] ?? blockTypes[0];
  }

  private getHeldBlockType(): { item: string; block: string } | null {
    if (!this.player) return null;
    for (const source of MinecraftFeature.HELD_BLOCK_SOURCES) {
      if (this.player.getItemCount(source.item) > 0) {
        return source;
      }
    }
    return null;
  }

  private tryTillFarmland(
    scene: SnakeScene,
    x: number,
    y: number,
    blockType: string,
    room: RoomSnapshot,
  ): string | null {
    if (!this.player) return null;
    const hasShovel = ['wooden_shovel', 'stone_shovel', 'iron_shovel'].some(
      (tool) => this.player!.getItemCount(tool) > 0,
    );
    if (!hasShovel) return null;

    const result = tryCreateFarmland(room, this.player, x, y, blockType);
    if (result.success) {
      const burst = scene.tileToWorld({ x, y });
      scene.juice.blockPlace(burst.x, burst.y);
      return 'Tilled farmland! Q on it with seeds to plant.';
    }
    return result.message ?? 'Cannot till here.';
  }

  private tryPlaceBlockWithSelection(
    scene: SnakeScene,
    x: number,
    y: number,
  ): { success: boolean; message?: string } {
    if (!this.player) return { success: false };

    const room = scene.snakeGame.getCurrentRoom();
    const held = this.getHeldBlockType();

    if (!held) {
      return { success: false, message: 'No placeable blocks in inventory.' };
    }

    const blockType = held.block;

    // Special block placement (furnace, chest, bed)
    if (isPlaceableSpecialBlock(blockType)) {
      if (blockType === 'furnace') {
        const result = tryPlaceFurnace(this.furnaces, x, y, room.id);
        if (result.success) {
          this.player.removeItem(held.item, 1);
          return { success: true };
        }
        return result;
      }
      if (blockType === 'chest') {
        const result = tryPlaceChest(this.chests, x, y, room.id);
        if (result.success) {
          this.player.removeItem(held.item, 1);
          return { success: true };
        }
        return result;
      }
      if (blockType === 'bed') {
        const result = tryPlaceBed(this.beds, x, y, room.id);
        if (result.success) {
          this.player.removeItem(held.item, 1);
          return { success: true };
        }
        return result;
      }
    }

    // Regular block placement. Consumption is mandatory: placing a block
    // removes exactly one of the held item, no free construction.
    const placeResult = tryPlaceBlock(
      scene,
      this.player,
      x,
      y,
      blockType,
      this.chunkManager ?? undefined,
    );
    if (placeResult.success) {
      this.player.removeItem(held.item, 1);
      if (blockType === 'torch') {
        // Torches are the only light the player can place: seed the lighting
        // system so the area around them becomes a spawn-safe zone.
        this.lighting?.addLightSource(x, y, room.id);
      }
    }
    return placeResult;
  }

  private handleMobDeath(
    mobId: string,
    x: number,
    y: number,
    _roomId: string,
    scene: SnakeScene,
  ): void {
    if (!this.player) return;

    // Read the mob BEFORE onMobDeath removes it — looking it up afterwards
    // always fell through to the 'zombie' fallback, handing skeletons,
    // creepers, and cows zombie loot and zombie XP. The wise old snake
    // notices these things.
    const mob = this.mobManager?.getMob(mobId);
    const mobType = mob?.type ?? 'zombie';

    this.mobManager?.onMobDeath(mobId, (itemId, count) => {
      this.player?.addItem(itemId, count);
    });
    if (mob) {
      const dropItem = this.getMobDropType(mobType);
      if (dropItem) {
        this.player.addItem(dropItem, 1);
        scene.setFlag('loot.itemPicked', {
          head: { x, y },
          itemName: getMinecraftItem(dropItem)?.name ?? dropItem,
          itemId: dropItem,
        });
      }
    }

    // Award XP for killing mobs
    const xpDrops: Record<string, number> = {
      zombie: 5,
      skeleton: 5,
      creeper: 5,
      cow: 3,
    };
    this.player.addXp(xpDrops[mobType] ?? 1);

    const hit = scene.tileToWorld({ x, y });
    scene.juice.mobHit(hit.x, hit.y);
  }

  private handleCreeperExplosion(scene: SnakeScene, cx: number, cy: number): void {
    const room = scene.snakeGame.getCurrentRoom();
    const explosionRadius = 3;

    for (let dx = -explosionRadius; dx <= explosionRadius; dx++) {
      for (let dy = -explosionRadius; dy <= explosionRadius; dy++) {
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > explosionRadius) continue;

        const bx = cx + dx;
        const by = cy + dy;
        const key = `${bx},${by}`;

        if (room.minecraftBlocks && room.minecraftBlocks[key]) {
          const blockType = room.minecraftBlocks[key];
          // (The old `['creeper', 'cow'].includes(blockType)` guard could never
          // fire — block ids are never mob ids — so it went to the pyre.)
          const hardness = getBlockHardness(blockType) ?? 1;
          if (this.rng() < Math.max(0.2, 1 - hardness / 10)) {
            const chunkX = Math.floor(bx / CHUNK_SIZE);
            const chunkY = Math.floor(by / CHUNK_SIZE);
            const localX = bx - chunkX * CHUNK_SIZE;
            const localY = by - chunkY * CHUNK_SIZE;
            this.chunkManager?.removeBlock(room.id, chunkX, chunkY, localX, localY);
            if (blockType === 'torch') {
              this.lighting?.removeLightSource(bx, by, room.id);
            }
            delete room.minecraftBlocks[key];
          }
        }
      }
    }

    const boom = scene.tileToWorld({ x: cx, y: cy });
    scene.juice.blockBreak(boom.x, boom.y);

    scene.setFlag('ui.questInteraction', { message: 'BOOM! A creeper exploded!' });
  }

  private getMobDropType(mobType: string): string | null {
    const dropMap: Record<string, string> = {
      zombie: 'rotten_flesh',
      skeleton: 'bones',
      creeper: 'gunpowder',
      cow: 'raw_beef',
    };
    return dropMap[mobType] ?? null;
  }

  private renderCreativePalette(scene: SnakeScene): void {
    const blocks = MinecraftPlayer.CREATIVE_BLOCK_TYPES;
    if (blocks.length === 0) return;

    const slotSize = 28;
    const spacing = 32;
    const totalWidth = blocks.length * spacing;
    const panelX = (scene.scale.width - totalWidth) / 2;
    const panelY = 20;

    // Panel background
    scene.graphics.fillStyle(0x000000, 0.7);
    scene.graphics.fillRect(panelX - 4, panelY - 4, totalWidth + 8, slotSize + 24);

    // Draw each slot
    for (let i = 0; i < blocks.length; i++) {
      const x = panelX + i * spacing;
      const y = panelY;
      const blockType = blocks[i];
      const colorHex = blockIdToColor(blockType);
      const color = Phaser.Display.Color.HexStringToColor(colorHex).color;

      // Slot background
      scene.graphics.fillStyle(0x1a1a1a, 0.8);
      scene.graphics.fillRect(x, y, slotSize, slotSize);

      // Block color swatch
      scene.graphics.fillStyle(color, 1.0);
      scene.graphics.fillRect(x + 2, y + 2, slotSize - 4, slotSize - 4);

      // White border on selected slot
      if (i === this.player!.creativePaletteSlot) {
        scene.graphics.lineStyle(2, 0xffffff, 1);
        scene.graphics.strokeRect(x, y, slotSize, slotSize);
      }
    }

    // Block name label below the palette
    const selectedBlock = blocks[this.player!.creativePaletteSlot] ?? blocks[0];
    this.paletteText ??= scene.add
      .text(scene.scale.width / 2, panelY + slotSize + 8, selectedBlock.toUpperCase(), {
        fontFamily: 'monospace',
        fontSize: '10px',
        color: '#ffffff',
        stroke: '#000000',
        strokeThickness: 2,
        align: 'center',
      })
      .setOrigin(0.5)
      .setDepth(35)
      .setScrollFactor(0);
    this.paletteText
      .setPosition(scene.scale.width / 2, panelY + slotSize + 8)
      .setText(selectedBlock.toUpperCase())
      .setVisible(true);
  }

  private renderPlayerBars(scene: SnakeScene): void {
    if (!this.player) return;

    const hudGraphics = this.hudGraphics!;
    hudGraphics.clear();

    const hudX = scene.scale.width - 120;
    const hudY = 28;
    const barWidth = 100;
    const barHeight = 6;
    const padding = 4;

    // XP bar (cyan)
    const xpLevel = this.player.state.xpLevel;
    const xp = this.player.state.xp;
    const xpForNext = this.getXpForLevel(xpLevel);

    if (xpLevel > 0 || xp > 0) {
      const xpPercent = xpLevel === 0 ? Math.min(1, xp / xpForNext) : xp / xpForNext;
      hudGraphics.fillStyle(0x88ffff, 0.9);
      hudGraphics.fillRect(hudX, hudY, barWidth * xpPercent, barHeight);
      hudGraphics.lineStyle(1, 0x000000, 0.5);
      hudGraphics.strokeRect(hudX, hudY, barWidth, barHeight);
    }

    // Hunger bar (orange/brown)
    const hungerY = hudY + barHeight + padding;
    const hungerPercent = this.player.state.hunger / this.player.state.maxHunger;
    hudGraphics.fillStyle(0xff9944, 0.9);
    hudGraphics.fillRect(hudX, hungerY, barWidth * hungerPercent, barHeight);
    hudGraphics.lineStyle(1, 0x000000, 0.5);
    hudGraphics.strokeRect(hudX, hungerY, barWidth, barHeight);

    // Health bar (red) - below hunger
    const healthY = hungerY + barHeight + padding;
    const healthPercent = this.player.state.health / this.player.state.maxHealth;
    hudGraphics.fillStyle(0xff4444, 0.9);
    hudGraphics.fillRect(hudX, healthY, barWidth * healthPercent, barHeight);
    hudGraphics.lineStyle(1, 0x000000, 0.5);
    hudGraphics.strokeRect(hudX, healthY, barWidth, barHeight);
  }

  restoreFromScene(scene: SnakeScene): void {
    this._rngInjected = false;
    this._rng = null;
    this.initFromGame(scene);
    this.player = new MinecraftPlayer();
    this.dayNight = new DayNightCycle();
    this.chunkManager?.clear();
    this.mobManager?.init();
    this.furnaces.clear();
    this.chests.clear();
    this.beds.clear();
    this.creativeMode = false;
    this.minecraftMode = false;
    this.hungerElapsedTicks = 0;
    this.lastActionStep = Number(scene.getFlag<number>('timeMs') ?? 0);
    this.initFromSave(scene);
    this.onRender(scene);
  }

  private initFromSave(scene: SnakeScene): void {
    const savedData = scene.getFlag<MinecraftSaveData>('minecraft.save');
    if (savedData) {
      const data = deserializeMinecraftState(savedData);
      this.mobManager?.restoreMobs(data.mobs);
      if (this.player) {
        this.player.state = { ...data.playerState };
        // Restore armor slots
        if (data.playerState.armorSlots) {
          this.player.armorSlots = data.playerState.armorSlots;
        }
      }
      if (this.dayNight) {
        this.dayNight.day = data.dayNight.day;
        this.dayNight.timeOfDay = data.dayNight.timeOfDay;
      }
      if (this.chunkManager) {
        // Group the flat save entries by chunk so one deserialize pass builds
        // each chunk once: terrain first, then the saved delta merged on top.
        // The old code fed single-block entries through with a hardcoded /16
        // and left sparse chunks full of render and walkability holes.
        const chunks = new Map<
          string,
          {
            roomId: string;
            chunkX: number;
            chunkY: number;
            blocks: Array<{ x: number; y: number; blockType: string }>;
            removed: Array<{ x: number; y: number }>;
          }
        >();
        const chunkFor = (roomId: string, x: number, y: number) => {
          const chunkX = Math.floor(x / CHUNK_SIZE);
          const chunkY = Math.floor(y / CHUNK_SIZE);
          const key = `${roomId}:${chunkX},${chunkY}`;
          let entry = chunks.get(key);
          if (!entry) {
            entry = { roomId, chunkX, chunkY, blocks: [], removed: [] };
            chunks.set(key, entry);
          }
          return entry;
        };
        for (const b of data.minecraftBlocks) {
          chunkFor(b.roomId, b.x, b.y).blocks.push({ x: b.x, y: b.y, blockType: b.blockType });
        }
        for (const r of data.removedBlocks ?? []) {
          chunkFor(r.roomId, r.x, r.y).removed.push({ x: r.x, y: r.y });
        }
        this.chunkManager.deserialize([...chunks.values()]);

        // Torches and any saved lava keep burning across a save/load: re-seed
        // the lighting system from the restored block entries so spawn-safe
        // zones survive. Terrain lava is re-seeded by the deserialize
        // regeneration hook; this loop covers lava that arrived as a delta.
        for (const b of data.minecraftBlocks) {
          if (b.blockType === 'torch') {
            this.lighting?.addLightSource(b.x, b.y, b.roomId);
          } else if (b.blockType === 'lava') {
            this.lighting?.addLightSource(b.x, b.y, b.roomId, 'lava');
          }
        }
      }
      // Restore furnaces
      if (data.furnaces) {
        for (const f of data.furnaces) {
          this.furnaces.set(`${f.x},${f.y},${f.roomId}`, f);
        }
      }
      // Restore chests
      if (data.chests) {
        for (const c of data.chests) {
          this.chests.set(`${c.x},${c.y},${c.roomId}`, {
            x: c.x,
            y: c.y,
            roomId: c.roomId,
            slots: c.slots,
            locked: false,
          });
        }
      }
      // Restore beds
      if (data.beds) {
        for (const b of data.beds) {
          this.beds.set(`${b.x},${b.y},${b.roomId}`, b);
        }
      }
      // Restore creative mode state
      this.creativeMode = data.creativeMode ?? false;
      if (this.player && data.creativePaletteSlot != null) {
        this.player.creativePaletteSlot = data.creativePaletteSlot;
      }
    }
  }

  handleKeyboardBreak(scene: SnakeScene): boolean {
    if (!this.minecraftMode || !this.player) return false;

    const room: RoomSnapshot = scene.snakeGame.getCurrentRoom();
    const head = scene.snakeGame.getSnakeBody()[0];
    if (!head) return false;

    // R mines the tile directly in front of the snake — the same tile the
    // highlight marks. Block editing is facing-only: the mouse no longer picks
    // targets, and the snake never mines its own feet.
    const facing = scene.snakeGame.getDirection();
    const targetX = head.x + Math.round(facing.x);
    const targetY = head.y + Math.round(facing.y);

    const blockType = getEffectiveBlock(room, this.chunkManager ?? undefined, targetX, targetY);

    if (this.creativeMode) {
      const creativeResult = tryBreakBlockCreative(
        scene,
        targetX,
        targetY,
        this.chunkManager ?? undefined,
      );
      if (creativeResult.success && blockType === 'torch') {
        // The torch is gone: pull its light out of the lighting system.
        this.lighting?.removeLightSource(targetX, targetY, room.id);
      }
      if (creativeResult.message) {
        scene.setFlag('ui.questInteraction', { message: creativeResult.message });
      }
      return true;
    }

    if (!blockType) return false;

    // Harvest crops
    if (blockType === 'wheat_crop' || blockType === 'pumpkin') {
      const result = tryHarvestCrop(room, this.player, targetX, targetY, blockType);
      if (result.success) {
        const burst = scene.tileToWorld({ x: targetX, y: targetY });
        scene.juice.blockBreak(burst.x, burst.y);
        if (result.xp) {
          this.player.addXp(result.xp);
        }
      }
      if (result.message) {
        scene.setFlag('ui.questInteraction', { message: result.message });
      }
      return true;
    }

    // Break block
    const result = tryBreakBlock(
      scene,
      this.player,
      targetX,
      targetY,
      this.chunkManager ?? undefined,
    );
    if (result.success) {
      if (blockType === 'torch') {
        this.lighting?.removeLightSource(targetX, targetY, room.id);
      }
      if (result.droppedItem) {
        const droppedItem = result.droppedItem;
        this.player.addItem(droppedItem, result.droppedCount ?? 1);
        scene.setFlag('loot.itemPicked', {
          head: { x: targetX, y: targetY },
          itemName: getMinecraftItem(droppedItem)?.name ?? droppedItem,
          itemId: droppedItem,
        });
      }
      // If breaking a furnace, chest, or bed, remove from tracking
      if (isPlaceableSpecialBlock(blockType)) {
        const key = blockCellKey(targetX, targetY, room.id);
        if (blockType === 'furnace') this.furnaces.delete(key);
        if (blockType === 'chest') this.chests.delete(key);
        if (blockType === 'bed') this.beds.delete(key);
      }
    }
    if (result.message) {
      scene.setFlag('ui.questInteraction', { message: result.message });
    }
    return true;
  }

  tryEatFood(scene: SnakeScene): boolean {
    if (!this.minecraftMode || !this.player) return false;

    // Try to eat food items in order of preference
    for (const foodItem of EDIBLE_FOOD_ITEMS) {
      if (this.player.getItemCount(foodItem) > 0) {
        const success = this.player.eat(foodItem);
        if (success) {
          scene.setFlag('ui.questInteraction', {
            message: `Ate ${foodItem}! Hunger restored.`,
          });
          return true;
        }
      }
    }

    scene.setFlag('ui.questInteraction', {
      message: 'No food in inventory! Craft/cook something to eat.',
    });
    return true;
  }

  /** True when the player is hungry and carries something the hunger loop can eat. */
  hasEdibleFood(): boolean {
    if (!this.minecraftMode || !this.player) return false;
    if (this.player.state.hunger >= this.player.state.maxHunger) return false;
    const player = this.player;
    return EDIBLE_FOOD_ITEMS.some((foodItem) => player.getItemCount(foodItem) > 0);
  }

  /**
   * The Interact "use" action for the facing tile: furnace, chest, bed, and
   * crafting table consume the action when one of them sits directly in front
   * of the snake. Farming stays on the Q path (it is a tool flow). Returns
   * false when the facing tile is ordinary, so callers can fall through to
   * eating or the generic interaction chain.
   */
  interactFacingSpecialBlock(scene: SnakeScene): boolean {
    if (!this.minecraftMode || !this.player) return false;
    const room = scene.snakeGame.getCurrentRoom();
    const head = scene.snakeGame.getSnakeBody()[0];
    if (!head) return false;
    const facing = scene.snakeGame.getDirection();
    const targetX = head.x + Math.round(facing.x);
    const targetY = head.y + Math.round(facing.y);
    const blockType = getEffectiveBlock(room, this.chunkManager ?? undefined, targetX, targetY);
    return this.trySpecialBlockInteraction(scene, targetX, targetY, blockType);
  }

  /**
   * Special-block dispatch shared by the Q place path and the Interact "use"
   * path: furnace, chest, bed, and crafting table consume the action on the
   * facing tile and message the scene. Returns false for ordinary tiles.
   */
  private trySpecialBlockInteraction(
    scene: SnakeScene,
    targetX: number,
    targetY: number,
    blockType: string | undefined,
  ): boolean {
    if (blockType === 'furnace') {
      const result = this.interactWithFurnace(scene, targetX, targetY);
      if (result) {
        scene.setFlag('ui.questInteraction', { message: result });
      }
      return true;
    }

    if (blockType === 'chest') {
      const result = this.interactWithChest(scene, targetX, targetY);
      if (result) {
        scene.setFlag('ui.questInteraction', { message: result });
      }
      return true;
    }

    if (blockType === 'bed') {
      const result = this.tryBedSleep(scene, targetX, targetY);
      scene.setFlag('ui.questInteraction', { message: result });
      return true;
    }

    if (blockType === 'crafting_table') {
      this.toggleCraftingUI(scene);
      return true;
    }

    return false;
  }

  handleKeyboardPlace(scene: SnakeScene): boolean {
    if (!this.minecraftMode || !this.player) return false;

    const room = scene.snakeGame.getCurrentRoom();
    const head = scene.snakeGame.getSnakeBody()[0];
    if (!head) return false;

    // Q places on the tile directly in front of the snake — the same tile the
    // highlight marks. Special-block interactions (furnace, chest, bed,
    // crafting table, farming) live here too: "use the tile in front of me."
    const facing = scene.snakeGame.getDirection();
    const targetX = head.x + Math.round(facing.x);
    const targetY = head.y + Math.round(facing.y);

    if (this.creativeMode) {
      const blockType = this.getCreativeBlockType();
      const placeResult = tryPlaceBlockCreative(
        scene,
        targetX,
        targetY,
        blockType,
        this.chunkManager ?? undefined,
      );
      if (placeResult.success && blockType === 'torch') {
        this.lighting?.addLightSource(targetX, targetY, room.id);
      }
      if (placeResult.message) {
        scene.setFlag('ui.questInteraction', { message: placeResult.message });
      }
      return true;
    }

    const blockType = getEffectiveBlock(room, this.chunkManager ?? undefined, targetX, targetY);

    // Special-block interactions (furnace, chest, bed, crafting table) are
    // shared with the Interact "use" action — see trySpecialBlockInteraction.
    if (this.trySpecialBlockInteraction(scene, targetX, targetY, blockType)) {
      return true;
    }

    // Try farming interaction
    if (blockType === 'farmland') {
      const result = this.tryFarmInteraction(scene, targetX, targetY, room);
      if (result) {
        scene.setFlag('ui.questInteraction', { message: result });
        return true;
      }
      return true;
    }

    // Tilling: Q on dirt or grass with a shovel makes farmland.
    if (!this.creativeMode && (blockType === 'dirt' || blockType === 'grass')) {
      const tillResult = this.tryTillFarmland(scene, targetX, targetY, blockType, room);
      if (tillResult !== null) {
        scene.setFlag('ui.questInteraction', { message: tillResult });
        return true;
      }
    }

    // Place block
    const placeResult = this.tryPlaceBlockWithSelection(scene, targetX, targetY);
    if (!placeResult.success && placeResult.message) {
      scene.setFlag('ui.questInteraction', { message: placeResult.message });
    }
    return true;
  }

  /** Inventory count for the player, e.g. for the HUD and the dev/e2e bridge. */
  getInventoryCount(itemId: string): number {
    return this.player?.getItemCount(itemId) ?? 0;
  }

  /** Grant an item straight into the player inventory (dev/e2e bridge). */
  grantItem(itemId: string, count = 1): void {
    this.player?.addItem(itemId, count);
  }

  /**
   * Natural lava glows: seed every lava tile of a freshly generated chunk as
   * a light source, so lava lakes light their surroundings and keep mobs off
   * them exactly like placed torches do. ChunkManager fires this for every
   * fresh generation — exploration load, stray-placement regeneration, or
   * save regeneration. Lava can neither be placed nor broken by the player
   * (it is not solid, so it is unbreakable even in creative), which makes
   * generation plus the save-load re-seed the complete surface for lava
   * light. The wise old snake never spawns in a lava lake.
   */
  seedLavaLightForChunk(
    roomId: string,
    chunkX: number,
    chunkY: number,
    blocks: Map<string, string>,
  ): void {
    for (const [blockKey, blockType] of blocks) {
      if (blockType !== 'lava') continue;
      const comma = blockKey.indexOf(',');
      const localX = Number(blockKey.slice(0, comma));
      const localY = Number(blockKey.slice(comma + 1));
      this.lighting?.addLightSource(
        chunkX * CHUNK_SIZE + localX,
        chunkY * CHUNK_SIZE + localY,
        roomId,
        'lava',
      );
    }
  }

  saveToScene(scene: SnakeScene): void {
    if (!this.player || !this.dayNight) return;

    const chunkBlocks = this.chunkManager?.serialize() ?? [];
    const blocks: Array<{ roomId: string; x: number; y: number; blockType: string }> =
      chunkBlocks.flatMap((chunk) =>
        chunk.blocks.map((block) => ({
          roomId: chunk.roomId,
          x: block.x,
          y: block.y,
          blockType: block.blockType,
        })),
      );
    // Mined cells travel as explicit tombstones, or the next load would
    // resurrect every block the player swung a pickaxe at.
    const removedBlocks: Array<{ roomId: string; x: number; y: number }> = chunkBlocks.flatMap(
      (chunk) => chunk.removed.map((cell) => ({ roomId: chunk.roomId, x: cell.x, y: cell.y })),
    );
    const dirtyChunks = this.chunkManager?.getDirtyChunks() ?? [];

    // Include legacy room-local blocks that have not yet been mirrored into chunks.
    const room = scene.snakeGame.getCurrentRoom();
    if (room.minecraftBlocks) {
      for (const [key, blockType] of Object.entries(room.minecraftBlocks)) {
        const [x, y] = key.split(',').map(Number);
        if (!blocks.some((block) => block.roomId === room.id && block.x === x && block.y === y)) {
          blocks.push({ roomId: room.id, x, y, blockType });
        }
      }
    }

    // Serialize mobs
    const mobs = this.mobManager
      ? this.mobManager.getAllMobs().map((m) => ({
          id: m.id,
          type: m.type,
          roomId: m.roomId,
          x: m.x,
          y: m.y,
          health: m.health,
        }))
      : [];

    // Serialize furnaces
    const furnaces: Array<{
      x: number;
      y: number;
      roomId: string;
      progress: number;
      inputItem: string | null;
      outputItem: string | null;
      outputCount: number;
      fuelItem: string | null;
      fuelRemaining: number;
      burning: boolean;
    }> = [];
    for (const f of this.furnaces.values()) {
      furnaces.push(f);
    }

    // Serialize chests
    const chests: Array<{
      x: number;
      y: number;
      roomId: string;
      slots: Array<{ itemId: string; count: number }>;
    }> = [];
    for (const c of this.chests.values()) {
      chests.push({ x: c.x, y: c.y, roomId: c.roomId, slots: c.slots });
    }

    // Serialize beds
    const beds: Array<{ x: number; y: number; roomId: string; occupied: boolean }> = [];
    for (const b of this.beds.values()) {
      beds.push(b);
    }

    const saveData = serializeMinecraftState(
      this.player.state,
      { day: this.dayNight.day, timeOfDay: this.dayNight.timeOfDay },
      mobs,
      blocks,
      dirtyChunks,
      furnaces,
      chests,
      beds,
      this.creativeMode,
      this.player?.creativePaletteSlot ?? 0,
      removedBlocks,
    );

    scene.setFlag('minecraft.save', saveData);
  }

  destroy(): void {
    this.renderLayer?.destroy();
    this.mobManager?.destroy();
    this.lighting?.destroy();
    this.chunkManager?.destroy();
    this.skyOverlay?.destroy();
    this.borderOverlay?.destroy();
    this.hudGraphics?.destroy();
    this.controlsText?.destroy();
    this.hudText?.destroy();
    this.paletteText?.destroy();
  }
}
