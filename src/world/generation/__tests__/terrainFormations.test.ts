import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../../config/gameConfig.js';
import { createRng } from '../../../core/rng.js';
import { vectorKey } from '../../../core/math.js';
import { getBiomeDefinition } from '../../biomes.js';
import { RoomGenerator } from '../../roomGenerator.js';
import type { EdgeAccessPlan, EdgeSide } from '../edgeAccess.js';
import { TerrainFormationResolver, type TerrainFormationRoomPlan } from '../terrainFormations.js';
import { SeededBiomeMap } from '../biomeMap.js';
import { MultiRoomStructureResolver } from '../townStructureResolver.js';
import { createWorldGenerationIdentity } from '../worldGenerationIdentity.js';

const grid = defaultGameConfig.grid;
const sides = ['north', 'south', 'west', 'east'] as const;
function access(): EdgeAccessPlan[] {
  return sides.map((side) => ({
    side,
    open: true,
    openingCenter: Math.floor((side === 'north' || side === 'south' ? grid.cols : grid.rows) / 2),
    openingWidth: 7,
    runupDepth: 5,
    reason: 'normalExit',
  }));
}

function fixture(seed: string, rockiness = 80, canClaim: (roomId: string) => boolean = () => true) {
  return new TerrainFormationResolver(
    grid,
    { getBiomeForRoomId: () => ({ ...getBiomeDefinition('jade-peak-province'), rockiness }) },
    createWorldGenerationIdentity(seed, 1),
    canClaim,
    access,
  );
}
function collect(resolver: TerrainFormationResolver, left = 8, top = 8) {
  const plans = new Map<string, TerrainFormationRoomPlan>();
  for (let y = top; y < top + 8; y += 1) {
    for (let x = left; x < left + 8; x += 1) {
      const id = `${x},${y},0`;
      const plan = resolver.resolve(id);
      if (plan) plans.set(id, plan);
    }
  }
  return plans;
}

function cell(side: EdgeSide, lane: number, depth: number) {
  return {
    x: side === 'west' ? depth : side === 'east' ? grid.cols - 1 - depth : lane,
    y: side === 'north' ? depth : side === 'south' ? grid.rows - 1 - depth : lane,
  };
}

function blocked(plan: TerrainFormationRoomPlan, side: EdgeSide, lane: number, depth = 0) {
  return plan.solidCells.has(vectorKey(cell(side, lane, depth)));
}

function checkSeam(
  a: TerrainFormationRoomPlan,
  b: TerrainFormationRoomPlan,
  side: 'east' | 'south',
) {
  const opposite = side === 'east' ? 'west' : 'north';
  const span = side === 'east' ? grid.rows : grid.cols;
  for (let lane = 0; lane < span; lane += 1) {
    const wall = blocked(a, side, lane);
    expect(blocked(b, opposite, lane)).toBe(wall);
    if (!wall) {
      for (let depth = 0; depth < 5; depth += 1) {
        expect(blocked(a, side, lane, depth)).toBe(false);
        expect(blocked(b, opposite, lane, depth)).toBe(false);
      }
    }
  }
  expect(
    a.internalAccess
      .filter((plan) => plan.side === side)
      .map(({ openingCenter, openingWidth }) => [openingCenter, openingWidth]),
  ).toEqual(
    b.internalAccess
      .filter((plan) => plan.side === opposite)
      .map(({ openingCenter, openingWidth }) => [openingCenter, openingWidth]),
  );
}

/** Measure an actual detour through the mask, not merely its solid fraction.
 * Pick opposing points on the open outer rim and compare BFS to Manhattan distance. */
function maximumDetour(plans: ReadonlyMap<string, TerrainFormationRoomPlan>): number {
  const first = plans.values().next().value;
  if (!first) return 1;
  const bounds = first.metadata.bounds;
  const width = bounds.width * grid.cols;
  const height = bounds.height * grid.rows;
  const solid = new Uint8Array(width * height);
  for (const [id, plan] of plans) {
    const [rx = 0, ry = 0] = id.split(',').map(Number);
    for (const key of plan.solidCells) {
      const [x = 0, y = 0] = key.split(',').map(Number);
      solid[((ry - bounds.top) * grid.rows + y) * width + (rx - bounds.left) * grid.cols + x] = 1;
    }
  }
  const pairs = [
    [Math.floor(height / 2) * width, Math.floor(height / 2) * width + width - 1],
    [Math.floor(width / 2), (height - 1) * width + Math.floor(width / 2)],
  ] as const;
  let max = 1;
  for (const [start, goal] of pairs) {
    const distances = new Int32Array(solid.length).fill(-1);
    const queue = [start];
    distances[start] = 0;
    for (let i = 0; i < queue.length && distances[goal] === -1; i += 1) {
      const current = queue[i]!;
      const x = current % width;
      const y = Math.floor(current / width);
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ] as const) {
        const nx = x + dx;
        const ny = y + dy;
        const next = ny * width + nx;
        if (
          nx < 0 ||
          ny < 0 ||
          nx >= width ||
          ny >= height ||
          solid[next] ||
          distances[next] !== -1
        )
          continue;
        distances[next] = distances[current]! + 1;
        queue.push(next);
      }
    }
    const direct =
      Math.abs((start % width) - (goal % width)) +
      Math.abs(Math.floor(start / width) - Math.floor(goal / width));
    expect(distances[goal]).toBeGreaterThanOrEqual(direct);
    max = Math.max(max, distances[goal]! / direct);
  }
  return max;
}

describe('regional terrain formations', () => {
  it('produces several coherent formation families and keeps shared seams safe in both directions', () => {
    const kinds = new Set<string>();
    let placed = 0;
    let sharedWalls = 0;
    let detour = 1;
    for (let n = 0; n < 24; n += 1) {
      const plans = collect(fixture(`formation-audit-${n}`));
      if (!plans.size) continue;
      placed += 1;
      detour = Math.max(detour, maximumDetour(plans));
      for (const [id, plan] of plans) {
        kinds.add(plan.metadata.kind);
        const [x = 0, y = 0] = id.split(',').map(Number);
        expect(plan.solidCells.size).toBeLessThanOrEqual(grid.cols * grid.rows * 0.74);
        for (const key of plan.solidCells) expect(plan.protectedCells.has(key)).toBe(true);
        for (const [side, neighbor] of [
          ['east', plans.get(`${x + 1},${y},0`)],
          ['south', plans.get(`${x},${y + 1},0`)],
        ] as const) {
          if (!neighbor) continue;
          expect(neighbor.metadata.id).toBe(plan.metadata.id);
          checkSeam(plan, neighbor, side);
          const span = side === 'east' ? grid.rows : grid.cols;
          for (let lane = 0; lane < span; lane += 1) {
            if (blocked(plan, side, lane)) sharedWalls += 1;
          }
        }
      }
    }
    expect(placed).toBeGreaterThan(0);
    expect(kinds.size).toBeGreaterThanOrEqual(2);
    expect(sharedWalls).toBeGreaterThan(0);
    expect(detour).toBeGreaterThan(1.1);
  }, 30_000);

  it('does not depend on query order and does not partially claim vetoed regions', () => {
    let found: Map<string, TerrainFormationRoomPlan> | undefined;
    let seed = '';
    for (let n = 0; n < 24 && !found; n += 1) {
      seed = `formation-order-${n}`;
      const plans = collect(fixture(seed));
      if (plans.size) found = plans;
    }
    expect(found).toBeDefined();
    const reverse = fixture(seed);
    for (const [id, plan] of [...found!.entries()].reverse()) {
      expect(reverse.resolve(id)).toEqual(plan);
    }
    expect(collect(fixture(seed, 80, () => false)).size).toBe(0);
  });

  it('adds setback exterior towers without changing town interiors or seam lanes', () => {
    const seed = 'terrain-town-wall-audit';
    const identity = createWorldGenerationIdentity(seed, 1);
    const legacy = { ...identity };
    delete legacy.terrainVersion;
    const modern = new RoomGenerator(grid, defaultGameConfig.world, createRng(seed), identity);
    const old = new RoomGenerator(grid, defaultGameConfig.world, createRng(seed), legacy);
    const towns = new MultiRoomStructureResolver(identity, new SeededBiomeMap(identity), grid);
    let added = 0;
    for (let y = 2; y <= 15; y += 1) {
      for (let x = -12; x <= 12; x += 1) {
        const id = `${x},${y},0`;
        const adjacency = towns.getTownAdjacency(id);
        if (!adjacency || !adjacency.adjacentSidesFacingTown?.length) continue;
        const before = old.generate(id);
        const after = modern.generate(id);
        expect(after.townPerimeter).toEqual(before.townPerimeter);
        const projectedSides = adjacency.adjacentSidesFacingTown;
        for (let ly = 0; ly < grid.rows; ly += 1) {
          for (let lx = 0; lx < grid.cols; lx += 1) {
            if (before.layout[ly]?.[lx] === after.layout[ly]?.[lx]) continue;
            expect(after.layout[ly]?.[lx]).toBe('#');
            expect(
              projectedSides.some((side) => {
                const horizontal = side === 'north' || side === 'south';
                const along = horizontal ? lx : ly;
                const span = horizontal ? grid.cols : grid.rows;
                const depth =
                  side === 'north'
                    ? ly
                    : side === 'south'
                      ? grid.rows - 1 - ly
                      : side === 'west'
                        ? lx
                        : grid.cols - 1 - lx;
                return depth >= 2 && depth < 4 && along >= 5 && along < span - 5;
              }),
            ).toBe(true);
            added += 1;
          }
        }
        // Compare geometry on an interior district with the same old identity.
        const core = towns.getTownMembership(
          `${adjacency.placement.anchor.x + 1},${adjacency.placement.anchor.y + 1},0`,
        );
        if (core)
          expect(modern.generate(core.roomId).layout).toEqual(old.generate(core.roomId).layout);
        if (added > 0) break;
      }
      if (added > 0) break;
    }
    expect(added).toBeGreaterThan(0);
  }, 30_000);

  it('keeps a pre-formation generation identity on legacy terrain', () => {
    const identity = createWorldGenerationIdentity('terrain-legacy');
    delete identity.terrainVersion;
    const generator = new RoomGenerator(
      grid,
      defaultGameConfig.world,
      createRng(identity.seed),
      identity,
    );
    for (const id of ['-15,6,0', '-14,6,0', '9,16,0', '10,16,0']) {
      expect(generator.generate(id).terrainFormation).toBeUndefined();
    }
  });

  it('projects real formation walls and preserves internal seam run-ups through the full pipeline', () => {
    const seed = 'terrain-pipeline-audit';
    const identity = createWorldGenerationIdentity(seed, 1);
    const create = () =>
      new RoomGenerator(grid, defaultGameConfig.world, createRng(seed), identity);
    const generator = create();
    let first: TerrainFormationRoomPlan | undefined;
    // Sable Depths covers much of the southern starter geography. Scan
    // contexts instead of materializing every unrelated room.
    for (let y = 3; y <= 20 && !first; y += 1) {
      for (let x = -20; x <= 20 && !first; x += 1) {
        const context = generator.createGenerationContext(`${x},${y},0`);
        generator.resolveBiomeMap(context);
        generator.resolveMultiRoomStructures(context);
        first = context.terrainFormation;
      }
    }
    expect(first).toBeDefined();
    const b = first!.metadata.bounds;
    const snapshots = new Map<string, ReturnType<RoomGenerator['generate']>>();
    for (let y = b.top; y < b.top + b.height; y += 1) {
      for (let x = b.left; x < b.left + b.width; x += 1) {
        const id = `${x},${y},${b.z}`;
        const context = generator.createGenerationContext(id);
        generator.resolveBiomeMap(context);
        generator.resolveMultiRoomStructures(context);
        const plan = context.terrainFormation!;
        expect(plan.metadata.id).toBe(first!.metadata.id);
        const room = generator.generate(id);
        snapshots.set(id, room);
        expect(room.terrainFormation?.id).toBe(plan.metadata.id);
        expect(room.townPerimeter).toBeUndefined();
        expect(room.townRoad).toBeUndefined();
        for (const key of plan.solidCells) {
          const [lx = 0, ly = 0] = key.split(',').map(Number);
          expect(room.layout[ly]?.[lx]).toBe('#');
        }
      }
    }
    const reverse = create();
    for (const [id, room] of [...snapshots.entries()].reverse()) {
      expect(reverse.generate(id).layout).toEqual(room.layout);
      const [x = 0, y = 0] = id.split(',').map(Number);
      for (const [side, other] of [
        ['east', snapshots.get(`${x + 1},${y},${b.z}`)],
        ['south', snapshots.get(`${x},${y + 1},${b.z}`)],
      ] as const) {
        if (!other) continue;
        const opposite = side === 'east' ? 'west' : 'north';
        const span = side === 'east' ? grid.rows : grid.cols;
        const tile = (r: typeof room, s: EdgeSide, lane: number, depth: number) => {
          const p = cell(s, lane, depth);
          return r.layout[p.y]?.[p.x];
        };
        for (let lane = 5; lane < span - 5; lane += 1) {
          const a = tile(room, side, lane, 0);
          const b = tile(other, opposite, lane, 0);
          expect(a === '#').toBe(b === '#');
          if (a !== '#') {
            for (let depth = 0; depth < 5; depth += 1) {
              expect(['#', '~']).not.toContain(tile(room, side, lane, depth));
              expect(['#', '~']).not.toContain(tile(other, opposite, lane, depth));
            }
          }
        }
      }
    }
  }, 30_000);
});
