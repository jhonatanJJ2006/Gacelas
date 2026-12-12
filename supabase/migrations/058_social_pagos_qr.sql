-- 058: frase de corredor y de club, imagenes de club con enlace, eventos pagados con comprobante,
-- seguir por QR y notificaciones enriquecidas (enlace, actor, datos) con disparadores.
-- Aditiva: columnas nullable o con valor por defecto, tablas nuevas, vistas publicas recreadas con las
-- columnas nuevas al final (ADR 005). No borra datos. Reversion en supabase/rollback/058_social_pagos_qr.down.sql.

BEGIN;

-- 1. Frase y codigo QR del corredor ---------------------------------------------------------------
ALTER TABLE identidad.profiles ADD COLUMN IF NOT EXISTS frase TEXT;
ALTER TABLE identidad.profiles DROP CONSTRAINT IF EXISTS profiles_frase_check;
ALTER TABLE identidad.profiles ADD CONSTRAINT profiles_frase_check
  CHECK (frase IS NULL OR char_length(frase) <= 120);
ALTER TABLE identidad.profiles ADD COLUMN IF NOT EXISTS qr_code TEXT;
UPDATE identidad.profiles SET qr_code = substr(replace(gen_random_uuid()::text, '-', ''), 1, 10)
 WHERE qr_code IS NULL;
ALTER TABLE identidad.profiles ALTER COLUMN qr_code SET DEFAULT substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
ALTER TABLE identidad.profiles ALTER COLUMN qr_code SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS profiles_qr_code_key ON identidad.profiles (qr_code);
-- identidad.profiles usa permisos por columna: las nuevas se exponen solo para lectura.
GRANT SELECT (frase, qr_code) ON identidad.profiles TO anon, authenticated;

CREATE OR REPLACE VIEW public.profiles WITH (security_invoker = true, security_barrier = true) AS
  SELECT p.id, p.username, p.full_name, p.avatar_url, s.bio, p.location, p.privacy_level,
         p.created_at, p.updated_at, s.age, s.gender, s.suspended_at, p.frase, p.qr_code
  FROM identidad.profiles p
  LEFT JOIN LATERAL identidad.perfil_sensible(p.id) s(bio, age, gender, suspended_at) ON true;

-- La escritura por la vista publica ahora tambien guarda la frase (el qr_code no se edita aqui).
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
      created_at, updated_at, age, gender, suspended_at, frase
    ) VALUES (
      NEW.id,
      NEW.username,
      NEW.full_name,
      NEW.avatar_url,
      NEW.bio,
      COALESCE(NEW.location, 'Loja, Ecuador'),
      COALESCE(NEW.privacy_level, 'public'),
      COALESCE(NEW.created_at, now()),
      COALESCE(NEW.updated_at, now()),
      COALESCE(NEW.age, ''),
      COALESCE(NEW.gender, 'Prefiero no decir'),
      CASE WHEN privilegiado THEN NEW.suspended_at ELSE NULL END,
      NULLIF(btrim(NEW.frase), '')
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
    username = NEW.username,
    full_name = NEW.full_name,
    avatar_url = NEW.avatar_url,
    bio = NEW.bio,
    location = NEW.location,
    privacy_level = COALESCE(NEW.privacy_level, fila.privacy_level),
    age = NEW.age,
    gender = NEW.gender,
    suspended_at = NEW.suspended_at,
    frase = NULLIF(btrim(NEW.frase), '')
  WHERE id = OLD.id;
  RETURN NEW;
END;
$function$;

-- Datos minimos de la tarjeta de un corredor a partir de su codigo QR (para previsualizar antes de seguir).
CREATE OR REPLACE FUNCTION public.perfil_por_qr(p_codigo TEXT)
RETURNS TABLE (id UUID, username TEXT, full_name TEXT, avatar_url TEXT, frase TEXT, location TEXT)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT p.id, p.username, p.full_name, p.avatar_url, p.frase, p.location
  FROM identidad.profiles p
  WHERE p.qr_code = lower(btrim(p_codigo)) AND p.suspended_at IS NULL
$$;

-- Sigue al dueno del codigo QR. Devuelve su id. Idempotente.
CREATE OR REPLACE FUNCTION public.seguir_por_qr(p_codigo TEXT)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  objetivo UUID;
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'inicia sesion para seguir' USING ERRCODE = '28000'; END IF;
  SELECT p.id INTO objetivo FROM identidad.profiles p
   WHERE p.qr_code = lower(btrim(p_codigo)) AND p.suspended_at IS NULL;
  IF objetivo IS NULL THEN RAISE EXCEPTION 'codigo QR no valido' USING ERRCODE = 'P0002'; END IF;
  IF objetivo = auth.uid() THEN RAISE EXCEPTION 'no puedes seguirte a ti mismo' USING ERRCODE = '23514'; END IF;
  INSERT INTO public.follows (follower_id, following_id) VALUES (auth.uid(), objetivo)
  ON CONFLICT DO NOTHING;
  RETURN objetivo;
END;
$$;

-- Genera un codigo QR nuevo (invalida el anterior).
CREATE OR REPLACE FUNCTION public.regenerar_qr()
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  nuevo TEXT := substr(replace(gen_random_uuid()::text, '-', ''), 1, 10);
BEGIN
  IF auth.uid() IS NULL THEN RAISE EXCEPTION 'inicia sesion' USING ERRCODE = '28000'; END IF;
  UPDATE identidad.profiles SET qr_code = nuevo, updated_at = now() WHERE id = auth.uid();
  RETURN nuevo;
END;
$$;

-- 2. Frase, enlace e imagenes de clubes y comunidades ---------------------------------------------
ALTER TABLE eventos.clubs ADD COLUMN IF NOT EXISTS frase TEXT;
ALTER TABLE eventos.clubs ADD COLUMN IF NOT EXISTS link_url TEXT;
ALTER TABLE eventos.clubs DROP CONSTRAINT IF EXISTS clubs_frase_check;
ALTER TABLE eventos.clubs ADD CONSTRAINT clubs_frase_check CHECK (frase IS NULL OR char_length(frase) <= 120);
ALTER TABLE eventos.clubs DROP CONSTRAINT IF EXISTS clubs_link_url_check;
ALTER TABLE eventos.clubs ADD CONSTRAINT clubs_link_url_check
  CHECK (link_url IS NULL OR (link_url ~* '^https?://' AND char_length(link_url) <= 500));

CREATE OR REPLACE VIEW public.clubs WITH (security_invoker = true) AS
  SELECT id, name, description, location, requires_approval, owner_id, members_count, created_at, kind,
         community_id, city, logo_path, cover_path, contact, meeting_place, meeting_lat, meeting_lng,
         training_days, training_time, level, pace_s_km, max_members, hidden_at, updated_at, frase, link_url
  FROM eventos.clubs;

CREATE TABLE IF NOT EXISTS eventos.club_images (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  club_id UUID NOT NULL REFERENCES eventos.clubs(id) ON DELETE CASCADE,
  path TEXT NOT NULL CHECK (char_length(path) BETWEEN 3 AND 500),
  link_url TEXT CHECK (link_url IS NULL OR (link_url ~* '^https?://' AND char_length(link_url) <= 500)),
  caption TEXT CHECK (caption IS NULL OR char_length(caption) <= 140),
  position INTEGER NOT NULL DEFAULT 0,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL DEFAULT auth.uid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS club_images_club_idx ON eventos.club_images (club_id, position);
ALTER TABLE eventos.club_images ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.puede_editar_club(club UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT public.is_admin() OR coalesce(public.rol_club(club) IN ('owner', 'admin'), false)
$$;

DROP POLICY IF EXISTS "Imagenes de club visibles" ON eventos.club_images;
CREATE POLICY "Imagenes de club visibles" ON eventos.club_images FOR SELECT
  USING (EXISTS (SELECT 1 FROM eventos.clubs c WHERE c.id = club_id
                 AND (c.hidden_at IS NULL OR c.owner_id = auth.uid() OR public.is_admin())));
DROP POLICY IF EXISTS "Imagenes de club: editores agregan" ON eventos.club_images;
CREATE POLICY "Imagenes de club: editores agregan" ON eventos.club_images FOR INSERT TO authenticated
  WITH CHECK (public.puede_editar_club(club_id));
DROP POLICY IF EXISTS "Imagenes de club: editores cambian" ON eventos.club_images;
CREATE POLICY "Imagenes de club: editores cambian" ON eventos.club_images FOR UPDATE TO authenticated
  USING (public.puede_editar_club(club_id)) WITH CHECK (public.puede_editar_club(club_id));
DROP POLICY IF EXISTS "Imagenes de club: editores borran" ON eventos.club_images;
CREATE POLICY "Imagenes de club: editores borran" ON eventos.club_images FOR DELETE TO authenticated
  USING (public.puede_editar_club(club_id));

DROP TRIGGER IF EXISTS club_images_updated_at ON eventos.club_images;
CREATE TRIGGER club_images_updated_at BEFORE UPDATE ON eventos.club_images
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE VIEW public.club_images WITH (security_invoker = true) AS
  SELECT id, club_id, path, link_url, caption, position, created_by, created_at, updated_at
  FROM eventos.club_images;
GRANT SELECT ON public.club_images TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.club_images TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON eventos.club_images TO authenticated;
GRANT SELECT ON eventos.club_images TO anon;

-- Galeria inicial: la portada actual de cada club pasa a ser su primera imagen (sin enlace).
INSERT INTO eventos.club_images (club_id, path, link_url, position, created_by)
SELECT c.id, c.cover_path, CASE WHEN c.contact ~* '^https?://' THEN c.contact END, 0, c.owner_id
FROM eventos.clubs c
WHERE c.cover_path IS NOT NULL
  AND NOT EXISTS (SELECT 1 FROM eventos.club_images i WHERE i.club_id = c.id);

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('club-images', 'club-images', true, 3145728, ARRAY['image/jpeg', 'image/webp', 'image/png'])
ON CONFLICT (id) DO NOTHING;

-- Ruta: <club_id>/<archivo>. Solo el dueno o admin del club (o un admin de la app) escribe.
CREATE OR REPLACE FUNCTION public.puede_editar_club_carpeta(carpeta TEXT)
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF carpeta !~ '^[0-9a-f-]{36}$' THEN RETURN public.is_admin(); END IF;
  RETURN public.puede_editar_club(carpeta::uuid);
END;
$$;

DROP POLICY IF EXISTS "Imagenes de club: editores suben" ON storage.objects;
CREATE POLICY "Imagenes de club: editores suben" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'club-images' AND public.puede_editar_club_carpeta((storage.foldername(name))[1]));
DROP POLICY IF EXISTS "Imagenes de club: editores reemplazan" ON storage.objects;
CREATE POLICY "Imagenes de club: editores reemplazan" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'club-images' AND public.puede_editar_club_carpeta((storage.foldername(name))[1]));
DROP POLICY IF EXISTS "Imagenes de club: editores eliminan" ON storage.objects;
CREATE POLICY "Imagenes de club: editores eliminan" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'club-images' AND public.puede_editar_club_carpeta((storage.foldername(name))[1]));

-- 3. Eventos gratis y pagados --------------------------------------------------------------------
ALTER TABLE eventos.events ADD COLUMN IF NOT EXISTS es_pagado BOOLEAN NOT NULL DEFAULT false;
ALTER TABLE eventos.events ADD COLUMN IF NOT EXISTS precio NUMERIC(10, 2);
ALTER TABLE eventos.events ADD COLUMN IF NOT EXISTS moneda TEXT NOT NULL DEFAULT 'USD';
ALTER TABLE eventos.events ADD COLUMN IF NOT EXISTS pago_instrucciones TEXT;
ALTER TABLE eventos.events DROP CONSTRAINT IF EXISTS events_precio_check;
ALTER TABLE eventos.events ADD CONSTRAINT events_precio_check CHECK (
  (es_pagado AND precio IS NOT NULL AND precio > 0) OR (NOT es_pagado AND (precio IS NULL OR precio = 0)));
ALTER TABLE eventos.events DROP CONSTRAINT IF EXISTS events_moneda_check;
ALTER TABLE eventos.events ADD CONSTRAINT events_moneda_check CHECK (moneda ~ '^[A-Z]{3}$');
ALTER TABLE eventos.events DROP CONSTRAINT IF EXISTS events_pago_instrucciones_check;
ALTER TABLE eventos.events ADD CONSTRAINT events_pago_instrucciones_check
  CHECK (pago_instrucciones IS NULL OR char_length(pago_instrucciones) <= 1000);

CREATE OR REPLACE VIEW public.events WITH (security_invoker = true) AS
  SELECT id, title, description, date_label, time_label, starts_at, location, distance_km,
         base_participants, created_by, created_at, club_id, route_id, max_participants, kind,
         meeting_lat, meeting_lng, published, updated_at, cover_url,
         es_pagado, precio, moneda, pago_instrucciones
  FROM eventos.events;

-- Inscripciones: estado nuevo 'pending' (esperando aprobacion del comprobante).
ALTER TABLE eventos.event_rsvps DROP CONSTRAINT IF EXISTS event_rsvps_status_check;
ALTER TABLE eventos.event_rsvps ADD CONSTRAINT event_rsvps_status_check
  CHECK (status = ANY (ARRAY['going'::text, 'waitlist'::text, 'pending'::text]));

CREATE OR REPLACE FUNCTION public.rsvp_cupo()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE cupo INTEGER; pagado BOOLEAN;
BEGIN
  SELECT max_participants, es_pagado INTO cupo, pagado FROM eventos.events WHERE id = NEW.event_id FOR UPDATE;
  IF coalesce(pagado, false) THEN
    NEW.status := 'pending';
    RETURN NEW;
  END IF;
  NEW.status := CASE WHEN cupo IS NOT NULL AND
    (SELECT count(*) FROM eventos.event_rsvps WHERE event_id = NEW.event_id AND status = 'going') >= cupo
    THEN 'waitlist' ELSE 'going' END;
  RETURN NEW;
END $function$;

-- El estado solo lo cambian los disparadores o funciones del servidor, no el cliente.
CREATE OR REPLACE FUNCTION public.rsvp_estado_fijo()
 RETURNS trigger
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$
BEGIN
  IF pg_trigger_depth() <= 1 AND current_user IN ('authenticated', 'anon') THEN
    NEW.status := OLD.status; NEW.event_id := OLD.event_id; NEW.user_id := OLD.user_id;
  END IF;
  RETURN NEW;
END $function$;

CREATE TABLE IF NOT EXISTS eventos.event_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id TEXT NOT NULL REFERENCES eventos.events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  comprobante_path TEXT NOT NULL CHECK (char_length(comprobante_path) BETWEEN 3 AND 500),
  monto NUMERIC(10, 2) CHECK (monto IS NULL OR monto >= 0),
  referencia TEXT CHECK (referencia IS NULL OR char_length(referencia) <= 120),
  estado TEXT NOT NULL DEFAULT 'pendiente' CHECK (estado IN ('pendiente', 'aprobado', 'rechazado')),
  motivo_rechazo TEXT CHECK (motivo_rechazo IS NULL OR char_length(motivo_rechazo) <= 300),
  revisado_por UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  revisado_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS event_payments_activo_key ON eventos.event_payments (event_id, user_id)
  WHERE estado IN ('pendiente', 'aprobado');
CREATE INDEX IF NOT EXISTS event_payments_estado_idx ON eventos.event_payments (estado, created_at);
ALTER TABLE eventos.event_payments ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Comprobantes: dueno o admin leen" ON eventos.event_payments;
CREATE POLICY "Comprobantes: dueno o admin leen" ON eventos.event_payments FOR SELECT TO authenticated
  USING (user_id = auth.uid() OR public.is_admin());
-- Sin politicas de escritura: se escribe solo con enviar_comprobante y admin_revisar_comprobante.

DROP TRIGGER IF EXISTS event_payments_updated_at ON eventos.event_payments;
CREATE TRIGGER event_payments_updated_at BEFORE UPDATE ON eventos.event_payments
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE OR REPLACE VIEW public.event_payments WITH (security_invoker = true) AS
  SELECT id, event_id, user_id, comprobante_path, monto, referencia, estado, motivo_rechazo,
         revisado_por, revisado_at, created_at, updated_at
  FROM eventos.event_payments;
REVOKE ALL ON public.event_payments FROM anon;
GRANT SELECT ON public.event_payments TO authenticated;
GRANT SELECT ON eventos.event_payments TO authenticated;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('comprobantes-pago', 'comprobantes-pago', false, 5242880,
        ARRAY['image/jpeg', 'image/webp', 'image/png', 'application/pdf'])
ON CONFLICT (id) DO NOTHING;

-- Ruta: <user_id>/<event_id>/<archivo>. Privado: lo ven el dueno y los admins (URL firmada).
DROP POLICY IF EXISTS "Comprobantes: dueno sube" ON storage.objects;
CREATE POLICY "Comprobantes: dueno sube" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'comprobantes-pago' AND (storage.foldername(name))[1] = auth.uid()::text);
DROP POLICY IF EXISTS "Comprobantes: dueno o admin leen" ON storage.objects;
CREATE POLICY "Comprobantes: dueno o admin leen" ON storage.objects FOR SELECT TO authenticated
  USING (bucket_id = 'comprobantes-pago'
         AND ((storage.foldername(name))[1] = auth.uid()::text OR public.is_admin()));
DROP POLICY IF EXISTS "Comprobantes: dueno borra" ON storage.objects;
CREATE POLICY "Comprobantes: dueno borra" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'comprobantes-pago' AND (storage.foldername(name))[1] = auth.uid()::text);

-- 4. Notificaciones enriquecidas ------------------------------------------------------------------
ALTER TABLE avisos.notifications ADD COLUMN IF NOT EXISTS actor_id UUID;
ALTER TABLE avisos.notifications ADD COLUMN IF NOT EXISTS link TEXT;
ALTER TABLE avisos.notifications ADD COLUMN IF NOT EXISTS data JSONB NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE avisos.notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE avisos.notifications ADD CONSTRAINT notifications_type_check CHECK (type = ANY (ARRAY[
  'like'::text, 'comment'::text, 'follow'::text, 'event'::text, 'live'::text, 'streak'::text,
  'club'::text, 'reporte'::text, 'logro'::text, 'pago'::text]));
CREATE INDEX IF NOT EXISTS notifications_user_fecha_idx ON avisos.notifications (user_id, created_at DESC);

CREATE OR REPLACE VIEW public.notifications WITH (security_invoker = true) AS
  SELECT id, user_id, type, actor_name, message, read, created_at, actor_id, link, data
  FROM avisos.notifications;

CREATE OR REPLACE FUNCTION public.marcar_notificaciones_leidas(p_ids UUID[] DEFAULT NULL)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE n INTEGER;
BEGIN
  UPDATE avisos.notifications SET read = true
   WHERE user_id = auth.uid() AND NOT read AND (p_ids IS NULL OR id = ANY (p_ids));
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n;
END;
$$;

-- Nuevo seguidor.
CREATE OR REPLACE FUNCTION public.notificar_nuevo_seguidor()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE nombre TEXT; usuario TEXT;
BEGIN
  IF NEW.follower_id = NEW.following_id THEN RETURN NULL; END IF;
  SELECT coalesce(nullif(full_name, ''), username), username INTO nombre, usuario
    FROM identidad.profiles WHERE id = NEW.follower_id;
  IF EXISTS (SELECT 1 FROM avisos.notifications WHERE user_id = NEW.following_id AND type = 'follow'
             AND actor_id = NEW.follower_id AND created_at > now() - interval '1 day') THEN
    RETURN NULL;
  END IF;
  INSERT INTO avisos.notifications (user_id, type, actor_name, message, actor_id, link, data)
  VALUES (NEW.following_id, 'follow', coalesce(nombre, 'Un corredor'), 'empezó a seguirte',
          NEW.follower_id, '/comunidad/corredores', jsonb_build_object('username', usuario));
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS notificar_nuevo_seguidor ON public.follows;
CREATE TRIGGER notificar_nuevo_seguidor AFTER INSERT ON public.follows
  FOR EACH ROW EXECUTE FUNCTION public.notificar_nuevo_seguidor();

-- Logro desbloqueado.
CREATE OR REPLACE FUNCTION public.notificar_logro()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE titulo_logro TEXT;
BEGIN
  SELECT titulo INTO titulo_logro FROM logros.catalogo_logros WHERE code = NEW.code;
  INSERT INTO avisos.notifications (user_id, type, actor_name, message, link, data)
  VALUES (NEW.user_id, 'logro', 'Runcity Loja',
          'Desbloqueaste el logro ' || coalesce(titulo_logro, NEW.code), '/perfil',
          jsonb_build_object('code', NEW.code));
  RETURN NULL;
END;
$$;
DROP TRIGGER IF EXISTS notificar_logro ON logros.user_achievements;
CREATE TRIGGER notificar_logro AFTER INSERT ON logros.user_achievements
  FOR EACH ROW EXECUTE FUNCTION public.notificar_logro();

-- 5. RPC de comprobantes ---------------------------------------------------------------------------
-- El corredor sube el archivo a comprobantes-pago/<uid>/<event_id>/... y luego llama a esta funcion.
CREATE OR REPLACE FUNCTION public.enviar_comprobante(
  p_event_id TEXT,
  p_path TEXT,
  p_monto NUMERIC DEFAULT NULL,
  p_referencia TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  uid UUID := auth.uid();
  ev eventos.events%ROWTYPE;
  pago UUID;
  nombre TEXT;
BEGIN
  IF uid IS NULL THEN RAISE EXCEPTION 'inicia sesion' USING ERRCODE = '28000'; END IF;
  SELECT * INTO ev FROM eventos.events WHERE id = p_event_id AND published;
  IF NOT FOUND THEN RAISE EXCEPTION 'evento no encontrado' USING ERRCODE = 'P0002'; END IF;
  IF NOT ev.es_pagado THEN RAISE EXCEPTION 'este evento es gratis' USING ERRCODE = '23514'; END IF;
  IF split_part(p_path, '/', 1) <> uid::text THEN
    RAISE EXCEPTION 'ruta de comprobante no valida' USING ERRCODE = '42501';
  END IF;
  IF EXISTS (SELECT 1 FROM eventos.event_payments WHERE event_id = p_event_id AND user_id = uid
             AND estado = 'aprobado') THEN
    RAISE EXCEPTION 'tu pago ya fue aprobado' USING ERRCODE = '23505';
  END IF;

  INSERT INTO eventos.event_rsvps (event_id, user_id) VALUES (p_event_id, uid) ON CONFLICT DO NOTHING;

  UPDATE eventos.event_payments
     SET comprobante_path = p_path, monto = p_monto, referencia = NULLIF(btrim(p_referencia), '')
   WHERE event_id = p_event_id AND user_id = uid AND estado = 'pendiente'
  RETURNING id INTO pago;
  IF pago IS NULL THEN
    INSERT INTO eventos.event_payments (event_id, user_id, comprobante_path, monto, referencia)
    VALUES (p_event_id, uid, p_path, p_monto, NULLIF(btrim(p_referencia), ''))
    RETURNING id INTO pago;
  END IF;

  SELECT coalesce(nullif(full_name, ''), username) INTO nombre FROM identidad.profiles WHERE id = uid;
  INSERT INTO avisos.notifications (user_id, type, actor_name, message, actor_id, link, data)
  SELECT r.user_id, 'pago', coalesce(nombre, 'Un corredor'), 'envió un comprobante para ' || ev.title,
         uid, '/admin/eventos', jsonb_build_object('pago_id', pago, 'event_id', p_event_id)
  FROM public.user_roles r WHERE r.role = 'admin';
  RETURN pago;
END;
$$;

-- Lista de comprobantes para el panel (solo admins). p_estado NULL devuelve todos.
CREATE OR REPLACE FUNCTION public.admin_comprobantes(p_estado TEXT DEFAULT 'pendiente', p_event_id TEXT DEFAULT NULL)
RETURNS TABLE (
  id UUID, event_id TEXT, evento TEXT, precio NUMERIC, moneda TEXT, user_id UUID, username TEXT,
  full_name TEXT, avatar_url TEXT, comprobante_path TEXT, monto NUMERIC, referencia TEXT, estado TEXT,
  motivo_rechazo TEXT, revisado_por UUID, revisado_at TIMESTAMPTZ, created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'solo administradores' USING ERRCODE = '42501'; END IF;
  RETURN QUERY
  SELECT p.id, p.event_id, e.title, e.precio, e.moneda, p.user_id, pr.username, pr.full_name, pr.avatar_url,
         p.comprobante_path, p.monto, p.referencia, p.estado, p.motivo_rechazo, p.revisado_por,
         p.revisado_at, p.created_at
  FROM eventos.event_payments p
  JOIN eventos.events e ON e.id = p.event_id
  LEFT JOIN identidad.profiles pr ON pr.id = p.user_id
  WHERE (p_estado IS NULL OR p.estado = p_estado)
    AND (p_event_id IS NULL OR p.event_id = p_event_id)
  ORDER BY p.created_at DESC;
END;
$$;

-- Aprobar o rechazar un comprobante. Al aprobar, la inscripcion pasa a 'going' (o 'waitlist' si no hay
-- cupo). Al rechazar, la inscripcion pendiente se elimina y el corredor puede enviar otro comprobante.
CREATE OR REPLACE FUNCTION public.admin_revisar_comprobante(p_pago UUID, p_aprobar BOOLEAN, p_motivo TEXT DEFAULT NULL)
RETURNS TEXT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  p eventos.event_payments%ROWTYPE;
  ev eventos.events%ROWTYPE;
  nuevo TEXT;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'solo administradores' USING ERRCODE = '42501'; END IF;
  SELECT * INTO p FROM eventos.event_payments WHERE id = p_pago FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'comprobante no encontrado' USING ERRCODE = 'P0002'; END IF;
  IF p.estado <> 'pendiente' THEN RAISE EXCEPTION 'el comprobante ya fue revisado' USING ERRCODE = '23514'; END IF;
  SELECT * INTO ev FROM eventos.events WHERE id = p.event_id FOR UPDATE;

  IF p_aprobar THEN
    nuevo := CASE WHEN ev.max_participants IS NOT NULL AND
      (SELECT count(*) FROM eventos.event_rsvps WHERE event_id = p.event_id AND status = 'going') >= ev.max_participants
      THEN 'waitlist' ELSE 'going' END;
    INSERT INTO eventos.event_rsvps (event_id, user_id) VALUES (p.event_id, p.user_id) ON CONFLICT DO NOTHING;
    UPDATE eventos.event_rsvps SET status = nuevo WHERE event_id = p.event_id AND user_id = p.user_id;
    UPDATE eventos.event_payments SET estado = 'aprobado', motivo_rechazo = NULL,
           revisado_por = auth.uid(), revisado_at = now() WHERE id = p_pago;
    INSERT INTO avisos.notifications (user_id, type, actor_name, message, link, data)
    VALUES (p.user_id, 'pago', ev.title,
            CASE WHEN nuevo = 'going' THEN 'Tu pago fue aprobado: ya estás inscrito en ' || ev.title
                 ELSE 'Tu pago fue aprobado. El evento está lleno: quedaste en lista de espera de ' || ev.title END,
            '/comunidad/eventos/' || ev.id, jsonb_build_object('pago_id', p_pago, 'estado', 'aprobado'));
    RETURN nuevo;
  ELSE
    UPDATE eventos.event_payments SET estado = 'rechazado', motivo_rechazo = NULLIF(btrim(p_motivo), ''),
           revisado_por = auth.uid(), revisado_at = now() WHERE id = p_pago;
    DELETE FROM eventos.event_rsvps WHERE event_id = p.event_id AND user_id = p.user_id AND status = 'pending';
    INSERT INTO avisos.notifications (user_id, type, actor_name, message, link, data)
    VALUES (p.user_id, 'pago', ev.title,
            'Tu comprobante para ' || ev.title || ' fue rechazado'
              || coalesce(': ' || NULLIF(btrim(p_motivo), ''), '') || '. Puedes enviar otro.',
            '/comunidad/eventos/' || ev.id, jsonb_build_object('pago_id', p_pago, 'estado', 'rechazado'));
    RETURN 'rechazado';
  END IF;
END;
$$;

-- La prueba de 043 exige el bloqueo de cuentas suspendidas en toda tabla con RLS.
DROP TRIGGER IF EXISTS aa_bloquear_suspendido ON eventos.club_images;
CREATE TRIGGER aa_bloquear_suspendido BEFORE INSERT OR UPDATE OR DELETE ON eventos.club_images
  FOR EACH ROW EXECUTE FUNCTION identidad.trg_bloquear_suspendido();
DROP TRIGGER IF EXISTS aa_bloquear_suspendido ON eventos.event_payments;
CREATE TRIGGER aa_bloquear_suspendido BEFORE INSERT OR UPDATE OR DELETE ON eventos.event_payments
  FOR EACH ROW EXECUTE FUNCTION identidad.trg_bloquear_suspendido();

-- Registro de las tablas nuevas en su contexto (ver migracion 033).
INSERT INTO kernel.propiedad_tablas (tabla, contexto, esquema_actual) VALUES
  ('club_images', 'eventos', 'eventos'),
  ('event_payments', 'eventos', 'eventos')
ON CONFLICT DO NOTHING;

-- Permisos de las funciones nuevas.
REVOKE ALL ON FUNCTION public.perfil_por_qr(TEXT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.perfil_por_qr(TEXT) TO anon, authenticated;
REVOKE ALL ON FUNCTION public.seguir_por_qr(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.seguir_por_qr(TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.regenerar_qr() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.regenerar_qr() TO authenticated;
REVOKE ALL ON FUNCTION public.marcar_notificaciones_leidas(UUID[]) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.marcar_notificaciones_leidas(UUID[]) TO authenticated;
REVOKE ALL ON FUNCTION public.enviar_comprobante(TEXT, TEXT, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.enviar_comprobante(TEXT, TEXT, NUMERIC, TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.admin_comprobantes(TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_comprobantes(TEXT, TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.admin_revisar_comprobante(UUID, BOOLEAN, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_revisar_comprobante(UUID, BOOLEAN, TEXT) TO authenticated;
REVOKE ALL ON FUNCTION public.notificar_nuevo_seguidor() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.notificar_logro() FROM PUBLIC, anon, authenticated;

COMMIT;
