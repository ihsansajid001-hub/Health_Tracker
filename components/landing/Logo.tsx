import Link from 'next/link';

export default function Logo({ className = '' }: { className?: string }) {
  return (
    <Link href="/" aria-label="LifeScore home" className={`group inline-flex items-center gap-2.5 ${className}`}>
      <span className="flex h-9 w-8 -skew-x-12 items-center justify-center bg-brand font-display text-2xl leading-none text-black transition-transform group-hover:skew-x-0">
        <span className="skew-x-12 transition-transform group-hover:skew-x-0">L</span>
      </span>
      <span className="font-display text-2xl uppercase italic tracking-wider text-white">LifeScore</span>
    </Link>
  );
}
