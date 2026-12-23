export const DRINK_TYPES = ['water', 'tea', 'coffee', 'juice', 'milk'] as const;
export type DrinkType = (typeof DRINK_TYPES)[number];

export interface Drink {
  id: string;
  type: DrinkType;
  amount: number; // ml
  time: string; // 24-hour HH:MM
}

export interface Cup {
  id: string;
  name: string;
  type: DrinkType;
  amount: number;
}

export interface WaterDay {
  date: string;
  water_ml: number;
  target_ml: number;
  drinks: Drink[];
}

export const DEFAULT_CUPS: Cup[] = [
  { id: 'glass', name: 'Glass', type: 'water', amount: 250 },
  { id: 'bottle', name: 'Bottle', type: 'water', amount: 500 },
  { id: 'large', name: 'Large bottle', type: 'water', amount: 750 },
  { id: 'coffee', name: 'Coffee', type: 'coffee', amount: 200 },
];

export const MAX_DRINK_ML = 3000;
export const isValidAmount = (ml: number) => Number.isInteger(ml) && ml > 0 && ml <= MAX_DRINK_ML;

// The total is changed by the difference instead of being added up again:
// days logged before single drinks were saved have a total but no list.
export const addDrink = (day: WaterDay, drink: Drink): WaterDay => ({
  ...day,
  water_ml: day.water_ml + drink.amount,
  drinks: [...day.drinks, drink].sort((a, b) => a.time.localeCompare(b.time)),
});

export function removeDrink(day: WaterDay, id: string): WaterDay {
  const drink = day.drinks.find(d => d.id === id);
  if (!drink) return day;
  return { ...day, water_ml: Math.max(0, day.water_ml - drink.amount), drinks: day.drinks.filter(d => d.id !== id) };
}

export function editDrink(day: WaterDay, id: string, change: Partial<Omit<Drink, 'id'>>): WaterDay {
  const drink = day.drinks.find(d => d.id === id);
  return drink ? addDrink(removeDrink(day, id), { ...drink, ...change }) : day;
}
