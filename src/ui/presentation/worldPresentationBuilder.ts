import { roomDecorationAt, roomDecorationSignature } from './roomDecoration.js';
import { isSolidTile } from '../../world/tiles.js';
import type { ComputerLocation } from '../../computers/computerWorld.js';
import type { AppleSnapshot } from '../../apples/types.js';
import { applePresentationId, appleRenderSlots } from './appleRenderSlots.js';
import { paletteConfig } from '../../config/palette.js';
import type { AnimalInstance } from '../../animals/types.js';
import type { GridConfig } from '../../config/gameConfig.js';
import type { Vector2Like } from '../../core/math.js';
import type { BombInstance, FootballInstance } from '../../game/snakeGame.js';
import type { PlacedStructure } from '../../building/constructionState.js';
import type { ClientRoomSnapshot } from '../../session/GameSnapshot.js';
import type { Boss } from '../../systems/boss.js';
import type { BulletInstance, EnemyInstance } from '../../systems/enemies.js';
import type { ResolvedAtmosphereView } from '../../world/atmosphereTypes.js';
import type { RoomSnapshot, WorldHumanoidSpawn } from '../../world/types.js';
import {
  localRenderPoint,
  normalizeRenderPoint,
  type RenderRoomPlacement,
} from './renderCoordinates.js';
import { resolveRenderTile } from './tileVisualResolver.js';
import type { RenderRoom, RenderSprite, WorldRenderScene } from './worldRenderScene.js';
import type { NpcVisualDescriptor, WorldVisualAssetResolver } from './worldVisualAssets.js';
import {
  furnitureVariantForTile,
  type FurnitureSpriteVariant,
} from '../spriteRecipes/furnitureRecipe.js';
import { advancedProjectileAppearance } from './projectileAppearance.js';

const FREAKER_RAINBOW = [0xff4fd8, 0xff7b54, 0xffd166, 0x6eff95, 0x5fd7ff, 0xb46cff] as const;

export interface PresentationRoomInput {
  room: ClientRoomSnapshot;
  offset?: Vector2Like;
  apple?: AppleSnapshot | null;
  hiddenAppleTile?: Vector2Like;
  enemies?: readonly EnemyInstance[];
  followers?: readonly EnemyInstance[];
  bosses?: readonly Boss[];
  animals?: readonly AnimalInstance[];
  bullets?: readonly BulletInstance[];
  footballs?: readonly FootballInstance[];
  bombs?: readonly BombInstance[];
  alchemyStation?: { roomId: string; x: number; y: number } | null;
  computer?: ComputerLocation;
  runtimeNpcs?: readonly RuntimeNpcPresentation[];
}

export interface RuntimeNpcPresentation {
  id: string;
  x: number;
  y: number;
  visual?: NpcVisualDescriptor;
  badges?: readonly string[];
  width?: number;
  height?: number;
}

export interface BuildWorldPresentationOptions {
  rooms: readonly PresentationRoomInput[];
  currentRoomId: string;
  grid: GridConfig;
  snakeBody: readonly Vector2Like[];
  direction: Vector2Like;
  assets: WorldVisualAssetResolver;
  atmosphere?: ResolvedAtmosphereView;
  roomCache?: PresentationRoomCache;
}

interface FurnitureDescriptor {
  x: number;
  y: number;
  variant: FurnitureSpriteVariant;
}

interface CachedPresentationRoom {
  signature: string;
  room: RenderRoom;
  furniture: readonly FurnitureDescriptor[];
}

export class PresentationRoomCache {
  private readonly entries = new Map<string, CachedPresentationRoom>();

  get(
    room: RoomSnapshot,
    placement: RenderRoomPlacement,
    structures: readonly PlacedStructure[],
  ): RenderRoom {
    const signature = JSON.stringify([
      room.layout,
      room.biomeId,
      room.backgroundColor,
      room.wallColor,
      roomDecorationSignature(room),
      placement,
      structures,
    ]);
    const existing = this.entries.get(room.id);
    if (existing?.signature === signature) return existing.room;
    const rendered = buildRenderRoom(room, placement, structures);
    this.entries.delete(room.id);
    this.entries.set(room.id, {
      signature,
      room: rendered,
      furniture: describeFurniture(room, structures),
    });
    while (this.entries.size > 9) {
      const oldest = this.entries.keys().next().value;
      if (oldest === undefined) break;
      this.entries.delete(oldest);
    }
    return rendered;
  }

  /** Only call after get() for the same room/placement in the current scene build. */
  furnitureFor(roomId: string): readonly FurnitureDescriptor[] | undefined {
    return this.entries.get(roomId)?.furniture;
  }
}

export function buildWorldPresentationScene(
  options: BuildWorldPresentationOptions,
): WorldRenderScene {
  const placements = new Map<string, RenderRoomPlacement>();
  const rooms = options.rooms.map((entry) => {
    const room = entry.room.room;
    const width = room.layout[0]?.length ?? options.grid.cols;
    const height = room.layout.length || options.grid.rows;
    const placement: RenderRoomPlacement = {
      roomId: entry.room.id,
      offsetX: entry.offset?.x ?? 0,
      offsetY: entry.offset?.y ?? 0,
      width,
      height,
    };
    placements.set(entry.room.id, placement);
    const structures = placedStructuresForRoom(entry.room.structures);
    return options.roomCache
      ? options.roomCache.get(room, placement, structures)
      : buildRenderRoom(room, placement, structures);
  });
  const currentPlacement =
    placements.get(options.currentRoomId) ??
    ({
      roomId: options.currentRoomId,
      offsetX: 0,
      offsetY: 0,
      width: options.grid.cols,
      height: options.grid.rows,
    } satisfies RenderRoomPlacement);
  const sprites: RenderSprite[] = [];
  pushSnakeSprites(
    sprites,
    options.snakeBody,
    currentPlacement,
    options.grid,
    options.direction,
    options.assets,
  );
  for (const entry of options.rooms) {
    const placement = placements.get(entry.room.id);
    if (!placement) continue;
    pushRoomSprites(
      sprites,
      entry,
      placement,
      options.grid,
      options.assets,
      options.roomCache?.furnitureFor(entry.room.room.id),
    );
    for (const cell of entry.room.farm ?? []) {
      if (!cell.crop) continue;
      const position = localRenderPoint(cell, placement);
      sprites.push({
        id: `crop:${cell.crop.instanceId}`,
        kind: 'vegetation',
        x: position.x + 0.5,
        y: position.y + 0.5,
        width: cell.crop.stage === 'seeded' ? 0.2 : 0.55,
        height: cell.crop.stage === 'ready' ? 0.65 : 0.4,
        anchorY: 1,
        color:
          cell.crop.stage === 'withered'
            ? 0x777777
            : cell.crop.stage === 'ready'
              ? 0xffd75c
              : 0x6fce67,
        visual: { defaultTextureKey: '' },
        roomId: entry.room.id,
      });
    }
  }
  return { rooms, sprites, effects: [], atmosphere: options.atmosphere };
}

function buildRenderRoom(
  room: RoomSnapshot,
  placement: RenderRoomPlacement,
  structures: readonly PlacedStructure[],
): RenderRoom {
  const solidStructureCells = new Map<string, string>();
  const pavedCells = new Map<string, number>();
  for (const structure of structures) {
    for (const cell of structure.cells) {
      if (cell.solid) {
        solidStructureCells.set(`${cell.localX},${cell.localY}`, cell.tile);
      } else if (
        cell.kind === 'floor' &&
        (structure.blueprintId === 'paved-path' || structure.blueprintId === 'reclaimed-house')
      ) {
        pavedCells.set(
          `${cell.localX},${cell.localY}`,
          structure.blueprintId === 'paved-path' ? 0x77766c : 0x8a735b,
        );
      }
    }
  }
  const tiles = room.layout.flatMap((row, y) =>
    [...row].map((tile, x) => {
      const effectiveTile = solidStructureCells.get(`${x},${y}`) ?? tile;
      const rendered = resolveRenderTile(
        room,
        effectiveTile,
        x + placement.offsetX,
        y + placement.offsetY,
        x,
        y,
      );
      const paved = pavedCells.get(`${x},${y}`);
      return paved === undefined ? rendered : { ...rendered, floor: { color: paved } };
    }),
  );
  return {
    id: placement.roomId,
    offsetX: placement.offsetX,
    offsetY: placement.offsetY,
    width: placement.width,
    height: placement.height,
    backgroundColor: room.backgroundColor,
    wallColor: room.wallColor,
    tiles,
  };
}

function pushSnakeSprites(
  sprites: RenderSprite[],
  snakeBody: readonly Vector2Like[],
  placement: RenderRoomPlacement,
  grid: GridConfig,
  direction: Vector2Like,
  assets: WorldVisualAssetResolver,
): void {
  snakeBody.forEach((segment, index) => {
    const position = normalizeRenderPoint(segment, placement, grid);
    sprites.push({
      id: `snake:${index}`,
      kind: 'snake',
      x: position.x + 0.5,
      y: position.y + 0.5,
      width: index === 0 ? 0.82 : 0.68,
      height: index === 0 ? 0.82 : 0.64,
      anchorY: index === 0 ? 0.5 : 0.92,
      color: 0x4ecdc4,
      visual: assets.getSnakeTexture(index, direction),
      roomId: placement.roomId,
      facing: direction,
      segmentIndex: index,
    });
  });
}

function pushRoomSprites(
  sprites: RenderSprite[],
  entry: PresentationRoomInput,
  placement: RenderRoomPlacement,
  grid: GridConfig,
  assets: WorldVisualAssetResolver,
  furniture?: readonly FurnitureDescriptor[],
): void {
  const primary = entry.apple === undefined ? entry.room.apples : entry.apple;
  const slots = appleRenderSlots(entry.room.room, primary ?? undefined, entry.room.appleSnapshots);
  for (const slot of slots) {
    if (
      entry.hiddenAppleTile?.x === slot.position.x &&
      entry.hiddenAppleTile?.y === slot.position.y
    )
      continue;
    const activeApple = slot.snapshot ?? {
      roomId: entry.room.id,
      position: slot.position,
      typeId: 'normal',
      color: paletteConfig.apple.colors.normal,
    };
    if (activeApple.roomId !== entry.room.id) continue;
    const position = localRenderPoint(activeApple.position, placement);
    sprites.push({
      id: slot.snapshot
        ? applePresentationId(activeApple)
        : `apple:${entry.room.id}:tile:${slot.position.x},${slot.position.y}`,
      kind: 'apple',
      x: position.x + 0.5,
      y: position.y + 0.5,
      width: 0.62,
      height: 0.78,
      anchorY: 1,
      color: activeApple.color,
      visual: assets.getAppleTexture(activeApple),
      roomId: entry.room.id,
    });
  }
  for (const enemy of [
    ...(entry.enemies ?? entry.room.enemies ?? []),
    ...(entry.followers ?? entry.room.followers ?? []),
  ]) {
    if (enemy.presentAsActor) continue;
    const body = enemy.body?.length ? enemy.body : [enemy.position];
    body.forEach((segment, index) => {
      const position = localRenderPoint(segment, placement);
      const snakeLike =
        enemy.encounterKind === 'rival-snake' || enemy.encounterKind === 'roaming-snake';
      sprites.push({
        id: `enemy:${enemy.id}:${index}`,
        kind: 'enemy',
        x: position.x + 0.5,
        y: position.y + 0.5,
        width: snakeLike ? 0.66 : 0.72,
        height: snakeLike ? 0.64 : 0.92,
        anchorY: 1,
        color: enemy.encounterKind === 'goblin' ? 0x4f8a32 : 0xa82d3d,
        visual: assets.getEnemyTexture(enemy, index),
        roomId: enemy.roomId,
        facing: enemy.aimDirection,
        segmentIndex: index,
      });
    });
  }
  pushBossSprites(sprites, entry, placement, grid);
  for (const animal of entry.animals ?? entry.room.animals ?? []) {
    const position = localRenderPoint(animal.position, placement);
    sprites.push({
      id: `animal:${animal.id}`,
      kind: 'animal',
      x: position.x + 0.5,
      y: position.y + 0.5,
      width: 0.58,
      height: 0.58,
      anchorY: 1,
      color: 0xd7b98c,
      visual: assets.getAnimalTexture(animal),
      roomId: animal.roomId,
      facing: animal.direction,
    });
  }
  for (const vegetation of entry.room.room.vegetation ?? []) {
    sprites.push({
      id: `vegetation:${entry.room.id}:${vegetation.variant}:${vegetation.x},${vegetation.y}`,
      kind: 'vegetation',
      x: placement.offsetX + vegetation.x + 0.5,
      y: placement.offsetY + vegetation.y + 0.5,
      width: 0.74,
      height: 1.1,
      anchorY: 1,
      color: 0x2f9e44,
      visual: assets.getVegetationTexture(vegetation, entry.room.room.backgroundColor),
      roomId: entry.room.id,
    });
  }
  pushRoomItemSprites(sprites, entry, placement, assets, furniture);
  pushPlacedStructureSprites(sprites, entry, placement);
  pushAuthoredNpcs(sprites, entry.room.room, placement, assets);
  for (const npc of entry.runtimeNpcs ?? []) {
    sprites.push({
      id: `actor-npc:${npc.id}`,
      kind: 'npc',
      x: placement.offsetX + npc.x + 0.5,
      y: placement.offsetY + npc.y + 0.5,
      width: npc.width ?? 0.64,
      height: npc.height ?? 1,
      anchorY: 1,
      color: 0xf6bd60,
      visual: assets.getNpcTexture(npc.visual),
      badges: npc.badges,
      roomId: entry.room.id,
    });
  }
}

function pushPlacedStructureSprites(
  sprites: RenderSprite[],
  entry: PresentationRoomInput,
  placement: RenderRoomPlacement,
): void {
  for (const structure of placedStructuresForRoom(entry.room.structures)) {
    for (const cell of structure.cells) {
      if (
        cell.solid ||
        (cell.kind === 'floor' &&
          (structure.blueprintId === 'paved-path' || structure.blueprintId === 'reclaimed-house'))
      )
        continue;
      const position = localRenderPoint({ x: cell.localX, y: cell.localY }, placement);
      sprites.push({
        id: `structure:${structure.id}:${cell.kind}:${cell.localX},${cell.localY}`,
        kind: 'prop',
        x: position.x + 0.5,
        y: position.y + 0.5,
        width: cell.kind === 'door' ? 0.9 : 0.72,
        height: cell.kind === 'door' ? 0.35 : 0.82,
        anchorY: 1,
        color: cell.kind === 'light' ? 0xffdf7e : cell.kind === 'door' ? 0x9a5b2e : 0x8f5a67,
        visual: { defaultTextureKey: '' },
        roomId: entry.room.id,
      });
    }
  }
}

function placedStructuresForRoom(value: unknown): readonly PlacedStructure[] {
  return Array.isArray(value) ? (value as PlacedStructure[]) : [];
}

function pushBossSprites(
  sprites: RenderSprite[],
  entry: PresentationRoomInput,
  placement: RenderRoomPlacement,
  grid: GridConfig,
): void {
  for (const boss of entry.bosses ?? entry.room.bosses ?? []) {
    boss.body.forEach((segment, index) => {
      const position = normalizeRenderPoint(segment, placement, grid);
      if (
        position.x < placement.offsetX ||
        position.x >= placement.offsetX + placement.width ||
        position.y < placement.offsetY ||
        position.y >= placement.offsetY + placement.height
      ) {
        return;
      }

      const isHead = boss.kind === 'freak-you' ? index < 3 : index === 0;
      const size = bossFirstPersonSize(boss, isHead);
      const color = bossPresentationColor(boss, index, isHead);
      sprites.push({
        id: `boss:${boss.id}:${index}`,
        kind: 'boss',
        x: position.x + 0.5,
        y: position.y + 0.5,
        width: 1,
        height: 1,
        anchorY: 1,
        color,
        // Bosses are still authored as colored multi-cell bodies in the top-down renderer.
        // First-person preserves that identity as giant old-school billboard slabs until
        // dedicated boss sprite recipes exist.
        visual: { defaultTextureKey: '' },
        firstPersonPresentation: {
          width: size.width,
          height: size.height,
          anchorY: 1,
          color,
        },
        roomId: entry.room.id,
        facing: boss.direction,
        segmentIndex: index,
      });
    });
  }
}

function bossFirstPersonSize(boss: Boss, isHead: boolean): { width: number; height: number } {
  if (boss.kind === 'freak-you') {
    return isHead ? { width: 1.55, height: 2.8 } : { width: 1.2, height: 2 };
  }
  if (!isHead) {
    return { width: 1.4, height: 2.2 };
  }
  switch (boss.kind) {
    case 'angel':
      return { width: 2.45, height: 4.2 };
    case 'jason-statham':
      return { width: 2.35, height: 3.8 };
    case 'freak-turkey':
      return { width: 2.4, height: 3.9 };
    case 'freaker-dennis':
      return { width: 2.25, height: 3.7 };
    default:
      return { width: 2.15, height: 3.5 };
  }
}

function bossPresentationColor(boss: Boss, index: number, isHead: boolean): number {
  if (boss.kind === 'angel') return 0xfff2a8;
  if (boss.kind === 'freak-you') return isHead ? 0xff7a8f : 0xff2d55;
  if (boss.kind === 'freaker-dennis' && boss.rainbowPalette) {
    return FREAKER_RAINBOW[index % FREAKER_RAINBOW.length] ?? 0xff00ff;
  }
  if (boss.kind === 'jason-statham') {
    switch (boss.jasonPhase) {
      case 'vulnerable':
        return 0xff2d2d;
      case 'attacking':
        return 0xcc0000;
      case 'calm':
        return 0x881111;
      case 'defeated':
        return 0x333333;
      default:
        return 0xaa1111;
    }
  }
  if (boss.kind === 'freak-turkey') {
    switch (boss.turkeyPhase) {
      case 'vulnerable':
        return 0xffa726;
      case 'attacking':
        return 0xff7b24;
      case 'calm':
        return 0x6b3f1d;
      case 'defeated':
        return 0x3a2e20;
      default:
        return 0xff8c42;
    }
  }
  return boss.kind === 'revenant' ? 0x7f39b8 : 0xff00ff;
}

function pushRoomItemSprites(
  sprites: RenderSprite[],
  entry: PresentationRoomInput,
  placement: RenderRoomPlacement,
  assets: WorldVisualAssetResolver,
  furniture?: readonly FurnitureDescriptor[],
): void {
  const room = entry.room.room;
  pushFurnitureSprites(
    sprites,
    room,
    placement,
    assets,
    furniture ?? describeFurniture(room, placedStructuresForRoom(entry.room.structures)),
  );
  if (entry.computer?.roomId === room.id) {
    pushSprite(sprites, {
      id: entry.computer.id,
      kind: 'prop',
      position: localRenderPoint(entry.computer, placement),
      width: 0.85,
      height: 0.85,
      color: 0xd9caa4,
      visual: assets.getFurnitureTexture('computer'),
      roomId: room.id,
    });
  }
  if (room.treasure) {
    pushSprite(sprites, {
      id: `treasure:${entry.room.id}:${room.treasure.x},${room.treasure.y}`,
      kind: 'treasure',
      position: localRenderPoint(room.treasure, placement),
      width: 0.72,
      height: 0.72,
      color: 0xffd166,
      visual: assets.getTreasureTexture(),
      roomId: entry.room.id,
    });
  }
  if (room.powerup) {
    pushSprite(sprites, {
      id: `powerup:${entry.room.id}:${room.powerup.kind}:${room.powerup.x},${room.powerup.y}`,
      kind: 'powerup',
      position: localRenderPoint(room.powerup, placement),
      width: 0.7,
      height: 0.7,
      color:
        room.powerup.kind === 'phase'
          ? 0x9b5de5
          : room.powerup.kind === 'smite'
            ? 0xd7263d
            : 0xf6bd60,
      visual: assets.getPowerupTexture(room.powerup.kind),
      roomId: entry.room.id,
    });
  }
  if (entry.alchemyStation && entry.alchemyStation.roomId === entry.room.id) {
    pushSprite(sprites, {
      id: `alchemy-station:${entry.room.id}:${entry.alchemyStation.x},${entry.alchemyStation.y}`,
      kind: 'prop',
      position: localRenderPoint(entry.alchemyStation, placement),
      width: 0.8,
      height: 0.8,
      color: 0x8cffd2,
      visual: assets.getAlchemyStationTexture(),
      roomId: entry.room.id,
    });
  }
  for (const bullet of entry.bullets ?? entry.room.bullets ?? []) {
    const appearance = advancedProjectileAppearance(bullet);
    pushSprite(sprites, {
      id: `projectile:${bullet.id}`,
      kind: 'projectile',
      position: localRenderPoint(bullet.position, placement),
      width: appearance?.width ?? 0.34,
      height: appearance?.height ?? 0.34,
      color: appearance?.color ?? (bullet.owner === 'player' ? 0xffe0a3 : 0xffd166),
      visual: assets.getProjectileTexture(bullet),
      roomId: bullet.roomId,
      facing: bullet.direction,
    });
  }
  for (const football of entry.footballs ?? entry.room.footballs ?? []) {
    pushSprite(sprites, {
      id: `football:${football.id}`,
      kind: 'football',
      position: localRenderPoint(football.position, placement),
      width: 0.58,
      height: 0.42,
      color: 0x8b4a24,
      visual: assets.getFootballTexture(football),
      roomId: football.roomId,
      facing: football.direction,
    });
  }
  for (const bomb of entry.bombs ?? entry.room.bombs ?? []) {
    pushSprite(sprites, {
      id: `bomb:${bomb.id}`,
      kind: 'bomb',
      position: localRenderPoint(bomb.position, placement),
      width: 0.66,
      height: 0.66,
      color: 0x20232a,
      visual: assets.getBombTexture(bomb),
      roomId: bomb.roomId,
    });
  }
}

/** Static props are resolved once per presentation-room cache revision. */
function describeFurniture(
  room: RoomSnapshot,
  structures: readonly PlacedStructure[],
): FurnitureDescriptor[] {
  const solid = new Set<string>();
  for (const structure of structures) {
    for (const cell of structure.cells) {
      if (cell.solid) solid.add(`${cell.localX},${cell.localY}`);
    }
  }
  const result: FurnitureDescriptor[] = [];
  for (let y = 0; y < room.layout.length; y += 1) {
    const row = room.layout[y] ?? '';
    for (let x = 0; x < row.length; x += 1) {
      if (isSolidTile(row[x]) || solid.has(`${x},${y}`)) continue;
      const decoration = roomDecorationAt(room, x, y);
      const variant = decoration ? decoration.variant : furnitureVariantForTile(row[x] ?? '');
      if (variant) result.push({ x, y, variant });
    }
  }
  // The dedicated transit renderer remains authoritative top-down. These
  // billboards make the same entrances legible in first-person projection.
  const occupied = new Set(result.map((item) => `${item.x},${item.y}`));
  function addTransit(x: number, y: number, variant: FurnitureSpriteVariant): void {
    const tile = room.layout[y]?.[x];
    const key = `${x},${y}`;
    if (!tile || isSolidTile(tile) || solid.has(key) || occupied.has(key)) return;
    result.push({ x, y, variant });
    occupied.add(key);
  }
  const train = room.bulletTrainStation;
  if (train) {
    if (room.layout[train.entranceY]?.[train.entranceX] === '@')
      addTransit(train.entranceX, train.entranceY, 'trainEntrance');
    for (const item of train.decorations) {
      switch (item.type) {
        case 'lantern':
          addTransit(item.x, item.y, 'lantern');
          break;
        case 'ticket-booth':
          addTransit(item.x, item.y, 'ticketBooth');
          break;
        case 'bench':
          addTransit(item.x, item.y, 'bench');
          break;
        case 'sign':
          addTransit(item.x, item.y, 'railSign');
          break;
      }
    }
  }
  const coaster = room.rollercoasterStation;
  if (coaster && room.layout[coaster.entranceY]?.[coaster.entranceX] === 'C')
    addTransit(coaster.entranceX, coaster.entranceY, 'coasterEntrance');
  return result;
}

function pushFurnitureSprites(
  sprites: RenderSprite[],
  room: RoomSnapshot,
  placement: RenderRoomPlacement,
  assets: WorldVisualAssetResolver,
  furniture: readonly FurnitureDescriptor[],
): void {
  for (const item of furniture) {
    const { x, y, variant } = item;
    pushSprite(sprites, {
      id: `furniture:${room.id}:${variant}:${x},${y}`,
      kind: 'furniture',
      position: localRenderPoint({ x, y }, placement),
      width: 0.8,
      height: 0.8,
      color: 0x8f5a67,
      visual: assets.getFurnitureTexture(variant),
      roomId: room.id,
    });
  }
}

function pushSprite(
  sprites: RenderSprite[],
  options: {
    id: string;
    kind: RenderSprite['kind'];
    position: Vector2Like;
    width: number;
    height: number;
    color: number;
    visual: RenderSprite['visual'];
    roomId?: string;
    facing?: Vector2Like;
  },
): void {
  sprites.push({
    id: options.id,
    kind: options.kind,
    x: options.position.x + 0.5,
    y: options.position.y + 0.5,
    width: options.width,
    height: options.height,
    anchorY: 1,
    color: options.color,
    visual: options.visual,
    roomId: options.roomId,
    facing: options.facing,
  });
}

function pushAuthoredNpcs(
  sprites: RenderSprite[],
  room: RoomSnapshot,
  placement: RenderRoomPlacement,
  assets: WorldVisualAssetResolver,
): void {
  const candidates: WorldHumanoidSpawn[] = [
    room.questGiver,
    room.village?.shopkeeper,
    ...(room.village?.residents ?? []),
    room.goblinCamp?.shopkeeper,
    ...(room.goblinCamp?.guards ?? []),
    room.shrine?.maiden,
    room.ramenStand?.chef,
    room.pikePlace?.fishmonger,
    room.pikePlace?.florist,
    room.spaceNeedle?.attendant,
    room.locksChannel?.fisherman,
    room.coffeeCorner?.barista,
  ].filter((value): value is WorldHumanoidSpawn => Boolean(value));
  candidates.forEach((npc, index) => {
    sprites.push({
      id: `npc:${room.id}:${index}:${npc.x},${npc.y}`,
      kind: 'npc',
      x: placement.offsetX + npc.x + 0.5,
      y: placement.offsetY + npc.y + 0.5,
      width: 0.64,
      height: 1,
      anchorY: 1,
      color: 0xf6bd60,
      visual: assets.getNpcTexture(npc),
      roomId: room.id,
    });
  });
}
