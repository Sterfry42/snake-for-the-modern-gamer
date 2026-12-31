import { describe, expect, it } from 'vitest';
import { createDefaultAtmosphereState } from '../atmosphereSystem.js';
import { daysUntilMichaelmas, isMichaelmasDay, michaelmasAnnouncement } from '../michaelmas.js';
import type { AtmosphereState } from '../atmosphereTypes.js';

const stateOn = (worldDay: number, season: AtmosphereState['season']): AtmosphereState => ({
  ...createDefaultAtmosphereState(),
  worldDay,
  season,
});

describe('Michaelmas', () => {
  it('falls on the first day of autumn for the default seven-day seasons', () => {
    expect(isMichaelmasDay(stateOn(14, 'autumn'), 7)).toBe(true);
    expect(isMichaelmasDay(stateOn(15, 'autumn'), 7)).toBe(false);
    expect(isMichaelmasDay(stateOn(14, 'summer'), 7)).toBe(false);
    expect(isMichaelmasDay(stateOn(0, 'spring'), 7)).toBe(false);
  });

  it('respects non-default season lengths', () => {
    expect(isMichaelmasDay(stateOn(30, 'autumn'), 15)).toBe(true);
    expect(isMichaelmasDay(stateOn(31, 'autumn'), 15)).toBe(false);
    expect(isMichaelmasDay(stateOn(2, 'autumn'), 1)).toBe(true);
  });

  it('counts down to the next Michaelmas and reports zero on the day', () => {
    expect(daysUntilMichaelmas(stateOn(14, 'autumn'), 7)).toBe(0);
    expect(daysUntilMichaelmas(stateOn(15, 'autumn'), 7)).toBe(27);
    expect(daysUntilMichaelmas(stateOn(13, 'summer'), 7)).toBe(1);
    expect(daysUntilMichaelmas(stateOn(27, 'winter'), 7)).toBe(15);
  });

  it('announces only on Michaelmas itself', () => {
    expect(michaelmasAnnouncement(stateOn(14, 'autumn'), 7)).toEqual({
      title: 'MICHAELMAS',
      subtitle: 'The harvest feast of St Michael. Bring apples to the table.',
      color: '#ffb84d',
    });
    expect(michaelmasAnnouncement(stateOn(15, 'autumn'), 7)).toBeUndefined();
    expect(michaelmasAnnouncement(stateOn(0, 'spring'), 7)).toBeUndefined();
  });
});
