import { describe, expect, it } from 'vitest';
import type { BombInstance, FootballInstance } from '../../game/snakeGame.js';
import type { ClientRoomSnapshot } from '../../session/GameSnapshot.js';
import type { BulletInstance, EnemyInstance } from '../../systems/enemies.js';
import type { RoomSnapshot } from '../../world/types.js';
import { createFirstPersonSpatialView } from './renderSceneSpatialIndex.js';
import { buildWorldPresentationScene, PresentationRoomCache } from './worldPresentationBuilder.js';
import type { WorldVisualAssetResolver } from './worldVisualAssets.js';

const grid = { cols: 32, rows: 24, cell: 24 };

function createAssets(): WorldVisualAssetResolver {
  return {
    getSnakeTexture: (segmentIndex) => ({
      defaultTextureKey: `snake-${segmentIndex}`,
      firstPersonTextureKey: `snake-${segmentIndex}`,
    }),
    getAppleTexture: () => ({
      defaultTextureKey: 'apple-normal',
      firstPersonTextureKey: 'apple-normal',
    }),
    getEnemyTexture: () => ({ defaultTextureKey: 'enemy', firstPersonTextureKey: 'enemy' }),
    getNpcTexture: () => ({ defaultTextureKey: 'npc', firstPersonTextureKey: 'npc' }),
    getAnimalTexture: () => ({ defaultTextureKey: 'animal', firstPersonTextureKey: 'animal' }),
    getVegetationTexture: () => ({
      defaultTextureKey: 'vegetation',
      firstPersonTextureKey: 'vegetation',
    }),
    getFurnitureTexture: (variant) => ({
      defaultTextureKey: `furniture-${variant}`,
      firstPersonTextureKey: `furniture-${variant}`,
    }),
    getPowerupTexture: (kind) => ({
      defaultTextureKey: `powerup-${kind}`,
      firstPersonTextureKey: `powerup-${kind}`,
    }),
    getProjectileTexture: () => ({
      defaultTextureKey: 'projectile',
      firstPersonTextureKey: 'projectile',
    }),
    getBombTexture: () => ({ defaultTextureKey: 'bomb', firstPersonTextureKey: 'bomb' }),
    getFootballTexture: () => ({
      defaultTextureKey: 'football',
      firstPersonTextureKey: 'football',
    }),
    getTreasureTexture: () => ({
      defaultTextureKey: 'treasure',
      firstPersonTextureKey: 'treasure',
    }),
    getAlchemyStationTexture: () => ({
      defaultTextureKey: 'alchemy',
      firstPersonTextureKey: 'alchemy',
    }),
  };
}

function createRoomSnapshot(id: string, layout: string[]): ClientRoomSnapshot {
  const room: RoomSnapshot = {
    id,
    layout,
    portals: [],
    biomeId: 'verdigris-basin',
    biomeTitle: 'Verdigris Basin',
    backgroundColor: 0x66aa66,
    wallColor: 0x335533,
    wallOutlineColor: 0x102010,
  };
  return {
    id,
    room,
    layout,
    biomeId: room.biomeId,
    biomeTitle: room.biomeTitle,
    backgroundColor: room.backgroundColor,
    wallColor: room.wallColor,
    wallOutlineColor: room.wallOutlineColor,
    apples: {
      roomId: id,
      position: { x: 10, y: 8 },
      typeId: 'normal',
      color: 0xff3333,
    },
  };
}

describe('world presentation builder', () => {
  it('presents a computer as a prop without replacing its underlying floor', () => {
    const room = createRoomSnapshot('0,0,0', ['WWW']);
    const scene = buildWorldPresentationScene({
      rooms: [
        {
          room,
          computer: {
            id: 'test-computer',
            roomId: room.id,
            x: 1,
            y: 0,
            hostname: 'home-pc',
            template: 'home',
          },
        },
      ],
      currentRoomId: room.id,
      grid,
      snakeBody: [],
      direction: { x: 1, y: 0 },
      assets: createAssets(),
    });
    expect(scene.sprites.find((sprite) => sprite.id === 'test-computer')).toMatchObject({
      kind: 'prop',
      visual: { defaultTextureKey: 'furniture-computer' },
    });
    expect(room.room.layout).toEqual(['WWW']);
  });

  it('reuses static geometry across snapshots and invalidates edited tiles', () => {
    const roomCache = new PresentationRoomCache();
    const build = (room: ClientRoomSnapshot) =>
      buildWorldPresentationScene({
        rooms: [{ room }],
        currentRoomId: room.id,
        grid,
        snakeBody: [{ x: 0, y: 0 }],
        direction: { x: 1, y: 0 },
        assets: createAssets(),
        roomCache,
      });
    const first = build(createRoomSnapshot('0,0,0', ['.#']));
    const second = build(createRoomSnapshot('0,0,0', ['.#']));
    expect(second.rooms[0]).toBe(first.rooms[0]);
    expect(second.sprites).not.toBe(first.sprites);
    expect(
      createFirstPersonSpatialView(second, '0,0,0').getCell(1, 0)?.material.occludesVision,
    ).toBe(true);
    const edited = build(createRoomSnapshot('0,0,0', ['..']));
    expect(edited.rooms[0]).not.toBe(first.rooms[0]);
    expect(
      createFirstPersonSpatialView(edited, '0,0,0').getCell(1, 0)?.material.occludesVision,
    ).toBe(false);
  });
  it('uses one apple sprite identity for every projection', () => {
    const room = createRoomSnapshot('0,0,0', ['................................']);
    const scene = buildWorldPresentationScene({
      rooms: [{ room, apple: room.apples }],
      currentRoomId: room.id,
      grid,
      snakeBody: [{ x: 2, y: 0 }],
      direction: { x: 1, y: 0 },
      assets: createAssets(),
    });
    const apple = scene.sprites.find((sprite) => sprite.kind === 'apple');
    const firstPersonApple = createFirstPersonSpatialView(scene, room.id)
      .getBillboards()
      .find((billboard) => billboard.kind === 'apple');

    expect(apple?.visual.defaultTextureKey).toBe('apple-normal');
    expect(firstPersonApple?.textureKey).toBe(apple?.visual.firstPersonTextureKey);
  });

  it('keeps cross-room snake segments in coherent render coordinates', () => {
    const room = createRoomSnapshot('1,0,0', ['................................']);
    const scene = buildWorldPresentationScene({
      rooms: [{ room }],
      currentRoomId: room.id,
      grid,
      snakeBody: [
        { x: 32, y: 2 },
        { x: 31, y: 2 },
      ],
      direction: { x: 1, y: 0 },
      assets: createAssets(),
    });

    expect(scene.sprites).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'snake:0', x: 0.5, y: 2.5 }),
        expect.objectContaining({ id: 'snake:1', x: -0.5, y: 2.5 }),
      ]),
    );
  });

  it('keeps room-authored actors and objects in local room coordinates', () => {
    const room = createRoomSnapshot('1,0,0', ['................................']);
    const enemy: EnemyInstance = {
      id: 'enemy-local',
      roomId: room.id,
      position: { x: 12, y: 8 },
      fireCooldown: 0,
      moveCooldown: 0,
      aimDirection: { x: -1, y: 0 },
      flashTicks: 0,
    };
    const scene = buildWorldPresentationScene({
      rooms: [{ room, apple: room.apples, enemies: [enemy] }],
      currentRoomId: room.id,
      grid,
      snakeBody: [{ x: 32, y: 2 }],
      direction: { x: 1, y: 0 },
      assets: createAssets(),
    });

    expect(scene.sprites).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ id: 'apple:1,0,0:normal', x: 10.5, y: 8.5 }),
        expect.objectContaining({ id: 'enemy:enemy-local:0', x: 12.5, y: 8.5 }),
      ]),
    );
  });

  it('preserves distinct typed apple sprites and hides only the predicted bite tile', () => {
    const room = createRoomSnapshot('1,0,0', ['................................']);
    const primary = {
      roomId: room.id,
      position: { x: 10, y: 8 },
      typeId: 'gold',
      color: 0xffcc00,
      spawnId: 11,
    };
    const secondary = { ...primary, position: { x: 12, y: 8 }, color: 0xffdd44, spawnId: 12 };
    room.apples = primary;
    room.appleSnapshots = [primary, secondary];
    const build = (hiddenAppleTile?: { x: number; y: number }) =>
      buildWorldPresentationScene({
        rooms: [{ room, hiddenAppleTile }],
        currentRoomId: room.id,
        grid,
        snakeBody: [{ x: 32, y: 2 }],
        direction: { x: 1, y: 0 },
        assets: createAssets(),
      }).sprites.filter((sprite) => sprite.kind === 'apple');
    expect(build()).toMatchObject([
      { id: 'apple:1,0,0:spawn:11', color: primary.color, x: 10.5, y: 8.5 },
      { id: 'apple:1,0,0:spawn:12', color: secondary.color, x: 12.5, y: 8.5 },
    ]);
    expect(build(primary.position)).toMatchObject([
      { id: 'apple:1,0,0:spawn:12', color: secondary.color },
    ]);
  });

  it('renders a ceased legacy shell only through its Actor presentation', () => {
    const room = createRoomSnapshot('0,0,0', ['................................']);
    const enemy: EnemyInstance = {
      id: 'shell',
      actorId: 'actor-1',
      roomId: room.id,
      position: { x: 5, y: 5 },
      fireCooldown: 0,
      moveCooldown: 0,
      aimDirection: { x: 1, y: 0 },
      flashTicks: 0,
      presentAsActor: true,
    };
    const scene = buildWorldPresentationScene({
      rooms: [{ room, enemies: [enemy], runtimeNpcs: [{ id: 'actor-1', x: 5, y: 5 }] }],
      currentRoomId: room.id,
      grid,
      snakeBody: [{ x: 2, y: 2 }],
      direction: { x: 1, y: 0 },
      assets: createAssets(),
    });
    expect(scene.sprites.filter((sprite) => sprite.id === 'actor-npc:actor-1')).toHaveLength(1);
    expect(scene.sprites.some((sprite) => sprite.id.startsWith('enemy:shell:'))).toBe(false);
  });

  it('keeps snake topology for projection-specific body visibility', () => {
    const room = createRoomSnapshot('0,0,0', ['................................']);
    const scene = buildWorldPresentationScene({
      rooms: [{ room }],
      currentRoomId: room.id,
      grid,
      snakeBody: [
        { x: 5, y: 1 },
        { x: 4, y: 1 },
        { x: 3, y: 1 },
        { x: 8, y: 1 },
      ],
      direction: { x: 1, y: 0 },
      assets: createAssets(),
    });
    const body = createFirstPersonSpatialView(scene, room.id)
      .getBillboards()
      .filter((billboard) => billboard.kind === 'snake-body');

    expect(body.map((billboard) => billboard.segmentIndex)).toEqual([1, 2, 3]);
  });

  it('preserves shared tile floor visuals for first-person floor casting', () => {
    const room = createRoomSnapshot('0,0,0', ['.~W.............................']);
    const scene = buildWorldPresentationScene({
      rooms: [{ room }],
      currentRoomId: room.id,
      grid,
      snakeBody: [{ x: 0, y: 0 }],
      direction: { x: 1, y: 0 },
      assets: createAssets(),
    });
    const world = createFirstPersonSpatialView(scene, room.id);

    expect(world.getCell(1, 0)?.floor.color).toBe(0x2d7fb8);
    expect(world.getCell(2, 0)?.floor.color).not.toBe(room.backgroundColor);
  });

  it('emits common world-visible categories into the shared render scene', () => {
    const room = createRoomSnapshot('0,0,0', ['CKBLP...........................']);
    room.room.treasure = { x: 6, y: 0 };
    room.room.powerup = { x: 7, y: 0, kind: 'phase' };
    const bullet: BulletInstance = {
      id: 'shot-1',
      roomId: room.id,
      position: { x: 8, y: 0 },
      direction: { x: 1, y: 0 },
      owner: 'enemy',
    };
    const football: FootballInstance = {
      id: 'football-1',
      roomId: room.id,
      position: { x: 9, y: 0 },
      direction: { x: 1, y: 0 },
      age: 0,
      maxAge: 10,
      state: 'flying',
    };
    const bomb: BombInstance = {
      id: 'bomb-1',
      roomId: room.id,
      position: { x: 10, y: 0 },
      fuseTicks: 12,
      radius: 5,
      damage: 2,
    };
    const scene = buildWorldPresentationScene({
      rooms: [
        {
          room,
          bullets: [bullet],
          footballs: [football],
          bombs: [bomb],
          alchemyStation: { roomId: room.id, x: 11, y: 0 },
        },
      ],
      currentRoomId: room.id,
      grid,
      snakeBody: [{ x: 0, y: 0 }],
      direction: { x: 1, y: 0 },
      assets: createAssets(),
    });

    expect(scene.sprites.map((sprite) => sprite.kind)).toEqual(
      expect.arrayContaining([
        'furniture',
        'treasure',
        'powerup',
        'projectile',
        'football',
        'bomb',
        'prop',
      ]),
    );
  });

  it('passes authored npc identity to the shared npc visual resolver', () => {
    const room = createRoomSnapshot('0,0,0', ['................................']);
    room.room.questGiver = {
      id: 'foreman',
      x: 4,
      y: 1,
      name: 'Foreman',
      portraitId: 'moleman-foreman',
    };
    const scene = buildWorldPresentationScene({
      rooms: [{ room }],
      currentRoomId: room.id,
      grid,
      snakeBody: [{ x: 0, y: 0 }],
      direction: { x: 1, y: 0 },
      assets: {
        ...createAssets(),
        getNpcTexture: (npc) => ({
          defaultTextureKey: `npc:${npc?.portraitId ?? 'missing'}`,
          firstPersonTextureKey: `npc:${npc?.portraitId ?? 'missing'}`,
        }),
      },
    });

    expect(scene.sprites).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          id: 'npc:0,0,0:0:4,1',
          visual: expect.objectContaining({ defaultTextureKey: 'npc:moleman-foreman' }),
        }),
      ]),
    );
  });
});
