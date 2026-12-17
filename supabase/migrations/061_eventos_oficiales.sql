-- 061: eventos oficiales de Gacelas Running Team.
-- is_official marca los eventos que organiza el equipo (los que publica en su Instagram) y
-- source_url guarda el enlace a la publicacion. La app los muestra primero y con sello.
-- Solo un admin puede marcar o desmarcar un evento como oficial: para cualquier otra
-- persona el disparador deja los dos campos como estaban (o vacios al crear).
-- Aditiva: columnas con valor por defecto y la vista publica se recrea con las columnas
-- nuevas al final (ADR 005), despues de las de pago de 060_eventos_datos_pago.
-- Reversion: supabase/rollback/061_eventos_oficiales.down.sql.

BEGIN;

ALTER TABLE eventos.events ADD COLUMN IF NOT EXISTS is_official BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE eventos.events ADD COLUMN IF NOT EXISTS source_url TEXT;
ALTER TABLE eventos.events DROP CONSTRAINT IF EXISTS events_source_url_check;
ALTER TABLE eventos.events ADD CONSTRAINT events_source_url_check
  CHECK (source_url IS NULL OR (source_url ~ '^https://' AND char_length(source_url) <= 500));
COMMENT ON COLUMN eventos.events.is_official IS 'Evento organizado por Gacelas Running Team. Solo lo cambia un admin.';
COMMENT ON COLUMN eventos.events.source_url IS 'Enlace a la publicacion del evento (por ejemplo en Instagram).';

CREATE INDEX IF NOT EXISTS events_official_starts_idx ON eventos.events (is_official, starts_at);

CREATE OR REPLACE FUNCTION public.evento_oficial_solo_admin()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF current_user IN ('authenticated', 'anon') AND NOT public.is_admin() THEN
    IF TG_OP = 'INSERT' THEN
      NEW.is_official := false;
      NEW.source_url := NULL;
    ELSE
      NEW.is_official := OLD.is_official;
      NEW.source_url := OLD.source_url;
    END IF;
  END IF;
  RETURN NEW;
END $function$;

DROP TRIGGER IF EXISTS events_oficial_solo_admin ON eventos.events;
CREATE TRIGGER events_oficial_solo_admin BEFORE INSERT OR UPDATE ON eventos.events
  FOR EACH ROW EXECUTE FUNCTION public.evento_oficial_solo_admin();

CREATE OR REPLACE VIEW public.events WITH (security_invoker = true) AS
  SELECT id, title, description, date_label, time_label, starts_at, location, distance_km,
         base_participants, created_by, created_at, club_id, route_id, max_participants, kind,
         meeting_lat, meeting_lng, published, updated_at, cover_url,
         es_pagado, precio, moneda, pago_instrucciones,
         pago_banco, pago_tipo_cuenta, pago_numero_cuenta, pago_titular, pago_identificacion,
         is_official, source_url
  FROM eventos.events;

COMMIT;
