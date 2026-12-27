/**
 * Portable save export/import.
 *
 * A save leaves the browser as a JSON envelope (or, for forgiving import,
 * a bare `GameSaveData` object), so a run can be backed up, shared, or
 * moved between browsers. Imported data is validated before it ever
 * reaches the store, and `SaveManagerV2.appendSave` migrates old versions.
 */

import { isVersionLessThan, type GameSaveData } from './saveTypes.js';

export const SAVE_EXPORT_KIND = 'snake-save-export';
export const SAVE_EXPORT_FORMAT_VERSION = 1;
const CURRENT_SAVE_VERSION = '3.0.0';

export interface SaveExportFile {
  kind: typeof SAVE_EXPORT_KIND;
  formatVersion: number;
  exportedAt: number;
  sessionId: string;
  data: GameSaveData;
}

export function buildSaveExport(
  sessionId: string,
  data: GameSaveData,
  exportedAt: number = Date.now(),
): SaveExportFile {
  return {
    kind: SAVE_EXPORT_KIND,
    formatVersion: SAVE_EXPORT_FORMAT_VERSION,
    exportedAt,
    sessionId,
    data,
  };
}

export function serializeSaveExport(file: SaveExportFile): string {
  return JSON.stringify(file, null, 2);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function assertGameSaveData(value: unknown): GameSaveData {
  if (!isRecord(value)) throw new Error('Save file is not an object.');
  if (typeof value.version !== 'string' || value.version.length === 0) {
    throw new Error('Save file is missing a version.');
  }
  if (
    !isVersionLessThan(value.version, CURRENT_SAVE_VERSION) &&
    value.version !== CURRENT_SAVE_VERSION
  ) {
    throw new Error(`Save version ${value.version} is newer than this build supports.`);
  }
  if (typeof value.score !== 'number' || !Number.isFinite(value.score)) {
    throw new Error('Save file is missing a score.');
  }
  if (!isRecord(value.inventory) || !isRecord(value.equipment) || !isRecord(value.flags)) {
    throw new Error('Save file is missing inventory, equipment, or flags.');
  }
  return value as unknown as GameSaveData;
}

/** Parse exported text into validated save data, accepting a bare GameSaveData too. */
export function parseImportedSaveExport(text: string): { sessionId?: string; data: GameSaveData } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error('Save file is not valid JSON.');
  }
  if (isRecord(parsed) && parsed.kind === SAVE_EXPORT_KIND) {
    if (parsed.formatVersion !== SAVE_EXPORT_FORMAT_VERSION) {
      throw new Error(`Unsupported save export format version ${String(parsed.formatVersion)}.`);
    }
    return {
      sessionId: typeof parsed.sessionId === 'string' ? parsed.sessionId : undefined,
      data: assertGameSaveData(parsed.data),
    };
  }
  return { data: assertGameSaveData(parsed) };
}
