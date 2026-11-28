-- Rollback de 053. Ejecutar antes que el de 050.
BEGIN;
DROP TRIGGER IF EXISTS aa_bloquear_suspendido ON moderacion.respuestas_rapidas;
DROP TRIGGER IF EXISTS aa_bloquear_suspendido ON admin.uso_app;
DROP TRIGGER IF EXISTS aa_bloquear_suspendido ON admin.versiones_app;
COMMIT;
