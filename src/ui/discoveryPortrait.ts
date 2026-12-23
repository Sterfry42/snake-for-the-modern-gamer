import { horseLicense } from '../dlc/store.js';
import { phone } from '../inventory/discoveries.js';
import { hashString } from '../world/generation/worldHash.js';

// Draw directly on a 24px grid. Each family has a silhouette, each find its own enamel and inlay.
export function discoveryPortrait(id: string) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 24;
  canvas.setAttribute('aria-hidden', 'true');
  const ctx = canvas.getContext('2d')!;
  const seed = hashString(id);
  const hue = seed % 360;
  const ink = '#19122e',
    white = '#fff4cf',
    gold = '#ffc453',
    copper = '#b56b39',
    steel = '#8597bb',
    silver = '#d3e8f3';
  const accent = 'hsl(' + hue + ' 82% 65%)',
    shadow = 'hsl(' + hue + ' 55% 35%)';
  const box = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };
  const dot = (x: number, y: number, color = white) => box(x, y, 1, 1, color);
  const gem = (x: number, y: number, color = accent) => {
    box(x - 1, y - 2, 3, 5, color);
    box(x - 2, y - 1, 5, 3, color);
    dot(x - 1, y - 1);
    dot(x, y - 1);
  };
  const inlay = (x: number, y: number) => {
    for (let n = 0; n < 9; n++)
      if ((seed >> n) & 1) {
        dot(x + (n % 3), y + Math.floor(n / 3));
        dot(x + 4 - (n % 3), y + Math.floor(n / 3));
      }
  };
  if (id === phone) {
    box(6, 1, 12, 22, ink);
    box(5, 2, 14, 20, ink);
    box(6, 2, 12, 20, gold);
    box(7, 3, 10, 18, ink);
    box(8, 5, 8, 13, '#6175f1');
    box(8, 5, 8, 6, '#63e6ef');
    box(11, 3, 2, 1, white);
    for (let i = 0; i < 6; i++)
      box(
        9 + (i % 2) * 4,
        7 + Math.floor(i / 2) * 4,
        2,
        2,
        [white, '#d74277', gold, '#70faab', '#fa8a61', white][i]!,
      );
    box(11, 19, 2, 1, white);
  } else if (id === horseLicense || id.startsWith('horse-armor-')) {
    // Barded horse in profile, with a red plume and brass chamfron.
    box(10, 3, 10, 3, '#df3b57');
    box(16, 5, 5, 4, '#9f2047');
    box(19, 8, 3, 5, '#ec4d55');
    box(8, 2, 2, 6, gold);
    box(12, 1, 2, 5, white);
    for (let i = 0; i < 6; i++) box(8 - i, 6 + i, 9, 2, silver);
    box(2, 12, 10, 5, steel);
    box(3, 16, 6, 2, ink);
    box(4, 13, 2, 2, ink);
    for (let i = 0; i < 6; i++) box(7 - i, 7 + i, 2, 2, gold);
    box(11, 8, 3, 2, ink);
    dot(11, 8);
    box(14, 6, 3, 12, steel);
    box(16, 9, 2, 10, silver);
    box(11, 15, 6, 5, steel);
    box(9, 18, 11, 3, gold);
    box(8, 21, 13, 1, copper);
    gem(14, 18, '#eb4055');
  } else if (
    id.startsWith('potion-') ||
    id.endsWith('-potion') ||
    id === 'amulet-baby-bottle' ||
    id === 'vault-34-canteen'
  ) {
    const flask = id === 'vault-34-canteen';
    box(10, 2, 4, 3, copper);
    box(8, 5, 8, 2, white);
    box(9, 7, 6, 4, silver);
    box(6, 10, 12, 11, silver);
    box(4, 12, 16, 7, silver);
    box(5, 13, 14, 5, flask ? '#516f50' : shadow);
    box(7, 12, 10, 8, flask ? '#769164' : accent);
    box(7, 12, 10, 1, white);
    box(6, 13, 1, 3, white);
    inlay(10, 15);
    dot(12, 9, accent);
    if (flask) {
      box(5, 11, 14, 2, copper);
      box(5, 18, 14, 2, copper);
      gem(12, 15, gold);
    }
  } else if (id.startsWith('card:') || id.startsWith('spell-tome')) {
    const card = id.startsWith('card:');
    box(4, 2, 16, 20, card ? gold : copper);
    box(5, 3, 14, 18, shadow);
    box(6, 4, 12, 16, accent);
    if (!card) {
      box(7, 2, 2, 19, copper);
      box(9, 19, 10, 2, white);
      box(15, 18, 2, 5, '#ec4d55');
    }
    box(9, 8, 8, 8, ink);
    inlay(10, 10);
    box(10, 6, 6, 1, gold);
    dot(6, 4);
    dot(17, 18);
  } else if (id.includes('boots')) {
    for (const x of [3, 12]) {
      box(x, 5, 7, 3, white);
      box(x + 1, 8, 5, 8, shadow);
      box(x + 1, 12, 6, 5, accent);
      box(x, 16, 9, 3, accent);
      box(x, 19, 9, 2, ink);
      box(x + 2, 10, 4, 2, gold);
      if (/flippers|fins/.test(id)) box(x, 18, 9, 4, id.includes('lead') ? steel : '#55ddcb');
    }
  } else if (id.startsWith('helm')) {
    box(6, 5, 12, 14, shadow);
    box(4, 8, 16, 9, accent);
    box(8, 3, 8, 4, accent);
    box(5, 11, 14, 3, ink);
    box(11, 9, 2, 10, gold);
    box(5, 8, 14, 1, white);
    gem(12, 7, gold);
  } else if (id.includes('cloak')) {
    for (let i = 0; i < 16; i++) {
      const w = 4 + Math.floor(i / 3);
      box(12 - w, 5 + i, 2 * w, 1, shadow);
      box(10 - w, 5 + i, w, 1, accent);
    }
    box(7, 5, 10, 2, white);
    gem(12, 7, gold);
    box(4, 20, 16, 1, gold);
  } else if (id.includes('belt') || id.startsWith('jeans')) {
    if (id.startsWith('jeans')) {
      box(5, 6, 6, 16, '#6592c7');
      box(13, 6, 6, 16, '#4672bb');
    }
    box(2, 9, 20, 6, copper);
    box(3, 10, 18, 4, shadow);
    box(8, 7, 8, 10, gold);
    box(9, 8, 6, 8, ink);
    gem(12, 12);
  } else if (id.startsWith('ring') || id.startsWith('amulet')) {
    box(6, 6, 12, 14, gold);
    box(4, 8, 16, 10, gold);
    box(7, 8, 10, 10, ink);
    box(6, 10, 12, 6, ink);
    const y = id.startsWith('ring') ? 6 : 17;
    box(8, y - 3, 8, 7, shadow);
    gem(12, y);
  } else if (id.includes('binoculars') || id.includes('gopro')) {
    box(3, 6, 18, 12, steel);
    box(4, 7, 16, 10, ink);
    box(6, 4, 5, 2, accent);
    for (const x of id.includes('gopro') ? [14] : [7, 17]) gem(x, 12, '#5adfff');
    dot(5, 8, '#fc3944');
  } else if (
    id.includes('sword') ||
    id.includes('sabre') ||
    id.includes('katana') ||
    id.includes('pickaxe') ||
    id.includes('bat') ||
    id.includes('fishing')
  ) {
    for (let i = 0; i < 16; i++) {
      box(3 + i, 19 - i, 3, 3, i < 5 ? copper : accent);
      dot(3 + i, 19 - i);
    }
    if (id.includes('pickaxe')) for (let i = 0; i < 10; i++) box(11 + i, 2 + i, 2, 2, silver);
    else if (id.includes('fishing')) {
      box(20, 5, 1, 12, white);
      gem(20, 18, '#ff6165');
    } else if (id.includes('bat')) for (let i = 0; i < 7; i++) box(11 + i, 9 - i, 5, 5, gold);
    else for (let i = 0; i < 8; i++) box(4 + i, 12 + i, 2, 2, gold);
  } else if (id.includes('gloves')) {
    for (let i = 0; i < 4; i++) box(6 + i * 3, 4 + Math.abs(2 - i), 2, 10, accent);
    box(6, 11, 11, 7, shadow);
    box(3, 10, 3, 5, accent);
    box(7, 18, 9, 3, gold);
    inlay(9, 13);
  } else if (id.includes('slingshot')) {
    for (let i = 0; i < 6; i++) {
      box(4 + i, 5 + i, 3, 3, gold);
      box(17 - i, 5 + i, 3, 3, gold);
    }
    box(10, 11, 4, 10, copper);
    box(5, 5, 14, 1, white);
    gem(12, 5);
  } else {
    const long = !id.includes('revolver');
    box(3, 9, long ? 18 : 14, 4, steel);
    box(3, 8, long ? 18 : 14, 1, white);
    box(5, 12, 4, 7, copper);
    box(8, 10, 6, 3, accent);
    if (long) {
      box(1, 10, 5, 5, shadow);
      box(11, 12, 3, 5, accent);
      box(19, 7, 3, 7, ink);
    }
    if (id.includes('sniper')) box(8, 5, 8, 3, silver);
    if (id.includes('launcher')) box(13, 6, 9, 9, accent);
  }
  return canvas;
}
