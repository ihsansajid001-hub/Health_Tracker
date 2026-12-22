'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Settings, User, Shield, HeartPulse, Save, CheckCircle } from 'lucide-react';
import HealthConditions from '@/components/safety/HealthConditions';
import { supabase } from '@/lib/supabase/client';
import { calculateBMI, calculateBMR, calculateMaintenanceCalories } from '@/lib/utils/calculations';

interface UserProfile { username: string; full_name: string; age: number; gender: 'male' | 'female' | 'other'; height: number; weight: number; target_weight: number; activity_level: string; primary_goal: string; units_system: string; daily_calorie_goal: number; daily_water_goal: number; }

const settingsTabs = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'health', label: 'Health & allergies', icon: HeartPulse },
  { id: 'privacy', label: 'Privacy', icon: Shield },
];

export default function SettingsPage() {
  const [activeTab, setActiveTab] = useState('profile');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => { fetchUserData(); }, []);

  const fetchUserData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from('user_profiles').select('*').eq('user_id', user.id).single();
      if (data) setProfile(data);
    } catch {} finally { setLoading(false); }
  };

  const handleProfileUpdate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      // Health conditions are saved by their own tab, so this older copy must not overwrite them.
      const { medical_conditions: _, ...fields } = profile as UserProfile & { medical_conditions?: string[] };
      const bmr = calculateBMR(profile);
      const tdee = calculateMaintenanceCalories(bmr, profile.activity_level);
      const { error } = await supabase.from('user_profiles').update({ ...fields, bmi: calculateBMI(profile.weight, profile.height), bmr, tdee, updated_at: new Date().toISOString() }).eq('user_id', user.id);
      if (error) throw error;
      setMessage('Profile updated successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch { setMessage('Error updating profile. Please try again.'); }
    finally { setSaving(false); }
  };

  const inputClass = "w-full px-4 py-3 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl focus:ring-2 focus:ring-orange-500 focus:border-orange-500 text-gray-900 dark:text-white outline-none text-sm";

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl mx-auto animate-pulse space-y-6">
          <div className="h-32 bg-gray-100 dark:bg-gray-800 rounded-3xl" />
          <div className="h-96 bg-gray-100 dark:bg-gray-800 rounded-3xl" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6 animate-fade-in">

        {/* Page header */}
        <div className="bg-gray-800 dark:bg-gray-700 rounded-3xl p-8 text-white relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-gray-700 dark:bg-gray-600 rounded-full blur-3xl opacity-40 translate-x-1/3 -translate-y-1/3 pointer-events-none" />
          <div className="relative z-10 flex items-center gap-5">
            <div className="w-14 h-14 bg-white/15 rounded-2xl flex items-center justify-center">
              <Settings size={28} className="text-white" />
            </div>
            <div>
              <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">// Dashboard</p>
              <h1 className="text-3xl font-black">Settings</h1>
              <p className="text-gray-400 text-sm mt-1">Manage your account and preferences</p>
            </div>
          </div>
        </div>

        {/* Success message */}
        {message && (
          <div className="p-4 bg-orange-50 dark:bg-orange-900/20 border border-orange-200 dark:border-orange-800 rounded-2xl flex items-center gap-3">
            <CheckCircle size={18} className="text-orange-500 flex-shrink-0" />
            <span className="text-sm font-bold text-orange-600 dark:text-orange-400">{message}</span>
          </div>
        )}

        <div className="bg-white dark:bg-gray-900 rounded-3xl shadow-sm border border-gray-100 dark:border-gray-800 overflow-hidden">
          {/* Tab nav */}
          <div className="flex border-b border-gray-100 dark:border-gray-800 overflow-x-auto">
            {settingsTabs.map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                className={`flex items-center gap-2 px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-all ${
                  activeTab === t.id
                    ? 'border-orange-500 text-orange-500 dark:text-orange-400'
                    : 'border-transparent text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-300'
                }`}>
                <t.icon size={16} />
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-8">
            {activeTab === 'profile' && profile && (
              <form onSubmit={handleProfileUpdate} className="space-y-5">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {[
                    { label: 'Username', key: 'username', type: 'text' },
                    { label: 'Full Name', key: 'full_name', type: 'text' },
                    { label: 'Age', key: 'age', type: 'number' },
                    { label: 'Height (cm)', key: 'height', type: 'number' },
                    { label: 'Weight (kg)', key: 'weight', type: 'number', step: '0.1' },
                    { label: 'Target Weight (kg)', key: 'target_weight', type: 'number', step: '0.1' },
                    { label: 'Daily Calorie Goal', key: 'daily_calorie_goal', type: 'number' },
                    { label: 'Daily Water Goal (ml)', key: 'daily_water_goal', type: 'number' },
                  ].map(f => (
                    <div key={f.key}>
                      <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">{f.label}</label>
                      <input type={f.type} step={f.step} value={(profile as any)[f.key] || ''} onChange={e => setProfile({ ...profile, [f.key]: f.type === 'number' ? parseFloat(e.target.value) : e.target.value })} className={inputClass} />
                    </div>
                  ))}
                  <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Gender</label>
                    <select value={profile.gender} onChange={e => setProfile({ ...profile, gender: e.target.value as UserProfile['gender'] })} className={inputClass}>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-gray-700 dark:text-gray-300 mb-2">Activity Level</label>
                    <select value={profile.activity_level} onChange={e => setProfile({ ...profile, activity_level: e.target.value })} className={inputClass}>
                      <option value="sedentary">Sedentary</option>
                      <option value="light">Light Activity</option>
                      <option value="moderate">Moderate Activity</option>
                      <option value="active">Active</option>
                      <option value="very_active">Very Active</option>
                    </select>
                  </div>
                </div>
                <div className="flex justify-end pt-2">
                  <button type="submit" disabled={saving}
                    className="flex items-center gap-2 px-7 py-3 bg-orange-500 hover:bg-orange-600 text-white font-black rounded-2xl transition-all shadow-lg shadow-orange-500/25 hover:-translate-y-0.5 disabled:opacity-50">
                    <Save size={16} />
                    {saving ? 'Saving…' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}

            {activeTab === 'health' && <HealthConditions />}

            {activeTab === 'privacy' && (
              <div>
                <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 dark:text-gray-500 mb-4">// Privacy</p>
                <div className="p-5 bg-gray-50 dark:bg-gray-800 rounded-2xl">
                  <p className="text-sm text-gray-600 dark:text-gray-400 leading-relaxed">Only your account can read your logs. If AI reports are set up, pressing “Create report” on the Analytics page sends your scores, streak, average sleep and workout minutes to Groq. Your name, notes and journal are never sent.</p>
                </div>
              </div>
            )}

          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
