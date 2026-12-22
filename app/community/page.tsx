import Link from 'next/link';
import { Heart, MessageCircle, Target } from 'lucide-react';
import Footer from '@/components/landing/Footer';
import { CHALLENGES } from '@/services/challenges';

const features = [
  { icon: MessageCircle, title: 'Share posts', text: 'Write about a win, a question or something that helped you.' },
  { icon: Heart, title: 'Support others', text: 'Like posts from other members to cheer them on.' },
  { icon: Target, title: 'Take on challenges', text: 'Join one and your own logs move the progress bar.' },
];

export default function CommunityPage() {
  return (
    <main className="min-h-screen bg-white">

      <header className="flex items-center justify-between px-8 md:px-14 h-20 border-b border-gray-100">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
            <span className="text-white font-black text-sm">L</span>
          </div>
          <span className="text-xl font-black text-gray-900 tracking-tight">LifeScore</span>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/" className="text-sm font-bold text-gray-400 hover:text-gray-900 transition-colors">← Back to Home</Link>
          <Link href="/signup" className="btn-orange">Join Free</Link>
        </div>
      </header>

      <section className="px-8 md:px-14 py-16 md:py-24 max-w-7xl mx-auto">
        <p className="section-tag mb-5">// Community</p>
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <h1 className="text-5xl md:text-8xl font-black text-gray-900 tracking-tighter leading-none">
            Wellness
            <br /><span className="text-orange-500">Community</span>
          </h1>
          <p className="text-lg text-gray-500 max-w-sm md:mb-2">
            A place to share progress and take on challenges. Posts are only visible to people with an account.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 mt-14">
          {features.map(f => (
            <div key={f.title} className="card p-6">
              <f.icon size={22} className="text-orange-500 mb-4" />
              <h2 className="font-black text-gray-900 mb-1">{f.title}</h2>
              <p className="text-sm text-gray-500">{f.text}</p>
            </div>
          ))}
        </div>

        <h2 className="text-3xl font-black text-gray-900 tracking-tight mt-16 mb-6">Challenges you can join</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {CHALLENGES.map(c => (
            <div key={c.id} className="p-6 bg-gray-50 border border-gray-100 rounded-3xl">
              <h3 className="font-black text-gray-900">{c.title}</h3>
              <p className="text-sm text-gray-500 mt-1">{c.description} You have {c.days} days.</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 mt-12">
          <Link href="/signup" className="btn-orange">Create a free account</Link>
          <Link href="/dashboard/community" className="px-6 py-3 rounded-full border border-gray-200 font-bold text-sm text-gray-700 hover:border-gray-400 transition-colors">I already have one</Link>
        </div>
      </section>

      <div className="px-3 md:px-4 lg:px-5 pb-5">
        <div className="max-w-[1600px] mx-auto"><Footer /></div>
      </div>
    </main>
  );
}
