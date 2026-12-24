import { test } from 'node:test';
import assert from 'node:assert/strict';
import { countSets, isBest, lastTime, oneRepMax, progress, volume, weightTrend, type Workout } from '../lib/workouts.ts';

const w = (date: string, name: string, ...sets: [number, number][]): Workout =>
  ({ id: date, date, workout_name: 'A', workout_type: 'strength', duration_minutes: 40, lifts: [{ name, sets: sets.map(([kg, reps]) => ({ kg, reps })) }] });

test('one-rep max: a single rep is itself, and more than 12 reps count as 12', () => {
  assert.equal(oneRepMax({ kg: 100, reps: 1 }), 100);
  assert.equal(oneRepMax({ kg: 60, reps: 10 }), 80);
  assert.equal(oneRepMax({ kg: 50, reps: 30 }), oneRepMax({ kg: 50, reps: 12 }));
  assert.equal(oneRepMax({ kg: 50, reps: 0 }), 0);
});

test('last time takes the newest workout, whatever the order or capital letters', () => {
  const all = [w('2026-01-01', 'Squat', [50, 5]), w('2026-01-08', 'squat', [55, 5], [55, 4]), w('2026-01-09', 'Bench press', [40, 5])];
  assert.deepEqual(lastTime(all, 'Squat'), [{ kg: 55, reps: 5 }, { kg: 55, reps: 4 }]);
  assert.deepEqual(lastTime(all, 'Deadlift'), []);
});

test('a record has to beat the past, and the first time is never one', () => {
  const past = [{ kg: 60, reps: 8 }, { kg: 0, reps: 12 }];
  assert.equal(isBest({ kg: 60, reps: 8 }, []), false);
  assert.equal(isBest({ kg: 60, reps: 8 }, past), false);
  assert.equal(isBest({ kg: 60, reps: 9 }, past), true);
  assert.equal(isBest({ kg: 0, reps: 13 }, past), true); // body weight sets only race each other
  assert.equal(isBest({ kg: 0, reps: 12 }, past), false);
});

test('volume and sets', () => {
  const { lifts } = w('2026-01-01', 'Squat', [50, 5], [0, 10]);
  assert.equal(volume(lifts), 250);
  assert.equal(countSets(lifts), 2);
});

test('progress has one point per day with the best set of that day', () => {
  const [squat] = progress([w('2026-01-08', 'Squat', [60, 1], [60, 10]), w('2026-01-01', 'Squat', [50, 1])]);
  assert.deepEqual(squat.days, [{ date: '2026-01-01', value: 50 }, { date: '2026-01-08', value: 80 }]);
  assert.deepEqual(squat.best, { kg: 60, reps: 10 });
  assert.equal(progress([w('2026-01-01', 'Push-ups', [0, 20])])[0].bodyWeight, true);
  assert.deepEqual(progress([]), []);
});

test('the weight trend averages the last 7 days only', () => {
  const trend = weightTrend([{ date: '2026-01-10', kg: 72 }, { date: '2026-01-01', kg: 80 }, { date: '2026-01-04', kg: 70 }]);
  assert.deepEqual(trend.map(t => t.trend), [80, 75, 71]);
});
