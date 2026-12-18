import { afterEach, describe, expect, it, vi } from 'vitest';
import { loadDynamicLighting, saveDynamicLighting } from './lightingSettings.js';

describe('dynamic lighting preference', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });
  it('defaults on and remembers either choice', () => {
    const items = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => items.get(key),
      setItem: (key: string, value: string) => items.set(key, value),
    });
    expect(loadDynamicLighting()).toBe(true);
    saveDynamicLighting(false);
    expect(loadDynamicLighting()).toBe(false);
    saveDynamicLighting(true);
    expect(loadDynamicLighting()).toBe(true);
  });
  it('allows play without browser storage', () => {
    vi.stubGlobal('localStorage', undefined);
    expect(loadDynamicLighting()).toBe(true);
    expect(() => saveDynamicLighting(false)).not.toThrow();
  });
});
