import type { SupabaseClient } from '@supabase/supabase-js';

/** Everything a person logged. Deleting "all logs" empties these and keeps the profile, goals and settings. */
export const LOG_TABLES = [
  'sleep_logs', 'workout_logs', 'food_entries', 'hydration_logs', 'mood_logs', 'daily_activities', 'journal_entries', 'cbt_entries',
  'meal_plans', 'health_metrics', 'challenge_members', 'user_progress',
];
const OTHER_TABLES = [
  'user_profiles', 'sleep_settings', 'fitness_settings', 'nutrition_settings', 'hydration_settings', 'mental_health_settings',
  'community_posts', 'community_likes', 'community_reports', 'community_blocks',
];

type Row = Record<string, unknown>;
export type MyData = Record<string, Row[]>;

const PAGE = 500; // the database gives at most 1,000 rows at a time

export async function loadMyData(db: SupabaseClient, userId: string): Promise<MyData> {
  const all = async (table: string) => {
    const rows: Row[] = [];
    for (;;) {
      const { data, error } = await db.from(table).select('*').eq('user_id', userId).order('id').range(rows.length, rows.length + PAGE - 1);
      if (error) throw new Error(`${table}: ${error.message}`);
      rows.push(...data);
      if (data.length < PAGE) return rows;
    }
  };
  const tables = [...OTHER_TABLES, ...LOG_TABLES];
  const rows = await Promise.all(tables.map(all));
  return Object.fromEntries(tables.map((table, i) => [table, rows[i]]));
}

/** One line per day, for Excel or Google Sheets. Empty means nothing was logged. */
export function dailyCsv(data: MyData): string {
  const days = new Map<string, Record<string, number | string>>();
  const on = (row: Row) => {
    const date = String(row.date);
    if (!days.has(date)) days.set(date, {});
    return days.get(date)!;
  };
  const add = (row: Row, column: string, value: unknown) => { const d = on(row); d[column] = Math.round((Number(d[column] ?? 0) + Number(value ?? 0)) * 10) / 10; };

  for (const r of data.sleep_logs ?? []) { on(r).sleep_hours = Number(r.hours); on(r).sleep_quality = Number(r.quality); }
  for (const r of data.mood_logs ?? []) on(r).mood = Number(r.mood_score);
  for (const r of data.hydration_logs ?? []) add(r, 'water_ml', r.water_ml);
  for (const r of data.workout_logs ?? []) add(r, 'workout_minutes', r.duration_minutes);
  for (const r of data.food_entries ?? []) for (const n of ['calories', 'protein', 'carbs', 'fat']) add(r, n, r[n]);
  for (const r of data.food_entries ?? []) for (const n of ['sugar', 'sodium_mg', 'caffeine_mg']) if (r[n] != null) add(r, n, r[n]); // unknown stays empty
  for (const r of data.daily_activities ?? []) on(r).activities = (r.activities as string[]).join('; ');

  const columns = ['sleep_hours', 'sleep_quality', 'mood', 'water_ml', 'workout_minutes', 'calories', 'protein', 'carbs', 'fat', 'sugar', 'sodium_mg', 'caffeine_mg', 'activities'];
  return [
    ['date', ...columns].join(','),
    ...[...days].sort(([a], [b]) => a.localeCompare(b)).map(([date, d]) => [date, ...columns.map(c => d[c] ?? '')].join(',')),
  ].join('\r\n');
}

export async function deleteMyLogs(db: SupabaseClient, userId: string): Promise<void> {
  for (const table of LOG_TABLES) {
    const { error } = await db.from(table).delete().eq('user_id', userId);
    if (error) throw new Error(`${table}: ${error.message}`);
  }
}
