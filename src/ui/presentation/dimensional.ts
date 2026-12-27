import type { Vector2Like as Point } from '../../core/math.js';

const { sin, cos, PI, hypot } = Math;

// Orthographic projection of a lobed surface of revolution. Cache one turn
// lazily so every apple shares the same geometry and lighting work.
export function appleFrame(scene: Phaser.Scene, now: number): string {
  const frame = Math.floor(now / 60) % 48;
  const key = 'dimensional-apple-' + frame;
  if (scene.textures.exists(key)) return key;
  const texture = scene.textures.createCanvas(key, 96, 96);
  if (!texture) return '__MISSING';
  const ctx = texture.context;
  const angle = (frame * PI) / 24;
  ctx.translate(48, 47 + 3 * sin(2 * angle));
  const project = (x: number, y: number, z: number) => {
    const depth = z * cos(angle) - x * sin(angle);
    return {
      x: x * cos(angle) + z * sin(angle),
      y: y * 0.94 + depth * 0.34,
      z: depth * 0.94 - y * 0.34,
    };
  };
  const surface = (i: number, j: number) => {
    const u = (i * PI) / 16,
      v = (j * PI) / 16;
    const r = 36 * sin(v) * (1 + 0.14 * cos(v) + 0.055 * cos(5 * u));
    return project(r * cos(u), -32 * cos(v) + 8 * cos(v) ** 15, r * sin(u));
  };
  const faces = [];
  for (let i = 0; i < 32; i++) {
    for (let j = 0; j < 16; j++) {
      const a = surface(i, j),
        b = surface(i + 1, j),
        c = surface(i + 1, j + 1),
        d = surface(i, j + 1);
      const ux = c.x - a.x,
        uy = c.y - a.y,
        uz = c.z - a.z;
      const vx = b.x - d.x,
        vy = b.y - d.y,
        vz = b.z - d.z;
      const x = uy * vz - uz * vy,
        y = uz * vx - ux * vz,
        z = ux * vy - uy * vx;
      if (z <= 0) continue;
      const n = hypot(x, y, z);
      const light = Math.max(0, (-0.5 * x - 0.65 * y + 0.57 * z) / n);
      const gloss = 160 * Math.max(0, (-0.28 * x - 0.37 * y + 0.88 * z) / n) ** 32;
      faces.push({
        points: [a, b, c, d],
        depth: a.z + c.z,
        color:
          'rgb(' +
          (126 + 128 * light + gloss) +
          ',' +
          (5 + 25 * light + gloss) +
          ',' +
          (26 + 20 * light + gloss) +
          ')',
      });
    }
  }
  for (const face of faces.sort((a, b) => a.depth - b.depth)) {
    ctx.beginPath();
    for (const p of face.points) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    ctx.fillStyle = ctx.strokeStyle = face.color;
    ctx.fill();
    ctx.stroke();
  }
  const root = project(0, -25, 0),
    tip = project(7, -44, 0);
  ctx.beginPath();
  ctx.moveTo(root.x, root.y);
  ctx.lineTo(tip.x, tip.y);
  ctx.strokeStyle = '#623019';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.stroke();
  for (const side of [-1, 1]) {
    ctx.beginPath();
    for (const [x, y, z] of [
      [3, -36, 0],
      [-9, -44, side * 7],
      [-27, -41, 0],
      [-10, -36, 0],
    ]) {
      const p = project(x, y, z);
      ctx.lineTo(p.x, p.y);
    }
    ctx.fillStyle = side === 1 ? '#52af28' : '#a2e451';
    ctx.fill();
  }
  texture.refresh();
  return key;
}

// Round grid corners with quadratic arcs before sweeping a circular profile.
export function centerline(path: Point[]): Point[] {
  if (path.length < 3) return path;
  const line = [path[0]];
  for (let i = 1; i < path.length - 1; i++) {
    const a = path[i - 1],
      b = path[i],
      c = path[i + 1];
    if ((a.x === b.x && b.x === c.x) || (a.y === b.y && b.y === c.y)) {
      line.push(b);
      continue;
    }
    for (let j = 0; j <= 6; j++) {
      const t = j / 6,
        u = 0.48 * (1 - t) ** 2,
        v = 0.48 * t * t;
      line.push({
        x: a.x * u + b.x * (1 - u - v) + c.x * v,
        y: a.y * u + b.y * (1 - u - v) + c.y * v,
      });
    }
  }
  line.push(path[path.length - 1]);
  return line;
}

function tube(g: Phaser.GameObjects.Graphics, path: Point[], cell: number) {
  const line = centerline(path);
  // Only the camera-facing half of each ring is visible from above.
  let tailDistance = 0;
  const rings = line.reverse().map((p, i) => {
    const a = line[i - 1] ?? p,
      b = line[i + 1] ?? p;
    const length = hypot(b.x - a.x, b.y - a.y) || 1;
    const nx = (a.y - b.y) / length,
      ny = (b.x - a.x) / length;
    if (i) tailDistance += hypot(p.x - a.x, p.y - a.y);
    const radius = cell * 0.35 * Math.min(1, 0.16 + (tailDistance / cell) * 0.84);
    return Array.from({ length: 17 }, (_, j) => {
      const theta = (j / 16 - 0.5) * PI;
      const x = nx * sin(theta),
        y = ny * sin(theta),
        z = cos(theta);
      const light = Math.max(0, -0.42 * x - 0.62 * y + 0.66 * z);
      const shine = 65 * Math.max(0, -0.22 * x - 0.33 * y + 0.91 * z) ** 24;
      const color =
        ((16 + 80 * light + shine) << 16) |
        ((78 + 145 * light + shine * 0.4) << 8) |
        Math.floor(48 + 39 * light + shine);
      return { x: p.x + radius * x, y: p.y + radius * y, color };
    });
  });
  for (let i = 1; i < rings.length; i++) {
    const start = rings[i],
      end = rings[i - 1];
    for (let j = 0; j < 16; j++) {
      const a = start[j],
        b = start[j + 1],
        c = end[j + 1],
        d = end[j];
      g.fillStyle(d.color, 1);
      // Canvas antialiases adjacent edges independently. Seal the joins.
      if (!('gl' in g.scene.sys.game.renderer)) {
        const face = [a, b, c, d];
        g.lineStyle(0.8, d.color, 1).strokePoints(face, true).fillPoints(face, true);
        continue;
      }
      g.fillTriangle(a.x, a.y, b.x, b.y, c.x, c.y);
      g.fillTriangle(a.x, a.y, c.x, c.y, d.x, d.y);
    }
  }
}

export function drawTube(
  g: Phaser.GameObjects.Graphics,
  tiles: readonly (Point | null)[],
  cell: number,
  dir: Point,
) {
  let path: Point[] = [];
  for (const tile of [...tiles, null]) {
    const last = path[path.length - 1];
    const p = tile ? { x: (tile.x + 0.5) * cell, y: (tile.y + 0.5) * cell } : null;
    if (!p || (last && hypot(p.x - last.x, p.y - last.y) > cell * 1.6)) {
      if (path.length) tube(g, path, cell);
      path = [];
    }
    if (p && (!last || last.x !== p.x || last.y !== p.y)) path.push(p);
  }
  const head = tiles[0];
  if (!head) return;
  const x = (head.x + 0.5) * cell,
    y = (head.y + 0.5) * cell;
  for (let i = 0; i < 16; i++) {
    g.fillStyle(0x115737 + i * 0x060902, 1).fillCircle(
      x - i * 0.009 * cell,
      y - i * 0.012 * cell,
      cell * (0.46 - 0.022 * i),
    );
  }
  for (const side of [-1, 1]) {
    const ex = x + cell * (dir.x * 0.14 + side * dir.y * 0.23),
      ey = y + cell * (dir.y * 0.14 - side * dir.x * 0.23);
    g.fillStyle(0xffffff, 1).fillCircle(ex, ey, cell * 0.14);
    g.fillStyle(0x111827, 1).fillCircle(
      ex + dir.x * cell * 0.05,
      ey + dir.y * cell * 0.05,
      cell * 0.077,
    );
  }
}
