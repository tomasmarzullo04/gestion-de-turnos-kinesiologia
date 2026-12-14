import { CalendarCheck, Clock, ShieldCheck, Users } from "lucide-react";
import { Reveal, Tilt } from "@/components/landing/motion";

/**
 * PLATAFORMA — muestra el componente tecnológico real (reservas + cupos en vivo)
 * con un mockup FIEL de la UI dentro de un marco de celular (tilt 3D), junto a 4
 * beneficios reales. El mockup recrea la interfaz real del sistema de reservas
 * (sin datos de clientes); si se dispone de capturas reales, reemplazan al mockup.
 */

const BENEFITS = [
  { icon: CalendarCheck, title: "Reservá en segundos", text: "Elegí día y horario con cupo disponible. Sin llamadas ni esperas." },
  { icon: Users, title: "Cupos en vivo", text: "Mirá en tiempo real cuántos lugares quedan y asegurá el tuyo." },
  { icon: Clock, title: "Flexibilidad total", text: "Reservá el horario que mejor se adapte a tu rutina." },
  { icon: ShieldCheck, title: "Tu cuenta, segura", text: "Acceso privado con tu historial y gestión de turnos." },
];

const DAYS = [
  { d: "Lun", n: "18" },
  { d: "Mar", n: "19" },
  { d: "Mié", n: "20", active: true },
  { d: "Jue", n: "21" },
  { d: "Vie", n: "22" },
];

const SLOTS = [
  { time: "09:00", left: "2 cupos" },
  { time: "10:00", left: "Completo", full: true },
  { time: "18:00", left: "3 cupos", active: true },
  { time: "19:00", left: "5 cupos" },
];

export function Platform() {
  return (
    <section id="beneficios" className="relative overflow-hidden bg-[#05070D] py-20 text-white md:py-28 scroll-mt-24">
      {/* Aurora celeste (gradientes, sin blur pesado) */}
      <div
        aria-hidden
        className="aurora-a pointer-events-none absolute right-[-10%] top-1/4 h-[480px] w-[480px] rounded-full"
        style={{ background: "radial-gradient(circle, hsl(199 89% 48% / 0.16), transparent 62%)" }}
      />
      <div
        aria-hidden
        className="aurora-b pointer-events-none absolute left-[-12%] bottom-[-8%] h-[420px] w-[420px] rounded-full"
        style={{ background: "radial-gradient(circle, hsl(214 90% 42% / 0.14), transparent 64%)" }}
      />
      <div className="container relative max-w-[1240px]">
        <div className="grid items-center gap-14 lg:grid-cols-2 lg:gap-16">
          {/* Texto + beneficios */}
          <Reveal y={24} className="order-2 lg:order-1">
            <span className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-secondary">
              La plataforma
            </span>
            <h2 className="mt-4 font-display text-[clamp(1.9rem,4vw,3rem)] font-bold leading-[1.08] tracking-tight text-balance">
              Una plataforma pensada para vos
            </h2>
            <p className="mt-4 text-lg leading-relaxed text-white/60">
              Gestionar tus turnos nunca fue tan fácil. Todo lo que necesitás,
              rápido y claro.
            </p>

            <div className="mt-9 grid gap-x-6 gap-y-7 sm:grid-cols-2">
              {BENEFITS.map((b, i) => (
                <Reveal key={b.title} delay={i * 80} className="flex gap-4">
                  <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-secondary ring-1 ring-inset ring-white/10">
                    <b.icon className="h-5 w-5" />
                  </span>
                  <div>
                    <h3 className="font-semibold">{b.title}</h3>
                    <p className="mt-1 text-sm leading-relaxed text-white/55">{b.text}</p>
                  </div>
                </Reveal>
              ))}
            </div>
          </Reveal>

          {/* Mockup de celular con la UI de reservas (tilt 3D) */}
          <Reveal y={36} delay={120} className="order-1 flex justify-center lg:order-2 lg:justify-end">
            <Tilt max={9} scale={1.02} glare className="w-full max-w-[320px]">
              <div className="rounded-[2.5rem] border border-white/15 bg-[#0E1422] p-3 shadow-2xl shadow-black/60">
                <div className="overflow-hidden rounded-[2rem] bg-[#0A0E17] ring-1 ring-white/10">
                  {/* Barra superior */}
                  <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
                    <div className="flex items-center gap-2">
                      <span className="h-6 w-6 rounded-md bg-secondary/20 ring-1 ring-secondary/40" />
                      <span className="font-display text-sm font-bold tracking-wide">APEX</span>
                    </div>
                    <span className="text-[0.7rem] text-white/45">Reservar turno</span>
                  </div>

                  <div className="space-y-4 px-5 py-5">
                    <p className="text-xs font-medium uppercase tracking-wider text-white/40">Elegí el día</p>
                    {/* Selector de días */}
                    <div className="flex justify-between gap-1.5">
                      {DAYS.map((day) => (
                        <div
                          key={day.d}
                          className={`flex flex-1 flex-col items-center gap-1 rounded-xl py-2 text-center ${
                            day.active ? "bg-secondary text-secondary-foreground" : "bg-white/5 text-white/70"
                          }`}
                        >
                          <span className="text-[0.6rem] font-medium uppercase">{day.d}</span>
                          <span className="text-sm font-bold">{day.n}</span>
                        </div>
                      ))}
                    </div>

                    {/* Slots con cupos en vivo */}
                    <p className="pt-1 text-xs font-medium uppercase tracking-wider text-white/40">Horarios · cupos en vivo</p>
                    <div className="space-y-2">
                      {SLOTS.map((s) => (
                        <div
                          key={s.time}
                          className={`flex items-center justify-between rounded-xl border px-4 py-3 text-sm ${
                            s.active
                              ? "border-secondary/60 bg-secondary/10"
                              : s.full
                                ? "border-white/5 bg-white/[0.02] opacity-50"
                                : "border-white/10 bg-white/[0.03]"
                          }`}
                        >
                          <span className="font-semibold tabular-nums">{s.time}</span>
                          <span
                            className={`text-xs font-medium ${
                              s.full ? "text-white/40" : "text-secondary"
                            } ${s.active ? "live-pulse" : ""}`}
                          >
                            {s.left}
                          </span>
                        </div>
                      ))}
                    </div>

                    <button
                      type="button"
                      tabIndex={-1}
                      aria-hidden
                      className="mt-1 w-full rounded-xl bg-secondary py-3 text-sm font-semibold text-secondary-foreground"
                    >
                      Confirmar turno · Mié 20, 18:00
                    </button>
                  </div>
                </div>
              </div>
            </Tilt>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
