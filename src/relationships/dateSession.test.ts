import { describe, expect, it } from 'vitest';
import {
  advanceDateSession,
  currentDateBeat,
  dateEvent,
  DATE_VENUES,
  startDateSession,
} from './dateSession.js';
import { FLIRT_QUESTIONS, quickFlirtEvent } from './quickFlirt.js';
import { MAX_DATE_DECISIONS } from './datePacing.js';
import { personalities } from './dateCatalog.js';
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
    expect(date.backdrop).toBe('fair');
    expect(date.node).toBe('enemy');
    expect(choose(date, 'Excuse Your Date').result).toBeUndefined();
    while (date.node !== 'final') {
      if (date.node === 'afterhours') choose(date, 'Call It a Lovely Evening');
      else {
        const options = currentDateBeat(date).options;
        const scoreIndex = personalities.indexOf(date.personality);
        const best = options.reduce((a, b) =>
          a.scores[scoreIndex]! >= b.scores[scoreIndex]! ? a : b,
        );
        choose(date, best.label);
      }
      expect(date.turn).toBeLessThan(MAX_DATE_DECISIONS);
    }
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
    while (restaurant.node !== 'bill') {
      choose(restaurant, currentDateBeat(restaurant).options[0]!.label);
      expect(restaurant.turn).toBeLessThan(MAX_DATE_DECISIONS);
    }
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
      for (let i = 0; i < MAX_DATE_DECISIONS && !date.ended; i++) {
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

describe('full evening pacing', () => {
  it('plays multiple events before closing and lets a smitten date extend only once', () => {
    const date = startDateSession(100, 'fair', 'poetic', 'dating', (nodes) => nodes[0]!);
    choose(date, 'Funnel Cake');
    choose(date, 'Excuse Your Date');
    while (date.node !== 'afterhours') {
      expect(date.node).not.toBe('final');
      const options = currentDateBeat(date).options;
      const best = options.reduce((a, b) => (a.scores[0] >= b.scores[0] ? a : b));
      choose(date, best.label);
      expect(date.turn).toBeLessThan(9);
    }
    expect(date.completedEvents.filter((node) => node !== 'start')).toHaveLength(5);
    const before = date.chemistry;
    choose(date, 'Take a Walk Under the Stars');
    expect(date.chemistry).toBe(before);
    expect(date.backdrop).toBe('nightwalk');
    expect(date.node).toBe('nightwalk');
    choose(date, 'Walk Close Together');
    expect(['moonlight', 'lasttrain', 'nightmarket']).toContain(date.node);
    choose(date, currentDateBeat(date).options[0]!.label);
    expect(date.node).toBe('final');
    expect(choose(date, 'Ask for a Kiss').result?.targetTier).toBe('loved');
    expect(date.completedEvents.filter((id) => id === 'afterhours')).toHaveLength(1);
  });

  it('can politely decline an extension without losing chemistry', () => {
    const date = startDateSession(101, 'fair', 'poetic', 'lover', (nodes) => nodes[0]!);
    date.node = 'afterhours';
    date.chemistry = 6;
    date.rawChemistry = 12;
    date.scoredTurns = 6;
    choose(date, 'Call It a Lovely Evening');
    expect(date.chemistry).toBe(6);
    expect(date.node).toBe('final');
    expect(date.extended).toBe(false);
  });

  it('does not inflate the score for a long series of mildly positive decisions', () => {
    const date = startDateSession(102, 'museum', 'poetic', 'dating');
    date.node = 'final';
    date.rawChemistry = 6;
    date.scoredTurns = 6;
    date.chemistry = 3;
    expect(choose(date, 'Say Goodnight').result?.targetTier).toBe('liked');
  });

  it('ends a disastrous choice even after a good evening', () => {
    const date = startDateSession(103, 'fair', 'poetic', 'dating');
    date.node = 'enemy';
    date.rawChemistry = 16;
    date.scoredTurns = 5;
    date.chemistry = 10;
    expect(choose(date, 'Eat the Person').result?.targetTier).toBe('hated');
    expect(date.ended).toBe(true);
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
