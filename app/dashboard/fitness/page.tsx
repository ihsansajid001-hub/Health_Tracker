'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase/client';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import ExerciseLibrary from '@/components/fitness/ExerciseLibrary';
import WorkoutPrograms from '@/components/fitness/WorkoutPrograms';
import RestTimer from '@/components/fitness/RestTimer';
import ExerciseAnimation from '@/components/fitness/ExerciseAnimation';
import { Activity, BookOpen, Dumbbell, Timer, TrendingUp } from 'lucide-react';
import ActivityLog from '@/components/fitness/ActivityLog';
import LiftProgress from '@/components/fitness/LiftProgress';
import StrengthWorkout, { type Draft } from '@/components/fitness/StrengthWorkout';
import WeightLog from '@/components/fitness/WeightLog';
import { useToast } from '@/components/ui/Toast';
import { useWorkouts } from '@/lib/useWorkouts';

type Tab = 'activity' | 'progress' | 'library' | 'programs' | 'timer';

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function FitnessPage() {
  const [tab, setTab] = useState<Tab>('activity');
  const [session, setSession] = useState<Draft | null>(null);
  const store = useWorkouts();
  const { toast, say, complain } = useToast();
  const [exercise, setExercise] = useState<string | null>(null);
  const [conditions, setConditions] = useState<string[] | null>(null);
  const [conditionsFailed, setConditionsFailed] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data, error } = await supabase.from('user_profiles').select('medical_conditions').eq('user_id', user.id).maybeSingle();
      if (error) setConditionsFailed(true);
      else setConditions(data?.medical_conditions ?? []);
    })();
  }, []);

  const TABS: { id: Tab; label: string; icon: any }[] = [
    { id: 'activity', label: 'Activity',         icon: Activity },
    { id: 'progress', label: 'Progress',         icon: TrendingUp },
    { id: 'library',  label: 'Exercise Library', icon: BookOpen },
    { id: 'programs', label: 'Programs',         icon: Dumbbell },
    { id: 'timer',    label: 'Rest Timer',       icon: Timer },
  ];

  const openTab = (next: Tab) => {
    setTab(next);
    if (next === 'activity') store.reload(); // a program may have added a workout
  };

  if (session) return (
    <DashboardLayout>
      <div className="mx-auto max-w-2xl">
        <StrengthWorkout start={session} workouts={store.workouts} conditions={conditions ?? []} onSave={store.save}
          onLeave={() => setSession(null)} onDiscard={() => setSession(null)}
          onDone={(workout, records) => {
            setSession(null);
            window.scrollTo({ top: 0 });
            say(records.length ? `Saved. New best: ${records.join(', ')}` : 'Workout saved', () => store.remove(workout.id));
          }} />
      </div>
    </DashboardLayout>
  );

  return (
    <DashboardLayout>
      <div className="stagger max-w-[1100px] mx-auto pb-14">

        {/* ── Page hero ── */}
        <div className="flex items-center justify-between pt-2 pb-5">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-muted mb-0.5">Fitness</p>
            <h1 className="text-4xl md:text-5xl font-display text-ink">Your Workouts</h1>
          </div>
        </div>

        {/* ── Tab bar ── */}
        <div className="flex gap-2 mb-5 overflow-x-auto pb-0.5 scrollbar-hide">
          {TABS.map(t => (
            <button key={t.id} onClick={() => openTab(t.id)} aria-pressed={tab === t.id}
              className={`flex flex-shrink-0 items-center gap-2 px-4 py-2 font-bold text-[13px] whitespace-nowrap transition-all ${
                tab === t.id
                  ? 'bg-brand text-black'
                  : 'bg-surface text-muted border border-line hover:border-faint hover:text-ink'
              }`}>
              <t.icon size={14} />
              {t.label}
            </button>
          ))}
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            ACTIVITY
        ══════════════════════════════════════════════════════════════════ */}
        {tab === 'activity' && <ActivityLog store={store} onStart={setSession} say={say} complain={complain} />}

        {tab === 'progress' && (
          <div className="space-y-5">
            <LiftProgress workouts={store.workouts} />
            <WeightLog userId={store.userId} />
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            EXERCISE LIBRARY
        ══════════════════════════════════════════════════════════════════ */}
        {tab === 'library' && (
          <div className="space-y-4">
            <div className="bg-surface border border-line p-5">
              <p className={`mb-4 text-xs font-semibold ${conditionsFailed ? 'text-red-400' : 'text-muted'}`}>
                {conditionsFailed
                  ? 'We could not load your health conditions, so exercises are not checked for you right now.'
                  : conditions?.length
                    ? 'Exercises are checked against your health conditions. '
                    : 'Have an injury or health condition? Add it and unsuitable exercises are blocked. '}
                <Link href="/dashboard/settings" className="text-brand underline">Open settings</Link>
              </p>
              <ExerciseLibrary userConditions={conditions ?? []} onStartExercise={name => setExercise(name)} />
            </div>
            {exercise && (
              <div className="bg-surface border border-line p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[15px] text-ink">Now: {exercise}</h3>
                  <button onClick={() => setExercise(null)}
                    className="text-[11px] font-bold text-muted hover:text-ink bg-raised hover:bg-line px-3 py-1.5 transition-colors">
                    ✕ Close
                  </button>
                </div>
                <ExerciseAnimation exerciseName={exercise} duration={30} reps={10}
                  onComplete={() => setExercise(null)} showVoiceCoach />
              </div>
            )}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            PROGRAMS
        ══════════════════════════════════════════════════════════════════ */}
        {tab === 'programs' && (
          <div className="bg-surface border border-line p-5">
            {conditionsFailed && (
              <p className="mb-4 text-xs font-semibold text-red-400">We could not load your health conditions, so these workouts are not checked for you right now.</p>
            )}
            {(conditions || conditionsFailed) && <WorkoutPrograms userConditions={conditions ?? []} />}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            REST TIMER
        ══════════════════════════════════════════════════════════════════ */}
        {tab === 'timer' && (
          <div className="bg-surface border border-line p-5">
            <RestTimer />
          </div>
        )}

      </div>
      {toast}
    </DashboardLayout>
  );
}
