-- 059: el resumen al terminar una carrera pregunta "¿Como te sentiste?".
-- La respuesta se guarda en activities.feeling, de 1 (muy mal) a 5 (genial), o
-- NULL si no se contesto. Las carreras antiguas quedan en NULL.
--
-- La foto de la carrera no necesita tabla nueva: usa post_images y el bucket
-- post-images (018), igual que el feed.
--
-- La app manda feeling solo cuando hay respuesta. Si esta migracion aun no esta
-- aplicada, la app reintenta la subida sin la columna y la carrera se guarda igual.
--
-- La tabla puede estar en public (realtime) o en actividad (CI sin publicacion);
-- se recrea la vista del otro esquema para que vea la columna, como en 046.
-- Reversion: supabase/rollback/059_resumen_carrera.down.sql.

BEGIN;

DO $mig$
DECLARE
  act regclass;
  esquema text;
BEGIN
  SELECT n.nspname, c.oid::regclass INTO esquema, act
  FROM pg_class c
  JOIN pg_namespace n ON n.oid = c.relnamespace
  WHERE c.relname = 'activities' AND c.relkind = 'r'
    AND n.nspname IN ('public', 'actividad');
  IF act IS NULL THEN
    RAISE EXCEPTION 'no esta la tabla activities';
  END IF;

  EXECUTE format('ALTER TABLE %s ADD COLUMN IF NOT EXISTS feeling smallint', act);
  EXECUTE format('ALTER TABLE %s DROP CONSTRAINT IF EXISTS activities_feeling_rango', act);
  EXECUTE format(
    'ALTER TABLE %s ADD CONSTRAINT activities_feeling_rango CHECK (feeling IS NULL OR feeling BETWEEN 1 AND 5)',
    act);
  EXECUTE format(
    'COMMENT ON COLUMN %s.feeling IS %L',
    act, 'Como se sintio quien corrio, de 1 (muy mal) a 5 (genial). NULL si no contesto.');

  IF esquema = 'public' THEN
    EXECUTE 'CREATE OR REPLACE VIEW actividad.activities WITH (security_invoker = true) AS SELECT * FROM public.activities';
  ELSE
    EXECUTE 'CREATE OR REPLACE VIEW public.activities WITH (security_invoker = true) AS SELECT * FROM actividad.activities';
  END IF;
END
$mig$;

COMMIT;
