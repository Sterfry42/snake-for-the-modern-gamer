import { describe, expect, it } from 'vitest';
import { createActorFromTownResident } from '../actorFactory.js';
import { actorViolenceReaction } from '../actorViolenceReaction.js';

const bandit = createActorFromTownResident({
  residentId: 'pat',
  name: 'Pat',
  role: 'bandit',
  factionId: 'bandits',
  townId: 'raid',
  currentRoomId: '0,0,0',
});
const goblin = createActorFromTownResident({
  residentId: 'goblin',
  name: 'Nibble',
  role: 'guard',
  factionId: 'goblin-camps',
  townId: 'camp',
  currentRoomId: '0,0,0',
});

describe('witnessed allied violence', () => {
  it('retaliates against harm to allies, not unrelated enemies', () => {
    expect(actorViolenceReaction(goblin, [{ ...goblin, id: 'other' }])).toBe('retaliate');
    expect(actorViolenceReaction(goblin, [bandit])).toBeUndefined();
    expect(actorViolenceReaction(bandit, [{ ...bandit, id: 'other' }])).toBe('retaliate');
  });

  it('lets a cowardly combatant retreat or surrender as fear rises', () => {
    const witness = { ...bandit, personality: ['cowardly' as const] };
    expect(
      actorViolenceReaction({ ...witness, mood: { ...witness.mood, fear: 65 } }, [bandit]),
    ).toBe('flee');
    expect(
      actorViolenceReaction({ ...witness, mood: { ...witness.mood, fear: 90 } }, [bandit]),
    ).toBe('surrender');
  });

  it('does not reactivate surrendered or dead witnesses', () => {
    expect(
      actorViolenceReaction({ ...bandit, hostility: 'surrendering' }, [bandit]),
    ).toBeUndefined();
    expect(actorViolenceReaction({ ...bandit, hostility: 'dead' }, [bandit])).toBeUndefined();
  });
});

it('treats an armed legacy goblin combat body as a fighter, not a merchant', () => {
  const witness = {
    ...goblin,
    role: 'goblinMerchant' as const,
    flags: { ...goblin.flags, source: 'enemy' },
  };
  expect(actorViolenceReaction(witness, [{ ...goblin, id: 'ally' }])).toBe('retaliate');
  expect(
    actorViolenceReaction({ ...witness, mood: { ...witness.mood, fear: 100 } }, [goblin]),
  ).toBe('surrender');
});
