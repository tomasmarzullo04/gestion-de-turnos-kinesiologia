import { z } from "zod";

/**
 * Validación de la grilla de PRIMER turno editable desde /admin/plantillas.
 * Un "slot" es (día de la semana 0=Dom…6=Sáb, hora "HH:MM"). El servidor valida
 * además que cada horario caiga dentro de la plantilla activa del servicio
 * (ver first-time-slot.service → saveForService).
 */
export const firstTimeSlotRowSchema = z.object({
  dayOfWeek: z.number().int().min(0).max(6),
  startTime: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Hora inválida (formato HH:MM)"),
});

export const firstTimeSlotsSchema = z.object({
  serviceId: z.string().uuid("Servicio inválido"),
  slots: z.array(firstTimeSlotRowSchema).max(200, "Demasiados horarios"),
});

export type FirstTimeSlotsInput = z.infer<typeof firstTimeSlotsSchema>;
