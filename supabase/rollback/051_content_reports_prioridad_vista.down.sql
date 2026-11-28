-- Rollback de 051: la vista vuelve a sus 14 columnas.
-- Una vista no puede perder columnas con CREATE OR REPLACE: se borra y se crea de nuevo con los
-- mismos permisos. Ejecutar antes que el rollback de 050 (si se quita 050, moderar_reporte vuelve
-- a coincidir con la vista de 14 columnas).
BEGIN;
DROP VIEW public.content_reports;
CREATE VIEW public.content_reports WITH (security_invoker = true) AS
  SELECT id, target_type, target_id, reporter_id, reason, detail, status, assigned_to,
         resolution_note, resolved_by, resolved_at, legacy_post_report_id, created_at, updated_at
  FROM moderacion.content_reports;
GRANT ALL ON public.content_reports TO anon, authenticated, service_role;
COMMIT;
