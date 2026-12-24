'use client';

import { useEffect, useState } from 'react';
import { ClipboardCheck } from 'lucide-react';
import Switch from '@/components/ui/Switch';
import { DEFAULT_CHECK_IN, allowNotifications, loadCheckInReminder, saveCheckInReminder } from '@/lib/reminders';

export default function CheckInReminder() {
  const [settings, setSettings] = useState(DEFAULT_CHECK_IN);
  const [message, setMessage] = useState('');

  // Read after the first render, because the server has no localStorage.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setSettings(loadCheckInReminder()); }, []);

  const update = (next: typeof settings) => { setSettings(next); saveCheckInReminder(next); };
  const toggle = async () => {
    const problem = settings.enabled ? '' : await allowNotifications();
    setMessage(problem);
    if (!problem) update({ ...settings, enabled: !settings.enabled });
  };

  return (
    <div className="border border-line bg-surface p-6">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <ClipboardCheck size={18} className="flex-shrink-0 text-brand" />
          <div>
            <h3 className="text-ink">Check-in reminder</h3>
            <p className="text-xs text-muted">Once a day. It stays quiet if you already checked in.</p>
          </div>
        </div>
        <Switch on={settings.enabled} label="Check-in reminder" onToggle={toggle} />
      </div>
      {settings.enabled && (
        <label className="mt-5 block max-w-40 text-xs font-bold text-muted">At
          <input type="time" value={settings.time} onChange={e => e.target.value && update({ ...settings, time: e.target.value })} className="mt-1.5 w-full border border-line bg-raised px-3 py-2.5 text-sm font-semibold text-ink" />
        </label>
      )}
      {message && <p role="alert" className="mt-4 text-sm font-semibold text-red-400">{message}</p>}
    </div>
  );
}
