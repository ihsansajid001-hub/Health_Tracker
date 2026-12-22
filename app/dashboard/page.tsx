'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import RecentInsights from '@/components/dashboard/RecentInsights';
import MedicalDisclaimer from '@/components/safety/MedicalDisclaimer';
import EmergencyButton from '@/components/safety/EmergencyButton';
import { supabase } from '@/lib/supabase/client';
import { useHealthSummary } from '@/lib/useHealthSummary';
import { CATEGORY_LABELS, Category, HealthSummary } from '@/services/healthSummary';
import { Activity, Brain, Droplets, Flame, Moon, TrendingDown, TrendingUp, Utensils } from 'lucide-react';

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-white rounded-3xl shadow-sm p-5 ${className}`}>{children}</div>;
}

function CardTitle({ icon: Icon, title, href }: { icon: any; title: string; href: string }) {
  return (
    <div className="flex items-center justify-between mb-4">
      <h2 className="flex items-center gap-2 text-sm font-black text-gray-700"><Icon size={16} className="text-orange-500" />{title}</h2>
      <Link href={href} className="text-xs font-bold text-orange-600 hover:text-orange-700">Log</Link>
    </div>
  );
}

function ProgressBar({ label, value, goal, unit }: { label: string; value: number; goal?: number; unit: string }) {
  return (
    <div>
      <div className="flex justify-between text-xs font-semibold mb-1.5">
        <span className="text-gray-500">{label}</span>
        <span className="text-gray-900 font-black">{value.toLocaleString()}{goal ? ` / ${goal.toLocaleString()}` : ''} {unit}</span>
      </div>
      {goal !== undefined && (
        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
          <div className="h-full rounded-full bg-orange-500 transition-all duration-700" style={{ width: `${Math.min((value / goal) * 100, 100)}%` }} />
        </div>
      )}
    </div>
  );
}

function rating(score: number) {
  return score >= 90 ? 'Exceptional' : score >= 80 ? 'Excellent' : score >= 70 ? 'Good' : score >= 60 ? 'Fair' : 'Room to grow';
}

function LifeScoreCard({ summary }: { summary: HealthSummary }) {
  const { overall } = summary.scores;
  const change = overall !== null && summary.previousOverall !== null ? overall - summary.previousOverall : null;
  return (
    <Card>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-black text-gray-700">Life Score</h2>
        {overall !== null && <span className="text-xs font-black px-2 py-0.5 rounded-full bg-orange-100 text-orange-700">{rating(overall)}</span>}
      </div>
      <div className="flex flex-col sm:flex-row items-center gap-6">
        <div className="text-center flex-shrink-0">
          <div className="relative">
            <svg width="120" height="120" viewBox="0 0 90 90" className="-rotate-90" aria-hidden="true">
              <circle cx="45" cy="45" r="38" stroke="#f3f4f6" strokeWidth="7" fill="none" />
              {!!overall && <circle cx="45" cy="45" r="38" stroke="#F97316" strokeWidth="7" fill="none" strokeDasharray={`${(overall / 100) * 239} 239`} strokeLinecap="round" />}
            </svg>
            <span className="absolute inset-0 flex items-center justify-center text-3xl font-black text-gray-900 tabular-nums">{overall ?? '–'}</span>
          </div>
          {change !== null && (
            <p className="mt-2 flex items-center justify-center gap-1 text-xs font-bold text-gray-500">
              {change > 0 && <TrendingUp size={12} />}{change < 0 && <TrendingDown size={12} />}
              {change === 0 ? 'Same as last week' : `${change > 0 ? '+' : ''}${change} vs last week`}
            </p>
          )}
        </div>
        <div className="flex-1 w-full space-y-2.5">
          {(Object.keys(CATEGORY_LABELS) as Category[]).map(c => {
            const score = summary.scores[c];
            return (
              <div key={c} className="flex items-center gap-2">
                <span className="text-xs text-gray-500 w-16 font-semibold">{CATEGORY_LABELS[c]}</span>
                <div className="flex-1 h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full rounded-full bg-orange-500" style={{ width: `${score ?? 0}%` }} />
                </div>
                <span className="text-xs font-black text-gray-700 w-7 text-right tabular-nums">{score ?? '–'}</span>
              </div>
            );
          })}
        </div>
      </div>
      <p className="mt-4 text-xs text-gray-500">Based on what you logged in the last 7 days. A dash means nothing was logged.</p>
    </Card>
  );
}

function SleepCard({ summary }: { summary: HealthSummary }) {
  const { avgHours, avgQuality, nights } = summary.sleep;
  return (
    <div className="bg-[#1A1A1A] rounded-3xl p-5">
      <div className="flex items-center justify-between mb-4">
        <h2 className="flex items-center gap-2 text-sm font-black text-white"><Moon size={16} className="text-orange-500" />Sleep, last 7 days</h2>
        <Link href="/dashboard/sleep" className="text-xs font-bold text-orange-400 hover:text-orange-300">Log</Link>
      </div>
      <div className="flex gap-8 mb-4">
        {[
          { label: 'Average', value: avgHours === null ? '–' : `${avgHours.toFixed(1)}h` },
          { label: 'Quality', value: avgQuality === null ? '–' : `${avgQuality.toFixed(1)}/10` },
        ].map(s => (
          <div key={s.label}>
            <p className="text-xs text-gray-400 font-semibold">{s.label}</p>
            <p className="text-3xl font-black text-white tabular-nums">{s.value}</p>
          </div>
        ))}
      </div>
      <div className="flex items-end gap-2">
        {nights.map(n => (
          <div key={n.date} className="flex-1 flex flex-col items-center gap-1.5">
            <span className="text-[10px] font-bold text-gray-300 h-3">{n.hours ?? ''}</span>
            <div className="w-full h-20 flex items-end">
              <div className={`w-full rounded-lg ${n.hours === null ? 'bg-white/10' : 'bg-orange-500'}`}
                style={{ height: n.hours === null ? 4 : `${Math.max(Math.min(n.hours / 10, 1) * 100, 5)}%` }} />
            </div>
            <span className="text-[10px] font-bold text-gray-400">{new Date(`${n.date}T00:00:00`).toLocaleDateString('en', { weekday: 'short' })}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  const { summary, loading, error, reload } = useHealthSummary();
  const [name, setName] = useState('');
  const [showDisclaimer, setShowDisclaimer] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem('medical_disclaimer_accepted')) setShowDisclaimer(true);
    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (!session) { window.location.replace('/login'); return; }
      setName(session.user.email?.split('@')[0] ?? '');
      const { data } = await supabase.from('user_profiles').select('username').eq('user_id', session.user.id).maybeSingle();
      if (data?.username) setName(data.username);
    });
  }, []);

  return (
    <>
      {showDisclaimer && <MedicalDisclaimer onAccept={() => setShowDisclaimer(false)} onDecline={() => { window.location.href = '/'; }} />}
      <EmergencyButton />

      <DashboardLayout>
        <div className="space-y-5 animate-fade-in">
          <div className="pt-2">
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">Health Overview</h1>
            <p className="text-sm text-gray-500 mt-0.5">Welcome back{name && <>, <span className="font-bold text-gray-700">{name}</span></>}.</p>
          </div>

          {loading && (
            <div role="status" className="flex flex-col items-center justify-center gap-3 h-[50vh]">
              <div className="w-10 h-10 rounded-full border-[3px] border-orange-500 border-t-transparent animate-spin" />
              <p className="text-sm font-semibold text-gray-500">Loading your dashboard…</p>
            </div>
          )}

          {error && (
            <Card className="text-center py-12">
              <p role="alert" className="font-bold text-gray-900 mb-4">{error}</p>
              <button onClick={reload} className="px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-black rounded-2xl">Try again</button>
            </Card>
          )}

          {summary && !error && (
            <>
              {summary.scores.overall === null && (
                <Card className="bg-orange-50">
                  <p className="font-black text-gray-900">Your dashboard fills up as you log</p>
                  <p className="text-sm text-gray-600 mt-1">Start with last night&apos;s sleep. It takes about 10 seconds.</p>
                  <Link href="/dashboard/sleep" className="inline-block mt-3 px-5 py-2.5 bg-orange-500 hover:bg-orange-600 text-white text-sm font-black rounded-2xl">Log sleep</Link>
                </Card>
              )}

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <LifeScoreCard summary={summary} />
                <SleepCard summary={summary} />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <Card>
                  <CardTitle icon={Utensils} title="Food today" href="/dashboard/nutrition" />
                  <div className="space-y-3">
                    <ProgressBar label="Calories" value={summary.nutrition.calories} goal={summary.goals.calories} unit="kcal" />
                    <ProgressBar label="Protein" value={summary.nutrition.protein} goal={summary.goals.protein} unit="g" />
                    <ProgressBar label="Carbs" value={summary.nutrition.carbs} unit="g" />
                    <ProgressBar label="Fat" value={summary.nutrition.fat} unit="g" />
                  </div>
                </Card>

                <Card>
                  <CardTitle icon={Droplets} title="Water today" href="/dashboard/hydration" />
                  <p className="text-3xl font-black text-gray-900 tabular-nums mb-4">{summary.hydration.todayMl.toLocaleString()}<span className="text-base text-gray-400 font-semibold"> ml</span></p>
                  <ProgressBar label="Goal" value={summary.hydration.todayMl} goal={summary.goals.water} unit="ml" />
                </Card>

                <Card>
                  <CardTitle icon={Activity} title="Workouts, last 7 days" href="/dashboard/fitness" />
                  <p className="text-3xl font-black text-gray-900 tabular-nums mb-4">{summary.fitness.workouts}<span className="text-base text-gray-400 font-semibold"> done</span></p>
                  <ProgressBar label="Active time" value={summary.fitness.minutes} goal={150} unit="min" />
                </Card>

                <Card>
                  <CardTitle icon={Brain} title="Mood, last 7 days" href="/dashboard/mind" />
                  <p className="text-3xl font-black text-gray-900 tabular-nums mb-4">{summary.mind.avgMood === null ? '–' : summary.mind.avgMood.toFixed(1)}<span className="text-base text-gray-400 font-semibold"> / 6</span></p>
                  <p className="text-xs font-semibold text-gray-500">{summary.mind.avgStress === null ? 'No check-ins yet' : `Average stress: ${summary.mind.avgStress.toFixed(1)} out of 5`}</p>
                </Card>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
                <Card className="flex items-center gap-4">
                  <div className="w-14 h-14 bg-orange-500 rounded-2xl flex items-center justify-center flex-shrink-0"><Flame size={26} className="text-black" /></div>
                  <div className="flex-1">
                    <p className="text-xs font-bold text-gray-500">Current streak</p>
                    <p className="text-3xl font-black text-gray-900 tabular-nums">{summary.streak.current} <span className="text-base text-gray-400 font-semibold">{summary.streak.current === 1 ? 'day' : 'days'}</span></p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-gray-500 font-semibold">Best in 90 days</p>
                    <p className="text-xl font-black text-gray-700 tabular-nums">{summary.streak.longest}</p>
                  </div>
                </Card>
                <div className="lg:col-span-2"><RecentInsights insights={summary.insights} /></div>
              </div>
            </>
          )}
        </div>
      </DashboardLayout>
    </>
  );
}
