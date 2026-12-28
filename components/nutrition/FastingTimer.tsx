'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Play, Square, ShieldAlert } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { FASTING_PLANS, fastingSafety, fastingStatus } from '@/lib/fasting';
import { joinFast, type Fast } from '@/lib/progress';
import { useProgress } from '@/lib/useProgress';

const difficultyStyle = {
  beginner: 'bg-green-500/10 text-green-400',
  intermediate: 'bg-warn/10 text-warn',
  advanced: 'bg-red-500/10 text-red-400',
};

const PHASES = {
  fasting: { label: 'Fasting', color: 'bg-brand', next: 'until you can eat' },
  eating: { label: 'Eating window', color: 'bg-green-500', next: 'left to eat' },
  complete: { label: 'Finished', color: 'bg-brand', next: '' },
};

const formatTime = (seconds: number) =>
  [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');

export default function FastingTimer() {
  const { value: saved, status: loading, load, save } = useProgress<Fast>('fasting', joinFast);
  const [chosenPlan, setChosenPlan] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [profile, setProfile] = useState<{ conditions: string[]; age: number | null } | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return setFailed(true);
      const { data, error } = await supabase.from('user_profiles').select('age, medical_conditions').eq('user_id', user.id).maybeSingle();
      if (error) setFailed(true);
      else setProfile({ conditions: data?.medical_conditions ?? [], age: data?.age ?? null });
    })();
  }, []);

  // Only the start time is saved, so the timer carries on when the page is closed and shows on every device.
  const savedPlan = FASTING_PLANS.find(p => p.id === saved?.planId);
  const running = !!saved && !!savedPlan && fastingStatus(savedPlan, saved.startedAt, now).phase !== 'complete';
  const plan = (running ? savedPlan : FASTING_PLANS.find(p => p.id === chosenPlan) ?? savedPlan) ?? FASTING_PLANS[0];
  const startedAt = saved && savedPlan && (running || !chosenPlan) ? saved.startedAt : null;

  useEffect(() => {
    if (startedAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  const status = startedAt === null ? null : fastingStatus(plan, startedAt, now);
  const safety = profile ? fastingSafety(profile.conditions, profile.age) : null;

  /** Starts a fast with this plan, or ends the fast when there is none. */
  const change = async (planId: string | null) => {
    const time = Date.now();
    setBusy(true);
    setError('');
    if (await save(() => (planId ? { planId, startedAt: time } : null))) setNow(Date.now());
    else setError(`The fast was not ${planId ? 'started' : 'ended'}. Please try again.`);
    setBusy(false);
  };

  return (
    <div className="space-y-6">
      {safety?.blocked && (
        <div role="alert" className="flex items-start gap-3 bg-red-500/10 border border-red-500/40 p-5 text-sm text-red-400">
          <ShieldAlert size={20} className="flex-shrink-0" />
          <div>
            <p className="font-black">{safety.blocked}</p>
            <p className="mt-1">Please talk to a doctor or dietitian first. {running && 'We suggest you stop this fast and eat something.'}</p>
          </div>
        </div>
      )}
      {(safety?.caution || failed) && !safety?.blocked && (
        <p className="flex items-start gap-3 bg-warn/10 border border-warn/40 p-4 text-sm font-semibold text-warn">
          <ShieldAlert size={18} className="flex-shrink-0" />
          {safety?.caution ?? 'We could not load your health details, so please read the safety notes below before you start.'}
        </p>
      )}

      {!safety?.blocked && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FASTING_PLANS.map(p => (
            <button key={p.id} onClick={() => setChosenPlan(p.id)} disabled={running} aria-pressed={p.id === plan.id}
              className={`text-left p-4 border-2 transition-all disabled:cursor-not-allowed ${
                p.id === plan.id ? 'border-brand bg-brand/10' : 'border-line bg-surface hover:border-brand/40 disabled:opacity-50'
              }`}>
              <span className="flex items-center justify-between mb-2">
                <span className="font-black text-ink">{p.name}</span>
                <span className={`text-[11px] font-bold px-2 py-0.5 ${difficultyStyle[p.difficulty]}`}>{p.difficulty}</span>
              </span>
              <span className="block text-xs text-muted">{p.description}</span>
            </button>
          ))}
        </div>
      )}

      {(!safety?.blocked || running) && (
        <div className="bg-surface border border-line p-8 text-center">
          <span className={`inline-block px-4 py-1.5 text-black text-sm font-black mb-6 ${status ? PHASES[status.phase].color : 'bg-faint'}`}>
            {status ? PHASES[status.phase].label : 'Not started'}
          </span>
          <p className="text-5xl sm:text-6xl font-display text-ink tabular-nums">
            {formatTime(status ? status.remaining : plan.fastingHours * 3600)}
          </p>
          <p className="text-sm text-muted font-semibold mt-1">{status ? PHASES[status.phase].next : `${plan.name} fast`}</p>
          <div className="h-3 bg-raised overflow-hidden my-6">
            <div className={`h-full ${status ? PHASES[status.phase].color : ''}`} style={{ width: `${status?.progress ?? 0}%` }} />
          </div>
          {startedAt !== null && (
            <p className="text-xs text-muted mb-5">
              Started {new Date(startedAt).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
          {running ? (
            <button onClick={() => change(null)} disabled={busy} className="inline-flex items-center gap-2 px-7 py-3 bg-raised hover:bg-line text-ink font-black text-sm transition-colors">
              <Square size={16} /> End fast
            </button>
          ) : (
            <button onClick={() => change(plan.id)} disabled={loading !== 'ready' || busy || (!profile && !failed)}
              className="inline-flex items-center gap-2 px-7 py-3 bg-brand hover:bg-brand-dark disabled:opacity-50 text-black font-black text-sm transition-colors">
              <Play size={16} /> {status ? 'Start again' : 'Start fast'}
            </button>
          )}
          {error && <p role="alert" className="mt-4 text-sm font-bold text-red-400">{error}</p>}
          {loading === 'failed' && <p role="alert" className="mt-4 text-sm font-bold text-red-400">Your fast could not be loaded. <button type="button" onClick={load} className="underline">Try again</button></p>}
          <p className="text-xs text-muted mt-4">You can close this page. The timer carries on, also on your other devices.</p>
        </div>
      )}

      <div className="bg-warn/10 p-5 border border-warn/40 text-xs text-warn">
        <p className="font-black text-sm mb-3">Before you fast</p>
        <ul className="space-y-1.5">
          <li>• Do not fast if you are pregnant, breastfeeding, under 18 or have had an eating disorder.</li>
          <li>• If you have diabetes, or take medicine, ask your doctor first.</li>
          <li>• Stop and eat if you feel dizzy, faint, shaky or confused.</li>
          <li>• Drink water while you fast, and eat enough in your eating window.</li>
          <li>• For losing weight, fasting works about as well as normal calorie control, not better.</li>
        </ul>
        <p className="mt-3">
          We check this against your <Link href="/dashboard/settings" className="font-bold underline">health conditions in settings</Link>.
        </p>
      </div>
    </div>
  );
}
