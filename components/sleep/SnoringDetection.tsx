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
      <p className="text-sm text-gray-600">
        Listens for loud, low sounds that could be snoring. Nothing is recorded or sent anywhere, and the results disappear when you leave this page.
      </p>

      <div className="text-center bg-gray-50 rounded-2xl p-8">
        <div className="relative w-28 h-28 mx-auto mb-4 flex items-center justify-center">
          <div className={`absolute inset-0 rounded-full transition-transform ${listening ? 'bg-orange-200' : 'bg-gray-200'}`}
            style={{ transform: `scale(${0.5 + level / 200})` }} />
          <Mic size={30} className={`relative ${listening ? 'text-orange-600' : 'text-gray-400'}`} />
        </div>
        <p className="text-4xl font-black text-gray-900 tabular-nums mb-5">{formatTime(seconds)}</p>
        {listening ? (
          <button onClick={() => stopRef.current?.()}
            className="inline-flex items-center gap-2 px-6 py-3 bg-gray-900 hover:bg-gray-800 text-white rounded-2xl text-sm font-black">
            <Square size={16} /> Stop
          </button>
        ) : (
          <button onClick={start} disabled={starting}
            className="inline-flex items-center gap-2 px-6 py-3 bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white rounded-2xl text-sm font-black">
            <Mic size={16} /> {starting ? 'Starting…' : 'Start listening'}
          </button>
        )}
        {error && <p role="alert" className="text-sm font-semibold text-red-600 mt-4">{error}</p>}
      </div>

      {seconds > 0 && (
        <div>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="p-4 rounded-2xl border border-gray-100 text-center">
              <p className="text-2xl font-black text-gray-900">{summary.count}</p>
              <p className="text-xs font-semibold text-gray-500">Possible snores</p>
            </div>
            <div className="p-4 rounded-2xl border border-gray-100 text-center">
              <p className="text-2xl font-black text-gray-900">{formatTime(summary.seconds)}</p>
              <p className="text-xs font-semibold text-gray-500">Total time</p>
            </div>
          </div>
          {summary.count > 0 && (
            <ul className="space-y-2 max-h-48 overflow-y-auto" aria-label="Latest possible snores">
              {summary.events.slice(-10).reverse().map(e => (
                <li key={e.start} className="flex justify-between bg-gray-50 rounded-xl px-4 py-2.5 text-sm">
                  <span className="font-semibold text-gray-700">After {formatTime(e.start)}</span>
                  <span className="text-gray-500">{(e.end - e.start).toFixed(1)} seconds</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      <ul className="text-xs text-gray-500 space-y-1.5 bg-orange-50 rounded-2xl p-4">
        <li>• Keep this page open, the screen on and the device plugged in.</li>
        <li>• Place it about a metre from your bed. Talking, traffic and pets can be counted by mistake.</li>
        <li>• This is not a medical test. See a doctor if you snore loudly often, gasp in your sleep or feel tired all day.</li>
      </ul>
    </div>
  );
}
