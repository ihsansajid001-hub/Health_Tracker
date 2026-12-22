'use client';

import { useCallback, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';
import { fetchWithAuth } from '@/lib/utils/auth';
import { formatDate } from '@/lib/utils/calculations';
import { CHALLENGES, type ChallengeProgress } from '@/services/challenges';

export default function Challenges() {
  const [progress, setProgress] = useState<Record<string, ChallengeProgress> | null>(null);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await fetchWithAuth(`/api/challenges?date=${formatDate(new Date())}`);
      if (!res.ok) throw new Error();
      setProgress((await res.json()).progress);
    } catch {
      setError('Could not load your challenges. Please refresh the page.');
    }
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the data arrives
  useEffect(() => { load(); }, [load]);

  const change = async (id: string, join: boolean) => {
    setBusy(id);
    setError('');
    const { data: { user } } = await supabase.auth.getUser();
    const { error: saveError } = !user ? { error: true }
      : join
        ? await supabase.from('challenge_members').upsert({ user_id: user.id, challenge_id: id, started_on: formatDate(new Date()) }, { onConflict: 'user_id,challenge_id' })
        : await supabase.from('challenge_members').delete().eq('user_id', user.id).eq('challenge_id', id);
    if (saveError) setError('That was not saved. Please try again.');
    else await load();
    setBusy('');
  };

  return (
    <div className="space-y-4">
      {error && <p role="alert" className="p-4 bg-red-50 border border-red-100 rounded-2xl text-sm font-semibold text-red-600">{error}</p>}
      {CHALLENGES.map(c => {
        const p = progress?.[c.id];
        return (
          <div key={c.id} className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-black text-gray-900">{c.title}</h3>
              <span className="text-xs font-bold text-gray-500 whitespace-nowrap">
                {!p ? `${c.days} days` : p.status === 'complete' ? 'Complete 🎉' : p.status === 'ended' ? 'Time is up' : `${p.daysLeft} ${p.daysLeft === 1 ? 'day' : 'days'} left`}
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-1">{c.description} You have {c.days} days.</p>
            {p && (
              <div className="mt-4">
                <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-orange-500 rounded-full transition-all" style={{ width: `${(p.done / c.target) * 100}%` }} />
                </div>
                <p className="text-xs font-bold text-gray-500 mt-2">{p.done} of {c.target} days done</p>
              </div>
            )}
            {progress && (
              <button onClick={() => change(c.id, !p || p.status !== 'active')} disabled={busy === c.id}
                className={`mt-4 w-full py-2.5 font-bold rounded-xl text-sm transition-colors disabled:opacity-50 ${p?.status === 'active' ? 'bg-gray-100 hover:bg-gray-200 text-gray-700' : 'bg-orange-500 hover:bg-orange-600 text-white'}`}>
                {!p ? 'Join challenge' : p.status === 'active' ? 'Leave challenge' : 'Start again'}
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
}
