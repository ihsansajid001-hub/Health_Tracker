import { checkExerciseSafety, type MedicalCondition } from '../lib/safety/medicalConditions.ts';

// Each program has one set of sessions that repeats every week and slowly gets harder.

interface Move {
  name: string;
  sets: number;
  amount: [number, number];
  unit: 'reps' | 'sec' | 'each side' | 'sec each side';
  rest: number; // seconds
  notes?: string;
}

interface Session {
  name: string;
  easy?: boolean; // recovery days do not get harder
  moves: Move[];
}

export interface WorkoutProgram {
  id: string;
  name: string;
  description: string;
  weeks: number;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
  targets: string[];
  benefits: string[];
  notFor: string[]; // conditions that rule out the whole program
  sessions: Session[];
}

export interface PlannedExercise {
  name: string;
  sets: number;
  reps: string;
  rest: number;
  notes?: string;
}

export interface PlannedWorkout {
  number: number; // 1 is the first workout of the program
  week: number;
  day: number;
  name: string;
  minutes: number;
  exercises: PlannedExercise[];
  skipped: string[]; // left out because of the user's health conditions
}

const WARM_UP_MINUTES = 3;

export const PROGRAMS: WorkoutProgram[] = [
  {
    id: 'beginner-30-day',
    name: '30-Day Beginner Challenge',
    description: 'Build strength from scratch with bodyweight exercises that slowly get harder.',
    weeks: 4,
    difficulty: 'beginner',
    targets: ['Full Body', 'Core', 'Legs', 'Arms'],
    benefits: ['Build basic strength', 'Start a regular habit', 'Learn the main movements'],
    notFor: [],
    sessions: [
      {
        name: 'Full Body Foundation',
        moves: [
          { name: 'Bodyweight Squats', sets: 2, amount: [8, 12], unit: 'reps', rest: 60 },
          { name: 'Push-ups', sets: 2, amount: [5, 10], unit: 'reps', rest: 60, notes: 'Do them on your knees if you need to.' },
          { name: 'Plank Hold', sets: 2, amount: [15, 30], unit: 'sec', rest: 60 },
          { name: 'Glute Bridges', sets: 2, amount: [8, 12], unit: 'reps', rest: 60 },
          { name: 'Wall Sit', sets: 2, amount: [15, 30], unit: 'sec', rest: 60 },
        ],
      },
      {
        name: 'Core and Balance',
        moves: [
          { name: 'Dead Bug', sets: 2, amount: [6, 8], unit: 'each side', rest: 45, notes: 'Keep your lower back on the floor.' },
          { name: 'Bird Dog', sets: 2, amount: [6, 8], unit: 'each side', rest: 45 },
          { name: 'Side Plank', sets: 2, amount: [10, 15], unit: 'sec each side', rest: 45, notes: 'Rest your lower knee on the floor to make it easier.' },
          { name: 'Superman Hold', sets: 2, amount: [10, 20], unit: 'sec', rest: 45 },
          { name: 'Single-Leg Stand', sets: 2, amount: [20, 30], unit: 'sec each side', rest: 30, notes: 'Stand near a wall.' },
        ],
      },
      {
        name: 'Legs and Arms',
        moves: [
          { name: 'Reverse Lunges', sets: 2, amount: [6, 8], unit: 'each side', rest: 60 },
          { name: 'Incline Push-ups', sets: 2, amount: [8, 12], unit: 'reps', rest: 60, notes: 'Put your hands on a sturdy table or wall.' },
          { name: 'Calf Raises', sets: 2, amount: [12, 15], unit: 'reps', rest: 45 },
          { name: 'Tricep Dips', sets: 2, amount: [6, 10], unit: 'reps', rest: 60, notes: 'Use a chair that cannot slide.' },
          { name: 'Glute Bridges', sets: 2, amount: [8, 12], unit: 'reps', rest: 60 },
        ],
      },
      {
        name: 'Easy Cardio',
        moves: [
          { name: 'March in Place', sets: 2, amount: [45, 60], unit: 'sec', rest: 30 },
          { name: 'Step Touches', sets: 2, amount: [30, 45], unit: 'sec', rest: 30 },
          { name: 'Standing Knee Raises', sets: 2, amount: [10, 12], unit: 'each side', rest: 30 },
          { name: 'Shadow Punches', sets: 2, amount: [30, 45], unit: 'sec', rest: 30 },
          { name: 'Arm Circles', sets: 2, amount: [20, 30], unit: 'sec', rest: 30 },
        ],
      },
    ],
  },
  {
    id: 'abs-blast-21',
    name: '21-Day Abs Blast',
    description: 'Short core sessions five days a week, with one easy day to recover.',
    weeks: 3,
    difficulty: 'intermediate',
    targets: ['Abs', 'Core', 'Obliques'],
    benefits: ['Stronger core', 'Better posture', 'More stability'],
    notFor: ['pregnancy'],
    sessions: [
      {
        name: 'Core Activation',
        moves: [
          { name: 'Crunches', sets: 3, amount: [12, 15], unit: 'reps', rest: 30 },
          { name: 'Bicycle Crunches', sets: 3, amount: [8, 10], unit: 'each side', rest: 30 },
          { name: 'Plank Hold', sets: 3, amount: [20, 30], unit: 'sec', rest: 30 },
          { name: 'Russian Twists', sets: 3, amount: [8, 10], unit: 'each side', rest: 30 },
          { name: 'Dead Bug', sets: 3, amount: [6, 8], unit: 'each side', rest: 30 },
        ],
      },
      {
        name: 'Sides and Balance',
        moves: [
          { name: 'Side Plank', sets: 3, amount: [15, 20], unit: 'sec each side', rest: 30 },
          { name: 'Heel Taps', sets: 3, amount: [10, 12], unit: 'each side', rest: 30 },
          { name: 'Bird Dog', sets: 3, amount: [8, 10], unit: 'each side', rest: 30 },
          { name: 'Glute Bridges', sets: 3, amount: [12, 15], unit: 'reps', rest: 30 },
        ],
      },
      {
        name: 'Lower Abs',
        moves: [
          { name: 'Leg Raises', sets: 3, amount: [8, 10], unit: 'reps', rest: 40, notes: 'Bend your knees if your back lifts off the floor.' },
          { name: 'Reverse Crunches', sets: 3, amount: [10, 12], unit: 'reps', rest: 30 },
          { name: 'Mountain Climbers', sets: 3, amount: [20, 30], unit: 'sec', rest: 40 },
          { name: 'Dead Bug', sets: 3, amount: [6, 8], unit: 'each side', rest: 30 },
        ],
      },
      {
        name: 'Stretch and Recover',
        easy: true,
        moves: [
          { name: 'Cat-Cow', sets: 2, amount: [8, 10], unit: 'reps', rest: 15 },
          { name: "Child's Pose", sets: 2, amount: [30, 40], unit: 'sec', rest: 15 },
          { name: 'Cobra Stretch', sets: 2, amount: [15, 20], unit: 'sec', rest: 15 },
          { name: 'Hip Flexor Stretch', sets: 2, amount: [20, 30], unit: 'sec each side', rest: 15 },
        ],
      },
      {
        name: 'Hold Steady',
        moves: [
          { name: 'Plank Hold', sets: 3, amount: [25, 35], unit: 'sec', rest: 40 },
          { name: 'Side Plank', sets: 3, amount: [15, 20], unit: 'sec each side', rest: 30 },
          { name: 'Hollow Hold', sets: 3, amount: [10, 20], unit: 'sec', rest: 40, notes: 'Bend your knees to make it easier.' },
          { name: 'Superman Hold', sets: 3, amount: [15, 20], unit: 'sec', rest: 30 },
        ],
      },
    ],
  },
  {
    id: 'hiit-cardio-28',
    name: '28-Day HIIT Cardio',
    description: 'Three hard interval days and two easy days a week, so you have time to recover.',
    weeks: 4,
    difficulty: 'advanced',
    targets: ['Full Body', 'Cardio'],
    benefits: ['Better cardio fitness', 'Short sessions', 'No equipment'],
    notFor: ['hypertension', 'heart_disease', 'pregnancy'],
    sessions: [
      {
        name: 'HIIT Basics',
        moves: [
          { name: 'Jumping Jacks', sets: 4, amount: [25, 30], unit: 'sec', rest: 30 },
          { name: 'Burpees', sets: 4, amount: [15, 20], unit: 'sec', rest: 40 },
          { name: 'High Knees', sets: 4, amount: [25, 30], unit: 'sec', rest: 30 },
          { name: 'Mountain Climbers', sets: 4, amount: [25, 30], unit: 'sec', rest: 30 },
          { name: 'Jump Squats', sets: 4, amount: [15, 20], unit: 'sec', rest: 40 },
        ],
      },
      {
        name: 'Easy Movement',
        easy: true,
        moves: [
          { name: 'March in Place', sets: 3, amount: [60, 90], unit: 'sec', rest: 20 },
          { name: 'Step Touches', sets: 3, amount: [45, 60], unit: 'sec', rest: 20 },
          { name: 'Standing Knee Raises', sets: 3, amount: [10, 12], unit: 'each side', rest: 20 },
          { name: 'Arm Circles', sets: 2, amount: [20, 30], unit: 'sec', rest: 20 },
        ],
      },
      {
        name: 'Leg Intervals',
        moves: [
          { name: 'Bodyweight Squats', sets: 4, amount: [30, 40], unit: 'sec', rest: 30 },
          { name: 'Jumping Lunges', sets: 4, amount: [15, 20], unit: 'sec', rest: 40, notes: 'Step instead of jumping to make it easier.' },
          { name: 'High Knees', sets: 4, amount: [25, 30], unit: 'sec', rest: 30 },
          { name: 'Glute Bridges', sets: 4, amount: [30, 40], unit: 'sec', rest: 30 },
        ],
      },
      {
        name: 'Stretch and Recover',
        easy: true,
        moves: [
          { name: 'Cat-Cow', sets: 2, amount: [8, 10], unit: 'reps', rest: 15 },
          { name: 'Hamstring Stretch', sets: 2, amount: [20, 30], unit: 'sec each side', rest: 15 },
          { name: 'Hip Flexor Stretch', sets: 2, amount: [20, 30], unit: 'sec each side', rest: 15 },
          { name: "Child's Pose", sets: 2, amount: [30, 40], unit: 'sec', rest: 15 },
        ],
      },
      {
        name: 'Full Body Finisher',
        moves: [
          { name: 'Burpees', sets: 4, amount: [15, 20], unit: 'sec', rest: 40 },
          { name: 'Push-ups', sets: 4, amount: [20, 30], unit: 'sec', rest: 30 },
          { name: 'Mountain Climbers', sets: 4, amount: [25, 30], unit: 'sec', rest: 30 },
          { name: 'Shadow Punches', sets: 4, amount: [30, 40], unit: 'sec', rest: 20 },
          { name: 'Plank Hold', sets: 4, amount: [25, 35], unit: 'sec', rest: 30 },
        ],
      },
    ],
  },
];

// Extra cautions that the name check in medicalConditions.ts does not know about.
const AVOID: Record<string, string[]> = {
  'Push-ups': ['shoulder_injury'],
  'Incline Push-ups': ['shoulder_injury'],
  'Plank Hold': ['shoulder_injury'],
  'Side Plank': ['shoulder_injury'],
  'Mountain Climbers': ['shoulder_injury', 'knee_injury'],
  'Arm Circles': ['shoulder_injury'],
  'Burpees': ['shoulder_injury', 'heart_disease'],
  'Wall Sit': ['knee_injury', 'hypertension'],
  'Dead Bug': ['pregnancy'],
  'Glute Bridges': ['pregnancy'],
  'Superman Hold': ['pregnancy', 'neck_injury'],
  'Cobra Stretch': ['pregnancy'],
  'Hollow Hold': ['herniated_disc', 'neck_injury', 'osteoporosis'],
  'Heel Taps': ['herniated_disc', 'neck_injury', 'osteoporosis'],
  "Child's Pose": ['knee_injury', 'osteoporosis'],
  'Cat-Cow': ['osteoporosis'],
  'Hamstring Stretch': ['herniated_disc', 'osteoporosis'],
};

export function isMoveUnsuitable(name: string, conditions: string[]): boolean {
  if (AVOID[name]?.some(c => conditions.includes(c))) return true;
  return !checkExerciseSafety(name, '', {
    conditions: conditions as MedicalCondition[], allergies: [], medications: [], age: 30, weight: 70, height: 170, gender: 'other',
  }).isSafe;
}

export const isProgramUnsuitable = (program: WorkoutProgram, conditions: string[]) =>
  program.notFor.some(c => conditions.includes(c)) || program.sessions.some(s => s.moves.every(m => isMoveUnsuitable(m.name, conditions)));

export const totalWorkouts = (program: WorkoutProgram) => program.weeks * program.sessions.length;

/** The workout that comes after `completed` finished ones, or null when the program is done. */
export function nextWorkout(program: WorkoutProgram, completed: number, conditions: string[] = []): PlannedWorkout | null {
  if (completed >= totalWorkouts(program)) return null;
  const week = Math.floor(completed / program.sessions.length) + 1;
  const day = (completed % program.sessions.length) + 1;
  const session = program.sessions[day - 1];

  // About 15% more each week, and an extra set from week 3.
  const harder = session.easy ? 1 : 1 + 0.15 * (week - 1);
  const extraSet = !session.easy && week >= 3 ? 1 : 0;
  let seconds = 0;
  const exercises: PlannedExercise[] = [];
  const skipped: string[] = [];

  for (const move of session.moves) {
    if (isMoveUnsuitable(move.name, conditions)) {
      skipped.push(move.name);
      continue;
    }
    const timed = move.unit.startsWith('sec');
    const [low, high] = move.amount.map(n => (timed ? Math.round((n * harder) / 5) * 5 : Math.round(n * harder)));
    const sets = move.sets + extraSet;
    const work = ((low + high) / 2) * (timed ? 1 : 3) * (move.unit.endsWith('each side') ? 2 : 1); // about 3 seconds a rep
    seconds += sets * (work + move.rest);
    exercises.push({ name: move.name, sets, reps: `${low}–${high}${move.unit === 'reps' ? '' : ` ${move.unit}`}`, rest: move.rest, notes: move.notes });
  }

  return { number: completed + 1, week, day, name: session.name, minutes: WARM_UP_MINUTES + Math.round(seconds / 60), exercises, skipped };
}
