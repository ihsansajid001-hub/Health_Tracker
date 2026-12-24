'use client';

import { useEffect, useState } from 'react';
import { useToast } from '@/components/ui/Toast';
import { applyHideNumbers } from '@/lib/hideNumbers';
import { supabase } from '@/lib/supabase/client';

/** For anyone who feels better without these numbers. Nobody has to give a reason. */
export default function HideNumbers() {
  const [on, setOn] = useState<boolean | null>(null);
  const [userId, setUserId] = useState('');
  const { toast, complain } = useToast();

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      setUserId(user.id);
      const { data } = await supabase.from('user_profiles').select('hide_numbers').eq('user_id', user.id).maybeSingle();
      setOn(data?.hide_numbers ?? false);
    });
  }, []);

  const toggle = async () => {
    const next = !on;
    setOn(next);
    const { error } = await supabase.from('user_profiles').update({ hide_numbers: next }).eq('user_id', userId);
    if (error) { setOn(!next); complain('Not saved. Please try again.'); }
    else applyHideNumbers(next);
  };

  return (
    <div className="mb-8 flex items-center justify-between gap-5 border-b border-line pb-6">
      <div>
        <h2 className="text-2xl text-ink">Hide calories, weight and BMI</h2>
        <p className="mt-1 text-sm text-muted">For anyone who feels better without these numbers. You can still log food, and turn it off at any time.</p>
      </div>
      <button type="button" role="switch" aria-checked={on ?? false} aria-label="Hide calories, weight and BMI" disabled={on === null} onClick={toggle}
        className={`relative h-8 w-14 flex-shrink-0 rounded-full disabled:opacity-50 ${on ? 'bg-brand' : 'bg-line'}`}>
        <span className={`absolute left-1 top-1 h-6 w-6 rounded-full transition-transform ${on ? 'translate-x-6 bg-black' : 'bg-white'}`} />
      </button>
      {toast}
    </div>
  );
}
