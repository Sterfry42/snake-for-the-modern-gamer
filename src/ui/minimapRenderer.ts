import Phaser from 'phaser';
import type { GridConfig } from '../config/gameConfig.js';
import type { Vector2Like } from '../core/math.js';
import { parseRoomId, parseCoordinateRoomId } from '../world/roomAddress.js';
import { positiveMod } from '../world/generation/worldHash.js';
import type { RoomSnapshot } from '../world/types.js';

export interface MinimapRendererOptions {
  x: number;
  y: number;
  width: number;
  height: number;
  grid: GridConfig;
  getRoom: (roomId: string) => RoomSnapshot | undefined;
}

export interface MinimapSnapshot {
  localPlayerId?: string;
  claims?: readonly { roomId: string; ownerId: string }[];
  /** Signpost pin room ids; dotted in the 3×3 view. */
  pins?: readonly string[];
  farmRoomIds?: readonly string[];
  currentRoomId: string;
  snakeSegments: readonly Vector2Like[];
  otherPlayers?: readonly { roomId: string; body: readonly Vector2Like[] }[];
}

type MinimapTileKind = 'empty' | 'wall' | 'masonry' | 'barrier' | 'water';

const ROOM_OFFSETS: ReadonlyArray<{ dx: number; dy: number }> = [
  { dx: -1, dy: -1 },
  { dx: 0, dy: -1 },
  { dx: 1, dy: -1 },
  { dx: -1, dy: 0 },
  { dx: 0, dy: 0 },
  { dx: 1, dy: 0 },
  { dx: -1, dy: 1 },
  { dx: 0, dy: 1 },
  { dx: 1, dy: 1 },
];

const COLORS = {
  panel: 0x05090f,
  room: 0x0b1622,
  empty: 0x102033,
  wall: 0xe6f3ff,
  masonry: 0xd4a06a,
  barrier: 0xcfa77a,
  water: 0x2c9bd8,
  snakeBody: 0xb6ff6a,
  snakeHead: 0xffffff,
  neighborBorder: 0x36536b,
  currentBorder: 0xfff3a8,
};

export class MinimapRenderer {
  private readonly graphics: Phaser.GameObjects.Graphics;
  private readonly snakeGraphics: Phaser.GameObjects.Graphics;
  private terrainSignature: string | null = null;
  private readonly roomWidth: number;
  private readonly roomHeight: number;
  private visible = false;
  // Replica rooms are plain objects that are replaced (never mutated in
  // place) when a room changes, so object identity is an exact, allocation
  // free terrain-change signal. This replaces the per-draw JSON.stringify of
  // up to nine full room layouts just to test whether they changed.
  private readonly roomIdentity = new WeakMap<object, number>();
  private roomIdentityCounter = 0;

  private roomIdentityOf(room: RoomSnapshot | undefined): string {
    if (!room) return '-';
    let id = this.roomIdentity.get(room);
    if (id === undefined) {
      id = ++this.roomIdentityCounter;
      this.roomIdentity.set(room, id);
    }
    return String(id);
  }

  constructor(
    private readonly options: MinimapRendererOptions,
    scene: Phaser.Scene,
  ) {
    this.graphics = scene.add.graphics().setDepth(29).setScrollFactor(0).setVisible(false);
    this.snakeGraphics = scene.add.graphics().setDepth(29).setScrollFactor(0).setVisible(false);
    this.roomWidth = options.width / 3;
    this.roomHeight = options.height / 3;
  }

  setVisible(visible: boolean): void {
    this.visible = visible;
    this.graphics.setVisible(visible);
    this.snakeGraphics.setVisible(visible);
    if (!visible) {
      this.graphics.clear();
      this.snakeGraphics.clear();
      this.terrainSignature = null;
    }
  }

  render(snapshot: MinimapSnapshot): void {
    if (!this.visible) {
      return;
    }

    const current = parseRoomId(snapshot.currentRoomId);
    const rooms = ROOM_OFFSETS.map((offset) =>
      this.options.getRoom(makeRoomId(current.x + offset.dx, current.y + offset.dy, current.z)),
    );
    const signature = `${snapshot.currentRoomId}|${rooms
      .map((room) => this.roomIdentityOf(room))
      .join(',')}`;
    if (signature !== this.terrainSignature) {
      this.renderTerrain(rooms);
      this.terrainSignature = signature;
    }
    this.snakeGraphics.clear();
    for (const offset of ROOM_OFFSETS) {
      const id = makeRoomId(current.x + offset.dx, current.y + offset.dy, current.z);
      const claim = snapshot.claims?.find((claim) => claim.roomId === id);
      const x = this.options.x + (offset.dx + 1) * this.roomWidth;
      const y = this.options.y + (offset.dy + 1) * this.roomHeight;
      if (claim)
        this.snakeGraphics
          .lineStyle(2, claim.ownerId === snapshot.localPlayerId ? 0x69e597 : 0xe79675, 1)
          .strokeRect(x + 2, y + 2, this.roomWidth - 4, this.roomHeight - 4);
      if (snapshot.farmRoomIds?.includes(id))
        this.snakeGraphics.fillStyle(0xe6cf61, 1).fillRect(x + 5, y + 5, 5, 5);
      if (snapshot.pins?.includes(id))
        this.snakeGraphics.fillStyle(0xffc279, 1).fillRect(x + this.roomWidth - 8, y + 5, 4, 4);
    }
    for (const player of snapshot.otherPlayers ?? []) {
      const room = parseCoordinateRoomId(player.roomId);
      const head = player.body[0];
      if (
        !head ||
        !room ||
        room.z !== current.z ||
        Math.abs(room.x - current.x) > 1 ||
        Math.abs(room.y - current.y) > 1
      )
        continue;
      const position = worldToRoomPosition(head, this.options.grid, room.z);
      this.snakeGraphics
        .fillStyle(0x64d9ff, 1)
        .fillRect(
          this.options.x +
            (room.x - current.x + 1) * this.roomWidth +
            (position.localX * this.roomWidth) / this.options.grid.cols,
          this.options.y +
            (room.y - current.y + 1) * this.roomHeight +
            (position.localY * this.roomHeight) / this.options.grid.rows,
          4,
          4,
        );
    }
    this.renderSnake(snapshot, current.z);
  }

  private renderTerrain(rooms: readonly (RoomSnapshot | undefined)[]): void {
    const { x, y, width, height } = this.options;
    this.graphics.clear();
    this.graphics
      .fillStyle(COLORS.panel, 0.72)
      .fillRoundedRect(x - 6, y - 6, width + 12, height + 12, 6);
    this.graphics
      .lineStyle(1, 0x9ad1ff, 0.34)
      .strokeRoundedRect(x - 6.5, y - 6.5, width + 13, height + 13, 6);

    for (let index = 0; index < ROOM_OFFSETS.length; index += 1) {
      const offset = ROOM_OFFSETS[index]!;
      const col = index % 3;
      const row = Math.floor(index / 3);
      const roomX = x + col * this.roomWidth;
      const roomY = y + row * this.roomHeight;
      const room = rooms[index];
      this.renderRoom(room, roomX, roomY, offset.dx === 0 && offset.dy === 0);
    }
  }

  destroy(): void {
    this.graphics.destroy();
    this.snakeGraphics.destroy();
  }

  private renderRoom(room: RoomSnapshot | undefined, x: number, y: number, current: boolean): void {
    const tileW = this.roomWidth / this.options.grid.cols;
    const tileH = this.roomHeight / this.options.grid.rows;
    this.graphics
      .fillStyle(COLORS.room, current ? 0.88 : 0.64)
      .fillRect(x, y, this.roomWidth, this.roomHeight);

    for (let tileY = 0; room && tileY < this.options.grid.rows; tileY += 1) {
      const row = room.layout[tileY] ?? '';
      for (let tileX = 0; tileX < this.options.grid.cols; tileX += 1) {
        const kind = getMinimapTileKind(row[tileX] ?? '.');
        if (kind === 'empty') {
          continue;
        }
        const color =
          kind === 'wall' ? COLORS.wall : kind === 'water' ? COLORS.water : COLORS.barrier;
        const alpha = kind === 'water' ? 0.84 : current ? 0.9 : 0.68;
        this.graphics
          .fillStyle(color, alpha)
          .fillRect(x + tileX * tileW, y + tileY * tileH, Math.ceil(tileW), Math.ceil(tileH));
      }
    }

    this.graphics
      .lineStyle(
        current ? 2 : 1,
        current ? COLORS.currentBorder : COLORS.neighborBorder,
        current ? 0.95 : 0.72,
      )
      .strokeRect(x + 0.5, y + 0.5, this.roomWidth - 1, this.roomHeight - 1);
  }

  private visibleRoomsCache: { key: string; rooms: Set<string> } | null = null;

  /** The visible 3x3 room set depends only on the current room id. */
  private visibleRoomSet(currentRoomId: string): Set<string> {
    if (this.visibleRoomsCache?.key === currentRoomId) return this.visibleRoomsCache.rooms;
    const current = parseRoomId(currentRoomId);
    const rooms = new Set(
      ROOM_OFFSETS.map((offset) =>
        makeRoomId(current.x + offset.dx, current.y + offset.dy, current.z),
      ),
    );
    this.visibleRoomsCache = { key: currentRoomId, rooms };
    return rooms;
  }

  private renderSnake(snapshot: MinimapSnapshot, levelZ: number): void {
    const current = parseRoomId(snapshot.currentRoomId);
    const visibleRooms = this.visibleRoomSet(snapshot.currentRoomId);
    const tileW = this.roomWidth / this.options.grid.cols;
    const tileH = this.roomHeight / this.options.grid.rows;
    const segmentW = Math.max(2, Math.ceil(tileW));
    const segmentH = Math.max(2, Math.ceil(tileH));

    snapshot.snakeSegments.forEach((segment, index) => {
      const position = worldToRoomPosition(segment, this.options.grid, levelZ);
      if (!visibleRooms.has(position.roomId)) {
        return;
      }
      const room = parseRoomId(position.roomId);
      const col = room.x - current.x + 1;
      const row = room.y - current.y + 1;
      const x = this.options.x + col * this.roomWidth + position.localX * tileW;
      const y = this.options.y + row * this.roomHeight + position.localY * tileH;
      const isHead = index === 0;
      this.snakeGraphics
        .fillStyle(isHead ? COLORS.snakeHead : COLORS.snakeBody, isHead ? 1 : 0.92)
        .fillRect(x, y, isHead ? segmentW + 1 : segmentW, isHead ? segmentH + 1 : segmentH);
    });
  }
}

function getMinimapTileKind(tile: string): MinimapTileKind {
  switch (tile) {
    case '#':
      return 'wall';
    case '%':
      return 'masonry';
    case '~':
    case 'O':
      return 'water';
    case 'A':
    case 'B':
    case 'C':
    case 'D':
    case 'E':
    case 'F':
    case 'K':
    case 'L':
    case 'M':
    case 'N':
    case 'P':
    case 'R':
    case 'S':
    case 'T':
    case 'U':
    case 'Y':
    case 'W':
    case 'd':
    case 'h':
    case 'j':
    case 'o':
    case 't':
    case 'u':
    case 'x':
      return 'barrier';
    default:
      return 'empty';
  }
}

function makeRoomId(x: number, y: number, z: number): string {
  return `${x},${y},${z}`;
}

function worldToRoomPosition(
  position: Vector2Like,
  grid: GridConfig,
  levelZ: number,
): { roomId: string; localX: number; localY: number } {
  const roomX = Math.floor(position.x / grid.cols);
  const roomY = Math.floor(position.y / grid.rows);
  return {
    roomId: makeRoomId(roomX, roomY, levelZ),
    localX: positiveMod(position.x, grid.cols),
    localY: positiveMod(position.y, grid.rows),
  };
}
