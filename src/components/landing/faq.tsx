import { Plus } from "lucide-react";
import { Reveal } from "@/components/landing/motion";

/**
 * FAQ — sección CLARA, accesible, sin JS (native <details>). Respuestas reales
 * verificadas en el código/negocio (primer turno individual 40', cupos en vivo,
 * cancelación 24 h, cobertura, cómo reservar). No inventar datos.
 */
const FAQS = [
  {
    q: "¿Cómo reservo un turno?",
    a: "Creás tu cuenta gratis, elegís el servicio y seleccionás el día y horario con cupo disponible. La reserva es 100% online y queda confirmada al instante.",
  },
  {
    q: "¿Cómo funciona el primer turno de Kinesiología o GYM?",
    a: "El primer turno de Kinesiología y GYM es un turno individual dedicado de 40 minutos, para que el profesional pueda hacer una evaluación inicial. Elegís día y horario de la lista disponible.",
  },
  {
    q: "¿Qué son los cupos en vivo?",
    a: "Cada franja horaria muestra en tiempo real cuántos lugares quedan disponibles. Reservás con la certeza de que hay lugar, sin sobreturnos.",
  },
  {
    q: "¿Puedo cancelar un turno?",
    a: "Sí. Podés cancelar desde tu cuenta con una antelación mínima de 24 horas, y ese lugar queda disponible para otra persona.",
  },
  {
    q: "¿Atienden por obra social o particular?",
    a: "Trabajamos con cobertura por obra social y también de forma particular. En tu cuenta se registra tu tipo de cobertura para agilizar la gestión.",
  },
  {
    q: "¿Necesito una cuenta para reservar?",
    a: "Sí. Con tu cuenta accedés a tu historial de turnos, gestionás tus reservas y tenés todo en un solo lugar, de forma privada y segura.",
  },
];

export function Faq() {
  return (
    <section id="faq" className="bg-[#F4F7FA] py-20 text-[#0A0E17] md:py-28 scroll-mt-24">
      <div className="container max-w-[820px]">
        <Reveal className="mb-10 text-center md:mb-14">
          <span className="text-[0.7rem] font-semibold uppercase tracking-[0.24em] text-secondary">
            Preguntas frecuentes
          </span>
          <h2 className="mt-4 font-display text-[clamp(1.9rem,4vw,2.75rem)] font-bold leading-[1.1] tracking-tight text-balance">
            Todo lo que necesitás saber
          </h2>
        </Reveal>

        <div className="divide-y divide-black/10 border-y border-black/10">
          {FAQS.map((item) => (
            <details key={item.q} className="group py-2">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-4 text-left font-display text-lg font-semibold [&::-webkit-details-marker]:hidden">
                {item.q}
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white text-[#0A0E17] ring-1 ring-black/10 transition-transform duration-300 group-open:rotate-45 group-open:bg-secondary group-open:text-secondary-foreground group-open:ring-secondary">
                  <Plus className="h-4 w-4" />
                </span>
              </summary>
              <p className="pb-5 pr-12 text-[15px] leading-relaxed text-[#0A0E17]/65">
                {item.a}
              </p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
