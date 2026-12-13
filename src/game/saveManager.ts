import { LocalStorageStringSaveStore } from '../storage/LocalStorageStringSaveStore.js';

/** The legacy single-slot key. SaveManagerV2 folds this slot into a session on first load. */
export const LEGACY_SAVE_KEY = 'snakeGameSave';
const DEFAULT_SAVE_SLOT = '';
const saveStore = new LocalStorageStringSaveStore(LEGACY_SAVE_KEY);

export { type ChoiceWithMods, type GameSaveData } from './saveTypes.js';

/**
 * Legacy single-slot storage helpers — migration-only, per bounty #33.
 *
 * Production saves no longer write here: browser saves belong to SaveManagerV2
 * (session records) and server/session saves belong to their SaveStore. The
 * writer below survives solely as the compatibility adapter exercised by
 * `legacySaveAdapter.test.ts`, and SaveManagerV2.migrateLegacySlots folds any
 * leftover slot into a proper session the first time the load menu lists.
 */
export function getSavedGameData(): string | null {
  return saveStore.load(DEFAULT_SAVE_SLOT);
}

export function setSavedGameData(data: string): void {
  saveStore.save(DEFAULT_SAVE_SLOT, data);
}

export function clearSavedGameData(): void {
  saveStore.clear(DEFAULT_SAVE_SLOT);
}
