import { describe, expect, it } from 'vitest';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { EnemyManager } from '../enemies.js';
import type { RoomSnapshot } from '../../world/types.js';
import type { BiomeId } from '../../world/biomes.js';

function makeRoom(biomeId: BiomeId = 'verdigris-basin'): RoomSnapshot {
  const tile = biomeId === 'sunken-ocean' ? '~' : '.';
  return {
    id: '0,0,0',
    biomeId,
    biomeTitle: biomeId,
    backgroundColor: 0x000000,
    wallColor: 0x111111,
    wallOutlineColor: 0x222222,
    layout: Array.from({ length: defaultGameConfig.grid.rows }, () =>
      tile.repeat(defaultGameConfig.grid.cols),
    ),
    portals: [],
  };
}

describe('EnemyManager', () => {
  it('spawns a complete wild snake without overlapping room-local player tiles', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = { ...makeRoom(), id: '1,0,0', apple: { x: 2, y: 2 } } as RoomSnapshot;
    const occupied = [{ x: defaultGameConfig.grid.cols + 3, y: 2 }];
    manager.ensureRoamingSnakes(
      room.id,
      room,
      occupied,
      { spawnChance: 1, minBodyLength: 3, maxBodyLength: 3, maxPerRoom: 1, moveCooldown: 1 },
      () => 0.5,
    );
    const snakes = manager.getRoamingSnakes();
    expect(snakes).toHaveLength(1);
    const snake = snakes[0]!;
    expect(snake.body).toHaveLength(3);
    expect(snake.actorId).toBe(`enemy:${room.id}:${snake.id}`);
    expect(snake.body).not.toContainEqual({ x: 2, y: 2 });
    expect(snake.body).not.toContainEqual({ x: 3, y: 2 });
    expect(snake.currentHearts).toBe(1);
  });

  it('telegraphs a wizard Firebolt and commits to its original lane', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    const enemy = manager.spawnHostileNpc(room.id, { x: 6, y: 5 }, 'Wizard', 3);
    enemy.arcaneRole = 'wizard';
    enemy.carriedPotion = null;
    enemy.fireCooldown = 0;
    enemy.moveCooldown = 99;
    const step = (head: { x: number; y: number }) =>
      manager.stepEnemies({
        getRoom: () => room,
        snake: [head],
        currentRoomId: room.id,
        snakeDirection: { x: 1, y: 0 },
      });

    step({ x: 12, y: 5 });
    expect(manager.getEnemiesInRoom(room.id)[0].arcaneAction).toEqual({
      kind: 'firebolt',
      ticks: 4,
      direction: { x: 1, y: 0 },
    });
    for (let ticks = 3; ticks > 0; ticks--) {
      step({ x: 6, y: 10 });
      expect(manager.getEnemiesInRoom(room.id)[0].arcaneAction?.ticks).toBe(ticks);
      expect(manager.getBulletsInRoom(room.id)).toHaveLength(0);
    }
    step({ x: 6, y: 10 });
    expect(manager.getEnemiesInRoom(room.id)[0].arcaneAction).toBeUndefined();
    expect(manager.getBulletsInRoom(room.id)).toEqual([
      expect.objectContaining({ owner: 'enemy', magic: 'firebolt', direction: { x: 1, y: 0 } }),
    ]);
  });

  it('commits to a drink telegraph and consumes its carried potion once', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    const enemy = manager.spawnHostileNpc(room.id, { x: 6, y: 5 }, 'Bandit', 3);
    enemy.arcaneRole = 'ordinary';
    enemy.carriedPotion = 'potion-shield';
    const step = () =>
      manager.stepEnemies({
        getRoom: () => room,
        snake: [{ x: 12, y: 5 }],
        currentRoomId: room.id,
        snakeDirection: { x: 1, y: 0 },
      });

    step();
    expect(manager.getEnemiesInRoom(room.id)[0].arcaneAction).toEqual({ kind: 'drink', ticks: 3 });
    step();
    step();
    expect(manager.getEnemiesInRoom(room.id)[0].carriedPotion).toBe('potion-shield');
    step();
    expect(manager.getEnemiesInRoom(room.id)[0]).toMatchObject({
      carriedPotion: null,
      potionEffect: 'shield',
      potionTicks: 70,
    });
    step();
    expect(manager.getEnemiesInRoom(room.id)[0]).toMatchObject({
      carriedPotion: null,
      potionEffect: 'shield',
      potionTicks: 69,
    });
    expect(manager.getEnemiesInRoom(room.id)[0].arcaneAction).toBeUndefined();
  });

  it('advances a bullet once and routes a hit to a player in another room', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const roomId = '1,0,0';
    const enemy = manager.spawnHostileNpc(roomId, { x: 6, y: 5 }, 'Bandit', 3);
    enemy.arcaneRole = 'ordinary';
    enemy.carriedPotion = null;
    enemy.firearmId = null;
    enemy.fireCooldown = 0;
    enemy.moveCooldown = 999;
    manager.stepEnemies({
      getRoom: () => makeRoom(),
      snake: [{ x: defaultGameConfig.grid.cols + 12, y: 5 }],
      currentRoomId: roomId,
      snakeDirection: { x: 1, y: 0 },
    });
    const bullet = manager.getBulletsInRoom(roomId)[0];
    expect(bullet).toBeDefined();
    const hits: string[] = [];
    const result = manager.stepBullets({
      getRoom: () => makeRoom(),
      snake: [{ x: 12, y: 5 }],
      currentRoomId: '0,0,0',
      snakeDirection: { x: 1, y: 0 },
      otherPlayers: [
        {
          id: 'bob',
          roomId,
          body: [
            {
              x: defaultGameConfig.grid.cols + bullet!.position.x + bullet!.direction.x,
              y: bullet!.position.y + bullet!.direction.y,
            },
          ],
        },
      ],
      onOtherPlayerBulletHit: (playerId) => hits.push(playerId),
    });
    expect(hits).toEqual(['bob']);
    expect(result.bulletHits).toBe(0);
    expect(manager.getBulletsInRoom(roomId)).toHaveLength(0);
  });

  it('advances faction shots through the shared clock without player kill attribution', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    expect(
      manager.fireActorProjectile(
        room.id,
        { x: 2, y: 5 },
        { x: 1, y: 0 },
        { speed: 2, remaining: 8, damage: 2 },
        'guard',
        'bandit',
      ),
    ).toBe(true);
    const contacts: string[] = [];
    const step = () =>
      manager.stepBullets({
        getRoom: () => room,
        snake: [{ x: 3, y: 6 }],
        currentRoomId: room.id,
        snakeDirection: { x: 1, y: 0 },
        currentPlayerId: 'player',
        onActorProjectileContact: (bullet, cell) => {
          expect(bullet.actorShot).toEqual({ sourceActorId: 'guard', targetActorId: 'bandit' });
          expect(bullet.ownerPlayerId).toBeUndefined();
          contacts.push(`${cell.x},${cell.y}`);
          return cell.x === 6;
        },
        onPlayerProjectileContact: () => {
          throw new Error('Faction shots must not use player damage attribution');
        },
      });

    expect(step().bulletHits).toBe(0);
    expect(manager.getBulletsInRoom(room.id)[0]?.position).toEqual({ x: 4, y: 5 });
    expect(step().bulletHits).toBe(0);
    expect(contacts).toEqual(['3,5', '4,5', '5,5', '6,5']);
    expect(manager.getBulletsInRoom(room.id)).toHaveLength(0);
  });

  it('queues a faction rocket blast at the intercepted cell with its original owner', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    expect(
      manager.fireActorProjectile(
        room.id,
        { x: 2, y: 5 },
        { x: 1, y: 0 },
        { speed: 3, remaining: 8, damage: 4, blastRadius: 3 },
        'bandit',
        'guard',
      ),
    ).toBe(true);
    const blasts: string[] = [];
    manager.stepBullets({
      getRoom: () => room,
      snake: [],
      currentRoomId: room.id,
      snakeDirection: { x: 1, y: 0 },
      onActorProjectileContact: (_, cell) => cell.x === 4,
      onProjectileBlast: (bullet, cell) => {
        expect(bullet.owner).toBe('enemy');
        expect(bullet.actorShot?.sourceActorId).toBe('bandit');
        expect(bullet.ownerPlayerId).toBeUndefined();
        blasts.push(`${cell.x},${cell.y}`);
      },
    });
    expect(blasts).toEqual(['4,5']);
    expect(manager.getBulletsInRoom(room.id)).toHaveLength(0);
  });

  it('preserves faction ownership when a projectile crosses a cached room seam', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    const nextRoom = { ...makeRoom(), id: '1,0,0' };
    const cols = defaultGameConfig.grid.cols;
    expect(
      manager.fireActorProjectile(
        room.id,
        { x: cols - 2, y: 5 },
        { x: 1, y: 0 },
        { speed: 3, remaining: 8, damage: 2 },
        'guard',
        'bandit',
      ),
    ).toBe(true);
    const contacts: string[] = [];
    manager.stepBullets({
      getRoom: () => room,
      getCachedProjectileRoom: (id) => (id === nextRoom.id ? nextRoom : undefined),
      snake: [],
      currentRoomId: room.id,
      snakeDirection: { x: 1, y: 0 },
      onActorProjectileContact: (bullet, cell) => {
        expect(bullet.actorShot?.sourceActorId).toBe('guard');
        contacts.push(`${bullet.roomId}:${cell.x}`);
        return false;
      },
    });
    expect(contacts).toContain('1,0,0:0');
    expect(manager.getBulletsInRoom(room.id)).toHaveLength(0);
    expect(manager.getBulletsInRoom(nextRoom.id)[0]?.position).toEqual({ x: 1, y: 5 });
  });

  it('retains faction piercing identities across successive projectile steps', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    expect(
      manager.fireActorProjectile(
        room.id,
        { x: 2, y: 5 },
        { x: 1, y: 0 },
        { speed: 2, remaining: 8, damage: 2, piercing: true },
        'guard',
        'bandit',
      ),
    ).toBe(true);
    const hits: string[] = [];
    const step = () =>
      manager.stepBullets({
        getRoom: () => room,
        snake: [],
        currentRoomId: room.id,
        snakeDirection: { x: 1, y: 0 },
        onActorProjectileContact: (_, cell, hitIds) => {
          const key = cell.x <= 5 ? 'actor:bandit' : 'actor:second';
          if (hitIds?.has(key)) return false;
          hitIds?.add(key);
          hits.push(key);
          return true;
        },
      });
    step();
    step();
    expect(hits).toEqual(['actor:bandit', 'actor:second']);
    expect(manager.getBulletsInRoom(room.id)[0]?.flight?.hitIds).toEqual(hits);
  });

  it('commits a faction wizard to its original lane and ownership', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    const enemy = manager.spawnHostileNpc(room.id, { x: 6, y: 5 }, 'Bandit Wizard', 3);
    enemy.arcaneRole = 'wizard';
    enemy.carriedPotion = null;
    enemy.fireCooldown = 0;
    const actorShot = { sourceActorId: 'wizard', targetActorId: 'guard' };
    const initial = manager.beginFactionEnemyAction(enemy, room, { x: 12, y: 5 }, actorShot);
    expect(initial?.arcaneAction).toEqual({
      kind: 'firebolt',
      ticks: 4,
      direction: { x: 1, y: 0 },
      actorShot,
    });
    let state = initial!;
    for (let i = 0; i < 4; i++) {
      state = manager.advanceCommittedEnemyAction(state, room)!;
    }
    expect(state.arcaneAction).toBeUndefined();
    expect(manager.getBulletsInRoom(room.id)).toEqual([
      expect.objectContaining({
        actorShot,
        owner: 'enemy',
        magic: 'firebolt',
        direction: { x: 1, y: 0 },
      }),
    ]);
  });

  it('uses the same committed potion action for faction combat', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    const enemy = manager.spawnHostileNpc(room.id, { x: 6, y: 5 }, 'Bandit', 3);
    enemy.carriedPotion = 'potion-shield';
    const initial = manager.beginFactionEnemyAction(
      enemy,
      room,
      { x: 12, y: 5 },
      {
        sourceActorId: 'bandit',
        targetActorId: 'guard',
      },
    );
    expect(initial?.arcaneAction).toEqual({ kind: 'drink', ticks: 3 });
    let state = initial!;
    for (let i = 0; i < 3; i++) {
      state = manager.advanceCommittedEnemyAction(state, room)!;
    }
    expect(state.carriedPotion).toBeNull();
    expect(state.potionEffect).toBe('shield');
    expect(state.potionTicks).toBe(70);
  });

  it('does not run legacy player attacks for a shell already handled by faction combat', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    const enemy = manager.spawnHostileNpc(room.id, { x: 6, y: 5 }, 'Bandit', 3);
    enemy.fireCooldown = 0;
    enemy.moveCooldown = 0;
    manager.stepEnemies({
      getRoom: () => room,
      snake: [{ x: 12, y: 5 }],
      currentRoomId: room.id,
      snakeDirection: { x: 1, y: 0 },
      factionHandledEnemyIds: new Set([enemy.id]),
    });
    expect(manager.getEnemiesInRoom(room.id)[0]?.position).toEqual({ x: 6, y: 5 });
    expect(manager.getBulletsInRoom(room.id)).toHaveLength(0);
  });

  it('fires a police projectile through the normal enemy hit pipeline', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    expect(
      manager.fireNpcProjectile(
        room.id,
        { x: 2, y: 5 },
        { x: 1, y: 0 },
        { speed: 3, remaining: 8, damage: 2 },
      ),
    ).toBe(true);
    const result = manager.stepBullets({
      getRoom: () => room,
      snake: [{ x: 5, y: 5 }],
      currentRoomId: room.id,
      snakeDirection: { x: 1, y: 0 },
    });
    expect(result.bulletHits).toBe(1);
    expect(result.bulletDamage).toBe(2);
    expect(result.hitStyle).toBe('npc-hostile');
    expect(manager.getBulletsInRoom(room.id)).toHaveLength(0);
  });

  it('allows a player to intercept faction crossfire without granting player kill credit', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    manager.fireActorProjectile(
      room.id,
      { x: 2, y: 5 },
      { x: 1, y: 0 },
      { speed: 2, remaining: 8, damage: 2 },
      'guard',
      'bandit',
    );
    const result = manager.stepBullets({
      getRoom: () => room,
      snake: [{ x: 3, y: 5 }],
      currentRoomId: room.id,
      snakeDirection: { x: 1, y: 0 },
      onActorProjectileContact: () => {
        throw new Error('Player intercepted the shot');
      },
      onPlayerProjectileContact: () => {
        throw new Error('Not a player-owned shot');
      },
    });
    expect(result.bulletHits).toBe(1);
    expect(result.bulletDamage).toBe(2);
    expect(manager.getBulletsInRoom(room.id)).toHaveLength(0);
  });

  it('stops faction fire at a wall before the target contact', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    manager.fireActorProjectile(
      room.id,
      { x: 2, y: 5 },
      { x: 1, y: 0 },
      { speed: 4, remaining: 8, damage: 1 },
      'guard',
      'bandit',
    );
    const contacts: number[] = [];
    manager.stepBullets({
      getRoom: () => room,
      snake: [],
      currentRoomId: room.id,
      snakeDirection: { x: 1, y: 0 },
      isProjectileBlocked: (_, cell) => cell.x === 4,
      onActorProjectileContact: (_, cell) => {
        contacts.push(cell.x);
        return false;
      },
    });
    expect(contacts).toEqual([3]);
    expect(manager.getBulletsInRoom(room.id)).toHaveLength(0);
  });

  it('sweeps a fast projectile through an enemy instead of tunneling past it', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    const enemy = manager.spawnHostileNpc(room.id, { x: 4, y: 5 }, 'Target', 3);
    manager.fireAdvancedProjectile(
      room.id,
      { x: 1, y: 5 },
      { x: 1, y: 0 },
      { speed: 6, remaining: 20, damage: 3 },
      'shooter',
    );
    const result = manager.stepBullets({
      getRoom: () => room,
      snake: [],
      currentRoomId: room.id,
      snakeDirection: { x: 1, y: 0 },
    });
    expect(result.defeatedEnemies?.map((target) => target.id)).toEqual([enemy.id]);
    expect(manager.getBulletsInRoom(room.id)).toHaveLength(0);
  });

  it('moves advanced shots between cached rooms without advancing twice in one tick', () => {
    const grid = defaultGameConfig.grid;
    const manager = new EnemyManager(grid, () => 0.5);
    const first = makeRoom();
    const second = { ...makeRoom(), id: '1,0,0' };
    manager.fireAdvancedProjectile(
      first.id,
      { x: grid.cols - 2, y: 5 },
      { x: 1, y: 0 },
      { speed: 3, remaining: 20, damage: 3 },
      'shooter',
    );
    const rooms = new Map([
      [first.id, first],
      [second.id, second],
    ]);
    const step = () =>
      manager.stepBullets({
        getRoom: (id) => rooms.get(id)!,
        getCachedProjectileRoom: (id) => rooms.get(id),
        snake: [],
        currentRoomId: first.id,
        snakeDirection: { x: 1, y: 0 },
      });
    step();
    expect(manager.getBulletsInRoom(first.id)).toHaveLength(0);
    expect(manager.getBulletsInRoom(second.id)[0]).toMatchObject({
      roomId: second.id,
      position: { x: 1, y: 5 },
      flight: { remaining: 17 },
    });
    const enemy = manager.spawnHostileNpc(second.id, { x: 3, y: 5 }, 'Target', 3);
    expect(step().defeatedEnemies?.map((target) => target.id)).toEqual([enemy.id]);
    expect(manager.getBulletsInRoom(second.id)).toHaveLength(0);
  });

  it('reports actual advanced hit damage without stacking simultaneous classic hits', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    for (const damage of [1, 3, 1]) {
      manager.fireAdvancedProjectile(
        room.id,
        { x: 1, y: 5 },
        { x: 1, y: 0 },
        { speed: 6, remaining: 6, damage },
        'shooter',
      );
    }
    const result = manager.stepBullets({
      getRoom: () => room,
      snake: [{ x: 4, y: 5 }],
      currentRoomId: room.id,
      currentPlayerId: 'target',
      snakeDirection: { x: 1, y: 0 },
    });
    expect(result.bulletHits).toBe(3);
    expect(result.bulletDamage).toBe(3);
  });

  it('pierces distinct enemy bodies once but stops at walls', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    const first = manager.spawnHostileNpc(room.id, { x: 3, y: 5 }, 'First', 4, 'first');
    first.body = [
      { x: 3, y: 5 },
      { x: 4, y: 5 },
    ];
    const second = manager.spawnHostileNpc(room.id, { x: 6, y: 5 }, 'Second', 4, 'second');
    const third = manager.spawnHostileNpc(room.id, { x: 9, y: 5 }, 'Third', 4, 'third');
    const rows = room.layout.map((row) => row.split(''));
    rows[5]![8] = '#';
    room.layout = rows.map((row) => row.join(''));
    manager.fireAdvancedProjectile(
      room.id,
      { x: 1, y: 5 },
      { x: 1, y: 0 },
      { speed: 12, remaining: 12, damage: 2, piercing: true },
      'shooter',
    );
    manager.stepBullets({
      getRoom: () => room,
      snake: [],
      currentRoomId: room.id,
      snakeDirection: { x: 1, y: 0 },
    });
    expect(first.currentHearts).toBe(2);
    expect(second.currentHearts).toBe(2);
    expect(third.currentHearts).toBe(4);
  });

  it('lobs a grenade across a wall and lands at its destination', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    const rows = room.layout.map((row) => row.split(''));
    rows[5]![4] = '#';
    room.layout = rows.map((row) => row.join(''));
    manager.fireAdvancedProjectile(
      room.id,
      { x: 1, y: 5 },
      { x: 1, y: 0 },
      { speed: 6, remaining: 6, damage: 3, blastRadius: 3, lob: true, fuseTicks: 12 },
      'shooter',
    );
    const impacts: Array<{ x: number; y: number }> = [];
    manager.stepBullets({
      getRoom: () => room,
      snake: [],
      currentRoomId: room.id,
      snakeDirection: { x: 1, y: 0 },
      onProjectileBlast: (_, position) => impacts.push(position),
    });
    expect(impacts).toEqual([{ x: 7, y: 5 }]);
  });

  it('detonates a rocket at a blocking tile instead of crossing it', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    const rows = room.layout.map((row) => row.split(''));
    rows[5]![4] = '#';
    room.layout = rows.map((row) => row.join(''));
    manager.fireAdvancedProjectile(
      room.id,
      { x: 1, y: 5 },
      { x: 1, y: 0 },
      { speed: 6, remaining: 20, damage: 4, blastRadius: 4 },
      'shooter',
    );
    const impacts: Array<{ x: number; y: number }> = [];
    manager.stepBullets({
      getRoom: () => room,
      snake: [],
      currentRoomId: room.id,
      snakeDirection: { x: 1, y: 0 },
      onProjectileBlast: (_, position) => impacts.push(position),
    });
    expect(impacts).toEqual([{ x: 4, y: 5 }]);
    expect(manager.getBulletsInRoom(room.id)).toHaveLength(0);
  });

  it('lets a small charging snake get shot by a bandit at range', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    const enemy = manager.spawnHostileNpc(room.id, { x: 6, y: 5 }, 'Bandit', 3);
    enemy.arcaneRole = 'ordinary';
    enemy.carriedPotion = null;
    enemy.fireCooldown = 0;
    enemy.moveCooldown = 2;
    manager.stepEnemies({
      getRoom: () => room,
      snake: [{ x: 2, y: 5 }],
      currentRoomId: room.id,
      snakeDirection: { x: 1, y: 0 },
    });
    expect(manager.getBulletsInRoom(room.id)).toHaveLength(1);
  });

  it('telegraphs a shotgun and fires the same five-pellet payload as the player', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const room = makeRoom();
    const enemy = manager.spawnHostileNpc(room.id, { x: 6, y: 5 }, 'Bandit', 3);
    enemy.arcaneRole = 'ordinary';
    enemy.carriedPotion = null;
    enemy.firearmId = 'weapon-shotgun';
    enemy.fireCooldown = 0;
    enemy.moveCooldown = 2;
    const step = (x: number, y: number) =>
      manager.stepEnemies({
        getRoom: () => room,
        snake: [{ x, y }],
        currentRoomId: room.id,
        snakeDirection: { x: 1, y: 0 },
      });
    step(2, 5);
    expect(manager.getEnemiesInRoom(room.id)[0]?.firearmAction?.direction).toEqual({ x: -1, y: 0 });
    for (let tick = 0; tick < 4; tick += 1) step(6, 10);
    const shots = manager.getBulletsInRoom(room.id);
    expect(shots).toHaveLength(5);
    expect(shots.every((shot) => shot.flight?.visual === 'pellet' && shot.owner === 'enemy')).toBe(
      true,
    );
    expect(shots[2]?.direction.x).toBeCloseTo(-1);
    expect(shots[2]?.direction.y).toBeCloseTo(0);
  });

  it('preserves supplied actor ids for hostile NPC spawns', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);

    const enemy = manager.spawnHostileNpc(
      '0,0,0',
      { x: 4, y: 5 },
      'Lindsey',
      3,
      'town-eastmere-lindsey-0',
      3,
      'town:eastmere:resident:lindsey',
    );

    expect(enemy.actorId).toBe('town:eastmere:resident:lindsey');
    expect(manager.getEnemiesInRoom('0,0,0')[0]?.actorId).toBe('town:eastmere:resident:lindsey');
  });

  it('allows hostile humanoids beyond npc-hostile to be eaten', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    manager.spawnGoblin('0,0,0', { x: 6, y: 7 }, 'Goblin Guard', 2, 0);

    const result = manager.consumeEnemyAt('0,0,0', { x: 6, y: 7 });

    expect(result.eaten).toBe(true);
    expect(result.enemy?.encounterKind).toBe('goblin');
    expect(manager.getEnemiesInRoom('0,0,0')).toHaveLength(0);
  });

  it('spawns rival snakes at the rare enemy spawn roll', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.05);

    manager.ensureEnemy('0,0,0', makeRoom(), []);

    const enemy = manager.getEnemiesInRoom('0,0,0')[0];
    expect(enemy?.encounterKind).toBe('rival-snake');
    expect(enemy?.body).toHaveLength(3);
  });

  it('allows rival snakes to be eaten by the player', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const rival = manager.spawnRivalSnake('0,0,0', makeRoom(), []);

    const result = manager.consumeEnemyAt('0,0,0', rival?.position ?? { x: -1, y: -1 });

    expect(result.eaten).toBe(true);
    expect(result.enemy?.encounterKind).toBe('rival-snake');
    expect(manager.getEnemiesInRoom('0,0,0')).toHaveLength(0);
  });

  it('lets adjacent hostile humanoids slash the player', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0.5);
    const enemy = manager.spawnHostileNpc('0,0,0', { x: 6, y: 5 }, 'Bandit', 3);
    enemy.fireCooldown = 0;

    const result = manager.stepEnemies({
      getRoom: () => makeRoom(),
      snake: [{ x: 5, y: 5 }],
      currentRoomId: '0,0,0',
      snakeDirection: { x: 1, y: 0 },
    });

    expect(result.meleeHits).toBe(1);
    expect(result.hitStyle).toBe('npc-hostile');
  });

  it('keeps hostile NPCs from moving onto each other', () => {
    const rolls = [0, 0.1, 0.2, 0.3, 0, 0.1, 0.2, 0.3];
    const manager = new EnemyManager(defaultGameConfig.grid, () => rolls.shift() ?? 0.5);
    const first = manager.spawnHostileNpc('0,0,0', { x: 5, y: 5 }, 'First', 3, 'first');
    const second = manager.spawnHostileNpc('0,0,0', { x: 6, y: 5 }, 'Second', 3, 'second');
    first.moveCooldown = 0;
    second.moveCooldown = 0;

    manager.stepEnemies({
      getRoom: () => makeRoom(),
      snake: [{ x: 10, y: 10 }],
      currentRoomId: '0,0,0',
      snakeDirection: { x: 0, y: 1 },
    });

    const positions = manager
      .getEnemiesInRoom('0,0,0')
      .map((enemy) => `${enemy.position.x},${enemy.position.y}`);
    expect(new Set(positions).size).toBe(positions.length);
  });

  it('does not allow non-humanoid sharks to be eaten', () => {
    const manager = new EnemyManager(defaultGameConfig.grid, () => 0);
    manager.ensureEnemy('0,0,0', makeRoom('sunken-ocean'), []);
    const shark = manager.getEnemiesInRoom('0,0,0')[0]!;

    const result = manager.consumeEnemyAt('0,0,0', shark.position);

    expect(result.eaten).toBe(false);
    expect(manager.getEnemiesInRoom('0,0,0')).toHaveLength(1);
  });
});
