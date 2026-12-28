'use client';

import { useCallback, useEffect, useState } from 'react';
import { Flag, Heart, MessageCircle, Trash2, UserX } from 'lucide-react';
import Dialog from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/Toast';
import { supabase } from '@/lib/supabase/client';

interface Post { id: string; user_id: string; username: string | null; content: string; created_at: string; removed_at: string | null }
interface Like { post_id: string; user_id: string }

const REASONS = [
  { id: 'unkind', label: 'It is unkind or bullying' },
  { id: 'unsafe', label: 'It could harm someone’s health' },
  { id: 'spam', label: 'It is spam or an advert' },
  { id: 'other', label: 'Something else' },
];

const MAX_LENGTH = 500;
const PAGE_SIZE = 50;

export default function Feed() {
  const [userId, setUserId] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [likes, setLikes] = useState<Like[]>([]);
  const [text, setText] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');
  const [flagged, setFlagged] = useState<Post | null>(null);
  const { toast, say, complain } = useToast();

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);

    const { data, error: postsError } = await supabase.from('community_posts')
      .select('id, user_id, username, content, created_at, removed_at').order('created_at', { ascending: false }).limit(PAGE_SIZE);
    if (postsError) { setError('Could not load the posts. Please refresh the page.'); return; }

    const { data: likeRows } = data.length
      ? await supabase.from('community_likes').select('post_id, user_id').in('post_id', data.map(p => p.id))
      : { data: [] };
    setPosts(data);
    setLikes(likeRows ?? []);
  }, []);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- state is only set after the data arrives
  useEffect(() => { load(); }, [load]);

  const addPost = async (e: React.FormEvent) => {
    e.preventDefault();
    const content = text.trim();
    if (!content || !userId) return;
    setPosting(true);
    setError('');
    const { error: insertError } = await supabase.from('community_posts').insert({ user_id: userId, content });
    if (insertError) setError('Your post was not saved. Please try again.');
    else { setText(''); await load(); }
    setPosting(false);
  };

  const deletePost = async (id: string) => {
    if (!confirm('Delete this post?')) return;
    const { error: deleteError } = await supabase.from('community_posts').delete().eq('id', id);
    if (deleteError) setError('The post was not deleted. Please try again.');
    else setPosts(p => p?.filter(post => post.id !== id) ?? null);
  };

  const toggleLike = async (postId: string) => {
    if (!userId) return;
    const mine = (l: Like) => l.post_id === postId && l.user_id === userId;
    const liked = likes.some(mine);
    const before = likes;
    setLikes(liked ? likes.filter(l => !mine(l)) : [...likes, { post_id: postId, user_id: userId }]);
    const { error: likeError } = liked
      ? await supabase.from('community_likes').delete().eq('post_id', postId).eq('user_id', userId)
      : await supabase.from('community_likes').insert({ post_id: postId, user_id: userId });
    if (likeError) { setLikes(before); setError('Your like was not saved. Please try again.'); }
  };

  // The database keeps reported posts and blocked people out of the list, so undoing only needs a reload
  const report = async (post: Post, reason: string) => {
    const { error: failed } = await supabase.from('community_reports').insert({ user_id: userId, post_id: post.id, reason });
    if (failed) { complain('Not saved. Please try again.'); return; }
    setFlagged(null);
    setPosts(p => p?.filter(x => x.id !== post.id) ?? null);
    say('Thank you. You won’t see this post again', async () => {
      await supabase.from('community_reports').delete().eq('post_id', post.id).eq('user_id', userId);
      load();
    });
  };

  const block = async (post: Post) => {
    const { error: failed } = await supabase.from('community_blocks').insert({ user_id: userId, blocked_id: post.user_id, blocked_name: post.username });
    if (failed) { complain('Not saved. Please try again.'); return; }
    setFlagged(null);
    setPosts(p => p?.filter(x => x.user_id !== post.user_id) ?? null);
    say(`You blocked ${post.username ?? 'this person'}`, async () => {
      await supabase.from('community_blocks').delete().eq('blocked_id', post.user_id).eq('user_id', userId);
      load();
    });
  };

  return (
    <div className="space-y-4">
      <form onSubmit={addPost} className="bg-surface border border-line p-6">
        <label htmlFor="new-post" className="block font-black text-ink text-sm mb-2">Share something</label>
        <textarea id="new-post" value={text} onChange={e => setText(e.target.value)} maxLength={MAX_LENGTH} rows={3}
          placeholder="A win, a question, or something that helped you…"
          className="w-full px-4 py-3 bg-raised border border-line text-sm text-ink resize-none focus:outline-none focus:ring-2 focus:ring-brand" />
        <div className="flex items-center justify-between gap-3 mt-3">
          <p className="text-xs text-muted">Everyone with an account can see your username and post. {text.length}/{MAX_LENGTH}</p>
          <button type="submit" disabled={posting || !text.trim()}
            className="px-6 py-2.5 bg-brand hover:bg-brand-dark disabled:bg-raised disabled:text-muted text-black font-bold text-sm transition-colors">
            {posting ? 'Posting…' : 'Post'}
          </button>
        </div>
      </form>

      {error && <p role="alert" className="p-4 bg-red-500/10 border border-red-500/40 text-sm font-semibold text-red-400">{error}</p>}
      {!posts && !error && <div className="h-32 bg-raised animate-pulse" />}

      {posts?.length === 0 && (
        <div className="bg-surface border border-line py-14 text-center">
          <MessageCircle className="w-10 h-10 text-faint mx-auto mb-3" />
          <p className="font-black text-ink">No posts yet</p>
          <p className="text-sm text-muted mt-1">Write the first one above.</p>
        </div>
      )}

      {posts?.map(post => {
        const postLikes = likes.filter(l => l.post_id === post.id);
        const liked = postLikes.some(l => l.user_id === userId);
        const name = post.username ?? 'member';
        return (
          <article key={post.id} className="bg-surface border border-line p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-brand/10 text-brand flex items-center justify-center font-black uppercase">{name[0]}</div>
              <div className="flex-1 min-w-0">
                <p className="font-black text-ink text-sm truncate">{name}</p>
                <p className="text-xs text-muted">{new Date(post.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p>
              </div>
              {post.user_id !== userId && (
                <button onClick={() => setFlagged(post)} aria-label={`Report or block ${name}`} className="p-2 text-muted hover:text-brand"><Flag size={16} /></button>
              )}
              {post.user_id === userId && (
                <button onClick={() => deletePost(post.id)} aria-label="Delete post" className="p-2 text-muted hover:text-red-400 transition-colors"><Trash2 size={16} /></button>
              )}
            </div>
            {post.removed_at && <p className="mb-3 border-l-4 border-l-warn bg-raised px-4 py-2.5 text-sm font-bold text-ink">A moderator took this post down. Only you can see it.</p>}
            <p className="text-ink text-sm leading-relaxed whitespace-pre-wrap break-words">{post.content}</p>
            <button onClick={() => toggleLike(post.id)} aria-pressed={liked} aria-label={liked ? 'Remove like' : 'Like'}
              className={`mt-4 flex items-center gap-1.5 text-sm transition-colors ${liked ? 'text-red-400' : 'text-muted hover:text-red-400'}`}>
              <Heart size={15} fill={liked ? 'currentColor' : 'none'} /><span>{postLikes.length}</span>
            </button>
          </article>
        );
      })}

      {flagged && (
        <Dialog title="Report or block" onClose={() => setFlagged(null)}>
          <p className="mb-3 text-sm text-muted">What is wrong with this post? Nobody is told who reported it.</p>
          <div className="space-y-2">
            {REASONS.map(r => (
              <button key={r.id} onClick={() => report(flagged, r.id)} className="block w-full border border-line bg-raised px-4 py-3 text-left font-bold text-ink hover:border-brand hover:pl-6">{r.label}</button>
            ))}
          </div>
          <button onClick={() => block(flagged)} className="mt-5 flex w-full items-center justify-center gap-2 border-2 border-line py-3 font-extrabold text-ink hover:border-brand hover:text-brand">
            <UserX size={17} /> Block {flagged.username ?? 'this person'}
          </button>
        </Dialog>
      )}
      {toast}
    </div>
  );
}
