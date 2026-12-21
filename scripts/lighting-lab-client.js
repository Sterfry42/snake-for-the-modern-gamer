import { RoomLighting } from '../src/ui/roomLighting.ts';
import { resolveAtmosphereForBiomeId as resolve } from '../src/world/atmosphereResolver.ts';
import { createDefaultAtmosphereState } from '../src/world/atmosphereSystem.ts';
import { RoomLighting as OldLighting } from 'reference:src/ui/roomLighting.ts';
import { resolveAtmosphereForBiomeId as oldResolve } from 'reference:src/world/atmosphereResolver.ts';
import { fixturePower } from '../src/ui/worldLights.ts';
const el = (id) => document.getElementById(id);
const point = { x: 14, y: 14 };
let aim = { x: 1, y: 0 },
  biome,
  room,
  fields;
function setup() {
  biome = el('biome').value;
  const layout = Array.from({ length: 24 }, (_, y) =>
    Array.from({ length: 32 }, (_, x) => {
      if (
        (y === 5 && x > 2 && x < 27 && x !== 11) ||
        (x === 16 && y > 5 && y < 18 && y !== 12) ||
        (y === 16 && x > 19 && x < 29)
      )
        return '#';
      if (y > 17 && x > 3 && x < 15) return '~';
      if (y === 9 && [5, 24].includes(x)) return 'L';
      return '.';
    }).join(''),
  );
  room = {
    id: 'lab',
    layout,
    biomeId: biome,
    portals: [],
    wildernessCamp: {},
    vegetation: [
      { x: 6, y: 15, variant: 'mushroom-2' },
      { x: 21, y: 12, variant: 'mushroom-3' },
    ],
  };
  fields = [new OldLighting(room), new RoomLighting(room)];
}
function draw() {
  if (biome !== el('biome').value) setup();
  const t = Number(el('time').value);
  const state = {
    ...createDefaultAtmosphereState(),
    dayPhase: ['dawn', 'day', 'dusk', 'night'][Math.floor(t / 100)],
    phaseProgress: (t % 100) / 100,
    globalWeather: el('weather').value,
    weatherIntensity: 1,
  };
  const report = [state.dayPhase];
  for (const [i, field] of fields.entries()) {
    const ctx = el(i ? 'after' : 'before').getContext('2d');
    const view = (i ? resolve : oldResolve)(biome, state);
    const light = el('light').value;
    if (light === 'Lantern' || (light === 'Phone' && i))
      view.darkness.lightSources.push({
        id: 'carry',
        roomId: 'lab',
        ...point,
        color: light === 'Phone' ? 0xe3f2ff : 0xffd48a,
        radiusTiles: light === 'Phone' ? 4.5 : 9,
        intensity: 1,
        cone: light === 'Phone' ? aim : undefined,
      });
    field.update(view, 1000);
    report.push(Math.round(view.darkness.darknessAlpha * 100) + '% ambient darkness');
    ctx.fillStyle = '#818181';
    ctx.fillRect(0, 0, 768, 576);
    if (!el('heat').checked) {
      for (let y = 0; y < 24; y++)
        for (let x = 0; x < 32; x++) {
          const tile = room.layout[y][x];
          ctx.fillStyle =
            tile === '#'
              ? '#9c9380'
              : tile === '~'
                ? '#44819a'
                : (x + y) % 2
                  ? '#60965a'
                  : '#649a5e';
          ctx.fillRect(x * 24, y * 24, 24, 24);
          if (tile === 'L') {
            ctx.fillStyle = '#ffd886';
            ctx.fillRect(x * 24 + 7, y * 24 + 6, 10, 12);
          }
        }
      ctx.fillStyle = '#ec5a43';
      ctx.fillRect(20 * 24 + 4, 10 * 24 + 4, 16, 16);
      ctx.fillStyle = '#b6e448';
      ctx.fillRect(point.x * 24 + 2, point.y * 24 + 2, 20, 20);
    }
    const mask = document.createElement('canvas');
    mask.width = field.width;
    mask.height = field.height;
    mask.getContext('2d').putImageData(new ImageData(field.rgba, mask.width, mask.height), 0, 0);
    ctx.drawImage(mask, 0, 0, 768, 576);
    if (i && !el('heat').checked)
      for (const f of field.fixtures)
        if (f.art && fixturePower(f, view)) {
          ctx.fillStyle = '#' + f.color.toString(16).padStart(6, '0');
          ctx.fillRect(f.x * 24 + 7, f.y * 24 + 10, 10, 5);
        }
  }
  el('report').textContent =
    report.join('    /    ') + '    ·    ' + fields[1].fixtures.length + ' new-field fixtures';
}
for (const canvas of document.querySelectorAll('canvas'))
  canvas.onpointermove = (e) => {
    const b = canvas.getBoundingClientRect();
    point.x = Math.floor(((e.clientX - b.left) * 32) / b.width);
    point.y = Math.floor(((e.clientY - b.top) * 24) / b.height);
    draw();
  };
window.onkeydown = (e) => {
  if (el('light').value !== 'Phone' || e.target.tagName === 'INPUT') return;
  const vector = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0] }[
    e.key
  ];
  if (vector) {
    e.preventDefault();
    aim = { x: vector[0], y: vector[1] };
    draw();
  }
};
document.oninput = draw;
draw();
