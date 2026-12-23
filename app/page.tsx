import SiteNav from '@/components/landing/SiteNav';
import Hero from '@/components/landing/Hero';
import StartStrip from '@/components/landing/StartStrip';
import Pillars from '@/components/landing/Pillars';
import Features from '@/components/landing/Features';
import HowItWorks from '@/components/landing/HowItWorks';
import PhotoBand from '@/components/landing/PhotoBand';
import OpenSource from '@/components/landing/OpenSource';
import Footer from '@/components/landing/Footer';

export default function LandingPage() {
  return (
    <>
      <SiteNav />
      <main>
        <Hero />
        <StartStrip title="Get your" accent="first score" end=" today!" />
        <Pillars />
        <Features />
        <PhotoBand />
        <HowItWorks />
        <OpenSource />
      </main>
      <Footer />
    </>
  );
}
