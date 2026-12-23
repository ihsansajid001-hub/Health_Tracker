'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { calculateWaterIntake, formatDate } from '@/lib/utils/calculations';
import { addDrink, DEFAULT_CUPS, type Cup, type Drink, type WaterDay } from '@/lib/water';

const COLUMNS = 'date, water_ml, target_ml, drinks';
const nowTime = () => new Date().toTimeString().slice(0, 5);

/** The signed-in user's water: 90 days, their goal and their own cups. */
export function useWater() {
  const [days, setDays] = useState<WaterDay[]>([]);
  const [goal, setGoal] = useState(2000);
  const [cups, setCups] = useState<Cup[]>(DEFAULT_CUPS);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [profile, settings, logs] = await Promise.all([
      supabase.from('user_profiles').select('weight, activity_level, daily_water_goal').eq('user_id', user.id).maybeSingle(),
      supabase.from('hydration_settings').select('cups').eq('user_id', user.id).maybeSingle(),
      supabase.from('hydration_logs').select(COLUMNS).eq('user_id', user.id).order('date', { ascending: false }).limit(90),
    ]);
    if (profile.data) setGoal(profile.data.daily_water_goal || calculateWaterIntake(profile.data.weight, profile.data.activity_level));
    if (settings.data?.cups) setCups(settings.data.cups);
    if (logs.error) setError('Could not load your water history');
    else setDays(logs.data);
  }, []);

  useEffect(() => { load(); }, [load]);

  /** Changes one day. It starts from the saved row, so a drink added on another device is not lost. */
  const change = async (date: string, edit: (day: WaterDay) => WaterDay): Promise<boolean> => {
    setBusy(true);
    setError('');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not logged in');
      const saved = await supabase.from('hydration_logs').select(COLUMNS).eq('user_id', user.id).eq('date', date).maybeSingle();
      if (saved.error) throw saved.error;
      const next = edit(saved.data ?? { date, water_ml: 0, target_ml: goal, drinks: [] });
      if (date === formatDate(new Date())) next.target_ml = goal;
      const { error: failed } = await supabase.from('hydration_logs').upsert({ user_id: user.id, ...next }, { onConflict: 'user_id,date' });
      if (failed) throw failed;
      setDays(prev => [next, ...prev.filter(d => d.date !== date)].sort((a, b) => b.date.localeCompare(a.date)));
      return true;
    } catch {
      setError('Not saved. Please try again.');
      return false;
    } finally {
      setBusy(false);
    }
  };

  /** Logs a drink and gives it back, so the page can offer to undo it. */
  const drink = async (date: string, type: Drink['type'], amount: number): Promise<Drink | null> => {
    const entry: Drink = { id: crypto.randomUUID(), type, amount, time: nowTime() };
    return (await change(date, day => addDrink(day, entry))) ? entry : null;
  };

  const saveCups = async (next: Cup[]): Promise<boolean> => {
    setError('');
    const { data: { user } } = await supabase.auth.getUser();
    const failed = !user || (await supabase.from('hydration_settings').upsert({ user_id: user.id, cups: next }, { onConflict: 'user_id' })).error;
    if (failed) { setError('Your cups were not saved. Please try again.'); return false; }
    setCups(next);
    return true;
  };

  return { days, goal, cups, error, busy, change, drink, saveCups };
}
