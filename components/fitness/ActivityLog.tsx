'use client';

import { useEffect, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils/calculations';
import { addDays, calculateStreak } from '@/services/healthSummary';

interface Workout { id: string; date: string; workout_name: string | null; workout_type: string; duration_minutes: number }

const TYPES = ['Cardio', 'Strength', 'Yoga', 'Sports', 'Walking', 'Other'];
const EMPTY = { type: 'Cardio', minutes: '30' };

export default function ActivityLog() {
  const today = formatDate(new Date());
  const [workouts, setWorkouts] = useState<Workout[]>([]);
  const [form, setForm] = useState({ ...EMPTY, date: today });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => { load(); }, []);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase.from('workout_logs')
      .select('id, date, workout_name, workout_type, duration_minutes')
      .eq('user_id', user.id).gte('date', addDays(formatDate(new Date()), -90))
      .order('date', { ascending: false }).order('created_at', { ascending: false });
    if (error) setError('Could not load your workouts.');
    else setWorkouts(data);
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError('');
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not logged in');
      const { error } = await supabase.from('workout_logs').insert({
        user_id: user.id, date: form.date, workout_type: form.type.toLowerCase(), workout_name: form.type, duration_minutes: Number(form.minutes),
      });
      if (error) throw error;
      setForm({ ...EMPTY, date: today });
      await load();
    } catch {
      setError('Not saved. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id: string) => {
    const { error } = await supabase.from('workout_logs').delete().eq('id', id);
    if (error) setError('Could not delete that workout.');
    else setWorkouts(prev => prev.filter(w => w.id !== id));
  };

  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6);
    return { date, minutes: workouts.filter(w => w.date === date).reduce((s, w) => s + w.duration_minutes, 0) };
  });
  const weekMinutes = week.reduce((s, d) => s + d.minutes, 0);
  const highest = Math.max(60, ...week.map(d => d.minutes));
  const streak = calculateStreak(workouts.map(w => w.date), today).current;
  const input = 'w-full mt-1 px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-900 focus:outline-none focus:ring-2 focus:ring-orange-400';
  const card = 'bg-white rounded-2xl border border-gray-100 shadow-sm p-5';

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <div className={`${card} lg:col-span-2`}>
          <h2 className="font-black text-gray-900 mb-5">Minutes, last 7 days</h2>
          <div className="flex items-end gap-3">
            {week.map(d => (
              <div key={d.date} className="flex-1 text-center">
                <span className="text-xs font-black text-gray-600">{d.minutes || ''}</span>
                <div className="h-32 flex items-end mt-1">
                  <div className={`w-full rounded-xl ${d.minutes ? 'bg-orange-500' : 'bg-gray-100'}`} style={{ height: d.minutes ? `${Math.max((d.minutes / highest) * 100, 4)}%` : 4 }} />
                </div>
                <span className="text-xs font-bold text-gray-500">{new Date(`${d.date}T00:00:00`).toLocaleDateString('en', { weekday: 'short' })}</span>
              </div>
            ))}
          </div>
        </div>

        <form onSubmit={save} className={`${card} space-y-3`}>
          <h2 className="font-black text-gray-900">Log a workout</h2>
          <label className="block text-xs font-bold text-gray-500">Type
            <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })} className={input}>{TYPES.map(t => <option key={t}>{t}</option>)}</select>
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-xs font-bold text-gray-500">Minutes
              <input type="number" min="1" max="600" required value={form.minutes} onChange={e => setForm({ ...form, minutes: e.target.value })} className={input} />
            </label>
            <label className="block text-xs font-bold text-gray-500">Date
              <input type="date" max={today} required value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} className={input} />
            </label>
          </div>
          {error && <p role="alert" className="text-sm font-semibold text-red-600">{error}</p>}
          <button disabled={saving} className="w-full py-3 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white text-sm font-black rounded-xl transition-colors">{saving ? 'Saving…' : 'Save workout'}</button>
        </form>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {[
          { label: 'Minutes this week', value: `${weekMinutes} of 150` },
          { label: 'Active days', value: `${week.filter(d => d.minutes > 0).length} of 7` },
          { label: 'Days in a row', value: String(streak) },
        ].map(s => (
          <div key={s.label} className={card}>
            <p className="text-xs font-bold text-gray-500">{s.label}</p>
            <p className="text-xl sm:text-2xl font-black text-gray-900 mt-1">{s.value}</p>
          </div>
        ))}
      </div>

      <div className={card}>
        <h2 className="font-black text-gray-900 mb-3">Recent workouts</h2>
        {workouts.length === 0 ? <p className="text-sm text-gray-500">Nothing logged yet.</p> : (
          <ul className="divide-y divide-gray-100">
            {workouts.slice(0, 8).map(w => (
              <li key={w.id} className="flex items-center gap-3 py-3">
                <span className="flex-1 text-sm font-bold text-gray-900 capitalize">{w.workout_name || w.workout_type}</span>
                <span className="text-xs text-gray-500">{new Date(`${w.date}T00:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</span>
                <span className="text-sm font-black text-gray-700">{w.duration_minutes} min</span>
                <button onClick={() => remove(w.id)} aria-label="Delete workout" className="p-1.5 text-gray-400 hover:text-red-500"><Trash2 size={14} /></button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
