// Water reminders are saved per device, because so is the browser's notification permission.

export interface ReminderSettings {
  enabled: boolean;
  everyMinutes: number;
  from: string;  // "HH:MM"
  until: string; // "HH:MM"
}

export const DEFAULT_REMINDERS: ReminderSettings = { enabled: false, everyMinutes: 120, from: '08:00', until: '21:00' };

const SETTINGS_KEY = 'water_reminders';
const LAST_KEY = 'water_reminder_last';

export function isReminderDue(settings: ReminderSettings, lastAt: number, now: Date): boolean {
  if (!settings.enabled) return false;
  const time = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  const awake = settings.from <= settings.until
    ? time >= settings.from && time <= settings.until
    : time >= settings.from || time <= settings.until; // for people who are up past midnight
  return awake && now.getTime() - lastAt >= settings.everyMinutes * 60_000;
}

export function loadReminders(): ReminderSettings {
  try {
    return { ...DEFAULT_REMINDERS, ...JSON.parse(localStorage.getItem(SETTINGS_KEY) ?? '{}') };
  } catch {
    return DEFAULT_REMINDERS;
  }
}

export function saveReminders(settings: ReminderSettings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  localStorage.setItem(LAST_KEY, String(Date.now())); // start counting from now
}

export function remindIfDue() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const now = new Date();
  if (!isReminderDue(loadReminders(), Number(localStorage.getItem(LAST_KEY) ?? 0), now)) return;
  localStorage.setItem(LAST_KEY, String(now.getTime()));
  try {
    new Notification('Time for some water', { body: 'Log it in LifeScore when you have had a glass.', tag: 'water' });
  } catch {
    // Chrome on Android only allows notifications from a service worker, which this app does not have.
  }
}
