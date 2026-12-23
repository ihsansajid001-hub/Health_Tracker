import Link from 'next/link';
import Image from 'next/image';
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
    <main className="min-h-screen bg-white">

      {/* ── Minimal top nav ── */}
      <header className="flex items-center justify-between px-8 md:px-14 h-20 border-b border-gray-100">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
            <span className="text-white font-black text-sm">L</span>
          </div>
          <span className="text-xl font-black text-gray-900 tracking-tight">LifeScore</span>
        </Link>
        <Link href="/" className="text-sm font-bold text-gray-400 hover:text-gray-900 transition-colors">← Back to Home</Link>
      </header>

      {/* ── Hero ── */}
      <section className="px-8 md:px-14 py-20 md:py-28 max-w-7xl mx-auto">
        <p className="section-tag mb-5">// About</p>
        <h1 className="text-5xl md:text-8xl font-black text-gray-900 tracking-tighter leading-none mb-8">
          One Score
          <br />for Your
          <br /><span className="text-orange-500">Whole Day</span>
        </h1>
        <p className="text-xl text-gray-500 max-w-xl leading-relaxed">
          LifeScore puts sleep, fitness, food, mood and water in one place, and turns them into one number you can follow.
        </p>
      </section>

      {/* ── Facts bar ── */}
      <section className="bg-gray-900 px-8 md:px-14 py-14">
        <div className="max-w-7xl mx-auto grid grid-cols-2 lg:grid-cols-4 gap-8">
          {facts.map(f => (
            <div key={f.label} className="text-center">
              <div className="text-5xl lg:text-6xl font-black text-white mb-2 tabular-nums">{f.value}</div>
              <div className="text-xs font-black uppercase tracking-widest text-gray-400">{f.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── Why ── */}
      <section className="px-8 md:px-14 py-20 md:py-28 max-w-7xl mx-auto">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <div>
            <p className="section-tag mb-5">// The Idea</p>
            <h2 className="text-4xl lg:text-6xl font-black text-gray-900 tracking-tighter leading-none mb-6">
              Six Apps
              <br /><span className="text-orange-500">in One</span>
            </h2>
            <p className="text-lg text-gray-500 leading-relaxed mb-8 max-w-md">
              Most health apps do one thing well, so you need one for sleep, one for food and one for workouts. LifeScore brings them
              together and shows how your whole week adds up.
            </p>
            <Link href="/signup" className="btn-dark">
              Try It →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              'https://images.unsplash.com/photo-1506126613408-eca07ce68773?w=600&q=80',
              'https://images.unsplash.com/photo-1571019614242-c5c5dee9f50b?w=600&q=80',
              'https://images.unsplash.com/photo-1490645935967-10de6ba17061?w=600&q=80',
              'https://images.unsplash.com/photo-1544027993-37dbfe43562a?w=600&q=80',
            ].map((src, i) => (
              <div key={i} className={`rounded-2xl overflow-hidden ${i % 2 === 1 ? 'mt-8' : ''}`} style={{ height: 200 }}>
                <Image src={src} alt="" width={300} height={200} className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── Principles and project ── */}
      <section className="bg-gray-50 px-8 md:px-14 py-20 md:py-28">
        <div className="max-w-7xl mx-auto">
          <p className="section-tag mb-4">// How It Works</p>
          <h2 className="text-4xl md:text-5xl font-black text-gray-900 tracking-tighter mb-12">What It Is Built On</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
            {principles.map(p => (
              <div key={p.title} className="bg-white rounded-3xl p-8">
                <h3 className="text-xl font-black text-gray-900 mb-2">{p.title}</h3>
                <p className="text-gray-500 leading-relaxed">{p.text}</p>
              </div>
            ))}
          </div>
          <div className="bg-gray-900 rounded-3xl p-8 md:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div>
              <h3 className="text-2xl font-black text-white mb-2">An open source portfolio project</h3>
              <p className="text-gray-400 max-w-xl">
                Built with Next.js, TypeScript and Supabase. The code, the scoring rules and the list of what is not finished yet are all on GitHub.
              </p>
            </div>
            <a href={REPO} target="_blank" rel="noopener noreferrer"
              className="flex-shrink-0 text-center px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white font-black rounded-full text-sm transition-colors">
              See the code →
            </a>
          </div>
        </div>
      </section>

      <div className="px-3 md:px-4 lg:px-5 pb-5 bg-white">
        <div className="max-w-[1600px] mx-auto"><Footer /></div>
      </div>
    </main>
  );
}
