import { describe, it, expect } from 'vitest';
import { MobManager, getMobColorHex, MOB_DEFINITIONS } from '../mobManager.js';
import { getMinecraftItem } from '../itemRegistry.js';

describe('Mob Manager', () => {
  it('restores mobs in every room with their identities and allocates distinct new ids', () => {
    const manager = new MobManager();
    manager.spawnMob('stale-room', 'cow', 0, 0);
    manager.restoreMobs([
      { id: 'mc_mob_2', type: 'zombie', roomId: 'room1', x: 2, y: 3, health: 7 },
      { id: 'mc_mob_1', type: 'cow', roomId: 'room2', x: 4, y: 5, health: 6 },
    ]);
    expect(manager.getMobsInRoom('stale-room')).toHaveLength(0);
    expect(manager.getAllMobs()).toHaveLength(2);
    expect(manager.getMobsInRoom('room1')[0]).toMatchObject({ id: 'mc_mob_2', health: 7 });
    expect(manager.getMobsInRoom('room2')[0]).toMatchObject({ id: 'mc_mob_1', health: 6 });
    const spawned = manager.spawnMob('room3', 'skeleton', 0, 0);
    expect(spawned.id).not.toBe('mc_mob_1');
    expect(spawned.id).not.toBe('mc_mob_2');
    expect(manager.getAllMobs()).toHaveLength(3);
  });
  it('should spawn a zombie mob', () => {
    const manager = new MobManager();
    manager.init();

    const mob = manager.spawnMob('room1', 'zombie', 10, 20);
    expect(mob).toBeDefined();
    expect(mob.type).toBe('zombie');
    expect(mob.health).toBe(20);
    expect(mob.maxHealth).toBe(20);
    expect(mob.ai).toBe('hostile');
    expect(mob.x).toBe(10);
    expect(mob.y).toBe(20);

    manager.destroy();
  });

  it('should spawn a cow mob', () => {
    const manager = new MobManager();
    manager.init();

    const mob = manager.spawnMob('room1', 'cow', 5, 5);
    expect(mob.type).toBe('cow');
    expect(mob.health).toBe(10);
    expect(mob.ai).toBe('passive');

    manager.destroy();
  });

  it('should return mobs in a room', () => {
    const manager = new MobManager();
    manager.init();

    manager.spawnMob('room1', 'zombie', 10, 10);
    manager.spawnMob('room1', 'cow', 20, 20);
    manager.spawnMob('room2', 'zombie', 30, 30);

    const room1Mobs = manager.getMobsInRoom('room1');
    expect(room1Mobs).toHaveLength(2);

    const room2Mobs = manager.getMobsInRoom('room2');
    expect(room2Mobs).toHaveLength(1);

    manager.destroy();
  });

  it('should despawn a mob', () => {
    const manager = new MobManager();
    manager.init();

    const mob = manager.spawnMob('room1', 'zombie', 10, 10);
    expect(manager.getMobCount()).toBe(1);

    manager.despawnMob(mob.id);
    expect(manager.getMobCount()).toBe(0);

    manager.destroy();
  });

  it('should handle mob drops', () => {
    const manager = new MobManager();
    manager.init();

    const mob = manager.spawnMob('room1', 'zombie', 10, 10);
    const drops: Array<{ itemId: string; count: number }> = [];

    manager.onMobDeath(mob.id, (itemId, count) => {
      const existing = drops.find((d) => d.itemId === itemId);
      if (existing) {
        existing.count += count;
      } else {
        drops.push({ itemId, count });
      }
    });

    expect(drops.length).toBeGreaterThan(0);
    manager.destroy();
  });

  it('should return mobs near a position', () => {
    const manager = new MobManager();
    manager.init();

    manager.spawnMob('room1', 'zombie', 10, 10);
    manager.spawnMob('room1', 'cow', 12, 11);
    manager.spawnMob('room1', 'creeper', 100, 100);

    const nearby = manager.getMobsNearPosition(10, 10, 'room1', 5);
    expect(nearby).toHaveLength(2);

    manager.destroy();
  });

  describe('spawnMobsForRoom', () => {
    it('should spawn hostile mobs when it is night', () => {
      const manager = new MobManager();
      manager.init();

      const gridSize = 20;
      const lightLevelAt = () => 0;

      manager.spawnMobsForRoom('room1', true, gridSize, gridSize, lightLevelAt, 10, 10, 10000);

      const mobs = manager.getMobsInRoom('room1');
      expect(mobs.length).toBeGreaterThan(0);
      expect(mobs.every((m) => m.ai === 'hostile')).toBe(true);

      manager.destroy();
    });

    it('should spawn passive mobs when it is day', () => {
      const manager = new MobManager();
      manager.init();

      const gridSize = 20;
      const lightLevelAt = () => 15;

      manager.spawnMobsForRoom('room1', false, gridSize, gridSize, lightLevelAt, 10, 10, 10000);

      const mobs = manager.getMobsInRoom('room1');
      expect(mobs.length).toBeGreaterThan(0);
      expect(mobs.every((m) => m.ai === 'passive')).toBe(true);

      manager.destroy();
    });

    it('should not spawn mobs in well-lit areas at night', () => {
      const manager = new MobManager();
      manager.init();

      const gridSize = 20;
      const lightLevelAt = () => 14;

      manager.spawnMobsForRoom('room1', true, gridSize, gridSize, lightLevelAt, 10, 10, 10000);

      const mobs = manager.getMobsInRoom('room1');
      expect(mobs.length).toBe(0);

      manager.destroy();
    });

    it('should respect the mob spawn interval', () => {
      const manager = new MobManager();
      manager.init();

      const gridSize = 20;
      const lightLevelAt = () => 0;

      manager.spawnMobsForRoom('room1', true, gridSize, gridSize, lightLevelAt, 10, 10, 10000);
      const firstCount = manager.getMobsInRoom('room1').length;

      manager.spawnMobsForRoom('room1', true, gridSize, gridSize, lightLevelAt, 10, 10, 10050);

      expect(manager.getMobsInRoom('room1').length).toBe(firstCount);

      manager.destroy();
    });

    it('spawns mobs inside the room world bounds, not room-local tiles', () => {
      const manager = new MobManager();
      manager.init();

      const lightLevelAt = () => 0;

      // Room '2,3' on a 32×24 grid owns world tiles x ∈ [64, 96), y ∈ [72, 96).
      manager.spawnMobsForRoom('2,3', true, 32, 24, lightLevelAt, 80, 84, 10000);

      const mobs = manager.getMobsInRoom('2,3');
      expect(mobs.length).toBeGreaterThan(0);
      for (const mob of mobs) {
        expect(mob.x).toBeGreaterThanOrEqual(64);
        expect(mob.x).toBeLessThan(96);
        expect(mob.y).toBeGreaterThanOrEqual(72);
        expect(mob.y).toBeLessThan(96);
      }

      manager.destroy();
    });

    it('treats non-coordinate room ids as the origin room instead of NaN', () => {
      const manager = new MobManager();
      manager.init();

      manager.spawnMobsForRoom('room1', true, 20, 20, () => 0, 10, 10, 10000);

      const mobs = manager.getMobsInRoom('room1');
      expect(mobs.length).toBeGreaterThan(0);
      for (const mob of mobs) {
        expect(Number.isFinite(mob.x)).toBe(true);
        expect(Number.isFinite(mob.y)).toBe(true);
        expect(mob.x).toBeGreaterThanOrEqual(0);
        expect(mob.x).toBeLessThan(20);
      }

      manager.destroy();
    });

    it('should despawn hostile mobs near player during day', () => {
      const manager = new MobManager();
      manager.init();

      manager.spawnMob('room1', 'zombie', 10, 10);
      manager.spawnMob('room1', 'cow', 20, 20);
      expect(manager.getMobCount()).toBe(2);

      let deathCount = 0;
      manager.despawnMobsNearPosition('room1', 10, 10, 5, (mobId) => {
        deathCount++;
        manager.despawnMob(mobId);
      });

      expect(deathCount).toBe(1);
      expect(manager.getMobCount()).toBe(1);

      manager.destroy();
    });

    it('should damage creeper and call death callback when health reaches 0', () => {
      const manager = new MobManager();
      manager.init();

      const creeper = manager.spawnMob('room1', 'creeper', 10, 10);
      let deathCalled = false;

      manager.damageMob(creeper.id, 20, (mobId) => {
        deathCalled = true;
        manager.despawnMob(mobId);
      });

      expect(deathCalled).toBe(true);
      expect(manager.getMob(creeper.id)).toBeUndefined();

      manager.destroy();
    });

    it('should trigger creeper explosion after fuse time when close to player', () => {
      const manager = new MobManager();
      manager.init();

      manager.spawnMob('room1', 'creeper', 10, 10);

      let explosionTriggered = false;

      // First tick - starts charging
      manager.tickMobs(
        100000,
        10,
        10,
        'room1',
        () => 0,
        () => {},
        () => {},
        () => {
          explosionTriggered = true;
        },
      );

      // Wait for fuse time (60 ticks)
      manager.tickMobs(
        100060,
        10,
        10,
        'room1',
        () => 0,
        () => {},
        () => {},
        () => {
          explosionTriggered = true;
        },
      );

      expect(explosionTriggered).toBe(true);

      manager.destroy();
    });
  });

  describe('getMobColorHex', () => {
    it('reads mob colors from the shared MOB_DEFINITIONS table', () => {
      expect(getMobColorHex('zombie')).toBe(0x2d5a1e);
      expect(getMobColorHex('cow')).toBe(0x8b5a2b);
    });
  });

  describe('drop tables', () => {
    it('pins every mob drop id to a real item in the registry', () => {
      // The zombie's 'armors' scrap drop is deliberate junk loot, not a typo
      // — but a future typo would evaporate silently at drop time, so pin
      // the whole table against the registry. The wise old snake has
      // cataloged every drop and finds no ghosts among them.
      for (const def of Object.values(MOB_DEFINITIONS)) {
        for (const drop of def.drops ?? []) {
          expect(getMinecraftItem(drop.itemId), `${def.id} drop '${drop.itemId}'`).toBeDefined();
        }
      }
    });
  });
});
