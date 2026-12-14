import {
  CalendarCheck,
  CalendarDays,
  CalendarPlus,
  Check,
  Clock,
  History,
  LayoutDashboard,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { Reveal, Tilt } from "@/components/landing/motion";

/**
 * PLATAFORMA — muestra el sistema real de los pacientes con dos mockups FIELES a
 * la interfaz del portal (recreados a partir del código real, sin datos de
 * clientes): el panel/dashboard en vista de escritorio (browser) y el flujo de
 * reserva en el teléfono. Junto a 4 beneficios reales.
 */

const BENEFITS = [
  { icon: CalendarCheck, title: "Reservá en segundos", text: "Elegí día y horario con cupo disponible. Sin llamadas." },
  { icon: Users, title: "Cupos en vivo", text: "Mirá en tiempo real cuántos lugares quedan." },
  { icon: Clock, title: "Flexibilidad total", text: "Reservá y cancelá según tu rutina." },
  { icon: ShieldCheck, title: "Tu cuenta, segura", text: "Historial y gestión de turnos, privados." },
];

const NAV = [
  { label: "Inicio", icon: LayoutDashboard, active: true },
  { label: "Reservar turno", icon: CalendarPlus },
  { label: "Mis turnos", icon: CalendarDays },
  { label: "Profesionales", icon: Stethoscope },
];

const METRICS = [
  { icon: CalendarCheck, label: "Próximo turno", value: "Lun 22" },
  { icon: CalendarDays, label: "Turnos pendientes", value: "2" },
  { icon: History, label: "Turnos realizados", value: "14" },
];

export function Platform() {
  return (
    <section id="beneficios" className="relative bg-[#05070D] py-20 text-white md:py-28 scroll-mt-24">
      {/* Aurora celeste */}
      <div aria-hidden className="pointer-events-none absolute inset-0 overflow-hidden">
        <div
          className="aurora-a absolute right-[-10%] top-1/4 h-[480px] w-[480px] rounded-full"
          style={{ background: "radial-gradient(circle, hsl(199 89% 48% / 0.16), transparent 62%)" }}
        />
        <div
          className="aurora-b absolute left-[-12%] bottom-0 h-[420px] w-[420px] rounded-full"
          style={{ background: "radial-gradient(circle, hsl(214 90% 42% / 0.14), transparent 64%)" }}
        />
      </div>

      <div className="container relative max-w-[1240px]">
        <Reveal className="max-w-2xl">
          <span className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-secondary">
            La plataforma
          </span>
          <h2 className="mt-4 font-display text-[clamp(1.9rem,4vw,3rem)] font-bold leading-[1.08] tracking-tight text-balance">
            Tu sistema para gestionar todo
          </h2>
          <p className="mt-4 text-lg leading-relaxed text-white/60">
            El mismo panel que usan los pacientes de APEX: reservá, seguí tus cupos
            en vivo y gestioná tus turnos desde la compu o el celular.
          </p>
        </Reveal>

        {/* Beneficios */}
        <div className="mt-10 grid gap-x-6 gap-y-7 sm:grid-cols-2 lg:grid-cols-4">
          {BENEFITS.map((b, i) => (
            <Reveal key={b.title} delay={i * 70} className="flex gap-4">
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

        {/* Escena de dispositivos (mockups del sistema real) */}
        <Reveal y={36} className="mt-14 md:mt-20">
          <Tilt max={4} scale={1.005} glare className="rounded-[1.6rem]">
            <div className="flex flex-col items-center gap-6 rounded-[1.6rem] border border-white/10 bg-gradient-to-b from-white/[0.06] to-transparent p-3 sm:gap-8 sm:p-8 lg:flex-row lg:items-end lg:gap-6 lg:p-10">
              <BrowserMock />
              <PhoneMock />
            </div>
          </Tilt>
        </Reveal>

        <p className="mt-5 text-center text-xs text-white/35">
          Representación de la interfaz real del portal. Datos de ejemplo.
        </p>
      </div>
    </section>
  );
}

/* --------------------- Mockup de escritorio (dashboard) --------------------- */

function BrowserMock() {
  return (
    <div className="w-full overflow-hidden rounded-xl border border-white/15 bg-[#0E1422] shadow-2xl shadow-black/60 lg:flex-1">
      {/* Barra del navegador */}
      <div className="flex items-center gap-3 border-b border-white/10 bg-[#0B0F18] px-4 py-2.5">
        <div className="flex gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
          <span className="h-2.5 w-2.5 rounded-full bg-white/20" />
        </div>
        <div className="mx-auto flex max-w-[260px] flex-1 items-center justify-center rounded-md bg-white/5 px-3 py-1 text-[10px] text-white/40">
          apexcentro.app/portal
        </div>
      </div>

      {/* App */}
      <div className="flex">
        {/* Sidebar */}
        <aside className="hidden w-44 shrink-0 flex-col bg-[#0F1A2E] p-3 sm:flex">
          <div className="mb-5 flex items-center gap-2 px-2 pt-1">
            <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-secondary/20 text-[10px] font-bold text-secondary ring-1 ring-secondary/40">AX</span>
            <div className="leading-tight">
              <p className="font-display text-xs font-bold">APEX</p>
              <p className="text-[8px] uppercase tracking-widest text-white/45">Portal del socio</p>
            </div>
          </div>
          <nav className="space-y-1">
            {NAV.map((item) => (
              <div
                key={item.label}
                className={`flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[11px] font-medium ${
                  item.active ? "bg-secondary/15 text-secondary" : "text-white/55"
                }`}
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </div>
            ))}
          </nav>
        </aside>

        {/* Contenido */}
        <div className="min-w-0 flex-1 bg-[#EEF2F7] p-3 text-[#0A0E17] sm:p-5">
          {/* Banner de bienvenida */}
          <div className="relative overflow-hidden rounded-xl bg-gradient-to-r from-[#0F1A2E] to-[#15233b] p-4 text-white sm:rounded-2xl sm:p-5">
            <div aria-hidden className="absolute inset-0 bg-grain opacity-40" />
            <div className="relative flex items-center justify-between gap-3">
              <div>
                <p className="font-display text-sm font-bold sm:text-lg">¡Hola, Martina! 👋</p>
                <p className="mt-0.5 text-[10px] text-white/70 sm:text-[11px]">Gestioná tus sesiones de entrenamiento y recuperación.</p>
              </div>
              <span className="hidden shrink-0 items-center gap-1.5 rounded-full bg-secondary px-3 py-1.5 text-[11px] font-semibold text-secondary-foreground sm:inline-flex">
                <CalendarPlus className="h-3.5 w-3.5" />
                Reservar turno
              </span>
            </div>
          </div>

          {/* Métricas */}
          <div className="mt-3 grid grid-cols-3 gap-2 sm:mt-4 sm:gap-3">
            {METRICS.map((m) => (
              <div key={m.label} className="rounded-lg border border-black/5 bg-white p-2.5 shadow-sm sm:rounded-xl sm:p-3">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-[#0F1A2E]/5 text-[#0F1A2E] sm:h-7 sm:w-7 sm:rounded-lg">
                  <m.icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                </span>
                <p className="mt-1.5 text-[8px] font-medium uppercase tracking-wide text-[#0A0E17]/45 sm:mt-2 sm:text-[9px]">{m.label}</p>
                <p className="font-display text-sm font-bold sm:text-base">{m.value}</p>
              </div>
            ))}
          </div>

          {/* Próximo turno */}
          <div className="mt-3 rounded-xl border border-black/5 bg-white p-3 shadow-sm sm:mt-4 sm:rounded-2xl sm:p-4">
            <p className="flex items-center gap-1.5 text-[11px] font-bold">
              <CalendarCheck className="h-4 w-4 text-[#0F1A2E]" />
              Tu próximo turno
            </p>
            <div className="mt-2.5 flex items-center justify-between gap-3 rounded-lg border border-[#0F1A2E]/10 bg-[#0F1A2E]/[0.04] p-3 sm:mt-3 sm:rounded-xl sm:p-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-display text-sm font-bold text-[#0F1A2E] sm:text-lg">
                    <span className="sm:hidden">Lun 22 jul</span>
                    <span className="hidden sm:inline">Lunes 22 de julio</span>
                  </span>
                  <span className="inline-flex items-center rounded-full bg-emerald-100 px-2 py-0.5 text-[9px] font-semibold text-emerald-700">
                    Confirmado
                  </span>
                </div>
                <p className="mt-1 flex items-center gap-1.5 text-[11px] font-medium tabular-nums text-[#0A0E17]/60 sm:text-[12px]">
                  <Clock className="h-3.5 w-3.5" />
                  18:00 – 18:40 hs
                </p>
              </div>
              <span className="hidden shrink-0 rounded-full bg-[#0F1A2E] px-3 py-1.5 text-[10px] font-semibold text-white sm:inline-block">
                Ver detalle
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ----------------------- Mockup de teléfono (reservar) ---------------------- */

const SERVICES = [
  { name: "Kinesiología", active: true },
  { name: "GYM" },
  { name: "Recovery" },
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
  { time: "18:00", left: "3 cupos", active: true },
  { time: "19:00", left: "5 cupos" },
];

function PhoneMock() {
  return (
    <div className="w-[260px] shrink-0">
      <div className="rounded-[2.2rem] border border-white/15 bg-[#0E1422] p-2.5 shadow-2xl shadow-black/60">
        <div className="overflow-hidden rounded-[1.8rem] bg-[#0A0E17] ring-1 ring-white/10">
          {/* Barra superior */}
          <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
            <div className="flex items-center gap-2">
              <span className="h-5 w-5 rounded-md bg-secondary/20 ring-1 ring-secondary/40" />
              <span className="font-display text-xs font-bold tracking-wide">APEX</span>
            </div>
            <span className="text-[0.62rem] text-white/45">Reservar turno</span>
          </div>

          <div className="space-y-3.5 px-4 py-4">
            {/* Paso 1 — servicio */}
            <Step n={1} title="Elegí el servicio" />
            <div className="flex flex-wrap gap-1.5">
              {SERVICES.map((s) => (
                <span
                  key={s.name}
                  className={`rounded-full px-2.5 py-1 text-[0.62rem] font-medium ${
                    s.active
                      ? "bg-secondary text-secondary-foreground"
                      : "bg-white/5 text-white/60 ring-1 ring-inset ring-white/10"
                  }`}
                >
                  {s.name}
                </span>
              ))}
            </div>

            {/* Paso 2 — día */}
            <Step n={2} title="Elegí el día" />
            <div className="flex justify-between gap-1">
              {DAYS.map((day) => (
                <div
                  key={day.d}
                  className={`flex flex-1 flex-col items-center gap-0.5 rounded-lg py-1.5 text-center ${
                    day.active ? "bg-secondary text-secondary-foreground" : "bg-white/5 text-white/65"
                  }`}
                >
                  <span className="text-[0.55rem] font-medium uppercase">{day.d}</span>
                  <span className="text-[0.72rem] font-bold">{day.n}</span>
                </div>
              ))}
            </div>

            {/* Paso 3 — horario */}
            <Step n={3} title="Elegí el horario" />
            <div className="space-y-1.5">
              {SLOTS.map((s) => (
                <div
                  key={s.time}
                  className={`flex items-center justify-between rounded-lg border px-3 py-2 text-[0.72rem] ${
                    s.active ? "border-secondary/60 bg-secondary/10" : "border-white/10 bg-white/[0.03]"
                  }`}
                >
                  <span className="font-semibold tabular-nums">{s.time}</span>
                  <span className={`text-[0.6rem] font-medium text-secondary ${s.active ? "live-pulse" : ""}`}>
                    {s.left}
                  </span>
                </div>
              ))}
            </div>

            <button
              type="button"
              tabIndex={-1}
              aria-hidden
              className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg bg-secondary py-2.5 text-[0.72rem] font-semibold text-secondary-foreground"
            >
              <Check className="h-3.5 w-3.5" />
              Confirmar turno
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function Step({ n, title }: { n: number; title: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="flex h-5 w-5 items-center justify-center rounded-full border border-secondary text-[0.6rem] font-semibold text-secondary">
        {n}
      </span>
      <span className="text-[0.72rem] font-semibold">{title}</span>
    </div>
  );
}
