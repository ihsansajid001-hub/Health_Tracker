'use client';

import { ChevronLeft, ChevronRight } from 'lucide-react';
import { addDays } from '@/services/healthSummary';
import { dayLabel, weekOf } from '@/lib/days';
import { formatDate } from '@/lib/utils/calculations';

interface Props {
  day: string;
  onChange: (day: string) => void;
  logged: Set<string>; // days that get a dot
}

/** Pick any past day. A dot marks the days that have something logged. */
export default function DayStrip({ day, onChange, logged }: Props) {
  const today = formatDate(new Date());
  const week = weekOf(day);
  const nextWeek = addDays(day, 7);
  const arrow = 'flex h-10 w-10 items-center justify-center bg-raised text-ink hover:bg-line hover:text-brand disabled:opacity-30';

  return (
    <div className="card p-4">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-2xl text-ink">{dayLabel(day, today)}</h2>
        <div className="flex gap-2">
          {day !== today && <button onClick={() => onChange(today)} className="bg-raised px-3 text-sm font-extrabold text-brand hover:bg-line">Today</button>}
          <button onClick={() => onChange(addDays(day, -7))} aria-label="Week before" className={arrow}><ChevronLeft size={18} /></button>
          <button onClick={() => onChange(nextWeek > today ? today : nextWeek)} disabled={week.includes(today)} aria-label="Week after" className={arrow}><ChevronRight size={18} /></button>
        </div>
      </div>
      <div className="grid grid-cols-7 gap-1.5">
        {week.map(date => {
          const chosen = date === day;
          return (
            <button key={date} onClick={() => onChange(date)} disabled={date > today} aria-pressed={chosen}
              aria-label={`${dayLabel(date, today)}${logged.has(date) ? ', something logged' : ''}`}
              className={`flex flex-col items-center py-2 font-extrabold disabled:opacity-30 ${chosen ? 'bg-brand text-black' : 'bg-raised text-ink enabled:hover:bg-line'}`}>
              <span className={`text-[11px] ${chosen ? '' : 'text-muted'}`}>{new Date(`${date}T00:00:00Z`).toLocaleDateString('en', { weekday: 'short', timeZone: 'UTC' })}</span>
              <span className="font-display text-xl leading-tight">{Number(date.slice(8))}</span>
              <span className={`h-1.5 w-1.5 rounded-full ${logged.has(date) ? (chosen ? 'bg-black' : 'bg-brand') : ''}`} />
            </button>
          );
        })}
      </div>
    </div>
  );
}
