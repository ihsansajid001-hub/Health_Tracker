'use client';

import { Flame, Trophy } from 'lucide-react';
import { useHealthSummary } from '@/lib/useHealthSummary';

export default function StreakCard() {
  const { summary } = useHealthSummary();
  const streak = summary?.streak ?? { current: 0, longest: 0 };

  return (
    <div className="relative bg-raised p-7 text-white h-full flex flex-col overflow-hidden">
      {/* Ambient glow */}
      <div className="absolute top-0 right-0 w-40 h-40 bg-brand/20 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-32 h-32 bg-brand/10 rounded-full blur-2xl -translate-x-1/3 translate-y-1/3 pointer-events-none" />

      <div className="relative z-10 flex flex-col h-full">
        <div className="flex items-center justify-between mb-6">
          <div>
            <p className="section-tag text-muted mb-1">Streak</p>
            <h3 className="text-xl">Your Streak</h3>
          </div>
          <div className="w-11 h-11 bg-brand/20 border border-brand/30 flex items-center justify-center">
            <Flame size={22} className="text-brand" />
          </div>
        </div>

        <div className="flex-1 flex flex-col items-center justify-center text-center py-4">
          <div className="text-8xl font-black leading-none tabular-nums mb-2 text-brand">{streak.current}</div>
          <div className="text-muted font-semibold text-sm">Days in a row</div>
        </div>

        <div className="flex items-center gap-3 p-4 bg-white/5 border border-white/10">
          <Trophy size={16} className="text-brand flex-shrink-0" />
          <span className="text-sm font-semibold text-muted">
            Best: <strong className="text-white">{streak.longest} days</strong>
          </span>
        </div>

        {streak.current >= 7 && (
          <div className="mt-3 p-3 bg-brand/15 border border-brand/20 text-center text-sm font-bold text-brand">
            🎉 Amazing! Keep it going!
          </div>
        )}
      </div>
    </div>
  );
}
