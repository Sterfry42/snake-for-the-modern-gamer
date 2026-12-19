import { describe, expect, it } from 'vitest';
import { createActorFromEnemy } from '../actorFactory.js';
import { buildActorInteractionMenu } from '../actorInteractions.js';
import { ActorRegistry } from '../actorRegistry.js';
import type { Actor } from '../actorTypes.js';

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

  it('gives a defeated rival snake no interaction menu, only its combat shell', () => {
    const rival = createActorFromEnemy({
      actorId: 'enemy:0,0,0:rival-snake-1',
      enemyId: 'rival-snake-1',
      roomId: '0,0,0',
      name: 'Rival Snake',
      encounterKind: 'rival-snake',
      currentHearts: 1,
      maxHearts: 1,
    });
    const defeated = {
      ...rival,
      health: { current: 0, max: 1, state: 'dead' as const },
      hostility: 'dead' as const,
      flags: { ...rival.flags, dead: true },
    };
    expect(buildActorInteractionMenu(defeated).options).toEqual([]);
    // A living rival is a hostile combat shell, not a talkable NPC either.
    expect(buildActorInteractionMenu(rival).options).toEqual([]);
  });

  it('canonicalizes a malformed human-shaped snake actor on save load', () => {
    const registry = new ActorRegistry();
    const malformed = createActorFromEnemy({
      actorId: 'enemy:0,0,0:roaming-snake-9',
      enemyId: 'roaming-snake-9',
      roomId: '0,0,0',
      name: 'Wild Snake',
      encounterKind: 'roaming-snake',
      currentHearts: 1,
      maxHearts: 1,
    });
    const malformedActor: Actor = {
      ...malformed,
      species: 'human',
      role: 'bandit',
      brainId: 'enemyRanged',
      schedule: { workPosition: { x: 1, y: 1 } },
      combat: {
        ...malformed.combat,
        armed: true,
        ranged: true,
        melee: true,
        canBeEatenWhenHostile: true,
        weapons: [],
        slashCooldown: 0,
        surrenderChance: 0.1,
      },
    };
    registry.loadSaveData({
      version: 1,
      actors: { [malformed.id]: malformedActor },
      knownActorIds: [],
      promotedActorIds: [],
      deadActorIds: [],
    });
    const loaded = registry.get(malformed.id);
    expect(loaded?.species).toBe('snake');
    expect(loaded?.role).toBe('animalPredator');
    expect(loaded?.brainId).toBe('none');
    expect(loaded?.schedule).toBeUndefined();
    expect(loaded?.combat?.armed).toBe(false);
  });
});
