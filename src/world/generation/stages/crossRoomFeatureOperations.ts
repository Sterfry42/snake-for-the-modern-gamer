import type { GridConfig } from '../../../config/gameConfig.js';
import { vectorKey } from '../../../core/math.js';
import { biomeCountsAs } from '../../biomes.js';
import type { BiomeMap } from '../biomeMap.js';
import type { ProtectedCells, RoomGenerationContext } from '../types.js';
import type { WorldGenerationIdentity } from '../worldGenerationIdentity.js';
import { hashRoomCoordinates } from '../worldHash.js';
import { mergeProtectedCells } from '../edgeAccess.js';
import { GeographyField } from '../geographyField.js';
import { areBiomesCompatible } from '../biomeCompatibility.js';
import { TransitionContractResolver } from '../transitionContracts.js';

interface RiverPoint {
  x: number;
  y: number;
}
interface RiverPath {
  points: RiverPoint[];
  width: number;
  salt: number;
}
const RIVER_SPACING = 4;
const RIVER_REACH = 18;

export class CrossRoomFeatureOperations {
  private readonly worldSalt: number;
  private readonly modern: boolean;
  private readonly geography: GeographyField;
  private readonly riverPaths = new Map<string, RiverPath[]>();

  constructor(
    private readonly biomeMap: BiomeMap,
    private readonly identity: WorldGenerationIdentity,
    private readonly formationAt?: (roomId: string) => boolean,
  ) {
    this.worldSalt = identity.barrierSalt ^ identity.riverSalt;
    this.modern = (identity.terrainVersion ?? 0) >= 2;
    this.geography = new GeographyField(identity, biomeMap);
  }

  place(context: RoomGenerationContext): void {
    if (context.isOcean || context.isDenseForest || this.formationAt?.(context.roomId)) {
      return;
    }
    // Barriers and rivers cross room borders, so they must respect the reserved
    // edge-access cells of every room they touch; clobbering a reserved runup
    // leaves one side of the border open and the other walled in.
    const protectedCells = mergeProtectedCells(
      context.protectedCells,
      context.spawnGuard?.protected,
    );
    this.placeCrossRoomBarriers(context.layout, context.grid, context.roomId, protectedCells);
    this.placeCrossRoomRivers(context.layout, context.grid, context.roomId, protectedCells);
  }

  private placeCrossRoomBarriers(
    layout: string[][],
    grid: GridConfig,
    roomId: string,
    protectedCells?: ProtectedCells,
  ): void {
    const [roomX = 0, roomY = 0, roomZ = 0] = roomId.split(',').map(Number);
    for (let anchorY = roomY - 1; anchorY <= roomY; anchorY += 1) {
      for (let anchorX = roomX - 1; anchorX <= roomX; anchorX += 1) {
        const barrier = this.resolveCrossRoomBarrier(anchorX, anchorY, roomZ, grid);
        if (!barrier) {
          continue;
        }
        this.drawGlobalRect(layout, grid, roomX, roomY, barrier, '#', protectedCells);
      }
    }
  }

  private resolveCrossRoomBarrier(
    anchorX: number,
    anchorY: number,
    roomZ: number,
    grid: GridConfig,
  ): { left: number; top: number; width: number; height: number } | null {
    const hash = hashRoomCoordinates(anchorX, anchorY, roomZ, 0x4b7, this.worldSalt);
    if (hash % 100 >= 48) {
      return null;
    }

    const kind = hash % 3;
    const involvedRooms =
      kind === 0
        ? [
            [anchorX, anchorY],
            [anchorX + 1, anchorY],
          ]
        : kind === 1
          ? [
              [anchorX, anchorY],
              [anchorX, anchorY + 1],
            ]
          : [
              [anchorX, anchorY],
              [anchorX + 1, anchorY],
              [anchorX, anchorY + 1],
              [anchorX + 1, anchorY + 1],
            ];
    if (
      involvedRooms.some(
        ([x, y]) =>
          this.isSpecialHouseRoom(x, y, roomZ) ||
          this.formationAt?.(`${x},${y},${roomZ}`) ||
          this.biomeMap.getBiomeForRoomId(`${x},${y},${roomZ}`).id === 'mosaic-coast' ||
          biomeCountsAs(this.biomeMap.getBiomeForRoomId(`${x},${y},${roomZ}`).id, 'ocean'),
      )
    ) {
      return null;
    }

    const width = 6 + (hashRoomCoordinates(anchorX, anchorY, roomZ, 0x4c1, this.worldSalt) % 7);
    const height = 4 + (hashRoomCoordinates(anchorX, anchorY, roomZ, 0x4c9, this.worldSalt) % 9);
    const overlapX =
      2 +
      (hashRoomCoordinates(anchorX, anchorY, roomZ, 0x4d3, this.worldSalt) %
        Math.max(1, width - 3));
    const overlapY =
      2 +
      (hashRoomCoordinates(anchorX, anchorY, roomZ, 0x4df, this.worldSalt) %
        Math.max(1, height - 3));
    const innerX = this.hashedOffset(
      grid.cols,
      width,
      7,
      hashRoomCoordinates(anchorX, anchorY, roomZ, 0x4e7, this.worldSalt),
    );
    const innerY = this.hashedOffset(
      grid.rows,
      height,
      7,
      hashRoomCoordinates(anchorX, anchorY, roomZ, 0x4f1, this.worldSalt),
    );

    if (kind === 0) {
      return {
        left: (anchorX + 1) * grid.cols - overlapX,
        top: anchorY * grid.rows + innerY,
        width,
        height,
      };
    }
    if (kind === 1) {
      return {
        left: anchorX * grid.cols + innerX,
        top: (anchorY + 1) * grid.rows - overlapY,
        width,
        height,
      };
    }
    return {
      left: (anchorX + 1) * grid.cols - overlapX,
      top: (anchorY + 1) * grid.rows - overlapY,
      width,
      height,
    };
  }

  private placeCrossRoomRivers(
    layout: string[][],
    grid: GridConfig,
    roomId: string,
    protectedCells?: ProtectedCells,
  ): void {
    const [roomX = 0, roomY = 0, roomZ = 0] = roomId.split(',').map(Number);
    if (this.isStartingArea(roomX, roomY, roomZ)) {
      return;
    }
    if (this.modern) {
      this.placeMeanderingRivers(layout, grid, roomX, roomY, roomZ, protectedCells);
      return;
    }
    const length = 15;
    for (let offset = 0; offset < length; offset += 1) {
      this.drawRiverIfPresent(
        layout,
        grid,
        roomX,
        roomY,
        roomZ,
        roomX - offset,
        roomY,
        offset,
        'east',
        protectedCells,
      );
      this.drawRiverIfPresent(
        layout,
        grid,
        roomX,
        roomY,
        roomZ,
        roomX,
        roomY - offset,
        offset,
        'south',
        protectedCells,
      );
    }
  }

  /** A river owns its entire bounded room path. Both sides of each seam
   * derive the same crossing from the same source and segment number. */
  private placeMeanderingRivers(
    layout: string[][],
    grid: GridConfig,
    roomX: number,
    roomY: number,
    z: number,
    protectedCells?: ProtectedCells,
  ): void {
    if (grid.cols < 24 || grid.rows < 22) return;
    const paths: RiverPath[] = [];
    for (
      let sy = Math.floor((roomY - RIVER_REACH) / RIVER_SPACING);
      sy <= Math.floor((roomY + RIVER_REACH) / RIVER_SPACING);
      sy += 1
    ) {
      for (
        let sx = Math.floor((roomX - RIVER_REACH) / RIVER_SPACING);
        sx <= Math.floor((roomX + RIVER_REACH) / RIVER_SPACING);
        sx += 1
      ) {
        const salt = hashRoomCoordinates(sx, sy, z, 0x713, this.worldSalt);
        if (salt % 100 >= 36) continue;
        const x = sx * RIVER_SPACING + (salt % RIVER_SPACING);
        const y = sy * RIVER_SPACING + (Math.floor(salt / RIVER_SPACING) % RIVER_SPACING);
        const dx = (salt & 4) === 0 ? 1 : -1;
        const dy = (salt & 8) === 0 ? 1 : -1;
        const alongX = (roomX - x) * dx;
        const alongY = (roomY - y) * dy;
        const major = salt % 9 === 0;
        if (alongX < 0 || alongY < 0 || alongX + alongY >= (major ? RIVER_REACH : 12)) continue;
        paths.push(...this.resolveMeanderingSource(x, y, z, salt, dx, dy));
      }
    }
    const transitions = new TransitionContractResolver(this.identity, this.biomeMap, grid);
    const bridges: Array<{ left: number; top: number; width: number; height: number }> = [];
    for (const { points, width, salt } of paths) {
      const index = points.findIndex((point) => point.x === roomX && point.y === roomY);
      if (index < 0 || points.length < 2) continue;
      const hubHash = hashRoomCoordinates(roomX, roomY, z, 0x717, salt);
      const centerX = Math.floor((grid.cols - width) / 2) + (hubHash % 5) - 2;
      const centerY = Math.floor((grid.rows - width) / 2) + (Math.floor(hubHash / 5) % 5) - 2;
      const left = roomX * grid.cols;
      const top = roomY * grid.rows;
      // Reserve the existing five-tile entrance lane, rather than allowing
      // the safety stage to cut an entire river crossing out of the seam.
      const lane = (x: number, y: number, span: number, axis: number) => {
        const contract = transitions.resolve(`${x},${y},${z}`, axis === 0x751 ? 'east' : 'south');
        const start = contract.openingCenter - Math.floor(contract.openingWidth / 2);
        const end = start + contract.openingWidth;
        const candidates: number[] = [];
        for (let offset = 5; offset + width <= span - 5; offset += 1) {
          if (!contract.passable || offset + width <= start || offset >= end)
            candidates.push(offset);
        }
        const hash = hashRoomCoordinates(x, y, z, axis, salt);
        return candidates.length
          ? candidates[hash % candidates.length]!
          : 5 + (hash % Math.max(1, span - width - 9));
      };
      const draw = (x: number, y: number, w: number, h: number) =>
        this.drawGlobalRect(
          layout,
          grid,
          roomX,
          roomY,
          { left: left + x, top: top + y, width: w, height: h },
          '~',
          protectedCells,
        );
      // Rasterize an interpolated centerline with four-connected steps.
      // A fixed straight lead at each boundary preserves every run-up lane;
      // the bends and width variation only happen in the room interior.
      const reachHub = (edgeX: number, edgeY: number, horizontal: boolean) => {
        const inward = horizontal ? (edgeX === 0 ? 1 : -1) : edgeY === 0 ? 1 : -1;
        const lead = horizontal
          ? { x: edgeX === 0 ? 7 : grid.cols - width - 7, y: edgeY }
          : { x: edgeX, y: edgeY === 0 ? 7 : grid.rows - width - 7 };
        const line = (from: RiverPoint, to: RiverPoint, bend: boolean) => {
          const steps = Math.max(Math.abs(to.x - from.x), Math.abs(to.y - from.y), 1);
          let px = from.x,
            py = from.y;
          for (let i = 0; i <= steps; i += 1) {
            const t = i / steps;
            const offset = bend ? Math.sin(Math.PI * t) * ((hubHash % 2 ? 1 : -1) * 2) : 0;
            const x = Math.round(from.x + (to.x - from.x) * t + (horizontal ? 0 : offset));
            const y = Math.round(from.y + (to.y - from.y) * t + (horizontal ? offset : 0));
            const cx = bend ? Math.max(5, Math.min(grid.cols - width - 5, x)) : x;
            const cy = bend ? Math.max(5, Math.min(grid.rows - width - 5, y)) : y;
            while (px !== cx) {
              px += Math.sign(cx - px);
              draw(px, py, width, width);
            }
            while (py !== cy) {
              py += Math.sign(cy - py);
              draw(px, py, width, width);
            }
            draw(px, py, width, width);
          }
        };
        const start = {
          x: horizontal && inward < 0 ? grid.cols - width : edgeX,
          y: !horizontal && inward < 0 ? grid.rows - width : edgeY,
        };
        line(start, lead, false);
        line(lead, { x: centerX, y: centerY }, true);
      };
      if (index === 0 || index === points.length - 1) {
        // A major river occasionally feeds a proper irregular terminal lake.
        const lake = index === points.length - 1 && width >= 5 && salt % 3 === 0;
        const rx = lake ? 8 : index === 0 ? 3 : width >= 5 ? 5 : 4;
        const ry = lake ? 6 : index === 0 ? 2 : 3;
        const cx = centerX + Math.floor(width / 2),
          cy = centerY + Math.floor(width / 2);
        for (let y = Math.max(5, cy - ry); y <= Math.min(grid.rows - 6, cy + ry); y += 1) {
          for (let x = Math.max(5, cx - rx); x <= Math.min(grid.cols - 6, cx + rx); x += 1) {
            const nx = (x - cx) / rx,
              ny = (y - cy) / ry;
            const ripple = 0.13 * Math.sin(Math.atan2(ny, nx) * 3 + (hubHash % 7));
            if (nx * nx + ny * ny <= 1 + ripple) draw(x, y, 1, 1);
          }
        }
      }
      for (const neighbor of [points[index - 1], points[index + 1]]) {
        if (!neighbor) continue;
        if (neighbor.x !== roomX) {
          const y = lane(Math.min(neighbor.x, roomX), roomY, grid.rows, 0x751);
          const edge = neighbor.x < roomX ? 0 : grid.cols - 1;
          reachHub(edge, y, true);
          if (neighbor === points[index + 1] && index > 0) {
            bridges.push({
              left: left + (edge === 0 ? 5 : grid.cols - 8),
              top: top + y - 2,
              width: 3,
              height: width + 4,
            });
          }
        } else {
          const x = lane(roomX, Math.min(neighbor.y, roomY), grid.cols, 0x76d);
          const edge = neighbor.y < roomY ? 0 : grid.rows - 1;
          reachHub(x, edge, false);
          if (neighbor === points[index + 1] && index > 0) {
            bridges.push({
              left: left + x - 2,
              top: top + (edge === 0 ? 5 : grid.rows - 8),
              width: width + 4,
              height: 3,
            });
          }
        }
      }
    }
    for (const bridge of bridges) {
      this.drawGlobalRect(layout, grid, roomX, roomY, bridge, 'O', protectedCells);
    }
  }

  private resolveMeanderingSource(
    x: number,
    y: number,
    z: number,
    salt: number,
    dx: number,
    dy: number,
  ): RiverPath[] {
    const key = `${x},${y},${z}`;
    const cached = this.riverPaths.get(key);
    if (cached) return cached;
    const paths: RiverPath[] = [];
    const eligible = (point: RiverPoint, previous?: RiverPoint) => {
      const id = `${point.x},${point.y},${z}`;
      const biome = this.biomeMap.getBiomeForRoomId(id);
      if (
        this.isStartingArea(point.x, point.y, z) ||
        biome.id === 'elderwood-maze' ||
        biome.id === 'mosaic-coast' ||
        biomeCountsAs(biome.id, 'ocean') ||
        this.formationAt?.(id)
      )
        return false;
      if (!previous) return true;
      const compatibility = areBiomesCompatible(
        this.biomeMap.getBiomeForRoomId(`${previous.x},${previous.y},${z}`),
        biome,
      );
      return compatibility.compatible && !compatibility.requiresTransition;
    };
    if (eligible({ x, y })) {
      const points: RiverPoint[] = [{ x, y }];
      const major = salt % 9 === 0;
      const length = major ? 12 + (salt % 7) : 5 + (salt % 8);
      const eastward = salt % 2 === 0;
      for (let i = 1; i < length; i += 1) {
        const last = points[points.length - 1]!;
        const options = [
          { x: last.x + dx, y: last.y },
          { x: last.x, y: last.y + dy },
        ];
        const score = (point: RiverPoint) => {
          const sample = this.geography.sample(point.x, point.y, z);
          const noise = hashRoomCoordinates(point.x, point.y, z, 0x739 + i, salt) % 30;
          const preferred = (point.x !== last.x) === eastward ? 12 : 0;
          return sample.relief - sample.moisture * 0.35 + noise - preferred;
        };
        options.sort((a, b) => score(a) - score(b));
        const next = options.find((point) => eligible(point, last));
        if (!next) break;
        points.push(next);
      }
      paths.push({ points, width: major ? 5 + (salt % 2) : 3 + (salt % 3), salt });
      if (salt % 5 === 0 && points.length >= 5) {
        const start = points[2]!;
        const next = points[3]!;
        const branchDx = next.x === start.x ? dx : 0;
        const branchDy = branchDx === 0 ? dy : 0;
        const branch = [start];
        for (let i = 1; i <= 3; i += 1) {
          const point = { x: start.x + branchDx * i, y: start.y + branchDy * i };
          if (
            !eligible(point, branch[branch.length - 1]) ||
            points.some((p) => p.x === point.x && p.y === point.y)
          )
            break;
          branch.push(point);
        }
        if (branch.length > 1) paths.push({ points: branch, width: 3, salt });
      }
    }
    if (this.riverPaths.size >= 256) {
      const oldest = this.riverPaths.keys().next().value;
      if (oldest !== undefined) this.riverPaths.delete(oldest);
    }
    this.riverPaths.set(key, paths);
    return paths;
  }

  private drawRiverIfPresent(
    layout: string[][],
    grid: GridConfig,
    roomX: number,
    roomY: number,
    roomZ: number,
    anchorX: number,
    anchorY: number,
    segmentIndex: number,
    orientation: 'east' | 'south',
    protectedCells?: ProtectedCells,
  ): void {
    const river = this.resolveRiver(anchorX, anchorY, roomZ, grid);
    if (!river || river.orientation !== orientation) {
      return;
    }
    if (biomeCountsAs(this.biomeMap.getBiomeForRoomId(`${roomX},${roomY},${roomZ}`).id, 'ocean')) {
      return;
    }

    const roomLeft = roomX * grid.cols;
    const roomTop = roomY * grid.rows;
    // A river ends before a regional rock mask and resumes on the far side.
    // Both adjacent rooms agree: no water runs across that seam. Preserve
    // the legacy river away from formations rather than deleting its full length.
    const dx = orientation === 'east' ? 1 : 0;
    const dy = orientation === 'south' ? 1 : 0;
    const startsHere =
      segmentIndex === 0 || this.formationAt?.(`${roomX - dx},${roomY - dy},${roomZ}`);
    const endsHere =
      segmentIndex === river.length - 1 ||
      this.formationAt?.(`${roomX + dx},${roomY + dy},${roomZ}`);
    if (startsHere && endsHere) return;
    if (river.orientation === 'east') {
      const segmentLeft = startsHere ? roomLeft + Math.floor(grid.cols / 2) : roomLeft;
      const segmentRight = endsHere ? roomLeft + Math.ceil(grid.cols / 2) : roomLeft + grid.cols;
      const riverTop = roomTop + river.offset;
      this.drawGlobalRect(
        layout,
        grid,
        roomX,
        roomY,
        {
          left: segmentLeft,
          top: riverTop,
          width: segmentRight - segmentLeft,
          height: river.width,
        },
        '~',
        protectedCells,
      );
      if (
        (!this.formationAt || (!startsHere && !endsHere)) &&
        this.shouldPlaceBridge(river, anchorX, anchorY, roomZ, segmentIndex)
      ) {
        this.drawGlobalRect(
          layout,
          grid,
          roomX,
          roomY,
          {
            left: roomLeft + Math.floor(grid.cols / 2) - 1,
            top: riverTop - 2,
            width: 3,
            height: river.width + 4,
          },
          'O',
          protectedCells,
        );
      }
    } else {
      const segmentTop = startsHere ? roomTop + Math.floor(grid.rows / 2) : roomTop;
      const segmentBottom = endsHere ? roomTop + Math.ceil(grid.rows / 2) : roomTop + grid.rows;
      const riverLeft = roomLeft + river.offset;
      this.drawGlobalRect(
        layout,
        grid,
        roomX,
        roomY,
        {
          left: riverLeft,
          top: segmentTop,
          width: river.width,
          height: segmentBottom - segmentTop,
        },
        '~',
        protectedCells,
      );
      if (
        (!this.formationAt || (!startsHere && !endsHere)) &&
        this.shouldPlaceBridge(river, anchorX, anchorY, roomZ, segmentIndex)
      ) {
        this.drawGlobalRect(
          layout,
          grid,
          roomX,
          roomY,
          {
            left: riverLeft - 2,
            top: roomTop + Math.floor(grid.rows / 2) - 1,
            width: river.width + 4,
            height: 3,
          },
          'O',
          protectedCells,
        );
      }
    }
  }

  private resolveRiver(
    anchorX: number,
    anchorY: number,
    roomZ: number,
    grid: GridConfig,
  ): {
    orientation: 'east' | 'south';
    offset: number;
    width: number;
    length: number;
    bridgeIndex: number;
  } | null {
    if (
      biomeCountsAs(this.biomeMap.getBiomeForRoomId(`${anchorX},${anchorY},${roomZ}`).id, 'ocean')
    ) {
      return null;
    }
    if (this.riverTouchesStartingArea(anchorX, anchorY, roomZ)) {
      return null;
    }
    const hash = hashRoomCoordinates(anchorX, anchorY, roomZ, 0x713, this.worldSalt);
    if (hash % 100 >= 4) {
      return null;
    }

    const orientation = hash % 2 === 0 ? 'east' : 'south';
    const length = 15;
    const width = 4 + (hashRoomCoordinates(anchorX, anchorY, roomZ, 0x727, this.worldSalt) % 3);
    const span = orientation === 'east' ? grid.rows : grid.cols;
    const margin = 4;
    const maxOffset = Math.max(margin, span - width - margin);
    const offsetRange = Math.max(1, maxOffset - margin + 1);
    const offset =
      margin + (hashRoomCoordinates(anchorX, anchorY, roomZ, 0x739, this.worldSalt) % offsetRange);
    const bridgeIndex =
      5 + (hashRoomCoordinates(anchorX, anchorY, roomZ, 0x751, this.worldSalt) % 7);
    return { orientation, offset, width, length, bridgeIndex };
  }

  private shouldPlaceBridge(
    river: { bridgeIndex: number; length: number },
    anchorX: number,
    anchorY: number,
    roomZ: number,
    segmentIndex: number,
  ): boolean {
    if (segmentIndex === river.bridgeIndex) {
      return true;
    }
    if (segmentIndex <= 0 || segmentIndex >= river.length - 1) {
      return false;
    }
    return (
      hashRoomCoordinates(
        anchorX + segmentIndex,
        anchorY - segmentIndex,
        roomZ,
        0x76d,
        this.worldSalt,
      ) %
        100 <
      40
    );
  }

  private drawGlobalRect(
    layout: string[][],
    grid: GridConfig,
    roomX: number,
    roomY: number,
    rect: { left: number; top: number; width: number; height: number },
    tile: '#' | '~' | 'O',
    protectedCells?: ProtectedCells,
  ): void {
    const roomLeft = roomX * grid.cols;
    const roomTop = roomY * grid.rows;
    const localLeft = Math.max(0, rect.left - roomLeft);
    const localTop = Math.max(0, rect.top - roomTop);
    const localRight = Math.min(grid.cols, rect.left + rect.width - roomLeft);
    const localBottom = Math.min(grid.rows, rect.top + rect.height - roomTop);

    for (let y = localTop; y < localBottom; y += 1) {
      for (let x = localLeft; x < localRight; x += 1) {
        if (!layout[y]?.[x]) {
          continue;
        }
        if (protectedCells?.has(vectorKey({ x, y }))) {
          continue;
        }
        layout[y][x] = tile;
      }
    }
  }

  private hashedOffset(span: number, size: number, desiredMargin: number, hash: number): number {
    const maxStart = Math.max(0, span - size);
    const margin = Math.min(desiredMargin, Math.floor(maxStart / 2));
    const range = Math.max(1, maxStart - margin * 2 + 1);
    return margin + (hash % range);
  }

  private riverTouchesStartingArea(anchorX: number, anchorY: number, roomZ: number): boolean {
    const length = 15;
    for (let index = 0; index < length; index += 1) {
      if (
        this.isStartingArea(anchorX + index, anchorY, roomZ) ||
        this.isStartingArea(anchorX, anchorY + index, roomZ)
      ) {
        return true;
      }
    }
    return false;
  }

  private isStartingArea(roomX: number, roomY: number, roomZ: number): boolean {
    return roomZ === 0 && Math.abs(roomX) <= 1 && Math.abs(roomY) <= 1;
  }

  private isSpecialHouseRoom(roomX: number, roomY: number, roomZ: number): boolean {
    return roomX === 0 && roomY === -1 && roomZ === 0;
  }
}
