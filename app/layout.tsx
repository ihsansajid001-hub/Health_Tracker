import type { Metadata, Viewport } from 'next';
import { Nunito_Sans, Squada_One } from 'next/font/google';
import './globals.css';
import AppStart from '@/components/providers/AppStart';
import { AuthProvider } from '@/components/providers/AuthProvider';

const body = Nunito_Sans({
  subsets: ['latin'],
  variable: '--font-body',
});

const display = Squada_One({
  subsets: ['latin'],
  variable: '--font-display',
  weight: '400',
});

export const viewport: Viewport = { themeColor: '#000000', viewportFit: 'cover' };

export const metadata: Metadata = {
  title: 'LifeScore - AI-Powered Wellness Platform',
  description: 'Track your complete wellness journey with AI-powered insights for mental health, fitness, nutrition, sleep, and hydration.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${body.variable} ${display.variable}`}>
        <AppStart />
        <AuthProvider>
          {children}
        </AuthProvider>
      </body>
    </html>
  );
}
