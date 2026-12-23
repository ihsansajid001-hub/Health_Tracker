import Link from 'next/link';
import SiteNav from '@/components/landing/SiteNav';
import Footer from '@/components/landing/Footer';

export default function TermsOfService() {
  return (
    <div className="min-h-screen bg-night">
      <SiteNav />

      <main className="max-w-4xl mx-auto px-6 pb-20 pt-36">
        <div className="mb-10">
          <p className="section-tag mb-3">Legal</p>
          <h1 className="text-5xl font-display text-ink mb-3">Terms of Service</h1>
          <p className="text-muted text-base">Last updated: <strong className="text-muted">January 1, 2025</strong></p>
        </div>

        <div className="space-y-8">
          <p className="text-muted leading-relaxed text-lg">
            Welcome to LifeScore. These Terms of Service govern your access to and use of LifeScore's website and services. By using the service, you agree to be bound by these Terms.
          </p>

          {/* Medical disclaimer — most important */}
          <div className="bg-brand/10 border-l-4 border-brand p-6">
            <h2 className="text-xl text-ink mb-2">⚠️ Medical Disclaimer</h2>
            <p className="text-ink leading-relaxed font-medium">
              LifeScore is NOT a medical service and does not provide medical advice. The service is for wellness tracking and informational purposes only. Always consult a qualified healthcare professional before making health-related decisions.
            </p>
          </div>

          {[
            {
              title: '1. Acceptance of Terms',
              content: 'By creating an account or using the service, you acknowledge that you have read, understood, and agree to be bound by these Terms and our Privacy Policy.',
            },
            {
              title: '2. Eligibility',
              content: 'You must be at least 13 years old to use the service. If you are under 18, you must have permission from a parent or guardian.',
            },
            {
              title: '3. User Accounts',
              content: 'You agree to provide accurate information, maintain the security of your password, accept responsibility for all activities under your account, and notify us immediately of any unauthorized use.',
            },
            {
              title: '4. Acceptable Use',
              content: 'You agree not to use the service for illegal purposes, violate others\' rights, upload malicious code, attempt unauthorized access, impersonate others, harass users, or use automated scraping tools.',
            },
            {
              title: '5. Intellectual Property',
              content: 'The service and its content are owned by LifeScore and protected by intellectual property laws. You retain ownership of content you submit, but grant us a license to use it in connection with the service.',
            },
            {
              title: '6. Subscription and Payments',
              content: 'Paid subscriptions automatically renew unless cancelled. You can cancel at any time. We reserve the right to change pricing with advance notice.',
            },
            {
              title: '7. Termination',
              content: 'We may terminate or suspend your account for breach of these Terms. You may delete your account at any time through the settings page.',
            },
            {
              title: '8. Limitation of Liability',
              content: 'To the maximum extent permitted by law, LifeScore shall not be liable for any indirect, incidental, special, or consequential damages resulting from your use of the service.',
            },
            {
              title: '9. Changes to Terms',
              content: 'We may update these Terms at any time. We will notify you by posting the new Terms on this page. Continued use of the service constitutes acceptance of the updated Terms.',
            },
            {
              title: '10. Governing Law',
              content: 'These Terms shall be governed by applicable law without regard to conflict of law provisions.',
            },
          ].map((section, i) => (
            <div key={i} className="border-b border-line pb-8">
              <h2 className="text-xl text-ink mb-3">{section.title}</h2>
              <p className="text-muted leading-relaxed">{section.content}</p>
            </div>
          ))}

          <div className="bg-brand/10 border border-brand/40 p-6">
            <h2 className="text-xl text-ink mb-3">Contact Us</h2>
            <p className="text-muted mb-3">If you have questions about these Terms:</p>
            <Link href="/contact" className="font-bold text-brand hover:text-white transition-colors">
              Go to the contact page
            </Link>
          </div>
        </div>

        <div className="mt-12 flex flex-col sm:flex-row gap-4">
          <Link href="/" className="btn-primary">
            Back to Home
          </Link>
          <Link href="/privacy" className="btn-outline">
            Privacy Policy
          </Link>
        </div>
      </main>
      <Footer />
    </div>
  );
}
