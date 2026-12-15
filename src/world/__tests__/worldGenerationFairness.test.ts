import { describe, expect, it } from 'vitest';
import { defaultGameConfig, type GridConfig } from '../../config/gameConfig.js';
import { vectorKey } from '../../core/math.js';
import { createRng } from '../../core/rng.js';
import { getBiomeForRoom } from '../biomes.js';
import {
  getMosaicCoastStarterRegionPlan,
  MosaicCoastRegionPlanner,
} from '../generation/mosaicCoastRegionPlan.js';
import { createWorldGenerationIdentity } from '../generation/worldGenerationIdentity.js';
import { tryPlaceQuestHouse } from '../questHouse.js';
import { RoomGenerator } from '../roomGenerator.js';
import { SafetyOperations } from '../generation/stages/safetyOperations.js';
import type { RoomSnapshot } from '../types.js';
import { tryPlaceVillage } from '../village.js';

type DirectionName = 'east' | 'west' | 'south' | 'north';

interface RoomCoord {
  x: number;
  y: number;
  z: number;
}

interface Direction {
  name: DirectionName;
  dx: number;
  dy: number;
}

const HARD_RUNUP_TILES = 5;

const DIRECTIONS: Direction[] = [
  { name: 'east', dx: 1, dy: 0 },
  { name: 'west', dx: -1, dy: 0 },
  { name: 'south', dx: 0, dy: 1 },
  { name: 'north', dx: 0, dy: -1 },
];

const FIXTURE_CENTERS: RoomCoord[] = [
  { x: 0, y: 0, z: 0 },
  { x: 3, y: -1, z: 0 },
  { x: 0, y: -9, z: 0 },
  { x: 0, y: 2, z: 0 },
  { x: -3, y: 0, z: 0 },
  { x: 6, y: 0, z: 0 },
  { x: -7, y: -6, z: 0 },
];

function roomId(coord: RoomCoord): string {
  return `${coord.x},${coord.y},${coord.z}`;
}

function generateNeighborhood(center: RoomCoord, radius: number): Map<string, RoomSnapshot> {
  const generator = new RoomGenerator(
    defaultGameConfig.grid,
    defaultGameConfig.world,
    createRng(`fairness:${roomId(center)}`),
    createWorldGenerationIdentity(`fairness:${roomId(center)}`),
  );
  const rooms = new Map<string, RoomSnapshot>();
  for (let y = center.y - radius; y <= center.y + radius; y += 1) {
    for (let x = center.x - radius; x <= center.x + radius; x += 1) {
      const coord = { x, y, z: center.z };
      rooms.set(roomId(coord), generator.generate(roomId(coord)));
    }
  }
  return rooms;
}

function generateArea(
  seed: string,
  minX: number,
  maxX: number,
  minY: number,
  maxY: number,
): Map<string, RoomSnapshot> {
  const generator = new RoomGenerator(
    defaultGameConfig.grid,
    defaultGameConfig.world,
    createRng(seed),
    createWorldGenerationIdentity(seed),
  );
  const rooms = new Map<string, RoomSnapshot>();
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const coord = { x, y, z: 0 };
      rooms.set(roomId(coord), generator.generate(roomId(coord)));
    }
  }
  return rooms;
}

describe('garage entrances', () => {
  it('keeps the audit seed garage doorway open after obstacle generation', () => {
    const rooms = generateArea('audit-4', -2, 2, -2, 2);
    const room = rooms.get('-1,-2,0')!;
    const garage = room.garage;
    expect(garage).toBeDefined();
    if (!garage) throw new Error('Missing audit garage');
    const { left, top, width, height } = garage.bounds;
    for (let x = left + width - 5; x <= left + width - 2; x++) {
      expect(room.layout[top + height - 1]?.[x]).toBe('.');
    }
  });
});

function isImmediatelySafe(tile: string | undefined): boolean {
  return tile !== undefined && tile !== '#' && tile !== '~';
}

function edgeCellsFor(
  _room: RoomSnapshot,
  grid: GridConfig,
  direction: Direction,
): Array<{ x: number; y: number }> {
  if (direction.name === 'east') {
    return Array.from({ length: grid.rows }, (_, y) => ({ x: grid.cols - 1, y }));
  }
  if (direction.name === 'west') {
    return Array.from({ length: grid.rows }, (_, y) => ({ x: 0, y }));
  }
  if (direction.name === 'south') {
    return Array.from({ length: grid.cols }, (_, x) => ({ x, y: grid.rows - 1 }));
  }
  return Array.from({ length: grid.cols }, (_, x) => ({ x, y: 0 }));
}

function runupCells(
  grid: GridConfig,
  direction: Direction,
  start: { x: number; y: number },
  length: number,
): Array<{ x: number; y: number }> {
  const cells: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < length; i += 1) {
    const x = start.x + direction.dx * i;
    const y = start.y + direction.dy * i;
    if (x < 0 || y < 0 || x >= grid.cols || y >= grid.rows) {
      break;
    }
    cells.push({ x, y });
  }
  return cells;
}

function roomSummary(room: RoomSnapshot): string {
  return `${room.id} ${room.biomeTitle} (${room.biomeId})\n${room.layout.join('\n')}`;
}

function emptyLayout(grid: GridConfig): string[][] {
  return Array.from({ length: grid.rows }, () => Array.from({ length: grid.cols }, () => '.'));
}

function filledLayout(grid: GridConfig, tile: string): string[][] {
  return Array.from({ length: grid.rows }, () => Array.from({ length: grid.cols }, () => tile));
}

function entranceRunupCells(grid: GridConfig, length: number): ReadonlySet<string> {
  const cells = new Set<string>();
  for (let y = 0; y < grid.rows; y += 1) {
    for (let x = 0; x < length && x < grid.cols; x += 1) {
      cells.add(vectorKey({ x, y }));
      cells.add(vectorKey({ x: grid.cols - 1 - x, y }));
    }
  }
  for (let x = 0; x < grid.cols; x += 1) {
    for (let y = 0; y < length && y < grid.rows; y += 1) {
      cells.add(vectorKey({ x, y }));
      cells.add(vectorKey({ x, y: grid.rows - 1 - y }));
    }
  }
  return cells;
}

function unsafeStructureTilesIn(cells: ReadonlySet<string>, layout: string[][]): string[] {
  const failures: string[] = [];
  for (const key of cells) {
    const [x = 0, y = 0] = key.split(',').map(Number);
    const tile = layout[y]?.[x];
    if (tile === '#' || tile === '~') {
      failures.push(`${key}=${tile}`);
    }
  }
  return failures;
}

function countTiles(room: RoomSnapshot, tiles: ReadonlySet<string>): number {
  return room.layout.reduce(
    (count, row) => count + [...row].filter((tile) => tiles.has(tile)).length,
    0,
  );
}

function exposureCells(room: RoomSnapshot, kind: string): Set<string> {
  return new Set(
    (room.mosaicCoast?.exposure ?? [])
      .filter((entry) => entry.kind === kind)
      .map((entry) => vectorKey(entry)),
  );
}

function passableCells(room: RoomSnapshot): Set<string> {
  const cells = new Set<string>();
  for (let y = 0; y < room.layout.length; y += 1) {
    for (let x = 0; x < room.layout[y].length; x += 1) {
      if (isImmediatelySafe(room.layout[y]?.[x])) {
        cells.add(vectorKey({ x, y }));
      }
    }
  }
  return cells;
}

function shortestPathToAny(
  room: RoomSnapshot,
  start: { x: number; y: number },
  targets: ReadonlySet<string>,
): number | null {
  const queue = [{ ...start, distance: 0 }];
  const visited = new Set([vectorKey(start)]);
  const directions = [
    { x: 1, y: 0 },
    { x: -1, y: 0 },
    { x: 0, y: 1 },
    { x: 0, y: -1 },
  ];
  while (queue.length > 0) {
    const current = queue.shift()!;
    if (targets.has(vectorKey(current))) {
      return current.distance;
    }
    for (const direction of directions) {
      const next = { x: current.x + direction.x, y: current.y + direction.y };
      const key = vectorKey(next);
      if (visited.has(key) || !isImmediatelySafe(room.layout[next.y]?.[next.x])) {
        continue;
      }
      visited.add(key);
      queue.push({ ...next, distance: current.distance + 1 });
    }
  }
  return null;
}

function hasRiverSegment(room: RoomSnapshot, grid: GridConfig): boolean {
  if (room.biomeId === 'sunken-ocean') {
    return false;
  }
  const westEastWater = Array.from({ length: grid.rows }, (_, y) => y).some(
    (y) => room.layout[y]?.[0] === '~' && room.layout[y]?.[grid.cols - 1] === '~',
  );
  const northSouthWater = Array.from({ length: grid.cols }, (_, x) => x).some(
    (x) => room.layout[0]?.[x] === '~' && room.layout[grid.rows - 1]?.[x] === '~',
  );
  return westEastWater || northSouthWater;
}

function sharedWallRun(
  first: RoomSnapshot | undefined,
  second: RoomSnapshot | undefined,
  direction: 'east' | 'south',
  grid: GridConfig,
): number {
  if (
    !first ||
    !second ||
    first.biomeId === 'elderwood-maze' ||
    second.biomeId === 'elderwood-maze'
  ) {
    return 0;
  }
  if (first.biomeId === 'sunken-ocean' || second.biomeId === 'sunken-ocean') {
    return 0;
  }

  let best = 0;
  let current = 0;
  const length = direction === 'east' ? grid.rows : grid.cols;
  for (let i = 0; i < length; i += 1) {
    const firstTile =
      direction === 'east' ? first.layout[i]?.[grid.cols - 1] : first.layout[grid.rows - 1]?.[i];
    const secondTile = direction === 'east' ? second.layout[i]?.[0] : second.layout[0]?.[i];
    if (firstTile === '#' && secondTile === '#') {
      current += 1;
      best = Math.max(best, current);
    } else {
      current = 0;
    }
  }
  return best;
}

function oppositeEdgeTile(
  room: RoomSnapshot,
  direction: 'east' | 'south',
  index: number,
  grid: GridConfig,
): string | undefined {
  return direction === 'east'
    ? room.layout[index]?.[grid.cols - 1]
    : room.layout[grid.rows - 1]?.[index];
}

const TOWN_CORNER_EDGES: Record<
  'northWest' | 'northEast' | 'southWest' | 'southEast',
  readonly ['north' | 'south' | 'east' | 'west', 'north' | 'south' | 'east' | 'west']
> = {
  northWest: ['north', 'west'],
  northEast: ['north', 'east'],
  southWest: ['south', 'west'],
  southEast: ['south', 'east'],
};

function townBlockedSides(room: RoomSnapshot): ReadonlySet<string> {
  const blocked = new Set<string>(room.townPerimeter?.sidesFacingTown ?? []);
  for (const corner of room.townPerimeter?.cornersFacingTown ?? []) {
    for (const side of TOWN_CORNER_EDGES[corner]) {
      blocked.add(side);
    }
  }
  return blocked;
}

function neighborEdgeTile(
  room: RoomSnapshot,
  direction: 'east' | 'south',
  index: number,
): string | undefined {
  return direction === 'east' ? room.layout[index]?.[0] : room.layout[0]?.[index];
}

function passableEdgeRunupClear(
  room: RoomSnapshot,
  side: 'east' | 'west' | 'south' | 'north',
  index: number,
  grid: GridConfig,
): boolean {
  const inward =
    side === 'east'
      ? { x: grid.cols - 1, y: index, dx: -1, dy: 0 }
      : side === 'west'
        ? { x: 0, y: index, dx: 1, dy: 0 }
        : side === 'south'
          ? { x: index, y: grid.rows - 1, dx: 0, dy: -1 }
          : { x: index, y: 0, dx: 0, dy: 1 };
  for (let step = 0; step < HARD_RUNUP_TILES; step += 1) {
    const tile = room.layout[inward.y + inward.dy * step]?.[inward.x + inward.dx * step];
    if (!isImmediatelySafe(tile)) {
      return false;
    }
  }
  return true;
}

describe('world generation fairness', () => {
  it('provides a hard five-tile run-up inward from every safe border entry tile', () => {
    const failures: string[] = [];

    for (const center of FIXTURE_CENTERS) {
      const rooms = generateNeighborhood(center, 1);
      for (const room of rooms.values()) {
        if (room.town || room.townPerimeter) {
          continue;
        }
        for (const direction of DIRECTIONS) {
          const inward = { name: direction.name, dx: -direction.dx, dy: -direction.dy };
          for (const entry of edgeCellsFor(room, defaultGameConfig.grid, direction)) {
            if (!isImmediatelySafe(room.layout[entry.y]?.[entry.x])) {
              continue;
            }
            const runup = runupCells(defaultGameConfig.grid, inward, entry, HARD_RUNUP_TILES);
            const unsafe = runup.find((cell) => !isImmediatelySafe(room.layout[cell.y]?.[cell.x]));
            if (unsafe) {
              failures.push(
                [
                  `${room.id} has a safe ${direction.name} entry at (${entry.x},${entry.y}) but hard run-up hits (${unsafe.x},${unsafe.y})=${room.layout[unsafe.y]?.[unsafe.x]}`,
                  `run-up: ${runup.map((cell) => `(${cell.x},${cell.y})=${room.layout[cell.y]?.[cell.x]}`).join(' ')}`,
                  roomSummary(room),
                ].join('\n\n'),
              );
            }
          }
        }
      }
    }

    expect(failures).toEqual([]);
  });

  it('reproduces generated rooms for the same fairness fixture seed', () => {
    for (const center of FIXTURE_CENTERS) {
      const first = generateNeighborhood(center, 1);
      const second = generateNeighborhood(center, 1);
      for (const [id, room] of first) {
        expect(second.get(id)?.layout).toEqual(room.layout);
        expect(second.get(id)?.biomeId).toBe(room.biomeId);
        expect(second.get(id)?.portals).toEqual(room.portals);
      }
    }
  });

  it('clears only a local spawn corridor instead of whole rows', () => {
    const safety = new SafetyOperations(defaultGameConfig.world);
    const guard = safety.createSpawnGuard(defaultGameConfig.world.originRoomId);
    const layout = filledLayout(defaultGameConfig.grid, '#');

    guard?.clear(layout);

    expect(layout[12]?.[3]).toBe('.');
    expect(layout[12]?.[7]).toBe('.');
    expect(layout[12]?.[17]).toBe('.');
    expect(layout[12]?.[18]).toBe('#');
    expect(layout[11]?.[17]).toBe('.');
    expect(layout[13]?.[17]).toBe('.');
    expect(layout[12]?.[0]).toBe('#');
    expect(layout[12]?.[defaultGameConfig.grid.cols - 1]).toBe('#');
  });

  it('places local structures without relying on entrance run-up cleanup', () => {
    const forbiddenCells = entranceRunupCells(defaultGameConfig.grid, HARD_RUNUP_TILES);

    const houseLayout = emptyLayout(defaultGameConfig.grid);
    const house = tryPlaceQuestHouse(houseLayout, defaultGameConfig.grid, createRng('fair-house'), {
      forbiddenCells,
      margin: HARD_RUNUP_TILES,
    });
    expect(house).not.toBeNull();
    expect(unsafeStructureTilesIn(forbiddenCells, houseLayout)).toEqual([]);

    const villageLayout = emptyLayout(defaultGameConfig.grid);
    const village = tryPlaceVillage(
      villageLayout,
      defaultGameConfig.grid,
      createRng('fair-village'),
      'verdigris-basin',
      {
        forbiddenCells,
        margin: HARD_RUNUP_TILES,
      },
    );
    expect(village).not.toBeNull();
    expect(unsafeStructureTilesIn(forbiddenCells, villageLayout)).toEqual([]);
  });

  it('keeps rivers out of the starting neighborhood', () => {
    const rooms = generateNeighborhood({ x: 0, y: 0, z: 0 }, 1);
    const wateryRooms = [...rooms.values()].filter((room) =>
      room.layout.some((row) => row.includes('~')),
    );
    expect(wateryRooms.map((room) => room.id)).toEqual([]);
  });

  it('spawns optional structures and cross-room features in a broad generated area', () => {
    const rooms = generateArea('spawn-sanity', -18, 18, -18, 18);
    const villages = [...rooms.values()].filter((room) => room.village);
    const goblinCamps = [...rooms.values()].filter((room) => room.goblinCamp);
    const questHouses = [...rooms.values()].filter((room) => room.questGiver && !room.village);
    const rivers = [...rooms.values()].filter((room) =>
      hasRiverSegment(room, defaultGameConfig.grid),
    );

    let crossRoomBoundaryWalls = 0;
    for (let y = -18; y <= 18; y += 1) {
      for (let x = -18; x <= 18; x += 1) {
        const current = rooms.get(`${x},${y},0`);
        if (
          sharedWallRun(current, rooms.get(`${x + 1},${y},0`), 'east', defaultGameConfig.grid) >= 4
        ) {
          crossRoomBoundaryWalls += 1;
        }
        if (
          sharedWallRun(current, rooms.get(`${x},${y + 1},0`), 'south', defaultGameConfig.grid) >= 4
        ) {
          crossRoomBoundaryWalls += 1;
        }
      }
    }

    expect(villages.length).toBeGreaterThan(0);
    expect(goblinCamps.length).toBeGreaterThan(0);
    expect(questHouses.length).toBeGreaterThan(0);
    expect(rivers.length).toBeGreaterThan(0);
    expect(crossRoomBoundaryWalls).toBeGreaterThan(0);
  }, 30_000);

  it('keeps adjacent cross-room barrier edges mutually blocked or mutually passable', () => {
    const min = -18;
    const max = 18;
    const rooms = generateArea('cross-room-edge-consistency', min, max, min, max);
    const failures: string[] = [];

    for (let y = min; y <= max; y += 1) {
      for (let x = min; x <= max; x += 1) {
        for (const direction of ['east', 'south'] as const) {
          const first = rooms.get(`${x},${y},0`);
          const second = rooms.get(direction === 'east' ? `${x + 1},${y},0` : `${x},${y + 1},0`);
          if (!first || !second) {
            continue;
          }
          const oppositeSide = direction === 'east' ? 'west' : 'north';
          // Town district rooms are fully walled interiors; town perimeter rooms
          // are deliberately walled only on the sides (and corners) facing the
          // town. Every other border edge is normal terrain and must stay
          // mutually consistent with its neighbor.
          if (
            first.town ||
            second.town ||
            townBlockedSides(first).has(direction) ||
            townBlockedSides(second).has(oppositeSide)
          ) {
            continue;
          }
          const length =
            direction === 'east' ? defaultGameConfig.grid.rows : defaultGameConfig.grid.cols;
          for (let index = 0; index < length; index += 1) {
            const firstTile = oppositeEdgeTile(first, direction, index, defaultGameConfig.grid);
            const secondTile = neighborEdgeTile(second, direction, index);
            const firstBlocked = firstTile === '#';
            const secondBlocked = secondTile === '#';
            if (firstBlocked === secondBlocked) {
              continue;
            }
            const openRoom = firstBlocked ? second : first;
            const openSide = firstBlocked ? (direction === 'east' ? 'west' : 'north') : direction;
            if (passableEdgeRunupClear(openRoom, openSide, index, defaultGameConfig.grid)) {
              failures.push(
                `${first.id} ${direction} edge ${index}=${firstTile} mismatches ${second.id} opposite=${secondTile}`,
              );
            }
          }
        }
      }
    }

    expect(failures.slice(0, 12)).toEqual([]);
    expect(failures).toHaveLength(0);
  }, 30_000);

  it('assigns multiple first-class room archetypes across generated rooms', () => {
    const rooms = generateArea('archetype-sanity', -12, 12, -12, 12);
    const archetypes = new Set([...rooms.values()].map((room) => room.archetypeId));

    expect(archetypes.has('classic')).toBe(true);
    expect(archetypes.has('open-clearing')).toBe(true);
    expect(archetypes.has('four-corners')).toBe(true);
    expect(archetypes.has('choke-point')).toBe(true);
    expect(archetypes.size).toBeGreaterThanOrEqual(4);
  });

  it('does not flatten the full starting neighborhood into open clearings', () => {
    const rooms = generateNeighborhood({ x: 0, y: 0, z: 0 }, 1);
    expect(rooms.get('0,0,0')?.archetypeId).toBe('classic');

    const openClearingRooms = [...rooms.values()].filter(
      (room) => room.archetypeId === 'open-clearing',
    );
    expect(openClearingRooms).toEqual([]);
  });

  it('uses open clearings as structure-friendly rooms instead of empty rooms', () => {
    const rooms = generateArea('open-clearing-structure-sanity', -24, 24, -24, 24);
    const openClearings = [...rooms.values()].filter(
      (room) =>
        room.archetypeId === 'open-clearing' &&
        room.biomeId !== 'sunken-ocean' &&
        room.biomeId !== 'elderwood-maze',
    );

    expect(openClearings.length).toBeGreaterThan(0);
    expect(
      openClearings.every((room) => {
        const hasNpcStructure = Boolean(
          room.village ||
          room.goblinCamp ||
          room.town ||
          room.townPerimeter ||
          room.questGiver ||
          room.snakeMcDonalds ||
          room.shrine ||
          room.ramenStand ||
          room.koiPond ||
          room.tenguCamp ||
          room.roadsideMonument ||
          room.allNiteDiner ||
          room.fireworkStand ||
          room.jackalopeLodge ||
          room.molemanDigSite,
        );
        const hasLake = countTiles(room, new Set(['~'])) > 0;
        const hasStructuredDressing = countTiles(room, new Set(['G', 'M', 'S', 'A', 'N', 'U'])) > 0;
        return hasNpcStructure || hasLake || hasStructuredDressing;
      }),
    ).toBe(true);
  }, 30_000);

  it('reports biome-owned archetypes for ocean and dense forest rooms', () => {
    const rooms = generateArea('biome-archetype-sanity', -12, 12, -12, 12);
    const ocean = [...rooms.values()].find((room) => room.biomeId === 'sunken-ocean');
    const denseForest = [...rooms.values()].find((room) => room.biomeId === 'elderwood-maze');

    expect(ocean?.archetypeId).toBe('ocean');
    expect(denseForest?.archetypeId).toBe('dense-forest');
  });

  it('maps Liberty Badlands into the intended southwest coordinate band', () => {
    expect(getBiomeForRoom('-7,-6,0').id).toBe('liberty-badlands');
    expect(getBiomeForRoom('-5,-3,0').id).toBe('liberty-badlands');
    expect(getBiomeForRoom('-4,-6,0').id).toBe('jade-peak-province');
  });

  it('maps Mosaic Coast into the intended northern starter rectangle', () => {
    expect(getBiomeForRoom('-4,-11,0').id).toBe('mosaic-coast');
    expect(getBiomeForRoom('2,-9,0').id).toBe('mosaic-coast');
    expect(getBiomeForRoom('0,-8,0').id).toBe('jade-peak-province');
    expect(getBiomeForRoom('0,-12,0').id).toBe('sunken-ocean');
    expect(getBiomeForRoom('0,0,0').id).toBe('verdigris-basin');
    expect(getBiomeForRoom('0,-1,0').id).toBe('home-hearth');
  });

  it('generates Mosaic Coast rooms with shade routes, cooling, and exposure metadata', () => {
    const rooms = generateArea('mosaic-coast-sanity', -4, 2, -11, -9);
    const mosaicRooms = [...rooms.values()].filter((room) => room.biomeId === 'mosaic-coast');
    const archetypes = new Set(mosaicRooms.map((room) => room.archetypeId));

    expect(mosaicRooms).toHaveLength(21);
    expect(archetypes.has('mosaic-arrival')).toBe(true);
    expect(mosaicRooms.some((room) => room.mosaicCoast?.tapasBar)).toBe(true);
    expect(
      mosaicRooms.every((room) => {
        const exposureKinds = new Set(room.mosaicCoast?.exposure.map((entry) => entry.kind));
        return (
          room.mosaicCoast &&
          exposureKinds.has('direct-sun') &&
          exposureKinds.has('shade') &&
          exposureKinds.has('cooling') &&
          (room.temperatureReliefs?.some((relief) => relief.kind === 'cool') ?? false)
        );
      }),
    ).toBe(true);
  });

  it('uses a seeded Mosaic Coast region plan for the starter rectangle', () => {
    const identity = createWorldGenerationIdentity('mosaic-district-plan');
    const planner = new MosaicCoastRegionPlanner(identity);
    const starter = getMosaicCoastStarterRegionPlan(identity);
    const rooms = generateArea('mosaic-district-plan', -4, 2, -11, -9);

    expect(starter.bounds).toMatchObject({ left: -4, top: -11, width: 7, height: 3, z: 0 });
    expect(starter.entrySide).toBe('south');
    expect(starter.landmarkNodes.arrival).toEqual({ x: -1, y: -9, z: 0 });
    expect(starter.landmarkNodes.fountain).toEqual({ x: 2, y: -9, z: 0 });
    expect(starter.landmarkNodes.tapas).toEqual({ x: 0, y: -10, z: 0 });
    expect(starter.landmarkNodes.gaudiApproach).toEqual({ x: 1, y: -11, z: 0 });
    expect(starter.landmarkNodes.elDracArena).toEqual({ x: 2, y: -11, z: 0 });

    for (const [id, room] of rooms) {
      const plan = planner.getRoomPlan(id);
      expect(room.biomeId).toBe('mosaic-coast');
      expect(room.archetypeId).toBe(plan.archetypeId);
    }
  });

  it('keeps required Mosaic landmarks while seed can change generated zone layout', () => {
    const first = generateArea('mosaic-seed-a', -4, 2, -11, -9);
    const second = generateArea('mosaic-seed-b', -4, 2, -11, -9);
    const firstZones = new Set([...first.values()].map((room) => `${room.id}:${room.archetypeId}`));
    const secondZones = new Set(
      [...second.values()].map((room) => `${room.id}:${room.archetypeId}`),
    );

    expect(first.get('-1,-9,0')?.archetypeId).toBe('mosaic-arrival');
    expect(second.get('-1,-9,0')?.archetypeId).toBe('mosaic-arrival');
    expect(first.get('0,-10,0')?.mosaicCoast?.tapasBar).toBeTruthy();
    expect(second.get('0,-10,0')?.mosaicCoast?.tapasBar).toBeTruthy();
    expect(first.get('2,-11,0')?.mosaicCoast?.gaudiPark?.bossEntrance).toBeTruthy();
    expect(second.get('2,-11,0')?.mosaicCoast?.gaudiPark?.bossEntrance).toBeTruthy();
    expect([...firstZones].some((entry) => !secondZones.has(entry))).toBe(true);
  });

  it('creates valid non-starter Mosaic Coast region plans without coordinate fallback', () => {
    const first = new MosaicCoastRegionPlanner(createWorldGenerationIdentity('mosaic-region-a'));
    const second = new MosaicCoastRegionPlanner(createWorldGenerationIdentity('mosaic-region-a'));
    const different = new MosaicCoastRegionPlanner(
      createWorldGenerationIdentity('mosaic-region-b'),
    );
    const roomId = '24,-17,0';
    const plan = first.getRoomPlan(roomId);

    expect(plan.region.id).not.toContain('-4,-11');
    expect(plan.region.landmarkNodes.arrival).toBeDefined();
    expect(plan.region.landmarkNodes.fountain).toBeDefined();
    expect(plan.region.mainAlleySpine.length).toBeGreaterThan(0);
    expect(second.getRoomPlan(roomId).region).toEqual(plan.region);
    expect(different.getRoomPlan(roomId).region).not.toEqual(plan.region);
  });

  it('keeps normal Mosaic Coast accent floors sparse and generic rivers absent', () => {
    const rooms = generateArea('mosaic-accent-ratio', -4, 2, -11, -9);
    const failures: string[] = [];
    for (const room of rooms.values()) {
      const total = defaultGameConfig.grid.cols * defaultGameConfig.grid.rows;
      const accentRatio = countTiles(room, new Set(['M'])) / total;
      const gaudi =
        room.archetypeId === 'gaudi-park-approach' || room.archetypeId === 'el-drac-arena';
      if (!gaudi && accentRatio > 0.08) {
        failures.push(`${room.id} accent ratio ${accentRatio}`);
      }
      if (hasRiverSegment(room, defaultGameConfig.grid)) {
        failures.push(`${room.id} has a generic river`);
      }
    }
    expect(failures).toEqual([]);
  });

  it('keeps Mosaic Coast passability, shade, and cooling fair from safe entries', () => {
    const rooms = generateArea('mosaic-route-fairness', -4, 2, -11, -9);
    const failures: string[] = [];
    for (const room of rooms.values()) {
      const passableRatio =
        passableCells(room).size / (defaultGameConfig.grid.cols * defaultGameConfig.grid.rows);
      const wallRatio =
        countTiles(room, new Set(['#'])) /
        (defaultGameConfig.grid.cols * defaultGameConfig.grid.rows);
      if (passableRatio < 0.58) {
        failures.push(`${room.id} passable ratio ${passableRatio}`);
      }
      if (wallRatio > 0.28) {
        failures.push(`${room.id} wall ratio ${wallRatio}`);
      }
      const shade = exposureCells(room, 'shade');
      const cooling = exposureCells(room, 'cooling');
      for (const direction of DIRECTIONS) {
        for (const entry of edgeCellsFor(room, defaultGameConfig.grid, direction)) {
          if (!isImmediatelySafe(room.layout[entry.y]?.[entry.x])) {
            continue;
          }
          const shadeDistance = shortestPathToAny(room, entry, shade);
          const coolingDistance = shortestPathToAny(room, entry, cooling);
          if (shadeDistance === null || shadeDistance > 6) {
            failures.push(
              `${room.id} ${direction.name} entry ${entry.x},${entry.y} shade ${shadeDistance}`,
            );
          }
          if (coolingDistance === null || coolingDistance > 28) {
            failures.push(
              `${room.id} ${direction.name} entry ${entry.x},${entry.y} cooling ${coolingDistance}`,
            );
          }
        }
      }
    }
    expect(failures.slice(0, 20)).toEqual([]);
    expect(failures).toHaveLength(0);
  });

  it('keeps Mosaic Coast shoreline transitions dry on both sides of the ocean boundary', () => {
    const rooms = generateArea('mosaic-ocean-transition', -4, 2, -12, -11);
    const failures: string[] = [];
    let checkedOceanTransitions = 0;
    for (let x = -4; x <= 2; x += 1) {
      const ocean = rooms.get(`${x},-12,0`);
      const mosaic = rooms.get(`${x},-11,0`);
      if (ocean?.biomeId !== 'sunken-ocean') {
        continue;
      }
      checkedOceanTransitions += 1;
      expect(mosaic?.biomeId).toBe('mosaic-coast');
      for (let col = 0; col < defaultGameConfig.grid.cols; col += 1) {
        const oceanTile = ocean?.layout[defaultGameConfig.grid.rows - 1]?.[col];
        const mosaicTile = mosaic?.layout[0]?.[col];
        const eitherOpen = isImmediatelySafe(oceanTile) || isImmediatelySafe(mosaicTile);
        if (!eitherOpen) {
          continue;
        }
        if (oceanTile === '~' || mosaicTile === '~') {
          failures.push(`${x} col ${col} ocean=${oceanTile} mosaic=${mosaicTile}`);
        }
      }
    }
    expect(checkedOceanTransitions).toBeGreaterThan(0);
    expect(failures).toEqual([]);
  });

  it('keeps Mosaic Coast canopy shade passable and trunks solid', () => {
    const rooms = generateArea('mosaic-canopy', -4, 2, -11, -9);
    const grove = [...rooms.values()].find((room) => room.archetypeId === 'orange-grove-courtyard');
    expect(grove).toBeDefined();
    for (const tree of grove?.mosaicCoast?.canopyTrees ?? []) {
      expect(grove?.layout[tree.trunk.y]?.[tree.trunk.x]).toBe('#');
      for (const canopy of tree.canopy) {
        expect(grove?.layout[canopy.y]?.[canopy.x]).toBe('t');
        expect(
          grove?.mosaicCoast?.exposure.some(
            (entry) => entry.x === canopy.x && entry.y === canopy.y && entry.kind === 'shade',
          ),
        ).toBe(true);
      }
    }
  });

  it('places tapas courtyard metadata deterministically', () => {
    const first = generateArea('mosaic-tapas', -4, 2, -11, -9);
    const second = generateArea('mosaic-tapas', -4, 2, -11, -9);
    const tapas = first.get('0,-10,0');
    expect(tapas?.archetypeId).toBe('tapas-crawl-room');
    expect(tapas?.mosaicCoast?.tapasBar?.minigameSeed).toBe(
      second.get('0,-10,0')?.mosaicCoast?.tapasBar?.minigameSeed,
    );
    expect(tapas?.mosaicCoast?.tapasBar?.tableCells.length).toBeGreaterThan(0);
  });

  it('does not repaint Mosaic Coast base layout over claimed town or perimeter rooms', () => {
    const generator = new RoomGenerator(
      defaultGameConfig.grid,
      defaultGameConfig.world,
      createRng('mosaic-claimed-guard'),
      createWorldGenerationIdentity('mosaic-claimed-guard'),
    );

    const townContext = generator.createGenerationContext('0,-9,0');
    townContext.isMosaicCoast = true;
    townContext.isOcean = false;
    townContext.townMembership = {
      roomId: '0,-9,0',
      role: 'inside',
      district: 'townCenter',
      placement: {
        id: 'fixture-town',
        kind: 'humanTown',
        anchor: { x: 0, y: -9, z: 0 },
        seed: 1,
        bounds: { left: 0, top: -9, width: 2, height: 2, z: 0 },
      },
    };
    townContext.canvas.set(4, 4, '#');
    generator.applyBiomeBaseTerrain(townContext);
    expect(townContext.layout[4]?.[4]).toBe('#');
    expect(townContext.mosaicCoast).toBeUndefined();

    const perimeterContext = generator.createGenerationContext('1,-9,0');
    perimeterContext.isMosaicCoast = true;
    perimeterContext.isOcean = false;
    perimeterContext.townPerimeter = { townId: 'fixture-town', sideFacingTown: 'west' };
    perimeterContext.canvas.set(8, 8, '#');
    generator.applyBiomeBaseTerrain(perimeterContext);
    expect(perimeterContext.layout[8]?.[8]).toBe('#');
    expect(perimeterContext.mosaicCoast).toBeUndefined();
  });

  it('keeps Mosaic Coast exposure deterministic for the same seed', () => {
    const first = generateArea('mosaic-coast-determinism', -4, 2, -11, -9);
    const second = generateArea('mosaic-coast-determinism', -4, 2, -11, -9);

    for (const [id, room] of first) {
      expect(second.get(id)?.layout).toEqual(room.layout);
      expect(second.get(id)?.archetypeId).toEqual(room.archetypeId);
      expect(second.get(id)?.mosaicCoast).toEqual(room.mosaicCoast);
    }
  });

  it('keeps the common biome borders several rooms away from spawn', () => {
    expect(getBiomeForRoom('0,5,0').id).toBe('verdigris-basin');
    expect(getBiomeForRoom('0,6,0').id).toBe('sable-depths');
    expect(getBiomeForRoom('-5,0,0').id).toBe('verdigris-basin');
    expect(getBiomeForRoom('-6,0,0').id).toBe('ember-waste');
    expect(getBiomeForRoom('5,0,0').id).toBe('verdigris-basin');
    expect(getBiomeForRoom('6,0,0').id).toBe('elderwood-maze');
    expect(getBiomeForRoom('10,2,0').id).toBe('moonlit-parish');
    expect(getBiomeForRoom('0,-4,0').id).toBe('verdigris-basin');
    expect(getBiomeForRoom('3,-5,0').id).toBe('gloam-garden');
  });

  it('generates Liberty Badlands archetypes and signature structures across its region', () => {
    const rooms = generateArea('liberty-badlands-sanity', -10, -5, -8, -3);
    const libertyRooms = [...rooms.values()].filter((room) => room.biomeId === 'liberty-badlands');
    const archetypes = new Set(libertyRooms.map((room) => room.archetypeId));

    expect(libertyRooms.length).toBeGreaterThan(0);
    expect(archetypes.has('billboard-maze')).toBe(true);
    expect(archetypes.has('firework-field')).toBe(true);
    expect(archetypes.has('monument-plaza')).toBe(true);
    expect(archetypes.has('motel-pool-ruins')).toBe(true);
    expect(archetypes.has('interstate-cut')).toBe(true);
    expect(
      libertyRooms.some(
        (room) =>
          room.allNiteDiner ||
          room.roadsideMonument ||
          room.fireworkStand ||
          room.jackalopeLodge ||
          room.koiPond ||
          room.motelPool ||
          room.billboardOracle ||
          room.roadCrew ||
          room.gridironYard,
      ),
    ).toBe(true);
  });
});
