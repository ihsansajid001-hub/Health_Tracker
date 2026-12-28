import test from 'node:test';
import assert from 'node:assert/strict';
import { finishedWorkout, joinCourses, joinFast, joinProgram, oldKey, type ProgramProgress } from '../lib/progress.ts';

const program = (program_id: string, completed_workouts: number): ProgramProgress => ({ program_id, completed_workouts, start_date: '2026-03-01' });

test('old browser progress is found under the names used before', () => {
  assert.deepEqual([oldKey('program', 'u1'), oldKey('courses', 'u1'), oldKey('fasting', 'u1')], ['wp_u1', 'meditation_courses_u1', 'fasting_u1']);
});

test('joining two devices never loses a finished day', () => {
  assert.deepEqual(joinCourses({ calm: 3, sleep: 1 }, { calm: 2, focus: 4 }), { calm: 3, sleep: 1, focus: 4 });
  assert.deepEqual(joinCourses(null, { calm: 2 }), { calm: 2 });
  assert.equal(joinProgram(program('a', 2), program('a', 5)).completed_workouts, 5);
  assert.equal(joinProgram(program('a', 5), program('a', 2)).completed_workouts, 5);
  assert.equal(joinProgram(program('a', 0), program('b', 9)).program_id, 'a'); // the program you chose last stays
});

test('a fast that was ended stays ended', () => {
  assert.equal(joinFast(null), null);
});

test('a workout saved twice counts once, and another program is left alone', () => {
  const once = finishedWorkout(program('a', 2), 'a', 3, '2026-03-10')!;
  assert.equal(once.completed_workouts, 3);
  assert.equal(finishedWorkout(once, 'a', 3, '2026-03-10')!.completed_workouts, 3);
  assert.deepEqual(finishedWorkout(program('b', 1), 'a', 3, '2026-03-10'), program('b', 1));
  assert.equal(finishedWorkout(null, 'a', 1, '2026-03-10'), null);
});
