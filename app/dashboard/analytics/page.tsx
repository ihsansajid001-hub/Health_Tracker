'use client';

import { useState } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import WhatAffectsYou from '@/components/dashboard/WhatAffectsYou';
import TrendChart from '@/components/charts/TrendChart';
import RadarChart from '@/components/charts/RadarChart';
import { BarChart3, TrendingUp, Calendar, Target, Award, Clock } from 'lucide-react';
import { useHealthSummary } from '@/lib/useHealthSummary';
import { fetchWithAuth } from '@/lib/utils/auth';
import { formatDate } from '@/lib/utils/calculations';
import { CATEGORY_LABELS, Category } from '@/services/healthSummary';
import type { WeeklyReport } from '@/services/aiInsightsService';

const LABELS = Object.entries(CATEGORY_LABELS) as [Category, string][];

export default function AnalyticsPage() {
  const [timeRange, setTimeRange] = useState(30);
  const { summary, trend, patterns, loading, error } = useHealthSummary(timeRange);
  const [report, setReport] = useState<WeeklyReport | null>(null);
  const [reportStatus, setReportStatus] = useState<{ busy: boolean; error: string }>({ busy: false, error: '' });

  const createReport = async () => {
    setReportStatus({ busy: true, error: '' });
    try {
      const res = await fetchWithAuth(`/api/report?date=${formatDate(new Date())}`, { method: 'POST' });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setReport(body);
      setReportStatus({ busy: false, error: '' });
    } catch (e) {
      setReportStatus({ busy: false, error: e instanceof Error && e.message ? e.message : 'Could not create your report' });
    }
  };

  const scored = trend.flatMap(d => (d.overall === null ? [] : [d.overall]));
  const radar = summary ? LABELS.flatMap(([key, label]) => (summary.scores[key] === null ? [] : [{ category: label, value: summary.scores[key]!, max: 100 }])) : [];

  const summaryCards = [
    { label: 'Current score', value: summary?.scores.overall ?? '–', icon: Target },
    { label: 'Average score', value: scored.length ? Math.round(scored.reduce((a, b) => a + b, 0) / scored.length) : '–', icon: TrendingUp },
    { label: 'Best score', value: scored.length ? Math.max(...scored) : '–', icon: Award },
    { label: 'Current streak', value: summary ? `${summary.streak.current}d` : '–', icon: Calendar },
  ];

  if (error) {
    return (
      <DashboardLayout>
        <p role="alert" className="bg-surface p-10 text-center font-bold text-ink">{error}</p>
      </DashboardLayout>
    );
  }

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-6xl mx-auto animate-pulse space-y-6">
          <div className="h-32 bg-raised" />
          <div className="grid grid-cols-4 gap-4">{[...Array(4)].map((_, i) => <div key={i} className="h-28 bg-raised" />)}</div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-6xl mx-auto space-y-6 stagger">

        {/* Page header */}
        <div className="bg-brand p-6 text-black md:p-8">
          <div className="flex flex-wrap gap-4 items-center justify-between">
            <div className="flex items-center gap-5">
              <div className="w-14 h-14 bg-black flex items-center justify-center">
                <BarChart3 size={28} className="text-brand" />
              </div>
              <div>
                <p className="text-[11px] font-black uppercase tracking-widest mb-1">Dashboard</p>
                <h1 className="text-4xl md:text-5xl font-display">Analytics</h1>
                <p className="text-base font-semibold mt-1">Deep dive into your wellness data</p>
              </div>
            </div>
            {/* Time range */}
            <div className="flex gap-2">
              {[7, 30, 90].map(d => (
                <button key={d} onClick={() => setTimeRange(d)}
                  className={`px-4 py-2 text-sm font-bold transition-all ${timeRange === d ? 'bg-black text-brand' : 'border-2 border-black text-black hover:bg-black hover:text-brand'}`}>
                  {d}d
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Summary cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {summaryCards.map((s, i) => (
            <div key={i} className="bg-surface border border-line p-5">
              <div className={`w-10 h-10 bg-brand/10 flex items-center justify-center mb-4`}>
                <s.icon size={18} className="text-brand" />
              </div>
              <div className="text-3xl font-display text-ink mb-1">{s.value}</div>
              <div className="text-xs font-bold text-muted uppercase tracking-wide">{s.label}</div>
            </div>
          ))}
        </div>

        {patterns && <WhatAffectsYou patterns={patterns} />}

        {/* Charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="bg-surface border border-line p-6">
            <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-1">Trend</p>
            <h3 className="text-xl text-ink mb-6">Life Score Trend</h3>
            <TrendChart data={scored.length ? trend.map(d => ({ date: d.date, value: d.overall })) : []} color="#FDE800" />
          </div>
          <div className="bg-surface border border-line p-6">
            <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-1">Radar</p>
            <h3 className="text-xl text-ink mb-6">Wellness Balance</h3>
            {radar.length >= 3 ? <RadarChart data={radar} /> : (
              <p className="h-72 flex items-center justify-center text-center text-muted">Log at least 3 different areas to see your balance.</p>
            )}
          </div>
        </div>

        {/* Weekly highlights */}
        {summary && (
          <div className="bg-surface border border-line p-6">
            <h3 className="text-xl text-ink mb-6">Last 7 days</h3>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-5">
              {[
                { icon: Clock, label: 'Average sleep', value: summary.sleep.avgHours === null ? '–' : `${summary.sleep.avgHours.toFixed(1)}h` },
                { icon: Target, label: 'Workouts', value: summary.fitness.workouts },
                { icon: Award, label: 'Meals logged', value: summary.nutrition.mealsThisWeek },
                { icon: TrendingUp, label: 'Water goals met', value: summary.hydration.daysLogged ? `${summary.hydration.daysGoalMet} of ${summary.hydration.daysLogged}` : '–' },
                { icon: BarChart3, label: 'Average mood', value: summary.mind.avgMood === null ? '–' : `${summary.mind.avgMood.toFixed(1)}/6` },
              ].map(s => (
                <div key={s.label} className="text-center p-4 bg-raised">
                  <s.icon size={20} className="text-brand mx-auto mb-3" />
                  <div className="text-2xl font-black text-ink">{s.value}</div>
                  <div className="text-xs font-bold text-muted mt-1">{s.label}</div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Weekly report */}
        <div className="bg-surface border border-line p-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h3 className="text-xl text-ink">Weekly report</h3>
              <p className="text-sm text-muted mt-1 max-w-xl">If AI is set up, creating a report sends your scores, streak, average sleep and workout minutes to Groq. Your name, notes and journal are never sent.</p>
            </div>
            <button onClick={createReport} disabled={reportStatus.busy} className="px-5 py-3 bg-brand hover:bg-brand-dark disabled:opacity-50 text-black text-sm font-black transition-colors">
              {reportStatus.busy ? 'Creating…' : 'Create report'}
            </button>
          </div>
          {reportStatus.error && <p role="alert" className="mt-4 text-sm font-semibold text-red-400">{reportStatus.error}</p>}
          {report && (
            <div className="mt-6 grid md:grid-cols-2 gap-6">
              {[{ title: 'What happened', items: report.insights }, { title: 'Try next', items: report.recommendations }].map(section => (
                <div key={section.title}>
                  <h4 className="font-black text-ink mb-2">{section.title}</h4>
                  <ul className="list-disc pl-5 space-y-1.5 text-sm text-ink">{section.items.map(item => <li key={item}>{item}</li>)}</ul>
                </div>
              ))}
              <p className="md:col-span-2 text-xs text-muted">{report.source === 'ai' ? 'Written by AI from your scores. It can be wrong and is not medical advice.' : 'Written by simple rules from your logs, not AI.'}</p>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
