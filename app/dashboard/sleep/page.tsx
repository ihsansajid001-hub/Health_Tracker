'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import GoalStats from '@/components/dashboard/GoalStats';
import SleepSoundPlayer from '@/components/sleep/SleepSoundPlayer';
import SleepAnalytics from '@/components/sleep/SleepAnalytics';
import SleepCycleTracker from '@/components/sleep/SleepCycleTracker';
import SnoringDetection from '@/components/sleep/SnoringDetection';
import { Moon, Plus, ChevronDown, Clock, Trash2, X, Sunrise, Sunset, Music, BarChart3, Mic } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils/calculations';

interface SleepEntry {
  id: string;
  date: string;
  bedtime: string | null;
  wake_time: string | null;
  hours: number;
  quality: number;
}

const TARGET_HOURS = 7;

/** Hours between two HH:MM times, crossing midnight when needed. */
function hoursBetween(bedtime: string, wakeTime: string) {
  const minutes = (t: string) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  return Math.round(((minutes(wakeTime) - minutes(bedtime) + 1440) % 1440) / 6) / 10;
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
          stroke="#FDE800" strokeWidth={strokeWidth}
          strokeDasharray={`${arcLength} ${circumference}`}
          strokeDashoffset={offset} strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.22, 1, 0.36, 1)' }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center" style={{ paddingBottom: '24px' }}>
        <Moon size={40} className="mb-2 fill-brand text-brand" />
        <div className="text-5xl font-display text-white leading-none tabular-nums">{current.toFixed(1)}</div>
        <div className="text-sm text-muted font-semibold mt-1">/ {target}h goal</div>
      </div>
    </div>
  );
}

function CollapsibleCard({
  icon,
  title,
  badge,
  defaultOpen = false,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  badge?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-surface border border-line overflow-hidden">
      <button
        onClick={() => setOpen(o => !o)}
        className="w-full flex items-center justify-between px-6 py-4 hover:bg-line transition-colors"
      >
        <div className="flex items-center gap-2">
          {icon}
          <h3 className="text-ink">{title}</h3>
          {badge && (
            <span className="text-xs bg-brand/10 text-brand font-black px-2 py-0.5">{badge}</span>
          )}
        </div>
        <ChevronDown
          size={16}
          className={`text-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <div className="px-6 pb-6">{children}</div>}
    </div>
  );
}

export default function SleepPage() {
  const [showAddModal, setShowAddModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);
  const [showAll, setShowAll] = useState(false);
  const [history, setHistory] = useState<SleepEntry[]>([]);

  const [formData, setFormData] = useState({
    date: formatDate(new Date()),
    bedtime: '23:00',
    wake_time: '07:00',
    hours: 8,
    quality: 7,
    notes: '',
  });

  const latest = history[0];
  const lastHours = latest?.hours ?? 0;
  const percentage = Math.min((lastHours / TARGET_HOURS) * 100, 100);

  useEffect(() => { loadHistory(); }, []);

  const loadHistory = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase
      .from('sleep_logs')
      .select('id, date, bedtime, wake_time, hours, quality')
      .eq('user_id', user.id)
      .order('date', { ascending: false })
      .limit(90);
    if (error) setStatus({ ok: false, text: 'Could not load your sleep history' });
    else setHistory(data.map(row => ({ ...row, hours: Number(row.hours) })));
  };

  const updateTimes = (times: { bedtime?: string; wake_time?: string }) => {
    const next = { ...formData, ...times };
    setFormData(next.bedtime && next.wake_time ? { ...next, hours: hoursBetween(next.bedtime, next.wake_time) } : next);
  };

  const addSleep = async () => {
    setLoading(true);
    setStatus(null);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not logged in');
      const { error } = await supabase.from('sleep_logs').upsert(
        {
          ...formData,
          user_id: user.id,
          bedtime: formData.bedtime || null,
          wake_time: formData.wake_time || null,
          notes: formData.notes || null,
        },
        { onConflict: 'user_id,date' },
      );
      if (error) throw error;
      setShowAddModal(false);
      setStatus({ ok: true, text: 'Saved' });
      await loadHistory();
    } catch {
      setStatus({ ok: false, text: 'Not saved. Please try again.' });
    } finally {
      setLoading(false);
    }
  };

  const removeEntry = async (id: string) => {
    const { error } = await supabase.from('sleep_logs').delete().eq('id', id);
    if (error) setStatus({ ok: false, text: 'Could not delete that night' });
    else setHistory(prev => prev.filter(h => h.id !== id));
  };

  function formatTime(time24: string | null) {
    if (!time24) return '–';
    const [h, m] = time24.split(':').map(Number);
    const period = h >= 12 ? 'PM' : 'AM';
    const hour = h % 12 || 12;
    return `${hour}:${m.toString().padStart(2, '0')} ${period}`;
  }

  const qualityColor = (q: number) =>
    q >= 8 ? 'text-brand' : q >= 5 ? 'text-warn' : 'text-red-400';

  return (
    <DashboardLayout>
      <div className="space-y-6 stagger">

        {/* Page heading */}
        <div className="flex flex-wrap items-end justify-between gap-4 pt-2">
          <div>
            <h1 className="text-4xl md:text-5xl font-display text-ink">Sleep</h1>
            <p className="text-sm text-muted mt-0.5">Track your nightly rest and improve sleep quality</p>
          </div>
          <div className="flex items-center gap-3">
            {status && !showAddModal && (
              <span role="status" className={`text-xs border px-3 py-1.5 font-bold ${status.ok ? 'bg-brand/10 text-brand border-brand/40' : 'bg-red-500/10 text-red-400 border-red-500/40'}`}>
                {status.text}
              </span>
            )}
            <button
              onClick={() => setShowAddModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 font-black text-sm bg-brand text-black transition-all"
            >
              <Plus size={16} />
              Log Sleep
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
                <p className="text-muted text-[11px] font-black uppercase tracking-widest">{latest ? new Date(`${latest.date}T00:00:00`).toLocaleDateString('en', { weekday: 'long', month: 'short', day: 'numeric' }) : 'No nights logged'}</p>
                <h2 className="text-white text-lg">Sleep Duration</h2>
              </div>
              <div className="w-9 h-9 bg-brand flex items-center justify-center">
                <Moon size={17} className="text-black" />
              </div>
            </div>

            <div className="flex justify-center items-center flex-1 py-4">
              <CircularProgress percentage={percentage} current={lastHours} target={TARGET_HOURS} />
            </div>

            <div className="grid grid-cols-3 gap-2 px-5 pb-4">
              {[
                { label: 'Slept', value: latest ? `${latest.hours}h` : '–' },
                { label: 'Quality', value: latest ? `${latest.quality}/10` : '–' },
                { label: 'Of goal', value: latest ? `${Math.round(percentage)}%` : '–' },
              ].map(s => (
                <div key={s.label} className="bg-raised p-3 text-center">
                  <p className="text-white font-black text-sm leading-none">{s.value}</p>
                  <p className="text-muted text-[11px] font-semibold mt-0.5">{s.label}</p>
                </div>
              ))}
            </div>

            <div className="px-5 pb-6">
              <p className="text-muted text-[11px] font-black uppercase tracking-widest mb-2">Quick Log</p>
              <div className="grid grid-cols-4 gap-2">
                {[5, 6, 7, 8].map(h => (
                  <button
                    key={h}
                    onClick={() => { setFormData({ ...formData, date: formatDate(new Date()), bedtime: '', wake_time: '', hours: h }); setShowAddModal(true); }}
                    className="border border-line bg-raised py-2.5 text-sm font-black text-white hover:border-brand hover:bg-brand hover:text-black"
                  >
                    {h}h
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT: Stats + Achievements */}
          <div className="lg:col-span-2 flex flex-col gap-5">

            <GoalStats
              title="Sleep Duration"
              rows={history.map(n => ({ date: n.date, value: n.hours, goal: TARGET_HOURS }))}
              format={h => `${Math.round(h * 10) / 10}h`}
              milestones={['Early Riser', 'Consistent Sleeper', 'Sleep Hero', 'Rest Champion', 'Sleep Master', 'Legend']}
            />
          </div>
        </div>

        {/* Full-width History */}
        <div className="bg-surface border border-line overflow-hidden">
          <div className="flex items-center justify-between px-6 py-4 border-b border-line">
            <div className="flex items-center gap-2">
              <Clock size={16} className="text-brand" />
              <h3 className="text-ink">Sleep History</h3>
              <span className="text-xs bg-brand/10 text-brand font-black px-2 py-0.5">{history.length} nights</span>
            </div>
            {history.length > 6 && (
              <button onClick={() => setShowAll(!showAll)} className="text-xs font-bold text-brand hover:text-white transition-colors">
                {showAll ? 'Show less' : 'Show all'}
              </button>
            )}
          </div>

          {history.length === 0 ? (
            <div className="py-16 text-center">
              <Moon className="w-12 h-12 text-faint mx-auto mb-3" />
              <p className="text-sm text-muted font-semibold">No sleep logged yet</p>
              <button
                onClick={() => setShowAddModal(true)}
                className="mt-4 px-5 py-2 text-sm font-black bg-brand text-black"
              >
                Log your first night
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-line">
              {(showAll ? history : history.slice(0, 6)).map(entry => (
                <div key={entry.id} className="flex items-center gap-4 px-6 py-4 hover:bg-line transition-colors group">
                  <div
                    className="w-12 h-12 flex items-center justify-center flex-shrink-0 bg-raised"
                  >
                    <Moon size={22} className="text-brand" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-black text-ink text-sm">{entry.hours}h <span className="font-semibold text-muted">· {new Date(`${entry.date}T00:00:00`).toLocaleDateString('en', { weekday: 'short', month: 'short', day: 'numeric' })}</span></p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <div className="flex items-center gap-1">
                        <Sunset size={11} className="text-muted" />
                        <p className="text-xs text-muted font-medium">{formatTime(entry.bedtime)}</p>
                      </div>
                      <span className="text-faint">→</span>
                      <div className="flex items-center gap-1">
                        <Sunrise size={11} className="text-muted" />
                        <p className="text-xs text-muted font-medium">{formatTime(entry.wake_time)}</p>
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-sm font-black ${qualityColor(entry.quality)}`}>
                      {entry.quality}/10
                    </span>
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

        {/* Sleep Analytics */}
        <CollapsibleCard
          icon={<BarChart3 size={16} className="text-brand" />}
          title="Sleep Analytics"
          badge="Insights"
          defaultOpen
        >
          <SleepAnalytics nights={history} />
        </CollapsibleCard>

        {/* Sleep Cycle Tracker */}
        {latest && (
          <CollapsibleCard
            icon={<Moon size={16} className="text-brand" />}
            title="A Typical Night"
            badge={`Based on ${latest.hours}h`}
          >
            <SleepCycleTracker totalSleepHours={latest.hours} />
          </CollapsibleCard>
        )}

        {/* Sleep Sounds */}
        <CollapsibleCard
          icon={<Music size={16} className="text-brand" />}
          title="Sleep Sounds"
          badge="Ambient"
        >
          <SleepSoundPlayer />
        </CollapsibleCard>

        {/* Snoring Detection */}
        <CollapsibleCard
          icon={<Mic size={16} className="text-brand" />}
          title="Snoring Detection"
          badge="Microphone"
        >
          <SnoringDetection />
        </CollapsibleCard>

      </div>

      {/* Log Sleep Modal */}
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

            <h3 className="text-xl text-ink mb-1">Log Sleep</h3>
            <p className="text-sm text-muted mb-6">Record your sleep for last night</p>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-black text-muted uppercase tracking-widest mb-2">Date</label>
                <input
                  type="date" max={formatDate(new Date())}
                  value={formData.date}
                  onChange={e => setFormData({ ...formData, date: e.target.value })}
                  className="w-full px-4 py-3 bg-raised border border-line text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-brand"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-black text-muted uppercase tracking-widest mb-2">Bedtime</label>
                  <input
                    type="time"
                    value={formData.bedtime}
                    onChange={e => updateTimes({ bedtime: e.target.value })}
                    className="w-full px-4 py-3 bg-raised border border-line text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-brand"
                  />
                </div>
                <div>
                  <label className="block text-xs font-black text-muted uppercase tracking-widest mb-2">Wake Time</label>
                  <input
                    type="time"
                    value={formData.wake_time}
                    onChange={e => updateTimes({ wake_time: e.target.value })}
                    className="w-full px-4 py-3 bg-raised border border-line text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-brand"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-black text-muted uppercase tracking-widest mb-2">
                  Hours Slept: <span className="text-brand">{formData.hours}h</span>
                </label>
                <input
                  type="range" min="0" max="16" step="0.1" aria-label="Hours slept"
                  value={formData.hours}
                  onChange={e => setFormData({ ...formData, hours: parseFloat(e.target.value) })}
                  className="w-full accent-brand"
                />
                <div className="flex justify-between text-xs text-muted mt-1"><span>0h</span><span>16h</span></div>
              </div>

              <div>
                <label className="block text-xs font-black text-muted uppercase tracking-widest mb-2">
                  Sleep Quality: <span className="text-brand">{formData.quality}/10</span>
                </label>
                <input
                  type="range" min="1" max="10" aria-label="Sleep quality"
                  value={formData.quality}
                  onChange={e => setFormData({ ...formData, quality: parseInt(e.target.value) })}
                  className="w-full accent-brand"
                />
                <div className="flex justify-between text-xs text-muted mt-1"><span>Poor</span><span>Excellent</span></div>
              </div>

              <div>
                <label className="block text-xs font-black text-muted uppercase tracking-widest mb-2">Notes (Optional)</label>
                <textarea
                  value={formData.notes}
                  onChange={e => setFormData({ ...formData, notes: e.target.value })}
                  rows={2}
                  placeholder="How did you sleep? Any dreams?"
                  className="w-full px-4 py-3 bg-raised border border-line text-sm font-semibold text-ink placeholder-faint focus:outline-none focus:ring-2 focus:ring-brand resize-none"
                />
              </div>

              {status && !status.ok && <p role="alert" className="text-sm font-semibold text-red-400">{status.text}</p>}

              <button
                onClick={addSleep}
                disabled={loading}
                className="w-full py-3.5 font-black bg-brand text-black text-sm disabled:opacity-40 transition-all"
              >
                {loading ? 'Saving…' : 'Log Sleep'}
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
