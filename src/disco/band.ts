import { section, type Song } from './songs.js';

// All times are on the scene's Web Audio clock. The scheduler only queues the
// next fraction of a bar so leaving the room cuts off every instrument together.
export class Band {
  private bus: GainNode;
  private delay: DelayNode;
  private compressor: DynamicsCompressorNode;
  private noise: AudioBuffer;
  private next = 0;
  private start: number;
  constructor(
    private ctx: AudioContext,
    target: AudioNode,
    private song: Song,
  ) {
    this.start = ctx.currentTime + 0.18;
    this.bus = ctx.createGain();
    this.bus.gain.value = 0.72;
    const compressor = (this.compressor = ctx.createDynamicsCompressor());
    compressor.threshold.value = -14;
    compressor.ratio.value = 5;
    this.bus.connect(compressor).connect(target);
    this.delay = ctx.createDelay();
    this.delay.delayTime.value = 45 / song.bpm;
    const send = ctx.createGain();
    send.gain.value = 0.17;
    this.delay.connect(send).connect(this.bus);
    this.noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.26), ctx.sampleRate);
    const data = this.noise.getChannelData(0);
    let seed = 921;
    for (let i = 0; i < data.length; i++) {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      data[i] = seed / 2147483648 - 1;
    }
    this.tick();
  }
  get now() {
    // Account for output buffering, especially with Bluetooth headphones.
    const audible = this.ctx.getOutputTimestamp?.().contextTime;
    return (audible && audible > 0 ? audible : this.ctx.currentTime) - this.start;
  }
  stop() {
    this.bus.disconnect();
    this.delay.disconnect();
    this.compressor.disconnect();
  }
  tick() {
    const step = 30 / this.song.bpm;
    while (
      this.next < this.song.form.length * 32 &&
      this.next * step < this.ctx.currentTime - this.start + 0.5
    ) {
      const time = this.start + this.next * step;
      if (time >= this.ctx.currentTime - 0.015) this.play(this.next, time, step);
      this.next++;
    }
  }
  private sound(
    t: number,
    length: number,
    level: number,
    type: OscillatorType | 'noise',
    pitch: number,
    cutoff: number,
    pan = 0,
    slide = 0,
    echo = false,
    attack = 0.006,
  ) {
    const c = this.ctx;
    const filter = c.createBiquadFilter();
    filter.type = type === 'noise' ? 'highpass' : 'lowpass';
    filter.frequency.setValueAtTime(cutoff, t);
    if (type !== 'noise')
      filter.frequency.exponentialRampToValueAtTime(Math.max(160, cutoff * 0.42), t + length);
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.linearRampToValueAtTime(level, t + attack);
    gain.gain.exponentialRampToValueAtTime(level * 0.57, t + length * 0.66);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + length);
    const stereo = c.createStereoPanner();
    stereo.pan.value = pan;
    filter.connect(gain).connect(stereo).connect(this.bus);
    if (echo) stereo.connect(this.delay);
    if (type === 'noise') {
      const source = c.createBufferSource();
      source.buffer = this.noise;
      source.connect(filter);
      source.start(t);
      source.stop(t + length);
    } else {
      const osc = c.createOscillator();
      osc.type = type;
      osc.frequency.setValueAtTime(pitch, t);
      if (slide)
        osc.frequency.exponentialRampToValueAtTime(slide, t + Math.min(length * 0.65, 0.09));
      osc.connect(filter);
      osc.start(t);
      osc.stop(t + length);
    }
  }
  private play(i: number, t: number, d: number) {
    const s = this.song,
      bar = Math.floor(i / 8),
      k = i % 8,
      sectionIndex = Math.floor(bar / 4),
      part = s.form[sectionIndex];
    const energy = section(s, bar),
      march = s.id === 'anthem',
      rock = s.id === 'score',
      funk = s.id === 'dennis',
      pop = s.id === 'mamba';
    const ending = bar === s.form.length * 4 - 1;
    const root = ending
      ? s.chords[0][0]
      : s.chords[part === 'C' ? 2 : part === 'B' ? 1 : 0][bar % 4];
    const hz = (n: number) => 440 * 2 ** ((root + n - 69) / 12);
    const fill = bar % 4 === 3 && k >= 6;
    const kick =
      k === 0 ||
      (!ending &&
        (rock ? k === 3 || k === 4 : funk ? k === 3 || k === 6 : march ? k === 4 : k % 2 === 0));
    if (kick) this.sound(t, 0.2, 0.38, 'sine', 158, 1700, 0, 47);
    if (ending && k > 0) return;
    if (k === 2 || k === 6 || fill) {
      this.sound(t, 0.14, 0.115, 'noise', 0, 1250, 0.13);
      this.sound(t, 0.11, 0.116, 'triangle', 215, 1500, 0, 152);
      if (fill || march) this.sound(t + d / 2, 0.09, 0.073, 'noise', 0, 1150, -0.16);
    }
    if (!march && (energy || k % 2 === 1)) {
      this.sound(t, k % 2 ? 0.095 : 0.038, k % 2 ? 0.065 : 0.032, 'noise', 0, 6100, -0.4);
      if (funk && energy >= 2 && k % 2) this.sound(t + d / 2, 0.036, 0.043, 'noise', 0, 6700, 0.44);
    }
    const bass = s.bass[k];
    if (bass !== '.') {
      const f = hz(parseInt(bass, 16) - 12);
      this.sound(t, d * (march ? 3 : funk ? 0.72 : 1.16), 0.23, 'triangle', f, 810);
      this.sound(t, d * 0.74, 0.072, 'sawtooth', f * 2, funk ? 1400 : 590);
    }
    const minor =
      (!march && [40, 42, 45, 47, 50].includes(root) && !pop) ||
      (pop && [47, 52, 54].includes(root));
    const chord = rock ? [0, 7, 12] : [0, minor ? 3 : 4, 7];
    if (k === 0 || (!march && (rock ? k === 3 || k === 6 : funk ? k === 5 : k === 3 || k === 7))) {
      for (const [j, n] of chord.entries()) {
        const f = hz(n + 12);
        this.sound(
          t + d * j * 0.014,
          d * (ending ? 6 : march ? 3.2 : rock ? 1.55 : 0.62),
          rock ? 0.061 : 0.046,
          rock || march ? 'sawtooth' : 'triangle',
          f,
          rock ? 2400 : 1800,
          (j - 1) * 0.42,
        );
        if (rock) this.sound(t + 0.014, d * 1.5, 0.035, 'square', f * 1.006, 1300, 0.35);
        if (energy >= 2 && !funk && k === 0)
          this.sound(t, 6 * d, 0.021, 'sawtooth', f * 2.003, 1500, 0.58, 0, false, 0.14);
      }
    }
    const motif = s.hooks[part === 'C' ? 2 : part === 'B' || bar % 4 === 3 ? 1 : 0];
    const note = motif[k];
    if (ending || (note !== '.' && (part !== 'I' || bar % 2 === 1 || march))) {
      const pitch = hz((ending ? 0 : parseInt(note, 16)) + 12);
      const len = d * (ending ? 6 : march ? 1.94 : motif[k + 1] === '.' ? 1.54 : 0.83);
      this.sound(
        t,
        len,
        0.092,
        pop ? 'triangle' : funk ? 'square' : 'sawtooth',
        rock ? pitch * 0.91 : pitch,
        march ? 1350 : funk ? 1700 : 3100,
        -0.18,
        rock ? pitch : 0,
        !march,
        march ? 0.034 : 0.009,
      );
      this.sound(t + 0.009, len, 0.043, 'sine', pitch * (pop ? 2 : 1.005), 3900, 0.28);
    }
  }
}
