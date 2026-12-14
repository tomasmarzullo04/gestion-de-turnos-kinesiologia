import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

/**
 * CIERRE / CTA — sección oscura editorial con foto de fondo y scrim en gradiente
 * (sin la forma azul superpuesta). Botón de reserva prioritario (/register).
 */
export function FinalCta() {
  return (
    <section className="bg-[#070B12] px-5 pb-20 sm:px-6 md:px-8 md:pb-28">
      <div className="relative mx-auto max-w-[1240px] overflow-hidden rounded-[2rem] border border-white/10">
        <Image
          src="/images/apex-recovery-session.jpeg"
          alt=""
          fill
          sizes="100vw"
          className="object-cover"
        />
        <div aria-hidden className="absolute inset-0 bg-gradient-to-br from-[#070B12]/95 via-[#070B12]/80 to-[#070B12]/55" />
        <div aria-hidden className="absolute inset-0 bg-grain opacity-60" />

        <div className="relative px-6 py-16 text-center text-white sm:px-10 sm:py-24 md:py-28">
          <span className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-secondary">
            Empezá hoy
          </span>
          <h2 className="mx-auto mt-5 max-w-2xl font-display text-[clamp(2.1rem,5vw,3.75rem)] font-bold leading-[1.04] tracking-tight text-balance">
            ¿Listo para tu próxima sesión?
          </h2>
          <p className="mx-auto mt-5 max-w-xl text-lg leading-relaxed text-white/65">
            Creá tu cuenta gratis y empezá a reservar tus turnos hoy mismo, sin
            complicaciones.
          </p>
          <div className="mt-10 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <Link
              href="/register"
              className="group inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-secondary px-9 text-base font-semibold text-secondary-foreground shadow-lg shadow-secondary/25 transition-all hover:bg-secondary/90 hover:shadow-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-[#070B12]"
            >
              Reservar mi lugar ahora
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/login"
              className="inline-flex h-14 items-center justify-center rounded-xl px-7 text-base font-medium text-white/80 transition-colors hover:text-white"
            >
              Ya tengo cuenta
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
