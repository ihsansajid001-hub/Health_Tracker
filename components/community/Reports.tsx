'use client';

import { useCallback, useEffect, useState } from 'react';
import { Check, EyeOff, ShieldCheck, Trash2 } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { supabase } from '@/lib/supabase/client';

interface Reported { post_id: string; username: string | null; content: string; created_at: string; reports: number; reasons: string[]; hidden: boolean }

const REASONS: Record<string, string> = { unkind: 'Unkind', unsafe: 'Could harm health', spam: 'Spam', other: 'Something else' };

const countReasons = (reasons: string[]) =>
  Object.entries(REASONS).map(([id, label]) => ({ label, count: reasons.filter(r => r === id).length })).filter(r => r.count > 0);

/** Only for moderators. The database checks that too, and never says who reported a post. */
export default function Reports({ onCount }: { onCount: (count: number) => void }) {
  const [posts, setPosts] = useState<Reported[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState('');
  const { toast, say, complain } = useToast();

  const load = useCallback(async () => {
    const { data, error } = await supabase.rpc('reported_posts');
    setFailed(!!error);
    if (error) return;
    setPosts(data);
    onCount(data.length);
  }, [onCount]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the data arrives
  useEffect(() => { load(); }, [load]);

  const decide = async (post: Reported, decision: 'keep' | 'remove') => {
    setBusy(post.post_id);
    const { error } = await supabase.rpc('moderate_post', { post: post.post_id, decision });
    setBusy('');
    if (error) { complain('Not saved. Please try again.'); return; }
    await load();
    say(decision === 'keep' ? 'The post stays' : 'The post is taken down', async () => {
      const { error: undoFailed } = await supabase.rpc('moderate_post', { post: post.post_id, decision: 'reopen' });
      if (undoFailed) complain('Could not undo that. Please try again.');
      load();
    });
  };

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted">Posts are hidden from everyone after three reports, until you decide. You can’t see who reported them.</p>
      {failed && <p role="alert" className="text-sm font-bold text-red-400">The reports could not be loaded. <button type="button" onClick={load} className="underline">Try again</button></p>}
      {!posts && !failed && <div className="h-32 animate-pulse bg-raised" />}
      {posts?.length === 0 && (
        <div className="card py-14 text-center">
          <ShieldCheck size={40} className="mx-auto mb-3 text-brand" />
          <p className="text-2xl font-display uppercase text-ink">All clear</p>
          <p className="text-sm text-muted">No post is waiting for you.</p>
        </div>
      )}
      {posts?.map(post => (
        <article key={post.post_id} className={`card border-l-4 p-5 sm:p-6 ${post.hidden ? 'border-l-red-500' : 'border-l-warn'}`}>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
            <span className="font-extrabold text-ink">{post.username ?? 'member'}</span>
            <span className="text-muted">{new Date(post.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</span>
            {post.hidden && <span className="flex items-center gap-1.5 bg-red-500/10 px-2 py-0.5 text-xs font-extrabold text-red-400"><EyeOff size={13} /> Hidden for now</span>}
          </div>
          <p className="whitespace-pre-wrap break-words text-ink">{post.content}</p>
          <p className="mt-4 text-sm font-bold text-muted">
            {post.reports} {post.reports === 1 ? 'report' : 'reports'}: {countReasons(post.reasons).map(r => (r.count > 1 ? `${r.label} (${r.count})` : r.label)).join(', ')}
          </p>
          <div className="mt-4 flex gap-3">
            <button type="button" disabled={busy !== ''} onClick={() => decide(post, 'keep')} className="btn-primary flex-1 justify-center gap-2 py-3 disabled:opacity-50"><Check size={17} /> Keep it</button>
            <button type="button" disabled={busy !== ''} onClick={() => decide(post, 'remove')} className="flex flex-1 items-center justify-center gap-2 border-2 border-red-500/60 py-3 font-extrabold text-red-400 hover:bg-red-500 hover:text-white disabled:opacity-50"><Trash2 size={17} /> Take it down</button>
          </div>
        </article>
      ))}
      {toast}
    </div>
  );
}
