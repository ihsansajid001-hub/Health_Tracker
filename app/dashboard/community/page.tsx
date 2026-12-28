'use client';

import { useEffect, useState } from 'react';
import { Flag, MessageCircle, Target } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import Feed from '@/components/community/Feed';
import Challenges from '@/components/community/Challenges';
import Reports from '@/components/community/Reports';
import { supabase } from '@/lib/supabase/client';

const TABS = [
  { id: 'feed', label: 'Posts', icon: MessageCircle },
  { id: 'challenges', label: 'Challenges', icon: Target },
  { id: 'reports', label: 'Reports', icon: Flag }, // only shown to moderators
] as const;

export default function CommunityPage() {
  const [tab, setTab] = useState<(typeof TABS)[number]['id']>('feed');
  const [moderator, setModerator] = useState(false);
  const [waiting, setWaiting] = useState(0);

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      const { data } = await supabase.from('moderators').select('user_id').eq('user_id', user.id).maybeSingle();
      if (!data) return;
      setModerator(true);
      const reported = await supabase.rpc('reported_posts');
      setWaiting(reported.data?.length ?? 0);
    });
  }, []);

  return (
    <DashboardLayout>
      <div className="stagger max-w-3xl mx-auto">
        <h1 className="text-4xl md:text-5xl font-display text-ink">Community</h1>
        <p className="text-sm text-muted mt-0.5 mb-5">Share how it is going and take on a challenge.</p>

        <div className="flex gap-2 mb-5">
          {TABS.filter(t => t.id !== 'reports' || moderator).map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 font-bold text-sm transition-all ${
                tab === t.id ? 'bg-brand text-black' : 'bg-surface text-muted border border-line hover:text-ink'
              }`}>
              <t.icon size={15} />{t.label}
              {t.id === 'reports' && waiting > 0 && <span className={`px-1.5 text-xs font-black ${tab === t.id ? 'bg-black text-brand' : 'bg-brand text-black'}`}>{waiting}</span>}
            </button>
          ))}
        </div>

        {tab === 'feed' && <Feed />}
        {tab === 'challenges' && <Challenges />}
        {tab === 'reports' && <Reports onCount={setWaiting} />}
      </div>
    </DashboardLayout>
  );
}
