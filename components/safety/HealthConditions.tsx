'use client';

import { useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase/client';

const CONDITIONS = [
  { value: 'hypertension', label: 'High blood pressure' },
  { value: 'heart_disease', label: 'Heart disease' },
  { value: 'diabetes', label: 'Diabetes' },
  { value: 'asthma', label: 'Asthma' },
  { value: 'pregnancy', label: 'Pregnant' },
  { value: 'breastfeeding', label: 'Breastfeeding' },
  { value: 'eating_disorder_history', label: 'Eating disorder, now or before' },
  { value: 'herniated_disc', label: 'Back injury' },
  { value: 'neck_injury', label: 'Neck injury' },
  { value: 'shoulder_injury', label: 'Shoulder injury' },
  { value: 'knee_injury', label: 'Knee injury' },
  { value: 'osteoporosis', label: 'Osteoporosis' },
];

// These match the names checked in lib/api/openfoodfacts.ts.
const ALLERGIES = [
  { value: 'dairy', label: 'Milk' },
  { value: 'eggs', label: 'Eggs' },
  { value: 'peanuts', label: 'Peanuts' },
  { value: 'nuts', label: 'Tree nuts' },
  { value: 'gluten', label: 'Gluten' },
  { value: 'soy', label: 'Soy' },
  { value: 'fish', label: 'Fish' },
  { value: 'shellfish', label: 'Shellfish' },
  { value: 'sesame', label: 'Sesame' },
];

function Choices({ title, options, selected, onChange }: {
  title: string; options: { value: string; label: string }[]; selected: string[]; onChange: (next: string[]) => void;
}) {
  return (
    <fieldset>
      <legend className="text-sm font-bold text-gray-700 mb-3">{title}</legend>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
        {options.map(o => (
          <label key={o.value} className="flex items-center gap-2.5 p-3 bg-gray-50 border border-gray-200 rounded-xl text-sm font-semibold text-gray-700 cursor-pointer has-[:checked]:border-orange-400 has-[:checked]:bg-orange-50">
            <input type="checkbox" className="accent-orange-500" checked={selected.includes(o.value)}
              onChange={e => onChange(e.target.checked ? [...selected, o.value] : selected.filter(v => v !== o.value))} />
            {o.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export default function HealthConditions() {
  const [conditions, setConditions] = useState<string[] | null>(null);
  const [allergies, setAllergies] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    (async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const [profile, nutrition] = await Promise.all([
        supabase.from('user_profiles').select('medical_conditions').eq('user_id', user.id).maybeSingle(),
        supabase.from('nutrition_settings').select('allergies').eq('user_id', user.id).maybeSingle(),
      ]);
      // Never show an empty form after a failed load: saving it would wipe the real answers.
      if (profile.error || nutrition.error) { setMessage('Could not load your answers. Please refresh the page.'); return; }
      setAllergies(nutrition.data?.allergies ?? []);
      setConditions(profile.data?.medical_conditions ?? []);
    })();
  }, []);

  const save = async () => {
    setSaving(true);
    setMessage('');
    const { data: { user } } = await supabase.auth.getUser();
    const results = user ? await Promise.all([
      supabase.from('user_profiles').update({ medical_conditions: conditions }).eq('user_id', user.id),
      supabase.from('nutrition_settings').upsert({ user_id: user.id, allergies }, { onConflict: 'user_id' }),
    ]) : [];
    setMessage(user && results.every(r => !r.error) ? 'Saved.' : 'Not saved. Please try again.');
    setSaving(false);
  };

  return (
    <div className="space-y-7">
      <p className="text-sm text-gray-600 leading-relaxed">
        Pick anything that applies to you. The exercise library then blocks unsuitable exercises, and food search warns
        you about listed allergens. Only your account can read this.
      </p>
      {conditions && (
        <>
          <Choices title="Health conditions" options={CONDITIONS} selected={conditions} onChange={setConditions} />
          <Choices title="Food allergies" options={ALLERGIES} selected={allergies} onChange={setAllergies} />
          <p className="text-xs text-gray-500">
            These checks can miss things. Always read the food label, and ask your doctor before starting to exercise.
          </p>
          <button onClick={save} disabled={saving}
            className="px-7 py-3 bg-orange-500 hover:bg-orange-600 text-white font-black rounded-2xl transition-colors disabled:opacity-50">
            {saving ? 'Saving…' : 'Save'}
          </button>
        </>
      )}
      {message && <p role="status" className="text-sm font-bold text-gray-700">{message}</p>}
    </div>
  );
}
