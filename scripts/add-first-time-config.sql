-- ============================================================================
-- Configuración editable del PRIMER turno: tabla first_time_slots.
-- ----------------------------------------------------------------------------
-- Ejecutar en el SQL Editor de Supabase (o `prisma db execute`). Idempotente.
--
-- Define, por servicio, los DÍAS + HORARIOS en los que un primerizo puede sacar
-- su primer turno (turno individual dedicado de `duration_minutes`, 1 primerizo
-- por horario). Es la ÚNICA fuente de verdad de esos horarios y se edita desde
-- /admin/plantillas. Antes vivía hardcodeado en el código.
--
-- El SEED de abajo carga los MISMOS valores que había en el código, así el
-- comportamiento no cambia hasta que el estudio edite algo desde el panel.
-- ============================================================================

CREATE TABLE IF NOT EXISTS first_time_slots (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_id       uuid NOT NULL REFERENCES services(id) ON DELETE CASCADE,
  day_of_week      int  NOT NULL CHECK (day_of_week BETWEEN 0 AND 6),
  start_time       time NOT NULL,
  duration_minutes int  NOT NULL DEFAULT 40,
  active           boolean NOT NULL DEFAULT true,
  created_at       timestamptz NOT NULL DEFAULT now(),
  updated_at       timestamptz NOT NULL DEFAULT now()
);

-- 1 horario por (servicio, día, hora): base del tope de 1 primerizo por horario.
CREATE UNIQUE INDEX IF NOT EXISTS uq_first_time_slots
  ON first_time_slots (service_id, day_of_week, start_time);

CREATE INDEX IF NOT EXISTS idx_first_time_slots_service
  ON first_time_slots (service_id);

-- ── Seed: valores actuales para Kinesiología (slug 'rehab') y Gimnasio ('gym') ─
-- Mismos horarios para ambos servicios. ON CONFLICT DO NOTHING → re-ejecutable
-- sin duplicar ni pisar ediciones posteriores del estudio.
INSERT INTO first_time_slots (service_id, day_of_week, start_time, duration_minutes)
SELECT s.id, v.dow, v.start_time::time, 40
FROM services s
CROSS JOIN (
  VALUES
    -- Lunes (1)
    (1, '15:00'), (1, '16:00'), (1, '16:40'), (1, '17:20'), (1, '18:00'), (1, '18:40'), (1, '20:00'),
    -- Martes (2)
    (2, '08:00'), (2, '09:00'), (2, '10:00'), (2, '11:00'),
    -- Miércoles (3)
    (3, '09:00'), (3, '09:40'), (3, '10:20'), (3, '11:00'),
    (3, '15:00'), (3, '16:00'), (3, '16:40'), (3, '17:20'), (3, '18:00'), (3, '18:40'), (3, '20:00'),
    -- Jueves (4)
    (4, '08:00'), (4, '09:00'), (4, '10:00'), (4, '11:00'),
    -- Viernes (5)
    (5, '09:00'), (5, '09:40'), (5, '10:20'), (5, '11:00')
) AS v(dow, start_time)
WHERE s.slug IN ('rehab', 'gym')
ON CONFLICT (service_id, day_of_week, start_time) DO NOTHING;
