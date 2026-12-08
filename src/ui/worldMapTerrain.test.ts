import { describe, expect, it } from 'vitest';
import { summarizeAtlasTerrain } from './worldMapTerrain.js';

const base = {
  id: '1,1,0',
  portals: [],
  biomeId: 'verdigris-basin' as const,
  biomeTitle: 'Verdigris Basin',
  backgroundColor: 0,
  wallColor: 0,
  wallOutlineColor: 0,
};

describe('atlas terrain summaries', () => {
  it('uses fixed four-tile samples and retains narrow water and small obstacles', () => {
    const layout = Array.from({ length: 24 }, (_, y) =>
      Array.from({ length: 32 }, (_, x) => (x === 3 ? '~' : x === 5 && y === 5 ? '#' : '.')).join(
        '',
      ),
    );
    const summary = summarizeAtlasTerrain({ ...base, layout, biomeId: 'verdigris-basin' });
    expect(summary.samples).toHaveLength(48);
    expect(summary.samples.filter((cell) => cell.water)).toHaveLength(6);
    expect(summary.samples.find((cell) => cell.rock)?.rock).toBe(1 / 16);
    expect(summary.tint).not.toBe(
      summarizeAtlasTerrain({ ...base, layout, biomeId: 'ember-waste' }).tint,
    );
  });
  it('handles partial samples without inventing floor', () => {
    const summary = summarizeAtlasTerrain({ ...base, layout: ['.....', '....~'] });
    expect(summary.samples[1]).toMatchObject({ width: 1, height: 2, water: 0.5 });
  });
});
