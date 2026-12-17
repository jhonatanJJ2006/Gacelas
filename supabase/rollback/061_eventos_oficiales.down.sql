-- Revierte 061_eventos_oficiales.sql: quita is_official y source_url de los eventos.
-- La vista se borra y se vuelve a crear porque una vista no puede perder columnas con
-- CREATE OR REPLACE; se devuelven los permisos que tenia.
-- No se aplica solo: psql -v ON_ERROR_STOP=1 -f supabase/rollback/061_eventos_oficiales.down.sql

BEGIN;

DO $rb$
DECLARE
  permisos text[] := '{}';
  g record;
BEGIN
  IF to_regclass('public.events') IS NOT NULL THEN
    FOR g IN SELECT a.grantee::regrole::text AS rol, a.privilege_type AS priv
      FROM pg_class c, aclexplode(c.relacl) a
      WHERE c.oid = to_regclass('public.events') AND a.grantee <> 0 LOOP
      permisos := permisos || format('GRANT %s ON public.events TO %s', g.priv, g.rol);
    END LOOP;
    DROP VIEW public.events;
  END IF;

  CREATE VIEW public.events WITH (security_invoker = true) AS
    SELECT id, title, description, date_label, time_label, starts_at, location, distance_km,
           base_participants, created_by, created_at, club_id, route_id, max_participants, kind,
           meeting_lat, meeting_lng, published, updated_at, cover_url,
           es_pagado, precio, moneda, pago_instrucciones,
           pago_banco, pago_tipo_cuenta, pago_numero_cuenta, pago_titular, pago_identificacion
    FROM eventos.events;

  FOR i IN 1 .. coalesce(array_length(permisos, 1), 0) LOOP
    EXECUTE permisos[i];
  END LOOP;
END $rb$;

DROP TRIGGER IF EXISTS events_oficial_solo_admin ON eventos.events;
DROP FUNCTION IF EXISTS public.evento_oficial_solo_admin();
DROP INDEX IF EXISTS eventos.events_official_starts_idx;
ALTER TABLE eventos.events DROP CONSTRAINT IF EXISTS events_source_url_check;
ALTER TABLE eventos.events DROP COLUMN IF EXISTS source_url;
ALTER TABLE eventos.events DROP COLUMN IF EXISTS is_official;

COMMIT;
