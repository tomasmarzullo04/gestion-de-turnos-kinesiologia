import { Check, Dumbbell, Heart, Plus } from "lucide-react";
import { Reveal, Tilt } from "@/components/landing/motion";

/**
 * EXPERIENCIA — sección CLARA. Comunica el pilar central de APEX (entrenamiento +
 * recuperación integrados) con una composición editorial: enunciado centrado y
 * dos columnas "Entrenás / Recuperás" conectadas por un "+" celeste. Cada columna
 * lista servicios reales. Sin foto (las imágenes viven en la galería).
 */
const PILLARS = [
  {
    n: "01",
    icon: Dumbbell,
    title: "Entrenás",
    text: "Mejorás fuerza, movilidad y rendimiento con seguimiento profesional.",
    items: ["GYM funcional", "Fuerza y movilidad", "Acompañamiento profesional"],
  },
  {
    n: "02",
    icon: Heart,
    title: "Recuperás",
    text: "Sostenés el progreso con recuperación y rehabilitación especializada.",
    items: ["Recovery", "Kinesiología", "RESPI · RPG"],
  },
];

export function Experience() {
  return (
    <section
      id="experiencia"
      className="relative overflow-hidden bg-[#F4F7FA] py-20 text-[#0A0E17] md:py-28 scroll-mt-24"
    >
      <div className="container max-w-[1100px]">
        <Reveal className="mx-auto max-w-2xl text-center">
          <span className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-secondary">
            Experiencia
          </span>
          <h2 className="mt-4 font-display text-[clamp(1.95rem,4.2vw,3.1rem)] font-bold leading-[1.06] tracking-tight text-balance">
            Entrenamiento y recuperación, en un solo lugar
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-[#0A0E17]/60">
            En APEX abordamos tu rendimiento de forma integral: combinamos el
            esfuerzo físico con la recuperación profesional para que avances sin frenar.
          </p>
        </Reveal>

        <div className="relative mt-12 grid items-stretch gap-5 md:mt-16 md:grid-cols-2 md:gap-8">
          {/* Conector "+" central */}
          <div
            aria-hidden
            className="absolute left-1/2 top-1/2 z-10 hidden -translate-x-1/2 -translate-y-1/2 md:block"
          >
            <span className="inline-flex h-12 w-12 items-center justify-center rounded-full bg-secondary text-secondary-foreground shadow-lg shadow-secondary/30 ring-8 ring-[#F4F7FA]">
              <Plus className="h-6 w-6" />
            </span>
          </div>

          {PILLARS.map((p, i) => (
            <Reveal key={p.title} delay={i * 120}>
              <Tilt
                max={4}
                scale={1.008}
                className="relative h-full overflow-hidden rounded-3xl border border-black/5 bg-white p-8 shadow-e2 md:p-10"
              >
                <span
                  aria-hidden
                  className="pointer-events-none absolute -right-2 -top-4 font-display text-[6rem] font-bold leading-none text-black/[0.04]"
                >
                  {p.n}
                </span>
                <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#0A0E17] text-white">
                  <p.icon className="h-6 w-6" />
                </span>
                <h3 className="mt-5 font-display text-2xl font-bold">{p.title}</h3>
                <p className="mt-2 max-w-sm text-[15px] leading-relaxed text-[#0A0E17]/60">{p.text}</p>
                <ul className="mt-6 space-y-2.5 border-t border-black/5 pt-6">
                  {p.items.map((it) => (
                    <li key={it} className="flex items-center gap-2.5 text-sm font-medium text-[#0A0E17]/75">
                      <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-secondary/15 text-secondary">
                        <Check className="h-3 w-3" />
                      </span>
                      {it}
                    </li>
                  ))}
                </ul>
              </Tilt>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
