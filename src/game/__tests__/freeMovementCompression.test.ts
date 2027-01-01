import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import { AuthoritativeGameSession } from '../../session/AuthoritativeGameSession.js';
import { FREE_MOVEMENT_COMPRESSION_INTERVAL_MS, SnakeGame } from '../snakeGame.js';

const GRID = defaultGameConfig.grid;
const HEAD = { x: 5, y: 5 };

/** Head surrounded by walls, with the west neighbour held by a middle segment. */
function sealHead(room: { layout: string[] }): void {
  room.layout = Array.from({ length: GRID.rows }, () => '#'.repeat(GRID.cols));
  const set = (x: number, y: number, tile: string) => {
    room.layout[y] = room.layout[y]!.slice(0, x) + tile + room.layout[y]!.slice(x + 1);
  };
  set(HEAD.x, HEAD.y, 'W');
  set(HEAD.x - 1, HEAD.y, '.');
}

function wedgedGame(roomId: string): SnakeGame {
  const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
  sealHead(game.getRoom(roomId));
  game.placeSnakeBodyAtLocal(roomId, HEAD, { x: 1, y: 0 });
  expect(game.getSnakeLength()).toBe(3);
  return game;
}

describe('free-movement compression', () => {
  it('compresses the tail over time when the head has no escape', () => {
    const game = wedgedGame('0,-1,0');
    expect(game.isFreeMovementStuck()).toBe(true);
    expect(game.tickFreeMovementCompression(FREE_MOVEMENT_COMPRESSION_INTERVAL_MS - 1)).toBe(false);
    expect(game.getSnakeLength()).toBe(3);
    expect(game.tickFreeMovementCompression(1)).toBe(true);
    expect(game.getSnakeLength()).toBe(2);
    // Shedding the tail opened the west cell; no further compression.
    expect(game.isFreeMovementStuck()).toBe(false);
    expect(game.tickFreeMovementCompression(FREE_MOVEMENT_COMPRESSION_INTERVAL_MS)).toBe(false);
    expect(game.getSnakeLength()).toBe(2);
  });

  it('does not compress when a neighbour is free', () => {
    const game = wedgedGame('0,-1,0');
    const room = game.getRoom('0,-1,0');
    room.layout[HEAD.y] =
      room.layout[HEAD.y]!.slice(0, HEAD.x + 1) + '.' + room.layout[HEAD.y]!.slice(HEAD.x + 2);
    expect(game.isFreeMovementStuck()).toBe(false);
    expect(game.tickFreeMovementCompression(FREE_MOVEMENT_COMPRESSION_INTERVAL_MS)).toBe(false);
    expect(game.getSnakeLength()).toBe(3);
  });

  it('does not compress outside a free-movement area', () => {
    const game = wedgedGame('0,0,0');
    expect(game.isFreeMovementStuck()).toBe(false);
    expect(game.tickFreeMovementCompression(FREE_MOVEMENT_COMPRESSION_INTERVAL_MS)).toBe(false);
    expect(game.getSnakeLength()).toBe(3);
  });

  it('compresses via the environment clock', async () => {
    const game = wedgedGame('0,-1,0');
    const session = new AuthoritativeGameSession({ game, manageBasicFeatures: true });
    // advanceEnvironment clamps to 250 ms, so the second accrues over 4 ticks.
    for (let i = 0; i < 3; i++) await session.advance(FREE_MOVEMENT_COMPRESSION_INTERVAL_MS);
    expect(game.getSnakeLength()).toBe(3);
    await session.advance(FREE_MOVEMENT_COMPRESSION_INTERVAL_MS);
    expect(game.getSnakeLength()).toBe(2);
  });
});
