// Sets, reps and weights. Pure functions, so they are easy to test.

import { addDays } from '../services/healthSummary.ts';

export interface LiftSet { kg: number; reps: number } // 0 kg means body weight
export interface Lift { name: string; sets: LiftSet[] }
export interface Workout {
  id: string;
  date: string;
  workout_name: string | null;
  workout_type: string;
  duration_minutes: number;
  lifts: Lift[];
}

export const LIFTS: { group: string; names: string[] }[] = [
  { group: 'Chest', names: ['Bench press', 'Incline dumbbell press', 'Dumbbell press', 'Chest fly', 'Push-ups', 'Dips'] },
  { group: 'Back', names: ['Deadlift', 'Barbell row', 'Dumbbell row', 'Lat pulldown', 'Seated cable row', 'Pull-ups', 'Chin-ups'] },
  { group: 'Legs', names: ['Squat', 'Front squat', 'Leg press', 'Lunges', 'Romanian deadlift', 'Leg curl', 'Leg extension', 'Hip thrust', 'Calf raise'] },
  { group: 'Shoulders', names: ['Overhead press', 'Dumbbell shoulder press', 'Lateral raise', 'Face pull', 'Shrugs'] },
  { group: 'Arms', names: ['Biceps curl', 'Hammer curl', 'Triceps pushdown', 'Skull crusher'] },
  { group: 'Core', names: ['Crunches', 'Hanging leg raise', 'Cable crunch', 'Back extension'] },
];

export const QUICK_TYPES = ['Walking', 'Running', 'Cycling', 'Swimming', 'Strength', 'Yoga', 'Football', 'Tennis', 'Dance', 'Hiking'];

const same = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();

/** The most you could probably lift once (Epley formula). Above 12 reps the formula is only a wild guess, so it stops there. */
export function oneRepMax({ kg, reps }: LiftSet): number {
  if (reps <= 0) return 0;
  return reps === 1 ? kg : kg * (1 + Math.min(reps, 12) / 30);
}

/** Total weight moved in kg. Body weight sets add nothing, because the app doesn't guess. */
export const volume = (lifts: Lift[]) => lifts.reduce((sum, l) => sum + l.sets.reduce((s, x) => s + x.kg * x.reps, 0), 0);
export const countSets = (lifts: Lift[]) => lifts.reduce((n, l) => n + l.sets.length, 0);

/** Newest first. */
const withLift = (workouts: Workout[], name: string) =>
  workouts.filter(w => w.lifts.some(l => same(l.name, name))).sort((a, b) => b.date.localeCompare(a.date));
const setsOf = (workout: Workout, name: string) => workout.lifts.filter(l => same(l.name, name)).flatMap(l => l.sets);

export function lastTime(workouts: Workout[], name: string): LiftSet[] {
  const [latest] = withLift(workouts, name);
  return latest ? setsOf(latest, name) : [];
}

/** Is this set better than every earlier one? The first time you do something is never a record. */
export function isBest(set: LiftSet, earlier: LiftSet[]): boolean {
  if (set.reps <= 0) return false;
  const rivals = earlier.filter(s => (s.kg > 0) === (set.kg > 0));
  if (!rivals.length) return false;
  const value = set.kg > 0 ? oneRepMax : (s: LiftSet) => s.reps;
  return value(set) > Math.max(...rivals.map(value)) + 0.01;
}

export interface LiftProgress { name: string; bodyWeight: boolean; best: LiftSet; days: { date: string; value: number }[] }

/** Every exercise with its best set and one value per day: estimated one-rep max, or reps when it uses only body weight. */
export function progress(workouts: Workout[]): LiftProgress[] {
  const names = new Map<string, string>();
  for (const w of workouts) for (const l of w.lifts) if (l.sets.length && !names.has(l.name.toLowerCase())) names.set(l.name.toLowerCase(), l.name);

  return [...names.values()].map(name => {
    const all = withLift(workouts, name);
    const bodyWeight = all.every(w => setsOf(w, name).every(s => s.kg === 0));
    const value = (s: LiftSet) => (bodyWeight ? s.reps : oneRepMax(s));
    const top = (sets: LiftSet[]) => sets.reduce((a, b) => (value(b) > value(a) ? b : a));
    const byDay = new Map<string, LiftSet[]>();
    for (const w of all) byDay.set(w.date, [...(byDay.get(w.date) ?? []), ...setsOf(w, name)]);
    return {
      name, bodyWeight,
      best: top(all.flatMap(w => setsOf(w, name))),
      days: [...byDay].map(([date, sets]) => ({ date, value: Math.round(value(top(sets)) * 10) / 10 })).sort((a, b) => a.date.localeCompare(b.date)),
    };
  }).sort((a, b) => b.days.length - a.days.length || a.name.localeCompare(b.name));
}

export const showSet = (s: LiftSet) => (s.kg > 0 ? `${s.kg} kg × ${s.reps}` : `${s.reps} reps`);

/** Body weight jumps up and down with water and food. The average of the last 7 days shows where it is really going. */
export function weightTrend(entries: { date: string; kg: number }[]): { date: string; kg: number; trend: number }[] {
  const sorted = [...entries].sort((a, b) => a.date.localeCompare(b.date));
  return sorted.map(e => {
    const from = addDays(e.date, -6);
    const near = sorted.filter(x => x.date >= from && x.date <= e.date);
    return { ...e, trend: Math.round((near.reduce((s, x) => s + x.kg, 0) / near.length) * 10) / 10 };
  });
}
