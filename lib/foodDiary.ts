export const MEALS = [
  { key: 'breakfast', label: 'Breakfast', emoji: '🍳' },
  { key: 'lunch', label: 'Lunch', emoji: '🥗' },
  { key: 'dinner', label: 'Dinner', emoji: '🍽️' },
  { key: 'snack', label: 'Snack', emoji: '🍎' },
] as const;

export type Meal = (typeof MEALS)[number]['key'];

export interface NewFood {
  date: string;
  meal_type: Meal;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  serving_grams: number | null;
  // Empty means "not known", which is not the same as 0
  sugar: number | null;
  sodium_mg: number | null;
  caffeine_mg: number | null;
}

export type Extra = 'sugar' | 'sodium_mg' | 'caffeine_mg';

export interface FoodEntry extends NewFood {
  id: string;
  created_at?: string;
}

const round1 = (n: number) => Math.round(n * 10) / 10;
const foodKey = (food: NewFood) => food.name.trim().toLowerCase();

export function sumFoods(foods: NewFood[]) {
  const total = (key: 'calories' | 'protein' | 'carbs' | 'fat') => foods.reduce((sum, f) => sum + Number(f[key]), 0);
  return { calories: Math.round(total('calories')), protein: round1(total('protein')), carbs: round1(total('carbs')), fat: round1(total('fat')) };
}

/** Adds up what is known, and counts the foods that did not say. */
export function sumExtra(foods: NewFood[], key: Extra): { total: number; unknown: number } {
  const known = foods.filter(f => f[key] != null);
  const total = known.reduce((sum, f) => sum + Number(f[key]), 0);
  return { total: key === 'sugar' ? round1(total) : Math.round(total), unknown: foods.length - known.length };
}

/** The meal people usually eat at this hour, so the right one is already chosen. */
export function mealForHour(hour: number): Meal {
  if (hour >= 4 && hour < 11) return 'breakfast';
  if (hour >= 11 && hour < 15) return 'lunch';
  if (hour >= 17 && hour < 22) return 'dinner';
  return 'snack';
}

const scaled = (value: number | null, factor: number, round: (n: number) => number) => (value == null ? null : round(value * factor));

/** The same food in a different amount: twice the amount has twice the calories. */
export function scaleFood<T extends NewFood>(food: T, factor: number): T {
  return {
    ...food,
    calories: Math.round(food.calories * factor),
    protein: round1(food.protein * factor),
    carbs: round1(food.carbs * factor),
    fat: round1(food.fat * factor),
    serving_grams: scaled(food.serving_grams, factor, Math.round),
    sugar: scaled(food.sugar, factor, round1),
    sodium_mg: scaled(food.sodium_mg, factor, Math.round),
    caffeine_mg: scaled(food.caffeine_mg, factor, Math.round),
  };
}

/** Copies foods to another day. The copies are new entries, so they carry no id. */
export function copyFoods(foods: NewFood[], date: string, meal?: Meal): NewFood[] {
  return foods.map(f => ({
    date, meal_type: meal ?? f.meal_type, name: f.name, calories: f.calories,
    protein: f.protein, carbs: f.carbs, fat: f.fat, serving_grams: f.serving_grams,
    sugar: f.sugar ?? null, sodium_mg: f.sodium_mg ?? null, caffeine_mg: f.caffeine_mg ?? null,
  }));
}

const newestFirst = (a: FoodEntry, b: FoodEntry) =>
  b.date.localeCompare(a.date) || (b.created_at ?? '').localeCompare(a.created_at ?? '');

/** Each different food once, in the amount it was last eaten: this meal's most repeated foods first. */
export function usualFoods(entries: FoodEntry[], meal: Meal, limit = 8): FoodEntry[] {
  const foods = new Map<string, { latest: FoodEntry; inMeal: number }>();
  for (const entry of [...entries].sort(newestFirst)) {
    const known = foods.get(foodKey(entry)) ?? { latest: entry, inMeal: 0 };
    if (entry.meal_type === meal) known.inMeal++;
    foods.set(foodKey(entry), known);
  }
  return [...foods.values()].sort((a, b) => b.inMeal - a.inMeal).slice(0, limit).map(f => f.latest);
}

/** Foods you logged before whose name contains the search text. */
export function searchPastFoods(entries: FoodEntry[], query: string, meal: Meal, limit = 5): FoodEntry[] {
  const text = query.trim().toLowerCase();
  if (text.length < 2) return [];
  return usualFoods(entries.filter(e => foodKey(e).includes(text)), meal, limit);
}
