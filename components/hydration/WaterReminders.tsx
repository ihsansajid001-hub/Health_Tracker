'use client';

import { useEffect, useState } from 'react';
import { Bell } from 'lucide-react';
import { DEFAULT_REMINDERS, loadReminders, saveReminders, type ReminderSettings } from '@/lib/reminders';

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
    setMessage('');
    if (settings.enabled) { update({ enabled: false }); return; }
    if (!('Notification' in window)) { setMessage('This browser does not support notifications.'); return; }
    if (await Notification.requestPermission() !== 'granted') {
      setMessage('Notifications are blocked. Allow them for this site in your browser settings, then try again.');
      return;
    }
    update({ enabled: true });
  };

  return (
    <div className="bg-surface border border-line p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Bell size={18} className="text-brand" />
          <div>
            <h3 className="text-ink">Water reminders</h3>
            <p className="text-xs text-muted">They appear while LifeScore is open in a tab on this device.</p>
          </div>
        </div>
        <button role="switch" aria-checked={settings.enabled} aria-label="Water reminders" onClick={toggle}
          className={`relative w-12 h-7 rounded-full transition-colors flex-shrink-0 ${settings.enabled ? 'bg-brand' : 'bg-raised'}`}>
          <span className={`absolute top-1 left-1 w-5 h-5 bg-surface rounded-full transition-transform ${settings.enabled ? 'translate-x-5' : ''}`} />
        </button>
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
