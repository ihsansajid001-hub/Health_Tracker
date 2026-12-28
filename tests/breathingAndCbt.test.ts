import { test } from 'node:test';
import assert from 'node:assert/strict';
import data from '../data/breathing-exercises.json' with { type: 'json' };
import { breathAt, cycleSeconds, roundsFor } from '../lib/breathing.ts';
import { TECHNIQUES, ratingChange } from '../lib/cbt.ts';

const box = { inhale: 4, hold1: 4, exhale: 4, hold2: 4 };
const long = { inhale: 4, hold1: 7, exhale: 8, hold2: 0 };

test('every phase starts and counts down at the right second', () => {
  assert.deepEqual(breathAt(long, 3, 0), { phase: 'inhale', left: 4, round: 1, done: false });
  assert.deepEqual(breathAt(long, 3, 3_999), { phase: 'inhale', left: 1, round: 1, done: false });
  assert.deepEqual(breathAt(long, 3, 4_000), { phase: 'hold1', left: 7, round: 1, done: false });
  assert.deepEqual(breathAt(long, 3, 11_000), { phase: 'exhale', left: 8, round: 1, done: false });
  assert.deepEqual(breathAt(long, 3, 19_000), { phase: 'inhale', left: 4, round: 2, done: false }); // a hold of 0 seconds is skipped
  assert.equal(breathAt(box, 3, 12_500).phase, 'hold2');
});

test('a session ends by itself after the last round', () => {
  assert.equal(breathAt(box, 2, 31_999).done, false);
  assert.equal(breathAt(box, 2, 32_000).done, true);
  assert.equal(breathAt(box, 2, 999_999).round, 2); // a tab that slept for long does not count further
});

test('the rounds fit the chosen minutes, and there is always at least one', () => {
  assert.equal(roundsFor(box, 1), 4);
  assert.equal(roundsFor(long, 1), 3);
  assert.equal(roundsFor({ inhale: 60, hold1: 0, exhale: 90, hold2: 0 }, 1), 1);
});

test('every exercise is slow, and never faster than normal breathing', () => {
  for (const e of data.exercises) assert.ok(cycleSeconds(e.pattern) >= 6, e.name);
});

test('every technique can be followed, and no rating message blames anyone', () => {
  assert.equal(new Set(TECHNIQUES.map(t => t.id)).size, TECHNIQUES.length);
  for (const t of TECHNIQUES) assert.ok(t.steps.length >= 3 && t.steps.every(s => s.title && s.help), t.name);
  assert.equal(ratingChange(null, 4), '');
  assert.match(ratingChange(8, 5), /real change/);
  assert.match(ratingChange(5, 5), /fine/);
  assert.match(ratingChange(5, 8), /kind to yourself/);
});
