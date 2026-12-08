import { autoCareQuote } from './phoneModel.js';
import { describe, expect, it } from 'vitest';
import {
  deliveryDueHour,
  phoneMarketPrice,
  quotePhoneCart,
  normalizePhoneState,
} from './phoneModel.js';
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
  it('marks up retail, offers free standard delivery and taxes checkout once', () => {
    expect(phoneMarketPrice('healing-potion', 'morning')).toBe(34);
    expect(quotePhoneCart([{ itemId: 'healing-potion', quantity: 2 }], 'instant')).toEqual({
      subtotal: 68,
      shipping: 136,
      tax: 11,
      total: 215,
    });
    expect(phoneMarketPrice('weapon-snakephone', 'instant')).toBeUndefined();
  });
  it('rejects invalid carts', () => {
    expect(quotePhoneCart([{ itemId: 'healing-potion', quantity: -1 }], 'morning')).toBeUndefined();
    expect(
      quotePhoneCart(
        [
          { itemId: 'healing-potion', quantity: 1 },
          { itemId: 'healing-potion', quantity: 1 },
        ],
        'morning',
      ),
    ).toBeUndefined();
  });
  it('schedules against the simulation clock and migrates old phone state', () => {
    expect(deliveryDueHour(state, 'instant')).toBe(57);
    expect(deliveryDueHour(state, 'express')).toBe(60);
    expect(deliveryDueHour(state, 'morning')).toBe(72);
    expect(normalizePhoneState({ nextId: 4, orders: [] }).contacts).toEqual([]);
  });
});

describe('AutoCare pricing', () => {
  it('charges delivery plus missing-heart repair only when requested', () => {
    expect(autoCareQuote(5, 5, true)).toBe(150);
    expect(autoCareQuote(3, 5, false)).toBe(150);
    expect(autoCareQuote(3, 5, true)).toBe(250);
    expect(autoCareQuote(0, 5, true)).toBe(400);
  });
});
