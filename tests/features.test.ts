import test from 'node:test';
import assert from 'node:assert/strict';
import { CHALLENGES, challengeProgress } from '../services/challenges.ts';
import type { HealthLogs } from '../services/healthSummary.ts';
import { addDays } from '../services/healthSummary.ts';
import { isCheckInDue, isReminderDue } from '../lib/reminderRules.ts';
import { OpenFoodFactsAPI } from '../lib/api/openfoodfacts.ts';
import { checkExerciseSafety } from '../lib/safety/medicalConditions.ts';

const goals = { calories: 2000, protein: 100, water: 2000 };
const sleepChallenge = CHALLENGES.find(c => c.id === 'sleep-week')!;
const nights = (from: string, count: number, hours: number): HealthLogs => ({
  sleep: Array.from({ length: count }, (_, i) => ({ date: addDays(from, i), hours, quality: 8 })),
  workouts: [], foods: [], moods: [], hydration: [], journals: [], activities: [],
});

test('a challenge only counts good days after it was joined', () => {
  const logs = nights('2026-02-26', 6, 8); // 3 nights before joining on March 1, 3 after
  assert.deepEqual(challengeProgress(sleepChallenge, '2026-03-01', logs, goals, '2026-03-04'), { done: 3, daysLeft: 11, status: 'active' });
  assert.equal(challengeProgress(sleepChallenge, '2026-03-01', nights('2026-03-01', 6, 6.5), goals, '2026-03-06').done, 0);
});

test('a challenge can be completed, or run out of time', () => {
  assert.equal(challengeProgress(sleepChallenge, '2026-03-01', nights('2026-03-01', 7, 8), goals, '2026-03-07').status, 'complete');
  assert.deepEqual(challengeProgress(sleepChallenge, '2026-03-01', nights('2026-03-01', 2, 8), goals, '2026-03-15'), { done: 2, daysLeft: 0, status: 'ended' });
});

test('the check-in reminder comes once a day, from the chosen time on', () => {
  const settings = { enabled: true, time: '20:00' };
  const at = (h: number) => new Date(2026, 2, 10, h, 5);
  assert.equal(isCheckInDue(settings, null, '2026-03-10', at(19)), false);
  assert.equal(isCheckInDue(settings, '2026-03-09', '2026-03-10', at(21)), true);
  assert.equal(isCheckInDue(settings, '2026-03-10', '2026-03-10', at(21)), false);
  assert.equal(isCheckInDue({ ...settings, enabled: false }, null, '2026-03-10', at(21)), false);
});

test('water reminders respect the interval and the hours', () => {
  const settings = { enabled: true, everyMinutes: 60, from: '08:00', until: '21:00' };
  const at = (h: number, m = 0) => new Date(2026, 2, 10, h, m);
  assert.equal(isReminderDue(settings, at(9).getTime(), at(9, 59)), false);
  assert.equal(isReminderDue(settings, at(9).getTime(), at(10)), true);
  assert.equal(isReminderDue(settings, 0, at(22)), false);
  assert.equal(isReminderDue({ ...settings, enabled: false }, 0, at(10)), false);
  assert.equal(isReminderDue({ ...settings, from: '10:00', until: '01:00' }, 0, at(0, 30)), true);
});

test('food from both lookups is read correctly', () => {
  const food = OpenFoodFactsAPI.formatProduct({
    code: '1', product_name: 'Banana', brands: ['xx:Chiquita'], categories: ['en:fruits'],
    nutriments: { 'energy-kcal_100g': 89, proteins_100g: 1.09, sodium_100g: 0.001 },
  });
  assert.equal(food.nutrition.calories, 89);
  assert.equal(food.nutrition.sodium, 1); // grams become milligrams
  assert.equal(food.brand, 'Chiquita');
  assert.deepEqual([food.nutrition.sugar, food.nutrition.caffeine], [null, null]); // not in the database: not known
  const read = (nutriments: object) => OpenFoodFactsAPI.formatProduct({ code: '3', product_name: 'Drink', nutriments }).nutrition;
  assert.equal(read({ caffeine_100g: 0.032 }).caffeine, 32);
  assert.equal(read({ caffeine_100g: 32 }).caffeine, null); // someone typed milligrams as grams
  assert.equal(read({ salt_100g: 1 }).sodium, 400);
  assert.equal(read({ sugars_100g: 0 }).sugar, 0);
  assert.equal(OpenFoodFactsAPI.formatProduct({ code: '2', product_name: 'Spread', brands: 'Nutella', nutriments: {} }).brand, 'Nutella');
});

test('allergens are matched with the names used in settings', () => {
  const product = { code: '1', product_name: 'Spread', nutriments: {}, allergens_tags: ['en:milk', 'en:nuts', 'en:sesame-seeds'] };
  assert.deepEqual(OpenFoodFactsAPI.checkAllergens(product, ['dairy', 'nuts', 'sesame', 'fish']), ['dairy', 'nuts', 'sesame']);
});

test('unsuitable exercises are blocked and others are not', () => {
  const safe = (name: string, condition: any) => checkExerciseSafety(name, 'beginner', {
    conditions: [condition], allergies: [], medications: [], age: 30, weight: 70, height: 170, gender: 'other',
  }).isSafe;
  assert.equal(safe('Jump Squats', 'knee_injury'), false);
  assert.equal(safe('Crunches', 'pregnancy'), false);
  assert.equal(safe('Bicycle Crunches', 'herniated_disc'), false);
  assert.equal(safe('Push-Ups', 'knee_injury'), true);
});
