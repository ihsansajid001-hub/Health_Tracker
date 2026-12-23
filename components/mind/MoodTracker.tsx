'use client';

import { useCallback, useEffect, useState } from 'react';
import { Brain, Heart, Zap } from 'lucide-react';
import DayStrip from '@/components/ui/DayStrip';
import { useToast } from '@/components/ui/Toast';
import { MOODS } from '@/lib/checkIn';
import { dayLabel } from '@/lib/days';
import { supabase } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils/calculations';

interface MoodEntry {
  date: string;
  mood_score: number | null;
  energy_level: number | null;
  stress_level: number | null;
  anxiety_level: number | null;
  emotions: string[];
  notes: string;
}

const COLUMNS = 'date, mood_score, energy_level, stress_level, anxiety_level, emotions, notes';
const emptyDay = (date: string): MoodEntry => ({ date, mood_score: null, energy_level: null, stress_level: null, anxiety_level: null, emotions: [], notes: '' });

const LEVELS = [
  { key: 'energy_level', label: 'Energy', icon: Zap, low: 'Low', high: 'High' },
  { key: 'stress_level', label: 'Stress', icon: Brain, low: 'Calm', high: 'Stressed' },
  { key: 'anxiety_level', label: 'Anxiety', icon: Heart, low: 'Relaxed', high: 'Anxious' },
] as const;

const EMOTIONS = [
  { value: 'happy', emoji: '😊', label: 'Happy' },
  { value: 'excited', emoji: '🤩', label: 'Excited' },
  { value: 'calm', emoji: '😌', label: 'Calm' },
  { value: 'grateful', emoji: '🙏', label: 'Grateful' },
  { value: 'confident', emoji: '💪', label: 'Confident' },
  { value: 'loved', emoji: '🥰', label: 'Loved' },
  { value: 'anxious', emoji: '😰', label: 'Anxious' },
  { value: 'stressed', emoji: '😤', label: 'Stressed' },
  { value: 'frustrated', emoji: '😠', label: 'Frustrated' },
  { value: 'lonely', emoji: '😞', label: 'Lonely' },
  { value: 'tired', emoji: '😴', label: 'Tired' },
  { value: 'overwhelmed', emoji: '🤯', label: 'Overwhelmed' },
];

export default function MoodTracker() {
  const today = formatDate(new Date());
  const [entries, setEntries] = useState<MoodEntry[]>([]);
  const [entry, setEntry] = useState<MoodEntry>(emptyDay(today));
  const [state, setState] = useState<'loading' | 'ready' | 'saving' | 'failed'>('loading');
  const { toast, say, complain } = useToast();

  const load = useCallback(async () => {
    setState('loading');
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase.from('mood_logs').select(COLUMNS).eq('user_id', user.id).order('date', { ascending: false }).limit(90);
    if (error) { setState('failed'); return; }
    const rows = data.map(row => ({ ...row, emotions: row.emotions ?? [], notes: row.notes ?? '' }));
    setEntries(rows);
    setEntry(prev => rows.find(r => r.date === prev.date) ?? prev);
    setState('ready');
  }, []);

  useEffect(() => { load(); }, [load]);

  const saved = entries.find(e => e.date === entry.date);

  const save = async () => {
    setState('saving');
    const { data: { user } } = await supabase.auth.getUser();
    const failed = !user || (await supabase.from('mood_logs').upsert({ ...entry, notes: entry.notes || null, user_id: user.id }, { onConflict: 'user_id,date' })).error;
    if (failed) complain('Not saved. Please try again.');
    else {
      setEntries(prev => [entry, ...prev.filter(e => e.date !== entry.date)].sort((a, b) => b.date.localeCompare(a.date)));
      say('Mood saved');
    }
    setState('ready');
  };

  const toggleEmotion = (value: string) =>
    setEntry(e => ({ ...e, emotions: e.emotions.includes(value) ? e.emotions.filter(x => x !== value) : [...e.emotions, value] }));

  if (state === 'failed') return (
    <div role="alert" className="py-8 text-center">
      <p className="mb-4 font-bold text-ink">Could not load your moods.</p>
      <button onClick={load} className="btn-primary px-5 py-2.5 text-sm">Try again</button>
    </div>
  );

  return (
    <div className="space-y-6">
      <DayStrip day={entry.date} onChange={date => setEntry(entries.find(e => e.date === date) ?? emptyDay(date))} logged={new Set(entries.map(e => e.date))} />

      <div>
        <h3 className="mb-3 text-xl text-ink">{entry.date === today ? 'How are you feeling today?' : `How did you feel? ${dayLabel(entry.date, today)}`}</h3>
        <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
          {MOODS.map(m => (
            <button key={m.value} onClick={() => setEntry({ ...entry, mood_score: m.value })} aria-pressed={entry.mood_score === m.value}
              className={`group border-2 px-1 py-3 text-center ${entry.mood_score === m.value ? 'border-brand bg-brand/10' : 'border-line bg-raised hover:border-brand'}`}>
              <span className="mb-1 block text-3xl transition-transform duration-300 group-hover:scale-110" aria-hidden="true">{m.emoji}</span>
              <span className="text-xs font-bold text-ink">{m.label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {LEVELS.map(({ key, label, icon: Icon, low, high }) => (
          <div key={key} role="group" aria-label={label}>
            <p className="mb-2 flex items-center gap-2 text-sm font-bold text-ink"><Icon size={16} className="text-brand" />{label}</p>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map(n => (
                <button key={n} onClick={() => setEntry({ ...entry, [key]: entry[key] === n ? null : n })} aria-pressed={entry[key] === n}
                  className={`py-2 text-sm font-extrabold ${entry[key] === n ? 'bg-brand text-black' : 'bg-raised text-muted hover:bg-line hover:text-ink'}`}>{n}</button>
              ))}
            </div>
            <div className="mt-1 flex justify-between text-xs text-muted"><span>{low}</span><span>{high}</span></div>
          </div>
        ))}
      </div>

      <div role="group" aria-label="Emotions">
        <p className="mb-2 text-sm font-bold text-ink">Which of these fit?</p>
        <div className="flex flex-wrap gap-2">
          {EMOTIONS.map(e => (
            <button key={e.value} onClick={() => toggleEmotion(e.value)} aria-pressed={entry.emotions.includes(e.value)}
              className={`border px-3 py-2 text-sm font-bold ${entry.emotions.includes(e.value) ? 'border-brand bg-brand text-black' : 'border-line bg-raised text-ink hover:border-brand'}`}>
              <span aria-hidden="true">{e.emoji}</span> {e.label}
            </button>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="mood-notes" className="mb-2 block text-sm font-bold text-ink">Notes (optional)</label>
        <textarea id="mood-notes" value={entry.notes} onChange={e => setEntry({ ...entry, notes: e.target.value })} rows={3}
          placeholder="Anything you want to remember about the day" className="w-full resize-none border border-line bg-raised px-4 py-3 text-ink" />
      </div>

      <button onClick={save} disabled={state !== 'ready' || entry.mood_score === null} className="btn-primary w-full justify-center py-3 disabled:opacity-50">
        {state === 'saving' ? 'Saving…' : entry.mood_score === null ? 'Pick a mood to save' : saved ? 'Save changes' : 'Save'}
      </button>

      {entries.length > 0 && (
        <div>
          <h3 className="mb-3 text-xl text-ink">Your last check-ins</h3>
          <div className="grid grid-cols-7 gap-1.5">
            {entries.slice(0, 7).reverse().map(e => (
              <button key={e.date} onClick={() => setEntry(e)} aria-label={`Open ${dayLabel(e.date, today)}`} className="bg-raised py-3 text-center hover:bg-line">
                <span className="block text-2xl" aria-hidden="true">{MOODS[e.mood_score! - 1].emoji}</span>
                <span className="mt-1 block text-xs font-bold text-muted">{new Date(`${e.date}T00:00:00`).toLocaleDateString('en', { weekday: 'short' })}</span>
              </button>
            ))}
          </div>
        </div>
      )}
      {toast}
    </div>
  );
}
