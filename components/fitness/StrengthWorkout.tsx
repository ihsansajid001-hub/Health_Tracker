'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, Check, Plus, Timer, Trophy, X } from 'lucide-react';
import PickLift from '@/components/fitness/PickLift';
import Dialog from '@/components/ui/Dialog';
import { chime, prepareChime } from '@/lib/sound';
import { formatDate } from '@/lib/utils/calculations';
import { countSets, isBest, lastTime, progress, volume, type Lift, type LiftSet, type Workout } from '@/lib/workouts';

interface DraftSet { kg: string; reps: string; done: boolean }
export interface Draft { userId: string; startedAt: number; name: string; lifts: { name: string; sets: DraftSet[] }[] }

const KEY = 'strength_draft';
const REST_SECONDS = 90;
const clock = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
const read = (s: DraftSet): LiftSet => ({ kg: Number(s.kg) || 0, reps: Number(s.reps) || 0 });
const valid = (s: DraftSet) => { const { kg, reps } = read(s); return Number.isInteger(reps) && reps > 0 && reps <= 999 && kg >= 0 && kg <= 999; };

/** An unfinished workout is kept in the browser, so closing the page loses nothing. */
export function loadDraft(userId: string): Draft | null {
  try {
    const draft: Draft | null = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return draft?.userId === userId ? draft : null;
  } catch { return null; }
}

/** The same exercises and numbers of sets as before, empty and ready to fill in. */
export const draftFrom = (userId: string, name: string, lifts: Lift[]): Draft => ({
  userId, name, startedAt: Date.now(),
  lifts: lifts.map(l => ({ name: l.name, sets: l.sets.map(() => ({ kg: '', reps: '', done: false })) })),
});

interface Props {
  start: Draft;
  workouts: Workout[];
  conditions: string[];
  onSave: (workout: Workout) => Promise<boolean>;
  onLeave: () => void;
  onDiscard: () => void;
  onDone: (workout: Workout, records: string[]) => void;
}

export default function StrengthWorkout({ start, workouts, conditions, onSave, onLeave, onDiscard, onDone }: Props) {
  const [draft, setDraft] = useState(start);
  const [now, setNow] = useState(() => Date.now());
  const [restUntil, setRestUntil] = useState<number | null>(null);
  const [picking, setPicking] = useState(start.lifts.length === 0);
  const [finishing, setFinishing] = useState<{ date: string; minutes: string } | null>(null);
  const [leaving, setLeaving] = useState(false);
  const [state, setState] = useState<'idle' | 'saving' | 'failed'>('idle');

  useEffect(() => { localStorage.setItem(KEY, JSON.stringify(draft)); }, [draft]);
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
      if (restUntil === null || Date.now() < restUntil) return;
      chime();
      setRestUntil(null);
    }, 500);
    return () => clearInterval(timer);
  }, [restUntil]);
  const rest = restUntil === null ? 0 : Math.max(0, Math.ceil((restUntil - now) / 1000));

  const recent = useMemo(() => progress(workouts).map(p => p.name).slice(0, 12), [workouts]);
  const before = useMemo(() => new Map(draft.lifts.map(l => [l.name, {
    last: lastTime(workouts, l.name),
    all: workouts.flatMap(w => w.lifts.filter(x => x.name.toLowerCase() === l.name.toLowerCase()).flatMap(x => x.sets)),
  }])), [draft.lifts, workouts]);

  const done: Lift[] = draft.lifts.map(l => ({ name: l.name, sets: l.sets.filter(s => s.done).map(read) })).filter(l => l.sets.length);
  const open = draft.lifts.flatMap(l => l.sets).filter(s => !s.done && s.reps !== '').length;

  const changeSets = (lift: number, change: (sets: DraftSet[]) => DraftSet[]) =>
    setDraft(d => ({ ...d, lifts: d.lifts.map((l, i) => (i === lift ? { ...l, sets: change(l.sets) } : l)) }));
  const changeSet = (lift: number, set: number, change: Partial<DraftSet>) =>
    changeSets(lift, sets => sets.map((s, i) => (i === set ? { ...s, ...change } : s)));

  /** Ticking an empty set takes over last time's numbers, which are shown in grey. */
  const tick = (lift: number, set: number) => {
    const item = draft.lifts[lift].sets[set];
    if (item.done) { changeSet(lift, set, { done: false }); return; }
    const hint = before.get(draft.lifts[lift].name)?.last[set];
    const filled = { ...item, kg: item.kg || (hint ? String(hint.kg) : '0'), reps: item.reps || (hint ? String(hint.reps) : '') };
    if (!valid(filled)) return;
    changeSet(lift, set, { ...filled, done: true });
    prepareChime();
    setNow(Date.now());
    setRestUntil(Date.now() + REST_SECONDS * 1000);
  };

  const isRecord = (lift: number, set: number) => {
    const { name, sets } = draft.lifts[lift];
    const earlier = before.get(name)?.all ?? [];
    return earlier.length > 0 && sets[set].done && isBest(read(sets[set]), [...earlier, ...sets.slice(0, set).filter(s => s.done).map(read)]);
  };

  const save = async () => {
    if (!finishing) return;
    setState('saving');
    const workout: Workout = {
      id: crypto.randomUUID(), date: finishing.date, workout_type: 'strength', workout_name: draft.name.trim() || 'Strength',
      duration_minutes: Number(finishing.minutes), lifts: done,
    };
    if (!(await onSave(workout))) { setState('failed'); return; }
    localStorage.removeItem(KEY);
    onDone(workout, draft.lifts.filter((l, i) => l.sets.some((_, j) => isRecord(i, j))).map(l => l.name));
  };

  const input = 'w-full min-w-0 border border-line bg-raised py-2.5 text-center text-lg font-extrabold text-ink placeholder:text-faint focus:border-brand focus:outline-none';
  const minutes = Number(finishing?.minutes);
  const elapsed = Math.max(0, Math.floor((now - draft.startedAt) / 1000));

  return (
    <div className="stagger space-y-4 pb-20">
      <div className="card flex flex-wrap items-center gap-4 border-t-4 border-t-brand p-5">
        <button type="button" onClick={onLeave} aria-label="Back. Your workout is kept" className="flex h-11 w-11 items-center justify-center bg-raised text-ink hover:text-brand"><ArrowLeft size={19} /></button>
        <input value={draft.name} maxLength={60} onChange={e => setDraft({ ...draft, name: e.target.value })} aria-label="Workout name" placeholder="Name this workout" className="min-w-0 flex-1 basis-40 bg-transparent font-display text-3xl uppercase text-ink placeholder:text-faint focus:outline-none" />
        <p className="flex flex-1 items-center gap-2 font-display text-2xl text-brand sm:flex-none"><Timer size={18} />{elapsed < 3600 * 6 ? clock(elapsed) : '–'}</p>
        <button type="button" onClick={() => setFinishing({ date: formatDate(new Date(draft.startedAt)), minutes: elapsed < 3600 * 6 ? String(Math.max(1, Math.round(elapsed / 60))) : '' })}
          disabled={!done.length} className="btn-primary px-7 py-3 disabled:opacity-40">Finish</button>
      </div>

      {draft.lifts.map((lift, i) => {
        const last = before.get(lift.name)?.last ?? [];
        return (
          <section key={`${lift.name}-${i}`} className="card p-4 sm:p-5" aria-label={lift.name}>
            <div className="mb-3 flex items-center justify-between gap-3">
              <h2 className="text-2xl text-ink">{lift.name}</h2>
              <button type="button" onClick={() => setDraft(d => ({ ...d, lifts: d.lifts.filter((_, j) => j !== i) }))} aria-label={`Remove ${lift.name}`} className="p-2 text-muted hover:text-red-400"><X size={18} /></button>
            </div>
            <div className="mb-1 grid grid-cols-[1.5rem_1fr_4.5rem_4.5rem_3rem] items-center gap-2 text-center text-xs font-bold text-muted sm:grid-cols-[2rem_1fr_6rem_6rem_3rem]">
              <span>Set</span><span className="text-left">Last time</span><span>kg</span><span>Reps</span><span />
            </div>
            {lift.sets.map((set, j) => (
              <div key={j} className={`grid grid-cols-[1.5rem_1fr_4.5rem_4.5rem_3rem] items-center gap-2 py-1 transition-colors sm:grid-cols-[2rem_1fr_6rem_6rem_3rem] ${set.done ? 'bg-brand/10' : ''}`}>
                <span className="text-center font-display text-xl text-muted">{j + 1}</span>
                <span className="min-w-0 whitespace-nowrap text-sm font-bold text-muted">
                  {isRecord(i, j) ? <span className="animate-fade-up inline-flex items-center gap-1 bg-brand px-2 py-0.5 text-xs font-extrabold text-black"><Trophy size={12} /> Best</span> : last[j] ? (last[j].kg > 0 ? `${last[j].kg} × ${last[j].reps}` : `${last[j].reps} reps`) : '–'}
                </span>
                <input type="number" inputMode="decimal" min="0" max="999" step="any" value={set.kg} placeholder={last[j] ? String(last[j].kg) : '0'} disabled={set.done}
                  onChange={e => changeSet(i, j, { kg: e.target.value })} aria-label={`Set ${j + 1}, kg`} className={input} />
                <input type="number" inputMode="numeric" min="1" max="999" value={set.reps} placeholder={last[j] ? String(last[j].reps) : ''} disabled={set.done}
                  onChange={e => changeSet(i, j, { reps: e.target.value })} aria-label={`Set ${j + 1}, reps`} className={input} />
                <button type="button" onClick={() => tick(i, j)} aria-pressed={set.done} aria-label={`Set ${j + 1} done`}
                  className={`flex h-12 items-center justify-center active:scale-90 ${set.done ? 'bg-brand text-black' : 'bg-raised text-muted hover:text-brand'}`}><Check size={20} strokeWidth={3} /></button>
              </div>
            ))}
            <div className="mt-3 flex gap-2">
              <button type="button" onClick={() => changeSets(i, sets => { const prev = sets.at(-1); return [...sets, { kg: prev?.kg ?? '', reps: prev?.reps ?? '', done: false }]; })}
                className="flex flex-1 items-center justify-center gap-2 bg-raised py-2.5 text-sm font-extrabold text-brand hover:bg-line"><Plus size={15} /> Add set</button>
              {lift.sets.length > 1 && <button type="button" onClick={() => changeSets(i, sets => sets.slice(0, -1))} className="bg-raised px-4 text-sm font-bold text-muted hover:text-ink">Remove last</button>}
            </div>
          </section>
        );
      })}

      <button type="button" onClick={() => setPicking(true)} className="flex w-full items-center justify-center gap-2 border-2 border-dashed border-line py-5 font-extrabold text-ink hover:border-brand hover:text-brand"><Plus size={18} /> Add an exercise</button>
      <button type="button" onClick={() => setLeaving(true)} className="mx-auto block p-2 text-sm font-bold text-muted hover:text-red-400">Throw this workout away</button>

      {restUntil !== null && rest > 0 && (
        <div role="timer" aria-label="Rest" className="animate-fade-up fixed bottom-24 left-4 right-4 z-30 mx-auto max-w-md overflow-hidden bg-raised shadow-2xl lg:bottom-6 lg:left-64">
          <div className="h-1 origin-left bg-brand transition-transform duration-500 ease-linear" style={{ transform: `scaleX(${Math.min(rest / REST_SECONDS, 1)})` }} />
          <div className="flex items-center gap-3 px-5 py-3">
            <p className="flex-1 font-bold text-muted">Rest <span className="ml-2 font-display text-3xl text-ink">{clock(rest)}</span></p>
            <button type="button" onClick={() => setRestUntil(restUntil + 30_000)} className="bg-surface px-3 py-2 text-sm font-extrabold text-ink hover:text-brand">+30 s</button>
            <button type="button" onClick={() => setRestUntil(null)} className="bg-brand px-4 py-2 text-sm font-extrabold text-black">Skip</button>
          </div>
        </div>
      )}

      {picking && <PickLift recent={recent} conditions={conditions} onClose={() => setPicking(false)} onPick={name => {
        const sets = Math.max(lastTime(workouts, name).length, 3);
        setDraft(d => ({ ...d, lifts: [...d.lifts, { name, sets: Array.from({ length: sets }, () => ({ kg: '', reps: '', done: false })) }] }));
        setPicking(false);
      }} />}

      {finishing && (
        <Dialog title="Finish workout" onClose={() => setFinishing(null)}>
          <form onSubmit={e => { e.preventDefault(); if (minutes >= 1 && minutes <= 600 && state !== 'saving') save(); }} className="space-y-5">
            <p className="text-ink"><span className="font-extrabold">{countSets(done)} sets</span>{volume(done) > 0 && <> and <span className="font-extrabold">{Math.round(volume(done)).toLocaleString()} kg</span> moved in total</>}.</p>
            {open > 0 && <p className="border-l-4 border-l-warn bg-raised px-4 py-3 text-sm font-bold text-ink">{open} {open === 1 ? 'set is' : 'sets are'} filled in but not ticked, and will be left out.</p>}
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-bold text-muted">Minutes
                <input type="number" required min="1" max="600" value={finishing.minutes} onChange={e => setFinishing({ ...finishing, minutes: e.target.value })} className={`${input} mt-1.5`} />
              </label>
              <label className="block text-sm font-bold text-muted">Day
                <input type="date" required max={formatDate(new Date())} value={finishing.date} onChange={e => setFinishing({ ...finishing, date: e.target.value })} className={`${input} mt-1.5`} />
              </label>
            </div>
            {state === 'failed' && <p role="alert" className="text-sm font-bold text-red-400">Not saved. Your workout is still here, please try again.</p>}
            <button type="submit" disabled={state === 'saving'} className="btn-primary w-full justify-center py-3 disabled:opacity-50">{state === 'saving' ? 'Saving…' : 'Save workout'}</button>
          </form>
        </Dialog>
      )}

      {leaving && (
        <Dialog title="Throw it away?" onClose={() => setLeaving(false)}>
          <p className="mb-5 text-ink">This workout and its sets will be gone.</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => setLeaving(false)} className="btn-primary flex-1 justify-center py-3">Keep it</button>
            <button type="button" onClick={() => { localStorage.removeItem(KEY); onDiscard(); }} className="flex-1 bg-red-600 py-3 font-extrabold text-white hover:bg-red-700">Throw away</button>
          </div>
        </Dialog>
      )}
    </div>
  );
}
