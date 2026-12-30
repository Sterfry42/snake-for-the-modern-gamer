import type Phaser from 'phaser';
import type { SnakeReactions } from './snakeReactions.js';

type Image = Phaser.GameObjects.Image;
type Point = { x: number; y: number };

// Keep the interpolator's positions intact. Only the retained local sprites move.
export class SnakeReactionView {
  private ink?: Phaser.GameObjects.Graphics;
  private changed: Image[] = [];
  private size = 0;
  private tint = 0xffffff;
  private hat?: Image;
  private facing: Point = { x: 1, y: 0 };
  private count = 0;
  private outline = 0x3c8b69;
  private base = 0x5dd6a2;

  clear(): void {
    this.restore();
    this.count = 0;
  }

  private restore(): void {
    this.ink?.clear();
    for (const image of this.changed)
      image.setOrigin(0.5).setDisplaySize(this.size, this.size).setTint(this.tint);
    this.changed.length = 0;
    this.hat?.setOrigin(0.5);
    this.hat = undefined;
  }

  bind(
    count: number,
    size: number,
    facing: Point,
    tint: number,
    palette: { outlineColor: string; baseColor: string },
  ): void {
    this.count = count;
    this.size = size;
    this.facing = facing;
    this.tint = tint;
    this.outline = parseInt(palette.outlineColor.slice(1), 16);
    this.base = parseInt(palette.baseColor.slice(1), 16);
  }

  draw(
    state: SnakeReactions,
    sprites: Image[],
    hat: Image,
    layer: Phaser.GameObjects.Container,
  ): void {
    this.restore();
    const head = sprites[0];
    if (!this.count || !head?.visible || !layer.visible) return;
    const face = state.face;
    const { x: fx, y: fy } = this.facing;
    const px = this.size / 8;
    const limit = state.shakingBody ? this.count : Math.min(6, this.count);
    for (let i = 0; i < limit; i++) {
      const image = sprites[i];
      if (!image?.visible) continue;
      const { flash, swell, sway } = state.segment(i, this.count);
      const recoil = i === 0 ? face.recoil : 0;
      if (!flash && !swell && !sway && !recoil) continue;
      this.changed.push(image);
      if (flash) image.setTint(0xffb5b5);
      if (swell) {
        const vertical = image.texture.key.includes(':body-vertical:');
        const corner = image.texture.key.includes(':turn-');
        image.setDisplaySize(
          this.size * (vertical || corner ? 1 + swell : 1),
          this.size * (!vertical || corner ? 1 + swell : 1),
        );
      }
      if (sway || recoil) {
        const x = 0.5 - (fx * recoil - fy * sway) / 8;
        const y = 0.5 - (fy * recoil + fx * sway) / 8;
        image.setOrigin(x, y);
        if (!i && hat.visible) this.hat = hat.setOrigin(x, y);
      }
    }
    if (
      !face.blink &&
      face.jaw === 'closed' &&
      !face.flick &&
      face.sweat >= 1 &&
      face.spray >= 1 &&
      face.breath >= 1
    )
      return;
    if (!this.ink) {
      this.ink = layer.scene.add.graphics();
      layer.add(this.ink);
    }
    const ink = this.ink.setAlpha(head.alpha);
    const cx = head.x + (0.5 - head.originX) * this.size;
    const cy = head.y + (0.5 - head.originY) * this.size;
    // Coordinates use the right-facing 8x8 head, including its two eye pixels.
    const pixel = (x: number, y: number, color: number, alpha = 1) => {
      const u = x - 3.5,
        v = y - 3.5;
      ink
        .fillStyle(color, alpha)
        .fillRect(cx + (fx * u - fy * v - 0.5) * px, cy + (fy * u + fx * v - 0.5) * px, px, px);
    };
    if (face.blink) {
      pixel(4, 2, this.outline);
      pixel(4, 5, this.outline);
    }
    if (face.jaw === 'parted') {
      pixel(7, 3, 0x381c32);
      pixel(7, 4, 0xed7685);
    } else if (face.jaw !== 'closed') {
      const top = face.jaw === 'wide' ? 0 : 1;
      for (let x = 5; x <= 8; x++) {
        for (let y = top + 1; y < 7 - top; y++) pixel(x, y, y === 6 - top ? 0xe96980 : 0x381c32);
        pixel(x, top, this.base);
        pixel(x, 7 - top, this.base);
      }
      pixel(7, top + 1, 0xfff8db);
    }
    const tongue = face.pant ? 2 : face.flick;
    for (let i = 0; i < tongue; i++) pixel(8 + i, 4, 0xff526f);
    if (face.flick) {
      pixel(8 + tongue, 3, 0xff526f);
      pixel(8 + tongue, 5, 0xff526f);
    }
    if (face.pant) pixel(9, 5, 0xff526f);
    if (face.sweat < 1) {
      const y = Math.floor(face.sweat * 5) - 3;
      pixel(2, y, 0x9feaff, 1 - face.sweat);
      pixel(2, y + 1, 0x57bcec, 1 - face.sweat);
    }
    if (face.breath < 1) {
      const x = 8 + Math.floor(face.breath * 5);
      pixel(x, 3, 0xddfaff, 0.65 * (1 - face.breath));
      pixel(x + 1, 4, 0xddfaff, 0.5 * (1 - face.breath));
    }
    if (face.spray < 1) {
      for (const side of [-1, 1])
        for (const x of [-5, 1, 6])
          pixel(
            x,
            3.5 + side * (4 + face.spray * 5) + face.spray ** 2 * 2,
            0x89dbff,
            1 - face.spray,
          );
    }
  }
}
