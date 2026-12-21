import { officePoint } from '../layers/interiorFrame.js';
import type Phaser from 'phaser';
import type { RoomSnapshot } from '../world/types.js';
import { fixtures, part, doors, finishes, type Deed } from './property.js';

const palette: Record<string, number> = {
  k: 0x251921,
  h: 0x603327,
  w: 0xb56738,
  o: 0xf8b458,
  y: 0xffe48e,
  c: 0xfff5d8,
  b: 0x5489a7,
  v: 0x303c55,
  s: 0x88909a,
  r: 0xc14b50,
  a: 0x812c46,
  g: 0x427342,
  l: 0x90c35c,
  t: 0x55c6b3,
};
const sprites: Record<string, string[]> = {
  bench: [
    '.kk...kk',
    '.so...ys',
    '.hhccchh',
    'koocccok',
    'khhhhhhk',
    '.w....w.',
    '.h....h.',
    '.k....k.',
  ],
  mailbox: [
    '.....rrr',
    '.....r..',
    '.kkkkrk.',
    'ksbbbbsk',
    'kvkkkkvk',
    'kvbbbbvk',
    '.kkhhkk.',
    '...hh...',
  ],
  raccoon: [
    'kk........kk',
    'ksk.ssss.ksk',
    'kcssssssssck',
    '.ssccccccss.',
    'sskkkkkkkkss',
    'skkcksskkcks',
    '.kkkcccckkk.',
    '..ccckkccc..',
    '...cccccc...',
    '..vvcrrcvv..',
    '.svvvrrvvvs.',
    '.ccvvvrvvcc.',
  ],
  planter: [
    '........',
    '........',
    '........',
    '........',
    'woooooow',
    'hwwwwwwh',
    'hwowwowh',
    '.hhhhhh.',
  ],
  chair: [
    '.hhhhhh.',
    '.woooow.',
    '.wwwwww.',
    '.whhhhw.',
    '.oooooo.',
    'hwwwwwwh',
    '.h....h.',
    '.k....k.',
  ],
  table: [
    '........',
    '..hhhh..',
    '.woooow.',
    'woooooow',
    'hwwwwwwh',
    '.hhhhhh.',
    '.h....h.',
    '.k....k.',
  ],
  plant: [
    '...l....',
    '.l.gl.ll',
    'ggllglg.',
    '.gglgll.',
    '...gg...',
    '.woooow.',
    '..rwwr..',
    '..hhhh..',
  ],
  lamp: [
    '...oo...',
    '..oyyo..',
    '.oyccyo.',
    'oyyyyyyo',
    '...ow...',
    '...ow...',
    '..woow..',
    '.hhhhhh.',
  ],
  shelf: [
    'hhhhhhhh',
    'wbrlcygw',
    'wbrlcygw',
    'hwwwwwwh',
    'wyrblrcw',
    'wyrblrcw',
    'hwwwwwwh',
    'hk....kh',
  ],
  rug: [
    '.y.y.y.y',
    'arrrrrra',
    'aryyyyra',
    'aryrryra',
    'aryrryra',
    'aryyyyra',
    'arrrrrra',
    '.y.y.y.y',
  ],
  sofa: [
    '.aaaaaa.',
    'arrrrrra',
    'arrarrra',
    'arrrrrra',
    'yrrrrrry',
    'arrrrrra',
    'haaaaaah',
    '.k....k.',
  ],
  bed: [
    'hwwwwwwh',
    'wccccccw',
    'wccccccw',
    'wbbbbbbw',
    'wbttttbw',
    'wbttttbw',
    'hwwwwwwh',
    'hk....kh',
  ],
  chest: [
    '.hhhhhh.',
    'hwoooowh',
    'hwoooowh',
    'kkkyykkk',
    'hwoyyowh',
    'hwowwowh',
    'hhhhhhhh',
    '........',
  ],
  fridge: [
    'sccccccs',
    'cvcccccs',
    'cvcccccs',
    'vvvvvvvv',
    'cvcccccs',
    'cvcccccs',
    'sccccccs',
    'vvvvvvvv',
  ],
  stove: [
    'ssssssss',
    'skksskks',
    'skksskks',
    'vvvvvvvv',
    'syyssrrs',
    'svkkkkvs',
    'svvvvvvs',
    'kkkkkkkk',
  ],
  toilet: [
    '..ooooo.',
    '..oyyyo.',
    '..oyyyo.',
    '.oooooo.',
    'oyyyyyo.',
    '.ooooo..',
    '...yo...',
    '..oooo..',
  ],
  stairs: [
    '...yy...',
    '..yyyy..',
    '.y.yy.y.',
    '...yy...',
    '...wwwww',
    '..oooooo',
    '.wwwwwww',
    'oooooooo',
  ],
  sign: [
    '...hh...',
    '..hooh..',
    '.hooooh.',
    'hooooooh',
    'wccrrccw',
    'wccrrccw',
    '..hhhh..',
    '...hh...',
  ],
};
export function drawRealty(
  room: RoomSnapshot,
  d: Deed | undefined,
  g: Phaser.GameObjects.Graphics,
  c: number,
) {
  function stamp(name: string, x: number, y: number, scale = 1, turn = 0) {
    const rows = sprites[name];
    if (!rows) return;
    const size = (c * scale) / rows.length;
    g.save();
    g.translateCanvas((x + 0.5) * c, (y + 0.5) * c);
    g.rotateCanvas((Math.PI * turn) / 2);
    rows.forEach((row, j) => {
      for (let i = 0; i < row.length; i++) {
        const color = palette[row[i]];
        if (color !== undefined) {
          const first = i;
          while (i + 1 < row.length && row[i + 1] === row[first]) i++;
          g.fillStyle(color, 1).fillRect(
            (first - rows.length / 2) * size,
            (j - rows.length / 2) * size,
            size * (i - first + 1) + 0.15,
            size + 0.15,
          );
        }
      }
    });
    g.restore();
  }
  if (!room.layer) {
    for (const b of room.town?.buildings ?? []) {
      if (b.roomId !== room.id || !['homestead', 'realty'].includes(b.kind)) continue;
      const y = b.door.y + (b.door.y === b.bounds.top ? 1 : -1);
      stamp(
        b.kind === 'realty'
          ? 'raccoon'
          : d?.building === b.id
            ? d.letters?.some((l) => !l.read)
              ? 'mailbox'
              : 'plant'
            : 'sign',
        b.door.x,
        y,
        1.2,
      );
    }
    return;
  }
  const mid = Math.floor(room.layout[0].length / 2);
  if (room.layer.templateId === 'realty') {
    for (let dx = -3; dx <= 3; dx++) {
      const { x, y } = officePoint(room, dx, 4);
      g.fillStyle(palette.h, 1).fillRect(x * c, y * c, c, c);
      g.fillStyle(palette.o, 1).fillRect(x * c, y * c, c, 0.2 * c);
      if (!dx) g.fillStyle(palette.c, 1).fillRect((x + 0.16) * c, (y + 0.1) * c, 0.68 * c, 0.6 * c);
    }
    const prop = (kind: string, dx: number, depth: number) => {
      const p = officePoint(room, dx, depth);
      stamp(kind, p.x, p.y, 1.4);
    };
    for (const side of [-1, 1]) {
      prop('plant', side * 5, 4);
      prop(side === 1 ? 'lamp' : 'shelf', side * 6, 7);
      prop('sofa', side * 5, 9);
    }
    return;
  }
  if (!d || room.layer.templateId !== 'homestead') return;
  const here = part(room.id, d);
  if (!here) return;
  const colors: Record<string, number> = {
    living: 0xb85a40,
    guest: 0xd88d5b,
    study: 0x228780,
    cellar: 0x494262,
    bedroom: 0x944760,
    balcony: 0x4382ab,
    garden: 0x518744,
    upstairs: 0x6b4b38,
    kitchen: 0x348b91,
  };
  const custom = d.finishes?.[here];
  const color = finishes[custom as keyof typeof finishes] ?? colors[here] ?? finishes.cedar;
  const width = room.layout[0].length - 16;
  const height = room.layout.length - 9;
  const outside = here === 'garden' || here === 'balcony';
  g.fillStyle(color, outside ? 0.62 : 0.13).fillRect(8 * c, 6 * c, width * c, height * c);
  if (here === 'kitchen' || here === 'garden') {
    for (let y = 6; y < 6 + height; y++)
      for (let x = 8 + (y % 2); x < width + 8; x += 2)
        g.fillStyle(here === 'garden' ? palette.g : palette.c, 0.17).fillRect(x * c, y * c, c, c);
  }
  if (!outside && !custom && colors[here] && here !== 'living') {
    g.fillStyle(color, 0.68).fillRect((mid - 3) * c, 10 * c, 6 * c, 4 * c);
    g.lineStyle(0.07 * c, palette.y, 0.8).strokeRect((mid - 2.8) * c, 10.2 * c, 5.6 * c, 3.6 * c);
  }
  for (const x of [8, mid * 2 - 10]) {
    g.fillStyle(palette.h, 1).fillRect(x * c, 5 * c, 2 * c, c);
    g.fillStyle(outside ? palette.g : here === 'cellar' ? palette.v : palette.b, 1).fillRect(
      (x + 0.1) * c,
      5.08 * c,
      1.8 * c,
      0.82 * c,
    );
    g.fillStyle(palette.o, 1).fillRect((x + 0.94) * c, 5 * c, 0.12 * c, c);
  }
  for (const door of doors(d, here)) {
    g.fillStyle(palette.h, 1).fillRect((door.x - 0.15) * c, 5 * c, c * 1.3, c * 2);
    g.fillStyle(palette.k, 1).fillRect(door.x * c, 5.18 * c, c, c * 1.8);
    g.fillStyle(palette.y, 1).fillRect(door.x * c, 6.92 * c, c, c * 0.08);
    stamp('stairs', door.x, door.y);
  }
  const { bench, mailbox } = fixtures(d, room.id, room.layer);
  stamp('bench', bench.x, bench.y);
  if (mailbox) {
    stamp('mailbox', mailbox.x, mailbox.y);
    if (d.letters?.some((l) => !l.read))
      g.fillStyle(palette.y, 1).fillCircle((mailbox.x + 0.5) * c, (mailbox.y - 0.2) * c, 0.15 * c);
  }
  for (const f of d.furniture) {
    if (f.room !== room.id) continue;
    stamp(f.kind, f.x, f.y, 1, f.rotation);
  }
}

// Use the actor sprite lifecycle so movement, combat and death own visibility.
export function realtorTexture(scene: Phaser.Scene, cell: number, portrait = false) {
  const key = (portrait ? 'rummage-portrait-' : 'rummage-') + cell;
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(
    key,
    cell * (portrait ? 2 : 4),
    cell * (portrait ? 2 : 3),
  )!;
  const ctx = texture.getContext();
  const ink = (color: number) => {
    ctx.fillStyle = '#' + color.toString(16).padStart(6, '0');
  };
  if (portrait) {
    ink(palette.v);
    ctx.fillRect(0, 0, cell * 2, cell * 2);
    ctx.translate(-cell, -cell / 2);
  } else
    for (let i = 0; i < 5; i++) {
      ink(i % 2 ? palette.s : palette.k);
      ctx.fillRect((2.75 + i * 0.24) * cell, (1.75 - i * 0.15) * cell, 0.3 * cell, 0.64 * cell);
    }
  const size = cell / 6;
  sprites.raccoon.forEach((row, y) =>
    [...row].forEach((pixel, x) => {
      if (pixel === '.') return;
      ink(palette[pixel]);
      ctx.fillRect(
        Math.round(cell + x * size),
        Math.round(0.5 * cell + y * size),
        Math.ceil(size),
        Math.ceil(size),
      );
    }),
  );
  texture.refresh();
  return key;
}
