-- Revierte 060_eventos_datos_pago.sql: quita los datos para transferir en campos separados.
-- La vista se borra y se vuelve a crear porque una vista no puede perder columnas con
-- CREATE OR REPLACE. pago_instrucciones (058) no se toca.
-- No se aplica solo: psql -v ON_ERROR_STOP=1 -f supabase/rollback/060_eventos_datos_pago.down.sql

BEGIN;

DROP VIEW IF EXISTS public.events;
CREATE VIEW public.events WITH (security_invoker = true) AS
  SELECT id, title, description, date_label, time_label, starts_at, location, distance_km,
         base_participants, created_by, created_at, club_id, route_id, max_participants, kind,
         meeting_lat, meeting_lng, published, updated_at, cover_url,
         es_pagado, precio, moneda, pago_instrucciones
  FROM eventos.events;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO anon, authenticated;

ALTER TABLE eventos.events DROP CONSTRAINT IF EXISTS events_pago_datos_check;
ALTER TABLE eventos.events DROP COLUMN IF EXISTS pago_banco, DROP COLUMN IF EXISTS pago_tipo_cuenta,
  DROP COLUMN IF EXISTS pago_numero_cuenta, DROP COLUMN IF EXISTS pago_titular,
  DROP COLUMN IF EXISTS pago_identificacion;

COMMIT;
