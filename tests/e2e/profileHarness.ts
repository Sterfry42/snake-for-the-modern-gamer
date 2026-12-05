import { expect, type Page } from '@playwright/test';

/**
 * Profiling harness for the browser game.
 *
 * Boots the game in a real browser (via the same dev-only bridge the other
 * smoke specs use), drives the snake around with real keyboard input under a
 * seeded scenario, and captures hot-path data:
 *   - a CDP CPU profile (top self-time functions),
 *   - per-frame timing (median / p95 / worst frame),
 *   - Phaser lifecycle diagnostics.
 *
 * Nothing here decides whether the game is fast or slow — every number is
 * logged for inspection. The spec layer asserts sanity, not performance
 * budgets.
 */

export const HARNESS_SEED = 'perf-harness-seed';

export interface TopFunction {
  name: string;
  url: string;
  selfMs: number;
  pct: number;
}

export interface CpuProfileReport {
  totalMs: number;
  sampleCount: number;
  topFunctions: TopFunction[];
}

export interface FrameStats {
  frames: number;
  avgMs: number;
  medianMs: number;
  p95Ms: number;
  maxMs: number;
  overallFps: number;
}

export interface BootReport {
  seed: string;
  mode: string;
  actorTicks: number;
  renderCallsPerFrame: number;
  generatedRooms: number;
  timers: number;
}

export interface ScenarioReport {
  seed: string;
  phases: Array<{ direction: string; ms: number }>;
  playthrough: { stoppedEarly: boolean; mode: string } | null;
  headBefore: { x: number; y: number; roomId: string } | null;
  headAfter: { x: number; y: number; roomId: string } | null;
  lastDeathReason: string | null;
  lastDeathDetail: string | null;
  score: number;
  actorTicksAtStart: number;
  actorTicksAtEnd: number;
  lifecycleAtEnd: BootReport;
  cpuProfile: CpuProfileReport;
  frameStats: FrameStats;
}

export function collectPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  return errors;
}

export async function waitForBridge(page: Page): Promise<void> {
  await expect
    .poll(async () => page.evaluate(() => typeof window.snakeE2E), { timeout: 30_000 })
    .toBe('object');
}

/** Boot the game with a fixed seed and dismiss the start choices. */
export async function bootSeededGame(page: Page, seed: string): Promise<BootReport> {
  await page.goto('');
  await waitForBridge(page);
  await page.evaluate((s) => window.snakeE2E!.setSeed(s), seed);
  await page.evaluate(async () => {
    await window.snakeE2E!.startRun();
  });
  // Faith, background, class: three confirm popups, then the run begins.
  for (let choice = 0; choice < 3; choice++) await page.keyboard.press('Enter');
  await expect
    .poll(() => page.evaluate(() => window.snakeE2E!.getLifecycle().actorTicks), {
      timeout: 30_000,
    })
    .toBeGreaterThan(0);
  const lifecycle = await page.evaluate(() => window.snakeE2E!.getLifecycle());
  return {
    seed: await page.evaluate(() => window.snakeE2E!.getSeed()),
    mode: lifecycle.mode,
    actorTicks: lifecycle.actorTicks,
    renderCallsPerFrame: lifecycle.renderCallsPerFrame,
    generatedRooms: lifecycle.generatedRooms,
    timers: lifecycle.timers,
  };
}

/** Send a single keyboard direction press and let the game react. */
export async function driveDirection(page: Page, direction: 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight', ms: number): Promise<void> {
  await page.keyboard.press(direction);
  await page.waitForTimeout(ms);
}

/** Sample rAF frame intervals for `durationMs`. */
export async function sampleFrameStats(page: Page, durationMs: number): Promise<FrameStats> {
  return page.evaluate(async (duration) => {
    const gaps: number[] = [];
    let last = performance.now();
    const startedAt = last;
    while (performance.now() - startedAt < duration) {
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const now = performance.now();
      gaps.push(now - last);
      last = now;
    }
    const sorted = [...gaps].sort((a, b) => a - b);
    const at = (q: number) => sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * q))] ?? 0;
    const total = sorted.reduce((sum, gap) => sum + gap, 0);
    return {
      frames: gaps.length,
      avgMs: gaps.length ? total / gaps.length : 0,
      medianMs: at(0.5),
      p95Ms: at(0.95),
      maxMs: sorted[sorted.length - 1] ?? 0,
      overallFps: gaps.length ? 1000 / (total / gaps.length) : 0,
    };
  }, durationMs);
}

export interface CdPProfileShape {
  nodes?: Array<{
    id?: number;
    callFrame?: { functionName?: string; url?: string; lineNumber?: number; columnNumber?: number };
  }>;
  samples?: number[];
  timeDeltas?: number[];
}

/**
 * Parse a CDP CPU profile into self-time-per-function.
 *
 * `samples[i]` refers to a node by id; the per-sample time is `timeDeltas[i]`
 * (microseconds in the V8/CDP convention). Self time is what the function
 * itself spent — the usual way to rank hot paths.
 */
export function parseCpuProfile(raw: CdPProfileShape): CpuProfileReport {
  const nodes = raw.nodes ?? [];
  const samples = raw.samples ?? [];
  const timeDeltas = raw.timeDeltas ?? [];

  const nodeById = new Map<number, (typeof nodes)[number]>();
  nodes.forEach((node, index) => {
    const id = node.id ?? index;
    nodeById.set(id, node);
  });

  const selfByFunction = new Map<string, { name: string; url: string; selfUs: number }>();
  let totalUs = 0;
  for (let i = 0; i < samples.length; i++) {
    const delta = timeDeltas[i] ?? 0;
    totalUs += delta;
    const node = nodeById.get(samples[i]);
    const callFrame = node?.callFrame;
    const name = callFrame?.functionName || '(unknown)';
    const url = callFrame?.url || '';
    const key = `${name}|${url}`;
    const entry = selfByFunction.get(key) ?? { name, url, selfUs: 0 };
    entry.selfUs += delta;
    selfByFunction.set(key, entry);
  }

  const topFunctions = [...selfByFunction.values()]
    .sort((a, b) => b.selfUs - a.selfUs)
    .slice(0, 25)
    .map((entry) => ({
      name: entry.name,
      url: stripAssetPrefix(entry.url),
      selfMs: entry.selfUs / 1000,
      pct: totalUs > 0 ? (entry.selfUs / totalUs) * 100 : 0,
    }));

  return { totalMs: totalUs / 1000, sampleCount: samples.length, topFunctions };
}

function stripAssetPrefix(url: string): string {
  // Strip the vite/dev-server origin and keep the path tail — easier to read.
  try {
    const parsed = new URL(url);
    const path = `${parsed.pathname}${parsed.search}`;
    return path.length > 80 ? `…${path.slice(-77)}` : path;
  } catch {
    return url.length > 80 ? `…${url.slice(-77)}` : url;
  }
}

/** Capture a CDP CPU profile across `work`, then parse it. */
export async function captureCpuProfile<T>(page: Page, work: () => Promise<T>): Promise<CpuProfileReport> {
  const cdp = await page.context().newCDPSession(page);
  try {
    await cdp.send('Profiler.enable' as never);
    await cdp.send('Profiler.start' as never);
    await work();
    const { profile } = await cdp.send('Profiler.stop' as never) as { profile: CdPProfileShape };
    return parseCpuProfile(profile);
  } finally {
    await cdp.detach().catch(() => undefined);
  }
}

export function formatProfileReport(report: CpuProfileReport): string {
  const lines = [
    `CPU profile: ${report.totalMs.toFixed(1)}ms sampled across ${report.sampleCount} samples`,
    'top hot paths (self time):',
    ...report.topFunctions.map(
      (fn) => `  ${fn.name}  ${fn.selfMs.toFixed(1)}ms (${fn.pct.toFixed(1)}%)  ${fn.url}`,
    ),
  ];
  return lines.join('\n');
}

export function formatFrameStats(stats: FrameStats): string {
  if (stats.frames === 0) return 'frame stats: no frames sampled';
  return (
    `frames=${stats.frames} avg=${stats.avgMs.toFixed(1)}ms median=${stats.medianMs.toFixed(1)}ms ` +
    `p95=${stats.p95Ms.toFixed(1)}ms max=${stats.maxMs.toFixed(1)}ms fps=${stats.overallFps.toFixed(1)}`
  );
}

export type ArrowDirection = 'ArrowUp' | 'ArrowDown' | 'ArrowLeft' | 'ArrowRight';

/**
 * Run a fixed direction pattern (the "profile playthrough"). Each step is one
 * real keyboard press followed by a dwell; the snake moves on the game's own
 * scheduler, so the path is outcome-deterministic in shape but not in wall
 * time — which is fine, because the harness logs and reports, it doesn't
 * assert exact step counts.
 */
export async function runPlaythrough(
  page: Page,
  pattern: Array<{ direction: ArrowDirection; ms: number }>,
): Promise<{ stoppedEarly: boolean; mode: string }> {
  // Stop at the first beat where the run is no longer in play (death cutscene,
  // popup, pause) or where the snake leaves the starting room — the snake is a
  // fixed-seed object, not a toy we force through. We never resurrect a dead
  // run just to fill the profile.
  for (const { direction, ms } of pattern) {
    const mode = await page.evaluate(() => window.snakeE2E!.getLifecycle().mode);
    if (mode !== 'action') {
      return { stoppedEarly: true, mode };
    }
    const head = await page.evaluate(() => window.snakeE2E!.getSnakeHead());
    if (head && (head.roomId !== '0,0,0' || head.y > 19)) {
      // The starting room is a fully clear row-12 corridor; the snake only
      // crosses into the next room once it reaches its right edge — stop
      // there to stay out of that room's obstacle block.
      return { stoppedEarly: true, mode: 'room-change' };
    }
    if (head && head.roomId === '0,0,0' && head.x >= 27) {
      // Leave a couple tiles of room-boundary headroom for step-pace jitter.
      return { stoppedEarly: true, mode: 'boundary' };
    }
    await driveDirection(page, direction, ms);
  }
  return { stoppedEarly: false, mode: 'action' };
}

export function defaultPlaythrough(): Array<{ direction: ArrowDirection; ms: number }> {
  // A short rightward walk through the starting room's fully clear corridor
  // along row 12 (obstacle blocks live rows 7-10 and rows 20-23 cols 29-31 in
  // this fixed seed, so row 12 is open end to end). Kept short so the snake
  // cannot reach the obstacle block in the next room over — the profile must
  // capture gameplay, not a death cutscene.
  return [
    { direction: 'ArrowRight', ms: 350 },
    { direction: 'ArrowRight', ms: 350 },
    { direction: 'ArrowRight', ms: 350 },
    { direction: 'ArrowRight', ms: 350 },
    { direction: 'ArrowRight', ms: 350 },
    { direction: 'ArrowRight', ms: 350 },
  ];
}

export async function runProfileScenario(page: Page, seed: string): Promise<ScenarioReport> {
  const lifecycleBefore = await page.evaluate(() => window.snakeE2E!.getLifecycle());

  const pattern = defaultPlaythrough();
  const totalMs = pattern.reduce((sum, beat) => sum + beat.ms, 0);
  // Sample rAF frame intervals for the whole playthrough window in-page, so
  // the measurement covers the same work the CPU profile captures.
  const frameStatsPromise = sampleFrameStats(page, totalMs);
  let playthrough: { stoppedEarly: boolean; mode: string } | null = null;
  const heads: Array<{ x: number; y: number; roomId: string } | null> = [];
  const cpuProfile = await captureCpuProfile(page, async () => {
    heads.push(await page.evaluate(() => window.snakeE2E!.getSnakeHead()));
    playthrough = await runPlaythrough(page, pattern);
    heads.push(await page.evaluate(() => window.snakeE2E!.getSnakeHead()));
  });
  const frameStats = await frameStatsPromise;
  const lifecycleEnd = await page.evaluate(() => window.snakeE2E!.getLifecycle());
  const scoreEnd = await page.evaluate(() => window.snakeE2E!.getScore());
  const lastDeath = await page.evaluate(() =>
    window.snakeE2E!.getFlag<
      { reason?: string; roomId?: string; world?: { x: number; y: number }; local?: { x: number; y: number } } | undefined
    >('debug.lastDeathSnapshot'),
  );
  const lastDeathReason = lastDeath?.reason ?? null;
  const lastDeathDetail = lastDeath
    ? `${lastDeath.roomId ?? '?'} world=(${lastDeath.world?.x ?? '?'},${lastDeath.world?.y ?? '?'}) local=(${lastDeath.local?.x ?? '?'},${lastDeath.local?.y ?? '?'})`
    : null;

  return {
    seed,
    phases: pattern,
    playthrough,
    headBefore: heads[0] ?? null,
    headAfter: heads[heads.length - 1] ?? null,
    lastDeathReason,
    lastDeathDetail,
    score: scoreEnd,
    actorTicksAtStart: lifecycleBefore.actorTicks,
    actorTicksAtEnd: lifecycleEnd.actorTicks,
    lifecycleAtEnd: {
      seed: await page.evaluate(() => window.snakeE2E!.getSeed()),
      mode: lifecycleEnd.mode,
      actorTicks: lifecycleEnd.actorTicks,
      renderCallsPerFrame: lifecycleEnd.renderCallsPerFrame,
      generatedRooms: lifecycleEnd.generatedRooms,
      timers: lifecycleEnd.timers,
    },
    cpuProfile,
    frameStats,
  };
}

