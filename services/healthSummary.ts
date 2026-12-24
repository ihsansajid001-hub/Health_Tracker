// Turns raw logs into every number the app shows.
// Pure functions only (no database, no clock), so they are easy to test.
// A score is null when nothing was logged: the app never guesses.

export interface HealthLogs {
  sleep: { date: string; hours: number; quality: number }[];
  workouts: { date: string; duration_minutes: number; calories_burned: number | null; workout_name: string | null }[];
  foods: { date: string; meal_type: string; calories: number; protein: number; carbs: number; fat: number }[];
  moods: { date: string; mood_score: number; energy_level: number | null; stress_level: number | null }[]; // mood 1-6, energy and stress 1-5
  hydration: { date: string; water_ml: number; target_ml: number }[];
  journals: { date: string }[];
  activities: { date: string; activities: string[] }[]; // from the daily check-in
}

export interface Goals {
  calories: number;
  protein: number;
  water: number;
}

export type Category = 'sleep' | 'fitness' | 'nutrition' | 'mind' | 'hydration';
export type CategoryScores = Record<Category, number | null>;

export interface DayScore extends CategoryScores {
  date: string;
  overall: number | null;
}

export interface Insight {
  title: string;
  message: string;
  priority: 'high' | 'medium' | 'positive' | 'low';
  category: string;
}

export interface HealthSummary {
  today: string;
  goals: Goals;
  scores: DayScore;
  previousOverall: number | null;
  streak: { current: number; longest: number };
  sleep: { avgHours: number | null; avgQuality: number | null; lastHours: number | null; nights: { date: string; hours: number | null }[] };
  fitness: { workouts: number; minutes: number; caloriesBurned: number | null };
  nutrition: { calories: number; protein: number; carbs: number; fat: number; mealsThisWeek: number };
  hydration: { todayMl: number; daysLogged: number; daysGoalMet: number };
  mind: { avgMood: number | null; avgStress: number | null; entries: number };
  insights: Insight[];
}

export const WEIGHTS: Record<Category, number> = {
  sleep: 0.25,
  fitness: 0.2,
  nutrition: 0.25,
  mind: 0.2,
  hydration: 0.1,
};

export const CATEGORY_LABELS: Record<Category, string> = {
  sleep: 'Sleep',
  fitness: 'Fitness',
  nutrition: 'Nutrition',
  mind: 'Mind',
  hydration: 'Hydration',
};

const CATEGORIES = Object.keys(WEIGHTS) as Category[];

// ── Helpers ────────────────────────────────────────────────────────────────

/** Moves a YYYY-MM-DD date by whole days, unaffected by time zones. */
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

const sum = (values: number[]) => values.reduce((total, v) => total + Number(v), 0);
const average = (values: number[]) => (values.length ? sum(values) / values.length : null);
const known = (values: (number | null)[]) => values.filter((v): v is number => v !== null);
const uniqueDates = (rows: { date: string }[]) => new Set(rows.map(r => r.date));
const between = <T extends { date: string }>(rows: T[], from: string, to: string) =>
  rows.filter(r => r.date >= from && r.date <= to);

/** 1 inside [low, high], falling steadily to 0 at `tolerance` outside it. */
function closeness(value: number, low: number, high: number, tolerance: number): number {
  const distance = value < low ? low - value : value > high ? value - high : 0;
  return Math.max(0, 1 - distance / tolerance);
}

/** Today is still in progress, so judge finished days when there are any. */
function finishedDays<T extends { date: string }>(rows: T[], today: string): T[] {
  const finished = rows.filter(r => r.date < today);
  return finished.length ? finished : rows;
}

// ── Scores (each covers the 7 days ending on `day`) ────────────────────────

export function scoreDay(logs: HealthLogs, goals: Goals, day: string): DayScore {
  const from = addDays(day, -6);
  const scores: CategoryScores = {
    sleep: scoreSleep(between(logs.sleep, from, day)),
    fitness: scoreFitness(between(logs.workouts, from, day)),
    nutrition: scoreNutrition(finishedDays(between(logs.foods, from, day), day), goals),
    mind: scoreMind(between(logs.moods, from, day), between(logs.journals, from, day)),
    hydration: scoreHydration(finishedDays(between(logs.hydration, from, day), day)),
  };
  return { date: day, ...scores, overall: overallScore(scores) };
}

/** Weighted average of the categories that have data. */
export function overallScore(scores: CategoryScores): number | null {
  const tracked = CATEGORIES.filter(c => scores[c] !== null);
  if (!tracked.length) return null;
  const weight = sum(tracked.map(c => WEIGHTS[c]));
  return Math.round(sum(tracked.map(c => scores[c]! * WEIGHTS[c])) / weight);
}

// 50 points for 7-9 hours, 50 for how well the person says they slept.
function scoreSleep(rows: HealthLogs['sleep']): number | null {
  if (!rows.length) return null;
  const hours = average(rows.map(r => closeness(Number(r.hours), 7, 9, 3)))!;
  const quality = average(rows.map(r => Number(r.quality) / 10))!;
  return Math.round(hours * 50 + quality * 50);
}

// 60 points for active days (full marks at 3), 40 for 150 minutes a week.
function scoreFitness(rows: HealthLogs['workouts']): number | null {
  if (!rows.length) return null;
  const days = Math.min(uniqueDates(rows).size / 3, 1);
  const minutes = Math.min(sum(rows.map(r => r.duration_minutes)) / 150, 1);
  return Math.round(days * 60 + minutes * 40);
}

// 45 points for calories, 30 for protein, 25 for logging three meals a day.
function scoreNutrition(rows: HealthLogs['foods'], goals: Goals): number | null {
  if (!rows.length) return null;
  const perDay = [...uniqueDates(rows)].map(date => {
    const foods = rows.filter(r => r.date === date);
    const calories = closeness(sum(foods.map(f => f.calories)) / goals.calories, 0.9, 1.1, 0.5);
    const protein = Math.min(sum(foods.map(f => f.protein)) / goals.protein, 1);
    const meals = Math.min(new Set(foods.map(f => f.meal_type)).size / 3, 1);
    return calories * 45 + protein * 30 + meals * 25;
  });
  return Math.round(average(perDay)!);
}

// 50 points for mood, 30 for low stress, 20 for journaling on 3 days.
// Without any stress answers, the other 70 points are stretched to 100.
function scoreMind(moods: HealthLogs['moods'], journals: HealthLogs['journals']): number | null {
  if (!moods.length) return null;
  const mood = average(moods.map(m => (m.mood_score - 1) / 5))!;
  const calm = average(known(moods.map(m => m.stress_level)).map(stress => (5 - stress) / 4));
  const journaling = Math.min(uniqueDates(journals).size / 3, 1);
  const points = mood * 50 + journaling * 20;
  return Math.round(calm === null ? points / 0.7 : points + calm * 30);
}

// How close each logged day came to that day's water goal.
function scoreHydration(rows: HealthLogs['hydration']): number | null {
  const valid = rows.filter(r => r.target_ml > 0);
  if (!valid.length) return null;
  return Math.round(average(valid.map(r => Math.min(r.water_ml / r.target_ml, 1)))! * 100);
}

/** One score per day for the last `days` days, oldest first. */
export function scoreTrend(logs: HealthLogs, goals: Goals, today: string, days: number): DayScore[] {
  return Array.from({ length: days }, (_, i) => scoreDay(logs, goals, addDays(today, i - days + 1)));
}

// ── Streaks ────────────────────────────────────────────────────────────────

/**
 * A streak survives until a full day is missed, so it still counts before today's first log.
 * With `restDays`, one missed day in any 7 is a rest day: it isn't counted, but it doesn't end the streak either.
 */
export function calculateStreak(dates: Iterable<string>, today: string, restDays = false): { current: number; longest: number } {
  const logged = new Set(dates);
  const runEndingOn = (date: string) => {
    let length = 0;
    let lastRest = -7;
    for (let back = 0; ; back++) {
      if (logged.has(addDays(date, -back))) { length++; continue; }
      const canRest = restDays && back - lastRest >= 7 && logged.has(addDays(date, -back - 1));
      if (!canRest) return length;
      lastRest = back;
    }
  };
  const runEnds = [...logged].filter(d => !logged.has(addDays(d, 1)));
  return {
    current: runEndingOn(logged.has(today) ? today : addDays(today, -1)),
    longest: Math.max(0, ...runEnds.map(runEndingOn)),
  };
}

// ── Summary ────────────────────────────────────────────────────────────────

export function buildSummary(logs: HealthLogs, goals: Goals, today: string): HealthSummary {
  const from = addDays(today, -6);
  const sleep = between(logs.sleep, from, today);
  const workouts = between(logs.workouts, from, today);
  const foods = between(logs.foods, from, today);
  const moods = between(logs.moods, from, today);
  const water = between(logs.hydration, from, today);
  const foodsToday = foods.filter(f => f.date === today);
  const burned = workouts.filter(w => w.calories_burned !== null);
  const lastNight = [...sleep].sort((a, b) => b.date.localeCompare(a.date))[0];

  const summary: Omit<HealthSummary, 'insights'> = {
    today,
    goals,
    scores: scoreDay(logs, goals, today),
    previousOverall: scoreDay(logs, goals, addDays(today, -7)).overall,
    streak: calculateStreak(Object.values(logs).flat().map(row => row.date), today, true),
    sleep: {
      avgHours: average(sleep.map(s => s.hours)),
      avgQuality: average(sleep.map(s => s.quality)),
      lastHours: lastNight ? Number(lastNight.hours) : null,
      nights: Array.from({ length: 7 }, (_, i) => {
        const date = addDays(from, i);
        const night = sleep.find(s => s.date === date);
        return { date, hours: night ? Number(night.hours) : null };
      }),
    },
    fitness: {
      workouts: workouts.length,
      minutes: sum(workouts.map(w => w.duration_minutes)),
      caloriesBurned: burned.length ? sum(burned.map(w => w.calories_burned!)) : null,
    },
    nutrition: {
      calories: Math.round(sum(foodsToday.map(f => f.calories))),
      protein: Math.round(sum(foodsToday.map(f => f.protein))),
      carbs: Math.round(sum(foodsToday.map(f => f.carbs))),
      fat: Math.round(sum(foodsToday.map(f => f.fat))),
      mealsThisWeek: new Set(foods.map(f => `${f.date} ${f.meal_type}`)).size,
    },
    hydration: {
      todayMl: sum(water.filter(w => w.date === today).map(w => w.water_ml)),
      daysLogged: water.length,
      daysGoalMet: water.filter(w => w.water_ml >= w.target_ml).length,
    },
    mind: {
      avgMood: average(moods.map(m => m.mood_score)),
      avgStress: average(known(moods.map(m => m.stress_level))),
      entries: moods.length,
    },
  };
  return { ...summary, insights: buildInsights(summary) };
}

/** Plain observations about the last 7 days. Every one is backed by logged data. */
export function buildInsights(s: Omit<HealthSummary, 'insights'>): Insight[] {
  const insights: Insight[] = [];
  const add = (priority: Insight['priority'], category: string, title: string, message: string) =>
    insights.push({ priority, category, title, message });

  if (s.mind.avgMood !== null && s.mind.avgMood < 3)
    add('high', 'mind', 'A rough week', 'Your mood has been low this week. Talking to someone you trust can help.');
  if (s.mind.avgStress !== null && s.mind.avgStress >= 4)
    add('high', 'mind', 'Stress is running high', `You rated stress ${s.mind.avgStress.toFixed(1)} out of 5 on average. Try a breathing exercise today.`);

  if (s.sleep.avgHours !== null) {
    const hours = s.sleep.avgHours.toFixed(1);
    if (s.sleep.avgHours < 7) add('high', 'sleep', 'Short on sleep', `You averaged ${hours} hours a night. Most adults need at least 7.`);
    else if (s.sleep.avgHours <= 9) add('positive', 'sleep', 'Sleeping well', `You averaged ${hours} hours a night this week.`);
  }

  if (s.fitness.workouts > 0) {
    const plural = s.fitness.workouts === 1 ? '' : 's';
    const enough = s.fitness.minutes >= 150;
    add(enough ? 'positive' : 'medium', 'fitness', enough ? 'Strong training week' : 'Keep moving',
      `${s.fitness.workouts} workout${plural}, ${s.fitness.minutes} minutes in total. The usual weekly target is 150.`);
  }

  if (s.hydration.daysLogged > 0)
    add(s.hydration.daysGoalMet / s.hydration.daysLogged >= 0.7 ? 'positive' : 'medium', 'hydration', 'Water goal',
      `You reached your goal on ${s.hydration.daysGoalMet} of ${s.hydration.daysLogged} logged days.`);

  const missing = CATEGORIES.filter(c => s.scores[c] === null).map(c => CATEGORY_LABELS[c].toLowerCase());
  if (missing.length)
    add('low', 'tracking', 'Not tracked this week', `Nothing logged for ${missing.join(', ')}. Your score only uses what you log.`);

  return insights;
}

// ── Goal history (sleep and hydration pages) ───────────────────────────────

export interface GoalDay { date: string; value: number; goal: number }

export function goalStats(rows: GoalDay[], today: string, days: number) {
  const bars = Array.from({ length: days }, (_, i) => {
    const date = addDays(today, i - days + 1);
    const row = rows.find(r => r.date === date);
    return { date, value: row ? Number(row.value) : null, met: !!row && row.value >= row.goal };
  });
  const values = bars.flatMap(b => (b.value === null ? [] : [b.value]));
  return {
    bars,
    average: average(values),
    best: values.length ? Math.max(...values) : null,
    logged: values.length,
    met: bars.filter(b => b.met).length,
    longestRun: calculateStreak(rows.filter(r => r.value >= r.goal).map(r => r.date), today).longest,
  };
}
