import { describe, expect, it } from 'vitest';
import { BossManager } from '../boss.js';

describe('shared boss damage', () => {
  const grid = { cols: 16, rows: 12, cell: 24 };

  it('damages and removes Freak Dennis through ordinary attacks', () => {
    const manager = new BossManager(grid, () => 0.5);
    manager.spawnBoss('0,0,0', 'freak-dennis');
    const boss = manager.getBossesInRoom('0,0,0')[0]!;
    expect(manager.damageBoss(boss.id, 20)).toEqual({ applied: 20, defeated: false });
    expect(boss.health).toBe(80);
    expect(manager.damageBoss(boss.id, 100)).toEqual({ applied: 80, defeated: true });
    expect(manager.hasBoss(boss.id)).toBe(false);
  });

  it('does not bypass a phase boss vulnerability window', () => {
    const manager = new BossManager(grid, () => 0.5);
    manager.spawnJasonStatham('0,0,0');
    const boss = manager.getBossesInRoom('0,0,0')[0]!;
    expect(manager.damageBoss(boss.id, 20)).toEqual({ applied: 0, defeated: false });
    boss.jasonPhase = 'vulnerable';
    expect(manager.damageBoss(boss.id, 20)).toEqual({ applied: 20, defeated: false });
    expect(manager.damageBoss(boss.id, 80)).toEqual({ applied: 80, defeated: true });
    expect(boss.jasonPhase).toBe('defeated');
  });
});
