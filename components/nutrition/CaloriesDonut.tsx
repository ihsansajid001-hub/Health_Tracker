'use client';

interface Props {
  eaten: number;
  goal: number;
}

export default function CaloriesDonut({ eaten, goal }: Props) {
  const left = Math.max(0, goal - eaten);
  const pct = Math.min(1, eaten / goal);

  // SVG donut params
  const size = 160;
  const cx = size / 2;
  const cy = size / 2;
  const r = 60;
  const stroke = 14;
  const circumference = 2 * Math.PI * r;
  const dashOffset = circumference * (1 - pct);

  return (
    <div className="flex flex-col items-center">
      {/* Top stats */}
      <div className="flex justify-center w-full mb-4">
        <div className="text-center">
          <p className="text-xl font-black text-ink">{eaten.toLocaleString()}</p>
          <p className="text-xs text-muted font-semibold mt-0.5">kcal</p>
          <p className="text-[11px] text-muted">Eaten calories</p>
        </div>
      </div>

      {/* Donut */}
      <div className="relative" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          {/* Track */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke="#303030"
            strokeWidth={stroke}
          />
          {/* Progress */}
          <circle
            cx={cx} cy={cy} r={r}
            fill="none"
            stroke="#FDE800"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={dashOffset}
            style={{ transition: 'stroke-dashoffset 1.2s cubic-bezier(0.22, 1, 0.36, 1)' }}
          />
        </svg>

        {/* Center text */}
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <div className="w-8 h-8 bg-brand/10 rounded-full flex items-center justify-center mb-1">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#FDE800" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2" />
            </svg>
          </div>
          <p className="text-lg font-black text-ink leading-none">{left.toLocaleString()}</p>
          <p className="text-[11px] text-muted font-semibold mt-0.5">Calories left</p>
        </div>
      </div>

      {/* Goal label */}
      <p className="text-xs text-muted font-semibold mt-3">
        Goal: <span className="text-ink">{goal.toLocaleString()} kcal</span>
      </p>
    </div>
  );
}
