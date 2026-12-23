import type { Vector2Like } from '../core/math.js';
const interval = 125;
export class ManualHold {
  private key?: string;
  private next = 0;
  private direction = { x: 0, y: 0 };
  press(key: string, direction: Vector2Like, now: number) {
    this.key = key;
    this.direction = direction;
    this.next = now + 250;
  }
  release(key?: string) {
    if (key === undefined || key === this.key) this.key = undefined;
  }
  poll(now: number) {
    if (!this.key || now < this.next) return;
    // Keep the cadence across late frames, but never accumulate catch-up steps.
    this.next += interval * (1 + Math.floor((now - this.next) / interval));
    return this.direction;
  }
}
// Allow quick individual turns, never an unbounded repeat queue.
export class StepBudget {
  private credit = 3;
  private last = 0;
  take(now: number) {
    this.credit = Math.min(3, this.credit + Math.max(0, now - this.last) / interval);
    this.last = now;
    if (this.credit < 1) return false;
    this.credit--;
    return true;
  }
}
