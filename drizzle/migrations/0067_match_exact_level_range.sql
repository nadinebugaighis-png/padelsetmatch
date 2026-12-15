ALTER TABLE public.match_events
  ADD COLUMN level_lo numeric(2,1),
  ADD COLUMN level_hi numeric(2,1),
  ADD CONSTRAINT match_events_level_range_check CHECK (
    (level_lo IS NULL AND level_hi IS NULL)
    OR (level_lo IS NOT NULL AND level_hi IS NOT NULL AND level_lo >= 0 AND level_hi <= 7 AND level_lo <= level_hi)
  );

CREATE OR REPLACE FUNCTION public.public_match_view(_event_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object(
    'id', me.id,
    'starts_at', me.starts_at,
    'time_tbd', me.time_tbd,
    'duration_minutes', me.duration_minutes,
    'club_name', me.club_name,
    'club_address', me.club_address,
    'city', me.city, 'country', me.country,
    'gender_rule', me.gender_rule,
    'level_min', me.level_min, 'level_max', me.level_max,
    'level_lo', me.level_lo, 'level_hi', me.level_hi,
    'note', me.note, 'court_booked', me.court_booked, 'free_court', me.free_court, 'status', me.status,
    'is_class', me.is_class, 'class_students', me.class_students, 'class_fee', me.class_fee,
    'joins_on_playtomic', me.joins_on_playtomic,
    'playtomic_link', CASE WHEN me.joins_on_playtomic THEN me.playtomic_link ELSE NULL END,
    'capacity', public.match_event_capacity(me.is_class, me.class_students),
    'extra_confirmed', me.extra_confirmed,
    'filled', COALESCE((SELECT count(*) FROM public.match_event_participants p WHERE p.match_event_id = me.id), 0)
            + COALESCE((SELECT count(*) FROM public.guest_participants g WHERE g.match_event_id = me.id), 0)
            + COALESCE(me.extra_confirmed, 0),
    'host', CASE WHEN public.house_game_unclaimed(me.id) THEN NULL
                 ELSE (SELECT jsonb_build_object('first_name', pr.first_name) FROM public.profiles pr WHERE pr.id = me.host_profile_id) END,
    'participant_names', COALESCE((
      SELECT jsonb_agg(name ORDER BY joined_at) FROM (
        SELECT pr.first_name AS name, p.joined_at
        FROM public.match_event_participants p
        JOIN public.profiles pr ON pr.id = p.profile_id
        WHERE p.match_event_id = me.id
        UNION ALL
        SELECT g.display_name || ' (guest)' AS name, g.created_at AS joined_at
        FROM public.guest_participants g
        WHERE g.match_event_id = me.id
      ) x
    ), '[]'::jsonb)
  )
  FROM public.match_events me
  WHERE me.id = _event_id
    AND me.status IN ('open', 'full')
    AND me.starts_at > now() - interval '2 hours'
    AND (NOT me.joins_on_playtomic OR me.starts_at > now());
$function$;

CREATE OR REPLACE FUNCTION public.list_public_upcoming_matches(_limit integer DEFAULT 40)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT COALESCE(jsonb_agg(row ORDER BY row->>'starts_at'), '[]'::jsonb)
  FROM (
    SELECT jsonb_build_object(
      'id', me.id, 'starts_at', me.starts_at, 'time_tbd', me.time_tbd, 'club_name', me.club_name,
      'city', me.city, 'club_address', me.club_address,
      'level_min', me.level_min, 'level_max', me.level_max, 'gender_rule', me.gender_rule,
      'level_lo', me.level_lo, 'level_hi', me.level_hi,
      'status', me.status,
      'court_booked', me.court_booked,
      'free_court', me.free_court,
      'note', me.note,
      'capacity', public.match_event_capacity(me.is_class, me.class_students),
      'filled', COALESCE((SELECT count(*) FROM public.match_event_participants p WHERE p.match_event_id = me.id), 0)
              + COALESCE((SELECT count(*) FROM public.guest_participants g WHERE g.match_event_id = me.id), 0)
              + COALESCE(me.extra_confirmed, 0),
      'participant_names', COALESCE((
        SELECT jsonb_agg(n ORDER BY n)
        FROM (
          SELECT pr.first_name AS n
          FROM public.match_event_participants p
          JOIN public.profiles pr ON pr.id = p.profile_id
          WHERE p.match_event_id = me.id
          UNION ALL
          SELECT g.display_name
          FROM public.guest_participants g
          WHERE g.match_event_id = me.id
        ) names
      ), '[]'::jsonb),
      'host_name', CASE WHEN public.house_game_unclaimed(me.id) THEN NULL
                        ELSE (SELECT first_name FROM public.profiles WHERE id = me.host_profile_id) END
    ) AS row
    FROM public.match_events me
    WHERE me.status IN ('open','full','played')
      AND me.starts_at > now() - interval '4 hours'
      AND me.starts_at < now() + interval '30 days'
    ORDER BY me.starts_at ASC
    LIMIT GREATEST(1, LEAST(_limit, 100))
  ) sub;
$function$;