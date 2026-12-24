'use client';

import { useState } from 'react';
import { ChefHat, X } from 'lucide-react';

export interface CustomFoodEntry {
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
}

interface Props {
  mealType: string;
  onAdd: (food: CustomFoodEntry) => void;
  onClose: () => void;
}

const NUTRIENTS = [
  { key: 'calories', label: 'Calories' },
  { key: 'protein', label: 'Protein (g)' },
  { key: 'carbs', label: 'Carbs (g)' },
  { key: 'fat', label: 'Fat (g)' },
] as const;

const inputClass = 'w-full px-4 py-2.5 bg-raised border border-line text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-brand';

/** For home cooking: type the totals for the whole recipe and log the servings you ate. */
export default function CustomFood({ mealType, onAdd, onClose }: Props) {
  const [name, setName] = useState('');
  const [totals, setTotals] = useState({ calories: '', protein: '', carbs: '', fat: '' });
  const [servings, setServings] = useState('1');
  const [eaten, setEaten] = useState('1');

  const share = Number(eaten) / Number(servings);
  const valid = name.trim() !== '' && Object.values(totals).some(v => v !== '') && Number.isFinite(share) && share > 0;
  const eatenAmount = (key: keyof typeof totals) => Math.round((Number(totals[key]) || 0) * share * 10) / 10;
  const eatenCalories = Math.round(totals.calories === ''
    ? eatenAmount('protein') * 4 + eatenAmount('carbs') * 4 + eatenAmount('fat') * 9
    : eatenAmount('calories'));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) return;
    onAdd({
      name: name.trim(),
      calories: eatenCalories,
      protein: eatenAmount('protein'),
      carbs: eatenAmount('carbs'),
      fat: eatenAmount('fat'),
    });
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <form onSubmit={handleSubmit} className="bg-surface max-w-lg w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-6 py-5 border-b border-line">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 bg-brand/10 flex items-center justify-center">
              <ChefHat className="w-5 h-5 text-brand" />
            </div>
            <h2 className="text-ink">Add your own meal</h2>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="w-8 h-8 bg-raised hover:bg-line flex items-center justify-center transition-colors">
            <X size={16} className="text-muted" />
          </button>
        </div>

        <div className="p-6 space-y-4">
          <label className="block text-xs font-bold text-muted">Name
            <input value={name} onChange={e => setName(e.target.value)} maxLength={200} placeholder="e.g. Chicken curry" className={`${inputClass} mt-1.5`} />
          </label>

          <p className="text-xs text-muted">Enter the totals for the whole recipe. Without calories, we work them out from protein, carbs and fat.</p>
          <div className="grid grid-cols-2 gap-3">
            {NUTRIENTS.map(n => (
              <label key={n.key} className={`${n.key === 'calories' ? 'body-number ' : ''}block text-xs font-bold text-muted`}>{n.label}
                <input type="number" min="0" max="9999" step="any" value={totals[n.key]}
                  onChange={e => setTotals({ ...totals, [n.key]: e.target.value })} className={`${inputClass} mt-1.5`} />
              </label>
            ))}
            <label className="block text-xs font-bold text-muted">Servings it makes
              <input type="number" min="0.5" max="100" step="0.5" value={servings} onChange={e => setServings(e.target.value)} className={`${inputClass} mt-1.5`} />
            </label>
            <label className="block text-xs font-bold text-muted">Servings you ate
              <input type="number" min="0.5" max="100" step="0.5" value={eaten} onChange={e => setEaten(e.target.value)} className={`${inputClass} mt-1.5`} />
            </label>
          </div>

          {valid && (
            <p className="body-number p-3 bg-brand/10 text-sm font-semibold text-brand">
              This adds {eatenCalories} kcal to {mealType}.
            </p>
          )}

          <button type="submit" disabled={!valid}
            className="w-full py-3 bg-brand hover:bg-brand-dark disabled:bg-raised disabled:text-muted text-black font-black text-sm transition-colors">
            Add to {mealType}
          </button>
        </div>
      </form>
    </div>
  );
}
