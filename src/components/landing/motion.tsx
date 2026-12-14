"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ *
 * Toolkit de motion liviano para la landing — sin dependencias.
 * Reveal on-scroll, tilt 3D (perspectiva CSS), botones magnéticos,
 * parallax, spotlight que sigue el cursor, barra de progreso y count-up.
 * Todo respeta `prefers-reduced-motion` y los gestos finos (hover/pointer).
 * ------------------------------------------------------------------ */

function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;
}

function finePointer() {
  if (typeof window === "undefined") return false;
  return window.matchMedia?.("(hover: hover) and (pointer: fine)").matches ?? false;
}

function inCapture() {
  if (typeof window !== "undefined") {
    if ((window as typeof window & { __APEX_CAPTURE__?: boolean }).__APEX_CAPTURE__) return true;
  }
  if (typeof document !== "undefined" && document.documentElement.classList.contains("capture-freeze")) {
    return true;
  }
  return false;
}

/* ---------------------------- Reveal ------------------------------ */

type RevealProps = {
  children: ReactNode;
  className?: string;
  /** desplazamiento inicial en px */
  y?: number;
  /** retardo en ms (para escalonar) */
  delay?: number;
  style?: CSSProperties;
  id?: string;
};

export function Reveal({ children, className, y, delay, style, id }: RevealProps) {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    if (!node) return;
    if (prefersReducedMotion() || inCapture()) {
      setShown(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setShown(true);
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -8% 0px" },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [node]);

  const vars = {
    "--reveal-y": y != null ? `${y}px` : undefined,
    "--reveal-delay": delay != null ? `${delay}ms` : undefined,
    ...style,
  } as CSSProperties;

  return (
    <div
      ref={setNode}
      id={id}
      className={cn("reveal", shown && "is-in", className)}
      style={vars}
    >
      {children}
    </div>
  );
}

/* ----------------------------- Tilt ------------------------------- */

type TiltProps = {
  children: ReactNode;
  className?: string;
  /** rotación máxima en grados */
  max?: number;
  /** escala al hacer hover */
  scale?: number;
  /** reflejo que sigue al cursor */
  glare?: boolean;
  style?: CSSProperties;
};

export function Tilt({ children, className, max = 7, scale = 1.015, glare = false, style }: TiltProps) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = useCallback(
    (e: ReactPointerEvent<HTMLDivElement>) => {
      const el = ref.current;
      if (!el || !finePointer() || prefersReducedMotion() || inCapture()) return;
      const r = el.getBoundingClientRect();
      const px = (e.clientX - r.left) / r.width;
      const py = (e.clientY - r.top) / r.height;
      el.style.setProperty("--ry", `${(px - 0.5) * 2 * max}deg`);
      el.style.setProperty("--rx", `${(0.5 - py) * 2 * max}deg`);
      el.style.setProperty("--ts", `${scale}`);
      if (glare) {
        el.style.setProperty("--mx", `${px * 100}%`);
        el.style.setProperty("--my", `${py * 100}%`);
        el.style.setProperty("--glare", "1");
      }
    },
    [max, scale, glare],
  );

  const reset = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--ts", "1");
    el.style.setProperty("--glare", "0");
  }, []);

  return (
    <div
      ref={ref}
      data-tilt
      className={cn("tilt", className)}
      style={style}
      onPointerMove={onMove}
      onPointerLeave={reset}
    >
      {children}
      {glare && <span aria-hidden className="tilt-glare" />}
    </div>
  );
}

/* --------------------------- Magnetic ----------------------------- */

export function Magnetic({
  children,
  className,
  strength = 0.4,
}: {
  children: ReactNode;
  className?: string;
  strength?: number;
}) {
  const ref = useRef<HTMLSpanElement>(null);

  const onMove = useCallback(
    (e: ReactPointerEvent<HTMLSpanElement>) => {
      const el = ref.current;
      if (!el || !finePointer() || prefersReducedMotion() || inCapture()) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) * strength;
      const y = (e.clientY - (r.top + r.height / 2)) * strength;
      el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
    },
    [strength],
  );

  const reset = useCallback(() => {
    const el = ref.current;
    if (el) el.style.transform = "translate3d(0,0,0)";
  }, []);

  return (
    <span
      ref={ref}
      className={cn("magnetic inline-flex", className)}
      onPointerMove={onMove}
      onPointerLeave={reset}
    >
      {children}
    </span>
  );
}

/* --------------------------- Parallax ----------------------------- */

export function Parallax({
  children,
  className,
  speed = 0.14,
  style,
}: {
  children: ReactNode;
  className?: string;
  speed?: number;
  style?: CSSProperties;
}) {
  const [node, setNode] = useState<HTMLElement | null>(null);

  useEffect(() => {
    if (!node || prefersReducedMotion()) return;
    let raf = 0;
    const update = () => {
      if (inCapture()) {
        node.style.transform = "";
        return;
      }
      const r = node.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const center = r.top + r.height / 2;
      const offset = center - vh / 2;
      node.style.transform = `translate3d(0, ${(-offset * speed).toFixed(1)}px, 0)`;
    };
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [node, speed]);

  return (
    <div ref={setNode} data-parallax className={className} style={style}>
      {children}
    </div>
  );
}

/* --------------------------- Spotlight ---------------------------- */

/** Host que expone --mx/--my según el cursor para capas `.spotlight-layer`. */
export function SpotlightHost({
  children,
  className,
  as: Tag = "div",
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "section";
}) {
  const ref = useRef<HTMLDivElement>(null);

  const onMove = useCallback((e: ReactPointerEvent<HTMLDivElement>) => {
    const el = ref.current;
    if (!el || !finePointer()) return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${((e.clientX - r.left) / r.width) * 100}%`);
    el.style.setProperty("--my", `${((e.clientY - r.top) / r.height) * 100}%`);
  }, []);

  return (
    <Tag ref={ref} className={cn("spotlight-host", className)} onPointerMove={onMove}>
      {children}
    </Tag>
  );
}

/* ------------------------- ScrollProgress ------------------------- */

export function ScrollProgress() {
  const [p, setP] = useState(0);
  useEffect(() => {
    const onScroll = () => {
      const doc = document.documentElement;
      const max = doc.scrollHeight - doc.clientHeight;
      setP(max > 0 ? Math.min(1, doc.scrollTop / max) : 0);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);

  return (
    <div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-0.5 origin-left bg-gradient-to-r from-secondary to-secondary/50"
      style={{ transform: `scaleX(${p})` }}
    />
  );
}

/* ---------------------------- CountUp ----------------------------- */

export function CountUp({
  to,
  suffix = "",
  duration = 1300,
  className,
}: {
  to: number;
  suffix?: string;
  duration?: number;
  className?: string;
}) {
  const [node, setNode] = useState<HTMLElement | null>(null);
  const [value, setValue] = useState(0);
  const done = useRef(false);

  useEffect(() => {
    if (!node) return;
    if (prefersReducedMotion() || inCapture()) {
      setValue(to);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting && !done.current) {
            done.current = true;
            const start = performance.now();
            const tick = (now: number) => {
              const t = Math.min(1, (now - start) / duration);
              const eased = 1 - Math.pow(1 - t, 3);
              setValue(Math.round(eased * to));
              if (t < 1) requestAnimationFrame(tick);
            };
            requestAnimationFrame(tick);
            io.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.6 },
    );
    io.observe(node);
    return () => io.disconnect();
  }, [node, to, duration]);

  return (
    <span ref={setNode} className={className}>
      {value}
      {suffix}
    </span>
  );
}
