import { Navbar } from "@/components/layout/Navbar";
import { Hero } from "@/components/landing/Hero";
import { TrustBar } from "@/components/landing/TrustBar";
import { Features } from "@/components/landing/Features";
import { Flow } from "@/components/landing/Flow";
import { CodeShowcase } from "@/components/landing/CodeShowcase";
import { Stats } from "@/components/landing/Stats";
import { Pricing } from "@/components/landing/Pricing";
import { Testimonials } from "@/components/landing/Testimonials";
import { CtaHero } from "@/components/landing/CtaHero";
import { Footer } from "@/components/layout/Footer";

export default function Home() {
  return (
    <div className="relative min-h-screen bg-zinc-50 dark:bg-zinc-950 text-zinc-900 dark:text-zinc-50 transition-colors duration-300 overflow-x-hidden">
      <Navbar />
      <main>
        <Hero />
        <TrustBar />
        <Features />
        <Flow />
        <CodeShowcase />
        <Stats />
        <Pricing />
        <Testimonials />
        <CtaHero />
      </main>
      <Footer />
    </div>
  );
}
