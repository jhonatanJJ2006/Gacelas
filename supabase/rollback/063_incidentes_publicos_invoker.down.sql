-- Revierte 063_incidentes_publicos_invoker.sql: vuelve a la vista de 030 (corre con los
-- permisos de su dueno) y borra la funcion. Al aplicarlo vuelven el error
-- security_definer_view del asesor y la escritura por la vista; no se recomienda.
-- No se aplica solo: psql -v ON_ERROR_STOP=1 -f supabase/rollback/063_incidentes_publicos_invoker.down.sql

BEGIN;

CREATE OR REPLACE VIEW public.incidentes_publicos
WITH (security_invoker = false, security_barrier = false) AS
  SELECT id, tipo,
         CASE WHEN estado = 'verificado' THEN descripcion END AS descripcion,
         round(ST_Y(geom)::numeric, 3)::float8 AS lat,
         round(ST_X(geom)::numeric, 3)::float8 AS lng,
         date_trunc('hour', ocurrido_at) AS ocurrido_hora,
         fotos, estado, confirmaciones
  FROM seguridad.incidentes_usuario
  WHERE estado <> 'rechazado' AND ocurrido_at > now() - interval '90 days';
GRANT SELECT ON public.incidentes_publicos TO anon, authenticated;

DROP FUNCTION IF EXISTS seguridad.incidentes_publicos_filas();

NOTIFY pgrst, 'reload schema';

COMMIT;
