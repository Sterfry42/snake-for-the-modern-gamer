import type Phaser from 'phaser';
import type { Condition } from './statusView.js';

// Original enameled flask with a brass loop, stitched navy jacket and 34 patch.
const flask = [
  '      ####      ',
  '     #SSSS#     ',
  '    ##WWSS##    ',
  '   #G#SSSS#G#   ',
  '  #G#BBBBBB#G#  ',
  ' #G#LBBBBBBB#G# ',
  ' #G#LBNNNNBB#G# ',
  ' #G#NNNNNNNN#G# ',
  ' #G#GGGNGNGN#G# ',
  ' #G#NNGNGNGN#G# ',
  ' #G#GGGNGGGN#G# ',
  ' #G#NNGNNNGN#G# ',
  ' #G#GGGNNNGN#G# ',
  '  ##NBBBBBBN##  ',
  '    #SSSSSS#    ',
  '     ######     ',
];
const palette: Record<string, number> = {
  '#': 0x081729,
  S: 0x91adba,
  W: 0xf8ffff,
  G: 0xffcb59,
  L: 0x65c7da,
  B: 0x29669d,
  N: 0x14365a,
};
export function drawFlask(g: Phaser.GameObjects.Graphics, x: number, y: number, scale = 2) {
  flask.forEach((row, j) =>
    [...row].forEach((c, i) => {
      if (c !== ' ')
        g.fillStyle(palette[c], 1).fillRect(x + i * scale, y + j * scale, scale, scale);
    }),
  );
}
const shield = '11111/11111/11111/01110/00100';
const glyphs: Record<string, string> = {
  phase: '01110/11011/01010/11011/01110',
  shield,
  ward: shield,
  hydrated: '00100/01110/11111/11111/01110',
  rest: '11111/00010/00100/01000/11111',
  fed: '10101/10101/11111/00100/00100',
  parched: '00100/01110/11011/11011/01110',
  drunk: '10101/11111/01110/00100/01110',
  speed: '10010/01001/00100/01001/10010',
  haste: '00110/01100/11111/00110/01100',
  magnet: '11011/10001/10001/10001/01110',
  juice: '00110/01110/11111/11111/01110',
  'mirror-image': '01010/11011/01010/11011/01010',
  'shimmer-cloak': '00100/01110/11111/01110/00100',
};
export function drawStatus(
  g: Phaser.GameObjects.Graphics,
  e: Condition,
  x: number,
  y: number,
  now: number,
) {
  const urgent = e.id === 'phase' && (e.ticks ?? 0) <= 10;
  const tint =
    urgent && Math.floor(now / 200) % 2
      ? 0xff735f
      : e.id === 'parched' || e.id === 'juice'
        ? 0xffb456
        : e.id === 'drunk'
          ? 0xe3afff
          : 0x7aebf5;
  g.fillStyle(0x081425, 0.95).fillRoundedRect(x, y, 16, 17, 3);
  g.fillStyle(tint, 1);
  (glyphs[e.id] ?? shield).split('/').forEach((row, j) =>
    [...row].forEach((c, i) => {
      if (c === '1') g.fillRect(x + 3 + i * 2, y + 2 + j * 2, 2, 2);
    }),
  );
  if (e.total && e.ticks)
    g.fillRect(x + 1, y + 14, Math.ceil(14 * Math.min(1, e.ticks / e.total)), 2);
}
