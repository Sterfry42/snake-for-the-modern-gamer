import { MemorySaveStore } from '../MemorySaveStore.js';

describe('MemorySaveStore', () => {
  it('round-trips records with clone isolation', async () => {
    const store = new MemorySaveStore<{ score: number }>();

    expect(await store.has('slot')).toBe(false);
    expect(await store.load('slot')).toBeNull();

    const data = { score: 7 };
    await store.save('slot', data);
    expect(await store.has('slot')).toBe(true);

    const loaded = await store.load('slot');
    expect(loaded).toEqual(data);

    // Mutating any handed-out copy must not reach the stored record —
    // the durable stores serialize by nature, so memory must too.
    loaded!.score = 99;
    data.score = 42;
    expect((await store.load('slot'))?.score).toBe(7);

    await store.clear('slot');
    expect(await store.has('slot')).toBe(false);
    expect(await store.load('slot')).toBeNull();
  });

  it('keeps slots independent', async () => {
    const store = new MemorySaveStore<{ n: number }>();
    await store.save('a', { n: 1 });
    await store.save('b', { n: 2 });
    expect((await store.load('a'))?.n).toBe(1);
    expect((await store.load('b'))?.n).toBe(2);
    await store.clear('a');
    expect((await store.load('b'))?.n).toBe(2);
  });
});
