-- Reversion de 058_social_pagos_qr.sql. Restaura vistas, funciones y restricciones previas y elimina
-- lo agregado. ATENCION: borra los datos nuevos (frases, codigos QR, imagenes de club, comprobantes y los
-- campos nuevos de notificaciones). Respaldo previo en /workspace/respaldos/058-antes/.
BEGIN;

DROP TRIGGER IF EXISTS notificar_nuevo_seguidor ON public.follows;
DROP TRIGGER IF EXISTS notificar_logro ON logros.user_achievements;
DROP FUNCTION IF EXISTS public.notificar_nuevo_seguidor();
DROP FUNCTION IF EXISTS public.notificar_logro();
DROP FUNCTION IF EXISTS public.perfil_por_qr(TEXT);
DROP FUNCTION IF EXISTS public.seguir_por_qr(TEXT);
DROP FUNCTION IF EXISTS public.regenerar_qr();
DROP FUNCTION IF EXISTS public.marcar_notificaciones_leidas(UUID[]);
DROP FUNCTION IF EXISTS public.enviar_comprobante(TEXT, TEXT, NUMERIC, TEXT);
DROP FUNCTION IF EXISTS public.admin_comprobantes(TEXT, TEXT);
DROP FUNCTION IF EXISTS public.admin_revisar_comprobante(UUID, BOOLEAN, TEXT);

DELETE FROM kernel.propiedad_tablas WHERE tabla IN ('club_images', 'event_payments');

-- Notificaciones
DROP VIEW IF EXISTS public.notifications;
CREATE VIEW public.notifications WITH (security_invoker = true) AS
  SELECT id, user_id, type, actor_name, message, read, created_at FROM avisos.notifications;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.notifications TO anon, authenticated;
DELETE FROM avisos.notifications WHERE type IN ('logro', 'pago');
ALTER TABLE avisos.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE avisos.notifications ADD CONSTRAINT notifications_type_check CHECK (type = ANY (ARRAY[
  'like'::text, 'comment'::text, 'follow'::text, 'event'::text, 'live'::text, 'streak'::text,
  'club'::text, 'reporte'::text]));
DROP INDEX IF EXISTS avisos.notifications_user_fecha_idx;
ALTER TABLE avisos.notifications DROP COLUMN IF EXISTS actor_id, DROP COLUMN IF EXISTS link, DROP COLUMN IF EXISTS data;
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime'
             AND schemaname = 'avisos' AND tablename = 'notifications') THEN
    ALTER PUBLICATION supabase_realtime DROP TABLE avisos.notifications;
  END IF;
END $$;

-- Comprobantes y eventos pagados
DROP VIEW IF EXISTS public.event_payments;
DROP TABLE IF EXISTS eventos.event_payments;
DROP POLICY IF EXISTS "Comprobantes: dueno sube" ON storage.objects;
DROP POLICY IF EXISTS "Comprobantes: dueno o admin leen" ON storage.objects;
DROP POLICY IF EXISTS "Comprobantes: dueno borra" ON storage.objects;
-- El bucket comprobantes-pago se conserva (Storage no permite borrarlo por SQL si tiene objetos).

DELETE FROM eventos.event_rsvps WHERE status = 'pending';
ALTER TABLE eventos.event_rsvps DROP CONSTRAINT IF EXISTS event_rsvps_status_check;
ALTER TABLE eventos.event_rsvps ADD CONSTRAINT event_rsvps_status_check
  CHECK (status = ANY (ARRAY['going'::text, 'waitlist'::text]));

CREATE OR REPLACE FUNCTION public.rsvp_cupo()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE cupo INTEGER;
BEGIN
  SELECT max_participants INTO cupo FROM events WHERE id = NEW.event_id FOR UPDATE;
  NEW.status := CASE WHEN cupo IS NOT NULL AND
    (SELECT count(*) FROM event_rsvps WHERE event_id = NEW.event_id AND status = 'going') >= cupo
    THEN 'waitlist' ELSE 'going' END;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.rsvp_estado_fijo()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF pg_trigger_depth() <= 1 THEN NEW.status := OLD.status; NEW.event_id := OLD.event_id; NEW.user_id := OLD.user_id; END IF;
  RETURN NEW;
END $function$;

DROP VIEW IF EXISTS public.events;
CREATE VIEW public.events WITH (security_invoker = true) AS
  SELECT id, title, description, date_label, time_label, starts_at, location, distance_km,
         base_participants, created_by, created_at, club_id, route_id, max_participants, kind,
         meeting_lat, meeting_lng, published, updated_at, cover_url
  FROM eventos.events;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.events TO anon, authenticated;
ALTER TABLE eventos.events DROP CONSTRAINT IF EXISTS events_precio_check,
  DROP CONSTRAINT IF EXISTS events_moneda_check, DROP CONSTRAINT IF EXISTS events_pago_instrucciones_check;
ALTER TABLE eventos.events DROP COLUMN IF EXISTS es_pagado, DROP COLUMN IF EXISTS precio,
  DROP COLUMN IF EXISTS moneda, DROP COLUMN IF EXISTS pago_instrucciones;

-- Clubes
DROP POLICY IF EXISTS "Imagenes de club: editores suben" ON storage.objects;
DROP POLICY IF EXISTS "Imagenes de club: editores reemplazan" ON storage.objects;
DROP POLICY IF EXISTS "Imagenes de club: editores eliminan" ON storage.objects;
DROP FUNCTION IF EXISTS public.puede_editar_club_carpeta(TEXT);
DROP VIEW IF EXISTS public.club_images;
DROP TABLE IF EXISTS eventos.club_images;
DROP FUNCTION IF EXISTS public.puede_editar_club(UUID);
DROP VIEW IF EXISTS public.clubs;
CREATE VIEW public.clubs WITH (security_invoker = true) AS
  SELECT id, name, description, location, requires_approval, owner_id, members_count, created_at, kind,
         community_id, city, logo_path, cover_path, contact, meeting_place, meeting_lat, meeting_lng,
         training_days, training_time, level, pace_s_km, max_members, hidden_at, updated_at
  FROM eventos.clubs;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.clubs TO anon, authenticated;
ALTER TABLE eventos.clubs DROP CONSTRAINT IF EXISTS clubs_frase_check, DROP CONSTRAINT IF EXISTS clubs_link_url_check;
ALTER TABLE eventos.clubs DROP COLUMN IF EXISTS frase, DROP COLUMN IF EXISTS link_url;

-- Perfiles
DROP VIEW IF EXISTS public.profiles CASCADE;
CREATE VIEW public.profiles WITH (security_invoker = true, security_barrier = true) AS
  SELECT p.id, p.username, p.full_name, p.avatar_url, s.bio, p.location, p.privacy_level,
         p.created_at, p.updated_at, s.age, s.gender, s.suspended_at
  FROM identidad.profiles p
  LEFT JOIN LATERAL identidad.perfil_sensible(p.id) s(bio, age, gender, suspended_at) ON true;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.profiles TO anon, authenticated;
CREATE TRIGGER profiles_escritura INSTEAD OF INSERT OR UPDATE OR DELETE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION identidad.profiles_escribir();

CREATE OR REPLACE FUNCTION identidad.profiles_escribir()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'identidad', 'public'
AS $function$
DECLARE
  privilegiado boolean := public.is_admin() OR coalesce(auth.role(), '') = 'service_role';
  fila identidad.profiles%ROWTYPE;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RETURN NULL;
  END IF;
  IF TG_OP = 'INSERT' THEN
    IF auth.uid() IS DISTINCT FROM NEW.id AND NOT privilegiado THEN
      RETURN NULL;
    END IF;
    INSERT INTO identidad.profiles (
      id, username, full_name, avatar_url, bio, location, privacy_level,
      created_at, updated_at, age, gender, suspended_at
    ) VALUES (
      NEW.id, NEW.username, NEW.full_name, NEW.avatar_url, NEW.bio,
      COALESCE(NEW.location, 'Loja, Ecuador'), COALESCE(NEW.privacy_level, 'public'),
      COALESCE(NEW.created_at, now()), COALESCE(NEW.updated_at, now()),
      COALESCE(NEW.age, ''), COALESCE(NEW.gender, 'Prefiero no decir'),
      CASE WHEN privilegiado THEN NEW.suspended_at ELSE NULL END
    );
    RETURN NEW;
  END IF;
  IF auth.uid() IS DISTINCT FROM OLD.id AND NOT privilegiado THEN
    RETURN NULL;
  END IF;
  SELECT * INTO fila FROM identidad.profiles WHERE id = OLD.id;
  IF NOT FOUND THEN
    RETURN NULL;
  END IF;
  IF NOT privilegiado THEN
    NEW.suspended_at := fila.suspended_at;
  END IF;
  IF NOT identidad.puede_ver_privado(OLD.id) THEN
    NEW.bio := fila.bio;
    NEW.age := fila.age;
    NEW.gender := fila.gender;
    NEW.suspended_at := fila.suspended_at;
  END IF;
  UPDATE identidad.profiles SET
    username = NEW.username, full_name = NEW.full_name, avatar_url = NEW.avatar_url, bio = NEW.bio,
    location = NEW.location, privacy_level = COALESCE(NEW.privacy_level, fila.privacy_level),
    age = NEW.age, gender = NEW.gender, suspended_at = NEW.suspended_at
  WHERE id = OLD.id;
  RETURN NEW;
END;
$function$;

DROP INDEX IF EXISTS identidad.profiles_qr_code_key;
ALTER TABLE identidad.profiles DROP CONSTRAINT IF EXISTS profiles_frase_check;
ALTER TABLE identidad.profiles DROP COLUMN IF EXISTS frase, DROP COLUMN IF EXISTS qr_code;

COMMIT;
