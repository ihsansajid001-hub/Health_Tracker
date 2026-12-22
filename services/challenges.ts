// Challenges are finished by logging real days, so progress always comes from the logs.
import type { Goals, HealthLogs } from './healthSummary.ts';
import { addDays } from './healthSummary.ts';

export interface Challenge {
  id: string;
  title: string;
  description: string;
  target: number; // successful days needed
  days: number;   // days you have to do it
}

export interface ChallengeProgress {
  done: number;
  daysLeft: number;
  status: 'active' | 'complete' | 'ended';
}

export const CHALLENGES: Challenge[] = [
  { id: 'water-week', title: 'Hydration Hero', description: 'Reach your water goal on 7 days.', target: 7, days: 14 },
  { id: 'sleep-week', title: 'Sleep Better', description: 'Sleep 7 hours or more on 7 nights.', target: 7, days: 14 },
  { id: 'move-month', title: 'Keep Moving', description: 'Log a workout on 12 different days.', target: 12, days: 30 },
  { id: 'mood-check', title: 'Mindful Check-in', description: 'Log your mood on 10 days.', target: 10, days: 14 },
];

function successfulDays(id: string, logs: HealthLogs, goals: Goals): string[] {
  switch (id) {
    case 'water-week': return logs.hydration.filter(h => h.water_ml >= (h.target_ml || goals.water)).map(h => h.date);
    case 'sleep-week': return logs.sleep.filter(s => s.hours >= 7).map(s => s.date);
    case 'move-month': return logs.workouts.map(w => w.date);
    case 'mood-check': return logs.moods.map(m => m.date);
    default: return [];
  }
}

export function challengeProgress(challenge: Challenge, startedOn: string, logs: HealthLogs, goals: Goals, today: string): ChallengeProgress {
  const lastDay = addDays(startedOn, challenge.days - 1);
  const days = new Set(successfulDays(challenge.id, logs, goals).filter(d => d >= startedOn && d <= lastDay && d <= today));
  const done = Math.min(days.size, challenge.target);

  let daysLeft = 0;
  for (let day = today; day <= lastDay; day = addDays(day, 1)) daysLeft++;

  return { done, daysLeft, status: done >= challenge.target ? 'complete' : daysLeft > 0 ? 'active' : 'ended' };
}
