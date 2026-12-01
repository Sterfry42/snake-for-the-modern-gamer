import { beforeEach, describe, expect, it, vi } from 'vitest';
import { actorIdForTownResident } from '../../actors/actorFactory.js';
import { defaultGameConfig } from '../../config/gameConfig.js';
import type { Vector2Like } from '../../core/math.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import { CAR_HEIGHT_TILES, CAR_WIDTH_TILES } from '../../vehicles/car.js';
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
  getActiveVehicleSaveData(): unknown;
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

  it('persists active vehicle state separately from parked room cars', () => {
    const scene: ActiveVehicleSceneStub = {
      activeVehicle: {
        id: 'car:test',
        roomId: '1,0,0',
        x: 4.5,
        y: 6.25,
        angle: Math.PI / 2,
        health: 3,
        speed: 7,
      },
      getActiveVehicleSaveData() {
        return this.activeVehicle;
      },
      setActiveVehicleSaveData(data: unknown) {
        this.activeVehicle = data;
      },
    };
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), scene);
    game.reset();

    const save = game.getSaveData();

    expect(save.activeVehicle).toEqual(scene.activeVehicle);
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
    totalLength: 64,
  };
  room.townRoad = road;
  const next = game.getRoom('1,0,0');
  next.layout = next.layout.map((row) => '.'.repeat(row.length));
  next.townRoad = { ...road, offset: 32 };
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
  next.townRoad = { ...road, offset: 32 };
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

describe('shared road vehicles', () => {
  it('recognizes a regional warrant, accelerates, deploys and returns to its original cruiser', async () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.reset();
    const { room, cruiser, time } = setupPoliceRoad(game);
    const officerId = roadDriverId(cruiser.id);
    game.placeSnakeBodyAtLocal(room.id, { x: 3, y: 3 }, { x: 1, y: 0 });
    game.advanceRoadTraffic(time - 100, time);
    const officer = game.getActorSystem().getActor(officerId);
    expect(officer?.presence?.materialized).toBe(false);
    const idleCruiser = game.getCars(room.id).find((car) => car.id === cruiser.id);
    expect(idleCruiser?.policeSiren).toBeUndefined();
    if (!officer?.townId) throw new Error('Patrol officer requires a jurisdiction');
    game.setFlag('custom.roadCrimeReports', {
      [officer.townId]: ['crime-1', 'crime-2', 'crime-3'],
    });

    const center = {
      x: Math.floor(cruiser.x + CAR_WIDTH_TILES / 2),
      y: Math.floor(cruiser.y + CAR_HEIGHT_TILES / 2),
    };
    const forward = carForwardVector(cruiser.angle);
    game.placeSnakeBodyAtLocal(
      room.id,
      { x: center.x + Math.round(forward.x * 6), y: center.y },
      { x: 1, y: 0 },
    );
    game.setFlag('vehicle.driving', true);
    game.advanceRoadTraffic(time - 100, time);
    expect(game.getCars(room.id).find((car) => car.id === cruiser.id)).toMatchObject({
      policeSiren: true,
      roadTrafficSpeed: 5.25,
    });
    game.setFlag('timeMs', time + 100);
    game.advanceRoadTraffic(time, time + 100);
    const chasing = game.getCars(room.id).find((car) => car.id === cruiser.id)!;
    expect(Math.abs(chasing.x - cruiser.x)).toBeCloseTo(0.525);

    game.setFlag('vehicle.driving', undefined);
    game.placeSnakeBodyAtLocal(
      room.id,
      { x: Math.floor(chasing.x + CAR_WIDTH_TILES / 2), y: center.y + (center.y < 11 ? -3 : 3) },
      { x: 1, y: 0 },
    );
    game.setFlag('timeMs', time + 200);
    game.advanceRoadTraffic(time + 100, time + 200);
    const parked = game.getCars(room.id).find((car) => car.id === cruiser.id);
    expect(parked).toMatchObject({ kind: 'police' });
    expect(parked?.roadTraffic).toBeUndefined();
    expect(game.getActorSystem().getActor(officerId)?.flags.roadDriverState).toBe('deployed');
    expect(game.getFlag('law.pursuit')).toMatchObject({
      wantedLevel: 3,
      officerIds: expect.arrayContaining([officerId]),
    });
    const save = game.getSaveData();
    const stop = save.roadTraffic?.policeStops?.[cruiser.id];
    expect(stop).toBeDefined();
    expect(save.flags?.['law.pursuit']).toBeDefined();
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
    game.setFlag('timeMs', time + 300);
    game.advanceRoadTraffic(time + 200, time + 300);
    const resumed = game.getCars(room.id).find((car) => car.id === cruiser.id);
    expect(resumed).toMatchObject({ roadTraffic: true, kind: 'police' });
    expect(resumed?.x).toBeCloseTo(parked.x);
    expect(resumed?.y).toBeCloseTo(parked.y);
    expect(game.getActorSystem().getActor(officerId)?.presence?.materialized).toBe(false);
    expect(game.getSaveData().roadTraffic?.policeStops?.[cruiser.id]).toBeUndefined();
  });

  it('uses an armed persistent officer and preserves the stolen cruiser livery', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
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
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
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
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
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
    const restored = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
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

  it('uses real car footprints and preserves damage when traffic is disabled', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.reset();
    const { room, car, time } = setupRoad(game);
    const footprint = getCarCollisionCells(car);
    const occupied = game.getVehicleObstacleCells(room.id);
    expect(footprint.every((cell) => occupied.has(`${cell.x},${cell.y}`))).toBe(true);
    expect(game.damageVehiclesAt(room.id, footprint, 2)).toBe(1);
    const driver = game.getActorSystem().getActor(roadDriverId(car.id));
    expect(driver?.health).toMatchObject({ current: 1, state: 'wounded' });
    expect(driver?.memory.some((memory) => memory.type === 'vehicle-crashed')).toBe(true);
    const parked = game.getCars(room.id).find((entry) => entry.id === car.id);
    expect(parked).toMatchObject({ id: car.id, health: car.health - 2 });
    expect(parked?.roadTraffic).toBeUndefined();
    game.setFlag('timeMs', time + 5000);
    expect(game.getCars(room.id).find((entry) => entry.id === car.id)).toEqual(parked);
    expect(game.getSaveData().roadTraffic?.retiredIds).toContain(car.id);
  });

  it('yields for a pedestrian ahead and resumes from the same route pose', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.reset();
    const { room, car, time } = setupRoad(game);
    const futureCars = getTownRoadTraffic(room.townRoad!, time + 700);
    const ahead = futureCars.find((entry) => entry.id === car.id)!;
    const occupied = new Set(getCarCollisionCells(car).map((cell) => `${cell.x},${cell.y}`));
    const futureCells = getCarCollisionCells(ahead);
    const pedestrian = futureCells.find((cell) => !occupied.has(`${cell.x},${cell.y}`))!;
    expect(pedestrian).toBeDefined();
    game.placeSnakeBodyAtLocal(room.id, pedestrian, { x: 1, y: 0 });
    game.advanceRoadTraffic(time - 100, time);
    const stopped = game.getCars(room.id).find((entry) => entry.id === car.id)!;
    expect(stopped.roadTrafficSpeed).toBe(0);
    game.setFlag('timeMs', time + 1000);
    game.advanceRoadTraffic(time, time + 1000);
    expect(game.getCars(room.id).find((entry) => entry.id === car.id)).toEqual(stopped);
    const driver = game.getActorSystem().getActor(roadDriverId(car.id));
    expect(driver?.flags.roadDriverYielding).toBe(true);
    game.placeSnakeBodyAtLocal(room.id, { x: 10, y: 3 }, { x: 1, y: 0 });
    game.setFlag('timeMs', time + 1100);
    game.advanceRoadTraffic(time + 1000, time + 1100);
    const resumed = game.getCars(room.id).find((entry) => entry.id === car.id)!;
    expect(resumed.roadTrafficSpeed).toBeGreaterThan(0);
    expect(resumed.x).toBeCloseTo(stopped.x);
    expect(resumed.y).toBeCloseTo(stopped.y);
  });

  it('lets players provide real aid and restitution without repeat rewards', async () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.reset();
    const { room, car } = setupRoad(game);
    expect(game.damageVehiclesAt(room.id, getCarCollisionCells(car), 1)).toBe(1);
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

    const second = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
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
    const pendingReports = second.getFlag<Record<string, string[]>>('custom.roadCrimeReports');
    expect(pendingReports?.[owner.townId!]).toContain(ownerId);
  });

  it('damages a walking snake through the shared hazard clock', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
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
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.reset();
    const { room, car } = setupRoad(game);
    const parked = { ...car, id: 'stationary-driver', roomId: room.id, speed: 0 };
    game.setFlag('vehicle.active', parked);
    game.setFlag('vehicle.driving', true);
    const vehicles = new AuthoritativeVehicles(game);
    vehicles.step(100, true);
    expect(game.getFlag('vehicle.active')).toMatchObject({ health: car.health - 1 });
    expect(game.getSaveData().roadTraffic?.retiredIds).toContain(car.id);
    expect(game.getCars(room.id).find((entry) => entry.id === car.id)).toMatchObject({
      health: car.health - 1,
    });
  });

  it('takes blocked traffic out of service instead of driving through a new wall', () => {
    const game = new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
    game.reset();
    const { room, car, time } = setupRoad(game);
    const cell = getCarCollisionCells(car)[0];
    const row = room.layout[cell.y];
    room.layout[cell.y] = row.slice(0, cell.x) + '#' + row.slice(cell.x + 1);
    game.advanceRoadTraffic(time - 100, time);
    const stopped = game.getCars(room.id).find((entry) => entry.id === car.id);
    expect(stopped?.roadTraffic).toBeUndefined();
    expect(game.getSaveData().roadTraffic?.retiredIds).toContain(car.id);
    if (stopped) expect(stopped.health).toBe(car.health - 1);
  });
});
