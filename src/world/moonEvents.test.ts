import { describe, expect, it } from 'vitest';
import { ActorSystem } from '../actors/actorSystem.js';
import { actorIsHostileToPlayer } from '../actors/actorSpeech.js';
import { createDefaultAtmosphereState } from './atmosphereSystem.js';
import {
  activeMoon,
  canFrenzy,
  resistsFrenzyAgainstPlayer,
  spellMoonMultiplier,
  rememberBloodMoon,
} from './moonEvents.js';
import type { AtmosphereState } from './atmosphereTypes.js';

describe('moon events', () => {
  it('amplifies direct spell damage only during an arcane night', () => {
    const state: AtmosphereState = {
      ...createDefaultAtmosphereState(),
      dayPhase: 'night',
      skyEvent: { current: 'arcaneMoon', intensity: 1, seed: 42, remainingPhaseTicks: 1 },
    };
    expect(activeMoon(state)).toBe('arcaneMoon');
    expect(spellMoonMultiplier(state)).toBe(2);
    expect(spellMoonMultiplier({ ...state, dayPhase: 'dawn' })).toBe(1);
  });
  it('frenzy hostility is temporary and player-specific', () => {
    const actor = new ActorSystem().registry.ensureTownResidentActor({
      residentId: 'moon',
      name: 'Moon Test',
      role: 'resident',
      townId: 'test',
      currentRoomId: '0,0,0',
    });
    expect(actorIsHostileToPlayer(actor)).toBe(false);
    const frenzied = {
      ...actor,
      flags: { ...actor.flags, bloodMoonFrenzy: 42, bloodMoonTargetPlayer: 'alice' },
    };
    expect(actorIsHostileToPlayer(frenzied, 'alice')).toBe(true);
    expect(actorIsHostileToPlayer(frenzied, 'bob')).toBe(false);
    expect(canFrenzy({ ...actor, health: { current: 0, max: 3, state: 'dead' } })).toBe(false);
    const trusted = {
      ...actor,
      opinions: {
        alice: {
          targetId: 'alice',
          trust: 90,
          affection: 80,
          resentment: 0,
          respect: 0,
          fear: 0,
          attraction: 0,
          debt: 0,
        },
      },
    };
    expect(resistsFrenzyAgainstPlayer(trusted, 'alice')).toBe(true);
    expect(resistsFrenzyAgainstPlayer(trusted, 'bob')).toBe(false);
    const event = { seed: 42, day: 12, roomId: '0,0,0' };
    const harmed = rememberBloodMoon(actor, event, 'harmed', 10, 'bob');
    const survived = rememberBloodMoon(harmed, event, 'survived', 11);
    expect(survived.memory.filter((m) => m.type === 'blood-moon')).toHaveLength(1);
    expect(survived.memory[survived.memory.length - 1]?.tags).toContain('blood-moon-harmed');
    expect(rememberBloodMoon(survived, event, 'survived', 12)).toBe(survived);
    expect(survived.memory[survived.memory.length - 1]?.tags).not.toContain('blood-moon-killed');
  });
});
