'use client';

import { useMemo, useState } from 'react';
import { Dumbbell, Pencil, Play, Repeat } from 'lucide-react';
import EditWorkout from '@/components/fitness/EditWorkout';
import { draftFrom, loadDraft, type Draft } from '@/components/fitness/StrengthWorkout';
import SafetyNote from '@/components/safety/SafetyNote';
import { restNote } from '@/lib/safety/kindLimits';
import type { WorkoutStore } from '@/lib/useWorkouts';
import { formatDate } from '@/lib/utils/calculations';
import { QUICK_TYPES, countSets, showSet, volume, type Workout } from '@/lib/workouts';
import { addDays } from '@/services/healthSummary';

interface Props {
  store: WorkoutStore;
  onStart: (draft: Draft) => void;
  say: (text: string, undo?: () => void) => void;
  complain: (text: string) => void;
}

export default function ActivityLog({ store, onStart, say, complain }: Props) {
  const { workouts, loading, failed, userId, save, remove } = store;
  const today = formatDate(new Date());
  const [type, setType] = useState('Walking');
  const [own, setOwn] = useState('');
  const [minutes, setMinutes] = useState('30');
  const [date, setDate] = useState(today);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState<Workout | null>(null);
  const [shown, setShown] = useState(8);

  const unfinished = userId ? loadDraft(userId) : null;
  // The last different strength workouts, ready to do again
  const routines = useMemo(() => {
    const seen = new Set<string>();
    return workouts.filter(w => w.lifts.length > 0 && !seen.has(w.workout_name ?? '') && seen.add(w.workout_name ?? '')).slice(0, 3);
  }, [workouts]);

  const log = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving || !userId) return;
    setSaving(true);
    const name = type === 'Other' ? own.trim() || 'Workout' : type;
    const workout: Workout = { id: crypto.randomUUID(), date, workout_type: type.toLowerCase(), workout_name: name, duration_minutes: Number(minutes), lifts: [] };
    if (await save(workout)) say(`${name} saved`, () => remove(workout.id));
    else complain('Not saved. Please try again.');
    setSaving(false);
  };

  const erase = async (workout: Workout) => {
    if (!(await remove(workout.id))) { complain('Not deleted. Please try again.'); return; }
    setEditing(null);
    say('Workout deleted', async () => { if (!(await save(workout))) complain('Could not bring it back. Please try again.'); });
  };

  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(today, i - 6);
    return { date: d, minutes: workouts.filter(w => w.date === d).reduce((s, w) => s + w.duration_minutes, 0) };
  });
  const highest = Math.max(60, ...week.map(d => d.minutes));
  const active = week.filter(d => d.minutes > 0).length;
  const input = 'mt-1.5 w-full border border-line bg-raised px-3 py-2.5 text-base font-bold text-ink focus:border-brand focus:outline-none';

  return (
    <div className="space-y-5">
      <SafetyNote note={restNote(workouts.map(w => w.date), today)} />

      <section className="card border-t-4 border-t-brand p-5 sm:p-6">
        <div className="flex flex-wrap items-center gap-5">
          <Dumbbell size={34} className="text-brand" />
          <div className="min-w-0 flex-1 basis-56">
            <h2 className="text-3xl text-ink">{unfinished ? 'You have an open workout' : 'Lift something'}</h2>
            <p className="text-sm text-muted">{unfinished ? 'Everything you typed is still there.' : 'Write down sets, reps and weight. You always see what you did last time.'}</p>
          </div>
          <button type="button" disabled={!userId || loading} onClick={() => onStart(unfinished ?? draftFrom(userId, '', []))} className="btn-primary gap-2 px-7 py-3.5 disabled:opacity-50">
            <Play size={17} fill="currentColor" /> {unfinished ? 'Continue' : 'Start workout'}
          </button>
        </div>
        {!unfinished && routines.length > 0 && (
          <div className="mt-5 flex flex-wrap items-center gap-2 border-t border-line pt-5">
            <span className="mr-1 text-sm font-bold text-muted">Do again</span>
            {routines.map(w => (
              <button key={w.id} type="button" onClick={() => onStart(draftFrom(userId, w.workout_name ?? '', w.lifts))} className="flex items-center gap-2 bg-raised px-4 py-2 text-sm font-extrabold text-ink hover:bg-brand hover:text-black">
                <Repeat size={14} /> {w.workout_name}
              </button>
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <form onSubmit={log} className="card min-w-0 space-y-4 p-5 sm:p-6">
          <h2 className="text-2xl text-ink">Log anything else</h2>
          <div className="flex flex-wrap gap-2">
            {[...QUICK_TYPES, 'Other'].map(t => (
              <button key={t} type="button" aria-pressed={type === t} onClick={() => setType(t)} className={`px-3.5 py-2 text-sm font-extrabold active:scale-95 ${type === t ? 'bg-brand text-black' : 'bg-raised text-muted hover:text-ink'}`}>{t}</button>
            ))}
          </div>
          {type === 'Other' && <label className="block text-sm font-bold text-muted">What did you do?<input required maxLength={60} value={own} onChange={e => setOwn(e.target.value)} className={input} /></label>}
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-bold text-muted">Minutes<input type="number" min="1" max="600" required value={minutes} onChange={e => setMinutes(e.target.value)} className={input} /></label>
            <label className="block text-sm font-bold text-muted">Day<input type="date" max={today} required value={date} onChange={e => setDate(e.target.value)} className={input} /></label>
          </div>
          <button disabled={saving || !userId} className="btn-primary w-full justify-center py-3 disabled:opacity-50">{saving ? 'Saving…' : 'Save'}</button>
        </form>

        <section className="card flex min-w-0 flex-col p-5 sm:p-6">
          <h2 className="text-2xl text-ink">Last 7 days</h2>
          <p className="mb-4 text-sm text-muted">
            <span className="font-extrabold text-ink">{week.reduce((s, d) => s + d.minutes, 0)}</span> of 150 minutes · {active} active and {7 - active} rest {7 - active === 1 ? 'day' : 'days'}
          </p>
          <div className="mt-auto flex items-end gap-2">
            {week.map(d => (
              <div key={d.date} className="flex-1 text-center">
                <span className="text-xs font-extrabold text-muted">{d.minutes || ''}</span>
                <div className="mt-1 flex h-32 items-end">
                  <div className={`bar-rise w-full ${d.minutes ? 'bg-brand' : 'bg-raised'}`} style={{ height: d.minutes ? `${Math.max((d.minutes / highest) * 100, 4)}%` : 4 }} />
                </div>
                <span className="text-xs font-bold text-muted">{new Date(`${d.date}T00:00:00`).toLocaleDateString('en', { weekday: 'short' })}</span>
              </div>
            ))}
          </div>
        </section>
      </div>

      <section className="card p-5 sm:p-6">
        <h2 className="mb-2 text-2xl text-ink">Your workouts</h2>
        {failed && <p role="alert" className="text-sm font-bold text-red-400">Your workouts could not be loaded. <button type="button" onClick={store.reload} className="underline">Try again</button></p>}
        {!failed && !loading && workouts.length === 0 && <p className="text-sm text-muted">Nothing here yet. A ten-minute walk is a good first one.</p>}
        <ul className="divide-y divide-line">
          {workouts.slice(0, shown).map(w => (
            <li key={w.id}>
              <button type="button" onClick={() => setEditing(w)} className="group flex w-full items-start gap-3 py-3.5 text-left hover:pl-2">
                <span className="min-w-0 flex-1">
                  <span className="block font-extrabold capitalize text-ink group-hover:text-brand">{w.workout_name || w.workout_type}</span>
                  <span className="text-sm text-muted">
                    {new Date(`${w.date}T00:00:00`).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}
                    {w.lifts.length > 0 && ` · ${countSets(w.lifts)} sets${volume(w.lifts) > 0 ? ` · ${Math.round(volume(w.lifts)).toLocaleString()} kg moved` : ''}`}
                  </span>
                  {w.lifts.map((l, i) => (
                    <span key={i} className="mt-1 block text-sm text-muted"><span className="font-bold text-ink">{l.name}</span> {l.sets.map(showSet).join(', ')}</span>
                  ))}
                </span>
                <span className="font-display text-2xl text-ink">{w.duration_minutes}<span className="ml-1 font-body text-xs font-bold text-muted">min</span></span>
                <Pencil size={15} className="mt-2 text-muted group-hover:text-brand" aria-label="Change" />
              </button>
            </li>
          ))}
        </ul>
        {workouts.length > shown && <button type="button" onClick={() => setShown(shown + 20)} className="mt-3 w-full bg-raised py-3 text-sm font-extrabold text-ink hover:text-brand">Show more</button>}
      </section>

      {editing && <EditWorkout workout={editing} onSave={save} onDelete={() => erase(editing)} onClose={() => setEditing(null)} />}
    </div>
  );
}
