-- Editar el perfil de una cuenta desde el panel (corregir nombres ofensivos o suplantaciones).
-- Aditiva: solo crea la funcion. No cambia tablas, vistas ni politicas. Las reglas coinciden
-- con validarPerfil del panel web (apps/web/src/contexts/admin/ui/crud.tsx).

BEGIN;

CREATE OR REPLACE FUNCTION public.admin_editar_perfil(
  uid UUID,
  p_username TEXT,
  p_full_name TEXT,
  p_bio TEXT,
  p_location TEXT
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  usuario TEXT := lower(btrim(p_username));
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'solo administradores'; END IF;
  IF usuario !~ '^[a-z0-9._]{3,30}$' THEN
    RAISE EXCEPTION 'nombre de usuario no valido' USING ERRCODE = '23514';
  END IF;
  IF char_length(coalesce(p_full_name, '')) > 80
     OR char_length(coalesce(p_bio, '')) > 300
     OR char_length(coalesce(p_location, '')) > 80 THEN
    RAISE EXCEPTION 'dato demasiado largo' USING ERRCODE = '23514';
  END IF;
  IF EXISTS (SELECT 1 FROM identidad.profiles WHERE username = usuario AND id <> uid) THEN
    RAISE EXCEPTION 'nombre de usuario en uso' USING ERRCODE = '23505';
  END IF;
  UPDATE identidad.profiles
     SET username = usuario,
         full_name = NULLIF(btrim(p_full_name), ''),
         bio = NULLIF(btrim(p_bio), ''),
         location = NULLIF(btrim(p_location), ''),
         updated_at = now()
   WHERE id = uid;
  IF NOT FOUND THEN RAISE EXCEPTION 'perfil no encontrado' USING ERRCODE = 'P0002'; END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_editar_perfil(UUID, TEXT, TEXT, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_editar_perfil(UUID, TEXT, TEXT, TEXT, TEXT) TO authenticated;

COMMIT;
