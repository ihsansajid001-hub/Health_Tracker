import { CATEGORY_LABELS, Category, HealthSummary } from './healthSummary';

export interface WeeklyReport {
  source: 'ai' | 'rules';
  insights: string[];
  recommendations: string[];
}

const TIPS: Record<Category, string> = {
  sleep: 'Pick one bedtime and keep it for the next 5 nights.',
  fitness: 'Plan three 30-minute sessions and put them in your calendar.',
  nutrition: 'Log all three meals tomorrow, starting with breakfast.',
  mind: 'Write three lines in your journal before bed tonight.',
  hydration: 'Drink a glass of water with every meal.',
};

/** Uses Groq when a key is set, and plain rules when there is no key or the call fails. */
export async function createWeeklyReport(summary: HealthSummary): Promise<WeeklyReport> {
  const key = process.env.GROQ_API_KEY;
  if (key) {
    try {
      return await askGroq(key, summary);
    } catch (error) {
      console.error('AI report failed, using rules instead:', error);
    }
  }
  return ruleBasedReport(summary);
}

function rankedScores(summary: HealthSummary) {
  return (Object.keys(CATEGORY_LABELS) as Category[])
    .filter(c => summary.scores[c] !== null)
    .map(c => ({ category: c, score: summary.scores[c]! }))
    .sort((a, b) => a.score - b.score);
}

export function ruleBasedReport(summary: HealthSummary): WeeklyReport {
  const ranked = rankedScores(summary);
  const insights = summary.insights.map(i => i.message);
  if (summary.previousOverall !== null && summary.scores.overall !== null) {
    const change = summary.scores.overall - summary.previousOverall;
    insights.unshift(change === 0
      ? `Your Life Score held steady at ${summary.scores.overall}.`
      : `Your Life Score went ${change > 0 ? 'up' : 'down'} ${Math.abs(change)} points to ${summary.scores.overall}.`);
  }
  const weakest = ranked.filter(r => r.score < 80).slice(0, 3);
  return {
    source: 'rules',
    insights: insights.slice(0, 3),
    recommendations: weakest.length ? weakest.map(r => TIPS[r.category]) : ['Keep doing what you are doing this week.'],
  };
}

async function askGroq(key: string, summary: HealthSummary): Promise<WeeklyReport> {
  // Scores and totals only: no name, email, notes or journal text.
  const facts = {
    overall: summary.scores.overall,
    overallLastWeek: summary.previousOverall,
    scores: Object.fromEntries(rankedScores(summary).map(r => [r.category, r.score])),
    streakDays: summary.streak.current,
    averageSleepHours: summary.sleep.avgHours,
    workoutMinutes: summary.fitness.minutes,
  };
  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(15_000),
    body: JSON.stringify({
      model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
      temperature: 0.4,
      max_tokens: 500,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'You are a wellness coach. Use only the numbers given and never invent data. Missing categories were not tracked. '
            + 'Never diagnose or give medical treatment. Reply as JSON: {"insights": [3 short strings], "recommendations": [3 short, practical strings]}.',
        },
        { role: 'user', content: `Scores are out of 100 for the last 7 days: ${JSON.stringify(facts)}` },
      ],
    }),
  });
  if (!response.ok) throw new Error(`Groq replied with ${response.status}`);

  const reply = JSON.parse((await response.json()).choices[0].message.content);
  const lines = (value: unknown) => (Array.isArray(value) ? value.filter(v => typeof v === 'string' && v.trim()).slice(0, 3) : []);
  const report: WeeklyReport = { source: 'ai', insights: lines(reply.insights), recommendations: lines(reply.recommendations) };
  if (!report.insights.length || !report.recommendations.length) throw new Error('Groq sent an incomplete report');
  return report;
}
