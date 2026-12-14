import { describe, expect, it } from 'vitest';
import { ActorRegistry } from '../actors/actorRegistry.js';
import type { Actor, ActorMemory } from '../actors/actorTypes.js';
import { canShareMemoryWith, chooseShareableMemory } from '../actors/actorBrains.js';
import {
  ambientCampfire,
  campMeal,
  campEat,
  campRest,
  personalReport,
  canHearPersonalReport,
  makePersonalReportMemory,
  opinionAfterReport,
  reportKey,
  creditPersonalExperience,
  takeActorItem,
  recoverAtFrontierCamp,
} from './encounterSocial.js';

function person(id: string): Actor {
  return new ActorRegistry().ensureWandererActor({
    actorId: id,
    encounterId: 'test',
    displayName: id,
    personality: ['kind'],
    roomId: '0,0,0',
  });
}
const aid: ActorMemory = {
  id: 'aid',
  type: 'player-aid',
  summary: 'Helped',
  source: 'personal',
  intensity: 70,
  tags: ['help'],
  targetActorIds: ['player-a'],
};

describe('camp inventory and recovery', () => {
  it('exposes a fire only for a living active camp in its actual room', () => {
    const actor: Actor = {
      ...person('A'),
      presence: { roomId: '0,0,0', position: { x: 3, y: 3 }, materialized: true },
      flags: {
        ambientKind: 'camp',
        ambientEncounterId: 'camp:1',
        ambientCampPhase: 1,
        ambientCampfire: { x: 4, y: 3 },
      },
    };
    expect(ambientCampfire(actor, '0,0,0')).toEqual({ x: 4, y: 3 });
    expect(ambientCampfire(actor, '1,0,0')).toBeUndefined();
    expect(
      ambientCampfire({ ...actor, flags: { ...actor.flags, ambientCampPhase: 0 } }, '0,0,0'),
    ).toBeUndefined();
    expect(
      ambientCampfire(
        { ...actor, flags: { ...actor.flags, ambientEncounterId: undefined } },
        '0,0,0',
      ),
    ).toBeUndefined();
    expect(
      ambientCampfire({ ...actor, health: { current: 0, max: 3, state: 'dead' } }, '0,0,0'),
    ).toBeUndefined();
  });
  it('cooks and eats existing food without creating repeat meals', () => {
    const actor = { ...person('A'), inventory: { 'raw-meat': 1 } };
    const meal = campMeal(actor);
    expect(meal.inventory?.['raw-meat']).toBe(0);
    expect(meal.inventory?.['cooked-meat']).toBe(1);
    expect(campMeal(meal)).toBe(meal);
    const fed = campEat(meal);
    expect(fed.inventory?.['cooked-meat']).toBe(0);
    expect(fed.needs.food).toBeLessThan(actor.needs.food);
    expect(campEat(fed)).toBe(fed);
  });
  it('rest heals one heart but never revives dead or downed actors', () => {
    const actor: Actor = { ...person('A'), health: { current: 2, max: 3, state: 'wounded' } };
    expect(campRest(actor).health).toEqual({ current: 3, max: 3, state: 'healthy' });
    expect(campRest(campRest(actor)).health?.current).toBe(3);
    for (const state of ['dead', 'downed'] as const) {
      const incapacitated: Actor = { ...actor, health: { current: 0, max: 3, state } };
      expect(campRest(incapacitated)).toBe(incapacitated);
    }
  });
});

describe('personal gossip', () => {
  it('retains origin and subject through three hops without claiming firsthand knowledge', () => {
    const a = person('A');
    const b = person('B');
    const c = person('C');
    const d = person('D');
    a.relationships = [{ actorId: b.id, relationship: 'friend', strength: 60 }];
    b.relationships = [{ actorId: c.id, relationship: 'friend', strength: 60 }];
    c.relationships = [{ actorId: d.id, relationship: 'family', strength: 60 }];
    const first = personalReport(a, aid)!;
    expect(canHearPersonalReport(a, b, first)).toBe(true);
    const heard = makePersonalReportMemory(first, '0,0,0', 1);
    expect(heard.source).toBe('heard');
    expect(heard.targetActorIds).toEqual(['player-a']);
    b.memory = [heard];
    expect(canHearPersonalReport(a, b, first)).toBe(false);
    const second = personalReport(b, heard)!;
    expect(second.originId).toBe(a.id);
    expect(reportKey(second)).toBe(reportKey(first));
    expect(canHearPersonalReport(b, a, second)).toBe(false);
    expect(canHearPersonalReport(b, c, second)).toBe(true);
    const third = personalReport(c, makePersonalReportMemory(second, '1,0,0', 2))!;
    expect(canHearPersonalReport(c, d, third)).toBe(true);
    expect(personalReport(d, makePersonalReportMemory(third, '2,0,0', 3))).toBeUndefined();
  });
  it('does not fabricate attribution for old or ambiguous memories', () => {
    const actor = person('A');
    expect(personalReport(actor, { ...aid, targetActorIds: undefined })).toBeUndefined();
    expect(personalReport(actor, { ...aid, targetActorIds: ['one', 'two'] })).toBeUndefined();
    expect(personalReport(actor, { ...aid, source: 'heard' })).toBeUndefined();
  });
  it('selects an older unheard report instead of repeatedly offering the newest story', () => {
    const a = person('A');
    const b = person('B');
    a.relationships = [{ actorId: b.id, relationship: 'friend', strength: 60 }];
    const travel: ActorMemory = { ...aid, id: 'travel', type: 'shared-travel' };
    a.memory = [travel, aid];
    b.memory = [makePersonalReportMemory(personalReport(a, aid)!, '0,0,0', 1)];
    expect(chooseShareableMemory(a, (memory) => canShareMemoryWith(a, b, memory))).toBe(travel);
    expect(
      canHearPersonalReport({ ...a, flags: { dead: true } }, b, personalReport(a, travel)!),
    ).toBe(false);
    expect(
      canHearPersonalReport(a, { ...b, flags: { eaten: true } }, personalReport(a, travel)!),
    ).toBe(false);
    expect(personalReport(b, { ...b.memory[0]!, source: 'personal' })).toBeUndefined();
  });

  it('does not repeat opinion gains when the report has been evicted from memory', () => {
    const a = person('A');
    const b = person('B');
    a.relationships = [{ actorId: b.id, relationship: 'friend', strength: 70 }];
    const report = personalReport(a, aid)!;
    b.flags.personalReportsHeard = [reportKey(report)];
    expect(canHearPersonalReport(a, b, report)).toBe(false);
    const opinion = opinionAfterReport(b, report);
    expect(opinion.targetId).toBe('player-a');
    expect(opinion.trust).toBe(6);
    expect(b.opinions['player-b']).toBeUndefined();
  });
});

describe('durable experiences and possessions', () => {
  it('preserves previous gossip while crediting actual assistance', () => {
    const actor = person('A');
    const prior = {
      targetId: 'player-a',
      trust: 12,
      affection: 3,
      respect: 5,
      fear: 0,
      resentment: 7,
      attraction: 0,
      debt: 2,
    };
    const next = creditPersonalExperience(
      { ...actor, opinions: { 'player-a': prior } },
      'player-a',
      20,
      15,
    );
    expect(next.opinions['player-a']).toEqual({ ...prior, trust: 32, affection: 18, respect: 15 });
    expect(actor.opinions['player-a']).toBeUndefined();
  });
  it('consumes inventory only once and rejects invalid amounts', () => {
    const actor = { ...person('A'), inventory: { 'healing-potion': 1 } };
    expect(takeActorItem(actor, 'healing-potion', 2)).toBeUndefined();
    expect(takeActorItem(actor, 'healing-potion', -1)).toBeUndefined();
    const next = takeActorItem(actor, 'healing-potion')!;
    expect(takeActorItem(next, 'healing-potion')).toBeUndefined();
    expect(actor.inventory['healing-potion']).toBe(1);
  });
});

describe('frontier camp recovery', () => {
  it('consumes actual rations and only rests once per night', () => {
    const actor: Actor = {
      ...person('camp'),
      goal: { kind: 'sleep', reason: 'frontier-camp', priority: 35 },
      activity: { kind: 'sleeping', source: 'schedule' },
      health: { current: 1, max: 3, state: 'wounded' },
      inventory: { 'raw-meat': 2 },
      needs: { ...person('camp').needs, food: 65, rest: 70 },
    };
    const rested = recoverAtFrontierCamp(actor, 4, false);
    expect(rested.inventory?.['raw-meat']).toBe(1);
    expect(rested.health?.current).toBe(2);
    expect(recoverAtFrontierCamp(rested, 4, false)).toBe(rested);
    expect(recoverAtFrontierCamp(actor, 4, true).health?.current).toBe(1);
  });
});
