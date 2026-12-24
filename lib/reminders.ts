// Reminders are saved per device, because so is the browser's notification permission.
// They work while LifeScore is open, also in the background. A closed app would need a push server.

import { supabase } from './supabase/client.ts';
import { formatDate } from './utils/calculations.ts';
import { isCheckInDue, isReminderDue, type CheckInReminder, type ReminderSettings } from './reminderRules.ts';

const WATER = 'water_reminders';
const WATER_LAST = 'water_reminder_last';
const CHECK_IN = 'check_in_reminder';
const CHECK_IN_LAST = 'check_in_reminder_last';

export const DEFAULT_REMINDERS: ReminderSettings = { enabled: false, everyMinutes: 120, from: '08:00', until: '21:00' };
export const DEFAULT_CHECK_IN: CheckInReminder = { enabled: false, time: '20:00' };

function load<T extends object>(key: string, fallback: T): T {
  try { return { ...fallback, ...JSON.parse(localStorage.getItem(key) ?? '{}') }; } catch { return fallback; }
}

export const loadReminders = () => load(WATER, DEFAULT_REMINDERS);
export const loadCheckInReminder = () => load(CHECK_IN, DEFAULT_CHECK_IN);

export function saveReminders(settings: ReminderSettings) {
  localStorage.setItem(WATER, JSON.stringify(settings));
  localStorage.setItem(WATER_LAST, String(Date.now())); // start counting from now
}

export function saveCheckInReminder(settings: CheckInReminder) {
  localStorage.setItem(CHECK_IN, JSON.stringify(settings));
  localStorage.removeItem(CHECK_IN_LAST);
}

/** Asks for permission. Returns what went wrong, or an empty string. */
export async function allowNotifications(): Promise<string> {
  if (!('Notification' in window)) return 'This browser does not support notifications. On an iPhone, first add LifeScore to your Home Screen.';
  if (await Notification.requestPermission() !== 'granted') return 'Notifications are blocked. Allow them for this site in your browser settings, then try again.';
  return '';
}

async function notify(title: string, body: string, tag: string, url: string) {
  // Phones only show notifications that come from the service worker
  const worker = await navigator.serviceWorker?.getRegistration();
  if (worker) await worker.showNotification(title, { body, tag, icon: '/icon-192.png', data: { url } });
  else new Notification(title, { body, tag, icon: '/icon-192.png' });
}

const goalReached = async (userId: string, date: string) => {
  const { data } = await supabase.from('hydration_logs').select('water_ml, target_ml').eq('user_id', userId).eq('date', date).maybeSingle();
  return !!data && data.water_ml >= data.target_ml;
};
const checkedIn = async (userId: string, date: string) => {
  const { data } = await supabase.from('mood_logs').select('id').eq('user_id', userId).eq('date', date).limit(1);
  return !!data?.length;
};

/** Runs every half minute. Nobody is reminded of something they already did. */
export async function remindIfDue() {
  if (!('Notification' in window) || Notification.permission !== 'granted') return;
  const now = new Date();
  const today = formatDate(now);
  const water = isReminderDue(loadReminders(), Number(localStorage.getItem(WATER_LAST) ?? 0), now);
  const checkIn = isCheckInDue(loadCheckInReminder(), localStorage.getItem(CHECK_IN_LAST), today, now);
  if (!water && !checkIn) return;
  // Written down first, so a second open tab does not remind you again
  if (water) localStorage.setItem(WATER_LAST, String(now.getTime()));
  if (checkIn) localStorage.setItem(CHECK_IN_LAST, today);

  try {
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) return;
    if (water && !(await goalReached(session.user.id, today))) await notify('Time for some water', 'Log it when you have had a glass.', 'water', '/dashboard/hydration');
    if (checkIn && !(await checkedIn(session.user.id, today))) await notify('How was your day?', 'Four quick taps and you are done.', 'check-in', '/dashboard');
  } catch {
    // No connection. The next reminder comes at its usual time.
  }
}
