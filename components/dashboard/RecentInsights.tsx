'use client';

import { Sparkles, AlertCircle, CheckCircle, Info, TrendingUp } from 'lucide-react';
import type { Insight } from '@/services/healthSummary';

const cfg = {
  high:     { Icon: AlertCircle,  cls: 'text-red-500',    bg: 'bg-red-50 border-red-100' },
  medium:   { Icon: Info,         cls: 'text-orange-500', bg: 'bg-orange-50 border-orange-100' },
  positive: { Icon: CheckCircle,  cls: 'text-orange-500', bg: 'bg-orange-50 border-orange-100' },
  low:      { Icon: TrendingUp,   cls: 'text-gray-500',   bg: 'bg-gray-50 border-gray-100' },
};

export default function RecentInsights({ insights }: { insights: Insight[] }) {
  return (
    <div className="card p-6">
      <div className="flex items-center gap-2 mb-1">
        <Sparkles size={14} className="text-orange-500" />
        <p className="section-tag">// Last 7 days</p>
      </div>
      <h3 className="text-xl font-black text-gray-900 mb-5">What your logs show</h3>

      {insights.length === 0 ? (
        <div className="text-center py-10 text-gray-300">
          <Sparkles size={36} className="mx-auto mb-3 opacity-40" />
          <p className="text-sm font-semibold">Start tracking to get personalized insights!</p>
        </div>
      ) : (
        <div className="space-y-3">
          {insights.map((ins, i) => {
            const { Icon, cls, bg } = cfg[ins.priority] || cfg.low;
            return (
              <div key={i} className={`p-4 rounded-2xl border animate-slide-up ${bg}`} style={{ animationDelay: `${i * 60}ms` }}>
                <div className="flex items-start gap-3">
                  <Icon size={16} className={`${cls} flex-shrink-0 mt-0.5`} />
                  <div className="flex-1 min-w-0">
                    <h4 className="font-black text-gray-900 text-sm mb-0.5">{ins.title}</h4>
                    <p className="text-xs text-gray-500 leading-relaxed">{ins.message}</p>
                    <span className="inline-block mt-2 px-2 py-0.5 bg-white text-gray-400 text-[10px] font-black uppercase tracking-wide rounded-full capitalize">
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
