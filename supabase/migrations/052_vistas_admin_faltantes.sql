-- 052: vistas en public para las tablas de contexto de 050 (respuestas_rapidas, uso_app y
-- versiones_app), como pide la convencion de 033: cada tabla registrada en kernel.propiedad_tablas
-- fuera de public tiene en public una vista security_invoker con las mismas columnas.
--
-- No abre acceso: las tablas tienen RLS sin politicas y no conceden permisos a anon ni a
-- authenticated, y a las vistas tambien se les quitan. El panel sigue leyendo y escribiendo
-- solo con las funciones admin_* de 050. Solo agrega vistas; no toca filas.
-- Para quitarlo: supabase/rollback/052_vistas_admin_faltantes.down.sql.

BEGIN;

CREATE OR REPLACE VIEW public.respuestas_rapidas WITH (security_invoker = true) AS
  SELECT * FROM moderacion.respuestas_rapidas;
CREATE OR REPLACE VIEW public.uso_app WITH (security_invoker = true) AS
  SELECT * FROM admin.uso_app;
CREATE OR REPLACE VIEW public.versiones_app WITH (security_invoker = true) AS
  SELECT * FROM admin.versiones_app;

REVOKE ALL ON public.respuestas_rapidas, public.uso_app, public.versiones_app FROM PUBLIC, anon, authenticated;

COMMIT;
