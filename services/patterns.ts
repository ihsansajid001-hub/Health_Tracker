// Finds what tends to go together: "on days with X, your mood was higher".
// Pure functions only. It reports a link only when it is bigger than normal ups and downs,
// and it never says that one thing causes the other.

import { ACTIVITY_LABELS, type Activity } from '../lib/checkIn.ts';
import { addDays, type HealthLogs } from './healthSummary.ts';

export type Outcome = 'mood' | 'sleep';

/** Fewer days than this on either side is too little to compare. */
export const MIN_DAYS = 7;
/** How many times bigger than chance wobble a difference must be. Measured on random data: 1 in 100 gets past 3 after 20 days, 1 in 230 after 90. */
const CLEAR = 3;
/** Smallest difference worth showing: mood is out of 6, sleep quality out of 10. */
const SMALLEST: Record<Outcome, number> = { mood: 0.3, sleep: 0.5 };
/** Stops a few identical answers from looking perfectly certain. */
const LEAST_SPREAD = 0.5;

export interface Pattern {
  factor: string;
  label: string;
  with: { average: number; days: number };
  without: { average: number; days: number };
  difference: number;
}

export interface OutcomePatterns {
  days: number; // days with this outcome logged
  clear: Pattern[]; // biggest first
  unclear: string[]; // enough days, but no real difference
  waiting: { label: string; have: number }[]; // closest to ready first
}

export type Patterns = Record<Outcome, OutcomePatterns>;

/** Yes or no for each day it is known. Days that are missing are left out, never counted as "no". */
type Factor = { id: string; label: string; days: Map<string, boolean> };

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;
const variance = (values: number[]) => {
  const m = mean(values);
  return Math.max(values.reduce((a, b) => a + (b - m) ** 2, 0) / (values.length - 1), LEAST_SPREAD ** 2);
};

function factorsFor(outcome: Outcome, logs: HealthLogs): Factor[] {
  const activityDays = logs.activities.filter(d => d.activities.length > 0);
  const factors: Factor[] = Object.entries(ACTIVITY_LABELS).map(([id, label]) => ({
    id, label, days: new Map(activityDays.map(d => [d.date, d.activities.includes(id as Activity)])),
  }));

  // A day without a workout or journal entry only counts as "no" when the person checked in that day
  const checkedIn = [...logs.moods, ...activityDays].map(d => d.date);
  const didIt = (rows: { date: string }[]) => {
    const dates = new Set(rows.map(r => r.date));
    return new Map([...checkedIn, ...dates].map(date => [date, dates.has(date)]));
  };
  if (logs.workouts.length) factors.push({ id: 'workout', label: 'Worked out', days: didIt(logs.workouts) });
  if (logs.journals.length) factors.push({ id: 'journal', label: 'Wrote in your journal', days: didIt(logs.journals) });
  factors.push({ id: 'water', label: 'Reached your water goal', days: new Map(logs.hydration.map(h => [h.date, h.water_ml >= h.target_ml])) });
  if (outcome === 'mood') factors.push({ id: 'sleep7', label: 'Slept 7 hours or more', days: new Map(logs.sleep.map(s => [s.date, Number(s.hours) >= 7])) });
  return factors;
}

function patternsFor(outcome: Outcome, logs: HealthLogs): OutcomePatterns {
  // A night is saved on the morning it ends, so what you did on Monday meets the sleep saved on Tuesday
  const results = outcome === 'mood'
    ? logs.moods.map(m => ({ day: m.date, value: Number(m.mood_score) }))
    : logs.sleep.map(s => ({ day: addDays(s.date, -1), value: Number(s.quality) }));

  const found: OutcomePatterns = { days: results.length, clear: [], unclear: [], waiting: [] };
  for (const { id, label, days } of factorsFor(outcome, logs)) {
    const yes = results.filter(r => days.get(r.day) === true).map(r => r.value);
    const no = results.filter(r => days.get(r.day) === false).map(r => r.value);
    if (!yes.length) continue;
    const have = Math.min(yes.length, no.length);
    if (have < MIN_DAYS) { found.waiting.push({ label, have }); continue; }

    const difference = mean(yes) - mean(no);
    const wobble = Math.sqrt(variance(yes) / yes.length + variance(no) / no.length);
    if (Math.abs(difference) < SMALLEST[outcome] || Math.abs(difference) / wobble < CLEAR) { found.unclear.push(label); continue; }
    found.clear.push({
      factor: id, label, difference,
      with: { average: mean(yes), days: yes.length },
      without: { average: mean(no), days: no.length },
    });
  }
  found.clear.sort((a, b) => Math.abs(b.difference) - Math.abs(a.difference));
  found.waiting.sort((a, b) => b.have - a.have);
  return found;
}

export function findPatterns(logs: HealthLogs): Patterns {
  return { mood: patternsFor('mood', logs), sleep: patternsFor('sleep', logs) };
}
