import { describe, expect, it } from 'vitest';
import { advanceDateSession, dateEvent, DATE_VENUES, startDateSession } from './dateSession.js';
import { FLIRT_QUESTIONS, quickFlirtEvent } from './quickFlirt.js';
import type { RelationshipPersonality } from './relationshipTypes.js';

type Session = ReturnType<typeof startDateSession>;
function choose(session: Session, label: string) {
  const page = dateEvent(session).pages.find((page) => page.actions);
  const action = page?.actions?.find((entry) => entry.label === label);
  if (!action) throw new Error(`Missing action: ${label}`);
  const result = advanceDateSession(session, action.id);
  if (!result) throw new Error('Offered action was rejected');
  return result;
}

describe('branching dates', () => {
  it('lets a pleasant fair activity lead to the unwelcome acquaintance', () => {
    const date = startDateSession(1, 'fair', 'hungry', 'dating');
    expect(choose(date, 'Funnel Cake').result).toBeUndefined();
    expect(date.backdrop).toBe('cake');
    expect(date.node).toBe('enemy');
    expect(choose(date, 'Excuse Your Date').result).toBeUndefined();
    expect(choose(date, 'Ask for a Kiss').result).toMatchObject({ targetTier: 'loved' });
    expect(date.ended).toBe(true);
  });

  it('rejects a replayed or other-date choice without changing chemistry', () => {
    const date = startDateSession(2, 'fair', 'sharp', 'dating');
    const previous = dateEvent(date).pages[0]?.actions?.[0]?.id;
    expect(previous).toBeDefined();
    expect(advanceDateSession(date, 'branch-date-99-0-0')).toBeUndefined();
    choose(date, 'Ferris Wheel');
    const chemistry = date.chemistry;
    expect(advanceDateSession(date, previous!)).toBeUndefined();
    expect(date.chemistry).toBe(chemistry);
  });

  it('routes crime through the reusable chase or a personality refusal', () => {
    const sharp = startDateSession(3, 'fair', 'sharp', 'dating');
    const regal = startDateSession(4, 'fair', 'regal', 'dating');
    choose(sharp, 'Steal Someone’s Car');
    choose(regal, 'Steal Someone’s Car');
    expect(sharp.node).toBe('cops');
    expect(sharp.backdrop).toBe('road');
    expect(regal.node).toBe('refusal');
    expect(choose(regal, 'Do It Anyway').result?.targetTier).toBe('hated');
    const restaurant = startDateSession(5, 'restaurant', 'sharp', 'lover');
    choose(restaurant, 'The Cheapest Thing');
    choose(restaurant, 'Dine and Dash');
    expect(restaurant.node).toBe('cops');
  });

  it('lets offensive behavior end the date before the finale and cannot apply twice', () => {
    const date = startDateSession(6, 'fair', 'poetic', 'dating');
    choose(date, 'Ferris Wheel');
    choose(date, 'Leave Them There');
    expect(choose(date, 'Leave').result?.targetTier).toBe('hated');
    expect(advanceDateSession(date, 'branch-date-6-3-0')).toBeUndefined();
  });

  it('treats all venue starts as reachable and terminating', () => {
    for (const venue of Object.keys(DATE_VENUES) as Array<keyof typeof DATE_VENUES>) {
      const date = startDateSession(7, venue, 'deadpan', 'dating');
      for (let i = 0; i < 5 && !date.ended; i++) {
        const id = dateEvent(date).pages.find((page) => page.actions)?.actions?.[0]?.id;
        expect(id).toBeDefined();
        expect(advanceDateSession(date, id!)).toBeDefined();
      }
      expect(date.ended).toBe(true);
    }
  });

  it('does not reward a player for ending a good date early', () => {
    const date = startDateSession(8, 'fair', 'hungry', 'dating');
    choose(date, 'Funnel Cake');
    choose(date, 'Excuse Your Date');
    expect(choose(date, 'Leave').result?.targetTier).toBe('neutral');
  });
});

describe('quick flirting', () => {
  it('uses personality rather than the option order to evaluate pineapple', () => {
    const question = FLIRT_QUESTIONS.find((entry) => entry.id === 'pizza')!;
    const hungry = quickFlirtEvent(question, 'hungry', () => 0);
    const regal = quickFlirtEvent(question, 'regal', () => 0.9);
    expect(hungry.branchResults['branch-pizza-0']?.targetTier).toBe('loved');
    expect(regal.branchResults['branch-pizza-0']?.targetTier).toBe('hated');
  });

  it('offers fully specified answers for every personality and preserves scores when shuffled', () => {
    const personalities: RelationshipPersonality[] = [
      'poetic',
      'deadpan',
      'hungry',
      'regal',
      'sharp',
    ];
    for (const question of FLIRT_QUESTIONS) {
      for (const personality of personalities) {
        const first = quickFlirtEvent(question, personality, () => 0);
        const second = quickFlirtEvent(question, personality, () => 0.9);
        expect(first.branchResults).toEqual(second.branchResults);
        expect(Object.keys(first.branchResults)).toHaveLength(4);
        for (const action of first.pages[0]?.actions ?? []) {
          if (action.id === 'leave') continue;
          expect(first.branchResults[action.id]?.targetTier).toBeDefined();
        }
      }
    }
  });
});
