// Gentle safety notes. The limits are explained in PLAN.md. They inform, and never stop anyone from logging.

import { addDays } from '../../services/healthSummary.ts';
import type { WaterDay } from '../water.ts';

export interface Note { level: 'info' | 'stop'; title: string; text: string }

const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));

/** Water: a stop at 5 litres, a slow-down above 1 litre in an hour, a heads-up at 4 litres. `now` is null for past days. */
export function waterNote(day: Pick<WaterDay, 'water_ml' | 'drinks'>, now: string | null): Note | null {
  if (now === null) return null;
  if (day.water_ml >= 5000) return {
    level: 'stop', title: 'Please stop drinking for now',
    text: 'You logged 5 litres or more today. That much can be dangerous. Get medical help if you feel sick, confused or have a bad headache.',
  };
  const lastHour = day.drinks
    .filter(d => { const ago = minutes(now) - minutes(d.time); return ago >= 0 && ago < 60; })
    .reduce((sum, d) => sum + d.amount, 0);
  if (lastHour > 1000) return {
    level: 'stop', title: 'Slow down a little',
    text: 'You logged more than 1 litre in the last hour. Your body needs time to use it, so take a break before the next one.',
  };
  if (day.water_ml >= 4000) return {
    level: 'info', title: 'That is plenty for today',
    text: 'You are above 4 litres. Most people don’t need more, unless a doctor told you so.',
  };
  return null;
}

/** Exercise: a reminder to rest after 6 active days in a row. */
export function restNote(workoutDates: string[], today: string): Note | null {
  const active = new Set(workoutDates);
  let day = active.has(today) ? today : addDays(today, -1);
  let run = 0;
  while (active.has(day)) { run++; day = addDays(day, -1); }
  if (run < 6) return null;
  return {
    level: 'info', title: `${run} active days in a row`,
    text: 'Rest is when your body gets stronger. Take a day off, or keep it to a slow walk. Your streak is safe.',
  };
}

/** Food: only when at least 3 finished days with 3 meals each stay far below what a body needs. */
export function eatingNote(foods: { date: string; meal_type: string; calories: number }[], gender: string | null, today: string): Note | null {
  const from = addDays(today, -7);
  const days = new Map<string, { meals: Set<string>; calories: number }>();
  for (const f of foods) {
    if (f.date < from || f.date >= today) continue;
    const day = days.get(f.date) ?? { meals: new Set<string>(), calories: 0 };
    day.meals.add(f.meal_type);
    day.calories += Number(f.calories);
    days.set(f.date, day);
  }
  const full = [...days.values()].filter(d => d.meals.size >= 3);
  const average = full.reduce((sum, d) => sum + d.calories, 0) / full.length;
  if (full.length < 3 || average >= (gender === 'male' ? 1500 : 1200)) return null;
  return {
    level: 'info', title: 'Your body may need more food',
    text: 'You logged very little on several days. If that is right, please eat a bit more. If food feels hard right now, you are not alone, and talking to someone helps.',
  };
}
