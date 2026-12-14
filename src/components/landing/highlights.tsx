import { CountUp, Reveal } from "@/components/landing/motion";

/**
 * HIGHLIGHTS — banda de datos reales (count-up) que cierra el "acto" oscuro del
 * hero. Todo verificable en el producto/negocio: 5 disciplinas, primer turno de
 * 40', cancelación 24 h, reserva 100% online. Sin métricas inventadas.
 */
const STATS = [
  { to: 5, suffix: "", label: "Disciplinas", sub: "GYM · Kine · Recovery · RESPI · RPG" },
  { to: 40, suffix: "′", label: "Primer turno", sub: "Individual y dedicado" },
  { to: 24, suffix: " h", label: "Cancelación flexible", sub: "Gestionada desde tu cuenta" },
  { to: 100, suffix: "%", label: "Reserva online", sub: "Sin llamadas ni esperas" },
];

export function Highlights() {
  return (
    <section className="border-b border-white/10 bg-[#0B0F1A] py-12 text-white md:py-16">
      <div className="container max-w-[1240px]">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-4">
          {STATS.map((s, i) => (
            <Reveal
              key={s.label}
              delay={i * 80}
              className="md:px-7 md:[&:not(:first-child)]:border-l md:[&:not(:first-child)]:border-white/10"
            >
              <div className="font-display text-[clamp(2.4rem,5vw,3.4rem)] font-bold leading-none tracking-tight">
                <CountUp to={s.to} suffix={s.suffix} className="text-gradient-cyan" />
              </div>
              <p className="mt-3 text-sm font-semibold">{s.label}</p>
              <p className="mt-1 text-xs leading-relaxed text-white/50">{s.sub}</p>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
