'use client';

import { useState } from 'react';
import { Award, TrendingUp, Trophy } from 'lucide-react';
import { GoalDay, goalStats } from '@/services/healthSummary';
import { formatDate } from '@/lib/utils/calculations';

interface Props {
  title: string;
  rows: GoalDay[];
  format: (value: number) => string;
  /** Title for each milestone: 3 logged days, then goal runs of 5, 10, 20, 30 and 60 days. */
  milestones: [string, string, string, string, string, string];
}

const RUNS = [5, 10, 20, 30, 60];

export default function GoalStats({ title, rows, format, milestones }: Props) {
  const [view, setView] = useState<'weekly' | 'monthly'>('weekly');
  const stats = goalStats(rows, formatDate(new Date()), view === 'weekly' ? 7 : 30);
  const highest = Math.max(stats.best ?? 0, ...rows.slice(0, 1).map(r => r.goal), 1);
  const unlocked = [rows.length >= 3, ...RUNS.map(run => stats.longestRun >= run)];

  return (
    <>
      <div className="bg-surface border border-line p-6 flex-1">
        <div className="flex items-center justify-between mb-8">
          <div className="flex items-center gap-2">
            <TrendingUp size={16} className="text-brand" />
            <h3 className="text-ink">{title}</h3>
          </div>
          <div className="flex gap-1 bg-raised p-1">
            {(['weekly', 'monthly'] as const).map(v => (
              <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
                className={`px-3 py-1 text-xs font-bold capitalize transition-all ${view === v ? 'bg-brand text-black' : 'text-muted'}`}>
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
                  {view === 'weekly' && bar.value !== null && <span className="text-[11px] font-black text-muted mb-1">{format(bar.value)}</span>}
                  <div className={`bar-rise w-full transition-all duration-700 ${view === 'weekly' ? '' : 'rounded'}`}
                    style={{
                      animationDelay: `${i * (view === 'weekly' ? 60 : 15)}ms`,
                      height: bar.value === null ? 4 : `${Math.max((bar.value / highest) * 82, 4)}%`,
                      background: bar.met ? '#FDE800' : bar.value === null ? '#303030' : '#4A4A4A',
                    }} />
                </div>
                <span className="text-xs font-bold text-muted h-4">{label}</span>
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
            <div key={s.label} className="bg-brand/10 p-4">
              <p className="text-xs text-muted font-semibold mb-1">{s.label}</p>
              <p className="text-base font-black text-brand">{s.value}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-surface border border-line p-6">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-2">
            <Award size={16} className="text-brand" />
            <h3 className="text-ink">Achievements</h3>
          </div>
          <span className="text-xs font-black text-muted">{unlocked.filter(Boolean).length} of {unlocked.length}</span>
        </div>
        <div className="grid grid-cols-3 md:grid-cols-6 gap-3">
          {milestones.map((name, i) => (
            <div key={name} className={`p-3 text-center bg-raised ${unlocked[i] ? '' : 'opacity-50'}`}>
              <div className={`hexagon mx-auto mb-2 flex h-10 w-12 items-center justify-center ${unlocked[i] ? 'bg-brand text-black' : 'bg-[#4A4A4A] text-white'}`}>
                <Trophy size={16} />
              </div>
              <p className="text-[11px] font-bold text-ink leading-tight">{name}</p>
              <p className="text-[11px] text-muted mt-1 leading-tight">{i === 0 ? 'Log 3 days' : `Goal ${RUNS[i - 1]} days in a row`}</p>
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
