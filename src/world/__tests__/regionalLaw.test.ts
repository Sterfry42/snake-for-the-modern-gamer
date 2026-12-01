import { describe, expect, it } from 'vitest';
import { applyTownCrime, clampWanted, createPhysicalHumanTown, type WantedLevel } from '../town.js';
import { formatWantedStars, getLawTier, resolveRegionalLawResponse } from '../regionalLaw.js';

function makeTown() {
  return createPhysicalHumanTown({
    biomeId: 'verdigris-basin',
    seed: 42,
    townId: 'a',
    districtRoomIds: {
      '0,0,0': 'townCenter',
      '1,0,0': 'marketStreet',
      '0,1,0': 'residentialStreet',
      '1,1,0': 'backAlley',
    },
    entranceRoomId: '0,0,0',
    exitRoomIds: ['1,1,0'],
  });
}

const roads = [
  ['a', 'b'],
  ['b', 'c'],
  ['c', 'd'],
  ['d', 'e'],
  ['b', 'a'],
] as const;

describe('six-star regional law', () => {
  it('starts ordinary witnessed crimes at one, escalates to six, and never overflows', () => {
    let town = makeTown();
    town = applyTownCrime(town, { kind: 'assault', witnessed: true, severity: 3, roomId: '0,0,0' });
    expect(town.wantedLevel).toBe(1);
    for (let i = 0; i < 9; i += 1) {
      town = applyTownCrime(town, { kind: 'theft', witnessed: true, severity: 1, roomId: '0,0,0' });
    }
    expect(town.wantedLevel).toBe(6);
    expect(clampWanted(99)).toBe(6);
    expect(formatWantedStars(6)).toBe('★★★★★★');
    expect(formatWantedStars(1)).toBe('★☆☆☆☆☆');
    expect(formatWantedStars(100)).toBe('★★★★★★');
    expect(formatWantedStars(-10)).toBe('☆☆☆☆☆☆');
  });

  it('keeps an unwitnessed crime as suspicion rather than confirmed wanted stars', () => {
    const town = applyTownCrime(makeTown(), {
      kind: 'assault',
      witnessed: false,
      severity: 2,
      roomId: '0,0,0',
    });
    expect(town.wantedLevel).toBe(0);
    expect(town.suspicion).toBeGreaterThan(0);
    expect(town.rumors).toHaveLength(1);
  });

  it('allows an exceptional first crime to skip stars', () => {
    const town = applyTownCrime(makeTown(), {
      kind: 'murder',
      witnessed: true,
      severity: 3,
      roomId: '0,0,0',
    });
    expect(town.wantedLevel).toBe(4);
  });

  it('does not radio other towns for petty offenses', () => {
    const records = new Map<string, WantedLevel>([['a', 2]]);
    expect(resolveRegionalLawResponse('a', records, roads)?.responseLevel).toBe(2);
    expect(resolveRegionalLawResponse('b', records, roads)).toBeUndefined();
  });

  it('uses road hops, attenuates alerts, and never writes a second criminal record', () => {
    const records = new Map<string, WantedLevel>([['a', 6]]);
    expect(resolveRegionalLawResponse('b', records, roads)).toEqual({
      originTownId: 'a',
      wantedLevel: 6,
      responseLevel: 5,
      hops: 1,
    });
    expect(resolveRegionalLawResponse('d', records, roads)?.responseLevel).toBe(3);
    expect(resolveRegionalLawResponse('e', records, roads)).toBeUndefined();
    expect(records.size).toBe(1);
    records.set('a', 1);
    expect(resolveRegionalLawResponse('b', records, roads)).toBeUndefined();
  });

  it('prefers the strongest alert, then local jurisdiction, independently of road order', () => {
    const records = new Map<string, WantedLevel>([
      ['a', 4],
      ['b', 3],
    ]);
    expect(resolveRegionalLawResponse('b', records, roads)?.originTownId).toBe('b');
    expect(resolveRegionalLawResponse('b', records, [...roads].reverse())).toEqual(
      resolveRegionalLawResponse('b', records, roads),
    );
  });

  it('escalates staffing, search duration, and reach without unbounded pursuit', () => {
    for (let i = 1; i <= 6; i += 1) {
      const previous = getLawTier(clampWanted(i - 1));
      const current = getLawTier(clampWanted(i));
      expect(current.officers).toBeGreaterThan(previous.officers);
      expect(current.searchMs).toBeGreaterThan(previous.searchMs);
      expect(current.radioHops).toBeGreaterThanOrEqual(previous.radioHops);
    }
  });
});
