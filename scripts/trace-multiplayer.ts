import { mkdir, mkdtemp } from 'node:fs/promises';
import { resolve, join } from 'node:path';
import { ServerLogger } from '../src/server/ServerLogger.js';
import { AuthoritativeGameSession } from '../src/session/AuthoritativeGameSession.js';
import { createGameServer } from '../src/server/createGameServer.js';
import { defaultGameConfig } from '../src/config/gameConfig.js';

// Each reproduction has its own log directory and an ephemeral, deterministic world.
const root = resolve(process.env.SNAKE_LOG_DIRECTORY ?? '.snake-server-logs');
await mkdir(root, { recursive: true });
const directory = await mkdtemp(join(root, 'duel-'));
const logger = await ServerLogger.create({ directory });
const seed = process.env.SNAKE_TRACE_SEED ?? 'duel-trace';
const session = await AuthoritativeGameSession.create({
  config: { ...defaultGameConfig, rng: { seed } },
});
const server = createGameServer(session, { gameplayTrace: true, onDiagnostic: logger.log });
let closing = false;
async function shutdown(): Promise<void> {
  if (closing) return;
  closing = true;
  try {
    await server.close();
  } finally {
    await logger.close();
  }
}
try {
  const port = await server.listen(Number(process.env.PORT ?? 8788), '127.0.0.1');
  logger.log({ level: 'info', event: 'trace.harness-started', fields: { seed, port } });
  session.start((error) => {
    logger.log({ level: 'error', event: 'simulation.stopped', fields: { error } });
    void shutdown();
  });
  console.info(`Shared trace: ${logger.path}`);
  for (const name of ['Alice', 'Bob']) {
    const url = new URL(
      process.env.SNAKE_TRACE_CLIENT_URL ?? 'http://localhost:5173/snake-for-the-modern-gamer/',
    );
    url.searchParams.set('server', `ws://127.0.0.1:${port}/game`);
    url.searchParams.set('playerName', name);
    url.searchParams.set('enter', '1');
    console.info(`${name}: ${url.href}`);
  }
  console.info(
    'Open each link in a separate browser profile for independent characters. Ctrl+C flushes the trace.',
  );
  process.on('SIGINT', () => {
    void shutdown();
  });
  process.on('SIGTERM', () => {
    void shutdown();
  });
} catch (error) {
  await shutdown();
  throw error;
}
