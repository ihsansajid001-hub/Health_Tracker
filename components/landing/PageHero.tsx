import Image from 'next/image';

interface Props {
  title: string;
  accent: string;
  text: string;
  /** Unsplash photo id, the part after "photo-" */
  photo: string;
}

/** The photo banner at the top of every public page except the home page. */
export default function PageHero({ title, accent, text, photo }: Props) {
  return (
    <section className="relative flex min-h-[62svh] items-end overflow-hidden bg-black px-6 pb-14 pt-36 md:pb-20">
      <Image src={`https://images.unsplash.com/photo-${photo}?w=1800&q=80`} alt="" fill priority sizes="100vw" className="slow-zoom object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black via-black/65 to-black/40" />
      <div className="relative mx-auto w-full max-w-7xl">
        <h1 className="animate-fade-up max-w-4xl text-5xl leading-[1.02] sm:text-6xl md:text-8xl">
          {title} <span className="text-brand">{accent}</span>
        </h1>
        <p className="animate-fade-up mt-5 max-w-2xl text-xl leading-relaxed text-white [animation-delay:120ms]">{text}</p>
      </div>
    </section>
  );
}
