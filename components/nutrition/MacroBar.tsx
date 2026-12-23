'use client';

interface Props {
  label: string;
  value: number;
  goal: number;
  unit: string;
  color: string;
}

export default function MacroBar({ label, value, goal, unit, color }: Props) {
  const displayPct = Math.min(100, Math.round((value / goal) * 100));

  return (
    <div>
      <div className="flex items-center justify-between mb-1.5">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${color}`} />
          <span className="text-sm font-semibold text-ink">{label}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-sm font-black text-ink">
            {value}{unit}
          </span>
          <span className="text-xs font-bold text-muted bg-raised px-2 py-0.5">
            {displayPct}%
          </span>
        </div>
      </div>
      <div className="h-2 bg-raised overflow-hidden">
        <div
          className={`h-full transition-all duration-700 ${color}`}
          style={{ width: `${displayPct}%` }}
        />
      </div>
      <p className="text-[11px] text-muted mt-1 text-right">
        {value}{unit} / {goal}{unit}
      </p>
    </div>
  );
}
