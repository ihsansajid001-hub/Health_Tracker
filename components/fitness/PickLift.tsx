'use client';

import { useState } from 'react';
import { AlertTriangle, Plus, Search } from 'lucide-react';
import Dialog from '@/components/ui/Dialog';
import { checkExerciseSafety } from '@/lib/safety/medicalConditions';
import { LIFTS } from '@/lib/workouts';

interface Props { recent: string[]; conditions: string[]; onPick: (name: string) => void; onClose: () => void }

export default function PickLift({ recent, conditions, onPick, onClose }: Props) {
  const [query, setQuery] = useState('');
  const words = query.trim().toLowerCase();
  const matches = (name: string) => name.toLowerCase().includes(words);
  const groups = [{ group: 'Yours', names: recent }, ...LIFTS.map(g => ({ ...g, names: g.names.filter(n => !recent.includes(n)) }))]
    .map(g => ({ ...g, names: g.names.filter(matches) })).filter(g => g.names.length);
  const known = groups.some(g => g.names.some(n => n.toLowerCase() === words));

  const careful = (name: string) => conditions.length > 0 && !checkExerciseSafety(name, 'beginner', {
    conditions: conditions as any[], allergies: [], medications: [], age: 30, weight: 70, height: 170, gender: 'other',
  } as Parameters<typeof checkExerciseSafety>[2]).isSafe;

  return (
    <Dialog title="Add an exercise" onClose={onClose}>
      <label className="mb-4 flex items-center gap-3 border border-line bg-raised px-4">
        <Search size={17} className="text-muted" />
        <input autoFocus value={query} maxLength={60} onChange={e => setQuery(e.target.value)} aria-label="Search or name an exercise" placeholder="Search, or type your own" className="w-full bg-transparent py-3 text-base font-bold text-ink focus:outline-none" />
      </label>
      {words && !known && (
        <button type="button" onClick={() => onPick(query.trim())} className="mb-4 flex w-full items-center gap-2 bg-brand px-4 py-3 text-left font-extrabold text-black"><Plus size={17} /> Add “{query.trim()}”</button>
      )}
      <div className="max-h-[50vh] space-y-4 overflow-y-auto">
        {groups.map(g => (
          <div key={g.group}>
            <p className="mb-1 text-xs font-extrabold text-muted">{g.group}</p>
            {g.names.map(name => (
              <button key={name} type="button" onClick={() => onPick(name)} className="flex w-full items-center justify-between gap-3 border-b border-line py-2.5 text-left font-bold text-ink hover:pl-2 hover:text-brand">
                {name}
                {careful(name) && <span className="flex items-center gap-1 text-xs text-warn"><AlertTriangle size={13} /> Not advised for you</span>}
              </button>
            ))}
          </div>
        ))}
      </div>
    </Dialog>
  );
}
