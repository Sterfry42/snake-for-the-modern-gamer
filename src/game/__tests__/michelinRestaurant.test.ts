import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import { SnakeGame } from '../snakeGame.js';

function newGame(): SnakeGame {
  return new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
}

describe('Michelin three-star dining', () => {
  it('takes all of the snake\u2019s money and grants the tasting-menu rewards', () => {
    const game = newGame();
    const initialLength = game.getSnakeLength();
    game.setScore(250);

    const result = game.dineAtMichelinRestaurant();

    expect(result).toEqual({
      ok: true,
      spentScore: 250,
      reward: { lengthGained: 15, invulnerabilityTicks: 3000, hunger: 999 },
      message:
        'The tasting menu is exquisite. You pay 250 score — every last bit of it — ' +
        'for +15 length and 5 minutes of invulnerability.',
    });
    expect(game.getScore()).toBe(0);
    expect(game.getSnakeLength()).toBe(initialLength + 15);
    expect(game.getFlag('fortitude.invulnerabilityTicks')).toBe(3000);
    expect(game.getFlag('timeSinceEat')).toBe(0);
  });

  it('refuses a second seating in the same room instead of charging again', () => {
    const game = newGame();
    game.setScore(100);
    expect(game.dineAtMichelinRestaurant().ok).toBe(true);
    expect(game.getFlag('michelin.dinedRooms')).toContain(game.getCurrentRoom().id);

    game.setScore(50);
    const second = game.dineAtMichelinRestaurant();

    expect(second.ok).toBe(false);
    if (!second.ok) {
      expect(second.reason).toBe('same-room');
      expect(second.spentScore).toBe(0);
    }
    expect(game.getScore()).toBe(50);
  });

  it('applies a 100-room cooldown after a seating', () => {
    const game = newGame();
    game.setScore(100);
    expect(game.dineAtMichelinRestaurant().ok).toBe(true);
    game.setScore(50);
    game.moveToRoom('1,0,0', { x: 2, y: 2 });

    // 99 rooms visited: still cooling down.
    game.setFlag('roomsVisited', 100);
    expect(game.dineAtMichelinRestaurant()).toMatchObject({
      ok: false,
      reason: 'cooldown',
      cooldownRemaining: 1,
    });
    expect(game.getScore()).toBe(50);

    // 100 rooms visited: allowed again.
    game.setFlag('roomsVisited', 101);
    expect(game.dineAtMichelinRestaurant().ok).toBe(true);
    expect(game.getScore()).toBe(0);
  });

  it('refuses to dine for free when the wallet is empty', () => {
    const game = newGame();
    const initialLength = game.getSnakeLength();

    const result = game.dineAtMichelinRestaurant();

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.reason).toBe('no-money');
      expect(result.spentScore).toBe(0);
    }
    expect(game.getScore()).toBe(0);
    expect(game.getSnakeLength()).toBe(initialLength);
    expect(game.getFlag('fortitude.invulnerabilityTicks')).toBeUndefined();
  });
});
