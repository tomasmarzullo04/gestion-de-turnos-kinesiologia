const ITEMS = [
  "Entrenamiento funcional",
  "Recovery Room",
  "Kinesiología",
  "Reservas online",
  "Cupos en vivo",
  "Reeducación postural",
];

/**
 * Banda de identidad: separador entre Hero y Servicios. Movimiento lento y
 * continuo (42s), sobre fondo de marca, con separadores celeste.
 */
export function BrandMarquee() {
  return (
    <div className="relative overflow-hidden border-y border-white/10 bg-[#070B12] py-5 select-none">
      <div className="flex w-max animate-marquee-slow items-center">
        {[0, 1].map((dup) => (
          <ul
            key={dup}
            className="flex items-center gap-8 pr-8 text-sm font-medium uppercase tracking-[0.18em] text-white/55"
            aria-hidden={dup === 1}
          >
            {ITEMS.map((item) => (
              <li key={item} className="flex items-center gap-8 whitespace-nowrap">
                <span>{item}</span>
                <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-secondary" aria-hidden />
              </li>
            ))}
          </ul>
        ))}
      </div>
      {/* Fundidos laterales */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-[#070B12] to-transparent" />
      <div aria-hidden className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-[#070B12] to-transparent" />
    </div>
  );
}
