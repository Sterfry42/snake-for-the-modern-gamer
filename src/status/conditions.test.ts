import { townWell } from './townWell.js';
import { describe, it, expect } from 'vitest';
import { createHeadlessScenario } from '../test/headless/headlessScenario.js';
import { CANTEEN, BOTTLE, hydration, dayMs, cooldown, heatScalar, tier } from './conditions.js';
import { activeConditions } from './statusView.js';
import { normalizeManeuverState } from '../maneuvers/maneuverController.js';
const start = () => createHeadlessScenario({ seed: 'canteen-34' });
describe('player conditions', () => {
  it('uses four hydration bands and a bounded cooldown', () => {
    const { game } = start();
    expect([0, 9, 10, 29, 30, 79, 80, 100].map(tier)).toEqual([
      'parched',
      'parched',
      'thirsty',
      'thirsty',
      'normal',
      'normal',
      'hydrated',
      'hydrated',
    ]);
    expect([0, 50, 90].map(heatScalar)).toEqual([1.15, 1, 0.85]);
    expect(
      [0, 50, 90].map((n) => {
        game.setFlag('status.hydration', n);
        return cooldown(game);
      }),
    ).toEqual([26, 24, 22]);
    expect(normalizeManeuverState({ cooldownRemaining: 26 }).cooldownRemaining).toBe(26);
  });
  it('drains with world time and persists bottles and automatic sips', () => {
    const { game } = start();
    game.updateAtmosphere(dayMs);
    expect(hydration(game)).toBeCloseTo(50);
    game.addItem(CANTEEN, 1);
    game.updateAtmosphere(100);
    expect(hydration(game)).toBeCloseTo(80, 0);
    expect(game.getFlag('status.sips')).toBe(1);
    expect(game.useInventoryItem(CANTEEN).consume).toBe(false);
    expect(game.getSaveData().inventory[CANTEEN]).toBe(1);
    game.addItem(BOTTLE, 1);
    expect(game.useInventoryItem(BOTTLE).ok).toBe(false);
    game.setFlag('status.hydration', 6);
    expect(game.useInventoryItem(BOTTLE).ok).toBe(true);
    expect(hydration(game)).toBe(66);
    const restored = start().game;
    expect(restored.loadFromSaveData(game.getSaveData())).toBe(true);
    expect(hydration(restored)).toBe(66);
    expect(restored.getSceneClientState().flags['status.hydration']).toBe(66);
  });
  it('keeps connected players and their canteens independent', () => {
    const { game } = start();
    game.addConnectedPlayer('guest', 'Guest');
    game.addItem(CANTEEN, 1);
    game.setFlag('status.hydration', 45);
    game.runForPlayer('guest', () => game.setFlag('status.hydration', 45));
    game.updateAtmosphere(100);
    expect(hydration(game)).toBeCloseTo(75, 0);
    game.runForPlayer('guest', () => expect(hydration(game)).toBeCloseTo(45, 0));
  });
  it('banks fractional rested XP separately from cash and stops after discovery', () => {
    const { game } = start();
    game.setFlag('inn.wellRestedUntilRoom', 7);
    game.setFlag('status.restPercent', 15);
    for (let i = 0; i < 20; i++) game.addScore(1);
    expect(game.getScore()).toBe(20);
    expect(game.getSpecialStatsView().progression.lifetimeScore).toBe(23);
    game.setFlag('roomsVisited', 7);
    game.addScore(100);
    expect(game.getSpecialStatsView().progression.lifetimeScore).toBe(123);
  });
  it('combines juice, spells, alcohol and multiple potions without cutting a longer ward short', () => {
    const { game } = start();
    game.setFlag('fortitude.invulnerabilityTicks', 120);
    game.setFlag('spells.activeStatus', [{ id: 'haste', remainingTicks: 17 }]);
    for (const id of ['orange-juice', 'wine', 'ramen']) {
      game.addItem(id, 1);
      expect(game.useInventoryItem(id).ok).toBe(true);
    }
    for (const id of ['potion-speed-boost', 'potion-shield', 'potion-phase']) {
      game.addItem(id, 1);
      expect(game.useAlchemyPotion(id).ok).toBe(true);
    }
    expect(game.getFlag('fortitude.invulnerabilityTicks')).toBe(120);
    expect(game.getFlag('status.alchemySpeedBoost')).toBeDefined();
    const effects = activeConditions(game, 'es');
    expect(effects[0].id).toBe('phase');
    expect(effects.map((e) => e.id)).toEqual(
      expect.arrayContaining(['juice', 'fed', 'shield', 'speed', 'drunk', 'haste']),
    );
    game.updateAtmosphere(dayMs / 2);
    expect(activeConditions(game, 'fr').some((e) => e.id === 'fed')).toBe(false);
  });

  it('uses the existing farm melon and preserves juice across successive steps', () => {
    const { game } = start();
    game.setFlag('status.hydration', 20);
    game.addItem('produce-melon', 1);
    expect(game.useInventoryItem('produce-melon').ok).toBe(true);
    expect(hydration(game)).toBe(55);
    game.addItem('orange-juice', 1);
    game.useInventoryItem('orange-juice');
    for (let i = 0; i < 3; i++) game.actionStep(false);
    expect(game.getFlag('status.orangeJuiceScoreMult')).toBe(2);
    expect(Number(game.getFlag('status.orangeJuiceSpeedBoostTicks'))).toBeLessThan(60);
    game.setFlag('status.orangeJuiceSpeedBoostTicks', 1);
    game.actionStep(false);
    expect(game.getFlag('status.orangeJuiceScoreMult')).toBeUndefined();
  });
  it('preserves discovered rooms and remaining rest across save and load', () => {
    const { game } = start();
    game.moveToRoom('1,0,0', { x: 10, y: 10 });
    game.setFlag('inn.wellRestedUntilRoom', 8);
    const restored = start().game;
    expect(restored.loadFromSaveData(game.getSaveData())).toBe(true);
    expect(restored.getFlag('roomsVisited')).toBe(2);
    expect(activeConditions(restored, 'en').find((e) => e.id === 'rest')?.duration).toBe(
      '6 new rooms',
    );
  });
  it('renders and drinks at the same walkable town well without an inventory item', () => {
    const { game } = createHeadlessScenario({ seed: 'rep-tile' });
    const room = game.getWorld().getTownDistrictRoom('1,-6,0');
    if (!room) throw new Error('Missing town center');
    const well = townWell(room);
    if (!well) throw new Error('Missing town well');
    game.moveToRoom(room.id, well);
    game.setFlag('status.hydration', 25);
    game.setFlag('traversal.manualResumePending', false);
    game.actionStep(false);
    expect(hydration(game)).toBe(100);
    expect(game.getFlag('status.drinkSource')).toBe('well');
  });
});
