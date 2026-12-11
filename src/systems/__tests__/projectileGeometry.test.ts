import { describe, expect, it } from 'vitest';
import { resolveProjectileRoomCell, traceProjectileCells } from '../projectileGeometry.js';

describe('projectile room geometry', () => {
  const grid = { cols: 10, rows: 8 };
  const center = { id: '2,-1,3' };
  const east = { id: '3,-1,3' };
  const west = { id: '1,-1,3' };
  const cached = (id: string) => [east, west].find((room) => room.id === id);

  it('uses the same cached room offsets for a shot and its preview', () => {
    const cells = traceProjectileCells({ x: 8, y: 3 }, { x: 12, y: 3 }).map((point) =>
      resolveProjectileRoomCell(center.id, center, point, grid, cached),
    );
    expect(cells.map((entry) => [entry?.roomId, entry?.cell.x])).toEqual([
      [center.id, 9],
      [east.id, 0],
      [east.id, 1],
      [east.id, 2],
    ]);
    expect(resolveProjectileRoomCell(center.id, center, { x: -1, y: 3 }, grid, cached)).toEqual({
      roomId: west.id,
      room: west,
      cell: { x: 9, y: 3 },
      dx: -1,
      dy: 0,
    });
  });

  it('does not resolve unknown rooms, legacy room exits, or non-coordinate seams', () => {
    expect(
      resolveProjectileRoomCell(center.id, center, { x: 2, y: 8 }, grid, cached),
    ).toBeUndefined();
    expect(resolveProjectileRoomCell(center.id, center, { x: 10, y: 3 }, grid)).toBeUndefined();
    expect(
      resolveProjectileRoomCell('house', center, { x: 10, y: 3 }, grid, cached),
    ).toBeUndefined();
  });
});
