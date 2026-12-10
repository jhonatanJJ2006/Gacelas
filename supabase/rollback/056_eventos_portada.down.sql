DROP POLICY IF EXISTS "Portadas de eventos: admins suben" ON storage.objects;
DROP POLICY IF EXISTS "Portadas de eventos: admins cambian" ON storage.objects;
DROP POLICY IF EXISTS "Portadas de eventos: admins borran" ON storage.objects;
-- El bucket event-covers se vacia y se borra a mano si hace falta.
CREATE OR REPLACE VIEW public.events WITH (security_invoker = true) AS
  SELECT id, title, description, date_label, time_label, starts_at, location, distance_km,
         base_participants, created_by, created_at, club_id, route_id, max_participants, kind,
         meeting_lat, meeting_lng, published, updated_at
  FROM eventos.events;
ALTER TABLE eventos.events DROP CONSTRAINT IF EXISTS events_cover_url_check;
ALTER TABLE eventos.events DROP COLUMN IF EXISTS cover_url;
