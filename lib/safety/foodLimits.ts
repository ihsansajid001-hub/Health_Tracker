// Daily limits for adults. The sources are listed in PLAN.md.

import type { Drink } from '../water.ts';

export interface FoodLimits { sugar: number; sodium_mg: number; caffeine_mg: number }

/** Empty for people under 18: these limits are made for adults. */
export function foodLimits(age: number | null, conditions: string[]): FoodLimits | null {
  if (age !== null && age < 18) return null;
  return {
    sugar: 90, // all sugar, like on food labels. Limits for added sugar are lower, but labels rarely say how much was added
    sodium_mg: conditions.includes('hypertension') ? 1500 : 2300,
    caffeine_mg: conditions.includes('pregnancy') || conditions.includes('breastfeeding') ? 200 : 400,
  };
}

// EFSA: about 90 mg in 200 ml of filter coffee, and 50 mg in 220 ml of black tea
const CAFFEINE_PER_ML: Partial<Record<Drink['type'], number>> = { coffee: 90 / 200, tea: 50 / 220 };

/** A rough guess for the coffee and tea on the water page. */
export const caffeineInDrinks = (drinks: Drink[]) =>
  Math.round(drinks.reduce((sum, d) => sum + d.amount * (CAFFEINE_PER_ML[d.type] ?? 0), 0));
