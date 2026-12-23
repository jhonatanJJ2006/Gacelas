-- Prueba de 063: public.incidentes_publicos es security_invoker, anon y authenticated la leen
-- con la misma proyeccion anonima de 030 (tambien incidentes ajenos) y ninguno puede cambiar
-- ni borrar incidentes a traves de ella. Deja todo como estaba.
BEGIN;
INSERT INTO auth.users (id, email) VALUES
  ('00000000-0000-0000-0000-0000000063a1', 'autor63@prueba.ec'),
  ('00000000-0000-0000-0000-0000000063b1', 'otro63@prueba.ec')
ON CONFLICT DO NOTHING;
ALTER TABLE seguridad.incidentes_usuario DISABLE TRIGGER USER;
INSERT INTO seguridad.incidentes_usuario (id, user_id, tipo, descripcion, geom, direccion, estado) VALUES
  ('00000000-0000-0000-0000-0000000063e1', '00000000-0000-0000-0000-0000000063a1', 'via_mal_estado',
   'Hueco verificado', ST_SetSRID(ST_MakePoint(-79.20456, -3.99321), 4326), 'Av. Universitaria', 'verificado'),
  ('00000000-0000-0000-0000-0000000063e2', '00000000-0000-0000-0000-0000000063a1', 'acoso',
   'Texto sin verificar', ST_SetSRID(ST_MakePoint(-79.2, -4.0), 4326), NULL, 'pendiente'),
  ('00000000-0000-0000-0000-0000000063e3', '00000000-0000-0000-0000-0000000063a1', 'otro',
   'Rechazado', ST_SetSRID(ST_MakePoint(-79.2, -4.0), 4326), NULL, 'rechazado');
ALTER TABLE seguridad.incidentes_usuario ENABLE TRIGGER USER;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_class WHERE oid = 'public.incidentes_publicos'::regclass
                 AND reloptions @> ARRAY['security_invoker=true']) THEN
    RAISE EXCEPTION 'public.incidentes_publicos no es security_invoker';
  END IF;
  IF has_table_privilege('anon', 'public.incidentes_publicos', 'UPDATE')
     OR has_table_privilege('anon', 'public.incidentes_publicos', 'DELETE')
     OR has_table_privilege('anon', 'public.incidentes_publicos', 'INSERT')
     OR has_table_privilege('authenticated', 'public.incidentes_publicos', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.incidentes_publicos', 'DELETE')
     OR has_table_privilege('authenticated', 'public.incidentes_publicos', 'INSERT') THEN
    RAISE EXCEPTION 'anon o authenticated todavia pueden escribir en public.incidentes_publicos';
  END IF;
  IF (SELECT is_updatable FROM information_schema.views
      WHERE table_schema = 'public' AND table_name = 'incidentes_publicos') <> 'NO' THEN
    RAISE EXCEPTION 'public.incidentes_publicos sigue siendo actualizable';
  END IF;
END $$;

-- anon (la web sin sesion) ve la proyeccion anonima.
SET LOCAL ROLE anon;
DO $$
DECLARE r RECORD;
BEGIN
  SELECT * INTO r FROM public.incidentes_publicos WHERE id = '00000000-0000-0000-0000-0000000063e1';
  IF r IS NULL THEN RAISE EXCEPTION 'anon no ve un incidente verificado'; END IF;
  IF r.lat <> -3.993 OR r.lng <> -79.205 THEN
    RAISE EXCEPTION 'la posicion no se redondea a 3 decimales: %, %', r.lat, r.lng;
  END IF;
  IF r.descripcion IS DISTINCT FROM 'Hueco verificado' OR r.ocurrido_hora <> date_trunc('hour', r.ocurrido_hora) THEN
    RAISE EXCEPTION 'descripcion u hora incorrectas para un incidente verificado';
  END IF;
  IF (SELECT descripcion FROM public.incidentes_publicos WHERE id = '00000000-0000-0000-0000-0000000063e2') IS NOT NULL THEN
    RAISE EXCEPTION 'se ve la descripcion de un incidente sin verificar';
  END IF;
  IF EXISTS (SELECT 1 FROM public.incidentes_publicos WHERE id = '00000000-0000-0000-0000-0000000063e3') THEN
    RAISE EXCEPTION 'se ve un incidente rechazado';
  END IF;
  BEGIN
    UPDATE public.incidentes_publicos SET estado = 'verificado' WHERE id = '00000000-0000-0000-0000-0000000063e2';
    RAISE EXCEPTION 'anon pudo cambiar el estado de un incidente';
  EXCEPTION WHEN insufficient_privilege OR object_not_in_prerequisite_state OR feature_not_supported THEN NULL;
  END;
  BEGIN
    DELETE FROM public.incidentes_publicos WHERE id = '00000000-0000-0000-0000-0000000063e1';
    RAISE EXCEPTION 'anon pudo borrar un incidente';
  EXCEPTION WHEN insufficient_privilege OR object_not_in_prerequisite_state OR feature_not_supported THEN NULL;
  END;
END $$;
RESET ROLE;

-- authenticated (otro usuario) tambien ve incidentes ajenos, pero no puede tocarlos.
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub', '00000000-0000-0000-0000-0000000063b1', true);
DO $$
BEGIN
  IF (SELECT count(*) FROM public.incidentes_publicos
      WHERE id IN ('00000000-0000-0000-0000-0000000063e1', '00000000-0000-0000-0000-0000000063e2')) <> 2 THEN
    RAISE EXCEPTION 'authenticated no ve los incidentes de otro usuario';
  END IF;
  BEGIN
    UPDATE public.incidentes_publicos SET confirmaciones = 99 WHERE id = '00000000-0000-0000-0000-0000000063e1';
    RAISE EXCEPTION 'authenticated pudo cambiar un incidente ajeno';
  EXCEPTION WHEN insufficient_privilege OR object_not_in_prerequisite_state OR feature_not_supported THEN NULL;
  END;
END $$;
RESET ROLE;

DO $$
BEGIN
  IF (SELECT estado FROM seguridad.incidentes_usuario WHERE id = '00000000-0000-0000-0000-0000000063e2') <> 'pendiente'
     OR NOT EXISTS (SELECT 1 FROM seguridad.incidentes_usuario WHERE id = '00000000-0000-0000-0000-0000000063e1') THEN
    RAISE EXCEPTION 'un incidente cambio a traves de la vista';
  END IF;
  RAISE NOTICE 'OK 063: incidentes_publicos de solo lectura';
END $$;

ROLLBACK;
