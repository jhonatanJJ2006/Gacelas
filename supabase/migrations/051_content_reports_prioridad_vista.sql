-- 051: la vista public.content_reports expone la columna priority (050).
--
-- 050 agrego moderacion.content_reports.priority, pero la vista public.content_reports tiene
-- su lista de columnas fija. moderar_reporte() declara su variable con el tipo de la vista y
-- devuelve el tipo de la tabla, asi que con 14 columnas contra 15 fallaba con
-- "returned record type does not match expected record type". Al agregar priority al final de
-- la vista los dos tipos vuelven a coincidir. Solo agrega una columna a la vista; no toca filas.
-- Para quitarlo: supabase/rollback/051_content_reports_prioridad_vista.down.sql.

BEGIN;

CREATE OR REPLACE VIEW public.content_reports WITH (security_invoker = true) AS
  SELECT id, target_type, target_id, reporter_id, reason, detail, status, assigned_to,
         resolution_note, resolved_by, resolved_at, legacy_post_report_id, created_at, updated_at,
         priority
  FROM moderacion.content_reports;

COMMIT;
