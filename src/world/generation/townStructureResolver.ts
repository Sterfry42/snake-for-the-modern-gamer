import type { GridConfig } from '../../config/gameConfig.js';
import { biomeCountsAs } from '../biomes.js';
import type { BiomeMap } from './biomeMap.js';
import {
  formatRoomId,
  parseRoomId,
  type MultiRoomStructurePlacement,
  type ModularTownLayoutId,
  type RoomCoordinate,
  type TownPhysicalDistrictKind,
  type TownRoomMembership,
} from './multiRoomStructures.js';
import type { WorldGenerationIdentity } from './worldGenerationIdentity.js';
import { hashWorldCoordinate, positiveMod } from './worldHash.js';
import { GeographyField } from './geographyField.js';
import { createLandscapeResolver, type TerrainFormationResolver } from './terrainFormations.js';

export const HUMAN_TOWN_REGION_SIZE = 10;
const HUMAN_TOWN_CANDIDATE_ATTEMPTS = 6;

export const HUMAN_TOWN_DISTRICTS: Readonly<Record<string, TownPhysicalDistrictKind>> = {
  '1,1': 'townCenter',
  '2,1': 'marketStreet',
  '1,2': 'residentialStreet',
  '2,2': 'backAlley',
};

type CardinalSide = 'north' | 'south' | 'east' | 'west';

const MODULAR_SHAPES: Record<ModularTownLayoutId, readonly [number, number]> = {
  'modular-square': [2, 2],
  'modular-cross': [3, 3],
  'modular-wide': [3, 2],
  'modular-tall': [2, 3],
  'modular-large-wide': [4, 2],
  'modular-large-tall': [2, 4],
  'modular-courtyard': [3, 3],
};

export function isModularTownLayout(
  layout: MultiRoomStructurePlacement['layoutId'],
): layout is ModularTownLayoutId {
  return layout !== undefined && Object.prototype.hasOwnProperty.call(MODULAR_SHAPES, layout);
}

export function modularTownLayoutForSeed(seed: number): ModularTownLayoutId {
  const roll = positiveMod(seed, 100);
  const turn = positiveMod(Math.floor(seed / 100), 2);
  if (roll < 35) return 'modular-square';
  if (roll < 60) return 'modular-cross';
  if (roll < 90) return turn ? 'modular-wide' : 'modular-tall';
  if (roll < 96) return turn ? 'modular-large-wide' : 'modular-large-tall';
  return 'modular-courtyard';
}

// Four gate directions and two horizontal reflections exhaust the seed-dependent geometry.
const modularFootprints = new Map<string, HumanTownFootprint>();

function modularFootprint(layout: ModularTownLayoutId, seed: number): HumanTownFootprint {
  const [width, height] = MODULAR_SHAPES[layout];
  const offsets: Array<{ dx: number; dy: number }> = [];
  for (let dy = 1; dy <= height; dy += 1) {
    for (let dx = 1; dx <= width; dx += 1) {
      if (layout === 'modular-cross' && dx !== 2 && dy !== 2) continue;
      offsets.push({ dx, dy });
    }
  }
  const centerX = (width + 1) / 2;
  const centerY = (height + 1) / 2;
  offsets.sort(
    (a, b) =>
      Math.abs(a.dx - centerX) +
        Math.abs(a.dy - centerY) -
        Math.abs(b.dx - centerX) -
        Math.abs(b.dy - centerY) ||
      a.dy - b.dy ||
      a.dx - b.dx,
  );
  const districts: Record<string, TownPhysicalDistrictKind> = {};
  const districtOrder: TownPhysicalDistrictKind[] = [
    'townCenter',
    'marketStreet',
    'residentialStreet',
    'residentialStreet',
    'square',
    'marketStreet',
    'residentialStreet',
    'square',
  ];
  offsets.forEach((offset, index) => {
    districts[`${offset.dx},${offset.dy}`] = districtOrder[index] ?? 'square';
  });
  // Rotate the program with the seed instead of fixing the market to the north.
  // The courtyard's middle is a real public district, not a wilderness hole.
  if (layout === 'modular-courtyard') {
    districts['2,2'] = 'square';
    const market = offsets.find(
      (offset) => districts[`${offset.dx},${offset.dy}`] === 'marketStreet',
    );
    if (market) districts[`${market.dx},${market.dy}`] = 'townCenter';
    const edge = offsets.find(
      (offset) =>
        districts[`${offset.dx},${offset.dy}`] === 'square' && (offset.dx !== 2 || offset.dy !== 2),
    );
    if (edge) districts[`${edge.dx},${edge.dy}`] = 'marketStreet';
  }
  if (positiveMod(Math.floor(seed / 4), 2)) {
    const entries = Object.entries(districts);
    for (const key of Object.keys(districts)) delete districts[key];
    for (const [key, district] of entries) {
      const [dx = 0, dy = 0] = key.split(',').map(Number);
      districts[`${width + 1 - dx},${dy}`] = district;
    }
  }
  const entranceSide = rotateSide('west', positiveMod(seed, 4));
  const exitSide = rotateSide(entranceSide, 2);
  const footprint: HumanTownFootprint = {
    districts,
    entranceSide,
    exitSide,
    entranceOffset: { dx: 0, dy: 0 },
    exitOffsets: [],
  };
  const entry = sideOffsetForFootprint(footprint, entranceSide, 'first');
  const exit = sideOffsetForFootprint(footprint, exitSide, 'last', entry);
  const entryDirection = offsetForSide(entranceSide);
  const exitDirection = offsetForSide(exitSide);
  return {
    ...footprint,
    entranceOffset: { dx: entry.dx + entryDirection.dx, dy: entry.dy + entryDirection.dy },
    exitOffsets: [{ dx: exit.dx + exitDirection.dx, dy: exit.dy + exitDirection.dy }],
  };
}

export interface HumanTownFootprint {
  districts: Readonly<Record<string, TownPhysicalDistrictKind>>;
  entranceSide: CardinalSide;
  exitSide: CardinalSide;
  entranceOffset: { dx: number; dy: number };
  exitOffsets: ReadonlyArray<{ dx: number; dy: number }>;
}

const BASE_TOWN_OFFSETS = Object.entries(HUMAN_TOWN_DISTRICTS).map(([key, district]) => {
  const [dx = 0, dy = 0] = key.split(',').map(Number);
  return { dx, dy, district };
});

function rotateOffset(dx: number, dy: number, turns: number): { dx: number; dy: number } {
  switch (turns % 4) {
    case 1:
      return { dx: 3 - dy, dy: dx };
    case 2:
      return { dx: 3 - dx, dy: 3 - dy };
    case 3:
      return { dx: dy, dy: 3 - dx };
    default:
      return { dx, dy };
  }
}

function rotateSide(side: CardinalSide, turns: number): CardinalSide {
  const sides: CardinalSide[] = ['north', 'east', 'south', 'west'];
  const index = sides.indexOf(side);
  return sides[positiveMod(index + turns, sides.length)]!;
}

const HUMAN_TOWN_FOOTPRINTS: readonly HumanTownFootprint[] = [0, 1, 2, 3].map((turns) => {
  const districts: Record<string, TownPhysicalDistrictKind> = {};
  for (const entry of BASE_TOWN_OFFSETS) {
    const offset = rotateOffset(entry.dx, entry.dy, turns);
    districts[`${offset.dx},${offset.dy}`] = entry.district;
  }
  return {
    districts,
    entranceSide: rotateSide('west', turns),
    exitSide: rotateSide('south', turns),
    entranceOffset: rotateOffset(0, 0, turns),
    exitOffsets: [rotateOffset(2, 3, turns)],
  };
});

function footprintForSeed(seed: number): HumanTownFootprint {
  return (
    HUMAN_TOWN_FOOTPRINTS[positiveMod(seed, HUMAN_TOWN_FOOTPRINTS.length)] ??
    HUMAN_TOWN_FOOTPRINTS[0]!
  );
}

function offsetsOnSide(
  districts: Readonly<Record<string, TownPhysicalDistrictKind>>,
  side: CardinalSide,
): Array<{ dx: number; dy: number; district: TownPhysicalDistrictKind }> {
  return Object.entries(districts)
    .map(([key, district]) => {
      const [dx = 0, dy = 0] = key.split(',').map(Number);
      return { dx, dy, district };
    })
    .filter(({ dx, dy }) => {
      switch (side) {
        case 'north':
          return !districts[`${dx},${dy - 1}`];
        case 'south':
          return !districts[`${dx},${dy + 1}`];
        case 'east':
          return !districts[`${dx + 1},${dy}`];
        case 'west':
          return !districts[`${dx - 1},${dy}`];
      }
    })
    .sort((a, b) => {
      const axis = side === 'north' || side === 'south' ? 'dx' : 'dy';
      return a[axis] - b[axis];
    });
}

function sideOffsetForFootprint(
  footprint: HumanTownFootprint,
  side: CardinalSide,
  prefer: 'first' | 'last',
  otherGate?: { dx: number; dy: number },
): { dx: number; dy: number } {
  const candidates = offsetsOnSide(footprint.districts, side);
  // On concave footprints use an outermost room, not an inward-facing notch.
  const axis = side === 'north' || side === 'south' ? 'dy' : 'dx';
  const extreme = (side === 'north' || side === 'west' ? Math.min : Math.max)(
    ...candidates.map((candidate) => candidate[axis]),
  );
  const outer = candidates.filter((candidate) => candidate[axis] === extreme);
  const preferred = prefer === 'last' ? outer[outer.length - 1] : outer[0];
  const candidate =
    preferred && otherGate && preferred.dx === otherGate.dx && preferred.dy === otherGate.dy
      ? (outer.find(({ dx, dy }) => dx !== otherGate.dx || dy !== otherGate.dy) ?? preferred)
      : preferred;
  return candidate ? { dx: candidate.dx, dy: candidate.dy } : { dx: 1, dy: 1 };
}

function getTownGateOffsets(placement: MultiRoomStructurePlacement, footprint: HumanTownFootprint) {
  const entrance = sideOffsetForFootprint(footprint, footprint.entranceSide, 'first');
  const exit = sideOffsetForFootprint(
    footprint,
    footprint.exitSide,
    'last',
    placement.layoutId ? entrance : undefined,
  );
  return { entrance, exit };
}

export function getHumanTownFootprint(placement: MultiRoomStructurePlacement): HumanTownFootprint {
  if (isModularTownLayout(placement.layoutId)) {
    const orientation = positiveMod(placement.seed, 8);
    const key = `${placement.layoutId}:${orientation}`;
    const cached = modularFootprints.get(key);
    if (cached) return cached;
    const footprint = modularFootprint(placement.layoutId, orientation);
    modularFootprints.set(key, footprint);
    return footprint;
  }
  if (!placement.layoutId || placement.layoutId === 'compact')
    return footprintForSeed(placement.seed);
  const horizontal = placement.layoutId === 'linear-east-west';
  const order: TownPhysicalDistrictKind[] = [
    'marketStreet',
    'townCenter',
    'residentialStreet',
    'backAlley',
  ];
  if (placement.seed % 2 === 0) order.reverse();
  const districts: Record<string, TownPhysicalDistrictKind> = {};
  order.forEach((district, index) => {
    districts[horizontal ? `${index + 1},1` : `1,${index + 1}`] = district;
  });
  const reverse = placement.seed % 4 < 2;
  const entranceSide = horizontal ? (reverse ? 'east' : 'west') : reverse ? 'south' : 'north';
  const exitSide = horizontal ? (reverse ? 'west' : 'east') : reverse ? 'north' : 'south';
  return {
    districts,
    entranceSide,
    exitSide,
    entranceOffset: horizontal ? { dx: reverse ? 5 : 0, dy: 1 } : { dx: 1, dy: reverse ? 5 : 0 },
    exitOffsets: [horizontal ? { dx: reverse ? 0 : 5, dy: 1 } : { dx: 1, dy: reverse ? 0 : 5 }],
  };
}

export function getHumanTownDistricts(
  placement: MultiRoomStructurePlacement,
): Readonly<Record<string, TownPhysicalDistrictKind>> {
  return getHumanTownFootprint(placement).districts;
}

export function getHumanTownEntranceRoomId(placement: MultiRoomStructurePlacement): string {
  const footprint = getHumanTownFootprint(placement);
  const offset = sideOffsetForFootprint(footprint, footprint.entranceSide, 'first');
  return formatRoomId({
    x: placement.anchor.x + offset.dx,
    y: placement.anchor.y + offset.dy,
    z: placement.anchor.z,
  });
}

export function getHumanTownExitRoomIds(placement: MultiRoomStructurePlacement): string[] {
  const footprint = getHumanTownFootprint(placement);
  const { exit: offset } = getTownGateOffsets(placement, footprint);
  return [
    formatRoomId({
      x: placement.anchor.x + offset.dx,
      y: placement.anchor.y + offset.dy,
      z: placement.anchor.z,
    }),
  ];
}

/** Canonical physical room seams and gates, also used by developer previews. */
export function getHumanTownConnections(
  placement: MultiRoomStructurePlacement,
  roomId: string,
): Partial<Record<CardinalSide, string>> {
  const coord = parseRoomId(roomId);
  const footprint = getHumanTownFootprint(placement);
  const connections: Partial<Record<'north' | 'south' | 'east' | 'west', string>> = {};
  const addIfTown = (side: 'north' | 'south' | 'east' | 'west', dx: number, dy: number): void => {
    const x = coord.x + dx;
    const y = coord.y + dy;
    if (footprint.districts[`${x - placement.anchor.x},${y - placement.anchor.y}`]) {
      connections[side] = formatRoomId({ x, y, z: coord.z });
    }
  };
  addIfTown('north', 0, -1);
  addIfTown('south', 0, 1);
  addIfTown('east', 1, 0);
  addIfTown('west', -1, 0);

  const districtIsEntrance = roomId === getHumanTownEntranceRoomId(placement);
  const districtIsExit = getHumanTownExitRoomIds(placement).includes(roomId);
  if (districtIsEntrance) {
    const offset = offsetForSide(footprint.entranceSide);
    connections[footprint.entranceSide] = formatRoomId({
      x: coord.x + offset.dx,
      y: coord.y + offset.dy,
      z: coord.z,
    });
  }
  if (districtIsExit) {
    const offset = offsetForSide(footprint.exitSide);
    connections[footprint.exitSide] = formatRoomId({
      x: coord.x + offset.dx,
      y: coord.y + offset.dy,
      z: coord.z,
    });
  }
  return connections;
}

function offsetForSide(side: CardinalSide): { dx: number; dy: number } {
  switch (side) {
    case 'north':
      return { dx: 0, dy: -1 };
    case 'south':
      return { dx: 0, dy: 1 };
    case 'east':
      return { dx: 1, dy: 0 };
    case 'west':
      return { dx: -1, dy: 0 };
  }
}

function isReservedTownSite(x: number, y: number, z: number, margin = 0): boolean {
  return (
    z === 0 &&
    (Math.max(Math.abs(x), Math.abs(y)) <= 2 - margin ||
      (x >= -5 + margin && x <= 3 - margin && y >= -12 + margin && y <= -8 - margin))
  );
}

const sharedTownPlans = new Map<string, MultiRoomStructurePlacement | null>();

export class MultiRoomStructureResolver {
  private readonly regionTownCache = new Map<string, MultiRoomStructurePlacement | null>();
  private readonly geography: TerrainFormationResolver | null;
  private readonly field: GeographyField;

  constructor(
    private readonly identity: WorldGenerationIdentity,
    private readonly biomeMap: BiomeMap,
    private readonly grid: GridConfig,
    geography?: TerrainFormationResolver | null,
    private readonly generationKey?: string,
  ) {
    this.geography =
      geography === undefined && (identity.terrainVersion ?? 0) >= 2
        ? createLandscapeResolver(grid, biomeMap, identity)
        : (geography ?? null);
    this.field = new GeographyField(identity, biomeMap);
  }

  get usesGeography(): boolean {
    return this.geography !== null;
  }

  getTerrainPlan(roomId: string) {
    return this.geography?.resolve(roomId);
  }

  getTownMembership(roomId: string): TownRoomMembership | null {
    const membership = this.resolveTown(roomId, 0);
    return membership?.role === 'inside' ? membership : null;
  }

  getTownAdjacency(roomId: string): TownRoomMembership | null {
    const membership = this.resolveTown(roomId, 1);
    return membership && membership.role !== 'inside' ? membership : null;
  }

  getTownConnections(roomId: string): Partial<Record<CardinalSide, string>> {
    const membership = this.getTownMembership(roomId);
    return membership?.district ? getHumanTownConnections(membership.placement, roomId) : {};
  }

  private resolveTown(roomId: string, margin: 0 | 1): TownRoomMembership | null {
    const coord = parseRoomId(roomId);
    if (isReservedTownSite(coord.x, coord.y, coord.z, margin)) return null;
    // Each placement, including the one-room perimeter around its districts,
    // fits inside its own region. Neighboring regions cannot own this room.
    const placement = this.resolveRegionTown(
      Math.floor(coord.x / HUMAN_TOWN_REGION_SIZE),
      Math.floor(coord.y / HUMAN_TOWN_REGION_SIZE),
      coord.z,
    );
    return placement ? this.resolveAgainstPlacement(roomId, coord, placement) : null;
  }

  resolveRegionTown(
    regionX: number,
    regionY: number,
    z: number,
  ): MultiRoomStructurePlacement | null {
    const cacheKey = `${regionX},${regionY},${z}`;
    if (this.regionTownCache.has(cacheKey)) {
      return this.regionTownCache.get(cacheKey) ?? null;
    }
    const sharedKey =
      this.generationKey === undefined ? undefined : `${this.generationKey}:${cacheKey}`;
    if (sharedKey !== undefined && sharedTownPlans.has(sharedKey)) {
      const placement = sharedTownPlans.get(sharedKey) ?? null;
      this.regionTownCache.set(cacheKey, placement);
      return placement;
    }
    let best: MultiRoomStructurePlacement | null = null;
    let bestScore = Infinity;
    const modular = (this.identity.terrainVersion ?? 0) >= 3;
    const desired = modularTownLayoutForSeed(
      hashWorldCoordinate({
        x: regionX,
        y: regionY,
        z,
        salt: this.identity.townSalt,
        featureSalt: 0x74c2,
      }),
    );
    for (let attempt = 0; attempt < HUMAN_TOWN_CANDIDATE_ATTEMPTS; attempt += 1) {
      const shapes: ReadonlyArray<MultiRoomStructurePlacement['layoutId']> = modular
        ? desired === 'modular-square'
          ? [desired]
          : [desired, 'modular-square']
        : this.geography
          ? ['compact', 'linear-east-west', 'linear-north-south']
          : [undefined];
      for (const shape of shapes) {
        const placement = this.createRegionPlacement(regionX, regionY, z, attempt, shape);
        if (!this.isValidTownPlacement(placement)) continue;
        if (!this.geography && !modular) {
          this.regionTownCache.set(cacheKey, placement);
          return placement;
        }
        const score = this.siteScore(placement) + (modular && shape !== desired ? 1000 : 0);
        if (score < bestScore) {
          best = placement;
          bestScore = score;
        }
      }
    }
    this.regionTownCache.set(cacheKey, best);
    if (sharedKey !== undefined) {
      if (sharedTownPlans.size >= 512) {
        const oldest = sharedTownPlans.keys().next().value;
        if (oldest !== undefined) sharedTownPlans.delete(oldest);
      }
      sharedTownPlans.set(sharedKey, best);
    }
    return best;
  }

  private createRegionPlacement(
    regionX: number,
    regionY: number,
    z: number,
    attempt: number,
    layoutId?: MultiRoomStructurePlacement['layoutId'],
  ): MultiRoomStructurePlacement {
    const offsetHash = hashWorldCoordinate({
      x: regionX,
      y: regionY,
      z,
      salt: this.identity.townSalt,
      featureSalt: 0x71a3 + attempt * 0x1f1f,
    });
    const width = isModularTownLayout(layoutId)
      ? MODULAR_SHAPES[layoutId][0] + 2
      : layoutId === 'linear-east-west'
        ? 6
        : layoutId === 'linear-north-south'
          ? 3
          : 4;
    const height = isModularTownLayout(layoutId)
      ? MODULAR_SHAPES[layoutId][1] + 2
      : layoutId === 'linear-north-south'
        ? 6
        : layoutId === 'linear-east-west'
          ? 3
          : 4;
    const maxOffsetX = HUMAN_TOWN_REGION_SIZE - width;
    const maxOffsetY = HUMAN_TOWN_REGION_SIZE - height;
    const anchor = {
      x: regionX * HUMAN_TOWN_REGION_SIZE + positiveMod(offsetHash, maxOffsetX + 1),
      y:
        regionY * HUMAN_TOWN_REGION_SIZE +
        positiveMod(Math.floor(offsetHash / (maxOffsetX + 1)), maxOffsetY + 1),
      z,
    };
    const seed = hashWorldCoordinate({
      ...anchor,
      salt: this.identity.townSalt,
      featureSalt: 0xdad7,
    });
    const tempPlacement = {
      id: `human-town:${anchor.x},${anchor.y},${anchor.z}:${seed.toString(36)}`,
      kind: 'humanTown' as const,
      anchor,
      seed,
      ...(layoutId ? { layoutId } : {}),
      bounds: { left: anchor.x, top: anchor.y, width, height, z },
    };
    const townBiomeId = this.biomeMap.getBiomeForRoomId(
      getHumanTownEntranceRoomId(tempPlacement),
    ).id;
    return {
      id: tempPlacement.id,
      kind: 'humanTown',
      anchor,
      seed,
      townBiomeId,
      ...(layoutId ? { layoutId } : {}),
      bounds: { left: anchor.x, top: anchor.y, width, height, z },
    };
  }

  private siteScore(placement: MultiRoomStructurePlacement): number {
    const { left, top, width, height, z } = placement.bounds;
    let terrain = 0;
    for (const key of Object.keys(getHumanTownDistricts(placement))) {
      const [dx = 0, dy = 0] = key.split(',').map(Number);
      const sample = this.field.sample(left + dx, top + dy, z);
      terrain += sample.rockiness * 0.22 + sample.relief * 0.12;
    }
    // Compact remains common; a narrow, lower-relief site can justify a strip.
    const shapeBias = placement.layoutId === 'compact' ? 0 : 5;
    const variation =
      hashWorldCoordinate({
        x: left,
        y: top,
        z,
        salt: this.identity.townSalt,
        featureSalt: width * 31 + height,
      }) % 18;
    return (
      (isModularTownLayout(placement.layoutId)
        ? terrain / Object.keys(getHumanTownDistricts(placement)).length
        : terrain) +
      shapeBias +
      variation
    );
  }

  private isValidTownPlacement(placement: MultiRoomStructurePlacement): boolean {
    if (this.grid.cols < 32 || this.grid.rows < 22) return false;
    const footprint = getHumanTownFootprint(placement);
    const districts = Object.keys(footprint.districts);
    if (placement.anchor.z === 0) {
      const requiredOffsets = isModularTownLayout(placement.layoutId)
        ? [
            ...districts,
            ...[footprint.entranceOffset, ...footprint.exitOffsets].map(
              ({ dx, dy }) => `${dx},${dy}`,
            ),
          ]
        : districts;
      for (const key of requiredOffsets) {
        const [dx = 0, dy = 0] = key.split(',').map(Number);
        const roomX = placement.anchor.x + dx;
        const roomY = placement.anchor.y + dy;
        if (isReservedTownSite(roomX, roomY, placement.anchor.z)) return false;
      }
    }
    const geography = this.geography;
    if (geography) {
      const { left, top, width, height, z } = placement.bounds;
      const roomIds: string[] = [];
      // Check the entire ring before building terrain plans for a site. Walls
      // and gates cannot truncate a formation seam or sit in a special biome.
      for (let y = top; y < top + height; y += 1) {
        for (let x = left; x < left + width; x += 1) {
          const id = formatRoomId({ x, y, z });
          const biome = this.biomeMap.getBiomeForRoomId(id);
          if (
            biomeCountsAs(biome.id, 'ocean') ||
            biome.id === 'elderwood-maze' ||
            biome.id === 'mosaic-coast'
          )
            return false;
          roomIds.push(id);
        }
      }
      return !roomIds.some((id) => geography.hasFormation(id));
    }
    for (const key of districts) {
      const [dx = 0, dy = 0] = key.split(',').map(Number);
      const roomId = formatRoomId({
        x: placement.anchor.x + dx,
        y: placement.anchor.y + dy,
        z: placement.anchor.z,
      });
      const biome = this.biomeMap.getBiomeForRoomId(roomId);
      if (biomeCountsAs(biome.id, 'ocean') || biome.id === 'elderwood-maze') {
        return false;
      }
    }
    return true;
  }

  private resolveAgainstPlacement(
    roomId: string,
    coord: RoomCoordinate,
    placement: MultiRoomStructurePlacement,
  ): TownRoomMembership | null {
    const dx = coord.x - placement.anchor.x;
    const dy = coord.y - placement.anchor.y;
    if (dx < 0 || dy < 0 || dx >= placement.bounds.width || dy >= placement.bounds.height) {
      return null;
    }
    const footprint = getHumanTownFootprint(placement);
    const district = footprint.districts[`${dx},${dy}`];
    if (district) {
      return { placement, role: 'inside', roomId, district };
    }

    const townOffsetKeys = new Set(Object.keys(footprint.districts));
    const sides: Array<'north' | 'south' | 'east' | 'west'> = [];
    if (townOffsetKeys.has(`${dx},${dy - 1}`)) sides.push('north');
    if (townOffsetKeys.has(`${dx},${dy + 1}`)) sides.push('south');
    if (townOffsetKeys.has(`${dx - 1},${dy}`)) sides.push('west');
    if (townOffsetKeys.has(`${dx + 1},${dy}`)) sides.push('east');
    const corners: Array<'northWest' | 'northEast' | 'southWest' | 'southEast'> = [];
    if (townOffsetKeys.has(`${dx - 1},${dy - 1}`)) corners.push('northWest');
    if (townOffsetKeys.has(`${dx + 1},${dy - 1}`)) corners.push('northEast');
    if (townOffsetKeys.has(`${dx - 1},${dy + 1}`)) corners.push('southWest');
    if (townOffsetKeys.has(`${dx + 1},${dy + 1}`)) corners.push('southEast');
    if (sides.length === 0 && corners.length === 0) {
      return null;
    }
    const adjacentSideFacingTown = sides[0];
    const entranceSideOffset = offsetForSide(footprint.entranceSide);
    const exitSideOffset = offsetForSide(footprint.exitSide);
    const { entrance: entranceCoreOffset, exit: exitCoreOffset } = getTownGateOffsets(
      placement,
      footprint,
    );
    const entranceApproach = {
      x: placement.anchor.x + entranceCoreOffset.dx + entranceSideOffset.dx,
      y: placement.anchor.y + entranceCoreOffset.dy + entranceSideOffset.dy,
    };
    const exitApproach = {
      x: placement.anchor.x + exitCoreOffset.dx + exitSideOffset.dx,
      y: placement.anchor.y + exitCoreOffset.dy + exitSideOffset.dy,
    };
    return {
      placement,
      role:
        (coord.x === entranceApproach.x && coord.y === entranceApproach.y) ||
        (coord.x === exitApproach.x && coord.y === exitApproach.y)
          ? 'approach'
          : 'adjacent',
      roomId,
      adjacentSideFacingTown,
      adjacentSidesFacingTown: sides,
      adjacentCornersFacingTown: corners,
      isEntranceApproach: coord.x === entranceApproach.x && coord.y === entranceApproach.y,
      isExitApproach: coord.x === exitApproach.x && coord.y === exitApproach.y,
    };
  }
}
