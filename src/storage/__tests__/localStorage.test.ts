import { describe, expect, it } from 'vitest';
import { readLocalStorageValue, writeLocalStorageValue } from '../localStorage.js';

function fakeStorage(): Storage {
  const items = new Map<string, string>();
  return {
    getItem: (key: string) => items.get(key) ?? null,
    setItem: (key: string, value: string) => {
      items.set(key, value);
    },
    removeItem: (key: string) => {
      items.delete(key);
    },
    clear: () => items.clear(),
    key: (index: number) => [...items.keys()][index] ?? null,
    get length() {
      return items.size;
    },
  };
}

describe('safe localStorage string helpers', () => {
  it('round-trips values through an injected storage', () => {
    const storage = fakeStorage();
    writeLocalStorageValue('snake.test', 'on', storage);
    expect(readLocalStorageValue('snake.test', storage)).toBe('on');
    expect(readLocalStorageValue('snake.missing', storage)).toBeNull();
  });
  it('tolerates missing and throwing storage', () => {
    expect(readLocalStorageValue('snake.test', null)).toBeNull();
    expect(() => writeLocalStorageValue('snake.test', 'on', null)).not.toThrow();
    const blocked: Storage = {
      getItem: () => {
        throw new Error('blocked');
      },
      setItem: () => {
        throw new Error('blocked');
      },
      removeItem: () => undefined,
      clear: () => undefined,
      key: () => null,
      length: 0,
    };
    expect(readLocalStorageValue('snake.test', blocked)).toBeNull();
    expect(() => writeLocalStorageValue('snake.test', 'on', blocked)).not.toThrow();
  });
});
