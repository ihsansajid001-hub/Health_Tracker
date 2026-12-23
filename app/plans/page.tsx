import Link from 'next/link';
import SiteNav from '@/components/landing/SiteNav';
import PageHero from '@/components/landing/PageHero';
import Footer from '@/components/landing/Footer';

const plans = [
  {
    name: 'Free', price: '$0', period: 'forever',
    desc: 'Perfect for getting started with wellness tracking.',
    features: ['Basic Life Score tracking', 'Sleep & hydration logs', 'Community access', '7-day history'],
    cta: 'Get Started', href: '/signup', highlight: false,
  },
  {
    name: 'Pro', price: '$9', period: 'per month',
    desc: 'For serious wellness enthusiasts who want full insights.',
    features: ['Everything in Free', 'AI-powered insights', 'Unlimited history', 'Advanced analytics', 'Nutrition barcode scanner', 'Meditation library', 'Priority support'],
    cta: 'Start Free Trial', href: '/signup', highlight: true,
  },
  {
    name: 'Team', price: '$29', period: 'per month',
    desc: 'For teams and organizations focused on collective wellness.',
    features: ['Everything in Pro', 'Up to 10 members', 'Team analytics dashboard', 'Custom challenges', 'Dedicated support'],
    cta: 'Contact Us', href: '/contact', highlight: false,
  },
];

export default function PlansPage() {
  return (
    <main className="min-h-screen bg-night">
      <SiteNav />
      <PageHero title="Simple, clear" accent="pricing" text="Start free, upgrade when you're ready. No hidden fees." photo="1540497077202-7c8a3999166f" />

      {/* Plans */}
      <section className="px-6 py-20 md:py-28">
        <div className="max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-5">
          {plans.map((plan, i) => (
            <div key={i} className={`reveal p-8 flex flex-col ${
              plan.highlight
                ? 'border-2 border-brand bg-surface md:-my-4 md:py-12'
                : 'card'
            }`}>
              {plan.highlight && (
                <span className="inline-flex items-center px-3 py-1 bg-brand text-black text-xs font-black uppercase tracking-widest mb-4 w-fit">
                  Most Popular
                </span>
              )}
              <h3 className={`text-3xl mb-1`}>{plan.name}</h3>
              <div className="flex items-end gap-1 mb-2">
                <span className={`text-5xl font-display tabular-nums`}>{plan.price}</span>
                <span className={`text-sm font-semibold mb-2 text-muted`}>/{plan.period}</span>
              </div>
              <p className={`text-sm mb-6 text-muted`}>{plan.desc}</p>
              <ul className="space-y-3 flex-1 mb-8">
                {plan.features.map((f, j) => (
                  <li key={j} className="flex items-center gap-3 text-sm">
                    <div className="w-5 h-5 flex items-center justify-center flex-shrink-0 bg-brand">
                      <svg className="w-3 h-3 text-black" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
                      </svg>
                    </div>
                    <span className="text-base text-white">{f}</span>
                  </li>
                ))}
              </ul>
              <Link href={plan.href}
                className={plan.highlight ? 'btn-primary' : 'btn-outline'}>
                {plan.cta}
              </Link>
            </div>
          ))}
        </div>
      </section>

      <Footer />
    </main>
  );
}
