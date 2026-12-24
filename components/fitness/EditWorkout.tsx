'use client';

import { useState } from 'react';
import { X } from 'lucide-react';
import Dialog from '@/components/ui/Dialog';
import { formatDate } from '@/lib/utils/calculations';
import type { Workout } from '@/lib/workouts';

interface Props { workout: Workout; onSave: (workout: Workout) => Promise<boolean>; onDelete: () => void; onClose: () => void }

export default function EditWorkout({ workout, onSave, onDelete, onClose }: Props) {
  const [name, setName] = useState(workout.workout_name ?? workout.workout_type);
  const [date, setDate] = useState(workout.date);
  const [minutes, setMinutes] = useState(String(workout.duration_minutes));
  const [lifts, setLifts] = useState(() => workout.lifts.map(l => ({ name: l.name, sets: l.sets.map(s => ({ kg: String(s.kg), reps: String(s.reps) })) })));
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle');

  const change = (lift: number, set: number, field: 'kg' | 'reps', value: string) =>
    setLifts(prev => prev.map((l, i) => (i === lift ? { ...l, sets: l.sets.map((s, j) => (j === set ? { ...s, [field]: value } : s)) } : l)));
  const drop = (lift: number, set: number) =>
    setLifts(prev => prev.map((l, i) => (i === lift ? { ...l, sets: l.sets.filter((_, j) => j !== set) } : l)).filter(l => l.sets.length));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state === 'saving') return;
    setState('saving');
    const saved = await onSave({
      ...workout, workout_name: name.trim() || workout.workout_name, date, duration_minutes: Number(minutes),
      lifts: lifts.map(l => ({ name: l.name, sets: l.sets.map(s => ({ kg: Number(s.kg) || 0, reps: Number(s.reps) })) })),
    });
    if (saved) onClose(); else setState('failed');
  };

  const input = 'mt-1.5 w-full min-w-0 border border-line bg-raised px-3 py-2.5 text-base font-bold text-ink focus:border-brand focus:outline-none';
  return (
    <Dialog title="Change workout" onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <label className="block text-sm font-bold text-muted">Name
          <input required maxLength={60} value={name} onChange={e => setName(e.target.value)} className={input} />
        </label>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-bold text-muted">Minutes
            <input type="number" required min="1" max="600" value={minutes} onChange={e => setMinutes(e.target.value)} className={input} />
          </label>
          <label className="block text-sm font-bold text-muted">Day
            <input type="date" required max={formatDate(new Date())} value={date} onChange={e => setDate(e.target.value)} className={input} />
          </label>
        </div>
        {lifts.map((l, i) => (
          <fieldset key={`${l.name}-${i}`}>
            <legend className="font-extrabold text-ink">{l.name}</legend>
            {l.sets.map((s, j) => (
              <div key={j} className="flex items-center gap-2">
                <input type="number" min="0" max="999" step="any" value={s.kg} onChange={e => change(i, j, 'kg', e.target.value)} aria-label={`${l.name} set ${j + 1}, kg`} className={input} />
                <span className="mt-1.5 text-sm font-bold text-muted">kg ×</span>
                <input type="number" required min="1" max="999" value={s.reps} onChange={e => change(i, j, 'reps', e.target.value)} aria-label={`${l.name} set ${j + 1}, reps`} className={input} />
                <button type="button" onClick={() => drop(i, j)} aria-label={`Remove ${l.name} set ${j + 1}`} className="mt-1.5 p-2 text-muted hover:text-red-400"><X size={16} /></button>
              </div>
            ))}
          </fieldset>
        ))}
        {state === 'failed' && <p role="alert" className="text-sm font-bold text-red-400">Not saved. Please try again.</p>}
        <div className="flex gap-2">
          <button type="button" onClick={onDelete} className="border-2 border-line px-5 py-3 font-extrabold text-muted hover:border-red-500 hover:text-red-400">Delete</button>
          <button type="submit" disabled={state === 'saving'} className="btn-primary flex-1 justify-center py-3 disabled:opacity-50">{state === 'saving' ? 'Saving…' : 'Save'}</button>
        </div>
      </form>
    </Dialog>
  );
}
