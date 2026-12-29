import { describe, expect, it } from 'vitest';
import { resolveSimpleFoodEffect } from '../foodEffects.js';

describe('resolveSimpleFoodEffect', () => {
  it('resolves fixed foods', () => {
    expect(resolveSimpleFoodEffect('raw-meat').effect).toEqual({ hunger: 35 });
    expect(resolveSimpleFoodEffect('cooked-meat').effect).toEqual({ hunger: 70, heal: 1 });
    expect(resolveSimpleFoodEffect('ramen').effect).toEqual({
      hunger: 999,
      heal: 1,
      temperatureRelief: 3500,
    });
    expect(resolveSimpleFoodEffect('wine').effect).toEqual({ disorientTicks: 140 });
  });
  it('resolves produce and farm meals before fixed effects', () => {
    const produce = resolveSimpleFoodEffect('produce-radish');
    expect(produce.effect).toEqual({ hunger: 25 });
    const meal = resolveSimpleFoodEffect('food-farm-bread');
    expect(meal.effect).toEqual({ hunger: 90, heal: 1 });
  });
  it('returns no effect for unknown foods', () => {
    expect(resolveSimpleFoodEffect('unknown').effect).toBeUndefined();
  });
});
