import { describe, it, expect } from 'vitest';
import { songs, chart, duration } from './songs.js';
import { PerformanceRun, onFloor, danceOffset } from './performance.js';
import { createHeadlessScenario } from '../test/headless/headlessScenario.js';
import { findGeneratedTownDoor } from '../test/headless/scenarioFixtures.js';

describe('Saturday Night Slither', () => {
  for (const song of songs)
    it(song.title + ' can be perfected from start to finish', () => {
      const steps = chart(song);
      expect(chart(song)).toEqual(steps);
      const limit = duration(song);
      expect(limit).toBeGreaterThanOrEqual(song.id === 'anthem' ? 30 : 90);
      expect(limit).toBeLessThanOrEqual(
        song.id === 'anthem' ? 45 : song.id === 'willie' ? 466 : 150,
      );
      const r = new PerformanceRun(steps);
      expect(steps.length).toBeGreaterThan(15);
      let previous = 0;
      for (const n of steps) {
        expect(n.lane).toBeGreaterThanOrEqual(0);
        expect(n.at - previous).toBeGreaterThan(0.14);
        if (n.star) r.press(4, n.at - 0.02);
        r.press(n.lane, n.at);
        previous = n.at + n.hold;
        r.release(n.lane, previous + 0.01);
      }
      r.advance(limit);
      expect(previous).toBeLessThan(limit);
      expect(r.grade).toBe('S');
      expect(r.accuracy).toBe(1);
      expect(r.bestCombo).toBe(steps.length);
    });
  it('penalizes spam while rewarding mandatory flourishes in either input order', () => {
    const r = new PerformanceRun(
      Array.from({ length: 6 }, (_, at) => ({ at, lane: 2, star: at >= 4, hold: 0 })),
    );
    const style = [];
    for (let t = 0; t < 5; t++) {
      r.press(2, t);
      r.press(4, t + 0.04);
      style.push(r.style);
    }
    expect(style).toEqual([50, 75, 85, 85, 137]);
    r.press(2, 5);
    r.advance(5.3);
    expect(r.misses).toBe(1);
    expect(r.combo).toBe(0);
  });
  it('scores an early release, a wrong direction and an unattended step as misses', () => {
    const run = new PerformanceRun(
      [1, 2, 3].map((at) => ({ at, lane: 0, star: false, hold: 0.5 })),
    );
    run.press(0, 1);
    run.release(0, 1.31);
    run.press(3, 2);
    run.advance(4);
    expect(run.misses).toBe(3);
    expect(run.score).toBe(0);
    expect(
      danceOffset({ now: 4.12, move: run.move, beat: 4, energy: 1, attention: false }, 0).y,
    ).toBeGreaterThan(0);
  });
  for (const templateId of ['disco', 'abandonedArcade'] as const)
    it('enters a generated ' + templateId + ' through its own door', async () => {
      const scenario = createHeadlessScenario({ seed: 'nightshift' });
      scenario.setDayPhase('day');
      const { game } = scenario;
      const { room, entrance } = findGeneratedTownDoor(scenario, {
        templateId,
        includeLocked: true,
      });
      scenario.enterRoom(room.id, entrance.returnPosition);
      if (templateId === 'abandonedArcade') {
        expect(entrance.locked).toBe(true);
        expect(game.enterNearbyTownBuildingDoor(undefined, 'enter').ok).toBe(false);
        expect(game.enterNearbyTownBuildingDoor(entrance.id, 'break-in').ok).toBe(true);
        expect(scenario.currentRoom().layout.join('').split('Z')).toHaveLength(2);
      } else {
        expect(game.enterNearbyTownBuildingDoor(entrance.id, 'enter').ok).toBe(true);
        expect(onFloor({ x: 16, y: 12 }, { cols: 32, rows: 24 })).toBe(true);
        expect(onFloor(scenario.currentRoom().layer!.spawn, { cols: 32, rows: 24 })).toBe(false);
        await scenario.advanceActorTicks(3);
        expect(game.getActorsInCurrentRoom().some((a) => a.role === 'resident')).toBe(true);
      }
      expect(scenario.currentRoom().layer?.templateId).toBe(templateId);
    });
});
