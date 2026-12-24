export interface ReminderSettings {
  enabled: boolean;
  everyMinutes: number;
  from: string;  // "HH:MM"
  until: string; // "HH:MM"
}
export interface CheckInReminder { enabled: boolean; time: string }

const clock = (now: Date) => `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;

export function isReminderDue(settings: ReminderSettings, lastAt: number, now: Date): boolean {
  if (!settings.enabled) return false;
  const time = clock(now);
  const awake = settings.from <= settings.until
    ? time >= settings.from && time <= settings.until
    : time >= settings.from || time <= settings.until; // for people who are up past midnight
  return awake && now.getTime() - lastAt >= settings.everyMinutes * 60_000;
}

/** Once a day, at the chosen time or as soon as the app is opened after it. */
export const isCheckInDue = (settings: CheckInReminder, lastDate: string | null, today: string, now: Date) =>
  settings.enabled && lastDate !== today && clock(now) >= settings.time;
