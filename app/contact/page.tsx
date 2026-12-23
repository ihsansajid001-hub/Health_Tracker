import Link from 'next/link';
import { MessageSquare, Eye, HeartPulse } from 'lucide-react';
import SiteNav from '@/components/landing/SiteNav';
import PageHero from '@/components/landing/PageHero';
import Footer from '@/components/landing/Footer';

const ISSUES = 'https://github.com/ihsansajid001-hub/Health_Tracker/issues';

const inp = "w-full px-4 py-3.5 bg-raised border border-line focus:outline-none focus:border-brand focus:ring-1 focus:ring-brand text-ink text-sm font-medium transition-all";

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-night">
      <SiteNav />
      <PageHero title="Get in" accent="touch" text="Have a question or feedback? We'd love to hear from you." photo="1544027993-37dbfe43562a" />

      {/* Contact grid */}
      <section className="px-6 py-20 md:py-28">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-8">

          {/* Form */}
          <div className="reveal card p-8">
            <p className="section-tag mb-3">Message Us</p>
            <h2 className="text-3xl font-display text-ink mb-3">Write to us on GitHub</h2>
            <p className="text-base text-muted mb-6">
              The button opens GitHub with your message filled in. You need a free GitHub account, and you press the final button there.
            </p>
            {/* GitHub reads "title" and "body" from the address and fills in its own form. */}
            <form action={`${ISSUES}/new`} method="get" target="_blank" className="space-y-5">
              <div>
                <label htmlFor="title" className="block text-xs font-black uppercase tracking-widest text-muted mb-2">Subject</label>
                <input id="title" name="title" type="text" maxLength={120} placeholder="How can we help?" required className={inp} />
              </div>
              <div>
                <label htmlFor="body" className="block text-xs font-black uppercase tracking-widest text-muted mb-2">Message</label>
                <textarea id="body" name="body" rows={6} maxLength={1500} placeholder="A question, an idea or something that went wrong…" required className={`${inp} resize-none`} />
              </div>
              <p className="text-xs font-semibold text-warn bg-warn/10 p-3">Messages are public. Please leave out health details and other private information.</p>
              <button type="submit"
                className="w-full py-4 bg-brand hover:bg-brand-dark text-black font-black transition-all">
                Continue on GitHub →
              </button>
            </form>
          </div>

          {/* Info */}
          <div className="space-y-5">
            <div className="reveal card p-8">
              <p className="section-tag mb-3">Info</p>
              <h2 className="text-3xl font-display text-ink mb-6">Good to know</h2>
              <div className="space-y-5">
                {[
                  { icon: MessageSquare, label: 'Questions and problems', value: 'See what others have asked', href: ISSUES, accent: 'bg-brand/10 text-brand' },
                  { icon: Eye,           label: 'Privacy',                value: 'Everything on GitHub can be read by anyone', href: null, accent: 'bg-raised text-muted' },
                  { icon: HeartPulse,    label: 'Medical help',           value: 'We cannot give medical advice. In an emergency, call your local emergency number.', href: null, accent: 'bg-brand/10 text-brand' },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4">
                    <div className={`w-11 h-11 ${item.accent} flex items-center justify-center flex-shrink-0`}>
                      <item.icon size={18} />
                    </div>
                    <div>
                      <h3 className="text-ink text-lg mb-0.5">{item.label}</h3>
                      {item.href ? (
                        <a href={item.href} className="text-sm text-brand hover:text-white font-semibold transition-colors">{item.value}</a>
                      ) : (
                        <p className="text-base text-muted">{item.value}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* FAQ CTA */}
            <div className="reveal border-l-4 border-brand bg-raised p-8">
              <div >
                <h3 className="text-2xl mb-3">Looking for quick answers?</h3>
                <p className="text-muted text-base mb-6">Check out our plans page for pricing and feature questions.</p>
                <Link href="/plans" className="btn-primary">
                  View Plans →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
