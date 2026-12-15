/**
 * Standalone, accelerated living-world observation. No UI, server, save slot,
 * synthetic player, or Vitest dependency. All output is a single ordered JSONL.
 */
import { closeSync, mkdirSync, openSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { performance } from 'node:perf_hooks';
import { execFileSync } from 'node:child_process';
import { SnakeGame } from '../src/game/snakeGame.js';
import { defaultGameConfig } from '../src/config/gameConfig.js';
import { QuestRegistry } from '../src/quests/questRegistry.js';
import { createRng } from '../src/core/rng.js';
import { RoomGenerator } from '../src/world/roomGenerator.js';
import { parseCoordinateRoomId } from '../src/world/roomAddress.js';
import { DAY_PHASE_DURATIONS_MS } from '../src/world/atmosphereTypes.js';
import type { Actor, ActorGoal } from '../src/actors/actorTypes.js';
import type { TownStructure } from '../src/world/town.js';

const RADIUS = 7;
const STEP_MS = 100;
const DAY_MS = Object.values(DAY_PHASE_DURATIONS_MS).reduce((sum, ms) => sum + ms, 0);
const BUFFER_LIMIT = 256 * 1024;

function gitRevision(): string | undefined {
  try {
    return execFileSync('git', ['rev-parse', 'HEAD'], {
      encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'],
    }).trim();
  } catch { return undefined; }
}

function json(value: unknown): string {
  return JSON.stringify(value, (_key, entry) =>
    entry instanceof Map ? Object.fromEntries(entry) :
    entry instanceof Set ? [...entry] : entry
  ) ?? 'null';
}

export function regionIds(x: number, y: number): string[] {
  const ids: string[] = [];
  for (let row = y - RADIUS; row <= y + RADIUS; row++) {
    for (let col = x - RADIUS; col <= x + RADIUS; col++) ids.push(`${col},${row},0`);
  }
  return ids;
}

function containsTown(ids: ReadonlySet<string>, town: TownStructure): boolean {
  return town.physicalRoomIds.length > 0 &&
    town.physicalRoomIds.every(id => ids.has(id)) &&
    ids.has(town.entranceRoomId);
}

/**
 * Probe only deterministic town membership, using a separate RNG. Keep the
 * requested seed. Prefer the origin when it contains a complete living town;
 * otherwise relocate the region to a naturally generated town. Fail boundedly.
 */
export function selectRegion(game: SnakeGame, searchRadius = 40) {
  if (!Number.isSafeInteger(searchRadius) || searchRadius < RADIUS || searchRadius > 200) {
    throw new Error('search-radius must be an integer from 7 through 200');
  }
  const generator = new RoomGenerator(
    defaultGameConfig.grid,
    defaultGameConfig.world,
    createRng(game.worldSeed),
    game.getWorldGenerationIdentity(),
  );
  const origin = regionIds(0, 0);
  const originSet = new Set(origin);
  let relocation: { center: { x: number; y: number }; ids: string[]; townId: string } | undefined;
  const inspected = new Set<string>();
  for (let distance = 0; distance <= searchRadius; distance++) {
    // Finish the origin square first; thereafter take the closest suitable town.
    for (let y = -distance; y <= distance; y++) {
      for (let x = -distance; x <= distance; x++) {
        if (Math.max(Math.abs(x), Math.abs(y)) !== distance) continue;
        const id = `${x},${y},0`;
        if (!generator.hasTownDistrict(id)) continue;
        const town = generator.generate(id).town;
        if (!town || inspected.has(town.id)) continue;
        inspected.add(town.id);
        if (containsTown(originSet, town)) {
          return { center: { x: 0, y: 0 }, ids: origin, townId: town.id };
        }
        const entrance = parseCoordinateRoomId(town.entranceRoomId);
        if (!entrance || entrance.z !== 0) continue;
        const ids = regionIds(entrance.x, entrance.y);
        if (!relocation && containsTown(new Set(ids), town)) {
          relocation = { center: { x: entrance.x, y: entrance.y }, ids, townId: town.id };
        }
      }
    }
    if (distance >= RADIUS && relocation) return relocation;
  }
  throw new Error(`No complete natural town found within search radius ${searchRadius}; increase --search-radius or choose another seed`);
}

class JsonlWriter {
  private readonly fd: number;
  private pending: string[] = [];
  private bytes = 0;
  private sequence = 0;
  private closed = false;
  constructor(readonly path: string) {
    mkdirSync(dirname(path), { recursive: true });
    this.fd = openSync(path, 'wx');
  }
  write(simMs: number, type: string, data: unknown): void {
    if (this.closed) throw new Error('JSONL writer is closed');
    const line = json({ seq: ++this.sequence, simMs, type, data }) + '\n';
    this.pending.push(line);
    this.bytes += Buffer.byteLength(line);
    if (this.bytes >= BUFFER_LIMIT) this.flush();
  }
  flush(): void {
    if (!this.pending.length) return;
    writeFileSync(this.fd, this.pending.join(''), 'utf8');
    this.pending = [];
    this.bytes = 0;
  }
  close(): void {
    if (this.closed) return;
    try { this.flush(); } finally { this.closed = true; closeSync(this.fd); }
  }
  get records(): number { return this.sequence; }
}

function goalIdentity(goal?: ActorGoal): string {
  // A moving target updates the raw goal field but is not a new commitment.
  return goal ? json([goal.kind, goal.roomId, goal.targetActorId, goal.reason, goal.priority]) : '';
}

function actorChanges(before: Actor, after: Actor): Record<string, { before?: unknown; after?: unknown }> {
  const keys = new Set([...Object.keys(before), ...Object.keys(after)] as (keyof Actor)[]);
  const changes: Record<string, { before?: unknown; after?: unknown }> = {};
  for (const key of keys) {
    if (Object.is(before[key], after[key]) || json(before[key]) === json(after[key])) continue;
    changes[key] = { before: before[key], after: after[key] };
  }
  return changes;
}

interface RunOptions {
  seed: string;
  durationMs: number;
  searchRadius: number;
  checkpointMs: number;
  out: string;
  goals: boolean;
}

export async function runLivingWorld(options: RunOptions): Promise<void> {
  const writer = new JsonlWriter(options.out);
  const started = performance.now();
  let nowMs = 0;
  const write = (type: string, data: unknown) => writer.write(nowMs, type, data);
  const say = (message: string) => console.log(`[${(nowMs / 1000).toFixed(1)}s] ${message}`);
  let goalsStarted = 0;
  let goalsEnded = 0;
  let phaseGoalsStarted = 0;
  let phaseGoalsEnded = 0;
  let failures = 0;
  let interrupted = false;
  const stop = () => { interrupted = true; };
  process.once('SIGINT', stop);
  process.once('SIGTERM', stop);
  try {
    write('run.start', {
      schema: 1, requestedSeed: options.seed, durationMs: options.durationMs,
      nodeVersion: process.version, gitRevision: gitRevision(),
      dayMs: DAY_MS, stepMs: STEP_MS, fidelity: 'adaptive-sticky',
      checkpointMs: options.checkpointMs, searchRadius: options.searchRadius,
      boundary: 'unrestricted coarse travel; detailed surface focus limited to selected region and town interiors',
      clocks: ['atmosphere', 'actor', 'bullet', 'faction', 'rumor', 'business-recovery'],
      excluded: ['player actions', 'player wanderer director', 'player hazards', 'legacy animal/enemy autonomous clocks'],
      exploration: 'unchanged bootstrap visited-room count; no synthetic exploration',
      wallStartedAt: new Date().toISOString(),
    });
    const game = new SnakeGame(
      { ...defaultGameConfig, rng: { seed: options.seed } },
      new QuestRegistry(),
    );
    game.reset();
    const actors = game.getActorSystem();
    const region = selectRegion(game, options.searchRadius);
    const scope = new Set(region.ids);
    const actualTowns = new Map<string, TownStructure>();
    for (const id of region.ids) {
      const town = game.getRoom(id).town;
      if (town && containsTown(scope, town)) actualTowns.set(town.id, town);
    }
    if (!actualTowns.size) throw new Error('Authoritative generation did not produce a complete town in the selected region');
    write('region.selected', {
      seed: game.worldSeed, worldIdentity: game.getWorldGenerationIdentity(), center: region.center,
      roomIds: region.ids, towns: [...actualTowns.values()],
      selectedTownId: actualTowns.has(region.townId) ? region.townId : actualTowns.keys().next().value,
    });
    say(`✓ Region selected: 225 rooms; ${actualTowns.size} complete town(s); center ${region.center.x},${region.center.y}`);
    for (const actor of actors.registry.getAll()) write('actor.initial', actor);
    actors.registry.setMutationSink((before, after) => {
      const id = after?.id ?? before?.id;
      if (!before && after) write('actor.created', after);
      else if (before && !after) write('actor.removed', before);
      else if (before && after) {
        const changes = actorChanges(before, after);
        if (Object.keys(changes).length) write('actor.delta', { actorId: id, changes });
        const oldRoom = before.currentRoomId;
        const newRoom = after.currentRoomId;
        if (oldRoom !== newRoom && oldRoom && newRoom &&
            parseCoordinateRoomId(oldRoom)?.z === 0 && parseCoordinateRoomId(newRoom)?.z === 0) {
          if (scope.has(oldRoom ?? '') && !scope.has(newRoom)) {
            write('scope.exit', { actorId: id, from: oldRoom, to: newRoom });
          } else if (!scope.has(oldRoom ?? '') && scope.has(newRoom)) {
            write('scope.enter', { actorId: id, from: oldRoom, to: newRoom });
          }
        }
      }
      if (goalIdentity(before?.goal) !== goalIdentity(after?.goal)) {
        if (before?.goal) {
          goalsEnded++;
          phaseGoalsEnded++;
          write('goal.ended', {
            actorId: id, goal: before.goal, next: after?.goal,
            outcome: !after ? 'actor-removed' : after.goal ? 'replaced' : 'cleared',
          });
          if (options.goals) say(`✓ ${before.displayName}: goal ended (${before.goal.kind}; not necessarily completed)`);
        }
        if (after?.goal) {
          goalsStarted++;
          phaseGoalsStarted++;
          write('goal.began', { actorId: id, goal: after.goal, previous: before?.goal });
          if (options.goals) say(`✓ ${after.displayName}: goal began (${after.goal.kind}: ${after.goal.reason ?? 'unspecified'})`);
        }
      }
    });
    actors.setTelemetrySink(event => write('actor.telemetry', event));
    actors.events.setEventSink(event => {
      write('world.event', event);
      say(`✓ World event: ${event.type} — ${event.summary}`);
    });
    game.initializeLivingWorld(region.ids);
    let observation = game.getLivingWorldObservation();
    let phase = '';
    let previousFocus = '';
    let previousFactions = '';
    let previousRumors = '';
    let previousEvents = new Map<string, string>();
    const revisions = new Map<string, number>();
    const mismatch = new Set<string>();

    function observe(): void {
      observation = game.getLivingWorldObservation();
      const focus = json(observation.focus);
      if (focus !== previousFocus) {
        write('fidelity.focus', { detailedRooms: observation.focus, policy: 'sticky' });
        previousFocus = focus;
      }
      const factions = json(observation.factions);
      if (factions !== previousFactions) {
        write('faction.state', observation.factions);
        previousFactions = factions;
      }
      const events = new Map<string, string>();
      for (const event of observation.factions.currentEvents) {
        events.set(event.id, event.phase);
        const previous = previousEvents.get(event.id);
        if (previous === event.phase) continue;
        write('scenario.phase', { previous, event });
        say(`✓ Scenario ${previous ? `${previous} → ${event.phase}` : 'started'}: ${event.type} (${event.roomId ?? 'global'})`);
      }
      for (const [id, oldPhase] of previousEvents) {
        if (!events.has(id)) write('scenario.removed', { id, previous: oldPhase });
      }
      previousEvents = events;
      const rumors = json(observation.rumors);
      if (rumors !== previousRumors) {
        write('rumor.state', observation.rumors);
        previousRumors = rumors;
      }
      const nextPhase = `${observation.atmosphere.worldDay}:${observation.atmosphere.dayPhase}`;
      if (nextPhase !== phase) {
        write('world.phase', observation.atmosphere);
        say(`✓ Day/phase ${nextPhase}; ${actors.registry.getSize()} Actors; ${observation.focus.length} detailed rooms; goals +${phaseGoalsStarted}/-${phaseGoalsEnded}`);
        phase = nextPhase;
        phaseGoalsStarted = phaseGoalsEnded = 0;
      }
    }

    function checkpoint(label: string): void {
      write('checkpoint.start', { label, observation, systems: game.getLivingWorldCheckpoint() });
      for (const actor of actors.registry.getAll()) write('checkpoint.actor', actor);
      const current = game.getRoomRevisions();
      for (const [id, revision] of current) {
        if (revisions.get(id) === revision) continue;
        const room = game.peekCachedRoom(id);
        if (room) {
          write('checkpoint.room', { id, revision, room });
          revisions.set(id, revision);
        }
      }
      for (const id of revisions.keys()) {
        if (!current.has(id)) {
          write('checkpoint.room_removed', { id });
          revisions.delete(id);
        }
      }
      write('checkpoint.end', { label, actors: actors.registry.getSize(), knownRooms: current.size });
      writer.flush();
    }

    // Only a concrete violated Actor contract, not an editorial judgment.
    function checkIntegrity(): void {
      const bad = new Set<string>();
      for (const actor of actors.registry.getAll()) {
        if (actor.presence && actor.currentRoomId !== actor.presence.roomId) {
          bad.add(actor.id);
          if (!mismatch.has(actor.id)) {
            failures++;
            write('invariant.violation', { invariant: 'presence-room-matches-current-room', actor });
            console.warn(`✗ Actor room/presence mismatch: ${actor.id}`);
          }
        }
      }
      for (const id of mismatch) {
        if (!bad.has(id)) write('invariant.cleared', { invariant: 'presence-room-matches-current-room', actorId: id });
      }
      mismatch.clear();
      for (const id of bad) mismatch.add(id);
    }

    write('simulation.start', { observation });
    say('✓ Scenario started: autonomous living world');
    observe();
    checkpoint('initial');
    const simulationStarted = performance.now();
    let nextCheckpoint = options.checkpointMs;
    while (nowMs < options.durationMs && !interrupted) {
      nowMs += STEP_MS;
      game.advanceLivingWorld(nowMs);
      observe();
      if (nowMs % 1000 === 0) checkIntegrity();
      if (nowMs >= nextCheckpoint) {
        checkpoint('periodic');
        nextCheckpoint += options.checkpointMs;
      }
      if (nowMs % 10_000 === 0) {
        write('performance.sample', {
          simulatedMs: nowMs, wallMs: performance.now() - simulationStarted,
          rss: process.memoryUsage().rss, heapUsed: process.memoryUsage().heapUsed,
          actors: actors.registry.getSize(), hotRooms: observation.hotRooms,
          knownRooms: observation.knownRooms, detailedRooms: observation.focus.length,
        });
        writer.flush();
      }
      if (nowMs % 1_000 === 0) await new Promise<void>(resolve => setImmediate(resolve));
    }
    checkIntegrity();
    checkpoint('final');
    const wallMs = performance.now() - simulationStarted;
    write('simulation.end', {
      interrupted, simulatedMs: nowMs, wallMs, speedup: nowMs / Math.max(1, wallMs),
      goalsStarted, goalsEnded, invariantViolations: failures,
      actorCount: actors.registry.getSize(), observation,
    });
    say(`✓ ${interrupted ? 'Interrupted' : 'Finished'}: ${goalsStarted} goals began, ${goalsEnded} ended, ${failures} invariant violations, ${(nowMs / Math.max(1, wallMs)).toFixed(1)}× real time`);
    console.log(`JSONL: ${writer.path} (${writer.records} records; total wall ms ${Math.round(performance.now() - started)})`);
  } catch (error) {
    write('run.error', { message: String(error), stack: error instanceof Error ? error.stack : undefined });
    throw error;
  } finally {
    process.removeListener('SIGINT', stop);
    process.removeListener('SIGTERM', stop);
    writer.close();
  }
}

async function main(): Promise<void> {
  const { values } = parseArgs({
    options: {
      seed: { type: 'string', default: 'living-world-1' },
      days: { type: 'string' },
      seconds: { type: 'string' },
      'search-radius': { type: 'string', default: '40' },
      'checkpoint-seconds': { type: 'string', default: '60' },
      out: { type: 'string' },
      goals: { type: 'boolean', default: false },
      help: { type: 'boolean', short: 'h' },
    },
  });
  if (values.help) {
    console.log('npm run simulate -- [--seed SEED] [--days N | --seconds N] [--search-radius N] [--checkpoint-seconds N] [--out FILE.jsonl] [--goals]');
    return;
  }
  if (values.days !== undefined && values.seconds !== undefined) throw new Error('Choose --days or --seconds, not both');
  const durationMs = values.seconds === undefined ? Number(values.days ?? 1) * DAY_MS : Number(values.seconds) * 1000;
  const checkpointMs = Number(values['checkpoint-seconds']) * 1000;
  if (!Number.isSafeInteger(durationMs) || durationMs < STEP_MS || durationMs % STEP_MS ||
      !Number.isSafeInteger(checkpointMs) || checkpointMs < STEP_MS || checkpointMs % STEP_MS) {
    throw new Error('Duration and checkpoint interval must be positive multiples of 100 ms');
  }
  if (!values.seed?.trim()) throw new Error('Seed must not be empty');
  const stamp = new Date().toISOString().replace(/[:.]/g, '-');
  await runLivingWorld({
    seed: values.seed, durationMs, searchRadius: Number(values['search-radius']),
    checkpointMs, out: resolve(values.out ?? `.simulation-runs/${stamp}/world.jsonl`),
    goals: Boolean(values.goals),
  });
}
if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  main().catch(error => { console.error(error); process.exitCode = 1; });
}
