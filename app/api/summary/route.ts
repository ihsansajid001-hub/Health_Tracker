import { NextResponse } from 'next/server';
import { authenticate, loadHealthData, readDate } from '@/lib/api/userLogs';
import { addDays, buildSummary, scoreTrend } from '@/services/healthSummary';
import { findPatterns } from '@/services/patterns';

const HISTORY_DAYS = 90;

export async function GET(request: Request) {
  try {
    const auth = await authenticate(request);
    if (!auth) return NextResponse.json({ error: 'Please log in' }, { status: 401 });

    const params = new URL(request.url).searchParams;
    const today = readDate(params.get('date'));
    const days = Math.min(Math.max(parseInt(params.get('days') ?? '7') || 7, 1), HISTORY_DAYS);

    // The oldest day in the trend needs the 6 days before it.
    const { logs, goals } = await loadHealthData(auth.db, auth.user.id, addDays(today, -HISTORY_DAYS - 6), today);
    return NextResponse.json({
      summary: buildSummary(logs, goals, today),
      trend: scoreTrend(logs, goals, today, days),
      patterns: findPatterns(logs),
    });
  } catch (error) {
    console.error('Summary error:', error);
    return NextResponse.json({ error: 'Could not load your health data' }, { status: 500 });
  }
}
