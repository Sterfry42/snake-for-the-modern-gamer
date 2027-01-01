// node --import tsx scripts/benchmark-surfaces.mjs [path-to-checkout]
// Run this same driver against the base worktree and feature worktree.
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { existsSync } from 'node:fs';
const root = resolve(process.argv[2] ?? '.');
const source = (path) => import(pathToFileURL(resolve(root, 'src', path + '.ts')).href);
const { createHeadlessScenario } = await source('test/headless/headlessScenario');
const MapClass = existsSync(resolve(root, 'src/ui/surfaceMap.ts'))
  ? (await source('ui/surfaceMap')).SurfaceMap
  : null;
const results = [];
for (const mode of ['dry', 'sand', 'rain', 'storm']) {
  const { game } = createHeadlessScenario({ seed: 'wet-benchmark' });
  const room = game.getCurrentRoom();
  room.layout = Array.from({ length: 24 }, () => '.'.repeat(32));
  room.biomeId =
    mode === 'sand' ? 'amber-dunes' : mode === 'storm' ? 'rainforest' : 'verdigris-basin';
  room.town = undefined;
  game.forceAtmosphereWeather(mode === 'sand' || mode === 'dry' ? 'clear' : mode);
  const map = MapClass && new MapClass(room);
  const buffer = map && new Uint8ClampedArray(map.width * map.height * 4);
  const times = [],
    paints = [];
  let writes = 0,
    peak = 0;
  for (let i = 0; i < 1400; i++) {
    if (i % 20 === 0)
      game.forceAtmosphereWeather(mode === 'sand' || mode === 'dry' ? 'clear' : mode);
    if (mode === 'sand' && i % 16 === 0)
      game.placeSnakeBodyAtLocal(room.id, { x: 6, y: 8 + (i % 13) }, { x: 1, y: 0 });
    const start = performance.now();
    game.updateAtmosphere(250);
    if (mode === 'sand') game.actionStep(false);
    const code = game.getSurfaceMaps?.()[room.id];
    const mid = performance.now();
    const changed = code && map.update(code, buffer);
    const end = performance.now();
    peak = Math.max(peak, code?.length ?? 0);
    if (i >= 200) {
      times.push(mid - start);
      paints.push(end - mid);
      if (changed) writes++;
    }
  }
  const save = game.getSaveData();
  const bytes = Buffer.byteLength(JSON.stringify(save));
  delete save.surfaces;
  const stats = (a) =>
    [
      a.reduce((s, x) => s + x, 0) / a.length,
      a.sort((x, y) => x - y)[Math.floor(a.length * 0.95)],
    ].map((n) => +n.toFixed(4));
  const [tick, p95] = stats(times),
    [pixels, p95px] = stats(paints);
  results.push({
    mode,
    visual: game.getAtmosphereForRoom().localVisual,
    tick,
    p95,
    pixels,
    p95px,
    writes,
    peak,
    saveDelta: bytes - Buffer.byteLength(JSON.stringify(save)),
  });
}
console.table(results);
