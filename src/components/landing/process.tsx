import { CalendarCheck, CalendarDays, CheckCircle2, UserPlus } from "lucide-react";
import { Reveal } from "@/components/landing/motion";

/**
 * CÓMO FUNCIONA — proceso real del producto en 4 pasos (reservar un turno).
 * Contenido verificado en el flujo real: cuenta → elegir día/horario con cupos
 * en vivo → confirmar online → gestionar desde el panel (cancelación 24 h).
 */
const STEPS = [
  {
    n: "01",
    icon: UserPlus,
    title: "Creá tu cuenta",
    text: "Registro gratis en un minuto. Guardás tu tipo de cobertura: obra social o particular.",
  },
  {
    n: "02",
    icon: CalendarDays,
    title: "Elegí día y horario",
    text: "Mirá los cupos en vivo de cada franja y reservá el que mejor se adapta a tu rutina.",
  },
  {
    n: "03",
    icon: CheckCircle2,
    title: "Confirmá tu turno",
    text: "Reserva 100% online, confirmada al instante. Sin llamadas ni esperas.",
  },
  {
    n: "04",
    icon: CalendarCheck,
    title: "Gestioná todo",
    text: "Tus próximos turnos, el historial y las cancelaciones (hasta 24 h antes), en tu panel.",
  },
];

export function Process() {
  return (
    <section className="relative overflow-hidden bg-[#0A1424] py-20 text-white md:py-28">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-texture-grid opacity-40" />
      <div className="container relative max-w-[1240px]">
        <Reveal className="mb-12 max-w-3xl md:mb-16">
          <span className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-secondary">
            Cómo funciona
          </span>
          <h2 className="mt-4 font-display text-[clamp(2rem,4.5vw,3.25rem)] font-bold leading-[1.05] tracking-tight text-balance">
            Reservar tu turno, en cuatro pasos
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-white/60">
            Pensado para que gestiones todo vos, de forma simple y en tu tiempo.
          </p>
        </Reveal>

        <div className="relative grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {/* Línea conectora (solo desktop) */}
          <div
            aria-hidden
            className="absolute left-0 right-0 top-[2.9rem] hidden h-px bg-gradient-to-r from-transparent via-secondary/35 to-transparent lg:block"
          />
          {STEPS.map((s, i) => (
            <Reveal key={s.n} delay={i * 90} className="relative">
              <div className="relative flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.03] p-6 transition-colors duration-300 hover:border-secondary/40">
                <div className="mb-5 flex items-center justify-between">
                  <span className="relative z-10 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-[#0A1424] text-secondary ring-1 ring-inset ring-white/15">
                    <s.icon className="h-5 w-5" />
                  </span>
                  <span className="font-display text-3xl font-bold leading-none text-white/10">
                    {s.n}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/60">{s.text}</p>
              </div>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
