'use client';

import { useState, useEffect, useRef } from 'react';
import { Search, Loader2, Package, AlertTriangle, ChevronLeft, History } from 'lucide-react';
import { OpenFoodFactsAPI, SERVING_SIZES } from '@/lib/api/openfoodfacts';
import { searchPastFoods, type FoodEntry, type Meal } from '@/lib/foodDiary';

interface FoodItem {
  id: string;
  name: string;
  brand: string;
  image: string;
  category: string;
  nutrition: {
    calories: number;
    protein: number;
    carbs: number;
    fat: number;
    fiber: number | null; // empty when the database does not know
    sugar: number | null;
    sodium: number | null;
    caffeine: number | null;
  };
  allergens: string[];
  servingSize: number;
}

interface FoodSearchProps {
  onSelectFood: (food: FoodItem, servingGrams: number) => void;
  userAllergies?: string[];
  initialFood?: FoodItem | null; // opens straight on this food, used after a barcode scan
  meal: Meal;
  pastFoods: FoodEntry[]; // your own foods come up while you type, before the database answers
  onSelectPast: (food: FoodEntry) => void;
}

export default function FoodSearch({ onSelectFood, userAllergies = [], initialFood = null, meal, pastFoods, onSelectPast }: FoodSearchProps) {
  const [query, setQuery] = useState('');
  const [foods, setFoods] = useState<FoodItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedFood, setSelectedFood] = useState<FoodItem | null>(initialFood);
  const [servingGrams, setServingGrams] = useState(initialFood?.servingSize ?? 100);
  const [showNutrition, setShowNutrition] = useState(initialFood !== null);
  const [error, setError] = useState('');
  const searchTimeoutRef = useRef<NodeJS.Timeout>();

  useEffect(() => {
    if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current);
    if (query.length >= 2) {
      searchTimeoutRef.current = setTimeout(() => searchFoods(query), 500);
    } else {
      setFoods([]);
    }
    return () => { if (searchTimeoutRef.current) clearTimeout(searchTimeoutRef.current); };
  }, [query]);

  const searchFoods = async (q: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/nutrition/search?q=${encodeURIComponent(q)}&pageSize=10`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setFoods(data.products);
    } catch {
      setFoods([]);
      setError('The food database did not answer. Please try again, or add your own meal instead.');
    } finally {
      setLoading(false);
    }
  };

  const handleFoodSelect = (food: FoodItem) => {
    setSelectedFood(food);
    setServingGrams(food.servingSize);
    setShowNutrition(true);
  };

  const handleAddFood = () => {
    if (selectedFood) {
      onSelectFood(selectedFood, servingGrams);
      setSelectedFood(null);
      setShowNutrition(false);
      setQuery('');
      setFoods([]);
    }
  };

  const calcNutrition = (food: FoodItem, grams: number) => {
    const f = grams / 100;
    const amount = (per100: number | null, unit: string) => (per100 === null ? 'Not known' : `${unit === 'mg' ? Math.round(per100 * f) : Math.round(per100 * f * 10) / 10}${unit}`);
    return {
      calories: Math.round(food.nutrition.calories * f),
      protein: Math.round(food.nutrition.protein * f * 10) / 10,
      carbs: Math.round(food.nutrition.carbs * f * 10) / 10,
      fat: Math.round(food.nutrition.fat * f * 10) / 10,
      fiber: amount(food.nutrition.fiber, 'g'),
      sugar: amount(food.nutrition.sugar, 'g'),
      sodium: amount(food.nutrition.sodium, 'mg'),
      caffeine: amount(food.nutrition.caffeine, 'mg'),
    };
  };

  const checkAllergens = (food: FoodItem) =>
    OpenFoodFactsAPI.checkAllergens({ allergens_tags: food.allergens } as any, userAllergies);

  // ── Nutrition detail view ─────────────────────────────────────────────────
  if (showNutrition && selectedFood) {
    const nutrition = calcNutrition(selectedFood, servingGrams);
    const foundAllergens = checkAllergens(selectedFood);

    return (
      <div className="space-y-5">
        <button
          onClick={() => setShowNutrition(false)}
          className="flex items-center gap-1.5 text-sm font-semibold text-muted hover:text-brand transition-colors"
        >
          <ChevronLeft size={16} /> Back to search
        </button>

        {/* Allergen warning */}
        {foundAllergens.length > 0 && (
          <div className="flex items-start gap-3 p-4 bg-red-500/10 border border-red-500/40">
            <AlertTriangle className="w-5 h-5 text-red-400 flex-shrink-0 mt-0.5" />
            <div>
              <p className="font-bold text-red-400 text-sm">Allergen Alert</p>
              <p className="text-red-400 text-sm mt-0.5">Contains: {foundAllergens.join(', ')}</p>
            </div>
          </div>
        )}

        {userAllergies.length > 0 && foundAllergens.length === 0 && (
          <p className="p-3 bg-warn/10 border border-warn/40 text-xs font-semibold text-warn">
            No match with your allergies was found, but this database can be incomplete. Always check the label.
          </p>
        )}

        {/* Food card */}
        <div className="flex items-center gap-4 p-4 bg-brand/10 border border-brand/40">
          {selectedFood.image ? (
            <img src={selectedFood.image} alt={selectedFood.name} className="w-14 h-14 object-cover flex-shrink-0" />
          ) : (
            <div className="w-14 h-14 bg-brand/10 flex items-center justify-center flex-shrink-0">
              <Package className="w-7 h-7 text-brand" />
            </div>
          )}
          <div>
            <p className="font-black text-ink">{selectedFood.name}</p>
            {selectedFood.brand && <p className="text-sm text-muted">{selectedFood.brand}</p>}
            <p className="text-xs text-muted mt-0.5">{selectedFood.category}</p>
          </div>
        </div>

        {/* Serving size */}
        <div>
          <p className="text-sm font-bold text-ink mb-2">Serving Size</p>
          <div className="grid grid-cols-3 gap-2 mb-3">
            {SERVING_SIZES.slice(0, 6).map((size) => (
              <button
                key={size.grams}
                onClick={() => setServingGrams(size.grams)}
                className={`py-2 text-xs font-bold border transition-all ${
                  servingGrams === size.grams
                    ? 'border-brand bg-brand/10 text-brand'
                    : 'border-line text-muted hover:border-brand/40'
                }`}
              >
                {size.label}
              </button>
            ))}
          </div>
          <div className="flex items-center gap-2">
            <input
              type="number"
              value={servingGrams}
              onChange={(e) => setServingGrams(parseInt(e.target.value) || 0)}
              className="flex-1 px-4 py-2.5 border border-line text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-brand"
              min="1" max="1000"
            />
            <span className="text-sm text-muted font-semibold">grams</span>
          </div>
        </div>

        {/* Nutrition facts */}
        <div className="bg-raised p-4">
          <p className="font-black text-ink mb-3 text-sm">Nutrition Facts ({servingGrams}g)</p>
          <div className="grid grid-cols-2 gap-x-6 gap-y-2">
            {[
              { label: 'Calories', value: `${nutrition.calories}`, color: 'text-brand' },
              { label: 'Protein', value: `${nutrition.protein}g`, color: 'text-brand' },
              { label: 'Carbs', value: `${nutrition.carbs}g`, color: 'text-warn' },
              { label: 'Fat', value: `${nutrition.fat}g`, color: 'text-brand' },
              { label: 'Fiber', value: nutrition.fiber, color: 'text-green-400' },
              { label: 'Sugar', value: nutrition.sugar, color: 'text-brand' },
              { label: 'Sodium', value: nutrition.sodium, color: 'text-muted' },
              { label: 'Caffeine', value: nutrition.caffeine, color: 'text-muted' },
            ].map(({ label, value, color }) => (
              <div key={label} className={`${label === 'Calories' ? 'body-number ' : ''}flex justify-between items-center py-1 border-b border-line last:border-0`}>
                <span className="text-xs text-muted font-semibold">{label}</span>
                <span className={`text-xs font-black ${color}`}>{value}</span>
              </div>
            ))}
          </div>
        </div>

        <button
          onClick={handleAddFood}
          disabled={foundAllergens.length > 0 || servingGrams < 1}
          className={`w-full py-3.5 font-black text-sm transition-all ${
            foundAllergens.length > 0
              ? 'bg-raised text-muted cursor-not-allowed'
              : 'bg-brand hover:bg-brand-dark text-black'
          }`}
        >
          {foundAllergens.length > 0 ? 'Cannot Add — Contains Allergens' : 'Add to Meal'}
        </button>
      </div>
    );
  }

  // ── Search view ───────────────────────────────────────────────────────────
  const past = searchPastFoods(pastFoods, query, meal);

  return (
    <div className="space-y-4">
      {/* Search input */}
      <div className="relative">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted w-4 h-4" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search foods, like apple or chicken breast"
          aria-label="Search foods"
          autoFocus
          className="w-full pl-11 pr-4 py-3 border border-line text-sm font-medium text-ink placeholder-faint focus:outline-none focus:ring-2 focus:ring-brand focus:border-transparent bg-raised"
        />
        {loading && <Loader2 className="absolute right-4 top-1/2 -translate-y-1/2 text-brand w-4 h-4 animate-spin" />}
      </div>

      {query.length > 0 && query.length < 2 && (
        <p className="text-xs text-muted font-semibold px-1">Type at least 2 characters…</p>
      )}

      {past.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-bold text-muted">You logged these before</p>
          <div className="space-y-2">
            {past.map(food => (
              <button key={food.id} onClick={() => onSelectPast(food)}
                className="flex w-full items-center gap-3 border border-line bg-raised p-3 text-left hover:border-brand hover:text-brand">
                <History size={18} className="flex-shrink-0 text-brand" />
                <span className="min-w-0 flex-1 truncate text-sm font-bold">{food.name}{food.serving_grams ? `, ${food.serving_grams} g` : ''}</span>
                <span className="body-number text-sm font-black">{food.calories} kcal</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Results */}
      {foods.length > 0 && (
        <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
          {foods.map((food) => {
            const allergens = checkAllergens(food);
            return (
              <button
                key={food.id}
                onClick={() => handleFoodSelect(food)}
                className="w-full flex items-center gap-3 p-3 bg-surface border border-line hover:border-brand/40 hover:bg-brand/10 text-left transition-all group"
              >
                {food.image ? (
                  <img src={food.image} alt={food.name} className="w-12 h-12 object-cover flex-shrink-0" />
                ) : (
                  <div className="w-12 h-12 bg-raised flex items-center justify-center flex-shrink-0">
                    <Package className="w-6 h-6 text-muted" />
                  </div>
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-bold text-sm text-ink truncate group-hover:text-brand">{food.name}</p>
                  {food.brand && <p className="text-xs text-muted truncate">{food.brand}</p>}
                  {allergens.length > 0 && (
                    <div className="flex items-center gap-1 mt-0.5">
                      <AlertTriangle className="w-3 h-3 text-red-400" />
                      <span className="text-[11px] text-red-400 font-semibold">{allergens.join(', ')}</span>
                    </div>
                  )}
                  <div className="flex gap-3 text-[11px] text-muted font-semibold mt-1">
                    <span>P {food.nutrition.protein}g</span>
                    <span>C {food.nutrition.carbs}g</span>
                    <span>F {food.nutrition.fat}g</span>
                  </div>
                </div>
                <div className="text-right flex-shrink-0">
                  <p className="body-number font-black text-brand text-sm">{food.nutrition.calories}</p>
                  <p className="body-number text-[11px] text-muted">kcal/100g</p>
                </div>
              </button>
            );
          })}
        </div>
      )}

      {error && <p role="alert" className="p-3 bg-red-500/10 border border-red-500/40 text-sm font-semibold text-red-400">{error}</p>}

      {query.length >= 2 && !loading && !error && foods.length === 0 && past.length === 0 && (
        <div className="text-center py-10">
          <Package className="w-10 h-10 text-faint mx-auto mb-3" />
          <p className="text-sm font-semibold text-muted">No results for "{query}"</p>
          <p className="text-xs text-muted mt-1">Try a different search term</p>
        </div>
      )}
    </div>
  );
}
