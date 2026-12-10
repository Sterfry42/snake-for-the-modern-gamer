/** Grounded threat signage shared by actor and creature sprite recipes. */
export function drawThreatRing(
  context: CanvasRenderingContext2D,
  size: number,
  color: string,
): void {
  context.save();
  context.strokeStyle = color;
  context.lineWidth = Math.max(1, size * 0.035);
  context.beginPath();
  context.ellipse(size * 0.5, size * 0.82, size * 0.39, size * 0.12, 0, 0, Math.PI * 2);
  context.stroke();
  context.restore();
}
