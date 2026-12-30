type Point = { x: number; y: number };
type Meal = 'apple' | 'enemy';
type Climate = 'hot' | 'cold' | null;

export function stepsAhead(head: Point, facing: Point, target: Point): 0 | 1 | 2 {
  if (!facing.x && !facing.y) return 0;
  const x = target.x - head.x;
  const y = target.y - head.y;
  if (x === facing.x && y === facing.y) return 1;
  return x === 2 * facing.x && y === 2 * facing.y ? 2 : 0;
}

// Only a confirmed meal starts a swallow. Looking away simply releases the jaw.
export class SnakeReactions {
  private time = 0;
  private bite = -Infinity;
  private hit = -Infinity;
  private shake = -Infinity;
  private wet = false;
  private big = false;
  private blinkAt = 2400;
  private flickAt = 3900;
  climate: Climate = null;
  jaw: 'closed' | 'parted' | 'open' | 'wide' = 'closed';

  approach(steps: number, meal: Meal): void {
    this.jaw =
      steps === 1 ? (meal === 'enemy' ? 'wide' : 'open') : steps === 2 ? 'parted' : 'closed';
  }

  water(wet: boolean): void {
    if (this.wet && !wet) this.shake = this.time;
    if (wet) this.shake = -Infinity;
    this.wet = wet;
  }

  eat(meal: Meal): void {
    this.bite = this.time;
    this.big = meal === 'enemy';
    this.jaw = 'closed';
  }

  hurt(): void {
    this.hit = this.time;
  }

  advance(delta: number): void {
    this.time += delta;
    if (this.time > this.blinkAt + 105) this.blinkAt = this.time + 2700 + (this.time % 1709);
    if (this.time > this.flickAt + 230) this.flickAt = this.time + 4600 + (this.time % 2309);
  }

  get face() {
    const hit = this.time - this.hit;
    const bite = this.time - this.bite;
    const shake = this.time - this.shake;
    const flinch = hit < 210;
    const chewing = bite < 120;
    const shaking = shake < 440 && !flinch;
    const jaw = flinch || chewing ? 'closed' : this.jaw;
    const idle = !flinch && !chewing && !shaking && jaw === 'closed';
    const hot = idle && this.climate === 'hot';
    const pant = hot && this.time % 940 < 520;
    const breath = idle && this.climate === 'cold' ? (this.time % 3600) / 460 : 1;
    const flick =
      idle && !hot && this.time >= this.flickAt
        ? Math.round(4 * Math.sin((Math.PI * (this.time - this.flickAt)) / 230))
        : 0;
    return {
      jaw: pant ? 'parted' : jaw,
      blink: flinch || chewing || (idle && this.time >= this.blinkAt),
      recoil: flinch ? -1.45 * Math.sin((Math.PI * hit) / 210) : chewing ? 0.45 : 0,
      pant,
      flick,
      breath,
      sweat: hot ? (this.time % 2300) / 650 : 1,
      spray: shaking ? shake / 440 : 1,
    };
  }

  // Keep normal frames bounded to the neck. A shake crosses even a long snake in under a second.
  get shakingBody(): boolean {
    return this.time - this.shake < 880;
  }

  segment(index: number, count = 16) {
    const hit = this.time - this.hit - index * 38;
    const gulp = this.time - this.bite - index * 95;
    const shake = this.time - this.shake - index * Math.min(27, 440 / count);
    const chill = (this.time % 4200) - 1800 - index * 34;
    const flash = index < 4 && hit >= 0 && hit < 90;
    const swell =
      index > 0 && index <= (this.big ? 5 : 3) && gulp >= 0 && gulp < 180
        ? (this.big ? 0.48 : 0.26) * Math.sin((Math.PI * gulp) / 180)
        : 0;
    let sway = 0;
    if (this.time - this.hit >= 210) {
      if (shake >= 0 && shake < 440) sway = 1.15 * Math.sin(shake / 21) * (1 - shake / 440);
      else if (this.climate === 'cold' && index < 4 && chill >= 0 && chill < 260)
        sway = 0.32 * Math.sin(chill / 16);
    }
    return { flash, swell, sway };
  }
}
