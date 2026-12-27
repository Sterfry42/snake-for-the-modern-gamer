import { readLocalStorageValue, writeLocalStorageValue } from '../../../storage/localStorage.js';

export interface Dlss5Settings {
  enabled: boolean;
}

export const DLSS5_STORAGE_KEY = 'snake.dlss5.enabled';

export function isDlss5Supported(): boolean {
  return typeof document !== 'undefined';
}

// SnakeScene polls this every frame; a localStorage read per poll is
// wasted work. Cache the last read and invalidate on save.
let cachedEnabled: boolean | undefined;

export function loadDlss5Settings(): Dlss5Settings {
  if (cachedEnabled !== undefined) {
    return { enabled: cachedEnabled };
  }
  cachedEnabled = readLocalStorageValue(DLSS5_STORAGE_KEY) === 'true';
  return { enabled: cachedEnabled };
}

export function saveDlss5Settings(settings: Dlss5Settings): void {
  cachedEnabled = settings.enabled;
  writeLocalStorageValue(DLSS5_STORAGE_KEY, settings.enabled ? 'true' : 'false');
}
