export interface Technique {
  id: string;
  name: string;
  minutes: string;
  description: string;
  goodFor: string;
  /** What is rated from 1 to 10 before and after, if anything. */
  rate?: string;
  steps: { title: string; help: string }[];
}

export const TECHNIQUES: Technique[] = [
  {
    id: 'thought-record', name: 'Thought record', minutes: '10 to 15', goodFor: 'A thought that keeps hurting',
    description: 'Look at a painful thought like a fair judge: what speaks for it, and what against it?',
    rate: 'How strong is the feeling?',
    steps: [
      { title: 'What happened?', help: 'Only the facts, like a camera would see them. Example: I failed a test.' },
      { title: 'What went through your mind?', help: 'Write the thought as it came. Example: I am stupid.' },
      { title: 'What makes it seem true?', help: 'Facts only, not feelings. Example: my grade was low.' },
      { title: 'What does not fit with it?', help: 'What would a good friend point out? Example: I passed the last three tests.' },
      { title: 'What is a fairer way to see it?', help: 'It doesn’t have to be positive, only fair. Example: I did not prepare enough this time, and I can change that.' },
    ],
  },
  {
    id: 'behavioral-activation', name: 'Plan something good', minutes: '10', goodFor: 'Low energy and no motivation',
    description: 'When you feel low you do less, and doing less makes you feel lower. One small plan breaks the circle.',
    rate: 'How low do you feel?',
    steps: [
      { title: 'What did you use to enjoy?', help: 'Write down anything, big or small.' },
      { title: 'Pick one small thing', help: 'So small that you could do it on a bad day. Example: ten minutes outside.' },
      { title: 'When and where?', help: 'Example: tomorrow after lunch, in the park.' },
      { title: 'What could get in the way?', help: 'And what will you do then? Example: if it rains, I call Sam instead.' },
    ],
  },
  {
    id: 'grounding-5-4-3-2-1', name: '5-4-3-2-1', minutes: '3', goodFor: 'Panic or racing thoughts',
    description: 'Use your senses to come back to this moment. You don’t have to write anything.',
    rate: 'How tense are you?',
    steps: [
      { title: '5 things you can see', help: 'Look around slowly. Notice a colour or a shape.' },
      { title: '4 things you can feel', help: 'Your feet on the floor, your clothes, the air.' },
      { title: '3 things you can hear', help: 'Near and far away.' },
      { title: '2 things you can smell', help: 'Nothing there? Think of two smells you like.' },
      { title: '1 thing you can taste', help: 'Or take a sip of water.' },
    ],
  },
  {
    id: 'problem-solving', name: 'Solve a problem', minutes: '15', goodFor: 'Feeling stuck',
    description: 'Turn something overwhelming into one next step.',
    steps: [
      { title: 'What exactly is the problem?', help: 'One sentence. If there are more, start with one.' },
      { title: 'What could you do?', help: 'Write every idea, also the silly ones. Don’t judge yet.' },
      { title: 'Which one will you try?', help: 'What is good about it, and what is hard?' },
      { title: 'What is the first step?', help: 'Something you can do today or tomorrow.' },
    ],
  },
  {
    id: 'cognitive-defusion', name: 'Step back from a thought', minutes: '5', goodFor: 'A thought that goes round and round',
    description: 'You don’t have to fight a thought or believe it. You can also just notice it.',
    rate: 'How much does it hold you?',
    steps: [
      { title: 'What is the thought?', help: 'Example: nobody likes me.' },
      { title: 'Put words in front of it', help: 'Write: “I am having the thought that…” and then the thought. Read it slowly.' },
      { title: 'Say it in a silly voice', help: 'In your head or out loud. Skip this if the thought is about something painful that really happened.' },
      { title: 'What do you want to do now?', help: 'Let the thought be there, and choose something that matters to you.' },
    ],
  },
  {
    id: 'values-clarification', name: 'What matters to you', minutes: '15', goodFor: 'Big decisions',
    description: 'Know what is important to you, and do one small thing for it this week.',
    steps: [
      { title: 'Which things matter most to you?', help: 'Examples: family, honesty, learning, health, freedom, helping others.' },
      { title: 'Choose your top three', help: 'And write a few words on why.' },
      { title: 'Which one gets too little time?', help: 'This is not a test. Just notice it.' },
      { title: 'What will you do for it this week?', help: 'One small thing, and the day you will do it.' },
    ],
  },
];

export interface CbtEntry { id: string; date: string; technique: string; answers: string[]; before_score: number | null; after_score: number | null }

/** A kind sentence about the two ratings. A lower number is calmer, but staying the same is fine too. */
export function ratingChange(before: number | null, after: number | null): string {
  if (before === null || after === null) return '';
  if (after < before) return `From ${before} to ${after}. That is a real change.`;
  if (after === before) return `Still ${after}. That is fine. It often takes a few tries.`;
  return `From ${before} to ${after}. Looking closely can hurt at first. Be kind to yourself, and talk to someone if it stays.`;
}
