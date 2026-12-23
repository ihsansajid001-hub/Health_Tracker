import Link from 'next/link';
import { MessageSquare, Eye, HeartPulse } from 'lucide-react';
import Footer from '@/components/landing/Footer';

const ISSUES = 'https://github.com/ihsansajid001-hub/Health_Tracker/issues';

const inp = "w-full px-4 py-3.5 bg-gray-50 border border-gray-100 rounded-2xl focus:outline-none focus:ring-2 focus:ring-orange-400 focus:border-orange-400 text-gray-900 text-sm font-medium transition-all";

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-white">

      <header className="flex items-center justify-between px-8 md:px-14 h-20 border-b border-gray-100">
        <Link href="/" className="flex items-center gap-2 group">
          <div className="w-8 h-8 bg-orange-500 rounded-lg flex items-center justify-center group-hover:scale-105 transition-transform">
            <span className="text-white font-black text-sm">L</span>
          </div>
          <span className="text-xl font-black text-gray-900 tracking-tight">LifeScore</span>
        </Link>
        <Link href="/" className="text-sm font-bold text-gray-400 hover:text-gray-900 transition-colors">← Back to Home</Link>
      </header>

      {/* Hero */}
      <section className="px-8 md:px-14 py-20 md:py-28 max-w-7xl mx-auto">
        <p className="section-tag mb-5">// Contact</p>
        <h1 className="text-6xl md:text-8xl font-black text-gray-900 tracking-tighter leading-none mb-6">
          Get in
          <br /><span className="text-orange-500">Touch</span>
        </h1>
        <p className="text-xl text-gray-400 max-w-md">Have a question or feedback? We'd love to hear from you.</p>
      </section>

      {/* Contact grid */}
      <section className="px-8 md:px-14 pb-20 md:pb-28">
        <div className="max-w-6xl mx-auto grid md:grid-cols-2 gap-8">

          {/* Form */}
          <div className="card p-8">
            <p className="section-tag mb-3">// Message Us</p>
            <h2 className="text-3xl font-black text-gray-900 tracking-tight mb-3">Write to us on GitHub</h2>
            <p className="text-sm text-gray-500 mb-6">
              The button opens GitHub with your message filled in. You need a free GitHub account, and you press the final button there.
            </p>
            {/* GitHub reads "title" and "body" from the address and fills in its own form. */}
            <form action={`${ISSUES}/new`} method="get" target="_blank" className="space-y-5">
              <div>
                <label htmlFor="title" className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Subject</label>
                <input id="title" name="title" type="text" maxLength={120} placeholder="How can we help?" required className={inp} />
              </div>
              <div>
                <label htmlFor="body" className="block text-xs font-black uppercase tracking-widest text-gray-500 mb-2">Message</label>
                <textarea id="body" name="body" rows={6} maxLength={1500} placeholder="A question, an idea or something that went wrong…" required className={`${inp} resize-none`} />
              </div>
              <p className="text-xs font-semibold text-amber-700 bg-amber-50 rounded-xl p-3">Messages are public. Please leave out health details and other private information.</p>
              <button type="submit"
                className="w-full py-4 bg-gray-900 hover:bg-gray-700 text-white font-black rounded-full transition-all shadow-lg hover:-translate-y-0.5">
                Continue on GitHub →
              </button>
            </form>
          </div>

          {/* Info */}
          <div className="space-y-5">
            <div className="card p-8">
              <p className="section-tag mb-3">// Info</p>
              <h2 className="text-3xl font-black text-gray-900 tracking-tight mb-6">Good to know</h2>
              <div className="space-y-5">
                {[
                  { icon: MessageSquare, label: 'Questions and problems', value: 'See what others have asked', href: ISSUES, accent: 'bg-orange-50 text-orange-500' },
                  { icon: Eye,           label: 'Privacy',                value: 'Everything on GitHub can be read by anyone', href: null, accent: 'bg-gray-50 text-gray-500' },
                  { icon: HeartPulse,    label: 'Medical help',           value: 'We cannot give medical advice. In an emergency, call your local emergency number.', href: null, accent: 'bg-orange-50 text-orange-400' },
                ].map((item, i) => (
                  <div key={i} className="flex items-start gap-4">
                    <div className={`w-11 h-11 ${item.accent} rounded-2xl flex items-center justify-center flex-shrink-0`}>
                      <item.icon size={18} />
                    </div>
                    <div>
                      <h3 className="font-black text-gray-900 text-sm mb-0.5">{item.label}</h3>
                      {item.href ? (
                        <a href={item.href} className="text-sm text-orange-500 hover:text-orange-600 font-semibold transition-colors">{item.value}</a>
                      ) : (
                        <p className="text-sm text-gray-400">{item.value}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* FAQ CTA */}
            <div className="bg-gray-900 rounded-3xl p-8 text-white relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-orange-500/20 rounded-full blur-2xl translate-x-1/2 -translate-y-1/2 pointer-events-none" />
              <div className="relative z-10">
                <h3 className="text-2xl font-black mb-3 tracking-tight">Looking for quick answers?</h3>
                <p className="text-white/50 text-sm mb-6">Check out our plans page for pricing and feature questions.</p>
                <Link href="/plans" className="inline-flex items-center gap-2 px-6 py-3 bg-orange-500 hover:bg-orange-600 text-white font-black rounded-full text-sm transition-colors">
                  View Plans →
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      <div className="px-3 md:px-4 lg:px-5 pb-5 bg-white">
        <div className="max-w-[1600px] mx-auto"><Footer /></div>
      </div>
    </main>
  );
}
