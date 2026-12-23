-- 063: cierra el error security_definer_view del asesor de seguridad de Supabase sobre
-- public.incidentes_publicos (030).
--
-- La vista se creo sin security_invoker, asi que corria con los permisos de su dueno
-- (postgres, que salta RLS). Ademas era actualizable: id, tipo, fotos, estado y
-- confirmaciones son columnas simples y anon y authenticated tenian todos los permisos sobre
-- ella. Cualquiera con la clave publica podia cambiar el estado, el tipo o las fotos de un
-- incidente de los ultimos 90 dias, o borrarlo, saltandose las politicas de
-- seguridad.incidentes_usuario.
--
-- Que hace:
-- 1. seguridad.incidentes_publicos_filas(): la misma proyeccion anonima de 030 (sin user_id ni
--    direccion exacta, posicion a 3 decimales, hora truncada, descripcion solo si esta
--    verificada, ultimos 90 dias, sin rechazados). Es SECURITY DEFINER para poder leer
--    incidentes ajenos, con search_path vacio, y vive en seguridad, que PostgREST no expone.
-- 2. public.incidentes_publicos sigue con el mismo nombre, columnas y tipos (web y Android ya
--    instalados la leen igual), pero es security_invoker y lee de esa funcion: no es
--    actualizable.
-- 3. anon y authenticated solo pueden leerla.
-- Idempotente. Reversion: supabase/rollback/063_incidentes_publicos_invoker.down.sql.

BEGIN;

CREATE OR REPLACE FUNCTION seguridad.incidentes_publicos_filas()
RETURNS TABLE (
  id uuid,
  tipo text,
  descripcion text,
  lat double precision,
  lng double precision,
  ocurrido_hora timestamptz,
  fotos text[],
  estado text,
  confirmaciones integer
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT i.id, i.tipo,
         CASE WHEN i.estado = 'verificado' THEN i.descripcion END,
         round(public.st_y(i.geom)::numeric, 3)::float8,
         round(public.st_x(i.geom)::numeric, 3)::float8,
         date_trunc('hour', i.ocurrido_at),
         i.fotos, i.estado, i.confirmaciones
  FROM seguridad.incidentes_usuario i
  WHERE i.estado <> 'rechazado' AND i.ocurrido_at > now() - interval '90 days';
$$;

REVOKE ALL ON FUNCTION seguridad.incidentes_publicos_filas() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION seguridad.incidentes_publicos_filas() TO anon, authenticated, service_role;

CREATE OR REPLACE VIEW public.incidentes_publicos
WITH (security_invoker = true, security_barrier = true) AS
  SELECT id, tipo, descripcion, lat, lng, ocurrido_hora, fotos, estado, confirmaciones
  FROM seguridad.incidentes_publicos_filas();

REVOKE ALL ON public.incidentes_publicos FROM anon, authenticated;
GRANT SELECT ON public.incidentes_publicos TO anon, authenticated;

NOTIFY pgrst, 'reload schema';

COMMIT;
