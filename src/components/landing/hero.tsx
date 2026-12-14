import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

const PILLARS = ["Entrenamiento", "Kinesiología", "Recovery"];

/**
 * HERO — dark editorial. Foto full-bleed protagonista + scrim en gradiente
 * (sin blur pesado), headline oversized, eyebrow celeste y pilares reales.
 * CTAs preservan las rutas: /register (reservar) y /login (ingresar).
 */
export function Hero() {
  return (
    <section
      id="inicio"
      className="relative isolate flex min-h-[660px] items-end overflow-hidden bg-[#070B12] pt-28 pb-14 text-white sm:min-h-[720px] sm:pb-20 lg:min-h-[86vh] lg:pb-24 scroll-mt-24"
    >
      {/* Foto protagonista */}
      <Image
        src="/images/apex-training-floor.jpeg"
        alt="Entrenamiento en el estudio APEX"
        fill
        priority
        sizes="100vw"
        className="object-cover object-center"
      />
      {/* Scrims: legibilidad del texto (izq→der) + fundido inferior hacia la sección siguiente */}
      <div
        aria-hidden
        className="absolute inset-0 -z-[1] bg-gradient-to-r from-[#070B12] via-[#070B12]/85 to-[#070B12]/30"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-[1] bg-gradient-to-t from-[#070B12] via-transparent to-[#070B12]/40"
      />

      <div className="container relative max-w-[1240px]">
        <div className="max-w-2xl">
          {/* Eyebrow + estado en vivo */}
          <div className="mb-7 flex flex-wrap items-center gap-x-4 gap-y-2">
            <span className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-secondary">
              Performance &amp; Recovery Studio · Mar del Plata
            </span>
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[0.7rem] font-medium text-white/80">
              <span className="relative flex h-1.5 w-1.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-secondary/70" />
                <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-secondary" />
              </span>
              Cupos en vivo
            </span>
          </div>

          <h1 className="font-display text-[clamp(2.75rem,7vw,5rem)] font-bold leading-[0.98] tracking-tight text-balance">
            Tu cuerpo no frena.
            <span className="mt-1 block text-white/55">Tu recuperación tampoco.</span>
          </h1>

          <p className="mt-7 max-w-md text-lg leading-relaxed text-white/70">
            Entrenamiento, kinesiología y recuperación en un mismo espacio.
            Reservá tu sesión online, al instante.
          </p>

          <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
            <Link
              href="/register"
              className="group inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-secondary px-8 text-base font-semibold text-secondary-foreground shadow-lg shadow-secondary/25 transition-all hover:bg-secondary/90 hover:shadow-secondary/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-[#070B12]"
            >
              Reservar mi lugar
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
            </Link>
            <Link
              href="/login"
              className="inline-flex h-14 items-center justify-center rounded-xl border border-white/20 bg-white/5 px-8 text-base font-medium text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
            >
              Ingresar a mi cuenta
            </Link>
          </div>

          {/* Pilares reales */}
          <ul className="mt-12 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-white/10 pt-6 text-sm font-medium text-white/60">
            {PILLARS.map((p, i) => (
              <li key={p} className="flex items-center gap-5">
                {i > 0 && <span className="h-1 w-1 rounded-full bg-secondary/80" aria-hidden />}
                <span>{p}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
