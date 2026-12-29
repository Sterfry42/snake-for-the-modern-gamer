/**
 * Player-facing quality-of-life preferences.
 *
 * These are browser-local (not per-run) settings: volume, reduced motion,
 * HUD visibility, and particle quality follow the player across runs.
 * They live alongside the other localStorage-backed preferences
 * (`resolutionSettings`, `lightingSettings`, touch detection) instead of
 * inside save data, so changing them never dirties a run.
 *
 * The wise old snake kept its preferences in a pocket, not in the maze.
 */

import { safeLocalStorage } from '../storage/localStorage.js';
import { clamp } from '../core/math.js';

export type QualityPreset = 'low' | 'medium' | 'high';

export interface PlayerSettings {
  /** Master volume for Phaser sound, 0–1. */
  masterVolume: number;
  muted: boolean;
  /** Scale down camera shake (and flash, see shouldReduceFlash). */
  reducedMotion: boolean;
  /** Suppress/soften camera flashes. */
  reduceFlash: boolean;
  showQuestHud: boolean;
  /** Preference only; the minimap still requires the unlock flag. */
  showMinimap: boolean;
  qualityPreset: QualityPreset;
  /** Opacity of the mobile touch deck shell, 0.4–1. */
  touchDeckOpacity: number;
}

export const PLAYER_SETTINGS_STORAGE_KEY = 'snake.playerSettings';

export const DEFAULT_PLAYER_SETTINGS: PlayerSettings = {
  masterVolume: 0.8,
  muted: false,
  reducedMotion: false,
  reduceFlash: false,
  showQuestHud: true,
  showMinimap: true,
  qualityPreset: 'high',
  touchDeckOpacity: 1,
};

const QUALITY_PRESETS: readonly QualityPreset[] = ['low', 'medium', 'high'];

type SettingsStorage = { getItem(key: string): string | null } | null | undefined;

// The scene and JuiceManager read settings on hot paths (every kickCamera).
// Cache the last parsed value and invalidate on write, like dlss5Settings.
let cachedSettings: PlayerSettings | undefined;

export function clearPlayerSettingsCache(): void {
  cachedSettings = undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clampVolume(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_PLAYER_SETTINGS.masterVolume;
  }
  return clamp(value, 0, 1);
}

function asBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

function clampTouchDeckOpacity(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return DEFAULT_PLAYER_SETTINGS.touchDeckOpacity;
  }
  return clamp(value, 0.4, 1);
}

function asQualityPreset(value: unknown): QualityPreset {
  return QUALITY_PRESETS.includes(value as QualityPreset)
    ? (value as QualityPreset)
    : DEFAULT_PLAYER_SETTINGS.qualityPreset;
}

export function normalizePlayerSettings(raw: unknown): PlayerSettings {
  if (!isRecord(raw)) {
    return { ...DEFAULT_PLAYER_SETTINGS };
  }
  return {
    masterVolume: clampVolume(raw.masterVolume),
    muted: asBoolean(raw.muted, DEFAULT_PLAYER_SETTINGS.muted),
    reducedMotion: asBoolean(raw.reducedMotion, DEFAULT_PLAYER_SETTINGS.reducedMotion),
    reduceFlash: asBoolean(raw.reduceFlash, DEFAULT_PLAYER_SETTINGS.reduceFlash),
    showQuestHud: asBoolean(raw.showQuestHud, DEFAULT_PLAYER_SETTINGS.showQuestHud),
    showMinimap: asBoolean(raw.showMinimap, DEFAULT_PLAYER_SETTINGS.showMinimap),
    qualityPreset: asQualityPreset(raw.qualityPreset),
    touchDeckOpacity: clampTouchDeckOpacity(raw.touchDeckOpacity),
  };
}

export function loadPlayerSettings(storage: SettingsStorage = safeLocalStorage()): PlayerSettings {
  if (cachedSettings) {
    return cachedSettings;
  }
  try {
    cachedSettings = normalizePlayerSettings(
      storage?.getItem(PLAYER_SETTINGS_STORAGE_KEY)
        ? JSON.parse(storage!.getItem(PLAYER_SETTINGS_STORAGE_KEY)!)
        : undefined,
    );
  } catch {
    cachedSettings = { ...DEFAULT_PLAYER_SETTINGS };
  }
  return cachedSettings;
}

export function savePlayerSettings(
  settings: PlayerSettings,
  storage: { setItem(key: string, value: string): void } | null | undefined = safeLocalStorage(),
): PlayerSettings {
  const normalized = normalizePlayerSettings(settings);
  cachedSettings = normalized;
  try {
    storage?.setItem(PLAYER_SETTINGS_STORAGE_KEY, JSON.stringify(normalized));
  } catch {
    // Best-effort, like the other preferences: private/restricted contexts.
  }
  return normalized;
}

export function updatePlayerSettings(
  patch: Partial<PlayerSettings>,
  storage?: { setItem(key: string, value: string): void } | null,
): PlayerSettings {
  return savePlayerSettings({ ...loadPlayerSettings(), ...patch }, storage);
}

export function resetPlayerSettings(
  storage?: { setItem(key: string, value: string): void } | null,
): PlayerSettings {
  return savePlayerSettings({ ...DEFAULT_PLAYER_SETTINGS }, storage);
}

/** Volume actually applied to the sound manager. */
export function effectiveMasterVolume(settings: PlayerSettings): number {
  return settings.muted ? 0 : settings.masterVolume;
}

export function shouldReduceShake(settings: PlayerSettings): boolean {
  return settings.reducedMotion;
}

export function shouldReduceFlash(settings: PlayerSettings): boolean {
  return settings.reduceFlash || settings.reducedMotion;
}

export interface CameraFlashParams {
  duration: number;
  red: number;
  green: number;
  blue: number;
  force: boolean;
}

/**
 * Final flash arguments for a camera flash: halved and thirded when flash
 * reduction applies, untouched otherwise. Pure so the JuiceManager leaf
 * stays a single call into the camera instead of branching on settings.
 */
export function resolveCameraFlash(
  settings: PlayerSettings,
  duration: number,
  red: number,
  green: number,
  blue: number,
  force: boolean,
): CameraFlashParams {
  if (shouldReduceFlash(settings)) {
    return {
      duration: Math.max(30, Math.floor(duration / 3)),
      red: Math.floor(red / 2),
      green: Math.floor(green / 2),
      blue: Math.floor(blue / 2),
      force: false,
    };
  }
  return { duration, red, green, blue, force };
}

/** Intensity after the reduced-motion scale; durations are halved by callers. */
export function scaledShakeIntensity(intensity: number, reduced: boolean): number {
  return reduced ? intensity * 0.25 : intensity;
}

export function qualityParticleScale(preset: QualityPreset): number {
  switch (preset) {
    case 'low':
      return 0.5;
    case 'medium':
      return 0.85;
    case 'high':
      return 1;
  }
}

export function cycleQualityPreset(preset: QualityPreset): QualityPreset {
  const index = QUALITY_PRESETS.indexOf(preset);
  return QUALITY_PRESETS[(index + 1) % QUALITY_PRESETS.length]!;
}

/** The volume cycle used by the Settings rows: 0 → 25 → 50 → 75 → 100. */
export function nextCycledVolume(current: number): number {
  const steps = [0, 0.25, 0.5, 0.75, 1];
  const next = steps.find((step) => step > current + 0.001) ?? steps[0]!;
  return next;
}

/** Opacity cycle for the touch-deck Settings row: 1 → 0.75 → 0.5 → 1. */
export function nextCycledTouchDeckOpacity(current: number): number {
  const steps = [1, 0.75, 0.5];
  const index = steps.indexOf(current);
  return steps[index === -1 ? 0 : (index + 1) % steps.length] ?? steps[0]!;
}

/** Minimal structural subset of `document` needed to toggle fullscreen. */
export interface FullscreenDocumentLike {
  fullscreenElement: unknown;
  exitFullscreen?: () => Promise<void> | void;
  documentElement: { requestFullscreen?: () => Promise<void> | void };
}

/**
 * Toggle fullscreen; returns true when the document is fullscreen after the
 * call, false when it is not (or the browser refused). Never throws.
 */
export async function toggleDocumentFullscreen(doc: FullscreenDocumentLike): Promise<boolean> {
  try {
    if (doc.fullscreenElement) {
      await doc.exitFullscreen?.();
      return false;
    }
    await doc.documentElement.requestFullscreen?.();
    return Boolean(doc.fullscreenElement);
  } catch {
    return false;
  }
}
