import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  AUTOSAVE_SOFT_CHARS,
  MAX_AUTOSAVES_PER_SESSION,
  MAX_SAVES_PER_SESSION,
  MAX_SAVE_SESSIONS,
  SaveManagerV2,
  type GameSaveData,
  type SessionRecord,
} from '../saveManagerV2.js';
import type { SaveStore } from '../../storage/SaveStore.js';
import { LocalStorageQuotaExceededError } from '../../storage/LocalStorageSaveStore.js';

function createMockStore<T>(storage: Map<string, T>): SaveStore<T> {
  return {
    async load(slotId: string): Promise<T | null> {
      return storage.get(slotId) ?? null;
    },
    async save(slotId: string, data: T): Promise<void> {
      storage.set(slotId, data);
    },
    async clear(slotId: string): Promise<void> {
      storage.delete(slotId);
    },
    async has(slotId: string): Promise<boolean> {
      return storage.has(slotId);
    },
  };
}

function makeSaveData(overrides: Partial<GameSaveData> = {}): GameSaveData {
  return {
    version: '3.0.0',
    timestamp: Date.now(),
    score: 100,
    inventory: {},
    equipment: {},
    flags: {},
    worldGeneration: {
      seed: 'test-seed',
      worldSalt: 1,
      biomeSalt: 2,
      riverSalt: 3,
      barrierSalt: 4,
      structureSalt: 5,
      townSalt: 6,
    },
    ...overrides,
  };
}

describe('SaveManagerV2', () => {
  let storage: Map<string, SessionRecord>;
  let manager: SaveManagerV2;

  beforeEach(() => {
    storage = new Map();
    if (typeof localStorage !== 'undefined') localStorage.clear();
    manager = new SaveManagerV2(() => createMockStore(storage));
  });

  it('creates unique session IDs', () => {
    expect(manager.createSessionId()).not.toBe(manager.createSessionId());
  });

  it('reclaims old checkpoints across runs so a new session can be saved at quota', async () => {
    const store = createMockStore(storage);
    const save = store.save.bind(store);
    store.save = async (key, record) => {
      const count = [...storage.entries()].reduce(
        (sum, [id, value]) => sum + (id === key ? 0 : value.saves.length),
        record.saves.length,
      );
      if (count > 3) throw new LocalStorageQuotaExceededError('full', key, 1000);
      await save(key, record);
    };
    const limited = new SaveManagerV2(() => store);
    await limited.appendSave('old', makeSaveData({ score: 1 }), 'autosave');
    await limited.appendSave('old', makeSaveData({ score: 2 }));
    await limited.appendSave('recent', makeSaveData({ score: 3 }));
    await limited.appendSave('new', makeSaveData({ score: 4 }));
    expect((await limited.listSessionSaves('old')).map((entry) => entry.data.score)).toEqual([2]);
    expect((await limited.listSessionSaves('recent')).map((entry) => entry.data.score)).toEqual([
      3,
    ]);
    expect((await limited.listSessionSaves('new')).map((entry) => entry.data.score)).toEqual([4]);
  });

  it('evicts oldest unstarred run at quota while preserving starred runs', async () => {
    const store = createMockStore(storage);
    const save = store.save.bind(store);
    store.save = async (key, record) => {
      if (!storage.has(key) && storage.size >= 2)
        throw new LocalStorageQuotaExceededError('full', key, 1000);
      await save(key, record);
    };
    const limited = new SaveManagerV2(() => store);
    await limited.appendSave('a-old', makeSaveData({ score: 1 }));
    await limited.setSessionStarred('a-old', true);
    await limited.appendSave('b-recent', makeSaveData({ score: 2 }));
    await limited.appendSave('c-new', makeSaveData({ score: 3 }));
    expect(await limited.getSession('a-old')).not.toBeNull();
    expect(await limited.getSession('b-recent')).toBeNull();
    expect(await limited.getSession('c-new')).not.toBeNull();
  });

  it('retains manual runs beyond the old session cap during concurrent writes', async () => {
    await Promise.all(
      Array.from({ length: MAX_SAVE_SESSIONS + 3 }, (_, index) =>
        manager.appendSave(
          `session-${String(index).padStart(2, '0')}`,
          makeSaveData({ score: index }),
        ),
      ),
    );
    const sessions = await manager.listSessions();
    expect(sessions).toHaveLength(MAX_SAVE_SESSIONS + 3);
    expect(await manager.getSession('session-00')).not.toBeNull();
    expect(await manager.getSession(`session-${MAX_SAVE_SESSIONS + 2}`)).not.toBeNull();
  });

  it('retries quota failures with fewer old snapshots while keeping the newest save', async () => {
    const store = createMockStore(storage);
    const save = store.save.bind(store);
    store.save = async (key, record) => {
      if (record.saves.length > 2) {
        throw new LocalStorageQuotaExceededError('full', key, 1000);
      }
      await save(key, record);
    };
    const limited = new SaveManagerV2(() => store);
    await limited.appendSave('limited', makeSaveData({ score: 1 }), 'autosave');
    await limited.appendSave('limited', makeSaveData({ score: 2 }), 'autosave');
    await limited.appendSave('limited', makeSaveData({ score: 3 }));
    expect((await limited.listSessionSaves('limited')).map((entry) => entry.data.score)).toEqual([
      2, 3,
    ]);
  });

  it('preserves the last recovery point when even a single newest snapshot cannot fit', async () => {
    await manager.appendSave('limited', makeSaveData({ score: 1 }));
    const store = createMockStore(storage);
    store.save = async (key) => {
      throw new LocalStorageQuotaExceededError('full', key, 1000);
    };
    const limited = new SaveManagerV2(() => store);
    await expect(limited.appendSave('limited', makeSaveData({ score: 2 }))).rejects.toBeInstanceOf(
      LocalStorageQuotaExceededError,
    );
    expect((await limited.listSessionSaves('limited')).map((entry) => entry.data.score)).toEqual([
      1,
    ]);
    await limited.deleteSession('limited');
    expect(await limited.getSession('limited')).toBeNull();
  });

  it('keeps two rolling autosaves without rotating manual saves', async () => {
    const sessionId = manager.createSessionId();
    await manager.appendSave(sessionId, makeSaveData({ score: 100 }), 'manual');
    for (let score = 0; score < 8; score++) {
      await manager.appendSave(sessionId, makeSaveData({ score }), 'autosave');
    }
    const saves = await manager.listSessionSaves(sessionId);
    expect(saves.filter((entry) => entry.kind === 'autosave')).toHaveLength(
      MAX_AUTOSAVES_PER_SESSION,
    );
    expect(saves.map((entry) => entry.data.score)).toEqual([100, 6, 7]);
  });

  it('does not classify legacy saves as autosaves', async () => {
    storage.set('sess:legacy', {
      sessionId: 'legacy',
      createdAt: 1,
      saves: [{ timestamp: 1, data: makeSaveData({ score: 42 }) }],
    });
    for (let score = 0; score < 4; score++)
      await manager.appendSave('legacy', makeSaveData({ score }), 'autosave');
    expect((await manager.listSessionSaves('legacy')).map((entry) => entry.data.score)).toEqual([
      42, 2, 3,
    ]);
  });

  it('caps total history and keeps name/star metadata across appends and explicit checkpoint deletion', async () => {
    const id = manager.createSessionId();
    await manager.appendSave(id, makeSaveData({ score: 0 }));
    await manager.renameSession(id, '  Western Expedition  ');
    await manager.setSessionStarred(id, true);
    for (let score = 1; score <= 8; score++) await manager.appendSave(id, makeSaveData({ score }));
    expect((await manager.listSessionSaves(id)).map((entry) => entry.data.score)).toEqual([
      4, 5, 6, 7, 8,
    ]);
    expect(await manager.listSessionSaves(id)).toHaveLength(MAX_SAVES_PER_SESSION);
    expect(await manager.loadLatestSave(id)).toMatchObject({ score: 8 });
    const [first] = await manager.listSessionSaves(id);
    await manager.deleteSave(id, first!.timestamp);
    expect((await manager.listSessions())[0]).toMatchObject({
      name: 'Western Expedition',
      starred: true,
      latestScore: 8,
    });
    await manager.renameSession(id, '');
    expect((await manager.getSession(id))?.name).toBeUndefined();
  });

  it('trims older manual checkpoints before evicting a run under quota', async () => {
    const store = createMockStore(storage);
    const save = store.save.bind(store);
    store.save = async (key, record) => {
      const count = [...storage.entries()].reduce(
        (sum, [id, value]) => sum + (id === key ? 0 : value.saves.length),
        record.saves.length,
      );
      if (count > 3) throw new LocalStorageQuotaExceededError('full', key, 1000);
      await save(key, record);
    };
    const limited = new SaveManagerV2(() => store);
    await limited.appendSave('old', makeSaveData({ score: 1 }));
    await limited.appendSave('old', makeSaveData({ score: 2 }));
    await limited.appendSave('recent', makeSaveData({ score: 3 }));
    await limited.appendSave('new', makeSaveData({ score: 4 }));
    expect(await limited.loadLatestSave('old')).toMatchObject({ score: 2 });
    expect(await limited.loadLatestSave('recent')).toMatchObject({ score: 3 });
    expect(await limited.loadLatestSave('new')).toMatchObject({ score: 4 });
    expect(await limited.listSessionSaves('old')).toHaveLength(1);
  });

  it('does not automatically delete starred final checkpoints even when no new run fits', async () => {
    const store = createMockStore(storage);
    const save = store.save.bind(store);
    store.save = async (key, record) => {
      if (!storage.has(key) && storage.size >= 1)
        throw new LocalStorageQuotaExceededError('full', key, 1000);
      await save(key, record);
    };
    const limited = new SaveManagerV2(() => store);
    await limited.appendSave('star', makeSaveData({ score: 7 }));
    await limited.setSessionStarred('star', true);
    await expect(limited.appendSave('new', makeSaveData())).rejects.toBeInstanceOf(
      LocalStorageQuotaExceededError,
    );
    expect(await limited.loadLatestSave('star')).toMatchObject({ score: 7 });
  });

  it('does not evict historical checkpoints or runs based on a guessed quota', async () => {
    const browser = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      get length() {
        return browser.size;
      },
      key: (index: number) => [...browser.keys()][index] ?? null,
      getItem: (key: string) => browser.get(key) ?? null,
      setItem: (key: string, value: string) => browser.set(key, value),
      removeItem: (key: string) => browser.delete(key),
      clear: () => browser.clear(),
    });
    try {
      const actual = new SaveManagerV2();
      await actual.appendSave('protected', makeSaveData({ score: 1 }), 'autosave');
      await actual.appendSave('protected', makeSaveData({ score: 2 }), 'manual');
      await actual.setSessionStarred('protected', true);
      await actual.renameSession('protected', 'Keep me');
      await actual.appendSave('ordinary', makeSaveData({ score: 10 }));
      await actual.appendSave('ordinary', makeSaveData({ score: 11 }));
      // This would have displayed well over 100% under the old UTF-16 guess,
      // despite the storage implementation still accepting all writes.
      browser.set('other-origin-data', 'x'.repeat(AUTOSAVE_SOFT_CHARS + 500_000));
      await actual.appendSave('active', makeSaveData({ score: 20 }));
      expect((await actual.listSessionSaves('protected')).map((entry) => entry.data.score)).toEqual(
        [2],
      );
      expect((await actual.listSessionSaves('ordinary')).map((entry) => entry.data.score)).toEqual([
        10, 11,
      ]);
      expect(await actual.loadLatestSave('active')).toMatchObject({ score: 20 });
      const reopened = new SaveManagerV2();
      expect(await reopened.getSession('protected')).toMatchObject({
        name: 'Keep me',
        starred: true,
      });
      expect(reopened.getStorageSizeBytes()).toBeGreaterThan(AUTOSAVE_SOFT_CHARS);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('keeps sessions independent and reports their latest metadata', async () => {
    const alpha = manager.createSessionId();
    const beta = manager.createSessionId();
    await manager.appendSave(alpha, makeSaveData({ score: 10 }));
    await manager.appendSave(beta, makeSaveData({ score: 20 }));
    await manager.appendSave(
      alpha,
      makeSaveData({
        score: 30,
        worldGeneration: {
          seed: 'alpha-latest',
          worldSalt: 1,
          biomeSalt: 2,
          riverSalt: 3,
          barrierSalt: 4,
          structureSalt: 5,
          townSalt: 6,
        },
      }),
    );

    const sessions = await manager.listSessions();
    const alphaInfo = sessions.find((entry) => entry.sessionId === alpha);
    const betaInfo = sessions.find((entry) => entry.sessionId === beta);

    expect(alphaInfo?.saveCount).toBe(2);
    expect(alphaInfo?.seed).toBe('alpha-latest');
    expect(betaInfo?.saveCount).toBe(1);
  });

  it('serializes concurrent appends for the same session', async () => {
    const sessionId = manager.createSessionId();

    await Promise.all([
      manager.appendSave(sessionId, makeSaveData({ score: 1 })),
      manager.appendSave(sessionId, makeSaveData({ score: 2 })),
    ]);

    const saves = await manager.listSessionSaves(sessionId);
    expect(saves.map((entry) => entry.data.score).sort((a, b) => a - b)).toEqual([1, 2]);
  });

  it('loads and deletes individual save points', async () => {
    const sessionId = manager.createSessionId();
    await manager.appendSave(sessionId, makeSaveData({ score: 1 }));
    await new Promise((resolve) => setTimeout(resolve, 2));
    await manager.appendSave(sessionId, makeSaveData({ score: 2 }));

    const saves = await manager.listSessionSaves(sessionId);
    const newest = saves[saves.length - 1];
    expect(newest).toBeDefined();
    if (!newest) return;

    expect((await manager.loadSave(sessionId, newest.timestamp))?.score).toBe(2);
    await manager.deleteSave(sessionId, newest.timestamp);
    expect((await manager.listSessionSaves(sessionId)).map((entry) => entry.data.score)).toEqual([
      1,
    ]);
  });

  it('deletes whole sessions', async () => {
    const sessionId = manager.createSessionId();
    await manager.appendSave(sessionId, makeSaveData());

    await manager.deleteSession(sessionId);

    expect(await manager.getSession(sessionId)).toBeNull();
  });

  it('migrates v1 saves to the live v3 schema without synthesizing removed Minecraft state', async () => {
    const sessionId = manager.createSessionId();
    await manager.appendSave(sessionId, makeSaveData({ version: '1.0.0' }));

    const [entry] = await manager.listSessionSaves(sessionId);
    expect(entry.data.version).toBe('3.0.0');
    expect(entry.data.fishing).toEqual({
      caughtFish: {},
      catchJournal: [],
      equippedRod: 'none',
    });
    expect('minecraftBlocks' in entry.data).toBe(false);
    expect('minecraftPlayerState' in entry.data).toBe(false);
  });

  it('migrates v2 fishing data without losing existing catches', async () => {
    const sessionId = manager.createSessionId();
    await manager.appendSave(
      sessionId,
      makeSaveData({
        version: '2.0.0',
        fishing: { caughtFish: { 'fish-minnow': 5 } },
      }),
    );

    const [entry] = await manager.listSessionSaves(sessionId);
    expect(entry.data.version).toBe('3.0.0');
    expect(entry.data.fishing).toEqual({
      caughtFish: { 'fish-minnow': 5 },
      catchJournal: [],
      equippedRod: 'none',
    });
  });

  it('formats session and save labels from live data', async () => {
    const sessionId = manager.createSessionId();
    await manager.appendSave(sessionId, makeSaveData({ score: 77 }));
    const [info] = await manager.listSessions();

    expect(manager.getSessionLabel(info)).toContain('test-seed');
    expect(manager.getSaveLabel(info.lastSavedAt, 77)).toContain('Score 77');
  });

  it('loadLatestSaveForRun prefers the current run over the globally newest session', async () => {
    await manager.appendSave('old-run', makeSaveData({ score: 1, timestamp: 1000 }));
    await manager.appendSave('new-run', makeSaveData({ score: 2, timestamp: 2000 }));
    await manager.appendSave('old-run', makeSaveData({ score: 3, timestamp: 3000 }));

    const current = await manager.loadLatestSaveForRun('old-run');
    expect(current).toMatchObject({ sessionId: 'old-run', data: { score: 3 } });

    // No adopted session yet: fall back to the most recent run overall.
    const fallback = await manager.loadLatestSaveForRun(null);
    expect(fallback?.sessionId).toBe('old-run');

    // A session id that no longer exists falls back the same way.
    const unknown = await manager.loadLatestSaveForRun('nope');
    expect(unknown?.sessionId).toBe('old-run');
  });

  it('loadLatestPlayableSaveForRun picks the newest manual/autosave of the run', async () => {
    await manager.appendSave('run-a', makeSaveData({ score: 1 }), 'manual');
    await manager.appendSave('run-b', makeSaveData({ score: 99 }), 'manual');
    await manager.appendSave('run-a', makeSaveData({ score: 2 }), 'autosave');
    await manager.appendSave('run-a', makeSaveData({ score: 3 }), 'initial');

    const playable = await manager.loadLatestPlayableSaveForRun('run-a');
    expect(playable).toMatchObject({ sessionId: 'run-a', kind: 'autosave', data: { score: 2 } });
  });

  it('loadLatestPlayableSaveForRun prefers a newer manual over an older autosave', async () => {
    await manager.appendSave('run-a', makeSaveData({ score: 1 }), 'autosave');
    await manager.appendSave('run-a', makeSaveData({ score: 2 }), 'manual');

    expect(await manager.loadLatestPlayableSaveForRun('run-a')).toMatchObject({
      kind: 'manual',
      data: { score: 2 },
    });
  });

  it('loadLatestPlayableSaveForRun ignores initial-only runs', async () => {
    await manager.appendSave('run-a', makeSaveData({ score: 1 }), 'initial');

    expect(await manager.loadLatestPlayableSaveForRun('run-a')).toBeNull();
    expect(await manager.loadLatestPlayableSaveForRun('nope')).toBeNull();
  });

  it('loadLatestPlayableSaveForRun falls back to the newest session for unknown ids', async () => {
    await manager.appendSave('run-b', makeSaveData({ score: 2 }), 'manual');

    expect(await manager.loadLatestPlayableSaveForRun('nope')).toMatchObject({
      sessionId: 'run-b',
      kind: 'manual',
    });
  });

  it('returns null from loadLatestSaveForRun when nothing is saved', async () => {
    expect(await manager.loadLatestSaveForRun(null)).toBeNull();
    expect(await manager.loadLatestSaveForRun('nope')).toBeNull();
  });

  it('folds the legacy single-slot save into a session and removes the key', async () => {
    const browser = new Map<string, string>();
    browser.set('snakeGameSave', JSON.stringify(makeSaveData({ score: 42, timestamp: 1234 })));
    vi.stubGlobal('localStorage', {
      get length() {
        return browser.size;
      },
      key: (index: number) => [...browser.keys()][index] ?? null,
      getItem: (key: string) => browser.get(key) ?? null,
      setItem: (key: string, value: string) => browser.set(key, value),
      removeItem: (key: string) => browser.delete(key),
      clear: () => browser.clear(),
    });
    try {
      const foldStorage = new Map<string, SessionRecord>();
      const folding = new SaveManagerV2(() => createMockStore(foldStorage));
      const sessions = await folding.listSessions();

      expect(sessions.map((info) => info.sessionId)).toContain('legacy-snakeGameSave');
      expect(browser.has('snakeGameSave')).toBe(false);
      const loaded = await folding.loadLatestSave('legacy-snakeGameSave');
      expect(loaded?.score).toBe(42);
      expect(await folding.loadLatestSaveForRun(null)).toMatchObject({
        sessionId: 'legacy-snakeGameSave',
      });
    } finally {
      vi.unstubAllGlobals();
    }
  });
});
