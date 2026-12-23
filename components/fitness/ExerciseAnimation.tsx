'use client';

import { useState, useEffect } from 'react';
import { Play, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';

interface Props {
  exerciseName: string;
  duration?: number;
  reps?: number;
  onComplete?: () => void;
  showVoiceCoach?: boolean;
}

const ICONS: Record<string, string> = {
  'push-ups': '🤸', 'push ups': '🤸', 'squats': '🏋️', 'plank': '🧘',
  'burpees': '💪', 'jumping jacks': '🏃', 'crunches': '🔥',
  'bicycle crunches': '🚴', 'mountain climbers': '⛰️',
};

const PHASE_CONFIG = {
  prepare:  { label: 'Get Ready!',   color: 'text-warn',   bg: 'bg-warn/10 border-warn/40' },
  exercise: { label: 'Keep Going!',  color: 'text-green-400', bg: 'bg-green-500/10 border-green-500/40' },
  rest:     { label: 'Rest…',        color: 'text-brand',    bg: 'bg-brand/10 border-brand/40' },
  complete: { label: 'Complete! 🎉', color: 'text-brand',  bg: 'bg-brand/10 border-brand/40' },
};

export default function ExerciseAnimation({ exerciseName, duration = 30, reps = 10, onComplete, showVoiceCoach = true }: Props) {
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [rep, setRep] = useState(0);
  const [voice, setVoice] = useState(true);
  const [phase, setPhase] = useState<'prepare' | 'exercise' | 'rest' | 'complete'>('prepare');

  useEffect(() => {
    if (!playing || time >= duration) return;
    const id = setInterval(() => {
      setTime(prev => {
        const t = prev + 1;
        const newRep = Math.floor(t / (duration / reps));
        if (newRep !== rep && newRep < reps) {
          setRep(newRep);
          if (voice && showVoiceCoach) speak(`${newRep + 1}`);
        }
        if (t >= duration) {
          setPhase('complete'); setPlaying(false); onComplete?.();
          if (voice && showVoiceCoach) speak('Exercise complete! Great job!');
        } else if (t > 3) setPhase('exercise');
        return t;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [playing, time, duration, reps, rep, voice, showVoiceCoach, onComplete]);

  const speak = (text: string) => {
    if ('speechSynthesis' in window) {
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.8; speechSynthesis.speak(u);
    }
  };

  const handleStart = () => {
    setPlaying(true); setPhase('prepare');
    if (voice && showVoiceCoach) speak(`Starting ${exerciseName}. Get ready!`);
  };
  const handleReset = () => { setPlaying(false); setTime(0); setRep(0); setPhase('prepare'); };

  const pct = (time / duration) * 100;
  const icon = ICONS[exerciseName.toLowerCase()] ?? '🏃';
  const ph = PHASE_CONFIG[phase];

  const R = 60; const circ = 2 * Math.PI * R;

  return (
    <div className="max-w-sm mx-auto space-y-5">

      {/* Exercise name */}
      <div className="text-center">
        <h2 className="text-[18px] text-ink">{exerciseName}</h2>
      </div>

      {/* Ring + emoji */}
      <div className="relative flex items-center justify-center" style={{ height: 160 }}>
        <svg width="160" height="160" style={{ transform: 'rotate(-90deg)', position: 'absolute' }}>
          <circle cx="80" cy="80" r={R} fill="none" stroke="#303030" strokeWidth="6" />
          <circle cx="80" cy="80" r={R} fill="none" stroke="#FDE800" strokeWidth="6"
            strokeDasharray={circ} strokeDashoffset={circ * (1 - pct / 100)}
            strokeLinecap="round" style={{ transition: 'stroke-dashoffset 1s linear' }} />
        </svg>
        <div className="relative z-10 text-center">
          <div className={`text-5xl ${playing ? 'animate-bounce' : ''}`}>{icon}</div>
        </div>
      </div>

      {/* Phase badge */}
      <div className={`flex items-center justify-center gap-2 py-2 px-4 border text-[12px] font-black mx-auto w-fit ${ph.bg}`}>
        <span className={ph.color}>{ph.label}</span>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-2">
        {[
          { label: 'Time', value: `${Math.floor(time / 60)}:${String(time % 60).padStart(2, '0')}` },
          { label: 'Reps', value: `${rep + 1}/${reps}` },
          { label: 'Left', value: `${duration - time}s` },
        ].map(s => (
          <div key={s.label} className="bg-raised border border-line p-3 text-center">
            <p className="text-[18px] font-black text-ink tabular-nums">{s.value}</p>
            <p className="text-[11px] text-muted font-semibold">{s.label}</p>
          </div>
        ))}
      </div>

      {/* Progress bar */}
      <div className="w-full h-1.5 bg-raised overflow-hidden">
        <div className="h-full bg-raised transition-all duration-1000" style={{ width: `${pct}%` }} />
      </div>

      {/* Controls */}
      <div className="flex items-center justify-center gap-3">
        {!playing && time === 0 ? (
          <button onClick={handleStart}
            className="flex items-center gap-2 px-8 py-3 bg-brand hover:bg-brand-dark text-black text-[13px] font-black transition-all">
            <Play size={14} fill="currentColor" /> Start
          </button>
        ) : (
          <>
            <button onClick={playing ? () => setPlaying(false) : () => setPlaying(true)}
              className="flex items-center gap-2 px-6 py-3 bg-brand hover:bg-brand-dark text-black text-[13px] font-black transition-all">
              {playing ? <Pause size={14} /> : <Play size={14} fill="currentColor" />}
              {playing ? 'Pause' : 'Resume'}
            </button>
            <button onClick={handleReset}
              className="w-11 h-11 bg-raised hover:bg-line flex items-center justify-center transition-colors">
              <RotateCcw size={15} className="text-muted" />
            </button>
          </>
        )}
      </div>

      {/* Voice toggle */}
      {showVoiceCoach && (
        <div className="flex justify-center">
          <button onClick={() => setVoice(v => !v)}
            className={`flex items-center gap-2 px-4 py-2 text-[11px] font-black transition-all ${
              voice ? 'bg-green-500/10 text-green-400 border border-green-500/40' : 'bg-raised text-muted'
            }`}>
            {voice ? <Volume2 size={13} /> : <VolumeX size={13} />}
            Voice Coach {voice ? 'On' : 'Off'}
          </button>
        </div>
      )}
    </div>
  );
}
