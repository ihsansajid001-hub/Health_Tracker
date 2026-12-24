'use client';

import { useState, useEffect } from 'react';
import DashboardLayout from '@/components/dashboard/DashboardLayout';
import { Settings, User, Shield, Bell, HeartPulse, Save, CheckCircle } from 'lucide-react';
import WaterReminders from '@/components/hydration/WaterReminders';
import CheckInReminder from '@/components/settings/CheckInReminder';
import InstallApp from '@/components/settings/InstallApp';
import HideNumbers from '@/components/settings/HideNumbers';
import PrivacyData from '@/components/settings/PrivacyData';
import HealthConditions from '@/components/safety/HealthConditions';
import { supabase } from '@/lib/supabase/client';
import { calculateBMI, calculateBMR, calculateMaintenanceCalories } from '@/lib/utils/calculations';

interface UserProfile { username: string; full_name: string; age: number; gender: 'male' | 'female' | 'other'; height: number; weight: number; target_weight: number; activity_level: string; primary_goal: string; units_system: string; daily_calorie_goal: number; daily_water_goal: number; }

const settingsTabs = [
  { id: 'profile', label: 'Profile', icon: User },
  { id: 'health', label: 'Health & allergies', icon: HeartPulse },
  { id: 'app', label: 'App & reminders', icon: Bell },
  { id: 'privacy', label: 'Privacy & data', icon: Shield },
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
      // Health conditions and hidden numbers are saved by their own tab, so this older copy must not overwrite them.
      const { medical_conditions: _, hide_numbers: __, ...fields } = profile as UserProfile & { medical_conditions?: string[]; hide_numbers?: boolean };
      const bmr = calculateBMR(profile);
      const tdee = calculateMaintenanceCalories(bmr, profile.activity_level);
      const { error } = await supabase.from('user_profiles').update({ ...fields, bmi: calculateBMI(profile.weight, profile.height), bmr, tdee, updated_at: new Date().toISOString() }).eq('user_id', user.id);
      if (error) throw error;
      setMessage('Profile updated successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch { setMessage('Error updating profile. Please try again.'); }
    finally { setSaving(false); }
  };

  const inputClass = "w-full px-4 py-3 bg-raised border border-line focus:ring-2 focus:ring-brand focus:border-brand text-ink outline-none text-sm";

  if (loading) {
    return (
      <DashboardLayout>
        <div className="max-w-4xl mx-auto animate-pulse space-y-6">
          <div className="h-32 bg-raised" />
          <div className="h-96 bg-raised" />
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="max-w-4xl mx-auto space-y-6 stagger">

        {/* Page header */}
        <div className="card border-l-4 border-l-brand p-6 md:p-8">
          <div className="relative z-10 flex items-center gap-5">
            <div className="w-14 h-14 bg-brand flex items-center justify-center">
              <Settings size={28} className="text-black" />
            </div>
            <div>
              <p className="text-[11px] font-black uppercase tracking-widest text-muted mb-1">Dashboard</p>
              <h1 className="text-4xl md:text-5xl font-display">Settings</h1>
              <p className="text-muted text-sm mt-1">Manage your account and preferences</p>
            </div>
          </div>
        </div>

        {/* Success message */}
        {message && (
          <div className="p-4 bg-brand/10 border border-brand/40 flex items-center gap-3">
            <CheckCircle size={18} className="text-brand flex-shrink-0" />
            <span className="text-sm font-bold text-brand">{message}</span>
          </div>
        )}

        <div className="bg-surface border border-line overflow-hidden">
          {/* Tab nav */}
          <div className="scrollbar-hide flex border-b border-line overflow-x-auto">
            {settingsTabs.map(t => (
              <button key={t.id} onClick={() => setActiveTab(t.id)}
                className={`flex items-center flex-shrink-0 gap-2 px-6 py-4 text-sm font-bold whitespace-nowrap border-b-2 transition-all ${
                  activeTab === t.id
                    ? 'border-brand text-brand'
                    : 'border-transparent text-muted hover:text-ink'
                }`}>
                <t.icon size={16} />
                {t.label}
              </button>
            ))}
          </div>

          <div className="p-5 md:p-8">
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
                    <div key={f.key} className={/weight|calorie/.test(f.key) ? 'body-number' : ''}>
                      <label className="block text-sm font-bold text-ink mb-2">{f.label}</label>
                      <input type={f.type} step={f.step} value={(profile as any)[f.key] || ''} onChange={e => setProfile({ ...profile, [f.key]: f.type === 'number' ? parseFloat(e.target.value) : e.target.value })} className={inputClass} />
                    </div>
                  ))}
                  <div>
                    <label className="block text-sm font-bold text-ink mb-2">Gender</label>
                    <select value={profile.gender} onChange={e => setProfile({ ...profile, gender: e.target.value as UserProfile['gender'] })} className={inputClass}>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-sm font-bold text-ink mb-2">Activity Level</label>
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
                    className="flex items-center gap-2 px-7 py-3 bg-brand hover:bg-brand-dark text-black font-black transition-all disabled:opacity-50">
                    <Save size={16} />
                    {saving ? 'Saving…' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}

            {activeTab === 'health' && <><HideNumbers /><HealthConditions /></>}

            {activeTab === 'app' && <div className="space-y-5"><InstallApp /><CheckInReminder /><WaterReminders /></div>}
            {activeTab === 'privacy' && <PrivacyData />}

          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
