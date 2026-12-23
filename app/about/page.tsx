import Link from 'next/link';
import Image from 'next/image';
import SiteNav from '@/components/landing/SiteNav';
import PageHero from '@/components/landing/PageHero';
import Footer from '@/components/landing/Footer';

const REPO = 'https://github.com/ihsansajid001-hub/Health_Tracker';

const facts = [
  { value: '5',   label: 'Health areas' },
  { value: '1',   label: 'Life Score' },
  { value: '7',   label: 'Days behind each score' },
  { value: '100', label: 'Highest score' },
];

const principles = [
  { title: 'It never guesses', text: 'If you did not log something, you see a dash. The app does not fill the gap with an invented number.' },
  { title: 'Your data is yours', text: 'Database rules keep your logs private to your account. Only what you post in the community is shown to other users.' },
  { title: 'Safety comes first', text: 'Exercises, workout programs, fasting and foods are checked against the health conditions and allergies you list.' },
];

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-night">
      <SiteNav />
      <PageHero title="One score for your" accent="whole day" text="LifeScore puts sleep, fitness, food, mood and water in one place, and turns them into one number you can follow." photo="1518611012118-696072aa579a" />

      {/* ── Facts bar ── */}
      <section className="bg-brand px-6 py-14 text-black">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-8">
          {facts.map(f => (
            <div key={f.label} className="reveal text-center">
              <div className="text-5xl lg:text-6xl font-display mb-2 tabular-nums">{f.value}</div>
              <div className="text-xs font-black uppercase tracking-widest">{f.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Why ── */}
      <section className="px-6 py-20 md:py-28 max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <p className="section-tag mb-5">The Idea</p>
            <h2 className="text-4xl lg:text-6xl font-display text-ink leading-none mb-6">
              Six Apps
              <span className="block text-brand">in One</span>
            </h2>
            <p className="text-xl text-white leading-relaxed mb-8 max-w-md">
              Most health apps do one thing well, so you need one for sleep, one for food and one for workouts. LifeScore brings them
              together and shows how your whole week adds up.
            </p>
            <Link href="/signup" className="btn-primary">
              Try It →
            </Link>
          </div>
          <div className="reveal zoom">
            <div className="cut-left relative aspect-[5/4] overflow-hidden">
              <Image src="https://images.unsplash.com/photo-1552196563-55cd4e45efb3?w=1200&q=80" alt="A woman resting on a yoga mat" fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
            </div>
          </div>
        </div>
      </section>

      {/* ── Principles and project ── */}
      <section className="px-6 pb-20 md:pb-28">
        <div className="max-w-7xl mx-auto">
          <p className="section-tag mb-4">How It Works</p>
          <h2 className="text-4xl md:text-5xl font-display text-ink mb-12">What It Is Built On</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            {principles.map(p => (
              <div key={p.title} className="reveal card p-8">
                <h3 className="text-xl text-ink mb-2">{p.title}</h3>
                <p className="text-muted leading-relaxed">{p.text}</p>
              </div>
            ))}
          </div>
          <div className="reveal border-l-4 border-brand bg-raised p-8 md:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h3 className="text-2xl text-white mb-2">An open source portfolio project</h3>
              <p className="text-muted max-w-xl">
                Built with Next.js, TypeScript and Supabase. The code, the scoring rules and the list of what is not finished yet are all on GitHub.
              </p>
            </div>
            <a href={REPO} target="_blank" rel="noopener noreferrer"
              className="btn-primary flex-shrink-0">
              See the code →
            </a>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
