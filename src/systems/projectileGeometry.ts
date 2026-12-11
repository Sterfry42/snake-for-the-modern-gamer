import type { Vector2Like } from '../core/math.js';

/** Cell coordinates refer to tile centers; a free-aim projectile can travel between them. */
export function projectileCell(point: Vector2Like): Vector2Like {
  return { x: Math.floor(point.x + 0.5), y: Math.floor(point.y + 0.5) };
}

export function normalizedAim(direction: Vector2Like): Vector2Like | undefined {
  const length = Math.hypot(direction.x, direction.y);
  if (!Number.isFinite(length) || length <= 0) return undefined;
  return { x: direction.x / length, y: direction.y / length };
}

/** Sweep every crossed tile, including both sides of an exact corner. */
export function traceProjectileCells(from: Vector2Like, to: Vector2Like): Vector2Like[] {
  if (![from.x, from.y, to.x, to.y].every(Number.isFinite)) return [];
  const start = projectileCell(from);
  const end = projectileCell(to);
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const sx = Math.sign(dx);
  const sy = Math.sign(dy);
  const deltaX = dx === 0 ? Infinity : 1 / Math.abs(dx);
  const deltaY = dy === 0 ? Infinity : 1 / Math.abs(dy);
  let nextX = dx === 0 ? Infinity : (start.x + sx * 0.5 - from.x) / dx;
  let nextY = dy === 0 ? Infinity : (start.y + sy * 0.5 - from.y) / dy;
  let { x, y } = start;
  const cells: Vector2Like[] = [];
  while (x !== end.x || y !== end.y) {
    const tx = x === end.x ? Infinity : nextX;
    const ty = y === end.y ? Infinity : nextY;
    if (Math.abs(tx - ty) < 1e-9) {
      cells.push({ x: x + sx, y }, { x, y: y + sy });
      x += sx;
      y += sy;
      nextX += deltaX;
      nextY += deltaY;
    } else if (tx < ty) {
      x += sx;
      nextX += deltaX;
    } else {
      y += sy;
      nextY += deltaY;
    }
    cells.push({ x, y });
  }
  return cells;
}
