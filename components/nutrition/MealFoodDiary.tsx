'use client';

import { Copy, Pencil, Plus, Trash2 } from 'lucide-react';
import { MEALS, sumFoods, type FoodEntry, type Meal } from '@/lib/foodDiary';

interface Props {
  foods: FoodEntry[];
  dayBefore: FoodEntry[]; // offered as "same as the day before" when a meal is empty
  onAdd: (meal: Meal) => void;
  onEdit: (food: FoodEntry) => void;
  onDelete: (food: FoodEntry) => void;
  onCopy: (foods: FoodEntry[]) => void;
}

/** The whole day, meal by meal. */
export default function MealFoodDiary({ foods, dayBefore, onAdd, onEdit, onDelete, onCopy }: Props) {
  return (
    <div className="space-y-6">
      {MEALS.map(({ key, label, emoji }) => {
        const items = foods.filter(f => f.meal_type === key);
        const before = dayBefore.filter(f => f.meal_type === key);
        return (
          <section key={key} aria-label={label}>
            <div className="flex items-center justify-between gap-3 border-b border-line pb-2">
              <h3 className="text-xl text-ink"><span aria-hidden="true" className="mr-2 text-base">{emoji}</span>{label}</h3>
              <div className="flex items-center gap-3">
                {items.length > 0 && <span className="body-number text-sm font-bold text-muted">{sumFoods(items).calories} kcal</span>}
                <button onClick={() => onAdd(key)} aria-label={`Add food to ${label.toLowerCase()}`} className="flex h-9 w-9 items-center justify-center bg-brand text-black"><Plus size={17} /></button>
              </div>
            </div>

            {items.map(food => (
              <div key={food.id} className="animate-fade-in group flex items-center border-b border-line">
                <button onClick={() => onEdit(food)} aria-label={`Edit ${food.name}`} className="flex min-w-0 flex-1 items-center gap-3 py-3 text-left hover:text-brand">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{food.name}</span>
                    <span className="block text-xs font-semibold text-muted">
                      {food.serving_grams ? `${food.serving_grams} g · ` : ''}P {food.protein} · C {food.carbs} · F {food.fat}
                    </span>
                  </span>
                  <span className="body-number font-display text-xl">{food.calories}</span>
                  <Pencil size={15} className="text-muted" />
                </button>
                <button onClick={() => onDelete(food)} aria-label={`Delete ${food.name}`} className="p-3 text-muted hover:text-red-400"><Trash2 size={16} /></button>
              </div>
            ))}

            {items.length === 0 && (before.length > 0 ? (
              <button onClick={() => onCopy(before)} className="mt-3 flex w-full items-center gap-3 border border-dashed border-line px-4 py-3 text-left text-sm hover:border-brand hover:text-brand">
                <Copy size={16} className="flex-shrink-0 text-brand" />
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold">Same as the day before</span>
                  <span className="block truncate text-xs text-muted">{before.map(f => f.name).join(', ')}</span>
                </span>
                <span className="body-number font-bold text-muted">{sumFoods(before).calories} kcal</span>
              </button>
            ) : <p className="pt-3 text-sm text-muted">Nothing here yet</p>)}
          </section>
        );
      })}
    </div>
  );
}
