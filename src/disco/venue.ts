import type Phaser from 'phaser';
import type { RoomSnapshot } from '../world/types.js';
import { floorRadius, type DanceFrame } from './performance.js';
const lights = [0xd842b9, 0x5f57ff, 0x1edaed, 0x25e1a6, 0xffbb4c, 0xfe526f];
export function drawVenue(
  g: Phaser.GameObjects.Graphics,
  room: RoomSnapshot,
  c: number,
  time: number,
  frame?: DanceFrame,
) {
  const arcade = room.layer?.templateId === 'abandonedArcade';
  if (!arcade && room.layer?.templateId !== 'disco') return;
  const cx = Math.floor(room.layout[0].length / 2),
    cy = Math.floor(room.layout.length / 2);
  const beat = frame?.attention ? 0 : (frame?.beat ?? time / 550),
    step = Math.floor(beat),
    pulse = frame?.attention ? 0 : (1 - beat + step) ** 2;
  const color = lights[((step % 6) + 6) % 6];
  const top = room.layer?.doorSide === 'north' ? room.layout.length - 5 : 5;
  // A low-lit parquet surround leaves the doorway and its approach clear.
  g.fillStyle(arcade ? 0x0d0f1a : 0x190f34, arcade ? 0.79 : 0.7).fillRect(
    4 * c,
    4 * c,
    (room.layout[0].length - 8) * c,
    (room.layout.length - 7) * c,
  );
  if (!arcade) {
    const energy = frame?.energy ?? 0.35;
    for (const side of [-1, 1]) {
      for (let n = -3; n <= 3; n++) {
        const x = (cx + 0.5 + side * 10) * c,
          y = (cy + n + 0.5) * c;
        g.fillStyle(lights[(step + n + 12) % 6], 0.3 + pulse * 0.35).fillRoundedRect(
          x - c * 0.08,
          y - c * 0.39,
          c * 0.16,
          0.78 * c,
          2,
        );
      }
    }
    for (let y = -floorRadius.y; y <= floorRadius.y; y++)
      for (let x = -floorRadius.x; x <= floorRadius.x; x++) {
        const band = Math.floor(Math.hypot(x, y));
        const lit = (band + step) % 3 === 0;
        const tint = frame?.attention ? 0x817f70 : lights[(band + Math.floor(step / 4) + 6) % 6];
        const a = (cx + x) * c,
          b = (cy + y) * c;
        g.fillStyle(0x09071e, 1).fillRect(a, b, c, c);
        g.fillStyle(
          tint,
          0.23 + ((x + y) % 2 === 0 ? 0.18 : 0) + (lit ? 0.32 : 0) + pulse * 0.15 * energy,
        ).fillRoundedRect(a + 1, b + 1, c - 2, c - 2, 2);
        g.fillStyle(0xffffff, lit ? 0.38 : 0.12).fillRect(a + 3, b + 2, c - 6, 1);
      }
    for (const side of [-1, 1]) {
      const x = (cx + 0.5 + side * 8) * c,
        y = (top + 0.5) * c;
      const sweep = frame?.attention ? 0 : Math.sin(beat * 0.68) * c * 4;
      g.fillStyle(color, 0.045 + pulse * 0.07 * energy).fillTriangle(
        x,
        y,
        (cx + side * 3) * c + sweep,
        (2 * cy - top) * c,
        (cx + side * 7) * c + sweep,
        (2 * cy - top) * c,
      );
      g.fillStyle(0x100e25).fillRoundedRect(x - c, y - c, c * 2, c * 3, 4);
      for (const dy of [0, 1.23]) {
        g.fillStyle(0x33314a).fillCircle(x, y + dy * c, c * 0.71);
        g.lineStyle(2, color, 0.75).strokeCircle(x, y + dy * c, c * (0.38 + pulse * 0.19));
        g.fillStyle(0x09091b).fillCircle(x, y + dy * c, c * 0.25);
      }
    }
    const x = (cx + 0.5) * c,
      y = (top + 0.5) * c;
    g.fillStyle(0x100c26).fillRoundedRect(x - c * 3.5, y - c * 0.5, 7 * c, c, 4);
    for (let i = -15; i <= 15; i++) {
      const h = c * (0.12 + 0.57 * Math.abs(Math.cos(i * 0.35 + beat * 3)) * pulse);
      g.fillStyle(lights[(i + 18) % 6]).fillRect(x + (i * c) / 5, y + c * 0.35 - h, c * 0.13, h);
    }
    const ballY = y + (top < cy ? 1 : -1) * c * 1.48;
    g.fillStyle(0x251843).fillCircle(x, ballY, c);
    for (let a = -4; a <= 4; a++)
      for (let b = -4; b <= 4; b++) {
        if (a * a + b * b > 19) continue;
        const shine =
          0.52 + 0.46 * Math.sin(a * 1.23 + b * 0.68 + (frame?.attention ? 0 : beat * 2.2));
        g.fillStyle(shine > 0.84 ? 0xffffff : 0x80cbff, shine).fillRect(
          x + ((a - 0.5) * c) / 5,
          ballY + ((b - 0.5) * c) / 5,
          c / 6,
          c / 6,
        );
      }
  } else {
    for (const [y, row] of room.layout.entries())
      for (let x = 0; x < row.length; x++) {
        if (row[x] === 'Z') {
          for (let r = 1; r <= 4; r++)
            g.fillStyle(0x34ffca, 0.055 + pulse * 0.02).fillCircle(
              (x + 0.5) * c,
              (y + 0.5) * c,
              c * r,
            );
        } else if (row[x] === 'M') {
          g.fillStyle(0x16101f).fillRect(x * c, y * c, c, c);
          g.fillStyle(0x372d43).fillRect(x * c + 2, y * c + 2, c - 4, c - 5);
          g.fillStyle(0x100f18).fillRect(x * c + 4, y * c + 5, c - 8, c * 0.45);
          g.lineStyle(1, 0x807589, 0.8).lineBetween(
            x * c + 5,
            y * c + 6,
            x * c + c - 6,
            y * c + 12,
          );
          g.fillStyle(0x896460).fillRect(x * c + 6, y * c + c - 6, 4, 2);
        }
      }
  }
}
