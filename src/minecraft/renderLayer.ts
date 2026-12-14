import type SnakeScene from '../scenes/snakeScene.js';
import type { MinecraftPlayer } from './player.js';
import { ChunkManager } from './chunk.js';
import { CHUNK_SIZE } from './config.js';
import {
  isMinecraftBlockType,
  blockIdToColor,
  isSolidBlock,
  getBlockType,
} from './blockRegistry.js';
import { getBlockBreakability } from './blockInteraction.js';
import { parseRoomCoordinates } from './roomCoordinates.js';
import { getMobColorHex } from './mobManager.js';
import type { MobState } from './types.js';

/** Context the feature hands the renderer so the target highlight can tell the
 *  player, up front, whether the block in front of the snake can actually be
 *  broken with the tool in hand, and so mobs can be painted over the terrain. */
export interface RenderContext {
  player: MinecraftPlayer | null;
  creativeMode: boolean;
  mobs?: MobState[];
}

// Hover outline colors keyed to breakability, so "can I mine this?" is answered
// by looking, not by wasting a swing. Green = now, amber = need a better tool,
// red = never (water, lava, crops...). The wise old snake knows the difference.
const BREAKABLE_COLOR = 0x33ff66;
const TOO_HARD_COLOR = 0xffb020;
const UNBREAKABLE_COLOR = 0xff4444;
const NEUTRAL_HOVER_COLOR = 0xffffff;

// Depth band for the Minecraft world layer. The room floor is drawn as an
// opaque RenderTexture at depth 9.99 (SnakeRenderer places it at
// scene.graphics.depth - 0.01, and the scene graphics sit at depth 10), so a
// block grid rendered any lower is completely buried. Walls start at 14.99 and
// every gameplay sprite is above that (animals 18, apple 20, snake 22,
// enemies 23). The blocks therefore live in the (9.99, 14.99) window: visible
// over the floor, out of the way of the snake and interactables. The wise old
// snake can see every block from up here.
const MINECRAFT_BLOCK_DEPTH = 12;
const MINECRAFT_HOVER_DEPTH = 13;
// Mobs stand on the ground: above the block grid and the hover outline, below
// the walls (14.99) and every gameplay sprite (18+). Painting them on the
// scene graphics (depth 10) buried them under the semi-transparent block fill.
const MINECRAFT_MOB_DEPTH = 13.5;

export class MinecraftRenderLayer {
  private graphics: Phaser.GameObjects.Graphics;
  private mobGraphics: Phaser.GameObjects.Graphics;
  private chunkManager: ChunkManager;
  private highlightGraphics: Phaser.GameObjects.Graphics | null = null;
  private hoveredBlock?: { x: number; y: number };
  private terrainKey?: string;
  constructor(scene: SnakeScene, chunkManager: ChunkManager) {
    this.chunkManager = chunkManager;
    this.graphics = scene.add.graphics().setDepth(MINECRAFT_BLOCK_DEPTH);
    this.graphics.setBlendMode(Phaser.BlendModes.NORMAL);
    this.highlightGraphics = scene.add
      .graphics()
      .setDepth(MINECRAFT_HOVER_DEPTH)
      .setBlendMode(Phaser.BlendModes.ADD);
    this.mobGraphics = scene.add.graphics().setDepth(MINECRAFT_MOB_DEPTH);
    this.mobGraphics.setBlendMode(Phaser.BlendModes.NORMAL);
  }

  setHoveredBlock(x: number, y: number): void {
    if (x === this.hoveredBlock?.x && y === this.hoveredBlock.y) return;
    this.hoveredBlock = { x, y };
  }

  clearHoveredBlock(): void {
    this.hoveredBlock = undefined;
  }

  /** Wipe every block and highlight pixel. Called when Minecraft mode switches
   *  off so the world leaves no residue on the snake room — a clean break. */
  clear(): void {
    this.terrainKey = undefined;
    this.clearHoveredBlock();
    this.graphics.clear();
    this.highlightGraphics?.clear();
    this.mobGraphics.clear();
  }

  render(scene: SnakeScene, context?: RenderContext): void {
    const snakeBody = scene.snakeGame.getSnakeBody();
    if (snakeBody.length === 0) {
      this.clear();
      return;
    }
    this.highlightGraphics?.clear();
    this.mobGraphics.clear();
    const room = scene.snakeGame.getCurrentRoom();
    const [roomX, roomY] = parseRoomCoordinates(room.id);
    const originX = roomX * scene.grid.cols;
    const originY = roomY * scene.grid.rows;
    const cellSize = scene.grid.cell;
    const screenRight = scene.grid.cols * cellSize;
    const screenBottom = scene.grid.rows * cellSize;

    // The terrain is static between block edits, room changes and resizes.
    // Keep the existing Graphics command buffer; hover and mobs are dynamic.
    const terrainKey = `${room.id}:${scene.grid.cols}:${scene.grid.rows}:${cellSize}:${this.chunkManager.getContentRevision()}`;
    if (this.terrainKey !== terrainKey) {
      this.graphics.clear();
      const chunks = this.chunkManager.getBlocksInBounds(
        room.id,
        originX,
        originY,
        originX + scene.grid.cols,
        originY + scene.grid.rows,
      );
      for (const block of chunks) {
        if (!isMinecraftBlockType(block.type)) continue;

        const colorStr = blockIdToColor(block.type);
        const color = hexToNumber(colorStr);
        // Blocks carry offset-inclusive world tiles; the room fills the screen at
        // local positions, so subtract the room origin before drawing.
        const x = (block.x - originX) * cellSize;
        const y = (block.y - originY) * cellSize;
        // Defensive clip: only the room-local viewport should be painted.
        if (x + cellSize <= 0 || y + cellSize <= 0 || x >= screenRight || y >= screenBottom) {
          continue;
        }

        const blockDef = getBlockType(block.type);
        const isLight = blockDef?.kind === 'light';

        if (isLight) {
          this.graphics.fillStyle(0x000000, 0.5);
          this.graphics.fillRect(x, y, cellSize, cellSize);
        }

        this.graphics.fillStyle(color, 0.6);
        this.graphics.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);

        const darkColor = hexToNumber(darkenColorStr(colorStr, 0.3));
        this.graphics.lineStyle(1, darkColor, 0.5);
        this.graphics.strokeRect(x + 0.5, y + 0.5, cellSize - 1, cellSize - 1);

        const lightColorStr = lightenColorStr(colorStr, 0.15);
        this.graphics.fillStyle(hexToNumber(lightColorStr), 0.15);
        this.graphics.fillRect(x + 1, y + 1, cellSize - 2, 2);

        if (isSolidBlock(block.type)) {
          this.graphics.fillStyle(hexToNumber(darkenColorStr(colorStr, 0.15)), 0.2);
          this.graphics.fillRect(x + 1, y + cellSize - 3, cellSize - 2, 2);
        }
      }
      this.terrainKey = terrainKey;
    }

    const hover = this.hoveredBlock;
    if (
      hover &&
      hover.x >= originX &&
      hover.x < originX + scene.grid.cols &&
      hover.y >= originY &&
      hover.y < originY + scene.grid.rows
    ) {
      const chunkX = Math.floor(hover.x / CHUNK_SIZE);
      const chunkY = Math.floor(hover.y / CHUNK_SIZE);
      const type = this.chunkManager.getBlock(
        room.id,
        chunkX,
        chunkY,
        hover.x - chunkX * CHUNK_SIZE,
        hover.y - chunkY * CHUNK_SIZE,
      );
      if (type && isMinecraftBlockType(type)) {
        const x = (hover.x - originX) * cellSize;
        const y = (hover.y - originY) * cellSize;
        const hoverColor = context
          ? {
              breakable: BREAKABLE_COLOR,
              'too-hard': TOO_HARD_COLOR,
              unbreakable: UNBREAKABLE_COLOR,
            }[getBlockBreakability(type, context.player, context.creativeMode)]
          : NEUTRAL_HOVER_COLOR;
        this.highlightGraphics?.fillStyle(hoverColor, 0.18);
        this.highlightGraphics?.fillRect(x + 1, y + 1, cellSize - 2, cellSize - 2);
        this.highlightGraphics?.lineStyle(2, hoverColor, 0.9);
        this.highlightGraphics?.strokeRect(x + 0.5, y + 0.5, cellSize - 1, cellSize - 1);
      }
    }

    // Mobs render over the terrain, in the room's local screen space like the
    // blocks. The feature hands the room's mob list through the render context.
    for (const mob of context?.mobs ?? []) {
      const x = (mob.x - originX) * cellSize;
      const y = (mob.y - originY) * cellSize;
      if (x + cellSize <= 0 || y + cellSize <= 0 || x >= screenRight || y >= screenBottom) {
        continue;
      }

      this.mobGraphics.fillStyle(getMobColorHex(mob.type), 0.9);
      this.mobGraphics.fillRect(x + 2, y + 2, cellSize - 4, cellSize - 4);

      // Health bar — full width when healthy, shrinks as the mob takes hits.
      const healthPercent = mob.maxHealth > 0 ? mob.health / mob.maxHealth : 0;
      this.mobGraphics.fillStyle(healthPercent > 0.5 ? 0x5dd6a2 : 0xff6b6b, 0.9);
      this.mobGraphics.fillRect(x + 1, y - 3, (cellSize - 2) * healthPercent, 2);
    }
  }

  destroy(): void {
    this.graphics.destroy();
    this.highlightGraphics?.destroy();
    this.mobGraphics.destroy();
  }
}

function hexToNumber(hex: string): number {
  const clean = hex.replace('#', '');
  return parseInt(clean, 16);
}

function darkenColorStr(hex: string, factor: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const newR = Math.floor(r * (1 - factor));
  const newG = Math.floor(g * (1 - factor));
  const newB = Math.floor(b * (1 - factor));
  return `#${newR.toString(16).padStart(2, '0')}${newG.toString(16).padStart(2, '0')}${newB.toString(16).padStart(2, '0')}`;
}

function lightenColorStr(hex: string, factor: number): string {
  const r = parseInt(hex.slice(1, 3), 16);
  const g = parseInt(hex.slice(3, 5), 16);
  const b = parseInt(hex.slice(5, 7), 16);
  const newR = Math.min(255, Math.floor(r + (255 - r) * factor));
  const newG = Math.min(255, Math.floor(g + (255 - g) * factor));
  const newB = Math.min(255, Math.floor(b + (255 - b) * factor));
  return `#${Math.round(newR).toString(16).padStart(2, '0')}${Math.round(newG).toString(16).padStart(2, '0')}${Math.round(newB).toString(16).padStart(2, '0')}`;
}
