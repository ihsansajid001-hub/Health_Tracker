import test from 'node:test';
import assert from 'node:assert/strict';
import { dayLabel, weekOf } from '../lib/days.ts';
import { copyFoods, mealForHour, scaleFood, searchPastFoods, sumExtra, sumFoods, usualFoods, type FoodEntry } from '../lib/foodDiary.ts';
import { caffeineInDrinks, foodLimits } from '../lib/safety/foodLimits.ts';
import { addDrink, editDrink, isValidAmount, removeDrink, type Drink, type WaterDay } from '../lib/water.ts';

let id = 0;
const food = (over: Partial<FoodEntry> = {}): FoodEntry => ({
  id: `f${++id}`, date: '2026-03-10', meal_type: 'breakfast', name: 'Oats', calories: 300, protein: 10.5, carbs: 50, fat: 6, serving_grams: 80, sugar: 1, sodium_mg: 5, caffeine_mg: null, ...over,
});

test('a week starts on Monday, also across a new year', () => {
  assert.deepEqual([weekOf('2026-03-10')[0], weekOf('2026-03-10')[6]], ['2026-03-09', '2026-03-15']);
  assert.equal(weekOf('2026-03-15')[0], '2026-03-09'); // a Sunday
  assert.deepEqual([weekOf('2027-01-01')[0], weekOf('2027-01-01')[6]], ['2026-12-28', '2027-01-03']);
  assert.deepEqual(['2026-03-10', '2026-03-09', '2026-03-08'].map(d => dayLabel(d, '2026-03-10')), ['Today', 'Yesterday', 'Sun, Mar 8']);
});

test('changing the amount changes every number with it', () => {
  const half = scaleFood(food(), 0.5);
  assert.deepEqual([half.calories, half.protein, half.carbs, half.fat, half.serving_grams], [150, 5.3, 25, 3, 40]);
  assert.equal(scaleFood(food({ serving_grams: null }), 2).serving_grams, null);
});

test('totals have no long decimals', () => {
  assert.deepEqual(sumFoods([food({ protein: 0.1 }), food({ protein: 0.2 })]), { calories: 600, protein: 0.3, carbs: 100, fat: 12 });
  assert.deepEqual(sumFoods([]), { calories: 0, protein: 0, carbs: 0, fat: 0 });
});

test('usual foods: this meal first, each food once, in its latest amount', () => {
  const list = [
    food({ date: '2026-03-01', calories: 300 }), food({ date: '2026-03-08', name: 'oats ', calories: 400 }),
    food({ date: '2026-03-09', name: 'Rice', meal_type: 'dinner' }), food({ date: '2026-03-02', name: 'Egg' }),
  ];
  const usual = usualFoods(list, 'breakfast');
  assert.deepEqual(usual.map(f => [f.name.trim(), f.calories]), [['oats', 400], ['Egg', 300], ['Rice', 300]]);
  assert.equal(usualFoods(list, 'dinner')[0].name, 'Rice');
  assert.equal(usualFoods(list, 'breakfast', 1).length, 1);
});

test('past foods are found by part of their name', () => {
  const list = [food({ name: 'Greek yogurt' }), food({ name: 'Bread' })];
  assert.deepEqual(searchPastFoods(list, ' YOG', 'snack').map(f => f.name), ['Greek yogurt']);
  assert.deepEqual(searchPastFoods(list, 'y', 'snack'), []);
});

test('a copied food is a new entry on the new day', () => {
  const [copy] = copyFoods([food({ created_at: 'x' })], '2026-03-11', 'snack');
  assert.deepEqual([copy.date, copy.meal_type, 'id' in copy, 'created_at' in copy], ['2026-03-11', 'snack', false, false]);
});

test('every hour has a meal', () => {
  assert.deepEqual([0, 4, 10, 11, 14, 16, 17, 21, 22].map(mealForHour),
    ['snack', 'breakfast', 'breakfast', 'lunch', 'lunch', 'snack', 'dinner', 'dinner', 'snack']);
});

test('water: adding, changing and deleting keep an old total without a list', () => {
  const drink = (d: string, amount: number, time = '09:00'): Drink => ({ id: d, type: 'water', amount, time });
  const old: WaterDay = { date: '2026-03-10', water_ml: 1000, target_ml: 2000, drinks: [] };
  const two = addDrink(addDrink(old, drink('a', 250, '12:00')), drink('b', 500, '08:00'));
  assert.deepEqual([two.water_ml, two.drinks.map(d => d.id).join()], [1750, 'b,a']);
  assert.equal(editDrink(two, 'a', { amount: 300 }).water_ml, 1800);
  assert.equal(removeDrink(two, 'b').water_ml, 1250);
  assert.equal(removeDrink(two, 'unknown'), two);
  assert.equal(old.water_ml, 1000);
});

test('impossible drink amounts are refused', () => {
  assert.deepEqual([0, -5, 1.5, NaN, 3001, 1, 3000].map(isValidAmount), [false, false, false, false, false, true, true]);
});

test('unknown sugar, sodium and caffeine never become 0', () => {
  const foods = [food({ sugar: 1.1 }), food({ sugar: null }), food({ sugar: 2.2 })];
  assert.deepEqual(sumExtra(foods, 'sugar'), { total: 3.3, unknown: 1 });
  assert.deepEqual(sumExtra(foods, 'caffeine_mg'), { total: 0, unknown: 3 });
  const double = scaleFood(food({ sugar: 4.25, sodium_mg: 101 }), 2);
  assert.deepEqual([double.sugar, double.sodium_mg, double.caffeine_mg], [8.5, 202, null]);
  const [copy] = copyFoods([food({ sugar: 0, sodium_mg: null })], '2026-03-11');
  assert.deepEqual([copy.sugar, copy.sodium_mg], [0, null]);
});

test('daily limits follow health conditions, and are only for adults', () => {
  assert.deepEqual(foodLimits(30, []), { sugar: 90, sodium_mg: 2300, caffeine_mg: 400 });
  assert.equal(foodLimits(30, ['hypertension'])!.sodium_mg, 1500);
  assert.equal(foodLimits(30, ['pregnancy'])!.caffeine_mg, 200);
  assert.equal(foodLimits(17, []), null);
  const cup = (type: Drink['type'], amount: number): Drink => ({ id: type, type, amount, time: '09:00' });
  assert.equal(caffeineInDrinks([cup('coffee', 200), cup('tea', 220), cup('water', 500)]), 140);
});
