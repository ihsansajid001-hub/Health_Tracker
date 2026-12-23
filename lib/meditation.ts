// The written guidance for every meditation. A session is an opening, one or more techniques and a closing.

const TECHNIQUES = {
  counting: {
    name: 'Count your breaths',
    summary: 'Give your mind one simple job: counting to ten.',
    steps: [
      'Count each breath out. One, two, three, up to ten.',
      'When you reach ten, start again at one.',
      'If you lose count, that is fine. Go back to one.',
      'Let the breath move by itself. You are only counting.',
    ],
  },
  longExhale: {
    name: 'Longer breaths out',
    summary: 'Slow your breathing by making each breath out longer.',
    steps: [
      'Breathe in for a slow count of four.',
      'Breathe out for a slow count of six.',
      'If that feels like too much, use shorter counts.',
      'Drop your shoulders a little with each breath out.',
    ],
  },
  bodyScan: {
    name: 'Body scan',
    summary: 'Move your attention slowly from your feet to your head.',
    steps: [
      'Notice your feet. Feel where they touch the floor or bed.',
      'Move up to your legs and hips. Let them feel heavy.',
      'Notice your stomach and chest as you breathe.',
      'Relax your hands, arms and shoulders.',
      'Soften your jaw, your eyes and your forehead.',
    ],
  },
  release: {
    name: 'Tense and release',
    summary: 'Tighten each muscle gently, then let it go.',
    steps: [
      'Gently tighten your feet for five seconds, then let go.',
      'Do the same with your legs. Skip any part that hurts.',
      'Make loose fists for five seconds, then open your hands.',
      'Lift your shoulders towards your ears, then let them drop.',
      'Notice how different relaxed feels from tight.',
    ],
  },
  noting: {
    name: 'Name your thoughts',
    summary: 'Notice thoughts without following them.',
    steps: [
      'When a thought appears, quietly name it: planning, worry or memory.',
      'You do not have to answer it or push it away.',
      'Come back to your next breath.',
      'Each time you notice you have drifted, you are doing it right.',
    ],
  },
  senses: {
    name: 'Five senses',
    summary: 'Use what is around you to come back to this moment.',
    steps: [
      'Notice five things you can see, or remember about the room.',
      'Notice four things you can feel, like your clothes or the chair.',
      'Listen for three sounds, near or far.',
      'Notice two smells, then one taste.',
    ],
  },
  kindness: {
    name: 'Kind wishes',
    summary: 'Practise speaking to yourself the way you would to a friend.',
    steps: [
      'Say to yourself: may I be safe.',
      'May I be healthy. May I be at peace.',
      'Think of someone you care about, and wish them the same.',
      'Think of something hard today. Say what you would tell a friend.',
    ],
  },
  calmPlace: {
    name: 'A calm place',
    summary: 'Picture somewhere you feel safe and relaxed.',
    steps: [
      'Picture a place where you feel calm. It can be real or made up.',
      'What do you see there? Look around slowly.',
      'What do you hear? Is the air warm or cool?',
      'Stay there for a while. There is nothing you need to do.',
    ],
  },
  onePoint: {
    name: 'One point of focus',
    summary: 'Train your attention by resting it on one small spot.',
    steps: [
      'Choose one spot where you feel your breath, like the tip of your nose.',
      'Rest all your attention on that one spot.',
      'When your mind moves, bring it back without judging yourself.',
      'See if you can stay for three full breaths. Then three more.',
    ],
  },
} satisfies Record<string, { name: string; summary: string; steps: string[] }>;

export type Technique = keyof typeof TECHNIQUES;

const OPENING = ['Sit or lie down somewhere comfortable. Close your eyes if you like.', 'Take three slow breaths. There is no rush.'];
const CLOSING = ['Let go of the exercise and just rest for a moment.', 'Slowly notice the room around you. Move your fingers and toes.'];
const SLEEP_CLOSING = ['Let go of the exercise. There is nothing left to do.', 'If you feel sleepy, let yourself drift off.'];

export interface Prompt {
  at: number; // seconds from the start
  text: string;
}

/** Spreads the prompts evenly over the session. The quiet time between them is part of it. */
export function buildGuide(techniques: Technique[], minutes: number, sleep = false): Prompt[] {
  const texts = [...OPENING, ...techniques.flatMap(t => TECHNIQUES[t].steps), ...(sleep ? SLEEP_CLOSING : CLOSING)];
  return texts.map((text, i) => ({ at: Math.round((i * minutes * 60) / texts.length), text }));
}

export function promptAt(guide: Prompt[], seconds: number): number {
  let current = 0;
  guide.forEach((p, i) => { if (p.at <= seconds) current = i; });
  return current;
}

/** Which techniques each session in data/meditations.json uses. */
export const SESSION_TECHNIQUES: Record<string, Technique[]> = {
  quick_calm: ['longExhale'],
  deep_relaxation: ['release', 'bodyScan'],
  stress_management: ['longExhale', 'noting', 'release'],
  bedtime_relaxation: ['release'],
  deep_sleep: ['bodyScan', 'calmPlace'],
  insomnia_relief: ['longExhale', 'release', 'counting', 'calmPlace'],
  calm_anxiety: ['senses'],
  anxiety_management: ['longExhale', 'noting'],
  mental_clarity: ['counting'],
  deep_focus: ['counting', 'onePoint'],
  self_compassion: ['kindness'],
  confidence_boost: ['kindness', 'calmPlace'],
  present_moment: ['senses'],
  body_scan: ['bodyScan', 'counting'],
};

export interface Lesson {
  title: string;
  description: string;
  minutes: number;
  techniques: Technique[];
}

export interface Course {
  id: string;
  title: string;
  description: string;
  difficulty: 'beginner' | 'intermediate';
  category: 'stress' | 'sleep' | 'focus' | 'anxiety';
  lessons: Lesson[];
}

// Each day is one technique, or two combined. Sessions get longer from the first minute count to the last.
function lessons(days: Technique[][], firstMinutes: number, lastMinutes: number): Lesson[] {
  return days.map((techniques, i) => ({
    title: techniques.map((t, n) => (n ? TECHNIQUES[t].name.toLowerCase() : TECHNIQUES[t].name)).join(' and '),
    description: techniques.map(t => TECHNIQUES[t].summary).join(' '),
    minutes: Math.round(firstMinutes + ((lastMinutes - firstMinutes) * i) / (days.length - 1)),
    techniques,
  }));
}

export const COURSES: Course[] = [
  {
    id: 'stress-relief-7',
    title: '7 Days of Stress Relief',
    description: 'A different way to slow down each day, starting with five minutes.',
    difficulty: 'beginner',
    category: 'stress',
    lessons: lessons([['longExhale'], ['bodyScan'], ['noting'], ['release'], ['kindness'], ['longExhale', 'bodyScan'], ['noting', 'kindness']], 5, 12),
  },
  {
    id: 'better-sleep-14',
    title: '14 Days of Winding Down',
    description: 'Calm exercises to do in bed. It is fine to fall asleep before the end.',
    difficulty: 'beginner',
    category: 'sleep',
    lessons: lessons([
      ['longExhale'], ['bodyScan'], ['release'], ['calmPlace'], ['counting'], ['longExhale', 'bodyScan'], ['release', 'calmPlace'],
      ['kindness'], ['counting', 'bodyScan'], ['noting'], ['release', 'bodyScan'], ['longExhale', 'calmPlace'], ['kindness', 'calmPlace'], ['longExhale', 'release'],
    ], 8, 18),
  },
  {
    id: 'focus-mastery-21',
    title: '21 Days of Focus',
    description: 'Short daily practice at bringing your attention back.',
    difficulty: 'intermediate',
    category: 'focus',
    lessons: lessons([
      ['counting'], ['onePoint'], ['noting'], ['counting', 'onePoint'], ['senses'], ['noting', 'onePoint'], ['bodyScan'],
      ['counting', 'noting'], ['onePoint', 'senses'], ['longExhale', 'counting'], ['noting', 'senses'], ['bodyScan', 'onePoint'], ['longExhale', 'onePoint'], ['kindness'],
      ['senses', 'counting'], ['onePoint', 'noting'], ['bodyScan', 'counting'], ['longExhale', 'noting'], ['senses', 'onePoint'], ['counting', 'kindness'], ['onePoint', 'kindness'],
    ], 5, 20),
  },
  {
    id: 'anxiety-freedom-10',
    title: '10 Days of Easing Anxiety',
    description: 'Gentle ways to steady yourself when worries get loud. This does not replace treatment.',
    difficulty: 'beginner',
    category: 'anxiety',
    lessons: lessons([
      ['senses'], ['longExhale'], ['release'], ['noting'], ['calmPlace'], ['longExhale', 'senses'], ['kindness'], ['noting', 'release'], ['bodyScan', 'calmPlace'], ['longExhale', 'kindness'],
    ], 5, 15),
  },
];
