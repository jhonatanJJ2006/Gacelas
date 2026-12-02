-- 054: fichas del panel. Lectura para administradores de actividad reciente, rachas y
-- el detalle de un usuario, una ruta, un evento o un club. No toca filas.
-- No devuelve home_location. El trazo de una carrera es public_points (ya recortado
-- cerca de casa), reducido a unas decenas de puntos.
-- Para quitarlo: supabase/rollback/054_admin_fichas.down.sql.

BEGIN;

CREATE OR REPLACE FUNCTION public.admin_muestra_trazo(trazo JSONB, n INTEGER DEFAULT 40)
RETURNS JSONB
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN trazo IS NULL OR jsonb_typeof(trazo) <> 'array' OR jsonb_array_length(trazo) = 0 THEN '[]'::jsonb
    ELSE (
      SELECT coalesce(jsonb_agg(p ORDER BY i), '[]'::jsonb)
      FROM jsonb_array_elements(trazo) WITH ORDINALITY AS t(p, i)
      WHERE ((i - 1) % GREATEST(1, ceil(jsonb_array_length(trazo)::numeric / GREATEST(n, 2)))) = 0
         OR i = jsonb_array_length(trazo)
    )
  END
$$;

REVOKE ALL ON FUNCTION public.admin_muestra_trazo(JSONB, INTEGER) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.admin_actividad_reciente(limite INTEGER DEFAULT 8)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  n INTEGER := least(greatest(coalesce(limite, 8), 1), 30);
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'solo administradores'; END IF;
  RETURN (
    SELECT coalesce(jsonb_agg(x ORDER BY x->>'inicio' DESC), '[]'::jsonb)
    FROM (
      SELECT jsonb_build_object(
        'id', a.id,
        'usuario_id', a.user_id,
        'nombre', coalesce(p.full_name, p.username, 'Corredor'),
        'usuario', coalesce(p.username, ''),
        'avatar_url', p.avatar_url,
        'titulo', a.title,
        'inicio', a.start_time,
        'km', round(coalesce(a.distance_meters, 0) / 1000.0, 1),
        'ritmo_seg', a.avg_pace_seconds_per_km,
        'desnivel', coalesce(a.elevation_gain_meters, 0),
        'puntos', public.admin_muestra_trazo(a.public_points, 40)
      ) AS x
      FROM public.activities a
      LEFT JOIN identidad.profiles p ON p.id = a.user_id
      ORDER BY a.start_time DESC
      LIMIT n
    ) t
  );
END $$;

CREATE OR REPLACE FUNCTION public.admin_rachas()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  hoy DATE := (now() AT TIME ZONE 'America/Guayaquil')::date;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'solo administradores'; END IF;
  RETURN jsonb_build_object(
    'vigentes', (
      SELECT coalesce(jsonb_agg(x ORDER BY (x->>'actual')::int DESC), '[]'::jsonb)
      FROM (
        SELECT jsonb_build_object(
          'id', s.user_id,
          'nombre', coalesce(p.full_name, p.username, 'Corredor'),
          'usuario', coalesce(p.username, ''),
          'avatar_url', p.avatar_url,
          'actual', s.current_daily,
          'mejor', s.best_daily,
          'ultima', s.last_active_date
        ) AS x
        FROM public.user_streaks s
        JOIN identidad.profiles p ON p.id = s.user_id
        WHERE s.current_daily > 0
        ORDER BY s.current_daily DESC
        LIMIT 8
      ) t
    ),
    'en_riesgo', (
      SELECT coalesce(jsonb_agg(x ORDER BY (x->>'actual')::int DESC), '[]'::jsonb)
      FROM (
        SELECT jsonb_build_object(
          'id', s.user_id,
          'nombre', coalesce(p.full_name, p.username, 'Corredor'),
          'usuario', coalesce(p.username, ''),
          'avatar_url', p.avatar_url,
          'actual', s.current_daily,
          'mejor', s.best_daily,
          'ultima', s.last_active_date
        ) AS x
        FROM public.user_streaks s
        JOIN identidad.profiles p ON p.id = s.user_id
        WHERE s.current_daily > 0 AND s.last_active_date = hoy - 1
        ORDER BY s.current_daily DESC
        LIMIT 8
      ) t
    )
  );
END $$;

CREATE OR REPLACE FUNCTION public.admin_usuario_ficha(uid UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  p RECORD;
  hoy DATE := (now() AT TIME ZONE 'America/Guayaquil')::date;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'solo administradores'; END IF;
  SELECT id, username, full_name, avatar_url, bio, location, created_at, suspended_at
    INTO p FROM identidad.profiles WHERE id = uid;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'id', p.id,
    'username', p.username,
    'full_name', p.full_name,
    'avatar_url', p.avatar_url,
    'bio', p.bio,
    'location', p.location,
    'created_at', p.created_at,
    'suspended_at', p.suspended_at,
    'role', (SELECT r.role FROM public.user_roles r WHERE r.user_id = uid),
    'carreras', (SELECT count(*) FROM public.activities a WHERE a.user_id = uid),
    'km', (SELECT coalesce(round(sum(a.distance_meters) / 1000.0, 1), 0) FROM public.activities a WHERE a.user_id = uid),
    'seguidores', (SELECT count(*) FROM public.follows f WHERE f.following_id = uid),
    'siguiendo', (SELECT count(*) FROM public.follows f WHERE f.follower_id = uid),
    'racha', (
      SELECT jsonb_build_object(
        'actual', s.current_daily,
        'mejor', s.best_daily,
        'semanal', s.current_weekly,
        'meta', s.weekly_goal_runs,
        'carreras_semana', s.runs_this_week,
        'ultima', s.last_active_date,
        'en_riesgo', s.last_active_date = hoy - 1 AND s.current_daily > 0
      )
      FROM public.user_streaks s WHERE s.user_id = uid
    ),
    'logros', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'codigo', ua.code, 'titulo', coalesce(c.titulo, ua.code), 'fecha', ua.unlocked_at
      ) ORDER BY ua.unlocked_at DESC), '[]'::jsonb)
      FROM public.user_achievements ua
      LEFT JOIN logros.catalogo_logros c ON c.code = ua.code
      WHERE ua.user_id = uid
    ),
    'carreras_recientes', (
      SELECT coalesce(jsonb_agg(x ORDER BY x->>'inicio' DESC), '[]'::jsonb) FROM (
        SELECT jsonb_build_object(
          'id', a.id,
          'titulo', a.title,
          'inicio', a.start_time,
          'km', round(coalesce(a.distance_meters, 0) / 1000.0, 1),
          'ritmo_seg', a.avg_pace_seconds_per_km,
          'desnivel', coalesce(a.elevation_gain_meters, 0),
          'publica', coalesce(a.is_public, false),
          'puntos', public.admin_muestra_trazo(a.public_points, 40)
        ) AS x
        FROM public.activities a
        WHERE a.user_id = uid
        ORDER BY a.start_time DESC
        LIMIT 5
      ) t
    )
  );
END $$;

CREATE OR REPLACE FUNCTION public.admin_ruta_ficha(ruta TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  r RECORD;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'solo administradores'; END IF;
  SELECT id, name, distance_km, elevation_m, difficulty, is_official, path,
         elevation_profile, rating_avg, rating_count
    INTO r FROM public.routes WHERE id = ruta;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'id', r.id,
    'name', r.name,
    'distance_km', r.distance_km,
    'elevation_m', r.elevation_m,
    'difficulty', r.difficulty,
    'is_official', coalesce(r.is_official, false),
    'rating_avg', r.rating_avg,
    'rating_count', coalesce(r.rating_count, 0),
    'path', public.admin_muestra_trazo(r.path, 80),
    'elevation_profile', CASE
      WHEN jsonb_typeof(r.elevation_profile) = 'array' THEN r.elevation_profile
      ELSE '[]'::jsonb END,
    'fotos', (
      SELECT coalesce(jsonb_agg(jsonb_build_object('path', ph.path) ORDER BY ph.created_at DESC), '[]'::jsonb)
      FROM (SELECT path, created_at FROM public.route_photos WHERE route_id = ruta ORDER BY created_at DESC LIMIT 8) ph
    ),
    'resenas', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'nombre', coalesce(p.full_name, p.username, 'Corredor'),
        'rating', rv.rating,
        'comment', rv.comment,
        'fecha', rv.created_at
      ) ORDER BY rv.created_at DESC), '[]'::jsonb)
      FROM (
        SELECT user_id, rating, comment, created_at FROM public.route_reviews
        WHERE route_id = ruta ORDER BY created_at DESC LIMIT 8
      ) rv
      LEFT JOIN identidad.profiles p ON p.id = rv.user_id
    ),
    'corredores', (
      SELECT coalesce(jsonb_agg(x ORDER BY (x->>'veces')::int DESC), '[]'::jsonb) FROM (
        SELECT jsonb_build_object(
          'id', rr.user_id,
          'nombre', coalesce(p.full_name, p.username, 'Corredor'),
          'usuario', coalesce(p.username, ''),
          'veces', count(*),
          'ultima', max(rr.created_at)
        ) AS x
        FROM public.route_runs rr
        LEFT JOIN identidad.profiles p ON p.id = rr.user_id
        WHERE rr.route_id = ruta
        GROUP BY rr.user_id, p.full_name, p.username
        ORDER BY count(*) DESC
        LIMIT 8
      ) t
    )
  );
END $$;

CREATE OR REPLACE FUNCTION public.admin_evento_ficha(evento TEXT)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  e RECORD;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'solo administradores'; END IF;
  SELECT id, title, description, starts_at, location, distance_km, published, max_participants, route_id
    INTO e FROM public.events WHERE id = evento;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'id', e.id,
    'title', e.title,
    'description', e.description,
    'starts_at', e.starts_at,
    'location', e.location,
    'distance_km', e.distance_km,
    'published', e.published,
    'cupo', e.max_participants,
    'route_id', e.route_id,
    'inscritos', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', v.user_id,
        'nombre', coalesce(p.full_name, p.username, 'Corredor'),
        'usuario', coalesce(p.username, ''),
        'estado', v.status,
        'fecha', v.created_at
      ) ORDER BY v.created_at), '[]'::jsonb)
      FROM (
        SELECT user_id, status, created_at FROM public.event_rsvps
        WHERE event_id = evento ORDER BY created_at LIMIT 24
      ) v
      LEFT JOIN identidad.profiles p ON p.id = v.user_id
    ),
    'resultados', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'nombre', coalesce(p.full_name, p.username, 'Corredor'),
        'puesto', er.position,
        'segundos', er.time_seconds,
        'km', er.distance_km
      ) ORDER BY er.position NULLS LAST), '[]'::jsonb)
      FROM public.event_results er
      LEFT JOIN identidad.profiles p ON p.id = er.user_id
      WHERE er.event_id = evento
    )
  );
END $$;

CREATE OR REPLACE FUNCTION public.admin_club_ficha(club UUID)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  c RECORD;
BEGIN
  IF NOT public.is_admin() THEN RAISE EXCEPTION 'solo administradores'; END IF;
  SELECT id, name, description, location, city, members_count, meeting_place,
         training_days, training_time, level, kind, logo_path, cover_path
    INTO c FROM public.clubs WHERE id = club;
  IF NOT FOUND THEN RETURN NULL; END IF;
  RETURN jsonb_build_object(
    'id', c.id,
    'name', c.name,
    'description', c.description,
    'location', c.location,
    'city', c.city,
    'members_count', c.members_count,
    'meeting_place', c.meeting_place,
    'training_days', c.training_days,
    'training_time', c.training_time,
    'level', c.level,
    'kind', c.kind,
    'logo_path', c.logo_path,
    'cover_path', c.cover_path,
    'km_4sem', (
      SELECT coalesce(round(sum(a.distance_meters) / 1000.0, 1), 0)
      FROM public.activities a
      JOIN public.club_members m ON m.user_id = a.user_id AND m.club_id = club AND m.status = 'active'
      WHERE a.start_time >= now() - interval '28 days'
    ),
    'miembros', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'id', m.user_id,
        'nombre', coalesce(p.full_name, p.username, 'Corredor'),
        'usuario', coalesce(p.username, ''),
        'role', m.role
      ) ORDER BY m.created_at), '[]'::jsonb)
      FROM (
        SELECT user_id, role, created_at FROM public.club_members
        WHERE club_id = club AND status = 'active' ORDER BY created_at LIMIT 24
      ) m
      LEFT JOIN identidad.profiles p ON p.id = m.user_id
    ),
    'posts', (
      SELECT coalesce(jsonb_agg(jsonb_build_object(
        'body', cp.body,
        'autor', coalesce(p.full_name, p.username, 'Corredor'),
        'fecha', cp.created_at
      ) ORDER BY cp.created_at DESC), '[]'::jsonb)
      FROM (
        SELECT user_id, body, created_at FROM public.club_posts
        WHERE club_id = club ORDER BY created_at DESC LIMIT 5
      ) cp
      LEFT JOIN identidad.profiles p ON p.id = cp.user_id
    )
  );
END $$;

REVOKE ALL ON FUNCTION
  public.admin_actividad_reciente(INTEGER),
  public.admin_rachas(),
  public.admin_usuario_ficha(UUID),
  public.admin_ruta_ficha(TEXT),
  public.admin_evento_ficha(TEXT),
  public.admin_club_ficha(UUID)
FROM PUBLIC;
GRANT EXECUTE ON FUNCTION
  public.admin_actividad_reciente(INTEGER),
  public.admin_rachas(),
  public.admin_usuario_ficha(UUID),
  public.admin_ruta_ficha(TEXT),
  public.admin_evento_ficha(TEXT),
  public.admin_club_ficha(UUID)
TO authenticated;

COMMIT;
