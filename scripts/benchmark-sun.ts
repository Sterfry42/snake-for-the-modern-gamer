// Run with node --import tsx scripts/benchmark-sun.ts [steps] [crowd]
// Add --cpu-prof before --import for stacks, including GC and slow scheduler ticks.
import { createHash } from 'node:crypto';
import { selectRegion } from './simulate-living-world.js';
import { SnakeGame } from '../src/game/snakeGame.js';
import { defaultGameConfig } from '../src/config/gameConfig.js';
import { QuestRegistry } from '../src/quests/questRegistry.js';
import { createBaseActor } from '../src/actors/actorFactory.js';
import { AuthoritativeGameSession } from '../src/session/AuthoritativeGameSession.js';
import { SceneReadReplica } from '../src/session/SceneReadReplica.js';
const args = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const steps = Number(args[0] ?? 300);
const count = Number(args[1] ?? 80);
// Keep telemetry opt-in so the ordinary benchmark does not allocate event records.
const trace = process.argv.includes('--trace');
const details = new Map<string, Map<number, unknown>>();
function watch(game: SnakeGame, phase: string) {
  let step = -1;
  const ticks = new Map<number, unknown>();
  if (trace) {
    details.set(phase, ticks);
    game.getActorSystem().setTelemetrySink((event) => {
      if (step >= 0 && event.type === 'actor.tick') ticks.set(step, event.data);
    });
  }
  return (index: number) => {
    step = index;
  };
}
if (!Number.isInteger(steps) || steps < 10 || !Number.isInteger(count) || count < 0 || count > 240)
  throw Error('Expected at least 10 steps and 0–240 actors');
const rows = new Map<string, { ms: number; step: number }[]>();
function record(name: string, start: number, step: number) {
  if (step < 0) return;
  const row = rows.get(name) ?? [];
  row.push({ ms: performance.now() - start, step });
  rows.set(name, row);
}
function digest(game: SnakeGame) {
  const actors = game.getActorSystem().registry.getAll();
  return {
    actors: actors.length,
    materialized: actors.filter((a) => a.presence?.materialized).length,
    actorHash: createHash('sha256')
      .update(
        JSON.stringify(actors.map((a) => [a.id, a.presence, a.goal, a.relationships, a.memory])),
      )
      .digest('hex')
      .slice(0, 16),
  };
}
const config = { ...defaultGameConfig, rng: { seed: 'living-world-1' } };
const world = new SnakeGame(config, new QuestRegistry());
world.reset();
const region = selectRegion(world);
world.initializeLivingWorld(region.ids);
const worldIndex = watch(world, 'world');
for (let i = -40; i < steps; i++) {
  worldIndex(i);
  const start = performance.now();
  world.advanceLivingWorld((i + 41) * 100);
  record('world', start, i);
}
const game = new SnakeGame(
  { ...config, rng: { seed: 'local-step-benchmark' } },
  new QuestRegistry(),
);
game.reset();
game.bosses.clearAll();
const session = new AuthoritativeGameSession({ game, manageBasicFeatures: true });
for (let i = 0; i < 128; i++) game.getRoom(`${10 + i},20,0`);
const homeId = '12,20,0';
const spread = process.argv.includes('--spread');
for (let i = 0; i < count; i++) {
  const actor = createBaseActor({
    id: 'step-bench-' + i,
    displayName: 'Commuter',
    kind: 'civilian',
    role: 'resident',
    species: 'human',
    thickness: 'thin',
    currentRoomId: homeId,
  });
  actor.goal = { kind: 'work', priority: 10, roomId: homeId, targetPosition: { x: 4, y: 4 } };
  const stride = spread ? 15 : 16;
  actor.presence = {
    roomId: homeId,
    position: {
      x: 1 + (i % stride) * (spread ? 2 : 1),
      y: 1 + Math.floor(i / stride) * (spread && count <= 165 ? 2 : 1),
    },
    materialized: true,
  };
  game.getActorSystem().registry.upsert(actor);
}
game.moveToRoom(homeId, { x: 4, y: 4 });
const replica = new SceneReadReplica(
  { ...config, rng: { seed: game.worldSeed ?? 'local-step-benchmark' } },
  new QuestRegistry(),
  session.getSnapshot(),
);
const actorIndex = watch(game, 'actor');
for (let i = -40; i < steps; i++) {
  actorIndex(i);
  game.setFlag('timeMs', (i + 41) * 100);
  const start = performance.now();
  await game.actorClockStep(100);
  record('actor', start, i);
  const snapshotStart = performance.now();
  const snapshot = session.getSnapshot();
  record('snapshot', snapshotStart, i);
  const hydrateStart = performance.now();
  replica.hydrate(snapshot);
  record('hydrate', hydrateStart, i);
  record('actorWithSnapshot', start, i);
}
actorIndex(-1);
const crowd = digest(game);
// Capture the stage breakdown before sorting the timing rows by elapsed time.
const stages = Array.from({ length: steps }, (_, i) =>
  Object.fromEntries(
    ['actor', 'snapshot', 'hydrate'].map((k) => [k, Number(rows.get(k)?.[i].ms.toFixed(3))]),
  ),
);
for (let i = -40; i < steps; i++) {
  const start = performance.now();
  const result = game.actionStep(false);
  record('action', start, i);
  if (result?.status === 'dead') game.getPlayer(game.getLocalPlayerId()).alive = true;
}
console.log(
  JSON.stringify(
    {
      steps,
      count,
      spread,
      world: digest(world),
      crowd,
      ms: Object.fromEntries(
        [...rows].map(([k, v]) => {
          v.sort((a, b) => a.ms - b.ms);
          const p = (q: number) => +v[Math.ceil(q * v.length) - 1].ms.toFixed(3);
          return [
            k,
            {
              p50: p(0.5),
              p95: p(0.95),
              p99: p(0.99),
              max: p(1),
              slowSteps: v
                .slice(-4)
                .reverse()
                .map(({ step, ms }) => ({
                  step,
                  ms: +ms.toFixed(3),
                  ...(k === 'actorWithSnapshot' ? stages[step] : {}),
                  tick: details.get(k === 'actorWithSnapshot' ? 'actor' : k)?.get(step),
                })),
            },
          ];
        }),
      ),
    },
    null,
    2,
  ),
);
