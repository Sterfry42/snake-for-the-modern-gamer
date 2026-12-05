import { expect, test } from '@playwright/test';
import {
  HARNESS_SEED,
  bootSeededGame,
  collectPageErrors,
  formatFrameStats,
  formatProfileReport,
  runProfileScenario,
  defaultPlaythrough,
  type ArrowDirection,
} from './profileHarness';

/**
 * Browser-level performance profiling harness.
 *
 * Two concerns, deliberately separated:
 *   1. Determinism — a seeded boot must produce the same run identity and the
 *      same starting world every time (same seed, same initial conditions).
 *   2. Hot paths — a seeded playthrough (fixed direction pattern, real
 *      keyboard input) is captured under a CDP CPU profile plus frame-timing
 *      stats; numbers are logged, sanity is asserted, and nothing here
 *      pretends a frame budget is enforced. Hardware varies; if a budget
 *      ever matters, it belongs behind explicit thresholds we can defend.
 *
 * Logs are printed with `console.log` so they show up in the spec output;
 * they are the numbers to quote in commit messages when perf changes.
 */

const DEFAULT_PATTERN = defaultPlaythrough();

test.describe('profile harness', () => {
  test.describe.configure({ mode: 'serial' });

  test('seeded boot is deterministic across fresh pages', async ({ browser }) => {
    const boots: Array<Awaited<ReturnType<typeof bootSeededGame>>> = [];
    for (let entry = 0; entry < 2; entry++) {
      const page = await browser.newPage({ baseURL: test.info().project.use.baseURL });
      try {
        boots.push(await bootSeededGame(page, HARNESS_SEED));
      } finally {
        await page.close();
      }
    }

    expect(boots[0].seed).toBe(HARNESS_SEED);
    expect(boots[1].seed).toBe(HARNESS_SEED);
    expect(boots[0].mode).toBe('action');
    expect(boots[1].mode).toBe('action');
    // Starting world identity is fully determined by the seed.
    expect(boots[0].generatedRooms).toBe(boots[1].generatedRooms);
    console.log(
      `[profile] deterministic boot: seed=${boots[0].seed} ` +
        `mode=${boots[0].mode} generatedRooms=${boots[0].generatedRooms} ` +
        `renderCallsPerFrame=${boots[0].renderCallsPerFrame}`,
    );
  });

  test('captures a seeded playthrough: CPU profile + frame stats', async ({ page }) => {
    test.setTimeout(120_000);
    const errors = collectPageErrors(page);
    const boot = await bootSeededGame(page, HARNESS_SEED);

    const report = await runProfileScenario(page, HARNESS_SEED);

    console.log(formatProfileReport(report.cpuProfile));
    console.log(
      `[profile] playthrough: ${report.phases.length} beats planned, ` +
        `stoppedEarly=${report.playthrough?.stoppedEarly ?? false} ` +
        `mode=${report.playthrough?.mode ?? 'action'} ` +
        `death=${report.lastDeathReason ?? 'none'} ${report.lastDeathDetail ?? ''}`,
    );
    console.log(`[profile] frame stats: ${formatFrameStats(report.frameStats)}`);
    console.log(
      `[profile] scenario: score=${report.score} mode=${report.lifecycleAtEnd.mode} ` +
        `head=${report.headBefore ? `(${report.headBefore.x},${report.headBefore.y}) ${report.headBefore.roomId}` : '?'}` +
        `->${report.headAfter ? `(${report.headAfter.x},${report.headAfter.y}) ${report.headAfter.roomId}` : '?'} ` +
        `actorTicks=${boot.actorTicks}->${report.actorTicksAtEnd} ` +
        `renderCallsPerFrame=${report.lifecycleAtEnd.renderCallsPerFrame} ` +
        `generatedRooms=${report.lifecycleAtEnd.generatedRooms} ` +
        `timers=${report.lifecycleAtEnd.timers}`,
    );

    // Sanity, not budgets. The profile must be real and the run must have moved.
    expect(errors).toEqual([]);
    expect(boot.mode).toBe('action');
    expect(report.cpuProfile.sampleCount).toBeGreaterThan(10);
    expect(report.cpuProfile.totalMs).toBeGreaterThan(0);
    expect(report.cpuProfile.topFunctions.length).toBeGreaterThan(0);
    expect(report.actorTicksAtEnd).toBeGreaterThan(report.actorTicksAtStart);
    expect(report.frameStats.frames).toBeGreaterThan(10);
    // A generous floor: the game is rendering at least one frame per 100ms.
    expect(report.frameStats.avgMs).toBeLessThan(100);
    // The harness must stop the run before it can die: no death, guaranteed.
    expect(report.lastDeathReason ?? null).toBeNull();
    // The head must have moved: movement is what we want to profile.
    expect(report.headAfter).not.toBeNull();
    const { headBefore, headAfter } = report;
    expect(headBefore).not.toBeNull();
    expect(headAfter!.x).toBeGreaterThan(headBefore!.x);
  });

  test('playthrough pattern is finite and uses only arrow keys', () => {
    // Guard the harness itself: the pattern is deterministic and purely keyboard-driven.
    for (const step of DEFAULT_PATTERN) {
      const direction = step.direction satisfies ArrowDirection;
      expect(direction).toMatch(/^Arrow(Up|Down|Left|Right)$/);
      expect(step.ms).toBeGreaterThan(0);
    }
    expect(DEFAULT_PATTERN.length).toBeGreaterThan(0);
    expect(DEFAULT_PATTERN.length).toBeLessThanOrEqual(8);
  });
});
