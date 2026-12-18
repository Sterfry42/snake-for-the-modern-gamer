import { describe, expect, it } from 'vitest';
import { ActorRegistry } from '../actorRegistry.js';

describe('enemy snake actor identity', () => {
  it('moves the same actor between rooms and keeps a defeated snake dead', () => {
    const registry = new ActorRegistry();
    const args = {
      actorId: 'enemy:0,0,0:roaming-snake-1',
      enemyId: 'roaming-snake-1',
      roomId: '0,0,0',
      name: 'Wild Snake',
      encounterKind: 'roaming-snake' as const,
      currentHearts: 1,
      maxHearts: 1,
    };
    const initial = registry.ensureEnemyActor(args);
    expect(initial.species).toBe('snake');
    const moved = registry.ensureEnemyActor({ ...args, roomId: '1,0,0' });
    expect(moved.id).toBe(initial.id);
    expect(moved.currentRoomId).toBe('1,0,0');
    expect(registry.getByRoom('0,0,0').map((actor) => actor.id)).not.toContain(initial.id);
    expect(registry.getByRoom('1,0,0').map((actor) => actor.id)).toContain(initial.id);
    registry.update(initial.id, (actor) => ({
      ...actor,
      health: { current: 0, max: 1, state: 'dead' },
      hostility: 'dead',
    }));
    expect(registry.ensureEnemyActor(args).health?.state).toBe('dead');
  });
});
