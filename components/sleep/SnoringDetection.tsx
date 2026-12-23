'use client';

import { useEffect, useRef, useState } from 'react';
import { Mic, Square } from 'lucide-react';
import { EMPTY_SNORE_STATE, addReading, readSound, snoreSummary, type SnoreEvent } from '@/lib/snoring';

const READ_EVERY_MS = 200;

const formatTime = (seconds: number) => {
  const pad = (n: number) => String(n).padStart(2, '0');
  const h = Math.floor(seconds / 3600);
  return `${h ? `${h}:` : ''}${h ? pad(Math.floor((seconds % 3600) / 60)) : Math.floor(seconds / 60)}:${pad(Math.floor(seconds % 60))}`;
};

export default function SnoringDetection() {
  const [listening, setListening] = useState(false);
  const [starting, setStarting] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const [level, setLevel] = useState(0);
  const [events, setEvents] = useState<SnoreEvent[]>([]);
  const [error, setError] = useState('');
  const stopRef = useRef<(() => void) | null>(null);
  const mounted = useRef(true);

  // Always let go of the microphone when leaving the page.
  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; stopRef.current?.(); };
  }, []);

  const start = async () => {
    setError('');
    if (!navigator.mediaDevices?.getUserMedia) {
      setError('This browser cannot use the microphone here.');
      return;
    }
    setStarting(true);
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
    } catch {
      setError('We could not use your microphone. Allow it in your browser, then try again.');
      setStarting(false);
      return;
    }
    if (!mounted.current) {
      stream.getTracks().forEach(track => track.stop());
      return;
    }

    const ctx = new AudioContext();
    const analyser = ctx.createAnalyser();
    analyser.smoothingTimeConstant = 0.2; // the default fades so slowly that separate snores run together
    ctx.createMediaStreamSource(stream).connect(analyser);
    const spectrum = new Uint8Array(analyser.frequencyBinCount);
    const startedAt = Date.now();
    let state = EMPTY_SNORE_STATE;

    const timer = setInterval(() => {
      const now = (Date.now() - startedAt) / 1000;
      analyser.getByteFrequencyData(spectrum);
      const reading = readSound(spectrum, ctx.sampleRate);
      if (now > 1) state = addReading(state, reading, now); // the first second is the microphone waking up
      setLevel(reading.low);
      setSeconds(now);
      setEvents(state.events);
    }, READ_EVERY_MS);

    // Ask the screen to stay on, because browsers pause pages when it turns off. Not every browser can do this.
    let lock: WakeLockSentinel | null = null;
    const keepScreenOn = () => {
      if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then(l => {
        if (stopRef.current === stop) lock = l;
        else l.release();
      }).catch(() => {});
    };

    const stop = () => {
      stopRef.current = null;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', keepScreenOn);
      lock?.release().catch(() => {});
      stream.getTracks().forEach(track => track.stop());
      ctx.close();
      setListening(false);
      setLevel(0);
    };
    stopRef.current = stop;
    document.addEventListener('visibilitychange', keepScreenOn);
    keepScreenOn();
    stream.getTracks()[0].onended = () => stopRef.current?.();

    setSeconds(0);
    setEvents([]);
    setStarting(false);
    setListening(true);
  };

  const summary = snoreSummary(events);

  return (
    <div className="space-y-6">
      <p className="text-sm text-muted">
        Listens for loud, low sounds that could be snoring. Nothing is recorded or sent anywhere, and the results disappear when you leave this page.
      </p>

      <div className="text-center bg-raised p-8">
        <div className="relative w-28 h-28 mx-auto mb-4 flex items-center justify-center">
          <div className={`absolute inset-0 rounded-full transition-transform ${listening ? 'bg-brand/20' : 'bg-raised'}`}
            style={{ transform: `scale(${0.5 + level / 200})` }} />
          <Mic size={30} className={`relative ${listening ? 'text-brand' : 'text-muted'}`} />
        </div>
        <p className="text-4xl font-display text-ink tabular-nums mb-5">{formatTime(seconds)}</p>
        {listening ? (
          <button onClick={() => stopRef.current?.()}
            className="inline-flex items-center gap-2 px-6 py-3 bg-brand hover:bg-brand-dark text-black text-sm font-black">
            <Square size={16} /> Stop
          </button>
        ) : (
          <button onClick={start} disabled={starting}
            className="inline-flex items-center gap-2 px-6 py-3 bg-brand hover:bg-brand-dark disabled:opacity-60 text-black text-sm font-black">
            <Mic size={16} /> {starting ? 'Starting…' : 'Start listening'}
          </button>
        )}
        {error && <p role="alert" className="text-sm font-semibold text-red-400 mt-4">{error}</p>}
      </div>

      {seconds > 0 && (
        <div>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="p-4 border border-line text-center">
              <p className="text-2xl font-black text-ink">{summary.count}</p>
              <p className="text-xs font-semibold text-muted">Possible snores</p>
            </div>
            <div className="p-4 border border-line text-center">
              <p className="text-2xl font-black text-ink">{formatTime(summary.seconds)}</p>
              <p className="text-xs font-semibold text-muted">Total time</p>
            </div>
          </div>
          {summary.count > 0 && (
            <ul className="space-y-2 max-h-48 overflow-y-auto" aria-label="Latest possible snores">
              {summary.events.slice(-10).reverse().map(e => (
                <li key={e.start} className="flex justify-between bg-raised px-4 py-2.5 text-sm">
                  <span className="font-semibold text-ink">After {formatTime(e.start)}</span>
                  <span className="text-muted">{(e.end - e.start).toFixed(1)} seconds</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ul className="text-xs text-muted space-y-1.5 bg-brand/10 p-4">
        <li>• Keep this page open, the screen on and the device plugged in.</li>
        <li>• Place it about a metre from your bed. Talking, traffic and pets can be counted by mistake.</li>
        <li>• This is not a medical test. See a doctor if you snore loudly often, gasp in your sleep or feel tired all day.</li>
      </ul>
    </div>
  );
}
