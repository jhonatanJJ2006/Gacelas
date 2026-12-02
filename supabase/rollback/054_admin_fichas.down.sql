-- Revierte 054_admin_fichas.sql. Solo quita funciones.

BEGIN;

DROP FUNCTION IF EXISTS public.admin_club_ficha(UUID);
DROP FUNCTION IF EXISTS public.admin_evento_ficha(TEXT);
DROP FUNCTION IF EXISTS public.admin_ruta_ficha(TEXT);
DROP FUNCTION IF EXISTS public.admin_usuario_ficha(UUID);
DROP FUNCTION IF EXISTS public.admin_rachas();
DROP FUNCTION IF EXISTS public.admin_actividad_reciente(INTEGER);
DROP FUNCTION IF EXISTS public.admin_muestra_trazo(JSONB, INTEGER);

COMMIT;
