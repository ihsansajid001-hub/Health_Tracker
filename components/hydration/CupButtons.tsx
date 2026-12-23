'use client';

import { Coffee, CupSoda, Droplet, Leaf, Milk } from 'lucide-react';
import type { Cup, DrinkType } from '@/lib/water';

const ICONS = { water: Droplet, tea: Leaf, coffee: Coffee, juice: CupSoda, milk: Milk };

export function DrinkIcon({ type, size = 18 }: { type: DrinkType; size?: number }) {
  const Icon = ICONS[type] ?? Droplet;
  return <Icon size={size} />;
}

/** One tap logs a drink. */
export default function CupButtons({ cups, disabled, onDrink }: { cups: Cup[]; disabled: boolean; onDrink: (cup: Cup) => void }) {
  return (
    <div className="grid grid-cols-2 gap-2">
      {cups.map(cup => (
        <button key={cup.id} onClick={() => onDrink(cup)} disabled={disabled} aria-label={`Add ${cup.name}, ${cup.amount} ml`}
          className="group flex items-center gap-3 border border-line bg-raised px-3 py-2.5 text-left hover:border-brand hover:bg-line disabled:opacity-50">
          <span className="text-brand transition-transform group-hover:scale-110"><DrinkIcon type={cup.type} /></span>
          <span className="min-w-0">
            <span className="block truncate text-sm font-extrabold text-ink">{cup.name}</span>
            <span className="block text-xs font-bold text-muted">+{cup.amount} ml</span>
          </span>
        </button>
      ))}
    </div>
  );
}
