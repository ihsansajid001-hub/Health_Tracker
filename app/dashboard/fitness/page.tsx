'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { supabase } from '@/lib/supabase/client';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import ExerciseLibrary from '@/components/fitness/ExerciseLibrary';
import WorkoutPrograms from '@/components/fitness/WorkoutPrograms';
import RestTimer from '@/components/fitness/RestTimer';
import ExerciseAnimation from '@/components/fitness/ExerciseAnimation';
import { Dumbbell, BookOpen, Timer, TrendingUp } from 'lucide-react';
import ActivityLog from '@/components/fitness/ActivityLog';

type Tab = 'activity' | 'library' | 'programs' | 'timer';

// ─── Page ─────────────────────────────────────────────────────────────────────
export default function FitnessPage() {
  const [tab, setTab] = useState<Tab>('activity');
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
    { id: 'activity', label: 'Activity',         icon: TrendingUp },
    { id: 'library',  label: 'Exercise Library', icon: BookOpen },
    { id: 'programs', label: 'Programs',         icon: Dumbbell },
    { id: 'timer',    label: 'Rest Timer',       icon: Timer },
  ];

  return (
    <DashboardLayout>
      <div className="max-w-[1100px] mx-auto pb-14">

        {/* ── Page hero ── */}
        <div className="flex items-center justify-between pt-2 pb-5">
          <div>
            <p className="text-xs font-black uppercase tracking-widest text-gray-400 mb-0.5">Fitness</p>
            <h1 className="text-2xl font-black text-gray-900">Your Workouts</h1>
          </div>
        </div>

        {/* ── Tab bar ── */}
        <div className="flex gap-2 mb-5 overflow-x-auto pb-0.5 scrollbar-hide">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl font-bold text-[13px] whitespace-nowrap transition-all ${
                tab === t.id
                  ? 'bg-gray-900 text-white shadow-md'
                  : 'bg-white text-gray-500 border border-gray-200 hover:border-gray-300 hover:text-gray-700'
              }`}>
              <t.icon size={14} />
              {t.label}
            </button>
          ))}
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            ACTIVITY
        ══════════════════════════════════════════════════════════════════ */}
        {tab === 'activity' && <ActivityLog />}

        {/* ══════════════════════════════════════════════════════════════════
            EXERCISE LIBRARY
        ══════════════════════════════════════════════════════════════════ */}
        {tab === 'library' && (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
              <p className={`mb-4 text-xs font-semibold ${conditionsFailed ? 'text-red-600' : 'text-gray-500'}`}>
                {conditionsFailed
                  ? 'We could not load your health conditions, so exercises are not checked for you right now.'
                  : conditions?.length
                    ? 'Exercises are checked against your health conditions. '
                    : 'Have an injury or health condition? Add it and unsuitable exercises are blocked. '}
                <Link href="/dashboard/settings" className="text-orange-600 underline">Open settings</Link>
              </p>
              <ExerciseLibrary userConditions={conditions ?? []} onStartExercise={name => setExercise(name)} />
            </div>
            {exercise && (
              <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-[15px] font-black text-gray-900">Now: {exercise}</h3>
                  <button onClick={() => setExercise(null)}
                    className="text-[11px] font-bold text-gray-400 hover:text-gray-700 bg-gray-100 hover:bg-gray-200 px-3 py-1.5 rounded-lg transition-colors">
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
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            {conditionsFailed && (
              <p className="mb-4 text-xs font-semibold text-red-600">We could not load your health conditions, so these workouts are not checked for you right now.</p>
            )}
            {(conditions || conditionsFailed) && <WorkoutPrograms userConditions={conditions ?? []} />}
          </div>
        )}

        {/* ══════════════════════════════════════════════════════════════════
            REST TIMER
        ══════════════════════════════════════════════════════════════════ */}
        {tab === 'timer' && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <RestTimer />
          </div>
        )}

      </div>
    </DashboardLayout>
  );
}
