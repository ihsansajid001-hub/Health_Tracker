import { sumExtra, type Extra, type NewFood } from '@/lib/foodDiary';
import { caffeineInDrinks, type FoodLimits } from '@/lib/safety/foodLimits';
import type { Drink } from '@/lib/water';

const ROWS: { key: Extra; label: string; unit: string }[] = [
  { key: 'sugar', label: 'Sugar', unit: 'g' }, { key: 'sodium_mg', label: 'Sodium', unit: 'mg' }, { key: 'caffeine_mg', label: 'Caffeine', unit: 'mg' },
];

/** Sugar, sodium and caffeine of one day. It says openly when foods did not come with these numbers. */
export default function DayLimits({ foods, drinks, limits }: { foods: NewFood[]; drinks: Drink[]; limits: FoodLimits | null }) {
  const fromDrinks = caffeineInDrinks(drinks);

  return (
    <div className="card space-y-5 p-6">
      <h2 className="text-2xl text-ink">Sugar, sodium and caffeine</h2>
      {ROWS.map(({ key, label, unit }) => {
        const { total: inFood, unknown } = sumExtra(foods, key);
        const drunk = key === 'caffeine_mg' ? fromDrinks : 0;
        const total = Math.round((inFood + drunk) * 10) / 10;
        const nothingKnown = unknown > 0 && unknown === foods.length && drunk === 0;
        const limit = limits?.[key];
        return (
          <div key={key}>
            <div className="flex items-baseline justify-between gap-3">
              <span className="text-sm font-bold text-ink">{label}</span>
              <span className="text-sm font-bold text-muted">
                {nothingKnown ? 'Not known' : <><span className="text-base font-black text-ink">{total.toLocaleString()}</span>{limit ? ` of ${limit.toLocaleString()}` : ''} {unit}</>}
              </span>
            </div>
            {limit && (
              <div className="mt-1.5 h-2 overflow-hidden bg-raised">
                <div className={`h-full transition-all duration-700 ${total > limit ? 'bg-warn' : 'bg-brand'}`} style={{ width: `${Math.min(100, (total / limit) * 100)}%` }} />
              </div>
            )}
            {(unknown > 0 || drunk > 0 || (limit && total > limit)) && (
              <p className="mt-1 text-xs font-semibold text-muted">
                {[
                  limit && total > limit && (key === 'caffeine_mg' ? 'Above the usual limit. Better to have no more today.' : 'Above the usual limit for a day.'),
                  drunk > 0 && `About ${drunk} mg is from coffee and tea you logged as drinks.`,
                  unknown > 0 && `${unknown} of ${foods.length} ${foods.length === 1 ? 'food' : 'foods'} did not say.`,
                ].filter(Boolean).join(' ')}
              </p>
            )}
          </div>
        );
      })}
      <p className="text-xs text-muted">
        {limits ? 'Sugar counts all sugar, also from fruit and milk. Your doctor’s advice comes first.' : 'The usual limits are for adults, so you only see the amounts here.'}
      </p>
    </div>
  );
}
