import { test } from 'node:test';
import assert from 'node:assert/strict';
import { ACTIVITY_GROUPS, feelingFor, SLEEP_FEELINGS, stepHours, stepsDone, usualHours } from '../lib/checkIn.ts';
import { scoreDay } from '../services/healthSummary.ts';

test('every sleep quality from 1 to 10 has a face', () => {
  for (let q = 1; q <= 10; q++) assert.ok(feelingFor(q), `quality ${q}`);
  for (const f of SLEEP_FEELINGS) assert.equal(feelingFor(f.quality), f);
});

test('hours move in halves and stay between 0 and 16', () => {
  assert.equal(stepHours(7.5, 0.5), 8);
  assert.equal(stepHours(7.3, 0.5), 8);
  assert.equal(stepHours(0, -0.5), 0);
  assert.equal(stepHours(16, 0.5), 16);
});

test('the suggested hours are the middle night, not pulled by one odd night', () => {
  assert.equal(usualHours([]), null);
  assert.equal(usualHours([7, 7.5, 2]), 7);
  assert.equal(usualHours([8]), 8);
});

test('only answered questions count as done', () => {
  assert.equal(stepsDone({ sleep: null, mood: null, activities: [] }, 0).size, 0);
  const done = stepsDone({ sleep: { hours: 7, quality: 8 }, mood: 4, activities: ['friends'] }, 250);
  assert.deepEqual([...done], ['sleep', 'mood', 'activities', 'water']);
});

test('no activity is listed twice', () => {
  const ids = ACTIVITY_GROUPS.flatMap(g => g.items.map(a => a.id));
  assert.equal(new Set(ids).size, ids.length);
});

test('a mood without a stress answer is scored without guessing the stress', () => {
  const day = '2026-03-10';
  const logs = { sleep: [], workouts: [], foods: [], hydration: [], journals: [], activities: [] };
  const goals = { calories: 2000, protein: 100, water: 2000 };
  const mind = (stress_level: number | null) =>
    scoreDay({ ...logs, moods: [{ date: day, mood_score: 6, energy_level: null, stress_level }] }, goals, day).mind;
  assert.equal(mind(null), 71);
  assert.equal(mind(1), 80);
  assert.equal(mind(5), 50);
});
