'use client';

import { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Plus, Minus } from 'lucide-react';
import { chime, prepareChime } from '@/lib/sound';

const PRESETS = [30, 60, 90, 120];

export default function RestTimer() {
  const [restTime, setRestTime] = useState(60);
  const [timeLeft, setTimeLeft] = useState(60);
  const [active, setActive] = useState(false);
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (!active) return;
    // Count from the clock, so the time stays right when the tab is in the background.
    const endsAt = Date.now() + timeLeft * 1000;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setTimeLeft(left);
      if (left > 0) return;
      clearInterval(id);
      setActive(false);
      setDone(true);
      chime();
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `timeLeft` is only read when starting or resuming
  }, [active]);

  const start  = () => {
    prepareChime();
    if (timeLeft === 0) setTimeLeft(restTime);
    setActive(true);
    setDone(false);
  };
  const pause  = () => setActive(false);
  const reset  = () => { setActive(false); setTimeLeft(restTime); setDone(false); };
  const adjust = (n: number) => {
    const v = Math.max(10, Math.min(300, restTime + n));
    setRestTime(v);
    if (!active) setTimeLeft(v);
  };
  const pick = (s: number) => { setRestTime(s); setTimeLeft(s); setDone(false); setActive(false); };

  const fmt = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  const pct = ((restTime - timeLeft) / restTime) * 100;

  const R = 88;
  const circ = 2 * Math.PI * R;

  return (
    <div className="max-w-sm mx-auto space-y-6">

      {/* Ring */}
      <div className="relative flex items-center justify-center" style={{ height: 220 }}>
        <svg width="220" height="220" style={{ transform: 'rotate(-90deg)', position: 'absolute' }}>
          <circle cx="110" cy="110" r={R} fill="none" stroke="#303030" strokeWidth="8" />
          <circle cx="110" cy="110" r={R} fill="none"
            stroke={done ? '#10B981' : '#FDE800'}
            strokeWidth="8"
            strokeDasharray={circ}
            strokeDashoffset={circ * (1 - pct / 100)}
            strokeLinecap="round"
            style={{ transition: 'stroke-dashoffset 1s linear, stroke 0.3s' }}
          />
        </svg>
        <div className="relative z-10 text-center">
          <p className={`text-[52px] font-black tabular-nums leading-none ${done ? 'text-green-400' : 'text-ink'}`}>
            {fmt(timeLeft)}
          </p>
          <p className="text-[12px] font-semibold text-muted mt-1">
            {done ? '✓ Rest complete' : active ? 'Resting…' : 'Ready'}
          </p>
        </div>
      </div>

      {/* Presets */}
      <div className="grid grid-cols-4 gap-2">
        {PRESETS.map(s => (
          <button key={s} onClick={() => pick(s)}
            className={`py-2 text-[12px] font-black transition-all ${
              restTime === s && !active
                ? 'bg-brand text-black'
                : 'bg-raised text-muted hover:bg-line'
            }`}>
            {s}s
          </button>
        ))}
      </div>

      {/* Adjust */}
      {!active && !done && (
        <div className="flex items-center justify-center gap-4">
          <button onClick={() => adjust(-10)}
            className="w-10 h-10 bg-raised hover:bg-line flex items-center justify-center transition-colors">
            <Minus size={16} className="text-muted" />
          </button>
          <span className="text-[15px] font-black text-ink w-16 text-center">{restTime}s</span>
          <button onClick={() => adjust(10)}
            className="w-10 h-10 bg-raised hover:bg-line flex items-center justify-center transition-colors">
            <Plus size={16} className="text-muted" />
          </button>
        </div>
      )}

      {/* Controls */}
      <div className="flex items-center justify-center gap-3">
        {!active ? (
          <button onClick={start}
            className="flex items-center gap-2 px-8 py-3 bg-brand hover:bg-brand-dark text-black text-[13px] font-black transition-all">
            <Play size={15} fill="currentColor" /> Start
          </button>
        ) : (
          <button onClick={pause}
            className="flex items-center gap-2 px-8 py-3 bg-warn hover:bg-warn text-black text-[13px] font-black transition-all">
            <Pause size={15} /> Pause
          </button>
        )}
        <button onClick={reset}
          className="w-11 h-11 bg-raised hover:bg-line flex items-center justify-center transition-colors">
          <RotateCcw size={16} className="text-muted" />
        </button>
      </div>

      <p className="text-center text-[11px] text-muted">
        Rest between sets to maximise performance and prevent injury
      </p>
    </div>
  );
}
