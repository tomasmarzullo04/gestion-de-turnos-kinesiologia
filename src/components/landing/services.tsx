import { Activity, ArrowUpRight, Dumbbell, Heart, Sparkles, Wind } from "lucide-react";
import { Reveal, Tilt } from "@/components/landing/motion";

/**
 * SERVICIOS — sistema compacto de módulos editoriales (sin fotos: las imágenes
 * viven en el hero y en la galería de instalaciones). Cinco servicios reales,
 * misma familia visual, jerarquía por numeral. Más corto en mobile.
 */
const SERVICES = [
  {
    n: "01",
    title: "GYM",
    subtitle: "Entrenamiento funcional",
    description: "Fuerza, movilidad y rendimiento en sesiones guiadas por profesionales.",
    icon: Dumbbell,
    span: "lg:col-span-2",
  },
  {
    n: "02",
    title: "Kinesiología",
    subtitle: "Rehabilitación y movimiento",
    description: "Atención profesional para recuperarte y volver a moverte con seguridad.",
    icon: Activity,
    span: "lg:col-span-2",
  },
  {
    n: "03",
    title: "Recovery",
    subtitle: "Recuperación y bienestar",
    description: "Un espacio para bajar la fatiga y preparar tu cuerpo para la próxima sesión.",
    icon: Heart,
    span: "lg:col-span-2",
  },
  {
    n: "04",
    title: "RESPI",
    subtitle: "Rehabilitación respiratoria",
    description: "Acompañamiento para mejorar tu capacidad respiratoria y bienestar físico.",
    icon: Wind,
    span: "lg:col-span-3",
  },
  {
    n: "05",
    title: "RPG",
    subtitle: "Reeducación Postural Global",
    description: "Trabajo personalizado para mejorar postura, movilidad y equilibrio corporal.",
    icon: Sparkles,
    span: "lg:col-span-3",
  },
];

export function Services() {
  return (
    <section id="servicios" className="relative bg-[#05070D] py-20 text-white md:py-28 scroll-mt-24">
      <div className="container max-w-[1240px]">
        <Reveal className="mb-10 max-w-3xl md:mb-14">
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

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
          {SERVICES.map((s, i) => (
            <Reveal key={s.title} delay={i * 70} className={s.span}>
              <Tilt
                max={6}
                className="group relative h-full overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-colors duration-300 hover:border-secondary/50 sm:p-6"
              >
                <span className="absolute right-4 top-4 font-display text-xl font-bold leading-none text-white/10 transition-colors group-hover:text-secondary/20 sm:text-2xl">
                  {s.n}
                </span>
                <div className="flex items-start gap-4 sm:block">
                  <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-secondary ring-1 ring-inset ring-white/10 transition-colors group-hover:bg-secondary group-hover:text-secondary-foreground sm:mb-5 sm:h-11 sm:w-11">
                    <s.icon className="h-5 w-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="pr-7 font-display text-base font-bold uppercase tracking-wide sm:text-lg">{s.title}</h3>
                    <p className="mt-0.5 text-sm font-medium text-secondary/90">{s.subtitle}</p>
                    <p className="mt-2 text-sm leading-relaxed text-white/55">{s.description}</p>
                    <ArrowUpRight className="mt-4 hidden h-5 w-5 text-white/25 transition-all duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-secondary sm:block" />
                  </div>
                </div>
              </Tilt>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
