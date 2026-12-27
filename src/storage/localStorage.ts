/**
 * Local Storage
 *
 * Safe access to window.localStorage across browser/node/vitest contexts.
 */

/** Return the environment's localStorage, or null when unavailable/blocked. */
export function safeLocalStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && globalThis.localStorage) {
      return globalThis.localStorage;
    }
    // Tests and embedders sometimes stub `window` without a global binding.
    const win = (globalThis as { window?: { localStorage?: Storage } }).window;
    return win?.localStorage ?? null;
  } catch {
    return null;
  }
}

/** Read one string preference, returning null when storage is missing or blocked. */
export function readLocalStorageValue(
  key: string,
  storage: Storage | null | undefined = safeLocalStorage(),
): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

/** Write one string preference; never throws when storage is missing or blocked. */
export function writeLocalStorageValue(
  key: string,
  value: string,
  storage: Storage | null | undefined = safeLocalStorage(),
): void {
  try {
    storage?.setItem(key, value);
  } catch {
    // Best-effort: callers still honor the preference in memory.
  }
}
