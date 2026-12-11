-- Portada de los eventos (flyer). Aditiva: columna nullable, la vista publica se recrea con la
-- columna nueva al final (ADR 005) y un bucket publico de imagenes de eventos que solo escriben admins.
ALTER TABLE eventos.events ADD COLUMN IF NOT EXISTS cover_url TEXT;
ALTER TABLE eventos.events DROP CONSTRAINT IF EXISTS events_cover_url_check;
ALTER TABLE eventos.events ADD CONSTRAINT events_cover_url_check
  CHECK (cover_url IS NULL OR char_length(cover_url) BETWEEN 3 AND 500);

CREATE OR REPLACE VIEW public.events WITH (security_invoker = true) AS
  SELECT id, title, description, date_label, time_label, starts_at, location, distance_km,
         base_participants, created_by, created_at, club_id, route_id, max_participants, kind,
         meeting_lat, meeting_lng, published, updated_at, cover_url
  FROM eventos.events;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES ('event-covers', 'event-covers', true, 3145728, ARRAY['image/jpeg', 'image/webp', 'image/png'])
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Portadas de eventos: admins suben" ON storage.objects;
CREATE POLICY "Portadas de eventos: admins suben" ON storage.objects FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'event-covers' AND public.is_admin());
DROP POLICY IF EXISTS "Portadas de eventos: admins cambian" ON storage.objects;
CREATE POLICY "Portadas de eventos: admins cambian" ON storage.objects FOR UPDATE TO authenticated
  USING (bucket_id = 'event-covers' AND public.is_admin());
DROP POLICY IF EXISTS "Portadas de eventos: admins borran" ON storage.objects;
CREATE POLICY "Portadas de eventos: admins borran" ON storage.objects FOR DELETE TO authenticated
  USING (bucket_id = 'event-covers' AND public.is_admin());
