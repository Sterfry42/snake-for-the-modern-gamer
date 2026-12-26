import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import { SnakeGame } from '../snakeGame.js';

// The head progress bar reads SnakeGame.getWallCollisionHold(); these tests
// pin the hold data it drains from, not the pixels.

interface SnakeHarness {
  snake: {
    restoreFromSave(
      body: Array<{ x: number; y: number }>,
      direction: { x: number; y: number },
      roomId: string,
      length: number,
    ): void;
  };
}

const GRID_ROW = 5;
const WALL_X = 6;

function makeWallRunGame() {
  const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
  const harness = game as unknown as SnakeHarness;
  const room = game.getCurrentRoom();
  room.apple = undefined;
  room.apples = [];
  room.powerup = undefined;
  room.layout = room.layout.map((_row, y) =>
    y === GRID_ROW
      ? `${'.'.repeat(WALL_X)}#${'.'.repeat(game.config.grid.cols - WALL_X - 1)}`
      : '.'.repeat(game.config.grid.cols),
  );
  harness.snake.restoreFromSave(
    [
      { x: WALL_X - 1, y: GRID_ROW },
      { x: WALL_X - 1, y: GRID_ROW + 1 },
      { x: WALL_X - 1, y: GRID_ROW + 2 },
    ],
    { x: 1, y: 0 },
    room.id,
    3,
  );
  return game;
}

describe('wall collision hold view', () => {
  it('drains the fraction across held steps and clears on death', () => {
    const game = makeWallRunGame();

    expect(game.getWallCollisionHold()).toBeNull();

    expect(game.actionStep(false).status).toBe('alive');
    expect(game.getWallCollisionHold()).toEqual({
      ticksElapsed: 1,
      graceTicks: 2,
      fractionRemaining: 1,
    });

    expect(game.actionStep(false).status).toBe('alive');
    expect(game.getWallCollisionHold()).toEqual({
      ticksElapsed: 2,
      graceTicks: 2,
      fractionRemaining: 0.5,
    });

    expect(game.actionStep(false).status).toBe('dead');
    expect(game.getWallCollisionHold()).toBeNull();
  });

  it('clears when the snake turns away from the wall', () => {
    const game = makeWallRunGame();

    expect(game.actionStep(false).status).toBe('alive');
    expect(game.getWallCollisionHold()).not.toBeNull();

    // South is the snake's own neck in this fixture; turn north to escape.
    game.forceDirection(0, -1);

    expect(game.actionStep(false).status).toBe('alive');
    expect(game.getSnakeBody()[0]).toEqual({ x: WALL_X - 1, y: GRID_ROW - 1 });
    expect(game.getWallCollisionHold()).toBeNull();
  });

  it('stays hidden when wall smite makes the wall survivable', () => {
    const game = makeWallRunGame();
    game.setFlag('equipment.wallSmiteEnabled', true);

    expect(game.actionStep(false).status).toBe('alive');
    expect(game.getWallCollisionHold()).toBeNull();
  });
});
