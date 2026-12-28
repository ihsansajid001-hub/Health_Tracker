'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { oldKey, type ProgressKind } from '@/lib/progress';
import { supabase } from '@/lib/supabase/client';

/** One kind of progress, the same on every device. `join` adds progress that is still in this browser (keep it outside the component). */
export function useProgress<T>(kind: ProgressKind, join: (saved: T | null, old: T) => T | null) {
  const [value, setValue] = useState<T | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'failed'>('loading');
  const saves = useRef(0);

  /** What is saved now, joined with what this browser still has. */
  const read = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) throw new Error('Not logged in');
    const { data, error } = await supabase.from('user_progress').select('value').eq('user_id', user.id).eq('kind', kind).maybeSingle();
    if (error) throw error;
    let old: T | null = null;
    try { old = JSON.parse(localStorage.getItem(oldKey(kind, user.id)) ?? 'null'); } catch {}
    return { userId: user.id, old, current: old === null ? (data?.value ?? null) as T | null : data ? join(data.value, old) : old };
  }, [kind, join]);

  const write = useCallback(async (userId: string, next: T | null) => {
    const { error } = await supabase.from('user_progress').upsert({ user_id: userId, kind, value: next, updated_at: new Date().toISOString() }, { onConflict: 'user_id,kind' });
    if (error) throw error;
    localStorage.removeItem(oldKey(kind, userId)); // only once it is safe in the database
  }, [kind]);

  const load = useCallback(async () => {
    const before = saves.current;
    try {
      const { userId, old, current } = await read();
      if (saves.current !== before) return; // something newer was saved in the meantime
      setValue(current);
      setStatus('ready');
      if (old !== null) await write(userId, current).catch(() => {}); // tried again next time
    } catch {
      setStatus(s => (s === 'ready' ? s : 'failed'));
    }
  }, [read, write]);

  // Coming back to the page shows what you did on another device
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the data arrives
    load();
    const back = () => { if (document.visibilityState === 'visible') load(); };
    document.addEventListener('visibilitychange', back);
    return () => document.removeEventListener('visibilitychange', back);
  }, [load]);

  /** Changes what is saved now, so nothing from another device is lost. Tells you if it worked. */
  const save = async (edit: (current: T | null) => T | null): Promise<boolean> => {
    saves.current++;
    try {
      const { userId, current } = await read();
      const next = edit(current);
      await write(userId, next);
      saves.current++;
      setValue(next);
      setStatus('ready');
      return true;
    } catch {
      return false;
    }
  };

  return { value, status, load, save };
}
