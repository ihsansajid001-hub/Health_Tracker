import Link from 'next/link';
import SiteNav from '@/components/landing/SiteNav';
import Footer from '@/components/landing/Footer';

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-night">
      <SiteNav />

      <main className="max-w-4xl mx-auto px-6 pb-20 pt-36">
        <div className="mb-10">
          <p className="section-tag mb-3">Legal</p>
          <h1 className="text-5xl font-display text-ink mb-3">Privacy Policy</h1>
          <p className="text-muted text-base">Last updated: <strong className="text-muted">January 1, 2025</strong></p>
        </div>

        <div className="prose prose-gray max-w-none space-y-8">
          <p className="text-muted leading-relaxed text-lg">
            At LifeScore, we take your privacy seriously. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our wellness tracking platform.
          </p>

          {[
            {
              title: '1. Information We Collect',
              content: `We collect information you provide directly: name, email address, username, password, profile information (age, gender, height, weight), and health data (sleep, fitness, nutrition, mental health metrics). We also automatically collect device information, usage data, and cookies when you access our platform.`,
            },
            {
              title: '2. How We Use Your Information',
              content: `We use your information to provide and improve our services, generate personalized wellness insights, track your progress and calculate your LifeScore, send updates with your consent, respond to support requests, and comply with legal obligations.`,
            },
            {
              title: '3. How We Share Your Information',
              content: `We do not sell your personal information. We may share information with service providers who perform services on our behalf, when required by law, in connection with a business transfer, or as anonymized aggregated data for research.`,
            },
            {
              title: '4. Data Security',
              content: `We implement encryption in transit and at rest, regular security assessments, access controls, and secure data storage. However, no method of transmission over the Internet is 100% secure.`,
            },
            {
              title: '5. Your Privacy Rights',
              content: `You have the right to access, correct, delete, and export your personal data. You may also opt out of marketing communications and withdraw consent at any time. To exercise these rights, use the contact page.`,
            },
            {
              title: '6. Cookies',
              content: `We use cookies and similar tracking technologies. You can instruct your browser to refuse all cookies, though some features may not function properly without them.`,
            },
            {
              title: "7. Children's Privacy",
              content: `Our service is not intended for children under 13. We do not knowingly collect personal information from children under 13. If you believe your child has provided us with information, please contact us immediately.`,
            },
            {
              title: '8. Changes to This Policy',
              content: `We may update this Privacy Policy from time to time. We will notify you of changes by posting the new policy on this page and updating the date above. Continued use of the service constitutes acceptance.`,
            },
          ].map((section, i) => (
            <div key={i} className="border-b border-line pb-8">
              <h2 className="text-xl text-ink mb-3">{section.title}</h2>
              <p className="text-muted leading-relaxed">{section.content}</p>
            </div>
          ))}

          <div className="bg-brand/10 border border-brand/40 p-6">
            <h2 className="text-xl text-ink mb-3">Contact Us</h2>
            <p className="text-muted mb-3">If you have questions about this Privacy Policy:</p>
            <Link href="/contact" className="font-bold text-brand hover:text-white transition-colors">
              Go to the contact page
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row gap-4">
          <Link href="/" className="btn-primary">
            Back to Home
          </Link>
          <Link href="/terms" className="btn-outline">
            Terms of Service
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
