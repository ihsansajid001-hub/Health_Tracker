'use client';

import { useCallback, useEffect, useState } from 'react';
import { fetchWithAuth } from '@/lib/utils/auth';
import { formatDate } from '@/lib/utils/calculations';
import type { DayScore, HealthSummary } from '@/services/healthSummary';
import type { Patterns } from '@/services/patterns';

/** Loads the signed-in user's scores, plus one score per day for `days` days. */
export function useHealthSummary(days = 7) {
  const [data, setData] = useState<{ summary: HealthSummary; trend: DayScore[]; patterns: Patterns } | null>(null);
  const [error, setError] = useState('');

  const reload = useCallback(async () => {
    try {
      const res = await fetchWithAuth(`/api/summary?date=${formatDate(new Date())}&days=${days}`);
      const body = await res.json();
      if (!res.ok) throw new Error(body.error);
      setData(body);
      setError('');
    } catch (e) {
      setError(e instanceof Error && e.message ? e.message : 'Could not load your health data');
    }
  }, [days]);

  useEffect(() => { reload(); }, [reload]);

  return { summary: data?.summary ?? null, trend: data?.trend ?? [], patterns: data?.patterns ?? null, loading: !data && !error, error, reload };
}
