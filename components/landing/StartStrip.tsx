import Link from 'next/link';
import { ChevronRight } from 'lucide-react';

/** Black arrows drawn on the yellow strip. */
function Arrows({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 400 400" preserveAspectRatio="none" aria-hidden="true" className={`absolute inset-y-0 hidden h-full w-[26%] md:block ${className}`}>
      {[-120, -52, 16, 84, 152, 220].map(x => (
        <polygon key={x} points={`${x},0 ${x + 34},0 ${x + 134},200 ${x + 34},400 ${x},400 ${x + 100},200`} />
      ))}
    </svg>
  );
}

export default function StartStrip({ title, accent, end = '' }: { title: string; accent: string; end?: string }) {
  return (
    <section className="relative overflow-clip bg-brand px-6 py-20 text-black md:py-32">
      <Arrows className="left-0" />
      <Arrows className="right-0 -scale-x-100" />
      <div className="reveal relative mx-auto max-w-xl text-center">
        {/* Red on yellow is hard to read when small, so it is only used at heading size */}
        <h2 className="mb-6 text-4xl md:text-5xl">{title} <span className="text-[#C9300C]">{accent}</span>{end}</h2>
        <Link href="/signup" className="group flex items-center justify-between border-4 border-black bg-white px-6 py-4 text-left text-lg font-bold text-black hover:bg-black hover:text-white">
          Create your free account
          <ChevronRight className="transition-transform group-hover:translate-x-2" />
        </Link>
      </div>
    </section>
  );
}
