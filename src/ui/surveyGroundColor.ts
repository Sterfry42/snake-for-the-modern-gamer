// Tile centers within six tiles of a room edge share its neighboring palette.
const EDGE_WEIGHTS = Array.from(
  { length: 6 },
  (_, i) => 0.5 * Math.max(0, 1 - (i + 0.5) / 6),
);

export function blendSurveyGroundColor(
  own: number,
  neighbors: readonly [number, number, number, number],
  x: number,
  y: number,
  width: number,
  height: number,
): number {
  const [left, right, top, bottom] = neighbors;
  if (left === own && right === own && top === own && bottom === own) return own;
  const a = EDGE_WEIGHTS[x] ?? 0;
  const b = EDGE_WEIGHTS[width - x - 1] ?? 0;
  const c = EDGE_WEIGHTS[y] ?? 0;
  const d = EDGE_WEIGHTS[height - y - 1] ?? 0;
  if (a === 0 && b === 0 && c === 0 && d === 0) return own;
  const ownWeight = 1 - (a + b + c + d);
  const channel = (shift: number): number =>
    Math.round(
      ((own >> shift) & 255) * ownWeight +
        (((left >> shift) & 255) * a +
          ((right >> shift) & 255) * b +
          ((top >> shift) & 255) * c +
          ((bottom >> shift) & 255) * d),
    );
  return (channel(16) << 16) | (channel(8) << 8) | channel(0);
}
