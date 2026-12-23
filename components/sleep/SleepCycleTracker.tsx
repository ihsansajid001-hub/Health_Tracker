import { Moon, Activity, Brain } from 'lucide-react';

const CYCLE_MINUTES = 90;

// Typical shares for a healthy adult. Real nights differ, and only a sleep study can measure them.
const STAGES = [
  { name: 'Light sleep', share: 0.55, icon: Moon, color: 'bg-orange-50 text-orange-500', about: 'Easy to wake from' },
  { name: 'Deep sleep', share: 0.2, icon: Activity, color: 'bg-indigo-50 text-indigo-500', about: 'Mostly early in the night' },
  { name: 'REM sleep', share: 0.25, icon: Brain, color: 'bg-purple-50 text-purple-500', about: 'Mostly towards morning' },
];

const formatMinutes = (minutes: number) => (minutes >= 60 ? `${Math.floor(minutes / 60)}h ${minutes % 60}m` : `${minutes}m`);

export default function SleepCycleTracker({ totalSleepHours }: { totalSleepHours: number }) {
  const minutes = Math.round(totalSleepHours * 60);
  const cycles = Math.floor(minutes / CYCLE_MINUTES);

  return (
    <div className="space-y-5">
      <p className="text-sm text-gray-600">
        In {formatMinutes(minutes)} of sleep, most adults go through about <strong className="text-gray-900">{cycles} full {cycles === 1 ? 'cycle' : 'cycles'}</strong> of
        around {CYCLE_MINUTES} minutes.
      </p>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {STAGES.map(stage => (
          <div key={stage.name} className="p-4 rounded-2xl border border-gray-100">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center mb-3 ${stage.color}`}><stage.icon size={16} /></div>
            <p className="text-xl font-black text-gray-900">about {formatMinutes(Math.round((minutes * stage.share) / 5) * 5)}</p>
            <p className="text-sm font-bold text-gray-700">{stage.name}</p>
            <p className="text-xs text-gray-400">{stage.about}</p>
          </div>
        ))}
      </div>
      <p className="text-xs text-gray-500">This is a typical night of this length, not a measurement of yours. The app cannot see your sleep stages.</p>
    </div>
  );
}
