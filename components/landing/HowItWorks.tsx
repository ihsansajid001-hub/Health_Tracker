const STEPS = [
  { title: 'Create your profile', text: 'Tell the app your goals, and any allergies or health conditions it should watch for.' },
  { title: 'Log your day',        text: 'Add your sleep, workouts, meals, mood and water. Most entries take a few taps.' },
  { title: 'See your score',      text: 'Your last seven days become one Life Score from 0 to 100, with a score for each area.' },
  { title: 'Know what to fix',    text: 'Simple tips show which area is holding you back, so you know where to start.' },
];

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="relative scroll-mt-16 overflow-clip bg-black px-6 py-20 md:py-28">
      {/* Large faint letter behind the text */}
      <span aria-hidden="true" className="pointer-events-none absolute -left-10 top-1/2 -translate-y-1/2 -skew-x-12 select-none font-display text-[42rem] leading-none text-[#151515]">L</span>
      <div className="relative mx-auto max-w-7xl">
        <h2 className="reveal text-center text-4xl md:text-5xl">How it works
          <span className="mx-auto mt-4 block h-1 w-32 bg-brand" />
        </h2>
        <ol className="mt-16 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title} className="reveal group relative border-l-4 border-t-4 border-brand bg-surface p-7 transition-colors duration-500 hover:bg-brand">
              <span className="font-display text-7xl leading-none text-brand transition-colors duration-500 group-hover:text-black">{i + 1}</span>
              <h3 className="mt-5 text-2xl transition-colors duration-500 group-hover:text-black">{s.title}</h3>
              <p className="mt-2 text-lg leading-snug text-muted transition-colors duration-500 group-hover:text-black">{s.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
