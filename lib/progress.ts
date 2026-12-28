// Progress that follows you to every device. It used to live in one browser, so old browser progress is joined with it once.

export type ProgressKind = 'program' | 'courses' | 'fasting';

export interface ProgramProgress { program_id: string; completed_workouts: number; start_date: string; last_workout_date?: string }
export type CourseProgress = Record<string, number>; // course id -> finished days
export interface Fast { planId: string; startedAt: number }

/** Where each kind was kept in the browser before. */
export const oldKey = (kind: ProgressKind, userId: string) => `${{ program: 'wp', courses: 'meditation_courses', fasting: 'fasting' }[kind]}_${userId}`;

/** The furthest day of each course counts. */
export function joinCourses(saved: CourseProgress | null, old: CourseProgress): CourseProgress {
  const joined = { ...saved };
  for (const [id, days] of Object.entries(old)) joined[id] = Math.max(joined[id] ?? 0, days);
  return joined;
}

/** The saved program wins, unless this browser was further along in the same one. */
export const joinProgram = (saved: ProgramProgress | null, old: ProgramProgress): ProgramProgress =>
  (saved && (saved.program_id !== old.program_id || saved.completed_workouts >= old.completed_workouts) ? saved : old);

/** A fast that was ended on another device must not start again. */
export const joinFast = (saved: Fast | null): Fast | null => saved;

/** Counts a workout once, even when it is saved twice, and never touches a program chosen on another device. */
export function finishedWorkout(current: ProgramProgress | null, programId: string, done: number, today: string): ProgramProgress | null {
  if (current?.program_id !== programId) return current;
  return { ...current, completed_workouts: Math.max(current.completed_workouts, done), last_workout_date: today };
}
