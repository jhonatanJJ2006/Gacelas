-- 062: cierra el aviso critico del asesor de seguridad de Supabase (rls_disabled_in_public).
-- La unica tabla de public sin RLS es public.spatial_ref_sys: la crea PostGIS al activarse en
-- public (001) y guarda las definiciones de sistemas de coordenadas (EPSG), no datos de
-- usuarios. El riesgo real es la escritura: con los permisos por defecto anon y authenticated
-- podian insertar, cambiar o borrar filas por la API, y ST_Transform o los calculos con
-- geography leen esta tabla.
--
-- Que hace:
-- 1. Activa RLS con una sola politica de lectura para todos. PostGIS lee la tabla con el rol
--    de quien consulta, asi que la lectura tiene que seguir abierta. Sin politicas de
--    escritura, nadie con anon o authenticated puede cambiarla.
-- 2. Quita a anon y authenticated los permisos de escritura sobre la tabla.
--
-- En Supabase alojado la tabla puede pertenecer a supabase_admin. Si el rol que aplica la
-- migracion no es su dueno, cada paso deja un WARNING en lugar de fallar, y la migracion
-- sigue. Comprobacion despues de aplicarla (deberia dar true, false):
--   select c.relrowsecurity,
--          has_table_privilege('anon', c.oid, 'INSERT')
--   from pg_class c where c.oid = 'public.spatial_ref_sys'::regclass;
-- Idempotente. Reversion: supabase/rollback/062_spatial_ref_sys_rls.down.sql.

BEGIN;

DO $$
DECLARE
  dueno TEXT;
BEGIN
  IF to_regclass('public.spatial_ref_sys') IS NULL THEN
    RAISE NOTICE '062: no existe public.spatial_ref_sys, no hay nada que cerrar';
    RETURN;
  END IF;

  SELECT pg_get_userbyid(c.relowner) INTO dueno
  FROM pg_class c WHERE c.oid = 'public.spatial_ref_sys'::regclass;

  BEGIN
    ALTER TABLE public.spatial_ref_sys ENABLE ROW LEVEL SECURITY;
    DROP POLICY IF EXISTS spatial_ref_sys_lectura ON public.spatial_ref_sys;
    CREATE POLICY spatial_ref_sys_lectura ON public.spatial_ref_sys
      FOR SELECT USING (true);
  EXCEPTION WHEN insufficient_privilege THEN
    RAISE WARNING '062: % no es dueno de public.spatial_ref_sys (dueno: %). RLS sigue apagada.',
      current_user, dueno;
  END;

  -- Un REVOKE de quien no dio el permiso no falla: solo avisa. La prueba 062 comprueba el
  -- resultado.
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    BEGIN
      REVOKE INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
        ON public.spatial_ref_sys FROM anon, authenticated;
    EXCEPTION WHEN insufficient_privilege THEN
      RAISE WARNING '062: % no pudo quitar la escritura a anon y authenticated (dueno: %).',
        current_user, dueno;
    END;
  END IF;
END $$;

COMMIT;
