'use client';

import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import Switch from '@/components/ui/Switch';
import { DEFAULT_REMINDERS, allowNotifications, loadReminders, saveReminders } from '@/lib/reminders';
import type { ReminderSettings } from '@/lib/reminderRules';

const INTERVALS = [
  { minutes: 60, label: 'Every hour' },
  { minutes: 120, label: 'Every 2 hours' },
  { minutes: 180, label: 'Every 3 hours' },
];

const fieldClass = 'mt-1.5 w-full px-3 py-2.5 bg-raised border border-line text-sm font-semibold text-ink focus:outline-none focus:ring-2 focus:ring-brand';

export default function WaterReminders() {
  const [settings, setSettings] = useState<ReminderSettings>(DEFAULT_REMINDERS);
  const [message, setMessage] = useState('');

  // Read after the first render, because the server has no localStorage.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setSettings(loadReminders()); }, []);

  const update = (change: Partial<ReminderSettings>) => {
    const next = { ...settings, ...change };
    setSettings(next);
    saveReminders(next);
  };

  const toggle = async () => {
    const problem = settings.enabled ? '' : await allowNotifications();
    setMessage(problem);
    if (!problem) update({ enabled: !settings.enabled });
  };

  return (
    <div className="bg-surface border border-line p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Bell size={18} className="flex-shrink-0 text-brand" />
          <div>
            <h3 className="text-ink">Water reminders</h3>
            <p className="text-xs text-muted">They stop when you reach your goal. LifeScore has to stay open on this device, in the background is fine.</p>
          </div>
        </div>
        <Switch on={settings.enabled} label="Water reminders" onToggle={toggle} />
      </div>

      {settings.enabled && (
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5">
          <label className="text-xs font-bold text-muted">How often
            <select value={settings.everyMinutes} onChange={e => update({ everyMinutes: Number(e.target.value) })} className={fieldClass}>
              {INTERVALS.map(i => <option key={i.minutes} value={i.minutes}>{i.label}</option>)}
            </select>
          </label>
          <label className="text-xs font-bold text-muted">From
            <input type="time" value={settings.from} onChange={e => e.target.value && update({ from: e.target.value })} className={fieldClass} />
          </label>
          <label className="text-xs font-bold text-muted">Until
            <input type="time" value={settings.until} onChange={e => e.target.value && update({ until: e.target.value })} className={fieldClass} />
          </label>
        </div>
      )}
      {message && <p role="alert" className="mt-4 text-sm font-semibold text-red-400">{message}</p>}
    </div>
  );
}
