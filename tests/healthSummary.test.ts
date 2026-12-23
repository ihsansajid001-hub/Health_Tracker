import test from 'node:test';
import assert from 'node:assert/strict';
import { addDays, buildSummary, calculateStreak, overallScore, scoreDay, scoreTrend } from '../services/healthSummary.ts';
import type { HealthLogs } from '../services/healthSummary.ts';

const TODAY = '2026-03-10';
const goals = { calories: 2000, protein: 100, water: 2000 };
const logs = (over: Partial<HealthLogs> = {}): HealthLogs => ({
  sleep: [], workouts: [], foods: [], moods: [], hydration: [], journals: [], activities: [], ...over,
});
const meal = (date: string, meal_type: string, calories: number, protein: number) =>
  ({ date, meal_type, calories, protein, carbs: 0, fat: 0 });

test('a new user gets no scores instead of invented ones', () => {
  const s = buildSummary(logs(), goals, TODAY);
  assert.deepEqual(s.scores, { date: TODAY, sleep: null, fitness: null, nutrition: null, mind: null, hydration: null, overall: null });
  assert.equal(s.sleep.avgHours, null);
  assert.equal(s.mind.avgMood, null);
  assert.equal(s.fitness.caloriesBurned, null);
  assert.deepEqual(s.streak, { current: 0, longest: 0 });
});

test('the overall score ignores categories without data', () => {
  assert.equal(overallScore({ sleep: 80, fitness: null, nutrition: null, mind: null, hydration: null }), 80);
  assert.equal(overallScore({ sleep: 100, fitness: 0, nutrition: null, mind: null, hydration: null }), 56);
});

test('ideal weeks score 100 and scores stay within 0-100', () => {
  const days = [0, 1, 2].map(i => addDays(TODAY, -i));
  const best = scoreDay(logs({
    sleep: days.map(date => ({ date, hours: 8, quality: 10 })),
    workouts: days.map(date => ({ date, duration_minutes: 50, calories_burned: null, workout_name: null })),
    foods: days.flatMap(d => [meal(d, 'breakfast', 600, 40), meal(d, 'lunch', 700, 40), meal(d, 'dinner', 700, 40)]),
    moods: days.map(date => ({ date, mood_score: 6, energy_level: 5, stress_level: 1 })),
    journals: days.map(date => ({ date })),
    hydration: days.map(date => ({ date, water_ml: 2500, target_ml: 2000 })),
  }), goals, TODAY);
  assert.deepEqual(best, { date: TODAY, sleep: 100, fitness: 100, nutrition: 100, mind: 100, hydration: 100, overall: 100 });

  const worst = scoreDay(logs({
    sleep: [{ date: TODAY, hours: 0, quality: 1 }],
    foods: [meal(TODAY, 'snack', 9000, 0)],
    moods: [{ date: TODAY, mood_score: 1, energy_level: 1, stress_level: 5 }],
    hydration: [{ date: TODAY, water_ml: 0, target_ml: 2000 }],
  }), goals, TODAY);
  for (const value of [worst.sleep, worst.nutrition, worst.mind, worst.hydration]) assert.ok(value! >= 0 && value! <= 10);
});

test('decimals that arrive as text are still added as numbers', () => {
  const rows = [7, 8].map((h, i) => ({ date: addDays(TODAY, -i), hours: String(h) as unknown as number, quality: 8 }));
  assert.equal(buildSummary(logs({ sleep: rows }), goals, TODAY).sleep.avgHours, 7.5);
});

test('an unfinished today does not drag down hydration', () => {
  const hydration = [{ date: addDays(TODAY, -1), water_ml: 2000, target_ml: 2000 }, { date: TODAY, water_ml: 250, target_ml: 2000 }];
  const s = buildSummary(logs({ hydration }), goals, TODAY);
  assert.equal(s.scores.hydration, 100);
  assert.equal(s.hydration.todayMl, 250);
});

test('only the last 7 days count', () => {
  const sleep = [{ date: addDays(TODAY, -7), hours: 8, quality: 10 }];
  assert.equal(scoreDay(logs({ sleep }), goals, TODAY).sleep, null);
  assert.equal(scoreDay(logs({ sleep }), goals, addDays(TODAY, -1)).sleep, 100);
});

test('streaks survive until a full day is missed', () => {
  const ago = (...n: number[]) => n.map(i => addDays(TODAY, -i));
  assert.deepEqual(calculateStreak(ago(0, 1, 2), TODAY), { current: 3, longest: 3 });
  assert.deepEqual(calculateStreak(ago(1, 2), TODAY), { current: 2, longest: 2 });
  assert.deepEqual(calculateStreak(ago(2, 3, 4, 5), TODAY), { current: 0, longest: 4 });
  assert.deepEqual(calculateStreak(ago(0, 0, 5, 6), TODAY), { current: 1, longest: 2 });
});

test('dates cross month, leap day and year boundaries', () => {
  assert.equal(addDays('2026-01-01', -1), '2025-12-31');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
});

test('the trend has one entry per day, oldest first', () => {
  const trend = scoreTrend(logs({ sleep: [{ date: TODAY, hours: 8, quality: 10 }] }), goals, TODAY, 30);
  assert.equal(trend.length, 30);
  assert.equal(trend[0].date, addDays(TODAY, -29));
  assert.equal(trend[28].overall, null);
  assert.equal(trend[29].overall, 100);
});
