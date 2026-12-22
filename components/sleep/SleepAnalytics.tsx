'use client';

import { useState } from 'react';
import { Clock, Moon, Star } from 'lucide-react';
import { addDays } from '@/services/healthSummary';
import { formatDate } from '@/lib/utils/calculations';

interface Night { date: string; hours: number; quality: number }

const RANGES = [{ label: 'Week', days: 7 }, { label: 'Month', days: 30 }, { label: '3 months', days: 90 }];
const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

/** Compares weekend and weekday nights, once there are enough of each to be fair. */
function weekendNote(nights: Night[]): string | null {
  const isWeekend = (n: Night) => [0, 6].includes(new Date(`${n.date}T00:00:00`).getDay());
  const weekend = nights.filter(isWeekend).map(n => n.hours);
  const weekday = nights.filter(n => !isWeekend(n)).map(n => n.hours);
  if (weekend.length < 2 || weekday.length < 3) return null;
  const gap = mean(weekend) - mean(weekday);
  if (Math.abs(gap) < 0.5) return 'You sleep about the same on weekdays and weekends.';
  return `You sleep ${Math.abs(gap).toFixed(1)} hours ${gap > 0 ? 'longer' : 'less'} on weekends than on weekdays.`;
}

export default function SleepAnalytics({ nights }: { nights: Night[] }) {
  const [days, setDays] = useState(7);
  const from = addDays(formatDate(new Date()), 1 - days);
  const shown = nights.filter(n => n.date >= from);
  const note = weekendNote(shown);

  return (
    <div className="space-y-5">
      <div className="flex gap-2">
        {RANGES.map(r => (
          <button key={r.days} onClick={() => setDays(r.days)} aria-pressed={days === r.days}
            className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${days === r.days ? 'bg-orange-500 text-white' : 'bg-gray-100 text-gray-600 hover:bg-gray-200'}`}>
            {r.label}
          </button>
        ))}
      </div>

      {shown.length === 0 ? (
        <p className="py-8 text-center text-sm font-semibold text-gray-500">No nights logged in this period yet.</p>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: Clock, label: 'Average sleep', value: `${mean(shown.map(n => n.hours)).toFixed(1)}h` },
              { icon: Star, label: 'Average quality', value: `${mean(shown.map(n => n.quality)).toFixed(1)}/10` },
              { icon: Moon, label: 'Nights of 7 to 9 hours', value: `${shown.filter(n => n.hours >= 7 && n.hours <= 9).length} of ${shown.length}` },
            ].map(s => (
              <div key={s.label} className="bg-gray-50 rounded-2xl p-5">
                <div className="flex items-center gap-2 mb-1 text-sm text-gray-500 font-semibold"><s.icon size={16} className="text-orange-500" />{s.label}</div>
                <p className="text-2xl font-black text-gray-900">{s.value}</p>
              </div>
            ))}
          </div>
          {note && <p className="bg-orange-50 rounded-2xl p-4 text-sm font-semibold text-gray-700">{note}</p>}
        </>
      )}
    </div>
  );
}
