import { test } from 'node:test';
import assert from 'node:assert/strict';
import { addDays, type HealthLogs } from '../services/healthSummary.ts';
import { findPatterns, MIN_DAYS } from '../services/patterns.ts';

const START = '2026-01-01';
const day = (i: number) => addDays(START, i);
const logs = (over: Partial<HealthLogs>): HealthLogs => ({
  sleep: [], workouts: [], foods: [], moods: [], hydration: [], journals: [], activities: [], ...over,
});
const mood = (i: number, mood_score: number) => ({ date: day(i), mood_score, energy_level: null, stress_level: null });

/** Repeatable "random" numbers, so the test always sees the same people. */
function randomFrom(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
  };
}

test('a real difference is found, with the right averages and days', () => {
  const { clear } = findPatterns(logs({
    moods: Array.from({ length: 20 }, (_, i) => mood(i, i % 2 ? 5 : 3)),
    activities: Array.from({ length: 20 }, (_, i) => ({ date: day(i), activities: i % 2 ? ['friends'] : ['work'] })),
  })).mood;
  const friends = clear.find(p => p.factor === 'friends')!;
  assert.deepEqual(friends.with, { average: 5, days: 10 });
  assert.deepEqual(friends.without, { average: 3, days: 10 });
  assert.equal(friends.difference, 2);
  assert.equal(clear.find(p => p.factor === 'work')!.difference, -2);
});

test('nothing is claimed before there are enough days on both sides', () => {
  const { clear, waiting } = findPatterns(logs({
    moods: Array.from({ length: 30 }, (_, i) => mood(i, i < MIN_DAYS - 1 ? 6 : 1)),
    activities: Array.from({ length: 30 }, (_, i) => ({ date: day(i), activities: [i < MIN_DAYS - 1 ? 'friends' : 'work'] })),
  })).mood;
  assert.deepEqual(clear, []);
  assert.deepEqual(waiting.find(w => w.label === 'Friends'), { label: 'Friends', have: MIN_DAYS - 1 });
});

test('sleep is compared with the day before, not the day it was saved', () => {
  const found = findPatterns(logs({
    sleep: Array.from({ length: 30 }, (_, i) => ({ date: day(i + 1), hours: 7, quality: i % 3 === 0 ? 3 : 8 })),
    activities: Array.from({ length: 30 }, (_, i) => ({ date: day(i), activities: i % 3 === 0 ? ['late_coffee'] : ['work'] })),
  })).sleep;
  assert.equal(found.clear.find(p => p.factor === 'late_coffee')!.difference, -5);
});

test('a day without a check-in is unknown, not a "no"', () => {
  const found = findPatterns(logs({
    moods: Array.from({ length: 30 }, (_, i) => mood(i, i < 10 ? 6 : 2)),
    activities: Array.from({ length: 10 }, (_, i) => ({ date: day(i), activities: ['friends'] })),
  })).mood;
  assert.deepEqual(found.clear, []);
  assert.deepEqual(found.waiting, [{ label: 'Friends', have: 0 }]);
});

test('random lives rarely produce a link', () => {
  const people = 200;
  const ids = ['friends', 'family', 'work', 'study', 'outside', 'reading', 'music', 'late_coffee', 'alcohol', 'phone_in_bed'];
  let compared = 0;
  let claimed = 0;
  for (let p = 0; p < people; p++) {
    const random = randomFrom(p + 1);
    const days = Array.from({ length: 60 }, (_, i) => i);
    const found = findPatterns(logs({
      moods: days.map(i => mood(i, 1 + Math.floor(random() * 6))),
      activities: days.map(i => ({ date: day(i), activities: ids.filter(() => random() < 0.4) })),
    })).mood;
    claimed += found.clear.length;
    compared += found.clear.length + found.unclear.length;
  }
  assert.ok(compared > people * 9, `only ${compared} comparisons`);
  assert.ok(claimed / compared < 0.01, `${claimed} of ${compared} random comparisons were called a link`);
});
