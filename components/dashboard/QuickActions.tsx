'use client';

import Link from 'next/link';
import { Moon, Dumbbell, Apple, Brain, Droplet } from 'lucide-react';

const actions = [
  { name: 'Log Sleep',   href: '/dashboard/sleep',     icon: Moon,    bg: 'bg-brand/10',  text: 'text-brand' },
  { name: 'Log Workout', href: '/dashboard/fitness',   icon: Dumbbell, bg: 'bg-raised',  text: 'text-white' },
  { name: 'Log Meal',    href: '/dashboard/nutrition', icon: Apple,   bg: 'bg-brand/10', text: 'text-brand' },
  { name: 'Log Mood',    href: '/dashboard/mind',      icon: Brain,   bg: 'bg-brand', text: 'text-white' },
  { name: 'Log Water',   href: '/dashboard/hydration', icon: Droplet, bg: 'bg-brand/10',  text: 'text-brand' },
];

export default function QuickActions() {
  return (
    <div className="card p-6">
      <p className="section-tag mb-1">Actions</p>
      <h3 className="text-xl text-ink mb-5">Quick Actions</h3>
      <div className="grid grid-cols-2 gap-3">
        {actions.map(a => (
          <Link key={a.name} href={a.href}
            className={`group flex items-center gap-3 p-4 ${a.bg} hover:opacity-90 transition-all`}>
            <div className={`w-9 h-9 flex items-center justify-center flex-shrink-0 ${a.bg === 'bg-raised' ? 'bg-white/10' : 'bg-white/60'}`}>
              <a.icon size={16} className={a.text} />
            </div>
            <span className={`text-xs font-black ${a.bg === 'bg-raised' || a.bg === 'bg-brand' ? 'text-white' : 'text-ink'}`}>
              {a.name}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
