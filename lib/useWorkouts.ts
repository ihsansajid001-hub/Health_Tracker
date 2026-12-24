'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils/calculations';
import type { Workout } from '@/lib/workouts';
import { addDays } from '@/services/healthSummary';

const newestFirst = (a: Workout, b: Workout) => b.date.localeCompare(a.date);

/** The signed-in user's workouts of the last year. Every change says whether it was saved. */
export function useWorkouts() {
  const [workouts, setWorkouts] = useState<Workout[] | null>(null);
  const [userId, setUserId] = useState('');
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);
    const { data, error } = await supabase.from('workout_logs').select('*').eq('user_id', user.id)
      .gte('date', addDays(formatDate(new Date()), -365)).order('date', { ascending: false }).order('created_at', { ascending: false });
    setFailed(!!error);
    if (data) setWorkouts(data.map(w => ({ ...w, lifts: w.lifts ?? [] })));
  }, []);

  useEffect(() => { load(); }, [load]);

  const save = async (workout: Workout): Promise<boolean> => {
    const { error } = await supabase.from('workout_logs').upsert({ ...workout, user_id: userId });
    if (error) return false;
    setWorkouts(prev => [workout, ...(prev ?? []).filter(w => w.id !== workout.id)].sort(newestFirst));
    return true;
  };

  const remove = async (id: string): Promise<boolean> => {
    const { error } = await supabase.from('workout_logs').delete().eq('id', id);
    if (error) return false;
    setWorkouts(prev => (prev ?? []).filter(w => w.id !== id));
    return true;
  };

  return { workouts: workouts ?? [], loading: workouts === null && !failed, failed, userId, reload: load, save, remove };
}

export type WorkoutStore = ReturnType<typeof useWorkouts>;
