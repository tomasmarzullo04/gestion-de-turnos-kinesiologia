import Image from "next/image";
import { Reveal, Tilt } from "@/components/landing/motion";

/**
 * INSTALACIONES — galería editorial con las fotos reales del estudio, tratadas
 * en duotono para una estética cohesiva. Grilla asimétrica + tilt 3D sutil.
 * Solo contenido real (3 fotos del repo); sin inventar espacios.
 */
const SHOTS = [
  {
    src: "/images/apex-training-floor.jpeg",
    label: "Entrenamiento",
    sub: "Piso funcional",
    big: true,
  },
  {
    src: "/images/apex-recovery-room.jpeg",
    label: "Recovery room",
    sub: "Recuperación y bienestar",
  },
  {
    src: "/images/apex-recovery-session.jpeg",
    label: "Sesión guiada",
    sub: "Acompañamiento profesional",
  },
];

export function Gallery() {
  return (
    <section className="bg-[#EEF2F7] py-20 text-[#0A0E17] md:py-28">
      <div className="container max-w-[1240px]">
        <Reveal className="mb-12 max-w-3xl md:mb-16">
          <span className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-secondary">
            Instalaciones
          </span>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.05] tracking-tight text-balance">
            El espacio donde entrenás y te recuperás
          </h2>
        </Reveal>

        <div className="grid gap-4 sm:grid-cols-3 sm:grid-rows-2">
          {SHOTS.map((s, i) => (
            <Reveal
              key={s.src}
              delay={i * 90}
              className={s.big ? "sm:col-span-2 sm:row-span-2" : ""}
            >
              <Tilt
                max={5}
                scale={1.01}
                className={`group relative isolate h-full overflow-hidden rounded-2xl border border-black/5 shadow-e2 ${
                  s.big ? "aspect-[4/3] sm:aspect-auto" : "aspect-[16/10]"
                }`}
              >
                <Image
                  src={s.src}
                  alt={`${s.label} — APEX`}
                  fill
                  sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 40vw"
                  className="duotone object-cover transition-transform duration-700 ease-out-soft group-hover:scale-[1.06]"
                />
                <div
                  aria-hidden
                  className="absolute inset-0 bg-gradient-to-t from-[#05070D]/85 via-[#05070D]/15 to-transparent"
                />
                <div className="absolute bottom-5 left-5 text-white">
                  <p className="text-xs font-semibold uppercase tracking-widest text-secondary">
                    {s.sub}
                  </p>
                  <p className="mt-1 font-display text-lg font-bold">{s.label}</p>
                </div>
              </Tilt>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
