import Image from "next/image";
import { Activity, ArrowUpRight, Dumbbell, Heart, Sparkles, Wind } from "lucide-react";
import { Reveal, Tilt } from "@/components/landing/motion";

/**
 * SERVICIOS — composición editorial con jerarquía (no 5 tarjetas idénticas):
 * dos servicios insignia con foto real (Recovery, GYM) + tres módulos
 * tipográficos (Kinesiología, RESPI, RPG). Reveal on-scroll + tilt 3D + duotono.
 * Contenido real, sin inventar disciplinas.
 */

const FEATURED = [
  {
    kicker: "Recuperación y bienestar",
    title: "Recovery",
    description:
      "Un espacio para recuperar, bajar la fatiga y preparar tu cuerpo para la próxima sesión.",
    image: "/images/apex-recovery-room.jpeg",
    icon: Heart,
    span: "lg:col-span-7",
  },
  {
    kicker: "Entrenamiento funcional",
    title: "GYM",
    description:
      "Sesiones para mejorar fuerza, movilidad y rendimiento, guiadas por profesionales.",
    image: "/images/apex-training-floor.jpeg",
    icon: Dumbbell,
    span: "lg:col-span-5",
  },
];

const MODULES = [
  {
    n: "01",
    title: "Kinesiología",
    subtitle: "Rehabilitación y movimiento",
    description:
      "Atención profesional para acompañar tu recuperación y volver a moverte con seguridad.",
    icon: Activity,
  },
  {
    n: "02",
    title: "RESPI",
    subtitle: "Rehabilitación respiratoria",
    description:
      "Acompañamiento orientado a mejorar tu capacidad respiratoria y bienestar físico.",
    icon: Wind,
  },
  {
    n: "03",
    title: "RPG",
    subtitle: "Reeducación Postural Global",
    description:
      "Trabajo personalizado para mejorar postura, movilidad y equilibrio corporal.",
    icon: Sparkles,
  },
];

export function Services() {
  return (
    <section id="servicios" className="relative bg-[#05070D] py-20 text-white md:py-28 scroll-mt-24">
      <div className="container max-w-[1240px]">
        <Reveal className="mb-12 max-w-3xl md:mb-16">
          <span className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-secondary">
            Servicios
          </span>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.05] tracking-tight text-balance">
            Todo lo que necesitás para moverte mejor
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-white/60">
            Entrenamiento, recuperación y acompañamiento profesional en un mismo espacio.
          </p>
        </Reveal>

        {/* Servicios insignia (con foto) */}
        <div className="grid gap-5 lg:grid-cols-12">
          {FEATURED.map((s, i) => (
            <Reveal key={s.title} delay={i * 100} className={s.span}>
              <Tilt
                max={5}
                glare
                className="group relative isolate flex min-h-[340px] flex-col justify-end overflow-hidden rounded-2xl border border-white/10 p-8 md:min-h-[420px]"
              >
                <Image
                  src={s.image}
                  alt={`${s.title} en APEX`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="duotone object-cover transition-transform duration-700 ease-out-soft group-hover:scale-105"
                />
                <div aria-hidden className="absolute inset-0 -z-[0] bg-gradient-to-t from-black/90 via-black/40 to-black/10" />
                <span className="relative mb-5 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 text-white backdrop-blur-sm">
                  <s.icon className="h-5 w-5" />
                </span>
                <p className="relative text-xs font-semibold uppercase tracking-widest text-secondary">{s.kicker}</p>
                <h3 className="relative mt-1.5 font-display text-2xl font-bold uppercase tracking-wide">{s.title}</h3>
                <p className="relative mt-2 max-w-sm text-sm leading-relaxed text-white/80">{s.description}</p>
              </Tilt>
            </Reveal>
          ))}
        </div>

        {/* Módulos tipográficos (sin foto) */}
        <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {MODULES.map((m, i) => (
            <Reveal key={m.title} delay={i * 90}>
              <Tilt
                max={6}
                className="group relative h-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-8 transition-colors duration-300 hover:border-secondary/50"
              >
                <div className="mb-6 flex items-start justify-between">
                  <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/5 text-secondary ring-1 ring-inset ring-white/10 transition-colors group-hover:bg-secondary group-hover:text-secondary-foreground">
                    <m.icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-3xl font-bold leading-none text-white/10 transition-colors group-hover:text-secondary/20">
                    {m.n}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold uppercase tracking-wide">{m.title}</h3>
                <p className="mt-1 text-sm font-medium text-white/80">{m.subtitle}</p>
                <p className="mt-3 text-sm leading-relaxed text-white/55">{m.description}</p>
                <ArrowUpRight className="mt-5 h-5 w-5 text-white/25 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-secondary" />
              </Tilt>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
