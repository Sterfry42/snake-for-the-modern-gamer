import { describe, expect, it } from 'vitest';
import { ActorRegistry } from '../actors/actorRegistry.js';
import {
  canPersonalVisit,
  dueNemesis,
  recordPersonalMeeting,
  reunionLine,
  snapshotPersonalDisposition,
} from './personalEncounters.js';

function makeActor() {
  const registry = new ActorRegistry();
  const actor = registry.ensureTownResidentActor({
    residentId: 'vera',
    name: 'Vera Quill',
    role: 'hunter',
    townId: 'test',
    currentRoomId: '0,0,0',
    homeRoomId: '0,0,0',
  });
  actor.knownToPlayer = true;
  actor.personality = ['kind'];
  actor.mood.trust = 60;
  actor.mood.affection = 60;
  return actor;
}

describe('personal encounter history', () => {
  it('does not count repeated talk in the same room and day as another meeting', () => {
    const first = recordPersonalMeeting(undefined, 1, '0,0,0', -25);
    const second = recordPersonalMeeting(first, 1, '0,0,0', 10);
    expect(second.meetings).toBe(1);
    expect(second.worstDisposition).toBe(-25);
    expect(recordPersonalMeeting(second, 2, '0,0,0', 10).meetings).toBe(2);
  });
  it('requires time before recalling a prior negative opinion', () => {
    const actor = makeActor();
    const previous = recordPersonalMeeting(undefined, 1, '0,0,0', -30);
    expect(reunionLine(previous, actor, 'player', 2)).toBeUndefined();
    const returned = snapshotPersonalDisposition(previous, -30);
    expect(reunionLine(returned, actor, 'player', 1)).toBeUndefined();
    expect(reunionLine(returned, actor, 'player', 2)).toContain('pegged wrong');
    actor.relationships = [{ actorId: 'spouse', relationship: 'spouse', strength: 90 }];
    expect(reunionLine(returned, actor, 'player', 2)).toContain('my spouse');
  });
  it('retains disposition changes even when the player leaves without talking', () => {
    const first = recordPersonalMeeting(undefined, 1, '0,0,0', 15);
    const snapshot = snapshotPersonalDisposition(first, -35);
    expect(snapshot.worstDisposition).toBe(-35);
    expect(snapshot.lastDay).toBe(1);
    expect(snapshot.meetings).toBe(1);
    expect(snapshot.departed).toBe(true);
  });
  it('gates reunions on absence, familiarity, location, life, and cooldown', () => {
    const actor = makeActor();
    const history = recordPersonalMeeting(
      recordPersonalMeeting(undefined, 1, '0,0,0', 30),
      2,
      '0,0,0',
      40,
    );
    expect(canPersonalVisit(actor, history, 'player', 3, '1,0,0')).toBe(false);
    expect(canPersonalVisit(actor, history, 'player', 4, '1,0,0')).toBe(true);
    expect(canPersonalVisit(actor, history, 'player', 4, '0,0,0')).toBe(false);
    expect(canPersonalVisit(actor, { ...history, lastVisitDay: 3 }, 'player', 4, '1,0,0')).toBe(
      false,
    );
    expect(
      canPersonalVisit({ ...actor, flags: { dead: true } }, history, 'player', 4, '1,0,0'),
    ).toBe(false);
  });
  it('picks the oldest eligible deadline rather than the newest entry', () => {
    const pending = [
      { actorId: 'late', dueDay: 8, phase: 'revenge' as const },
      { actorId: 'early', dueDay: 5, phase: 'resurrection' as const },
    ];
    expect(dueNemesis(pending, 4)).toBeUndefined();
    expect(dueNemesis(pending, 8)?.actorId).toBe('early');
    expect(dueNemesis([...pending, { ...pending[1]!, actorId: 'tie' }], 8)?.actorId).toBe('early');
  });
  it('keeps an explicitly retained eaten actor through save and revives that identity once', () => {
    const registry = new ActorRegistry();
    const actor = registry.ensureEnemyActor({
      actorId: 'bandit:test',
      enemyId: 'test',
      roomId: '0,0,0',
      name: 'Terry',
      currentHearts: 0,
      maxHearts: 3,
    });
    expect(registry.resurrectConsumedActor(actor.id)).toBeUndefined();
    registry.update(actor.id, (current) => ({
      ...current,
      thickness: 'medium',
      flags: { ...current.flags, eaten: true, dead: true, nemesisResurrectionPending: true },
    }));
    expect(registry.pruneDisposableDeadActors()).toBe(0);
    const loaded = new ActorRegistry();
    loaded.loadSaveData(registry.toSaveData());
    const revived = loaded.resurrectConsumedActor(actor.id);
    expect(revived?.id).toBe(actor.id);
    expect(revived?.displayName).toBe('Terry');
    expect(revived?.health?.current).toBe(3);
    expect(loaded.toSaveData().deadActorIds).not.toContain(actor.id);
    expect(loaded.resurrectConsumedActor(actor.id)).toBeUndefined();
  });
});
