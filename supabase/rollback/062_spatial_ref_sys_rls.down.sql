-- Revierte 062_spatial_ref_sys_rls.sql: apaga RLS en public.spatial_ref_sys, borra la
-- politica de lectura y devuelve a anon y authenticated los permisos de escritura que
-- Supabase da por defecto. Al aplicarlo vuelve el aviso rls_disabled_in_public.
-- No se aplica solo: psql -v ON_ERROR_STOP=1 -f supabase/rollback/062_spatial_ref_sys_rls.down.sql

BEGIN;

DO $$
BEGIN
  IF to_regclass('public.spatial_ref_sys') IS NULL THEN
    RETURN;
  END IF;
  DROP POLICY IF EXISTS spatial_ref_sys_lectura ON public.spatial_ref_sys;
  ALTER TABLE public.spatial_ref_sys DISABLE ROW LEVEL SECURITY;
  IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'anon')
     AND EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'authenticated') THEN
    GRANT INSERT, UPDATE, DELETE, TRUNCATE, REFERENCES, TRIGGER
      ON public.spatial_ref_sys TO anon, authenticated;
  END IF;
END $$;

COMMIT;
