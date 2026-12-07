import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, dirname, basename } from 'node:path';
import { WebSocket } from 'ws';
import { SnakeGame } from '../../game/snakeGame.js';
import { QuestRegistry } from '../../quests/questRegistry.js';
import { defaultGameConfig } from '../../config/gameConfig.js';
import { parseClientGameplayTrace } from '../GameplayTrace.js';
import { AuthoritativeGameSession } from '../AuthoritativeGameSession.js';
import { WebSocketGameConnection } from '../WebSocketGameConnection.js';
import { createGameServer } from '../../server/createGameServer.js';
import { ServerLogger } from '../../server/ServerLogger.js';
import type { SessionDiagnostic } from '../SessionDiagnostic.js';

const cleanups: Array<() => void | Promise<void>> = [];
afterEach(async () => {
  for (const cleanup of cleanups.splice(0).reverse()) await cleanup();
});

describe('shared gameplay trace', () => {
  it('accepts only bounded observations and strips injected state and credentials', () => {
    const parse = (fields: Record<string, unknown>) =>
      parseClientGameplayTrace(
        JSON.stringify({
          type: 'gameplayTrace',
          event: 'presentation',
          fields,
        }),
      );
    expect(
      parse({ headX: 4, roomId: '0,0,0', resumeToken: 'secret', inventory: { gold: 999 } })?.fields,
    ).toEqual({ headX: 4, roomId: '0,0,0' });
    expect(parse({ headX: '4' })).toBeNull();
    expect(parse({ headX: 1e16 })).toBeNull();
    expect(parse({ roomId: 'x'.repeat(97) })).toBeNull();
    expect(parseClientGameplayTrace('{')).toBeNull();
    expect(parseClientGameplayTrace('x'.repeat(4097))).toBeNull();
    expect(
      parseClientGameplayTrace(
        JSON.stringify({ type: 'gameplayTrace', event: 'execute', fields: {} }),
      ),
    ).toBeNull();
  });

  it('records confirmed apple consumption and limits client floods without changing authority', async () => {
    const game = new SnakeGame(
      { ...defaultGameConfig, rng: { seed: 'trace-apple' } },
      new QuestRegistry(),
    );
    game.reset();
    const room = game.getCurrentRoom();
    room.layout = room.layout.map((row) => '.'.repeat(row.length));
    const apple = game.getApple(room.id)!;
    const direction = apple.position.x >= 3 ? { x: 1, y: 0 } : { x: -1, y: 0 };
    game.placeSnakeBodyAtLocal(
      room.id,
      { x: apple.position.x - direction.x, y: apple.position.y },
      direction,
    );
    const session = new AuthoritativeGameSession({ game, manageBasicFeatures: true });
    const records: SessionDiagnostic[] = [];
    const server = createGameServer(session, {
      gameplayTrace: true,
      onDiagnostic: (entry) => records.push(entry),
    });
    cleanups.push(() => server.close());
    const port = await server.listen(0);
    const client = new WebSocketGameConnection(`ws://127.0.0.1:${port}/game`);
    cleanups.push(() => client.disconnect());
    await client.ready;
    game.runForPlayer(client.playerId!, () =>
      game.placeSnakeBodyAtLocal(
        room.id,
        { x: apple.position.x - direction.x, y: apple.position.y },
        direction,
      ),
    );
    // Connected steering reserves a turn-commit grace period before the first step.
    for (let frame = 0; frame < 15; frame++) await session.advance(20);
    await vi.waitFor(() =>
      expect(
        records.some(
          (entry) =>
            entry.event === 'trace.client.outcome-received' &&
            entry.fields?.appleOutcome === 'eaten',
        ),
      ).toBe(true),
    );
    const serverOutcome = records.find(
      (entry) =>
        entry.event === 'trace.server.outcome-sent' && entry.fields?.appleOutcome === 'eaten',
    )!;
    const clientOutcome = records.find(
      (entry) =>
        entry.event === 'trace.client.outcome-received' && entry.fields?.appleOutcome === 'eaten',
    )!;
    expect(clientOutcome.fields?.outcomeSequence).toBe(serverOutcome.fields?.outcomeSequence);
    const socket = new WebSocket(`ws://127.0.0.1:${port}/game`);
    cleanups.push(() => {
      socket.close();
    });
    await new Promise<void>((resolve) => socket.once('message', () => resolve()));
    const before = session.getSnapshot();
    for (let i = 0; i < 245; i++)
      socket.send(
        JSON.stringify({
          type: 'gameplayTrace',
          event: 'presentation',
          fields: { headX: 999, score: 999 },
        }),
      );
    await vi.waitFor(() =>
      expect(records.some((entry) => entry.event === 'trace.client.rate-limited')).toBe(true),
    );
    expect(session.getSnapshot().players).toEqual(before.players);
    expect(
      records.filter(
        (entry) => entry.event === 'trace.client.presentation' && entry.fields?.headX === 999,
      ),
    ).toHaveLength(240);
  });

  it.each([false, true])(
    'correlates real client/server traffic in one file only when enabled=%s',
    async (enabled) => {
      const directory = await mkdtemp(join(tmpdir(), 'snake-gameplay-trace-'));
      cleanups.push(async () => {
        if (
          dirname(directory) !== tmpdir() ||
          !basename(directory).startsWith('snake-gameplay-trace-')
        )
          throw new Error('Unexpected trace directory');
        await rm(directory, { recursive: true, force: true });
      });
      const logger = await ServerLogger.create({ directory });
      cleanups.push(() => logger.close());
      const records: SessionDiagnostic[] = [];
      const session = await AuthoritativeGameSession.create({ requireCharacterCreation: false });
      const server = createGameServer(session, {
        gameplayTrace: enabled,
        onDiagnostic: (entry) => {
          records.push(entry);
          logger.log(entry);
        },
      });
      cleanups.push(() => server.close());
      const port = await server.listen(0);
      const client = new WebSocketGameConnection(`ws://127.0.0.1:${port}/game`);
      cleanups.push(() => client.disconnect());
      await client.ready;
      // An ordinary command exercises both directions without depending on the simulation timer.
      await client.send({ type: 'playerInteraction', playerId: client.playerId!, mode: 'playing' });
      client.getMovementPresentation();
      await session.advance(100);
      await client.send({ type: 'playerInteraction', playerId: client.playerId!, mode: 'playing' });
      if (enabled) {
        await vi.waitFor(() => {
          expect(records.some((entry) => entry.event === 'trace.client.result-received')).toBe(
            true,
          );
          expect(records.some((entry) => entry.event === 'trace.server.movement-sent')).toBe(true);
          expect(records.some((entry) => entry.event === 'trace.client.presentation')).toBe(true);
        });
        const movement = records.find((entry) => entry.event === 'trace.server.movement-sent')!;
        await vi.waitFor(() =>
          expect(
            records.some(
              (entry) =>
                entry.event === 'trace.client.state-received' &&
                entry.fields?.movementSequence === movement.fields?.movementSequence &&
                entry.fields?.epoch === movement.fields?.epoch,
            ),
          ).toBe(true),
        );
        const received = records.find((entry) => entry.event === 'trace.server.command-received')!;
        const sent = records.find((entry) => entry.event === 'trace.client.command-sent')!;
        expect(sent.fields?.requestId).toBe(received.fields?.requestId);
        expect(sent.fields?.connectionId).toBe(received.fields?.connectionId);
        expect(sent.fields?.playerId).toBe(client.playerId);
        expect(sent.fields?.untrusted).toBe(true);
        expect(
          records.find((entry) => entry.event === 'trace.client.result-received')?.fields
            ?.elapsedMs,
        ).toBeGreaterThanOrEqual(0);
        await logger.flush();
        const contents = await readFile(logger.path, 'utf8');
        expect(contents).toContain('trace.server.command-received');
        expect(contents).toContain('trace.client.command-sent');
        expect(contents).not.toContain('resumeToken');
      } else {
        expect(records.filter((entry) => entry.event.startsWith('trace.'))).toEqual([]);
      }
    },
  );
});
