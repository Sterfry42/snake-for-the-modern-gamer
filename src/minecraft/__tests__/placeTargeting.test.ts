import { describe, it, expect, vi } from 'vitest';
import { MinecraftFeature } from '../MinecraftFeature.js';
import { MinecraftPlayer } from '../player.js';
import type { RoomSnapshot } from '../../world/types.js';
import type SnakeScene from '../../scenes/snakeScene.js';

/**
 * Regression tests for the placement fix.
 *
 * R used to be swallowed by the ability.context binding before Minecraft mode
 * ever saw it, and what did get through placed at the head tile — under the
 * player's own feet. Right-click never reached placement at all: the pointer
 * gate dropped non-primary buttons before the branch, the browser context menu
 * stole the click, and an empty target tile returned early before placement
 * could run. These tests pin placement to the tile the player is aiming at —
 * the hover tile for the mouse, the facing tile for keyboard and controller.
 *
 * The wise old snake places where it looks, never under its own tail.
 */

function createRoom(id: string): RoomSnapshot {
  return {
    id,
    layout: ['.'.repeat(16), '.'.repeat(16)],
    portals: [],
    biomeId: 'verdigris-basin',
    biomeTitle: 'Test',
    backgroundColor: 0xffffff,
    wallColor: 0x000000,
    wallOutlineColor: 0x333333,
    minecraftBlocks: {},
  } as RoomSnapshot;
}

function createPlaceScene(room: RoomSnapshot, head: { x: number; y: number }) {
  return {
    grid: { cell: 24, cols: 16, rows: 16 },
    snakeGame: {
      getCurrentRoom: () => room,
      getSnakeBody: () => [head],
      getDirection: () => ({ x: 1, y: 0 }),
    },
    juice: { blockBreak: vi.fn(), blockPlace: vi.fn() },
    setFlag: vi.fn(),
  };
}

// The placement paths read private feature state that onRegister would normally
// populate with real Phaser objects. Prime just enough of it directly so these
// tests stay fast and DOM-free.
function primeFeature(
  feature: MinecraftFeature,
  player: MinecraftPlayer,
  hoveredX = -1,
  hoveredY = -1,
): void {
  Reflect.set(feature, 'minecraftMode', true);
  Reflect.set(feature, 'player', player);
  Reflect.set(feature, 'hoveredTileX', hoveredX);
  Reflect.set(feature, 'hoveredTileY', hoveredY);
}

describe('R places where the player is aiming', () => {
  it('places on the hovered tile, not under the player', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    const player = new MinecraftPlayer();
    player.addItem('dirt', 5);
    const scene = createPlaceScene(room, { x: 2, y: 2 });
    primeFeature(feature, player, 8, 8);

    feature.handleKeyboardPlace(scene as unknown as SnakeScene);

    expect(room.minecraftBlocks!['8,8']).toBe('dirt');
    expect(player.getItemCount('dirt')).toBe(4);
    // The tile under the head was left alone.
    expect(room.minecraftBlocks!['2,2']).toBeUndefined();
  });

  it('places on the tile in front of the snake when there is no hover', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    const player = new MinecraftPlayer();
    player.addItem('stone', 3);
    const scene = createPlaceScene(room, { x: 2, y: 2 });
    primeFeature(feature, player); // hoveredTileX/Y stay -1

    feature.handleKeyboardPlace(scene as unknown as SnakeScene);

    // Facing +x from (2,2): the tile in front is (3,2).
    expect(room.minecraftBlocks!['3,2']).toBe('stone');
    expect(player.getItemCount('stone')).toBe(2);
    expect(room.minecraftBlocks!['2,2']).toBeUndefined();
  });

  it('reports when nothing is placeable instead of failing silently', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    const player = new MinecraftPlayer();
    const scene = createPlaceScene(room, { x: 2, y: 2 });
    primeFeature(feature, player);

    feature.handleKeyboardPlace(scene as unknown as SnakeScene);

    expect(room.minecraftBlocks!['3,2']).toBeUndefined();
    expect(scene.setFlag).toHaveBeenCalledWith('ui.questInteraction', {
      message: 'No placeable blocks in inventory.',
    });
  });
});

describe('right-click places and interacts', () => {
  it('places on an empty tile under the cursor', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    const player = new MinecraftPlayer();
    player.addItem('stone', 3);
    const scene = createPlaceScene(room, { x: 2, y: 2 });
    primeFeature(feature, player);

    // Tile (8,8) in world pixels: 8 cells plus half a cell. Room '0,0' has no
    // offset, so world and tile coordinates line up.
    const handled = feature.handlePointerDown(
      scene as unknown as SnakeScene,
      8 * 24 + 12,
      8 * 24 + 12,
      2,
    );

    expect(handled).toBe(true);
    expect(room.minecraftBlocks!['8,8']).toBe('stone');
    expect(player.getItemCount('stone')).toBe(2);
  });

  it('left-click still refuses to break an empty tile', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    const player = new MinecraftPlayer();
    const scene = createPlaceScene(room, { x: 2, y: 2 });
    primeFeature(feature, player);

    const handled = feature.handlePointerDown(
      scene as unknown as SnakeScene,
      8 * 24 + 12,
      8 * 24 + 12,
      0,
    );

    expect(handled).toBe(false);
  });
});
