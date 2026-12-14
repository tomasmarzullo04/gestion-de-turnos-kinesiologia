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

/** Duración (min) del turno individual de primer turno (Kine y GYM). */
export const FIRST_TIME_SLOT_MINUTES = 40;

/**
 * Horarios de INICIO del primer turno por día de la semana (0 = domingo …
 * 6 = sábado, igual que `Date.getDay()`). Lista EXPLÍCITA elegida por el estudio
 * (compartida por Kine y GYM). Cada horario es un turno dedicado de 40 min con
 * tope de 1 primerizo; NO descuenta cupo de la clase normal de esa hora.
 *
 * Única fuente de verdad. Si el estudio cambia los horarios, se edita ACÁ (los
 * horarios deben caer dentro de la jornada que la plantilla tenga activa ese
 * día para que haya alguien atendiendo).
 *
 *  - Lunes:     15 · 16 · 16:40 · 17:20 · 18 · 18:40 · 20
 *  - Martes:    8 · 9 · 10 · 11
 *  - Miércoles: 9 · 9:40 · 10:20 · 11   ·   15 · 16 · 16:40 · 17:20 · 18 · 18:40 · 20
 *  - Jueves:    8 · 9 · 10 · 11
 *  - Viernes:   9 · 9:40 · 10:20 · 11
 */
export const FIRST_TIME_SLOTS_BY_DAY: Record<number, string[]> = {
  1: ["15:00", "16:00", "16:40", "17:20", "18:00", "18:40", "20:00"],
  2: ["08:00", "09:00", "10:00", "11:00"],
  3: [
    "09:00", "09:40", "10:20", "11:00",
    "15:00", "16:00", "16:40", "17:20", "18:00", "18:40", "20:00",
  ],
  4: ["08:00", "09:00", "10:00", "11:00"],
  5: ["09:00", "09:40", "10:20", "11:00"],
};

/** Servicios (slug estable) que usan la grilla de primer turno dedicada. */
export const FIRST_TIME_SLOT_SLUGS = ["rehab", "gym"] as readonly string[];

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

// ── Grilla explícita de primer turno (días + horarios dedicados de 40 min) ────

/** ¿El servicio usa la grilla de primer turno dedicada? */
export function isFirstTimeSlotService(slug: string | null | undefined): boolean {
  return Boolean(slug) && FIRST_TIME_SLOT_SLUGS.includes(slug as string);
}

/**
 * Horarios de inicio ("HH:MM") del primer turno para un día de la semana, o `[]`
 * si el servicio no usa la grilla o el día no tiene horarios. Unión única de la
 * lista explícita de ese día.
 */
export function firstTimeSlotStartsForDay(
  slug: string | null | undefined,
  dayOfWeek: number,
): string[] {
  if (!isFirstTimeSlotService(slug)) return [];
  return FIRST_TIME_SLOTS_BY_DAY[dayOfWeek] ?? [];
}

/** ¿`startTime` ("HH:MM") es un horario de primer turno válido ese día? */
export function isFirstTimeSlotStart(
  slug: string | null | undefined,
  dayOfWeek: number,
  startTime: string,
): boolean {
  return firstTimeSlotStartsForDay(slug, dayOfWeek).includes(startTime);
}

/** ¿El día de la semana admite el primer turno para esa regla? */
export function isFirstTimeDayAllowed(
  rule: FirstTimeRule | null | undefined,
  dayOfWeek: number,
): boolean {
  if (!rule) return false;
  return firstTimeSlotStartsForDay(rule.slug, dayOfWeek).length > 0;
}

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
