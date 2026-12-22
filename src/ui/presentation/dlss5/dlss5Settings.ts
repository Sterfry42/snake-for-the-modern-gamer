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
  if (typeof window === 'undefined') {
    return { enabled: false };
  }
  if (cachedEnabled !== undefined) {
    return { enabled: cachedEnabled };
  }

  try {
    cachedEnabled = window.localStorage.getItem(DLSS5_STORAGE_KEY) === 'true';
  } catch {
    cachedEnabled = false;
  }
  return { enabled: cachedEnabled };
}

export function saveDlss5Settings(settings: Dlss5Settings): void {
  cachedEnabled = settings.enabled;
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(DLSS5_STORAGE_KEY, settings.enabled ? 'true' : 'false');
  } catch {
    // Presentation settings are best-effort in private or restricted contexts.
  }
}
