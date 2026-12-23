export interface FastingPlan {
  id: string;
  name: string;
  fastingHours: number;
  eatingHours: number;
  description: string;
  difficulty: 'beginner' | 'intermediate' | 'advanced';
}

export const FASTING_PLANS: FastingPlan[] = [
  { id: '14-10', name: '14:10', fastingHours: 14, eatingHours: 10, description: 'The gentlest start. Mostly an early dinner.', difficulty: 'beginner' },
  { id: '16-8', name: '16:8', fastingHours: 16, eatingHours: 8, description: 'Fast for 16 hours, then eat within 8.', difficulty: 'beginner' },
  { id: '18-6', name: '18:6', fastingHours: 18, eatingHours: 6, description: 'A longer fast with a 6-hour eating window.', difficulty: 'intermediate' },
  { id: '20-4', name: '20:4', fastingHours: 20, eatingHours: 4, description: 'A long fast with a 4-hour eating window.', difficulty: 'advanced' },
  { id: '23-1', name: 'One meal a day', fastingHours: 23, eatingHours: 1, description: 'It is hard to eat enough in one meal, so take care.', difficulty: 'advanced' },
];

export type FastingPhase = 'fasting' | 'eating' | 'complete';

/** Works from the start time alone, so it stays right after the page is closed. */
export function fastingStatus(plan: FastingPlan, startedAt: number, now: number) {
  const elapsed = Math.max(0, Math.floor((now - startedAt) / 1000));
  const fast = plan.fastingHours * 3600;
  const total = fast + plan.eatingHours * 3600;
  const phase: FastingPhase = elapsed < fast ? 'fasting' : elapsed < total ? 'eating' : 'complete';
  const [from, to] = phase === 'fasting' ? [0, fast] : [fast, total];
  return {
    phase,
    elapsed: Math.min(elapsed, total),
    remaining: Math.max(0, to - elapsed),
    progress: Math.min(100, ((elapsed - from) / (to - from)) * 100),
  };
}

/** `blocked` means the timer should not be offered. `caution` means ask a doctor first. */
export function fastingSafety(conditions: string[], age: number | null): { blocked: string | null; caution: string | null } {
  let blocked: string | null = null;
  if (age !== null && age < 18) blocked = 'Fasting is not suitable under 18, because your body is still growing.';
  else if (conditions.includes('pregnancy')) blocked = 'Fasting is not advised during pregnancy.';
  else if (conditions.includes('breastfeeding')) blocked = 'Fasting is not advised while breastfeeding.';
  else if (conditions.includes('eating_disorder_history')) blocked = 'Fasting is not advised for anyone who has had an eating disorder.';

  const caution = conditions.some(c => c.startsWith('diabetes'))
    ? 'Fasting can make your blood sugar drop too low. Talk to your doctor before you start.'
    : conditions.includes('heart_disease') || conditions.includes('hypertension')
      ? 'Talk to your doctor before fasting, especially if you take medicine.'
      : null;
  return { blocked, caution };
}
