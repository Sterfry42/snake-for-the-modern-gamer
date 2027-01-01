// node scripts/benchmark-surface-canvas.mjs. Requires Playwright Chromium.
// Compare the same scene with and without the surface overlay at 60 logical fps.
// Includes Phaser Canvas submission, not display latency or a GPU completion fence.
import { chromium } from 'playwright';
import { build } from 'esbuild';
const bundle = await build({
  stdin: {
    contents: `
import Phaser from "phaser";
import { SnakeRenderer } from "./src/ui/snakeRenderer.ts";
import { SurfaceWater } from "./src/world/surface.ts";
const room = {
  id: "0,0,0",
  biomeId: "amber-dunes",
  layout: Array.from({ length: 24 }, () => ".".repeat(32)),
  portals: [],
  backgroundColor: 0xdab777,
  wallColor: 0x635941,
  wallOutlineColor: 0x302e10,
};
const grid = { cols: 32, rows: 24, cell: 24 };
const water = new SurfaceWater(grid);
const body = [
  { x: 15, y: 12 },
  { x: 14, y: 12 },
  { x: 13, y: 12 },
];
const game = new Phaser.Game({
  type: Phaser.CANVAS,
  width: 768,
  height: 576,
  banner: false,
  audio: { noAudio: true },
  scene: {
    create() {
      const r = new SnakeRenderer(
        this,
        this.add.graphics(),
        this.add.graphics().setDepth(1),
        grid,
      );
      const render = (surfaces) =>
        r.render(room, body, room.id, null, { surfaces });
      window.measure = (mode) => {
        water.restore();
        for (let x = 1; x < 13; x++) water.contact(room, x, 12, "p");
        const times = [];
        let prev;
        for (let i = 0; i < 800; i++) {
          if (i % 15 === 0) {
            water.advance(250, (emit) =>
              emit(room, {
                localVisual: "rain",
                sheltered: false,
                state: { weatherSeed: 7, weatherIntensity: 1 },
              }),
            );
            prev = water.projection([room.id]);
          }
          const start = performance.now();
          render(mode === "on" ? prev : undefined);
          game.step(performance.now(), 1000 / 60);
          if (i >= 200) times.push(performance.now() - start);
        }
        times.sort((a, b) => a - b);
        return [times.reduce((a, b) => a + b) / times.length, times[570]];
      };
    },
  },
});
`,
    resolveDir: process.cwd(),
  },
  bundle: true,
  write: false,
  format: 'iife',
  define: { 'import.meta.env.DEV': 'false', 'import.meta.env.MODE': '"test"' },
});
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH });
try {
  const page = await browser.newPage({ viewport: { width: 768, height: 576 } });
  page.on('pageerror', (err) => console.error(err.stack));
  await page.route('http://localhost/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<style>body{margin:0}</style>' }),
  );
  await page.goto('http://localhost/');
  await page.addScriptTag({ content: bundle.outputFiles[0].text });
  await page.waitForFunction(() => window.measure, undefined, { timeout: 10000 });
  const runs = [];
  for (const mode of ['off', 'on', 'on', 'off', 'off', 'on', 'on', 'off', 'off', 'on']) {
    const [meanMs, p95Ms] = await page.evaluate((mode) => window.measure(mode), mode);
    runs.push({ mode, meanMs, p95Ms });
  }
  console.table(runs);
} finally {
  await browser.close();
}
