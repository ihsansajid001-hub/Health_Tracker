import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eatingNote, restNote, waterNote } from '../lib/safety/kindLimits.ts';
import { dailyCsv } from '../lib/myData.ts';
import { addDays, calculateStreak } from '../services/healthSummary.ts';

const TODAY = '2026-03-10';
const ago = (...days: number[]) => days.map(d => addDays(TODAY, -d));
const drink = (time: string, amount: number) => ({ id: time, type: 'water' as const, amount, time });

test('water: quiet at first, careful at 4 litres, stop at 5', () => {
  const day = (water_ml: number) => waterNote({ water_ml, drinks: [] }, '20:00');
  assert.equal(day(3999), null);
  assert.equal(day(4000)!.level, 'info');
  assert.equal(day(5000)!.level, 'stop');
  assert.equal(waterNote({ water_ml: 9000, drinks: [] }, null), null); // a past day needs no warning
});

test('water: more than a litre within the last hour asks to slow down', () => {
  const drinks = [drink('08:00', 900), drink('13:30', 600), drink('14:00', 500)];
  assert.equal(waterNote({ water_ml: 2000, drinks }, '14:10')!.level, 'stop');
  assert.equal(waterNote({ water_ml: 2000, drinks }, '14:30'), null);
  assert.equal(waterNote({ water_ml: 2000, drinks }, '08:30'), null); // later drinks are not in the last hour
});

test('rest is suggested after 6 active days in a row, and two workouts a day count once', () => {
  assert.equal(restNote(ago(0, 1, 2, 3, 4), TODAY), null);
  assert.ok(restNote(ago(0, 0, 1, 2, 3, 4, 5), TODAY));
  assert.ok(restNote(ago(1, 2, 3, 4, 5, 6), TODAY));
  assert.equal(restNote(ago(2, 3, 4, 5, 6, 7), TODAY), null); // already rested yesterday
});

test('the food note needs 3 full days, and ignores days that were only half logged', () => {
  const day = (d: number, calories: number, meals = ['breakfast', 'lunch', 'dinner']) =>
    meals.map(meal_type => ({ date: addDays(TODAY, -d), meal_type, calories: calories / meals.length }));
  assert.ok(eatingNote([1, 2, 3].flatMap(d => day(d, 900)), 'female', TODAY));
  assert.equal(eatingNote([1, 2].flatMap(d => day(d, 900)), 'female', TODAY), null);
  assert.equal(eatingNote([1, 2, 3].flatMap(d => day(d, 400, ['lunch'])), 'female', TODAY), null);
  assert.equal(eatingNote([1, 2, 3].flatMap(d => day(d, 1400)), 'female', TODAY), null);
  assert.ok(eatingNote([1, 2, 3].flatMap(d => day(d, 1400)), 'male', TODAY));
  assert.equal(eatingNote([], null, TODAY), null);
});

test('one rest day a week keeps the streak, two do not', () => {
  const streak = (dates: string[]) => calculateStreak(dates, TODAY, true).current;
  assert.equal(streak(ago(0, 1, 3, 4)), 4); // day 2 was a rest day
  assert.equal(streak(ago(2, 3, 4)), 3); // yesterday was a rest day
  assert.equal(streak(ago(0, 1, 4, 5)), 2); // two days off in a row
  assert.equal(streak(ago(0, 2, 4, 5)), 2); // a second rest day in the same week
  assert.equal(streak(ago(0, 2, 3, 4, 5, 6, 7, 9)), 8); // rest days a week apart
  assert.equal(streak([]), 0);
});

test('the CSV has one line per day, adds up the day and leaves unknowns empty', () => {
  const csv = dailyCsv({
    sleep_logs: [{ date: '2026-03-02', hours: '7.5', quality: 8 }],
    food_entries: [{ date: '2026-03-01', calories: 400, protein: 10.1, sugar: 0, sodium_mg: 120 }, { date: '2026-03-01', calories: 300, protein: 0.2 }],
    daily_activities: [{ date: '2026-03-02', activities: ['friends', 'music'] }],
  });
  const [head, first, second] = csv.split('\r\n');
  assert.equal(head, 'date,sleep_hours,sleep_quality,mood,water_ml,workout_minutes,calories,protein,carbs,fat,sugar,sodium_mg,caffeine_mg,activities');
  assert.equal(first, '2026-03-01,,,,,,700,10.3,0,0,0,120,,');
  assert.equal(second, '2026-03-02,7.5,8,,,,,,,,,,,friends; music');
});
