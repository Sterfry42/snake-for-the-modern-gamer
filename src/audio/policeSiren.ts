/** A continuous wail with a slow pitch sweep. Emergency-light state owns its lifetime. */
export function createPoliceSiren(context: AudioContext, output: AudioNode): () => void {
  const voice = context.createOscillator();
  voice.type = 'triangle';
  voice.frequency.value = 720;
  const sweep = context.createOscillator();
  sweep.frequency.value = 0.87;
  const depth = context.createGain();
  depth.gain.value = 225;
  sweep.connect(depth).connect(voice.frequency);
  voice.connect(output);
  voice.start();
  sweep.start();
  return () => {
    voice.stop();
    sweep.stop();
    voice.disconnect();
    sweep.disconnect();
    depth.disconnect();
  };
}
