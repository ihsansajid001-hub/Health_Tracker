import { NextResponse } from 'next/server';
import { authenticate, loadHealthData, readDate } from '@/lib/api/userLogs';
import { CHALLENGES, challengeProgress } from '@/services/challenges';

/** The user's progress in each challenge they joined, keyed by challenge id. */
export async function GET(request: Request) {
  try {
    const auth = await authenticate(request);
    if (!auth) return NextResponse.json({ error: 'Please log in' }, { status: 401 });

    const today = readDate(new URL(request.url).searchParams.get('date'));
    const { data: joined, error } = await auth.db.from('challenge_members').select('challenge_id, started_on').eq('user_id', auth.user.id);
    if (error) throw new Error(`Could not load challenges: ${error.message}`);
    if (!joined.length) return NextResponse.json({ progress: {} });

    const firstDay = joined.reduce((min, j) => (j.started_on < min ? j.started_on : min), today);
    const { logs, goals } = await loadHealthData(auth.db, auth.user.id, firstDay, today);
    const progress = Object.fromEntries(joined.flatMap(j => {
      const challenge = CHALLENGES.find(c => c.id === j.challenge_id);
      return challenge ? [[challenge.id, challengeProgress(challenge, j.started_on, logs, goals, today)]] : [];
    }));
    return NextResponse.json({ progress });
  } catch (error) {
    console.error('Challenges error:', error);
    return NextResponse.json({ error: 'Could not load your challenges' }, { status: 500 });
  }
}
