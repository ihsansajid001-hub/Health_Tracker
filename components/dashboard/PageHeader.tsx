/**
 * Reusable ambient page header for all dashboard sub-pages.
 * Uses orange/black palette with a subtle glow effect.
 */
import { LucideIcon } from 'lucide-react';

interface Tab { id: string; label: string; icon: LucideIcon; }

interface Props {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  tabs: Tab[];
  activeTab: string;
  onTabChange: (id: string) => void;
}

export default function PageHeader({ title, subtitle, icon: Icon, tabs, activeTab, onTabChange }: Props) {
  return (
    <div className="space-y-4">
      {/* Header banner */}
      <div className="relative bg-raised p-7 text-white overflow-hidden">
        {/* Ambient glow */}
        <div className="absolute top-0 right-0 w-64 h-64 bg-brand/15 rounded-full blur-3xl translate-x-1/3 -translate-y-1/3 pointer-events-none" />
        <div className="absolute bottom-0 left-1/2 w-48 h-48 bg-brand/8 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 flex items-center gap-5">
          <div className="w-14 h-14 bg-brand/20 border border-brand/30 flex items-center justify-center flex-shrink-0">
            <Icon size={26} className="text-brand" />
          </div>
          <div>
            <p className="section-tag text-muted mb-1">Dashboard</p>
            <h1 className="text-4xl md:text-5xl font-display">{title}</h1>
            <p className="text-muted text-sm mt-0.5">{subtitle}</p>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {tabs.map(t => {
          const active = activeTab === t.id;
          return (
            <button key={t.id} onClick={() => onTabChange(t.id)}
              className={`flex items-center gap-2 px-5 py-2.5 font-bold text-sm whitespace-nowrap transition-all ${
                active
                  ? 'bg-brand text-black'
                  : 'bg-surface border border-line text-muted hover:border-brand/40 hover:text-brand'
              }`}>
              <t.icon size={14} />
              {t.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
