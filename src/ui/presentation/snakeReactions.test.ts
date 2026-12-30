import { describe, expect, it } from 'vitest';
import { SnakeReactions, stepsAhead } from './snakeReactions.js';

describe('local sprite reactions', () => {
  it('only anticipates meals within two tiles straight ahead', () => {
    const head = { x: 2, y: 3 };
    for (const dir of [
      { x: 1, y: 0 },
      { x: -1, y: 0 },
      { x: 0, y: -1 },
      { x: 0, y: 1 },
    ]) {
      for (const n of [-1, 0, 1, 2, 3]) {
        expect(stepsAhead(head, dir, { x: 2 + n * dir.x, y: 3 + n * dir.y })).toBe(
          n === 1 || n === 2 ? n : 0,
        );
      }
      expect(stepsAhead(head, dir, { x: 2 - dir.y, y: 3 + dir.x })).toBe(0);
    }
  });

  it('releases the jaw on a turn without swallowing', () => {
    const s = new SnakeReactions();
    s.approach(2, 'apple');
    expect(s.face.jaw).toBe('parted');
    s.approach(1, 'apple');
    expect(s.face.jaw).toBe('open');
    s.approach(1, 'enemy');
    expect(s.face.jaw).toBe('wide');
    s.approach(0, 'apple');
    s.advance(180);
    expect(s.face.jaw).toBe('closed');
    expect(s.segment(1).swell).toBe(0);
  });

  it('sends a larger gulp farther down the neck for enemies', () => {
    const apple = new SnakeReactions(),
      enemy = new SnakeReactions();
    apple.eat('apple');
    enemy.eat('enemy');
    expect(apple.face.blink).toBe(true);
    for (const s of [apple, enemy]) s.advance(185);
    expect(apple.segment(1).swell).toBeGreaterThan(0);
    expect(enemy.segment(1).swell).toBeGreaterThan(apple.segment(1).swell);
    expect(apple.segment(2).swell).toBe(0);
    for (const s of [apple, enemy]) s.advance(380);
    expect(apple.segment(5).swell).toBe(0);
    expect(enemy.segment(5).swell).toBeGreaterThan(0);
    enemy.advance(200);
    expect(enemy.segment(5).swell).toBe(0);
  });

  it('gives damage priority over panting and the jaw', () => {
    const s = new SnakeReactions();
    s.climate = 'hot';
    expect(s.face.pant).toBe(true);
    s.approach(1, 'enemy');
    s.hurt();
    s.advance(70);
    expect(s.face.pant).toBe(false);
    expect(s.face.jaw).toBe('closed');
    expect(s.face.recoil < 0).toBe(true);
    expect(s.segment(1).flash).toBe(true);
    s.advance(200);
    expect(s.face.jaw).toBe('wide');
    expect(s.segment(1).flash).toBe(false);
  });

  it('shakes once on shore and stops on re-entry', () => {
    const s = new SnakeReactions();
    s.water(false);
    expect(s.face.spray).toBe(1);
    s.water(true);
    s.water(false);
    s.advance(30);
    s.water(false);
    expect(s.face.spray).toBeGreaterThan(0);
    expect(Math.abs(s.segment(0).sway)).toBeGreaterThan(0.5);
    s.water(true);
    expect(s.segment(0).sway).toBe(0);
  });

  it('keeps chills intermittent and below half a sprite pixel', () => {
    const s = new SnakeReactions();
    s.climate = 'cold';
    expect(s.face.breath).toBe(0);
    s.advance(1825);
    expect(Math.abs(s.segment(0).sway)).toBeGreaterThan(0);
    expect(Math.abs(s.segment(0).sway) < 0.5).toBe(true);
    s.advance(400);
    expect(s.segment(0).sway).toBe(0);
  });

  it('blinks and flicks between actions', () => {
    const s = new SnakeReactions();
    s.advance(2450);
    expect(s.face.blink).toBe(true);
    s.advance(1565);
    expect(s.face.blink).toBe(false);
    expect(s.face.flick).toBe(4);
    s.approach(1, 'apple');
    expect(s.face.flick).toBe(0);
  });
});
