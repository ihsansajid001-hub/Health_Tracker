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
      <button onClick={onBack} className="flex items-center gap-2 text-sm font-semibold text-orange-500 hover:text-orange-600">
        <ArrowLeft size={16} /> Back
      </button>

      <div className="bg-gray-50 rounded-3xl p-6 sm:p-10 text-center">
        <h3 className="text-xl font-black text-gray-900">{title}</h3>
        <p className="text-sm text-gray-500 mt-1 max-w-md mx-auto">{description}</p>

        <div className="min-h-[120px] flex items-center justify-center my-6" aria-live="polite">
          <p className="text-lg sm:text-2xl font-bold text-gray-800 max-w-lg leading-relaxed">
            {done ? 'Well done. Your session is finished.' : running || elapsed > 0 ? text : `${minutes} minutes, with ${guide.length} short prompts and quiet time between them.`}
          </p>
        </div>

        <p className="text-5xl font-black text-gray-900 tabular-nums">{formatTime(total - elapsed)}</p>
        <div className="h-2 bg-gray-200 rounded-full overflow-hidden max-w-sm mx-auto mt-4 mb-6">
          <div className="h-full bg-orange-500 rounded-full" style={{ width: `${(elapsed / total) * 100}%` }} />
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          <button onClick={() => (running ? setRunning(false) : start())}
            className="inline-flex items-center gap-2 px-7 py-3 bg-orange-500 hover:bg-orange-600 text-white rounded-2xl text-sm font-black">
            {running ? <><Pause size={16} /> Pause</> : <><Play size={16} /> {done ? 'Start again' : elapsed > 0 ? 'Continue' : 'Start'}</>}
          </button>
          <button onClick={() => setVoice(!voice)} aria-pressed={voice}
            className="inline-flex items-center gap-2 px-5 py-3 bg-white border border-gray-200 text-gray-700 rounded-2xl text-sm font-bold">
            {voice ? <Volume2 size={16} /> : <VolumeX size={16} />} Read aloud: {voice ? 'on' : 'off'}
          </button>
        </div>
        {done && <p className="flex items-center justify-center gap-1.5 text-sm font-bold text-emerald-600 mt-5"><Check size={16} /> Completed</p>}
      </div>
      <p className="text-xs text-gray-400 text-center">Stop at any time if this makes you feel worse.</p>
    </div>
  );
}
