'use client';

import { useState } from 'react';
import { Play, Clock, Flame, AlertTriangle, ShieldAlert } from 'lucide-react';
import exercisesData from '@/data/exercises.json';
import { checkExerciseSafety } from '@/lib/safety/medicalConditions';

interface ExerciseLibraryProps {
  userConditions?: string[];
  onStartExercise?: (exerciseId: string) => void;
}

const DIFFICULTY_STYLES: Record<string, { pill: string; dot: string }> = {
  beginner:     { pill: 'bg-green-500/10 text-green-400 border border-green-500/40',  dot: 'bg-emerald-400' },
  intermediate: { pill: 'bg-warn/10 text-warn border border-warn/40',        dot: 'bg-warn' },
  advanced:     { pill: 'bg-red-500/10 text-red-400 border border-red-500/40',              dot: 'bg-red-400' },
};

export default function ExerciseLibrary({ userConditions = [], onStartExercise }: ExerciseLibraryProps) {
  const [category, setCategory] = useState(exercisesData.categories[0].id);
  const [difficulty, setDifficulty] = useState('all');

  const currentCat = exercisesData.categories.find(c => c.id === category);
  const exercises = (currentCat?.exercises ?? []).filter(e =>
    difficulty === 'all' || e.difficulty === difficulty
  );

  return (
    <div className="space-y-5">

      {/* Category tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {exercisesData.categories.map(cat => (
          <button key={cat.id} onClick={() => setCategory(cat.id)}
            className={`flex items-center gap-1.5 px-3.5 py-2 text-[12px] font-bold whitespace-nowrap transition-all ${
              category === cat.id
                ? 'bg-brand text-black'
                : 'bg-raised text-muted hover:bg-line hover:text-ink'
            }`}>
            <span>{cat.icon}</span>
            <span>{cat.name}</span>
          </button>
        ))}
      </div>

      {/* Difficulty filter */}
      <div className="flex gap-2">
        {['all', 'beginner', 'intermediate', 'advanced'].map(d => (
          <button key={d} onClick={() => setDifficulty(d)}
            className={`px-3.5 py-1.5 text-[12px] font-bold capitalize transition-all ${
              difficulty === d
                ? 'bg-brand text-black'
                : 'bg-raised text-muted hover:bg-line hover:text-ink'
            }`}>
            {d}
          </button>
        ))}
      </div>

      {/* Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {exercises.map(ex => {
          const safety = checkExerciseSafety(ex.name, ex.difficulty, {
            conditions: userConditions as any[], allergies: [], medications: [],
            age: 30, weight: 70, height: 170, gender: 'male',
          });
          // The exercise data also lists who should skip each move.
          const listed = ex.contraindications.some(c => userConditions.includes(c === 'lower_back_pain' ? 'herniated_disc' : c));
          const blocked = !safety.isSafe || listed;
          // When blocked, show the reason for the block rather than general advice.
          const advice = blocked ? safety.blockers.find(b => b.startsWith('⛔')) : [...safety.blockers, ...safety.warnings][0];
          const ds = DIFFICULTY_STYLES[ex.difficulty] ?? DIFFICULTY_STYLES.beginner;

          return (
            <div key={ex.id}
              className={`bg-surface border border-line overflow-hidden transition-all ${blocked ? 'opacity-60' : ''}`}>

              {/* Header */}
              <div className="px-4 pt-4 pb-3 border-b border-line">
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-[14px] text-ink leading-snug">{ex.name}</h3>
                  <span className={`flex-shrink-0 flex items-center gap-1 px-2 py-0.5 text-[11px] font-black capitalize ${ds.pill}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${ds.dot}`} />
                    {ex.difficulty}
                  </span>
                </div>
                <p className="text-[11px] text-muted mt-1.5 leading-relaxed line-clamp-2">{ex.instructions}</p>
              </div>

              {/* Stats */}
              <div className="px-4 py-3 space-y-3">
                <div className="grid grid-cols-2 gap-2">
                  {ex.reps && (
                    <div className="bg-raised px-3 py-2">
                      <p className="text-[9px] font-black uppercase text-muted mb-0.5">Reps</p>
                      <p className="text-[13px] font-black text-ink">{ex.reps}</p>
                    </div>
                  )}
                  {ex.sets && (
                    <div className="bg-raised px-3 py-2">
                      <p className="text-[9px] font-black uppercase text-muted mb-0.5">Sets</p>
                      <p className="text-[13px] font-black text-ink">{ex.sets}</p>
                    </div>
                  )}
                  <div className="bg-raised px-3 py-2 flex items-center gap-1.5">
                    <Clock size={11} className="text-muted flex-shrink-0" />
                    <div>
                      <p className="text-[9px] font-black uppercase text-muted">Duration</p>
                      <p className="text-[13px] font-black text-ink">{ex.duration}s</p>
                    </div>
                  </div>
                  <div className="body-number bg-brand/10 px-3 py-2 flex items-center gap-1.5">
                    <Flame size={11} className="text-brand flex-shrink-0" />
                    <div>
                      <p className="text-[9px] font-black uppercase text-brand">Calories</p>
                      <p className="text-[13px] font-black text-ink">{ex.calories} cal</p>
                    </div>
                  </div>
                </div>

                {/* Muscles */}
                <div className="flex flex-wrap gap-1">
                  {ex.targetMuscles.map(m => (
                    <span key={m} className="px-2 py-0.5 bg-brand/10 text-brand text-[11px] font-bold border border-brand/40">
                      {m.replace('_', ' ')}
                    </span>
                  ))}
                </div>

                {/* Safety */}
                {blocked && (
                  <div className="flex items-start gap-2 p-3 bg-red-500/10 border border-red-500/40">
                    <ShieldAlert size={14} className="text-red-400 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-[11px] font-black text-red-400 mb-0.5">Not safe for you</p>
                      <p className="text-[11px] text-red-400">{advice ?? 'Not advised with a health condition you listed.'}</p>
                    </div>
                  </div>
                )}
                {!blocked && advice && (
                  <div className="flex items-start gap-2 p-3 bg-warn/10 border border-warn/40">
                    <AlertTriangle size={14} className="text-warn flex-shrink-0 mt-0.5" />
                    <p className="text-[11px] text-warn font-semibold">{advice}</p>
                  </div>
                )}

                {/* CTA */}
                <button
                  onClick={() => !blocked && onStartExercise?.(ex.id)}
                  disabled={blocked}
                  className={`w-full py-2.5 text-[12px] font-black flex items-center justify-center gap-2 transition-all ${
                    blocked
                      ? 'bg-raised text-muted cursor-not-allowed'
                      : 'bg-brand text-black hover:bg-brand-dark'
                  }`}>
                  <Play size={13} fill="currentColor" />
                  {blocked ? 'Not Available' : 'Start Exercise'}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {exercises.length === 0 && (
        <div className="text-center py-16 text-muted">
          <p className="text-[13px] font-semibold">No exercises for this filter</p>
        </div>
      )}
    </div>
  );
}
