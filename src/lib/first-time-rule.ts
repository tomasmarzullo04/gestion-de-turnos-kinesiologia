/**
 * Regla de negocio: restricción de horarios para el PRIMER turno de un paciente
 * en ciertos servicios (Opción B: la restricción se levanta cuando el paciente
 * YA ASISTIÓ —asistencia PRESENT— a una sesión de ESE servicio).
 *
 * MODELO (desde dic/2026): el primer turno de Kine y GYM es un TURNO INDIVIDUAL
 * DEDICADO de 40 min (1 primerizo por horario). Los días/horarios en los que se
 * ofrece son una LISTA EXPLÍCITA, elegida por el estudio (no se derivan de la
 * plantilla ni de rangos). Ese turno NO ocupa un cupo de la clase normal: se
 * materializa como un slot aparte (`is_first_time`, capacidad 1).
 *
 * Única fuente de verdad: la UI y el servidor leen de este módulo. La validación
 * autoritativa vive en el servidor; la UI solo refleja.
 */

import { formatDateKey } from "@/lib/datetime";

export interface FirstTimeRule {
  /** Slug del servicio (identificador estable, nunca el nombre visible). */
  slug: string;
  /** Mensaje en español para UI y servidor. */
  message: string;
  /** Estado vacío coherente cuando no hay turnos disponibles. */
  emptyMessage: string;
  /** Duración del turno individual de primer turno (min). */
  firstTimeSlotMinutes?: number;
}

/** Duración (min) por defecto del turno individual de primer turno (Kine y GYM). */
export const FIRST_TIME_SLOT_MINUTES = 40;

// NOTA: los DÍAS + HORARIOS del primer turno YA NO viven en el código. Son
// editables desde /admin/plantillas y se guardan en la tabla `first_time_slots`
// (ver first-time-slot.service.ts). Este módulo solo define QUÉ servicios tienen
// regla de primer turno y sus mensajes; la grilla de horarios es dato de la base.

/**
 * Servicios con regla de primer turno. IMPORTANTE: la clave es el `slug`
 * (estable), no el nombre visible.
 */
export const FIRST_TIME_RULES: Record<string, FirstTimeRule> = {
  // Kinesiología (slug interno "rehab").
  rehab: {
    slug: "rehab",
    message:
      "Tu primer turno de kinesiología es un turno individual de 40 min. Elegí día y horario de la lista.",
    emptyMessage:
      "No hay turnos disponibles para tu primer turno de kinesiología en los próximos días.",
    firstTimeSlotMinutes: FIRST_TIME_SLOT_MINUTES,
  },
  // GYM.
  gym: {
    slug: "gym",
    message:
      "Tu primer turno de gimnasio es un turno individual de 40 min. Elegí día y horario de la lista.",
    emptyMessage:
      "No hay turnos disponibles para tu primer turno de gimnasio en los próximos días.",
    firstTimeSlotMinutes: FIRST_TIME_SLOT_MINUTES,
  },
};

/** Slugs con regla de primer turno (para consultas y validaciones). */
export const FIRST_TIME_RULE_SLUGS = Object.keys(FIRST_TIME_RULES);

/** Slug interno de Kinesiología (estable; el nombre visible es "Kinesiología"). */
export const KINESIO_SLUG = "rehab";

// ── Excepciones puntuales por FECHA (bloqueo de PRIMER turno) ─────────────────

/** Sustantivo del servicio para los mensajes al primerizo (por slug estable). */
const FIRST_TIME_SERVICE_NOUN: Record<string, string> = {
  rehab: "kinesiología",
  gym: "gimnasio",
};

/**
 * Excepciones puntuales por FECHA: días en los que NO se ofrece ni se permite el
 * PRIMER turno de un servicio (SOLO a primerizos —quienes aún no asistieron—).
 * Clave = slug estable del servicio; valor = fechas "YYYY-MM-DD" en hora de
 * Argentina.
 *
 * - Auto-expira: pasada la fecha deja de afectar sola (la disponibilidad solo
 *   mira días futuros); no hay que borrar nada.
 * - No es un `if` con la fecha suelta: es una lista configurable y reusable.
 * - NO afecta a no-primerizos, ni a otros servicios, ni a otros días, ni a la
 *   carga manual del profesional (adminBook).
 */
export const FIRST_TIME_BLOCKED_DATES: Record<string, string[]> = {
  // Miércoles 26/08/2026: sin primeros turnos online de Kine ni GYM.
  rehab: ["2026-08-26"],
  gym: ["2026-08-26"],
};

/**
 * ¿La fecha (clave "YYYY-MM-DD" en hora Argentina) está bloqueada para el PRIMER
 * turno de ese servicio? `dateKey` debe venir ya en hora local (ver `TIMEZONE`),
 * no en UTC, para no bloquear el día equivocado en el borde de medianoche.
 */
export function isFirstTimeDateBlocked(
  slug: string | null | undefined,
  dateKey: string,
): boolean {
  if (!slug) return false;
  const dates = FIRST_TIME_BLOCKED_DATES[slug];
  return Array.isArray(dates) && dates.includes(dateKey);
}

/**
 * Mensaje claro y amable para el primerizo cuando su fecha está bloqueada. El
 * día se muestra en hora de Argentina (formateo de fecha-clave, sin correr el
 * día). Ej: "Los primeros turnos de kinesiología no están disponibles el
 * miércoles 26 de agosto de 2026. Podés elegir otro día."
 */
export function firstTimeBlockedMessage(slug: string, dateKey: string): string {
  const noun = FIRST_TIME_SERVICE_NOUN[slug] ?? "este servicio";
  return `Los primeros turnos de ${noun} no están disponibles el ${formatDateKey(dateKey)}. Podés elegir otro día.`;
}

/** Devuelve la regla del servicio (por slug), o `null` si no tiene. */
export function getFirstTimeRule(slug: string | null | undefined): FirstTimeRule | null {
  if (!slug) return null;
  return FIRST_TIME_RULES[slug] ?? null;
}

// ── Helpers de horario del primer turno ──────────────────────────────────────

function minutesToHM(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function hmToMinutes(hm: string): number {
  const [h, m] = hm.split(":").map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

/** Hora de fin ("HH:MM") de un turno de primer turno que empieza en `startTime`. */
export function firstTimeSlotEnd(
  startTime: string,
  minutes: number = FIRST_TIME_SLOT_MINUTES,
): string {
  return minutesToHM(hmToMinutes(startTime) + minutes);
}

/**
 * ÚNICO punto de decisión del caso especial. Devuelve `true` SOLO si el servicio
 * tiene modo de turnos individuales (firstTimeSlotMinutes) Y es el primer turno
 * del paciente. En cualquier otro caso `false` → todo funciona como siempre.
 */
export function usesIndividualFirstTime(
  slug: string | null | undefined,
  esPrimerTurno: boolean,
): boolean {
  if (!esPrimerTurno) return false;
  const rule = getFirstTimeRule(slug);
  return Boolean(rule?.firstTimeSlotMinutes);
}
