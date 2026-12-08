import { describe, expect, it } from 'vitest';
import { deliveryDueHour, phoneMarketPrice } from './phoneModel.js';
import type { AtmosphereState } from '../world/atmosphereTypes.js';

const state: AtmosphereState = {
  worldDay: 2,
  dayPhase: 'day',
  season: 'spring',
  phaseProgress: 0.5,
  globalWeather: 'clear',
  weatherIntensity: 0,
  remainingWeatherPhaseTicks: 2,
  weatherSeed: 1,
  weatherTransitionProgress: 1,
};

describe('SnakePhone Marketplace', () => {
  it('charges triple retail for instant delivery and rounds surcharges', () => {
    expect(phoneMarketPrice('healing-potion', 'instant')).toBe(72);
    expect(phoneMarketPrice('healing-potion', 'morning')).toBe(27);
    expect(phoneMarketPrice('healing-potion', 'express')).toBe(36);
    expect(phoneMarketPrice('weapon-snakephone', 'instant')).toBeUndefined();
  });

  it('schedules against the simulation clock rather than wall time', () => {
    expect(deliveryDueHour(state, 'instant')).toBe(57);
    expect(deliveryDueHour(state, 'express')).toBe(60);
    expect(deliveryDueHour(state, 'morning')).toBe(72);
  });
});
