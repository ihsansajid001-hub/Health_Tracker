import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import { addDays, Goals, HealthLogs } from '@/services/healthSummary';

/**
 * Identifies the caller from their access token. The returned client acts as
 * that user, so the database's row level security limits it to their own rows.
 */
export async function authenticate(request: Request): Promise<{ user: User; db: SupabaseClient } | null> {
  const token = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return null;

  const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: { user } } = await db.auth.getUser(token);
  return user ? { user, db } : null;
}

/** The user's own calendar date. Falls back to the server's when missing or implausible. */
export function readDate(value: string | null): string {
  const serverDate = new Date().toISOString().slice(0, 10);
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return serverDate;
  return value >= addDays(serverDate, -1) && value <= addDays(serverDate, 1) ? value : serverDate;
}

export async function loadHealthData(
  db: SupabaseClient, userId: string, from: string, to: string
): Promise<{ logs: HealthLogs; goals: Goals }> {
  const rows = async (table: string, columns: string) => {
    const { data, error } = await db.from(table).select(columns)
      .eq('user_id', userId).gte('date', from).lte('date', to).order('date', { ascending: false });
    if (error) throw new Error(`Could not load ${table}: ${error.message}`);
    return data as any[];
  };

  const [sleep, workouts, foods, moods, hydration, journals, activities, profile] = await Promise.all([
    rows('sleep_logs', 'date, hours, quality'),
    rows('workout_logs', 'date, duration_minutes, calories_burned, workout_name'),
    rows('food_entries', 'date, meal_type, calories, protein, carbs, fat'),
    rows('mood_logs', 'date, mood_score, energy_level, stress_level'),
    rows('hydration_logs', 'date, water_ml, target_ml'),
    rows('journal_entries', 'date'),
    rows('daily_activities', 'date, activities'),
    db.from('user_profiles').select('weight, tdee, daily_calorie_goal, daily_water_goal').eq('user_id', userId).maybeSingle(),
  ]);
  if (profile.error) throw new Error(`Could not load the profile: ${profile.error.message}`);

  const p = profile.data;
  return {
    logs: { sleep, workouts, foods, moods, journals, hydration: hydration.filter(h => h.water_ml > 0), activities: activities.filter(a => a.activities.length > 0) },
    goals: {
      calories: p?.daily_calorie_goal || p?.tdee || 2000,
      protein: p?.weight ? Math.round(p.weight * 1.6) : 100,
      water: p?.daily_water_goal || (p?.weight ? Math.round(p.weight * 33) : 2000),
    },
  };
}
