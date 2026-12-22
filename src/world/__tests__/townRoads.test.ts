import { describe, expect, it, vi } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { BICYCLE_MAX_HEARTS } from '../../vehicles/car.js';
import { getCarCollisionCells } from '../../vehicles/carPhysics.js';
import { getBiomeDefinition } from '../biomes.js';
import {
  BICYCLE_ROAD_TRAFFIC_SPEED,
  getTownRoadTraffic,
  roadPathLength,
  townRoadCells,
  type TownRoadSegment,
} from '../townRoads.js';
import { RegionalRoadResolver } from '../generation/regionalRoadResolver.js';
import { MultiRoomStructureResolver } from '../generation/townStructureResolver.js';
import { collectRoadLinks, getRoadJunctions } from '../roadNetwork.js';
import { resolveRegionalLawResponse } from '../regionalLaw.js';
import type { MultiRoomStructurePlacement } from '../generation/multiRoomStructures.js';
import { TransitionContractResolver } from '../generation/transitionContracts.js';
import { SeededBiomeMap } from '../generation/biomeMap.js';
import { createWorldGenerationIdentity } from '../generation/worldGenerationIdentity.js';

describe('regional town roads', () => {
  it('connects towns across the seeded surface biome seams near the starting region', () => {
    const grid = defaultGameConfig.grid;
    const identity = createWorldGenerationIdentity(undefined, 1);
    const biomeMap = new SeededBiomeMap(identity);
    const towns = new MultiRoomStructureResolver(identity, biomeMap, grid);
    const transitions = new TransitionContractResolver(identity, biomeMap, grid);
    const roads = new RegionalRoadResolver(grid, biomeMap, towns, transitions);
    const road = roads.resolve('-17,-4,0');
    expect(road?.townIds[0]).not.toBe(road?.townIds[1]);
    expect(road?.points.length).toBeGreaterThan(1);
  });
  it('plans deterministic gate-to-gate links across room boundaries', () => {
    const grid = defaultGameConfig.grid;
    const identity = createWorldGenerationIdentity('town-road-test', 1);
    const original = new SeededBiomeMap(identity);
    const biomeMap = {
      getBiomeForRoomId: () => getBiomeDefinition('verdigris-basin'),
      createPalette: (roomId: string) => original.createPalette(roomId),
    };
    const towns = new MultiRoomStructureResolver(identity, biomeMap, grid);
    const transitions = new TransitionContractResolver(identity, biomeMap, grid);
    const first = new RegionalRoadResolver(grid, biomeMap, towns, transitions);
    const second = new RegionalRoadResolver(grid, biomeMap, towns, transitions);
    const found: Array<{ roomId: string; road: TownRoadSegment }> = [];
    for (let y = 40; y < 60; y += 1) {
      for (let x = 40; x < 100; x += 1) {
        const roomId = `${x},${y},0`;
        const road = first.resolve(roomId);
        if (road) found.push({ roomId, road });
      }
    }
    expect(found.length).toBeGreaterThan(1);
    for (const { roomId, road } of found.reverse()) {
      expect(second.resolve(roomId)).toEqual(road);
      expect(road.townIds[0]).not.toBe(road.townIds[1]);
      expect(townRoadCells(road, grid).size).toBeGreaterThan(0);
      expect(road.offset + roadPathLength(road.points)).toBeLessThanOrEqual(road.totalLength);
    }
    const group = found.filter(({ road }) => road.id === found[0].road.id);
    group.sort((a, b) => a.road.offset - b.road.offset);
    for (let i = 1; i < group.length; i += 1) {
      const a = group[i - 1];
      const b = group[i];
      const [ax, ay] = a.roomId.split(',').map(Number);
      const [bx, by] = b.roomId.split(',').map(Number);
      const last = a.road.points[a.road.points.length - 1];
      const firstPoint = b.road.points[0];
      expect(ax * grid.cols + last.x).toBe(bx * grid.cols + firstPoint.x);
      expect(ay * grid.rows + last.y).toBe(by * grid.rows + firstPoint.y);
      expect(a.road.offset + roadPathLength(a.road.points)).toBe(b.road.offset);
    }
    expect(first.resolve('40,40,1')).toBeUndefined();
  });

  it.each(['road-coverage-a', 'road-coverage-b', 'road-coverage-c'])(
    'serves all four reachable towns with connected gates for %s',
    (seed) => {
      const grid = defaultGameConfig.grid;
      const identity = createWorldGenerationIdentity(seed, 1);
      const original = new SeededBiomeMap(identity);
      const biomeMap = {
        getBiomeForRoomId: () => getBiomeDefinition('verdigris-basin'),
        createPalette: (roomId: string) => original.createPalette(roomId),
      };
      const towns = new MultiRoomStructureResolver(identity, biomeMap, grid);
      // Two facing gate pairs in one block, with clear land between them.
      vi.spyOn(towns, 'resolveRegionTown').mockImplementation((x, y, z) => {
        if (z !== 0 || x < 4 || x > 5 || y < 4 || y > 5) return null;
        const left = x * 10 + 2;
        const top = y * 10 + 2;
        const placement: MultiRoomStructurePlacement = {
          id: `town:${x},${y}`,
          kind: 'humanTown',
          anchor: { x: left, y: top, z },
          seed: x === 4 ? 2 : 0,
          bounds: { left, top, width: 4, height: 4, z },
        };
        return placement;
      });
      const transitions = new TransitionContractResolver(identity, biomeMap, grid);
      const roads = new RegionalRoadResolver(grid, biomeMap, towns, transitions);
      const townIds = new Set<string>();
      const routeIds = new Set<string>();
      const gatesByRoute = new Map<string, readonly [string, string]>();
      for (let y = 40; y < 60; y += 1) {
        for (let x = 40; x < 60; x += 1) {
          const road = roads.resolve(`${x},${y},0`);
          if (!road) continue;
          routeIds.add(road.id);
          for (const id of road.townIds) townIds.add(id);
          if (road.gateRoomIds) gatesByRoute.set(road.id, road.gateRoomIds);
        }
      }
      expect(townIds.size).toBe(4);
      expect(routeIds.size).toBeGreaterThanOrEqual(2);
      expect(gatesByRoute.size).toBe(routeIds.size);
      const gates = [...gatesByRoute.values()].flat();
      expect(new Set(gates).size).toBeGreaterThanOrEqual(townIds.size);
    },
  );

  it('connects adjacent blocks through a continuous seam and exposes junctions to regional law', () => {
    const grid = defaultGameConfig.grid;
    const identity = createWorldGenerationIdentity('joined-blocks', 1);
    const original = new SeededBiomeMap(identity);
    const biomeMap = {
      getBiomeForRoomId: () => getBiomeDefinition('verdigris-basin'),
      createPalette: (roomId: string) => original.createPalette(roomId),
    };
    const towns = new MultiRoomStructureResolver(identity, biomeMap, grid);
    vi.spyOn(towns, 'resolveRegionTown').mockImplementation((x, y, z) => {
      if (z !== 0 || x < 4 || x > 7 || y < 4 || y > 5) return null;
      const left = x * 10 + 2;
      const top = y * 10 + 2;
      return {
        id: `town:${x},${y}`,
        kind: 'humanTown',
        anchor: { x: left, y: top, z },
        seed: x % 2 ? 0 : 2,
        bounds: { left, top, width: 4, height: 4, z },
      };
    });
    const roads = new RegionalRoadResolver(
      grid,
      biomeMap,
      towns,
      new TransitionContractResolver(identity, biomeMap, grid),
    );
    const first = new Map<string, ReturnType<typeof roads.resolveAll>>();
    for (let y = 40; y < 60; y++) {
      for (let x = 40; x < 80; x++) {
        const roomId = `${x},${y},0`;
        first.set(roomId, roads.resolveAll(roomId));
      }
    }
    const seam = [...first].flatMap(([roomId, segments]) =>
      segments.flatMap((road) => {
        if (!roomId.startsWith('59,') || !road.nextRoomId?.startsWith('60,')) return [];
        const neighbor = first.get(road.nextRoomId)?.find((entry) => entry.id === road.id);
        return neighbor ? [{ road, neighbor }] : [];
      }),
    );
    expect(seam.length).toBeGreaterThan(0);
    for (const { road, neighbor } of seam) {
      expect(road.points[road.points.length - 1]).toEqual({
        x: grid.cols,
        y: neighbor.points[0].y,
      });
      expect(neighbor.points[0].x).toBe(0);
      expect(road.offset + roadPathLength(road.points)).toBe(neighbor.offset);
    }
    const rooms = [...first.values()].map((townRoads) => ({ townRoads }));
    expect(rooms.some((room) => getRoadJunctions(room).length > 0)).toBe(true);
    const [a, b] = seam[0].road.townIds;
    expect(resolveRegionalLawResponse(b, new Map([[a, 3]]), collectRoadLinks(rooms))).toMatchObject(
      { originTownId: a, responseLevel: 2, hops: 1 },
    );
  });

  it('schedules a separate stable police cruiser without replacing civilian traffic', () => {
    const road: TownRoadSegment = {
      id: 'police-road',
      townIds: ['a', 'b'],
      gateRoomIds: ['0,0,0', '2,0,0'],
      points: [
        { x: 0, y: 10.5 },
        { x: 64, y: 10.5 },
      ],
      offset: 0,
      totalLength: 64,
    };
    const fleet = getTownRoadTraffic(road, 1200);
    expect(fleet).toHaveLength(3);
    expect(fleet.filter((car) => car.kind === 'police')).toMatchObject([
      { id: 'police-road:police:0', driverActorId: 'actor:road-driver:police-road:police:0' },
    ]);
    for (let time = 0; time < 35000; time += 100) {
      const cars = getTownRoadTraffic(road, time);
      const occupied = new Set<string>();
      for (const car of cars) {
        for (const cell of getCarCollisionCells(car)) {
          const key = `${cell.x},${cell.y}`;
          expect(occupied.has(key)).toBe(false);
          occupied.add(key);
        }
      }
    }
  });

  it('reserves a five-tile corridor and derives repeatable traffic', () => {
    const road: TownRoadSegment = {
      id: 'test-road',
      townIds: ['a', 'b'],
      points: [
        { x: 0, y: 10.5 },
        { x: 32, y: 10.5 },
      ],
      offset: 0,
      totalLength: 32,
    };
    const cells = townRoadCells(road, defaultGameConfig.grid);
    expect(cells.size).toBe(32 * 5);
    expect(cells.has('0,10')).toBe(true);
    expect(cells.has('31,10')).toBe(true);
    expect(cells.has('16,7')).toBe(false);
    const first = getTownRoadTraffic(road, 1200);
    expect(first.length).toBe(2);
    expect(getTownRoadTraffic(road, 1200)).toEqual(first);
    expect(getTownRoadTraffic(road, 1400)).not.toEqual(first);
    for (let time = 0; time < 14000; time += 100) {
      const [a, b] = getTownRoadTraffic(road, time);
      const occupied = new Set(getCarCollisionCells(a).map((cell) => `${cell.x},${cell.y}`));
      expect(getCarCollisionCells(b).some((cell) => occupied.has(`${cell.x},${cell.y}`))).toBe(
        false,
      );
    }
  });

  it('puts some NPCs on bicycles instead of cars on the road', () => {
    // The known cyclist road from the vehicle integration tests.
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
    // Each segment sees one slot at a time; scan the route clock for a cyclist.
    let bicycle: ReturnType<typeof getTownRoadTraffic>[number] | undefined;
    let carSeen = false;
    for (let time = 0; time < 40000 && (!bicycle || !carSeen); time += 100) {
      for (const entry of getTownRoadTraffic(road, time)) {
        if (entry.kind === 'bicycle') bicycle ??= entry;
        else if (!entry.kind) carSeen = true;
      }
    }
    expect(bicycle).toMatchObject({
      health: BICYCLE_MAX_HEARTS,
      roadTraffic: true,
      roadTrafficSpeed: BICYCLE_ROAD_TRAFFIC_SPEED,
    });
    expect(BICYCLE_ROAD_TRAFFIC_SPEED).toBeLessThan(3.5);
    // A 1x2 bicycle hull, not a 2x3 car hull (checked axis-aligned, where the
    // rotated tile-overlap test would pad either vehicle).
    expect(getCarCollisionCells({ ...bicycle!, x: 10, y: 10, angle: 0 })).toHaveLength(2);
    expect(carSeen).toBe(true);
  });
});
