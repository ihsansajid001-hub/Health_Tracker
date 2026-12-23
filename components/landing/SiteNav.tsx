'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';
import { useAuth } from '@/components/providers/AuthProvider';
import Logo from './Logo';

const LINKS = [
  { label: 'Articles',  href: '/articles' },
  { label: 'Plans',     href: '/plans' },
  { label: 'Community', href: '/community' },
  { label: 'About',     href: '/about' },
  { label: 'Contact',   href: '/contact' },
];

export default function SiteNav() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const cta = user ? { label: 'Dashboard', href: '/dashboard' } : { label: 'Try For Free', href: '/signup' };

  return (
    <header className={`fixed inset-x-0 top-0 z-50 transition-colors duration-500 ${scrolled || open ? 'bg-black' : 'bg-gradient-to-b from-black/80 to-transparent'}`}>
      <div className={`mx-auto flex max-w-7xl items-center justify-between px-6 transition-all duration-500 ${scrolled ? 'h-16' : 'h-20 md:h-24'}`}>
        <Logo />

        <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
          {LINKS.map(l => (
            <Link key={l.href} href={l.href} aria-current={pathname === l.href ? 'page' : undefined}
              className="link-line text-lg font-extrabold text-white hover:text-brand">
              {l.label}
            </Link>
          ))}
          {!user && <Link href="/login" className="link-line text-lg font-extrabold text-white hover:text-brand">Log in</Link>}
          <Link href={cta.href} className="btn-primary">{cta.label}</Link>
        </nav>

        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-controls="mobile-menu" aria-label={open ? 'Close menu' : 'Open menu'}
          className="-mr-2 p-2 text-white hover:text-brand lg:hidden">
          {open ? <X size={28} /> : <Menu size={28} />}
        </button>
      </div>

      {/* Phone menu: the row height goes from 0 to full, so it opens smoothly */}
      <div id="mobile-menu" inert={!open}
        className={`grid bg-black transition-all duration-500 lg:hidden ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
        <nav aria-label="Phone" className="flex flex-col overflow-hidden px-6">
          {LINKS.map(l => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)}
              className={`border-b border-line py-4 font-display text-2xl uppercase tracking-wide hover:pl-2 hover:text-brand ${pathname === l.href ? 'text-brand' : 'text-white'}`}>
              {l.label}
            </Link>
          ))}
          {!user && <Link href="/login" onClick={() => setOpen(false)} className="py-4 font-display text-2xl uppercase tracking-wide text-white hover:text-brand">Log in</Link>}
          <Link href={cta.href} onClick={() => setOpen(false)} className="btn-primary my-6">{cta.label}</Link>
        </nav>
      </div>
    </header>
  );
}
