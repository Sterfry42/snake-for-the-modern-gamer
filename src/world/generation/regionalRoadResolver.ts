import type { GridConfig } from '../../config/gameConfig.js';
import type { Vector2Like } from '../../core/math.js';
import type { BiomeMap } from './biomeMap.js';
import type { EdgeSide } from './edgeAccess.js';
import {
  formatRoomId,
  parseCoordinateRoomId,
  parseRoomId,
  type RoomCoordinate,
} from '../roomAddress.js';
import { roadPathLength, townRoadCells, type TownRoadSegment } from '../townRoads.js';
import { formationTransition, type TerrainFormationRoomPlan } from './terrainFormations.js';
import type { MultiRoomStructurePlacement } from './multiRoomStructures.js';
import {
  getHumanTownEntranceRoomId,
  getHumanTownExitRoomIds,
  getHumanTownFootprint,
  HUMAN_TOWN_REGION_SIZE,
  type MultiRoomStructureResolver,
} from './townStructureResolver.js';
import type { TransitionContractResolver } from './transitionContracts.js';
import { biomeCountsAs } from '../biomes.js';

const BLOCK_SIZE = HUMAN_TOWN_REGION_SIZE * 2;
const MAX_ROUTE_ROOMS = 24;
const MAX_CACHED_BLOCKS = 64;
const MAX_SHARED_PLANS = 128;
const generatedRoadPlans = new Map<string, ReadonlyMap<string, TownRoadSegment>>();

function isProtectedRoadRoom({ x, y }: RoomCoordinate): boolean {
  return Math.max(Math.abs(x), Math.abs(y)) <= 2 || (x >= -5 && x <= 3 && y >= -12 && y <= -8);
}
function supportsRoad(biomeId: import('../biomes.js').BiomeId): boolean {
  return !biomeCountsAs(biomeId, 'ocean') && biomeId !== 'elderwood-maze';
}
const SIDES: readonly EdgeSide[] = ['north', 'east', 'south', 'west'];

const DELTA: Record<EdgeSide, Vector2Like> = {
  north: { x: 0, y: -1 },
  east: { x: 1, y: 0 },
  south: { x: 0, y: 1 },
  west: { x: -1, y: 0 },
};

function opposite(side: EdgeSide): EdgeSide {
  return SIDES[(SIDES.indexOf(side) + 2) % 4];
}

function neighbor(room: RoomCoordinate, side: EdgeSide): RoomCoordinate {
  return { x: room.x + DELTA[side].x, y: room.y + DELTA[side].y, z: room.z };
}

function sideToward(from: string, to: string): EdgeSide {
  const a = parseRoomId(from);
  const b = parseRoomId(to);
  if (b.x > a.x) return 'east';
  if (b.x < a.x) return 'west';
  return b.y > a.y ? 'south' : 'north';
}

interface GateEndpoint {
  townId: string;
  gateRoomId: string;
  roomId: string;
  side: EdgeSide;
}

interface CandidatePair {
  a: GateEndpoint;
  b: GateEndpoint;
  score: number;
}

/** Deterministic gate-to-gate links within blocks and between neighboring blocks. */
export class RegionalRoadResolver {
  private readonly cache = new Map<string, ReadonlyMap<string, TownRoadSegment>>();
  private readonly geography?: (roomId: string) => TerrainFormationRoomPlan | undefined;
  private readonly transitions: Pick<TransitionContractResolver, 'resolve'>;

  constructor(
    private readonly grid: GridConfig,
    private readonly biomeMap: Pick<BiomeMap, 'getBiomeForRoomId'>,
    private readonly towns: Pick<
      MultiRoomStructureResolver,
      'resolveRegionTown' | 'getTownMembership' | 'getTownAdjacency'
    > &
      Partial<Pick<MultiRoomStructureResolver, 'usesGeography' | 'getTerrainPlan'>>,
    transitions: Pick<TransitionContractResolver, 'resolve'>,
    private readonly generationKey?: string,
    geography?: (roomId: string) => TerrainFormationRoomPlan | undefined,
  ) {
    this.geography =
      geography ?? (towns.usesGeography ? (id) => towns.getTerrainPlan?.(id) : undefined);
    this.transitions = this.geography
      ? {
          resolve: (id, side) =>
            formationTransition(transitions.resolve(id, side), this.geography?.(id)),
        }
      : transitions;
  }

  resolve(roomId: string): TownRoadSegment | undefined {
    return this.resolveAll(roomId)[0];
  }

  resolveAll(roomId: string): readonly TownRoadSegment[] {
    const coord = parseCoordinateRoomId(roomId);
    if (
      !coord ||
      coord.z !== 0 ||
      this.grid.cols < 12 ||
      this.grid.rows < 12 ||
      (isProtectedRoadRoom(coord) && this.towns.getTownAdjacency(roomId)?.role !== 'approach') ||
      !supportsRoad(this.biomeMap.getBiomeForRoomId(roomId).id)
    ) {
      return [];
    }
    const bx = Math.floor(coord.x / BLOCK_SIZE);
    const by = Math.floor(coord.y / BLOCK_SIZE);
    return [
      this.getPlan(bx, by),
      this.getPlan(bx - 1, by, 1, 0),
      this.getPlan(bx, by, 1, 0),
      this.getPlan(bx, by - 1, 0, 1),
      this.getPlan(bx, by, 0, 1),
    ].flatMap((plan) => {
      const segment = plan.get(roomId);
      return segment ? [{ ...segment, points: segment.points.map((point) => ({ ...point })) }] : [];
    });
  }

  private getPlan(bx: number, by: number, dx = 0, dy = 0) {
    const key = `${bx},${by},${dx},${dy}`;
    let block = this.cache.get(key);
    if (!block) {
      const sharedKey =
        this.generationKey === undefined ? undefined : `${this.generationKey}:${key}`;
      block = sharedKey === undefined ? undefined : generatedRoadPlans.get(sharedKey);
      if (!block) {
        block = this.planBlock(bx, by, dx, dy);
        if (sharedKey !== undefined) {
          if (generatedRoadPlans.size >= MAX_SHARED_PLANS) {
            const oldest = generatedRoadPlans.keys().next().value;
            if (oldest !== undefined) generatedRoadPlans.delete(oldest);
          }
          generatedRoadPlans.set(sharedKey, block);
        }
      }
      if (this.cache.size >= MAX_CACHED_BLOCKS) {
        const oldest = this.cache.keys().next().value;
        if (oldest !== undefined) this.cache.delete(oldest);
      }
      this.cache.set(key, block);
    }
    return block;
  }

  private planBlock(
    bx: number,
    by: number,
    dx: number,
    dy: number,
  ): ReadonlyMap<string, TownRoadSegment> {
    const segments = new Map<string, TownRoadSegment>();
    const left = bx * BLOCK_SIZE;
    const top = by * BLOCK_SIZE;
    const inBlock = (roomId: string): boolean => {
      const { x, y } = parseRoomId(roomId);
      return (
        x >= left && x < left + BLOCK_SIZE * (1 + dx) && y >= top && y < top + BLOCK_SIZE * (1 + dy)
      );
    };
    const groups: { gates: GateEndpoint[]; near: boolean }[] = [];
    for (let y = by * 2; y < (by + 1 + dy) * 2; y += 1) {
      for (let x = bx * 2; x < (bx + 1 + dx) * 2; x += 1) {
        const town = this.towns.resolveRegionTown(x, y, 0);
        if (!town) continue;
        const gates = this.gateEndpoints(town).filter((gate) => inBlock(gate.roomId));
        if (gates.length) groups.push({ gates, near: x < (bx + 1) * 2 && y < (by + 1) * 2 });
      }
    }
    const pairs: CandidatePair[] = [];
    for (let i = 0; i < groups.length; i += 1) {
      for (let j = i + 1; j < groups.length; j += 1) {
        if ((dx || dy) && groups[i].near === groups[j].near) continue;
        for (const a of groups[i].gates) {
          for (const b of groups[j].gates) {
            const p = parseRoomId(a.roomId);
            const q = parseRoomId(b.roomId);
            const score = Math.abs(p.x - q.x) + Math.abs(p.y - q.y);
            if (score < MAX_ROUTE_ROOMS) pairs.push({ a, b, score });
          }
        }
      }
    }
    pairs.sort(
      (a, b) =>
        a.score - b.score ||
        a.a.roomId.localeCompare(b.a.roomId) ||
        a.b.roomId.localeCompare(b.b.roomId),
    );
    const allowed = new Map<string, boolean>();
    const canUseRoom = (roomId: string): boolean => {
      if (segments.has(roomId)) return false;
      const cached = allowed.get(roomId);
      if (cached !== undefined) return cached;
      const valid =
        inBlock(roomId) &&
        !isProtectedRoadRoom(parseRoomId(roomId)) &&
        supportsRoad(this.biomeMap.getBiomeForRoomId(roomId).id) &&
        !this.towns.getTownMembership(roomId) &&
        !this.towns.getTownAdjacency(roomId);
      allowed.set(roomId, valid);
      return valid;
    };
    const edgePassability = new Map<string, boolean>();
    const canUseEdge = (roomId: string, side: EdgeSide): boolean => {
      const key = `${roomId}:${side}`;
      const known = edgePassability.get(key);
      if (known !== undefined) return known;
      const transition = this.transitions.resolve(roomId, side);
      const passable =
        transition.kind === 'open' && transition.passable && transition.openingWidth >= 5;
      edgePassability.set(key, passable);
      return passable;
    };
    // Segment fit is invariant for all gate-pair searches in this block.
    const fitCache = new Map<string, boolean>();
    const terrainCache = new Map<string, TerrainFormationRoomPlan | undefined>();
    const terrainAt = (id: string) => {
      if (!terrainCache.has(id)) terrainCache.set(id, this.geography?.(id));
      return terrainCache.get(id);
    };
    const failedRoutes = new Set<string>();
    const connectedTowns = new Set<string>();
    const linkedPairs = new Set<string>();
    const pairKey = (pair: CandidatePair): string =>
      JSON.stringify([pair.a.townId, pair.b.townId].sort());
    const unservedCount = (pair: CandidatePair): number =>
      Number(!connectedTowns.has(pair.a.townId)) + Number(!connectedTowns.has(pair.b.townId));

    // Keep the original links and their traffic identities within each block.
    // Cross-block connectors are planned independently and can share their corridors.
    while (true) {
      const candidates = pairs
        .filter(
          (pair) =>
            !linkedPairs.has(pairKey(pair)) &&
            !segments.has(pair.a.roomId) &&
            !segments.has(pair.b.roomId),
        )
        .sort((a, b) => unservedCount(b) - unservedCount(a));
      let added = false;
      for (const pair of candidates) {
        const routeKey = `${pair.a.roomId}:${pair.a.side}:${pair.b.roomId}:${pair.b.side}`;
        if (failedRoutes.has(routeKey)) continue;
        const path = this.geography
          ? this.findGeographicPath(
              pair,
              canUseRoom,
              canUseEdge,
              Boolean(dx || dy),
              fitCache,
              terrainAt,
            )
          : this.findPath(pair, canUseRoom, canUseEdge);
        // Later links only remove available rooms; a failed pair cannot become reachable.
        if (!path) {
          failedRoutes.add(routeKey);
          continue;
        }
        for (const [roomId, segment] of this.buildSegments(pair, path, Boolean(dx || dy))) {
          segments.set(roomId, segment);
        }
        if (dx || dy) return segments;
        linkedPairs.add(pairKey(pair));
        connectedTowns.add(pair.a.townId);
        connectedTowns.add(pair.b.townId);
        added = true;
        break;
      }
      if (!added) return segments;
    }
  }

  private gateEndpoints(town: MultiRoomStructurePlacement): GateEndpoint[] {
    const footprint = getHumanTownFootprint(town);
    const gates = [
      { roomId: getHumanTownEntranceRoomId(town), side: footprint.entranceSide },
      ...getHumanTownExitRoomIds(town).map((roomId) => ({ roomId, side: footprint.exitSide })),
    ];
    return gates.flatMap((gate) => {
      const roomId = formatRoomId(neighbor(parseRoomId(gate.roomId), gate.side));
      const adjacency = this.towns.getTownAdjacency(roomId);
      const side = opposite(gate.side);
      if (
        adjacency?.role !== 'approach' ||
        adjacency.placement.id !== town.id ||
        adjacency.adjacentSideFacingTown !== side ||
        !supportsRoad(this.biomeMap.getBiomeForRoomId(roomId).id)
      ) {
        return [];
      }
      return [{ townId: town.id, gateRoomId: gate.roomId, roomId, side }];
    });
  }

  private findPath(
    pair: CandidatePair,
    canUseRoom: (roomId: string) => boolean,
    canUseEdge: (roomId: string, side: EdgeSide) => boolean,
  ): string[] | null {
    const start = pair.a.roomId;
    const end = pair.b.roomId;
    if (start === end) return null;
    const queue: Array<{ id: string; depth: number }> = [{ id: start, depth: 1 }];
    const parent = new Map<string, string | null>([[start, null]]);
    for (let i = 0; i < queue.length; i += 1) {
      const { id, depth } = queue[i];
      if (id === end) {
        const path: string[] = [];
        for (
          let current: string | null = end;
          current !== null;
          current = parent.get(current) ?? null
        ) {
          path.push(current);
        }
        return path.reverse();
      }
      if (depth >= MAX_ROUTE_ROOMS) continue;
      const coordinate = parseRoomId(id);
      for (const side of SIDES) {
        if (id === start && side === pair.a.side) continue;
        const next = formatRoomId(neighbor(coordinate, side));
        if (parent.has(next) || (next !== end && !canUseRoom(next))) continue;
        if (next === end && opposite(side) === pair.b.side) continue;
        if (!canUseEdge(id, side)) continue;
        parent.set(next, id);
        queue.push({ id: next, depth: depth + 1 });
      }
    }
    return null;
  }

  private edgePoint(roomId: string, side: EdgeSide, gate: boolean): Vector2Like {
    const horizontal = side === 'north' || side === 'south';
    const center = gate
      ? Math.floor((horizontal ? this.grid.cols : this.grid.rows) / 2)
      : this.transitions.resolve(roomId, side).openingCenter;
    if (side === 'north') return { x: center + 0.5, y: 0 };
    if (side === 'south') return { x: center + 0.5, y: this.grid.rows };
    if (side === 'west') return { x: 0, y: center + 0.5 };
    return { x: this.grid.cols, y: center + 0.5 };
  }

  private segmentPoints(
    roomId: string,
    entry: EdgeSide,
    exit: EdgeSide,
    entryGate: boolean,
    exitGate: boolean,
    connector: boolean,
  ): Vector2Like[] {
    const center = {
      x: Math.floor(this.grid.cols / 2) + 0.5,
      y: Math.floor(this.grid.rows / 2) + 0.5,
    };
    const a = this.edgePoint(roomId, entry, entryGate);
    const b = this.edgePoint(roomId, exit, exitGate);
    const vertical = entry === 'north' || entry === 'south';
    const bends = connector
      ? [
          vertical ? { x: a.x, y: center.y } : { x: center.x, y: a.y },
          center,
          exit === 'north' || exit === 'south' ? { x: b.x, y: center.y } : { x: center.x, y: b.y },
        ]
      : exit === opposite(entry)
        ? vertical
          ? [
              { x: a.x, y: center.y },
              { x: b.x, y: center.y },
            ]
          : [
              { x: center.x, y: a.y },
              { x: center.x, y: b.y },
            ]
        : [vertical ? { x: a.x, y: b.y } : { x: b.x, y: a.y }];
    return [a, ...bends, b].filter(
      (point, i, all) => i === 0 || point.x !== all[i - 1].x || point.y !== all[i - 1].y,
    );
  }

  /** Entry direction is part of the state: a pass that accepts one road
   * approach may not accept a turn through the same room. */
  private findGeographicPath(
    pair: CandidatePair,
    canUseRoom: (id: string) => boolean,
    canUseEdge: (id: string, side: EdgeSide) => boolean,
    connector: boolean,
    fitCache: Map<string, boolean>,
    terrainAt: (id: string) => TerrainFormationRoomPlan | undefined,
  ): string[] | null {
    const start = pair.a.roomId;
    const end = pair.b.roomId;
    if (start === end) return null;
    type State = { id: string; entry: EdgeSide; depth: number; cost: number; path: string[] };
    const queue: State[][] = Array.from({ length: MAX_ROUTE_ROOMS * 40 + 1 }, () => []);
    const target = parseRoomId(end);
    const coordinates = new Map<string, RoomCoordinate>();
    const coordinateFor = (id: string) => {
      let coordinate = coordinates.get(id);
      if (!coordinate) {
        coordinate = parseRoomId(id);
        coordinates.set(id, coordinate);
      }
      return coordinate;
    };
    const distance = (id: string) => {
      const coord = coordinateFor(id);
      return Math.abs(coord.x - target.x) + Math.abs(coord.y - target.y);
    };
    const priority = (state: State) => state.cost + 10 * distance(state.id);
    const initial = { id: start, entry: pair.a.side, depth: 1, cost: 0, path: [start] };
    queue[priority(initial)]?.push(initial);
    const best = new Map<string, number>([[`${start}:${pair.a.side}:1`, 0]]);
    const fits = (
      id: string,
      entry: EdgeSide,
      exit: EdgeSide,
      entryGate: boolean,
      exitGate: boolean,
    ) => {
      const key = `${id}:${entry}:${exit}:${entryGate}:${exitGate}`;
      const cached = fitCache.get(key);
      if (cached !== undefined) return cached;
      const plan = terrainAt(id);
      if (!plan || (!plan.solidCells.size && !plan.waterCells?.size)) {
        fitCache.set(key, true);
        return true;
      }
      const points = this.segmentPoints(id, entry, exit, entryGate, exitGate, connector);
      const result = [...townRoadCells({ points }, this.grid)].every(
        (cell) => !plan.solidCells.has(cell) && !plan.waterCells?.has(cell),
      );
      fitCache.set(key, result);
      return result;
    };
    // The graph is bounded to the existing road block and 24-room budget.
    // Costs favor open valley floor over rugged rooms, without carving rock.
    for (let bucket = 0; bucket < queue.length; bucket += 1) {
      while (queue[bucket]!.length) {
        const state = queue[bucket]!.pop()!;
        const key = `${state.id}:${state.entry}:${state.depth}`;
        if (best.get(key) !== state.cost) continue;
        if (state.id === end) {
          if (state.entry !== pair.b.side && fits(end, state.entry, pair.b.side, false, true))
            return state.path;
          continue;
        }
        if (state.depth + distance(state.id) > MAX_ROUTE_ROOMS || state.depth >= MAX_ROUTE_ROOMS)
          continue;
        for (const side of SIDES) {
          if (side === state.entry) continue;
          const id = formatRoomId(neighbor(coordinateFor(state.id), side));
          if (
            state.depth + 1 + distance(id) > MAX_ROUTE_ROOMS ||
            state.path.includes(id) ||
            (id !== end && !canUseRoom(id))
          )
            continue;
          if (!canUseEdge(state.id, side)) continue;
          if (id === end && opposite(side) === pair.b.side) continue;
          if (!fits(state.id, state.entry, side, state.id === start, false)) continue;
          const terrain = terrainAt(id);
          const cost =
            state.cost +
            10 +
            Math.round(((terrain?.solidCells.size ?? 0) * 15) / (this.grid.cols * this.grid.rows));
          const nextKey = `${id}:${opposite(side)}:${state.depth + 1}`;
          if ((best.get(nextKey) ?? Infinity) <= cost) continue;
          const next: State = {
            id,
            entry: opposite(side),
            depth: state.depth + 1,
            cost,
            path: [...state.path, id],
          };
          const index = priority(next);
          if (index >= queue.length) continue;
          best.set(nextKey, cost);
          queue[index]!.push(next);
        }
      }
    }
    return null;
  }

  private buildSegments(
    pair: CandidatePair,
    path: readonly string[],
    connector: boolean,
  ): ReadonlyMap<string, TownRoadSegment> {
    const segments = new Map<string, TownRoadSegment>();
    const id = `town-road:${pair.a.townId}:${pair.b.townId}`;
    let offset = 0;
    for (let index = 0; index < path.length; index += 1) {
      const roomId = path[index];
      const entry = index === 0 ? pair.a.side : sideToward(roomId, path[index - 1]);
      const exit = index === path.length - 1 ? pair.b.side : sideToward(roomId, path[index + 1]);
      const points = this.segmentPoints(
        roomId,
        entry,
        exit,
        index === 0,
        index === path.length - 1,
        connector,
      );
      segments.set(roomId, {
        id,
        townIds: [pair.a.townId, pair.b.townId],
        gateRoomIds: [pair.a.gateRoomId, pair.b.gateRoomId],
        approachRoomIds: [pair.a.roomId, pair.b.roomId],
        points,
        previousRoomId: path[index - 1],
        nextRoomId: path[index + 1],
        offset,
        totalLength: 0,
      });
      offset += roadPathLength(points);
    }
    for (const segment of segments.values()) segment.totalLength = offset;
    return segments;
  }
}
