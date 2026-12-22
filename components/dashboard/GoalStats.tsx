'use client';

import { useState } from 'react';
import { Award, TrendingUp, Trophy } from 'lucide-react';
import { GoalDay, goalStats } from '@/services/healthSummary';
import { formatDate } from '@/lib/utils/calculations';

interface Props {
  title: string;
  rows: GoalDay[];
  format: (value: number) => string;
  gradient: string;
  /** Title for each milestone: 3 logged days, then goal runs of 5, 10, 20, 30 and 60 days. */
  milestones: [string, string, string, string, string, string];
}

const RUNS = [5, 10, 20, 30, 60];

export default function GoalStats({ title, rows, format, gradient, milestones }: Props) {
  const [view, setView] = useState<'weekly' | 'monthly'>('weekly');
  const stats = goalStats(rows, formatDate(new Date()), view === 'weekly' ? 7 : 30);
  const highest = Math.max(stats.best ?? 0, ...rows.slice(0, 1).map(r => r.goal), 1);
  const unlocked = [rows.length >= 3, ...RUNS.map(run => stats.longestRun >= run)];

  return (
    <>
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6 flex-1">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-orange-500" />
            <h3 className="font-black text-gray-900">{title}</h3>
          </div>
          <div className="flex gap-1 bg-gray-100 rounded-xl p-1">
            {(['weekly', 'monthly'] as const).map(v => (
              <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
                className={`px-3 py-1 rounded-lg text-xs font-bold capitalize transition-all ${view === v ? 'text-white shadow-sm' : 'text-gray-500'}`}
                style={view === v ? { background: gradient } : {}}>
                {v}
              </button>
            ))}
          </div>
        </div>

        <div className={`flex items-end mb-4 h-40 ${view === 'weekly' ? 'gap-3' : 'gap-1'}`}>
          {stats.bars.map((bar, i) => {
            const day = new Date(`${bar.date}T00:00:00`);
            const label = view === 'weekly' ? day.toLocaleDateString('en', { weekday: 'short' }) : (stats.bars.length - 1 - i) % 7 === 0 ? String(day.getDate()) : '';
            return (
              <div key={bar.date} className="flex-1 min-w-0 flex flex-col items-center gap-2"
                title={`${day.toLocaleDateString('en', { month: 'short', day: 'numeric' })}: ${bar.value === null ? 'not logged' : format(bar.value)}`}>
                <div className="w-full h-32 flex flex-col items-center justify-end">
                  {view === 'weekly' && bar.value !== null && <span className="text-[10px] font-black text-gray-600 mb-1">{format(bar.value)}</span>}
                  <div className={`w-full transition-all duration-700 ${view === 'weekly' ? 'rounded-xl' : 'rounded'}`}
                    style={{
                      height: bar.value === null ? 4 : `${Math.max((bar.value / highest) * 82, 4)}%`,
                      background: bar.met ? gradient : bar.value === null ? '#F3F4F6' : '#D1D5DB',
                    }} />
                </div>
                <span className="text-xs font-bold text-gray-400 h-4">{label}</span>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-3 gap-3">
          {[
            { label: 'Average', value: stats.average === null ? '–' : format(stats.average) },
            { label: 'Best', value: stats.best === null ? '–' : format(stats.best) },
            { label: 'Goal met', value: stats.logged ? `${stats.met} of ${stats.logged} days` : '–' },
          ].map(s => (
            <div key={s.label} className="bg-orange-50 rounded-2xl p-4">
              <p className="text-xs text-gray-500 font-semibold mb-1">{s.label}</p>
              <p className="text-base font-black text-orange-600">{s.value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Award size={16} className="text-orange-500" />
            <h3 className="font-black text-gray-900">Achievements</h3>
          </div>
          <span className="text-xs font-black text-gray-500">{unlocked.filter(Boolean).length} of {unlocked.length}</span>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {milestones.map((name, i) => (
            <div key={name} className={`rounded-2xl p-3 text-center bg-gray-50 ${unlocked[i] ? '' : 'opacity-50'}`}>
              <div className="w-10 h-10 rounded-full mx-auto mb-2 flex items-center justify-center" style={{ background: unlocked[i] ? gradient : '#D1D5DB' }}>
                <Trophy size={16} className="text-white" />
              </div>
              <p className="text-[11px] font-bold text-gray-800 leading-tight">{name}</p>
              <p className="text-[10px] text-gray-500 mt-1 leading-tight">{i === 0 ? 'Log 3 days' : `Goal ${RUNS[i - 1]} days in a row`}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
