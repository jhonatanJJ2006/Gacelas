-- Historial de la ficha: duracion de la carrera, rutas recorridas y eventos.

BEGIN;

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
          'duracion_seg', a.duration_seconds,
          'puntos', public.admin_muestra_trazo(a.public_points, 40)
        ) AS x
        FROM public.activities a
        WHERE a.user_id = uid
        ORDER BY a.start_time DESC
        LIMIT 8
      ) t
    ),
    'rutas', (
      SELECT coalesce(jsonb_agg(x ORDER BY x->>'ultima' DESC), '[]'::jsonb) FROM (
        SELECT jsonb_build_object(
          'id', rr.route_id,
          'nombre', coalesce(rt.name, rr.route_id),
          'veces', count(*),
          'ultima', max(rr.created_at)
        ) AS x
        FROM public.route_runs rr
        LEFT JOIN public.routes rt ON rt.id = rr.route_id
        WHERE rr.user_id = uid
        GROUP BY rr.route_id, rt.name
        LIMIT 12
      ) t
    ),
    'eventos', (
      SELECT coalesce(jsonb_agg(x ORDER BY x->>'inicio' DESC), '[]'::jsonb) FROM (
        SELECT jsonb_build_object(
          'id', e.id,
          'titulo', e.title,
          'inicio', e.starts_at,
          'lugar', e.location
        ) AS x
        FROM public.event_rsvps v
        JOIN public.events e ON e.id = v.event_id
        WHERE v.user_id = uid
        ORDER BY e.starts_at DESC NULLS LAST
        LIMIT 12
      ) t
    )
  );
END $$;

COMMIT;
