import Image from 'next/image';

export default function OpenSource() {
  return (
    <section className="relative overflow-clip bg-brand-pale px-6 py-20 text-black md:py-28">
      <div className="absolute inset-y-0 right-0 hidden w-1/2 [mask-image:linear-gradient(to_right,transparent,#000_70%)] md:block">
        <Image src="https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?w=1200&q=80" alt="" fill sizes="50vw" className="object-cover mix-blend-multiply grayscale" />
      </div>
      <div className="reveal relative mx-auto max-w-7xl">
        <h2 className="text-4xl md:text-5xl">Free and open source</h2>
        <p className="mt-3 max-w-md text-xl leading-relaxed">No guessed numbers. If you did not log something, you see a dash, and you can read every scoring rule in the code.</p>
        <a href="https://github.com/ihsansajid001-hub/Health_Tracker" target="_blank" rel="noopener noreferrer"
          className="mt-8 inline-block border-4 border-flame px-8 py-3.5 text-lg font-extrabold hover:bg-flame">
          See The Code
        </a>
      </div>
    </section>
  );
}
