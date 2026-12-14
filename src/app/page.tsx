import { BrandMarquee } from "@/components/landing/brand-marquee";
import { Experience } from "@/components/landing/experience";
import { Faq } from "@/components/landing/faq";
import { FinalCta } from "@/components/landing/final-cta";
import { Hero } from "@/components/landing/hero";
import { Platform } from "@/components/landing/platform";
import { Services } from "@/components/landing/services";
import { SiteFooter } from "@/components/landing/site-footer";
import { PublicHeader } from "@/components/shared/public-header";

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[#070B12]">
      <PublicHeader />
      <main className="flex-1">
        <Hero />
        <BrandMarquee />
        <Services />
        <Experience />
        <Platform />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
