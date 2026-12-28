'use client';

import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import breathingData from '@/data/breathing-exercises.json';
import { breathAt, roundsFor, type Phase } from '@/lib/breathing';
import { chime, prepareChime } from '@/lib/sound';

type Exercise = (typeof breathingData.exercises)[number];

const TEXT: Record<Phase, string> = { inhale: 'Breathe in', hold1: 'Hold', exhale: 'Breathe out', hold2: 'Hold' };
const LENGTHS = [1, 3, 5, 10];

/** In through one side, out through the other, then the other way round. */
const nostril = (phase: Phase, round: number) => ((phase === 'inhale') === (round % 2 === 1) ? 'left side' : 'right side');

export default function BreathingExercise() {
  const [exercise, setExercise] = useState<Exercise>(breathingData.exercises[0]);
  const [minutes, setMinutes] = useState(exercise.minutes);
  const [startedAt, setStartedAt] = useState<number | null>(null); // empty while paused
  const [before, setBefore] = useState(0); // milliseconds done before the last pause
  const [now, setNow] = useState(0);

  const rounds = roundsFor(exercise.pattern, minutes);
  const elapsed = before + (startedAt === null ? 0 : Math.max(0, now - startedAt));
  const breath = breathAt(exercise.pattern, rounds, elapsed);
  const running = startedAt !== null && !breath.done;
  const begun = elapsed > 0 || running;

  useEffect(() => {
    if (startedAt === null) return;
    const timer = setInterval(() => {
      const time = Date.now();
      setNow(time);
      if (!breathAt(exercise.pattern, rounds, before + time - startedAt).done) return;
      clearInterval(timer);
      chime();
    }, 100);
    return () => clearInterval(timer);
  }, [startedAt, before, exercise, rounds]);

  const reset = () => { setStartedAt(null); setBefore(0); };
  const start = () => {
    prepareChime();
    if (breath.done) setBefore(0);
    const time = Date.now();
    setNow(time);
    setStartedAt(time);
  };
  const pause = () => { setBefore(elapsed); setStartedAt(null); };

  const big = begun && !breath.done && (breath.phase === 'inhale' || breath.phase === 'hold1');
  const alternate = 'alternate' in exercise;
  const label = breath.done ? 'Well done' : begun ? TEXT[breath.phase] : 'Ready?';

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {breathingData.exercises.map(e => (
          <button key={e.id} type="button" aria-pressed={e.id === exercise.id} onClick={() => { setExercise(e); setMinutes(e.minutes); reset(); }}
            className={`p-4 text-left ${e.id === exercise.id ? 'bg-brand text-black' : 'bg-raised text-ink hover:text-brand'}`}>
            <span className="block text-lg font-extrabold">{e.name}</span>
            <span className={`block text-sm ${e.id === exercise.id ? '' : 'text-muted'}`}>{e.description}</span>
          </button>
        ))}
      </div>

      <div className="flex flex-col items-center gap-6 py-4">
        <div className="relative flex h-64 w-64 items-center justify-center">
          {/* The circle grows and shrinks exactly as long as the breath takes */}
          <div className="absolute inset-0 rounded-full bg-brand ease-in-out"
            style={{ transform: `scale(${big ? 1 : 0.66})`, transitionProperty: 'transform', transitionDuration: running ? `${exercise.pattern[breath.phase] || 1}s` : '0.6s' }} />
          <div className="relative z-10 text-center text-black">
            <p aria-live="polite" className="font-display text-3xl uppercase">{label}</p>
            {begun && !breath.done && <p aria-hidden="true" className="font-display text-6xl leading-none">{breath.left}</p>}
            {alternate && begun && !breath.done && <p className="text-sm font-extrabold">{nostril(breath.phase, breath.round)}</p>}
          </div>
        </div>

        <p className="text-sm font-bold text-muted">{breath.done ? `You did all ${rounds} rounds` : begun ? `Round ${breath.round} of ${rounds}` : `${rounds} ${rounds === 1 ? 'round' : 'rounds'}`}</p>

        <div className="flex gap-3">
          <button type="button" onClick={running ? pause : start} className="btn-primary gap-2 px-9 py-3.5">
            {running ? <><Pause size={18} /> Pause</> : <><Play size={18} fill="currentColor" /> {breath.done ? 'Again' : begun ? 'Continue' : 'Start'}</>}
          </button>
          {begun && <button type="button" onClick={reset} className="flex items-center gap-2 bg-raised px-5 font-extrabold text-ink hover:text-brand"><RotateCcw size={17} /> Reset</button>}
        </div>

        {!begun && (
          <div role="group" aria-label="How long" className="flex gap-2">
            {LENGTHS.map(m => (
              <button key={m} type="button" aria-pressed={m === minutes} onClick={() => setMinutes(m)} className={`px-4 py-2 text-sm font-extrabold ${m === minutes ? 'bg-brand text-black' : 'bg-raised text-muted hover:text-ink'}`}>{m} min</button>
            ))}
          </div>
        )}
      </div>

      <div className="bg-raised p-5">
        <h3 className="text-xl text-ink">How to do it</h3>
        <p className="mt-1 text-muted">{alternate
          ? 'Close your right nostril with your thumb and breathe in on the left. Close the left with your ring finger and breathe out on the right. Then breathe in on the right and out on the left.'
          : exercise.how}</p>
        <p className="mt-3 text-sm font-bold text-muted">Good for: <span className="text-ink">{exercise.goodFor.join(', ').toLowerCase()}</span></p>
      </div>
      <p className="border-l-4 border-l-brand bg-raised px-4 py-3 text-sm text-muted">
        If you feel dizzy or short of breath, stop and breathe normally. With a heart or lung condition, or if you are pregnant, ask your doctor before you hold your breath.
      </p>
    </div>
  );
}
