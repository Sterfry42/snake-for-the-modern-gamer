import type Phaser from 'phaser';
import type { DateBackdrop } from '../relationships/dateSession.js';

/** Small original vector stages, drawn once per location/viewport change. */
export function drawDateBackdrop(
  g: Phaser.GameObjects.Graphics,
  scene: DateBackdrop,
  w: number,
  h: number,
): void {
  g.clear();
  const top = h * 0.64;
  const rect = (x: number, y: number, width: number, height: number, color: number, alpha = 1) =>
    g.fillStyle(color, alpha).fillRect(x * w, y * top, width * w, height * top);
  const circle = (x: number, y: number, radius: number, color: number, alpha = 1) =>
    g.fillStyle(color, alpha).fillCircle(x * w, y * top, radius * top);
  const line = (x: number, y: number, x2: number, y2: number, color: number, width = 3) =>
    g.lineStyle(width, color, 1).lineBetween(x * w, y * top, x2 * w, y2 * top);

  if (scene === 'fair' || scene === 'wheel' || scene === 'cake') {
    g.fillGradientStyle(0x25193d, 0x492d58, 0xe6a16e, 0xe8a9a0, 1).fillRect(0, 0, w, top);
    circle(0.83, 0.23, 0.105, 0xffdbac);
    rect(0, 0.75, 1, 0.25, 0x30233b);
    const cx = scene === 'wheel' ? 0.18 : 0.78;
    const cy = 0.47;
    const radius = top * 0.29;
    g.lineStyle(4, 0xffe2a0).strokeCircle(cx * w, cy * top, radius);
    line(cx - 0.045, 0.8, cx, cy, 0xf7aeaa, 6);
    line(cx + 0.045, 0.8, cx, cy, 0xf7aeaa, 6);
    for (let i = 0; i < 12; i++) {
      const angle = (i * Math.PI) / 6;
      const x = cx * w + Math.cos(angle) * radius;
      const y = cy * top + Math.sin(angle) * radius;
      g.lineStyle(2, 0xffd9aa, 0.65).lineBetween(cx * w, cy * top, x, y);
      g.fillStyle(i % 2 ? 0xfd7a8a : 0xffc36c).fillRoundedRect(x - 8, y - 4, 16, 14, 3);
    }
    for (let i = 0; i < 4; i++) {
      const x = i * 0.16;
      rect(x, 0.73, 0.14, 0.18, 0x8d4963);
      g.fillStyle(i % 2 ? 0xf3b77e : 0xc94f79).fillTriangle(
        x * w,
        0.73 * top,
        (x + 0.07) * w,
        0.58 * top,
        (x + 0.14) * w,
        0.73 * top,
      );
      rect(x + 0.025, 0.77, 0.09, 0.065, 0xffd79c);
    }
    if (scene === 'cake') {
      rect(0, 0.86, 1, 0.14, 0x76444b);
      circle(0.19, 0.85, 0.085, 0xffdfab);
      for (let i = 0; i < 9; i++)
        circle(
          0.19 + Math.cos(i * 2.4) * 0.025,
          0.85 + Math.sin(i * 2.4) * 0.035,
          0.023,
          i % 2 ? 0xd3904a : 0xffe2a1,
        );
    }
  } else if (scene === 'road') {
    g.fillGradientStyle(0x10172c, 0x171a38, 0x373948, 0x492b43, 1).fillRect(0, 0, w, top);
    for (let i = 0; i < 12; i++) {
      const height = 0.12 + ((i * 7) % 10) * 0.035;
      rect(i / 12, 0.65 - height, 0.075, height, 0x19152c);
      rect(i / 12 + 0.01, 0.62 - height, 0.015, 0.025, 0xd4a66e);
    }
    g.fillStyle(0x1a1b2a).fillTriangle(w * 0.45, top * 0.45, 0, top, w, top);
    line(0.45, 0.53, 0.18, 1, 0xf5dcad);
    line(0.48, 0.53, 0.82, 1, 0xf5dcad);
    for (let i = 0; i < 5; i++) rect(0.46, 0.6 + i * 0.08, 0.012, 0.04, 0xf5dcad);
    circle(0.11, 0.74, 0.12, 0xff476a, 0.28);
    circle(0.89, 0.74, 0.12, 0x587dff, 0.28);
    rect(0.04, 0.73, 0.15, 0.025, 0xff4d6e);
    rect(0.81, 0.73, 0.15, 0.025, 0x7ba8ff);
  } else if (scene === 'nightwalk') {
    g.fillGradientStyle(0x111b35, 0x201d39, 0x4b4261, 0x52435e, 1).fillRect(0, 0, w, top);
    circle(0.79, 0.19, 0.085, 0xf5e3bc);
    for (let i = 0; i < 27; i++) {
      circle(
        ((i * 37) % 97) / 100,
        0.05 + ((i * 13) % 28) / 100,
        0.003 + (i % 3) * 0.002,
        0xf2d8ba,
        0.65,
      );
    }
    for (let i = 0; i < 9; i++) {
      const x = i * 0.125;
      const rise = 0.23 + ((i * 7) % 5) * 0.027;
      rect(x, 0.66 - rise, 0.113, rise, i % 2 ? 0x322d49 : 0x242a43);
      for (let j = 0; j < 3; j++)
        rect(x + 0.016 + j * 0.031, 0.72 - rise, 0.018, 0.035, 0xdab680, 0.75);
    }
    rect(0, 0.67, 1, 0.33, 0x30293f);
    rect(0, 0.76, 1, 0.24, 0x3f3951);
    for (const x of [0.14, 0.85]) {
      line(x, 0.78, x, 0.32, 0x1c2238, 5);
      circle(x, 0.31, 0.13, 0xffcc88, 0.15);
      circle(x, 0.31, 0.038, 0xffe0a5);
    }
  } else if (scene === 'aquarium') {
    g.fillGradientStyle(0x12364c, 0x12647d, 0x071b35, 0x133b59, 1).fillRect(0, 0, w, top);
    for (let i = 0; i < 7; i++) {
      const x = 0.05 + i * 0.15;
      for (let j = 0; j < 4; j++)
        circle(x + 0.02 * (j % 2), 0.73 - j * 0.17, 0.008 + j * 0.005, 0x9de5ef, 0.35);
      line(x, 0.9, x + 0.035, 0.64, 0x438b70, 5);
      const y = 0.24 + (i % 3) * 0.15;
      const color = i % 2 ? 0xf8b775 : 0x78d9df;
      g.fillStyle(color, 0.85).fillEllipse(x * w, y * top, top * 0.12, top * 0.052);
      g.fillTriangle(
        (x - 0.023) * w,
        y * top,
        (x - 0.065) * w,
        (y - 0.035) * top,
        (x - 0.065) * w,
        (y + 0.035) * top,
      );
    }
    rect(0, 0.84, 1, 0.16, 0x172b43);
    for (let i = 0; i < 4; i++) {
      g.lineStyle(5, 0x5c95a9, 0.56).strokeEllipse(
        w * 0.5,
        top * 0.58,
        w * (0.5 + i * 0.2),
        top * (0.8 + i * 0.17),
      );
    }
  } else if (scene === 'karaoke') {
    g.fillGradientStyle(0x3b1649, 0x1b234c, 0x974e79, 0x52285c, 1).fillRect(0, 0, w, top);
    for (let i = 0; i < 6; i++) {
      g.fillStyle(i % 2 ? 0xee79b5 : 0x85d8ff, 0.17).fillTriangle(
        w * (0.1 + 0.16 * i),
        0,
        w * (0.02 + 0.13 * i),
        top * 0.84,
        w * (0.34 + 0.13 * i),
        top * 0.84,
      );
    }
    rect(0.18, 0.13, 0.64, 0.42, 0x1e2140);
    for (let i = 0; i < 3; i++) rect(0.28, 0.25 + 0.085 * i, 0.44, 0.025, 0xe3b6ee, 0.8);
    rect(0, 0.83, 1, 0.17, 0x49273d);
    for (const x of [0.13, 0.87]) {
      line(x, 0.83, x, 0.54, 0xaba4ce, 4);
      circle(x, 0.51, 0.035, 0x2c2a43);
    }
  } else if (scene === 'picnic' || scene === 'beach') {
    g.fillGradientStyle(0x547f9b, 0x659bad, 0xe8cb9d, 0xf5d3b0, 1).fillRect(0, 0, w, top);
    circle(0.86, 0.22, 0.1, 0xffedca);
    rect(0, 0.6, 1, 0.4, scene === 'beach' ? 0xe2b582 : 0x527c59);
    if (scene === 'beach') {
      rect(0, 0.47, 1, 0.24, 0x549eae);
      for (let i = 0; i < 8; i++) line(i / 8, 0.66, i / 8 + 0.09, 0.66, 0xd8f2da);
      line(0.17, 0.51, 0.17, 0.94, 0x785473, 5);
      g.fillStyle(0xe46e83).fillTriangle(
        0.04 * w,
        0.56 * top,
        0.17 * w,
        0.36 * top,
        0.3 * w,
        0.56 * top,
      );
    } else {
      for (let i = 0; i < 6; i++) {
        const x = i * 0.19;
        rect(x, 0.38, 0.025, 0.34, 0x715046);
        circle(x, 0.35, 0.13, 0x355c51);
        circle(x + 0.025, 0.27, 0.1, 0x658761);
      }
      rect(0.12, 0.78, 0.76, 0.19, 0xb65e78);
      for (let i = 0; i < 9; i++) rect(0.12 + i * 0.085, 0.78, 0.04, 0.19, 0xf3c4ad, 0.45);
    }
  } else {
    const palette =
      scene === 'cinema'
        ? [0x211933, 0x71374c]
        : scene === 'museum'
          ? [0x746c82, 0xb5a29b]
          : scene === 'casino'
            ? [0x26142e, 0x7c335c]
            : scene === 'furniture'
              ? [0x52788b, 0xe4b36d]
              : [0x48283c, 0xa96161];
    g.fillGradientStyle(palette[0]!, palette[0]!, palette[1]!, palette[1]!, 1).fillRect(
      0,
      0,
      w,
      top,
    );
    rect(0, 0.72, 1, 0.28, 0x3e253a);
    if (scene === 'cinema') {
      rect(0.12, 0.1, 0.76, 0.46, 0xdac9bd);
      for (let i = 0; i < 9; i++) rect(i * 0.12, 0.72, 0.1, 0.25, 0x7b334c);
    } else if (scene === 'museum') {
      for (let i = 0; i < 3; i++) {
        rect(0.04 + i * 0.33, 0.15, 0.25, 0.38, 0xd3ab72);
        rect(0.055 + i * 0.33, 0.17, 0.22, 0.34, 0x484763);
        circle(0.165 + i * 0.33, 0.32, 0.08, 0xd797a2);
      }
    } else if (scene === 'casino') {
      for (let i = 0; i < 6; i++) {
        rect(i * 0.17, 0.35, 0.14, 0.4, 0x572b51);
        rect(i * 0.17 + 0.02, 0.39, 0.1, 0.13, 0xe5b96e);
        for (let j = 0; j < 3; j++) circle(i * 0.17 + 0.035 + j * 0.037, 0.45, 0.018, 0xca5670);
      }
    } else if (scene === 'furniture') {
      rect(0.04, 0.13, 0.9, 0.11, 0x376b9c);
      rect(0.07, 0.55, 0.27, 0.21, 0xe5b96e);
      rect(0.66, 0.54, 0.29, 0.23, 0xc8abb0);
      rect(0.69, 0.5, 0.22, 0.13, 0xf4dfc9);
    } else {
      for (let i = 0; i < 4; i++) {
        const x = 0.12 + i * 0.25;
        line(x, 0, x, 0.24, 0xefd0a2);
        circle(x, 0.28, 0.075, 0xffc47b, 0.23);
        circle(x, 0.28, 0.025, 0xffe4ad);
      }
      rect(0.04, 0.74, 0.92, 0.045, 0xc28176);
      rect(0.08, 0.79, 0.84, 0.21, 0x6c3b52);
      circle(0.26, 0.78, 0.045, 0xf3d9af);
      circle(0.74, 0.78, 0.045, 0xf3d9af);
    }
  }
  rect(0, 0, 1, 1, 0x1b1326, 0.22);
}
