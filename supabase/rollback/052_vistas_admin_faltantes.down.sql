-- Rollback de 052. Ejecutar antes que el de 050.
BEGIN;
DROP VIEW IF EXISTS public.respuestas_rapidas;
DROP VIEW IF EXISTS public.uso_app;
DROP VIEW IF EXISTS public.versiones_app;
COMMIT;
