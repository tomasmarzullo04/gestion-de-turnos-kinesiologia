import { BrandMarquee } from "@/components/landing/brand-marquee";
import { Experience } from "@/components/landing/experience";
import { Faq } from "@/components/landing/faq";
import { FinalCta } from "@/components/landing/final-cta";
import { Gallery } from "@/components/landing/gallery";
import { Hero } from "@/components/landing/hero";
import { Highlights } from "@/components/landing/highlights";
import { ScrollProgress } from "@/components/landing/motion";
import { Platform } from "@/components/landing/platform";
import { Process } from "@/components/landing/process";
import { Services } from "@/components/landing/services";
import { SiteFooter } from "@/components/landing/site-footer";
import { PublicHeader } from "@/components/shared/public-header";

export default function HomePage() {
  return (
    <div className="flex min-h-dvh flex-col bg-[#05070D]">
      {/* Definición del filtro duotono editorial (navy → cian) para las fotos. */}
      <svg aria-hidden className="pointer-events-none absolute h-0 w-0 overflow-hidden" focusable="false">
        <filter id="apex-duo" colorInterpolationFilters="sRGB">
          <feColorMatrix
            type="matrix"
            values="0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0.33 0.33 0.33 0 0  0 0 0 1 0"
          />
          <feComponentTransfer>
            <feFuncR type="table" tableValues="0.043 0.902" />
            <feFuncG type="table" tableValues="0.075 0.953" />
            <feFuncB type="table" tableValues="0.133 1" />
          </feComponentTransfer>
        </filter>
      </svg>

      <ScrollProgress />
      <PublicHeader />
      <main className="flex-1">
        <Hero />
        <BrandMarquee />
        <Highlights />
        <Services />
        <Experience />
        <Process />
        <Gallery />
        <Platform />
        <Faq />
        <FinalCta />
      </main>
      <SiteFooter />
    </div>
  );
}
