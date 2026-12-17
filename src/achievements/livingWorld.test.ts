import { createBaseActor } from '../actors/actorFactory.js';
import { WORLD_DAY_MS } from '../farming/farmingState.js';
import { describe, it, expect } from 'vitest';
import { SnakeGame } from '../game/snakeGame.js';
import { defaultGameConfig } from '../config/gameConfig.js';
import { QuestRegistry } from '../quests/questRegistry.js';
import { AuthoritativeVehicles } from '../session/AuthoritativeVehicles.js';
import { drainAchievementEvents } from '../session/AuthoritativeAchievements.js';
import { AchievementManager } from './achievementManager.js';
import { MemoryAchievementStorage } from './achievementStorage.js';
import { ACHIEVEMENT_DEFINITIONS } from './achievementDefinitions.js';
import { recordLivingEvent } from './livingWorld.js';

function setup() {
  const game = new SnakeGame(
    { ...defaultGameConfig, rng: { seed: 'living-world-achievements' } },
    new QuestRegistry(),
  );
  game.reset();

  const room = game.getCurrentRoom();
  room.layout = room.layout.map((row) => '.'.repeat(row.length));
  game.placeSnakeBodyAtLocal(room.id, { x: 5, y: 5 }, { x: 1, y: 0 });
  game.forceDirection(1, 0);
  return { game, room };
}
describe('living world achievements', () => {
  it('can earn all ten once in one run, even with simultaneous events', () => {
    const { game } = setup();
    const manager = new AchievementManager(ACHIEVEMENT_DEFINITIONS, new MemoryAchievementStorage());
    for (const type of [
      'farm:harvest',
      'farm:meal',
      'farm:localSale',
      'alchemy:brew',
      'phone:flirt',
      'cult:flock',
      'combat:repeatKill',
      'vehicle:drunkWreck',
      'combat:ownMagic',
      'vehicle:fiveStarTheft',
    ] as const)
      recordLivingEvent(game, type);
    recordLivingEvent(game, 'phone:flirt');
    const events = drainAchievementEvents(game);
    expect(events).toHaveLength(10);
    expect(events.flatMap((event) => manager.recordEvent(event))).toHaveLength(10);
    expect(events.flatMap((event) => manager.recordEvent(event))).toEqual([]);
    expect(drainAchievementEvents(game)).toEqual([]);
    const dui = ACHIEVEMENT_DEFINITIONS.find((d) => d.id === 'vehicles.dui');
    expect(dui).toMatchObject({
      name: 'DUI',
      description: 'Wreck a car while drunk.',
      difficulty: 'easy',
    });
    expect(dui?.secret).not.toBe(true);
  });
  it('retains seller and quantity through a checkpoint and consumes tracked produce only once', () => {
    const { game } = setup();
    const item = 'produce-tomato';
    const inv = game.getInventory();
    inv.addItem(item, 3);
    inv.tagFarmUnits(item, 1, 'a');
    inv.tagFarmUnits(item, 1, 'b');
    game.restorePlayerCheckpoint(game.capturePlayerCheckpoint(game.getLocalPlayerId()));
    expect(game.getInventory().sellingToSeedSeller(item, 1, 'b')).toBe(false);
    expect(game.getInventory().sellingToSeedSeller(item, 2, 'b')).toBe(true);
    game.moveToRoom('0,-1,0', { x: 5, y: 5 });
    expect(game.cookRecipe('tomato-soup').ok).toBe(true);
    expect(drainAchievementEvents(game)).toContainEqual({ type: 'farm:meal' });
    game.getInventory().removeItem(item);
    expect(game.cookRecipe('tomato-soup').ok).toBe(true);
    expect(drainAchievementEvents(game)).toEqual([]);
  });
  it.each([0, 5])('checks the wanted level before taking the cruiser (%i)', (stars) => {
    const { game, room } = setup();
    game.setFlag('law.pursuit', {
      originTownId: 'town',
      wantedLevel: stars,
      responseLevel: stars,
      hops: 0,
    });
    game.parkCar(room.id, {
      id: 'cop',
      kind: 'police',
      owner: { kind: 'town', id: 'town' },
      x: 7,
      y: 5,
      angle: 0,
      health: 5,
    });
    expect(game.takeCar(room.id, 'cop')).toBe(true);
    expect(drainAchievementEvents(game)).toEqual(
      stars === 5 ? [{ type: 'vehicle:fiveStarTheft' }] : [],
    );
  });
  it.each([0, 20])('checks intoxication on actual driver wreck (%i)', (ticks) => {
    const { game, room } = setup();
    game.setFlag('status.disorientedTicks', ticks);
    game.setFlag('vehicle.active', {
      roomId: room.id,
      id: 'car',
      x: 5,
      y: 5,
      angle: 0,
      health: 0,
      speed: 0,
    });
    const vehicles = new AuthoritativeVehicles(game);
    vehicles.input(1, 0);
    vehicles.step(16, false);
    expect(game.getFlag('vehicle.active')).toBeUndefined();
    expect(drainAchievementEvents(game)).toEqual(ticks ? [{ type: 'vehicle:drunkWreck' }] : []);
  });
  it('credits only the lethal blast from your Firebolt', () => {
    const { game, room } = setup();
    game.setFlag('player.health', 1);
    game.parkCar(room.id, { id: 'blast', x: 6, y: 3.5, angle: 0, health: 1 });
    expect(game.castFirebolt().directHit).toBe(true);
    expect(drainAchievementEvents(game)).toEqual([]);
    expect(game.bombClockStep()?.status).toBe('dead');
    expect(drainAchievementEvents(game)).toEqual([{ type: 'combat:ownMagic' }]);
  });
  it('does not count a mundane explosion', () => {
    const { game, room } = setup();
    game.setFlag('player.health', 1);
    game.explodeCar(room.id, { x: 5, y: 5 }, 2, true, 'player');
    expect(game.bombClockStep()?.status).toBe('dead');
    expect(drainAchievementEvents(game)).toEqual([]);
  });
});

function neighbor(game: SnakeGame, role: 'shopkeeper' | 'bandit' | 'resident') {
  const roomId = game.getCurrentRoom().id;
  const actor = createBaseActor({
    id: role,
    displayName: 'Gerald',
    role,
    kind: 'civilian',
    species: 'human',
    thickness: 'medium',
    currentRoomId: roomId,
  });
  actor.mood.trust = 100;
  actor.mood.affection = 60;
  actor.presence = { roomId, position: { x: 5, y: 6 }, materialized: true, stationary: true };
  if (role === 'bandit') actor.hostility = 'surrendering';
  game.getActorSystem().registry.upsert(actor);
  return actor.id;
}
it('earns Snexting on a sent flirt, never on a failed send', () => {
  const { game } = setup();
  const id = neighbor(game, 'resident');
  expect(game.sendPhoneText(id, 'Flirt')).not.toBe('');
  expect(drainAchievementEvents(game)).toEqual([]);
  game.addItem('weapon-snakephone', 1);
  game.getInventory().equip('weapon-snakephone');
  game.exchangePhoneNumbers(id);
  expect(game.sendPhoneText(id, 'Flirt')).toBe('');
  expect(drainAchievementEvents(game)).toContainEqual({ type: 'phone:flirt' });
  expect(game.sendPhoneText(id, 'Flirt')).not.toBe('');
  expect(drainAchievementEvents(game)).toEqual([]);
});
it('tracks the same bandit through consumption, resurrection and another kill', async () => {
  const { game, room } = setup();
  const id = neighbor(game, 'bandit');
  expect((await game.chooseActorInteraction(id, 'eat')).ok).toBe(true);
  expect(drainAchievementEvents(game)).not.toContainEqual({ type: 'combat:repeatKill' });
  const registry = game.getActorSystem().registry;
  registry.update(id, (a) => ({ ...a, flags: { ...a.flags, nemesisResurrectionPending: true } }));
  expect(registry.resurrectConsumedActor(id)).toBeDefined();
  registry.update(id, (a) => ({
    ...a,
    hostility: 'surrendering',
    presence: { roomId: room.id, position: { x: 5, y: 6 }, materialized: true, stationary: true },
  }));
  expect((await game.chooseActorInteraction(id, 'eat')).ok).toBe(true);
  expect(drainAchievementEvents(game)).toContainEqual({ type: 'combat:repeatKill' });
});
it('carries the original seller from seed through a harvest and sale', () => {
  const { game } = setup();
  const id = neighbor(game, 'shopkeeper');
  game.addItem('farm-hoe', 1);
  game.addItem('watering-can', 1);
  game.setScore(500);
  const seed = game.getActorShopView(id)?.offers.find((o) => o.itemId?.startsWith('seed-'))?.itemId;
  if (!seed) throw new Error('Seed merchant missing');
  expect(game.purchaseActorShopOffer(id, seed).ok).toBe(true);
  expect(game.performFarmAction({ action: 'till' }).ok).toBe(true);
  expect(game.performFarmAction({ action: 'plant', seedItemId: seed }).ok).toBe(true);
  expect(game.performFarmAction({ action: 'water' }).ok).toBe(true);
  expect(game.getFarmCells()[0].crop?.seedSellerId).toBe(id);
  for (let day = 0; day < 5 && game.getFarmCells()[0]?.crop?.stage !== 'ready'; day++) {
    game.updateAtmosphere(WORLD_DAY_MS);
    game.performFarmAction({ action: 'water' });
  }
  expect(game.performFarmAction({ action: 'harvest' }).ok).toBe(true);
  expect(drainAchievementEvents(game)).toContainEqual({ type: 'farm:harvest' });
  const item = game
    .getInventory()
    .getAllItems()
    .find(([id]) => id.startsWith('produce-'))![0];
  expect(game.sellFarmProduce(id, item, 1).ok).toBe(true);
  expect(drainAchievementEvents(game)).toContainEqual({ type: 'farm:localSale' });
});
