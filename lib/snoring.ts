// Finds loud, low-pitched sounds that could be snoring. This is a simple rule, not a medical test.

export interface SoundReading {
  low: number;  // 60-500 Hz, where most snoring is, from 0 to 100
  high: number; // 2000-6000 Hz, where hiss and rustling are, from 0 to 100
}

export interface SnoreEvent {
  start: number; // seconds since the start
  end: number;
  loudness: number; // how far above the quiet room it got
}

export interface SnoreState {
  background: number | null; // how loud the room normally is
  events: SnoreEvent[];
}

export const EMPTY_SNORE_STATE: SnoreState = { background: null, events: [] };

const LOUDER_THAN_ROOM = 15;
const SAME_SNORE_GAP = 1.5; // seconds
const MIN_LENGTH = 0.4; // shorter sounds are knocks or clicks

/** `spectrum` comes from AnalyserNode.getByteFrequencyData, so each value is 0 to 255. */
export function readSound(spectrum: Uint8Array, sampleRate: number): SoundReading {
  const hzPerBin = sampleRate / 2 / spectrum.length;
  const average = (from: number, to: number) => {
    const bins = spectrum.slice(Math.floor(from / hzPerBin), Math.ceil(to / hzPerBin));
    return bins.length ? (bins.reduce((sum, v) => sum + v, 0) / bins.length / 255) * 100 : 0;
  };
  return { low: average(60, 500), high: average(2000, 6000) };
}

export function addReading(state: SnoreState, reading: SoundReading, seconds: number): SnoreState {
  if (state.background === null) return { ...state, background: reading.low };

  const above = reading.low - state.background;
  if (above < LOUDER_THAN_ROOM || reading.low < reading.high * 1.3) {
    // Follow the room slowly, so a fan that is switched on becomes normal after a while.
    return { ...state, background: state.background + above * 0.05 };
  }

  const background = state.background + above * 0.002;
  const last = state.events[state.events.length - 1];
  if (last && seconds - last.end <= SAME_SNORE_GAP) {
    const longer = { ...last, end: seconds, loudness: Math.max(last.loudness, above) };
    return { background, events: [...state.events.slice(0, -1), longer] };
  }
  return { background, events: [...state.events, { start: seconds, end: seconds, loudness: above }] };
}

export function snoreSummary(events: SnoreEvent[]) {
  const kept = events.filter(e => e.end - e.start >= MIN_LENGTH);
  return { events: kept, count: kept.length, seconds: Math.round(kept.reduce((sum, e) => sum + e.end - e.start, 0)) };
}
