'use client';

import { useState } from 'react';
import { MessageCircle, Target } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import Feed from '@/components/community/Feed';
import Challenges from '@/components/community/Challenges';

const TABS = [
  { id: 'feed', label: 'Posts', icon: MessageCircle },
  { id: 'challenges', label: 'Challenges', icon: Target },
] as const;

export default function CommunityPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('feed');

  return (
    <DashboardLayout>
      <div className="stagger max-w-3xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-display text-ink">Community</h1>
        <p className="text-sm text-muted mt-0.5 mb-5">Share how it is going and take on a challenge.</p>

        <div className="flex gap-2 mb-5">
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 font-bold text-sm transition-all ${
                tab === t.id ? 'bg-brand text-black' : 'bg-surface text-muted border border-line hover:text-ink'
              }`}>
              <t.icon size={15} />{t.label}
            </button>
          ))}
        </div>

        {tab === 'feed' ? <Feed /> : <Challenges />}
      </div>
    </DashboardLayout>
  );
}
