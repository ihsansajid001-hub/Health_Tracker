'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { Calendar, Camera, ChefHat, Clock, Copy, Droplet, Search } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import BarcodeScanner from '@/components/nutrition/BarcodeScanner';
import CaloriesDonut from '@/components/nutrition/CaloriesDonut';
import CustomFood from '@/components/nutrition/CustomFood';
import DayLimits from '@/components/nutrition/DayLimits';
import EditFood from '@/components/nutrition/EditFood';
import FastingTimer from '@/components/nutrition/FastingTimer';
import FoodSearch from '@/components/nutrition/FoodSearch';
import MacroBar from '@/components/nutrition/MacroBar';
import MealFoodDiary from '@/components/nutrition/MealFoodDiary';
import MealPlanner from '@/components/nutrition/MealPlanner';
import SafetyNote from '@/components/safety/SafetyNote';
import CountUp from '@/components/ui/CountUp';
import DayStrip from '@/components/ui/DayStrip';
import { useToast } from '@/components/ui/Toast';
import { dayLabel, weekOf } from '@/lib/days';
import { MEALS, copyFoods, mealForHour, scaleFood, sumFoods, usualFoods, type FoodEntry, type Meal, type NewFood } from '@/lib/foodDiary';
import { foodLimits } from '@/lib/safety/foodLimits';
import { eatingNote } from '@/lib/safety/kindLimits';
import { supabase } from '@/lib/supabase/client';
import { useHealthSummary } from '@/lib/useHealthSummary';
import { formatDate } from '@/lib/utils/calculations';
import { useWater } from '@/lib/useWater';
import { removeDrink } from '@/lib/water';
import { addDays } from '@/services/healthSummary';

type View = 'log' | 'search' | 'planner' | 'fasting';
const TITLES = { search: 'Add food', planner: 'Meal planner', fasting: 'Fasting timer' };
const names = (foods: NewFood[]) => (foods.length === 1 ? foods[0].name : `${foods.length} foods`);

async function currentUserId() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not logged in');
  return user.id;
}

export default function NutritionPage() {
  const { summary } = useHealthSummary();
  const water = useWater();
  const { toast, say, complain } = useToast();
  const today = formatDate(new Date());

  const [day, setDay] = useState(today);
  const [meal, setMeal] = useState<Meal>(() => mealForHour(new Date().getHours()));
  const [entries, setEntries] = useState<FoodEntry[]>([]);
  const [loadedFrom, setLoadedFrom] = useState<string | null>(null);
  const [view, setView] = useState<View>('log');
  const [scanning, setScanning] = useState(false);
  const [addingOwn, setAddingOwn] = useState(false);
  const [editing, setEditing] = useState<FoodEntry | null>(null);
  const [scannedFood, setScannedFood] = useState<any>(null);
  const [allergies, setAllergies] = useState<string[]>([]);
  const [profile, setProfile] = useState<{ gender: string | null; age: number | null; medical_conditions: string[] | null } | null>(null);
  const [busy, setBusy] = useState(false);

  // Whatever protein leaves over is split evenly between carbs (4 kcal/g) and fat (9 kcal/g).
  const calorieGoal = summary?.goals.calories ?? 2000;
  const proteinGoal = summary?.goals.protein ?? 100;
  const otherCalories = Math.max(calorieGoal - proteinGoal * 4, 0);
  const carbsGoal = Math.round(otherCalories / 2 / 4) || 1;
  const fatGoal = Math.round(otherCalories / 2 / 9) || 1;

  /** Loads the days from `from` up to (not including) `before`. */
  const loadFoods = useCallback(async (from: string, before?: string) => {
    try {
      let query = supabase.from('food_entries').select('*').eq('user_id', await currentUserId()).gte('date', from);
      if (before) query = query.lte('date', addDays(before, -1));
      const { data, error } = await query.order('created_at', { ascending: true });
      if (error) throw error;
      setEntries(prev => [...prev.filter(e => !data.some(d => d.id === e.id)), ...data]);
      setLoadedFrom(from);
    } catch {
      complain('Your food diary could not be loaded');
    }
  }, [complain]);

  useEffect(() => {
    loadFoods(addDays(formatDate(new Date()), -30));
    currentUserId().then(async id => {
      const [settings, profile] = await Promise.all([
        supabase.from('nutrition_settings').select('allergies').eq('user_id', id).maybeSingle(),
        supabase.from('user_profiles').select('gender, age, medical_conditions').eq('user_id', id).maybeSingle(),
      ]);
      setAllergies(settings.data?.allergies ?? []);
      setProfile(profile.data);
    }).catch(() => {});
  }, [loadFoods]);

  const openDay = (date: string) => {
    setDay(date);
    const needed = addDays(weekOf(date)[0], -1); // one day more, for "same as the day before"
    if (loadedFrom && needed < loadedFrom) loadFoods(needed, loadedFrom);
  };

  // ── Every change can be undone ──
  const change = async (work: (userId: string) => Promise<void>) => {
    if (busy) return;
    setBusy(true);
    try { await work(await currentUserId()); } catch { complain('Not saved. Please try again.'); } finally { setBusy(false); }
  };

  const insert = async (userId: string, foods: (NewFood | FoodEntry)[]): Promise<FoodEntry[]> => {
    const { data, error } = await supabase.from('food_entries').insert(foods.map(f => ({ ...f, user_id: userId }))).select();
    if (error) throw error;
    setEntries(prev => [...prev, ...data]);
    return data;
  };

  const erase = async (userId: string, foods: FoodEntry[]) => {
    const ids = foods.map(f => f.id);
    const { error } = await supabase.from('food_entries').delete().eq('user_id', userId).in('id', ids);
    if (error) throw error;
    setEntries(prev => prev.filter(e => !ids.includes(e.id)));
  };

  const update = async (userId: string, { id, date, meal_type, name, calories, protein, carbs, fat, serving_grams, sugar, sodium_mg, caffeine_mg }: FoodEntry) => {
    const values = { date, meal_type, name, calories, protein, carbs, fat, serving_grams, sugar, sodium_mg, caffeine_mg };
    const { error } = await supabase.from('food_entries').update(values).eq('user_id', userId).eq('id', id);
    if (error) throw error;
    setEntries(prev => prev.map(e => (e.id === id ? { ...e, ...values } : e)));
  };

  const addFoods = (foods: NewFood[]) => change(async userId => {
    const added = await insert(userId, foods);
    setView('log');
    setScannedFood(null);
    setAddingOwn(false);
    say(`${names(added)} added`, () => change(id => erase(id, added)));
  });

  const deleteFood = (food: FoodEntry) => change(async userId => {
    await erase(userId, [food]);
    setEditing(null);
    say(`${food.name} deleted`, () => change(async id => { await insert(id, [food]); }));
  });

  const saveFood = (food: FoodEntry) => change(async userId => {
    const before = entries.find(e => e.id === food.id)!;
    await update(userId, food);
    setEditing(null);
    say(`${food.name} changed`, () => change(id => update(id, before)));
  });

  const addWater = async () => {
    const drink = await water.drink(day, 'water', 250);
    if (drink) say('250 ml of water added', () => water.change(day, d => removeDrink(d, drink.id)));
    else complain('Not saved. Please try again.');
  };

  const foods = useMemo(() => entries.filter(e => e.date === day), [entries, day]);
  const dayBefore = useMemo(() => entries.filter(e => e.date === addDays(day, -1)), [entries, day]);
  const usual = useMemo(() => usualFoods(entries, meal), [entries, meal]);
  const loggedDays = useMemo(() => new Set(entries.map(e => e.date)), [entries]);
  const totals = sumFoods(foods);
  const waterDay = water.days.find(d => d.date === day);
  const waterMl = waterDay?.water_ml ?? 0;
  const waterGoal = waterDay?.target_ml ?? water.goal;

  const mealPicker = (
    <div className="grid grid-cols-4 gap-1.5 sm:flex sm:gap-2" role="group" aria-label="Meal">
      {MEALS.map(m => (
        <button key={m.key} onClick={() => setMeal(m.key)} aria-pressed={meal === m.key}
          className={`px-1 py-2.5 text-sm font-extrabold sm:px-5 ${meal === m.key ? 'bg-brand text-black' : 'bg-raised text-muted hover:bg-line hover:text-white'}`}>
          {m.label}
        </button>
      ))}
    </div>
  );

  const scanner = scanning && (
    <BarcodeScanner onClose={() => setScanning(false)}
      // A scanned product opens in the search view, so allergens are checked and the amount can be set.
      onScanSuccess={(food: any) => { setScanning(false); setScannedFood(food); setView('search'); }} />
  );

  if (view !== 'log') {
    return (
      <DashboardLayout>
        <div className={`stagger mx-auto ${view === 'search' ? 'max-w-3xl' : view === 'planner' ? 'max-w-7xl' : 'max-w-4xl'}`}>
          <div className="mb-6 flex items-center justify-between gap-4">
            <h1 className="text-4xl md:text-5xl font-display text-ink">{TITLES[view]}</h1>
            <button onClick={() => { setScannedFood(null); setView('log'); }} className="bg-raised px-4 py-2.5 text-sm font-extrabold text-ink hover:bg-line">← Back</button>
          </div>
          {view === 'search' && (
            <div className="space-y-5">
              <div className="card p-4">
                <p className="mb-3 text-sm font-bold text-muted">Adding to {dayLabel(day, today).replace(/^(To|Yes)/, w => w.toLowerCase())}</p>
                {mealPicker}
              </div>
              <div className="card p-5">
                <FoodSearch key={scannedFood?.id} initialFood={scannedFood} userAllergies={allergies} meal={meal} pastFoods={entries}
                  onSelectPast={food => addFoods(copyFoods([food], day, meal))}
                  onSelectFood={(food, grams) => {
                    const { calories, protein, carbs, fat, sugar, sodium, caffeine } = food.nutrition;
                    const per100 = { date: day, meal_type: meal, name: food.name, calories, protein, carbs, fat, sugar, sodium_mg: sodium, caffeine_mg: caffeine, serving_grams: 100 };
                    addFoods([scaleFood(per100, grams / 100)]);
                  }} />
              </div>
            </div>
          )}
          {view === 'planner' && <MealPlanner onLogMeal={m => addFoods([{ date: today, name: m.name, calories: m.calories, protein: m.protein, carbs: m.carbs, fat: m.fat, serving_grams: null, sugar: null, sodium_mg: null, caffeine_mg: null, meal_type: m.meal_type }])} />}
          {view === 'fasting' && <FastingTimer />}
        </div>
        {toast}
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="stagger space-y-5">
        <div>
          <h1 className="text-4xl md:text-5xl font-display text-ink">Nutrition</h1>
          <p className="mt-0.5 text-sm text-muted">Tap a food to log it again. Tap anything in your diary to change it.</p>
        </div>

        <SafetyNote note={eatingNote(entries, profile?.gender ?? null, today)}>
          <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-sm font-extrabold text-brand underline">Find someone to talk to</a>
        </SafetyNote>

        <DayStrip day={day} onChange={openDay} logged={loggedDays} />

        <div className="grid grid-cols-1 gap-5 xl:grid-cols-3">
          <div className="min-w-0 space-y-5 xl:col-span-2">
            {/* Fast ways to log */}
            <div className="card p-5">
              {mealPicker}
              <div className="mt-4 grid grid-cols-3 gap-2">
                {[
                  { label: 'Search', icon: Search, go: () => setView('search') },
                  { label: 'Barcode', icon: Camera, go: () => setScanning(true) },
                  { label: 'Your own', icon: ChefHat, go: () => setAddingOwn(true) },
                ].map(({ label, icon: Icon, go }) => (
                  <button key={label} onClick={go} className="flex flex-col items-center justify-center gap-1.5 bg-brand px-2 py-3 text-sm font-extrabold text-black sm:flex-row sm:gap-2">
                    <Icon size={18} /> {label}
                  </button>
                ))}
              </div>

              {usual.length > 0 && (
                <>
                  <h2 className="mb-2 mt-5 text-lg text-ink">Your usual foods</h2>
                  <div className="flex flex-wrap gap-2">
                    {usual.map(food => (
                      <button key={food.id} disabled={busy} onClick={() => addFoods(copyFoods([food], day, meal))}
                        aria-label={`Add ${food.name} to ${meal}`}
                        className="flex max-w-full items-center gap-2 border border-line bg-raised px-3 py-2 text-sm font-bold text-ink hover:border-brand hover:text-brand disabled:opacity-50">
                        <span className="text-brand">+</span><span className="truncate">{food.name}</span><span className="body-number text-xs text-muted">{food.calories}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* The diary */}
            <div className="card p-5 md:p-6">
              <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-2xl text-ink">Food diary</h2>
                {foods.length === 0 && dayBefore.length > 0 && (
                  <button onClick={() => addFoods(copyFoods(dayBefore, day))} disabled={busy} className="flex items-center gap-2 bg-raised px-4 py-2 text-sm font-extrabold text-brand hover:bg-line">
                    <Copy size={15} /> Copy the whole day before
                  </button>
                )}
              </div>
              <MealFoodDiary foods={foods} dayBefore={dayBefore} onEdit={setEditing} onDelete={deleteFood}
                onCopy={list => addFoods(copyFoods(list, day))} onAdd={m => { setMeal(m); setView('search'); }} />
            </div>
          </div>

          <div className="flex min-w-0 flex-col gap-5">
            <div className="card body-number p-6">
              <h2 className="mb-4 text-2xl text-ink">Calories</h2>
              <CaloriesDonut eaten={totals.calories} goal={calorieGoal} />
            </div>

            <div className="card space-y-4 p-6">
              <h2 className="text-2xl text-ink">Protein, carbs and fat</h2>
              <MacroBar label="Protein" value={totals.protein} goal={proteinGoal} unit="g" color="bg-green-400" />
              <MacroBar label="Carbs" value={totals.carbs} goal={carbsGoal} unit="g" color="bg-brand" />
              <MacroBar label="Fat" value={totals.fat} goal={fatGoal} unit="g" color="bg-warn" />
            </div>

            <DayLimits foods={foods} drinks={waterDay?.drinks ?? []} limits={foodLimits(profile?.age ?? null, profile?.medical_conditions ?? [])} />

            <div className="card p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-2xl text-ink">Water</h2>
                  <p className="text-sm font-bold text-muted"><span className="text-brand"><CountUp value={waterMl} /></span> of {waterGoal.toLocaleString()} ml</p>
                </div>
                <button onClick={addWater} disabled={water.busy} className="flex items-center gap-2 bg-brand px-4 py-2.5 text-sm font-extrabold text-black disabled:opacity-60">
                  <Droplet size={16} /> +250 ml
                </button>
              </div>
              <div className="mt-4 h-2.5 overflow-hidden bg-raised">
                <div className="bar-grow h-full bg-brand transition-all duration-700" style={{ width: `${Math.min((waterMl / waterGoal) * 100, 100)}%` }} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              {([['planner', 'Meal planner', Calendar], ['fasting', 'Fasting timer', Clock]] as const).map(([to, label, Icon]) => (
                <button key={to} onClick={() => setView(to)} className="card flex flex-col items-center gap-2 px-3 py-5 text-sm font-extrabold text-ink hover:border-brand hover:text-brand">
                  <Icon size={22} className="text-brand" /> {label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {scanner}
      {addingOwn && (
        <CustomFood mealType={meal} onClose={() => setAddingOwn(false)}
          onAdd={f => addFoods([{ ...f, date: day, serving_grams: null, meal_type: meal }])} />
      )}
      {editing && <EditFood food={editing} onSave={saveFood} onDelete={deleteFood} onClose={() => setEditing(null)} />}
      {toast}
    </DashboardLayout>
  );
}
