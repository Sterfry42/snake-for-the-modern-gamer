import { defaultGameConfig } from '../../config/gameConfig.js';
import { SnakeGame } from '../../game/snakeGame.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import { LocalGameConnection } from '../LocalGameConnection.js';
import { LocalGameSession } from '../LocalGameSession.js';

function createGame(): SnakeGame {
  return new SnakeGame(defaultGameConfig, new QuestRegistry(), {});
}

describe('LocalGameSession', () => {
  beforeEach(() => {
    const storage = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => storage.set(key, value),
      removeItem: (key: string) => storage.delete(key),
      clear: () => storage.clear(),
    });
  });

  it('restores local authority participation after a successful revival', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const session = new LocalGameSession({ game });
    const player = game.getPlayer(game.getLocalPlayerId())!;
    player.alive = false;
    game.setFlag('player.health', game.getPlayerHealth().max);
    session.finishLocalDeathRecovery();
    expect(player.alive).toBe(true);
    expect(player.lifecycle?.kind).toBe('active');
    expect(session.getSnapshot().players[player.id]?.alive).toBe(true);
  });

  it('produces a snapshot with the local player and current room', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const session = new LocalGameSession({ game });

    const snapshot = session.getSnapshot();
    const player = snapshot.players[snapshot.localPlayerId];

    expect(player).toBeDefined();
    expect(player?.isLocal).toBe(true);
    expect(player?.body).toEqual(game.getSnakeBody().map((segment) => ({ ...segment })));
    expect(snapshot.viewport.rooms[player!.roomId]?.room.id).toBe(player?.roomId);
    expect(snapshot.ui.health).toEqual(game.getPlayerHealth());
  });

  it('constructs only one snapshot per action or hazard publish boundary', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const session = new LocalGameSession({ game });
    session.onSnapshot(() => {});
    const build = vi.spyOn(game, 'getSnapshot');
    session.actionStep(false);
    expect(build).toHaveBeenCalledTimes(1);
    build.mockClear();
    session.hazardClockStep();
    expect(build).toHaveBeenCalledTimes(1);
  });

  it('advances unobserved simulation without projecting snapshots and refreshes the next public read', async () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const session = new LocalGameSession({ game });
    const build = vi.spyOn(game, 'getSnapshot');
    await session.advance(100);
    expect(build).not.toHaveBeenCalled();
    const snapshot = session.getSnapshot();
    expect(snapshot.tick).toBe(100);
    expect(snapshot.players[snapshot.localPlayerId]?.body).toEqual(game.getSnakeBody());
    expect(build).toHaveBeenCalledTimes(1);
  });

  it('samples neighboring ground colors without materializing rooms', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const roomId = '40,40,0';
    expect(game.peekCachedRoom(roomId)).toBeUndefined();
    const color = game.getRoomBackgroundColor(roomId);
    expect(game.peekCachedRoom(roomId)).toBeUndefined();
    expect(game.getRoom(roomId).backgroundColor).toBe(color);
    expect(game.getRoomBackgroundColor(roomId)).toBe(color);
  });

  it('reads local render state without consuming replication or building client selectors', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const session = new LocalGameSession({ game });
    const replication = vi.spyOn(game, 'getLocalRoomReplication');
    const selectors = vi.spyOn(game, 'getSceneClientState');
    const frame = session.getLocalRenderSnapshot();
    expect(frame.players[frame.localPlayerId]?.body).toEqual(game.getSnakeBody());
    expect(frame.viewport.rooms[frame.viewport.centerRoomId]?.room.id).toBe(
      game.getCurrentRoom().id,
    );
    expect(replication).not.toHaveBeenCalled();
    expect(selectors).not.toHaveBeenCalled();
    session.getSnapshot();
    expect(replication).toHaveBeenCalledTimes(1);
    expect(selectors).toHaveBeenCalledTimes(1);
  });

  it('copies player body data instead of exposing the snake array directly', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const session = new LocalGameSession({ game });

    const snapshot = session.getSnapshot();
    const snapshotBody = snapshot.players[snapshot.localPlayerId]!.body;
    snapshotBody[0]!.x = 9999;

    expect(game.getSnakeBody()[0]?.x).not.toBe(9999);
  });

  it('routes direction commands through the local connection', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const session = new LocalGameSession({ game });
    const connection = new LocalGameConnection(session);
    const playerId = game.getLocalPlayerId();

    const result = connection.send({
      type: 'setDirection',
      playerId,
      direction: { x: 0, y: -1 },
    });

    expect(result).toEqual({ ok: true });
    expect(session.getSnapshot().players[playerId]?.direction).toEqual({ x: 1, y: 0 });

    session.actionStep(false);

    expect(session.getSnapshot().players[playerId]?.direction).toEqual({ x: 0, y: -1 });
  });

  it('emits snapshots after commands and action steps', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const session = new LocalGameSession({ game });
    const snapshots: number[] = [];

    const unsubscribe = session.onSnapshot((snapshot) => {
      snapshots.push(snapshot.tick);
    });

    const result = session.handleCommand({
      type: 'setDirection',
      playerId: game.getLocalPlayerId(),
      direction: { x: 0, y: -1 },
    });
    session.actionStep(false);
    unsubscribe();

    expect(result.ok).toBe(true);
    expect(snapshots.length).toBeGreaterThanOrEqual(3);
  });

  it('ignores commands for unknown players', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const session = new LocalGameSession({ game });
    const before = session.getSnapshot().players[game.getLocalPlayerId()]?.direction;

    const result = session.handleCommand({
      type: 'setDirection',
      playerId: 'missing-player',
      direction: { x: 0, y: -1 },
    });

    expect(result).toEqual({ ok: false, reason: 'unknown-player' });
    expect(session.getSnapshot().players[game.getLocalPlayerId()]?.direction).toEqual(before);
  });

  it('routes pause and resume commands through the runtime boundary', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const session = new LocalGameSession({ game });
    const connection = new LocalGameConnection(session);
    const playerId = game.getLocalPlayerId();
    const snapshots: number[] = [];
    session.onSnapshot((snapshot) => snapshots.push(snapshot.tick));

    expect(connection.send({ type: 'pause', playerId })).toEqual({ ok: true });
    expect(connection.send({ type: 'resume', playerId })).toEqual({ ok: true });

    expect(snapshots.length).toBeGreaterThanOrEqual(3);
  });

  it('can include and step a debug second player without changing the local player id', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    game.setDebugSecondPlayerEnabled(true);
    const session = new LocalGameSession({ game });

    const before = session.getSnapshot();
    const debugBefore = before.players['debug-player-2'];

    expect(before.localPlayerId).toBe(game.getLocalPlayerId());
    expect(debugBefore).toBeDefined();
    expect(debugBefore?.isLocal).toBe(false);

    session.actionStep(false);

    const debugAfter = session.getSnapshot().players['debug-player-2'];
    expect(debugAfter?.body).not.toEqual(debugBefore?.body);
    expect(debugAfter?.alive).toBe(true);
  });

  it('lets the debug second player consume the shared room apple', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    game.setDebugSecondPlayerEnabled(true);
    const before = game.getSnapshot().players['debug-player-2']!;
    const head = before.body[0]!;
    const roomId = before.roomId;
    const localApple = { x: head.x + 1, y: head.y };
    const room = game.getRoom(roomId);
    const rows = room.layout.map((row) => row.split(''));
    rows[localApple.y]![localApple.x] = '.';
    room.layout = rows.map((row) => row.join(''));
    (
      game as unknown as {
        apples: {
          placeApple(
            roomId: string,
            position: { x: number; y: number },
            type: string,
            snake: { x: number; y: number }[],
          ): void;
        };
      }
    ).apples.placeApple(roomId, localApple, 'normal', [...game.getSnakeBody(), ...before.body]);

    const result = game.stepDebugPlayers();
    const after = game.getSnapshot().players['debug-player-2']!;

    expect(result.appleEaten).toBe(true);
    expect(result.roomsChanged.has(roomId)).toBe(true);
    expect(after.body).toHaveLength(before.body.length + 1);
    expect(game.getApple(roomId)?.position).not.toEqual(localApple);
  });

  it('reports caffeinated apple consumption through the action result', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const head = game.getSnakeBody()[0]!;
    const roomId = game.getCurrentRoom().id;
    const localApple = { x: head.x + 1, y: head.y };
    const room = game.getRoom(roomId);
    const rows = room.layout.map((row) => row.split(''));
    rows[localApple.y]![localApple.x] = '.';
    room.layout = rows.map((row) => row.join(''));
    (
      game as unknown as {
        apples: {
          placeApple(
            roomId: string,
            position: { x: number; y: number },
            type: string,
            snake: { x: number; y: number }[],
          ): void;
        };
      }
    ).apples.placeApple(roomId, localApple, 'caffeinated', [...game.getSnakeBody()]);

    const result = game.actionStep(false);

    expect(result.apple.eaten).toBe(true);
    expect(result.apple.typeId).toBe('caffeinated');
  });

  it('kills the local player when it runs into the debug second player', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    game.bosses.clearAll();
    const room = game.getCurrentRoom();
    room.layout = room.layout.map((row) => '.'.repeat(row.length));
    game.setDebugSecondPlayerEnabled(true);
    const target = game.getSnapshot().players['debug-player-2'].body[0];
    game.placeSnakeBodyAtLocal(room.id, { x: target.x - 1, y: target.y }, { x: 1, y: 0 });
    const result = game.actionStep(false);

    expect(result.status).toBe('dead');
    expect(result.deathReason).toBe('self');
  });

  it('owns the browser save orchestration for local single-player', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const session = new LocalGameSession({ game });
    game.addScore(12);

    session.saveGame();

    expect(session.hasSaveSync()).toBe(true);

    game.setScore(0);
    expect(game.getScore()).toBe(0);

    expect(session.loadGame()).toBe(true);
    expect(game.getScore()).toBe(12);

    session.clearSaveSync();
    expect(session.hasSaveSync()).toBe(false);
  });

  it('routes save, load, and clear through client commands', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const session = new LocalGameSession({ game });
    const connection = new LocalGameConnection(session);
    const playerId = game.getLocalPlayerId();
    game.addScore(7);

    expect(connection.send({ type: 'saveGame', playerId })).toEqual({ ok: true, saved: true });
    expect(session.hasSaveSync()).toBe(true);

    game.setScore(0);

    expect(connection.send({ type: 'loadGame', playerId })).toEqual({ ok: true, loaded: true });
    expect(game.getScore()).toBe(7);

    expect(connection.send({ type: 'clearSave', playerId })).toEqual({ ok: true, cleared: true });
    expect(session.hasSaveSync()).toBe(false);
  });

  it('emits runtime events for apple pickup and death outcomes', () => {
    const game = createGame();
    game.reset({ preserveRunSeed: true });
    const head = game.getSnakeBody()[0]!;
    const roomId = game.getCurrentRoom().id;
    const localApple = { x: head.x + 1, y: head.y };
    const room = game.getRoom(roomId);
    const rows = room.layout.map((row) => row.split(''));
    rows[localApple.y]![localApple.x] = '.';
    room.layout = rows.map((row) => row.join(''));
    (
      game as unknown as {
        apples: {
          placeApple(
            roomId: string,
            position: { x: number; y: number },
            type: string,
            snake: { x: number; y: number }[],
          ): void;
        };
      }
    ).apples.placeApple(roomId, localApple, 'normal', [...game.getSnakeBody()]);
    const session = new LocalGameSession({ game });
    const events: string[] = [];
    session.onEvent((event) => events.push(event.type));

    session.actionStep(false);

    expect(events).toContain('item.picked_up');
    expect(events).toContain('sound.play');
  });
});
