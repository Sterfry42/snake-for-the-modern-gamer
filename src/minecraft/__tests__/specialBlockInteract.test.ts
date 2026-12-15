import { describe, it, expect, vi } from 'vitest';
import { MinecraftFeature } from '../MinecraftFeature.js';
import { MinecraftPlayer } from '../player.js';
import { DayNightCycle } from '../dayNight.js';
import type { RoomSnapshot } from '../../world/types.js';
import type SnakeScene from '../../scenes/snakeScene.js';

/**
 * Regression tests for special-block "use" parity: furnace, chest, bed, and
 * crafting table must be reachable without Q — the Interact binding (and the
 * touch A button) uses the facing block, and E falls through to it when there
 * is nothing edible. The wise old snake uses what it looks at, one tile ahead.
 *
 * Harness mirrors placeTargeting.test.ts: a DOM-free mock scene plus direct
 * feature priming, because onRegister would demand real Phaser objects.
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

function createUseScene(
  room: RoomSnapshot,
  bodies: Array<{ x: number; y: number }>,
  direction: { x: number; y: number } = { x: 1, y: 0 },
) {
  return {
    grid: { cell: 24, cols: 16, rows: 16 },
    snakeGame: {
      getCurrentRoom: () => room,
      getSnakeBody: () => bodies,
      getDirection: () => direction,
    },
    juice: { blockBreak: vi.fn(), blockPlace: vi.fn() },
    tileToWorld: (tile: { x: number; y: number }) => ({
      x: tile.x * 24 + 12,
      y: tile.y * 24 + 12,
    }),
    setFlag: vi.fn(),
  };
}

function primeFeature(feature: MinecraftFeature, player: MinecraftPlayer): void {
  Reflect.set(feature, 'minecraftMode', true);
  Reflect.set(feature, 'player', player);
}

describe('special-block use parity', () => {
  it('uses the facing furnace through the interact path', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    room.minecraftBlocks!['3,2'] = 'furnace';
    const scene = createUseScene(room, [{ x: 2, y: 2 }]);
    primeFeature(feature, new MinecraftPlayer());

    expect(feature.interactFacingSpecialBlock(scene as unknown as SnakeScene)).toBe(true);
    expect(scene.setFlag).toHaveBeenCalledWith(
      'ui.questInteraction',
      expect.objectContaining({ message: expect.any(String) }),
    );
  });

  it('uses the facing chest through the interact path', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    room.minecraftBlocks!['3,2'] = 'chest';
    const scene = createUseScene(room, [{ x: 2, y: 2 }]);
    primeFeature(feature, new MinecraftPlayer());

    expect(feature.interactFacingSpecialBlock(scene as unknown as SnakeScene)).toBe(true);
    expect(scene.setFlag).toHaveBeenCalledWith(
      'ui.questInteraction',
      expect.objectContaining({ message: expect.any(String) }),
    );
  });

  it('uses the facing bed through the interact path', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    room.minecraftBlocks!['3,2'] = 'bed';
    const scene = createUseScene(room, [{ x: 2, y: 2 }]);
    primeFeature(feature, new MinecraftPlayer());
    // Sleep needs a day/night cycle to hand back a phase; without it the bed
    // branch would bail with "Cannot sleep." instead of reaching trySleep.
    Reflect.set(feature, 'dayNight', new DayNightCycle());

    expect(feature.interactFacingSpecialBlock(scene as unknown as SnakeScene)).toBe(true);
    expect(scene.setFlag).toHaveBeenCalledWith(
      'ui.questInteraction',
      expect.objectContaining({ message: expect.any(String) }),
    );
  });

  it('toggles the facing crafting table through the interact path', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    room.minecraftBlocks!['3,2'] = 'crafting_table';
    const scene = createUseScene(room, [{ x: 2, y: 2 }]);
    primeFeature(feature, new MinecraftPlayer());
    // Prime the UI as open so the toggle takes the light close path instead
    // of building real Phaser containers.
    Reflect.set(feature, 'craftingUIOpen', true);

    expect(feature.interactFacingSpecialBlock(scene as unknown as SnakeScene)).toBe(true);
    expect(scene.setFlag).toHaveBeenCalledWith(
      'ui.questInteraction',
      expect.objectContaining({ message: expect.any(String) }),
    );
  });

  it('declines ordinary tiles so the generic interaction chain still runs', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    room.minecraftBlocks!['3,2'] = 'dirt';
    const scene = createUseScene(room, [{ x: 2, y: 2 }]);
    primeFeature(feature, new MinecraftPlayer());

    expect(feature.interactFacingSpecialBlock(scene as unknown as SnakeScene)).toBe(false);
    expect(scene.setFlag).not.toHaveBeenCalled();
  });

  it('declines when there is no snake head to face from', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    const scene = createUseScene(room, []);
    primeFeature(feature, new MinecraftPlayer());

    expect(feature.interactFacingSpecialBlock(scene as unknown as SnakeScene)).toBe(false);
  });

  it('hasEdibleFood tracks hunger and inventory together', () => {
    const feature = new MinecraftFeature();
    const player = new MinecraftPlayer();
    primeFeature(feature, player);

    // A fresh player is full and carries nothing.
    expect(feature.hasEdibleFood()).toBe(false);

    player.state.hunger = 5;
    // Hungry, but nothing to eat.
    expect(feature.hasEdibleFood()).toBe(false);

    player.addItem('bread', 1);
    expect(feature.hasEdibleFood()).toBe(true);

    player.state.hunger = player.state.maxHunger;
    // Food, but no room in the stomach.
    expect(feature.hasEdibleFood()).toBe(false);

    Reflect.set(feature, 'minecraftMode', false);
    expect(feature.hasEdibleFood()).toBe(false);
  });

  it('Q still consumes the facing special block instead of placing', () => {
    const feature = new MinecraftFeature();
    const room = createRoom('0,0');
    room.minecraftBlocks!['3,2'] = 'furnace';
    const player = new MinecraftPlayer();
    player.addItem('stone', 3);
    const scene = createUseScene(room, [{ x: 2, y: 2 }]);
    primeFeature(feature, player);

    expect(feature.handleKeyboardPlace(scene as unknown as SnakeScene)).toBe(true);
    // The furnace is still a furnace: no block was placed over it, and the
    // stack was not consumed by a place that never happened.
    expect(room.minecraftBlocks!['3,2']).toBe('furnace');
    expect(player.getItemCount('stone')).toBe(3);
    expect(scene.setFlag).toHaveBeenCalledWith(
      'ui.questInteraction',
      expect.objectContaining({ message: expect.any(String) }),
    );
  });
});
