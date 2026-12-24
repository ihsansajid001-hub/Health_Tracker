'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard, Moon as SleepIcon, Dumbbell, Apple, Brain,
  Droplet, BarChart3, Settings, Menu, X, Home, Users,
} from 'lucide-react';
import Logo from '@/components/landing/Logo';
import { supabase } from '@/lib/supabase/client';
import { applyHideNumbers, applySavedHideNumbers } from '@/lib/hideNumbers';
import { remindIfDue } from '@/lib/reminders';

const NAV = [
  { name: 'Dashboard',  href: '/dashboard',            icon: LayoutDashboard },
  { name: 'Sleep',      href: '/dashboard/sleep',       icon: SleepIcon },
  { name: 'Fitness',    href: '/dashboard/fitness',     icon: Dumbbell },
  { name: 'Nutrition',  href: '/dashboard/nutrition',   icon: Apple },
  { name: 'Mind',       href: '/dashboard/mind',        icon: Brain },
  { name: 'Hydration',  href: '/dashboard/hydration',   icon: Droplet },
  { name: 'Analytics',  href: '/dashboard/analytics',   icon: BarChart3 },
  { name: 'Community',  href: '/dashboard/community',   icon: Users },
  { name: 'Settings',   href: '/dashboard/settings',    icon: Settings },
  { name: 'Home',       href: '/',                      icon: Home },
];

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const pathname  = usePathname();
  const [open, setOpen]       = useState(false);
  const [profile, setProfile] = useState<any>(null);

  useEffect(() => {
    applySavedHideNumbers();
    supabase.auth.getUser().then(({ data: { user } }) => {
      if (!user) return;
      supabase.from('user_profiles').select('username, hide_numbers').eq('user_id', user.id).single()
        .then(({ data }) => {
          if (data) applyHideNumbers(data.hide_numbers);
          setProfile({ username: data?.username || user.email?.split('@')[0] || 'User', email: user.email });
        });
    });
  }, []);

  useEffect(() => {
    const timer = setInterval(remindIfDue, 30_000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="flex min-h-screen bg-night">
      {open && <div className="fixed inset-0 z-40 bg-black/70 lg:hidden" onClick={() => setOpen(false)} />}

      {/* ── Side menu ── */}
      <aside className={`fixed left-0 top-0 z-50 flex h-full w-60 flex-col border-r border-line bg-black transition-transform duration-500 lg:translate-x-0 ${open ? 'translate-x-0' : '-translate-x-full'}`}>
        <div className="flex items-center justify-between px-5 pb-6 pt-7">
          <Logo />
          <button onClick={() => setOpen(false)} aria-label="Close menu" className="text-muted hover:text-white lg:hidden">
            <X size={20} />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto pb-6">
          {NAV.map(item => {
            const active = pathname === item.href;
            return (
              <Link key={item.name} href={item.href} aria-current={active ? 'page' : undefined}
                className={`group flex items-center gap-3.5 px-6 py-3 font-extrabold ${
                  active ? 'bg-brand text-black' : 'text-white hover:bg-surface hover:pl-8 hover:text-brand'
                }`}>
                <item.icon size={19} className="transition-transform group-hover:scale-110" />
                {item.name}
              </Link>
            );
          })}
        </nav>

        {profile && (
          <Link href="/profile" className="flex items-center gap-3 border-t border-line p-4 hover:bg-surface">
            <Initial name={profile.username} />
            <span className="min-w-0">
              <span className="block truncate font-extrabold text-white">{profile.username}</span>
              <span className="block truncate text-xs text-muted">{profile.email}</span>
            </span>
          </Link>
        )}
      </aside>

      {/* ── Main area ── */}
      <div className="flex min-h-screen min-w-0 flex-1 flex-col lg:ml-60">
        {/* Phone top bar */}
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-black px-5 py-3 lg:hidden">
          <button onClick={() => setOpen(true)} aria-label="Open menu" className="-ml-2 p-2 text-white hover:text-brand">
            <Menu size={24} />
          </button>
          <Logo />
          <Link href="/profile" aria-label="Your profile"><Initial name={profile?.username} /></Link>
        </header>

        <main className="flex-1 px-5 pb-28 pt-6 md:px-8 lg:pt-8">{children}</main>
      </div>
    </div>
  );
}

function Initial({ name = 'U' }: { name?: string }) {
  return <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center bg-brand font-display text-xl text-black">{name.charAt(0).toUpperCase()}</span>;
}
