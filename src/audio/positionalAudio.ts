import type { Vector2Like } from '../core/math.js';

export interface PositionalEmitter {
  id: string;
  position: Vector2Like;
  range: number;
  volume: number;
  createSource(context: AudioContext, output: AudioNode): () => void;
}

export function getPositionalAudioMix(listener: Vector2Like, source: PositionalEmitter) {
  const dx = source.position.x - listener.x;
  const dy = source.position.y - listener.y;
  const falloff = source.range > 0 ? Math.max(0, 1 - Math.hypot(dx, dy) / source.range) : 0;
  return {
    gain: source.volume * falloff * falloff,
    pan: falloff > 0 ? Math.max(-1, Math.min(1, dx / (source.range / 2))) : 0,
  };
}

interface EmitterPlayback {
  gain: GainNode;
  pan: StereoPannerNode;
  stop(): void;
}

/** A scene supplies its current emitters and listener. Removing an ID releases its audio nodes. */
export class PositionalAudio {
  private readonly playing = new Map<string, EmitterPlayback>();

  constructor(
    private readonly context: AudioContext,
    private readonly destination: AudioNode,
  ) {}

  update(listener: Vector2Like | undefined, emitters: readonly PositionalEmitter[]): void {
    const audible = new Set<string>();
    if (listener && this.context.state === 'running') {
      for (const emitter of emitters) {
        const mix = getPositionalAudioMix(listener, emitter);
        if (mix.gain <= 0) continue;
        audible.add(emitter.id);
        let playback = this.playing.get(emitter.id);
        if (!playback) {
          const gain = this.context.createGain();
          const pan = this.context.createStereoPanner();
          gain.gain.value = 0;
          gain.connect(pan).connect(this.destination);
          const stop = emitter.createSource(this.context, gain);
          playback = {
            gain,
            pan,
            stop: () => {
              stop();
              gain.disconnect();
              pan.disconnect();
            },
          };
          this.playing.set(emitter.id, playback);
        }
        playback.gain.gain.setTargetAtTime(mix.gain, this.context.currentTime, 0.045);
        playback.pan.pan.setTargetAtTime(mix.pan, this.context.currentTime, 0.045);
      }
    }
    for (const [id, playback] of this.playing) {
      if (audible.has(id)) continue;
      playback.stop();
      this.playing.delete(id);
    }
  }

  destroy(): void {
    this.update(undefined, []);
  }
}
