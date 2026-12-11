-- Revierte 057: borra la funcion de edicion de perfiles del panel. No hay datos que restaurar.
DROP FUNCTION IF EXISTS public.admin_editar_perfil(UUID, TEXT, TEXT, TEXT, TEXT);
