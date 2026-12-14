"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Clock, Pencil, Plus, Sparkles, X } from "lucide-react";
import { toast } from "sonner";

import { saveFirstTimeSlotsAction } from "@/app/(admin)/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { dayLabel } from "@/lib/constants";
import { cn } from "@/lib/utils";

export interface FirstTimeServiceDTO {
  id: string;
  name: string;
  color: string;
}

export interface FirstTimeSlotRowDTO {
  dayOfWeek: number;
  startTime: string; // "HH:MM"
}

/** Orden de días empezando por Lunes (coincide con el resto del panel). */
const DOW_ORDER = [1, 2, 3, 4, 5, 6, 0];

type Week = Record<number, string[]>;

function toWeek(rows: FirstTimeSlotRowDTO[]): Week {
  const week: Week = {};
  for (const r of rows) {
    (week[r.dayOfWeek] ??= []).push(r.startTime);
  }
  for (const dow of Object.keys(week)) {
    week[Number(dow)]!.sort((a, b) => a.localeCompare(b));
  }
  return week;
}

function weekToRows(week: Week): FirstTimeSlotRowDTO[] {
  const rows: FirstTimeSlotRowDTO[] = [];
  for (const dow of Object.keys(week)) {
    for (const t of week[Number(dow)]!) {
      rows.push({ dayOfWeek: Number(dow), startTime: t });
    }
  }
  return rows;
}

function totalSlots(week: Week): number {
  return Object.values(week).reduce((n, arr) => n + arr.length, 0);
}

/** Chips de horarios de un día (solo lectura). */
function DaySummary({ dow, times }: { dow: number; times: string[] }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
      <span className="w-20 shrink-0 text-sm font-medium">{dayLabel(dow)}</span>
      <div className="flex flex-wrap gap-1">
        {times.length === 0 ? (
          <span className="text-sm text-muted-foreground">—</span>
        ) : (
          times.map((t) => (
            <span
              key={t}
              className="rounded-md bg-muted px-2 py-0.5 text-sm tabular-nums"
            >
              {t}
            </span>
          ))
        )}
      </div>
    </div>
  );
}

export function FirstTimeSlotsSection({
  services,
  grid,
}: {
  services: FirstTimeServiceDTO[];
  grid: Record<string, FirstTimeSlotRowDTO[]>;
}) {
  const [editing, setEditing] = React.useState<FirstTimeServiceDTO | null>(null);

  if (services.length === 0) return null;

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="flex items-center gap-2 text-lg font-semibold">
          <Sparkles className="h-4 w-4 text-primary" />
          Primeros turnos (individuales)
        </h2>
        <p className="text-sm text-muted-foreground">
          Días y horarios en los que un paciente <strong>primerizo</strong> puede
          sacar su primer turno individual de 40 min. Cada horario es exclusivo
          para un primerizo y no ocupa cupo de la clase normal. Editar estos
          horarios no afecta los turnos ya reservados.
        </p>
      </div>

      <div className="space-y-4">
        {services.map((svc) => {
          const week = toWeek(grid[svc.id] ?? []);
          const count = totalSlots(week);
          return (
            <Card key={svc.id}>
              <CardHeader className="flex-row items-center justify-between space-y-0 pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: svc.color }}
                    aria-hidden="true"
                  />
                  {svc.name}
                </CardTitle>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">
                    {count} {count === 1 ? "horario" : "horarios"}
                  </Badge>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setEditing(svc)}
                  >
                    <Pencil className="h-4 w-4" />
                    Editar
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-2">
                {count === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Sin horarios configurados: hoy no se ofrecen primeros turnos
                    de este servicio.
                  </p>
                ) : (
                  DOW_ORDER.filter((d) => (week[d]?.length ?? 0) > 0).map((d) => (
                    <DaySummary key={d} dow={d} times={week[d]!} />
                  ))
                )}
              </CardContent>
            </Card>
          );
        })}
      </div>

      <FirstTimeSlotsDialog
        service={editing}
        initial={editing ? toWeek(grid[editing.id] ?? []) : {}}
        onClose={() => setEditing(null)}
      />
    </section>
  );
}

// ── Diálogo de edición (editar → confirmar) ──────────────────────────────────

function FirstTimeSlotsDialog({
  service,
  initial,
  onClose,
}: {
  service: FirstTimeServiceDTO | null;
  initial: Week;
  onClose: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = React.useTransition();
  const [step, setStep] = React.useState<"edit" | "confirm">("edit");
  const [week, setWeek] = React.useState<Week>(initial);
  // Hora en el input de "agregar" por día.
  const [drafts, setDrafts] = React.useState<Record<number, string>>({});

  const open = service !== null;

  // Reinicia el estado cada vez que se abre para otro servicio.
  React.useEffect(() => {
    if (service) {
      setWeek(initial);
      setDrafts({});
      setStep("edit");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [service]);

  function addTime(dow: number) {
    const raw = (drafts[dow] ?? "").trim();
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(raw)) {
      toast.error("Ingresá una hora válida (HH:MM).");
      return;
    }
    setWeek((prev) => {
      const current = prev[dow] ?? [];
      if (current.includes(raw)) return prev;
      return { ...prev, [dow]: [...current, raw].sort((a, b) => a.localeCompare(b)) };
    });
    setDrafts((prev) => ({ ...prev, [dow]: "" }));
  }

  function removeTime(dow: number, t: string) {
    setWeek((prev) => ({
      ...prev,
      [dow]: (prev[dow] ?? []).filter((x) => x !== t),
    }));
  }

  function handleConfirm() {
    if (!service) return;
    startTransition(async () => {
      const result = await saveFirstTimeSlotsAction({
        serviceId: service.id,
        slots: weekToRows(week),
      });
      if (result.success) {
        toast.success("Horarios de primer turno actualizados");
        onClose();
        router.refresh();
      } else {
        toast.error(result.error);
        setStep("edit"); // suele ser un horario fuera de la plantilla
      }
    });
  }

  const count = totalSlots(week);

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        {step === "edit" ? (
          <>
            <DialogHeader>
              <DialogTitle className="flex items-center gap-2">
                <Clock className="h-4 w-4" />
                Primeros turnos · {service?.name}
              </DialogTitle>
              <DialogDescription>
                Agregá los horarios de inicio por día. Cada uno es un turno
                individual de 40 min para un primerizo. Debe caer dentro del
                horario de atención del servicio (según la plantilla).
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-3 py-2">
              {DOW_ORDER.map((dow) => {
                const times = week[dow] ?? [];
                return (
                  <div key={dow} className="rounded-lg border p-3">
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-sm font-medium">{dayLabel(dow)}</span>
                      <span className="text-xs text-muted-foreground">
                        {times.length}{" "}
                        {times.length === 1 ? "horario" : "horarios"}
                      </span>
                    </div>

                    {times.length > 0 && (
                      <div className="mb-2 flex flex-wrap gap-1.5">
                        {times.map((t) => (
                          <span
                            key={t}
                            className="inline-flex items-center gap-1 rounded-md bg-muted px-2 py-1 text-sm tabular-nums"
                          >
                            {t}
                            <button
                              type="button"
                              onClick={() => removeTime(dow, t)}
                              className="text-muted-foreground transition-colors hover:text-destructive"
                              aria-label={`Quitar ${t}`}
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="flex items-center gap-2">
                      <Input
                        type="time"
                        value={drafts[dow] ?? ""}
                        onChange={(e) =>
                          setDrafts((prev) => ({ ...prev, [dow]: e.target.value }))
                        }
                        onKeyDown={(e) => {
                          if (e.key === "Enter") {
                            e.preventDefault();
                            addTime(dow);
                          }
                        }}
                        className="h-9 w-32 tabular-nums"
                      />
                      <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        onClick={() => addTime(dow)}
                      >
                        <Plus className="h-4 w-4" />
                        Agregar
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            <DialogFooter className="gap-2 sm:gap-2">
              <Button variant="ghost" onClick={onClose} disabled={isPending}>
                Cancelar
              </Button>
              <Button onClick={() => setStep("confirm")} disabled={isPending}>
                Guardar
              </Button>
            </DialogFooter>
          </>
        ) : (
          <>
            <DialogHeader>
              <DialogTitle>Confirmar primeros turnos</DialogTitle>
              <DialogDescription>
                Revisá el resumen antes de aplicar los cambios.
              </DialogDescription>
            </DialogHeader>

            <div className="rounded-lg border bg-muted/40 p-4">
              <p className="mb-3 text-sm">
                Los pacientes primerizos podrán sacar su primer turno de{" "}
                <strong>{service?.name}</strong> en:
              </p>
              {count === 0 ? (
                <p className="text-sm text-destructive">
                  No quedó ningún horario. Si confirmás, no se ofrecerán primeros
                  turnos de este servicio hasta que agregues horarios.
                </p>
              ) : (
                <ul className="space-y-1.5">
                  {DOW_ORDER.filter((d) => (week[d]?.length ?? 0) > 0).map((d) => (
                    <li key={d} className="flex gap-2 text-sm">
                      <span className="w-20 shrink-0 font-medium">
                        {dayLabel(d)}
                      </span>
                      <span className="tabular-nums text-muted-foreground">
                        {week[d]!.join(" · ")}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <DialogFooter className={cn("gap-2 sm:gap-2")}>
              <Button variant="ghost" onClick={onClose} disabled={isPending}>
                Cancelar
              </Button>
              <Button
                variant="outline"
                onClick={() => setStep("edit")}
                disabled={isPending}
              >
                <Pencil className="h-4 w-4" />
                Editar
              </Button>
              <Button onClick={handleConfirm} disabled={isPending}>
                {isPending ? "Guardando…" : "Confirmar"}
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}
