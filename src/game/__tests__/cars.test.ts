import { beforeEach, describe, expect, it, vi } from 'vitest';
import { actorIdForTownResident } from '../../actors/actorFactory.js';
import { defaultGameConfig } from '../../config/gameConfig.js';
import type { Vector2Like } from '../../core/math.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import {
  BICYCLE_MAX_HEARTS,
  CAR_HEIGHT_TILES,
  CAR_WIDTH_TILES,
  GARAGE_BICYCLE_PRICE_SCORE,
  GARAGE_CAR_PRICE_SCORE,
  vehicleCenter,
} from '../../vehicles/car.js';
import { getTownRoadTraffic, type TownRoadSegment } from '../../world/townRoads.js';
import { roadDriverId } from '../../actors/roadDriver.js';
import { AuthoritativeVehicles } from '../../session/AuthoritativeVehicles.js';
import { carForwardVector, getCarCollisionCells } from '../../vehicles/carPhysics.js';
import { SnakeGame } from '../snakeGame.js';

interface ApplePlacementAccess {
  apples: {
    placeApple(roomId: string, position: Vector2Like, type: string, snake?: Vector2Like[]): void;
  };
}

interface ActiveVehicleSceneStub {
  activeVehicle?: unknown;
  setActiveVehicleSaveData(data: unknown): void;
}

beforeEach(() => {
  const storage = new Map<string, string>();
  vi.stubGlobal('localStorage', {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
    removeItem: (key: string) => storage.delete(key),
    clear: () => storage.clear(),
  });
});

describe('vehicle runtime', () => {
  it('lets a 2x3 car pick up apples through its collision footprint', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.reset();
    const roomId = game.getCurrentRoom().id;
    const applePosition = { x: 12, y: 11 };
    const room = game.getRoom(roomId);
    const rows = room.layout.map((row) => row.split(''));
    for (let y = 10; y < 10 + CAR_HEIGHT_TILES; y += 1) {
      for (let x = 10; x < 10 + CAR_WIDTH_TILES; x += 1) {
        rows[y]![x] = '.';
      }
    }
    rows[applePosition.y]![applePosition.x] = '.';
    room.layout = rows.map((row) => row.join(''));
    (game as unknown as ApplePlacementAccess).apples.placeApple(roomId, applePosition, 'normal', [
      ...game.getSnakeBody(),
    ]);
    const lengthBefore = game.getSnakeLength();

    const result = game.consumeAppleAtForVehicle(
      roomId,
      getCarCollisionCells({ x: 10, y: 10, angle: Math.PI / 4 }),
      { x: 1, y: 0 },
    );

    expect(result.eaten).toBe(true);
    expect(result.typeId).toBe('normal');
    expect(result.roomsChanged.has(roomId)).toBe(true);
    expect(game.getSnakeLength()).toBeGreaterThan(lengthBefore);
    expect(game.getApple(roomId)?.position).not.toEqual(applePosition);
  });

  it('routes vehicle room transitions through normal room-entry state without manual resume spam', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.reset();
    game.setFlag('traversal.manualResumePending', undefined);

    game.handlePlayerRoomTransition('0,0,0', '1,0,0', {
      mode: 'vehicle',
      direction: { x: 1, y: 0 },
      localPosition: { x: 1, y: 12 },
    });

    expect(game.getCurrentRoom().id).toBe('1,0,0');
    expect(game.getFlag('roomsVisited')).toBe(2);
    expect(game.getFlag('traversal.manualResumePending')).toBeUndefined();
    expect(game.getApple('1,0,0')).toBeDefined();
  });

  it('rebuilds a contiguous snake body when exiting after vehicle travel', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.reset();
    while (game.getSnakeLength() < 5) {
      game.growSnake(1);
    }

    game.placeSnakeBodyAtLocal('1,0,0', { x: 8, y: 10 }, { x: 1, y: 0 });

    const body = game.getSnakeBody();
    const roomWidth = defaultGameConfig.grid.cols;
    expect(game.getCurrentRoom().id).toBe('1,0,0');
    expect(body).toHaveLength(5);
    expect(body).toEqual([
      { x: roomWidth + 8, y: 10 },
      { x: roomWidth + 7, y: 10 },
      { x: roomWidth + 6, y: 10 },
      { x: roomWidth + 5, y: 10 },
      { x: roomWidth + 4, y: 10 },
    ]);
  });

  it('keeps the hidden driver anchor with the vehicle across multiple rooms before exit', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.reset();
    while (game.getSnakeLength() < 4) {
      game.growSnake(1);
    }

    game.handlePlayerRoomTransition('0,0,0', '1,0,0', {
      mode: 'vehicle',
      direction: { x: 1, y: 0 },
      localPosition: { x: 2, y: 10 },
    });
    game.syncVehicleDriverToLocal('1,0,0', { x: 2.8, y: 10.2 }, { x: 1, y: 0 });
    game.handlePlayerRoomTransition('1,0,0', '2,0,0', {
      mode: 'vehicle',
      direction: { x: 1, y: 0 },
      localPosition: { x: 4, y: 12 },
    });
    game.syncVehicleDriverToLocal('2,0,0', { x: 4.9, y: 12.1 }, { x: 1, y: 0 });

    game.placeSnakeBodyAtLocal('2,0,0', { x: 3, y: 12 }, { x: 1, y: 0 });

    const roomWidth = defaultGameConfig.grid.cols;
    expect(game.getCurrentRoom().id).toBe('2,0,0');
    expect(game.getSnakeBody()).toEqual([
      { x: roomWidth * 2 + 3, y: 12 },
      { x: roomWidth * 2 + 2, y: 12 },
      { x: roomWidth * 2 + 1, y: 12 },
      { x: roomWidth * 2, y: 12 },
    ]);
  });

  it('registers a garage mechanic as a normal shopkeeper NPC with talk and shop verbs', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.reset();
    const startRoom = game.getCurrentRoom();
    startRoom.layout = startRoom.layout.map((row) => '.'.repeat(row.length));

    expect(game.spawnGarage()).toBe(true);
    const room = game.getCurrentRoom();
    expect(room.garage).toBeDefined();

    const garage = room.garage!;
    const actorId = actorIdForTownResident(`garage:${room.id}`, garage.mechanic.id, 'shopkeeper');
    const menu = game.getActorInteractionMenu(actorId);

    expect(game.getActorRole(actorId)).toBe('shopkeeper');
    expect(menu?.options.some((option) => option.id === 'talk')).toBe(true);
    expect(menu?.options.some((option) => option.id === 'shop')).toBe(true);
  });

  it('sells a cheaper bicycle at a garage that the player can then ride', () => {
    expect(GARAGE_BICYCLE_PRICE_SCORE).toBeLessThan(GARAGE_CAR_PRICE_SCORE);
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.reset();
    const startRoom = game.getCurrentRoom();
    startRoom.layout = startRoom.layout.map((row) => '.'.repeat(row.length));
    expect(game.spawnGarage()).toBe(true);
    game.addScore(GARAGE_BICYCLE_PRICE_SCORE);
    const result = game.buyGarageVehicle('bicycle');
    expect(result.ok).toBe(true);
    expect(result.car).toMatchObject({ kind: 'bicycle', health: BICYCLE_MAX_HEARTS });
    expect(game.getScore()).toBe(0);
    expect(game.getCars(game.getCurrentRoom().id)).toContainEqual(
      expect.objectContaining({
        id: `${game.getCurrentRoom().garage!.id}:bicycle`,
        kind: 'bicycle',
      }),
    );
    // A second purchase is refused while the bicycle is parked there.
    expect(game.buyGarageVehicle('bicycle').ok).toBe(false);
    // A car remains affordable separately at its higher price.
    game.addScore(GARAGE_CAR_PRICE_SCORE);
    expect(game.buyGarageVehicle('car').ok).toBe(true);
    // Board the bicycle through the authoritative vehicle lifecycle.
    game.placeSnakeBodyAtLocal(
      game.getCurrentRoom().id,
      { x: Math.floor(result.car!.x), y: Math.floor(result.car!.y) },
      { x: 1, y: 0 },
    );
    const vehicles = new AuthoritativeVehicles(game);
    expect(vehicles.enter(result.car!.id)).toMatchObject({ ok: true });
    expect(game.getFlag('vehicle.active')).toMatchObject({ kind: 'bicycle' });
    expect(vehicles.exit()).toMatchObject({ ok: true });
  });

  it('damages a boss once per car impact even when several body cells overlap', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.reset();
    const room = game.getCurrentRoom();
    game.spawnInsultedAngelBoss();
    const boss = game.getBosses(room.id).find((candidate) => candidate.kind === 'angel')!;
    const [roomX, roomY] = room.id.split(',').map(Number);
    const cells = boss.body.map((cell) => ({
      x: cell.x - roomX * defaultGameConfig.grid.cols,
      y: cell.y - roomY * defaultGameConfig.grid.rows,
    }));
    const original = boss.health;
    game.damageCarImpactAt(room.id, [cells[0]!]);
    const singleDamage = original - boss.health;
    expect(singleDamage).toBeGreaterThan(0);
    const afterFirst = boss.health;
    game.damageCarImpactAt(room.id, cells);
    expect(afterFirst - boss.health).toBe(singleDamage);
  });

  it('returns empty vehicle impact telemetry when no entity was hit', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.reset();
    const room = game.getCurrentRoom();
    const occupied = new Set([
      ...game.getEnemies(room.id).map((enemy) => `${enemy.position.x},${enemy.position.y}`),
      ...game.getAnimals(room.id).map((animal) => `${animal.position.x},${animal.position.y}`),
    ]);
    const emptyPosition = room.layout
      .flatMap((row, y) =>
        [...row].map((tile, x) => ({
          tile,
          x,
          y,
        })),
      )
      .find((cell) => cell.tile !== '#' && !occupied.has(`${cell.x},${cell.y}`)) ?? {
      x: 1,
      y: 1,
    };

    expect(game.damageCarImpactAt(room.id, [emptyPosition])).toEqual({
      enemiesHit: 0,
      animalsHit: 0,
      npcsHit: 0,
      defeated: [],
    });
  });

  it('loads legacy scene vehicle saves into the same headless driving state', () => {
    const activeVehicle = {
      id: 'car:test',
      roomId: '0,0,0',
      x: 4.5,
      y: 6.25,
      angle: Math.PI / 2,
      health: 3,
      speed: 7,
    };
    const scene: ActiveVehicleSceneStub = {
      setActiveVehicleSaveData(data: unknown) {
        this.activeVehicle = data;
      },
    };
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), scene);
    game.reset();
    const save = { ...game.getSaveData(), activeVehicle };
    expect(game.loadFromSaveData(save)).toBe(true);
    // Restored drivers stay stopped until explicit input.
    const stopped = { ...activeVehicle, speed: 0 };
    expect(scene.activeVehicle).toEqual(stopped);
    expect(game.getSaveData().flags?.['vehicle.active']).toEqual(stopped);
    expect(game.getFlag('traversal.manualResumePending')).toBe(true);
    expect(game.getCars(activeVehicle.roomId).some((car) => car.id === activeVehicle.id)).toBe(
      false,
    );
  });
});

function setupRoad(game: SnakeGame) {
  const room = game.getCurrentRoom();
  room.layout = room.layout.map((row) => '.'.repeat(row.length));
  const road: TownRoadSegment = {
    id: 'town-road:test-a:test-b',
    townIds: ['test-a', 'test-b'],
    points: [
      { x: 0, y: 10.5 },
      { x: 32, y: 10.5 },
    ],
    offset: 0,
    nextRoomId: '1,0,0',
    totalLength: 64,
  };
  room.townRoad = road;
  const next = game.getRoom('1,0,0');
  next.layout = next.layout.map((row) => '.'.repeat(row.length));
  next.townRoad = { ...road, offset: 32, previousRoomId: room.id, nextRoomId: undefined };
  for (let time = 0; time < 40000; time += 100) {
    const car = getTownRoadTraffic(road, time).find((entry) => entry.x > 6 && entry.x < 24);
    if (car) {
      game.setFlag('timeMs', time);
      return { room, next, car, time };
    }
  }
  throw new Error('Expected scheduled road traffic');
}

function setupPoliceRoad(game: SnakeGame) {
  const { room, next } = setupRoad(game);
  const road = { ...room.townRoad!, gateRoomIds: ['0,0,0', '1,0,0'] as const };
  room.townRoad = road;
  next.townRoad = { ...road, offset: 32, previousRoomId: room.id, nextRoomId: undefined };
  for (let time = 0; time < 40000; time += 100) {
    const cruiser = getTownRoadTraffic(road, time).find(
      (car) => car.kind === 'police' && car.x > 6 && car.x < 24,
    );
    if (cruiser) {
      game.setFlag('timeMs', time);
      return { room, cruiser, time };
    }
  }
  throw new Error('Police cruiser never entered the room');
}

function tickTraffic(game: SnakeGame, time: number, ticks = 1): number {
  for (let i = 0; i < ticks; i++) {
    const next = time + 100;
    game.setFlag('timeMs', next);
    game.advanceRoadTraffic(time, next);
    time = next;
  }
  return time;
}

const vehicleTestConfig = { ...defaultGameConfig, rng: { seed: 'vehicle-integration' } };

describe('shared road vehicles', () => {
  it('steers off-road toward a wanted player, deploys and reboards the same cruiser', async () => {
    const game = new SnakeGame(vehicleTestConfig, new QuestRegistry(), {});
    game.reset();
    const { room, cruiser, time } = setupPoliceRoad(game);
    const officerId = roadDriverId(cruiser.id);
    game.placeSnakeBodyAtLocal(room.id, { x: 3, y: 3 }, { x: 1, y: 0 });
    game.advanceRoadTraffic(time - 100, time);
    const officer = game.getActorSystem().getActor(officerId);
    expect(officer?.presence?.materialized).toBe(false);
    const initial = structuredClone(game.getCars(room.id).find((car) => car.id === cruiser.id))!;
    expect(initial.policeSiren).toBeUndefined();
    if (!officer?.townId) throw new Error('Patrol officer requires a jurisdiction');
    game.setFlag('custom.roadCrimeReports', {
      [officer.townId]: ['crime-1', 'crime-2', 'crime-3', 'crime-4'],
    });

    const center = {
      x: Math.floor(initial.x + CAR_WIDTH_TILES / 2),
      y: Math.floor(initial.y + CAR_HEIGHT_TILES / 2),
    };
    const forward = carForwardVector(initial.angle);
    const target = {
      x: center.x + Math.round(forward.x * 4),
      y: center.y + (center.y < 11 ? -4 : 4),
    };
    game.placeSnakeBodyAtLocal(room.id, target, { x: 1, y: 0 });
    let now = tickTraffic(game, time);
    expect(game.getCars(room.id).find((car) => car.id === cruiser.id)).toMatchObject({
      policeSiren: true,
      activity: 'pursuit',
    });
    for (let i = 0; i < 100 && !game.getSaveData().roadTraffic?.policeStops?.[cruiser.id]; i++) {
      now = tickTraffic(game, now);
    }
    const parked = structuredClone(game.getCars(room.id).find((car) => car.id === cruiser.id));
    expect(parked).toMatchObject({ kind: 'police', activity: 'parked', fleet: initial.fleet });
    expect(parked?.policeSiren).toBeUndefined();
    expect(Math.abs(parked!.y - initial.y)).toBeGreaterThan(0.1);
    expect(game.getActorSystem().getActor(officerId)?.flags.roadDriverState).toBe('deployed');
    expect(game.getFlag('law.pursuit')).toMatchObject({
      wantedLevel: 4,
      officerIds: expect.arrayContaining([officerId]),
    });
    const stop = game.getSaveData().roadTraffic?.policeStops?.[cruiser.id];
    if (!stop || !parked) throw new Error('The stopped police car must persist');

    game.setFlag('custom.roadCrimeReports', undefined);
    game.placeSnakeBodyAtLocal(room.id, { x: 3, y: 3 }, { x: 1, y: 0 });
    await game.actorClockStep(100);
    const returned = game.getActorSystem().getActor(officerId);
    if (!returned?.presence) throw new Error('Officer must remain present');
    game
      .getActorSystem()
      .setPresence(
        officerId,
        { ...returned.presence, roomId: room.id, position: stop.returnPosition },
        'test-return-to-cruiser',
      );
    tickTraffic(game, now);
    const resumed = game.getCars(room.id).find((car) => car.id === cruiser.id);
    expect(resumed).toMatchObject({
      roadTraffic: true,
      kind: 'police',
      x: parked.x,
      y: parked.y,
      health: parked.health,
      activity: 'patrol',
    });
    expect(game.getActorSystem().getActor(officerId)?.presence?.materialized).toBe(false);
    expect(game.getSaveData().roadTraffic?.policeStops?.[cruiser.id]).toBeUndefined();
  });

  it('follows a sighted exit into the next room and persists the physical pursuit', () => {
    const game = new SnakeGame(vehicleTestConfig, new QuestRegistry(), {});
    game.reset();
    const { room } = setupPoliceRoad(game);
    const next = game.getRoom('1,0,0');
    const road = room.townRoad!;
    let time = 0;
    let cruiser;
    for (; time < 40_000; time += 100) {
      cruiser = getTownRoadTraffic(road, time).find(
        (car) =>
          car.kind === 'police' && car.x > 23 && car.x < 25 && carForwardVector(car.angle).x > 0,
      );
      if (cruiser) break;
    }
    if (!cruiser) throw new Error('No eastbound cruiser near the seam');
    const cruiserId = cruiser.id;
    game.setFlag('timeMs', time);
    for (const location of [room, next]) {
      for (const car of game.getCars(location.id)) {
        if (car.kind !== 'police') game.removeCar(location.id, car.id);
      }
    }
    const lane = Math.floor(cruiser.y + CAR_HEIGHT_TILES / 2);
    game.placeSnakeBodyAtLocal(room.id, { x: 30, y: lane }, { x: 1, y: 0 });
    game.advanceRoadTraffic(time - 100, time);
    const townId = game.getActorSystem().getActor(roadDriverId(cruiserId))?.townId;
    if (!townId) throw new Error('No patrol jurisdiction');
    game.setFlag('custom.roadCrimeReports', { [townId]: ['one', 'two', 'three', 'four'] });
    time = tickTraffic(game, time);
    expect(game.getCars(room.id).find((car) => car.id === cruiserId)?.policeSiren).toBe(true);

    game.placeSnakeBodyAtLocal(next.id, { x: 11, y: lane }, { x: 1, y: 0 });
    let crossed = false;
    for (let i = 0; i < 85; i++) {
      const previous = game.getSaveData().roadTraffic?.active?.find((car) => car.id === cruiserId);
      time = tickTraffic(game, time);
      const present = game.getSaveData().roadTraffic?.active?.find((car) => car.id === cruiserId);
      if (present?.roomId !== next.id || !previous) continue;
      expect(present.search?.roomId).toBe(next.id);
      expect(Math.abs(present.x + defaultGameConfig.grid.cols - previous.x)).toBeLessThan(1);
      expect(game.getCars(room.id).some((car) => car.id === cruiserId)).toBe(false);
      crossed = true;
      break;
    }
    expect(crossed).toBe(true);
    expect(game.getSceneClientState().cars.find((car) => car.id === cruiserId)).toMatchObject({
      policeSiren: true,
    });
    expect(game.getSceneClientState().cars.find((car) => car.id === cruiserId)).not.toHaveProperty(
      'search',
    );
    const save = game.getSaveData();
    const restored = new SnakeGame(vehicleTestConfig, new QuestRegistry(), {});
    restored.reset();
    expect(restored.loadFromSaveData(save)).toBe(true);
    expect(restored.getSaveData().roadTraffic?.active?.find((car) => car.id === cruiserId)).toEqual(
      save.roadTraffic?.active?.find((car) => car.id === cruiserId),
    );
  });

  it('uses an armed persistent officer and preserves the stolen cruiser livery', () => {
    const game = new SnakeGame(vehicleTestConfig, new QuestRegistry(), {});
    game.reset();
    const { room, cruiser, time } = setupPoliceRoad(game);
    game.setFlag('timeMs', time);
    game.placeSnakeBodyAtLocal(
      room.id,
      { x: Math.floor(cruiser.x), y: Math.floor(cruiser.y) },
      { x: 1, y: 0 },
    );
    const vehicles = new AuthoritativeVehicles(game);
    expect(vehicles.enter(cruiser.id)).toMatchObject({ ok: true });
    const officer = game.getActorSystem().getActor(roadDriverId(cruiser.id));
    expect(officer).toMatchObject({ role: 'guard', combat: { armed: true, melee: true } });
    expect(officer?.flags.roadDriverState).toBe('stranded');
    expect(game.getFlag('law.pursuit')).toMatchObject({ wantedLevel: 2 });
    expect(game.getFlag('vehicle.active')).toMatchObject({ kind: 'police' });
    expect(vehicles.exit()).toMatchObject({ ok: true });
    expect(game.getCars(room.id).find((car) => car.id === cruiser?.id)).toMatchObject({
      kind: 'police',
    });
    expect(game.getSaveData().roadTraffic?.parked).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ car: expect.objectContaining({ kind: 'police' }) }),
      ]),
    );
  });

  it('keeps the driver mounted without a duplicate pedestrian', () => {
    const game = new SnakeGame(vehicleTestConfig, new QuestRegistry(), {});
    game.reset();
    const { room, car, time } = setupRoad(game);
    game.placeSnakeBodyAtLocal(room.id, { x: 10, y: 3 }, { x: 1, y: 0 });
    game.advanceRoadTraffic(time - 100, time);
    const driver = game.getActorSystem().getActor(roadDriverId(car.id));
    expect(driver?.flags.roadDriverState).toBe('driving');
    expect(driver?.presence?.materialized).toBe(false);
    const profiles = game.getPresentRelationshipProfilesForRoom(room.id);
    expect(profiles.some((profile) => profile.actorId === driver?.id)).toBe(false);
  });

  it('transfers a moving car to ordinary driving and parking without duplicating it on the road', () => {
    const game = new SnakeGame(vehicleTestConfig, new QuestRegistry(), {});
    game.reset();
    const { room, next, car, time } = setupRoad(game);
    game.placeSnakeBodyAtLocal(
      room.id,
      { x: Math.floor(car.x), y: Math.floor(car.y) },
      { x: 1, y: 0 },
    );
    const vehicles = new AuthoritativeVehicles(game);
    expect(vehicles.enter(car.id)).toMatchObject({ ok: true });
    const driver = game.getActorSystem().getActor(roadDriverId(car.id));
    expect(driver?.flags.roadDriverState).toBe('stranded');
    expect(driver?.presence?.materialized).toBe(true);
    expect(driver?.memory.some((memory) => memory.type === 'vehicle-carjacked')).toBe(true);
    expect(driver?.mood.fear).toBeGreaterThan(0);
    expect(vehicles.enter(car.id)).toMatchObject({ ok: false });
    expect(game.getCars(room.id).some((entry) => entry.id === car.id)).toBe(false);
    expect(game.getFlag('vehicle.active')).toMatchObject({ id: car.id, health: car.health });
    expect(vehicles.exit()).toMatchObject({ ok: true });
    const parked = game.getCars(room.id).find((entry) => entry.id === car.id);
    expect(parked).toBeDefined();
    expect(parked?.roadTraffic).toBeUndefined();
    for (let elapsed = 0; elapsed < 40000; elapsed += 1000) {
      game.setFlag('timeMs', time + elapsed);
      expect(game.getCars(next.id).some((entry) => entry.id === car.id)).toBe(false);
    }
    const save = game.getSaveData().roadTraffic;
    expect(save?.retiredIds).toContain(car.id);
    expect(save?.parked).toEqual([{ roomId: room.id, car: parked }]);
    const restored = new SnakeGame(vehicleTestConfig, new QuestRegistry(), {});
    restored.reset();
    expect(restored.loadFromSaveData(game.getSaveData())).toBe(true);
    expect(restored.getCars(room.id).find((entry) => entry.id === car.id)).toEqual(parked);
    const restoredDriver = restored.getActorSystem().getActor(roadDriverId(car.id));
    const memories = restoredDriver?.memory ?? [];
    const remembersTheft = memories.some((memory) => memory.type === 'vehicle-carjacked');
    expect(remembersTheft).toBe(true);
    restored.getRoom(next.id).townRoad = next.townRoad;
    restored.setFlag('timeMs', time + 10000);
    expect(restored.getCars(next.id).some((entry) => entry.id === car.id)).toBe(false);
  });

  it('keeps a damaged traffic car drivable and ejects its driver only upon destruction', () => {
    const game = new SnakeGame(vehicleTestConfig, new QuestRegistry(), {});
    game.reset();
    const { room, car, time } = setupRoad(game);
    const footprint = getCarCollisionCells(car);
    const occupied = game.getVehicleObstacleCells(room.id);
    expect(footprint.every((cell) => occupied.has(`${cell.x},${cell.y}`))).toBe(true);
    expect(game.damageVehiclesAt(room.id, footprint, 2)).toBe(1);
    const damaged = structuredClone(game.getCars(room.id).find((entry) => entry.id === car.id))!;
    expect(damaged).toMatchObject({
      id: car.id,
      health: car.health - 2,
      roadTraffic: true,
      owner: car.owner,
    });
    expect(game.getActorSystem().getActor(roadDriverId(car.id))?.presence?.materialized).toBe(
      false,
    );
    tickTraffic(game, time, 3);
    const driven = game.getCars(room.id).find((entry) => entry.id === car.id)!;
    expect(driven.x).not.toBe(damaged.x);
    expect(driven.health).toBe(damaged.health);
    expect(game.damageVehiclesAt(room.id, getCarCollisionCells(driven), 5)).toBe(1);
    expect(game.getCars(room.id).some((entry) => entry.id === car.id)).toBe(false);
    const driver = game.getActorSystem().getActor(roadDriverId(car.id));
    expect(driver?.health).toMatchObject({ state: 'wounded' });
    expect(driver?.memory.some((memory) => memory.type === 'vehicle-crashed')).toBe(true);
    expect(game.getSaveData().roadTraffic?.retiredIds).toContain(car.id);
  });

  it('yields for a pedestrian ahead and resumes from the same route pose', () => {
    const game = new SnakeGame(vehicleTestConfig, new QuestRegistry(), {});
    game.reset();
    const { room, car, time } = setupRoad(game);
    const center = vehicleCenter(car);
    const forward = carForwardVector(car.angle);
    const pedestrian = {
      x: Math.floor(center.x + forward.x * 3),
      y: Math.floor(center.y + forward.y * 3),
    };
    game.placeSnakeBodyAtLocal(room.id, pedestrian, { x: 1, y: 0 });
    game.advanceRoadTraffic(time - 100, time);
    const braking = structuredClone(game.getCars(room.id).find((entry) => entry.id === car.id))!;
    expect(Math.abs(braking.roadTrafficSpeed!)).toBeLessThan(car.roadTrafficSpeed!);
    const now = tickTraffic(game, time, 10);
    const stopped = structuredClone(game.getCars(room.id).find((entry) => entry.id === car.id))!;
    expect(stopped.roadTrafficSpeed).toBe(0);
    expect(game.getActorSystem().getActor(roadDriverId(car.id))?.flags.roadDriverYielding).toBe(
      true,
    );
    game.placeSnakeBodyAtLocal(room.id, { x: 10, y: 3 }, { x: 1, y: 0 });
    tickTraffic(game, now);
    const resumed = game.getCars(room.id).find((entry) => entry.id === car.id)!;
    expect(Math.abs(resumed.roadTrafficSpeed!)).toBeGreaterThan(0);
    expect(Math.hypot(resumed.x - stopped.x, resumed.y - stopped.y)).toBeLessThan(0.15);
  });

  it('lets players provide real aid and restitution without repeat rewards', async () => {
    const game = new SnakeGame(vehicleTestConfig, new QuestRegistry(), {});
    game.reset();
    const { room, car } = setupRoad(game);
    expect(game.damageVehiclesAt(room.id, getCarCollisionCells(car), 5)).toBe(1);
    const driverId = roadDriverId(car.id);
    const driver = game.getActorSystem().getActor(driverId)!;
    expect(driver.health?.state).toBe('wounded');
    game.placeSnakeBodyAtLocal(room.id, driver.presence!.position, { x: 1, y: 0 });
    game.getInventory().addItem('healing-potion', 1);
    const aid = await game.chooseActorInteraction(driverId, 'road-first-aid');
    expect(aid.ok).toBe(true);
    expect(game.getInventory().getItemCount('healing-potion')).toBe(0);
    expect(game.getActorSystem().getActor(driverId)?.health?.state).toBe('healthy');
    expect((await game.chooseActorInteraction(driverId, 'road-first-aid')).ok).toBe(false);
    const recovered = game.getActorSystem().getActor(driverId)!;
    const memories = recovered.memory;
    const remembersAid = memories.some((memory) => memory.type === 'vehicle-driver-assisted');
    expect(remembersAid).toBe(true);

    const second = new SnakeGame(vehicleTestConfig, new QuestRegistry(), {});
    second.reset();
    const trip = setupRoad(second);
    expect(second.takeCar(trip.room.id, trip.car.id)).toBe(true);
    const ownerId = roadDriverId(trip.car.id);
    const owner = second.getActorSystem().getActor(ownerId)!;
    second.placeSnakeBodyAtLocal(trip.room.id, owner.presence!.position, { x: 1, y: 0 });
    second.setScore(300);
    expect((await second.chooseActorInteraction(ownerId, 'road-restitution')).ok).toBe(true);
    expect(second.getScore()).toBe(50);
    expect((await second.chooseActorInteraction(ownerId, 'road-restitution')).ok).toBe(false);
    const pendingReports =
      second.getFlag<Record<string, Array<{ driverId: string; kind: string }>>>(
        'custom.roadCrimeReports',
      );
    expect(pendingReports?.[owner.townId!]).toContainEqual({ driverId: ownerId, kind: 'theft' });
  });

  it('damages a walking snake through the shared hazard clock', () => {
    const game = new SnakeGame(vehicleTestConfig, new QuestRegistry(), {});
    game.reset();
    const { room, car } = setupRoad(game);
    const cell = getCarCollisionCells(car)[0];
    game.placeSnakeBodyAtLocal(room.id, cell, { x: 1, y: 0 });
    game.setFlag('player.health', 3);
    game.hazardClockStep();
    expect(game.getPlayerHealth().current).toBe(2);
    game.hazardClockStep();
    expect(game.getPlayerHealth().current).toBe(2);
  });

  it('counts the speed of traffic striking a stationary player car', () => {
    const game = new SnakeGame(vehicleTestConfig, new QuestRegistry(), {});
    game.reset();
    const { room, car } = setupRoad(game);
    const parked = { ...car, id: 'stationary-driver', roomId: room.id, speed: 0 };
    game.setFlag('vehicle.active', parked);
    game.setFlag('vehicle.driving', true);
    const vehicles = new AuthoritativeVehicles(game);
    vehicles.step(100, true);
    expect(game.getFlag('vehicle.active')).toMatchObject({ health: car.health - 1 });
    expect(game.getSaveData().roadTraffic?.retiredIds).not.toContain(car.id);
    expect(game.getCars(room.id).find((entry) => entry.id === car.id)).toMatchObject({
      roadTraffic: true,
      health: car.health - 1,
    });
  });

  it('keeps a stolen cruiser and its officer while replenishing the fleet away from players', () => {
    const game = new SnakeGame(vehicleTestConfig, new QuestRegistry(), {});
    game.reset();
    const { room, cruiser, time } = setupPoliceRoad(game);
    game.placeSnakeBodyAtLocal(
      room.id,
      { x: Math.floor(cruiser.x), y: Math.floor(cruiser.y) },
      { x: 1, y: 0 },
    );
    const vehicles = new AuthoritativeVehicles(game);
    expect(vehicles.enter(cruiser.id).ok).toBe(true);
    expect(vehicles.exit().ok).toBe(true);
    const stolen = structuredClone(game.getCars(room.id).find((car) => car.id === cruiser.id))!;
    expect(stolen).toMatchObject({ activity: 'parked', owner: cruiser.owner });
    expect(stolen.fleet).toBeUndefined();
    const replacement = game.getSaveData().roadTraffic?.replacements?.[0];
    expect(replacement?.readyAt).toBe(time + 90_000);
    if (!replacement) throw new Error('Missing fleet replacement');
    tickTraffic(game, replacement.readyAt - 100);
    expect(
      game.getSaveData().roadTraffic?.active?.some((car) => car.fleet?.slotId === cruiser.id),
    ).toBe(false);
    game.placeSnakeBodyAtLocal('4,0,0', { x: 10, y: 10 }, { x: 1, y: 0 });
    tickTraffic(game, replacement.readyAt);
    tickTraffic(game, replacement.readyAt + 100);
    const replacements =
      game.getSaveData().roadTraffic?.active?.filter((car) => car.fleet?.slotId === cruiser.id) ??
      [];
    expect(replacements).toHaveLength(1);
    expect(replacements[0].id).not.toBe(cruiser.id);
    expect(replacements[0].driverActorId).not.toBe(cruiser.driverActorId);
    expect(game.getCars(room.id).find((car) => car.id === cruiser.id)).toEqual(stolen);
    expect(game.getActorSystem().getActor(roadDriverId(cruiser.id))?.health?.state).toBe('healthy');
  });
});
