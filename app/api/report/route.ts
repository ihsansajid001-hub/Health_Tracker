import { NextResponse } from 'next/server';
import { authenticate, loadHealthData, readDate } from '@/lib/api/userLogs';
import { addDays, buildSummary } from '@/services/healthSummary';
import { createWeeklyReport } from '@/services/aiInsightsService';

// Only runs when the user asks for a report, because it can share scores with Groq.
export async function POST(request: Request) {
  try {
    const auth = await authenticate(request);
    if (!auth) return NextResponse.json({ error: 'Please log in' }, { status: 401 });

    const today = readDate(new URL(request.url).searchParams.get('date'));
    const { logs, goals } = await loadHealthData(auth.db, auth.user.id, addDays(today, -90), today);
    const summary = buildSummary(logs, goals, today);
    if (summary.scores.overall === null) {
      return NextResponse.json({ error: 'Log something this week first' }, { status: 422 });
    }
    return NextResponse.json(await createWeeklyReport(summary));
  } catch (error) {
    console.error('Report error:', error);
    return NextResponse.json({ error: 'Could not create your report' }, { status: 500 });
  }
}
