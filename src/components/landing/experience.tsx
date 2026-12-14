import Image from "next/image";
import { Dumbbell, Heart, Plus } from "lucide-react";
import { Reveal, Tilt } from "@/components/landing/motion";

/**
 * EXPERIENCIA — sección CLARA (respiro frente al hero oscuro). Comunica el pilar
 * central de APEX: entrenamiento + recuperación integrados. Foto protagonista
 * (duotono + tilt) + dos pilares conectados por un "+" celeste.
 */
export function Experience() {
  return (
    <section
      id="experiencia"
      className="bg-[#F4F7FA] py-20 text-[#0A0E17] md:py-28 scroll-mt-24"
    >
      <div className="container max-w-[1240px]">
        <div className="grid items-center gap-10 lg:grid-cols-2 lg:gap-16">
          {/* Foto protagonista */}
          <Reveal y={32} className="order-2 lg:order-1">
            <Tilt max={6} glare className="relative aspect-[4/5] overflow-hidden rounded-3xl border border-black/5 shadow-e3">
              <Image
                src="/images/apex-recovery-session.jpeg"
                alt="Sesión de recuperación y entrenamiento guiado en APEX"
                fill
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="duotone object-cover"
              />
              <div aria-hidden className="absolute inset-0 bg-gradient-to-t from-[#05070D]/85 via-[#05070D]/10 to-transparent" />
              <div className="absolute bottom-6 left-6 text-white">
                <p className="text-xs font-semibold uppercase tracking-widest text-secondary">
                  Entrenamiento guiado
                </p>
                <p className="mt-1 font-display text-lg font-bold">
                  Un entorno para el alto rendimiento
                </p>
              </div>
            </Tilt>
          </Reveal>

          {/* Texto + pilares conectados */}
          <Reveal y={24} delay={120} className="order-1 lg:order-2">
            <span className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-secondary">
              Experiencia
            </span>
            <h2 className="mt-4 font-display text-[clamp(1.9rem,4vw,3rem)] font-bold leading-[1.08] tracking-tight text-balance">
              Entrenamiento y recuperación, en un solo lugar
            </h2>
            <p className="mt-5 text-lg leading-relaxed text-[#0A0E17]/60">
              En APEX abordamos tu rendimiento de forma integral: combinamos el
              esfuerzo físico con la recuperación profesional para que avances sin
              frenar.
            </p>

            <div className="mt-9 flex flex-col gap-4 sm:flex-row sm:items-stretch">
              <Pillar
                icon={Dumbbell}
                title="Entrenás"
                text="Fuerza, movilidad y rendimiento con seguimiento profesional."
              />
              <div className="flex items-center justify-center sm:px-1">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-secondary text-secondary-foreground shadow-lg shadow-secondary/30">
                  <Plus className="h-5 w-5" />
                </span>
              </div>
              <Pillar
                icon={Heart}
                title="Recuperás"
                text="Recovery, kinesiología y bienestar para sostener el progreso."
              />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function Pillar({
  icon: Icon,
  title,
  text,
}: {
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  text: string;
}) {
  return (
    <div className="flex-1 rounded-2xl border border-black/10 bg-white p-6 shadow-e1 transition-shadow duration-300 hover:shadow-e2">
      <span className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-[#0A0E17] text-white">
        <Icon className="h-5 w-5" />
      </span>
      <h3 className="mt-4 font-display text-lg font-bold">{title}</h3>
      <p className="mt-1.5 text-sm leading-relaxed text-[#0A0E17]/60">{text}</p>
    </div>
  );
}
