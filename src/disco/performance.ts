import type { Vector2Like } from '../core/math.js';
import type { Step } from './songs.js';

export interface Move {
  lane: number;
  start: number;
  end: number;
  twirl: boolean;
  stumble: boolean;
}
export interface DanceFrame {
  beat: number;
  now: number;
  attention: boolean;
  move?: Move;
  energy: number;
}
export const floorRadius = { x: 5, y: 3 };
export function onFloor(head: Vector2Like | null, grid: { cols: number; rows: number }) {
  return (
    !!head &&
    Math.abs(head.x - Math.floor(grid.cols / 2)) <= floorRadius.x &&
    Math.abs(head.y - Math.floor(grid.rows / 2)) <= floorRadius.y
  );
}
// Pose offsets in tile units. Movement and collision always use the original body.
export function danceOffset(frame: DanceFrame, index: number) {
  const { move, beat, now } = frame;
  const idle = -0.065 * Math.sin(beat * Math.PI * 2 - index * 0.34);
  const t = move ? now - move.start - Math.min(0.28, index * 0.024) : -1;
  if (!move || t < 0) return { x: 0, y: idle };
  const duration = move.end - move.start;
  const envelope = Math.sin(
    (Math.PI / 2) * Math.max(0, Math.min(1, t / 0.095, (duration + 0.26 - t) / 0.23)),
  );
  const phase = t * 15 - index * 0.36;
  const dir = move.lane;
  const sweep = move.stumble ? 0.19 * Math.sin(phase * 2) : dir === 0 ? -0.4 : dir === 3 ? 0.4 : 0;
  const wave = duration > 0.2 ? 0.19 * Math.sin(phase) : 0;
  return {
    x: envelope * (sweep + wave + (move.twirl ? 0.36 * Math.cos(phase) : 0)),
    y:
      idle +
      envelope *
        ((move.stumble ? 0.28 : dir === 2 ? -0.42 : dir === 1 ? 0.32 : -0.13) +
          (move.twirl ? 0.36 * Math.sin(phase) : 0)),
  };
}
export class PerformanceRun {
  cursor = 0;
  score = 0;
  combo = 0;
  bestCombo = 0;
  style = 0;
  earned = 0;
  misses = 0;
  feedback = '';
  feedbackAt = -10;
  move?: Move;
  private fatigue = 0;
  private flourishAt = -10;
  private pending?: { note: Step; time: number; released: boolean };
  private held?: { note: Step; quality: number; twirl: boolean };
  constructor(readonly notes: Step[]) {}
  get accuracy() {
    return this.earned / Math.max(1, this.notes.length);
  }
  get grade() {
    const a = this.accuracy;
    return a >= 0.97 ? 'S' : a >= 0.9 ? 'A' : a >= 0.8 ? 'B' : a >= 0.65 ? 'C' : 'D';
  }
  get holding() {
    return this.held?.note;
  }
  get waiting() {
    return this.pending?.note;
  }
  private miss(note: Step, now: number) {
    this.misses++;
    this.combo = 0;
    this.feedback = 'Miss';
    this.feedbackAt = now;
    this.move = { lane: note.lane, start: now, end: now + 0.09, stumble: true, twirl: false };
  }
  private award(note: Step, q: number, twirl: boolean, now: number) {
    this.earned += q;
    this.combo++;
    this.bestCombo = Math.max(this.bestCombo, this.combo);
    const base = Math.round(100 * q * (1 + Math.min(50, this.combo - 1) * 0.01));
    const bonus = twirl
      ? Math.round(base * (note.star ? 0.5 : [0.5, 0.25, 0.1, 0][this.fatigue]))
      : 0;
    if (!note.star) this.fatigue = Math.max(0, Math.min(3, this.fatigue + (twirl ? 1 : -1)));
    this.style += bonus;
    this.score += base + bonus;
    this.feedback =
      (q === 1 ? 'Perfect' : q === 0.75 ? 'Great' : 'Good') + (bonus ? ' ★ +' + bonus : '');
    this.feedbackAt = now;
  }
  private resolve(now: number, twirl: boolean) {
    const p = this.pending;
    if (!p) return;
    this.pending = undefined;
    const { note, time, released } = p;
    const error = Math.abs(time - note.at);
    const quality = error <= 0.045 ? 1 : error <= 0.09 ? 0.75 : 0.4;
    if ((note.star && !twirl) || (note.hold && released)) {
      this.miss(note, now);
      return;
    }
    if (this.move) this.move.twirl = twirl;
    if (note.hold) this.held = { note, quality, twirl };
    else this.award(note, quality, twirl, now);
  }
  advance(now: number) {
    if (this.pending && now - this.pending.time >= 0.085) this.resolve(now, false);
    if (this.held && now >= this.held.note.at + this.held.note.hold - 0.055) {
      const { note, quality, twirl } = this.held;
      this.held = undefined;
      this.award(note, quality, twirl, now);
    }
    while (this.cursor < this.notes.length && now > this.notes[this.cursor].at + 0.14)
      this.miss(this.notes[this.cursor++], now);
  }
  press(lane: number, now: number) {
    this.advance(now);
    if (lane === 4) {
      if (this.pending) this.resolve(now, true);
      else this.flourishAt = now;
      return;
    }
    const n = this.notes[this.cursor];
    if (!n || Math.abs(n.at - now) > 0.14 || this.held || this.pending) return;
    this.cursor++;
    if (n.lane !== lane) {
      this.miss(n, now);
      return;
    }
    this.pending = { note: n, time: now, released: false };
    this.move = {
      lane,
      start: now,
      end: Math.max(now + 0.08, n.at + n.hold),
      twirl: false,
      stumble: false,
    };
    if (now - this.flourishAt <= 0.085) {
      this.flourishAt = -10;
      this.resolve(now, true);
    }
  }
  release(lane: number, now: number) {
    this.advance(now);
    if (this.pending?.note.lane === lane) this.pending.released = true;
    if (this.held?.note.lane === lane) {
      this.miss(this.held.note, now);
      this.held = undefined;
    }
  }
}
