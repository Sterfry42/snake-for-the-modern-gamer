import { describe, expect, it, beforeEach } from 'vitest';
import {
  DEFAULT_PLAYER_SETTINGS,
  PLAYER_SETTINGS_STORAGE_KEY,
  clearPlayerSettingsCache,
  cycleQualityPreset,
  effectiveMasterVolume,
  loadPlayerSettings,
  nextCycledTouchDeckOpacity,
  nextCycledVolume,
  normalizePlayerSettings,
  qualityParticleScale,
  resolveCameraFlash,
  resetPlayerSettings,
  scaledShakeIntensity,
  savePlayerSettings,
  shouldReduceFlash,
  toggleDocumentFullscreen,
  updatePlayerSettings,
  type FullscreenDocumentLike,
} from '../playerSettings.js';

function memoryStorage(initial: Record<string, string> = {}) {
  const map = new Map(Object.entries(initial));
  return {
    map,
    getItem: (key: string) => map.get(key) ?? null,
    setItem: (key: string, value: string) => void map.set(key, value),
  };
}

describe('playerSettings', () => {
  beforeEach(() => clearPlayerSettingsCache());

  it('defaults when nothing is stored', () => {
    expect(loadPlayerSettings(memoryStorage())).toEqual(DEFAULT_PLAYER_SETTINGS);
  });

  it('round-trips saved settings through storage', () => {
    const storage = memoryStorage();
    savePlayerSettings({ ...DEFAULT_PLAYER_SETTINGS, masterVolume: 0.25, muted: true }, storage);
    clearPlayerSettingsCache();
    expect(loadPlayerSettings(storage).masterVolume).toBe(0.25);
    expect(loadPlayerSettings(storage).muted).toBe(true);
  });

  it('falls back to defaults on corrupt JSON', () => {
    const storage = memoryStorage({ [PLAYER_SETTINGS_STORAGE_KEY]: '{not json' });
    expect(loadPlayerSettings(storage)).toEqual(DEFAULT_PLAYER_SETTINGS);
  });

  it('clamps and sanitizes untrusted values', () => {
    const settings = normalizePlayerSettings({
      masterVolume: 42,
      muted: 'yes',
      reducedMotion: true,
      qualityPreset: 'ultra',
      showQuestHud: false,
    });
    expect(settings.masterVolume).toBe(1);
    expect(settings.muted).toBe(false);
    expect(settings.reducedMotion).toBe(true);
    expect(settings.qualityPreset).toBe('high');
    expect(settings.showQuestHud).toBe(false);
  });

  it('updatePlayerSettings merges a patch over the stored value', () => {
    const storage = memoryStorage();
    savePlayerSettings({ ...DEFAULT_PLAYER_SETTINGS, masterVolume: 0.3 }, storage);
    const updated = updatePlayerSettings({ reducedMotion: true }, storage);
    expect(updated.masterVolume).toBe(0.3);
    expect(updated.reducedMotion).toBe(true);
  });

  it('resetPlayerSettings restores defaults', () => {
    const storage = memoryStorage();
    savePlayerSettings({ ...DEFAULT_PLAYER_SETTINGS, muted: true }, storage);
    expect(resetPlayerSettings(storage)).toEqual(DEFAULT_PLAYER_SETTINGS);
  });

  it('derives effective volume, shake scale, and flash reduction', () => {
    expect(effectiveMasterVolume({ ...DEFAULT_PLAYER_SETTINGS, muted: true })).toBe(0);
    expect(effectiveMasterVolume({ ...DEFAULT_PLAYER_SETTINGS, masterVolume: 0.4 })).toBe(0.4);
    expect(scaledShakeIntensity(0.04, true)).toBe(0.01);
    expect(scaledShakeIntensity(0.04, false)).toBe(0.04);
    expect(shouldReduceFlash({ ...DEFAULT_PLAYER_SETTINGS, reducedMotion: true })).toBe(true);
    expect(shouldReduceFlash(DEFAULT_PLAYER_SETTINGS)).toBe(false);
  });

  it('resolves camera flashes untouched when reduction is off', () => {
    expect(resolveCameraFlash(DEFAULT_PLAYER_SETTINGS, 100, 255, 140, 140, true)).toEqual({
      duration: 100,
      red: 255,
      green: 140,
      blue: 140,
      force: true,
    });
  });

  it('dims and shortens camera flashes when reduction is on', () => {
    expect(
      resolveCameraFlash(
        { ...DEFAULT_PLAYER_SETTINGS, reduceFlash: true },
        90,
        255,
        255,
        253,
        true,
      ),
    ).toEqual({ duration: 30, red: 127, green: 127, blue: 126, force: false });
    expect(
      resolveCameraFlash(
        { ...DEFAULT_PLAYER_SETTINGS, reducedMotion: true },
        200,
        10,
        20,
        30,
        false,
      ),
    ).toEqual({ duration: 66, red: 5, green: 10, blue: 15, force: false });
  });

  it('scales particles and cycles quality and volume', () => {
    expect(qualityParticleScale('low')).toBe(0.5);
    expect(qualityParticleScale('medium')).toBe(0.85);
    expect(qualityParticleScale('high')).toBe(1);
    expect(cycleQualityPreset('low')).toBe('medium');
    expect(cycleQualityPreset('high')).toBe('low');
    expect(nextCycledVolume(0.5)).toBe(0.75);
    expect(nextCycledVolume(1)).toBe(0);
    expect(nextCycledVolume(0.3)).toBe(0.5);
    expect(nextCycledTouchDeckOpacity(1)).toBe(0.75);
    expect(nextCycledTouchDeckOpacity(0.5)).toBe(1);
    expect(normalizePlayerSettings({ touchDeckOpacity: 0.1 }).touchDeckOpacity).toBe(0.4);
  });
});

describe('toggleDocumentFullscreen', () => {
  it('requests fullscreen when not fullscreen', async () => {
    let requested = false;
    const doc: FullscreenDocumentLike = {
      fullscreenElement: null,
      documentElement: {
        requestFullscreen: async () => {
          requested = true;
          doc.fullscreenElement = {};
        },
      },
    };
    await expect(toggleDocumentFullscreen(doc)).resolves.toBe(true);
    expect(requested).toBe(true);
  });

  it('exits fullscreen when already fullscreen', async () => {
    let exited = false;
    const doc: FullscreenDocumentLike = {
      fullscreenElement: {},
      exitFullscreen: async () => {
        exited = true;
      },
      documentElement: {},
    };
    await expect(toggleDocumentFullscreen(doc)).resolves.toBe(false);
    expect(exited).toBe(true);
  });

  it('never throws when the browser refuses', async () => {
    const doc: FullscreenDocumentLike = {
      fullscreenElement: null,
      documentElement: {
        requestFullscreen: async () => {
          throw new Error('denied');
        },
      },
    };
    await expect(toggleDocumentFullscreen(doc)).resolves.toBe(false);
  });
});
