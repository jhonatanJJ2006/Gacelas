-- Prueba de 062: PostGIS sigue leyendo public.spatial_ref_sys y calculando con anon y
-- authenticated. Si el rol que aplica las migraciones es dueno de la tabla (o superusuario),
-- ademas la tabla tiene RLS y ninguno de los dos puede escribir en ella.
-- En la imagen supabase/postgres (y en Supabase alojado) la tabla es de supabase_admin y
-- postgres no puede cambiarla: ahi 062 solo avisa, y esta prueba comprueba que la migracion
-- no rompio nada. Deja todo como estaba.
BEGIN;

DO $$
DECLARE
  puede BOOLEAN;
BEGIN
  SELECT pg_has_role(current_user, c.relowner, 'USAGE')
         OR (SELECT rolsuper FROM pg_roles WHERE rolname = current_user)
    INTO puede
  FROM pg_class c WHERE c.oid = 'public.spatial_ref_sys'::regclass;

  IF NOT puede THEN
    RAISE NOTICE '062: % no es dueno de public.spatial_ref_sys; solo se prueba que PostGIS sigue funcionando',
      current_user;
    RETURN;
  END IF;
  IF NOT (SELECT relrowsecurity FROM pg_class WHERE oid = 'public.spatial_ref_sys'::regclass) THEN
    RAISE EXCEPTION 'public.spatial_ref_sys sigue sin RLS';
  END IF;
  IF has_table_privilege('anon', 'public.spatial_ref_sys', 'INSERT')
     OR has_table_privilege('authenticated', 'public.spatial_ref_sys', 'UPDATE')
     OR has_table_privilege('authenticated', 'public.spatial_ref_sys', 'DELETE') THEN
    RAISE EXCEPTION 'anon o authenticated todavia pueden escribir en public.spatial_ref_sys';
  END IF;
END $$;

-- Lectura y calculos de PostGIS como anon (PostgREST con la anon key).
SET LOCAL ROLE anon;
DO $$
BEGIN
  IF (SELECT count(*) FROM public.spatial_ref_sys WHERE srid = 4326) <> 1 THEN
    RAISE EXCEPTION 'anon no puede leer el SRID 4326';
  END IF;
  -- Jipiro a Puerta de la Ciudad en Loja, unos 2.6 km.
  IF NOT ST_Distance(
      ST_SetSRID(ST_MakePoint(-79.1944, -3.9763), 4326)::geography,
      ST_SetSRID(ST_MakePoint(-79.2049, -3.9932), 4326)::geography) BETWEEN 2000 AND 3000 THEN
    RAISE EXCEPTION 'ST_Distance con geography dio un valor inesperado';
  END IF;
  IF ST_SRID(ST_Transform(ST_SetSRID(ST_MakePoint(-79.2, -4.0), 4326), 3857)) <> 3857 THEN
    RAISE EXCEPTION 'ST_Transform no funciona para anon';
  END IF;
END $$;
RESET ROLE;

-- authenticated sigue calculando; si 062 pudo aplicarse, no puede cambiar ni agregar sistemas
-- de coordenadas.
SET LOCAL ROLE authenticated;
DO $$
BEGIN
  IF ST_SRID(ST_Transform(ST_SetSRID(ST_MakePoint(-79.2, -4.0), 4326), 32717)) <> 32717 THEN
    RAISE EXCEPTION 'ST_Transform no funciona para authenticated';
  END IF;
  IF has_table_privilege('authenticated', 'public.spatial_ref_sys', 'UPDATE') THEN
    RETURN;
  END IF;
  BEGIN
    UPDATE public.spatial_ref_sys SET proj4text = '' WHERE srid = 4326;
    RAISE EXCEPTION 'authenticated pudo cambiar el SRID 4326';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    INSERT INTO public.spatial_ref_sys (srid, auth_name, auth_srid, srtext, proj4text)
    VALUES (990001, 'X', 990001, '', '');
    RAISE EXCEPTION 'authenticated pudo agregar un SRID';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;

DO $$ BEGIN RAISE NOTICE 'OK 062: spatial_ref_sys'; END $$;

ROLLBACK;
