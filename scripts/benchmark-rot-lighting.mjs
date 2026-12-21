// Optional research harness. Pass a local path to ROT.js' dist/rot.js.
// Identical tile-center sources, occluders and range. ROT computes a grid
// while the game also produces the final RGBA buffer. No runtime dependency.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { RoomLighting } from '../src/ui/roomLighting.ts';
const ROT = createRequire(import.meta.url)(resolve(process.argv[2]));
const room = {
  id: 'a',
  biomeId: 'verdigris-basin',
  layout: Array.from({ length: 24 }, (_, y) =>
    y % 6 === 0 ? '...###....'.repeat(3) + '..' : '.'.repeat(32),
  ),
};
const lamps = Array.from({ length: 12 }, (_, i) => ({
  roomId: 'a',
  id: String(i),
  x: 2 + 7 * (i % 4),
  y: 2 + 7 * Math.floor(i / 4),
  radiusTiles: 6,
  intensity: 0.8,
  color: 0xffbf72,
}));
const v = {
  state: { dayPhase: 'night', globalWeather: 'clear', phaseProgress: 0 },
  shelterMode: 'exposed',
  darkness: { lightSources: lamps, darknessAlpha: 0.21 },
};
for (const mode of ['field', 'direct', 'bounce']) {
  const field = new RoomLighting(room);
  const rot = new ROT.Lighting((x, y) => (room.layout[y]?.[x] === '#' ? 0.32 : 0), {
    range: 6,
    passes: mode === 'bounce' ? 2 : 1,
    emissionThreshold: 45,
  });
  rot.setFOV(new ROT.FOV.PreciseShadowcasting((x, y) => room.layout[y]?.[x] === '.'));
  const times = [];
  let samples = 0;
  for (let frame = 0; frame < 600; frame++) {
    lamps[0].x = frame % 32;
    const start = performance.now();
    if (mode === 'field') field.update(v, frame * 16);
    else {
      rot.clearLights();
      for (const l of lamps) rot.setLight(l.x, l.y, [204, 153, 91]);
      rot.compute(() => samples++);
    }
    if (frame >= 100) times.push(performance.now() - start);
  }
  console.log(mode, {
    meanMs: times.reduce((a, b) => a + b) / times.length,
    p95Ms: times.sort((a, b) => a - b)[475],
    samples,
  });
}
