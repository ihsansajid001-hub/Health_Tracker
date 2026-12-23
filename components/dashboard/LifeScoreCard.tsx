'use client';

import { LifeScore } from '@/types';
import { TrendingUp, TrendingDown } from 'lucide-react';

interface Props { score: LifeScore | null; previousScore?: number; }

export default function LifeScoreCard({ score, previousScore }: Props) {
  if (!score) return (
    <div className="card p-8 animate-pulse">
      <div className="h-48 bg-raised" />
    </div>
  );

  const getLevel = (s: number) => {
    if (s >= 90) return { level: 'Exceptional', color: '#FDE800' };
    if (s >= 80) return { level: 'Excellent',   color: '#FDE800' };
    if (s >= 70) return { level: 'Good',         color: '#B8A900' };
    if (s >= 60) return { level: 'Fair',         color: '#B8A900' };
    return              { level: 'Needs Work',   color: '#1A1A1A' };
  };

  const { level, color } = getLevel(score.overall);
  const change = previousScore ? score.overall - previousScore : 0;
  const circ   = 2 * Math.PI * 80;
  const dash   = (score.overall / 100) * circ;

  // Each category gets a different orange shade
  const categories = [
    { label: 'Sleep',     value: score.sleep,     color: '#FDE800' },
    { label: 'Fitness',   value: score.fitness,   color: '#FDE800' },
    { label: 'Nutrition', value: score.nutrition, color: '#FDE800' },
    { label: 'Mind',      value: score.mind,      color: '#B8A900' },
    { label: 'Hydration', value: score.hydration, color: '#1A1A1A' },
  ];

  return (
    <div className="card p-7 animate-fade-in">
      <div className="flex items-start justify-between mb-6">
        <div>
          <p className="section-tag mb-1">Life Score</p>
          <h2 className="text-2xl text-ink">Life Performance Score</h2>
        </div>
        {change !== 0 && (
          <div className={`flex items-center gap-1.5 px-3 py-1.5 text-xs font-black ${
            change > 0 ? 'bg-brand/10 text-brand' : 'bg-red-500/10 text-red-400'
          }`}>
            {change > 0 ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {Math.abs(change)} pts
          </div>
        )}
      </div>

      {/* Ring */}
      <div className="flex items-center justify-center mb-7">
        <div className="relative">
          <svg className="-rotate-90" width="200" height="200">
            <circle cx="100" cy="100" r="80" stroke="#303030" strokeWidth="8" fill="none" />
            <circle cx="100" cy="100" r="80" stroke={color} strokeWidth="8" fill="none"
              strokeDasharray={`${dash} ${circ}`} strokeLinecap="round"
              className="transition-all duration-1000" />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span className="text-6xl font-display tabular-nums" style={{ color }}>{score.overall}</span>
            <span className="text-xs font-black uppercase tracking-widest text-muted mt-1">{level}</span>
          </div>
        </div>
      </div>

      {/* Category bars */}
      <div className="space-y-2.5">
        {categories.map(c => (
          <div key={c.label} className="flex items-center gap-3">
            <span className="text-xs text-muted w-16 font-semibold">{c.label}</span>
            <div className="flex-1 h-2 bg-raised overflow-hidden">
              <div className="h-full transition-all duration-700"
                style={{ width: `${c.value}%`, backgroundColor: c.color }} />
            </div>
            <span className="text-xs font-black text-ink w-7 text-right tabular-nums">{c.value}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
