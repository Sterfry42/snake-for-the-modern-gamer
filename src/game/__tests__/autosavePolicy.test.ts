import { describe, expect, it } from 'vitest';
import {
  DEFAULT_EVENT_AUTOSAVE_MIN_INTERVAL_MS,
  formatLastAutosaveLabel,
  shouldEventAutosave,
} from '../autosavePolicy.js';

describe('autosavePolicy', () => {
  it('fires on the first event, then respects the throttle window', () => {
    expect(shouldEventAutosave(1_000, null)).toBe(true);
    expect(shouldEventAutosave(1_000 + DEFAULT_EVENT_AUTOSAVE_MIN_INTERVAL_MS - 1, 1_000)).toBe(
      false,
    );
    expect(shouldEventAutosave(1_000 + DEFAULT_EVENT_AUTOSAVE_MIN_INTERVAL_MS, 1_000)).toBe(true);
  });

  it('honors a custom interval', () => {
    expect(shouldEventAutosave(100, 0, 50)).toBe(true);
    expect(shouldEventAutosave(49, 0, 50)).toBe(false);
  });

  it('formats relative last-autosave labels', () => {
    const now = 1_000_000;
    expect(formatLastAutosaveLabel(null, now)).toBe('');
    expect(formatLastAutosaveLabel(now - 5_000, now)).toBe('Autosaved just now');
    expect(formatLastAutosaveLabel(now - 30_000, now)).toBe('Autosaved 30s ago');
    expect(formatLastAutosaveLabel(now - 5 * 60_000, now)).toBe('Autosaved 5m ago');
    expect(formatLastAutosaveLabel(now - 2 * 3_600_000, now)).toBe('Autosaved 2h ago');
    expect(formatLastAutosaveLabel(now + 10_000, now)).toBe('Autosaved just now');
  });
});
