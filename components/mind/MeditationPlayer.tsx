'use client';

import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Check, Pause, Play, Volume2, VolumeX } from 'lucide-react';
import { chime, prepareChime } from '@/lib/sound';
import { buildGuide, promptAt, type Technique } from '@/lib/meditation';

interface Props {
  title: string;
  description: string;
  minutes: number;
  techniques: Technique[];
  sleep?: boolean;
  onBack: () => void;
  onFinish?: () => void;
}

const formatTime = (seconds: number) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

function speak(text: string) {
  if (!('speechSynthesis' in window)) return;
  window.speechSynthesis.cancel();
  const words = new SpeechSynthesisUtterance(text);
  words.rate = 0.85;
  window.speechSynthesis.speak(words);
}

export default function MeditationPlayer({ title, description, minutes, techniques, sleep = false, onBack, onFinish }: Props) {
  const total = minutes * 60;
  const guide = buildGuide(techniques, minutes, sleep);
  const [elapsed, setElapsed] = useState(0); // seconds
  const [running, setRunning] = useState(false);
  const [voice, setVoice] = useState(false);
  const finish = useRef(onFinish);
  useEffect(() => { finish.current = onFinish; });

  const done = elapsed >= total;
  const step = promptAt(guide, elapsed);

  // Count from the clock, so the time stays right when the tab is in the background.
  useEffect(() => {
    if (!running) return;
    const startedAt = Date.now() - elapsed * 1000;
    const id = setInterval(() => {
      const next = Math.min(total, Math.floor((Date.now() - startedAt) / 1000));
      setElapsed(next);
      if (next < total) return;
      clearInterval(id);
      setRunning(false);
      if (!sleep) chime(); // a bell could wake someone who has drifted off
      finish.current?.();
    }, 250);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `elapsed` is only read when starting or resuming
  }, [running, total, sleep]);

  const text = guide[step].text;
  useEffect(() => {
    if (running && voice) speak(text);
    return () => { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); };
  }, [running, voice, text]);

  const start = () => {
    prepareChime();
    if (done || elapsed === 0) {
      setElapsed(0);
      chime();
    }
    setRunning(true);
  };

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-brand hover:text-white">
        <ArrowLeft size={16} /> Back
      </button>

      <div className="bg-raised p-6 sm:p-10 text-center">
        <h3 className="text-xl text-ink">{title}</h3>
        <p className="text-sm text-muted mt-1 max-w-md mx-auto">{description}</p>

        <div className="min-h-[120px] flex items-center justify-center my-6" aria-live="polite">
          <p className="text-lg sm:text-2xl font-bold text-ink max-w-lg leading-relaxed">
            {done ? 'Well done. Your session is finished.' : running || elapsed > 0 ? text : `${minutes} minutes, with ${guide.length} short prompts and quiet time between them.`}
          </p>
        </div>

        <p className="text-5xl font-display text-ink tabular-nums">{formatTime(total - elapsed)}</p>
        <div className="h-2 bg-raised overflow-hidden max-w-sm mx-auto mt-4 mb-6">
          <div className="h-full bg-brand bar-grow" style={{ width: `${(elapsed / total) * 100}%` }} />
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button onClick={() => (running ? setRunning(false) : start())}
            className="inline-flex items-center gap-2 px-7 py-3 bg-brand hover:bg-brand-dark text-black text-sm font-black">
            {running ? <><Pause size={16} /> Pause</> : <><Play size={16} /> {done ? 'Start again' : elapsed > 0 ? 'Continue' : 'Start'}</>}
          </button>
          <button onClick={() => setVoice(!voice)} aria-pressed={voice}
            className="inline-flex items-center gap-2 px-5 py-3 bg-surface border border-line text-ink text-sm font-bold">
            {voice ? <Volume2 size={16} /> : <VolumeX size={16} />} Read aloud: {voice ? 'on' : 'off'}
          </button>
        </div>
        {done && <p className="flex items-center justify-center gap-1.5 text-sm font-bold text-green-400 mt-5"><Check size={16} /> Completed</p>}
      </div>
      <p className="text-xs text-muted text-center">Stop at any time if this makes you feel worse.</p>
    </div>
  );
}
