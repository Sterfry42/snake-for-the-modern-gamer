import type { GridConfig } from '../../config/gameConfig.js';
import { biomeCountsAs } from '../biomes.js';
import { oceanCornerDepth, resolveOceanDeck } from './stages/oceanOperations.js';
import { areBiomesCompatible } from './biomeCompatibility.js';
import type { BiomeMap } from './biomeMap.js';
import type { EdgeAccessPlan, EdgeSide } from './edgeAccess.js';
import { parseRoomId } from '../roomAddress.js';
import { hashWorldCoordinate } from './worldHash.js';
import type { WorldGenerationIdentity } from './worldGenerationIdentity.js';

type TransitionContractKind = 'open' | 'blocked' | 'forest-threshold' | 'shoreline' | 'cave-mouth';

export interface TransitionContract {
  side: EdgeSide;
  kind: TransitionContractKind;
  passable: boolean;
  openingCenter: number;
  openingWidth: number;
  runupDepth: number;
  /** Physical terrain already supplies the run-up; never carve generic floor here. */
  geometryOwned?: boolean;
}

const SIDES: readonly EdgeSide[] = ['north', 'south', 'west', 'east'];

function neighborForSide(
  room: { x: number; y: number; z: number },
  side: EdgeSide,
): { x: number; y: number; z: number } {
  switch (side) {
    case 'north':
      return { ...room, y: room.y - 1 };
    case 'south':
      return { ...room, y: room.y + 1 };
    case 'west':
      return { ...room, x: room.x - 1 };
    case 'east':
      return { ...room, x: room.x + 1 };
  }
}

function canonicalEdge(
  room: { x: number; y: number; z: number },
  side: EdgeSide,
): { x: number; y: number; z: number; orientation: 'horizontal' | 'vertical' } {
  if (side === 'west') return { x: room.x - 1, y: room.y, z: room.z, orientation: 'vertical' };
  if (side === 'east') return { x: room.x, y: room.y, z: room.z, orientation: 'vertical' };
  if (side === 'north') return { x: room.x, y: room.y - 1, z: room.z, orientation: 'horizontal' };
  return { x: room.x, y: room.y, z: room.z, orientation: 'horizontal' };
}

function openingCenter(side: EdgeSide, grid: GridConfig, hash: number): number {
  const span = side === 'north' || side === 'south' ? grid.cols : grid.rows;
  const margin = 5;
  const range = Math.max(1, span - margin * 2);
  return margin + (hash % range);
}

function transitionKind(args: { roomId: string; side: EdgeSide; biomeMap: BiomeMap }): {
  kind: TransitionContractKind;
  passable: boolean;
} {
  const room = parseRoomId(args.roomId);
  const neighbor = neighborForSide(room, args.side);
  const first = args.biomeMap.getBiomeForRoomId(args.roomId);
  const second = args.biomeMap.getBiomeForRoomId(`${neighbor.x},${neighbor.y},${neighbor.z}`);
  const compatibility = areBiomesCompatible(first, second);
  if (!compatibility.compatible) {
    return { kind: 'blocked', passable: false };
  }
  if (compatibility.requiresTransition) {
    return { kind: compatibility.requiresTransition, passable: true };
  }
  return { kind: 'open', passable: true };
}

// resolve() is a pure function of (biomeMap, identity, grid dims, roomId,
// side). Several resolvers exist per world (RoomGenerator, landscape,
// cross-room features), so share one cache keyed by the first two and grid
// dims; WeakMaps let discarded worlds release their contracts.
const contractCache = new WeakMap<
  BiomeMap,
  WeakMap<WorldGenerationIdentity, Map<string, Map<string, TransitionContract>>>
>();

export class TransitionContractResolver {
  constructor(
    private readonly identity: WorldGenerationIdentity,
    private readonly biomeMap: BiomeMap,
    private readonly grid: GridConfig,
  ) {}

  resolveForRoom(roomId: string): TransitionContract[] {
    return SIDES.map((side) => this.resolve(roomId, side));
  }

  resolve(roomId: string, side: EdgeSide): TransitionContract {
    const cache = this.contractCacheFor();
    const cached = cache.get(`${roomId}:${side}`);
    if (cached) return cached;
    const contract = this.resolveUncached(roomId, side);
    cache.set(`${roomId}:${side}`, contract);
    return contract;
  }

  private contractCacheFor(): Map<string, TransitionContract> {
    const byIdentity =
      contractCache.get(this.biomeMap) ??
      new WeakMap<WorldGenerationIdentity, Map<string, Map<string, TransitionContract>>>();
    contractCache.set(this.biomeMap, byIdentity);
    const byGrid =
      byIdentity.get(this.identity) ?? new Map<string, Map<string, TransitionContract>>();
    byIdentity.set(this.identity, byGrid);
    const gridKey = `${this.grid.cols},${this.grid.rows}`;
    const cache = byGrid.get(gridKey) ?? new Map<string, TransitionContract>();
    byGrid.set(gridKey, cache);
    return cache;
  }

  private resolveUncached(roomId: string, side: EdgeSide): TransitionContract {
    const room = parseRoomId(roomId);
    const edge = canonicalEdge(room, side);
    const hash = hashWorldCoordinate({
      x: edge.x,
      y: edge.y,
      z: edge.z,
      salt: this.identity.worldSalt,
      featureSalt: edge.orientation === 'vertical' ? 0xedd1 : 0xedd2,
    });
    const transition = transitionKind({ roomId, side, biomeMap: this.biomeMap });
    const neighbor = neighborForSide(room, side);
    const oceanPair =
      (this.identity.terrainVersion ?? 0) >= 2 &&
      biomeCountsAs(this.biomeMap.getBiomeForRoomId(roomId).id, 'ocean') &&
      biomeCountsAs(
        this.biomeMap.getBiomeForRoomId(`${neighbor.x},${neighbor.y},${neighbor.z}`).id,
        'ocean',
      );
    if (oceanPair) {
      const span = edge.orientation === 'vertical' ? this.grid.rows : this.grid.cols;
      const vx = edge.x + Number(edge.orientation === 'vertical');
      const vy = edge.y + Number(edge.orientation === 'horizontal');
      const first = oceanCornerDepth(this.biomeMap, vx, vy, edge.z, this.identity.worldSalt);
      const last = oceanCornerDepth(
        this.biomeMap,
        vx + Number(edge.orientation === 'horizontal'),
        vy + Number(edge.orientation === 'vertical'),
        edge.z,
        this.identity.worldSalt,
      );
      const deck = resolveOceanDeck(this.biomeMap, edge.x, edge.y, edge.z, this.grid);
      const deckMatches =
        deck?.orientation === (edge.orientation === 'vertical' ? 'east' : 'south');
      // Ocean geometry owns these lanes. No synthetic land reservation.
      const lanes = [
        { start: 0, width: first },
        { start: span - last, width: last },
      ];
      if (deck && deckMatches) lanes.push({ start: deck.offset, width: deck.width });
      const lane = lanes.sort((a, b) => b.width - a.width || a.start - b.start)[0]!;
      return {
        side,
        kind: lane.width ? 'shoreline' : 'blocked',
        passable: lane.width > 0,
        openingCenter: lane.start + Math.floor(lane.width / 2),
        openingWidth: lane.width,
        runupDepth: 5,
        geometryOwned: true,
      };
    }
    return {
      side,
      kind: transition.kind,
      passable: transition.passable,
      openingCenter: openingCenter(side, this.grid, hash),
      openingWidth:
        transition.kind === 'shoreline' ? 9 : transition.kind === 'forest-threshold' ? 5 : 7,
      runupDepth: 5,
    };
  }

  toEdgeAccessPlan(contract: TransitionContract): EdgeAccessPlan {
    return {
      side: contract.side,
      open: contract.passable && !contract.geometryOwned,
      openingCenter: contract.openingCenter,
      openingWidth: contract.openingWidth,
      runupDepth: contract.runupDepth,
      reason: contract.kind === 'forest-threshold' ? 'forestMouth' : 'normalExit',
    };
  }
}
