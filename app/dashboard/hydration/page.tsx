'use client';

import { useState } from 'react';
import { Droplet, Plus, Settings2, Trash2, X } from 'lucide-react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import GoalStats from '@/components/dashboard/GoalStats';
import CupButtons, { DrinkIcon } from '@/components/hydration/CupButtons';
import SafetyNote from '@/components/safety/SafetyNote';
import WaterDrop from '@/components/hydration/WaterDrop';
import WaterReminders from '@/components/hydration/WaterReminders';
import DayStrip from '@/components/ui/DayStrip';
import Dialog from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/Toast';
import { waterNote } from '@/lib/safety/kindLimits';
import { useWater } from '@/lib/useWater';
import { formatDate } from '@/lib/utils/calculations';
import { DRINK_TYPES, MAX_DRINK_ML, addDrink, editDrink, isValidAmount, removeDrink, type Drink, type DrinkType } from '@/lib/water';

const field = 'mt-1.5 w-full border border-line bg-raised px-3 py-2.5 text-base font-bold text-ink focus:outline-none focus:ring-2 focus:ring-brand';
const capital = (word: string) => word.charAt(0).toUpperCase() + word.slice(1);

export default function HydrationPage() {
  const water = useWater();
  const { toast, say } = useToast();
  const today = formatDate(new Date());
  const [day, setDay] = useState(today);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Drink | null>(null);
  const [managing, setManaging] = useState(false);

  const shown = water.days.find(d => d.date === day);
  const drinks = shown?.drinks ?? [];
  const total = shown?.water_ml ?? 0;
  const goal = shown?.target_ml ?? water.goal;
  const unlisted = total - drinks.reduce((sum, d) => sum + d.amount, 0);

  const add = async (type: DrinkType, amount: number) => {
    const drink = await water.drink(day, type, amount);
    if (!drink) return;
    setAdding(false);
    say(`${amount} ml of ${type} added`, () => water.change(day, d => removeDrink(d, drink.id)));
  };

  const remove = async (drink: Drink) => {
    if (!(await water.change(day, d => removeDrink(d, drink.id)))) return;
    setEditing(null);
    say(`${drink.amount} ml of ${drink.type} deleted`, () => water.change(day, d => addDrink(d, drink)));
  };

  const save = async (drink: Drink) => {
    const before = drinks.find(d => d.id === drink.id)!;
    if (!(await water.change(day, d => editDrink(d, drink.id, drink)))) return;
    setEditing(null);
    say('Drink changed', () => water.change(day, d => editDrink(d, drink.id, before)));
  };

  return (
    <DashboardLayout>
      <div className="stagger space-y-5">
        <div>
          <h1 className="text-4xl md:text-5xl font-display text-ink">Hydration</h1>
          <p className="mt-0.5 text-sm text-muted">One tap logs a drink. Forgot one? Pick the day and add it.</p>
        </div>

        {water.error && <p role="alert" className="border-l-4 border-l-red-500 bg-raised px-4 py-3 text-sm font-bold text-ink">{water.error}</p>}

        {shown && <SafetyNote note={waterNote(shown, day === today ? new Date().toTimeString().slice(0, 5) : null)} />}

        <DayStrip day={day} onChange={setDay} logged={new Set(water.days.filter(d => d.water_ml > 0).map(d => d.date))} />

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
          <div className="card flex flex-col border-t-4 border-t-brand p-5">
            <WaterDrop current={total} target={goal} />
            <p className="mb-6 mt-2 text-center text-sm font-bold text-muted">
              {total >= goal ? 'You reached your goal' : `${(goal - total).toLocaleString()} ml to go`}
            </p>
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-lg text-ink">Your cups</h2>
              <button onClick={() => setManaging(!managing)} aria-pressed={managing} className="flex items-center gap-1.5 p-1 text-sm font-bold text-muted hover:text-brand">
                <Settings2 size={15} /> {managing ? 'Done' : 'Edit'}
              </button>
            </div>
            {managing ? (
              <ul className="space-y-2">
                {water.cups.map(cup => (
                  <li key={cup.id} className="flex items-center gap-3 border border-line bg-raised py-1 pl-3 text-sm font-bold text-ink">
                    <DrinkIcon type={cup.type} /> <span className="min-w-0 flex-1 truncate">{cup.name}, {cup.amount} ml</span>
                    <button onClick={() => water.saveCups(water.cups.filter(c => c.id !== cup.id))} aria-label={`Remove ${cup.name}`} className="p-2.5 text-muted hover:text-red-400"><X size={16} /></button>
                  </li>
                ))}
              </ul>
            ) : <CupButtons cups={water.cups} disabled={water.busy} onDrink={cup => add(cup.type, cup.amount)} />}
            <button onClick={() => setAdding(true)} className="mt-3 flex items-center justify-center gap-2 bg-brand py-3 text-sm font-extrabold text-black">
              <Plus size={16} /> Another amount
            </button>
          </div>

          <div className="flex min-w-0 flex-col gap-5 lg:col-span-2">
            <GoalStats
              title="Water Intake"
              rows={water.days.map(d => ({ date: d.date, value: d.water_ml, goal: d.target_ml }))}
              format={ml => `${Math.round(ml).toLocaleString()} ml`}
              milestones={['Hydration Starter', 'Consistent Sipper', 'Hydration Hero', 'Water Champion', 'Hydration Master', 'Legend']}
            />
          </div>
        </div>

        <div className="card p-5 md:p-6">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-2xl text-ink">Drinks</h2>
            <span className="text-sm font-bold text-muted">{drinks.length} {drinks.length === 1 ? 'drink' : 'drinks'}</span>
          </div>
          {drinks.length === 0 && unlisted === 0 && (
            <div className="py-8 text-center">
              <Droplet className="mx-auto mb-3 h-10 w-10 text-faint" />
              <p className="text-sm font-semibold text-muted">No drinks logged on this day yet</p>
            </div>
          )}
          {drinks.map(drink => (
            <div key={drink.id} className="animate-fade-in flex items-center border-t border-line">
              <button onClick={() => setEditing(drink)} aria-label={`Edit ${drink.amount} ml of ${drink.type}`} className="flex min-w-0 flex-1 items-center gap-4 py-3 text-left hover:text-brand">
                <span className="text-brand"><DrinkIcon type={drink.type} size={20} /></span>
                <span className="flex-1 font-bold capitalize">{drink.type}<span className="ml-3 text-sm font-semibold text-muted">{drink.time}</span></span>
                <span className="font-display text-xl">{drink.amount} ml</span>
              </button>
              <button onClick={() => remove(drink)} aria-label={`Delete ${drink.amount} ml of ${drink.type}`} className="p-3 text-muted hover:text-red-400"><Trash2 size={16} /></button>
            </div>
          ))}
          {unlisted > 0 && <p className="border-t border-line pt-3 text-sm text-muted">Another {unlisted.toLocaleString()} ml was logged earlier without separate drinks.</p>}
        </div>

        <WaterReminders />
      </div>

      {adding && <DrinkForm title="Another amount" busy={water.busy} onClose={() => setAdding(false)} onSave={d => add(d.type, d.amount)}
        onKeep={(name, type, amount) => water.saveCups([...water.cups, { id: crypto.randomUUID(), name, type, amount }])} />}
      {editing && <DrinkForm title="Edit drink" drink={editing} busy={water.busy} onClose={() => setEditing(null)} onSave={d => save({ ...editing, ...d })} />}
      {toast}
    </DashboardLayout>
  );
}

interface FormProps {
  title: string;
  drink?: Drink;
  busy: boolean;
  onClose: () => void;
  onSave: (drink: Omit<Drink, 'id'>) => void;
  onKeep?: (name: string, type: DrinkType, amount: number) => Promise<boolean>;
}

function DrinkForm({ title, drink, busy, onClose, onSave, onKeep }: FormProps) {
  const [type, setType] = useState<DrinkType>(drink?.type ?? 'water');
  const [amount, setAmount] = useState(String(drink?.amount ?? ''));
  const [time, setTime] = useState(drink?.time ?? '');
  const [cupName, setCupName] = useState('');
  const valid = isValidAmount(Number(amount)) && (!drink || time !== '');

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid || busy) return;
    if (cupName.trim() && onKeep && !(await onKeep(cupName.trim(), type, Number(amount)))) return;
    onSave({ type, amount: Number(amount), time });
  };

  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={submit} className="space-y-5">
        <div className="grid grid-cols-5 gap-2" role="group" aria-label="Kind of drink">
          {DRINK_TYPES.map(t => (
            <button key={t} type="button" onClick={() => setType(t)} aria-pressed={type === t}
              className={`flex flex-col items-center gap-1.5 py-3 text-xs font-extrabold ${type === t ? 'bg-brand text-black' : 'bg-raised text-ink hover:bg-line'}`}>
              <DrinkIcon type={t} /> {capital(t)}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-bold text-muted">Amount in ml
            <input type="number" inputMode="numeric" min="1" max={MAX_DRINK_ML} step="1" value={amount} autoFocus={!drink} onChange={e => setAmount(e.target.value)} className={field} />
          </label>
          {drink ? (
            <label className="block text-sm font-bold text-muted">Time
              <input type="time" value={time} onChange={e => setTime(e.target.value)} className={field} />
            </label>
          ) : (
            <label className="block text-sm font-bold text-muted">Keep as a cup? (optional)
              <input value={cupName} maxLength={24} placeholder="Name it, like Gym bottle" onChange={e => setCupName(e.target.value)} className={field} />
            </label>
          )}
        </div>
        <button type="submit" disabled={!valid || busy} className="w-full bg-brand py-3 font-extrabold text-black disabled:opacity-40">{drink ? 'Save' : 'Add drink'}</button>
      </form>
    </Dialog>
  );
}
