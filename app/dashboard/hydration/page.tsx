'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Droplet, Plus, Clock, Trash2, Coffee, Waves, X } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { formatDate, calculateWaterIntake } from '@/lib/utils/calculations';
import WaterReminders from '@/components/hydration/WaterReminders';
import GoalStats from '@/components/dashboard/GoalStats';
import type { GoalDay } from '@/services/healthSummary';

interface DrinkEntry {
  id: string;
  type: string;
  amount: number;
  time: string;
  icon: 'water' | 'tea' | 'juice';
}

const DRINK_OPTIONS = [
  { label: 'Water', amount: 250, icon: 'water' as const, color: '#FDE800' },
  { label: 'Water', amount: 500, icon: 'water' as const, color: '#FDE800' },
  { label: 'Water', amount: 750, icon: 'water' as const, color: '#FDE800' },
  { label: 'Tea', amount: 200, icon: 'tea' as const, color: '#FF6B6B' },
  { label: 'Juice', amount: 300, icon: 'juice' as const, color: '#FFD93D' },
];


function DrinkIcon({ type, size = 20 }: { type: string; size?: number }) {
  if (type === 'tea') return <Coffee size={size} className="text-red-400" />;
  if (type === 'juice') return <Waves size={size} className="text-warn" />;
  return <Droplet size={size} className="text-brand" />;
}

function CircularProgress({ percentage, current, target }: { percentage: number; current: number; target: number }) {
  const size = 280;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * (270 / 360);
  const offset = arcLength - (arcLength * Math.min(percentage, 100)) / 100;

  return (
    <div className="relative flex items-center justify-center overflow-clip" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(135deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke="#303030" strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`} strokeLinecap="round" />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke="white" strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.22, 1, 0.36, 1)' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ paddingBottom: '24px' }}>
        <svg width="52" height="62" viewBox="0 0 48 56" fill="none" className="mb-2">
          <path d="M24 4 C24 4 6 22 6 34 C6 44.5 14.1 52 24 52 C33.9 52 42 44.5 42 34 C42 22 24 4 24 4Z" fill="#FDE800" />
          <path d="M24 4 C24 4 6 22 6 34 C6 44.5 14.1 52 24 52 C33.9 52 42 44.5 42 34 C42 22 24 4 24 4Z" fill="url(#dropGrad)" opacity="0.5" />
          <defs>
            <linearGradient id="dropGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FDE800" />
              <stop offset="100%" stopColor="#FDE800" />
            </linearGradient>
          </defs>
        </svg>
        <div className="text-5xl font-display text-white leading-none tabular-nums">{current}</div>
        <div className="text-sm text-muted font-semibold mt-1">/ {target} ml</div>
      </div>
    </div>
  );
}

export default function HydrationPage() {
  const [targetWater, setTargetWater] = useState(2000);
  const [days, setDays] = useState<GoalDay[]>([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [customAmount, setCustomAmount] = useState('');
  const [customType, setCustomType] = useState<'water' | 'tea' | 'juice'>('water');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  // The database keeps one total per day. The list of single drinks stays on this device.
  const [history, setHistory] = useState<DrinkEntry[]>([]);

  const today = formatDate(new Date());
  const currentWater = days.find(d => d.date === today)?.value ?? 0;
  const percentage = Math.min((currentWater / targetWater) * 100, 100);
  const remaining = Math.max(targetWater - currentWater, 0);
  const drinksKey = (userId: string) => `drinks_${userId}_${today}`;

  useEffect(() => { load(); }, []);

  const load = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [profile, logs] = await Promise.all([
      supabase.from('user_profiles').select('weight, activity_level, daily_water_goal').eq('user_id', user.id).maybeSingle(),
      supabase.from('hydration_logs').select('date, water_ml, target_ml').eq('user_id', user.id).order('date', { ascending: false }).limit(90),
    ]);
    if (profile.data) setTargetWater(profile.data.daily_water_goal || calculateWaterIntake(profile.data.weight, profile.data.activity_level));
    if (logs.error) {
      setStatus({ ok: false, text: 'Could not load your water history' });
      return;
    }
    setDays(logs.data.map(l => ({ date: l.date, value: l.water_ml, goal: l.target_ml })));
    try { setHistory(JSON.parse(localStorage.getItem(drinksKey(user.id)) ?? '[]')); } catch { setHistory([]); }
  };

  /** Saves today's new total, and only updates the screen once it is stored. */
  const saveTotal = async (total: number, drinks: DrinkEntry[]) => {
    setLoading(true);
    setStatus(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not logged in');
      const { error } = await supabase.from('hydration_logs').upsert(
        { user_id: user.id, date: today, water_ml: total, target_ml: targetWater },
        { onConflict: 'user_id,date' },
      );
      if (error) throw error;
      setDays(prev => [{ date: today, value: total, goal: targetWater }, ...prev.filter(d => d.date !== today)]);
      setHistory(drinks);
      localStorage.setItem(drinksKey(user.id), JSON.stringify(drinks));
      setShowAddModal(false);
      setCustomAmount('');
      setStatus({ ok: true, text: 'Saved' });
    } catch {
      setStatus({ ok: false, text: 'Not saved. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const addDrink = (type: string, amount: number, icon: DrinkEntry['icon']) => {
    if (!(amount > 0) || loading) return;
    const time = new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
    saveTotal(currentWater + amount, [{ id: Date.now().toString(), type, amount, time, icon }, ...history]);
  };

  const removeEntry = (id: string) => {
    const entry = history.find(h => h.id === id);
    if (entry && !loading) saveTotal(Math.max(0, currentWater - entry.amount), history.filter(h => h.id !== id));
  };

  return (
    <DashboardLayout>
      <div className="space-y-6 stagger">

        {/* Page heading */}
        <div className="flex flex-wrap items-end justify-between gap-4 pt-2">
          <div>
            <h1 className="text-4xl md:text-5xl font-display text-ink">Hydration</h1>
            <p className="text-sm text-muted mt-0.5">Track your daily water intake and stay hydrated</p>
          </div>
          <div className="flex items-center gap-3">
            {status && (
              <span role="status" className={`text-xs border px-3 py-1.5 font-bold ${status.ok ? 'bg-brand/10 text-brand border-brand/40' : 'bg-red-500/10 text-red-400 border-red-500/40'}`}>
                {status.text}
              </span>
            )}
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 font-black text-sm bg-brand text-black transition-all"
            >
              <Plus size={16} />
              Add Water
            </button>
          </div>
        </div>

        {/* Main 3-column grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">

          {/* LEFT: Circular gauge */}
          <div
            className="card flex min-h-[500px] flex-col border-t-4 border-t-brand lg:col-span-1"
          >
            <div className="flex items-center justify-between px-6 pt-6 pb-0">
              <div>
                <p className="text-muted text-[11px] font-black uppercase tracking-widest">Today</p>
                <h2 className="text-white text-lg">Water Intake</h2>
              </div>
              <div className="w-9 h-9 bg-brand flex items-center justify-center">
                <Droplet size={17} className="text-black" />
              </div>
            </div>

            <div className="flex justify-center items-center flex-1 py-4">
              <CircularProgress percentage={percentage} current={currentWater} target={targetWater} />
            </div>

            <div className="grid grid-cols-3 gap-2 px-5 pb-4">
              {[
                { label: 'Consumed', value: `${currentWater}ml` },
                { label: 'Remaining', value: `${remaining}ml` },
                { label: 'Progress', value: `${Math.round(percentage)}%` },
              ].map(s => (
                <div key={s.label} className="bg-raised p-3 text-center">
                  <p className="text-white font-black text-sm leading-none">{s.value}</p>
                  <p className="text-muted text-[11px] font-semibold mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="px-5 pb-6">
              <p className="text-muted text-[11px] font-black uppercase tracking-widest mb-2">Quick Add</p>
              <div className="grid grid-cols-4 gap-2">
                {[250, 500, 750, 1000].map(ml => (
                  <button
                    key={ml}
                    onClick={() => addDrink('Water', ml, 'water')}
                    className="border border-line bg-raised py-2.5 text-sm font-black text-white hover:border-brand hover:bg-brand hover:text-black"
                  >
                    +{ml < 1000 ? ml : '1k'}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Stats + Achievements */}
          <div className="lg:col-span-2 flex flex-col gap-5">

            <GoalStats
              title="Water Intake"
              rows={days}
              format={ml => `${Math.round(ml).toLocaleString()} ml`}
              milestones={['Hydration Starter', 'Consistent Sipper', 'Hydration Hero', 'Water Champion', 'Hydration Master', 'Legend']}
            />
          </div>
        </div>

        <WaterReminders />

        {/* Full-width History */}
        <div className="bg-surface border border-line overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-line">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-brand" />
              <h3 className="text-ink">Today's History</h3>
              <span className="text-xs bg-brand/10 text-brand font-black px-2 py-0.5">{history.length} {history.length === 1 ? 'drink' : 'drinks'}</span>
            </div>
          </div>

          {history.length === 0 ? (
            <div className="py-16 text-center">
              <Droplet className="w-12 h-12 text-faint mx-auto mb-3" />
              <p className="text-sm text-muted font-semibold">{currentWater > 0 ? 'Drinks added on another device are counted in your total' : 'No drinks logged yet today'}</p>
              <button
                onClick={() => setShowAddModal(true)}
                className="mt-4 px-5 py-2 text-sm font-black bg-brand text-black"
              >
                {currentWater > 0 ? 'Add a drink' : 'Log your first drink'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-line">
              {history.map(entry => (
                <div key={entry.id} className="flex items-center gap-4 px-6 py-4 hover:bg-line transition-colors group">
                  <div
                    className="flex h-12 w-12 flex-shrink-0 items-center justify-center bg-raised">
                    <DrinkIcon type={entry.icon} size={22} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-black text-ink text-sm">{entry.type}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Clock size={11} className="text-muted" />
                      <p className="text-xs text-muted font-medium">{entry.time}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-brand">{entry.amount} ml</span>
                    <button
                      onClick={() => removeEntry(entry.id)}
                      className="lg:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity p-1.5 hover:bg-red-500/10 text-faint hover:text-red-400"
                      aria-label="Remove entry"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Add Water Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowAddModal(false)} />
          <div className="relative w-full max-w-md bg-surface p-7">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-5 right-5 w-8 h-8 bg-raised flex items-center justify-center text-muted hover:bg-line transition-colors"
            >
              <X size={16} />
            </button>

            <h3 className="text-xl text-ink mb-1">Add a Drink</h3>
            <p className="text-sm text-muted mb-6">Select a preset or enter a custom amount</p>

            <div className="grid grid-cols-3 gap-3 mb-5">
              {DRINK_OPTIONS.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => addDrink(opt.label, opt.amount, opt.icon)}
                  className="flex flex-col items-center gap-2 p-4 border-2 border-transparent hover:border-brand/40 transition-all"
                  style={{ background: `${opt.color}15` }}
                >
                  <div className="w-10 h-10 flex items-center justify-center" style={{ background: `${opt.color}25` }}>
                    <DrinkIcon type={opt.icon} size={20} />
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-black text-ink">{opt.label}</p>
                    <p className="text-xs text-muted font-semibold">{opt.amount} ml</p>
                  </div>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 h-px bg-raised" />
              <span className="text-xs text-muted font-semibold">or custom</span>
              <div className="flex-1 h-px bg-raised" />
            </div>

            <div className="flex gap-2 mb-3">
              {(['water', 'tea', 'juice'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setCustomType(t)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-bold capitalize transition-all border-2 ${
                    customType === t ? 'border-brand bg-brand/10 text-brand' : 'border-line text-muted hover:border-faint'
                  }`}
                >
                  <DrinkIcon type={t} size={14} />
                  {t}
                </button>
              ))}
            </div>

            <div className="flex gap-3">
              <input
                type="number"
                placeholder="Amount in ml"
                value={customAmount}
                onChange={e => setCustomAmount(e.target.value)}
                className="flex-1 px-4 py-3 bg-raised border border-line text-sm font-semibold text-ink placeholder-faint focus:outline-none focus:ring-2 focus:ring-brand"
              />
              <button
                onClick={() => {
                  const amt = parseInt(customAmount);
                  if (amt > 0) addDrink(customType.charAt(0).toUpperCase() + customType.slice(1), amt, customType);
                }}
                disabled={!customAmount || parseInt(customAmount) <= 0}
                className="px-6 py-3 font-black bg-brand text-black text-sm disabled:opacity-40 transition-all"
              >
                Add
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
