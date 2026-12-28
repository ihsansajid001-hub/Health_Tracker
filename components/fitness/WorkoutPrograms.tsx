'use client';

import { useState } from 'react';
import { Play, Clock, Target, Trophy, CheckCircle, ChevronRight, Dumbbell, Calendar, Zap, ShieldAlert } from 'lucide-react';
import Dialog from '@/components/ui/Dialog';
import { finishedWorkout, joinProgram, type ProgramProgress } from '@/lib/progress';
import { supabase } from '@/lib/supabase/client';
import { useProgress } from '@/lib/useProgress';
import { formatDate } from '@/lib/utils/calculations';
import { PROGRAMS, isProgramUnsuitable, nextWorkout, totalWorkouts, type WorkoutProgram } from '@/services/workoutPrograms';

const DIFFICULTY = {
  beginner:     { pill: 'bg-green-500/10 text-green-400 border border-green-500/40', bar: 'bg-emerald-400' },
  intermediate: { pill: 'bg-warn/10 text-warn border border-warn/40',       bar: 'bg-warn' },
  advanced:     { pill: 'bg-red-500/10 text-red-400 border border-red-500/40',             bar: 'bg-red-400' },
};

const averageMinutes = (program: WorkoutProgram) => {
  const minutes = Array.from({ length: totalWorkouts(program) }, (_, i) => nextWorkout(program, i)!.minutes);
  return Math.round(minutes.reduce((a, b) => a + b, 0) / minutes.length);
};

export default function WorkoutPrograms({ userConditions = [] }: { userConditions?: string[] }) {
  // Finished workouts are also saved to the workout log.
  const { value: progress, status, load, save } = useProgress<ProgramProgress>('program', joinProgram);
  const [chosenView, setView] = useState<'list' | 'current' | 'workout' | null>(null);
  const [logId, setLogId] = useState(''); // one per workout, so trying again never logs it twice
  const [switchTo, setSwitchTo] = useState<WorkoutProgram | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const program = PROGRAMS.find(p => p.id === progress?.program_id);
  const view = chosenView ?? (program ? 'current' : 'list');
  const total = program ? totalWorkouts(program) : 0;
  const done = Math.min(progress?.completed_workouts ?? 0, total);
  const workout = program ? nextWorkout(program, done, userConditions) : null;
  const unsuitable = program ? isProgramUnsuitable(program, userConditions) : false;
  const doneToday = progress?.last_workout_date === formatDate(new Date());

  const startProgram = async (next: WorkoutProgram) => {
    setSaving(true);
    setError('');
    const saved = await save(() => ({ program_id: next.id, completed_workouts: 0, start_date: formatDate(new Date()) }));
    setSaving(false);
    setSwitchTo(null);
    if (saved) setView('current');
    else setError('The program was not started. Please try again.');
  };

  const chooseProgram = (next: WorkoutProgram) => (program && done > 0 && done < total ? setSwitchTo(next) : startProgram(next));

  const finishWorkout = async () => {
    if (!program || !workout) return;
    setSaving(true);
    setError('');
    const today = formatDate(new Date());
    const { data: { user } } = await supabase.auth.getUser();
    const { error: failed } = await supabase.from('workout_logs').upsert({
      id: logId, user_id: user?.id, date: today, workout_type: 'program', program_name: program.name,
      workout_name: workout.name, duration_minutes: workout.minutes, exercises_completed: workout.exercises.length,
    });
    const saved = !failed && await save(current => finishedWorkout(current, program.id, done + 1, today));
    setSaving(false);
    if (saved) setView('current');
    else setError('Your workout was not saved. Please try again.');
  };

  // ── Workout detail view ──────────────────────────────────────────────────────
  if (view === 'workout' && workout && !unsuitable) return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => setView('current')} className="flex items-center gap-1.5 text-[12px] font-bold text-muted hover:text-ink transition-colors">
          <ChevronRight size={14} className="rotate-180" /> Back
        </button>
        <span className="text-[11px] font-black text-muted">Week {workout.week} · Day {workout.day}</span>
      </div>

      <div className="bg-raised border border-line p-5">
        <h3 className="text-[16px] text-ink mb-1">{workout.name}</h3>
        <div className="flex items-center gap-3 text-[11px] text-muted mb-4">
          <span className="flex items-center gap-1"><Clock size={11} />about {workout.minutes} min</span>
          <span className="flex items-center gap-1"><Target size={11} />{workout.exercises.length} exercises</span>
        </div>
        <p className="text-[12px] text-muted mb-4">Warm up for 3 minutes first: walk on the spot and move your arms and hips.</p>
        {workout.skipped.length > 0 && (
          <p className="flex items-start gap-2 text-[12px] font-semibold text-warn bg-warn/10 p-3 mb-4">
            <ShieldAlert size={15} className="flex-shrink-0 mt-px" /> Left out because of your health conditions: {workout.skipped.join(', ')}.
          </p>
        )}
        <div className="space-y-2">
          {workout.exercises.map((ex, i) => (
            <div key={ex.name} className="bg-surface border border-line px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 bg-raised flex items-center justify-center text-[11px] font-black text-muted">{i + 1}</span>
                  <span className="text-[13px] font-black text-ink">{ex.name}</span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-muted">
                  <span><strong className="text-ink">{ex.sets}</strong> sets</span>
                  <span><strong className="text-ink">{ex.reps}</strong>{/\d$/.test(ex.reps) && ' reps'}</span>
                  <span><strong className="text-ink">{ex.rest}s</strong> rest</span>
                </div>
              </div>
              {ex.notes && <p className="text-[11px] text-warn mt-1.5 ml-8">💡 {ex.notes}</p>}
            </div>
          ))}
        </div>
        {error && <p role="alert" className="text-[12px] font-semibold text-red-400 mt-4">{error}</p>}
        <button onClick={finishWorkout} disabled={saving}
          className="w-full mt-5 py-3 bg-brand hover:bg-brand-dark disabled:opacity-50 text-black text-[13px] font-black flex items-center justify-center gap-2 transition-all">
          <CheckCircle size={15} /> {saving ? 'Saving…' : 'Complete Workout'}
        </button>
        <p className="text-[11px] text-muted mt-3 text-center">Stop and get help for chest pain, fainting, trouble breathing or severe pain.</p>
      </div>
    </div>
  );

  // ── Current program ──────────────────────────────────────────────────────────
  if (view !== 'list' && progress && program) {
    const percent = Math.round((done / total) * 100);
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <button onClick={() => setView('list')} className="flex items-center gap-1.5 text-[12px] font-bold text-muted hover:text-ink transition-colors">
            <ChevronRight size={14} className="rotate-180" /> All Programs
          </button>
          <span className="text-[11px] font-black text-muted">{done} of {total} workouts</span>
        </div>

        <div className="bg-raised border border-line p-5">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[16px] text-ink">{program.name}</h2>
              <p className="text-[12px] text-muted mt-0.5">{program.description}</p>
            </div>
            <span className={`flex-shrink-0 px-2.5 py-1 text-[11px] font-black capitalize ${DIFFICULTY[program.difficulty].pill}`}>{program.difficulty}</span>
          </div>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[11px] font-black uppercase text-muted">Progress</span>
            <span className="text-[11px] font-black text-ink">{percent}%</span>
          </div>
          <div className="w-full h-2 bg-line overflow-hidden">
            <div className="h-full bg-brand transition-all duration-500" style={{ width: `${percent}%` }} />
          </div>
        </div>

        {unsuitable ? (
          <p className="flex items-start gap-2 text-[13px] font-semibold text-warn bg-warn/10 p-4">
            <ShieldAlert size={17} className="flex-shrink-0 mt-px" /> This program does not suit the health conditions in your settings. Please choose another one.
          </p>
        ) : !workout ? (
          <div className="flex items-center gap-3 p-4 bg-green-500/10 border border-green-500/40">
            <Trophy size={20} className="text-green-400 flex-shrink-0" />
            <div>
              <p className="text-[13px] font-black text-green-400">Program complete! 🎉</p>
              <p className="text-[11px] text-green-400">You finished all {total} workouts of {program.name}.</p>
            </div>
          </div>
        ) : (
          <div className="bg-surface border border-line p-4">
            <p className="text-[11px] font-bold text-muted mb-2">
              {doneToday ? 'You are done for today. Rest, and come back tomorrow for:' : `Next: week ${workout.week}, day ${workout.day}`}
            </p>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-[14px] text-ink">{workout.name}</h3>
                <div className="flex items-center gap-3 text-[11px] text-muted mt-1">
                  <span className="flex items-center gap-1"><Clock size={11} />about {workout.minutes} min</span>
                  <span className="flex items-center gap-1"><Target size={11} />{workout.exercises.length} exercises</span>
                </div>
              </div>
              <button onClick={() => { setError(''); setLogId(crypto.randomUUID()); setView('workout'); }}
                className={`flex items-center gap-1.5 px-4 py-2 text-[12px] font-black transition-colors ${
                  doneToday ? 'bg-raised text-muted hover:bg-line' : 'bg-brand text-black hover:bg-brand-dark'
                }`}>
                <Play size={12} fill="currentColor" /> {doneToday ? 'Start anyway' : 'Start'}
              </button>
            </div>
          </div>
        )}
        <p className="text-[11px] text-muted">Aim for {program.sessions.length} workouts a week and rest on the other days.</p>
      </div>
    );
  }

  // ── Programs list ────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] text-ink">Workout Programs</h2>
        {program && (
          <button onClick={() => setView('current')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-brand text-black text-[11px] font-black hover:bg-brand-dark transition-colors">
            <Zap size={11} /> Current Program
          </button>
        )}
      </div>

      {status === 'failed' && <p role="alert" className="text-sm font-bold text-red-400">Your progress could not be loaded. <button type="button" onClick={load} className="underline">Try again</button></p>}
      {error && <p role="alert" className="text-sm font-bold text-red-400">{error}</p>}
      {switchTo && program && (
        <Dialog title="Switch program?" onClose={() => setSwitchTo(null)}>
          <p className="text-muted">You finished {done} of {total} workouts in {program.name}. If you start {switchTo.name}, your place there is lost. Your logged workouts stay.</p>
          <div className="mt-6 flex gap-3">
            <button type="button" onClick={() => setSwitchTo(null)} className="flex-1 bg-raised py-3 font-extrabold text-ink hover:bg-line">Stay</button>
            <button type="button" disabled={saving} onClick={() => startProgram(switchTo)} className="flex-1 bg-brand py-3 font-extrabold text-black disabled:opacity-50">Switch</button>
          </div>
        </Dialog>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {PROGRAMS.map(prog => {
          const style = DIFFICULTY[prog.difficulty];
          const active = progress?.program_id === prog.id && done < total;
          const blocked = isProgramUnsuitable(prog, userConditions);
          return (
            <div key={prog.id} className={`bg-surface border overflow-hidden transition-all ${active ? 'border-line' : 'border-line'} ${blocked ? 'opacity-70' : ''}`}>
              <div className={`h-1 w-full ${style.bar}`} />
              <div className="p-5">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-[14px] text-ink leading-snug pr-2">{prog.name}</h3>
                  <span className={`flex-shrink-0 px-2 py-0.5 text-[11px] font-black capitalize ${style.pill}`}>{prog.difficulty}</span>
                </div>
                <p className="text-[11px] text-muted mb-4 leading-relaxed">{prog.description}</p>

                <div className="grid grid-cols-3 gap-2 mb-4">
                  {[
                    { icon: Calendar, label: 'Weeks', val: prog.weeks },
                    { icon: Dumbbell, label: 'Per week', val: `${prog.sessions.length}×` },
                    { icon: Clock, label: 'Average', val: `${averageMinutes(prog)} min` },
                  ].map(m => (
                    <div key={m.label} className="bg-raised p-2.5 text-center">
                      <m.icon size={12} className="text-muted mx-auto mb-1" />
                      <p className="text-[12px] font-black text-ink">{m.val}</p>
                      <p className="text-[9px] text-muted">{m.label}</p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1 mb-4">
                  {prog.targets.map(t => (
                    <span key={t} className="px-2 py-0.5 bg-raised text-muted text-[11px] font-bold">{t}</span>
                  ))}
                </div>
                <ul className="space-y-1 mb-4">
                  {prog.benefits.map(b => (
                    <li key={b} className="flex items-center gap-1.5 text-[11px] text-muted">
                      <span className="w-1 h-1 rounded-full bg-faint flex-shrink-0" />{b}
                    </li>
                  ))}
                </ul>

                {blocked ? (
                  <p className="py-2.5 text-[12px] font-black flex items-center justify-center gap-2 bg-warn/10 text-warn">
                    <ShieldAlert size={13} /> Not suitable for you
                  </p>
                ) : (
                  <button onClick={() => chooseProgram(prog)} disabled={status !== 'ready' || saving || active}
                    className={`w-full py-2.5 text-[12px] font-black flex items-center justify-center gap-2 transition-all ${
                      active ? 'bg-green-500/10 text-green-400 border border-green-500/40 cursor-default' : 'bg-brand text-black hover:bg-brand-dark'
                    }`}>
                    {active ? <><CheckCircle size={13} /> Active Program</> : <><Play size={13} fill="currentColor" /> Start Program</>}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
