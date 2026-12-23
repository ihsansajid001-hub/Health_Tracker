'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Play, Square, ShieldAlert } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { FASTING_PLANS, fastingSafety, fastingStatus } from '@/lib/fasting';

const difficultyStyle = {
  beginner: 'bg-green-100 text-green-700',
  intermediate: 'bg-amber-100 text-amber-700',
  advanced: 'bg-red-100 text-red-700',
};

const PHASES = {
  fasting: { label: 'Fasting', color: 'bg-orange-500', next: 'until you can eat' },
  eating: { label: 'Eating window', color: 'bg-green-500', next: 'left to eat' },
  complete: { label: 'Finished', color: 'bg-purple-500', next: '' },
};

const formatTime = (seconds: number) =>
  [Math.floor(seconds / 3600), Math.floor((seconds % 3600) / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');

export default function FastingTimer() {
  const [planId, setPlanId] = useState('14-10');
  const [startedAt, setStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [storageKey, setStorageKey] = useState<string | null>(null);
  const [profile, setProfile] = useState<{ conditions: string[]; age: number | null } | null>(null);
  const [failed, setFailed] = useState(false);

  // The fast is kept on this device, so it carries on when the page is closed.
  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return setFailed(true);
      const key = `fasting_${user.id}`;
      try {
        const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
        if (saved && FASTING_PLANS.some(p => p.id === saved.planId)) {
          setPlanId(saved.planId);
          setStartedAt(saved.startedAt);
          setNow(Date.now());
        }
      } catch {}
      setStorageKey(key);
      const { data, error } = await supabase.from('user_profiles').select('age, medical_conditions').eq('user_id', user.id).maybeSingle();
      if (error) setFailed(true);
      else setProfile({ conditions: data?.medical_conditions ?? [], age: data?.age ?? null });
    })();
  }, []);

  useEffect(() => {
    if (startedAt === null) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startedAt]);

  const plan = FASTING_PLANS.find(p => p.id === planId)!;
  const status = startedAt === null ? null : fastingStatus(plan, startedAt, now);
  const running = status !== null && status.phase !== 'complete';
  const safety = profile ? fastingSafety(profile.conditions, profile.age) : null;

  const start = () => {
    if (!storageKey) return;
    const time = Date.now();
    localStorage.setItem(storageKey, JSON.stringify({ planId, startedAt: time }));
    setNow(time);
    setStartedAt(time);
  };

  const stop = () => {
    if (storageKey) localStorage.removeItem(storageKey);
    setStartedAt(null);
  };

  return (
    <div className="space-y-6">
      {safety?.blocked && (
        <div role="alert" className="flex items-start gap-3 bg-red-50 border border-red-100 rounded-2xl p-5 text-sm text-red-800">
          <ShieldAlert size={20} className="flex-shrink-0" />
          <div>
            <p className="font-black">{safety.blocked}</p>
            <p className="mt-1">Please talk to a doctor or dietitian first. {running && 'We suggest you stop this fast and eat something.'}</p>
          </div>
        </div>
      )}
      {(safety?.caution || failed) && !safety?.blocked && (
        <p className="flex items-start gap-3 bg-amber-50 border border-amber-100 rounded-2xl p-4 text-sm font-semibold text-amber-800">
          <ShieldAlert size={18} className="flex-shrink-0" />
          {safety?.caution ?? 'We could not load your health details, so please read the safety notes below before you start.'}
        </p>
      )}

      {!safety?.blocked && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {FASTING_PLANS.map(p => (
            <button key={p.id} onClick={() => { stop(); setPlanId(p.id); }} disabled={running} aria-pressed={p.id === planId}
              className={`text-left p-4 rounded-2xl border-2 transition-all disabled:cursor-not-allowed ${
                p.id === planId ? 'border-orange-400 bg-orange-50' : 'border-gray-100 bg-white hover:border-orange-200 disabled:opacity-50'
              }`}>
              <span className="flex items-center justify-between mb-2">
                <span className="font-black text-gray-900">{p.name}</span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${difficultyStyle[p.difficulty]}`}>{p.difficulty}</span>
              </span>
              <span className="block text-xs text-gray-500">{p.description}</span>
            </button>
          ))}
        </div>
      )}

      {(!safety?.blocked || running) && (
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-8 text-center">
          <span className={`inline-block px-4 py-1.5 rounded-full text-white text-sm font-black mb-6 ${status ? PHASES[status.phase].color : 'bg-gray-400'}`}>
            {status ? PHASES[status.phase].label : 'Not started'}
          </span>
          <p className="text-5xl sm:text-6xl font-black text-gray-900 tabular-nums tracking-tight">
            {formatTime(status ? status.remaining : plan.fastingHours * 3600)}
          </p>
          <p className="text-sm text-gray-500 font-semibold mt-1">{status ? PHASES[status.phase].next : `${plan.name} fast`}</p>
          <div className="h-3 bg-gray-100 rounded-full overflow-hidden my-6">
            <div className={`h-full rounded-full ${status ? PHASES[status.phase].color : ''}`} style={{ width: `${status?.progress ?? 0}%` }} />
          </div>
          {startedAt !== null && (
            <p className="text-xs text-gray-500 mb-5">
              Started {new Date(startedAt).toLocaleString([], { weekday: 'short', hour: '2-digit', minute: '2-digit' })}
            </p>
          )}
          {running ? (
            <button onClick={stop} className="inline-flex items-center gap-2 px-7 py-3 bg-gray-200 hover:bg-gray-300 text-gray-700 rounded-2xl font-black text-sm transition-colors">
              <Square size={16} /> End fast
            </button>
          ) : (
            <button onClick={start} disabled={!storageKey || (!profile && !failed)}
              className="inline-flex items-center gap-2 px-7 py-3 bg-orange-500 hover:bg-orange-600 disabled:opacity-50 text-white rounded-2xl font-black text-sm transition-colors">
              <Play size={16} /> {status ? 'Start again' : 'Start fast'}
            </button>
          )}
          <p className="text-xs text-gray-400 mt-4">You can close this page. The timer carries on.</p>
        </div>
      )}

      <div className="bg-amber-50 rounded-2xl p-5 border border-amber-100 text-xs text-amber-900">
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
