import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Magnetic, Reveal, SpotlightHost } from "@/components/landing/motion";

/**
 * CIERRE / CTA — banda full-bleed (sin márgenes ni recuadro): foto de fondo en
 * duotono + scrim, spotlight que sigue el cursor y botón de reserva magnético.
 */
export function FinalCta() {
  return (
    <SpotlightHost className="relative isolate overflow-hidden bg-[#05070D]">
      <Image
        src="/images/apex-recovery-session.jpeg"
        alt=""
        fill
        sizes="100vw"
        className="duotone object-cover"
      />
      <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-[#05070D]/95 via-[#05070D]/80 to-[#05070D]/55" />
      <div aria-hidden className="spotlight-layer absolute inset-0" />
      <div aria-hidden className="absolute inset-0 bg-grain opacity-60" />

      <Reveal className="relative mx-auto max-w-[1240px] px-5 py-20 text-center text-white sm:px-6 sm:py-28 md:py-32">
        <span className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-secondary">
          Empezá hoy
        </span>
        <h2 className="mx-auto mt-5 max-w-2xl font-display text-[clamp(2.1rem,5vw,3.75rem)] font-bold leading-[1.04] tracking-tight text-balance">
          ¿Listo para tu próxima sesión?
        </h2>
        <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-white/70">
          Creá tu cuenta gratis y empezá a reservar tus turnos hoy mismo, sin
          complicaciones.
        </p>
        <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Magnetic strength={0.35}>
            <Link
              href="/register"
              className="group inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-secondary px-9 text-base font-semibold text-secondary-foreground shadow-lg shadow-secondary/30 transition-all hover:bg-secondary/90 hover:shadow-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070D]"
            >
              Reservar mi lugar ahora
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </Magnetic>
          <Link
            href="/login"
            className="inline-flex h-14 items-center justify-center rounded-xl px-7 text-base font-medium text-white/80 transition-colors hover:text-white"
          >
            Ya tengo cuenta
          </Link>
        </div>
      </Reveal>
    </SpotlightHost>
  );
}
