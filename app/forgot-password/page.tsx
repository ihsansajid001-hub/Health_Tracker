'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, CheckCircle, AlertCircle } from 'lucide-react';
import Logo from '@/components/landing/Logo';
import { supabase } from '@/lib/supabase/client';

const inp = "w-full px-4 py-3.5 bg-raised border border-line focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand text-ink text-sm font-medium transition-all";

export default function ForgotPasswordPage() {
  const [email, setEmail]     = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError]     = useState('');

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo: `${window.location.origin}/reset-password` });
      if (error) { setError(error.message); setLoading(false); return; }
      setSuccess(true);
    } catch (err: any) { setError(err.message || 'Failed to send reset email.'); setLoading(false); }
  };

  return (
    <div className="min-h-screen bg-night flex items-center justify-center p-8">
      <div className="w-full max-w-md">

        <Logo className="mb-12 flex w-fit" />

        <div className="card p-10">
          <Link href="/login" className="flex items-center gap-2 text-xs font-black uppercase tracking-widest text-faint hover:text-brand transition-colors mb-8">
            <ArrowLeft size={14} /> Back to Login
          </Link>

          {!success ? (
            <>
              <p className="section-tag mb-3">Reset Password</p>
              <h1 className="text-4xl font-display text-ink mb-2">Forgot Password?</h1>
              <p className="text-muted text-base mb-8">Enter your email and we'll send you reset instructions.</p>

              {error && (
                <div className="mb-6 p-4 bg-red-500/10 border border-red-500/40 flex items-start gap-3">
                  <AlertCircle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-400">{error}</p>
                </div>
              )}

              <form onSubmit={handleReset} className="space-y-5">
                <div>
                  <label className="block text-xs font-black uppercase tracking-widest text-muted mb-2">Email Address</label>
                  <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" className={inp} />
                </div>
                <button type="submit" disabled={loading}
                  className="w-full py-4 bg-brand hover:bg-brand-dark text-black font-black transition-all disabled:opacity-50 flex items-center justify-center gap-2">
                  {loading ? <><svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Sending…</> : 'Send Reset Link →'}
                </button>
              </form>
            </>
          ) : (
            <div className="text-center py-4">
              <div className="w-14 h-14 bg-green-500/10 flex items-center justify-center mx-auto mb-5">
                <CheckCircle size={28} className="text-green-400" />
              </div>
              <p className="section-tag mb-3 mx-auto w-fit">Success</p>
              <h2 className="text-3xl font-display text-ink mb-3">Reset Link Sent!</h2>
              <p className="text-muted text-base mb-2">
                If an account exists for <strong className="text-ink">{email}</strong>, you'll receive a link shortly.
              </p>
              <p className="text-xs text-faint mb-8">
                No email? Try <Link href="/signup" className="font-black text-brand hover:text-white">signing up</Link> instead.
              </p>
              <Link href="/login" className="btn-dark">Back to Login</Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
