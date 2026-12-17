import { describe, expect, it } from 'vitest';
import { DatingVariety } from './datingVariety.js';
import {
  advanceDateSession,
  currentDateBeat,
  datePage,
  DATE_VENUES,
  startDateSession,
} from './dateSession.js';
import { MAX_DATE_DECISIONS } from './datePacing.js';
import { personalities } from './dateCatalog.js';
import { FLIRT_QUESTIONS } from './quickFlirt.js';

describe('dating content rotation', () => {
  it('exhausts every eligible question before repeating, even with constant RNG', () => {
    const variety = new DatingVariety(() => 0);
    const draw = (player: string) => variety.pick(player, 'flirt', FLIRT_QUESTIONS, (q) => q.id).id;
    const firstCycle = FLIRT_QUESTIONS.map(() => draw('alice'));
    expect(new Set(firstCycle).size).toBe(FLIRT_QUESTIONS.length);
    expect(draw('bob')).toBe(firstCycle[0]);
    expect(FLIRT_QUESTIONS.map(() => draw('alice'))).toEqual(firstCycle);
  });

  it('uses every venue before revisiting one', () => {
    const variety = new DatingVariety(() => 0.9);
    const venues = Object.keys(DATE_VENUES);
    const draw = () => variety.pick('alice', 'venue', venues, (v) => v);
    expect(new Set(venues.map(draw)).size).toBe(venues.length);
  });

  it('rotates the actual complication of the same activity, not just the venue', () => {
    const variety = new DatingVariety(() => 0);
    const results = Array.from({ length: 6 }, (_, i) => {
      const date = startDateSession(i, 'fair', 'poetic', 'dating', (nodes) =>
        variety.pick('alice', 'beat', nodes, (node) => node),
      );
      const action = datePage(date).actions?.find((action) => action.label === 'Ferris Wheel');
      expect(advanceDateSession(date, action!.id)).toBeDefined();
      return date.node;
    });
    expect(new Set(results.slice(0, 3))).toEqual(new Set(['enemy', 'heights', 'prize']));
    expect(results.slice(3)).toEqual(results.slice(0, 3));
  });

  it('can reach a longer authored branch and uses a venue-specific farewell', () => {
    const date = startDateSession(10, 'fair', 'regal', 'lover', (nodes) =>
      nodes.includes('prize') ? 'prize' : nodes[0]!,
    );
    const pick = (label: string) =>
      advanceDateSession(date, datePage(date).actions!.find((a) => a.label === label)!.id);
    pick('Funnel Cake');
    pick('Win It for Them');
    expect(date.node).toBe('photograph');
    pick('Pull Your Date Close');
    while (date.node !== 'final') {
      if (date.node === 'afterhours') pick('Call It a Lovely Evening');
      else {
        const options = currentDateBeat(date).options;
        pick(options.reduce((a, b) => (a.scores[3] >= b.scores[3] ? a : b)).label);
      }
      expect(date.turn).toBeLessThan(MAX_DATE_DECISIONS);
    }
    expect(datePage(date).line).toContain('fairground');
    expect(datePage(date).line).toContain('love');
    expect(pick('Ask for a Kiss')?.reaction.line).toContain('I insist');
  });
});

it('exercises varied full dates across all venues, personalities and stages without repetition or dead ends', () => {
  let completed = 0;
  let multiEvent = 0;
  let longest = 0;
  // Deterministic samples rather than exponential enumeration: the extended graph has millions
  // of exact paths. Cover every venue/personality/stage plus both excellent and mixed choices.
  for (const venue of Object.keys(DATE_VENUES) as Array<keyof typeof DATE_VENUES>) {
    for (const personality of personalities) {
      for (const stage of ['dating', 'lover'] as const) {
        for (let variant = 0; variant < 36; variant++) {
          let rng = variant + 1;
          const draw = (max: number) => {
            rng = (Math.imul(rng, 1664525) + 1013904223) >>> 0;
            return rng % max;
          };
          const session = startDateSession(
            variant,
            venue,
            personality,
            stage,
            (nodes) => nodes[draw(nodes.length)]!,
          );
          while (!session.ended && session.turn < MAX_DATE_DECISIONS) {
            const page = datePage(session);
            expect(page.actions!.length).toBeGreaterThan(1);
            const options = currentDateBeat(session).options;
            const idx = personalities.indexOf(personality);
            const best = options.reduce((a, b) => (a.scores[idx]! >= b.scores[idx]! ? a : b));
            const action =
              variant % 3 === 0
                ? page.actions!.find((a) => a.label === best.label)!
                : page.actions![draw(page.actions!.length - (variant % 3 === 1 ? 1 : 0))]!;
            expect(advanceDateSession(session, action.id)).toBeDefined();
          }
          expect(session.ended).toBe(true);
          expect(new Set(session.completedEvents).size).toBe(session.completedEvents.length);
          expect(session.turn).toBeLessThanOrEqual(MAX_DATE_DECISIONS);
          completed++;
          if (session.turn >= 5) multiEvent++;
          longest = Math.max(longest, session.turn);
        }
      }
    }
  }
  expect(completed).toBe(3600);
  expect(multiEvent).toBeGreaterThan(1500);
  expect(longest).toBeGreaterThanOrEqual(9);
});
