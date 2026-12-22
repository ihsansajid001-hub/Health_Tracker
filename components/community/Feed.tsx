'use client';

import { useCallback, useEffect, useState } from 'react';
import { Heart, MessageCircle, Trash2 } from 'lucide-react';
import { supabase } from '@/lib/supabase/client';

interface Post { id: string; user_id: string; username: string | null; content: string; created_at: string }
interface Like { post_id: string; user_id: string }

const MAX_LENGTH = 500;
const PAGE_SIZE = 50;

export default function Feed() {
  const [userId, setUserId] = useState<string | null>(null);
  const [posts, setPosts] = useState<Post[] | null>(null);
  const [likes, setLikes] = useState<Like[]>([]);
  const [text, setText] = useState('');
  const [posting, setPosting] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);

    const { data, error: postsError } = await supabase.from('community_posts')
      .select('id, user_id, username, content, created_at').order('created_at', { ascending: false }).limit(PAGE_SIZE);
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

  return (
    <div className="space-y-4">
      <form onSubmit={addPost} className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
        <label htmlFor="new-post" className="block font-black text-gray-900 text-sm mb-2">Share something</label>
        <textarea id="new-post" value={text} onChange={e => setText(e.target.value)} maxLength={MAX_LENGTH} rows={3}
          placeholder="A win, a question, or something that helped you…"
          className="w-full px-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm text-gray-900 resize-none focus:outline-none focus:ring-2 focus:ring-orange-400" />
        <div className="flex items-center justify-between gap-3 mt-3">
          <p className="text-xs text-gray-500">Everyone with an account can see your username and post. {text.length}/{MAX_LENGTH}</p>
          <button type="submit" disabled={posting || !text.trim()}
            className="px-6 py-2.5 bg-orange-500 hover:bg-orange-600 disabled:bg-gray-200 disabled:text-gray-400 text-white font-bold rounded-xl text-sm transition-colors">
            {posting ? 'Posting…' : 'Post'}
          </button>
        </div>
      </form>

      {error && <p role="alert" className="p-4 bg-red-50 border border-red-100 rounded-2xl text-sm font-semibold text-red-600">{error}</p>}
      {!posts && !error && <div className="h-32 bg-gray-100 rounded-3xl animate-pulse" />}

      {posts?.length === 0 && (
        <div className="bg-white rounded-3xl border border-gray-100 py-14 text-center">
          <MessageCircle className="w-10 h-10 text-gray-300 mx-auto mb-3" />
          <p className="font-black text-gray-900">No posts yet</p>
          <p className="text-sm text-gray-500 mt-1">Write the first one above.</p>
        </div>
      )}

      {posts?.map(post => {
        const postLikes = likes.filter(l => l.post_id === post.id);
        const liked = postLikes.some(l => l.user_id === userId);
        const name = post.username ?? 'member';
        return (
          <article key={post.id} className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 bg-orange-100 text-orange-600 rounded-2xl flex items-center justify-center font-black uppercase">{name[0]}</div>
              <div className="flex-1 min-w-0">
                <p className="font-black text-gray-900 text-sm truncate">{name}</p>
                <p className="text-xs text-gray-500">{new Date(post.created_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</p>
              </div>
              {post.user_id === userId && (
                <button onClick={() => deletePost(post.id)} aria-label="Delete post" className="p-2 text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={16} /></button>
              )}
            </div>
            <p className="text-gray-700 text-sm leading-relaxed whitespace-pre-wrap break-words">{post.content}</p>
            <button onClick={() => toggleLike(post.id)} aria-pressed={liked} aria-label={liked ? 'Remove like' : 'Like'}
              className={`mt-4 flex items-center gap-1.5 text-sm transition-colors ${liked ? 'text-red-500' : 'text-gray-500 hover:text-red-500'}`}>
              <Heart size={15} fill={liked ? 'currentColor' : 'none'} /><span>{postLikes.length}</span>
            </button>
          </article>
        );
      })}
    </div>
  );
}
