import Link from "next/link";
import { Instagram, MapPin, MessageCircle } from "lucide-react";

import { BrandMark } from "@/components/shared/brand-mark";

const WHATSAPP_HREF =
  "https://wa.me/5492235031870?text=" +
  encodeURIComponent("Hola, quisiera consultar por los servicios y turnos disponibles en APEX.");
const IG_URL = "https://www.instagram.com/centro.apex/";

const COLS = [
  {
    title: "Plataforma",
    links: [
      { href: "#inicio", label: "Inicio" },
      { href: "#servicios", label: "Servicios" },
      { href: "#experiencia", label: "Experiencia" },
      { href: "#beneficios", label: "Beneficios" },
      { href: "#faq", label: "Preguntas frecuentes" },
    ],
  },
  {
    title: "Cuenta",
    links: [
      { href: "/login", label: "Ingresar" },
      { href: "/register", label: "Crear cuenta" },
    ],
  },
];

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#070B12] text-white">
      <div className="container max-w-[1240px] py-14 md:py-16">
        <div className="grid gap-12 md:grid-cols-[1.4fr_1fr_1fr_1.1fr]">
          {/* Marca */}
          <div>
            <Link href="#inicio" className="inline-flex items-center gap-3">
              <BrandMark className="h-10 w-10 rounded-md bg-white p-1" />
              <span className="flex flex-col leading-tight">
                <span className="font-display text-lg font-bold tracking-tight">APEX</span>
                <span className="text-[10px] font-medium uppercase tracking-widest text-white/50">
                  Performance &amp; Recovery
                </span>
              </span>
            </Link>
            <p className="mt-5 max-w-xs text-sm leading-relaxed text-white/55">
              Entrenamiento, kinesiología y recuperación en un mismo espacio.
              Elevando el estándar del rendimiento.
            </p>
          </div>

          {/* Columnas de enlaces */}
          {COLS.map((col) => (
            <div key={col.title}>
              <h3 className="text-xs font-semibold uppercase tracking-widest text-white/50">
                {col.title}
              </h3>
              <ul className="mt-4 flex flex-col gap-3 text-sm text-white/70">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="transition-colors hover:text-secondary">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Contacto */}
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-widest text-white/50">
              Contacto
            </h3>
            <ul className="mt-4 flex flex-col gap-3 text-sm text-white/70">
              <li className="flex items-center gap-2 text-white/55">
                <MapPin className="h-4 w-4 shrink-0 text-secondary" />
                Mar del Plata, Argentina
              </li>
              <li>
                <Link
                  href={WHATSAPP_HREF}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 transition-colors hover:text-secondary"
                >
                  <MessageCircle className="h-4 w-4 shrink-0" />
                  WhatsApp
                </Link>
              </li>
              <li>
                <Link
                  href={IG_URL}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 transition-colors hover:text-secondary"
                >
                  <Instagram className="h-4 w-4 shrink-0" />
                  @centro.apex
                </Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container flex max-w-[1240px] flex-col items-center justify-between gap-3 py-6 text-center md:flex-row md:text-left">
          <p className="text-sm text-white/45">
            © {new Date().getFullYear()} APEX Kinesiología &amp; Entrenamiento. Todos los derechos reservados.
          </p>
          <Link
            href={IG_URL}
            target="_blank"
            rel="noreferrer"
            className="group inline-flex items-center gap-2 text-sm text-white/60 transition-colors hover:text-white"
          >
            <Instagram className="h-4 w-4 transition-transform group-hover:scale-110" />
            Seguinos en Instagram
          </Link>
        </div>
      </div>
    </footer>
  );
}
