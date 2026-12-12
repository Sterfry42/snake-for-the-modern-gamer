import { describe, expect, it, vi } from 'vitest';
import { defaultGameConfig } from '../../../config/gameConfig.js';
import { createRng } from '../../../core/rng.js';
import { vectorKey } from '../../../core/math.js';
import { getBiomeDefinition } from '../../biomes.js';
import { RoomGenerator } from '../../roomGenerator.js';
import type { RoomSnapshot } from '../../types.js';
import { townRoadCells } from '../../townRoads.js';
import { SeededBiomeMap } from '../biomeMap.js';
import { GeographyField, formationPalette } from '../geographyField.js';
import {
  createLandscapeResolver,
  TerrainFormationResolver,
  type TerrainFormationRoomPlan,
} from '../terrainFormations.js';
import {
  MultiRoomStructureResolver,
  getHumanTownDistricts,
  getHumanTownFootprint,
  getHumanTownEntranceRoomId,
  getHumanTownExitRoomIds,
} from '../townStructureResolver.js';
import type { MultiRoomStructurePlacement } from '../multiRoomStructures.js';
import { RegionalRoadResolver } from '../regionalRoadResolver.js';
import { TransitionContractResolver } from '../transitionContracts.js';
import type { EdgeAccessPlan } from '../edgeAccess.js';
import { auditTerrainAtlas, type TerrainRoomDiagnostics } from '../terrainDiagnostics.js';
import { createWorldGenerationIdentity } from '../worldGenerationIdentity.js';
import { CrossRoomFeatureOperations } from '../stages/crossRoomFeatureOperations.js';
import { OceanOperations } from '../stages/oceanOperations.js';
import { TerrainCanvas } from '../terrainCanvas.js';

const grid = defaultGameConfig.grid;
function flatBiome(seed: string) {
  const original = new SeededBiomeMap(createWorldGenerationIdentity(seed));
  return {
    getBiomeForRoomId: () => ({ ...getBiomeDefinition('jade-peak-province'), rockiness: 90 }),
    createPalette: (id: string) => original.createPalette(id),
  };
}

function fixture(seed: string) {
  const access = (): EdgeAccessPlan[] =>
    (['north', 'south', 'east', 'west'] as const).map((side) => ({
      side,
      open: true,
      openingCenter: Math.floor((side === 'north' || side === 'south' ? grid.cols : grid.rows) / 2),
      openingWidth: 7,
      runupDepth: 5,
      reason: 'normalExit',
    }));
  return new TerrainFormationResolver(
    grid,
    flatBiome(seed),
    createWorldGenerationIdentity(seed),
    () => true,
    access,
  );
}

function collect(resolver: TerrainFormationResolver, left = 12, top = 12) {
  const result = new Map<string, TerrainFormationRoomPlan>();
  for (let y = top; y < top + 12; y += 1) {
    for (let x = left; x < left + 12; x += 1) {
      const id = `${x},${y},0`;
      const plan = resolver.resolve(id);
      if (plan) result.set(id, plan);
    }
  }
  return result;
}

describe('geography version 2', () => {
  it('samples bounded continuous regional fields and biases biome palettes without excluding other families', () => {
    const seed = 'geography-field';
    const identity = createWorldGenerationIdentity(seed, 2);
    expect(identity.terrainVersion).toBe(2);
    const field = new GeographyField(identity, flatBiome(seed));
    const same = new GeographyField(identity, flatBiome(seed));
    for (const z of [0, -1]) {
      for (const x of [-12, -6, 0, 6, 12]) {
        const a = field.sample(x - 0.001, 3, z);
        const b = field.sample(x + 0.001, 3, z);
        expect(same.sample(x - 0.001, 3, z)).toEqual(a);
        for (const k of ['rockiness', 'ruggedness', 'moisture', 'relief'] as const) {
          expect(a[k]).toBeGreaterThanOrEqual(0);
          expect(a[k]).toBeLessThanOrEqual(100);
          expect(Math.abs(a[k] - b[k])).toBeLessThan(0.1);
        }
      }
    }
    const sample = field.sample(12, 12, 0);
    const jade = formationPalette('jade-peak-province', sample);
    const liberty = formationPalette('liberty-badlands', sample);
    expect(jade.filter((kind) => kind === 'ridge').length).toBeGreaterThan(
      liberty.filter((kind) => kind === 'ridge').length,
    );
    expect(liberty.filter((kind) => kind === 'mesa').length).toBeGreaterThan(
      jade.filter((kind) => kind === 'mesa').length,
    );
    expect(jade).toContain('mesa');
  });

  it('generates related bounded formations and canonical seams independently of query order', () => {
    const kinds = new Set<string>();
    let landscapes = 0;
    let related = 0;
    for (let n = 0; n < 20; n += 1) {
      const seed = `geography-composition-${n}`;
      const plans = collect(fixture(seed));
      if (!plans.size) continue;
      landscapes += 1;
      const formations = new Set([...plans.values()].map((plan) => plan.metadata.id));
      if (formations.size > 1) related += 1;
      expect(new Set([...plans.values()].map((plan) => plan.metadata.landscapeId)).size).toBe(1);
      const reverse = fixture(seed);
      for (const [id, plan] of [...plans.entries()].reverse()) {
        kinds.add(plan.metadata.kind);
        expect(reverse.resolve(id)).toEqual(plan);
        const [x = 0, y = 0] = id.split(',').map(Number);
        for (const [side, other] of [
          ['east', plans.get(`${x + 1},${y},0`)],
          ['south', plans.get(`${x},${y + 1},0`)],
        ] as const) {
          if (!other || other.metadata.id !== plan.metadata.id) continue;
          const span = side === 'east' ? grid.rows : grid.cols;
          for (let lane = 0; lane < span; lane += 1) {
            const keyA = (depth: number) =>
              vectorKey(
                side === 'east'
                  ? { x: grid.cols - 1 - depth, y: lane }
                  : { x: lane, y: grid.rows - 1 - depth },
              );
            const keyB = (depth: number) =>
              vectorKey(side === 'east' ? { x: depth, y: lane } : { x: lane, y: depth });
            const blocked = plan.solidCells.has(keyA(0)) || Boolean(plan.waterCells?.has(keyA(0)));
            expect(other.solidCells.has(keyB(0)) || Boolean(other.waterCells?.has(keyB(0)))).toBe(
              blocked,
            );
            if (!blocked) {
              for (let depth = 0; depth < 5; depth += 1) {
                expect(
                  plan.solidCells.has(keyA(depth)) || Boolean(plan.waterCells?.has(keyA(depth))),
                ).toBe(false);
                expect(
                  other.solidCells.has(keyB(depth)) || Boolean(other.waterCells?.has(keyB(depth))),
                ).toBe(false);
              }
            }
          }
        }
      }
    }
    expect(landscapes).toBeGreaterThan(0);
    expect(related).toBeGreaterThan(0);
    expect(kinds.size).toBeGreaterThanOrEqual(2);
  }, 60_000);

  it('keeps claimed footprints connected and leaves exposed five-tile rims free of planned obstacles', () => {
    let checked = 0;
    for (let n = 0; n < 8; n += 1) {
      const plans = collect(fixture(`irregular-footprint-${n}`));
      for (const [id, plan] of plans) {
        const members = new Set(plan.metadata.roomIds);
        expect(members.has(id)).toBe(true);
        const queue = [id];
        const seen = new Set(queue);
        for (let i = 0; i < queue.length; i += 1) {
          const [x = 0, y = 0, z = 0] = queue[i]!.split(',').map(Number);
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const next = `${x + dx},${y + dy},${z}`;
            if (!members.has(next) || seen.has(next)) continue;
            seen.add(next);
            queue.push(next);
          }
        }
        expect(seen.size).toBe(members.size);
        for (const [side, dx, dy] of [
          ['west', -1, 0],
          ['east', 1, 0],
          ['north', 0, -1],
          ['south', 0, 1],
        ] as const) {
          const [x = 0, y = 0, z = 0] = id.split(',').map(Number);
          if (members.has(`${x + dx},${y + dy},${z}`)) continue;
          expect(plan.internalSides.has(side)).toBe(false);
          for (let depth = 0; depth < 5; depth += 1) {
            const span = dx ? grid.rows : grid.cols;
            for (let lane = 0; lane < span; lane += 1) {
              const key = vectorKey({
                x: dx < 0 ? depth : dx > 0 ? grid.cols - 1 - depth : lane,
                y: dy < 0 ? depth : dy > 0 ? grid.rows - 1 - depth : lane,
              });
              expect(plan.solidCells.has(key) || Boolean(plan.waterCells?.has(key))).toBe(false);
            }
          }
        }
        checked += 1;
      }
    }
    expect(checked).toBeGreaterThan(0);
  }, 60_000);

  it('accounts for every attempted formation and shares stable diagnostics across room queries', () => {
    const resolver = fixture('geography-diagnostics-2.1');
    const plans = collect(resolver);
    const stats = resolver.diagnosticsFor('12,12,0');
    expect(stats).toBeDefined();
    if (!stats) throw new Error('Expected regional planning diagnostics');
    const attempts = Object.values(stats.attempts).reduce((sum, value) => sum + value, 0);
    const accepted = Object.values(stats.accepted).reduce((sum, value) => sum + value, 0);
    const rejected = Object.entries(stats.rejected)
      .filter(([reason]) => reason.includes(':'))
      .reduce((sum, [, value]) => sum + value, 0);
    expect(attempts).toBe(accepted + rejected);
    expect(accepted).toBe(new Set([...plans.values()].map((plan) => plan.metadata.id)).size);
    expect(stats.elapsedMs).toBeGreaterThanOrEqual(0);
    expect(resolver.diagnosticsFor('23,23,0')).toBe(stats);
  });

  it('draws meandering water deterministically with matching unprotected edge lanes', () => {
    const seed = 'river-geography-2.1';
    const identity = createWorldGenerationIdentity(seed);
    const biomeMap = flatBiome(seed);
    const generator = new RoomGenerator(grid, defaultGameConfig.world, createRng(seed), identity);
    const operations = new CrossRoomFeatureOperations(biomeMap, identity);
    const reverse = new CrossRoomFeatureOperations(biomeMap, identity);
    const ids: string[] = [];
    for (let y = 24; y < 36; y += 1) {
      for (let x = 24; x < 36; x += 1) ids.push(`${x},${y},0`);
    }
    const generate = (features: CrossRoomFeatureOperations, id: string) => {
      const context = generator.createGenerationContext(id);
      context.isOcean = false;
      context.isDenseForest = false;
      features.place(context);
      context.canvas.ensureHardEntranceRunups(5);
      const layout = context.canvas.toRows();
      for (const side of ['north', 'south', 'east', 'west'] as const) {
        const span = side === 'east' || side === 'west' ? grid.rows : grid.cols;
        for (let lane = 0; lane < span; lane += 1) {
          const tile = (depth: number) => {
            const x = side === 'west' ? depth : side === 'east' ? grid.cols - 1 - depth : lane;
            const y = side === 'north' ? depth : side === 'south' ? grid.rows - 1 - depth : lane;
            return layout[y]?.[x];
          };
          if (tile(0) === '#' || tile(0) === '~') continue;
          for (let depth = 0; depth < 5; depth += 1) expect(tile(depth)).not.toBe('~');
        }
      }
      return layout;
    };
    const layouts = new Map(ids.map((id) => [id, generate(operations, id)]));
    let crossings = 0;
    for (const id of [...ids].reverse()) {
      const layout = layouts.get(id)!;
      expect(generate(reverse, id)).toEqual(layout);
      const [x = 0, y = 0] = id.split(',').map(Number);
      const east = layouts.get(`${x + 1},${y},0`);
      const south = layouts.get(`${x},${y + 1},0`);
      if (east) {
        for (let lane = 0; lane < grid.rows; lane += 1) {
          const water = layout[lane]?.[grid.cols - 1] === '~';
          expect(east[lane]?.[0] === '~').toBe(water);
          if (water) crossings += 1;
        }
      }
      if (south) {
        for (let lane = 0; lane < grid.cols; lane += 1) {
          const water = layout[grid.rows - 1]?.[lane] === '~';
          expect(south[0]?.[lane] === '~').toBe(water);
          if (water) crossings += 1;
        }
      }
    }
    expect(crossings).toBeGreaterThan(0);
  }, 60_000);

  it('creates a protected water crossing and reachable island without violating room seams', () => {
    const resolver = fixture('crossing-mask');
    const w = grid.cols * 3,
      h = grid.rows * 3;
    const mask = new Uint8Array(w * h);
    // A broad lake aligned to leave the five-tile perimeter clear.
    for (let y = 7; y < h - 7; y += 1) for (let x = 7; x < w - 7; x += 1) mask[y * w + x] = 2;
    const crossing = resolver['addWaterCrossing'](mask, w, h, 19);
    // The synthetic lake is wider than a maximum regional bridge. Use a
    // narrower ribbon for the bridge fixture.
    const ribbon = new Uint8Array(w * h);
    for (let y = 8; y < h - 8; y += 1)
      for (let x = grid.cols - 8; x < grid.cols + 8; x += 1) ribbon[y * w + x] = 2;
    const deck = resolver['addWaterCrossing'](ribbon, w, h, 19);
    expect(deck).toBeDefined();
    expect(deck?.some((value) => value === 3)).toBe(true);
    expect(deck?.some((value) => value === 5)).toBe(true);
    expect(crossing).toBeUndefined();
    const island = resolver['addLakeIsland'](mask, w, h, 27);
    expect(island).toBeDefined();
    expect(island?.some((value) => value === 4)).toBe(true);
    expect(island?.some((value) => value === 3)).toBe(true);
    expect(resolver['validWaterSeams'](ribbon, w, h, () => true)).toBe(true);
    expect(resolver['validWaterSeams'](deck!, w, h, () => true)).toBe(true);
    expect(resolver['validWaterSeams'](island!, w, h, () => true)).toBe(true);
  });

  it('projects a connected cross-room lake through the shared terrain mask validator', () => {
    const resolver = fixture('regional-lake-mask');
    const roomIds = ['12,12,0', '13,12,0', '12,13,0', '13,13,0'];
    // Exercise the mask builder in isolation so family selection and
    // geography probabilities cannot hide regressions in lake projection.
    const candidate = resolver['buildPlan'](
      {
        id: 'test-lake',
        kind: 'lake',
        bounds: { left: 12, top: 12, width: 2, height: 2, z: 0 },
        rockiness: 30,
        geography: { rockiness: 30, ruggedness: 35, moisture: 80, relief: 25 },
        roomIds,
      },
      roomIds,
      () => 7,
      false,
      () => undefined,
    );
    expect(candidate).not.toBeNull();
    if (!candidate) throw new Error('Expected a valid regional lake');
    expect(candidate.metadata.watercourse).toBe(true);
    expect(candidate.rooms.size).toBe(4);
    const rooms = new Map([...candidate.rooms].map(([id, project]) => [id, project()]));
    const wetRooms = [...rooms.values()].filter((plan) => (plan.waterCells?.size ?? 0) > 0);
    expect(wetRooms.length).toBeGreaterThan(1);
    for (const [id, plan] of rooms) {
      expect(plan.solidCells.size).toBe(0);
      for (const key of plan.waterCells ?? []) expect(plan.protectedCells.has(key)).toBe(true);
      const [x = 0, y = 0] = id.split(',').map(Number);
      for (const [side, other] of [
        ['east', rooms.get(`${x + 1},${y},0`)],
        ['south', rooms.get(`${x},${y + 1},0`)],
      ] as const) {
        if (!other) continue;
        const span = side === 'east' ? grid.rows : grid.cols;
        for (let lane = 0; lane < span; lane += 1) {
          const first = (depth: number) =>
            vectorKey(
              side === 'east'
                ? { x: grid.cols - 1 - depth, y: lane }
                : { x: lane, y: grid.rows - 1 - depth },
            );
          const second = (depth: number) =>
            vectorKey(side === 'east' ? { x: depth, y: lane } : { x: lane, y: depth });
          const wet = Boolean(plan.waterCells?.has(first(0)));
          expect(Boolean(other.waterCells?.has(second(0)))).toBe(wet);
          if (!wet) {
            for (let depth = 0; depth < 5; depth += 1) {
              expect(plan.waterCells?.has(first(depth)) ?? false).toBe(false);
              expect(other.waterCells?.has(second(depth)) ?? false).toBe(false);
            }
          }
        }
      }
    }
  });

  it('never reserves generic land run-ups between modern ocean rooms', () => {
    const seed = 'deep-ocean-contract';
    const identity = createWorldGenerationIdentity(seed);
    const map = { ...flatBiome(seed), getBiomeForRoomId: () => getBiomeDefinition('sunken-ocean') };
    const transitions = new TransitionContractResolver(identity, map, grid);
    const ocean = new OceanOperations(map, createRng(seed), true, identity.worldSalt);
    for (let y = 40; y < 48; y += 1) {
      for (let x = 40; x < 48; x += 1) {
        const id = `${x},${y},0`;
        const canvas = new TerrainCanvas(grid);
        ocean.fillRoom(canvas.layout, grid, id);
        canvas.ensureHardEntranceRunups(5);
        expect(canvas.toRows().every((row) => !row.includes('.'))).toBe(true);
        for (const contract of transitions.resolveForRoom(id)) {
          expect(transitions.toEdgeAccessPlan(contract).open).toBe(false);
        }
      }
    }
  });

  it('shares ocean shoreline corners independent of room generation order', () => {
    const seed = 'canonical-shore-corner';
    const map = {
      ...flatBiome(seed),
      getBiomeForRoomId: (id: string) =>
        getBiomeDefinition(id === '40,40,0' ? 'jade-peak-province' : 'sunken-ocean'),
    };
    const ids = ['41,40,0', '40,41,0', '41,41,0'];
    const collectOcean = (order: string[]) => {
      const ocean = new OceanOperations(map, createRng(seed), true);
      return new Map(
        order.map((id) => {
          const canvas = new TerrainCanvas(grid);
          ocean.fillRoom(canvas.layout, grid, id);
          return [id, canvas.toRows()];
        }),
      );
    };
    const first = collectOcean(ids);
    expect(collectOcean([...ids].reverse())).toEqual(first);
    const southeast = first.get('41,41,0')!;
    const northeast = first.get('41,40,0')!;
    const southwest = first.get('40,41,0')!;
    for (let x = 0; x < grid.cols; x += 1) {
      expect(southeast[0]?.[x] === '~').toBe(northeast[grid.rows - 1]?.[x] === '~');
    }
    for (let y = 0; y < grid.rows; y += 1) {
      expect(southeast[y]?.[0] === '~').toBe(southwest[y]?.[grid.cols - 1] === '~');
    }
  });

  it('keeps all four existing district modules connected in compact and linear footprints', () => {
    for (const layoutId of ['compact', 'linear-east-west', 'linear-north-south'] as const) {
      for (const seed of [0, 1, 2, 3]) {
        const width =
          layoutId === 'linear-east-west' ? 6 : layoutId === 'linear-north-south' ? 3 : 4;
        const height =
          layoutId === 'linear-north-south' ? 6 : layoutId === 'linear-east-west' ? 3 : 4;
        const placement: MultiRoomStructurePlacement = {
          id: 'fixture',
          kind: 'humanTown',
          seed,
          layoutId,
          anchor: { x: 40, y: 40, z: 0 },
          bounds: { left: 40, top: 40, width, height, z: 0 },
        };
        const footprint = getHumanTownFootprint(placement);
        const keys = Object.keys(footprint.districts);
        expect(Object.values(footprint.districts).sort()).toEqual([
          'backAlley',
          'marketStreet',
          'residentialStreet',
          'townCenter',
        ]);
        const seen = new Set([keys[0]!]);
        const queue = [keys[0]!];
        for (let i = 0; i < queue.length; i += 1) {
          const [x = 0, y = 0] = queue[i]!.split(',').map(Number);
          expect(x).toBeGreaterThan(0);
          expect(y).toBeGreaterThan(0);
          expect(x).toBeLessThan(width - 1);
          expect(y).toBeLessThan(height - 1);
          for (const [dx, dy] of [
            [1, 0],
            [-1, 0],
            [0, 1],
            [0, -1],
          ]) {
            const next = `${x + dx},${y + dy}`;
            if (!footprint.districts[next] || seen.has(next)) continue;
            seen.add(next);
            queue.push(next);
          }
        }
        expect(seen.size).toBe(4);
        const entrance = getHumanTownEntranceRoomId(placement);
        const exit = getHumanTownExitRoomIds(placement)[0];
        expect(entrance).not.toBe(exit);
      }
    }
  });

  it('selects whole town sites outside the immutable geography plan', () => {
    const seed = 'geography-town-sites';
    const identity = createWorldGenerationIdentity(seed, 2);
    const biome = flatBiome(seed);
    const geography = createLandscapeResolver(grid, biome, identity);
    const towns = new MultiRoomStructureResolver(identity, biome, grid, geography);
    let found = 0;
    for (let y = 4; y < 7; y += 1) {
      for (let x = 4; x < 7; x += 1) {
        const town = towns.resolveRegionTown(x, y, 0);
        if (!town) continue;
        found += 1;
        expect(Object.keys(getHumanTownDistricts(town))).toHaveLength(4);
        for (let ry = town.bounds.top; ry < town.bounds.top + town.bounds.height; ry += 1) {
          for (let rx = town.bounds.left; rx < town.bounds.left + town.bounds.width; rx += 1) {
            expect(geography.resolve(`${rx},${ry},0`)).toBeUndefined();
          }
        }
      }
    }
    expect(found).toBeGreaterThan(0);
  }, 30_000);

  it('reroutes a road around a newly impassable planned room rather than clearing it', () => {
    const identity = createWorldGenerationIdentity('geography-road-fixture');
    const biome = flatBiome(identity.seed);
    const towns = new MultiRoomStructureResolver(identity, biome, grid, null);
    vi.spyOn(towns, 'resolveRegionTown').mockImplementation((x, y, z) => {
      if (z !== 0 || y !== 4 || (x !== 4 && x !== 5)) return null;
      const left = x * 10 + 2;
      const top = y * 10 + 2;
      return {
        id: `fixture:${x},${y}`,
        kind: 'humanTown',
        anchor: { x: left, y: top, z },
        seed: x === 4 ? 2 : 0,
        bounds: { left, top, width: 4, height: 4, z },
      };
    });
    const transitions = new TransitionContractResolver(identity, biome, grid);
    const old = new RegionalRoadResolver(grid, biome, towns, transitions);
    const all = (resolver: RegionalRoadResolver) => {
      const found = new Map<string, NonNullable<ReturnType<RegionalRoadResolver['resolve']>>>();
      for (let y = 40; y < 60; y += 1) {
        for (let x = 40; x < 60; x += 1) {
          const id = `${x},${y},0`;
          const road = resolver.resolve(id);
          if (road) found.set(id, road);
        }
      }
      return found;
    };
    const baseline = all(old);
    const blocked = [...baseline.entries()].find(
      ([, road]) => road.previousRoomId && road.nextRoomId,
    )?.[0];
    expect(blocked).toBeDefined();
    const solids = new Set<string>();
    for (let y = 0; y < grid.rows; y += 1) {
      for (let x = 0; x < grid.cols; x += 1) solids.add(vectorKey({ x, y }));
    }
    const [bx = 0, by = 0] = blocked!.split(',').map(Number);
    const plan: TerrainFormationRoomPlan = {
      metadata: {
        id: 'rock',
        kind: 'mountain',
        rockiness: 90,
        bounds: { left: bx, top: by, width: 1, height: 1, z: 0 },
      },
      solidCells: solids,
      protectedCells: solids,
      internalSides: new Set(),
      internalAccess: [],
    };
    const modern = new RegionalRoadResolver(grid, biome, towns, transitions, undefined, (id) =>
      id === blocked ? plan : undefined,
    );
    const rerouted = all(modern);
    expect(rerouted.size).toBeGreaterThan(0);
    expect(rerouted.has(blocked!)).toBe(false);
  }, 30_000);

  it('audits finished formation tiles, protected paths and road footprints using actual generation', () => {
    const seed = 'geography-v2-pipeline';
    const identity = createWorldGenerationIdentity(seed);
    const biome = new SeededBiomeMap(identity);
    const geography = createLandscapeResolver(grid, biome, identity);
    let plan: TerrainFormationRoomPlan | undefined;
    for (let y = -24; y < 24 && !plan; y += 1) {
      for (let x = -24; x < 24 && !plan; x += 1) plan = geography.resolve(`${x},${y},0`);
    }
    expect(plan).toBeDefined();
    const bounds = plan!.metadata.bounds;
    const generator = new RoomGenerator(grid, defaultGameConfig.world, createRng(seed), identity);
    const reverse = new RoomGenerator(grid, defaultGameConfig.world, createRng(seed), identity);
    const rooms: RoomSnapshot[][] = [];
    const traces = new Map<string, TerrainRoomDiagnostics>();
    for (let y = bounds.top; y < bounds.top + bounds.height; y += 1) {
      const row: RoomSnapshot[] = [];
      for (let x = bounds.left; x < bounds.left + bounds.width; x += 1) {
        const id = `${x},${y},0`;
        const { room, diagnostics } = generator.generateWithDiagnostics(id);
        if (!plan!.metadata.roomIds || plan!.metadata.roomIds.includes(id)) {
          expect(room.terrainFormation?.id).toBe(plan!.metadata.id);
          expect(room.townPerimeter).toBeUndefined();
          expect(room.town).toBeUndefined();
        } else {
          expect(room.terrainFormation?.id).not.toBe(plan!.metadata.id);
        }
        for (const road of room.townRoads ?? []) {
          for (const key of townRoadCells(road, grid))
            expect(diagnostics.plannedSolid).not.toContain(key);
        }
        row.push(room);
        traces.set(id, diagnostics);
      }
      rooms.push(row);
    }
    const audit = auditTerrainAtlas(rooms, grid, traces);
    expect(audit.formationSeamIssues).toBe(0);
    expect(audit.lostPlannedSolid).toBe(0);
    expect(audit.blockedProtectedOpen).toBe(0);
    expect(audit.lostPlannedWater).toBe(0);
    expect(audit.routes.filter((route) => route.formationId === plan!.metadata.id)).toHaveLength(2);
    for (const room of rooms.flat().reverse())
      expect(reverse.generate(room.id).layout).toEqual(room.layout);
  }, 60_000);
});

describe('finished atlas diagnostics', () => {
  const small = { cols: 12, rows: 12 };
  const room = (id: string, layout: string[]): RoomSnapshot => ({
    id,
    layout,
    portals: [],
    biomeId: 'verdigris-basin',
    biomeTitle: 'test',
    backgroundColor: 0,
    wallColor: 0,
    wallOutlineColor: 0,
  });
  it('reports a one-sided seam and a short run-up instead of hiding them', () => {
    const a = Array.from({ length: 12 }, () => '.'.repeat(12));
    const b = [...a];
    a[5] = '...........#';
    b[6] = '.#..........';
    const result = auditTerrainAtlas([[room('0,0,0', a), room('1,0,0', b)]], small);
    expect(result.seamIssues).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ lane: 5, kind: 'mismatch' }),
        expect.objectContaining({ lane: 6, kind: 'runup' }),
      ]),
    );
  });
  it('measures real detours, classic retention and a damaged reservation', () => {
    const layout = Array.from({ length: 12 }, (_, y) =>
      y >= 2 && y <= 9 ? '.....##.....' : '.'.repeat(12),
    );
    const value = room('0,0,0', layout);
    value.terrainFormation = {
      id: 'ridge',
      kind: 'ridge',
      rockiness: 80,
      bounds: { left: 0, top: 0, width: 1, height: 1, z: 0 },
    };
    const traces = new Map<string, TerrainRoomDiagnostics>([
      [
        value.id,
        {
          roomId: value.id,
          plannedSolid: ['5,2', '2,2'],
          protectedOpen: ['5,3'],
          classicObstacleCells: ['6,4'],
          stageMs: { 'random-obstacles': 1 },
        },
      ],
    ]);
    const result = auditTerrainAtlas([[value]], small, traces);
    expect(result.lostPlannedSolid).toBe(1);
    expect(result.blockedProtectedOpen).toBe(1);
    expect(result.formationClassicCells).toBe(1);
    expect(result.routes.find((route) => route.axis === 'east-west')?.ratio).toBeGreaterThan(1);
  });
});
