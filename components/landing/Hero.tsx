'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useAuth } from '@/components/providers/AuthProvider';

const PHOTOS = [
  'https://images.unsplash.com/photo-1552196563-55cd4e45efb3?w=1000&q=80',
  'https://images.unsplash.com/photo-1526506118085-60ce8714f8c5?w=1000&q=80',
  'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?w=1000&q=80',
];

export default function Hero() {
  const { user } = useAuth();

  return (
    <section className="relative flex min-h-[100svh] items-center justify-center overflow-hidden bg-black">
      {/* Three photos side by side; phones show the middle one */}
      <div className="absolute inset-0 grid grid-cols-1 md:grid-cols-3">
        {PHOTOS.map((src, i) => (
          <div key={src} className={`relative overflow-hidden ${i === 1 ? '' : 'hidden md:block'}`}>
            <Image src={src} alt="" fill priority sizes="(min-width: 768px) 34vw, 100vw" className="slow-zoom object-cover" />
          </div>
        ))}
      </div>
      <div className="absolute inset-0 bg-black/60" />

      <div className="relative px-6 pb-16 pt-28 text-center">
        <h1 className="animate-fade-up mx-auto max-w-4xl text-5xl leading-[1.02] text-white sm:text-6xl md:text-8xl">
          Your complete wellness journey
        </h1>
        <p className="animate-fade-up mx-auto mt-6 max-w-3xl text-balance text-xl leading-snug text-white [animation-delay:120ms] md:text-[1.7rem]">
          Sleep, fitness, food, mood and water in one honest score
        </p>
        <div className="animate-fade-up mt-10 flex flex-col justify-center gap-4 [animation-delay:240ms] sm:flex-row">
          <Link href={user ? '/dashboard' : '/signup'} className="btn-primary text-lg">{user ? 'Go to Dashboard' : 'Get Started Free'}</Link>
          <Link href="#how-it-works" className="btn-primary text-lg">See How It Works</Link>
        </div>
      </div>
    </section>
  );
}
