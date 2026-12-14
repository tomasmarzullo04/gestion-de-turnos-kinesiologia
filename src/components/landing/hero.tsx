"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { Magnetic, Parallax, Reveal, SpotlightHost } from "@/components/landing/motion";

const PILLARS = ["Entrenamiento", "Kinesiología", "Recovery"];

/**
 * HERO v2 — dark editorial con tratamiento fuerte de la foto (duotono navy/cian
 * + scrim + grano), parallax al scroll, aurora animada, spotlight que sigue el
 * cursor y entrada escalonada. CTAs preservan rutas: /register y /login.
 */
export function Hero() {
  return (
    <SpotlightHost
      as="section"
      className="relative isolate flex min-h-[92svh] items-center overflow-hidden bg-[#05070D] pt-28 pb-24 text-white scroll-mt-24"
    >
      {/* Foto protagonista con duotono + parallax */}
      <Parallax speed={0.18} className="absolute inset-0 -z-20" style={{ willChange: "transform" }}>
        <div className="absolute inset-0 scale-110">
          <Image
            src="/images/apex-training-floor.jpeg"
            alt="Entrenamiento en el estudio APEX"
            fill
            priority
            sizes="100vw"
            className="duotone object-cover object-center"
          />
        </div>
      </Parallax>

      {/* Scrims de legibilidad: lateral + inferior + superior (nav) */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-r from-[#05070D] via-[#05070D]/88 to-[#05070D]/35" />
      <div aria-hidden className="absolute inset-0 -z-10 bg-gradient-to-t from-[#05070D] via-[#05070D]/35 to-[#05070D]/55" />
      <div aria-hidden className="absolute inset-x-0 top-0 -z-10 h-40 bg-gradient-to-b from-[#05070D]/80 to-transparent" />

      {/* Aurora celeste en movimiento (sin blur pesado) */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div
          className="aurora-a absolute -left-[10%] top-[8%] h-[46vw] w-[46vw] rounded-full opacity-60"
          style={{ background: "radial-gradient(circle, hsl(199 89% 48% / 0.22), transparent 62%)" }}
        />
        <div
          className="aurora-b absolute right-[-8%] bottom-[-6%] h-[42vw] w-[42vw] rounded-full opacity-50"
          style={{ background: "radial-gradient(circle, hsl(214 90% 40% / 0.2), transparent 64%)" }}
        />
      </div>

      {/* Spotlight que sigue el cursor */}
      <div aria-hidden className="spotlight-layer pointer-events-none absolute inset-0 -z-10" />
      {/* Grano sutil */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 bg-grain opacity-70" />

      <div className="container relative max-w-[1240px]">
        <div className="max-w-2xl">
          <Reveal y={16}>
            <div className="mb-7 flex flex-wrap items-center gap-x-4 gap-y-2">
              <span className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-secondary">
                Performance &amp; Recovery Studio · Mar del Plata
              </span>
              <span className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[0.7rem] font-medium text-white/85 backdrop-blur-sm">
                <span className="relative flex h-1.5 w-1.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-secondary/70" />
                  <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-secondary" />
                </span>
                Cupos en vivo
              </span>
            </div>
          </Reveal>

          <Reveal y={28} delay={90}>
            <h1 className="font-display text-[clamp(2.85rem,7.2vw,5.4rem)] font-bold leading-[0.96] tracking-tight text-balance">
              Tu cuerpo no frena.
              <span className="mt-1.5 block text-gradient-cyan">Tu recuperación tampoco.</span>
            </h1>
          </Reveal>

          <Reveal y={20} delay={200}>
            <p className="mt-7 max-w-md text-lg leading-relaxed text-white/75">
              Entrenamiento, kinesiología y recuperación en un mismo espacio.
              Reservá tu sesión online, al instante.
            </p>
          </Reveal>

          <Reveal y={20} delay={300}>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Magnetic strength={0.35}>
                <Link
                  href="/register"
                  className="group inline-flex h-14 items-center justify-center gap-2 rounded-xl bg-secondary px-8 text-base font-semibold text-secondary-foreground shadow-lg shadow-secondary/30 transition-all hover:bg-secondary/90 hover:shadow-secondary/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-secondary focus-visible:ring-offset-2 focus-visible:ring-offset-[#05070D]"
                >
                  Reservar mi lugar
                  <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </Magnetic>
              <Link
                href="/login"
                className="inline-flex h-14 items-center justify-center rounded-xl border border-white/20 bg-white/5 px-8 text-base font-medium text-white backdrop-blur-sm transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white/60"
              >
                Ingresar a mi cuenta
              </Link>
            </div>
          </Reveal>

          <Reveal y={16} delay={420}>
            <ul className="mt-12 flex items-center gap-x-3 border-t border-white/10 pt-6 text-[0.72rem] font-medium uppercase tracking-wide text-white/65 sm:gap-x-5 sm:text-sm sm:tracking-normal sm:normal-case">
              {PILLARS.map((p, i) => (
                <li key={p} className="flex items-center gap-x-3 whitespace-nowrap sm:gap-x-5">
                  {i > 0 && <span className="h-1 w-1 shrink-0 rounded-full bg-secondary/80" aria-hidden />}
                  <span>{p}</span>
                </li>
              ))}
            </ul>
          </Reveal>
        </div>
      </div>

      {/* Indicador de scroll */}
      <div
        aria-hidden
        className="absolute inset-x-0 bottom-6 hidden justify-center lg:flex"
      >
        <div className="flex h-11 w-7 items-start justify-center rounded-full border border-white/20 pt-2">
          <span className="scroll-cue-dot h-1.5 w-1.5 rounded-full bg-secondary" />
        </div>
      </div>
    </SpotlightHost>
  );
}
