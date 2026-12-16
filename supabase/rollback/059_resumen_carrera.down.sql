-- Revierte 059_resumen_carrera.sql: quita activities.feeling.
-- La vista del otro esquema se borra y se vuelve a crear porque una vista no
-- puede perder una columna con CREATE OR REPLACE.
-- No se aplica solo: psql -v ON_ERROR_STOP=1 -f supabase/rollback/059_resumen_carrera.down.sql

BEGIN;

DO $rb$
DECLARE
  act regclass;
  esquema text;
  vista text;
  permisos text[] := '{}';
  g record;
BEGIN
  SELECT n.nspname, c.oid::regclass INTO esquema, act
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE c.relname = 'activities' AND c.relkind = 'r'
    AND n.nspname IN ('public', 'actividad');
  IF act IS NULL THEN
    RETURN;
  END IF;

  vista := CASE WHEN esquema = 'public' THEN 'actividad.activities' ELSE 'public.activities' END;
  -- Se guardan los permisos de la vista para devolverselos al recrearla.
  IF to_regclass(vista) IS NOT NULL THEN
    FOR g IN SELECT a.grantee::regrole::text AS rol, a.privilege_type AS priv
      FROM pg_class c, aclexplode(c.relacl) a
      WHERE c.oid = to_regclass(vista) AND a.grantee <> 0 LOOP
      permisos := permisos || format('GRANT %s ON %s TO %I', g.priv, vista, g.rol);
    END LOOP;
  END IF;
  EXECUTE format('DROP VIEW IF EXISTS %s', vista);
  EXECUTE format('ALTER TABLE %s DROP CONSTRAINT IF EXISTS activities_feeling_rango', act);
  EXECUTE format('ALTER TABLE %s DROP COLUMN IF EXISTS feeling', act);
  EXECUTE format('CREATE VIEW %s WITH (security_invoker = true) AS SELECT * FROM %s', vista, act);
  FOR i IN 1 .. coalesce(array_length(permisos, 1), 0) LOOP
    EXECUTE permisos[i];
  END LOOP;
END
$rb$;

COMMIT;
