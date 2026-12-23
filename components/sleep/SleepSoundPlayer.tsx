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
        <p className="text-sm text-gray-500">Choose one or more sounds, then press play.</p>
        <button onClick={playPause} disabled={chosen === 0} aria-label={playing ? 'Pause sounds' : 'Play sounds'}
          className="p-3 rounded-full bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 text-white transition-colors">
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
                className={`w-full p-4 rounded-2xl border text-sm font-bold transition-colors ${
                  selected ? 'bg-orange-50 border-orange-400 text-gray-900' : 'bg-gray-50 border-gray-100 text-gray-600 hover:border-orange-200'
                }`}>
                <span className="block text-2xl mb-1">{sound.icon}</span>
                {sound.name}
              </button>
              {selected && (
                <div className="mt-2 px-1 flex items-center gap-2 text-gray-400">
                  <VolumeX size={14} />
                  <input type="range" min="0.05" max="1" step="0.05" value={volume} aria-label={`${sound.name} volume`}
                    onChange={e => setVolumes({ ...volumes, [sound.id]: Number(e.target.value) })}
                    className="flex-1 min-w-0 accent-orange-500" />
                  <Volume2 size={14} />
                </div>
              )}
            </div>
          );
        })}
      </div>

      {chosen > 0 && (
        <div className="bg-gray-50 rounded-2xl p-4">
          <p className="flex items-center gap-2 text-sm font-bold text-gray-700 mb-3"><Clock size={16} className="text-orange-500" /> Stop after</p>
          <div className="flex flex-wrap gap-2">
            {TIMERS.map(minutes => (
              <button key={minutes} onClick={() => pickTimer(minutes)} aria-pressed={timer === minutes}
                className={`px-4 py-2 rounded-xl text-sm font-bold transition-colors ${
                  timer === minutes ? 'bg-orange-500 text-white' : 'bg-white text-gray-600 hover:bg-orange-50'
                }`}>
                {minutes} min
              </button>
            ))}
          </div>
          {playing && timer && stopsAt && <p className="text-xs text-gray-500 mt-3">Sounds will stop at {stopsAt}.</p>}
        </div>
      )}

      <p className="text-xs text-gray-400">Keep this page open while you listen, and keep the volume low.</p>
    </div>
  );
}
