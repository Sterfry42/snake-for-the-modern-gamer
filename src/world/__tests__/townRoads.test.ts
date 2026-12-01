import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { getCarCollisionCells } from '../../vehicles/carPhysics.js';
import { getBiomeDefinition } from '../biomes.js';
import {
  getTownRoadTraffic,
  roadPathLength,
  townRoadCells,
  type TownRoadSegment,
} from '../townRoads.js';
import { RegionalRoadResolver } from '../generation/regionalRoadResolver.js';
import { MultiRoomStructureResolver } from '../generation/townStructureResolver.js';
import { TransitionContractResolver } from '../generation/transitionContracts.js';
import { SeededBiomeMap } from '../generation/biomeMap.js';
import { createWorldGenerationIdentity } from '../generation/worldGenerationIdentity.js';

describe('regional town roads', () => {
  it('connects towns across the seeded surface biome seams near the starting region', () => {
    const grid = defaultGameConfig.grid;
    const identity = createWorldGenerationIdentity();
    const biomeMap = new SeededBiomeMap(identity);
    const towns = new MultiRoomStructureResolver(identity, biomeMap, grid);
    const transitions = new TransitionContractResolver(identity, biomeMap, grid);
    const roads = new RegionalRoadResolver(identity, grid, biomeMap, towns, transitions);
    const road = roads.resolve('-17,-4,0');
    expect(road?.townIds[0]).not.toBe(road?.townIds[1]);
    expect(road?.points.length).toBeGreaterThan(1);
  });
  it('plans deterministic gate-to-gate links across room boundaries', () => {
    const grid = defaultGameConfig.grid;
    const identity = createWorldGenerationIdentity('town-road-test');
    const original = new SeededBiomeMap(identity);
    const biomeMap = {
      getBiomeForRoomId: () => getBiomeDefinition('verdigris-basin'),
      createPalette: (roomId: string) => original.createPalette(roomId),
    };
    const towns = new MultiRoomStructureResolver(identity, biomeMap, grid);
    const transitions = new TransitionContractResolver(identity, biomeMap, grid);
    const first = new RegionalRoadResolver(identity, grid, biomeMap, towns, transitions);
    const second = new RegionalRoadResolver(identity, grid, biomeMap, towns, transitions);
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
});
