'use client';

import { Sparkles, AlertCircle, CheckCircle, Info, TrendingUp } from 'lucide-react';
import type { Insight } from '@/services/healthSummary';

const cfg = {
  high:     { Icon: AlertCircle,  cls: 'text-red-400',    bg: 'bg-red-500/10 border-red-500/40' },
  medium:   { Icon: Info,         cls: 'text-brand', bg: 'bg-brand/10 border-brand/40' },
  positive: { Icon: CheckCircle,  cls: 'text-brand', bg: 'bg-brand/10 border-brand/40' },
  low:      { Icon: TrendingUp,   cls: 'text-muted',   bg: 'bg-raised border-line' },
};

export default function RecentInsights({ insights }: { insights: Insight[] }) {
  return (
    <div className="card p-6">
      <div className="flex items-center gap-2 mb-1">
        <Sparkles size={14} className="text-brand" />
        <p className="section-tag">Last 7 days</p>
      </div>
      <h3 className="text-xl text-ink mb-5">What your logs show</h3>

      {insights.length === 0 ? (
        <div className="text-center py-10 text-faint">
          <Sparkles size={36} className="mx-auto mb-3 opacity-40" />
          <p className="text-sm font-semibold">Start tracking to get personalized insights!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {insights.map((ins, i) => {
            const { Icon, cls, bg } = cfg[ins.priority] || cfg.low;
            return (
              <div key={i} className={`p-4 border animate-slide-up ${bg}`} style={{ animationDelay: `${i * 60}ms` }}>
                <div className="flex items-start gap-3">
                  <Icon size={16} className={`${cls} flex-shrink-0 mt-0.5`} />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-black text-ink text-sm mb-0.5">{ins.title}</h4>
                    <p className="text-xs text-muted leading-relaxed">{ins.message}</p>
                    <span className="inline-block mt-2 px-2 py-0.5 bg-surface text-muted text-[10px] font-black uppercase tracking-wide capitalize">
                      {ins.category}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
