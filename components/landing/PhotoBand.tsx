import Image from 'next/image';
import Link from 'next/link';

export default function PhotoBand() {
  return (
    <section className="zoom relative overflow-clip bg-black px-6 py-28 md:py-44">
      <Image src="https://images.unsplash.com/photo-1607962837359-5e7e89f86776?w=1800&q=80" alt="A group exercising outdoors" fill sizes="100vw" className="object-cover" />
      <div className="absolute inset-0 bg-gradient-to-r from-black/90 via-black/60 to-black/20" />
      <div className="reveal relative mx-auto max-w-7xl">
        <h2 className="max-w-2xl text-4xl leading-[1.05] md:text-6xl"><span className="text-brand">Stronger</span> together</h2>
        <p className="mt-5 max-w-lg text-xl leading-relaxed text-white">Share your wins, cheer for others and join a challenge. Your own logs move the progress bar.</p>
        <div className="mt-9 flex flex-col gap-4 sm:flex-row">
          <Link href="/community" className="btn-primary text-lg">See The Challenges</Link>
          <Link href="/about" className="btn-outline text-lg">About LifeScore</Link>
        </div>
      </div>
    </section>
  );
}
