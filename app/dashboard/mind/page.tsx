'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import MeditationLibrary from '@/components/mind/MeditationLibrary';
import BreathingExercise from '@/components/mind/BreathingExercise';
import MoodTracker from '@/components/mind/MoodTracker';
import Journal from '@/components/mind/Journal';
import CBTTechniques from '@/components/mind/CBTTechniques';
import MeditationCourses from '@/components/mind/MeditationCourses';
import {
  Brain, Wind, Book, Heart, Lightbulb, BookOpen,
  TrendingUp, TrendingDown, Play, Paperclip, MessageSquare,
  ChevronRight, AlertCircle, Calendar, Clock, ArrowLeft,
} from 'lucide-react';
import { supabase } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils/calculations';
import { addDays } from '@/services/healthSummary';
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell,
} from 'recharts';

/* ─────────────────────────────────────────────
   Types
───────────────────────────────────────────── */
type DetailView = 'meditations' | 'breathing' | 'mood' | 'journal' | 'cbt' | 'courses' | null;

interface MoodEntry {
  id?: string;
  date: string;
  mood_score: number;
  energy_level: number | null;
  stress_level: number | null;
}

/* ─────────────────────────────────────────────
   Helpers
───────────────────────────────────────────── */
const DAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'];

function getWeekDates() {
  const today = new Date();
  const dow = today.getDay(); // 0=Sun
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((dow + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    return d.getDate();
  });
}

/* ─────────────────────────────────────────────
   Sub-components
───────────────────────────────────────────── */

/** Stat card matching the top row in the design */
function StatCard({
  title,
  value,
  badge,
  badgeUp,
  subtitle,
  progress,
  items,
}: {
  title: string;
  value: number | string;
  badge?: string;
  badgeUp?: boolean;
  subtitle?: string;
  progress?: number; // 0-100
  items?: string[];
}) {
  return (
    <div className="bg-surface p-5 border border-line flex flex-col gap-3 min-h-[140px]">
      <p className="text-sm font-semibold text-muted">{title}</p>
      <div className="flex items-center gap-2">
        <span className="text-3xl font-display text-ink">{value}</span>
        {badge && (
          <span
            className={`text-xs font-bold px-2 py-0.5 flex items-center gap-0.5 ${
              badgeUp
                ? 'bg-brand/10 text-brand'
                : 'bg-red-500/10 text-red-400'
            }`}
          >
            {badgeUp ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
            {badge}
          </span>
        )}
      </div>
      {subtitle && <p className="text-xs text-muted leading-snug">{subtitle}</p>}
      {items && (
        <ul className="space-y-1">
          {items.map((item, i) => (
            <li key={i} className="flex items-center gap-2 text-xs text-muted">
              <span className="w-4 h-4 rounded-full bg-brand/10 flex items-center justify-center flex-shrink-0">
                <svg width="8" height="8" viewBox="0 0 8 8" fill="none">
                  <path d="M1.5 4L3.5 6L6.5 2" stroke="#FDE800" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              {item}
            </li>
          ))}
        </ul>
      )}
      {progress !== undefined && (
        <div className="mt-auto">
          <div className="h-1.5 bg-raised overflow-hidden">
            <div
              className="h-full bg-brand transition-all bar-grow"
              style={{ width: `${Math.min(progress, 100)}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
}

/** Emotional state bar chart */
function EmotionalStateChart({
  data,
  period,
  onPeriodChange,
}: {
  data: { day: string; value: number | null }[];
  period: 'Week' | 'Month' | 'Year';
  onPeriodChange: (p: 'Week' | 'Month' | 'Year') => void;
}) {
  const PERIODS: ('Week' | 'Month' | 'Year')[] = ['Week', 'Month', 'Year'];

  return (
    <div className="bg-surface p-5 border border-line flex flex-col gap-4">
      <div className="flex items-start justify-between">
        <div>
          <p className="font-bold text-ink">Emotional State</p>
          <p className="text-xs text-muted mt-0.5 max-w-[220px]">
            From your mood check-ins
          </p>
        </div>
        <div className="flex gap-1 bg-raised p-1">
          {PERIODS.map((p) => (
            <button
              key={p}
              onClick={() => onPeriodChange(p)}
              className={`px-3 py-1 text-xs font-semibold transition-all ${
                period === p
                  ? 'bg-brand text-black'
                  : 'text-muted hover:text-ink'
              }`}
            >
              {p}
            </button>
          ))}
        </div>
      </div>

      <ResponsiveContainer width="100%" height={160}>
        <BarChart data={data} maxBarSize={18} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
          <XAxis
            dataKey="day"
            tick={{ fontSize: 10, fill: '#B3B3B3' }}
            axisLine={false}
            tickLine={false}
          />
          <YAxis
            domain={[0, 100]}
            ticks={[0, 20, 40, 60, 80, 100]}
            tick={{ fontSize: 10, fill: '#B3B3B3' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              background: '#212121',
              border: '1px solid #303030',
              borderRadius: 8,
              fontSize: 12,
            }}
            formatter={(v: number) => [`${v}`, 'Score']}
          />
          <Bar dataKey="value" radius={[4, 4, 0, 0]}>
            {data.map((entry, index) => (
              <Cell
                key={index}
                fill={(entry.value ?? 0) >= 70 ? '#FDE800' : (entry.value ?? 0) >= 50 ? '#D6C400' : '#B8A900'}
                fillOpacity={0.85}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

/** Urgent support card */
function UrgentSupportCard() {
  return (
    <div className="flex min-h-[220px] flex-col justify-between gap-4 bg-brand p-5 text-black">
      <div className="relative z-10">
        <p className="font-display text-2xl uppercase">Urgent Support</p>
        <p className="mt-1 text-sm font-semibold leading-snug">
          Quick access to crisis hotlines when you need immediate help
        </p>
      </div>

      <div className="relative z-10 space-y-2">
        <a href="tel:988" className="btn-dark w-full py-2.5 text-sm">Call 988 (US)</a>
        <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer" className="block w-full border-2 border-black py-2.5 text-center text-sm font-extrabold hover:bg-black hover:text-white">Find help in your country</a>
      </div>
    </div>
  );
}

/** Exercise row */
function ExerciseRow({ icon, name, tag, onClick }: { icon: string; name: string; tag: string; onClick: () => void }) {
  return (
    <button onClick={onClick} className="w-full flex items-center gap-4 py-3 px-1 text-left hover:bg-line transition-colors group">
      <span className="w-9 h-9 bg-brand/10 flex items-center justify-center text-lg flex-shrink-0">{icon}</span>
      <span className="flex-1 min-w-0">
        <span className="block text-sm font-semibold text-ink truncate">{name}</span>
        <span className="block text-xs text-muted">{tag}</span>
      </span>
      <ChevronRight size={14} className="text-faint group-hover:text-muted transition-colors flex-shrink-0" />
    </button>
  );
}

/* ─────────────────────────────────────────────
   Main Page
───────────────────────────────────────────── */
export default function MindPage() {
  const [detailView, setDetailView] = useState<DetailView>(null);
  const [moodPeriod, setMoodPeriod] = useState<'Week' | 'Month' | 'Year'>('Week');
  const [username, setUsername] = useState('there');
  const [moodEntries, setMoodEntries] = useState<MoodEntry[]>([]);

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      supabase
        .from('user_profiles')
        .select('username')
        .eq('user_id', user.id)
        .single()
        .then(({ data }) => {
          if (data?.username) setUsername(data.username);
        });

      // Load mood entries for chart
      supabase
        .from('mood_logs')
        .select('date, mood_score, energy_level, stress_level')
        .eq('user_id', user.id)
        .order('date', { ascending: false })
        .limit(366)
        .then(({ data }) => {
          if (data) setMoodEntries(data);
        });
    });
  }, []);

  // One bar per day, or per month for the year view. Days without an entry stay empty.
  const chartData = (() => {
    const today = formatDate(new Date());
    const percent = (entries: MoodEntry[]) =>
      entries.length ? Math.round((entries.reduce((s, e) => s + e.mood_score, 0) / entries.length / 6) * 100) : null;
    if (moodPeriod === 'Year') {
      const [year, month] = today.split('-').map(Number);
      return Array.from({ length: 12 }, (_, i) => {
        const first = new Date(year, month - 12 + i, 1);
        const key = formatDate(first).slice(0, 7);
        return { day: first.toLocaleDateString('en', { month: 'short' }), value: percent(moodEntries.filter(e => e.date.startsWith(key))) };
      });
    }
    const days = moodPeriod === 'Week' ? 7 : 30;
    return Array.from({ length: days }, (_, i) => {
      const date = addDays(today, i - days + 1);
      return {
        day: new Date(`${date}T00:00:00`).toLocaleDateString('en', { day: 'numeric', month: 'short' }),
        value: percent(moodEntries.filter(e => e.date === date)),
      };
    });
  })();

  // Stats derived from mood entries
  const recent = moodEntries.slice(0, 7);
  const mean = (values: number[]) => (values.length ? Math.round((values.reduce((a, b) => a + b, 0) / values.length) * 10) / 10 : null);
  const avgMood = mean(recent.map(e => e.mood_score));
  const avgStress = mean(recent.flatMap(e => (e.stress_level === null ? [] : [e.stress_level])));

  // If a detail view is active, render it full-screen within the layout
  if (detailView) {
    const detailTitles: Record<NonNullable<DetailView>, string> = {
      meditations: 'Meditations',
      breathing: 'Breathing Exercises',
      mood: 'Mood Tracker',
      journal: 'Journal',
      cbt: 'CBT exercises',
      courses: 'Meditation Courses',
    };

    return (
      <DashboardLayout>
        <div className="max-w-7xl mx-auto space-y-6 stagger">
          {/* Back button */}
          <button
            onClick={() => setDetailView(null)}
            className="flex items-center gap-2 text-sm font-semibold text-brand hover:text-white transition-colors"
          >
            <ArrowLeft size={16} />
            Back to Mind Dashboard
          </button>

          <div className="bg-surface border border-line p-5 md:p-8">
            <h2 className="mb-6 text-3xl text-ink">{detailTitles[detailView]}</h2>
            {detailView === 'meditations' && <MeditationLibrary />}
            {detailView === 'breathing' && <BreathingExercise />}
            {detailView === 'courses' && <MeditationCourses />}
            {detailView === 'cbt' && <CBTTechniques />}
            {detailView === 'mood' && <MoodTracker />}
            {detailView === 'journal' && <Journal />}
          </div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-7xl mx-auto space-y-5 stagger">

        {/* ── Greeting ── */}
        <div className="flex items-center justify-between pt-1">
          <h1 className="text-4xl md:text-5xl font-display text-ink">
            Hey, {username}! Glad to have you back 🙌
          </h1>
        </div>

        {/* ── Main grid: left content + right sidebar ── */}
        <div className="grid grid-cols-1 gap-5">

          {/* ── LEFT COLUMN ── */}
          <div className="space-y-5">

            {/* ── Top stats row ── */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <StatCard title="Average mood" value={avgMood ? `${avgMood} / 6` : '–'} subtitle="Your last 7 check-ins" progress={avgMood ? (avgMood / 6) * 100 : 0} />
              <StatCard title="Average stress" value={avgStress ? `${avgStress} / 5` : '–'} subtitle="Lower is calmer" progress={avgStress ? (avgStress / 5) * 100 : 0} />
              <StatCard title="Check-ins" value={moodEntries.filter(e => e.date >= addDays(formatDate(new Date()), -29)).length} subtitle="In the last 30 days" />
            </div>

            {/* ── Emotional State + Urgent Support ── */}
            <div className="grid grid-cols-1 md:grid-cols-[1fr_220px] gap-4">
              <EmotionalStateChart
                data={chartData}
                period={moodPeriod}
                onPeriodChange={setMoodPeriod}
              />
              <UrgentSupportCard />
            </div>

            {/* ── My Exercises ── */}
            <div className="bg-surface p-5 border border-line">
              <div className="mb-1">
                <p className="font-bold text-ink">My exercises</p>
                <p className="text-xs text-muted mt-0.5">
                  Exercises to help maintain good physical health and support the progress of therapy
                </p>
              </div>

              <div className="divide-y divide-line">
                <ExerciseRow
                  icon="📓"
                  name="Gratitude journal"
                  tag="Positive thinking"
                  onClick={() => setDetailView('journal')}
                />
                <ExerciseRow
                  icon="🧘"
                  name="The power of awareness"
                  tag="Mindfulness"
                  onClick={() => setDetailView('meditations')}
                />
                <ExerciseRow
                  icon="💨"
                  name="Breathing techniques"
                  tag="Stress relief"
                  onClick={() => setDetailView('breathing')}
                />
                <ExerciseRow
                  icon="🧠"
                  name="CBT thought record"
                  tag="Thought challenging"
                  onClick={() => setDetailView('cbt')}
                />
              </div>

              {/* Quick-access buttons — one for every component not already in the exercise rows */}
              <div className="mt-4 pt-4 border-t border-line grid grid-cols-2 sm:grid-cols-3 gap-2">
                {[
                  { label: 'Mood Tracker',        view: 'mood'        as DetailView, icon: '❤️' },
                  { label: 'Meditation Courses',  view: 'courses'     as DetailView, icon: '🎓' },
                  { label: 'All Meditations',     view: 'meditations' as DetailView, icon: '🧘' },
                  { label: 'Breathing Exercises', view: 'breathing'   as DetailView, icon: '💨' },
                  { label: 'CBT Exercises',       view: 'cbt'         as DetailView, icon: '💡' },
                  { label: 'Journal',             view: 'journal'     as DetailView, icon: '📓' },
                ].map((item) => (
                  <button
                    key={item.view}
                    onClick={() => setDetailView(item.view)}
                    className="flex items-center gap-2 px-3 py-2 bg-brand/10 hover:bg-brand/10 text-brand text-xs font-semibold transition-colors"
                  >
                    <span>{item.icon}</span>
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

        </div>
      </div>
    </DashboardLayout>
  );
}
