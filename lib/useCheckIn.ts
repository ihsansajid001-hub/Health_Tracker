'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { usualHours, type Activity, type DayCheckIn } from '@/lib/checkIn';

const EMPTY: DayCheckIn = { sleep: null, mood: null, activities: [] };

async function userId(): Promise<string> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not logged in');
  return user.id;
}

/** Sleep, mood and activities of one day. Each answer is saved by itself, so stopping halfway loses nothing. */
export function useCheckIn(date: string) {
  const [loaded, setLoaded] = useState<{ date: string; day: DayCheckIn } | null>(null);
  const [usual, setUsual] = useState<number | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let current = true;
    (async () => {
      try {
        const id = await userId();
        const [nights, mood, activities] = await Promise.all([
          supabase.from('sleep_logs').select('date, hours, quality').eq('user_id', id).lte('date', date).order('date', { ascending: false }).limit(14),
          supabase.from('mood_logs').select('mood_score').eq('user_id', id).eq('date', date).maybeSingle(),
          supabase.from('daily_activities').select('activities').eq('user_id', id).eq('date', date).maybeSingle(),
        ]);
        if (nights.error || mood.error || activities.error) throw new Error('Could not load');
        if (!current) return;
        const night = nights.data.find(n => n.date === date);
        setUsual(usualHours(nights.data.map(n => Number(n.hours))));
        setLoaded({ date, day: {
          sleep: night ? { hours: Number(night.hours), quality: night.quality } : null,
          mood: mood.data?.mood_score ?? null,
          activities: activities.data?.activities ?? [],
        } });
        setError(false);
      } catch {
        if (current) setError(true);
      }
    })();
    return () => { current = false; };
  }, [date, attempt]);

  const ready = loaded?.date === date;
  const day = ready ? loaded.day : EMPTY;

  const save = async (table: string, row: object, change: Partial<DayCheckIn>): Promise<boolean> => {
    setBusy(true);
    try {
      const { error: failed } = await supabase.from(table).upsert({ user_id: await userId(), date, ...row }, { onConflict: 'user_id,date' });
      if (failed) throw failed;
      setLoaded(prev => prev?.date === date ? { date, day: { ...prev.day, ...change } } : prev);
      return true;
    } catch {
      return false;
    } finally {
      setBusy(false);
    }
  };

  return {
    day, usual, ready, error, busy,
    retry: useCallback(() => setAttempt(a => a + 1), []),
    // Bed and wake times from the sleep page no longer fit once the hours change
    saveSleep: (hours: number, quality: number) =>
      save('sleep_logs', { hours, quality, ...(day.sleep && day.sleep.hours !== hours ? { bedtime: null, wake_time: null } : {}) }, { sleep: { hours, quality } }),
    saveMood: (mood: number) => save('mood_logs', { mood_score: mood }, { mood }),
    saveActivities: (activities: Activity[]) => save('daily_activities', { activities }, { activities }),
  };
}
