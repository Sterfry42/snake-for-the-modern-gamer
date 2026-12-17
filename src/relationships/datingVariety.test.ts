import { describe, expect, it } from 'vitest';
import { DatingVariety } from './datingVariety.js';
import { advanceDateSession, datePage, DATE_VENUES, startDateSession } from './dateSession.js';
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
    expect(datePage(date).line).toContain('fairground');
    expect(datePage(date).line).toContain('love');
    expect(pick('Ask for a Kiss')?.reaction.line).toContain('I insist');
  });
});

it('terminates every reachable choice path for every venue, personality and complication variant', () => {
  let endings = 0;
  const walk = (session: ReturnType<typeof startDateSession>, depth: number) => {
    expect(depth).toBeLessThan(6);
    const page = datePage(session);
    expect(page.actions!.length).toBeGreaterThan(1);
    for (const action of page.actions!) {
      const copy = { ...session, tags: [...session.tags], history: [...session.history] };
      const result = advanceDateSession(copy, action.id);
      expect(result).toBeDefined();
      if (result?.result) {
        expect(copy.ended).toBe(true);
        endings++;
      } else walk(copy, depth + 1);
    }
  };
  for (const venue of Object.keys(DATE_VENUES) as Array<keyof typeof DATE_VENUES>) {
    for (const personality of ['poetic', 'deadpan', 'hungry', 'regal', 'sharp'] as const) {
      for (const stage of ['dating', 'lover'] as const) {
        for (let variant = 0; variant < 3; variant++) {
          walk(
            startDateSession(
              1,
              venue,
              personality,
              stage,
              (nodes) => nodes[variant % nodes.length]!,
            ),
            0,
          );
        }
      }
    }
  }
  expect(endings).toBeGreaterThan(10000);
});
