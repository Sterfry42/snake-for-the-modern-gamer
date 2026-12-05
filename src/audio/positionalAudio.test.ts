import { describe, expect, it } from 'vitest';
import { getPositionalAudioMix, type PositionalEmitter } from './positionalAudio.js';

describe('positional sound', () => {
  it('attenuates quadratically, pans toward its source and falls silent beyond range', () => {
    const source: PositionalEmitter = {
      id: 'siren',
      position: { x: 0, y: 0 },
      range: 10,
      volume: 0.4,
      createSource: () => () => {},
    };
    expect(getPositionalAudioMix({ x: 0, y: 0 }, source)).toEqual({ gain: 0.4, pan: 0 });
    expect(getPositionalAudioMix({ x: 5, y: 0 }, source)).toEqual({ gain: 0.1, pan: -1 });
    expect(getPositionalAudioMix({ x: -5, y: 0 }, source)).toEqual({ gain: 0.1, pan: 1 });
    expect(getPositionalAudioMix({ x: 0, y: 11 }, source)).toEqual({ gain: 0, pan: 0 });
  });
});
