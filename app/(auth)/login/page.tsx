'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { AlertCircle } from 'lucide-react';
import Logo from '@/components/landing/Logo';
import { supabase } from '@/lib/supabase/client';

const inp = "w-full px-4 py-3.5 bg-raised border border-line focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand text-ink text-sm font-medium transition-all";

export default function LoginPage() {
  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault(); setError(''); setLoading(true);
    try {
      const { data, error } = await supabase.auth.signInWithPassword({ email, password });
      if (error) throw error;
      if (data.user) {
        await new Promise(r => setTimeout(r, 500));
        const { data: profile, error: pe } = await supabase.from('user_profiles').select('id').eq('user_id', data.user.id).single();
        window.location.replace(!profile || pe ? '/onboarding' : '/dashboard');
      }
    } catch (err: any) { setError(err.message || 'Failed to login'); setLoading(false); }
  };

  const handleGoogle = async () => {
    try {
      setError('');
      const { error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: `${window.location.origin}/auth/callback` } });
      if (error) throw error;
    } catch (err: any) { setError(err.message || 'Failed to login with Google'); }
  };

  return (
    <div className="min-h-screen bg-night flex">

      {/* ── Left: photo ── */}
      <div className="hidden lg:block lg:w-[52%] relative overflow-hidden bg-raised">
        <Image src="https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=1400&q=80" alt="" fill priority sizes="52vw" className="slow-zoom object-cover" />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-black/20" />
        {/* Bottom copy */}
        <div className="absolute bottom-0 left-0 right-0 p-10 text-white">
          <h2 className="text-6xl leading-none mb-4">
            Your Complete
            <span className="block text-brand">Wellness Journey</span>
          </h2>
          <p className="text-lg leading-relaxed max-w-md">
            Track mental health, fitness, nutrition, sleep & hydration — all in one place.
          </p>
        </div>
      </div>

      {/* ── Right: form ── */}
      <div className="flex-1 flex items-center justify-center p-8 lg:p-16 overflow-y-auto">
        <div className="animate-fade-up w-full max-w-md">

          {/* Logo */}
          <Logo className="mb-12 flex w-fit" />

          <p className="section-tag mb-3">Sign In</p>
          <h1 className="text-4xl font-display text-ink mb-2">Welcome Back</h1>
          <p className="text-muted text-base mb-8">Enter your credentials to continue.</p>

          {error && (
            <div className="mb-6 p-4 bg-red-500/10 border border-red-500/40 flex items-start gap-3">
              <AlertCircle size={16} className="text-red-400 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-400">{error}</p>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-muted mb-2">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required placeholder="you@example.com" className={inp} />
            </div>
            <div>
              <label className="block text-xs font-black uppercase tracking-widest text-muted mb-2">Password</label>
              <input type="password" value={password} onChange={e => setPassword(e.target.value)} required placeholder="••••••••" className={inp} />
            </div>
            <div className="flex items-center justify-between pt-1">
              <label className="flex items-center gap-2 cursor-pointer">
                <input type="checkbox" className="w-4 h-4 border-line accent-brand" />
                <span className="text-base text-muted">Keep me signed in</span>
              </label>
              <Link href="/forgot-password" className="text-sm font-bold text-brand hover:text-white transition-colors">
                Forgot Password?
              </Link>
            </div>
            <button type="submit" disabled={loading}
              className="w-full py-4 bg-brand hover:bg-brand-dark text-black font-black transition-all disabled:opacity-50 flex items-center justify-center gap-3 mt-2">
              {loading ? (
                <><svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Signing in…</>
              ) : <>Sign In →</>}
            </button>
          </form>

          <div className="relative my-7">
            <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-line" /></div>
            <div className="relative flex justify-center"><span className="px-4 bg-surface text-xs font-bold text-faint uppercase tracking-widest">or</span></div>
          </div>

          <button type="button" onClick={handleGoogle}
            className="w-full py-3.5 border border-line font-bold text-ink bg-surface hover:bg-line transition-all flex items-center justify-center gap-3 text-sm">
            <svg className="w-5 h-5" viewBox="0 0 24 24">
              <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
              <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
              <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/>
              <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/>
            </svg>
            Continue with Google
          </button>

          <p className="mt-8 text-center text-base text-muted">
            No account?{' '}
            <Link href="/signup" className="font-black text-ink hover:text-brand transition-colors">Sign up free</Link>
          </p>
          <div className="mt-3 text-center">
            <Link href="/" className="text-xs text-faint hover:text-muted transition-colors">← Back to Home</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
