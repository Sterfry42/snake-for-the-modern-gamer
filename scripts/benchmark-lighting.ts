// Isolate light-map computation. Run Playwright profile.smoke.spec.ts for whole frames.
import { RoomLighting } from '../src/ui/roomLighting.js';
import { createDefaultAtmosphereState } from '../src/world/atmosphereSystem.js';
import { resolveAtmosphereForBiomeId } from '../src/world/atmosphereResolver.js';
import type { RoomSnapshot } from '../src/world/types.js';

const room: RoomSnapshot = {
  id: '-1,1,0',
  biomeId: 'elderwood-maze',
  biomeTitle: 'Test',
  portals: [],
  backgroundColor: 0,
  wallColor: 0,
  wallOutlineColor: 0,
  layout: Array.from({ length: 24 }, (_, y) =>
    Array.from({ length: 32 }, (_, x) => (((y * 32 + x) * 139) % 97 < 14 ? '#' : '.')).join(''),
  ),
};
const view = resolveAtmosphereForBiomeId(room.biomeId, createDefaultAtmosphereState());
const field = new RoomLighting(room);
const lamps = Array.from({ length: 12 }, (_, i) => ({
  id: 'lamp-' + i,
  roomId: room.id,
  x: 3 + (i % 4) * 8,
  y: 3 + Math.floor(i / 4) * 8,
  intensity: 0.8,
  radiusTiles: i === 0 ? 9 : 5,
  color: 0xffc666,
  kind: 'lantern' as const,
  flicker: true,
}));
for (const scenario of ['solar', 'night', 'moving', 'cached'] as const) {
  view.darkness.lightSources = scenario === 'solar' ? [] : lamps;
  view.darkness.darknessAlpha = scenario === 'solar' ? 0 : 0.65;
  view.state.dayPhase = scenario === 'solar' ? 'day' : 'night';
  const samples: number[] = [];
  let updates = 0;
  for (let i = 0; i < 600; i++) {
    if (scenario === 'solar') view.state.phaseProgress = (i % 80) / 80;
    if (scenario === 'moving') lamps[0].x = i % 32;
    const start = performance.now();
    const updated = field.update(view, scenario === 'cached' ? 0 : 100 * i);
    const elapsed = performance.now() - start;
    if (i >= 100) {
      samples.push(elapsed);
      if (updated) updates++;
    }
  }
  samples.sort((a, b) => a - b);
  console.log({ scenario, updates, p50Ms: samples[249], p95Ms: samples[474], maxMs: samples[499] });
}
