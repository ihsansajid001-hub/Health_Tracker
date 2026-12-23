'use client';

import { useState, useEffect, Suspense } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { CheckCircle, AlertCircle } from 'lucide-react';
import Logo from '@/components/landing/Logo';
import { supabase } from '@/lib/supabase/client';

const inp = "w-full px-4 py-3.5 bg-raised border border-line focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand text-ink text-sm font-medium transition-all";

function ResetPasswordContent() {
  const searchParams = useSearchParams();
  const [password, setPassword]         = useState('');
  const [confirm, setConfirm]           = useState('');
  const [loading, setLoading]           = useState(false);
  const [success, setSuccess]           = useState(false);
  const [error, setError]               = useState('');

  // Supabase sends the token in the URL hash — the client SDK handles it automatically
  useEffect(() => {
    // Listen for the PASSWORD_RECOVERY event
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') {
        // User is now in password recovery mode — form is ready
      }
    });
    return () => subscription.unsubscribe();
  }, []);

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) { setError('Passwords do not match'); return; }
    if (password.length < 6)  { setError('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      const { error } = await supabase.auth.updateUser({ password });
      if (error) throw error;
      setSuccess(true);
    } catch (err: any) {
      setError(err.message || 'Failed to reset password. The link may have expired.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-night flex items-center justify-center p-8">
      <div className="w-full max-w-md">

        <Logo className="mb-12 flex w-fit" />

        <div className="card p-10">
          {!success ? (
            <>
              <p className="section-tag mb-3">New Password</p>
              <h1 className="text-4xl font-display text-ink mb-2">Reset Password</h1>
              <p className="text-muted text-base mb-8">Enter your new password below.</p>

              {error && (
                <div className="mb-6 p-4 bg-red-500/10 border border-red-500/40 flex items-start gap-3">
                  <AlertCircle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-400">{error}</p>
                </div>
              )}

              <form onSubmit={handleReset} className="space-y-5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-muted mb-2">New Password</label>
                  <input type="password" value={password} onChange={e => setPassword(e.target.value)} required minLength={6} placeholder="••••••••" className={inp} />
                </div>
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-muted mb-2">Confirm Password</label>
                  <input type="password" value={confirm} onChange={e => setConfirm(e.target.value)} required minLength={6} placeholder="••••••••" className={inp} />
                </div>
                <button type="submit" disabled={loading}
                  className="w-full py-4 bg-brand hover:bg-brand-dark text-black font-black transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                  {loading ? <><svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Updating…</> : 'Set New Password →'}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-4">
              <div className="w-14 h-14 bg-brand/10 flex items-center justify-center mx-auto mb-5">
                <CheckCircle size={28} className="text-brand" />
              </div>
              <p className="section-tag mb-3 mx-auto w-fit">Success</p>
              <h2 className="text-3xl font-display text-ink mb-3">Password Updated!</h2>
              <p className="text-muted text-base mb-8">Your password has been successfully reset. You can now sign in with your new password.</p>
              <Link href="/login" className="inline-flex items-center gap-3 px-7 py-3.5 bg-brand hover:bg-brand-dark text-black font-black transition-all">
                Sign In →
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-night flex items-center justify-center">
        <div className="w-10 h-10 rounded-full border-[3px] border-brand border-t-transparent animate-spin" />
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  );
}
