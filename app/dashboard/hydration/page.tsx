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
  { label: 'Water', amount: 250, icon: 'water' as const, color: '#4FACFE' },
  { label: 'Water', amount: 500, icon: 'water' as const, color: '#4FACFE' },
  { label: 'Water', amount: 750, icon: 'water' as const, color: '#4FACFE' },
  { label: 'Tea', amount: 200, icon: 'tea' as const, color: '#FF6B6B' },
  { label: 'Juice', amount: 300, icon: 'juice' as const, color: '#FFD93D' },
];

const GRADIENT = 'linear-gradient(135deg, #1E90FF, #4FACFE)';

function DrinkIcon({ type, size = 20 }: { type: string; size?: number }) {
  if (type === 'tea') return <Coffee size={size} className="text-red-400" />;
  if (type === 'juice') return <Waves size={size} className="text-yellow-400" />;
  return <Droplet size={size} className="text-orange-400" />;
}

function CircularProgress({ percentage, current, target }: { percentage: number; current: number; target: number }) {
  const size = 280;
  const strokeWidth = 18;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcLength = circumference * (270 / 360);
  const offset = arcLength - (arcLength * Math.min(percentage, 100)) / 100;

  return (
    <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} style={{ transform: 'rotate(135deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke="rgba(255,255,255,0.2)" strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`} strokeLinecap="round" />
        <circle cx={size / 2} cy={size / 2} r={radius} fill="none"
          stroke="white" strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.8s ease' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ paddingBottom: '24px' }}>
        <svg width="52" height="62" viewBox="0 0 48 56" fill="none" className="mb-2">
          <path d="M24 4 C24 4 6 22 6 34 C6 44.5 14.1 52 24 52 C33.9 52 42 44.5 42 34 C42 22 24 4 24 4Z" fill="rgba(255,255,255,0.95)" />
          <path d="M24 4 C24 4 6 22 6 34 C6 44.5 14.1 52 24 52 C33.9 52 42 44.5 42 34 C42 22 24 4 24 4Z" fill="url(#dropGrad)" opacity="0.5" />
          <defs>
            <linearGradient id="dropGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#4FACFE" />
              <stop offset="100%" stopColor="#00F2FE" />
            </linearGradient>
          </defs>
        </svg>
        <div className="text-5xl font-black text-white leading-none tabular-nums">{current}</div>
        <div className="text-sm text-white/70 font-semibold mt-1">/ {target} ml</div>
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
      <div className="space-y-6 animate-fade-in">

        {/* Page heading */}
        <div className="flex items-end justify-between pt-2">
          <div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">Hydration</h1>
            <p className="text-sm text-gray-400 mt-0.5">Track your daily water intake and stay hydrated</p>
          </div>
          <div className="flex items-center gap-3">
            {status && (
              <span role="status" className={`text-xs border px-3 py-1.5 rounded-full font-bold ${status.ok ? 'bg-orange-50 text-orange-600 border-orange-200' : 'bg-red-50 text-red-600 border-red-200'}`}>
                {status.text}
              </span>
            )}
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 rounded-2xl font-black text-sm text-white transition-all hover:-translate-y-0.5 active:scale-95"
              style={{ background: 'linear-gradient(135deg, #1E90FF, #4FACFE)', boxShadow: '0 4px 20px rgba(30,144,255,0.35)' }}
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
            className="lg:col-span-1 rounded-3xl overflow-hidden relative flex flex-col"
            style={{ background: 'linear-gradient(160deg, #1565C0 0%, #1E90FF 45%, #4FACFE 100%)', minHeight: '500px' }}
          >
            <div className="absolute top-[-50px] right-[-50px] w-44 h-44 rounded-full opacity-20 pointer-events-none"
              style={{ background: 'radial-gradient(circle, #fff 0%, transparent 70%)' }} />
            <div className="absolute bottom-[-30px] left-[-30px] w-32 h-32 rounded-full opacity-10 pointer-events-none"
              style={{ background: 'radial-gradient(circle, #fff 0%, transparent 70%)' }} />

            <div className="relative z-10 flex items-center justify-between px-6 pt-6 pb-0">
              <div>
                <p className="text-white/60 text-[10px] font-black uppercase tracking-widest">Today</p>
                <h2 className="text-white text-lg font-black">Water Intake</h2>
              </div>
              <div className="w-9 h-9 bg-white/20 rounded-full flex items-center justify-center">
                <Droplet size={17} className="text-white" />
              </div>
            </div>

            <div className="relative z-10 flex justify-center items-center flex-1 py-4">
              <CircularProgress percentage={percentage} current={currentWater} target={targetWater} />
            </div>

            <div className="relative z-10 grid grid-cols-3 gap-2 px-5 pb-4">
              {[
                { label: 'Consumed', value: `${currentWater}ml` },
                { label: 'Remaining', value: `${remaining}ml` },
                { label: 'Progress', value: `${Math.round(percentage)}%` },
              ].map(s => (
                <div key={s.label} className="bg-white/15 backdrop-blur-sm rounded-2xl p-3 text-center">
                  <p className="text-white font-black text-sm leading-none">{s.value}</p>
                  <p className="text-white/50 text-[10px] font-semibold mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="relative z-10 px-5 pb-6">
              <p className="text-white/50 text-[10px] font-black uppercase tracking-widest mb-2">Quick Add</p>
              <div className="grid grid-cols-4 gap-2">
                {[250, 500, 750, 1000].map(ml => (
                  <button
                    key={ml}
                    onClick={() => addDrink('Water', ml, 'water')}
                    className="py-2.5 rounded-xl text-xs font-black text-white transition-all hover:scale-105 active:scale-95"
                    style={{ background: 'rgba(255,255,255,0.2)', border: '1px solid rgba(255,255,255,0.3)' }}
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
              gradient={GRADIENT}
              milestones={['Hydration Starter', 'Consistent Sipper', 'Hydration Hero', 'Water Champion', 'Hydration Master', 'Legend']}
            />
          </div>
        </div>

        <WaterReminders />

        {/* Full-width History */}
        <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-50">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-orange-500" />
              <h3 className="font-black text-gray-900">Today's History</h3>
              <span className="text-xs bg-orange-50 text-orange-500 font-black px-2 py-0.5 rounded-full">{history.length} {history.length === 1 ? 'drink' : 'drinks'}</span>
            </div>
          </div>

          {history.length === 0 ? (
            <div className="py-16 text-center">
              <Droplet className="w-12 h-12 text-gray-200 mx-auto mb-3" />
              <p className="text-sm text-gray-400 font-semibold">{currentWater > 0 ? 'Drinks added on another device are counted in your total' : 'No drinks logged yet today'}</p>
              <button
                onClick={() => setShowAddModal(true)}
                className="mt-4 px-5 py-2 rounded-xl text-sm font-black text-white"
                style={{ background: 'linear-gradient(135deg, #1E90FF, #4FACFE)' }}
              >
                {currentWater > 0 ? 'Add a drink' : 'Log your first drink'}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-gray-50">
              {history.map(entry => (
                <div key={entry.id} className="flex items-center gap-4 px-6 py-4 hover:bg-gray-50/60 transition-colors group">
                  <div
                    className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0"
                    style={{
                      background: entry.icon === 'tea'
                        ? 'linear-gradient(135deg, #FFE0E0, #FFBABA)'
                        : entry.icon === 'juice'
                        ? 'linear-gradient(135deg, #FFF3CD, #FFE082)'
                        : 'linear-gradient(135deg, #DBEAFE, #BFDBFE)',
                    }}
                  >
                    <DrinkIcon type={entry.icon} size={22} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-black text-gray-900 text-sm">{entry.type}</p>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <Clock size={11} className="text-gray-400" />
                      <p className="text-xs text-gray-400 font-medium">{entry.time}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-black text-orange-500">{entry.amount} ml</span>
                    <button
                      onClick={() => removeEntry(entry.id)}
                      className="lg:opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity p-1.5 rounded-xl hover:bg-red-50 text-gray-300 hover:text-red-400"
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
          <div className="relative w-full max-w-md bg-white rounded-3xl p-7 shadow-2xl">
            <button
              onClick={() => setShowAddModal(false)}
              className="absolute top-5 right-5 w-8 h-8 bg-gray-100 rounded-xl flex items-center justify-center text-gray-400 hover:bg-gray-200 transition-colors"
            >
              <X size={16} />
            </button>

            <h3 className="text-xl font-black text-gray-900 mb-1">Add a Drink</h3>
            <p className="text-sm text-gray-400 mb-6">Select a preset or enter a custom amount</p>

            <div className="grid grid-cols-3 gap-3 mb-5">
              {DRINK_OPTIONS.map((opt, i) => (
                <button
                  key={i}
                  onClick={() => addDrink(opt.label, opt.amount, opt.icon)}
                  className="flex flex-col items-center gap-2 p-4 rounded-2xl border-2 border-transparent hover:border-orange-200 transition-all active:scale-95"
                  style={{ background: `${opt.color}15` }}
                >
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: `${opt.color}25` }}>
                    <DrinkIcon type={opt.icon} size={20} />
                  </div>
                  <div className="text-center">
                    <p className="text-xs font-black text-gray-800">{opt.label}</p>
                    <p className="text-xs text-gray-400 font-semibold">{opt.amount} ml</p>
                  </div>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 mb-5">
              <div className="flex-1 h-px bg-gray-100" />
              <span className="text-xs text-gray-400 font-semibold">or custom</span>
              <div className="flex-1 h-px bg-gray-100" />
            </div>

            <div className="flex gap-2 mb-3">
              {(['water', 'tea', 'juice'] as const).map(t => (
                <button
                  key={t}
                  onClick={() => setCustomType(t)}
                  className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 rounded-xl text-xs font-bold capitalize transition-all border-2 ${
                    customType === t ? 'border-blue-400 bg-orange-50 text-orange-500' : 'border-gray-100 text-gray-400 hover:border-gray-200'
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
                className="flex-1 px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm font-semibold text-gray-800 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-400"
              />
              <button
                onClick={() => {
                  const amt = parseInt(customAmount);
                  if (amt > 0) addDrink(customType.charAt(0).toUpperCase() + customType.slice(1), amt, customType);
                }}
                disabled={!customAmount || parseInt(customAmount) <= 0}
                className="px-6 py-3 rounded-2xl font-black text-white text-sm disabled:opacity-40 transition-all active:scale-95"
                style={{ background: 'linear-gradient(135deg, #1E90FF, #4FACFE)' }}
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
