import { describe, expect, it } from 'vitest';
import { ActorSystem } from '../actorSystem.js';
import { actorCanBeEatenByChoice, actorCanBeEatenOnContact, actorIsHostileToPlayer } from '../actorSpeech.js';
import { buildActorInteractionMenu } from '../actorInteractions.js';
import type { Actor } from '../actorTypes.js';

function resident(): Actor {
  return new ActorSystem().registry.ensureTownResidentActor({
    residentId: 'rules-test', name: 'Rules Test', role: 'resident', townId: 'test',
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
    const actor: Actor = { ...resident(), hostility: 'suspicious',
      goal: { kind: 'attackActor', priority: 75, targetActorId: 'other-person' } };
    expect(actorIsHostileToPlayer(actor)).toBe(false);
    expect(actorCanBeEatenOnContact(actor)).toBe(false);
    expect(buildActorInteractionMenu(actor).options.some((option) => option.id === 'parley' && option.enabled)).toBe(true);
  });
  it('allows deliberate consumption after surrender, never contact consumption', () => {
    const actor: Actor = { ...resident(), hostility: 'surrendering',
      playerHostility: { state: 'hostile', reason: 'old-conflict' } };
    expect(actorCanBeEatenOnContact(actor)).toBe(false);
    expect(actorCanBeEatenByChoice(actor)).toBe(true);
    expect(buildActorInteractionMenu(actor).options.some((option) => option.id === 'eat' && option.enabled)).toBe(true);
  });
  it('does not allow a dead, downed, or physically inedible Actor to be eaten on contact', () => {
    const actor = resident();
    expect(actorCanBeEatenOnContact({ ...actor, hostility: 'hostile', health: { current: 0, max: 3, state: 'dead' } })).toBe(false);
    expect(actorCanBeEatenOnContact({ ...actor, hostility: 'hostile', health: { current: 0, max: 3, state: 'downed' } })).toBe(false);
    expect(actorCanBeEatenOnContact({ ...actor, hostility: 'hostile', combat: { ...actor.combat!, canBeEatenWhenHostile: false } })).toBe(false);
  });
});
