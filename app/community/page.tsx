import Link from 'next/link';
import { Heart, MessageCircle, Target } from 'lucide-react';
import SiteNav from '@/components/landing/SiteNav';
import PageHero from '@/components/landing/PageHero';
import Footer from '@/components/landing/Footer';
import { CHALLENGES } from '@/services/challenges';

const features = [
  { icon: MessageCircle, title: 'Share posts', text: 'Write about a win, a question or something that helped you.' },
  { icon: Heart, title: 'Support others', text: 'Like posts from other members to cheer them on.' },
  { icon: Target, title: 'Take on challenges', text: 'Join one and your own logs move the progress bar.' },
];

export default function CommunityPage() {
  return (
    <main className="min-h-screen bg-night">
      <SiteNav />
      <PageHero title="Better" accent="together" text="A place to share progress and take on challenges. Posts are only visible to people with an account." photo="1607962837359-5e7e89f86776" />

      <section className="px-6 py-16 md:py-24 max-w-7xl mx-auto">

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 ">
          {features.map(f => (
            <div key={f.title} className="reveal card group p-7">
              <span className="hexagon mb-5 flex h-[60px] w-[68px] items-center justify-center bg-brand text-black transition-transform duration-500 group-hover:rotate-[60deg]">
                <f.icon size={26} className="transition-transform duration-500 group-hover:-rotate-[60deg]" />
              </span>
              <h2 className="text-2xl mb-1">{f.title}</h2>
              <p className="text-base text-muted">{f.text}</p>
            </div>
          ))}
        </div>

        <h2 className="text-3xl font-display text-ink mt-16 mb-6">Challenges you can join</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {CHALLENGES.map(c => (
            <div key={c.id} className="reveal card border-l-4 border-l-brand p-7">
              <h3 className="text-2xl">{c.title}</h3>
              <p className="text-base text-muted mt-1">{c.description} You have {c.days} days.</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap gap-3 mt-12">
          <Link href="/signup" className="btn-primary">Create a free account</Link>
          <Link href="/dashboard/community" className="btn-outline">I already have one</Link>
        </div>
      </section>

      <Footer />
    </main>
  );
}
