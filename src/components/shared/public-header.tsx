"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Menu, X } from "lucide-react";
import { BrandMark } from "@/components/shared/brand-mark";
import { cn } from "@/lib/utils";

const navLinks = [
  { href: "#inicio", label: "Inicio" },
  { href: "#servicios", label: "Servicios" },
  { href: "#experiencia", label: "Experiencia" },
  { href: "#beneficios", label: "Beneficios" },
  { href: "#faq", label: "FAQ" },
];

export function PublicHeader() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 10);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Bloquear scroll del body mientras el overlay mobile está abierto.
  useEffect(() => {
    document.body.style.overflow = isMobileMenuOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [isMobileMenuOpen]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 w-full transition-all duration-300",
        isScrolled || isMobileMenuOpen
          ? "border-b border-white/10 bg-[#070B12]/95 py-3 backdrop-blur-md supports-[backdrop-filter]:bg-[#070B12]/80"
          : "border-b border-transparent bg-transparent py-5",
      )}
    >
      <div className="container max-w-[1240px]">
        <div className="flex items-center justify-between">
          <Link href="#inicio" className="group flex items-center gap-3" onClick={() => setIsMobileMenuOpen(false)}>
            <BrandMark className="h-10 w-10 rounded-lg bg-white p-1 transition-transform group-hover:scale-105" />
            <span className="flex flex-col leading-tight text-white">
              <span className="font-display text-lg font-bold tracking-tight">APEX</span>
              <span className="text-[10px] font-medium uppercase tracking-[0.18em] text-white/60">
                Entrenamiento &amp; Recovery
              </span>
            </span>
          </Link>

          {/* Navegación desktop */}
          <nav className="hidden items-center gap-8 md:flex">
            <ul className="flex items-center gap-7 text-sm font-medium text-white/75">
              {navLinks.map((link) => (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="relative transition-colors hover:text-white after:absolute after:-bottom-1.5 after:left-0 after:h-px after:w-0 after:bg-secondary after:transition-all after:duration-300 hover:after:w-full"
                  >
                    {link.label}
                  </Link>
                </li>
              ))}
            </ul>
            <div className="flex items-center gap-2.5">
              <Link
                href="/login"
                className="rounded-xl px-4 py-2 text-sm font-medium text-white/85 transition-colors hover:bg-white/10 hover:text-white"
              >
                Ingresar
              </Link>
              <Link
                href="/register"
                className="rounded-xl bg-secondary px-5 py-2.5 text-sm font-semibold text-secondary-foreground shadow-sm shadow-secondary/25 transition-all hover:bg-secondary/90 hover:shadow-secondary/40"
              >
                Reservar turno
              </Link>
            </div>
          </nav>

          {/* Toggle mobile */}
          <button
            className="rounded-lg p-2 text-white transition-colors hover:bg-white/10 md:hidden"
            onClick={() => setIsMobileMenuOpen((v) => !v)}
            aria-label={isMobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </div>

      {/* Overlay mobile full-screen */}
      <div
        className={cn(
          "fixed inset-0 z-40 flex flex-col bg-[#070B12] px-5 pb-10 pt-24 transition-all duration-300 md:hidden",
          isMobileMenuOpen ? "pointer-events-auto opacity-100" : "pointer-events-none opacity-0",
        )}
      >
        <nav className="flex flex-col gap-1">
          {navLinks.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              onClick={() => setIsMobileMenuOpen(false)}
              className="border-b border-white/10 py-4 font-display text-2xl font-semibold text-white/90 transition-colors hover:text-secondary"
            >
              {link.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex flex-col gap-3 pt-8">
          <Link
            href="/login"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center justify-center rounded-xl border border-white/20 py-3.5 text-base font-medium text-white transition-colors hover:bg-white/10"
          >
            Ingresar a mi cuenta
          </Link>
          <Link
            href="/register"
            onClick={() => setIsMobileMenuOpen(false)}
            className="flex items-center justify-center rounded-xl bg-secondary py-3.5 text-base font-semibold text-secondary-foreground"
          >
            Reservar turno
          </Link>
        </div>
      </div>
    </header>
  );
}
