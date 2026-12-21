// node scripts/lighting-lab.mjs [baseline ref]
// Local comparison of the real illumination fields on a small diagnostic grid.
import { build } from 'esbuild';
import { execFileSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
const base = process.argv[2] ?? '5391e739276e1d74141e3dd165075ef7eca18156';
const sha = execFileSync('git', ['rev-parse', '--verify', '--end-of-options', base + '^{commit}'], {
  encoding: 'utf8',
}).trim();
const built = await build({
  bundle: true,
  write: false,
  minify: true,
  format: 'iife',
  platform: 'browser',
  entryPoints: ['scripts/lighting-lab-client.js'],
  plugins: [
    {
      name: 'reference-lighting',
      setup(builder) {
        builder.onResolve({ filter: /^reference:/ }, (args) => ({
          path: args.path.slice(10),
          namespace: 'reference',
        }));
        builder.onLoad({ filter: /.*/, namespace: 'reference' }, (args) => ({
          contents: execFileSync('git', ['show', sha + ':' + args.path], { encoding: 'utf8' }),
          resolveDir: path.resolve(path.dirname(args.path)),
          loader: 'ts',
        }));
      },
    },
  ],
});
await mkdir('dist', { recursive: true });
await writeFile(
  'dist/lighting-lab.html',
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Snake • Lighting workbench</title>
<style>
body{background:#10181d;color:#e9eee6;max-width:1240px;margin:5vh auto;padding:0 4%;font:16px/1.5 system-ui}
h1{letter-spacing:-.04em;margin:0;font-size:clamp(25px,4vw,45px)}
p,output{color:#a5bdbe}label,figcaption{color:#f4ce89;font-weight:600}
section,main{display:flex;gap:1rem;flex-wrap:wrap;align-items:center}section{padding:1em 0;border-top:1px solid #435259}
figure{flex:1 1 360px;margin:0}canvas{display:block;width:100%;aspect-ratio:4/3;touch-action:none;cursor:crosshair}
select,input{accent-color:#ffcc75;color-scheme:dark;font:inherit;vertical-align:middle}select{padding:.35em;background:#24343d;color:white}
figcaption{margin:.5em 0}output{display:block;margin:1rem 0;font-variant-numeric:tabular-nums}
</style><h1>Snake / Lighting workbench</h1>
<p>Move over either grid to carry the light. Use the arrow keys to aim the phone. Both panels use the same map and clock.</p>
<section>
<label>Setting <select id="biome"><option value="verdigris-basin">Meadow</option><option value="jade-peak-province">Jade Peak</option><option value="neon-underpass">Neon Underpass</option><option value="ember-caverns">Ember Caverns</option><option value="fungal-grotto">Fungal Grotto</option><option value="sable-depths">Sable Depths</option><option value="frozen-sea">Frozen Sea</option></select></label>
<label>Weather <select id="weather"><option>clear</option><option>rain</option><option>storm</option><option>fog</option></select></label>
<label>Clock <input id="time" type="range" min="0" max="399" value="315"></label>
<label>Light <select id="light"><option>None</option><option>Lantern</option><option>Phone</option></select></label>
<label><input type="checkbox" id="heat"> Field only</label></section>
<main><figure><figcaption>Base · ${sha.slice(0, 7)}</figcaption><canvas id="before" width="768" height="576"></canvas></figure>
<figure><figcaption>Working tree</figcaption><canvas id="after" width="768" height="576"></canvas></figure></main>
<output id="report"></output><p>Diagnostic terrain only. The panels sample the game’s light textures without Phaser sprites, additional scene effects or UI. The phone cone is exclusive to the new version.</p>
<script>${built.outputFiles[0].text.replaceAll('</script', '<\\/script')}</script></html>`,
);
console.log('Open dist/lighting-lab.html');
