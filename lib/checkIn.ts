// The choices in the daily check-in, and the small sums behind it.

export const MOODS = [
  { value: 1, emoji: '😢', label: 'Awful' },
  { value: 2, emoji: '😔', label: 'Low' },
  { value: 3, emoji: '😐', label: 'Okay' },
  { value: 4, emoji: '🙂', label: 'Good' },
  { value: 5, emoji: '😊', label: 'Great' },
  { value: 6, emoji: '😄', label: 'Amazing' },
];

/** Five taps stand for the 1 to 10 sleep quality. */
export const SLEEP_FEELINGS = [
  { quality: 2, emoji: '😫', label: 'Awful' },
  { quality: 4, emoji: '😪', label: 'Poor' },
  { quality: 6, emoji: '😐', label: 'Okay' },
  { quality: 8, emoji: '🙂', label: 'Good' },
  { quality: 10, emoji: '🤩', label: 'Great' },
];

export const ACTIVITY_GROUPS = [
  { name: 'People', items: [
    { id: 'friends', label: 'Friends' }, { id: 'family', label: 'Family' }, { id: 'alone_time', label: 'Time alone' },
  ] },
  { name: 'Your day', items: [
    { id: 'work', label: 'Work' }, { id: 'study', label: 'Study' }, { id: 'chores', label: 'Chores' }, { id: 'travel', label: 'Travel' }, { id: 'busy', label: 'Very busy' }, { id: 'unwell', label: 'Felt unwell' },
  ] },
  { name: 'Rest and fun', items: [
    { id: 'outside', label: 'Time outside' }, { id: 'reading', label: 'Reading' }, { id: 'music', label: 'Music' }, { id: 'gaming', label: 'Gaming' }, { id: 'nap', label: 'Nap' }, { id: 'relaxed', label: 'Relaxed' },
  ] },
  { name: 'Evening', items: [
    { id: 'late_coffee', label: 'Late coffee' }, { id: 'late_meal', label: 'Late meal' }, { id: 'alcohol', label: 'Alcohol' }, { id: 'phone_in_bed', label: 'Phone in bed' },
  ] },
] as const;

export type Activity = (typeof ACTIVITY_GROUPS)[number]['items'][number]['id'];
export const ACTIVITY_LABELS = Object.fromEntries(
  ACTIVITY_GROUPS.flatMap(g => g.items.map(a => [a.id, a.label])),
) as Record<Activity, string>;

export const MAX_HOURS = 16;

/** The face that fits a saved quality, also for odd numbers from the sleep page. */
export const feelingFor = (quality: number) => SLEEP_FEELINGS[Math.ceil(quality / 2) - 1];

export const stepHours = (hours: number, step: number) => Math.min(Math.max(Math.round((hours + step) * 2) / 2, 0), MAX_HOURS);

/** The middle night, so one very short or long one doesn't change it. Null without any nights. */
export function usualHours(nights: number[]): number | null {
  if (!nights.length) return null;
  const sorted = [...nights].sort((a, b) => a - b);
  return stepHours(sorted[Math.floor((sorted.length - 1) / 2)], 0);
}

export type Step = 'sleep' | 'mood' | 'activities' | 'water';
export const STEPS: Step[] = ['sleep', 'mood', 'activities', 'water'];

export interface DayCheckIn {
  sleep: { hours: number; quality: number } | null;
  mood: number | null;
  activities: Activity[];
}

export function stepsDone(day: DayCheckIn, waterMl: number): Set<Step> {
  const done: Record<Step, boolean> = {
    sleep: day.sleep !== null, mood: day.mood !== null, activities: day.activities.length > 0, water: waterMl > 0,
  };
  return new Set(STEPS.filter(s => done[s]));
}
