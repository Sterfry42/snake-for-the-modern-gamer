import type { GridConfig } from '../../config/gameConfig.js';
import type { RoomSnapshot } from '../types.js';
import { isSolidTile } from '../tiles.js';
import type { GeographySample } from './geographyField.js';
import type { EdgeAccessPlan } from './edgeAccess.js';
import type {
  FormationPlanningDiagnostics,
  TerrainFormationMetadata,
} from './terrainFormations.js';

export interface TerrainRoomDiagnostics {
  roomId: string;
  plannedSolid: string[];
  plannedWater?: string[];
  plannedBridge?: string[];
  plannedIsland?: string[];
  protectedOpen: string[];
  classicObstacleCells: string[];
  stageMs: Record<string, number>;
  regionalStageMs?: Record<string, number>;
  geography?: GeographySample;
  formationPlanning?: FormationPlanningDiagnostics;
  edgeAccess?: readonly EdgeAccessPlan[];
  geographySite?: 'open' | 'valley' | 'rock-edge' | 'rocky';
}

export interface TerrainSeamIssue {
  roomId: string;
  neighborId: string;
  side: 'east' | 'south';
  lane: number;
  kind: 'mismatch' | 'runup';
  sameFormation: boolean;
  special: boolean;
  roomBiome?: string;
  neighborBiome?: string;
  edgeTiles?: [string | undefined, string | undefined];
  contractExpectation?: 'both-reserved' | 'one-reserved' | 'unreserved' | 'gate';
  specialOwners?: string[];
  x: number;
  y: number;
}

export interface TerrainRouteAudit {
  formationId: string;
  axis: 'east-west' | 'north-south';
  direct: number;
  distance: number | null;
  ratio: number | null;
  alternativeDistance: number | null;
  path: Array<{ x: number; y: number }>;
}

const DELTAS = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
] as const;
const passable = (tile: string | undefined) =>
  tile !== undefined && !isSolidTile(tile) && tile !== '~';
const specialOwner = (room: RoomSnapshot): string | undefined => {
  if (room.town) return 'town';
  if (room.townPerimeter) return 'town-perimeter';
  if (room.cave) return 'cave';
  if (room.layer) return 'layer';
  if (
    room.biomeId === 'home-hearth' ||
    room.biomeId === 'elderwood-maze' ||
    room.biomeId === 'mosaic-coast' ||
    room.biomeId === 'sunken-ocean' ||
    room.biomeId === 'frozen-sea'
  )
    return room.biomeId;
  return undefined;
};
const specialRoom = (room: RoomSnapshot) => Boolean(specialOwner(room));

function shortestPath(
  mask: Uint8Array,
  w: number,
  h: number,
  start: number,
  end: number,
  excluded = -1,
): number[] | null {
  if (!mask[start] || !mask[end] || start === excluded || end === excluded) return null;
  const parent = new Int32Array(mask.length).fill(-1);
  parent[start] = start;
  const queue = [start];
  for (let i = 0; i < queue.length; i += 1) {
    const n = queue[i]!;
    if (n === end) {
      const path = [end];
      while (path[path.length - 1] !== start) path.push(parent[path[path.length - 1]!]!);
      return path.reverse();
    }
    const x = n % w;
    const y = Math.floor(n / w);
    for (const [dx, dy] of DELTAS) {
      const nx = x + dx;
      const ny = y + dy;
      const next = ny * w + nx;
      if (
        nx < 0 ||
        ny < 0 ||
        nx >= w ||
        ny >= h ||
        next === excluded ||
        !mask[next] ||
        parent[next] !== -1
      )
        continue;
      parent[next] = n;
      queue.push(next);
    }
  }
  return null;
}

/** Audit materialized RoomGenerator layouts, not the ideal formation mask.
 * Ordinary walking assumptions only: no phasing, swimming or dynamic gates. */
export function auditTerrainAtlas(
  rooms: readonly (readonly RoomSnapshot[])[],
  grid: Pick<GridConfig, 'cols' | 'rows'>,
  traces: ReadonlyMap<string, TerrainRoomDiagnostics> = new Map(),
) {
  const cols = grid.cols;
  const rows = grid.rows;
  const roomWidth = rooms[0]?.length ?? 0;
  const roomHeight = rooms.length;
  const w = cols * roomWidth;
  const h = rows * roomHeight;
  const mask = new Uint8Array(w * h);
  const ordinaryFloor = new Uint8Array(w * h);
  const seamIssues: TerrainSeamIssue[] = [];
  const formations = new Map<string, TerrainFormationMetadata>();
  const stageTotals: Record<string, number> = {};
  const stageMax: Record<string, number> = {};
  const regionalStageTotals: Record<string, number> = {};
  const regionalStageMax: Record<string, number> = {};
  const planningRegions = new Map<string, FormationPlanningDiagnostics>();
  let rockyRooms = 0;
  let rockyFormationRooms = 0;
  let riverRooms = 0;
  let waterCells = 0;
  let sharedWaterLanes = 0;
  let mismatchedWaterLanes = 0;
  let formationRooms = 0;
  let formationRoomsWithClassic = 0;
  let classicObstacleCells = 0;
  let formationClassicCells = 0;
  let lostPlannedSolid = 0;
  let lostPlannedWater = 0;
  let formationWaterCells = 0;
  let formationBridgeCells = 0;
  let formationIslandCells = 0;
  let lostPlannedBridge = 0;
  let blockedProtectedOpen = 0;
  const damagedPlanCells: Array<{ x: number; y: number }> = [];
  for (let ry = 0; ry < roomHeight; ry += 1) {
    for (let rx = 0; rx < roomWidth; rx += 1) {
      const room = rooms[ry]?.[rx];
      if (!room) continue;
      const trace = traces.get(room.id);
      if (trace?.formationPlanning)
        planningRegions.set(trace.formationPlanning.regionId, trace.formationPlanning);
      if ((trace?.geography?.rockiness ?? 0) >= 45) {
        rockyRooms += 1;
        if (room.terrainFormation) rockyFormationRooms += 1;
      }
      if (room.terrainFormation) {
        formations.set(room.terrainFormation.id, room.terrainFormation);
        formationRooms += 1;
      }
      if (room.layout.some((line) => line.includes('~'))) riverRooms += 1;
      for (let y = 0; y < rows; y += 1) {
        for (let x = 0; x < cols; x += 1) {
          const n = (ry * rows + y) * w + rx * cols + x;
          const tile = room.layout[y]?.[x];
          if (tile === '~') waterCells += 1;
          mask[n] = passable(tile) ? 1 : 0;
          ordinaryFloor[n] =
            tile === '.' &&
            !specialRoom(room) &&
            !room.village &&
            !room.goblinCamp &&
            !room.questGiver
              ? 1
              : 0;
        }
      }
      if (trace) {
        const tileAt = (key: string) => {
          const [x = 0, y = 0] = key.split(',').map(Number);
          return room.layout[y]?.[x];
        };
        const retained = trace.classicObstacleCells.filter((key) => tileAt(key) === '#').length;
        classicObstacleCells += retained;
        if (room.terrainFormation) {
          formationClassicCells += retained;
          if (retained) formationRoomsWithClassic += 1;
        }
        for (const key of trace.plannedSolid) {
          if (tileAt(key) === '#') continue;
          lostPlannedSolid += 1;
          const [x = 0, y = 0] = key.split(',').map(Number);
          damagedPlanCells.push({ x: rx * cols + x, y: ry * rows + y });
        }
        for (const key of trace.plannedWater ?? []) {
          formationWaterCells += 1;
          if (tileAt(key) === '~') continue;
          lostPlannedWater += 1;
          const [x = 0, y = 0] = key.split(',').map(Number);
          damagedPlanCells.push({ x: rx * cols + x, y: ry * rows + y });
        }
        formationIslandCells += trace.plannedIsland?.length ?? 0;
        for (const key of trace.plannedBridge ?? []) {
          formationBridgeCells += 1;
          if (tileAt(key) === 'O') continue;
          lostPlannedBridge += 1;
          const [x = 0, y = 0] = key.split(',').map(Number);
          damagedPlanCells.push({ x: rx * cols + x, y: ry * rows + y });
        }
        for (const key of trace.protectedOpen) {
          if (passable(tileAt(key))) continue;
          blockedProtectedOpen += 1;
          const [x = 0, y = 0] = key.split(',').map(Number);
          damagedPlanCells.push({ x: rx * cols + x, y: ry * rows + y });
        }
        for (const [stage, ms] of Object.entries(trace.regionalStageMs ?? {})) {
          regionalStageTotals[stage] = (regionalStageTotals[stage] ?? 0) + ms;
          regionalStageMax[stage] = Math.max(regionalStageMax[stage] ?? 0, ms);
        }
        for (const [stage, ms] of Object.entries(trace.stageMs)) {
          stageTotals[stage] = (stageTotals[stage] ?? 0) + ms;
          stageMax[stage] = Math.max(stageMax[stage] ?? 0, ms);
        }
      }
      for (const side of ['east', 'south'] as const) {
        const other = side === 'east' ? rooms[ry]?.[rx + 1] : rooms[ry + 1]?.[rx];
        if (!other) continue;
        const span = side === 'east' ? rows : cols;
        const sameFormation = Boolean(
          room.terrainFormation && room.terrainFormation.id === other.terrainFormation?.id,
        );
        const special = specialRoom(room) || specialRoom(other);
        for (let lane = 0; lane < span; lane += 1) {
          const a = (depth: number) =>
            side === 'east'
              ? room.layout[lane]?.[cols - 1 - depth]
              : room.layout[rows - 1 - depth]?.[lane];
          const b = (depth: number) =>
            side === 'east' ? other.layout[lane]?.[depth] : other.layout[depth]?.[lane];
          if (a(0) === '~' && b(0) === '~') sharedWaterLanes += 1;
          else if ((a(0) === '~') !== (b(0) === '~')) mismatchedWaterLanes += 1;
          const openA = passable(a(0));
          const openB = passable(b(0));
          const mismatch = openA !== openB;
          const badRunup =
            openA &&
            openB &&
            Array.from({ length: 5 }, (_, depth) => depth).some(
              (depth) => !passable(a(depth)) || !passable(b(depth)),
            );
          if (!mismatch && !badRunup) continue;
          const reserved = (plans: readonly EdgeAccessPlan[] | undefined, edge: string) =>
            plans?.find(
              (plan) =>
                plan.side === edge &&
                plan.open &&
                lane >= plan.openingCenter - Math.floor(plan.openingWidth / 2) &&
                lane < plan.openingCenter - Math.floor(plan.openingWidth / 2) + plan.openingWidth,
            );
          const first = reserved(trace?.edgeAccess, side);
          const second = reserved(
            traces.get(other.id)?.edgeAccess,
            side === 'east' ? 'west' : 'north',
          );
          const contractExpectation =
            first?.reason === 'townGate' || second?.reason === 'townGate'
              ? 'gate'
              : first && second
                ? 'both-reserved'
                : first || second
                  ? 'one-reserved'
                  : 'unreserved';
          seamIssues.push({
            contractExpectation,
            specialOwners: [specialOwner(room) ?? 'ordinary', specialOwner(other) ?? 'ordinary'],
            roomId: room.id,
            neighborId: other.id,
            side,
            lane,
            sameFormation,
            special,
            roomBiome: room.biomeId,
            neighborBiome: other.biomeId,
            edgeTiles: [a(0), b(0)],
            kind: mismatch ? 'mismatch' : 'runup',
            x: rx * cols + (side === 'east' ? cols : lane),
            y: ry * rows + (side === 'south' ? rows : lane),
          });
        }
      }
    }
  }

  // A component touching the atlas perimeter may have an exit outside the
  // sampled region. Only report enclosed components as inspection candidates.
  const seen = new Uint8Array(mask.length);
  let components = 0;
  let enclosedComponents = 0;
  let enclosedOrdinaryFloor = 0;
  let openCells = 0;
  let wideCells = 0;
  const enclosedCells: Array<{ x: number; y: number }> = [];
  for (let n = 0; n < mask.length; n += 1) {
    if (!mask[n]) continue;
    openCells += 1;
    const x = n % w;
    const y = Math.floor(n / w);
    if (
      x > 0 &&
      y > 0 &&
      x < w - 1 &&
      y < h - 1 &&
      [-1, 0, 1].every((dy) => [-1, 0, 1].every((dx) => mask[(y + dy) * w + x + dx]))
    )
      wideCells += 1;
    if (seen[n]) continue;
    components += 1;
    let touchesOutside = false;
    const queue = [n];
    seen[n] = 1;
    for (let i = 0; i < queue.length; i += 1) {
      const cell = queue[i]!;
      const cx = cell % w;
      const cy = Math.floor(cell / w);
      if (cx === 0 || cy === 0 || cx === w - 1 || cy === h - 1) touchesOutside = true;
      for (const [dx, dy] of DELTAS) {
        const nx = cx + dx;
        const ny = cy + dy;
        const next = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || !mask[next] || seen[next]) continue;
        seen[next] = 1;
        queue.push(next);
      }
    }
    if (!touchesOutside) {
      enclosedComponents += 1;
      for (const cell of queue) {
        if (!ordinaryFloor[cell]) continue;
        enclosedOrdinaryFloor += 1;
        enclosedCells.push({ x: cell % w, y: Math.floor(cell / w) });
      }
    }
  }

  const routes: TerrainRouteAudit[] = [];
  const [left = 0, top = 0] = (rooms[0]?.[0]?.id ?? '0,0,0').split(',').map(Number);
  for (const formation of formations.values()) {
    const b = formation.bounds;
    const ox = (b.left - left) * cols;
    const oy = (b.top - top) * rows;
    const fw = b.width * cols;
    const fh = b.height * rows;
    if (ox < 0 || oy < 0 || ox + fw > w || oy + fh > h) continue;
    const local = new Uint8Array(fw * fh);
    for (let y = 0; y < fh; y += 1) {
      local.set(mask.subarray((oy + y) * w + ox, (oy + y) * w + ox + fw), y * fw);
    }
    const pairs = [
      {
        axis: 'east-west' as const,
        start: Math.floor(fh / 2) * fw,
        end: Math.floor(fh / 2) * fw + fw - 1,
        direct: fw - 1,
      },
      {
        axis: 'north-south' as const,
        start: Math.floor(fw / 2),
        end: (fh - 1) * fw + Math.floor(fw / 2),
        direct: fh - 1,
      },
    ];
    for (const pair of pairs) {
      const path = shortestPath(local, fw, fh, pair.start, pair.end);
      // Blocking one midpoint probes local alternative routing; not a claim
      // that this produces a completely disjoint regional route.
      const alternative =
        path && path.length > 2
          ? shortestPath(local, fw, fh, pair.start, pair.end, path[Math.floor(path.length / 2)]!)
          : null;
      routes.push({
        formationId: formation.id,
        axis: pair.axis,
        direct: pair.direct,
        distance: path ? path.length - 1 : null,
        ratio: path ? (path.length - 1) / pair.direct : null,
        alternativeDistance: alternative ? alternative.length - 1 : null,
        path: (path ?? []).map((cell) => ({ x: ox + (cell % fw), y: oy + Math.floor(cell / fw) })),
      });
    }
  }
  const specialSeamGroups: Record<string, number> = {};
  for (const issue of seamIssues) {
    if (!issue.special) continue;
    const key = `${issue.specialOwners?.join('/')}:${[issue.roomBiome, issue.neighborBiome].join('/')}:${issue.kind}:${issue.contractExpectation}:${issue.edgeTiles?.join('/')}`;
    specialSeamGroups[key] = (specialSeamGroups[key] ?? 0) + 1;
  }
  return {
    planningRegions: [...planningRegions.values()],
    rockyRooms,
    rockyFormationRooms,
    specialSeamGroups,
    footprintSizes: [...formations.values()].map((formation) => ({
      id: formation.id,
      kind: formation.kind,
      claimedRooms: formation.roomIds?.length ?? formation.bounds.width * formation.bounds.height,
      boundingRooms: formation.bounds.width * formation.bounds.height,
      watercourse: Boolean(formation.watercourse),
      island: Boolean(formation.island),
      crossing: Boolean(formation.crossing),
    })),
    waterRooms: riverRooms,
    waterCells,
    sharedWaterLanes,
    mismatchedWaterLanes,
    roomCount: roomWidth * roomHeight,
    formationRooms,
    formationCount: formations.size,
    landscapeCount: new Set(
      [...formations.values()].map((formation) => formation.landscapeId ?? formation.id),
    ).size,
    classicObstacleCells,
    formationClassicCells,
    formationRoomsWithClassic,
    lostPlannedSolid,
    lostPlannedWater,
    formationWaterCells,
    formationBridgeCells,
    formationIslandCells,
    lostPlannedBridge,
    blockedProtectedOpen,
    damagedPlanCells,
    seamIssues,
    formationSeamIssues: seamIssues.filter((issue) => issue.sameFormation).length,
    ordinarySeamIssues: seamIssues.filter((issue) => !issue.special).length,
    specialSeamIssues: seamIssues.filter((issue) => issue.special).length,
    components,
    enclosedComponents,
    enclosedOrdinaryFloor,
    enclosedCells,
    wideFloorFraction: openCells ? wideCells / openCells : 0,
    routes,
    stageTotals,
    stageMax,
    regionalStageTotals,
    regionalStageMax,
  };
}
