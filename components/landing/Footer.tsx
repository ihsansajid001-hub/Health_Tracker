import Link from 'next/link';
import Logo from './Logo';

const COLUMNS = [
  [['Articles', '/articles'], ['Plans', '/plans'], ['Community', '/community']],
  [['About', '/about'], ['Contact', '/contact'], ['Log in', '/login']],
  [['Privacy', '/privacy'], ['Terms', '/terms']],
];

export default function Footer() {
  return (
    <footer className="relative overflow-clip bg-black">
      <div className="mx-auto grid max-w-7xl gap-12 px-6 py-14 lg:grid-cols-[1.1fr_1.5fr_1.3fr] lg:py-16">
        <div>
          <Logo />
          <p className="mt-5 max-w-xs text-muted">Sleep, fitness, food, mood and water in one score. Not a medical service.</p>
        </div>

        <nav aria-label="Footer" className="grid grid-cols-3 gap-6">
          {COLUMNS.map((links, i) => (
            <ul key={i} className="space-y-4">
              {links.map(([label, href]) => (
                <li key={href}><Link href={href} className="link-line font-extrabold text-white hover:text-brand">{label}</Link></li>
              ))}
            </ul>
          ))}
        </nav>

        {/* Slanted yellow panel that runs to the edge of the screen */}
        <div className="relative -mx-6 -mb-14 px-6 py-12 text-black lg:m-0 lg:py-0 lg:pl-16">
          <div aria-hidden="true" className="absolute inset-0 bg-brand lg:-bottom-16 lg:-top-16 lg:left-0 lg:right-[-50vw] lg:[clip-path:polygon(3.5rem_0,100%_0,100%_100%,0_100%)]" />
          <div className="relative">
            <h2 className="text-3xl">Start today</h2>
            <p className="mb-6 mt-1 text-lg">It is free, and no card is needed.</p>
            <Link href="/signup" className="btn-dark">Create Account</Link>
          </div>
        </div>
      </div>
      <p className="relative border-t border-line bg-black px-6 py-5 text-center text-sm text-muted">© {new Date().getFullYear()} LifeScore</p>
    </footer>
  );
}
