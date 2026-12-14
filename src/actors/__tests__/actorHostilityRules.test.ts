import { describe, expect, it } from 'vitest';
import { ActorSystem } from '../actorSystem.js';
import {
  actorCanBeEatenByChoice,
  actorCanBeEatenOnContact,
  actorIsHostileToPlayer,
} from '../actorSpeech.js';
import { buildActorInteractionMenu } from '../actorInteractions.js';
import type { Actor } from '../actorTypes.js';

function resident(): Actor {
  return new ActorSystem().registry.ensureTownResidentActor({
    residentId: 'rules-test',
    name: 'Rules Test',
    role: 'resident',
    townId: 'test',
    currentRoomId: '0,0,0',
  });
}

describe('Actor hostility is independent of detection and disposition', () => {
  it('allows contact consumption but not interaction for an unaware enemy', () => {
    const actor: Actor = { ...resident(), hostility: 'hostile' };
    expect(actorCanBeEatenOnContact(actor)).toBe(true);
    expect(buildActorInteractionMenu(actor).options).toEqual([]);
  });
  it('does not turn resentment or a fight with somebody else into hostility', () => {
    const actor: Actor = {
      ...resident(),
      hostility: 'suspicious',
      goal: { kind: 'attackActor', priority: 75, targetActorId: 'other-person' },
    };
    expect(actorIsHostileToPlayer(actor)).toBe(false);
    expect(actorCanBeEatenOnContact(actor)).toBe(false);
    expect(
      buildActorInteractionMenu(actor).options.some(
        (option) => option.id === 'parley' && option.enabled,
      ),
    ).toBe(false);
    expect(
      buildActorInteractionMenu({ ...actor, mood: { ...actor.mood, anger: 90 } }).options.some(
        (option) => option.id === 'apologize',
      ),
    ).toBe(false);
  });
  it('keeps frontier bandits hostile unless an explicit ceasefire exists', () => {
    const bandit: Actor = {
      ...resident(),
      role: 'bandit',
      hostility: 'neutral',
      flags: { frontierParty: 'test' },
    };
    expect(actorIsHostileToPlayer(bandit)).toBe(true);
    expect(
      actorIsHostileToPlayer({
        ...bandit,
        playerHostility: { state: 'neutral', reason: 'spared' },
      }),
    ).toBe(false);
    expect(actorIsHostileToPlayer({ ...bandit, hostility: 'surrendering' })).toBe(false);
  });
  it('allows deliberate consumption after surrender, never contact consumption', () => {
    const actor: Actor = {
      ...resident(),
      hostility: 'surrendering',
      playerHostility: { state: 'hostile', reason: 'old-conflict' },
    };
    expect(actorCanBeEatenOnContact(actor)).toBe(false);
    expect(actorCanBeEatenByChoice(actor)).toBe(true);
    expect(
      buildActorInteractionMenu(actor).options.some(
        (option) => option.id === 'eat' && option.enabled,
      ),
    ).toBe(true);
  });
  it('does not allow a dead, downed, or physically inedible Actor to be eaten on contact', () => {
    const actor = resident();
    expect(
      actorCanBeEatenOnContact({
        ...actor,
        hostility: 'hostile',
        health: { current: 0, max: 3, state: 'dead' },
      }),
    ).toBe(false);
    expect(
      actorCanBeEatenOnContact({
        ...actor,
        hostility: 'hostile',
        health: { current: 0, max: 3, state: 'downed' },
      }),
    ).toBe(false);
    expect(
      actorCanBeEatenOnContact({
        ...actor,
        hostility: 'hostile',
        combat: { ...actor.combat!, canBeEatenWhenHostile: false },
      }),
    ).toBe(false);
  });
});

describe('Actor physical state survives social and combat registration', () => {
  it('does not let a relationship stage change a wounded resident into a hostile or dead one', () => {
    const system = new ActorSystem();
    const actor = system.registry.ensureTownResidentActor({
      residentId: 'r',
      name: 'R',
      role: 'resident',
      townId: 'test',
      currentRoomId: '0,0,0',
    });
    system.registry.update(actor.id, (current) => ({
      ...current,
      health: { current: 1, max: 3, state: 'wounded' },
    }));
    for (const stage of ['hostile', 'murderous', 'dead'] as const) {
      const result = system.registry.ensureRelationshipActor({
        actorId: actor.id,
        relationshipId: 'r',
        displayName: 'R',
        species: 'human',
        stage,
      });
      expect(result.health).toEqual({ current: 1, max: 3, state: 'wounded' });
      expect(actorIsHostileToPlayer(result)).toBe(false);
    }
  });
  it('does not let combat registration heal or reclassify an existing Actor', () => {
    const system = new ActorSystem();
    const actor = system.registry.ensureTownResidentActor({
      residentId: 'r',
      name: 'R',
      role: 'resident',
      townId: 'test',
      currentRoomId: '0,0,0',
    });
    system.registry.update(actor.id, (current) => ({
      ...current,
      health: { current: 1, max: 3, state: 'wounded' },
    }));
    const result = system.registry.ensureEnemyActor({
      actorId: actor.id,
      enemyId: 'npc-hostile:r',
      roomId: '0,0,0',
      encounterKind: 'npc-hostile',
      currentHearts: 3,
      maxHearts: 3,
    });
    expect(result.id).toBe(actor.id);
    expect(result.role).toBe('resident');
    expect(result.health?.current).toBe(1);
    expect(actorIsHostileToPlayer(result)).toBe(false);
  });
});

describe('goal commitments', () => {
  it('finishes a buried encounter without cancelling the fight', () => {
    const system = new ActorSystem();
    const actor = system.registry.ensureTownResidentActor({
      residentId: 'goal',
      name: 'Goal',
      role: 'resident',
      townId: 'test',
      currentRoomId: '0,0,0',
    });
    system.requestGoal(
      actor.id,
      { kind: 'seekPlayer', priority: 55, reason: 'wanderer-encounter' },
      { interrupt: true },
    );
    system.requestGoal(
      actor.id,
      { kind: 'attackActor', priority: 85, reason: 'defense', targetActorId: 'enemy' },
      { interrupt: true },
    );
    system.registry.completeGoal(actor.id, 'wanderer-encounter');
    expect(system.getActor(actor.id)?.goal?.kind).toBe('attackActor');
    system.registry.completeGoal(actor.id, 'defense');
    expect(system.getActor(actor.id)?.goal?.kind).toBe('wander');
  });
  it('does not let a low priority replacement override combat', () => {
    const system = new ActorSystem();
    const actor = system.registry.ensureTownResidentActor({
      residentId: 'goal',
      name: 'Goal',
      role: 'resident',
      townId: 'test',
      currentRoomId: '0,0,0',
    });
    system.requestGoal(actor.id, { kind: 'attackActor', priority: 85, reason: 'combat' });
    system.requestGoal(
      actor.id,
      { kind: 'wander', priority: 4, reason: 'routine' },
      { replaceLowerPriority: true },
    );
    expect(system.getActor(actor.id)?.goal?.reason).toBe('combat');
  });
});
