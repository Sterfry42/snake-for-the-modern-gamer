import { describe, expect, it } from 'vitest';
import {
  buildSaveExport,
  parseImportedSaveExport,
  serializeSaveExport,
} from '../saveExportImport.js';
import type { GameSaveData } from '../saveTypes.js';

const sampleData: GameSaveData = {
  version: '3.0.0',
  timestamp: 1_700_000_000_000,
  score: 1234,
  inventory: { apple: 3 },
  equipment: {},
  flags: {},
};

describe('save export/import', () => {
  it('round-trips an exported envelope', () => {
    const file = buildSaveExport('s-test', sampleData, 42);
    const parsed = parseImportedSaveExport(serializeSaveExport(file));
    expect(parsed.sessionId).toBe('s-test');
    expect(parsed.data).toEqual(sampleData);
  });

  it('accepts a bare GameSaveData object', () => {
    expect(parseImportedSaveExport(JSON.stringify(sampleData)).data).toEqual(sampleData);
  });

  it('accepts older versions for migration', () => {
    expect(
      parseImportedSaveExport(JSON.stringify({ ...sampleData, version: '1.0.0' })).data.version,
    ).toBe('1.0.0');
  });

  it('rejects bad JSON, missing fields, and newer versions', () => {
    expect(() => parseImportedSaveExport('{oops')).toThrow('not valid JSON');
    expect(() => parseImportedSaveExport(JSON.stringify({ version: '3.0.0' }))).toThrow(
      'missing a score',
    );
    expect(() =>
      parseImportedSaveExport(JSON.stringify({ ...sampleData, version: '9.0.0' })),
    ).toThrow('newer');
    expect(() =>
      parseImportedSaveExport(
        JSON.stringify({ kind: 'snake-save-export', formatVersion: 99, data: sampleData }),
      ),
    ).toThrow('Unsupported save export format version');
  });
});
