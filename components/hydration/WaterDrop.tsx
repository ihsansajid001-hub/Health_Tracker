import CountUp from '@/components/ui/CountUp';

const DROP = 'M100 6 C100 6 22 92 22 146 C22 190 57 224 100 224 C143 224 178 190 178 146 C178 92 100 6 100 6Z';
const TOP = 14;
const BOTTOM = 224;
// One wave is 100 wide, so sliding by 100 repeats without a jump
const wave = (height: number) => `M-100 0 ${Array.from({ length: 5 }, () => `q25 -${height} 50 0 t50 0`).join(' ')} V260 H-100Z`;

/** A drop that fills up as you drink. */
export default function WaterDrop({ current, target }: { current: number; target: number }) {
  const part = target > 0 ? Math.min(current / target, 1) : 0;
  const level = BOTTOM - part * (BOTTOM - TOP);

  return (
    <div className="flex flex-col items-center">
      <svg viewBox="0 0 200 232" className="h-60 w-auto" role="img" aria-label={`${Math.round(part * 100)}% of your goal`}>
        <defs><clipPath id="water-drop"><path d={DROP} /></clipPath></defs>
        <path d={DROP} fill="#262626" />
        <g clipPath="url(#water-drop)">
          <g className="water-level" style={{ transform: `translateY(${part === 0 ? 250 : level}px)` }}>
            <path d={wave(9)} fill="#8f8300" className="water-wave water-wave-back" />
            <path d={wave(7)} fill="#fde800" className="water-wave" />
          </g>
        </g>
        <path d={DROP} fill="none" stroke="#4a4a4a" strokeWidth="3" />
        <path d="M52 146 C52 122 64 100 76 84" fill="none" stroke="#fff" strokeOpacity="0.5" strokeWidth="6" strokeLinecap="round" />
      </svg>
      <p className="mt-3 font-display text-6xl leading-none text-white"><CountUp value={current} /></p>
      <p className="mt-1 text-sm font-bold text-muted">of {target.toLocaleString()} ml</p>
    </div>
  );
}
