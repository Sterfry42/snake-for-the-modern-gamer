// node --import tsx scripts/benchmark-lighting.mjs
// CPU field and buffer copy only. No browser, texture upload or Phaser draw.
import * as Lighting from '../src/ui/roomLighting.ts';
const rows = [];
for (const mode of ['static', 'flame', 'lantern', 'crowd', 'sun']) {
  const room = {
    id: 'a',
    layout: Array.from({ length: 24 }, (_, i) =>
      i % 6 === 0 ? '...###....'.repeat(3) + '..' : '.'.repeat(32),
    ),
    portals: [],
    biomeId: 'verdigris-basin',
  };
  const field = new Lighting.RoomLighting(room);

  const buffer = new Uint8ClampedArray(field.rgba.length);
  const lights = Array.from({ length: mode === 'sun' ? 0 : 24 }, (_, i) => ({
    id: String(i),
    roomId: 'a',
    x: 3 + (i % 6) * 5,
    y: 3 + Math.floor(i / 6) * 6,
    radiusTiles: i === 0 ? 9 : 4.4,
    intensity: 0.78,
    color: 0xffd48a,
    flicker: i === 1 && (mode === 'flame' || mode === 'crowd'),
  }));
  const v = {
    state: { dayPhase: mode === 'sun' ? 'day' : 'night', phaseProgress: 0, globalWeather: 'clear' },
    localVisual: 'clear',
    shelterMode: 'exposed',
    darkness: { darknessAlpha: mode === 'sun' ? 0 : 0.21, lightSources: lights },
  };
  const times = [];
  let writes = 0;
  for (let i = 0; i < 1500; i++) {
    if (mode === 'lantern' || mode === 'crowd') lights[0].x = i % 32;
    if (mode === 'crowd') for (let j = 2; j < 6; j++) lights[j].x = (i + j * 6) % 32;
    if (mode === 'sun') v.state.phaseProgress = (i % 80) / 80;
    const start = performance.now();
    if (field.update(v, (i * 1000) / 60)) {
      buffer.set(field.rgba);
      if (i >= 300) writes++;
    }
    if (i >= 300) times.push(performance.now() - start);
  }
  times.sort((a, b) => a - b);
  rows.push({
    mode,
    writes,
    meanMs: +(times.reduce((a, b) => a + b) / times.length).toFixed(3),
    p95Ms: +times[1140].toFixed(2),
  });
}
console.table(rows);
