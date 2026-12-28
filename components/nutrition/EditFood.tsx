'use client';

import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import Dialog from '@/components/ui/Dialog';
import { formatDate } from '@/lib/utils/calculations';
import { MEALS, scaleFood, type FoodEntry } from '@/lib/foodDiary';

interface Props {
  food: FoodEntry;
  onSave: (food: FoodEntry) => void;
  onDelete: (food: FoodEntry) => void;
  onClose: () => void;
}

const PORTIONS = [{ label: '½', factor: 0.5 }, { label: '1×', factor: 1 }, { label: '1½', factor: 1.5 }, { label: '2×', factor: 2 }];
const NUTRIENTS = [
  { key: 'calories', label: 'Calories' }, { key: 'protein', label: 'Protein (g)' },
  { key: 'carbs', label: 'Carbs (g)' }, { key: 'fat', label: 'Fat (g)' },
] as const;
const EXTRAS = [{ key: 'sugar', label: 'Sugar (g)' }, { key: 'sodium_mg', label: 'Sodium (mg)' }, { key: 'caffeine_mg', label: 'Caffeine (mg)' }] as const;
const field = 'mt-1.5 w-full bg-raised border border-line px-3 py-2.5 text-base font-bold text-ink focus:outline-none focus:ring-2 focus:ring-brand';

const whole = (n: number | null) => (n == null ? null : Math.round(n));

/** Fix a logged food: its amount, numbers, meal or day. */
export default function EditFood({ food, onSave, onDelete, onClose }: Props) {
  const [draft, setDraft] = useState(food);
  const valid = draft.name.trim() !== '' && draft.date !== '' && NUTRIENTS.every(n => Number.isFinite(draft[n.key]) && draft[n.key] >= 0 && draft[n.key] <= 9999)
    && EXTRAS.every(n => draft[n.key] == null || (draft[n.key]! >= 0 && draft[n.key]! <= 99999))
    && (draft.serving_grams === null || draft.serving_grams > 0);

  // Always worked out from the saved food, so changing the amount back gives the old numbers back.
  const resize = (factor: number) => setDraft(d => ({ ...scaleFood(food, factor), name: d.name, meal_type: d.meal_type, date: d.date }));

  return (
    <Dialog title="Edit food" onClose={onClose}>
      <form onSubmit={e => { e.preventDefault(); if (valid) onSave({ ...draft, name: draft.name.trim(), calories: Math.round(draft.calories), sodium_mg: whole(draft.sodium_mg), caffeine_mg: whole(draft.caffeine_mg) }); }} className="space-y-5">
        <label className="block text-sm font-bold text-muted">Name
          <input value={draft.name} maxLength={200} onChange={e => setDraft({ ...draft, name: e.target.value })} className={field} />
        </label>

        <div>
          <p className="mb-1.5 text-sm font-bold text-muted">How much of it?</p>
          <div className="flex gap-2">
            {PORTIONS.map(p => (
              <button key={p.label} type="button" onClick={() => resize(p.factor)} className="flex-1 bg-raised py-2.5 text-base font-black text-ink hover:bg-line hover:text-brand">{p.label}</button>
            ))}
            {food.serving_grams !== null && food.serving_grams > 0 && (
              <label className="flex flex-[1.6] items-center gap-2 border border-line bg-raised px-3 text-sm font-bold text-muted">
                <input type="number" min="1" max="5000" aria-label="Amount in grams" value={draft.serving_grams || ''}
                  onChange={e => resize((Number(e.target.value) || 0) / food.serving_grams!)} className="w-full bg-transparent py-2.5 text-base font-bold text-ink focus:outline-none" />g
              </label>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {NUTRIENTS.map(n => (
            <label key={n.key} className={`${n.key === 'calories' ? 'body-number ' : ''}block text-sm font-bold text-muted`}>{n.label}
              <input type="number" min="0" max="9999" step="any" value={draft[n.key]} onChange={e => setDraft({ ...draft, [n.key]: Number(e.target.value) })} className={field} />
            </label>
          ))}
        </div>

        <details>
          <summary className="cursor-pointer text-sm font-bold text-brand">Sugar, sodium and caffeine</summary>
          <div className="mt-3 grid grid-cols-3 gap-3">
            {EXTRAS.map(n => (
              <label key={n.key} className="flex flex-col justify-between text-sm font-bold text-muted">{n.label}
                <input type="number" min="0" max="99999" step="any" placeholder="?" value={draft[n.key] ?? ''}
                  onChange={e => setDraft({ ...draft, [n.key]: e.target.value === '' ? null : Number(e.target.value) })} className={field} />
              </label>
            ))}
          </div>
        </details>

        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-bold text-muted">Meal
            <select value={draft.meal_type} onChange={e => setDraft({ ...draft, meal_type: e.target.value as FoodEntry['meal_type'] })} className={field}>
              {MEALS.map(m => <option key={m.key} value={m.key}>{m.label}</option>)}
            </select>
          </label>
          <label className="block text-sm font-bold text-muted">Day
            <input type="date" max={formatDate(new Date())} value={draft.date} onChange={e => setDraft({ ...draft, date: e.target.value })} className={field} />
          </label>
        </div>

        <div className="flex gap-3">
          <button type="button" onClick={() => onDelete(food)} className="flex items-center gap-2 border border-line px-5 font-extrabold text-ink hover:border-red-500 hover:text-red-400">
            <Trash2 size={16} /> Delete
          </button>
          <button type="submit" disabled={!valid} className="flex-1 bg-brand py-3 font-extrabold text-black disabled:opacity-40">Save</button>
        </div>
      </form>
    </Dialog>
  );
}
