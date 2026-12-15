import { defaultGameConfig } from '../../config/gameConfig.js';
import { SnakeGame } from '../../game/snakeGame.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import { clearSavedGameData, getSavedGameData } from '../../game/saveManager.js';
import type { GameSaveData } from '../../game/saveTypes.js';
import { MemorySaveStore } from '../../storage/MemorySaveStore.js';
import { LocalGameConnection } from '../LocalGameConnection.js';
import { LocalGameSession } from '../LocalGameSession.js';

function createGame(): SnakeGame {
  return new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
}

/**
 * Bounty #33 regression coverage: one authoritative persistence pipeline.
 * The legacy single slot must stay dead for every session save path, and the
 * canonical store must round-trip runs through both the synchronous runtime
 * contract and the async command contract. The wise old snake checks the
 * paperwork twice.
 */
describe('canonical save pipeline (bounty #33)', () => {
  beforeEach(() => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear(),
    });
    clearSavedGameData();
  });

  it('never revives the legacy single slot from any session save path', async () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const store = new MemorySaveStore<GameSaveData>();
    const session = new LocalGameSession({ game, saveStore: store });
    const playerId = game.getLocalPlayerId();

    session.saveGame();
    await session.save();
    await session.executeCommand({ type: 'saveGame', playerId });

    expect(getSavedGameData()).toBeNull();
    expect(await store.has('default')).toBe(true);
    expect(await session.hasSave()).toBe(true);
  });

  it('round-trips through the sync command path without touching the legacy slot', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const session = new LocalGameSession({ game });
    const connection = new LocalGameConnection(session);
    const playerId = game.getLocalPlayerId();
    game.addScore(21);

    expect(connection.send({ type: 'saveGame', playerId })).toEqual({ ok: true, saved: true });
    expect(session.hasSaveSync()).toBe(true);
    expect(getSavedGameData()).toBeNull();

    game.setScore(0);

    expect(connection.send({ type: 'loadGame', playerId })).toEqual({ ok: true, loaded: true });
    expect(game.getScore()).toBe(21);
    expect(getSavedGameData()).toBeNull();

    expect(connection.send({ type: 'clearSave', playerId })).toEqual({ ok: true, cleared: true });
    expect(session.hasSaveSync()).toBe(false);
    expect(getSavedGameData()).toBeNull();
  });

  it('bakes command choices into the stored checkpoint', async () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const store = new MemorySaveStore<GameSaveData>();
    const session = new LocalGameSession({ game, saveStore: store });

    await session.executeCommand({
      type: 'saveGame',
      playerId: game.getLocalPlayerId(),
      religionChoice: { id: 'test-religion', mods: { devotion: 1 } },
      classChoice: { id: 'test-class', mods: {} },
      backgroundChoice: { id: 'test-background', mods: {} },
    });

    const saved = await store.load('default');
    expect(saved?.religionId).toBe('test-religion');
    expect(saved?.classId).toBe('test-class');
    expect(saved?.backgroundId).toBe('test-background');
    expect(getSavedGameData()).toBeNull();
  });

  it('restores a saved run into a fresh session sharing the same store', async () => {
    const gameA = createGame();
    gameA.reset({ preserveRunSeed: true });
    const store = new MemorySaveStore<GameSaveData>();
    const sessionA = new LocalGameSession({ game: gameA, saveStore: store });
    gameA.addScore(33);
    await sessionA.executeCommand({ type: 'saveGame', playerId: gameA.getLocalPlayerId() });

    const gameB = createGame();
    gameB.reset({ preserveRunSeed: true });
    const sessionB = new LocalGameSession({ game: gameB, saveStore: store });
    expect(gameB.getScore()).not.toBe(33);

    const result = await sessionB.executeCommand({
      type: 'loadGame',
      playerId: gameB.getLocalPlayerId(),
    });

    expect(result.ok).toBe(true);
    expect(gameB.getScore()).toBe(33);
  });

  it('reports and clears the canonical store instead of a hidden slot', async () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const store = new MemorySaveStore<GameSaveData>();
    const session = new LocalGameSession({ game, saveStore: store });

    expect(await session.hasSave()).toBe(false);
    expect(session.hasSaveSync()).toBe(false);

    session.saveGame();
    await session.save();
    expect(await session.hasSave()).toBe(true);
    expect(session.hasSaveSync()).toBe(true);

    session.clearSaveSync();
    expect(session.hasSaveSync()).toBe(false);

    // The queued sync clear settles through the ordered write queue.
    await session.executeCommand({ type: 'clearSave', playerId: game.getLocalPlayerId() });
    expect(await store.has('default')).toBe(false);
    expect(await session.hasSave()).toBe(false);
  });
});
