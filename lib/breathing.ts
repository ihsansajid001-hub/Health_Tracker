// Works from the time that passed, so the count stays right when the tab was in the background.

export interface Pattern { inhale: number; hold1: number; exhale: number; hold2: number }
export type Phase = keyof Pattern;

const ORDER: Phase[] = ['inhale', 'hold1', 'exhale', 'hold2'];

export const cycleSeconds = (p: Pattern) => ORDER.reduce((sum, phase) => sum + p[phase], 0);

/** Whole rounds only, so a session always ends after a breath out. */
export const roundsFor = (p: Pattern, minutes: number) => Math.max(1, Math.round((minutes * 60) / cycleSeconds(p)));

export interface Moment { phase: Phase; left: number; round: number; done: boolean }

export function breathAt(p: Pattern, rounds: number, elapsedMs: number): Moment {
  const cycle = cycleSeconds(p);
  const seconds = elapsedMs / 1000;
  if (seconds >= cycle * rounds) return { phase: 'exhale', left: 0, round: rounds, done: true };
  let into = seconds % cycle;
  for (const phase of ORDER) {
    if (into < p[phase]) return { phase, left: Math.ceil(p[phase] - into), round: Math.floor(seconds / cycle) + 1, done: false };
    into -= p[phase];
  }
  return { phase: 'exhale', left: 0, round: rounds, done: true };
}
