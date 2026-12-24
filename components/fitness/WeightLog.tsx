'use client';

import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import ProgressChart from '@/components/charts/ProgressChart';
import { useToast } from '@/components/ui/Toast';
import { supabase } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils/calculations';
import { weightTrend } from '@/lib/workouts';

interface Entry { id: string; date: string; kg: number }

/** Hidden completely when someone chose to hide body numbers. */
export default function WeightLog({ userId }: { userId: string }) {
  const today = formatDate(new Date());
  const [entries, setEntries] = useState<Entry[] | null>(null);
  const [kg, setKg] = useState('');
  const [date, setDate] = useState(today);
  const [busy, setBusy] = useState(false);
  const { toast, say, complain } = useToast();

  useEffect(() => {
    if (!userId) return;
    supabase.from('health_metrics').select('id, date, value').eq('user_id', userId).eq('metric_type', 'weight').order('date', { ascending: false }).limit(200)
      .then(({ data, error }) => (error ? complain('Your weights could not be loaded') : setEntries(data.map(d => ({ id: d.id, date: d.date, kg: Number(d.value) })))));
  }, [userId, complain]);

  const put = async (entry: Entry) => {
    const { error } = await supabase.from('health_metrics').upsert({ id: entry.id, user_id: userId, date: entry.date, metric_type: 'weight', value: entry.kg, unit: 'kg' });
    if (error) { complain('Not saved. Please try again.'); return false; }
    setEntries(prev => [entry, ...(prev ?? []).filter(e => e.id !== entry.id)].sort((a, b) => b.date.localeCompare(a.date)));
    return true;
  };

  const add = async (e: React.FormEvent) => {
    e.preventDefault();
    if (busy || !entries) return;
    setBusy(true);
    // One weight per day: a second one replaces the first
    const id = entries.find(x => x.date === date)?.id ?? crypto.randomUUID();
    if (await put({ id, date, kg: Math.round(Number(kg) * 10) / 10 })) { setKg(''); say('Weight saved'); }
    setBusy(false);
  };

  const remove = async (entry: Entry) => {
    const { error } = await supabase.from('health_metrics').delete().eq('id', entry.id);
    if (error) { complain('Not deleted. Please try again.'); return; }
    setEntries(prev => (prev ?? []).filter(e => e.id !== entry.id));
    say('Weight deleted', () => put(entry));
  };

  const trend = weightTrend(entries ?? []);
  const input = 'mt-1.5 w-full border border-line bg-raised px-3 py-2.5 text-base font-bold text-ink focus:border-brand focus:outline-none';
  return (
    <div className="card body-number p-5 sm:p-6">
      <h2 className="text-2xl text-ink">Body weight</h2>
      <p className="mb-5 mt-1 text-sm text-muted">Only if you want to. Weight goes up and down every day, so look at the yellow line, not at one morning.</p>
      <form onSubmit={add} className="mb-6 flex flex-wrap items-end gap-3">
        <label className="min-w-24 flex-1 text-sm font-bold text-muted">Weight (kg)
          <input type="number" inputMode="decimal" required min="20" max="400" step="0.1" value={kg} onChange={e => setKg(e.target.value)} className={input} />
        </label>
        <label className="min-w-36 flex-1 text-sm font-bold text-muted">Day
          <input type="date" required max={today} value={date} onChange={e => setDate(e.target.value)} className={input} />
        </label>
        <button type="submit" disabled={busy || !entries} className="btn-primary px-7 py-3 disabled:opacity-50">Save</button>
      </form>
      {trend.length > 1 && <ProgressChart data={trend.map(t => ({ date: t.date, value: t.kg, trend: t.trend }))} unit="kg" label="Body weight" />}
      {trend.length > 1 && (
        <p className="mt-2 flex gap-5 text-xs font-bold text-muted">
          <span className="flex items-center gap-2"><span className="h-0.5 w-5 bg-brand" /> 7-day average</span>
          <span className="flex items-center gap-2"><span className="h-2 w-2 rounded-full bg-[#8a8a8a]" /> Measured</span>
        </p>
      )}
      {entries && entries.length > 0 && (
        <ul className="mt-5 divide-y divide-line">
          {entries.slice(0, 5).map(e => (
            <li key={e.id} className="flex items-center gap-3 py-2 text-sm">
              <span className="flex-1 text-muted">{new Date(`${e.date}T00:00:00`).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}</span>
              <span className="font-extrabold text-ink">{e.kg} kg</span>
              <button type="button" onClick={() => remove(e)} aria-label={`Delete ${e.kg} kg on ${e.date}`} className="p-2 text-muted hover:text-red-400"><X size={15} /></button>
            </li>
          ))}
        </ul>
      )}
      {toast}
    </div>
  );
}
