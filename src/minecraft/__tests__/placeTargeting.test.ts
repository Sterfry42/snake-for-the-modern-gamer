import { describe, it, expect, vi } from 'vitest';
import { MinecraftFeature } from '../MinecraftFeature.js';
import { MinecraftPlayer } from '../player.js';
import type { RoomSnapshot } from '../../world/types.js';
import type SnakeScene from '../../scenes/snakeScene.js';

/**
 * Regression tests for facing-tile placement.
 *
 * Q places on the tile directly in front of the snake — never under the
 * player's own feet, and never at a cursor target: block editing is
 * facing-only now and the mouse no longer places blocks at all. R used to be
 * swallowed by the ability.context binding before Minecraft mode ever saw it,
 * which is why the scene claims claimed keys with a hard return. These tests
 * pin placement to the facing tile in all four directions.
 *
 * The wise old snake places where it looks, one tile ahead, never under its
 * own tail.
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

function createPlaceScene(
  room: RoomSnapshot,
  head: { x: number; y: number },
  direction: { x: number; y: number } = { x: 1, y: 0 },
) {
  return {
    grid: { cell: 24, cols: 16, rows: 16 },
    snakeGame: {
      getCurrentRoom: () => room,
      getSnakeBody: () => [head],
      getDirection: () => direction,
    },
    juice: { blockBreak: vi.fn(), blockPlace: vi.fn() },
    // Mirrors SnakeScene.tileToWorld for the origin room (cell 24, no offset).
    tileToWorld: (tile: { x: number; y: number }) => ({
      x: tile.x * 24 + 12,
      y: tile.y * 24 + 12,
    }),
    setFlag: vi.fn(),
  };
}

// The placement paths read private feature state that onRegister would normally
// populate with real Phaser objects. Prime just enough of it directly so these
// tests stay fast and DOM-free.
function primeFeature(feature: MinecraftFeature, player: MinecraftPlayer): void {
  Reflect.set(feature, 'minecraftMode', true);
  Reflect.set(feature, 'player', player);
}

describe('Q places on the tile in front of the snake', () => {
  it('places on the facing tile, not under the player', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    const player = new MinecraftPlayer();
    player.addItem('stone', 3);
    const scene = createPlaceScene(room, { x: 2, y: 2 });
    primeFeature(feature, player);

    feature.handleKeyboardPlace(scene as unknown as SnakeScene);

    // Facing +x from (2,2): the tile in front is (3,2).
    expect(room.minecraftBlocks!['3,2']).toBe('stone');
    expect(player.getItemCount('stone')).toBe(2);
    expect(room.minecraftBlocks!['2,2']).toBeUndefined();
  });

  it('places in any facing direction', () => {
    const cases = [
      { direction: { x: 1, y: 0 }, target: '3,2' },
      { direction: { x: -1, y: 0 }, target: '1,2' },
      { direction: { x: 0, y: 1 }, target: '2,3' },
      { direction: { x: 0, y: -1 }, target: '2,1' },
    ] as const;

    for (const { direction, target } of cases) {
      const feature = new MinecraftFeature();
      const room = createRoom('0,0');
      const player = new MinecraftPlayer();
      player.addItem('dirt', 5);
      const scene = createPlaceScene(room, { x: 2, y: 2 }, direction);
      primeFeature(feature, player);

      feature.handleKeyboardPlace(scene as unknown as SnakeScene);

      expect(room.minecraftBlocks![target]).toBe('dirt');
    }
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

describe('the mouse no longer places blocks', () => {
  it('right-click on an empty tile claims nothing and places nothing', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    const player = new MinecraftPlayer();
    player.addItem('stone', 3);
    const scene = createPlaceScene(room, { x: 2, y: 2 });
    primeFeature(feature, player);

    const handled = feature.handlePointerDown(
      scene as unknown as SnakeScene,
      8 * 24 + 12,
      8 * 24 + 12,
      2,
    );

    expect(handled).toBe(false);
    expect(room.minecraftBlocks!['8,8']).toBeUndefined();
    expect(player.getItemCount('stone')).toBe(3);
  });

  it('left-click on an empty tile still refuses', () => {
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
