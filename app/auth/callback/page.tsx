'use client';

import { useEffect } from 'react';
import { supabase } from '@/lib/supabase/client';

/** Google sends people back here. The Supabase client reads the login from the address on its own. */
export default function AuthCallbackPage() {
  useEffect(() => {
    (async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) { window.location.replace('/login?error=auth_callback_failed'); return; }
      const { data: profile } = await supabase.from('user_profiles').select('id').eq('user_id', session.user.id).maybeSingle();
      window.location.replace(profile ? '/dashboard' : '/onboarding');
    })();
  }, []);

  return <main className="min-h-screen flex items-center justify-center font-semibold text-gray-500">Signing you in…</main>;
}
