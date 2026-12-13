import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import { SnakeGame } from '../snakeGame.js';

// Bounty #47: the geometry-branch wall skills are retired. These tests prove
// the old flags can no longer resurrect dead behavior — and that the live
// equipment paths (jade katana wall smite) still work. The wise old snake
// considers these the most delicious regressions ever.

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

function makeOpenRoomGame() {
  const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
  const harness = game as unknown as SnakeHarness;
  const room = game.getCurrentRoom();
  room.apple = undefined;
  room.apples = [];
  room.powerup = undefined;
  room.layout = room.layout.map(() => '.'.repeat(game.config.grid.cols));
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
  return { game, room };
}

function makeWallRunGame() {
  const { game, room } = makeOpenRoomGame();
  room.layout[GRID_ROW] = `${'.'.repeat(WALL_X)}#${'.'.repeat(game.config.grid.cols - WALL_X - 1)}`;
  return { game, room };
}

describe('bounty #47: retired geometry wall skills', () => {
  it('keeps walls lethal when retired geometry flags are present', () => {
    const { game, room } = makeWallRunGame();
    game.setFlag('geometry.canEatWalls', true);
    game.setFlag('geometry.terraShield', { charges: 3 });
    game.setFlag('traversal.ghostShield', { charges: 2 });

    // The collision-prediction grace holds the snake for a beat before a
    // predicted-lethal step lands; keep pressing into the wall until it
    // resolves. Retired shields must not interrupt the reckoning.
    let result = game.actionStep(false);
    for (let step = 0; step < 5 && result.status === 'alive'; step++) {
      result = game.actionStep(false);
    }

    expect(result.status).toBe('dead');
    expect(room.layout[GRID_ROW][WALL_X]).toBe('#');
    expect(game.getFlag('geometry.terraShield')).toEqual({ charges: 3 });
    expect(game.getFlag('traversal.ghostShield')).toEqual({ charges: 2 });
    expect(game.getFlag('geometry.wallEaten')).toBeUndefined();
  });

  it('ignores the retired fault-line gate and keeps the head row intact', () => {
    const { game, room } = makeOpenRoomGame();
    room.layout[GRID_ROW] = `${'.'.repeat(8)}###${'.'.repeat(game.config.grid.cols - 11)}`;
    game.setFlag('geometry.faultLineEnabled', true);

    const result = game.actionStep(false);

    expect(result.status).toBe('alive');
    expect(room.layout[GRID_ROW][8]).toBe('#');
    expect(room.layout[GRID_ROW][9]).toBe('#');
    expect(room.layout[GRID_ROW][10]).toBe('#');
    expect(game.getFlag('ui.faultLine')).toBeUndefined();
  });

  it('ignores the retired collapse-control gates on apple pickups', () => {
    const { game, room } = makeOpenRoomGame();
    room.apple = { x: WALL_X, y: GRID_ROW };
    game.setFlag('geometry.collapseControlEnabled', true);
    game.setFlag('equipment.collapseControlEnabled', true);

    const result = game.actionStep(false);

    expect(result.status).toBe('alive');
    expect(room.layout[GRID_ROW][WALL_X]).toBe('.');
    expect(room.layout[GRID_ROW][WALL_X + 1]).toBe('.');
    expect(room.layout[GRID_ROW][WALL_X - 1]).toBe('.');
    expect(room.layout[GRID_ROW - 1][WALL_X]).toBe('.');
    expect(room.layout[GRID_ROW + 1][WALL_X]).toBe('.');
  });

  it('keeps the jade katana wall smite working', () => {
    const { game, room } = makeWallRunGame();
    game.setFlag('equipment.wallSmiteEnabled', true);

    const result = game.actionStep(false);

    expect(result.status).toBe('alive');
    expect(room.layout[GRID_ROW][WALL_X]).toBe('.');
    expect(game.getFlag('equipment.wallSmiteEnabled')).toBeUndefined();
    expect(game.getFlag('achievement.jadeKatanaWallSmite')).toEqual({ roomId: room.id });
  });

  it('strips retired geometry flags when loading legacy save data', () => {
    const source = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    source.setFlag('equipment.masonryEnabled', true);
    source.setFlag('equipment.wallSenseRadiusBonus', 2);
    const save = source.getSaveData();
    save.flags = {
      ...save.flags,
      'geometry.faultLineEnabled': true,
      'geometry.collapseControlEnabled': true,
      'geometry.canEatWalls': true,
      'geometry.terraShield': { charges: 3 },
      'geometry.wallEaten': { x: 1, y: 1, roomId: source.getCurrentRoom().id },
      'traversal.ghostShield': { charges: 2 },
    };

    const loaded = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    expect(loaded.loadFromSaveData(save)).toBe(true);
    expect(loaded.getFlag('geometry.faultLineEnabled')).toBeUndefined();
    expect(loaded.getFlag('geometry.collapseControlEnabled')).toBeUndefined();
    expect(loaded.getFlag('geometry.canEatWalls')).toBeUndefined();
    expect(loaded.getFlag('geometry.terraShield')).toBeUndefined();
    expect(loaded.getFlag('geometry.wallEaten')).toBeUndefined();
    expect(loaded.getFlag('traversal.ghostShield')).toBeUndefined();
    expect(loaded.getFlag('equipment.masonryEnabled')).toBe(true);
    expect(loaded.getFlag('equipment.wallSenseRadiusBonus')).toBe(2);
  });
});
