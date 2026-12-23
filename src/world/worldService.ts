import { interiorFrame, doorSide, shopBounds } from '../layers/interiorFrame.js';
import { branch, furnish } from '../bank/branch.js';
import { projectTown, type Settlement } from './settlement.js';
import { emptyChurches, restoreChurch } from '../cult/church.js';
import { placeArcaneShrine, type ArcaneShrine } from './arcaneShrine.js';
import { isStatefulRandomGenerator } from '../core/rng.js';
import type { WorldWork, WorldResult } from './WorldWork.js';
import type { GridConfig, WorldConfig } from '../config/gameConfig.js';
import type { Vector2Like } from '../core/math.js';
import type { RandomGenerator } from '../core/rng.js';
import { RoomGenerator } from './roomGenerator.js';
import { RoomSnapshotCache } from './roomSnapshotCache.js';
import type { PortalConfig, RoomSnapshot } from './types.js';
import { isChasmTile } from './chasms.js';
import { parseCoordinateRoomId } from './roomAddress.js';
import {
  getTownRoadTraffic,
  roomRoads,
  type SimulatedRoadCar,
  type FleetReplacement,
  type RoadPoliceStop,
  type RoadTrafficSaveData,
} from './townRoads.js';
import { collectRoadLinks } from './roadNetwork.js';
import { detachedCar, type ParkedCar } from '../vehicles/car.js';
import {
  cloneTownForRoom,
  type TownBuilding,
  type TownRoomKind,
  type TownStructure,
  type TownResidentPresence,
} from './town.js';
import {
  createWorldGenerationIdentity,
  type WorldGenerationIdentity,
} from './generation/worldGenerationIdentity.js';
import { maybePlaceCaveEntrance } from '../caves/caveEntrancePlacement.js';
import { generateCave, isCaveRoomId } from '../caves/caveGenerator.js';
import { parseSubworldRoomId } from './subworldAddress.js';
import type { CaveInstanceSaveData, CaveTemplateId } from '../caves/caveTypes.js';
import {
  LAYER_EXIT_TILE,
  type LayerEntrance,
  type LayerInstance,
  type LayerTemplateId,
} from '../layers/layerTypes.js';
import { generateDecorations } from './bulletTrainService.js';
import { generateTransitRooms, resolveSafeTransitExit } from './transitShared.js';
import type { BulletTrainDestination, BulletTrainJourney } from './bulletTrainTypes.js';
import { BulletTrainStructureResolver } from './generation/bulletTrainResolver.js';
import { parseRoomId } from './generation/multiRoomStructures.js';
import { createRollercoasterJourney as createCoasterJourney } from './rollercoasterService.js';
import type {
  RollercoasterDestination,
  RollercoasterJourney,
  RollercoasterTheme,
} from './rollercoasterTypes.js';
import { getDebugBus } from '../debug/debugRuntime.js';
import { assertValidRoomId } from './roomAddress.js';
import {
  createWizardTowerFloor,
  findRuinTreasure,
  ruinSiteAt,
  wizardTowerFloorDoorTiles,
} from './ruins.js';
import {
  describeDebugRoomPurpose,
  describeDebugRoomRewardTier,
  serializeRoomSnapshot,
} from '../debug/debugSerializers.js';
import { RollercoasterStructureResolver } from './generation/rollercoasterResolver.js';
import { SubwayStructureResolver } from './generation/subwayResolver.js';
import type { SubwayDestination, SubwayJourney, SubwayLine } from './subwayTypes.js';
import type { TownRoadSegment } from './townRoads.js';
import { roadPathLength, sampleRoad, townRoadCells } from './townRoads.js';

export interface PickupChanceProvider {
  getTreasureChance?: () => number;
  getPowerupChance?: () => number;
}

interface PortalIndexEntry {
  sourceRoomId: string;
  x: number;
  y: number;
}

export class WorldService {
  private static nextReplicationId = 0;
  private replicationEpoch = ++WorldService.nextReplicationId;
  get replicationId(): number {
    return this.replicationEpoch;
  }
  getRoomRevision(id: string): number {
    return this.rooms.getRevision(id);
  }
  /** Change counters for every known room; snapshots scope payloads by these. */
  getRoomRevisions(): ReadonlyMap<string, number> {
    return this.rooms.getRevisions();
  }
  getKnownRoomCount(): number {
    return this.rooms.knownSize;
  }
  getRoomCacheDiagnostics(reset = false) {
    return this.rooms.getDiagnostics(reset);
  }
  mergeReplicaRooms(rooms: readonly RoomSnapshot[]): void {
    this.replicaOnly = true;
    for (const room of rooms) this.rooms.set(room.id, room);
  }

  private replicaOnly = false;

  replaceReplicaRooms(rooms: readonly RoomSnapshot[]): void {
    this.replicaOnly = true;
    this.rooms.clear();
    for (const room of rooms) this.rooms.set(room.id, room);
  }
  private readonly rooms = new RoomSnapshotCache();
  churches = emptyChurches();
  settlements: Settlement[] = [];
  refreshSettlement(t: Settlement) {
    const ids = this.townRoomIdsByTownId.get(t.id) ?? new Set([t.root]);
    for (const id of ids) {
      const room = this.rooms.peek(id);
      if (room?.ruinedTown?.id === t.id && room.ruinedTown.role === 'inside')
        this.applySettlement(t, room);
    }
    const town = this.townsById.get(t.id);
    if (!town) return;
    for (const id of ids) {
      const room = this.rooms.peek(id);
      if (room?.layer?.townId !== t.id || !room.town) continue;
      room.town.buildings = town.buildings;
      room.town.residents = town.residents;
      room.town.residentPresences = [];
    }
  }
  private applySettlement(t: Settlement, room: RoomSnapshot) {
    for (const door of room.layerEntrances ?? [])
      if (door.townBuildingId?.startsWith('lot-')) this.layerEntrances.delete(door.id);
    const town = projectTown(t, room);
    this.townsById.set(t.id, town);
    this.registerTownRoomIndex(t.id, room.id);
    for (const door of room.layerEntrances ?? []) this.registerLayerEntrance(door);
  }
  retireLot(id: string) {
    const instance = this.layerInstances.get(id);
    if (instance) this.layerEntrances.delete(instance.entranceId);
    this.unregisterRoomIndexes(id);
    this.layerInstances.delete(id);
    this.rooms.delete(id);
  }
  private readonly visitedArcaneShrines = new Map<string, ArcaneShrine>();

  rememberArcaneShrine(roomId: string, shrine: ArcaneShrine): void {
    this.visitedArcaneShrines.set(roomId, { ...shrine });
  }

  getArcaneShrineSaveData(): Record<string, ArcaneShrine> | undefined {
    if (this.visitedArcaneShrines.size === 0) return undefined;
    return Object.fromEntries(
      [...this.visitedArcaneShrines].map(([roomId, shrine]) => [roomId, { ...shrine }]),
    );
  }

  restoreArcaneShrines(data?: Record<string, ArcaneShrine>): void {
    this.visitedArcaneShrines.clear();
    this.caveSaves.clear();
    this.secondaryCavesByRoom.clear();
    for (const [roomId, shrine] of Object.entries(data ?? {})) {
      this.rememberArcaneShrine(roomId, shrine);
      const room = this.rooms.peek(roomId);
      if (room) room.arcaneShrine = { ...shrine };
    }
  }
  private readonly retiredRoadTraffic = new Set<string>();
  private readonly roadTrafficParking = new Map<string, { roomId: string; car: ParkedCar }>();
  private readonly parkedVehicleRooms = new Map<string, Set<string>>();
  private readonly roadTrafficDelays = new Map<string, number>();
  private readonly activeRoadCars = new Map<string, SimulatedRoadCar>();
  private readonly activeRoadRooms = new Map<string, Set<string>>();
  private readonly fleetReplacements = new Map<string, FleetReplacement>();
  private readonly roadPoliceStops = new Map<string, RoadPoliceStop>();
  private readonly generator: RoomGenerator;
  private readonly rng: RandomGenerator;
  private readonly worldGenerationIdentity: WorldGenerationIdentity;
  private readonly worldSeed: string;
  private readonly generatorWorldConfig: WorldConfig;
  private readonly caveSaves = new Map<string, CaveInstanceSaveData>();
  private readonly secondaryCavesByRoom = new Map<string, Set<string>>();
  private readonly townsById = new Map<string, TownStructure>();
  private readonly connectedRoadTowns = new Map<string, Set<string>>();
  private readonly townRoomIdsByTownId = new Map<string, Set<string>>();
  private readonly incomingPortalsByDestRoomId = new Map<string, Map<string, PortalIndexEntry>>();
  private readonly layerEntrances = new Map<string, LayerEntrance>();
  private readonly layerInstances = new Map<string, LayerInstance>();
  private readonly bulletTrainResolver: BulletTrainStructureResolver;
  // private _bulletTrainPlacementsComputed = false;
  private readonly rollercoasterResolver: RollercoasterStructureResolver;
  private readonly subwayResolver: SubwayStructureResolver;

  constructor(
    private readonly grid: GridConfig,
    worldConfig: WorldConfig,
    rng: RandomGenerator,
    identity?: WorldGenerationIdentity,
    private readonly pickupChanceProvider: PickupChanceProvider = {},
  ) {
    this.generator = new RoomGenerator(grid, worldConfig, rng, identity);
    this.rng = rng;
    this.worldGenerationIdentity = identity ?? createWorldGenerationIdentity();
    this.worldSeed = this.worldGenerationIdentity.seed;
    this.generatorWorldConfig = worldConfig;
    this.bulletTrainResolver = new BulletTrainStructureResolver(this.worldGenerationIdentity, grid);
    this.rollercoasterResolver = new RollercoasterStructureResolver(
      this.worldGenerationIdentity,
      grid,
    );
    this.subwayResolver = new SubwayStructureResolver(this.worldGenerationIdentity, grid);
  }

  /** Unobserved traffic uses the route clock. A materialized car has one authoritative pose. */
  getRoadTrafficCars(room: RoomSnapshot, timeMs: number): ParkedCar[] {
    const active = this.getSimulatedRoadCarsInRoom(room.id);
    const scheduled = roomRoads(room)
      .flatMap((road) =>
        getTownRoadTraffic(road, timeMs, (id) => this.roadTrafficDelays.get(id) ?? 0),
      )
      .filter((car) => !this.retiredRoadTraffic.has(car.id) && !this.activeRoadCars.has(car.id));
    return [...active, ...scheduled];
  }

  getSimulatedRoadCarsInRoom(roomId: string): SimulatedRoadCar[] {
    return [...(this.activeRoadRooms.get(roomId) ?? [])].flatMap((id) => {
      const car = this.activeRoadCars.get(id);
      return car ? [car] : [];
    });
  }

  getSimulatedRoadCar(id: string): SimulatedRoadCar | undefined {
    return this.activeRoadCars.get(id);
  }

  getRoadFleetReplacements(): ReadonlyMap<string, FleetReplacement> {
    return this.fleetReplacements;
  }

  setSimulatedRoadCar(car: SimulatedRoadCar, previousRoomId = car.roomId): void {
    if (previousRoomId !== car.roomId) this.unindexRoadCar(previousRoomId, car.id);
    this.activeRoadCars.set(car.id, car);
    let ids = this.activeRoadRooms.get(car.roomId);
    if (!ids) this.activeRoadRooms.set(car.roomId, (ids = new Set()));
    ids.add(car.id);
  }

  private unindexRoadCar(roomId: string, id: string): void {
    const ids = this.activeRoadRooms.get(roomId);
    ids?.delete(id);
    if (ids?.size === 0) this.activeRoadRooms.delete(roomId);
  }

  removeSimulatedRoadCar(id: string): void {
    const car = this.activeRoadCars.get(id);
    if (car) this.unindexRoadCar(car.roomId, id);
    this.activeRoadCars.delete(id);
  }

  /** Suppress the original route-clock identity while its real car is elsewhere. */
  detachRoadTraffic(carId: string): void {
    this.removeSimulatedRoadCar(carId);
    this.roadTrafficDelays.delete(carId);
    this.retiredRoadTraffic.add(carId);
  }

  scheduleFleetReplacement(car: ParkedCar, depotRoomId: string, now: number): void {
    if (car.kind !== 'police' || !car.fleet) return;
    const { slotId, routeId } = car.fleet;
    const previous = this.fleetReplacements.get(slotId);
    if (previous && previous.readyAt !== Number.MAX_SAFE_INTEGER) return;
    this.fleetReplacements.set(slotId, {
      slotId,
      routeId,
      depotRoomId,
      townId: car.owner?.kind === 'town' ? car.owner.id : undefined,
      generation: (previous?.generation ?? 0) + 1,
      readyAt: now + 90_000,
    });
  }

  markFleetReplacementDispatched(replacement: FleetReplacement): void {
    this.fleetReplacements.set(replacement.slotId, {
      ...replacement,
      readyAt: Number.MAX_SAFE_INTEGER,
    });
  }

  noteCarRemoved(carId: string): void {
    const parked = this.roadTrafficParking.get(carId);
    if (parked) {
      const ids = this.parkedVehicleRooms.get(parked.roomId);
      ids?.delete(carId);
      if (ids?.size === 0) this.parkedVehicleRooms.delete(parked.roomId);
      this.roadTrafficParking.delete(carId);
    }
    this.roadPoliceStops.delete(carId);
  }

  storeRoadPoliceStop(carId: string, stop: RoadPoliceStop): void {
    this.detachRoadTraffic(carId);
    this.roadPoliceStops.set(carId, stop);
  }

  getRoadPoliceStops(): ReadonlyMap<string, RoadPoliceStop> {
    return this.roadPoliceStops;
  }

  getOwnedParkedVehicles(playerId: string): Array<{ roomId: string; car: ParkedCar }> {
    return [...this.roadTrafficParking.values()].filter(
      ({ car }) => car.owner?.kind === 'player' && car.owner.id === playerId,
    );
  }

  getParkedVehicle(carId: string): ParkedCar | undefined {
    return this.roadTrafficParking.get(carId)?.car;
  }

  getParkedCars(room: RoomSnapshot): readonly ParkedCar[] {
    const indexed = this.parkedVehicleRooms.get(room.id);
    if (!indexed?.size) return room.cars ?? [];
    const parked = [...indexed].flatMap((id) => {
      const entry = this.roadTrafficParking.get(id);
      return entry ? [entry.car] : [];
    });
    return [...(room.cars ?? []).filter((car) => !indexed.has(car.id)), ...parked];
  }

  noteCarParked(roomId: string, car: ParkedCar): void {
    const previous = this.roadTrafficParking.get(car.id);
    if (previous && previous.roomId !== roomId) {
      const ids = this.parkedVehicleRooms.get(previous.roomId);
      ids?.delete(car.id);
      if (ids?.size === 0) this.parkedVehicleRooms.delete(previous.roomId);
      const room = this.rooms.peek(previous.roomId);
      if (room?.cars) room.cars = room.cars.filter((entry) => entry.id !== car.id);
    }
    this.roadTrafficParking.set(car.id, { roomId, car });
    let ids = this.parkedVehicleRooms.get(roomId);
    if (!ids) this.parkedVehicleRooms.set(roomId, (ids = new Set()));
    ids.add(car.id);
  }

  private restoreParkedVehicles(room: RoomSnapshot): void {
    for (const id of this.parkedVehicleRooms.get(room.id) ?? []) {
      const entry = this.roadTrafficParking.get(id);
      if (!entry) continue;
      room.cars = [...(room.cars ?? []).filter((car) => car.id !== id), entry.car];
    }
  }

  getRoadTrafficSaveData(): RoadTrafficSaveData {
    const parked = [...this.roadTrafficParking.values()].map(({ roomId, car }) => ({
      roomId,
      car: detachedCar(car),
    }));
    return {
      retiredIds: [...this.retiredRoadTraffic].sort(),
      parked,
      delaysMs: Object.fromEntries(this.roadTrafficDelays),
      active: [...this.activeRoadCars.values()].map((car) => structuredClone(car)),
      replacements: [...this.fleetReplacements.values()].map((replacement) => ({ ...replacement })),
      ...(this.roadPoliceStops.size
        ? { policeStops: Object.fromEntries(this.roadPoliceStops) }
        : {}),
    };
  }

  restoreRoadTraffic(data?: RoadTrafficSaveData): void {
    this.retiredRoadTraffic.clear();
    this.roadTrafficParking.clear();
    this.parkedVehicleRooms.clear();
    this.roadTrafficDelays.clear();
    this.activeRoadCars.clear();
    this.activeRoadRooms.clear();
    this.fleetReplacements.clear();
    this.roadPoliceStops.clear();
    for (const id of data?.retiredIds ?? []) this.retiredRoadTraffic.add(id);
    for (const [id, delay] of Object.entries(data?.delaysMs ?? {})) {
      if (Number.isFinite(delay) && delay !== 0 && !this.retiredRoadTraffic.has(id)) {
        this.roadTrafficDelays.set(id, delay);
      }
    }
    for (const car of data?.active ?? []) {
      if (car.health > 0 && car.fleet && car.driver?.kind === 'actor') {
        this.setSimulatedRoadCar(structuredClone(car));
      }
    }
    for (const replacement of data?.replacements ?? []) {
      this.fleetReplacements.set(replacement.slotId, { ...replacement });
    }
    for (const { roomId, car } of data?.parked ?? []) {
      if (car.health <= 0) continue;
      const room = this.getRoom(roomId);
      const parked = detachedCar(car);
      room.cars = [...(room.cars ?? []).filter((entry) => entry.id !== car.id), parked];
      this.noteCarParked(roomId, parked);
      const stop = data?.policeStops?.[car.id];
      if (
        car.kind === 'police' &&
        stop?.roomId === roomId &&
        Number.isFinite(stop.returnPosition?.x) &&
        Number.isFinite(stop.returnPosition?.y)
      ) {
        this.roadPoliceStops.set(car.id, stop);
      }
    }
  }

  getRegionalRoadLinks(townId: string, maxHops: number): ReadonlyArray<readonly [string, string]> {
    const links: Array<readonly [string, string]> = [];
    let frontier = new Set([townId]);
    const visited = new Set(frontier);
    for (let hop = 0; hop < maxHops && frontier.size > 0; hop++) {
      const next = new Set<string>();
      for (const from of frontier) {
        for (const to of this.connectedRoadTowns.get(from) ?? []) {
          if (visited.has(to)) continue;
          links.push([from, to]);
          next.add(to);
        }
      }
      for (const to of next) visited.add(to);
      frontier = next;
    }
    return links;
  }

  getVehicleTransitions(roomId: string) {
    return this.generator.getVehicleTransitions(roomId);
  }

  getWorldGenerationIdentity(): WorldGenerationIdentity {
    return this.worldGenerationIdentity;
  }

  getCachedRoomCount(): number {
    return this.rooms.size;
  }

  hasCachedRoom(roomId: string): boolean {
    return this.rooms.has(roomId);
  }

  peekCachedRoom(roomId: string): RoomSnapshot | undefined {
    return this.rooms.peek(roomId);
  }

  getRoomBackgroundColor(roomId: string): number {
    return this.rooms.peek(roomId)?.backgroundColor ?? this.generator.getBackgroundColor(roomId);
  }

  getCachedRoomIds(): string[] {
    return [...this.rooms.keys()];
  }

  private readonly preparedTerrain = new Map<
    string,
    {
      state: number;
      ready?: Extract<WorldResult, { kind: 'room' }>;
    }
  >();

  prefetchTerrain(roomId: string, work: WorldWork): void {
    if (
      !work.canAccept() ||
      this.rooms.has(roomId) ||
      this.preparedTerrain.has(roomId) ||
      !isStatefulRandomGenerator(this.rng)
    )
      return;
    if (this.preparedTerrain.size >= 24) {
      const oldest = this.preparedTerrain.keys().next().value;
      if (oldest !== undefined) this.preparedTerrain.delete(oldest);
    }
    const state = this.rng.getState();
    const item: { state: number; ready?: Extract<WorldResult, { kind: 'room' }> } = { state };
    if (
      work.request(
        {
          kind: 'room',
          id: roomId,
          grid: this.grid,
          config: this.generatorWorldConfig,
          identity: this.worldGenerationIdentity,
          rngState: state,
        },
        (result) => {
          if (this.preparedTerrain.get(roomId) !== item) return;
          if (result?.kind === 'room') item.ready = result;
          else this.preparedTerrain.delete(roomId);
        },
      )
    )
      this.preparedTerrain.set(roomId, item);
  }

  private generateTerrain(roomId: string): RoomSnapshot {
    const prepared = this.preparedTerrain.get(roomId);
    this.preparedTerrain.delete(roomId);
    if (
      prepared?.ready &&
      isStatefulRandomGenerator(this.rng) &&
      (prepared.state === prepared.ready.rngState || this.rng.getState() === prepared.state)
    ) {
      if (prepared.state !== prepared.ready.rngState) this.rng.setState(prepared.ready.rngState);
      return prepared.ready.room;
    }
    return this.generator.generate(roomId);
  }

  getTownDistrictRoom(roomId: string): RoomSnapshot | undefined {
    const cached = this.rooms.peek(roomId);
    if (cached) return cached.town ? cached : undefined;
    if (this.replicaOnly || !this.generator.hasTownDistrict(roomId)) return undefined;
    const room = this.getRoom(roomId);
    return room.town ? room : undefined;
  }

  getRoom(roomId: string): RoomSnapshot {
    assertValidRoomId(roomId);
    if (this.replicaOnly && !this.rooms.has(roomId))
      throw new Error(`Room ${roomId} is not in the authoritative snapshot`);
    if (!this.rooms.has(roomId)) {
      const debug = getDebugBus();
      debug?.emit({
        type: 'room.generation_started',
        category: 'generation',
        verbosity: 'normal',
        roomId,
        data: {
          roomId,
          seed: this.worldSeed,
          generationReason: this.getRoomGenerationReason(roomId),
          worldGenerationIdentity: this.worldGenerationIdentity,
        },
      });
      const generationStartedAt = performance.now();
      const subworld = parseSubworldRoomId(roomId);
      if (subworld) {
        let generated: RoomSnapshot;
        if (roomId.startsWith('layer:')) {
          const instance = this.layerInstances.get(roomId);
          if (!instance) {
            throw new Error(
              `Unknown layer room "${roomId}". Layer rooms must be entered through a registered LayerEntrance.`,
            );
          }
          generated = this.createLayerRoom(instance);
        } else {
          const save = this.caveSaves.get(subworld.instanceId);
          const parsed = parseCaveRoomId(subworld.instanceId, save?.templateId);
          generated = generateCave({
            caveId: roomId,
            parentRoomId: parsed.parentRoomId,
            templateId: parsed.templateId,
            grid: this.grid,
            worldSeed: this.worldSeed,
            returnPosition: { x: Math.floor(this.grid.cols / 2), y: this.grid.rows - 3 },
            save,
          }).room;
        }
        const room = this.rooms.prepare(generated);
        for (const entrance of room.layerEntrances ?? []) {
          this.registerLayerEntrance(entrance);
        }
        this.restoreParkedVehicles(room);
        this.rooms.set(roomId, room);
        this.registerRoomIndexes(room);
        this.emitRoomGeneratedDebug(room, performance.now() - generationStartedAt);
        return room;
      }
      const room = this.rooms.prepare(this.generateTerrain(roomId));
      for (const entrance of room.layerEntrances ?? []) {
        this.registerLayerEntrance(entrance);
      }
      this.restoreParkedVehicles(room);
      this.rooms.set(roomId, room);
      this.registerRoomIndexes(room);
      this.addReciprocalPortalsFromExistingRooms(room);
      const suppressPickupSpawns = Boolean(room.town || room.townPerimeter);
      // Authored ruin caches use the existing chest lifecycle.
      room.treasure ??= findRuinTreasure(room);
      // Small chance to spawn a treasure chest in new rooms
      if (
        !room.treasure &&
        !suppressPickupSpawns &&
        this.rng() < (this.pickupChanceProvider.getTreasureChance?.() ?? 0.1)
      ) {
        const underwater = this.rng() < 0.18;
        const spot = underwater
          ? (this.findRandomWaterSpot(room) ?? this.findRandomEmptySpot(room))
          : this.findRandomEmptySpot(room);
        if (spot) {
          room.treasure = spot;
        }
      }
      // Powerups: 10% chance to spawn in new rooms
      if (
        !suppressPickupSpawns &&
        this.rng() < (this.pickupChanceProvider.getPowerupChance?.() ?? 0.1)
      ) {
        const spot = this.findRandomEmptySpot(room);
        if (spot) {
          const roll = this.rng();
          const kind: 'phase' | 'smite' = roll < 0.4 ? 'phase' : 'smite';
          room.powerup = { x: spot.x, y: spot.y, kind };
        }
      }
      maybePlaceCaveEntrance({
        room,
        grid: this.grid,
        worldConfig: this.generatorWorldConfig,
        worldSeed: this.worldSeed,
      });
      for (const entrance of room.caveEntrances ?? []) {
        const legacyId = entrance.caveId.replace(/:track$/, '');
        const saved = this.caveSaves.get(legacyId) ?? this.caveSaves.get(`${legacyId}:track`);
        if (saved) {
          entrance.caveId = saved.id;
          entrance.templateId = saved.templateId;
          entrance.collapsed = saved.state === 'collapsed';
        }
      }
      for (const id of this.secondaryCavesByRoom.get(room.id) ?? []) {
        const save = this.caveSaves.get(id);
        if (save) this.applySecondaryCaveEntrance(room, save);
      }
      // Register Jade Peak rooms for bullet train destination pool
      if (room.biomeId === 'jade-peak-province') {
        this.bulletTrainResolver.registerJadePeakRoom(roomId);
      }

      // Stamp bullet train station if this room has a pre-assigned placement
      this.stampBulletTrainStation(room);

      // Register rooms for rollercoaster destinations (most rooms are eligible)
      this.rollercoasterResolver.registerStationableRoom(roomId);

      // Stamp rollercoaster station if this room has a pre-assigned placement
      this.stampRollercoasterStation(room);

      // Subways run along the roadway: only rooms with a regional road
      // can host an entrance or be reached by one.
      if (room.townRoads?.length) this.subwayResolver.registerRoadRoom(room.id);
      this.stampSubwayStation(room);

      this.addReciprocalPortalsForRoom(room);
      const savedShrine = this.visitedArcaneShrines.get(room.id);
      const shrine = savedShrine ? { ...savedShrine } : placeArcaneShrine(room, this.worldSeed);
      if (shrine) {
        room.arcaneShrine = shrine;
        const overlaps = (point: Vector2Like | undefined) =>
          point && Math.abs(point.x - shrine.x) <= 1 && Math.abs(point.y - shrine.y) <= 1;
        if (overlaps(room.treasure)) room.treasure = this.findRandomEmptySpot(room) ?? undefined;
        if (room.powerup && overlaps(room.powerup)) {
          const spot = this.findRandomEmptySpot(room);
          room.powerup = spot ? { ...spot, kind: room.powerup.kind } : undefined;
        }
      }
      if (room.chasm) {
        const address = parseCoordinateRoomId(roomId);
        if (address) {
          const below = this.getRoom(`${address.x},${address.y},${address.z - 1}`);
          room.chasm.preview = {
            layout: [...below.layout],
            backgroundColor: below.backgroundColor,
            wallColor: below.wallColor,
          };
        }
      }
      this.emitRoomGeneratedDebug(room, performance.now() - generationStartedAt);
    }
    const result = this.rooms.get(roomId)!;
    if (!this.replicaOnly && result.ruinedTown?.role === 'inside' && !result.town) {
      const t = this.settlements.find((s) => s.id === result.ruinedTown?.id);
      if (t) this.applySettlement(t, result);
    }
    if (this.churches.cult?.roomId === roomId) restoreChurch(result, this.churches.cult);
    return result;
  }

  private emitRoomGeneratedDebug(room: RoomSnapshot, durationMs: number): void {
    const debug = getDebugBus();
    debug?.emit({
      type: 'room.generated',
      category: 'room',
      verbosity: 'normal',
      roomId: room.id,
      data: {
        roomId: room.id,
        seed: this.worldSeed,
        biome: room.biomeId,
        archetypeId: room.archetypeId,
        generationReason: this.getRoomGenerationReason(room.id),
        roomPurpose: describeDebugRoomPurpose(room),
        rewardTier: describeDebugRoomRewardTier(room),
        durationMs,
        width: room.layout[0]?.length ?? 0,
        height: room.layout.length,
        exits:
          room.portals.length +
          (room.caveEntrances?.length ?? 0) +
          (room.layerEntrances?.length ?? 0),
      },
    });
    debug?.emitLazy(
      {
        type: 'room.generated',
        category: 'room',
        verbosity: 'verbose',
        roomId: room.id,
      },
      () => ({
        townId: room.town?.id,
        townBuildings: room.town?.buildings.map(({ kind, roomId, door }) => ({
          kind,
          roomId,
          door,
        })),
        ...serializeRoomSnapshot(room, {
          seed: this.worldSeed,
          durationMs,
          identity: this.worldGenerationIdentity as unknown as Record<string, unknown>,
        }),
      }),
    );
  }

  private getRoomGenerationReason(roomId: string): string {
    if (roomId.startsWith('layer:')) return 'layer-room-request';
    if (isCaveRoomId(roomId)) return 'cave-room-request';
    return 'coordinate-room-request';
  }

  setApple(roomId: string, position: Vector2Like | undefined): void {
    const room = this.getRoom(roomId);
    if (position) {
      room.apple = { x: position.x, y: position.y };
    } else {
      delete room.apple;
    }
  }

  setTreasure(roomId: string, position: Vector2Like | undefined): void {
    const room = this.getRoom(roomId);
    if (position) {
      room.treasure = { x: position.x, y: position.y };
    } else {
      delete room.treasure;
    }
  }

  setPowerup(
    roomId: string,
    powerup: { x: number; y: number; kind: 'phase' | 'smite' | 'gun' } | undefined,
  ): void {
    const room = this.getRoom(roomId);
    if (powerup) {
      room.powerup = { x: powerup.x, y: powerup.y, kind: powerup.kind };
    } else {
      delete room.powerup;
    }
  }

  hasPowerupAt(
    roomId: string,
    x: number,
    y: number,
  ): { present: boolean; kind?: 'phase' | 'smite' | 'gun' } {
    const room = this.getRoom(roomId);
    if (room.powerup && room.powerup.x === x && room.powerup.y === y) {
      return { present: true, kind: room.powerup.kind };
    }
    return { present: false };
  }

  hasTreasureAt(roomId: string, x: number, y: number): boolean {
    const room = this.getRoom(roomId);
    return !!room.treasure && room.treasure.x === x && room.treasure.y === y;
  }

  clear(): void {
    this.replicationEpoch = ++WorldService.nextReplicationId;
    this.churches = emptyChurches();
    this.settlements = [];
    this.townsById.clear();
    this.rooms.clear();
    this.visitedArcaneShrines.clear();
    this.retiredRoadTraffic.clear();
    this.roadTrafficParking.clear();
    this.parkedVehicleRooms.clear();
    this.roadTrafficDelays.clear();
    this.activeRoadCars.clear();
    this.activeRoadRooms.clear();
    this.fleetReplacements.clear();
    this.roadPoliceStops.clear();
    this.townRoomIdsByTownId.clear();
    this.connectedRoadTowns.clear();
    this.incomingPortalsByDestRoomId.clear();
    this.bulletTrainResolver.clear();
    this.rollercoasterResolver.clear();
    this.subwayResolver.clear();
  }

  setCaveSave(save: CaveInstanceSaveData): void {
    const previous = this.caveSaves.get(save.id);
    this.caveSaves.set(save.id, { ...save });
    // Discovering a room must not evict/rebuild the entrance chamber or its live contents.
    const contentChanged =
      !previous ||
      previous.templateId !== save.templateId ||
      previous.rewardClaimed !== save.rewardClaimed ||
      previous.collectedItemIds.length !== save.collectedItemIds.length ||
      previous.killedEnemyIds.length !== save.killedEnemyIds.length;
    if (contentChanged && this.rooms.has(save.id)) {
      this.unregisterRoomIndexes(save.id);
      this.rooms.delete(save.id);
    } else {
      const root = this.rooms.peek(save.id);
      if (root?.cave) root.cave.state = save.state;
    }
    if (
      previous?.secondaryEntrance &&
      previous.secondaryEntrance.roomId !== save.secondaryEntrance?.roomId
    ) {
      const oldRoom = previous.secondaryEntrance.roomId;
      this.secondaryCavesByRoom.get(oldRoom)?.delete(save.id);
      if (!this.secondaryCavesByRoom.get(oldRoom)?.size) this.secondaryCavesByRoom.delete(oldRoom);
    }
    if (save.secondaryEntrance) {
      const id = save.secondaryEntrance.roomId;
      const entries = this.secondaryCavesByRoom.get(id) ?? new Set<string>();
      entries.add(save.id);
      this.secondaryCavesByRoom.set(id, entries);
    }
    const secondary = save.secondaryEntrance && this.rooms.peek(save.secondaryEntrance.roomId);
    if (secondary) this.applySecondaryCaveEntrance(secondary, save);
    const parent = this.rooms.get(save.parentRoomId);
    const entrance = parent?.caveEntrances?.find((entry) => entry.caveId === save.id);
    if (entrance) {
      entrance.collapsed = save.state === 'collapsed';
      entrance.templateId = save.templateId;
    }
  }

  private applySecondaryCaveEntrance(room: RoomSnapshot, save: CaveInstanceSaveData): void {
    const entry = save.secondaryEntrance;
    if (!entry || entry.roomId !== room.id) return;
    const { x, y } = entry.position;
    if (!room.layout[y] || x < 0 || x >= room.layout[y]!.length) return;
    if (
      room.caveEntrances?.some(
        (candidate) =>
          candidate.caveId === save.id &&
          candidate.entryRoomId === entry.entryRoomId &&
          candidate.x === x &&
          candidate.y === y,
      ) &&
      room.layout[y]?.[x] === 'V'
    )
      return;
    room.caveEntrances = (room.caveEntrances ?? []).filter(
      (candidate) => candidate.caveId !== save.id,
    );
    room.caveEntrances.push({
      id: `${save.id}:secondary`,
      caveId: save.id,
      x,
      y,
      templateId: save.templateId,
      collapsed: false,
      entryRoomId: entry.entryRoomId,
    });
    room.layout[y] = room.layout[y]!.slice(0, x) + 'V' + room.layout[y]!.slice(x + 1);
  }

  getCaveSave(caveId: string): CaveInstanceSaveData | undefined {
    const save = this.caveSaves.get(caveId);
    return save ? { ...save } : undefined;
  }

  snapshot(): Map<string, RoomSnapshot> {
    return new Map(this.rooms);
  }

  restoreAuthoritativeRooms(rooms: readonly RoomSnapshot[]): void {
    if (this.replicaOnly) throw new Error('Cannot restore authority rooms into a client replica');
    this.clear();
    for (const data of rooms) {
      const room = this.rooms.prepare(data);
      this.rooms.set(room.id, room);
      this.registerRoomIndexes(room);
      for (const entrance of room.layerEntrances ?? []) this.registerLayerEntrance(entrance);
    }
  }

  getTownById(townId: string): TownStructure | undefined {
    const town = this.townsById.get(townId);
    return town ? { ...town } : undefined;
  }

  registerLayerEntrance(entrance: LayerEntrance): void {
    this.layerEntrances.set(entrance.id, {
      ...entrance,
      returnPosition: { ...entrance.returnPosition },
    });
  }

  getLayerEntrance(entranceId: string): LayerEntrance | undefined {
    const entrance = this.layerEntrances.get(entranceId);
    return entrance ? { ...entrance, returnPosition: { ...entrance.returnPosition } } : undefined;
  }

  getLayerEntranceByLayerId(layerId: string): LayerEntrance | undefined {
    for (const entrance of this.layerEntrances.values()) {
      if (entrance.layerId === layerId) {
        return { ...entrance, returnPosition: { ...entrance.returnPosition } };
      }
    }
    return undefined;
  }

  getLayerInstance(layerId: string): LayerInstance | undefined {
    const instance = this.layerInstances.get(layerId);
    return instance ? cloneLayerInstance(instance) : undefined;
  }

  getLayerInstances(): LayerInstance[] {
    return [...this.layerInstances.values()].map((instance) => cloneLayerInstance(instance));
  }

  restoreLayerInstances(instances: readonly LayerInstance[] | undefined): void {
    if (!instances) {
      return;
    }
    for (const instance of instances) {
      // Old checkpoints recorded one occupant's active/completed state for the entire building.
      const room = this.rooms.peek(instance.id);
      const exit =
        room?.layer?.exit ??
        (instance.kind === 'ruinInterior'
          ? wizardTowerFloorDoorTiles(this.grid).exit
          : townInteriorDoorTiles(instance.templateId, this.grid, instance.doorSide).exit);
      const spawn =
        instance.kind === 'townInterior' && instance.doorSide
          ? townInteriorDoorTiles(instance.templateId, this.grid, instance.doorSide).spawn
          : { x: exit.x, y: exit.y - 1 };
      const state = instance.state === 'locked' ? 'locked' : 'available';
      const restored = cloneLayerInstance({ ...instance, exit, spawn, state });
      this.layerInstances.set(instance.id, restored);
      if (room?.layer) {
        if (room.layer.state !== state) room.layer.state = state;
        if (room.layer.spawn.x !== spawn.x || room.layer.spawn.y !== spawn.y)
          room.layer.spawn = { ...spawn };
      }
    }
  }

  ensureLayerInstance(entrance: LayerEntrance): LayerInstance {
    this.registerLayerEntrance(entrance);
    const existing = this.layerInstances.get(entrance.layerId);
    if (existing) {
      return cloneLayerInstance(existing);
    }
    const instance = this.createLayerInstance(entrance);
    this.layerInstances.set(instance.id, instance);
    return cloneLayerInstance(instance);
  }

  updateTown(town: TownStructure): void {
    this.townsById.set(town.id, town);
    let roomIds = this.townRoomIdsByTownId.get(town.id);
    if (!roomIds) {
      roomIds = new Set<string>();
      for (const [roomId, room] of this.rooms) {
        if (room.town?.id === town.id || room.layer?.townId === town.id) {
          roomIds.add(roomId);
        }
      }
      this.townRoomIdsByTownId.set(town.id, roomIds);
    }
    for (const roomId of roomIds) {
      const room = this.rooms.get(roomId);
      if (!room) {
        continue;
      }
      const interiorDistrict: TownRoomKind | undefined =
        room.layer?.kind === 'townInterior' &&
        room.layer.townId === town.id &&
        room.town?.id === town.id
          ? townDistrictForInteriorTemplate(room.layer.templateId)
          : undefined;
      const districtKind = town.districtByRoomId[roomId] ?? interiorDistrict;
      if (room.town?.id === town.id && districtKind) {
        const townForRoom =
          interiorDistrict && !town.districtByRoomId[roomId]
            ? {
                ...town,
                districtByRoomId: { ...town.districtByRoomId, [roomId]: interiorDistrict },
                physicalRoomIds: town.physicalRoomIds.includes(roomId)
                  ? town.physicalRoomIds
                  : [...town.physicalRoomIds, roomId],
              }
            : town;
        const positionedResidents = room.town.residents;
        const roomCenter = room.town.center;
        const roomSafeArea = room.town.safeArea;
        const roomLanterns = room.town.lanterns;
        const roomPresences = room.town.residentPresences;
        const next = cloneTownForRoom(townForRoom, roomId, districtKind);
        next.center = { ...roomCenter };
        next.safeArea = { ...roomSafeArea };
        next.lanterns = roomLanterns.map((lantern) => ({ ...lantern }));
        next.residentPresences = roomPresences?.map((presence) => ({ ...presence }));
        next.residents = next.residents.map((resident) => {
          const positioned = positionedResidents.find((entry) => entry.id === resident.id);
          return positioned ? { ...resident, x: positioned.x, y: positioned.y } : resident;
        });
        const positionedShopkeeper = positionedResidents.find(
          (resident) => resident.id === next.shopkeeper.id,
        );
        next.shopkeeper = positionedShopkeeper
          ? { ...next.shopkeeper, x: positionedShopkeeper.x, y: positionedShopkeeper.y }
          : next.shopkeeper;
        room.town = next;
      }
    }
  }

  private createLayerInstance(entrance: LayerEntrance): LayerInstance {
    const { spawn, exit } =
      entrance.kind === 'ruinInterior'
        ? wizardTowerFloorDoorTiles(this.grid)
        : townInteriorDoorTiles(entrance.templateId, this.grid, doorSide(entrance));
    return {
      id: entrance.layerId,
      doorSide: doorSide(entrance),
      kind: entrance.kind,
      parentRoomId: entrance.parentRoomId,
      entranceId: entrance.id,
      templateId: entrance.templateId,
      seed: `${this.worldSeed}:${entrance.id}`,
      state: 'available',
      spawn,
      exit,
      returnPosition: { ...entrance.returnPosition },
      displayName: entrance.displayName,
      doorLabel: entrance.doorLabel,
      townBuildingId: entrance.townBuildingId,
      ownerResidentId: entrance.ownerResidentId,
      ownerResidentRole: entrance.ownerResidentRole,
      doorKind: entrance.doorKind,
      publicAccess: entrance.publicAccess,
      crimeOnEntry: entrance.crimeOnEntry,
      zones: [
        {
          id: `${entrance.layerId}:main`,
          templateId: entrance.templateId,
          localCoord: { x: 0, y: 0 },
        },
      ],
      boundaryMode: 'solidWalls',
      townId:
        entrance.kind === 'townInterior'
          ? this.parseTownIdFromLayerId(entrance.layerId)
          : undefined,
      tags: [entrance.kind, entrance.templateId],
    };
  }

  private createLayerRoom(instance: LayerInstance): RoomSnapshot {
    if (instance.kind === 'townInterior') {
      return this.createTownInteriorLayerRoom(instance);
    }
    if (instance.kind === 'ruinInterior') {
      return createWizardTowerFloor(instance, this.getRoom(instance.parentRoomId), this.grid);
    }
    throw new Error(`Unsupported layer template "${instance.kind}:${instance.templateId}".`);
  }

  private createTownInteriorLayerRoom(instance: LayerInstance): RoomSnapshot {
    const town = instance.townId ? this.townsById.get(instance.townId) : undefined;
    const building = town?.buildings.find((entry) => entry.id === instance.townBuildingId);
    const districtKind = townDistrictForInteriorTemplate(instance.templateId);
    if (!districtKind) {
      throw new Error(`Unsupported layer template "${instance.kind}:${instance.templateId}".`);
    }
    const roomTown = town
      ? cloneTownForRoom(
          {
            ...town,
            districtByRoomId: {
              ...town.districtByRoomId,
              [instance.id]: districtKind,
            },
            physicalRoomIds: town.physicalRoomIds.includes(instance.id)
              ? town.physicalRoomIds
              : [...town.physicalRoomIds, instance.id],
          },
          instance.id,
          districtKind,
        )
      : undefined;
    const palette = townInteriorPalette(
      instance.templateId,
      instance.templateId === 'homestead'
        ? instance.displayName
        : (building?.interiorTitle ?? instance.displayName),
    );
    const actual = townInteriorBounds(instance.templateId, this.grid.cols, this.grid.rows);
    const { point, door, source: bounds } = interiorFrame(actual, instance.doorSide);
    const centerX = door.x,
      centerY =
        instance.doorSide === 'west' || instance.doorSide === 'east'
          ? bounds.top + Math.floor(bounds.height / 2)
          : Math.floor(this.grid.rows / 2);
    const rows = Array.from({ length: this.grid.rows }, () => '#'.repeat(this.grid.cols));
    const setTile = (cx: number, cy: number, tile: string): void => {
      const { x, y } = point({ x: cx, y: cy });
      const row = rows[y];
      if (!row || x < 0 || x >= row.length) return;
      rows[y] = row.substring(0, x) + tile + row.substring(x + 1);
    };
    const fillTile = (left: number, top: number, width: number, height: number, tile: string) => {
      for (let y = top; y < top + height; y += 1) {
        for (let x = left; x < left + width; x += 1) {
          setTile(x, y, tile);
        }
      }
    };
    fillTile(bounds.left, bounds.top, bounds.width, bounds.height, 'W');
    for (let x = bounds.left; x < bounds.left + bounds.width; x += 1) {
      setTile(x, bounds.top, '#');
      setTile(x, bounds.top + bounds.height - 1, '#');
    }
    for (let y = bounds.top; y < bounds.top + bounds.height; y += 1) {
      setTile(bounds.left, y, '#');
      setTile(bounds.left + bounds.width - 1, y, '#');
    }
    const exit = door;
    setTile(exit.x, exit.y, LAYER_EXIT_TILE);
    setTile(exit.x - 1, exit.y, 'W');
    setTile(exit.x + 1, exit.y, 'W');
    setTile(exit.x - 1, exit.y - 1, 'W');
    setTile(exit.x, exit.y - 1, 'W');
    setTile(exit.x + 1, exit.y - 1, 'W');
    setTile(exit.x, exit.y - 2, 'W');
    stampTownInteriorTemplate(instance.templateId, setTile, fillTile, bounds, centerX, centerY);
    if (roomTown) {
      const interiorResidents = townInteriorResidentsForBuilding(roomTown, instance, building);
      const residentPositions = townInteriorResidentPositions(instance.templateId, bounds);
      const residentPresences: TownResidentPresence[] = [];
      roomTown.residents = roomTown.residents.map((resident) => {
        const index = interiorResidents.findIndex((entry) => entry.id === resident.id);
        if (index < 0) {
          return resident;
        }
        const position = residentPositions[index % residentPositions.length] ?? {
          x: bounds.left + Math.floor(bounds.width / 2),
          y: bounds.top + Math.floor(bounds.height / 2),
        };
        setTile(position.x, position.y, 'G');
        const { x, y } = point(position);
        residentPresences.push({
          residentId: resident.id,
          roomId: instance.id,
          x,
          y,
          source: 'interior',
          role: resident.role,
        });
        return {
          ...resident,
          x,
          y,
          workRoomId: instance.id,
        };
      });
      roomTown.residentPresences = residentPresences;
    }
    return {
      id: instance.id,
      layout: rows,
      bank: instance.templateId === 'bank' ? branch(actual, instance.doorSide) : undefined,
      portals: [],
      layer: cloneLayerInstance(instance),
      biomeId: town?.biomeId ?? 'verdigris-basin',
      biomeTitle: palette.title,
      backgroundColor: palette.backgroundColor,
      wallColor: palette.wallColor,
      wallOutlineColor: palette.wallOutlineColor,
      town: roomTown,
    };
  }

  private parseTownIdFromLayerId(layerId: string): string | undefined {
    const parts = layerId.split(':');
    if (parts[0] !== 'layer' || parts[1] !== 'townInterior') {
      return undefined;
    }
    const template = parts[parts.length - 1] as LayerTemplateId | undefined;
    if (!template || !townDistrictForInteriorTemplate(template)) {
      return undefined;
    }
    const townParts = parts.slice(2, -1);
    for (let length = townParts.length; length > 0; length -= 1) {
      const candidate = townParts.slice(0, length).join(':');
      if (this.townsById.has(candidate)) {
        return candidate;
      }
    }
    const townId = townParts.join(':');
    return townId || undefined;
  }

  private registerRoomIndexes(room: RoomSnapshot): void {
    if (room.ruinedTown?.role === 'inside') this.registerTownRoomIndex(room.ruinedTown.id, room.id);
    for (const [a, b] of collectRoadLinks([room])) {
      if (!this.connectedRoadTowns.has(a)) this.connectedRoadTowns.set(a, new Set());
      if (!this.connectedRoadTowns.has(b)) this.connectedRoadTowns.set(b, new Set());
      this.connectedRoadTowns.get(a)?.add(b);
      this.connectedRoadTowns.get(b)?.add(a);
    }
    if (room.town) {
      this.townsById.set(room.town.id, room.town);
      this.registerTownRoomIndex(room.town.id, room.id);
    } else if (room.layer?.townId) {
      this.registerTownRoomIndex(room.layer.townId, room.id);
    }
    for (const portal of room.portals) {
      this.registerPortalIndex(room.id, portal);
    }
  }

  private unregisterRoomIndexes(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (!room) {
      return;
    }
    if (room.town) {
      this.townRoomIdsByTownId.get(room.town.id)?.delete(roomId);
    }
    if (room.layer?.townId) {
      this.townRoomIdsByTownId.get(room.layer.townId)?.delete(roomId);
    }
    for (const portal of room.portals) {
      this.unregisterPortalIndex(room.id, portal);
    }
  }

  private registerTownRoomIndex(townId: string, roomId: string): void {
    const roomIds = this.townRoomIdsByTownId.get(townId);
    if (roomIds) {
      roomIds.add(roomId);
    } else {
      this.townRoomIdsByTownId.set(townId, new Set([roomId]));
    }
  }

  private registerPortalIndex(sourceRoomId: string, portal: PortalConfig): void {
    this.unregisterPortalIndex(sourceRoomId, portal);
    const entries =
      this.incomingPortalsByDestRoomId.get(portal.destRoomId) ??
      new Map<string, PortalIndexEntry>();
    entries.set(this.portalIndexKey(sourceRoomId, portal), {
      sourceRoomId,
      x: portal.x,
      y: portal.y,
    });
    this.incomingPortalsByDestRoomId.set(portal.destRoomId, entries);
  }

  private unregisterPortalIndex(sourceRoomId: string, portal: PortalConfig): void {
    const key = this.portalIndexKey(sourceRoomId, portal);
    for (const [destRoomId, entries] of this.incomingPortalsByDestRoomId) {
      entries.delete(key);
      if (entries.size === 0) {
        this.incomingPortalsByDestRoomId.delete(destRoomId);
      }
    }
  }

  private portalIndexKey(sourceRoomId: string, portal: Pick<PortalConfig, 'x' | 'y'>): string {
    return `${sourceRoomId}:${portal.x},${portal.y}`;
  }

  private addReciprocalPortalsFromExistingRooms(room: RoomSnapshot): void {
    const incoming = this.incomingPortalsByDestRoomId.get(room.id);
    if (!incoming) {
      return;
    }
    for (const portal of incoming.values()) {
      if (!this.rooms.has(portal.sourceRoomId)) {
        continue;
      }
      this.ensureReciprocalPortal(room, portal.sourceRoomId, portal.x, portal.y);
    }
  }

  private addReciprocalPortalsForRoom(room: RoomSnapshot): void {
    for (const portal of room.portals) {
      const destination = this.rooms.get(portal.destRoomId);
      if (!destination) {
        continue;
      }
      this.ensureReciprocalPortal(destination, room.id, portal.x, portal.y);
    }
  }

  private ensureReciprocalPortal(
    room: RoomSnapshot,
    destinationRoomId: string,
    x: number,
    y: number,
  ): void {
    if (x < 0 || y < 0 || x >= this.grid.cols || y >= this.grid.rows) {
      return;
    }

    const row = room.layout[y];
    if (!row) {
      return;
    }

    const chars = row.split('');
    chars[x] = 'H';
    room.layout[y] = chars.join('');
    for (const portal of room.portals) {
      if (portal.x === x && portal.y === y) {
        this.unregisterPortalIndex(room.id, portal);
      }
    }
    room.portals = room.portals.filter((portal) => portal.x !== x || portal.y !== y);
    const reciprocalPortal: PortalConfig = {
      x,
      y,
      destRoomId: destinationRoomId,
      destX: x,
      destY: y,
    };
    room.portals.push(reciprocalPortal);
    this.registerPortalIndex(room.id, reciprocalPortal);

    if (room.treasure?.x === x && room.treasure.y === y) {
      delete room.treasure;
    }
    if (room.powerup?.x === x && room.powerup.y === y) {
      delete room.powerup;
    }
    if (room.apple?.x === x && room.apple.y === y) {
      delete room.apple;
    }
  }

  // === BULLET TRAIN ===

  /** Stamp a bullet train station entrance tile on a Jade Peak room. */
  private stampBulletTrainStation(room: RoomSnapshot): void {
    if (room.biomeId !== 'jade-peak-province') return;

    // Pre-generate nearby Jade Peak rooms BEFORE computing placements,
    // so the resolver has a pool of destination rooms to work with
    this.ensureNearbyJadePeakRooms(room.id);
    this.ensureBulletTrainPlacementsComputed();

    const placement = this.bulletTrainResolver.getStationPlacement(room.id);
    if (!placement) return;

    // Find an edge tile for the station entrance
    const layout = room.layout;
    const rows = layout.length;
    const cols = layout[0]?.length ?? 0;

    // Collect all valid edge tiles (walkable and within 3 tiles of a wall)
    const edgeTiles: Array<{ x: number; y: number; dist: number }> = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const tile = layout[y][x];
        if (tile !== '.') continue;
        const distToEdge = Math.min(x, y, cols - 1 - x, rows - 1 - y);
        if (distToEdge <= 3) {
          edgeTiles.push({ x, y, dist: distToEdge });
        }
      }
    }

    if (edgeTiles.length === 0) return;

    // Sort by distance to edge (prefer closest to walls), then pick randomly among equally-close tiles
    edgeTiles.sort((a, b) => a.dist - b.dist);
    const closestDist = edgeTiles[0].dist;
    const candidates = edgeTiles.filter((t) => t.dist === closestDist);
    const entrance = candidates[Math.floor(this.rng() * candidates.length)];
    const entranceX = entrance.x;
    const entranceY = entrance.y;

    // Stamp the entrance tile
    const row = layout[entranceY].split('');
    row[entranceX] = '@';
    layout[entranceY] = row.join('');

    // Generate decorations deterministically using the game's RNG
    const decorations = generateDecorations(entranceX, entranceY, this.rng);

    room.bulletTrainStation = {
      entranceX,
      entranceY,
      stationId: placement.id,
      destinations: [], // Populated lazily when player interacts
      used: false,
      decorations,
    };
  }

  /** Recompute bullet train station placements with all known Jade Peak rooms. */
  private ensureBulletTrainPlacementsComputed(): void {
    if (this.bulletTrainResolver.computePlacements()) {
      // this._bulletTrainPlacementsComputed = true;
    }
  }

  /** Generate nearby Jade Peak rooms so destinations exist. */
  private ensureNearbyJadePeakRooms(stationRoomId: string): void {
    const coord = parseRoomId(stationRoomId);
    const radius = 8;

    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        if (dx === 0 && dy === 0) continue;
        const neighborId = `${coord.x + dx},${coord.y + dy},${coord.z}`;
        // Skip if already registered to avoid infinite recursion
        if (this.bulletTrainResolver.hasJadePeakRoom(neighborId)) continue;
        // Only generate rooms that are actually in the room cache or known to exist
        // We don't want to generate the entire world just for bullet train destinations
        if (this.rooms.has(neighborId)) {
          const neighbor = this.rooms.get(neighborId)!;
          if (neighbor.biomeId === 'jade-peak-province') {
            this.bulletTrainResolver.registerJadePeakRoom(neighborId);
          }
        }
      }
    }
  }

  /** Get available destinations from a bullet train station. */
  getBulletTrainDestinations(stationRoomId: string): BulletTrainDestination[] {
    this.ensureBulletTrainPlacementsComputed();
    const room = this.rooms.get(stationRoomId);
    if (!room?.bulletTrainStation) return [];

    const resolverDestinations = this.bulletTrainResolver.getDestinations(stationRoomId);
    if (resolverDestinations.length === 0) return [];

    // Convert resolver destinations to BulletTrainDestination format
    const flavorTexts = [
      'Mist clings to the terraced slopes. The train hums to a stop.',
      'Through the window: silk fields stretching to the horizon.',
      'A rickety bridge sways over a gorge. The train slows.',
      'Red lanterns sway overhead. The station smells of incense.',
      'A hidden garden blooms on the mountainside. Peaceful.',
      'Cherry blossoms drift past the windows like pink snow.',
      'The mountain air is thin and sharp. You can see forever.',
      'Stone steps lead up from the platform into mist.',
      'A paper crane lands on the platform edge, then takes flight.',
      'The train groans to a halt between two towering peaks.',
      'Steam rises from hot springs near the platform.',
      'Bamboo sways in the wind. The station is quiet.',
    ];

    const displayNames = [
      'Terraced Slopes',
      'Silk Fields',
      'Gorge Crossing',
      'Lantern District',
      'Hidden Garden',
      'Cherry Blossom Hill',
      'Mountain Summit',
      'Mist Stone Steps',
      'Paper Crane Plaza',
      'Twin Peaks',
      'Hot Springs',
      'Bamboo Grove',
    ];

    return resolverDestinations.map((dest, index) => {
      const parts = dest.roomId.split(',').map(Number);
      const coordStr = `(${parts[0] ?? 0}, ${parts[1] ?? 0}, ${parts[2] ?? 0})`;
      return {
        roomId: dest.roomId,
        exitX: dest.exitX,
        exitY: dest.exitY,
        arrivalFlavor: flavorTexts[index % flavorTexts.length],
        displayName: displayNames[index % displayNames.length],
        weight: dest.weight,
        condition: 'any',
        coordinates: coordStr,
      };
    });
  }

  /** Pre-generate destinations for a bullet train station. */
  populateBulletTrainDestinations(stationRoomId: string): void {
    this.ensureNearbyJadePeakRooms(stationRoomId);
    this.ensureBulletTrainPlacementsComputed();
  }

  /** Claim a destination from a station (mark it as used). */
  claimBulletTrainDestination(stationRoomId: string): void {
    const room = this.rooms.get(stationRoomId);
    if (!room?.bulletTrainStation) return;
    room.bulletTrainStation.used = true;
  }

  /** Mark a bullet train station as used. */
  markBulletTrainStationUsed(stationRoomId: string): void {
    const room = this.rooms.get(stationRoomId);
    if (!room?.bulletTrainStation) return;
    room.bulletTrainStation.used = true;
  }

  /** Generate transit room IDs for a bullet train journey. */
  generateTransitRooms(stationRoomId: string, destinationRoomId: string): string[] {
    return generateTransitRooms(stationRoomId, destinationRoomId, this.rng);
  }

  /** Generate a bullet train journey between two rooms. */
  createBulletTrainJourney(
    stationRoomId: string,
    destinationRoomId: string,
  ): BulletTrainJourney | null {
    const room = this.rooms.get(stationRoomId);
    if (!room?.bulletTrainStation) return null;

    const destinations = this.getBulletTrainDestinations(stationRoomId);
    const destination = destinations.find((d) => d.roomId === destinationRoomId);
    if (!destination) return null;

    // The resolver nominates the destination room's center as the exit tile;
    // snap it to a standable tile so the player never arrives inside a wall.
    // Peek the cache rather than forcing generation: replicas only hold the
    // rooms the server replicated, and an unknown room keeps the nominal exit.
    const destinationRoom = this.rooms.get(destinationRoomId);
    const safeExit = destinationRoom
      ? resolveSafeTransitExit(destinationRoom.layout, {
          x: destination.exitX,
          y: destination.exitY,
        })
      : { x: destination.exitX, y: destination.exitY };

    const transitRooms = generateTransitRooms(stationRoomId, destinationRoomId, this.rng);

    return {
      phase: 'departing',
      stationRoomId,
      stationEntranceX: room.bulletTrainStation.entranceX,
      stationEntranceY: room.bulletTrainStation.entranceY,
      destinationRoomId,
      destinationExitX: safeExit.x,
      destinationExitY: safeExit.y,
      transitRooms,
      transitProgress: 0,
      startedAtMs: Date.now(),
      durationMs: 4000,
    };
  }

  // === ROLLERCOASTER ===

  /** Stamp a rollercoaster station entrance tile on a room. */
  private stampRollercoasterStation(room: RoomSnapshot): void {
    const placement = this.rollercoasterResolver.getStationPlacement(room.id);
    if (!placement) return;

    const layout = room.layout;
    const rows = layout.length;
    const cols = layout[0]?.length ?? 0;

    const edgeTiles: Array<{ x: number; y: number; dist: number }> = [];
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        const tile = layout[y][x];
        if (tile !== '.') continue;
        const distToEdge = Math.min(x, y, cols - 1 - x, rows - 1 - y);
        if (distToEdge <= 3) {
          edgeTiles.push({ x, y, dist: distToEdge });
        }
      }
    }

    if (edgeTiles.length === 0) return;

    edgeTiles.sort((a, b) => a.dist - b.dist);
    const closestDist = edgeTiles[0].dist;
    const candidates = edgeTiles.filter((t) => t.dist === closestDist);
    const entrance = candidates[Math.floor(this.rng() * candidates.length)];
    const entranceX = entrance.x;
    const entranceY = entrance.y;

    const row = layout[entranceY].split('');
    row[entranceX] = 'C';
    layout[entranceY] = row.join('');

    room.rollercoasterStation = {
      entranceX,
      entranceY,
      stationId: placement.id,
      destinations: [],
      used: false,
      trackSegments: [],
      stationName: '',
      theme: 'thunder-ridge', // Default, set below
    };

    // Generate station details
    const theme = this.pickCoasterTheme();
    room.rollercoasterStation.theme = theme;
    room.rollercoasterStation.stationName = this.generateCoasterStationName(theme);
    room.rollercoasterStation.trackSegments = this.generateCoasterTrackSegments(
      entranceX,
      entranceY,
    );
  }

  /** Pick a random coaster theme. */
  private pickCoasterTheme(): RollercoasterTheme {
    const themes: RollercoasterTheme[] = [
      'thunder-ridge',
      'neon-nights',
      'jungle-jolt',
      'arctic-avalanche',
      'volcanic-veer',
      'cosmic-corkscrew',
    ];
    return themes[Math.floor(this.rng() * themes.length)];
  }

  /** Generate a station name for a theme. */
  private generateCoasterStationName(theme: RollercoasterTheme): string {
    const names: Record<RollercoasterTheme, string[]> = {
      'thunder-ridge': [
        'Thunder Ridge Coaster',
        'Mountain Madness',
        "Eagle's Descent",
        'Granite Rush',
        'Summit Scream',
      ],
      'neon-nights': [
        'Neon Nightmare',
        'Cyber Loop',
        'Electric Express',
        'Neon Nexus',
        'Pixel Plunge',
      ],
      'jungle-jolt': [
        'Jungle Jolt',
        'Temple Terror',
        'Vine Swing',
        "Serpent's Coil",
        'Lost Temple Loop',
      ],
      'arctic-avalanche': [
        'Arctic Avalanche',
        'Frost Flip',
        'Glacier Glide',
        'Iceberg Inferno',
        'Blizzard Blast',
      ],
      'volcanic-veer': [
        'Volcanic Veer',
        'Lava Loop',
        'Magma Madness',
        'Pyro Plunge',
        'Inferno Invader',
      ],
      'cosmic-corkscrew': [
        'Cosmic Corkscrew',
        'Star Spinner',
        'Nebula Nightmare',
        'Galaxy Grinder',
        'Astro Assault',
      ],
    };
    const themeNames = names[theme];
    return themeNames[Math.floor(this.rng() * themeNames.length)];
  }

  /** Generate track segments for a coaster station. */
  private generateCoasterTrackSegments(
    entranceX: number,
    entranceY: number,
  ): import('./rollercoasterTypes.js').RollercoasterTrackSegment[] {
    const segments: import('./rollercoasterTypes.js').RollercoasterTrackSegment[] = [];

    segments.push({ type: 'station-platform' as const, x: entranceX, y: entranceY });

    const liftDir = this.rng() > 0.5 ? ('up' as const) : ('down' as const);
    segments.push({
      type: 'lift-hill' as const,
      x: entranceX + (liftDir === 'up' ? 3 : -3),
      y: entranceY,
      direction: liftDir,
    });

    segments.push({
      type: 'drop' as const,
      x: entranceX + (liftDir === 'up' ? 7 : -7),
      y: entranceY,
      height: 2 + Math.floor(this.rng() * 3),
    });

    if (this.rng() > 0.3) {
      segments.push({
        type: 'loop' as const,
        x: entranceX + (liftDir === 'up' ? 10 : -10),
        y: entranceY,
        size: 2,
      });
    } else {
      segments.push({
        type: 'curve' as const,
        x: entranceX + (liftDir === 'up' ? 10 : -10),
        y: entranceY,
        radius: 3,
        arc: Math.PI * 0.75,
      });
    }

    segments.push({
      type: 'straight' as const,
      x: entranceX + (liftDir === 'up' ? 5 : -5),
      y: entranceY,
      length: 6,
      direction: 'horizontal' as const,
    });

    return segments;
  }

  /** Recompute rollercoaster station placements with all known rooms. */
  private ensureRollercoasterPlacementsComputed(): void {
    if (this.rollercoasterResolver.computePlacements()) {
      // this._rollercoasterPlacementsComputed = true;
    }
  }

  /** Get available destinations from a rollercoaster station. */
  getRollercoasterDestinations(stationRoomId: string): RollercoasterDestination[] {
    this.ensureRollercoasterPlacementsComputed();
    const room = this.rooms.get(stationRoomId);
    if (!room?.rollercoasterStation) return [];

    const resolverDestinations = this.rollercoasterResolver.getDestinations(stationRoomId);
    if (resolverDestinations.length === 0) return [];

    const theme = room.rollercoasterStation.theme;

    const arrivalFlavors: Record<RollercoasterTheme, string[]> = {
      'thunder-ridge': [
        'The coaster screeches to a halt. Wind still howls in your ears.',
        'You slam into the station platform, heart pounding. Worth it.',
        'The coaster groans to a stop. Eagles circle overhead.',
      ],
      'neon-nights': [
        'Neon lights flicker as the coaster slides into the station.',
        'Holographic signs pulse: "Welcome to the other side."',
        'The coaster hums to a stop beneath a canopy of LEDs.',
      ],
      'jungle-jolt': [
        'The coaster rattles to a halt among ancient stones.',
        'Vines sway as the coaster settles. Jungle sounds return.',
        'The temple coaster groans. A monkey watches from above.',
      ],
      'arctic-avalanche': [
        'Ice crystals sparkle as the coaster slides into the station.',
        'The coaster hisses to a halt. Frost forms on the rails.',
        'Snow drifts across the platform. The coaster stops.',
      ],
      'volcanic-veer': [
        'Smoke billows as the coaster slams into the station.',
        'The coaster hisses on hot rails. Lava glows below.',
        'Embers drift past as the coaster comes to rest.',
      ],
      'cosmic-corkscrew': [
        'Stars swirl in the windows as the coaster docks.',
        'The coaster hums with cosmic energy. Zero-G still affects you.',
        'Nebula colors fade as the coaster settles into the station.',
      ],
    };

    const displayNames: Record<RollercoasterTheme, string[]> = {
      'thunder-ridge': [
        'Thunder Peak',
        'Ridge Runner',
        "Eagle's Nest",
        'Granite Station',
        'Summit Stop',
      ],
      'neon-nights': ['Neon District', 'Cyber Hub', 'Electric Avenue', 'Pixel Plaza', 'Neon Nexus'],
      'jungle-jolt': [
        'Jungle Temple',
        'Vine Valley',
        "Serpent's Lair",
        'Lost Ruins',
        'Green Station',
      ],
      'arctic-avalanche': [
        'Frost Station',
        'Glacier Point',
        'Ice Hollow',
        'Blizzard Base',
        'Avalanche Alley',
      ],
      'volcanic-veer': [
        'Lava Station',
        'Magma Junction',
        'Pyro Port',
        'Inferno Isle',
        'Volcano View',
      ],
      'cosmic-corkscrew': [
        'Star Dock',
        'Nebula Station',
        'Galaxy Gate',
        'Astro Hub',
        'Cosmic Corner',
      ],
    };

    const flavorPool = arrivalFlavors[theme];
    const namePool = displayNames[theme];

    return resolverDestinations.map((dest, index) => {
      const parts = dest.roomId.split(',').map(Number);
      const coordStr = `(${parts[0] ?? 0}, ${parts[1] ?? 0}, ${parts[2] ?? 0})`;
      return {
        roomId: dest.roomId,
        exitX: dest.exitX,
        exitY: dest.exitY,
        arrivalFlavor: flavorPool[index % flavorPool.length],
        displayName: namePool[index % namePool.length],
        weight: dest.weight,
        condition: 'any',
        coordinates: coordStr,
      };
    });
  }

  /** Mark a rollercoaster station as used. */
  markRollercoasterStationUsed(stationRoomId: string): void {
    const room = this.rooms.get(stationRoomId);
    if (!room?.rollercoasterStation) return;
    room.rollercoasterStation.used = true;
  }

  /** Generate a rollercoaster journey between two rooms. */
  createRollercoasterJourney(
    stationRoomId: string,
    destinationRoomId: string,
  ): RollercoasterJourney | null {
    const room = this.rooms.get(stationRoomId);
    if (!room?.rollercoasterStation) return null;

    const destinations = this.getRollercoasterDestinations(stationRoomId);
    const destination = destinations.find((d) => d.roomId === destinationRoomId);
    if (!destination) return null;

    // Same arrival safety as the bullet train: the exit must be standable.
    // Peek the cache rather than forcing generation (see bullet train above).
    const destinationRoom = this.rooms.get(destinationRoomId);
    const safeExit = destinationRoom
      ? resolveSafeTransitExit(destinationRoom.layout, {
          x: destination.exitX,
          y: destination.exitY,
        })
      : { x: destination.exitX, y: destination.exitY };

    return createCoasterJourney(
      stationRoomId,
      room.rollercoasterStation.entranceX,
      room.rollercoasterStation.entranceY,
      destinationRoomId,
      safeExit.x,
      safeExit.y,
      room.rollercoasterStation.theme,
      this.rng,
    );
  }

  // === SUBWAY ===

  private subwayLineFor(id: string): SubwayLine {
    const lines: SubwayLine[] = ['red', 'blue', 'green', 'purple'];
    let hash = 0;
    for (let i = 0; i < id.length; i += 1) hash = ((hash << 5) - hash + id.charCodeAt(i)) | 0;
    return lines[Math.abs(hash) % lines.length]!;
  }

  /** Entrance sits on a road cell, offset 1.5 from the centerline. */
  private subwayEntranceOnRoad(
    room: RoomSnapshot,
    road: TownRoadSegment,
  ): { x: number; y: number } | null {
    const cells = townRoadCells(road, this.grid);
    const length = roadPathLength(road.points);
    if (!length) return null;
    const sample = sampleRoad(road.points, length / 2);
    if (!sample) return null;
    const perp = { x: -sample.dy, y: sample.dx };
    const target = { x: sample.x + perp.x * 1.5, y: sample.y + perp.y * 1.5 };
    const entry = { x: Math.floor(target.x), y: Math.floor(target.y) };
    const ok = (p: Vector2Like) =>
      p.x >= 0 &&
      p.y >= 0 &&
      p.y < room.layout.length &&
      p.x < (room.layout[p.y]?.length ?? 0) &&
      cells.has(`${p.x},${p.y}`) &&
      room.layout[p.y]![p.x] === '.';
    if (ok(entry)) return entry;
    // Walk a small square ring around the point, keeping road cells only.
    for (let r = 1; r <= 2; r++) {
      for (let dy = -r; dy <= r; dy++) {
        for (let dx = -r; dx <= r; dx++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== r) continue;
          const c = { x: entry.x + dx, y: entry.y + dy };
          if (ok(c)) return c;
        }
      }
    }
    return null;
  }

  private stampSubwayStation(room: RoomSnapshot): void {
    const placement = this.subwayResolver.getStationPlacement(room.id);
    if (!placement) return;
    for (const road of roomRoads(room)) {
      const entry = this.subwayEntranceOnRoad(room, road);
      if (!entry) continue;
      const row = room.layout[entry.y]!.split('');
      row[entry.x] = 'S';
      room.layout[entry.y] = row.join('');
      const line = this.subwayLineFor(room.id);
      room.subway = {
        entranceX: entry.x,
        entranceY: entry.y,
        stationId: placement.id,
        destinations: [],
        used: false,
        line,
        stationName: `${line[0]!.toUpperCase()}${line.slice(1)} Line`,
        decorations: [
          { type: 'sign', x: entry.x, y: entry.y, text: 'SUBWAY', line },
          { type: 'grate', x: entry.x, y: entry.y },
        ],
        roadId: road.id,
      };
      return;
    }
  }

  getSubwayDestinations(stationRoomId: string): SubwayDestination[] {
    this.subwayResolver.computePlacements();
    const room = this.rooms.get(stationRoomId);
    if (!room?.subway) return [];
    const flavours = [
      'You rumble to a halt underground, city lights above.',
      'A train sighs in the tunnel, then surges ahead.',
      'A train rumbles into a station, lights flashing.',
    ];
    const names = ['Central Station', 'Terminal', 'Union Junction', 'North Station', 'Town Hub'];
    return this.subwayResolver.getDestinations(stationRoomId).map((dest, idx) => {
      const parts = dest.roomId.split(',').map(Number);
      return {
        roomId: dest.roomId,
        exitX: dest.exitX,
        exitY: dest.exitY,
        arrivalFlavor: flavours[idx % flavours.length],
        displayName: names[idx % names.length],
        weight: dest.weight,
        coordinates: `(${parts[0]}, ${parts[1]}, ${parts[2]})`,
      };
    });
  }

  markSubwayUsed(stationRoomId: string): void {
    const room = this.rooms.get(stationRoomId);
    if (room?.subway) room.subway.used = true;
  }

  createSubwayJourney(stationRoomId: string, destinationRoomId: string): SubwayJourney | null {
    const room = this.rooms.get(stationRoomId);
    if (!room?.subway) return null;
    const destination = this.getSubwayDestinations(stationRoomId).find(
      (d) => d.roomId === destinationRoomId,
    );
    if (!destination) return null;
    const dr = this.rooms.get(destinationRoomId);
    const safe = dr
      ? resolveSafeTransitExit(dr.layout, { x: destination.exitX, y: destination.exitY })
      : undefined;
    return {
      phase: 'departing',
      stationRoomId,
      stationEntranceX: room.subway.entranceX,
      stationEntranceY: room.subway.entranceY,
      destinationRoomId,
      destinationExitX: safe?.x ?? destination.exitX,
      destinationExitY: safe?.y ?? destination.exitY,
      transitRooms: generateTransitRooms(stationRoomId, destinationRoomId, this.rng),
      transitProgress: 0,
      startedAtMs: Date.now(),
      durationMs: 3000,
    };
  }

  private findRandomEmptySpot(room: RoomSnapshot): Vector2Like | null {
    const shrine = room.arcaneShrine;
    const free = (x: number, y: number) =>
      room.layout[y]?.[x] === '.' &&
      !ruinSiteAt(room, x, y) &&
      (!shrine || Math.abs(x - shrine.x) > 1 || Math.abs(y - shrine.y) > 1);
    const tries = 50;
    for (let i = 0; i < tries; i++) {
      const x = Math.floor(this.rng() * this.grid.cols);
      const y = Math.floor(this.rng() * this.grid.rows);
      if (free(x, y)) {
        return { x, y };
      }
    }
    // fallback search
    for (let y = 0; y < room.layout.length; y++) {
      for (let x = 0; x < room.layout[y].length; x++) {
        if (free(x, y)) return { x, y };
      }
    }
    return null;
  }

  private findRandomWaterSpot(room: RoomSnapshot): Vector2Like | null {
    const water: Vector2Like[] = [];
    for (let y = 1; y < room.layout.length - 1; y += 1) {
      for (let x = 1; x < (room.layout[y]?.length ?? 0) - 1; x += 1) {
        if (room.layout[y]?.[x] === '~' && !isChasmTile(room, x, y)) water.push({ x, y });
      }
    }
    return water.length > 0 ? water[Math.floor(this.rng() * water.length)]! : null;
  }
}

function parseCaveRoomId(
  caveId: string,
  savedTemplateId?: CaveTemplateId,
): { parentRoomId: string; templateId: CaveTemplateId } {
  const parts = caveId.split(':');
  return {
    parentRoomId: parts[1] || '0,0,0',
    templateId:
      savedTemplateId ?? (caveId.endsWith(':track') ? 'undergroundRacetrack' : 'simpleTreasure'),
  };
}

function townDistrictForInteriorTemplate(templateId: LayerTemplateId): TownRoomKind | undefined {
  switch (templateId) {
    case 'thievesGuild':
      return 'guildHideout';
    case 'tavern':
      return 'tavernInterior';
    case 'generalStore':
    case 'weaponShop':
    case 'gardenCenter':
    case 'barberShop':
    case 'butcherShop':
    case 'potionMaker':
    case 'mapper':
    case 'dlcStore':
    case 'realty':
    case 'bank':
    case 'disco':
    case 'abandonedArcade':
    case 'gym':
    case 'wizardShop':
      return 'marketStreet';
    case 'townHall':
    case 'jail':
      return 'townCenter';
    case 'inn':
      return 'tavernInterior';
    case 'homestead':
    case 'residentialHome':
      return 'residentialStreet';
    default:
      return undefined;
  }
}

function townInteriorResidentsForBuilding(
  town: TownStructure,
  instance: LayerInstance,
  building: TownBuilding | undefined,
): TownStructure['residents'] {
  if (building?.id.startsWith('lot-')) return [];
  const byId = building?.ownerResidentId
    ? town.residents.find((resident) => resident.id === building.ownerResidentId)
    : undefined;
  const byRole = building?.ownerResidentRole
    ? town.residents.find((resident) => resident.role === building.ownerResidentRole)
    : undefined;
  const owner = byId ?? byRole;
  switch (instance.templateId) {
    case 'wizardTowerServants':
    case 'wizardTowerSanctum':
      return [];
    case 'generalStore':
    case 'weaponShop':
    case 'gardenCenter':
    case 'barberShop':
    case 'butcherShop':
    case 'potionMaker':
    case 'mapper':
    case 'gym':
    case 'wizardShop':
    case 'inn':
      return owner ? [owner] : [];
    case 'residentialHome':
      // Modular households use the actor schedule/presence system, not a
      // fabricated interior work post for the owner.
      return town.modularPlan ? [] : owner ? [owner] : [];
    case 'abandonedArcade':
      return [];
    case 'disco':
      return town.residents.filter((r) => r.workRoomId === instance.id);
    case 'tavern': {
      const roles = new Set(['bartender', 'cardDealer', 'questGiver']);
      const social = town.residents.filter((resident) => roles.has(resident.role));
      return owner && !social.some((resident) => resident.id === owner.id)
        ? [owner, ...social].slice(0, 3)
        : social.slice(0, 3);
    }
    case 'dlcStore':
    case 'realty':
    case 'homestead':
    case 'bank':
    case 'jail':
      return [];
    case 'townHall': {
      const roles = new Set(['civicOfficial', 'scribe']);
      const officials = town.residents.filter((resident) => roles.has(resident.role));
      return owner && !officials.some((resident) => resident.id === owner.id)
        ? [owner, ...officials].slice(0, 2)
        : officials.slice(0, 2);
    }
    case 'thievesGuild': {
      const roles = new Set(['thiefContact', 'thief']);
      const guild = town.residents.filter((resident) => roles.has(resident.role));
      return owner && !guild.some((resident) => resident.id === owner.id)
        ? [owner, ...guild].slice(0, 4)
        : guild.slice(0, 4);
    }
  }
}

function townInteriorPalette(
  templateId: LayerTemplateId,
  titleOverride?: string,
): {
  title: string;
  backgroundColor: number;
  wallColor: number;
  wallOutlineColor: number;
} {
  switch (templateId) {
    case 'wizardTowerServants':
    case 'wizardTowerSanctum':
      return {
        title: titleOverride ?? 'Wizard Tower',
        backgroundColor: 0x2c2637,
        wallColor: 0x554364,
        wallOutlineColor: 0x29252d,
      };
    case 'thievesGuild':
      return {
        title: titleOverride ?? 'Thieves Guild',
        backgroundColor: 0x17111f,
        wallColor: 0x3a243b,
        wallOutlineColor: 0x8f6aa8,
      };
    case 'tavern':
      return {
        title: titleOverride ?? 'Tavern',
        backgroundColor: 0x241a12,
        wallColor: 0x6b3e24,
        wallOutlineColor: 0xd6a35f,
      };
    case 'generalStore':
      return {
        title: titleOverride ?? 'General Store',
        backgroundColor: 0x182018,
        wallColor: 0x3f6540,
        wallOutlineColor: 0xb7d68a,
      };
    case 'weaponShop':
      return {
        title: titleOverride ?? 'Weapons Store',
        backgroundColor: 0x1e2028,
        wallColor: 0x794338,
        wallOutlineColor: 0xffefce,
      };
    case 'gardenCenter':
      return {
        title: titleOverride ?? 'Garden Center',
        backgroundColor: 0x1e2028,
        wallColor: 0x387248,
        wallOutlineColor: 0xffefce,
      };
    case 'barberShop':
      return {
        title: titleOverride ?? 'Barbershop',
        backgroundColor: 0x1e2028,
        wallColor: 0x497692,
        wallOutlineColor: 0xffefce,
      };
    case 'butcherShop':
      return {
        title: titleOverride ?? 'Butcher Shop',
        backgroundColor: 0x241616,
        wallColor: 0x713232,
        wallOutlineColor: 0xe7a0a0,
      };
    case 'potionMaker':
      return {
        title: titleOverride ?? 'Potion Maker',
        backgroundColor: 0x171b2d,
        wallColor: 0x354d7c,
        wallOutlineColor: 0x9ab8ff,
      };
    case 'mapper':
      return {
        title: titleOverride ?? 'Mapper',
        backgroundColor: 0x1d2118,
        wallColor: 0x5f6d42,
        wallOutlineColor: 0xd7e09b,
      };
    case 'disco':
      return {
        title: titleOverride ?? 'Disco',
        backgroundColor: 0x100b25,
        wallColor: 0x321452,
        wallOutlineColor: 0xff53c8,
      };
    case 'abandonedArcade':
      return {
        title: titleOverride ?? 'Abandoned Arcade',
        backgroundColor: 0x0c111a,
        wallColor: 0x292c38,
        wallOutlineColor: 0x546466,
      };
    case 'gym':
      return {
        title: titleOverride ?? 'Gym',
        backgroundColor: 0x18222c,
        wallColor: 0x274452,
        wallOutlineColor: 0x80e4cf,
      };
    case 'wizardShop':
      return {
        title: titleOverride ?? 'Wizard Shop',
        backgroundColor: 0x181528,
        wallColor: 0x4a367a,
        wallOutlineColor: 0xc1a4ff,
      };
    case 'dlcStore':
      return {
        title: 'Official Snake DLC Store',
        backgroundColor: 0x152138,
        wallColor: 0x3d4687,
        wallOutlineColor: 0xffcc54,
      };
    case 'realty':
    case 'homestead':
      return {
        title: titleOverride ?? 'Acorn Lane',
        backgroundColor: 0x392522,
        wallColor: 0x804535,
        wallOutlineColor: 0xf3b873,
      };
    case 'bank':
      return {
        title: 'First National Snake',
        backgroundColor: 0x123931,
        wallColor: 0x204439,
        wallOutlineColor: 0xe2bc71,
      };
    case 'jail':
      return {
        title: titleOverride ?? 'Jail',
        backgroundColor: 0x161b20,
        wallColor: 0x3c454a,
        wallOutlineColor: 0x939fa3,
      };
    case 'townHall':
      return {
        title: titleOverride ?? 'Town Hall',
        backgroundColor: 0x1b2024,
        wallColor: 0x46545c,
        wallOutlineColor: 0xd8e0c8,
      };
    case 'inn':
      return {
        title: titleOverride ?? 'Inn',
        backgroundColor: 0x201a15,
        wallColor: 0x68482f,
        wallOutlineColor: 0xe0b378,
      };
    case 'residentialHome':
      return {
        title: titleOverride ?? 'Town Home',
        backgroundColor: 0x211d18,
        wallColor: 0x5b4936,
        wallOutlineColor: 0xc9b28a,
      };
  }
}

function townInteriorDoorTiles(
  templateId: LayerTemplateId,
  grid: GridConfig,
  side?: LayerInstance['doorSide'],
) {
  return interiorFrame(townInteriorBounds(templateId, grid.cols, grid.rows), side);
}

function townInteriorBounds(
  templateId: LayerTemplateId,
  cols: number,
  rows: number,
): { left: number; top: number; width: number; height: number } {
  const full = { left: 3, top: 3, width: cols - 6, height: rows - 5 };
  switch (templateId) {
    case 'wizardTowerServants':
    case 'wizardTowerSanctum':
    case 'tavern':
    case 'thievesGuild':
    case 'disco':
    case 'abandonedArcade':
    case 'jail':
      return full;
    case 'generalStore':
    case 'weaponShop':
    case 'gardenCenter':
    case 'barberShop':
    case 'butcherShop':
    case 'potionMaker':
    case 'mapper':
    case 'gym':
    case 'wizardShop':
    case 'dlcStore':
    case 'realty':
    case 'homestead':
    case 'bank':
    case 'townHall':
      return shopBounds(cols, rows);
    case 'inn':
      return { left: 5, top: 4, width: cols - 10, height: rows - 6 };
    case 'residentialHome':
      return { left: 9, top: 6, width: cols - 18, height: rows - 9 };
  }
}

function stampTownInteriorTemplate(
  templateId: LayerTemplateId,
  setTile: (x: number, y: number, tile: string) => void,
  fillTile: (left: number, top: number, width: number, height: number, tile: string) => void,
  bounds: { left: number; top: number; width: number; height: number },
  centerX: number,
  centerY: number,
): void {
  const left = bounds.left;
  const top = bounds.top;
  const right = bounds.left + bounds.width - 1;
  const bottom = bounds.top + bounds.height - 1;
  switch (templateId) {
    case 'disco':
      for (const x of [left + 2, right - 2])
        for (const y of [top + 2, bottom - 3]) setTile(x, y, 'L');
      fillTile(centerX - 3, top + 2, 7, 1, 'A');
      break;
    case 'abandonedArcade':
      for (const x of [left + 3, right - 3])
        for (const y of [top + 3, top + 6, bottom - 4]) setTile(x, y, 'M');
      setTile(centerX, top + 4, 'Z');
      break;
    case 'tavern':
      fillTile(left + 2, top + 2, bounds.width - 4, 2, 'A');
      fillTile(left + 2, top + 1, bounds.width - 4, 1, 'S');
      for (const table of [
        { x: centerX - 7, y: centerY + 1 },
        { x: centerX, y: centerY + 3 },
        { x: centerX + 7, y: centerY + 1 },
        { x: centerX + 8, y: centerY - 3 },
      ]) {
        setTile(table.x, table.y, 'R');
        setTile(table.x - 1, table.y, 'E');
        setTile(table.x + 1, table.y, 'E');
      }
      setTile(right - 3, top + 5, 'F');
      break;
    case 'weaponShop':
    case 'gardenCenter':
    case 'barberShop':
    case 'generalStore':
      fillTile(left + 2, top + 3, bounds.width - 4, 1, 'A');
      setTile(left + 3, top + 2, 'S');
      setTile(right - 3, top + 2, 'M');
      setTile(left + 4, bottom - 4, 'M');
      setTile(right - 4, bottom - 4, 'S');
      break;
    case 'butcherShop':
      fillTile(left + 2, top + 3, bounds.width - 4, 1, 'A');
      setTile(left + 4, top + 2, 'F');
      setTile(right - 4, top + 2, 'F');
      setTile(centerX - 2, bottom - 4, 'R');
      setTile(centerX + 2, bottom - 4, 'F');
      break;
    case 'potionMaker':
      fillTile(left + 2, top + 3, bounds.width - 4, 1, 'A');
      setTile(left + 3, top + 2, 'L');
      setTile(centerX, top + 2, 'K');
      setTile(right - 3, top + 2, 'L');
      setTile(centerX - 3, centerY, 'M');
      setTile(centerX + 3, centerY, 'A');
      setTile(centerX, bottom - 4, 'K');
      break;
    case 'mapper':
      fillTile(left + 2, top + 3, bounds.width - 4, 1, 'A');
      setTile(centerX, top + 2, 'M');
      setTile(centerX - 4, centerY, 'S');
      setTile(centerX + 4, centerY, 'S');
      setTile(centerX, bottom - 4, 'P');
      break;
    case 'gym':
      for (const x of [left + 3, right - 3]) {
        for (const y of [top + 3, top + 6, bottom - 4]) setTile(x, y, 'M');
        setTile(x, top + 1, 'L');
      }
      fillTile(centerX - 2, top + 2, 5, 1, 'A');
      break;
    case 'wizardShop':
      fillTile(left + 2, top + 3, bounds.width - 4, 1, 'A');
      setTile(centerX - 4, top + 2, 'L');
      setTile(centerX, top + 2, 'K');
      setTile(centerX + 4, top + 2, 'L');
      setTile(centerX - 3, bottom - 4, 'S');
      setTile(centerX + 3, bottom - 4, 'A');
      break;
    case 'dlcStore':
      for (const offset of [-2, 2]) {
        fillTile(centerX + offset - 1, top + 4, 3, 1, '#');
        setTile(centerX + offset, top + 1, 'P');
      }
      break;
    case 'realty':
      fillTile(centerX - 3, top + 4, 7, 1, '#');
      setTile(left + 3, bottom - 4, 'R');
      setTile(right - 3, bottom - 4, 'P');
      break;
    case 'homestead':
      break;
    case 'bank':
      furnish(bounds, setTile);
      break;
    case 'jail': {
      // Closed holding cells and a walkable public corridor. No arrest state yet.
      const cellWidth = Math.floor((bounds.width - 2) / 3);
      const cellFront = top + Math.floor(bounds.height / 2);
      for (let index = 0; index < 3; index += 1) {
        const cellLeft = left + 1 + index * cellWidth;
        fillTile(cellLeft, cellFront, cellWidth, 1, '#');
        if (index > 0) fillTile(cellLeft, top + 1, 1, cellFront - top, '#');
        setTile(cellLeft + 2, top + 2, 'B');
        setTile(cellLeft + 2, top + 4, 'L');
      }
      fillTile(left + 2, bottom - 4, 3, 1, 'A');
      setTile(right - 3, bottom - 4, 'S');
      break;
    }
    case 'townHall':
      fillTile(left + 2, top + 2, bounds.width - 4, 1, 'A');
      fillTile(centerX - 5, centerY - 2, 10, 2, 'S');
      setTile(centerX, centerY - 4, 'M');
      setTile(centerX - 4, centerY + 2, 'P');
      setTile(centerX + 4, centerY + 2, 'P');
      setTile(left + 3, bottom - 4, 'S');
      setTile(right - 3, bottom - 4, 'A');
      break;
    case 'inn':
      fillTile(left + 2, top + 2, bounds.width - 4, 2, 'A');
      setTile(left + 4, top + 5, 'R');
      setTile(right - 4, top + 5, 'R');
      setTile(centerX - 5, bottom - 4, 'S');
      setTile(centerX + 5, bottom - 4, 'S');
      setTile(centerX, centerY + 1, 'P');
      break;
    case 'residentialHome':
      setTile(left + 3, top + 3, 'R');
      setTile(right - 3, top + 3, 'S');
      setTile(left + 3, bottom - 3, 'P');
      setTile(right - 3, bottom - 3, 'A');
      break;
    case 'thievesGuild':
      fillTile(left + 3, top + 3, bounds.width - 6, 2, 'A');
      fillTile(centerX - 7, centerY - 2, 14, 2, 'S');
      setTile(centerX - 8, centerY + 2, 'P');
      setTile(centerX + 8, centerY + 2, 'A');
      setTile(left + 4, bottom - 4, 'U');
      setTile(right - 5, top + 6, 'M');
      setTile(left + 7, top + 7, 'S');
      break;
  }
}

function townInteriorResidentPositions(
  templateId: LayerTemplateId,
  bounds: { left: number; top: number; width: number; height: number },
): Array<{ x: number; y: number }> {
  const centerX = bounds.left + Math.floor(bounds.width / 2);
  const centerY = bounds.top + Math.floor(bounds.height / 2);
  switch (templateId) {
    case 'wizardTowerServants':
    case 'wizardTowerSanctum':
      return [];
    case 'abandonedArcade':
      return [];
    case 'disco':
      return [-1, 1].flatMap((side) =>
        [-2, 2].map((dy) => ({ x: centerX + side * 4, y: centerY + dy })),
      );
    case 'tavern':
      return [
        { x: centerX - 8, y: bounds.top + 4 },
        { x: centerX + 5, y: centerY + 2 },
        { x: centerX - 5, y: centerY + 3 },
      ];
    case 'generalStore':
    case 'weaponShop':
    case 'gardenCenter':
    case 'barberShop':
    case 'butcherShop':
    case 'potionMaker':
    case 'mapper':
    case 'gym':
    case 'wizardShop':
    case 'townHall':
      return [{ x: centerX, y: bounds.top + 5 }];
    case 'dlcStore':
    case 'realty':
    case 'homestead':
    case 'bank':
    case 'jail':
      return [];
    case 'inn':
      return [{ x: centerX, y: bounds.top + 5 }];
    case 'residentialHome':
      return [
        { x: centerX - 3, y: centerY },
        { x: centerX + 3, y: centerY },
      ];
    case 'thievesGuild':
      return [
        { x: centerX - 7, y: centerY + 4 },
        { x: centerX + 7, y: centerY + 4 },
        { x: centerX - 5, y: centerY - 4 },
        { x: centerX + 5, y: centerY - 4 },
      ];
  }
}

function cloneLayerInstance(instance: LayerInstance): LayerInstance {
  return {
    ...instance,
    spawn: { ...instance.spawn },
    exit: { ...instance.exit },
    returnPosition: { ...instance.returnPosition },
    zones: instance.zones.map((zone) => ({
      ...zone,
      localCoord: { ...zone.localCoord },
    })),
    tags: instance.tags ? [...instance.tags] : undefined,
  };
}
