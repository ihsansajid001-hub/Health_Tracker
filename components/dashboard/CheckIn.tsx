'use client';

import { useEffect, useRef, useState } from 'react';
import {
  Bed, BookOpen, Briefcase, Check, Coffee, Droplets, Gamepad2, GraduationCap, Headphones, Home, Leaf, ListChecks, Minus, Moon,
  Plane, Plus, Smartphone, Smile, Sofa, Thermometer, Trees, User, Users, Utensils, Wine, Zap, type LucideIcon,
} from 'lucide-react';
import CupButtons from '@/components/hydration/CupButtons';
import SafetyNote from '@/components/safety/SafetyNote';
import CountUp from '@/components/ui/CountUp';
import Dialog from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/Toast';
import {
  ACTIVITY_GROUPS, ACTIVITY_LABELS, feelingFor, MOODS, SLEEP_FEELINGS, stepHours, STEPS, stepsDone, type Activity, type Step,
} from '@/lib/checkIn';
import { waterNote } from '@/lib/safety/kindLimits';
import { useCheckIn } from '@/lib/useCheckIn';
import { useWater } from '@/lib/useWater';
import { formatDate } from '@/lib/utils/calculations';
import { removeDrink, type Cup } from '@/lib/water';
import { addDays } from '@/services/healthSummary';

const ACTIVITY_ICONS: Record<Activity, LucideIcon> = {
  friends: Users, family: Home, alone_time: User,
  work: Briefcase, study: GraduationCap, chores: ListChecks, travel: Plane, busy: Zap, unwell: Thermometer,
  outside: Trees, reading: BookOpen, music: Headphones, gaming: Gamepad2, nap: Bed, relaxed: Sofa,
  late_coffee: Coffee, late_meal: Utensils, alcohol: Wine, phone_in_bed: Smartphone,
};
const STEP_ICONS: Record<Step, LucideIcon> = { sleep: Moon, mood: Smile, activities: Leaf, water: Droplets };
const STEP_NAMES: Record<Step, string> = { sleep: 'Sleep', mood: 'Mood', activities: 'Your day', water: 'Water' };

function Face({ emoji, label, chosen, disabled, onClick }: { emoji: string; label: string; chosen: boolean; disabled: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} aria-pressed={chosen}
      className={`group flex flex-col items-center gap-1.5 border-2 px-1 py-3 disabled:opacity-60 ${chosen ? 'border-brand bg-brand/10' : 'border-line bg-raised hover:border-brand'}`}>
      <span className="text-3xl transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:scale-110" aria-hidden="true">{emoji}</span>
      <span className="text-xs font-bold text-ink">{label}</span>
    </button>
  );
}

/** The whole day in four quick questions. Every answer can be skipped. */
export default function CheckIn({ score, onSaved }: { score: number | null; onSaved: () => void }) {
  const today = formatDate(new Date());
  const [date, setDate] = useState(today);
  const [step, setStep] = useState<Step | 'done' | null>(null);
  const checkIn = useCheckIn(date);
  const water = useWater();
  const { toast, say, complain, hush } = useToast();
  const [hours, setHours] = useState(7.5);
  const [picked, setPicked] = useState<Activity[]>([]);
  const question = useRef<HTMLDivElement>(null);

  // The tapped button is gone after each step, so keep the keyboard inside the box
  useEffect(() => { if (step) question.current?.focus(); }, [step]);

  const { day, busy } = checkIn;
  const waterDay = water.days.find(d => d.date === date);
  const waterMl = waterDay?.water_ml ?? 0;
  const done = stepsDone(day, waterMl);
  const when = date === today ? 'today' : 'yesterday';

  const open = (at: Step) => {
    setHours(day.sleep?.hours ?? checkIn.usual ?? 7.5);
    setPicked(day.activities);
    setStep(at);
  };

  const next = () => {
    hush();
    const following = ([...STEPS, 'done'] as const)[STEPS.indexOf(step as Step) + 1];
    if (following === 'done') onSaved();
    setStep(following);
  };

  const answer = async (saving: Promise<boolean>) => {
    if (await saving) next();
    else complain('Not saved. Please try again.');
  };

  const changedActivities = [...picked].sort().join() !== [...day.activities].sort().join();

  const close = async () => {
    if (step === 'activities' && changedActivities && !(await checkIn.saveActivities(picked))) {
      complain('Not saved. Please try again.');
      return;
    }
    setStep(null);
    if (step !== 'done') onSaved();
  };

  const drink = async (cup: Cup) => {
    const added = await water.drink(date, cup.type, cup.amount);
    if (!added) complain('Not saved. Please try again.');
    else say(`${cup.amount} ml added`, async () => { if (!(await water.change(date, d => removeDrink(d, added.id)))) complain('Not saved. Please try again.'); });
  };

  const goOn = () => {
    if (step === 'sleep' && day.sleep && hours !== day.sleep.hours) answer(checkIn.saveSleep(hours, day.sleep.quality));
    else if (step === 'activities' && changedActivities) answer(checkIn.saveActivities(picked));
    else next();
  };

  const answers: Record<Step, string | null> = {
    sleep: day.sleep && `${day.sleep.hours} h ${feelingFor(day.sleep.quality).emoji}`,
    mood: day.mood === null ? null : `${MOODS[day.mood - 1].emoji} ${MOODS[day.mood - 1].label}`,
    activities: day.activities.length ? day.activities.map(a => ACTIVITY_LABELS[a]).join(', ') : null,
    water: waterMl ? `${waterMl.toLocaleString()} ml` : null,
  };
  const firstOpen = STEPS.find(s => !done.has(s));

  return (
    <section className="card border-t-4 border-t-brand p-5 md:p-6" aria-label="Daily check-in">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl text-ink">Daily check-in</h2>
          <p className="text-sm text-muted">
            {!checkIn.ready ? 'Four quick taps.' : firstOpen ? `Four quick taps. ${done.size} of 4 done ${when}.` : `All done ${when}. Tap anything to change it.`}
          </p>
        </div>
        <div className="flex bg-raised p-1" role="group" aria-label="Day">
          {[today, addDays(today, -1)].map(d => (
            <button key={d} type="button" onClick={() => setDate(d)} aria-pressed={d === date}
              className={`px-3 py-1.5 text-sm font-extrabold ${d === date ? 'bg-brand text-black' : 'text-muted hover:text-ink'}`}>
              {d === today ? 'Today' : 'Yesterday'}
            </button>
          ))}
        </div>
      </div>

      {checkIn.error ? (
        <div role="alert" className="flex flex-wrap items-center gap-4">
          <p className="text-sm font-bold text-ink">Could not load your check-in.</p>
          <button type="button" onClick={checkIn.retry} className="btn-primary px-4 py-2 text-sm">Try again</button>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2 lg:grid-cols-[repeat(4,1fr)_auto]">
          {STEPS.map(s => {
            const Icon = done.has(s) ? Check : STEP_ICONS[s];
            return (
              <button key={s} type="button" onClick={() => open(s)} disabled={!checkIn.ready}
                className="group flex min-w-0 items-center gap-3 border border-line bg-raised p-3 text-left hover:border-brand hover:bg-line disabled:opacity-60">
                <span className={`flex h-10 w-10 flex-shrink-0 items-center justify-center transition-colors ${done.has(s) ? 'bg-brand text-black' : 'bg-surface text-brand'}`}><Icon size={18} /></span>
                <span className="min-w-0">
                  <span className="block text-xs font-bold text-muted">{STEP_NAMES[s]}</span>
                  <span className="block truncate text-sm font-extrabold text-ink">{answers[s] ?? 'Add'}</span>
                </span>
              </button>
            );
          })}
          {firstOpen && (
            <button type="button" onClick={() => open(firstOpen)} disabled={!checkIn.ready} className="btn-primary col-span-2 justify-center px-7 py-3 lg:col-span-1">
              {done.size ? 'Continue' : 'Start'}
            </button>
          )}
        </div>
      )}

      {step && (
        <Dialog title="Daily check-in" onClose={close}>
          <div className="mb-6 flex gap-1.5" role="img" aria-label={step === 'done' ? 'Finished' : `Question ${STEPS.indexOf(step) + 1} of 4`}>
            {STEPS.map((s, i) => (
              <span key={s} className="h-1.5 flex-1 overflow-hidden bg-raised">
                <span className="block h-full origin-left bg-brand transition-transform duration-500"
                  style={{ transform: `scaleX(${step === 'done' || i <= STEPS.indexOf(step) ? 1 : 0})` }} />
              </span>
            ))}
          </div>

          <div key={step} ref={question} tabIndex={-1} className="animate-fade-up focus:outline-none">
            {step === 'sleep' && (
              <>
                <h3 className="text-2xl text-ink">How did you sleep?</h3>
                <p className="mb-5 text-sm text-muted">{date === today ? 'Last night.' : 'The night that ended yesterday morning.'} Set the hours, then tap how it felt.</p>
                <div className="mb-5 flex items-center justify-center gap-6">
                  <button type="button" onClick={() => setHours(h => stepHours(h, -0.5))} aria-label="Half an hour less" className="flex h-12 w-12 items-center justify-center bg-raised text-ink hover:bg-brand hover:text-black"><Minus size={20} /></button>
                  <p className="w-32 text-center font-display text-6xl leading-none text-white" aria-live="polite">{hours}<span className="ml-1 text-2xl text-muted">h</span></p>
                  <button type="button" onClick={() => setHours(h => stepHours(h, 0.5))} aria-label="Half an hour more" className="flex h-12 w-12 items-center justify-center bg-raised text-ink hover:bg-brand hover:text-black"><Plus size={20} /></button>
                </div>
                <div className="grid grid-cols-5 gap-2">
                  {SLEEP_FEELINGS.map(f => (
                    <Face key={f.quality} {...f} disabled={busy} chosen={!!day.sleep && feelingFor(day.sleep.quality) === f}
                      onClick={() => answer(checkIn.saveSleep(hours, f.quality))} />
                  ))}
                </div>
              </>
            )}

            {step === 'mood' && (
              <>
                <h3 className="mb-5 text-2xl text-ink">{date === today ? 'How are you feeling?' : 'How did you feel yesterday?'}</h3>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-6">
                  {MOODS.map(m => <Face key={m.value} {...m} disabled={busy} chosen={day.mood === m.value} onClick={() => answer(checkIn.saveMood(m.value))} />)}
                </div>
              </>
            )}

            {step === 'activities' && (
              <>
                <h3 className="text-2xl text-ink">What was in your day?</h3>
                <p className="mb-4 text-sm text-muted">Tap all that fit. There are no wrong answers.</p>
                <div className="space-y-4">
                  {ACTIVITY_GROUPS.map(g => (
                    <div key={g.name} role="group" aria-label={g.name}>
                      <p className="mb-2 text-xs font-extrabold text-muted">{g.name}</p>
                      <div className="flex flex-wrap gap-2">
                        {g.items.map(({ id, label }) => {
                          const Icon = ACTIVITY_ICONS[id];
                          const chosen = picked.includes(id);
                          return (
                            <button key={id} type="button" aria-pressed={chosen}
                              onClick={() => setPicked(p => chosen ? p.filter(a => a !== id) : [...p, id])}
                              className={`flex items-center gap-2 border px-3 py-2 text-sm font-bold active:scale-95 ${chosen ? 'border-brand bg-brand text-black' : 'border-line bg-raised text-ink hover:border-brand'}`}>
                              <Icon size={16} />{label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}

            {step === 'water' && (
              <>
                <h3 className="text-2xl text-ink">How much did you drink?</h3>
                <p className="mb-5 text-sm text-muted"><span className="font-display text-3xl text-brand"><CountUp value={waterMl} /></span> of {(waterDay?.target_ml ?? water.goal).toLocaleString()} ml {when}</p>
                <CupButtons cups={water.cups} disabled={water.busy} onDrink={drink} />
                {waterDay && <div className="mt-4"><SafetyNote note={waterNote(waterDay, date === today ? new Date().toTimeString().slice(0, 5) : null)} /></div>}
              </>
            )}

            {step === 'done' && (
              <div className="py-2 text-center">
                <span className="mx-auto mb-5 flex h-20 w-20 items-center justify-center bg-brand text-black"><Check size={40} strokeWidth={3} /></span>
                <h3 className="text-3xl text-ink">{done.size ? 'Saved. Nice one.' : 'Nothing added, and that is fine'}</h3>
                <p className="mt-2 text-sm text-muted">{score === null ? 'Your Life Score starts once you log something.' : <>Your Life Score is <span className="font-extrabold text-brand">{score}</span> out of 100.</>}</p>
              </div>
            )}
          </div>

          <div className="mt-6 flex gap-2">
            {step !== 'done' && step !== 'sleep' && (
              <button type="button" onClick={() => (step === 'activities' && changedActivities ? checkIn.saveActivities(picked).then(ok => ok ? setStep('mood') : complain('Not saved. Please try again.')) : setStep(STEPS[STEPS.indexOf(step) - 1]))}
                disabled={busy} className="bg-raised px-6 py-3 text-sm font-extrabold text-ink hover:bg-line">Back</button>
            )}
            <button type="button" onClick={step === 'done' ? close : goOn} disabled={busy} className="btn-primary flex-1 justify-center py-3">
              {step === 'done' ? 'Close' : done.has(step) || (step === 'activities' && picked.length > 0) ? (step === 'water' ? 'Finish' : 'Next') : 'Skip'}
            </button>
          </div>
        </Dialog>
      )}
      {toast}
    </section>
  );
}
