"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { z } from "zod";

import { fail, fromError, ok } from "@/lib/action-result";
import { assertRole } from "@/lib/auth/session";
import { ROLES } from "@/lib/constants";
import { logger } from "@/lib/logger";
import { createBlockSchema, deleteBlockSchema } from "@/lib/validations/block";
import { markAttendanceSchema } from "@/lib/validations/attendance";
import { professionalSchema } from "@/lib/validations/professional";
import { slotTemplateSchema } from "@/lib/validations/slot-template";
import { editPatientSchema } from "@/lib/validations/patient";
import { firstTimeSlotsSchema } from "@/lib/validations/first-time-slots";
import {
  adminBookSchema,
  createPatientSchema,
} from "@/lib/validations/admin-booking";
import {
  registerCopagoSchema,
  registerExtraSchema,
  updateCopagoAmountSchema,
  voidPaymentSchema,
} from "@/lib/validations/payment";
import { paymentService } from "@/server/services/payment.service";
import { attendanceService } from "@/server/services/attendance.service";
import {
  bookingService,
  type MyBooking,
  type SameDayBooking,
} from "@/server/services/booking.service";
import { generationService } from "@/server/services/generation.service";
import { patientService } from "@/server/services/patient.service";
import { professionalService } from "@/server/services/professional.service";
import { slotService } from "@/server/services/slot.service";
import { slotTemplateService } from "@/server/services/slot-template.service";
import { firstTimeSlotService } from "@/server/services/first-time-slot.service";
import { blockService, type AffectedBooking, type BlockView } from "@/server/services/block.service";
import { type ActionResult } from "@/types";

// ── Plantillas (única fuente de verdad: cada cambio re-sincroniza las franjas) ──
/**
 * Tras un cambio de plantilla: revalida la vista del profesional al instante y
 * materializa/sincroniza las franjas futuras en segundo plano con `after()`.
 *
 * Así el botón ("Guardando…"/"Eliminando…") responde de inmediato sin esperar a
 * la generación de los próximos 30 días, mientras la disponibilidad del socio
 * queda actualizada apenas termina el sync — con los cupos EXACTOS configurados
 * en la plantilla (única fuente de verdad; sin reglas preestablecidas). El sync
 * nunca toca franjas con reservas, así que correrlo en segundo plano es seguro.
 */
function publishTemplateChange(): void {
  revalidatePath("/admin/plantillas");
  after(async () => {
    try {
      await generationService.syncFutureSlots();
      revalidatePath("/portal/reservar");
      revalidatePath("/admin");
    } catch (error) {
      logger.error("Sync de franjas falló tras cambio de plantilla", { error });
    }
  });
}

export async function createTemplateAction(
  input: unknown,
): Promise<ActionResult> {
  try {
    await assertRole(ROLES.ADMIN);
    console.log("createTemplateAction input:", input);
    const data = slotTemplateSchema.parse(input);
    console.log("createTemplateAction parsed data:", data);
    await slotTemplateService.create(data);
    publishTemplateChange();
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

export async function updateTemplateGroupAction(
  oldDayOfWeek: number,
  oldServiceId: string | null,
  input: unknown,
): Promise<ActionResult> {
  try {
    await assertRole(ROLES.ADMIN);
    const data = slotTemplateSchema.parse(input);
    await slotTemplateService.updateGroup(oldDayOfWeek, oldServiceId, data);
    publishTemplateChange();
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

export async function toggleTemplateGroupActiveAction(
  dayOfWeek: number,
  serviceId: string | null,
  active: boolean,
): Promise<ActionResult> {
  try {
    await assertRole(ROLES.ADMIN);
    await slotTemplateService.setActiveGroup(dayOfWeek, serviceId, active);
    publishTemplateChange();
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

export async function deleteTemplateGroupAction(
  dayOfWeek: number,
  serviceId: string | null,
): Promise<ActionResult> {
  try {
    await assertRole(ROLES.ADMIN);
    await slotTemplateService.removeGroup(dayOfWeek, serviceId);
    publishTemplateChange();
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

/**
 * Guarda la grilla de PRIMER turno de un servicio (días + horarios en los que un
 * primerizo puede sacar su turno individual dedicado). Reemplaza la grilla
 * completa del servicio. El servicio valida que cada horario caiga dentro de la
 * plantilla activa; si alguno queda fuera, no guarda nada y explica cuáles.
 * Editar la grilla NUNCA toca reservas existentes: solo cambia la oferta futura.
 */
export async function saveFirstTimeSlotsAction(
  input: unknown,
): Promise<ActionResult> {
  try {
    await assertRole(ROLES.ADMIN);
    const data = firstTimeSlotsSchema.parse(input);
    await firstTimeSlotService.saveForService(data.serviceId, data.slots);
    revalidatePath("/admin/plantillas");
    revalidatePath("/portal/reservar");
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

// ── Franjas (bloquear / desbloquear) — usado desde Asistencias ─────────────
const blockSchema = z.object({
  slotId: z.string().uuid(),
  blocked: z.boolean(),
});

export async function toggleSlotBlockedAction(
  input: unknown,
): Promise<ActionResult> {
  try {
    await assertRole(ROLES.ADMIN);
    const { slotId, blocked } = blockSchema.parse(input);
    await slotService.setBlocked(slotId, blocked);
    revalidatePath("/admin/asistencias");
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

// ── Reservas (cancelar como admin) — usado desde Asistencias ───────────────
const adminCancelSchema = z.object({ bookingId: z.string().uuid() });

export async function adminCancelBookingAction(
  input: unknown,
): Promise<ActionResult> {
  try {
    const pro = await assertRole(ROLES.ADMIN);
    const { bookingId } = adminCancelSchema.parse(input);
    await bookingService.adminCancel(bookingId, pro.id);
    revalidatePath("/admin/asistencias");
    revalidatePath("/admin/pacientes");
    revalidatePath("/admin");
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

/** Cancela como ADMIN toda una serie (turnos futuros). */
export async function adminCancelSeriesAction(
  input: unknown,
): Promise<ActionResult<{ cancelled: number }>> {
  try {
    const pro = await assertRole(ROLES.ADMIN);
    const { recurrenceId } = z
      .object({ recurrenceId: z.string().uuid("Serie inválida") })
      .parse(input);
    const cancelled = await bookingService.adminCancelSeries(recurrenceId, pro.id);
    revalidatePath("/admin/asistencias");
    revalidatePath("/admin/pacientes");
    revalidatePath("/admin");
    return ok({ cancelled });
  } catch (error) {
    return fromError(error);
  }
}

// ── Profesionales (ABM) ─────────────────────────────────────────────────────
export async function createProfessionalAction(
  input: unknown,
): Promise<ActionResult> {
  try {
    await assertRole(ROLES.ADMIN);
    const data = professionalSchema.parse(input);
    await professionalService.create(data);
    revalidatePath("/admin/profesionales");
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

export async function updateProfessionalAction(
  id: string,
  input: unknown,
): Promise<ActionResult> {
  try {
    await assertRole(ROLES.ADMIN);
    const data = professionalSchema.parse(input);
    await professionalService.update(id, data);
    revalidatePath("/admin/profesionales");
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

export async function toggleProfessionalActiveAction(
  id: string,
  active: boolean,
): Promise<ActionResult> {
  try {
    await assertRole(ROLES.ADMIN);
    await professionalService.setActive(id, active);
    revalidatePath("/admin/profesionales");
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

// ── Pacientes ───────────────────────────────────────────────────────────────
export async function getPatientBookingsAction(
  userId: string,
): Promise<ActionResult<MyBooking[]>> {
  try {
    await assertRole(ROLES.ADMIN);
    const bookings = await bookingService.listForUser(userId);
    return ok(bookings);
  } catch (error) {
    return fromError(error);
  }
}

export async function updatePatientAction(
  userId: string,
  input: unknown,
): Promise<ActionResult> {
  try {
    const pro = await assertRole(ROLES.ADMIN);
    const data = editPatientSchema.parse(input);
    await patientService.editPatient(userId, data, pro.id);
    revalidatePath("/admin/pacientes");
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

/** Devuelve el impacto de eliminar un paciente (para el modal de confirmación). */
export async function getPatientDeletionImpactAction(
  userId: string,
): Promise<ActionResult<{
  bookings: number;
  futureBookings: number;
  attendances: number;
  payments: number;
  hasHistory: boolean;
}>> {
  try {
    await assertRole(ROLES.ADMIN);
    const impact = await patientService.getDeletionImpact(userId);
    return ok(impact);
  } catch (error) {
    return fromError(error);
  }
}

/** Elimina (baja lógica si hay historial; física si no) un paciente. */
export async function deletePatientAction(
  userId: string,
): Promise<ActionResult<{ mode: "archived" | "deleted"; cancelledFuture: number }>> {
  try {
    const pro = await assertRole(ROLES.ADMIN);
    const result = await patientService.deletePatient(userId, pro.id);
    revalidatePath("/admin/pacientes");
    return ok(result);
  } catch (error) {
    return fromError(error);
  }
}

/** Reactiva (desarchiva) un paciente. */
export async function reactivatePatientAction(
  userId: string,
): Promise<ActionResult> {
  try {
    await assertRole(ROLES.ADMIN);
    await patientService.reactivatePatient(userId);
    revalidatePath("/admin/pacientes");
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

/** Turnos que un paciente ya tiene ese día (aviso de posible duplicado). */
export async function getPatientSameDayBookingsAction(
  userId: string,
  date: string,
): Promise<ActionResult<SameDayBooking[]>> {
  try {
    await assertRole(ROLES.ADMIN);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return fail("Fecha inválida");
    const list = await bookingService.getSameDayBookings(userId, date);
    return ok(list);
  } catch (error) {
    return fromError(error);
  }
}

// ── Carga de turnos por el profesional + alta de pacientes ───────────────────
export async function adminBookAction(
  input: unknown,
): Promise<ActionResult<{ override: boolean }>> {
  try {
    const pro = await assertRole(ROLES.ADMIN);
    const data = adminBookSchema.parse(input);
    const result = await bookingService.adminBook({
      slotId: data.slotId,
      userId: data.userId,
      notes: data.notes || null,
      override: data.override,
      adminId: pro.id,
    });
    revalidatePath("/admin");
    revalidatePath("/admin/asistencias");
    revalidatePath("/admin/pacientes");
    return ok({ override: result.override });
  } catch (error) {
    return fromError(error);
  }
}

/** Alta de paciente nuevo. Devuelve la contraseña temporal UNA sola vez. */
export async function adminCreatePatientAction(
  input: unknown,
): Promise<ActionResult<{ userId: string; name: string; email: string; tempPassword: string }>> {
  try {
    const pro = await assertRole(ROLES.ADMIN);
    const data = createPatientSchema.parse(input);
    const { userId, tempPassword } = await patientService.createPatient(data, pro.id);
    revalidatePath("/admin/pacientes");
    return ok({ userId, name: data.name, email: data.email, tempPassword });
  } catch (error) {
    return fromError(error);
  }
}

// ── Asistencias ─────────────────────────────────────────────────────────────
export async function markAttendanceAction(
  input: unknown,
): Promise<ActionResult> {
  try {
    const professional = await assertRole(ROLES.ADMIN);
    const { bookingId, status } = markAttendanceSchema.parse(input);
    await attendanceService.mark(bookingId, status, professional.id);
    revalidatePath("/admin/asistencias");
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

// ── Pagos (copagos + extras) — rol profesional ───────────────────────────────
function revalidatePayments(): void {
  revalidatePath("/admin/pacientes");
  revalidatePath("/admin/finanzas");
}

export async function registerCopagoAction(
  input: unknown,
): Promise<ActionResult> {
  try {
    const pro = await assertRole(ROLES.ADMIN);
    const data = registerCopagoSchema.parse(input);
    await paymentService.registerCopagos({ ...data, recordedById: pro.id });
    revalidatePayments();
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

export async function registerExtraPaymentAction(
  input: unknown,
): Promise<ActionResult> {
  try {
    const pro = await assertRole(ROLES.ADMIN);
    const data = registerExtraSchema.parse(input);
    await paymentService.registerExtra({ ...data, recordedById: pro.id });
    revalidatePayments();
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

export async function voidPaymentAction(
  input: unknown,
): Promise<ActionResult> {
  try {
    const pro = await assertRole(ROLES.ADMIN);
    const { paymentId, reason } = voidPaymentSchema.parse(input);
    await paymentService.voidPayment({
      paymentId,
      voidedById: pro.id,
      reason: reason ?? null,
    });
    revalidatePayments();
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

export async function updateCopagoAmountAction(
  input: unknown,
): Promise<ActionResult> {
  try {
    await assertRole(ROLES.ADMIN);
    const { amount } = updateCopagoAmountSchema.parse(input);
    await paymentService.setCopagoAmount(amount);
    revalidatePayments();
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}

// ── Bloqueos de agenda ───────────────────────────────────────────────────
function revalidateBlocks(): void {
  revalidatePath("/admin/bloqueos");
  revalidatePath("/admin");
  revalidatePath("/portal/reservar");
}

export async function listActiveBlocksAction(): Promise<ActionResult<BlockView[]>> {
  try {
    await assertRole(ROLES.ADMIN);
    const blocks = await blockService.listActive();
    return ok(blocks);
  } catch (error) {
    return fromError(error);
  }
}

export async function createBlockAction(
  input: unknown,
): Promise<ActionResult<{ id: string; affected: AffectedBooking[] }>> {
  try {
    const pro = await assertRole(ROLES.ADMIN);
    const data = createBlockSchema.parse(input);
    // Turnos ya reservados (futuros) que caen dentro del bloqueo: el bloqueo NO
    // los cancela, así que se los devolvemos a la UI para avisar al profesional.
    const affected = await blockService.affectedBookings(data);
    const result = await blockService.create(data, pro.id);
    revalidateBlocks();
    return ok({ id: result.id, affected });
  } catch (error) {
    return fromError(error);
  }
}

export async function deleteBlockAction(
  input: unknown,
): Promise<ActionResult> {
  try {
    const pro = await assertRole(ROLES.ADMIN);
    const { blockId } = deleteBlockSchema.parse(input);
    await blockService.remove(blockId, pro.id);
    revalidateBlocks();
    return ok(undefined);
  } catch (error) {
    return fromError(error);
  }
}
