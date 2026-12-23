'use client';

import { useEffect, useState } from 'react';
import { Play, Clock, Target, Trophy, CheckCircle, ChevronRight, Dumbbell, Calendar, Zap, ShieldAlert } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils/calculations';
import { PROGRAMS, isProgramUnsuitable, nextWorkout, totalWorkouts, type WorkoutProgram } from '@/services/workoutPrograms';

interface Progress {
  program_id: string;
  completed_workouts: number;
  start_date: string;
  last_workout_date?: string;
}

const DIFFICULTY = {
  beginner:     { pill: 'bg-emerald-50 text-emerald-600 border border-emerald-100', bar: 'bg-emerald-400' },
  intermediate: { pill: 'bg-amber-50 text-amber-600 border border-amber-100',       bar: 'bg-amber-400' },
  advanced:     { pill: 'bg-red-50 text-red-600 border border-red-100',             bar: 'bg-red-400' },
};

const averageMinutes = (program: WorkoutProgram) => {
  const minutes = Array.from({ length: totalWorkouts(program) }, (_, i) => nextWorkout(program, i)!.minutes);
  return Math.round(minutes.reduce((a, b) => a + b, 0) / minutes.length);
};

export default function WorkoutPrograms({ userConditions = [] }: { userConditions?: string[] }) {
  const [userId, setUserId] = useState<string | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [view, setView] = useState<'list' | 'current' | 'workout'>('list');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  // Progress is kept on this device. Finished workouts are also saved to the workout log.
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      setUserId(user.id);
      try {
        const saved: Progress | null = JSON.parse(localStorage.getItem(`wp_${user.id}`) ?? 'null');
        if (saved && PROGRAMS.some(p => p.id === saved.program_id)) {
          setProgress(saved);
          setView('current');
        }
      } catch {}
    })();
  }, []);

  const program = PROGRAMS.find(p => p.id === progress?.program_id);
  const total = program ? totalWorkouts(program) : 0;
  const done = Math.min(progress?.completed_workouts ?? 0, total);
  const workout = program ? nextWorkout(program, done, userConditions) : null;
  const unsuitable = program ? isProgramUnsuitable(program, userConditions) : false;
  const doneToday = progress?.last_workout_date === formatDate(new Date());

  const save = (next: Progress) => {
    localStorage.setItem(`wp_${userId}`, JSON.stringify(next));
    setProgress(next);
  };

  const startProgram = (next: WorkoutProgram) => {
    if (program && done > 0 && done < total && !window.confirm(`Switch to ${next.name}? Your place in ${program.name} will be lost.`)) return;
    save({ program_id: next.id, completed_workouts: 0, start_date: formatDate(new Date()) });
    setView('current');
  };

  const finishWorkout = async () => {
    if (!progress || !program || !workout) return;
    setSaving(true);
    setError('');
    const today = formatDate(new Date());
    const { error: failed } = await supabase.from('workout_logs').insert({
      user_id: userId, date: today, workout_type: 'program', program_name: program.name,
      workout_name: workout.name, duration_minutes: workout.minutes, exercises_completed: workout.exercises.length,
    });
    setSaving(false);
    if (failed) {
      setError('Your workout was not saved. Please try again.');
      return;
    }
    save({ ...progress, completed_workouts: done + 1, last_workout_date: today });
    setView('current');
  };

  // ── Workout detail view ──────────────────────────────────────────────────────
  if (view === 'workout' && workout && !unsuitable) return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <button onClick={() => setView('current')} className="flex items-center gap-1.5 text-[12px] font-bold text-gray-500 hover:text-gray-900 transition-colors">
          <ChevronRight size={14} className="rotate-180" /> Back
        </button>
        <span className="text-[11px] font-black text-gray-400">Week {workout.week} · Day {workout.day}</span>
      </div>

      <div className="bg-gray-50 rounded-2xl border border-gray-100 p-5">
        <h3 className="text-[16px] font-black text-gray-900 mb-1">{workout.name}</h3>
        <div className="flex items-center gap-3 text-[11px] text-gray-500 mb-4">
          <span className="flex items-center gap-1"><Clock size={11} />about {workout.minutes} min</span>
          <span className="flex items-center gap-1"><Target size={11} />{workout.exercises.length} exercises</span>
        </div>
        <p className="text-[12px] text-gray-600 mb-4">Warm up for 3 minutes first: walk on the spot and move your arms and hips.</p>
        {workout.skipped.length > 0 && (
          <p className="flex items-start gap-2 text-[12px] font-semibold text-amber-700 bg-amber-50 rounded-xl p-3 mb-4">
            <ShieldAlert size={15} className="flex-shrink-0 mt-px" /> Left out because of your health conditions: {workout.skipped.join(', ')}.
          </p>
        )}
        <div className="space-y-2">
          {workout.exercises.map((ex, i) => (
            <div key={ex.name} className="bg-white rounded-xl border border-gray-100 px-4 py-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="w-6 h-6 rounded-lg bg-gray-100 flex items-center justify-center text-[10px] font-black text-gray-500">{i + 1}</span>
                  <span className="text-[13px] font-black text-gray-900">{ex.name}</span>
                </div>
                <div className="flex items-center gap-3 text-[11px] text-gray-500">
                  <span><strong className="text-gray-900">{ex.sets}</strong> sets</span>
                  <span><strong className="text-gray-900">{ex.reps}</strong>{/\d$/.test(ex.reps) && ' reps'}</span>
                  <span><strong className="text-gray-900">{ex.rest}s</strong> rest</span>
                </div>
              </div>
              {ex.notes && <p className="text-[11px] text-amber-700 mt-1.5 ml-8">💡 {ex.notes}</p>}
            </div>
          ))}
        </div>
        {error && <p role="alert" className="text-[12px] font-semibold text-red-600 mt-4">{error}</p>}
        <button onClick={finishWorkout} disabled={saving}
          className="w-full mt-5 py-3 bg-gray-900 hover:bg-gray-800 disabled:bg-gray-300 text-white rounded-xl text-[13px] font-black flex items-center justify-center gap-2 transition-all active:scale-[0.98]">
          <CheckCircle size={15} /> {saving ? 'Saving…' : 'Complete Workout'}
        </button>
        <p className="text-[11px] text-gray-500 mt-3 text-center">Stop and get help for chest pain, fainting, trouble breathing or severe pain.</p>
      </div>
    </div>
  );

  // ── Current program ──────────────────────────────────────────────────────────
  if (view !== 'list' && progress && program) {
    const percent = Math.round((done / total) * 100);
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <button onClick={() => setView('list')} className="flex items-center gap-1.5 text-[12px] font-bold text-gray-500 hover:text-gray-900 transition-colors">
            <ChevronRight size={14} className="rotate-180" /> All Programs
          </button>
          <span className="text-[11px] font-black text-gray-400">{done} of {total} workouts</span>
        </div>

        <div className="bg-gray-50 rounded-2xl border border-gray-100 p-5">
          <div className="flex items-start justify-between gap-3 mb-4">
            <div>
              <h2 className="text-[16px] font-black text-gray-900">{program.name}</h2>
              <p className="text-[12px] text-gray-500 mt-0.5">{program.description}</p>
            </div>
            <span className={`flex-shrink-0 px-2.5 py-1 rounded-xl text-[10px] font-black capitalize ${DIFFICULTY[program.difficulty].pill}`}>{program.difficulty}</span>
          </div>
          <div className="mb-1 flex items-center justify-between">
            <span className="text-[10px] font-black uppercase text-gray-400">Progress</span>
            <span className="text-[10px] font-black text-gray-700">{percent}%</span>
          </div>
          <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
            <div className="h-full bg-gray-900 rounded-full transition-all duration-500" style={{ width: `${percent}%` }} />
          </div>
        </div>

        {unsuitable ? (
          <p className="flex items-start gap-2 text-[13px] font-semibold text-amber-800 bg-amber-50 rounded-2xl p-4">
            <ShieldAlert size={17} className="flex-shrink-0 mt-px" /> This program does not suit the health conditions in your settings. Please choose another one.
          </p>
        ) : !workout ? (
          <div className="flex items-center gap-3 p-4 bg-emerald-50 border border-emerald-100 rounded-2xl">
            <Trophy size={20} className="text-emerald-500 flex-shrink-0" />
            <div>
              <p className="text-[13px] font-black text-emerald-800">Program complete! 🎉</p>
              <p className="text-[11px] text-emerald-600">You finished all {total} workouts of {program.name}.</p>
            </div>
          </div>
        ) : (
          <div className="bg-white rounded-2xl border border-gray-100 p-4">
            <p className="text-[11px] font-bold text-gray-500 mb-2">
              {doneToday ? 'You are done for today. Rest, and come back tomorrow for:' : `Next: week ${workout.week}, day ${workout.day}`}
            </p>
            <div className="flex items-center justify-between gap-3">
              <div>
                <h3 className="text-[14px] font-black text-gray-900">{workout.name}</h3>
                <div className="flex items-center gap-3 text-[11px] text-gray-500 mt-1">
                  <span className="flex items-center gap-1"><Clock size={11} />about {workout.minutes} min</span>
                  <span className="flex items-center gap-1"><Target size={11} />{workout.exercises.length} exercises</span>
                </div>
              </div>
              <button onClick={() => { setError(''); setView('workout'); }}
                className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12px] font-black transition-colors ${
                  doneToday ? 'bg-gray-100 text-gray-600 hover:bg-gray-200' : 'bg-gray-900 text-white hover:bg-gray-800'
                }`}>
                <Play size={12} fill="currentColor" /> {doneToday ? 'Start anyway' : 'Start'}
              </button>
            </div>
          </div>
        )}
        <p className="text-[11px] text-gray-500">Aim for {program.sessions.length} workouts a week and rest on the other days.</p>
      </div>
    );
  }

  // ── Programs list ────────────────────────────────────────────────────────────
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-[15px] font-black text-gray-900">Workout Programs</h2>
        {program && (
          <button onClick={() => setView('current')}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-gray-900 text-white rounded-xl text-[11px] font-black hover:bg-gray-800 transition-colors">
            <Zap size={11} /> Current Program
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {PROGRAMS.map(prog => {
          const style = DIFFICULTY[prog.difficulty];
          const active = progress?.program_id === prog.id && done < total;
          const blocked = isProgramUnsuitable(prog, userConditions);
          return (
            <div key={prog.id} className={`bg-white rounded-2xl border overflow-hidden transition-all hover:shadow-md ${active ? 'border-gray-900' : 'border-gray-100'} ${blocked ? 'opacity-70' : ''}`}>
              <div className={`h-1 w-full ${style.bar}`} />
              <div className="p-5">
                <div className="flex items-start justify-between mb-2">
                  <h3 className="text-[14px] font-black text-gray-900 leading-snug pr-2">{prog.name}</h3>
                  <span className={`flex-shrink-0 px-2 py-0.5 rounded-lg text-[10px] font-black capitalize ${style.pill}`}>{prog.difficulty}</span>
                </div>
                <p className="text-[11px] text-gray-500 mb-4 leading-relaxed">{prog.description}</p>

                <div className="grid grid-cols-3 gap-2 mb-4">
                  {[
                    { icon: Calendar, label: 'Weeks', val: prog.weeks },
                    { icon: Dumbbell, label: 'Per week', val: `${prog.sessions.length}×` },
                    { icon: Clock, label: 'Average', val: `${averageMinutes(prog)} min` },
                  ].map(m => (
                    <div key={m.label} className="bg-gray-50 rounded-xl p-2.5 text-center">
                      <m.icon size={12} className="text-gray-400 mx-auto mb-1" />
                      <p className="text-[12px] font-black text-gray-900">{m.val}</p>
                      <p className="text-[9px] text-gray-400">{m.label}</p>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap gap-1 mb-4">
                  {prog.targets.map(t => (
                    <span key={t} className="px-2 py-0.5 bg-gray-100 text-gray-600 text-[10px] font-bold rounded-lg">{t}</span>
                  ))}
                </div>
                <ul className="space-y-1 mb-4">
                  {prog.benefits.map(b => (
                    <li key={b} className="flex items-center gap-1.5 text-[11px] text-gray-600">
                      <span className="w-1 h-1 rounded-full bg-gray-400 flex-shrink-0" />{b}
                    </li>
                  ))}
                </ul>

                {blocked ? (
                  <p className="py-2.5 rounded-xl text-[12px] font-black flex items-center justify-center gap-2 bg-amber-50 text-amber-800">
                    <ShieldAlert size={13} /> Not suitable for you
                  </p>
                ) : (
                  <button onClick={() => startProgram(prog)} disabled={!userId || active}
                    className={`w-full py-2.5 rounded-xl text-[12px] font-black flex items-center justify-center gap-2 transition-all active:scale-[0.98] ${
                      active ? 'bg-emerald-50 text-emerald-700 border border-emerald-200 cursor-default' : 'bg-gray-900 text-white hover:bg-gray-800'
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
