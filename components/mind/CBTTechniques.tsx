'use client';

import { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Check, Clock, Trash2 } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';
import { TECHNIQUES, ratingChange, type CbtEntry, type Technique } from '@/lib/cbt';
import { supabase } from '@/lib/supabase/client';
import { formatDate } from '@/lib/utils/calculations';

/** Guided exercises: one question at a time, saved privately when you want that. */
export default function CBTTechniques() {
  const [userId, setUserId] = useState('');
  const [entries, setEntries] = useState<CbtEntry[]>([]);
  const [technique, setTechnique] = useState<Technique | null>(null);
  const { toast, say, complain } = useToast();

  useEffect(() => {
    supabase.auth.getUser().then(async ({ data: { user } }) => {
      if (!user) return;
      setUserId(user.id);
      const { data, error } = await supabase.from('cbt_entries').select('id, date, technique, answers, before_score, after_score')
        .eq('user_id', user.id).order('created_at', { ascending: false }).limit(50);
      if (error) complain('Your earlier exercises could not be loaded');
      else setEntries(data);
    });
  }, [complain]);

  const save = async (entry: CbtEntry): Promise<boolean> => {
    const { error } = await supabase.from('cbt_entries').insert({ ...entry, user_id: userId });
    if (error) { complain('Not saved. Your words are still here, please try again.'); return false; }
    setEntries(prev => [entry, ...prev].sort((a, b) => b.date.localeCompare(a.date)));
    return true;
  };

  const remove = async (entry: CbtEntry) => {
    const { error } = await supabase.from('cbt_entries').delete().eq('id', entry.id);
    if (error) { complain('Not deleted. Please try again.'); return; }
    setEntries(prev => prev.filter(e => e.id !== entry.id));
    say('Deleted', () => save(entry));
  };

  if (technique) return (
    <>
      <Guide key={technique.id} technique={technique} draftKey={`cbt_${userId}_${technique.id}`} canSave={userId !== ''}
        onLeave={() => setTechnique(null)}
        onSave={async entry => { if (!(await save(entry))) return false; setTechnique(null); say('Saved. Only you can read it'); return true; }} />
      {toast}
    </>
  );

  return (
    <div className="space-y-8">
      <p className="max-w-2xl text-muted">Short exercises from cognitive behavioural therapy. They can help with everyday worries, but they don’t replace a therapist. If you think about hurting yourself, please <a href="https://findahelpline.com" target="_blank" rel="noopener noreferrer" className="font-bold text-brand underline">talk to someone now</a>.</p>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {TECHNIQUES.map(t => (
          <button key={t.id} type="button" onClick={() => setTechnique(t)} className="group flex flex-col bg-raised p-5 text-left hover:bg-line">
            <span className="flex w-full items-baseline justify-between gap-3">
              <span className="font-display text-2xl uppercase text-ink group-hover:text-brand">{t.name}</span>
              <span className="flex flex-shrink-0 items-center gap-1 text-xs font-bold text-muted"><Clock size={13} /> {t.minutes} min</span>
            </span>
            <span className="mt-1 text-sm text-muted">{t.description}</span>
            <span className="mt-3 text-sm font-extrabold text-brand">{t.goodFor}</span>
          </button>
        ))}
      </div>

      {entries.length > 0 && (
        <section>
          <h3 className="mb-3 text-2xl text-ink">What you wrote</h3>
          <div className="space-y-2">
            {entries.map(e => {
              const t = TECHNIQUES.find(x => x.id === e.technique);
              return (
                <details key={e.id} className="bg-raised">
                  <summary className="cursor-pointer px-5 py-4 font-extrabold text-ink hover:text-brand">
                    {t?.name ?? 'Exercise'} <span className="ml-2 text-sm font-bold text-muted">{new Date(`${e.date}T00:00:00`).toLocaleDateString('en', { month: 'short', day: 'numeric' })}</span>
                  </summary>
                  <div className="space-y-3 px-5 pb-5">
                    {e.answers.map((answer, i) => answer && (
                      <div key={i}>
                        <p className="text-sm font-bold text-muted">{t?.steps[i]?.title}</p>
                        <p className="whitespace-pre-wrap break-words text-ink">{answer}</p>
                      </div>
                    ))}
                    <p className="text-sm font-bold text-brand">{ratingChange(e.before_score, e.after_score)}</p>
                    <button type="button" onClick={() => remove(e)} className="flex items-center gap-2 text-sm font-bold text-muted hover:text-red-400"><Trash2 size={15} /> Delete</button>
                  </div>
                </details>
              );
            })}
          </div>
        </section>
      )}
      {toast}
    </div>
  );
}

interface GuideProps { technique: Technique; draftKey: string; canSave: boolean; onLeave: () => void; onSave: (entry: CbtEntry) => Promise<boolean> }
interface Draft { step: number; answers: string[]; before: number | null; after: number | null }

function Guide({ technique: t, draftKey, canSave, onLeave, onSave }: GuideProps) {
  // Kept until the tab is closed, so a reload does not throw away what someone wrote
  const [draft, setDraft] = useState<Draft>(() => {
    try { const saved = JSON.parse(sessionStorage.getItem(draftKey) ?? 'null'); if (saved) return saved; } catch {}
    return { step: 0, answers: t.steps.map(() => ''), before: null, after: null };
  });
  const [saving, setSaving] = useState(false);
  useEffect(() => { sessionStorage.setItem(draftKey, JSON.stringify(draft)); }, [draft, draftKey]);

  const { step, answers, before, after } = draft;
  const last = step === t.steps.length; // the page after the questions
  const written = answers.some(a => a.trim() !== '');
  const clear = () => sessionStorage.removeItem(draftKey);

  const save = async () => {
    setSaving(true);
    const saved = await onSave({ id: crypto.randomUUID(), date: formatDate(new Date()), technique: t.id, answers: answers.map(a => a.trim()), before_score: before, after_score: after });
    if (saved) clear();
    else setSaving(false);
  };

  return (
    <div className="mx-auto max-w-2xl">
      <button type="button" onClick={onLeave} className="mb-5 flex items-center gap-2 text-sm font-bold text-muted hover:text-ink"><ArrowLeft size={16} /> All exercises</button>
      <div className="mb-6 flex gap-1.5" role="img" aria-label={last ? 'Last page' : `Step ${step + 1} of ${t.steps.length}`}>
        {[...t.steps, null].map((_, i) => <span key={i} className={`h-1.5 flex-1 transition-colors duration-500 ${i <= step ? 'bg-brand' : 'bg-line'}`} />)}
      </div>

      <div key={step} className="animate-fade-up space-y-5">
        {!last ? (
          <>
            <p className="text-sm font-extrabold text-brand">{t.name}</p>
            <label className="block">
              <span className="block font-display text-3xl uppercase text-ink">{t.steps[step].title}</span>
              <span className="mb-4 mt-1 block text-muted">{t.steps[step].help}</span>
              <textarea rows={4} maxLength={2000} value={answers[step]} placeholder="Write here, or just think about it"
                onChange={e => setDraft({ ...draft, answers: answers.map((a, i) => (i === step ? e.target.value : a)) })}
                className="w-full resize-none border border-line bg-raised p-4 text-base text-ink placeholder:text-faint focus:border-brand focus:outline-none" />
            </label>
            {step === 0 && t.rate && <Rating label={`${t.rate} (right now)`} value={before} onChange={v => setDraft({ ...draft, before: v })} />}
          </>
        ) : (
          <>
            <h3 className="text-3xl text-ink">You did it</h3>
            {t.rate && <Rating label={`${t.rate} (now)`} value={after} onChange={v => setDraft({ ...draft, after: v })} />}
            <p aria-live="polite" className="font-bold text-brand">{ratingChange(before, after)}</p>
            <p className="text-sm text-muted">{written ? 'You can keep what you wrote. Only your account can read it.' : 'You wrote nothing down, so there is nothing to save.'}</p>
          </>
        )}

        <div className="flex gap-3 pt-2">
          {step > 0 && <button type="button" onClick={() => setDraft({ ...draft, step: step - 1 })} className="bg-raised px-6 py-3 font-extrabold text-ink hover:text-brand">Back</button>}
          {!last && <button type="button" onClick={() => setDraft({ ...draft, step: step + 1 })} className="btn-primary flex-1 justify-center gap-2 py-3">Next <ArrowRight size={17} /></button>}
          {last && written && <button type="button" disabled={saving || !canSave} onClick={save} className="btn-primary flex-1 justify-center gap-2 py-3 disabled:opacity-50"><Check size={18} /> {saving ? 'Saving…' : 'Save'}</button>}
          {last && <button type="button" onClick={() => { clear(); onLeave(); }} className={written ? 'bg-raised px-6 py-3 font-extrabold text-ink hover:text-brand' : 'btn-primary flex-1 justify-center py-3'}>{written ? 'Don’t save' : 'Finish'}</button>}
        </div>
      </div>
    </div>
  );
}

function Rating({ label, value, onChange }: { label: string; value: number | null; onChange: (value: number) => void }) {
  return (
    <fieldset>
      <legend className="mb-2 text-sm font-bold text-muted">{label}</legend>
      <div className="grid grid-cols-10 gap-1">
        {Array.from({ length: 10 }, (_, i) => i + 1).map(n => (
          <button key={n} type="button" aria-pressed={value === n} onClick={() => onChange(n)} className={`py-2.5 font-extrabold active:scale-90 ${value === n ? 'bg-brand text-black' : 'bg-raised text-muted hover:text-ink'}`}>{n}</button>
        ))}
      </div>
      <p className="mt-1 flex justify-between text-xs font-bold text-muted"><span>A little</span><span>Very much</span></p>
    </fieldset>
  );
}
