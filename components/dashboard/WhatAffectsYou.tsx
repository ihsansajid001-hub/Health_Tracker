'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Sparkles } from 'lucide-react';
import { MIN_DAYS, type Outcome, type Pattern, type Patterns } from '@/services/patterns';

const VIEWS: Record<Outcome, { tab: string; noun: string; outOf: number }> = {
  mood: { tab: 'Your mood', noun: 'mood', outOf: 6 },
  sleep: { tab: 'Your sleep', noun: 'sleep quality', outOf: 10 },
};
const signed = (n: number) => `${n > 0 ? '+' : '−'}${Math.abs(n).toFixed(1)}`;
const days = (n: number) => `${n} ${n === 1 ? 'day' : 'days'}`;

function Row({ pattern, biggest }: { pattern: Pattern; biggest: number }) {
  const up = pattern.difference > 0;
  return (
    <li className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-2 py-4 md:grid-cols-[14rem_1fr_4rem]">
      <div>
        <p className="font-extrabold text-ink">{pattern.label}</p>
        <p className="text-xs text-muted">
          <span className="font-bold text-ink">{pattern.with.average.toFixed(1)}</span> on {days(pattern.with.days)} with,{' '}
          <span className="font-bold text-ink">{pattern.without.average.toFixed(1)}</span> on {days(pattern.without.days)} without
        </p>
      </div>
      <div className="relative col-span-2 row-start-2 h-3 md:col-span-1 md:row-start-auto" aria-hidden="true">
        <span className="absolute inset-y-0 left-1/2 w-1/2 pl-px">
          {up && <span className="bar-grow block h-full rounded-r bg-brand" style={{ width: `${(pattern.difference / biggest) * 100}%` }} />}
        </span>
        <span className="absolute inset-y-0 right-1/2 w-1/2 pr-px">
          {!up && <span className="bar-grow ml-auto block h-full rounded-l bg-flame" style={{ width: `${(-pattern.difference / biggest) * 100}%`, transformOrigin: 'right' }} />}
        </span>
        <span className="absolute -inset-y-1.5 left-1/2 w-px bg-faint" />
      </div>
      <p className="col-start-2 row-start-1 text-right font-display text-2xl text-ink md:col-start-3">{signed(pattern.difference)}</p>
    </li>
  );
}

/** Which things go together with a better or worse mood and sleep. */
export default function WhatAffectsYou({ patterns }: { patterns: Patterns }) {
  const [outcome, setOutcome] = useState<Outcome>('mood');
  const { clear, unclear, waiting, days: logged } = patterns[outcome];
  const { noun, outOf } = VIEWS[outcome];
  const biggest = Math.max(...clear.map(p => Math.abs(p.difference)));

  return (
    <section className="card p-5 md:p-7" aria-labelledby="affects-title">
      <div className="mb-2 flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 id="affects-title" className="text-3xl text-ink">What affects you</h2>
          <p className="mt-1 max-w-xl text-sm text-muted">
            {outcome === 'mood' ? 'Your average mood on days with and without each thing.' : 'How well you slept in the night after days with and without each thing.'} From your last 90 days.
          </p>
        </div>
        <div className="flex bg-raised p-1" role="group" aria-label="Show links with">
          {(Object.keys(VIEWS) as Outcome[]).map(o => (
            <button key={o} type="button" onClick={() => setOutcome(o)} aria-pressed={o === outcome}
              className={`px-4 py-2 text-sm font-extrabold ${o === outcome ? 'bg-brand text-black' : 'text-muted hover:text-ink'}`}>{VIEWS[o].tab}</button>
          ))}
        </div>
      </div>

      <div key={outcome} className="animate-fade-in">
        {clear.length > 0 ? (
          <>
            <div className="mt-5 hidden grid-cols-[14rem_1fr_4rem] gap-4 text-xs font-bold text-muted md:grid">
              <span>Average {noun}, out of {outOf}</span>
              <span className="flex justify-between"><span>← Lower</span><span>Higher →</span></span>
            </div>
            <ul className="divide-y divide-line">{clear.map(p => <Row key={p.factor} pattern={p} biggest={biggest} />)}</ul>
          </>
        ) : (
          <div className="mt-5 bg-raised p-5">
            <p className="font-extrabold text-ink">{logged < MIN_DAYS * 2 ? 'Too early to tell' : 'No clear links yet'}</p>
            <p className="mt-1 text-sm text-muted">
              {logged < MIN_DAYS * 2
                ? `You have ${days(logged)} so far. Links can show up after about two weeks of check-ins.`
                : 'Nothing stands out from your normal ups and downs. That is an honest answer, not a fault.'}
            </p>
          </div>
        )}

        {waiting.length > 0 && (
          <div className="mt-5">
            <h3 className="mb-2 text-lg text-ink">Almost ready</h3>
            <p className="mb-3 text-xs text-muted">Each one needs {MIN_DAYS} days with it and {MIN_DAYS} without it.</p>
            <ul className="grid gap-x-8 gap-y-3 sm:grid-cols-2">
              {waiting.slice(0, 6).map(w => (
                <li key={w.label}>
                  <div className="mb-1 flex justify-between gap-3 text-xs font-bold"><span className="text-ink">{w.label}</span><span className="text-muted">{w.have} of {MIN_DAYS}</span></div>
                  <div className="h-1.5 bg-raised"><div className="bar-grow h-full bg-faint" style={{ width: `${(w.have / MIN_DAYS) * 100}%` }} /></div>
                </li>
              ))}
            </ul>
          </div>
        )}

        {unclear.length > 0 && <p className="mt-5 text-sm text-muted"><span className="font-bold text-ink">No clear difference:</span> {unclear.join(', ')}.</p>}
      </div>

      <p className="mt-5 border-t border-line pt-4 text-xs text-muted">
        A link is not proof that one thing causes the other. Something else, like a holiday, can change both. This is not medical advice.
      </p>
    </section>
  );
}

/** One line for the dashboard: the strongest link, or how to get there. */
export function StrongestLink({ patterns }: { patterns: Patterns }) {
  const [top] = (['mood', 'sleep'] as Outcome[])
    .flatMap(o => patterns[o].clear.map(p => ({ ...p, outcome: o, share: Math.abs(p.difference) / VIEWS[o].outOf })))
    .sort((a, b) => b.share - a.share);

  return (
    <Link href="/dashboard/analytics" className="card group flex items-center gap-4 p-5">
      <span className="flex h-12 w-12 flex-shrink-0 items-center justify-center bg-brand text-black"><Sparkles size={22} /></span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-bold text-muted">What affects you</span>
        <span className="block font-extrabold text-ink">
          {top
            ? `${top.label}: ${VIEWS[top.outcome].noun} ${top.difference > 0 ? 'higher' : 'lower'} by ${Math.abs(top.difference).toFixed(1)} on average`
            : 'Check in for about two weeks to see what goes with your mood and sleep'}
        </span>
      </span>
      <ArrowRight size={20} className="flex-shrink-0 text-brand transition-transform group-hover:translate-x-1" />
    </Link>
  );
}
