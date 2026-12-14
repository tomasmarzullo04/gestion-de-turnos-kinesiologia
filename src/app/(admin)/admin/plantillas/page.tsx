import type { Metadata } from "next";

import { FirstTimeSlotsSection } from "@/app/(admin)/admin/plantillas/first-time-slots-section";
import { TemplatesManager } from "@/app/(admin)/admin/plantillas/templates-manager";
import { PageHeader } from "@/components/shared/page-header";
import { FIRST_TIME_RULE_SLUGS } from "@/lib/first-time-rule";
import { firstTimeSlotService } from "@/server/services/first-time-slot.service";
import { slotTemplateService } from "@/server/services/slot-template.service";
import { serviceService } from "@/server/services/service.service";

export const metadata: Metadata = { title: "Plantillas" };
export const dynamic = "force-dynamic";

export default async function TemplatesPage() {
  const [templates, services, firstTimeGrid] = await Promise.all([
    slotTemplateService.list(),
    serviceService.listActive(),
    firstTimeSlotService.listByService(),
  ]);

  // Servicios con regla de primer turno individual (por slug estable).
  const firstTimeServices = services
    .filter((s) => FIRST_TIME_RULE_SLUGS.includes(s.slug))
    .map((s) => ({ id: s.id, name: s.name, color: s.color }));

  return (
    <div className="space-y-8">
      <div>
        <PageHeader
          title="Plantillas"
          description="Configurá los horarios, días y cupos de cada servicio. Los cambios se publican solos."
        />
        <TemplatesManager
          services={services}
          templates={templates.map((t) => ({
            id: t.id,
            dayOfWeek: t.dayOfWeek,
            startTime: t.startTime,
            endTime: t.endTime,
            capacity: t.capacity,
            active: t.active,
            serviceId: t.serviceId,
            serviceName: t.serviceName,
            serviceColor: t.serviceColor,
          }))}
        />
      </div>

      <FirstTimeSlotsSection services={firstTimeServices} grid={firstTimeGrid} />
    </div>
  );
}
