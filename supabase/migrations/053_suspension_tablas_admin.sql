-- 053: trigger de suspension (043) en las tablas nuevas de 050.
-- La prueba de 043 exige que toda tabla con RLS tenga aa_bloquear_suspendido. Una cuenta
-- suspendida deja de poder escribir en respuestas_rapidas, uso_app y versiones_app (incluido
-- registrar_uso_app, que la app llama sin mostrar errores). Solo agrega triggers; no toca filas.
-- Para quitarlo: supabase/rollback/053_suspension_tablas_admin.down.sql.
BEGIN;

DROP TRIGGER IF EXISTS aa_bloquear_suspendido ON moderacion.respuestas_rapidas;
CREATE TRIGGER aa_bloquear_suspendido BEFORE INSERT OR UPDATE OR DELETE ON moderacion.respuestas_rapidas
  FOR EACH ROW EXECUTE FUNCTION identidad.trg_bloquear_suspendido();
DROP TRIGGER IF EXISTS aa_bloquear_suspendido ON admin.uso_app;
CREATE TRIGGER aa_bloquear_suspendido BEFORE INSERT OR UPDATE OR DELETE ON admin.uso_app
  FOR EACH ROW EXECUTE FUNCTION identidad.trg_bloquear_suspendido();
DROP TRIGGER IF EXISTS aa_bloquear_suspendido ON admin.versiones_app;
CREATE TRIGGER aa_bloquear_suspendido BEFORE INSERT OR UPDATE OR DELETE ON admin.versiones_app
  FOR EACH ROW EXECUTE FUNCTION identidad.trg_bloquear_suspendido();

COMMIT;
