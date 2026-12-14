import { randomUUID } from "node:crypto";

import { addDays, format } from "date-fns";

import {
  CANCELLATION_MIN_HOURS,
  ROLES,
  TIMEZONE,
  type Role,
} from "@/lib/constants";
import {
  FIRST_TIME_RULE_SLUGS,
  firstTimeBlockedMessage,
  getFirstTimeRule,
  isFirstTimeDateBlocked,
} from "@/lib/first-time-rule";
import { firstTimeSlotService } from "@/server/services/first-time-slot.service";
import { BOOKING_CONFIG } from "@/lib/booking-config";
import { parseLocalDateKey, toLocalDateKey } from "@/lib/datetime";
import { prisma } from "@/lib/db";
import { logger } from "@/lib/logger";
import { BusinessError } from "@/server/errors";
import { blockService } from "@/server/services/block.service";

/**
 * Capa de servicio de reservas — LO CRÍTICO.
 *
 * La reserva y la cancelación NUNCA leen cupos y luego escriben desde la app:
 * delegan en las funciones atómicas de Postgres `book_slot` / `cancel_booking`
 * (vía $queryRaw), que resuelven la concurrencia dentro de una transacción.
 * Esto evita sobre-reservas ante clics simultáneos.
 *
 * Las funciones señalan condiciones de negocio con errores cuyo texto contiene
 * un código conocido; acá los traducimos a mensajes claros en español y nunca
 * exponemos el error crudo de Postgres.
 */

// Código que lanza la función (en el mensaje) → mensaje para el usuario.
const ERROR_MESSAGES = {
  SLOT_FULL: "Esa franja se quedó sin cupos. Probá con otro horario.",
  ALREADY_BOOKED: "Ya tenés una reserva en esa franja.",
  SLOT_NOT_FOUND: "La franja no existe o fue eliminada.",
  SLOT_BLOCKED: "Esa franja está cerrada y no admite reservas.",
  BOOKING_NOT_FOUND: "No encontramos la reserva.",
  FORBIDDEN: "No tenés permiso para esta acción.",
  FIRST_TIME_TAKEN:
    "Ese horario de primer turno ya está ocupado. Elegí otro horario o día.",
} as const;

/** Traduce un error de Postgres a un BusinessError con mensaje claro. */
function rethrowAsBusiness(error: unknown): never {
  const parts: string[] = [];
  if (error && typeof error === "object") {
    const e = error as { message?: string; meta?: { message?: string } };
    if (e.meta?.message) parts.push(e.meta.message);
    if (e.message) parts.push(e.message);
  } else {
    parts.push(String(error));
  }
  const haystack = parts.join(" | ");

  for (const [code, message] of Object.entries(ERROR_MESSAGES)) {
    if (haystack.includes(code)) throw new BusinessError(message);
  }

  logger.error("Error de base no mapeado en reserva/cancelación", {
    error: haystack,
  });
  throw new BusinessError(
    "No se pudo completar la operación. Intentá nuevamente.",
  );
}

export const bookingService = {
  /**
   * Reserva un cupo de la franja. La capacidad y el bloqueo se validan de
   * forma atómica dentro de `book_slot`; acá solo agregamos un pre-chequeo
   * amable de existencia y de que la franja sea futura.
   *
   * Para el PRIMER turno de REHAB del paciente se valida la ventana de
   * días/horarios (ver más abajo). Si el paciente es `esPrimeraVez` (primera
   * reserva de cualquier servicio) se marca el tratamiento de 1 mes; esa lógica
   * es independiente de la ventana de REHAB.
   */
  async book(params: {
    slotId: string;
    userId: string;
    serviceId: string;
    notes?: string | null;
    esPrimeraVez?: boolean;
  }): Promise<BookResult> {
    const { slotId, userId, serviceId, notes, esPrimeraVez } = params;

    // Pre-chequeo + datos de la franja (para el evento posterior).
    const check = await prisma.$queryRaw<
      {
        is_future: boolean;
        date: string;
        start_time: string;
        end_time: string;
        day_of_week: number;
        start_hour: number;
        service_id: string | null;
        service_slug: string | null;
      }[]
    >`
      SELECT ((s.date + s.start_time) AT TIME ZONE ${TIMEZONE}) > now() AS is_future,
             s.date::text AS date,
             to_char(s.start_time, 'HH24:MI') AS start_time,
             to_char(s.end_time, 'HH24:MI') AS end_time,
             extract(dow FROM s.date)::int AS day_of_week,
             extract(hour FROM s.start_time)::int AS start_hour,
             s.service_id::text AS service_id,
             sv.slug AS service_slug
      FROM slots s
      LEFT JOIN services sv ON sv.id = s.service_id
      WHERE s.id = ${slotId}::uuid
    `;
    if (check.length === 0) {
      throw new BusinessError(ERROR_MESSAGES.SLOT_NOT_FOUND);
    }
    const slot = check[0]!;
    if (!slot.is_future) {
      throw new BusinessError("Esa franja ya pasó. Elegí un horario futuro.");
    }

    // ── Bloqueos de la tabla blocks (grano grueso) ──────────────────────
    const blockCheck = await blockService.checkSlot(
      slot.date,
      slot.start_time,
      slot.service_id,
    );
    if (blockCheck.totalBlocked) {
      throw new BusinessError("Esa franja está bloqueada y no admite reservas.");
    }

    let isPrimerizo = esPrimeraVez ?? false;
    const firstTimeRuleForBlock = getFirstTimeRule(slot.service_slug);
    if (firstTimeRuleForBlock && !isPrimerizo) {
       isPrimerizo = !(await this.hasClearedFirstTime(userId, firstTimeRuleForBlock.slug));
    }

    if (blockCheck.firstTimeBlocked && isPrimerizo) {
      throw new BusinessError(
        "Esa franja no está disponible para tu primer turno. Probá con otro horario.",
      );
    }

    // ── Regla acotada: PRIMER turno del servicio (por servicio) ───────────
    // Aplica solo a servicios con regla (ver first-time-rule.ts). La restricción
    // se mantiene hasta que el paciente ASISTIÓ a una sesión de ESE servicio
    // (asistencia PRESENT); ver `hasClearedFirstTime`. Mientras no haya un
    // PRESENT, un primerizo NO reserva clases normales de ese servicio por este
    // flujo: su primer turno es un turno individual dedicado (grilla de primer
    // turno). Validamos contra el servicio REAL de la franja (no un parámetro
    // que el cliente podría falsear): el servidor es la verdad; la UI refleja.
    const rule = getFirstTimeRule(slot.service_slug);
    if (rule && slot.service_id) {
      const cleared = await this.hasClearedFirstTime(userId, rule.slug);
      if (!cleared) {
        // Excepción puntual por fecha (solo primerizos). `slot.date` es la fecha
        // de calendario (día local) de la franja, así que compara el día correcto.
        if (isFirstTimeDateBlocked(rule.slug, slot.date)) {
          throw new BusinessError(firstTimeBlockedMessage(rule.slug, slot.date));
        }
        // El PRIMER turno (Kine y GYM) es un turno individual DEDICADO: se saca
        // desde la grilla de primer turno ("Turno único"), no desde una clase
        // normal. Un primerizo no reserva clases normales hasta ASISTIR a su
        // primer turno (hasClearedFirstTime). `rule.message` ya lo explica.
        throw new BusinessError(rule.message);
      }
    }

    try {
      // book_slot copia service_id del slot automáticamente. Un primerizo de un
      // servicio con regla nunca llega acá (fue derivado a la grilla de primer
      // turno); este camino es para turnos normales (no-primerizos o servicios
      // sin regla de primer turno).
      const rows = await prisma.$queryRaw<{ booking_id: string | null }[]>`
            SELECT b.id AS booking_id
            FROM book_slot(${slotId}::uuid, ${userId}::text, ${notes ?? null}::text) AS b
          `;

      // ── Marcar primera vez completada y asignar tratamiento ────────────
      if (esPrimeraVez) {
        await prisma.$executeRaw`
          UPDATE "User"
          SET es_primera_vez = false,
              tratamiento_inicio = now(),
              tratamiento_fin = now() + interval '1 month',
              numero_sesion_actual = 1
          WHERE id = ${userId}
        `;
      } else {
        // Incrementar número de sesión
        await prisma.$executeRaw`
          UPDATE "User"
          SET numero_sesion_actual = numero_sesion_actual + 1
          WHERE id = ${userId} AND role = 'PATIENT'
        `;
      }

      logger.info("Reserva creada", { slotId, userId, serviceId });
      return {
        bookingId: rows[0]?.booking_id ?? null,
        date: slot.date,
        startTime: slot.start_time,
        endTime: slot.end_time,
        isFirstTime: esPrimeraVez ?? false,
      };
    } catch (error) {
      rethrowAsBusiness(error);
    }
  },

  /**
   * El profesional carga un turno a un paciente. Dentro de cupo usa `book_slot`
   * (atómico). Si la franja está llena y `override`, inserta un SOBRECUPO de
   * forma atómica (lock `FOR UPDATE`), marcado (`is_override`) y auditado
   * (`override_by`). El sobrecupo excepciona SOLO el cupo: se siguen respetando
   * franja bloqueada, duplicado y la ventana del primer REHAB.
   */
  async adminBook(params: {
    slotId: string;
    userId: string;
    notes?: string | null;
    override: boolean;
    adminId: string;
  }): Promise<{ bookingId: string | null; override: boolean }> {
    const { slotId, userId, notes, override, adminId } = params;

    const rows = await prisma.$queryRaw<
      {
        service_id: string | null;
        service_slug: string | null;
        dow: number;
        start_time: string;
        capacity: number;
        booked_count: number;
        is_blocked: boolean;
        is_future: boolean;
      }[]
    >`
      SELECT s.service_id::text AS service_id,
             sv.slug AS service_slug,
             extract(dow FROM s.date)::int AS dow,
             to_char(s.start_time, 'HH24:MI') AS start_time,
             s.capacity, s.booked_count, s.is_blocked,
             ((s.date + s.start_time) AT TIME ZONE ${TIMEZONE}) > now() AS is_future
      FROM slots s
      LEFT JOIN services sv ON sv.id = s.service_id
      WHERE s.id = ${slotId}::uuid
    `;
    const slot = rows[0];
    if (!slot) throw new BusinessError(ERROR_MESSAGES.SLOT_NOT_FOUND);
    if (slot.is_blocked) throw new BusinessError(ERROR_MESSAGES.SLOT_BLOCKED);
    if (!slot.is_future) {
      throw new BusinessError("Esa franja ya pasó. Elegí un horario futuro.");
    }

    // Regla del primer turno del servicio (se respeta incluso en sobrecupo).
    const rule = getFirstTimeRule(slot.service_slug);
    if (rule && slot.service_id) {
      const cleared = await this.hasClearedFirstTime(userId, rule.slug);
      if (!cleared && !(await firstTimeSlotService.isAllowed(slot.service_id, slot.dow, slot.start_time))) {
        throw new BusinessError(rule.message);
      }
    }

    const wasFull = slot.booked_count >= slot.capacity;

    if (override && wasFull) {
      const bookingId = await prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM slots WHERE id = ${slotId}::uuid FOR UPDATE`;
        const dup = await tx.$queryRaw<{ id: string }[]>`
          SELECT id FROM bookings
          WHERE slot_id = ${slotId}::uuid AND user_id = ${userId}::text AND status <> 'CANCELLED'
        `;
        if (dup.length > 0) throw new BusinessError(ERROR_MESSAGES.ALREADY_BOOKED);
        const ins = await tx.$queryRaw<{ id: string }[]>`
          INSERT INTO bookings (slot_id, user_id, service_id, status, notes, is_override, override_by)
          VALUES (${slotId}::uuid, ${userId}::text, ${slot.service_id}::uuid, 'CONFIRMED',
                  ${notes ?? null}, true, ${adminId})
          RETURNING id
        `;
        await tx.$executeRaw`
          UPDATE slots SET booked_count = booked_count + 1 WHERE id = ${slotId}::uuid
        `;
        return ins[0]?.id ?? null;
      });
      logger.info("Sobrecupo cargado", { slotId, userId, adminId });
      return { bookingId, override: true };
    }

    // Dentro de cupo (o sin override): book_slot resuelve la concurrencia.
    try {
      const booked = await prisma.$queryRaw<{ booking_id: string | null }[]>`
        SELECT b.id AS booking_id
        FROM book_slot(${slotId}::uuid, ${userId}::text, ${notes ?? null}::text) AS b
      `;
      logger.info("Turno cargado por profesional", { slotId, userId, adminId });
      return { bookingId: booked[0]?.booking_id ?? null, override: false };
    } catch (error) {
      rethrowAsBusiness(error);
    }
  },

  /**
   * Cancela una reserva propia. Para pacientes se aplica la ventana mínima de
   * antelación (`CANCELLATION_MIN_HOURS`); la liberación del cupo la hace
   * `cancel_booking` de forma atómica.
   */
  async cancel(params: {
    bookingId: string;
    userId: string;
    role: Role;
  }): Promise<void> {
    const { bookingId, userId, role } = params;

    const rows = await prisma.$queryRaw<{ starts_at: Date }[]>`
      SELECT ((s.date + s.start_time) AT TIME ZONE ${TIMEZONE}) AS starts_at
      FROM bookings b
      JOIN slots s ON s.id = b.slot_id
      WHERE b.id = ${bookingId}::uuid
        AND b.status <> 'CANCELLED'
        AND b.user_id = ${userId}::text
    `;
    if (rows.length === 0) {
      throw new BusinessError(ERROR_MESSAGES.BOOKING_NOT_FOUND);
    }

    if (role === ROLES.PATIENT) {
      const limit = Date.now() + CANCELLATION_MIN_HOURS * 3_600_000;
      if (rows[0]!.starts_at.getTime() < limit) {
        throw new BusinessError(
          `Solo podés cancelar con al menos ${CANCELLATION_MIN_HOURS}h de antelación. Escribinos a recepción.`,
        );
      }
    }

    try {
      // $executeRaw no intenta deserializar el resultado (cancel_booking
      // devuelve la fila bookings / void).
      await prisma.$executeRaw`
        SELECT cancel_booking(${bookingId}::uuid, ${userId}::text)
      `;
      logger.info("Reserva cancelada", { bookingId, userId, role });
    } catch (error) {
      rethrowAsBusiness(error);
    }
  },

  /**
   * Cancela como ADMIN: resuelve el dueño de la reserva y llama a la función
   * con ese user_id (la función valida pertenencia). Sin ventana de antelación.
   */
  async adminCancel(bookingId: string, adminId?: string): Promise<void> {
    const rows = await prisma.$queryRaw<{ user_id: string }[]>`
      SELECT user_id FROM bookings
      WHERE id = ${bookingId}::uuid AND status <> 'CANCELLED'
    `;
    if (rows.length === 0) {
      throw new BusinessError(ERROR_MESSAGES.BOOKING_NOT_FOUND);
    }
    const ownerId = rows[0]!.user_id;
    try {
      await prisma.$executeRaw`
        SELECT cancel_booking(${bookingId}::uuid, ${ownerId}::text)
      `;
      await this.auditCancel(bookingId, adminId);
      logger.info("Reserva cancelada por admin", { bookingId, adminId });
    } catch (error) {
      rethrowAsBusiness(error);
    }
  },

  /**
   * Cancela como ADMIN todos los turnos FUTUROS de una serie (turno fijo). Cada
   * fecha pasa por `cancel_booking` (atómico, libera cupo). Los pasados no se
   * tocan. Devuelve cuántos se cancelaron.
   */
  async adminCancelSeries(recurrenceId: string, adminId?: string): Promise<number> {
    const future = await prisma.$queryRaw<{ id: string; user_id: string }[]>`
      SELECT b.id, b.user_id
      FROM bookings b
      JOIN slots s ON s.id = b.slot_id
      WHERE b.recurrence_id = ${recurrenceId}::uuid
        AND b.status <> 'CANCELLED'
        AND ((s.date + s.start_time) AT TIME ZONE ${TIMEZONE}) >= now()
    `;
    for (const row of future) {
      await prisma.$executeRaw`
        SELECT cancel_booking(${row.id}::uuid, ${row.user_id}::text)
      `;
      await this.auditCancel(row.id, adminId);
    }
    logger.info("Serie cancelada por admin", { recurrenceId, adminId, cancelled: future.length });
    return future.length;
  },

  /** Auditoría de cancelación (best-effort: no rompe si faltan las columnas). */
  async auditCancel(bookingId: string, adminId?: string): Promise<void> {
    if (!adminId) return;
    try {
      await prisma.$executeRaw`
        UPDATE bookings SET cancelled_by = ${adminId}, cancelled_at = now()
        WHERE id = ${bookingId}::uuid
      `;
    } catch {
      /* columnas cancelled_by/at pendientes de migración */
    }
  },

  /**
   * Reservas CONFIRMADAS de un paciente en una fecha concreta. Sirve para avisar
   * que ya tiene un turno ese día (posible duplicado) antes de sacar otro.
   */
  async getSameDayBookings(userId: string, dateKey: string): Promise<SameDayBooking[]> {
    const rows = await prisma.$queryRaw<
      { id: string; start_time: string; end_time: string; service_name: string | null }[]
    >`
      SELECT b.id,
             to_char(s.start_time, 'HH24:MI') AS start_time,
             to_char(s.end_time, 'HH24:MI') AS end_time,
             sv.name AS service_name
      FROM bookings b
      JOIN slots s ON s.id = b.slot_id
      LEFT JOIN services sv ON sv.id = b.service_id
      WHERE b.user_id = ${userId}::text
        AND b.status = 'CONFIRMED'
        AND s.date = ${dateKey}::date
      ORDER BY s.start_time
    `;
    return rows.map((r) => ({
      bookingId: r.id,
      startTime: r.start_time,
      endTime: r.end_time,
      serviceName: r.service_name,
    }));
  },

  /** Reservas de un paciente (próximas e históricas), listo para mostrar. */
  async listForUser(userId: string): Promise<MyBooking[]> {
    const rows = await prisma.$queryRaw<
      {
        id: string;
        status: string;
        notes: string | null;
        date: string;
        start_time: string;
        end_time: string;
        starts_at: Date;
        service_name: string | null;
        service_color: string | null;
      }[]
    >`
      SELECT b.id, b.status, b.notes,
             s.date::text AS date,
             to_char(s.start_time, 'HH24:MI') AS start_time,
             to_char(s.end_time, 'HH24:MI') AS end_time,
             ((s.date + s.start_time) AT TIME ZONE ${TIMEZONE}) AS starts_at,
             sv.name AS service_name,
             sv.color AS service_color
      FROM bookings b
      JOIN slots s ON s.id = b.slot_id
      LEFT JOIN services sv ON sv.id = b.service_id
      WHERE b.user_id = ${userId}::text
      ORDER BY s.date DESC, s.start_time DESC
    `;

    // Agrupación de series (turnos fijos). Resiliente: si la columna aún no
    // existe (migración pendiente), no hay series y la lista no se rompe.
    let recMap = new Map<string, string>();
    try {
      const rec = await prisma.$queryRaw<{ id: string; recurrence_id: string | null }[]>`
        SELECT id, recurrence_id::text AS recurrence_id
        FROM bookings
        WHERE user_id = ${userId}::text AND recurrence_id IS NOT NULL
      `;
      recMap = new Map(rec.filter((r) => r.recurrence_id).map((r) => [r.id, r.recurrence_id!]));
    } catch {
      recMap = new Map();
    }

    return rows.map((r) => ({
      id: r.id,
      status: r.status,
      notes: r.notes,
      date: r.date,
      startTime: r.start_time,
      endTime: r.end_time,
      startsAtISO: r.starts_at.toISOString(),
      serviceName: r.service_name,
      serviceColor: r.service_color,
      recurrenceId: recMap.get(r.id) ?? null,
    }));
  },

  /**
   * ¿El paciente ya CUMPLIÓ el primer turno de un servicio (Opción B)?
   *
   * La restricción de ventana se levanta SOLO cuando existe una reserva de ESE
   * servicio con asistencia PRESENT. Tener reservas futuras NO alcanza: hasta
   * que haya un PRESENT, toda reserva nueva del servicio debe caer en ventana.
   *
   * Fuente de verdad única: la usan la UI y el servidor. Identifica el servicio
   * por `slug` (estable), nunca por nombre.
   */
  async hasClearedFirstTime(userId: string, slug: string): Promise<boolean> {
    const rows = await prisma.$queryRaw<{ ok: boolean }[]>`
      SELECT EXISTS (
        SELECT 1
        FROM bookings b
        JOIN attendances a ON a.booking_id = b.id
        WHERE b.user_id = ${userId}::text
          AND b.service_id = (SELECT id FROM services WHERE slug = ${slug})
          AND a.status = 'PRESENT'
      ) AS ok
    `;
    return rows[0]?.ok ?? false;
  },

  /**
   * ¿El paciente YA tiene reservado (a futuro) su turno dedicado de primer turno
   * de ESE servicio? El primer turno es UNA sola vez: mientras haya una reserva
   * CONFIRMED sobre una franja `is_first_time` del servicio con fecha futura, no
   * se le ofrece —ni puede sacar— otro. Recién cuando ASISTA (PRESENT →
   * `hasClearedFirstTime`) pasa a los turnos normales.
   */
  async hasUpcomingFirstTimeBooking(userId: string, serviceId: string): Promise<boolean> {
    const rows = await prisma.$queryRaw<{ ok: boolean }[]>`
      SELECT EXISTS (
        SELECT 1
        FROM bookings b
        JOIN slots s ON s.id = b.slot_id
        WHERE b.user_id = ${userId}::text
          AND b.status = 'CONFIRMED'
          AND s.is_first_time = true
          AND s.service_id = ${serviceId}::uuid
          AND ((s.date + s.start_time) AT TIME ZONE ${TIMEZONE}) > now()
      ) AS ok
    `;
    return rows[0]?.ok ?? false;
  },

  /**
   * Slugs con regla de primer turno que el paciente TODAVÍA no cumplió (sigue
   * restringido a ventana). Para que la UI refleje la restricción por servicio.
   */
  async getFirstTimeRestrictedSlugs(userId: string): Promise<string[]> {
    const restricted: string[] = [];
    for (const slug of FIRST_TIME_RULE_SLUGS) {
      const cleared = await this.hasClearedFirstTime(userId, slug);
      if (!cleared) restricted.push(slug);
    }
    return restricted;
  },

  // ── Primer turno DEDICADO (Kine y GYM): turnos individuales de 40 min ──────
  // Los días/horarios salen de la lista EXPLÍCITA (FIRST_TIME_SLOTS_BY_DAY). Cada
  // turno se materializa como un slot aparte (is_first_time, cap 1) → 1 primerizo
  // por horario, sin descontar cupo de la clase normal. Aislado detrás de
  // (servicio con regla + primerizo); NO toca el flujo de clases normales.

  /**
   * Disponibilidad VIRTUAL de turnos de primer turno de un servicio. La grilla
   * sale de la lista explícita (no de la plantilla); no materializa nada; marca
   * como tomados los turnos ya reservados (slot is_first_time con cupo ocupado).
   *
   * Devuelve `{ alreadyBooked, days }`:
   *  - `days: []` si el paciente ya cumplió o el servicio no usa la grilla.
   *  - `alreadyBooked: true` (y `days: []`) si YA reservó su primer turno a
   *    futuro: es UNA sola vez, así que la UI muestra el mensaje correspondiente.
   */
  async getFirstTimeAvailability(
    userId: string,
    serviceId: string,
  ): Promise<{
    alreadyBooked: boolean;
    days: {
      date: string;
      turnos: { startTime: string; endTime: string; available: boolean }[];
    }[];
  }> {
    const svcRow = await prisma.$queryRaw<{ slug: string }[]>`
      SELECT slug FROM services WHERE id = ${serviceId}::uuid
    `;
    const slug = svcRow[0]?.slug;
    const rule = getFirstTimeRule(slug);
    if (!slug || !rule?.firstTimeSlotMinutes) return { alreadyBooked: false, days: [] };
    if (await this.hasClearedFirstTime(userId, slug)) {
      return { alreadyBooked: false, days: [] };
    }
    // El primer turno es una sola vez: si ya tiene uno a futuro, no ofrecemos la
    // grilla; la UI muestra el mensaje correspondiente.
    if (await this.hasUpcomingFirstTimeBooking(userId, serviceId)) {
      return { alreadyBooked: true, days: [] };
    }

    // Turnos dedicados ya tomados (materializados y con cupo ocupado).
    const takenRows = await prisma.$queryRaw<{ d: string; t: string }[]>`
      SELECT to_char(date, 'YYYY-MM-DD') AS d, to_char(start_time, 'HH24:MI') AS t
      FROM slots
      WHERE service_id = ${serviceId}::uuid
        AND is_first_time = true
        AND booked_count >= 1
        AND date >= current_date
    `;
    const taken = new Set(takenRows.map((r) => `${r.d}|${r.t}`));

    // "Ahora" en hora de Argentina, para descartar turnos pasados de hoy.
    const nowRows = await prisma.$queryRaw<{ now_key: string; now_hm: string }[]>`
      SELECT to_char(now() AT TIME ZONE ${TIMEZONE}, 'YYYY-MM-DD') AS now_key,
             to_char(now() AT TIME ZONE ${TIMEZONE}, 'HH24:MI')   AS now_hm
    `;
    const nowKey = nowRows[0]?.now_key ?? "";
    const nowHm = nowRows[0]?.now_hm ?? "";

    // Bloqueos de la tabla `blocks`: TOTAL o de PRIMER turno (FIRST_TIME) impiden
    // ofrecer el turno. Se traen una vez y se evalúan en memoria (fechas y horas
    // en texto comparan lexicográfico = orden cronológico).
    const blockRows = await prisma.$queryRaw<
      { block_type: string; date_from: string; date_to: string; time_from: string | null; time_to: string | null }[]
    >`
      SELECT block_type,
             date_from::text AS date_from,
             date_to::text   AS date_to,
             CASE WHEN time_from IS NOT NULL THEN to_char(time_from, 'HH24:MI') END AS time_from,
             CASE WHEN time_to   IS NOT NULL THEN to_char(time_to,   'HH24:MI') END AS time_to
      FROM blocks
      WHERE deleted_at IS NULL
        AND block_type IN ('TOTAL', 'FIRST_TIME')
        AND (service_id IS NULL OR service_id = ${serviceId}::uuid)
        AND date_to >= current_date
    `;
    const isBlockedTurno = (dateKey: string, startTime: string): boolean =>
      blockRows.some(
        (b) =>
          dateKey >= b.date_from &&
          dateKey <= b.date_to &&
          (b.time_from === null || startTime >= b.time_from) &&
          (b.time_to === null || startTime < b.time_to),
      );

    // Grilla configurada (editable desde /admin/plantillas): dow → [{start,end}].
    const grid = await firstTimeSlotService.getGrid(serviceId);

    const today = parseLocalDateKey(toLocalDateKey(new Date()));
    const out: {
      date: string;
      turnos: { startTime: string; endTime: string; available: boolean }[];
    }[] = [];

    for (let i = 0; i < BOOKING_CONFIG.generationDays; i++) {
      const d = addDays(today, i);
      const dateKey = format(d, "yyyy-MM-dd");
      // Excepción puntual: fecha bloqueada para el primer turno → no se ofrece.
      if (isFirstTimeDateBlocked(slug, dateKey)) continue;
      const dow = d.getDay();

      const turnos: { startTime: string; endTime: string; available: boolean }[] = [];
      for (const { start, end } of grid.get(dow) ?? []) {
        if (dateKey === nowKey && start <= nowHm) continue;
        turnos.push({
          startTime: start,
          endTime: end,
          available: !taken.has(`${dateKey}|${start}`) && !isBlockedTurno(dateKey, start),
        });
      }

      turnos.sort((a, b) => a.startTime.localeCompare(b.startTime));
      if (turnos.length > 0) out.push({ date: dateKey, turnos });
    }
    return { alreadyBooked: false, days: out };
  },

  /**
   * Reserva un turno dedicado de primer turno (Kine o GYM). Valida (primerizo +
   * horario en la lista explícita + no bloqueado + futuro), materializa el slot
   * cap 1 de forma atómica (índice único parcial) y reserva con `book_slot`
   * (mismo mecanismo de siempre → concurrencia garantizada). El servicio se
   * identifica por `serviceId` (su slug se resuelve acá, nunca lo manda el cliente).
   */
  async bookFirstTime(params: {
    userId: string;
    serviceId: string;
    date: string;
    startTime: string;
    notes?: string | null;
  }): Promise<{
    bookingId: string | null;
    serviceId: string;
    date: string;
    startTime: string;
    endTime: string;
  }> {
    const { userId, serviceId, date, startTime, notes } = params;

    const svcRow = await prisma.$queryRaw<{ slug: string }[]>`
      SELECT slug FROM services WHERE id = ${serviceId}::uuid
    `;
    const slug = svcRow[0]?.slug;
    const rule = getFirstTimeRule(slug);
    if (!slug || !rule?.firstTimeSlotMinutes) {
      throw new BusinessError("Este modo no está disponible.");
    }
    if (await this.hasClearedFirstTime(userId, slug)) {
      throw new BusinessError("Ya no estás en tu primer turno.");
    }
    // Autoridad del servidor: el primer turno es UNA sola vez. Si el paciente ya
    // tiene uno reservado a futuro, se rechaza (no puede pre-reservar varios).
    if (await this.hasUpcomingFirstTimeBooking(userId, serviceId)) {
      throw new BusinessError(
        "Ya tenés tu primer turno reservado. Cuando asistas, vas a poder sacar turnos normales.",
      );
    }
    // Excepción puntual por fecha (solo primerizos): `date` es la fecha-clave en
    // hora Argentina que eligió el paciente. Autoridad del servidor.
    if (isFirstTimeDateBlocked(slug, date)) {
      throw new BusinessError(firstTimeBlockedMessage(slug, date));
    }

    const day = parseLocalDateKey(date);
    // El horario debe existir en la grilla configurada del servicio para ese día
    // (fuente de verdad: tabla first_time_slots, editable desde /admin/plantillas).
    const match = await firstTimeSlotService.getSlot(serviceId, day.getDay(), startTime);
    if (!match) {
      throw new BusinessError("Ese horario no es un turno válido para tu primer turno.");
    }
    const endTime = match.end;

    // Bloqueos de la tabla `blocks`. Este flujo es SIEMPRE de un primerizo, así
    // que tanto un bloqueo TOTAL como uno de PRIMER turno (FIRST_TIME) impiden
    // reservar. Autoridad del servidor.
    const block = await blockService.checkSlot(date, startTime, serviceId);
    if (block.totalBlocked) {
      throw new BusinessError("Esa franja está bloqueada y no admite reservas.");
    }
    if (block.firstTimeBlocked) {
      throw new BusinessError(
        "Esa franja no está disponible para tu primer turno. Probá con otro horario.",
      );
    }

    const fut = await prisma.$queryRaw<{ ok: boolean }[]>`
      SELECT ((${date}::date + ${startTime}::time) AT TIME ZONE ${TIMEZONE}) > now() AS ok
    `;
    if (!fut[0]?.ok) {
      throw new BusinessError("Ese turno ya pasó. Elegí uno futuro.");
    }

    // Materialización atómica: 1 solo slot por (servicio, fecha, hora) gracias al
    // índice único parcial. Si ya existe (otro lo materializó), lo tomamos.
    const ins = await prisma.$queryRaw<{ id: string }[]>`
      INSERT INTO slots (professional_id, service_id, date, start_time, end_time, capacity, is_first_time)
      VALUES (NULL, ${serviceId}::uuid, ${date}::date, ${startTime}::time, ${endTime}::time, 1, true)
      ON CONFLICT (service_id, date, start_time) WHERE is_first_time DO NOTHING
      RETURNING id
    `;
    let slotId = ins[0]?.id ?? null;
    if (!slotId) {
      const existing = await prisma.$queryRaw<{ id: string }[]>`
        SELECT id FROM slots
        WHERE service_id = ${serviceId}::uuid AND is_first_time = true
          AND date = ${date}::date AND start_time = ${startTime}::time
      `;
      slotId = existing[0]?.id ?? null;
    }
    if (!slotId) throw new BusinessError("No se pudo reservar el turno. Reintentá.");

    try {
      const booked = await prisma.$queryRaw<{ booking_id: string | null }[]>`
        SELECT b.id AS booking_id
        FROM book_slot(${slotId}::uuid, ${userId}::text, ${notes ?? null}::text) AS b
      `;
      logger.info("Primer turno dedicado (40 min) reservado", { userId, serviceId, date, startTime });
      return { bookingId: booked[0]?.booking_id ?? null, serviceId, date, startTime, endTime };
    } catch (error) {
      rethrowAsBusiness(error);
    }
  },

  /** Horarios de inicio disponibles (distintos) de un servicio a futuro. */
  async getServiceStartTimes(serviceId: string): Promise<string[]> {
    const rows = await prisma.$queryRaw<{ start_time: string }[]>`
      SELECT DISTINCT to_char(start_time, 'HH24:MI') AS start_time
      FROM slots
      WHERE service_id = ${serviceId}::uuid
        AND date >= current_date
        AND NOT is_blocked
        AND NOT is_first_time
      ORDER BY start_time
    `;
    return rows.map((r) => r.start_time);
  },

  /**
   * Turno fijo: genera una reserva por cada fecha del rango cuyo día de la
   * semana esté en `daysOfWeek`, al horario `startTime`, para el servicio dado.
   *
   * Cada fecha se reserva con `book_slot` (lock atómico) → no sobre-reserva. La
   * generación es secuencial (sin transacción gigante). Las fechas sin cupo o
   * sin franja NO abortan la operación: se reportan por separado. Respeta la
   * regla del primer turno de REHAB (cada fecha debe caer en ventana mientras el
   * paciente no esté libre).
   */
  async bookSeries(params: {
    userId: string;
    serviceId: string;
    daysOfWeek: number[];
    startTime: string;
    toDate: string;
    notes?: string | null;
    esPrimeraVez?: boolean;
  }): Promise<SeriesResult> {
    const { userId, serviceId, daysOfWeek, startTime, toDate, notes, esPrimeraVez } = params;

    // Guardia: la columna recurrence_id debe existir (migración aplicada).
    try {
      await prisma.$queryRaw`SELECT recurrence_id FROM bookings LIMIT 1`;
    } catch {
      throw new BusinessError(
        "Los turnos fijos no están disponibles todavía. Probá más tarde.",
      );
    }

    const today = parseLocalDateKey(toLocalDateKey(new Date()));
    const end = parseLocalDateKey(toDate);
    if (end < today) {
      throw new BusinessError("La fecha final ya pasó. Elegí una fecha futura.");
    }
    // Horizonte máximo para no generar series gigantes.
    const maxEnd = addDays(today, 120);
    const lastDate = end > maxEnd ? maxEnd : end;

    // ¿El servicio tiene regla de primer turno? ¿El paciente ya la cumplió?
    const svc = await prisma.$queryRaw<{ slug: string }[]>`
      SELECT slug FROM services WHERE id = ${serviceId}::uuid
    `;
    const rule = getFirstTimeRule(svc[0]?.slug);
    const cleared = rule ? await this.hasClearedFirstTime(userId, rule.slug) : true;

    // Grilla de primer turno del servicio (editable desde /admin/plantillas).
    // Solo hace falta si el paciente es primerizo de un servicio con regla.
    const firstTimeGrid =
      rule && !cleared ? await firstTimeSlotService.getGrid(serviceId) : null;

    // Primer turno dentro de una serie: el PRIMER turno del paciente (si es
    // primerizo y el servicio tiene regla) debe respetar el tope de 1 primerizo
    // por horario. Más abajo, la PRIMERA fecha que se reserva de un primerizo pasa
    // por `book_slot_first_time` (cupo + tope + marca is_first_time); las
    // siguientes son turnos recurrentes normales. Así el primerizo PUEDE sacar
    // turno fijo, pero el primer día tiene que caer en un horario de la grilla de
    // primer turno (si no, esa fecha se reporta y se prueba la siguiente).

    const recurrenceId = randomUUID();
    const days = new Set(daysOfWeek);
    const results: SeriesItemResult[] = [];
    // ¿Ya se tomó el "primer turno" (capado) de este primerizo en la serie?
    let firstTurnBooked = false;

    for (let d = today; d <= lastDate; d = addDays(d, 1)) {
      if (!days.has(d.getDay())) continue;
      const dateKey = format(d, "yyyy-MM-dd");

      const slotRows = await prisma.$queryRaw<
        { id: string; end_time: string; dow: number }[]
      >`
        SELECT s.id,
               to_char(s.end_time, 'HH24:MI') AS end_time,
               extract(dow FROM s.date)::int AS dow
        FROM slots s
        WHERE s.service_id = ${serviceId}::uuid
          AND s.date = ${dateKey}::date
          AND s.start_time = ${startTime}::time
          AND NOT s.is_blocked
          AND ((s.date + s.start_time) AT TIME ZONE ${TIMEZONE}) > now()
      `;
      const slot = slotRows[0];
      if (!slot) {
        results.push({ date: dateKey, startTime, endTime: null, status: "no_slot" });
        continue;
      }

      // ¿Esta fecha es el PRIMER turno (capado) de un primerizo? Solo hasta que
      // se reserve uno: la primera fecha válida de un primerizo es su primer turno.
      const isFirstTurnAttempt = rule != null && !cleared && !firstTurnBooked;

      // El primer turno debe caer en un horario de la grilla de primer turno de
      // ese día. Fuera de eso, esa fecha no sirve como primer turno (se omite).
      if (
        isFirstTurnAttempt &&
        !(firstTimeGrid?.get(slot.dow)?.some((x) => x.start === startTime) ?? false)
      ) {
        results.push({ date: dateKey, startTime, endTime: slot.end_time, status: "rehab_window" });
        continue;
      }

      // Bloqueos de la tabla blocks (grano grueso). FIRST_TIME aplica al primerizo.
      const seriesBlock = await blockService.checkSlot(
        dateKey,
        startTime,
        serviceId,
      );
      if (
        seriesBlock.totalBlocked ||
        ((seriesBlock.firstTimeBlocked) && rule != null && !cleared)
      ) {
        results.push({ date: dateKey, startTime, endTime: slot.end_time, status: "no_slot" });
        continue;
      }

      try {
        // El primer turno del primerizo pasa por book_slot_first_time (tope de 1
        // primerizo + marca is_first_time). El resto, book_slot normal.
        const booked = isFirstTurnAttempt
          ? await prisma.$queryRaw<{ booking_id: string | null }[]>`
              SELECT b.id AS booking_id
              FROM book_slot_first_time(${slot.id}::uuid, ${userId}::text, ${notes ?? null}::text) AS b
            `
          : await prisma.$queryRaw<{ booking_id: string | null }[]>`
              SELECT b.id AS booking_id
              FROM book_slot(${slot.id}::uuid, ${userId}::text, ${notes ?? null}::text) AS b
            `;
        const bookingId = booked[0]?.booking_id ?? null;
        if (bookingId) {
          await prisma.$executeRaw`
            UPDATE bookings SET recurrence_id = ${recurrenceId}::uuid WHERE id = ${bookingId}::uuid
          `;
        }
        if (isFirstTurnAttempt) firstTurnBooked = true;
        results.push({ date: dateKey, startTime, endTime: slot.end_time, status: "booked" });
      } catch (error) {
        const msg = String((error as { message?: string })?.message ?? error);
        const status: SeriesItemStatus = msg.includes("FIRST_TIME_TAKEN")
          ? "first_time_taken"
          : msg.includes("SLOT_FULL")
            ? "full"
            : msg.includes("ALREADY_BOOKED")
              ? "already"
              : "error";
        results.push({ date: dateKey, startTime, endTime: slot.end_time, status });
      }
    }

    const booked = results.filter((r) => r.status === "booked").length;
    logger.info("Serie creada", { userId, serviceId, recurrenceId, booked, total: results.length });
    return { recurrenceId, results, booked, total: results.length };
  },

  /** Cancela todas las reservas FUTURAS de una serie (las pasadas no se tocan). */
  async cancelSeries(params: { recurrenceId: string; userId: string }): Promise<number> {
    const { recurrenceId, userId } = params;
    const future = await prisma.$queryRaw<{ id: string }[]>`
      SELECT b.id
      FROM bookings b
      JOIN slots s ON s.id = b.slot_id
      WHERE b.recurrence_id = ${recurrenceId}::uuid
        AND b.user_id = ${userId}::text
        AND b.status <> 'CANCELLED'
        AND ((s.date + s.start_time) AT TIME ZONE ${TIMEZONE}) >= now()
    `;
    for (const row of future) {
      await prisma.$executeRaw`
        SELECT cancel_booking(${row.id}::uuid, ${userId}::text)
      `;
    }
    logger.info("Serie cancelada", { recurrenceId, userId, cancelled: future.length });
    return future.length;
  },
};

export type SeriesItemStatus =
  | "booked"
  | "no_slot"
  | "full"
  | "already"
  | "rehab_window"
  | "first_time_taken"
  | "error";

export interface SameDayBooking {
  bookingId: string;
  startTime: string;
  endTime: string;
  serviceName: string | null;
}

export interface SeriesItemResult {
  date: string;
  startTime: string;
  endTime: string | null;
  status: SeriesItemStatus;
}

export interface SeriesResult {
  recurrenceId: string;
  results: SeriesItemResult[];
  booked: number;
  total: number;
}

export interface BookResult {
  bookingId: string | null;
  date: string;
  startTime: string;
  endTime: string;
  isFirstTime: boolean;
}

export interface MyBooking {
  id: string;
  status: string;
  notes: string | null;
  date: string;
  startTime: string;
  endTime: string;
  startsAtISO: string;
  serviceName: string | null;
  serviceColor: string | null;
  recurrenceId: string | null;
}
