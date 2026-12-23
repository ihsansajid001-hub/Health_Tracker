'use client';

import { useEffect, useRef, useState } from 'react';
import { Play, Pause, Volume2, VolumeX, Clock } from 'lucide-react';
import { SLEEP_SOUNDS, startSleepSound, type PlayingSound, type SleepSoundId } from '@/lib/sound';

const TIMERS = [15, 30, 45, 60, 90];

export default function SleepSoundPlayer() {
  const [volumes, setVolumes] = useState<Partial<Record<SleepSoundId, number>>>({}); // only the chosen sounds
  const [playing, setPlaying] = useState(false);
  const [timer, setTimer] = useState<number | null>(null);
  const [stopsAt, setStopsAt] = useState<string | null>(null);
  const context = useRef<AudioContext | null>(null);
  const active = useRef(new Map<SleepSoundId, PlayingSound>());

  // Start, stop and adjust sounds to match what is chosen.
  useEffect(() => {
    const ctx = context.current;
    if (!ctx) return;
    for (const { id } of SLEEP_SOUNDS) {
      const volume = playing ? volumes[id] : undefined;
      const sound = active.current.get(id);
      if (volume === undefined) {
        sound?.stop();
        active.current.delete(id);
      } else if (sound) {
        sound.setVolume(volume);
      } else {
        active.current.set(id, startSleepSound(ctx, id, volume));
      }
    }
  }, [volumes, playing]);

  useEffect(() => () => { context.current?.close(); }, []);

  useEffect(() => {
    if (!playing || !timer) return;
    const id = setTimeout(() => { setPlaying(false); setTimer(null); }, timer * 60_000);
    return () => clearTimeout(id);
  }, [playing, timer]);

  const chosen = Object.keys(volumes).length;

  const toggle = (id: SleepSoundId) => {
    const next = { ...volumes };
    if (id in next) delete next[id];
    else next[id] = 0.5;
    setVolumes(next);
    if (Object.keys(next).length === 0) setPlaying(false);
  };

  const showStopTime = (minutes: number | null) => setStopsAt(
    minutes ? new Date(Date.now() + minutes * 60_000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : null,
  );

  const playPause = () => {
    context.current ??= new AudioContext();
    context.current.resume().catch(() => {});
    if (!playing) showStopTime(timer);
    setPlaying(!playing);
  };

  const pickTimer = (minutes: number) => {
    const next = timer === minutes ? null : minutes;
    setTimer(next);
    showStopTime(next);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <p className="text-sm text-muted">Choose one or more sounds, then press play.</p>
        <button onClick={playPause} disabled={chosen === 0} aria-label={playing ? 'Pause sounds' : 'Play sounds'}
          className="p-3 rounded-full bg-brand hover:bg-brand-dark disabled:bg-raised text-black transition-colors">
          {playing ? <Pause size={22} /> : <Play size={22} />}
        </button>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {SLEEP_SOUNDS.map(sound => {
          const volume = volumes[sound.id];
          const selected = volume !== undefined;
          return (
            <div key={sound.id}>
              <button onClick={() => toggle(sound.id)} aria-pressed={selected}
                className={`w-full p-4 border text-sm font-bold transition-colors ${
                  selected ? 'bg-brand/10 border-brand text-ink' : 'bg-raised border-line text-muted hover:border-brand/40'
                }`}>
                <span className="block text-2xl mb-1">{sound.icon}</span>
                {sound.name}
              </button>
              {selected && (
                <div className="mt-2 px-1 flex items-center gap-2 text-muted">
                  <VolumeX size={14} />
                  <input type="range" min="0.05" max="1" step="0.05" value={volume} aria-label={`${sound.name} volume`}
                    onChange={e => setVolumes({ ...volumes, [sound.id]: Number(e.target.value) })}
                    className="flex-1 min-w-0 accent-brand" />
                  <Volume2 size={14} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {chosen > 0 && (
        <div className="bg-raised p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-ink mb-3"><Clock size={16} className="text-brand" /> Stop after</p>
          <div className="flex flex-wrap gap-2">
            {TIMERS.map(minutes => (
              <button key={minutes} onClick={() => pickTimer(minutes)} aria-pressed={timer === minutes}
                className={`px-4 py-2 text-sm font-bold transition-colors ${
                  timer === minutes ? 'bg-brand text-black' : 'bg-surface text-muted hover:bg-brand/10'
                }`}>
                {minutes} min
              </button>
            ))}
          </div>
          {playing && timer && stopsAt && <p className="text-xs text-muted mt-3">Sounds will stop at {stopsAt}.</p>}
        </div>
      )}

      <p className="text-xs text-muted">Keep this page open while you listen, and keep the volume low.</p>
    </div>
  );
}
