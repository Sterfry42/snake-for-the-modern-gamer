import type { GridConfig } from '../../../config/gameConfig.js';
import type { RandomGenerator } from '../../../core/rng.js';
import { biomeCountsAs } from '../../biomes.js';
import type { BiomeMap } from '../biomeMap.js';
import { hashRoomCoordinates } from '../worldHash.js';

export function oceanCornerDepth(
  biomeMap: BiomeMap,
  vx: number,
  vy: number,
  z: number,
  worldSalt: number,
): number {
  const land = [
    [vx - 1, vy - 1],
    [vx, vy - 1],
    [vx - 1, vy],
    [vx, vy],
  ].some(([x, y]) => !biomeCountsAs(biomeMap.getBiomeForRoomId(`${x},${y},${z}`).id, 'ocean'));
  return land ? 5 + (hashRoomCoordinates(vx, vy, z, 0x51a, worldSalt) % 3) : 0;
}

export function resolveOceanDeck(
  biomeMap: BiomeMap,
  anchorX: number,
  anchorY: number,
  z: number,
  grid: GridConfig,
): { orientation: 'east' | 'south'; offset: number; width: number } | null {
  const deep = (x: number, y: number) =>
    [
      [0, 0],
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ].every(([dx, dy]) =>
      biomeCountsAs(biomeMap.getBiomeForRoomId(`${x + dx},${y + dy},${z}`).id, 'ocean'),
    );
  if (!deep(anchorX, anchorY)) return null;
  const hash = hashRoomCoordinates(anchorX, anchorY, z, 0x51f);
  if (hash % 100 >= 10) return null;
  const orientation = hash % 2 === 0 ? 'east' : 'south';
  if (!deep(anchorX + Number(orientation === 'east'), anchorY + Number(orientation === 'south')))
    return null;
  const width = 5,
    margin = 5;
  const span = orientation === 'east' ? grid.rows : grid.cols;
  const maxOffset = Math.max(margin, span - width - margin);
  return {
    orientation,
    width,
    offset:
      margin +
      (hashRoomCoordinates(anchorX, anchorY, z, 0x9e3) % Math.max(1, maxOffset - margin + 1)),
  };
}

export class OceanOperations {
  constructor(
    private readonly biomeMap: BiomeMap,
    private readonly rng: RandomGenerator,
    private readonly canonicalShore = false,
    private readonly worldSalt = 0,
  ) {}

  fillRoom(layout: string[][], grid: GridConfig, roomId: string): void {
    if (this.canonicalShore) {
      this.fillCoast(layout, grid, roomId);
      this.placeOceanShips(layout, grid, roomId);
      return;
    }
    const shoreWidth = this.randomIntInRange(4, 7);
    const shores = this.getOceanTransitionShores(roomId);
    for (let y = 0; y < grid.rows; y += 1) {
      for (let x = 0; x < grid.cols; x += 1) {
        const onTransitionShore =
          (shores.west && x < shoreWidth) ||
          (shores.east && x >= grid.cols - shoreWidth) ||
          (shores.north && y < shoreWidth) ||
          (shores.south && y >= grid.rows - shoreWidth);
        layout[y][x] = onTransitionShore ? '.' : '~';
      }
    }
    this.placeOceanShips(layout, grid, roomId);
  }

  /** Variable shore depth, with the shared corner strips held constant.
   * No land is introduced into deep water by generic room entrances. */
  private fillCoast(layout: string[][], grid: GridConfig, roomId: string): void {
    const [rx = 0, ry = 0, z = 0] = roomId.split(',').map(Number);
    const shores = this.getOceanTransitionShores(roomId);
    const corner = (vx: number, vy: number) =>
      oceanCornerDepth(this.biomeMap, vx, vy, z, this.worldSalt);
    const nw = corner(rx, ry),
      ne = corner(rx + 1, ry);
    const sw = corner(rx, ry + 1),
      se = corner(rx + 1, ry + 1);
    const depth = (lane: number, span: number, first: number, last: number, salt: number) => {
      // Full corner squares agree even if the adjacent room is all ocean.
      if (lane < first) return first;
      if (lane >= span - last) return last;
      const noise = hashRoomCoordinates(rx, ry, z, salt + Math.floor(lane / 4), this.worldSalt) % 6;
      const target = 5 + noise;
      const blend = Math.min(1, (lane - first + 1) / 5, (span - last - lane) / 5);
      const edge = lane < span / 2 ? first : last;
      return Math.max(5, Math.round(edge + (target - edge) * blend));
    };
    const north = Array.from({ length: grid.cols }, (_, x) => depth(x, grid.cols, nw, ne, 0x601));
    const south = Array.from({ length: grid.cols }, (_, x) => depth(x, grid.cols, sw, se, 0x621));
    const west = Array.from({ length: grid.rows }, (_, y) => depth(y, grid.rows, nw, sw, 0x641));
    const east = Array.from({ length: grid.rows }, (_, y) => depth(y, grid.rows, ne, se, 0x661));
    for (let y = 0; y < grid.rows; y += 1) {
      for (let x = 0; x < grid.cols; x += 1) {
        const land =
          (x < nw && y < nw) ||
          (x >= grid.cols - ne && y < ne) ||
          (x < sw && y >= grid.rows - sw) ||
          (x >= grid.cols - se && y >= grid.rows - se) ||
          (shores.north && y < north[x]!) ||
          (shores.south && y >= grid.rows - south[x]!) ||
          (shores.west && x < west[y]!) ||
          (shores.east && x >= grid.cols - east[y]!);
        layout[y]![x] = land ? '.' : '~';
      }
    }
  }

  private getOceanTransitionShores(roomId: string): {
    north: boolean;
    south: boolean;
    west: boolean;
    east: boolean;
  } {
    const [roomX = 0, roomY = 0, roomZ = 0] = roomId.split(',').map(Number);
    const isOcean = (x: number, y: number) =>
      biomeCountsAs(this.biomeMap.getBiomeForRoomId(`${x},${y},${roomZ}`).id, 'ocean');
    return {
      north: !isOcean(roomX, roomY - 1),
      south: !isOcean(roomX, roomY + 1),
      west: !isOcean(roomX - 1, roomY),
      east: !isOcean(roomX + 1, roomY),
    };
  }

  private placeOceanShips(layout: string[][], grid: GridConfig, roomId: string): void {
    const [roomX = 0, roomY = 0, roomZ = 0] = roomId.split(',').map(Number);
    const anchors = [
      { x: roomX, y: roomY, segment: 'start' as const },
      { x: roomX - 1, y: roomY, segment: 'east-end' as const },
      { x: roomX, y: roomY - 1, segment: 'south-end' as const },
    ];

    for (const anchor of anchors) {
      const ship = this.resolveOceanShip(anchor.x, anchor.y, roomZ, grid);
      if (!ship) {
        continue;
      }
      if (anchor.segment === 'start') {
        if (ship.orientation === 'east') {
          this.drawShipDeck(
            layout,
            Math.floor(grid.cols / 2),
            ship.offset,
            grid.cols - Math.floor(grid.cols / 2),
            ship.width,
          );
        } else {
          this.drawShipDeck(
            layout,
            ship.offset,
            Math.floor(grid.rows / 2),
            ship.width,
            grid.rows - Math.floor(grid.rows / 2),
          );
        }
      } else if (anchor.segment === 'east-end' && ship.orientation === 'east') {
        this.drawShipDeck(layout, 0, ship.offset, Math.ceil(grid.cols / 2), ship.width);
      } else if (anchor.segment === 'south-end' && ship.orientation === 'south') {
        this.drawShipDeck(layout, ship.offset, 0, ship.width, Math.ceil(grid.rows / 2));
      }
    }
  }

  private resolveOceanShip(
    anchorX: number,
    anchorY: number,
    roomZ: number,
    grid: GridConfig,
  ): { orientation: 'east' | 'south'; offset: number; width: number } | null {
    return resolveOceanDeck(this.biomeMap, anchorX, anchorY, roomZ, grid);
  }

  private drawShipDeck(
    layout: string[][],
    left: number,
    top: number,
    width: number,
    height: number,
  ): void {
    for (let y = top; y < top + height; y += 1) {
      for (let x = left; x < left + width; x += 1) {
        if (!layout[y]?.[x]) {
          continue;
        }
        if (layout[y][x] === '#') {
          continue;
        }
        layout[y][x] = 'O';
      }
    }
  }

  private randomInt(maxExclusive: number): number {
    return Math.floor(this.rng() * maxExclusive);
  }

  private randomIntInRange(minInclusive: number, maxExclusive: number): number {
    return minInclusive + this.randomInt(Math.max(1, maxExclusive - minInclusive));
  }
}
