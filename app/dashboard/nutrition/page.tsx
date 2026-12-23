'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import FoodSearch from '@/components/nutrition/FoodSearch';
import BarcodeScanner from '@/components/nutrition/BarcodeScanner';
import CustomFood, { type CustomFoodEntry } from '@/components/nutrition/CustomFood';
import MealPlanner from '@/components/nutrition/MealPlanner';
import FastingTimer from '@/components/nutrition/FastingTimer';
import CaloriesDonut from '@/components/nutrition/CaloriesDonut';
import MacroBar from '@/components/nutrition/MacroBar';
import MealFoodDiary from '@/components/nutrition/MealFoodDiary';
import { Search, Camera, ChefHat, Calendar, Clock, Plus, Zap, Flame } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils/calculations';
import { useHealthSummary } from '@/lib/useHealthSummary';

interface FoodEntry {
  id?: string;
  name: string;
  calories: number;
  protein: number;
  carbs: number;
  fat: number;
  serving_grams: number | null;
  meal_type: 'breakfast' | 'lunch' | 'dinner' | 'snack';
}

export default function NutritionPage() {
  const { summary } = useHealthSummary();
  const CALORIE_GOAL = summary?.goals.calories ?? 2000;
  const PROTEIN_GOAL = summary?.goals.protein ?? 100;
  // Whatever protein leaves over is split evenly between carbs (4 kcal/g) and fat (9 kcal/g).
  const remainingCalories = Math.max(CALORIE_GOAL - PROTEIN_GOAL * 4, 0);
  const CARBS_GOAL = Math.round(remainingCalories / 2 / 4) || 1;
  const FAT_GOAL = Math.round(remainingCalories / 2 / 9) || 1;
  const water = summary?.hydration.todayMl ?? 0;
  const waterGoal = summary?.goals.water ?? 2000;
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [view, setView] = useState<'log' | 'search' | 'planner' | 'fasting'>('log');
  const [showScanner, setShowScanner] = useState(false);
  const [showCustomFood, setShowCustomFood] = useState(false);
  const [scannedFood, setScannedFood] = useState<any>(null);
  const [userAllergies, setUserAllergies] = useState<string[]>([]);
  const [todaysFoods, setTodaysFoods] = useState<FoodEntry[]>([]);
  const [selectedMealType, setSelectedMealType] = useState<FoodEntry['meal_type']>('breakfast');

  const [dailyTotals, setDailyTotals] = useState({ calories: 0, protein: 0, carbs: 0, fat: 0 });

  useEffect(() => {
    loadUserAllergies();
    loadTodaysFoods();
  }, []);

  useEffect(() => {
    const totals = todaysFoods.reduce(
      (acc, food) => ({
        calories: acc.calories + food.calories,
        protein: acc.protein + food.protein,
        carbs: acc.carbs + food.carbs,
        fat: acc.fat + food.fat,
      }),
      { calories: 0, protein: 0, carbs: 0, fat: 0 }
    );
    const round = (n: number) => Math.round(n * 10) / 10;
    setDailyTotals({ calories: totals.calories, protein: round(totals.protein), carbs: round(totals.carbs), fat: round(totals.fat) });
  }, [todaysFoods]);

  const loadUserAllergies = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from('nutrition_settings').select('allergies').eq('user_id', user.id).single();
      if (data?.allergies) setUserAllergies(data.allergies);
    } catch {}
  };

  const loadTodaysFoods = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const today = formatDate(new Date());
      const { data } = await supabase.from('food_entries').select('*').eq('user_id', user.id).eq('date', today).order('created_at', { ascending: true });
      if (data) setTodaysFoods(data);
    } catch {}
  };

  const handleFoodSelect = (food: any, servingGrams: number) => {
    const factor = servingGrams / 100;
    return logFood({
      name: food.name,
      calories: Math.round(food.nutrition.calories * factor),
      protein: Math.round(food.nutrition.protein * factor * 10) / 10,
      carbs: Math.round(food.nutrition.carbs * factor * 10) / 10,
      fat: Math.round(food.nutrition.fat * factor * 10) / 10,
      serving_grams: servingGrams,
      meal_type: selectedMealType,
    });
  };

  // A scanned product opens in the search view, so allergens are checked and the amount can be set.
  const handleScan = (food: any) => {
    setShowScanner(false);
    setScannedFood(food);
    setView('search');
  };

  const logFood = async (entry: FoodEntry) => {
    setLoading(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');
      const { error } = await supabase.from('food_entries').insert({ user_id: user.id, date: formatDate(new Date()), ...entry });
      if (error) throw error;
      setTodaysFoods(prev => [...prev, entry]);
      setView('log');
      setScannedFood(null);
      setShowCustomFood(false);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch {
      alert('Failed to add food. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const groupFoodsByMeal = () =>
    todaysFoods.reduce((acc, food) => {
      if (!acc[food.meal_type]) acc[food.meal_type] = [];
      acc[food.meal_type].push(food);
      return acc;
    }, {} as Record<string, FoodEntry[]>);

  const caloriesLeft = Math.max(0, CALORIE_GOAL - dailyTotals.calories);
  const activeMinutes = summary?.fitness.minutes ?? 0;

  // ── Search view ──────────────────────────────────────────────────────────
  if (view === 'search') {
    return (
      <DashboardLayout>
        <div className="stagger max-w-3xl mx-auto">
          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-4xl md:text-5xl font-display text-ink">Search Foods</h1>
              <p className="text-sm text-muted mt-0.5">Find and log what you ate</p>
            </div>
            <button onClick={() => { setScannedFood(null); setView('log'); }} className="px-4 py-2 bg-raised hover:bg-line text-ink font-semibold text-sm transition-colors">
              ← Back
            </button>
          </div>

          {/* Meal type selector */}
          <div className="bg-surface border border-line p-4 mb-5">
            <p className="text-xs font-bold text-muted uppercase tracking-widest mb-3">Adding to</p>
            <div className="flex gap-2 flex-wrap">
              {(['breakfast', 'lunch', 'dinner', 'snack'] as const).map((meal) => {
                const colors: Record<string, string> = {
                  breakfast: 'bg-warn text-black',
                  lunch: 'bg-brand text-black',
                  dinner: 'bg-brand text-black',
                  snack: 'bg-brand text-black',
                };
                const icons: Record<string, string> = { breakfast: '🍳', lunch: '🥗', dinner: '🍽️', snack: '🍎' };
                return (
                  <button
                    key={meal}
                    onClick={() => setSelectedMealType(meal)}
                    className={`px-4 py-2 font-semibold text-sm transition-all ${
                      selectedMealType === meal ? colors[meal] + ' scale-105' : 'bg-raised text-muted hover:bg-line'
                    }`}
                  >
                    {icons[meal]} {meal.charAt(0).toUpperCase() + meal.slice(1)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="bg-surface border border-line p-5">
            <FoodSearch key={scannedFood?.id} initialFood={scannedFood} onSelectFood={handleFoodSelect} userAllergies={userAllergies} />
          </div>

          {showScanner && (
            <BarcodeScanner onScanSuccess={handleScan} onClose={() => setShowScanner(false)} />
          )}
        </div>
      </DashboardLayout>
    );
  }

  // ── Planner view ─────────────────────────────────────────────────────────
  if (view === 'planner') {
    return (
      <DashboardLayout>
        <div className="stagger max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-4xl md:text-5xl font-display text-ink">Meal Planner</h1>
            <button onClick={() => setView('log')} className="px-4 py-2 bg-raised hover:bg-line text-ink font-semibold text-sm transition-colors">
              ← Back
            </button>
          </div>
          <MealPlanner onLogMeal={meal => logFood({ name: meal.name, calories: meal.calories, protein: meal.protein, carbs: meal.carbs, fat: meal.fat, serving_grams: null, meal_type: meal.meal_type })} />
        </div>
      </DashboardLayout>
    );
  }

  // ── Fasting view ─────────────────────────────────────────────────────────
  if (view === 'fasting') {
    return (
      <DashboardLayout>
        <div className="stagger max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-4xl md:text-5xl font-display text-ink">Fasting Timer</h1>
            <button onClick={() => setView('log')} className="px-4 py-2 bg-raised hover:bg-line text-ink font-semibold text-sm transition-colors">
              ← Back
            </button>
          </div>
          <FastingTimer />
        </div>
      </DashboardLayout>
    );
  }

  // ── Main log view ─────────────────────────────────────────────────────────
  const mealsByType = groupFoodsByMeal();

  return (
    <DashboardLayout>
      <div className="stagger">
        {/* Page title */}
        <div className="mb-6">
          <h1 className="text-4xl md:text-5xl font-display text-ink">Nutrition Tracker</h1>
          <p className="text-sm text-muted mt-0.5">Let's keep your diet on track today 🥗</p>
        </div>

        {success && (
          <div className="mb-5 px-4 py-3 bg-brand/10 border border-brand/40 text-brand font-semibold text-sm animate-fade-in">
            ✅ Food logged successfully!
          </div>
        )}

        {/* ── Quick action buttons ── */}
        <div className="flex flex-wrap gap-2 mb-6">
          {[
            { label: 'Search Foods', icon: Search, color: 'bg-brand hover:bg-brand-dark text-black', action: () => setView('search') },
            { label: 'Scan Barcode', icon: Camera, color: 'bg-brand hover:bg-brand-dark text-black', action: () => setShowScanner(true) },
            { label: 'Add Your Own', icon: ChefHat, color: 'bg-surface hover:bg-line text-ink border border-line', action: () => setShowCustomFood(true) },
            { label: 'Meal Planner', icon: Calendar, color: 'bg-surface hover:bg-line text-ink border border-line', action: () => setView('planner') },
            { label: 'Fasting Timer', icon: Clock, color: 'bg-surface hover:bg-line text-ink border border-line', action: () => setView('fasting') },
          ].map(({ label, icon: Icon, color, action }) => (
            <button key={label} onClick={action} className={`flex items-center gap-2 px-4 py-2.5 font-semibold text-sm transition-all ${color}`}>
              <Icon size={15} />
              {label}
            </button>
          ))}
        </div>

        {/* ── Main grid ── */}
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">

          {/* ── Left column: stats + macros ── */}
          <div className="xl:col-span-2 space-y-5">

            {/* Stat cards row */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Calories Eaten', value: dailyTotals.calories, unit: 'kcal', color: 'text-brand', bg: 'bg-brand/10', icon: Flame },
                { label: 'Calories Left', value: caloriesLeft, unit: 'kcal', color: 'text-brand', bg: 'bg-brand/10', icon: Zap },
                { label: 'Protein', value: dailyTotals.protein, unit: 'g', color: 'text-brand', bg: 'bg-brand/10', icon: null },
                { label: 'Active this week', value: activeMinutes, unit: 'min', color: 'text-warn', bg: 'bg-warn/10', icon: null },
              ].map((s, i) => (
                <div key={i} className="bg-surface border border-line p-4">
                  <p className="text-xs font-semibold text-muted mb-2">{s.label}</p>
                  <div className={`text-2xl font-black ${s.color}`}>
                    {s.value}
                    <span className="text-sm font-bold ml-1 text-muted">{s.unit}</span>
                  </div>
                  {/* Mini progress bar */}
                  <div className="mt-3 h-1.5 bg-raised overflow-hidden">
                    <div
                      className={`h-full transition-all duration-700 ${
                        i === 0 ? 'bg-brand' : i === 1 ? 'bg-green-400' : i === 2 ? 'bg-brand' : 'bg-warn'
                      }`}
                      style={{ width: `${Math.min(100, i === 0 ? (dailyTotals.calories / CALORIE_GOAL) * 100 : i === 1 ? (caloriesLeft / CALORIE_GOAL) * 100 : i === 2 ? (dailyTotals.protein / PROTEIN_GOAL) * 100 : (activeMinutes / 150) * 100)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Calories donut + macros */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {/* Donut */}
              <div className="bg-surface border border-line p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-ink">Calories Intake</h2>
                  <span className="text-xs text-muted font-semibold">Today</span>
                </div>
                <CaloriesDonut eaten={dailyTotals.calories} goal={CALORIE_GOAL} />
              </div>

              {/* Macros */}
              <div className="bg-surface border border-line p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-ink">Macronutrients</h2>
                  <span className="text-xs text-muted font-semibold">Daily goals</span>
                </div>
                <div className="space-y-4">
                  <MacroBar label="Carbohydrates" value={dailyTotals.carbs} goal={CARBS_GOAL} unit="g" color="bg-brand" />
                  <MacroBar label="Proteins" value={dailyTotals.protein} goal={PROTEIN_GOAL} unit="g" color="bg-green-400" />
                  <MacroBar label="Fats" value={dailyTotals.fat} goal={FAT_GOAL} unit="g" color="bg-warn" />
                </div>
              </div>
            </div>

            {/* Meal food diary */}
            <div className="bg-surface border border-line p-6">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-ink">Food Diary</h2>
                <button
                  onClick={() => setView('search')}
                  className="flex items-center gap-1.5 px-3 py-1.5 bg-brand hover:bg-brand-dark text-black text-xs font-bold transition-colors"
                >
                  <Plus size={13} /> Add Food
                </button>
              </div>
              <MealFoodDiary mealsByType={mealsByType} onAddToMeal={(meal) => { setSelectedMealType(meal); setView('search'); }} />
            </div>
          </div>

          {/* ── Right column: full-day meal list ── */}
          <div className="space-y-5">
            {/* Date strip */}
            <div className="bg-surface border border-line p-4">
              <div className="flex items-center justify-between mb-3">
                <span className="font-black text-ink text-sm">
                  {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </span>
                <div className="flex gap-1">
                  <button className="w-6 h-6 bg-raised hover:bg-line flex items-center justify-center text-muted text-xs transition-colors">‹</button>
                  <button className="w-6 h-6 bg-raised hover:bg-line flex items-center justify-center text-muted text-xs transition-colors">›</button>
                </div>
              </div>
              <div className="grid grid-cols-7 gap-1 text-center">
                {['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'].map((d, i) => (
                  <div key={d} className="text-[11px] font-semibold text-muted mb-1">{d}</div>
                ))}
                {Array.from({ length: 7 }, (_, i) => {
                  const today = new Date();
                  const dayOfWeek = today.getDay();
                  const monday = new Date(today);
                  monday.setDate(today.getDate() - ((dayOfWeek + 6) % 7));
                  const d = new Date(monday);
                  d.setDate(monday.getDate() + i);
                  const isToday = d.toDateString() === today.toDateString();
                  return (
                    <button key={i} className={`w-full aspect-square text-xs font-bold transition-all ${isToday ? 'bg-brand text-black' : 'text-muted hover:bg-line'}`}>
                      {d.getDate()}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Meal accordion list */}
            <div className="bg-surface border border-line p-4">
              <h2 className="text-ink mb-4">Today's Meals</h2>
              <MealAccordion mealsByType={mealsByType} onAddToMeal={(meal) => { setSelectedMealType(meal); setView('search'); }} />
            </div>

            {/* Water intake card */}
            <div className="bg-surface border border-line p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-ink text-lg">Water Intake</h2>
                <span className="text-xs text-muted">Goal: {(waterGoal / 1000).toFixed(1)}L</span>
              </div>
              <div className="h-3 bg-raised overflow-hidden mb-2">
                <div className="h-full bg-brand transition-all duration-700 bar-grow" style={{ width: `${Math.min((water / waterGoal) * 100, 100)}%` }} />
              </div>
              <div className="flex justify-between text-xs font-semibold">
                <span className="text-brand">{(water / 1000).toFixed(1)}L consumed</span>
                <span className="text-muted">{(Math.max(waterGoal - water, 0) / 1000).toFixed(1)}L left</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {showScanner && (
        <BarcodeScanner onScanSuccess={handleScan} onClose={() => setShowScanner(false)} />
      )}
      {showCustomFood && (
        <CustomFood mealType={selectedMealType} onAdd={(f: CustomFoodEntry) => logFood({ ...f, serving_grams: null, meal_type: selectedMealType })} onClose={() => setShowCustomFood(false)} />
      )}
    </DashboardLayout>
  );
}

// ── Meal accordion (right sidebar) ───────────────────────────────────────────
function MealAccordion({ mealsByType, onAddToMeal }: { mealsByType: Record<string, any[]>; onAddToMeal: (meal: any) => void }) {
  const [open, setOpen] = useState<string | null>('breakfast');

  const meals = [
    { key: 'breakfast', label: 'Breakfast', color: 'bg-warn', textColor: 'text-warn', lightBg: 'bg-warn/10' },
    { key: 'lunch', label: 'Lunch', color: 'bg-brand', textColor: 'text-brand', lightBg: 'bg-brand/10' },
    { key: 'snack', label: 'Snack', color: 'bg-brand', textColor: 'text-brand', lightBg: 'bg-brand/10' },
    { key: 'dinner', label: 'Dinner', color: 'bg-brand', textColor: 'text-brand', lightBg: 'bg-brand/10' },
  ];

  return (
    <div className="space-y-2">
      {meals.map(({ key, label, color, textColor, lightBg }) => {
        const foods = mealsByType[key] || [];
        const totalCal = foods.reduce((s: number, f: any) => s + f.calories, 0);
        const isOpen = open === key;

        return (
          <div key={key} className="overflow-hidden border border-line">
            <button
              onClick={() => setOpen(isOpen ? null : key)}
              className={`w-full flex items-center justify-between px-3 py-2.5 transition-colors ${isOpen ? lightBg : 'bg-raised hover:bg-line'}`}
            >
              <div className="flex items-center gap-2">
                <div className={`w-2 h-2 rounded-full ${color}`} />
                <span className="font-bold text-sm text-ink">{label}</span>
              </div>
              <div className="flex items-center gap-2">
                {totalCal > 0 && (
                  <span className={`text-xs font-bold px-2 py-0.5 ${lightBg} ${textColor}`}>
                    {totalCal} kcal
                  </span>
                )}
                <span className="text-muted text-xs">{isOpen ? '▲' : '▼'}</span>
              </div>
            </button>

            {isOpen && (
              <div className="bg-surface px-3 pb-3 pt-1 space-y-2">
                {foods.length === 0 ? (
                  <p className="text-xs text-muted py-2 text-center">No foods logged yet</p>
                ) : (
                  foods.map((food: any, i: number) => (
                    <div key={i} className="flex items-center gap-3 py-1.5 border-b border-line last:border-0">
                      <div className="w-9 h-9 bg-raised flex items-center justify-center text-base flex-shrink-0">
                        {key === 'breakfast' ? '🍳' : key === 'lunch' ? '🥗' : key === 'snack' ? '🍎' : '🍽️'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-bold text-ink truncate">{food.name}</p>
                        <div className="flex gap-2 text-[11px] text-muted font-medium mt-0.5">
                          <span>C {food.carbs}g</span>
                          <span>P {food.protein}g</span>
                          <span>F {food.fat}g</span>
                        </div>
                      </div>
                      <span className="text-xs font-black text-ink flex-shrink-0">{food.calories}</span>
                    </div>
                  ))
                )}
                <button
                  onClick={() => onAddToMeal(key as any)}
                  className="w-full mt-1 py-1.5 border border-dashed border-line text-xs font-semibold text-muted hover:border-brand/40 hover:text-brand transition-colors"
                >
                  + Add food
                </button>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
