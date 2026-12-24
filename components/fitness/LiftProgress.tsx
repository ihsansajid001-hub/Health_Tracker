'use client';

import { useMemo, useState } from 'react';
import { Trophy } from 'lucide-react';
import ProgressChart from '@/components/charts/ProgressChart';
import { progress, showSet, type Workout } from '@/lib/workouts';

export default function LiftProgress({ workouts }: { workouts: Workout[] }) {
  const lifts = useMemo(() => progress(workouts), [workouts]);
  const [picked, setPicked] = useState('');
  const lift = lifts.find(l => l.name === picked) ?? lifts[0];

  if (!lift) return (
    <div className="card p-6">
      <h2 className="text-2xl text-ink">Your strength</h2>
      <p className="mt-1 text-sm text-muted">Finish a strength workout and your best sets show up here.</p>
    </div>
  );

  const unit = lift.bodyWeight ? 'reps' : 'kg';
  return (
    <div className="card p-5 sm:p-6">
      <h2 className="mb-4 text-2xl text-ink">Your strength</h2>
      <div className="scrollbar-hide mb-6 flex gap-2 overflow-x-auto">
        {lifts.map(l => (
          <button key={l.name} type="button" onClick={() => setPicked(l.name)} aria-pressed={l === lift}
            className={`whitespace-nowrap px-4 py-2 text-sm font-extrabold ${l === lift ? 'bg-brand text-black' : 'bg-raised text-muted hover:text-ink'}`}>{l.name}</button>
        ))}
      </div>
      <div className="mb-4 flex flex-wrap gap-x-10 gap-y-3">
        <p><span className="flex items-center gap-1.5 text-xs font-bold text-muted"><Trophy size={13} className="text-brand" /> Best set</span><span className="font-display text-3xl text-ink">{showSet(lift.best)}</span></p>
        {!lift.bodyWeight && <p><span className="block text-xs font-bold text-muted">You could probably lift once</span><span className="font-display text-3xl text-ink">{Math.max(...lift.days.map(d => d.value))} kg</span></p>}
      </div>
      {lift.days.length > 1
        ? <ProgressChart data={lift.days} unit={unit} label={lift.bodyWeight ? 'Most reps' : 'Estimated one-rep max'} />
        : <p className="text-sm text-muted">Do this exercise on one more day to see a line.</p>}
      {!lift.bodyWeight && <p className="mt-3 text-xs text-muted">The one-time number is an estimate from your weight and reps (Epley formula). Don’t test it alone.</p>}
    </div>
  );
}
