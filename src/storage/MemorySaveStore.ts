import type { SaveStore } from './SaveStore.js';

/**
 * In-memory save store — the default persistence for sessions that were not
 * given a durable store. Records live only as long as the process, but they
 * round-trip through the same canonical SaveStore pipeline as disk stores, so
 * no gameplay code has to know (or care) which backend is underneath.
 *
 * Saves and loads are structured-cloned: the durable stores (localStorage,
 * files) serialize by nature, and an in-memory store that aliased caller
 * objects would quietly break that equivalence.
 */
export class MemorySaveStore<TSaveData> implements SaveStore<TSaveData> {
  private readonly records = new Map<string, TSaveData>();

  async load(slotId: string): Promise<TSaveData | null> {
    const record = this.records.get(slotId);
    return record === undefined ? null : structuredClone(record);
  }

  async save(slotId: string, data: TSaveData): Promise<void> {
    this.records.set(slotId, structuredClone(data));
  }

  async clear(slotId: string): Promise<void> {
    this.records.delete(slotId);
  }

  async has(slotId: string): Promise<boolean> {
    return this.records.has(slotId);
  }
}
