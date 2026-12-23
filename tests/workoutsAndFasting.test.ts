import test from 'node:test';
import assert from 'node:assert/strict';
import { PROGRAMS, isProgramUnsuitable, nextWorkout, totalWorkouts } from '../services/workoutPrograms.ts';
import { FASTING_PLANS, fastingSafety, fastingStatus } from '../lib/fasting.ts';

const program = (id: string) => PROGRAMS.find(p => p.id === id)!;
const HOUR = 3_600_000;

test('every day of every program has a workout, until the program ends', () => {
  for (const p of PROGRAMS) {
    for (let done = 0; done < totalWorkouts(p); done++) {
      const w = nextWorkout(p, done)!;
      assert.equal(w.number, done + 1);
      assert.ok(w.exercises.length >= 4, `${p.id} workout ${done + 1}`);
      assert.ok(w.minutes >= 5 && w.minutes <= 45, `${p.id} workout ${done + 1} takes ${w.minutes} minutes`);
    }
    assert.equal(nextWorkout(p, totalWorkouts(p)), null);
  }
});

test('programs get harder each week, but recovery days do not', () => {
  const beginner = program('beginner-30-day');
  assert.deepEqual([nextWorkout(beginner, 0)!.exercises[0].reps, nextWorkout(beginner, 0)!.exercises[0].sets], ['8–12', 2]);
  assert.deepEqual([nextWorkout(beginner, 12)!.exercises[0].reps, nextWorkout(beginner, 12)!.exercises[0].sets], ['12–17', 3]);
  const abs = program('abs-blast-21');
  assert.deepEqual(nextWorkout(abs, 3)!.exercises, nextWorkout(abs, 13)!.exercises);
});

test('programs leave out moves that do not suit a health condition', () => {
  const w = nextWorkout(program('beginner-30-day'), 0, ['knee_injury'])!;
  assert.deepEqual(w.skipped, ['Bodyweight Squats', 'Wall Sit']);
  assert.ok(!w.exercises.some(e => w.skipped.includes(e.name)));
  assert.equal(isProgramUnsuitable(program('hiit-cardio-28'), ['heart_disease']), true);
  assert.equal(isProgramUnsuitable(program('beginner-30-day'), []), false);
});

test('any program that is offered has something to do on every day', () => {
  for (const condition of ['hypertension', 'heart_disease', 'diabetes', 'asthma', 'pregnancy', 'herniated_disc', 'neck_injury', 'shoulder_injury', 'knee_injury', 'osteoporosis']) {
    for (const p of PROGRAMS.filter(x => !isProgramUnsuitable(x, [condition]))) {
      for (let done = 0; done < totalWorkouts(p); done++) assert.ok(nextWorkout(p, done, [condition])!.exercises.length > 0, `${p.id} ${condition}`);
    }
  }
});

test('the fasting timer moves from fasting to eating to complete', () => {
  const plan = FASTING_PLANS.find(p => p.id === '16-8')!;
  assert.deepEqual(fastingStatus(plan, 0, 4 * HOUR), { phase: 'fasting', elapsed: 14400, remaining: 43200, progress: 25 });
  assert.equal(fastingStatus(plan, 0, 16 * HOUR).phase, 'eating');
  assert.equal(fastingStatus(plan, 0, 20 * HOUR).progress, 50);
  assert.deepEqual(fastingStatus(plan, 0, 90 * HOUR), { phase: 'complete', elapsed: 86400, remaining: 0, progress: 100 });
});

test('fasting is blocked when it is not safe', () => {
  for (const c of ['pregnancy', 'breastfeeding', 'eating_disorder_history']) assert.ok(fastingSafety([c], 30).blocked, c);
  assert.ok(fastingSafety([], 17).blocked);
  assert.deepEqual(fastingSafety([], 18), { blocked: null, caution: null });
  assert.ok(fastingSafety(['diabetes'], null).caution);
});
