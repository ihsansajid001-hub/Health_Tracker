import Image from 'next/image';
import Link from 'next/link';

const FEATURES = [
  {
    accent: 'Move more', title: 'Workouts that respect your body',
    text: 'Pick a program and follow it exercise by exercise, with a rest timer between sets. Moves that do not suit the health conditions you list are left out.',
    cta: 'Start Training', href: '/signup',
    image: 'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=1200&q=80', alt: 'A coach helping a man through push-ups',
  },
  {
    accent: 'Eat well', title: 'Know what is on your plate',
    text: 'Search thousands of foods, scan a packet or plan a whole week of meals. Your calories and protein add up as you go.',
    cta: 'Track Your Food', href: '/signup',
    image: 'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=1200&q=80', alt: 'A bowl of vegetables, egg and avocado',
  },
  {
    accent: 'Slow down', title: 'Rest is part of the plan',
    text: 'Calming sounds, guided meditation, breathing exercises and a private journal are there for the end of a long day.',
    cta: 'Find Your Calm', href: '/signup',
    image: 'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=1200&q=80', alt: 'A person meditating at sunset',
  },
];

export default function Features() {
  return (
    <section className="space-y-20 bg-black px-6 py-16 md:space-y-28 md:py-24">
      {FEATURES.map((f, i) => {
        const photoRight = i % 2 === 1;
        return (
          <div key={f.accent} className="mx-auto grid max-w-7xl items-center gap-10 md:grid-cols-2 md:gap-16">
            <div className={`reveal zoom ${photoRight ? 'md:order-2' : ''}`}>
              <div className={`relative aspect-[5/4] overflow-hidden ${photoRight ? 'cut-left' : 'cut-right'}`}>
                <Image src={f.image} alt={f.alt} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />
              </div>
            </div>
            <div className="reveal">
              <h2 className="text-4xl leading-[1.05] md:text-5xl">
                <span className="block text-brand">{f.accent}</span>{f.title}
              </h2>
              <p className="mt-6 max-w-lg text-xl leading-relaxed text-white">{f.text}</p>
              <Link href={f.href} className="btn-primary mt-8 text-lg">{f.cta}</Link>
            </div>
          </div>
        );
      })}
    </section>
  );
}
