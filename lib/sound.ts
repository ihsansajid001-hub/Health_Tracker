// Every sound is made in the browser with the Web Audio API, so there are no audio files to load.

export const SLEEP_SOUNDS = [
  { id: 'rain', name: 'Rain', icon: '🌧️' },
  { id: 'ocean', name: 'Ocean waves', icon: '🌊' },
  { id: 'wind', name: 'Wind', icon: '🍃' },
  { id: 'fan', name: 'Fan', icon: '🌀' },
  { id: 'white', name: 'White noise', icon: '⚪' },
  { id: 'pink', name: 'Pink noise', icon: '🌸' },
  { id: 'brown', name: 'Brown noise', icon: '🟤' },
] as const;

export type SleepSoundId = (typeof SLEEP_SOUNDS)[number]['id'];
export type NoiseColor = 'white' | 'pink' | 'brown';

/** Random noise between -1 and 1. White is a hiss, pink is softer and brown is a low rumble. */
export function makeNoise(color: NoiseColor, length: number, random: () => number = Math.random): Float32Array<ArrayBuffer> {
  const fade = Math.floor(length / 10);
  const raw = new Float32Array(length + fade);
  let b0 = 0, b1 = 0, b2 = 0, last = 0;
  for (let i = 0; i < raw.length; i++) {
    const white = random() * 2 - 1;
    if (color === 'white') {
      raw[i] = white;
    } else if (color === 'pink') {
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.963 * b1 + white * 0.2965164;
      b2 = 0.57 * b2 + white * 1.0526913;
      raw[i] = b0 + b1 + b2 + white * 0.1848;
    } else {
      last = (last + 0.02 * white) / 1.02;
      raw[i] = last;
    }
  }

  // Blend the extra tail into the start, so there is no click when the sound loops.
  const out = raw.slice(0, length);
  for (let i = 0; i < fade; i++) {
    const t = i / fade;
    out[i] = raw[i] * Math.sqrt(t) + raw[length + i] * Math.sqrt(1 - t);
  }

  let peak = 0;
  for (const v of out) peak = Math.max(peak, Math.abs(v));
  if (peak > 0) for (let i = 0; i < length; i++) out[i] /= peak;
  return out;
}

export interface PlayingSound {
  setVolume: (volume: number) => void;
  stop: () => void;
}

export function startSleepSound(ctx: AudioContext, id: SleepSoundId, volume: number): PlayingSound {
  const color: NoiseColor = id === 'white' || id === 'pink' || id === 'brown' ? id : id === 'fan' ? 'brown' : 'pink';
  const buffer = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate);
  buffer.copyToChannel(makeNoise(color, buffer.length), 0);

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const running: AudioScheduledSourceNode[] = [source];

  const shape = ctx.createGain(); // slow changes, such as waves coming in
  const output = ctx.createGain(); // the volume slider
  output.gain.value = 0;
  output.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.5);
  shape.connect(output).connect(ctx.destination);

  const filter = (type: BiquadFilterType, frequency: number) => {
    const node = ctx.createBiquadFilter();
    node.type = type;
    node.frequency.value = frequency;
    return node;
  };
  const sway = (target: AudioParam, seconds: number, depth: number) => {
    const wave = ctx.createOscillator();
    const amount = ctx.createGain();
    wave.frequency.value = 1 / seconds;
    amount.gain.value = depth;
    wave.connect(amount).connect(target);
    running.push(wave);
  };

  if (id === 'rain') {
    source.connect(filter('highpass', 900)).connect(shape);
  } else if (id === 'ocean') {
    source.connect(filter('lowpass', 700)).connect(shape);
    shape.gain.value = 0.55;
    sway(shape.gain, 9, 0.4);
  } else if (id === 'wind') {
    const band = filter('bandpass', 450);
    source.connect(band).connect(shape);
    sway(band.frequency, 11, 250);
    shape.gain.value = 0.8;
    sway(shape.gain, 7, 0.2);
  } else if (id === 'fan') {
    source.connect(filter('lowpass', 1200)).connect(shape);
  } else {
    source.connect(shape);
  }
  running.forEach(node => node.start());

  return {
    setVolume: v => output.gain.setTargetAtTime(v, ctx.currentTime, 0.05),
    stop: () => {
      output.gain.cancelScheduledValues(ctx.currentTime);
      output.gain.setTargetAtTime(0, ctx.currentTime, 0.1);
      running.forEach(node => node.stop(ctx.currentTime + 0.5));
    },
  };
}

let bellContext: AudioContext | null = null;

/** Browsers only allow sound after a click, so call this from the Start button. */
export function prepareChime() {
  if (typeof window === 'undefined' || !('AudioContext' in window)) return;
  bellContext ??= new AudioContext();
  if (bellContext.state === 'suspended') bellContext.resume().catch(() => {});
}

/** A soft bell, used by the rest timer and meditations. */
export function chime() {
  prepareChime();
  const ctx = bellContext;
  if (!ctx) return;
  for (const [frequency, volume] of [[528, 0.25], [1056, 0.08]]) {
    const tone = ctx.createOscillator();
    const gain = ctx.createGain();
    tone.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 2);
    tone.connect(gain).connect(ctx.destination);
    tone.start();
    tone.stop(ctx.currentTime + 2);
  }
}
