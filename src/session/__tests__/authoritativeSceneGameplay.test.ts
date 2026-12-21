import { describe, expect, it } from 'vitest';
import { SnakeGame } from '../../game/snakeGame.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { createParkedCar, type DrivingCarState } from '../../vehicles/car.js';
import { getTownRoadTraffic, type TownRoadSegment } from '../../world/townRoads.js';
import { AuthoritativeGameSession } from '../AuthoritativeGameSession.js';

function setup() {
  const game = new SnakeGame(
    { ...defaultGameConfig, rng: { seed: 'scene-gameplay' } },
    new QuestRegistry(),
  );
  game.reset();
  const room = game.getCurrentRoom();
  room.layout = room.layout.map((row) => '.'.repeat(row.length));
  game.bosses.clearAll();
  const session = new AuthoritativeGameSession({ game, manageBasicFeatures: true });
  const alice = session.registerConnection('alice', 'Alice');
  const bob = session.registerConnection('bob', 'Bob');
  game.placeSnakeBodyAtLocal(room.id, { x: 5, y: 12 }, { x: 1, y: 0 });
  game.runForPlayer(bob, () =>
    game.placeSnakeBodyAtLocal(room.id, { x: 15, y: 16 }, { x: 1, y: 0 }),
  );
  return { game, room, session, alice, bob };
}

describe('normal scene commands on the headless authority', () => {
  it('uses server minigame clocks, gear checks, and outcomes instead of accepting client rewards', async () => {
    const { game, room, session, alice, bob } = setup();
    expect(
      await session.executeCommand({
        type: 'minigameAction',
        action: 'start',
        kind: 'baseball',
        playerId: alice,
      }),
    ).toMatchObject({ ok: false });
    game.getInventory().addItem('baseball-bat', 1);
    game.getInventory().equip('baseball-bat');
    expect(
      await session.executeCommand({
        type: 'minigameAction',
        action: 'start',
        kind: 'baseball',
        playerId: alice,
      }),
    ).toMatchObject({ ok: true });
    const held = session.getSnapshot().players[alice].body;
    const moving = session.getSnapshot().players[bob].body;
    const initial = session.getSnapshot().minigame;
    await session.advance(100);
    expect(session.getSnapshot().players[alice].body).toEqual(held);
    expect(session.getSnapshot().players[bob].body).not.toEqual(moving);
    expect(session.getSnapshot().minigame).not.toEqual(initial);
    expect(
      await session.executeCommand({ type: 'minigameAction', action: 'swing', playerId: alice }),
    ).toMatchObject({ ok: true });
    expect(game.getFlag('baseball.stats')).toMatchObject({ swings: 1 });
    expect(
      await session.executeCommand({ type: 'minigameAction', action: 'swing', playerId: alice }),
    ).toMatchObject({ ok: false });
    for (let step = 0; step < 14; step++) await session.advance(100);
    game.placeSnakeBodyAtLocal(room.id, { x: 5, y: 12 }, { x: 1, y: 0 });
    game.getInventory().addItem('fishing-rod', 1);
    game.getInventory().equip('fishing-rod');
    expect(
      await session.executeCommand({
        type: 'minigameAction',
        action: 'start',
        kind: 'fishing',
        playerId: alice,
      }),
    ).toMatchObject({ ok: false });
    room.biomeId = 'verdigris-basin';
    const row = room.layout[11]!;
    room.layout[11] = row.slice(0, 5) + '~' + row.slice(6);
    expect(
      await session.executeCommand({
        type: 'minigameAction',
        action: 'start',
        kind: 'fishing',
        playerId: alice,
      }),
    ).toMatchObject({ ok: true });
    await session.executeCommand({ type: 'playerInteraction', mode: 'paused', playerId: bob });
    for (let step = 0; step < 200 && !session.getSnapshot().minigame?.result; step++)
      await session.advance(100);
    expect(game.getFlag('fishCaught')).toBe(true);
    expect(game.getFlag<unknown[]>('fishing.catchJournal')).toHaveLength(1);
    for (let step = 0; step < 5; step++) await session.advance(100);
    expect(game.getFlag<unknown[]>('fishing.catchJournal')).toHaveLength(1);
  });

  it('keeps attached guests and their inventory through a host checkpoint load', async () => {
    const { game, session, alice, bob } = setup();
    game.runForPlayer(bob, () => game.getInventory().addItem('healing-potion', 2));
    const guest = session.getSnapshot().players[bob];
    const data = game.getSaveData();
    game.addScore(100);
    expect(game.loadConnectedCheckpoint(data)).toBe(true);
    expect(session.getSnapshot().players[bob]).toEqual(guest);
    expect(game.runForPlayer(bob, () => game.getInventory().getItemCount('healing-potion'))).toBe(
      2,
    );
    expect(session.getSnapshot().players[alice].score).toBe(data.score);
    expect(await session.executeCommand({ type: 'saveGame', playerId: bob })).toMatchObject({
      ok: false,
    });
  });
  it('bounds held farm steps before the command queue and never throttles putting the tool away', async () => {
    const { game, session, alice } = setup();
    game.getInventory().addItem('farm-hoe', 1);
    game.setFlag('farm.selectedTool', 'farm-hoe');
    const step = {
      type: 'farmToolAction',
      action: 'step',
      direction: { x: 1, y: 0 },
      playerId: alice,
    } as const;
    const results = await Promise.all(
      Array.from({ length: 100 }, () => session.executeCommand(step)),
    );
    expect(results.filter((r) => r.ok)).toHaveLength(3);
    expect(game.getSnakeBody()[0]).toEqual({ x: 8, y: 12 });
    expect(
      (await session.executeCommand({ type: 'farmToolAction', action: 'exit', playerId: alice }))
        .ok,
    ).toBe(true);
    expect(game.getFarmTool()).toBeUndefined();
  });
  it('steps one snake manually in a turn area while peers and the environment advance', async () => {
    const { game, room, session, alice, bob } = setup();
    room.garage = {
      id: 'test-garage',
      name: 'Garage',
      bounds: { left: 2, top: 10, width: 8, height: 5 },
      mechanic: { id: 'mechanic', name: 'Mechanic', x: 3, y: 11 },
      carSpawn: { x: 7, y: 12 },
    };
    const held = session.getSnapshot().players[alice].body;
    const moving = session.getSnapshot().players[bob].body;
    await session.advance(100);
    expect(session.getSnapshot().players[alice].body).toEqual(held);
    expect(session.getSnapshot().players[bob].body).not.toEqual(moving);
    expect(game.getFlag('timeMs')).toBe(100);
    expect(await session.executeCommand({ type: 'manualStep', playerId: alice })).toMatchObject({
      ok: true,
    });
    expect(session.getSnapshot().players[alice].body[0]).toEqual({ x: 6, y: 12 });
    const up = session.executeCommand({
      type: 'manualStep',
      playerId: alice,
      direction: { x: 0, y: -1 },
    });
    const left = session.executeCommand({
      type: 'manualStep',
      playerId: alice,
      direction: { x: -1, y: 0 },
    });
    expect(await Promise.all([up, left])).toEqual([{ ok: true }, { ok: true }]);
    expect(session.getSnapshot().players[alice].body[0]).toEqual({ x: 5, y: 11 });
    expect(await session.executeCommand({ type: 'manualStep', playerId: bob })).toMatchObject({
      ok: false,
    });
    await session.executeCommand({ type: 'playerInteraction', mode: 'dialogue', playerId: alice });
    expect(await session.executeCommand({ type: 'manualStep', playerId: alice })).toMatchObject({
      ok: false,
    });
  });

  it('owns car entry, input, physics, player-only holds, and exit without a scene', async () => {
    const { game, room, session, alice, bob } = setup();
    game.parkCar(room.id, createParkedCar('shared-car', { x: 6, y: 12 }, Math.PI / 2));
    expect(
      await session.executeCommand({
        type: 'vehicleAction',
        action: 'enter',
        carId: 'shared-car',
        playerId: alice,
      }),
    ).toMatchObject({ ok: true });
    expect(game.getCars(room.id)).toEqual([]);
    expect(
      await session.executeCommand({
        type: 'vehicleAction',
        action: 'enter',
        carId: 'shared-car',
        playerId: bob,
      }),
    ).toMatchObject({ ok: false });
    await session.executeCommand({
      type: 'vehicleAction',
      action: 'input',
      throttle: 1,
      steering: 0,
      playerId: alice,
    });
    const start = structuredClone(game.getFlag<DrivingCarState>('vehicle.active'));
    await session.advance(100);
    expect(game.getFlag('vehicle.active')).not.toEqual(start);
    await session.executeCommand({ type: 'playerInteraction', mode: 'paused', playerId: alice });
    const held = structuredClone(game.getFlag('vehicle.active'));
    const moving = session.getSnapshot().players[bob].body;
    await session.advance(100);
    expect(game.getFlag('vehicle.active')).toEqual(held);
    expect(session.getSnapshot().players[bob].body).not.toEqual(moving);
    expect(
      await session.executeCommand({ type: 'vehicleAction', action: 'exit', playerId: alice }),
    ).toMatchObject({ ok: true });
    expect(game.getFlag('vehicle.active')).toBeUndefined();
    expect(game.getCars(room.id)).toHaveLength(1);
  });

  it('projects a helicopter across rooms and requires clear ground before landing', async () => {
    const { game, room, session, alice, bob } = setup();
    const destination = game.getRoom('1,0,0');
    destination.layout = destination.layout.map((row) => '#'.repeat(row.length));
    const x = game.config.grid.cols - 5;
    game.placeSnakeBodyAtLocal(room.id, { x: x - 1, y: 12 }, { x: 1, y: 0 });
    const helicopter = {
      ...createParkedCar('survey-aircraft', { x, y: 12 }, Math.PI / 2),
      kind: 'helicopter',
    } as const;
    game.parkCar(room.id, helicopter);
    await session.executeCommand({ type: 'playerInteraction', mode: 'paused', playerId: bob });
    expect(
      await session.executeCommand({
        type: 'vehicleAction',
        action: 'enter',
        carId: helicopter.id,
        playerId: alice,
      }),
    ).toMatchObject({ ok: true });
    expect(
      await session.executeCommand({
        type: 'vehicleAction',
        action: 'input',
        throttle: 1,
        steering: 0,
        playerId: alice,
      }),
    ).toMatchObject({ ok: true });
    for (let step = 0; step < 25; step++) {
      await session.advance(100);
      const aircraft = game.getFlag<DrivingCarState>('vehicle.active');
      if (aircraft?.roomId === destination.id && aircraft.x > 4) break;
    }

    const frame = session.getLocalRenderSnapshot();
    expect(frame.viewport.centerRoomId).toBe(destination.id);
    expect(frame.players[alice].roomId).toBe(destination.id);
    expect(frame.players[bob].roomId).toBe(room.id);
    expect(game.getFlag('vehicle.active')).toMatchObject({
      kind: 'helicopter',
      roomId: destination.id,
      health: helicopter.health,
    });
    const exit = { type: 'vehicleAction', action: 'exit', playerId: alice } as const;
    expect(await session.executeCommand(exit)).toMatchObject({ ok: false });
    destination.layout = destination.layout.map((row) => '.'.repeat(row.length));
    expect(await session.executeCommand(exit)).toMatchObject({ ok: true });
    expect(game.getFlag('vehicle.active')).toBeUndefined();
    expect(game.getCars(destination.id)).toContainEqual(
      expect.objectContaining({ id: helicopter.id, kind: 'helicopter' }),
    );
  });

  it('allows only one connected player to take the same scheduled road car', async () => {
    const { game, room, session, alice, bob } = setup();
    const road: TownRoadSegment = {
      id: 'town-road:shared-a:shared-b',
      townIds: ['shared-a', 'shared-b'],
      points: [
        { x: 0, y: 10.5 },
        { x: 32, y: 10.5 },
      ],
      offset: 0,
      totalLength: 32,
    };
    room.townRoad = road;
    const car = getTownRoadTraffic(road, 0)[0];
    expect(car).toBeDefined();
    const nearby = { x: Math.floor(car.x), y: Math.floor(car.y) };
    for (const playerId of [alice, bob]) {
      game.runForPlayer(playerId, () => {
        game.setFlag('timeMs', 0);
        game.placeSnakeBodyAtLocal(room.id, nearby, { x: 1, y: 0 });
      });
    }
    const results = await Promise.all(
      [alice, bob].map((playerId) =>
        session.executeCommand({ type: 'vehicleAction', action: 'enter', carId: car.id, playerId }),
      ),
    );
    expect(results.filter((result) => result.ok)).toHaveLength(1);
    expect(game.getCars(room.id).some((entry) => entry.id === car.id)).toBe(false);
    expect(
      session
        .getSnapshot(bob)
        .clientState?.cars.some((entry) => entry.id === car.id && entry.roadTraffic),
    ).toBe(false);
  });

  it('consumes an extra life on the authority and preserves the other player', async () => {
    const { game, room, session, alice, bob } = setup();
    const row = room.layout[12]!;
    room.layout[12] = row.slice(0, 6) + '#' + row.slice(7);
    game.setFlag('skills.extraLifeCharges', 1);
    game.setFlag('player.health', 1);
    const events: string[] = [];
    session.onEvent((event) => events.push(event.type));
    for (let step = 0; step < 5 && game.getFlag<number>('skills.extraLifeCharges') === 1; step++)
      await session.advance(100);
    expect(session.getSnapshot().players[alice].alive).toBe(true);
    expect(session.getSnapshot().players[bob].alive).toBe(true);
    expect(game.getFlag('skills.extraLifeCharges')).toBe(0);
    expect(game.getPlayerHealth().current).toBeGreaterThan(0);
    expect(events).toContain('player.revived');
    expect(events).not.toContain('player.died');
  });
});
