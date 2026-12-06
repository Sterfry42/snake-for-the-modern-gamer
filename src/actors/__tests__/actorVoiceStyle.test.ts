import { describe, expect, it } from 'vitest';
import { createActorFromEnemy } from '../actorFactory.js';
import { actorCanSpeakNow } from '../actorSpeech.js';
import { pickFreshVoice } from '../voice/actorVoiceStyle.js';

describe('enemy snake actors and speech selection', () => {
  it('keeps rival snakes out of humanoid combat and speech', () => {
    const actor = createActorFromEnemy({
      enemyId: 'rival-snake-test',
      roomId: '1,0,0',
      encounterKind: 'rival-snake',
    });
    expect(actor.species).toBe('snake');
    expect(actor.combat?.weapons).toEqual([]);
    expect(actor.brainId).toBe('none');
    expect(actorCanSpeakNow(actor)).toBe(false);
  });

  it('prefers alternatives not recently heard', () => {
    expect(pickFreshVoice(['a', 'b', 'c'], ['a', 'b'], () => 0)).toBe('c');
    expect(pickFreshVoice(['a'], ['a'], () => 0)).toBe('a');
  });
});
