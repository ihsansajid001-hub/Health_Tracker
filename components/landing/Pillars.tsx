import { Apple, Brain, Droplet, Dumbbell, Moon } from 'lucide-react';

const PILLARS = [
  { icon: Moon,     title: 'Sleep',   text: 'Log your night in about ten seconds and see your hours and quality.' },
  { icon: Dumbbell, title: 'Fitness', text: 'Follow workout programs and count your active minutes.' },
  { icon: Apple,    title: 'Food',    text: 'Search foods or scan a barcode, with alerts for your allergies.' },
  { icon: Brain,    title: 'Mind',    text: 'Check in with your mood, write a journal and breathe.' },
  { icon: Droplet,  title: 'Water',   text: 'Tap a glass to log it and reach your daily goal.' },
];

export default function Pillars() {
  return (
    <section id="features" className="bg-black px-6 py-16 md:py-20">
      <div className="mx-auto flex max-w-7xl flex-wrap justify-center gap-x-10 gap-y-10">
        {PILLARS.map(p => (
          <div key={p.title} className="reveal group flex w-full gap-4 sm:w-[44%] lg:w-[30%]">
            <span className="hexagon flex h-[74px] w-[84px] flex-shrink-0 items-center justify-center bg-brand text-black transition-transform duration-500 group-hover:rotate-[60deg]">
              <p.icon size={32} strokeWidth={2.2} className="transition-transform duration-500 group-hover:-rotate-[60deg]" />
            </span>
            <div>
              <h2 className="text-3xl transition-colors group-hover:text-brand">{p.title}</h2>
              <p className="mt-1 text-lg leading-snug text-white">{p.text}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
