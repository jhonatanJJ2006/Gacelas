-- 060: datos para transferir de los eventos pagados, en campos separados.
-- Antes solo existia pago_instrucciones (texto libre, 058). Ahora el organizador puede llenar el
-- banco, el tipo de cuenta, el numero, el titular y su cedula o RUC, y la app los muestra en una
-- tarjeta con "Copiar todo". pago_instrucciones se queda para notas extra y para los eventos que
-- ya lo usan: si los campos nuevos estan vacios, la app muestra el texto libre como antes.
--
-- Aditiva: columnas nullable y la vista publica se recrea con las columnas nuevas al final
-- (ADR 005). La app funciona sin esta migracion (lee los campos como vacios).
-- Reversion: supabase/rollback/060_eventos_datos_pago.down.sql.

BEGIN;

ALTER TABLE eventos.events ADD COLUMN IF NOT EXISTS pago_banco TEXT;
ALTER TABLE eventos.events ADD COLUMN IF NOT EXISTS pago_tipo_cuenta TEXT;
ALTER TABLE eventos.events ADD COLUMN IF NOT EXISTS pago_numero_cuenta TEXT;
ALTER TABLE eventos.events ADD COLUMN IF NOT EXISTS pago_titular TEXT;
ALTER TABLE eventos.events ADD COLUMN IF NOT EXISTS pago_identificacion TEXT;

ALTER TABLE eventos.events DROP CONSTRAINT IF EXISTS events_pago_datos_check;
ALTER TABLE eventos.events ADD CONSTRAINT events_pago_datos_check CHECK (
  (pago_banco IS NULL OR char_length(pago_banco) <= 80)
  AND (pago_tipo_cuenta IS NULL OR pago_tipo_cuenta IN ('ahorros', 'corriente'))
  AND (pago_numero_cuenta IS NULL OR pago_numero_cuenta ~ '^[0-9 -]{4,30}$')
  AND (pago_titular IS NULL OR char_length(pago_titular) <= 120)
  AND (pago_identificacion IS NULL OR pago_identificacion ~ '^[0-9]{10,13}$'));

CREATE OR REPLACE VIEW public.events WITH (security_invoker = true) AS
  SELECT id, title, description, date_label, time_label, starts_at, location, distance_km,
         base_participants, created_by, created_at, club_id, route_id, max_participants, kind,
         meeting_lat, meeting_lng, published, updated_at, cover_url,
         es_pagado, precio, moneda, pago_instrucciones,
         pago_banco, pago_tipo_cuenta, pago_numero_cuenta, pago_titular, pago_identificacion
  FROM eventos.events;

COMMIT;
