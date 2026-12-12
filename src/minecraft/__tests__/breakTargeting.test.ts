import { describe, it, expect, vi } from 'vitest';
import { MinecraftFeature } from '../MinecraftFeature.js';
import { MinecraftPlayer } from '../player.js';
import type { RoomSnapshot } from '../../world/types.js';
import type SnakeScene from '../../scenes/snakeScene.js';

/**
 * Regression tests for facing-tile mining.
 *
 * R mines the tile directly in front of the snake — never the head tile, and
 * never a cursor target: block editing is facing-only now, and the mouse no
 * longer breaks blocks at all. These tests pin R to the facing tile in all
 * four directions and prove left-click leaves blocks alone.
 *
 * The wise old snake mines what it looks at, one tile ahead, always.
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

function createBreakScene(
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

// The keyboard-break path reads private feature state that onRegister would
// normally populate with real Phaser objects. Prime just enough of it directly
// so these tests stay fast and DOM-free.
function primeFeature(feature: MinecraftFeature, player: MinecraftPlayer): void {
  Reflect.set(feature, 'minecraftMode', true);
  Reflect.set(feature, 'player', player);
}

describe('R mines the tile in front of the snake', () => {
  it('breaks the facing tile and leaves the head tile alone', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    room.minecraftBlocks!['3,2'] = 'dirt'; // directly in front (facing +x)
    room.minecraftBlocks!['2,2'] = 'dirt'; // under the head itself

    const player = new MinecraftPlayer();
    const scene = createBreakScene(room, { x: 2, y: 2 });
    primeFeature(feature, player);

    feature.handleKeyboardBreak(scene as unknown as SnakeScene);

    // The tile in front of the snake was mined...
    expect(room.minecraftBlocks!['3,2']).toBeUndefined();
    // ...and the head's own tile was left untouched.
    expect(room.minecraftBlocks!['2,2']).toBe('dirt');
  });

  it('follows the snake through all four facings', () => {
    const cases = [
      { direction: { x: 1, y: 0 }, target: '3,2' },
      { direction: { x: -1, y: 0 }, target: '1,2' },
      { direction: { x: 0, y: 1 }, target: '2,3' },
      { direction: { x: 0, y: -1 }, target: '2,1' },
    ] as const;

    for (const { direction, target } of cases) {
      const feature = new MinecraftFeature();
      const room = createRoom('0,0');
      room.minecraftBlocks![target] = 'dirt';

      const player = new MinecraftPlayer();
      const scene = createBreakScene(room, { x: 2, y: 2 }, direction);
      primeFeature(feature, player);

      feature.handleKeyboardBreak(scene as unknown as SnakeScene);

      expect(room.minecraftBlocks![target]).toBeUndefined();
    }
  });

  it('does nothing when the facing tile is empty', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    room.minecraftBlocks!['2,2'] = 'dirt'; // under the head, not in front

    const player = new MinecraftPlayer();
    const scene = createBreakScene(room, { x: 2, y: 2 });
    primeFeature(feature, player);

    const handled = feature.handleKeyboardBreak(scene as unknown as SnakeScene);

    expect(handled).toBe(false);
    expect(room.minecraftBlocks!['2,2']).toBe('dirt');
  });
});

describe('the mouse no longer breaks blocks', () => {
  it('left-click on a block claims nothing and breaks nothing', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    room.minecraftBlocks!['8,8'] = 'stone';

    const player = new MinecraftPlayer();
    const scene = createBreakScene(room, { x: 2, y: 2 });
    primeFeature(feature, player);

    const handled = feature.handlePointerDown(
      scene as unknown as SnakeScene,
      8 * 24 + 12,
      8 * 24 + 12,
      0,
    );

    expect(handled).toBe(false);
    expect(room.minecraftBlocks!['8,8']).toBe('stone');
  });

  it('right-click claims nothing', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    room.minecraftBlocks!['8,8'] = 'stone';

    const player = new MinecraftPlayer();
    const scene = createBreakScene(room, { x: 2, y: 2 });
    primeFeature(feature, player);

    const handled = feature.handlePointerDown(
      scene as unknown as SnakeScene,
      8 * 24 + 12,
      8 * 24 + 12,
      2,
    );

    expect(handled).toBe(false);
  });
});
