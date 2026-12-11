import { describe, it, expect, vi } from 'vitest';
import { MinecraftFeature } from '../MinecraftFeature.js';
import { MinecraftPlayer } from '../player.js';
import type { RoomSnapshot } from '../../world/types.js';
import type SnakeScene from '../../scenes/snakeScene.js';

/**
 * Regression tests for the mining-target fix.
 *
 * Q used to mine the snake's head tile while the hover highlight followed the
 * mouse cursor — two different targets, so the player aimed at a block and the
 * wrong one (or nothing) broke. These tests pin Q to the cursor tile, with a
 * head-tile fallback when there is no valid hover.
 *
 * The wise old snake mines where it looks, never where its head happens to be.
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

function createBreakScene(room: RoomSnapshot, head: { x: number; y: number }) {
  return {
    grid: { cell: 24 },
    snakeGame: {
      getCurrentRoom: () => room,
      getSnakeBody: () => [head],
    },
    juice: { blockBreak: vi.fn(), blockPlace: vi.fn() },
    setFlag: vi.fn(),
  };
}

// The keyboard-break path reads private feature state that onRegister would
// normally populate with real Phaser objects. Prime just enough of it directly
// so these tests stay fast and DOM-free.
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

describe('keyboard break targets the cursor', () => {
  it('breaks the block under the mouse, not the head tile', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('cursor-break');
    room.minecraftBlocks!['8,8'] = 'grass'; // under the cursor
    room.minecraftBlocks!['2,2'] = 'dirt'; // under the head

    const player = new MinecraftPlayer();
    const scene = createBreakScene(room, { x: 2, y: 2 });
    primeFeature(feature, player, 8, 8);

    feature.handleKeyboardBreak(scene as unknown as SnakeScene);

    // The cursor's block was mined...
    expect(room.minecraftBlocks!['8,8']).toBeUndefined();
    // ...and the head's block was left untouched.
    expect(room.minecraftBlocks!['2,2']).toBe('dirt');
  });

  it('falls back to the head tile when there is no valid hover', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('head-fallback');
    room.minecraftBlocks!['2,2'] = 'dirt';

    const player = new MinecraftPlayer();
    const scene = createBreakScene(room, { x: 2, y: 2 });
    primeFeature(feature, player); // hoveredTileX/Y stay -1

    feature.handleKeyboardBreak(scene as unknown as SnakeScene);

    expect(room.minecraftBlocks!['2,2']).toBeUndefined();
  });
});
