import type { SaveStore } from '../storage/SaveStore.js';
export type { SaveStore } from '../storage/SaveStore.js';
import {
  LocalStorageSaveStore,
  LocalStorageQuotaExceededError,
} from '../storage/LocalStorageSaveStore.js';
import { safeLocalStorage } from '../storage/localStorage.js';
import { isVersionLessThan, migrateV1toV2, migrateV2toV3, type GameSaveData } from './saveTypes.js';

const STORAGE_PREFIX = 'snake-save';
const SESSION_KEY_PREFIX = 'sess:';
/** Legacy limits retained for callers that display old save formats. */
const MAX_SAVES_PER_SESSION = 5;
const MAX_SAVE_SESSIONS = 20;
export const MAX_AUTOSAVES_PER_SESSION = 2;
export type SaveKind = 'manual' | 'autosave' | 'initial';
// Conservative UTF-16 estimate: localStorage commonly allows about 5 MiB.
// This is a heuristic, not a browser-reported quota; actual errors still drive recovery.
const SOFT_STORAGE_CHARS = Math.floor(5 * 1024 * 1024 / 2 * .8);

export { type GameSaveData } from './saveTypes.js';

export { MAX_SAVES_PER_SESSION, MAX_SAVE_SESSIONS };

/** A single save point inside a session. */
export interface SessionSaveEntry {
  /** Epoch ms of when this save was written. */
  timestamp: number;
  /** Untagged legacy entries are protected, never guessed to be autosaves. */
  kind?: SaveKind;
  data: GameSaveData;
}

/**
 * A save session: one unique game run. A "New Game" starts a brand-new
 * session; loading any save reuses the session that save belongs to.
 * Autosaves rotate independently; manual and legacy saves remain until explicitly deleted.
 */
export interface SessionRecord {
  sessionId: string;
  /** Epoch ms when the session (game run) was created. */
  createdAt: number;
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
   * Keeps the most recent two autosaves plus protected manual checkpoints.
   */
  async appendSave(sessionId: string, data: GameSaveData, kind: SaveKind = 'manual'): Promise<void> {
    return this.enqueueWrite(() => this.appendSaveNow(sessionId, data, kind));
  }

  private async appendSaveNow(sessionId: string, data: GameSaveData, kind: SaveKind): Promise<void> {
    const existing = await this.getSession(sessionId);
    const record: SessionRecord = existing
      ? {
          sessionId,
          createdAt: existing.createdAt,
          saves: [...existing.saves],
        }
      : { sessionId, createdAt: Date.now(), saves: [] };
    this.migrate(data);
    const previousTimestamp = record.saves[record.saves.length - 1]?.timestamp ?? 0;
    const timestamp = Math.max(Date.now(), previousTimestamp + 1);
    record.saves.push({ timestamp, kind, data });
    // Manual and legacy checkpoints are never rotated automatically.
    const autos = record.saves.filter(entry => entry.kind === 'autosave');
    const expired = new Set(autos.slice(0, Math.max(0, autos.length - MAX_AUTOSAVES_PER_SESSION)).map(entry => entry.timestamp));
    record.saves = record.saves.filter(entry => !expired.has(entry.timestamp));
    const removeLocalAuto = () => {
      const index = record.saves.findIndex(entry => entry.kind === 'autosave' && entry.timestamp !== timestamp);
      if (index < 0) return false;
      record.saves.splice(index, 1);
      return true;
    };
    if (this.store instanceof LocalStorageSaveStore) {
      while (this.store.estimateCharsAfterSave(this.sessionKey(sessionId), record) > SOFT_STORAGE_CHARS) {
        if (removeLocalAuto()) continue;
        if (!(await this.reclaimOldSave(sessionId))) break;
      }
    }
    while (true) {
      try {
        await this.store.save(this.sessionKey(sessionId), record);
        this.knownSessions.add(sessionId);
        return;
      } catch (error) {
        if (!(error instanceof LocalStorageQuotaExceededError)) throw error;
        if (removeLocalAuto()) continue;
        if (!(await this.reclaimOldSave(sessionId))) throw error;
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

  private async reclaimOldSave(protectedSessionId: string): Promise<boolean> {
    const records = await this.oldestOtherSessions(protectedSessionId);
    const candidates = records.flatMap(record => record.saves.slice(0, -1)
      .filter(entry => entry.kind === 'autosave')
      .map(entry => ({ record, timestamp: entry.timestamp })))
      .sort((a, b) => a.timestamp - b.timestamp || a.record.sessionId.localeCompare(b.record.sessionId));
    const candidate = candidates[0];
    if (!candidate) return false;
    // Preserve each run's newest recovery point, even when it is an autosave.
    // A failed replacement never clears the existing storage key.
    const record = { ...candidate.record, saves: candidate.record.saves.filter(entry => entry.timestamp !== candidate.timestamp) };
    await this.store.save(this.sessionKey(record.sessionId), record);
    return true;
  }

  /**
   * All sessions, most recently saved first.
   * Legacy flat slots (pre-session saves) are folded into one-off sessions.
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
      saves: [...(raw.saves ?? [])].sort((a, b) => a.timestamp - b.timestamp),
    };
  }

  /** The session's saves in chronological order (oldest first). */
  async listSessionSaves(sessionId: string): Promise<SessionSaveEntry[]> {
    const record = await this.getSession(sessionId);
    return record
      ? record.saves.map(
          (entry): SessionSaveEntry => ({ timestamp: entry.timestamp, kind: entry.kind, data: { ...entry.data } }),
        )
      : [];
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
    let label = `Started ${this.formatTimestamp(info.createdAt)}`;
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
