import type { SaveStore } from '../storage/SaveStore.js';
export type { SaveStore } from '../storage/SaveStore.js';
import {
  LocalStorageSaveStore,
  LocalStorageQuotaExceededError,
} from '../storage/LocalStorageSaveStore.js';
import { safeLocalStorage } from '../storage/localStorage.js';
import { LEGACY_SAVE_KEY } from './saveManager.js';
import { isVersionLessThan, migrateV1toV2, migrateV2toV3, type GameSaveData } from './saveTypes.js';
import {
  buildSaveExport,
  parseImportedSaveExport,
  type SaveExportFile,
} from './saveExportImport.js';

const STORAGE_PREFIX = 'snake-save';
const SESSION_KEY_PREFIX = 'sess:';
/** Rolling checkpoint cap. The old run-count constant remains for compatibility. */
const MAX_SAVES_PER_SESSION = 5;
const MAX_SAVE_SESSIONS = 20;
export const MAX_AUTOSAVES_PER_SESSION = 2;
export type SaveKind = 'manual' | 'autosave' | 'initial';
// A soft character-count budget for redundant autosaves only. Actual
// localStorage quota accounting varies by browser; never evict a run
// or a non-autosave solely because a guessed capacity was exceeded.
export const AUTOSAVE_SOFT_CHARS = Math.floor(5 * 1024 * 1024 * 0.8);

export { type GameSaveData } from './saveTypes.js';

export { MAX_SAVES_PER_SESSION, MAX_SAVE_SESSIONS };

/** A single save point inside a session. */
export interface SessionSaveEntry {
  /** Epoch ms of when this save was written. */
  timestamp: number;
  /** Untagged legacy entries are treated as historical checkpoints, not autosaves. */
  kind?: SaveKind;
  data: GameSaveData;
}

/**
 * A save session: one unique game run. A "New Game" starts a brand-new
 * session; loading any save reuses the session that save belongs to.
 * Two autosaves, five total checkpoints; pressure may evict unstarred inactive runs.
 */
export interface SessionRecord {
  sessionId: string;
  /** Epoch ms when the session (game run) was created. */
  createdAt: number;
  name?: string;
  starred?: boolean;
  /** Checkpoints, chronological. */
  saves: SessionSaveEntry[];
}

/** Summary of a session for list display. */
export interface SessionInfo {
  sessionId: string;
  createdAt: number;
  /** Epoch ms of the newest save in the session. */
  lastSavedAt: number;
  saveCount: number;
  seed?: string;
  name?: string;
  starred?: boolean;
  latestScore?: number;
}

export class SaveManagerV2 {
  private readonly store: SaveStore<SessionRecord>;
  private readonly VERSION = '3.0.0';
  private readonly knownSessions = new Set<string>();
  private writeQueue: Promise<void> = Promise.resolve();
  private legacyMigrationDone = false;

  constructor(storageFactory?: (prefix: string) => SaveStore<SessionRecord>) {
    if (storageFactory) {
      this.store = storageFactory(STORAGE_PREFIX);
    } else {
      this.store = new LocalStorageSaveStore<SessionRecord>(STORAGE_PREFIX);
    }
    this.discoverSessions();
  }

  /**
   * Generate a fresh, unique session ID for a new game run.
   * The wise old snake says every session deserves its own name.
   */
  createSessionId(): string {
    const random = Math.random().toString(36).slice(2, 10);
    return `s-${Date.now().toString(36)}-${random}`;
  }

  /**
   * Append a save to a session, creating the session on first write.
   * Keeps two autosaves and five total checkpoints, subject to storage pressure.
   */
  async appendSave(
    sessionId: string,
    data: GameSaveData,
    kind: SaveKind = 'manual',
  ): Promise<void> {
    return this.enqueueWrite(() => this.appendSaveNow(sessionId, data, kind));
  }

  private async appendSaveNow(
    sessionId: string,
    data: GameSaveData,
    kind: SaveKind,
  ): Promise<void> {
    const existing = await this.getSession(sessionId);
    const record: SessionRecord = existing
      ? {
          ...existing,
          saves: [...existing.saves],
        }
      : { sessionId, createdAt: Date.now(), saves: [] };
    this.migrate(data);
    const previousTimestamp = record.saves[record.saves.length - 1]?.timestamp ?? 0;
    const timestamp = Math.max(Date.now(), previousTimestamp + 1);
    record.saves.push({ timestamp, kind, data });
    const autos = record.saves.filter((entry) => entry.kind === 'autosave');
    const expired = new Set(
      autos
        .slice(0, Math.max(0, autos.length - MAX_AUTOSAVES_PER_SESSION))
        .map((entry) => entry.timestamp),
    );
    record.saves = record.saves
      .filter((entry) => !expired.has(entry.timestamp))
      .slice(-MAX_SAVES_PER_SESSION);

    // The active record is an in-memory draft. Never clear or shrink its
    // durable key until the replacement write itself succeeds.
    let others: SessionRecord[] | undefined;
    const reclaim = async (tier: 'autosaves' | 'history' | 'runs') => {
      others ??= await this.oldestOtherSessions(sessionId);
      return this.reclaimOldSave(record, others, tier);
    };
    if (this.store instanceof LocalStorageSaveStore) {
      const local = this.store;
      while (
        local.estimateCharsAfterSave(this.sessionKey(sessionId), record) >= AUTOSAVE_SOFT_CHARS &&
        (await reclaim('autosaves'))
      ) {
        /* best-effort proactive autosave cleanup */
      }
    }
    while (true) {
      try {
        await this.store.save(this.sessionKey(sessionId), record);
        this.knownSessions.add(sessionId);
        return;
      } catch (error) {
        if (!(error instanceof LocalStorageQuotaExceededError)) throw error;
        if (await reclaim('autosaves')) continue;
        if (await reclaim('history')) continue;
        if (await reclaim('runs')) continue;
        // All remaining records are protected or the new checkpoint alone is too large.
        throw error;
      }
    }
  }

  private enqueueWrite(operation: () => Promise<void>): Promise<void> {
    const next = this.writeQueue.then(operation);
    this.writeQueue = next.catch(() => undefined);
    return next;
  }

  private async oldestOtherSessions(protectedSessionId: string): Promise<SessionRecord[]> {
    this.discoverSessions();
    const records: SessionRecord[] = [];
    for (const id of this.knownSessions) {
      if (id === protectedSessionId) continue;
      const record = await this.getSession(id);
      if (record) records.push(record);
      else this.knownSessions.delete(id);
    }
    return records.sort(
      (a, b) =>
        (a.saves[a.saves.length - 1]?.timestamp ?? a.createdAt) -
          (b.saves[b.saves.length - 1]?.timestamp ?? b.createdAt) ||
        a.sessionId.localeCompare(b.sessionId),
    );
  }

  private async reclaimOldSave(
    active: SessionRecord,
    others: SessionRecord[],
    tier: 'autosaves' | 'history' | 'runs',
  ): Promise<boolean> {
    if (tier === 'runs') {
      // Exhaust redundant history before touching any run's final checkpoint.
      if (await this.reclaimOldSave(active, others, 'history')) return true;
      const index = others.findIndex((record) => !record.starred);
      if (index < 0) return false;
      const victim = others[index]!;
      await this.store.clear(this.sessionKey(victim.sessionId));
      this.knownSessions.delete(victim.sessionId);
      others.splice(index, 1);
      return true;
    }
    // Autosaves are always the first eligible historical checkpoints.
    const candidates = [active, ...others]
      .flatMap((record) =>
        record.saves
          .slice(0, -1)
          .filter((entry) => tier === 'history' || entry.kind === 'autosave')
          .map((entry) => ({ record, entry })),
      )
      .sort(
        (a, b) =>
          Number(a.entry.kind !== 'autosave') - Number(b.entry.kind !== 'autosave') ||
          a.entry.timestamp - b.entry.timestamp ||
          a.record.sessionId.localeCompare(b.record.sessionId),
      );
    const candidate = candidates[0];
    if (!candidate) return false;
    const record = candidate.record;
    const saves = record.saves.filter((entry) => entry.timestamp !== candidate.entry.timestamp);
    if (record !== active)
      await this.store.save(this.sessionKey(record.sessionId), { ...record, saves });
    record.saves = saves;
    return true;
  }

  /** UTF-8 size of localStorage text, not the browser's quota accounting. */
  getStorageSizeBytes(): number | undefined {
    if (!(this.store instanceof LocalStorageSaveStore)) return undefined;
    return this.store.estimateStoredBytes();
  }

  async renameSession(sessionId: string, name: string): Promise<void> {
    return this.updateSessionMetadata(sessionId, {
      name: name.trim().replace(/\s+/g, ' ').slice(0, 40) || undefined,
    });
  }

  async setSessionStarred(sessionId: string, starred: boolean): Promise<void> {
    return this.updateSessionMetadata(sessionId, { starred });
  }

  private async updateSessionMetadata(
    sessionId: string,
    patch: Pick<SessionRecord, 'name' | 'starred'>,
  ): Promise<void> {
    return this.enqueueWrite(async () => {
      const record = await this.getSession(sessionId);
      if (!record) throw new Error('Run is no longer available.');
      await this.store.save(this.sessionKey(sessionId), { ...record, ...patch });
    });
  }

  async loadLatestSave(sessionId: string): Promise<GameSaveData | null> {
    const record = await this.getSession(sessionId);
    return record?.saves[record.saves.length - 1]?.data ?? null;
  }

  /**
   * The latest checkpoint of the current run, falling back to the most
   * recent session when the run has no adopted session or no saves yet.
   * This is what the pause menu's "load checkpoint" means in the V2
   * pipeline: the newest save of *this* run, never another run's.
   */
  /**
   * The session a run lookup should read from: the adopted session when
   * given, otherwise the most recently saved session overall. Both
   * latest-save variants share this so they can never disagree about
   * which run is "the current run".
   */
  private async resolveLatestRun(sessionId: string | null): Promise<SessionInfo | undefined> {
    const sessions = await this.listSessions();
    return (
      (sessionId !== null ? sessions.find((info) => info.sessionId === sessionId) : undefined) ??
      sessions[0]
    );
  }

  async loadLatestSaveForRun(
    sessionId: string | null,
  ): Promise<{ sessionId: string; data: GameSaveData } | null> {
    const target = await this.resolveLatestRun(sessionId);
    if (!target) return null;
    const data = await this.loadLatestSave(target.sessionId);
    return data ? { sessionId: target.sessionId, data } : null;
  }

  /**
   * The newest playable checkpoint of the current run: the latest manual
   * or autosave, falling back to the most recent session when the run has
   * no adopted session. Run-start ('initial') checkpoints are not offered
   * here — the angel's continue option means a save the player actually
   * made or the game autosaved during play. Returns null when the target
   * run has no manual/autosave checkpoint at all.
   */
  async loadLatestPlayableSaveForRun(
    sessionId: string | null,
  ): Promise<{ sessionId: string; data: GameSaveData; kind: SaveKind; timestamp: number } | null> {
    const target = await this.resolveLatestRun(sessionId);
    if (!target) return null;
    const record = await this.getSession(target.sessionId);
    const playable = [...(record?.saves ?? [])]
      .reverse()
      .find((entry) => entry.kind === 'manual' || entry.kind === 'autosave');
    if (!playable || (playable.kind !== 'manual' && playable.kind !== 'autosave')) return null;
    return {
      sessionId: target.sessionId,
      data: playable.data,
      kind: playable.kind,
      timestamp: playable.timestamp,
    };
  }

  /**
   * All sessions, most recently saved first.
   * Legacy flat slots and the old single-slot writer are folded into
   * one-off sessions on first read (bounty #33).
   */
  async listSessions(): Promise<SessionInfo[]> {
    await this.migrateLegacySlots();
    const infos: SessionInfo[] = [];
    for (const sessionId of this.knownSessions) {
      const record = await this.getSession(sessionId);
      if (!record || record.saves.length === 0) continue;
      const newest = record.saves[record.saves.length - 1];
      infos.push({
        sessionId,
        createdAt: record.createdAt,
        lastSavedAt: newest.timestamp,
        saveCount: record.saves.length,
        seed: newest.data.worldGeneration?.seed,
        name: record.name,
        starred: record.starred ?? false,
        latestScore: newest.data.score,
      });
    }
    infos.sort(
      (a, b) =>
        b.lastSavedAt - a.lastSavedAt ||
        b.createdAt - a.createdAt ||
        a.sessionId.localeCompare(b.sessionId),
    );
    return infos;
  }

  /** Full record for a session, or null if it does not exist. */
  async getSession(sessionId: string): Promise<SessionRecord | null> {
    const raw = await this.store.load(this.sessionKey(sessionId));
    if (!raw) return null;
    for (const entry of raw.saves ?? []) {
      this.migrate(entry.data);
    }
    return {
      sessionId: raw.sessionId ?? sessionId,
      createdAt: raw.createdAt ?? Date.now(),
      name: raw.name,
      starred: raw.starred ?? false,
      saves: [...(raw.saves ?? [])].sort((a, b) => a.timestamp - b.timestamp),
    };
  }

  /** The session's saves in chronological order (oldest first). */
  async listSessionSaves(sessionId: string): Promise<SessionSaveEntry[]> {
    const record = await this.getSession(sessionId);
    return record
      ? record.saves.map(
          (entry): SessionSaveEntry => ({
            timestamp: entry.timestamp,
            kind: entry.kind,
            data: { ...entry.data },
          }),
        )
      : [];
  }

  /** Export the newest checkpoint of a session as a portable JSON envelope. */
  async exportLatestSave(sessionId: string): Promise<SaveExportFile | null> {
    const saves = await this.listSessionSaves(sessionId);
    const latest = saves[saves.length - 1];
    return latest ? buildSaveExport(sessionId, latest.data) : null;
  }

  /** Import an exported save as a brand-new session (old versions migrate on append). */
  async importSave(text: string): Promise<{ sessionId: string; data: GameSaveData }> {
    const { data } = parseImportedSaveExport(text);
    const sessionId = this.createSessionId();
    await this.appendSave(sessionId, data, 'manual');
    return { sessionId, data };
  }

  /** Load a specific save point from a session by its save timestamp. */
  async loadSave(sessionId: string, timestamp: number): Promise<GameSaveData | null> {
    const record = await this.getSession(sessionId);
    if (!record) return null;
    const entry = record.saves.find((save) => save.timestamp === timestamp);
    if (!entry) return null;
    return entry.data;
  }

  async deleteSession(sessionId: string): Promise<void> {
    await this.deleteSessions([sessionId]);
  }

  async deleteSessions(sessionIds: string[]): Promise<void> {
    await Promise.all(
      sessionIds.map((sessionId) =>
        this.enqueueWrite(async () => {
          await this.store.clear(this.sessionKey(sessionId));
          this.knownSessions.delete(sessionId);
        }),
      ),
    );
  }

  async deleteSave(sessionId: string, timestamp: number): Promise<void> {
    await this.deleteSaves(sessionId, [timestamp]);
  }

  /** Delete multiple save points from a session; an emptied session is dropped. */
  async deleteSaves(sessionId: string, timestamps: number[]): Promise<void> {
    return this.enqueueWrite(() => this.deleteSavesNow(sessionId, timestamps));
  }

  private async deleteSavesNow(sessionId: string, timestamps: number[]): Promise<void> {
    const record = await this.getSession(sessionId);
    if (!record) return;
    const doomed = new Set(timestamps);
    record.saves = record.saves.filter((entry) => !doomed.has(entry.timestamp));
    if (record.saves.length === 0) {
      this.knownSessions.delete(sessionId);
      await this.store.clear(this.sessionKey(sessionId));
    } else {
      this.knownSessions.add(sessionId);
      await this.store.save(this.sessionKey(sessionId), record);
    }
  }

  /** Human-friendly label for a session in the load menu. */
  getSessionLabel(info: SessionInfo): string {
    let label = `${info.name ? `${info.name}\n` : ''}Started ${this.formatTimestamp(info.createdAt)}`;
    if (info.seed && info.seed !== 'default-world') {
      label += `\nSeed: ${info.seed}`;
    }
    label += `\nLast saved ${this.formatTimestamp(info.lastSavedAt)} · ${info.saveCount} saves`;
    return label;
  }

  /** Human-friendly label for a save point inside a session. */
  getSaveLabel(timestamp: number, score: number, kind?: SaveKind): string {
    return `${this.formatTimestamp(timestamp)} · Score ${score}${kind ? `\n${kind === 'autosave' ? 'Autosave' : kind === 'initial' ? 'Run start' : 'Manual save'}` : '\nLegacy checkpoint'}`;
  }

  formatTimestamp(timestamp: number): string {
    const date = new Date(timestamp);
    if (isNaN(date.getTime())) return 'Unknown date';
    return date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    });
  }

  /**
   * Fold pre-session flat slots (date-keyed saves, old autosaves) into
   * standalone sessions so old players do not lose their save games.
   * The wise old snake hoarded every old slot in a secret room; now
   * each one gets its own proper shelf.
   */
  private async migrateLegacySlots(): Promise<void> {
    return this.enqueueWrite(() => this.migrateLegacySlotsNow());
  }

  private async migrateLegacySlotsNow(): Promise<void> {
    if (this.legacyMigrationDone) return;
    this.legacyMigrationDone = true;
    try {
      const storage = safeLocalStorage();
      if (!storage) return;
      const prefix = `${STORAGE_PREFIX}:`;
      const legacySlotIds: string[] = [];
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key && key.startsWith(prefix) && !key.startsWith(`${prefix}${SESSION_KEY_PREFIX}`)) {
          legacySlotIds.push(key.substring(prefix.length));
        }
      }
      for (const slotId of legacySlotIds) {
        try {
          const raw = storage.getItem(`${prefix}${slotId}`);
          if (!raw) continue;
          const data = JSON.parse(raw) as GameSaveData;
          if (!data || typeof data !== 'object') continue;
          this.migrate(data);
          const sessionId = `legacy-${encodeURIComponent(slotId)}`;
          const timestamp = data.timestamp ?? Date.now();
          this.knownSessions.add(sessionId);
          await this.store.save(this.sessionKey(sessionId), {
            sessionId,
            createdAt: timestamp,
            saves: [{ timestamp, data }],
          });
          storage.removeItem(`${prefix}${slotId}`);
        } catch (err) {
          console.warn('[SaveManagerV2] Failed to migrate legacy save slot:', slotId, err);
        }
      }
      // Bounty #33: the old single-slot writer (snakeGameSave) is now
      // migration-only. Fold any leftover slot into its own session so
      // those runs stay loadable from the Load menu, then remove the key
      // for good — one pipeline, one source of truth.
      try {
        const legacyRaw = storage.getItem(LEGACY_SAVE_KEY);
        if (legacyRaw !== null) {
          const parsed = JSON.parse(legacyRaw) as Partial<GameSaveData> & { data?: GameSaveData };
          const legacyData = (parsed.data ?? parsed) as GameSaveData;
          if (legacyData && typeof legacyData === 'object') {
            this.migrate(legacyData);
            const legacySessionId = `legacy-${LEGACY_SAVE_KEY}`;
            const timestamp = legacyData.timestamp ?? Date.now();
            this.knownSessions.add(legacySessionId);
            await this.store.save(this.sessionKey(legacySessionId), {
              sessionId: legacySessionId,
              createdAt: timestamp,
              saves: [{ timestamp, data: legacyData }],
            });
          }
          storage.removeItem(LEGACY_SAVE_KEY);
        }
      } catch (err) {
        console.warn('[SaveManagerV2] Failed to fold the legacy single-slot save:', err);
      }
    } catch (err) {
      console.warn('[SaveManagerV2] Failed to scan for legacy saves:', err);
    }
  }

  private discoverSessions(): void {
    try {
      const storage = safeLocalStorage();
      if (!storage) return;
      const prefix = `${STORAGE_PREFIX}:${SESSION_KEY_PREFIX}`;
      for (let i = 0; i < storage.length; i++) {
        const key = storage.key(i);
        if (key && key.startsWith(prefix)) {
          this.knownSessions.add(key.substring(prefix.length));
        }
      }
    } catch (err) {
      console.warn('[SaveManagerV2] Failed to discover sessions from localStorage:', err);
    }
  }

  private sessionKey(sessionId: string): string {
    return `${SESSION_KEY_PREFIX}${sessionId}`;
  }

  private migrate(data: GameSaveData): GameSaveData {
    if (data.version !== this.VERSION) {
      const currentVersion = data.version ?? '0.0.0';
      if (isVersionLessThan(currentVersion, '2.0.0')) {
        migrateV1toV2(data);
      }
      if (isVersionLessThan(currentVersion, '3.0.0')) {
        migrateV2toV3(data);
      }
    }
    return data;
  }
}

export const saveManagerV2 = new SaveManagerV2();
