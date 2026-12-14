import { dayLabel } from "@/lib/constants";
import { prisma } from "@/lib/db";
import { FIRST_TIME_SLOT_MINUTES, firstTimeSlotEnd } from "@/lib/first-time-rule";
import { BusinessError } from "@/server/errors";

/**
 * Configuración de la grilla de PRIMER turno (editable desde /admin/plantillas).
 *
 * Única fuente de verdad de los DÍAS + HORARIOS en los que un primerizo puede
 * sacar su primer turno (turno individual dedicado de `duration_minutes`, 1
 * primerizo por horario). Tabla `first_time_slots`. La reserva/validación
 * autoritativa vive en el servidor (booking.service); la UI solo refleja.
 */
export interface FirstTimeSlotRow {
  dayOfWeek: number;
  startTime: string; // "HH:mm"
}

export const firstTimeSlotService = {
  /**
   * Grilla ACTIVA de un servicio: día de la semana (0=Dom…6=Sáb) → turnos
   * `{ start, end }` ordenados. La usan la disponibilidad y la validación de
   * series del primer turno.
   */
  async getGrid(serviceId: string): Promise<Map<number, { start: string; end: string }[]>> {
    const rows = await prisma.$queryRaw<{ dow: number; start: string; dur: number }[]>`
      SELECT day_of_week AS dow,
             to_char(start_time, 'HH24:MI') AS start,
             duration_minutes AS dur
      FROM first_time_slots
      WHERE service_id = ${serviceId}::uuid AND active
      ORDER BY day_of_week, start_time
    `;
    const map = new Map<number, { start: string; end: string }[]>();
    for (const r of rows) {
      const arr = map.get(r.dow) ?? [];
      arr.push({ start: r.start, end: firstTimeSlotEnd(r.start, r.dur) });
      map.set(r.dow, arr);
    }
    return map;
  },

  /**
   * ¿Existe un turno de primer turno ACTIVO para (servicio, día, hora)? Devuelve
   * su hora de fin si existe, o `null`. Autoridad para reservar un turno puntual.
   */
  async getSlot(
    serviceId: string,
    dayOfWeek: number,
    startTime: string,
  ): Promise<{ end: string } | null> {
    const rows = await prisma.$queryRaw<{ start: string; dur: number }[]>`
      SELECT to_char(start_time, 'HH24:MI') AS start, duration_minutes AS dur
      FROM first_time_slots
      WHERE service_id = ${serviceId}::uuid AND active
        AND day_of_week = ${dayOfWeek} AND start_time = ${startTime}::time
    `;
    const r = rows[0];
    return r ? { end: firstTimeSlotEnd(r.start, r.dur) } : null;
  },

  /** ¿El horario (servicio, día, hora) es un primer turno válido y activo? */
  async isAllowed(serviceId: string, dayOfWeek: number, startTime: string): Promise<boolean> {
    return (await this.getSlot(serviceId, dayOfWeek, startTime)) !== null;
  },

  /**
   * Para el panel de admin: serviceId → [{ dayOfWeek, startTime }] (activos),
   * ordenado. La página solo muestra los servicios con regla de primer turno.
   */
  async listByService(): Promise<Record<string, FirstTimeSlotRow[]>> {
    const rows = await prisma.$queryRaw<{ service_id: string; dow: number; start: string }[]>`
      SELECT service_id::text AS service_id,
             day_of_week AS dow,
             to_char(start_time, 'HH24:MI') AS start
      FROM first_time_slots
      WHERE active
      ORDER BY service_id, day_of_week, start_time
    `;
    const out: Record<string, FirstTimeSlotRow[]> = {};
    for (const r of rows) {
      (out[r.service_id] ??= []).push({ dayOfWeek: r.dow, startTime: r.start });
    }
    return out;
  },

  /**
   * REEMPLAZA (en una transacción) la grilla completa de primer turno de un
   * servicio con el conjunto recibido. Valida antes que cada horario caiga dentro
   * de una franja ACTIVA de la plantilla de ese servicio (atención presente):
   * `start >= franja.inicio` y `start + duración <= franja.fin`. Si alguno queda
   * fuera, no guarda nada y explica cuáles. Editar la grilla NUNCA toca reservas
   * existentes: solo cambia qué horarios se ofrecen a futuro.
   */
  async saveForService(
    serviceId: string,
    slots: FirstTimeSlotRow[],
    duration: number = FIRST_TIME_SLOT_MINUTES,
  ): Promise<void> {
    // Dedupe por (día|hora).
    const seen = new Set<string>();
    const unique = slots.filter((s) => {
      const k = `${s.dayOfWeek}|${s.startTime}`;
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });

    // Guardarraíl: validar contra la plantilla ACTIVA del servicio.
    const tpl = await prisma.$queryRaw<{ dow: number; start: string; end: string }[]>`
      SELECT day_of_week AS dow,
             to_char(start_time, 'HH24:MI') AS start,
             to_char(end_time, 'HH24:MI') AS end
      FROM slot_templates
      WHERE service_id = ${serviceId}::uuid AND active
    `;
    const hm = (t: string): number => {
      const [h, m] = t.split(":").map(Number);
      return (h ?? 0) * 60 + (m ?? 0);
    };
    const fits = (dow: number, start: string): boolean => {
      const s = hm(start);
      const e = s + duration;
      return tpl.some((t) => t.dow === dow && hm(t.start) <= s && e <= hm(t.end));
    };
    const invalid = unique.filter((x) => !fits(x.dayOfWeek, x.startTime));
    if (invalid.length > 0) {
      const list = invalid
        .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime))
        .map((x) => `${dayLabel(x.dayOfWeek)} ${x.startTime}`)
        .join(", ");
      throw new BusinessError(
        `Estos horarios quedan fuera del horario de atención del servicio (revisá la plantilla): ${list}.`,
      );
    }

    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`DELETE FROM first_time_slots WHERE service_id = ${serviceId}::uuid`;
      for (const s of unique) {
        await tx.$executeRaw`
          INSERT INTO first_time_slots (service_id, day_of_week, start_time, duration_minutes, active)
          VALUES (${serviceId}::uuid, ${s.dayOfWeek}, ${s.startTime}::time, ${duration}, true)
        `;
      }
    });
  },
};
