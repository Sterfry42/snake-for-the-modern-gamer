import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import { ManeuverController } from '../../maneuvers/maneuverController.js';
import { AuthoritativeProgression } from '../../session/AuthoritativeProgression.js';
import { SnakeGame } from '../snakeGame.js';

function createGame(): SnakeGame {
  return new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
}

function applyFoodProgression(game: SnakeGame): void {
  const runtime = game as unknown as {
    handleGrowthOnApple(roomsChanged: Set<string>): void;
    processFortitudeBloodBank(roomsChanged: Set<string>): void;
    tickStoredVitality(): void;
  };
  runtime.handleGrowthOnApple(new Set<string>());
}

describe('skill progression gameplay runtime', () => {
  it('saves two spent charges and restores them sequentially', () => {
    const m = new ManeuverController();
    m.startCooldown(4);
    expect(m.canUse(false)).toBe(false);
    expect(m.canUse(true)).toBe(true);
    m.tickCooldown();
    m.startCooldown(5);
    const loaded = new ManeuverController();
    loaded.restore(m.exportState());
    expect(loaded.canUse(true)).toBe(false);
    for (let i = 0; i < 3; i++) loaded.tickCooldown();
    expect(loaded.canUse(true)).toBe(true);
    expect(loaded.cooldownRemaining).toBe(5);
    for (let i = 0; i < 5; i++) loaded.tickCooldown();
    expect(loaded.cooldownRemaining).toBe(0);
  });
  it('cycles Digestive Choice and applies Store and Recover to food', () => {
    const game = createGame();
    game.setFlag('growth.digestiveChoice', { mode: 'growth' });
    game.setFlag('growth.reserveNutrition', { stored: 0 });
    game.setFlag('derived.nutritionCapacity', 3);

    expect(game.cycleDigestiveMode().mode).toBe('reserve');
    applyFoodProgression(game);
    expect(game.getFlag('growth.reserveNutrition')).toMatchObject({ stored: 1 });

    expect(game.cycleDigestiveMode().mode).toBe('recovery');
    game.setFlag('player.maxHealth', 3);
    game.setFlag('player.health', 1);
    applyFoodProgression(game);
    expect(game.getPlayerHealth().current).toBe(2);
  });

  it('charges Stored Vitality from meals and consumes it below full health', () => {
    const game = createGame();
    const runtime = game as unknown as {
      processFortitudeBloodBank(roomsChanged: Set<string>): void;
      tickStoredVitality(): void;
    };
    game.setFlag('fortitude.bloodBank', { stored: 0 });
    game.setFlag('derived.storedVitalityCapacity', 4);
    for (let meal = 0; meal < 4; meal += 1) runtime.processFortitudeBloodBank(new Set<string>());
    expect(game.getFlag('fortitude.bloodBank')).toMatchObject({ stored: 4, charged: true });

    game.setFlag('player.maxHealth', 4);
    game.setFlag('player.health', 2);
    runtime.tickStoredVitality();
    expect(game.getPlayerHealth().current).toBe(4);
    expect(game.getFlag('fortitude.bloodBank')).toMatchObject({ stored: 0, charged: false });
  });

  it('keeps the one-time membership debt through save and pays it down with normal earnings', () => {
    const game = createGame();
    game.addScore(-300);
    expect(game.getScore()).toBe(0);
    game.startFaith('scientology');
    expect(game.getScore()).toBe(-150);
    game.addScore(40);
    game.startFaith('scientology');
    expect(game.getScore()).toBe(-110);
    const restored = createGame();
    expect(restored.loadFromSaveData(game.getSaveData())).toBe(true);
    expect(restored.getScore()).toBe(-110);
    restored.addScore(-100);
    expect(restored.getScore()).toBe(-110);
    restored.addScore(120);
    expect(restored.getScore()).toBe(10);
  });
  it('keeps the carpenter gloves equipped when a rod is also granted', () => {
    const game = createGame();
    game.grantStartingGear('background', 'gloves-mason');
    game.grantStartingGear('class', 'fishing-rod');
    expect(game.getInventory().getEquipped('gloves')).toBe('gloves-mason');
    expect(game.getInventory().getItemCount('fishing-rod')).toBe(1);
    const progression = new AuthoritativeProgression(game);
    progression.refreshEquipment();
    expect(game.getFlag('equipment.masonryEnabled')).toBe(true);
    const room = game.getCurrentRoom();
    room.layout = room.layout.map(() => '.'.repeat(game.config.grid.cols));
    room.apple = undefined;
    room.apples = [];
    room.powerup = undefined;
    const body = game.getSnakeBody();
    const tail = body[body.length - 1]!;
    const tile = game.resolveRoomPosition(tail)!;
    expect(game.actionStep(false).status).toBe('alive');
    expect(room.layout[tile.localY][tile.localX]).toBe('%');
    game.getInventory().equip('fishing-rod');
    progression.refreshEquipment();
    expect(game.getFlag('equipment.masonryEnabled')).toBeFalsy();
  });
  it('requires a deeply bonded animal companion for Fellowship rescue', () => {
    const game = createGame();
    game.setFlag('fellowship.rescue', true);
    game.setFlag('followers.active', [{ id: 'hireling', bond: 99 }]);
    expect(game.tryConsumeFellowshipRescue()).toBe(false);

    game.setFlag('animals.companions', [
      { id: 'fox', type: 'fox', name: 'Scout', bond: 19, timesFed: 2, joinedAtRoom: 1 },
    ]);
    expect(game.tryConsumeFellowshipRescue()).toBe(false);
    game.setFlag('animals.companions', [
      { id: 'fox', type: 'fox', name: 'Scout', bond: 20, timesFed: 3, joinedAtRoom: 1 },
    ]);
    expect(game.tryConsumeFellowshipRescue()).toBe(true);
    expect(game.getFlag('ui.fellowshipRescue')).toMatchObject({ companionName: 'Scout' });
    expect(game.tryConsumeFellowshipRescue()).toBe(false);
  });

  it('manual Impact activation spends Momentum and starts Surge', () => {
    const game = createGame();
    const runtime = game as unknown as {
      momentumState: { stacks: number };
    };
    game.setFlag('momentum.config.swiftScales', {
      enabled: true,
      maxStacks: 5,
      surgeDuration: 6,
      surgeCooldown: 8,
    });
    game.setFlag('momentum.config.overclock', { manualSurge: true, manualCost: 3 });
    runtime.momentumState.stacks = 5;

    expect(game.tryActivateManualSurge()).toMatchObject({ ok: true });
    expect(game.getFlag('momentum.state')).toMatchObject({ stacks: 2, surgeTicks: 6 });
  });
});
