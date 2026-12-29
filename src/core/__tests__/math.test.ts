import { describe, expect, it } from 'vitest';
import { clamp, clamp01, clampInt } from '../math.js';

describe('clampInt', () => {
  it('floors values inside the range', () => {
    expect(clampInt(3.9, 0, 10)).toBe(3);
    expect(clampInt(0, 0, 10)).toBe(0);
  });

  it('clamps below and above the range', () => {
    expect(clampInt(-5, 1, 6)).toBe(1);
    expect(clampInt(99, 1, 6)).toBe(6);
  });

  it('falls back to min for missing or non-finite values', () => {
    expect(clampInt(undefined, 2, 9)).toBe(2);
    expect(clampInt(null, 2, 9)).toBe(2);
    expect(clampInt(Number.NaN, 2, 9)).toBe(2);
    expect(clampInt(Number.POSITIVE_INFINITY, 2, 9)).toBe(2);
  });

  it('coerces numeric strings', () => {
    expect(clampInt('4.7', 0, 10)).toBe(4);
  });
});

describe('clamp / clamp01', () => {
  it('clamps to the bounds', () => {
    expect(clamp(-1, 0, 1)).toBe(0);
    expect(clamp(2, 0, 1)).toBe(1);
    expect(clamp(0.5, 0, 1)).toBe(0.5);
    expect(clamp01(2)).toBe(1);
  });
});
