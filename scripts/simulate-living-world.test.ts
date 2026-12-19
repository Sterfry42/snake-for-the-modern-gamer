import { describe, expect, it } from 'vitest';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { regionIds, runLivingWorld } from './simulate-living-world.js';

describe('standalone living world', () => {
  it('selects a unique 15 by 15 surface region', () => {
    const ids = regionIds(-4, 5);
    expect(ids).toHaveLength(225);
    expect(new Set(ids).size).toBe(225);
    expect(ids[0]).toBe('-11,-2,0');
    expect(ids.at(-1)).toBe('3,12,0');
  });

  it('runs the actual authority for two ticks and writes an ordered natural-town history', async () => {
    const directory = mkdtempSync(join(tmpdir(), 'snake-living-world-'));
    const out = join(directory, 'world.jsonl');
    try {
      await runLivingWorld({
        seed: 'living-world-1',
        durationMs: 200,
        searchRadius: 40,
        checkpointMs: 1000,
        out,
        goals: false,
      });
      const records = readFileSync(out, 'utf8')
        .trimEnd()
        .split('\n')
        .map((line) => JSON.parse(line));
      expect(records[0].type).toBe('run.start');
      // Fidelity is a machine-checked declaration, not prose: the hazard and
      // legacy enemy/animal clocks stay excluded because they are player-head
      // centric or duplicated by the Actor brains, so wiring them in would
      // resurrect fake-player activity.
      expect(records[0].data.clocks).toEqual([
        'atmosphere',
        'actor',
        'bullet',
        'faction',
        'rumor',
        'business-recovery',
      ]);
      expect(records[0].data.excluded).toEqual([
        'player actions',
        'player wanderer director',
        'player hazards',
        'legacy animal/enemy autonomous clocks',
      ]);
      for (let index = 0; index < records.length; index++) {
        expect(records[index].seq).toBe(index + 1);
        if (index) expect(records[index].simMs).toBeGreaterThanOrEqual(records[index - 1].simMs);
      }
      const region = records.find((record) => record.type === 'region.selected').data;
      expect(region.seed).toBe('living-world-1');
      expect(region.roomIds).toHaveLength(225);
      expect(region.towns.length).toBeGreaterThan(0);
      expect(
        region.towns.every((town) =>
          town.physicalRoomIds.every((id) => region.roomIds.includes(id)),
        ),
      ).toBe(true);
      expect(
        records.filter(
          (record) => record.type === 'actor.telemetry' && record.data.type === 'actor.tick',
        ),
      ).toHaveLength(2);
      expect(records.some((record) => record.type === 'checkpoint.actor')).toBe(true);
      const end = records.at(-1);
      expect(end.type).toBe('simulation.end');
      expect(end.data.simulatedMs).toBe(200);
      expect(end.data.observation.focus.length).toBeGreaterThan(0);
      expect(end.data.observation.roomsVisited).toBe(
        records.find((record) => record.type === 'simulation.start').data.observation.roomsVisited,
      );
    } finally {
      rmSync(directory, { recursive: true, force: true });
    }
  }, 120_000);
});
