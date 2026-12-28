'use client';

import { useEffect, useState } from 'react';
import { Download, FileSpreadsheet, Trash2, UserX } from 'lucide-react';
import Dialog from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/Toast';
import { dailyCsv, deleteMyLogs, loadMyData } from '@/lib/myData';
import { oldKey } from '@/lib/progress';
import { supabase } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils/calculations';

type Danger = 'logs' | 'account';
interface Block { id: string; blocked_name: string | null }

const DANGERS: Record<Danger, { button: string; text: string }> = {
  logs: { button: 'Delete all my logs', text: 'This deletes your sleep, workouts, food, water, moods, check-ins, journal, CBT exercises, meal plans, challenges, and your place in courses and programs. Your account, profile, settings and posts stay.' },
  account: { button: 'Delete my account', text: 'This deletes your account and everything in it: your logs, profile, settings, posts and likes. You will be logged out.' },
};

async function myId() {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not logged in');
  return user.id;
}

function save(name: string, type: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function PrivacyData() {
  const [busy, setBusy] = useState(false);
  const [danger, setDanger] = useState<Danger | null>(null);
  const [typed, setTyped] = useState('');
  const [blocks, setBlocks] = useState<Block[]>([]);
  const { toast, say, complain } = useToast();

  useEffect(() => {
    supabase.from('community_blocks').select('id, blocked_name').then(({ data }) => setBlocks(data ?? []));
  }, []);

  const download = async (kind: 'json' | 'csv') => {
    setBusy(true);
    try {
      const data = await loadMyData(supabase, await myId());
      const name = `lifescore-${formatDate(new Date())}.${kind}`;
      if (kind === 'json') save(name, 'application/json', JSON.stringify(data, null, 2));
      else save(name, 'text/csv', dailyCsv(data));
      say('Your file is ready');
    } catch {
      complain('Could not collect your data. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const erase = async () => {
    setBusy(true);
    try {
      if (danger === 'logs') {
        const id = await myId();
        await deleteMyLogs(supabase, id);
        for (const kind of ['program', 'courses', 'fasting'] as const) localStorage.removeItem(oldKey(kind, id));
        setDanger(null);
        say('All your logs are deleted');
      } else {
        const { error } = await supabase.rpc('delete_my_account');
        if (error) throw error;
        await supabase.auth.signOut({ scope: 'local' });
        localStorage.clear();
        window.location.replace('/');
      }
    } catch {
      complain('Something went wrong and not everything was deleted. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  const unblock = async (block: Block) => {
    const { error } = await supabase.from('community_blocks').delete().eq('id', block.id);
    if (error) complain('Not saved. Please try again.');
    else setBlocks(prev => prev.filter(b => b.id !== block.id));
  };

  const open = (kind: Danger) => { setTyped(''); setDanger(kind); };

  return (
    <div className="space-y-8">
      <section>
        <h2 className="text-2xl text-ink">Who can see your data</h2>
        <p className="mt-1 text-sm text-muted">Only your account can read your logs. Your community posts and username are visible to everyone with an account. If AI reports are set up, pressing “Create report” on the Analytics page sends your scores, streak, average sleep and workout minutes to Groq. Your name, notes and journal are never sent.</p>
      </section>

      <section>
        <h2 className="text-2xl text-ink">Take your data with you</h2>
        <p className="mb-4 mt-1 text-sm text-muted">It is yours. Download it whenever you like.</p>
        <div className="flex flex-wrap gap-3">
          <button type="button" onClick={() => download('csv')} disabled={busy} className="btn-primary gap-2 px-5 py-3 text-sm disabled:opacity-50"><FileSpreadsheet size={17} /> One line per day (CSV)</button>
          <button type="button" onClick={() => download('json')} disabled={busy} className="btn-outline gap-2 px-5 py-3 text-sm disabled:opacity-50"><Download size={17} /> Everything (JSON)</button>
        </div>
      </section>

      {blocks.length > 0 && (
        <section>
          <h2 className="mb-3 text-2xl text-ink">People you blocked</h2>
          <ul className="space-y-2">
            {blocks.map(b => (
              <li key={b.id} className="flex items-center gap-3 bg-raised py-2 pl-4 pr-2 text-sm font-bold text-ink">
                <UserX size={16} className="text-muted" /><span className="flex-1 truncate">{b.blocked_name ?? 'member'}</span>
                <button type="button" onClick={() => unblock(b)} className="px-3 py-2 font-extrabold text-brand hover:text-white">Unblock</button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="border-t border-line pt-6">
        <h2 className="text-2xl text-ink">Delete your data</h2>
        <p className="mb-4 mt-1 text-sm text-muted">This is final. Download your data first if you want to keep a copy.</p>
        <div className="flex flex-wrap gap-3">
          {(Object.keys(DANGERS) as Danger[]).map(kind => (
            <button key={kind} type="button" onClick={() => open(kind)} className="flex items-center gap-2 border-2 border-red-500/60 px-5 py-3 text-sm font-extrabold text-red-400 hover:bg-red-500 hover:text-white">
              <Trash2 size={16} /> {DANGERS[kind].button}
            </button>
          ))}
        </div>
      </section>

      {danger && (
        <Dialog title={DANGERS[danger].button} onClose={() => !busy && setDanger(null)}>
          <form onSubmit={e => { e.preventDefault(); if (typed.trim().toUpperCase() === 'DELETE') erase(); }} className="space-y-5">
            <p className="text-sm text-ink">{DANGERS[danger].text} <strong>It cannot be undone.</strong></p>
            <label className="block text-sm font-bold text-muted">Type DELETE to continue
              <input value={typed} onChange={e => setTyped(e.target.value)} autoComplete="off" autoCapitalize="characters" className="mt-1.5 w-full border border-line bg-raised px-4 py-3 text-base font-bold text-ink" />
            </label>
            <div className="flex gap-2">
              <button type="button" onClick={() => setDanger(null)} disabled={busy} className="btn-primary flex-1 justify-center py-3">Keep it</button>
              <button type="submit" disabled={busy || typed.trim().toUpperCase() !== 'DELETE'} className="flex-1 bg-red-600 py-3 font-extrabold text-white hover:bg-red-700 disabled:opacity-40">{busy ? 'Deleting…' : 'Delete'}</button>
            </div>
          </form>
        </Dialog>
      )}
      {toast}
    </div>
  );
}
