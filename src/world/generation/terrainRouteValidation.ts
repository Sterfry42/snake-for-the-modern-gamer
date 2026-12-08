import type { Vector2Like } from '../../core/math.js';

function floodRoomRows(available: Uint32Array, reached: Uint32Array, row: number, seed: number) {
  const pendingRows = [row];
  const pendingSeeds = [seed];
  reached.fill(0);
  for (let i = 0; i < pendingRows.length; i += 1) {
    const y = pendingRows[i]!;
    const open = available[y]!;
    let span = (open & pendingSeeds[i]!) >>> 0;
    if (!span) continue;

    while (true) {
      const expanded = (open & (span | (span << 1) | (span >>> 1))) >>> 0;
      if (expanded === span) break;
      span = expanded;
    }
    available[y] = open & ~span;
    reached[y] = reached[y]! | span;

    if (y > 0 && available[y - 1]! & span) {
      pendingRows.push(y - 1);
      pendingSeeds.push(span);
    }
    if (y + 1 < available.length && available[y + 1]! & span) {
      pendingRows.push(y + 1);
      pendingSeeds.push(span);
    }
  }
}

/** Each open component must have a usable entrance and room for a wide route.
 * Row bits work for rooms up to 32 columns. The caller keeps the original
 * route traversal for choosing and projecting the actual paths. */
export function validateTerrainRouteRows(
  openRows: Uint32Array,
  goals: readonly Vector2Like[],
  cols: number,
  runup: number,
): boolean {
  const rows = openRows.length;
  if (!goals.length) return false;
  const horizontal = openRows.map((row) => row & (row << 1) & (row >>> 1));
  const wideRows = new Uint32Array(rows);
  const wideColumns = ((0xffffffff >>> (34 - cols)) & ~3) >>> 0;
  for (let y = 2; y < rows - 2; y += 1) {
    wideRows[y] = horizontal[y - 1]! & horizontal[y]! & horizontal[y + 1]! & wideColumns;
  }
  if (
    goals.some(
      ({ x, y }) =>
        !Number.isInteger(x) ||
        !Number.isInteger(y) ||
        x < 2 ||
        x >= cols - 2 ||
        y < 2 ||
        y >= rows - 2 ||
        !(wideRows[y]! & (1 << x)),
    )
  )
    return false;

  const reached = new Uint32Array(rows);
  const wideReached = new Uint32Array(rows);
  const interiorColumns = ((0xffffffff >>> (32 - cols + runup)) & (0xffffffff << runup)) >>> 0;
  for (let y = 0; y < rows; y += 1) {
    while (openRows[y]) {
      const open = openRows[y]!;
      floodRoomRows(openRows, reached, y, open & -open);
      const entrances = goals.filter(({ x, y }) => reached[y]! & (1 << x));
      const first = entrances[0];
      if (!first) return false;

      let cells = 0;
      for (let row of reached) {
        while (row && cells < 25) {
          row = (row & (row - 1)) >>> 0;
          cells += 1;
        }
        if (cells >= 25) break;
      }
      if (cells < 25) return false;

      floodRoomRows(wideRows, wideReached, first.y, 1 << first.x);
      if (entrances.some(({ x, y }) => !(wideReached[y]! & (1 << x)))) return false;
      let hasInterior = false;
      for (let y = runup; y < rows - runup; y += 1) {
        if (wideReached[y]! & interiorColumns) {
          hasInterior = true;
          break;
        }
      }
      if (!hasInterior) return false;
    }
  }
  return true;
}
