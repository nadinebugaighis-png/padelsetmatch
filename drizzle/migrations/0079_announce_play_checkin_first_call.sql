CREATE OR REPLACE FUNCTION public.announce_play_checkin(
  _profile_id uuid,
  _play_date date,
  _slot text,
  _area_key text,
  _day_word text,
  _quiet boolean,
  _recipients uuid[]
)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_name text;
  v_label text;
  v_url text;
  v_title text;
  v_body text;
  v_push boolean;
  v_count integer := 0;
  r record;
BEGIN
  IF _day_word NOT IN ('today', 'tomorrow') OR _slot NOT IN ('morning', 'afternoon', 'evening') THEN RETURN 0; END IF;
  IF _play_date NOT BETWEEN current_date - 1 AND current_date + 2 THEN RETURN 0; END IF;
  IF _recipients IS NULL OR cardinality(_recipients) = 0 THEN RETURN 0; END IF;

  -- Only a real, current check-in can be announced.
  SELECT c.area_label INTO v_label
  FROM public.play_checkins c
  WHERE c.profile_id = _profile_id AND c.play_date = _play_date AND c.slot = _slot AND _area_key = ANY (c.area_keys);
  IF NOT FOUND THEN RETURN 0; END IF;

  SELECT NULLIF(btrim(p.first_name), '') INTO v_name
  FROM public.profiles p
  WHERE p.id = _profile_id AND p.suspended_at IS NULL AND NOT p.is_seed;
  IF NOT FOUND THEN RETURN 0; END IF;

  v_url := '/app/connect?day=' || to_char(_play_date, 'YYYY-MM-DD') || '&slot=' || _slot
    || '&area=' || public.connect_area_param(_area_key);
  v_title := COALESCE(v_name, 'A player') || ' is free to play ' || _day_word;
  v_body := initcap(_slot) || COALESCE(' in ' || NULLIF(btrim(v_label), ''), '') || '. See who is free.';

  FOR r IN
    SELECT p.id
    FROM public.profiles p
    WHERE p.id = ANY (_recipients)
      AND p.id <> _profile_id
      AND p.user_id IS NOT NULL
      AND NOT p.is_seed
      AND p.suspended_at IS NULL
      AND (p.age IS NULL OR p.age >= 18)
      AND (p.away_until IS NULL OR p.away_until < _play_date)
      AND NOT EXISTS (
        SELECT 1 FROM public.blocks b
        WHERE (b.blocker_profile_id = p.id AND b.blocked_profile_id = _profile_id)
           OR (b.blocker_profile_id = _profile_id AND b.blocked_profile_id = p.id)
      )
      -- Players already free at this time get the "can play too" alert instead.
      AND NOT EXISTS (
        SELECT 1 FROM public.play_checkins c
        WHERE c.profile_id = p.id AND c.play_date = _play_date AND c.slot = _slot AND _area_key = ANY (c.area_keys)
      )
      -- At most one first call per player every 12 hours.
      AND NOT EXISTS (
        SELECT 1 FROM public.notifications n
        WHERE n.profile_id = p.id AND n.type = 'play_first_call' AND n.created_at > now() - interval '12 hours'
      )
  LOOP
    INSERT INTO public.notification_prefs (profile_id) VALUES (r.id) ON CONFLICT (profile_id) DO NOTHING;
    INSERT INTO public.notifications (profile_id, type, title, body, url)
    VALUES (r.id, 'play_first_call', v_title, v_body, v_url);
    SELECT np.connect_activity INTO v_push FROM public.notification_prefs np WHERE np.profile_id = r.id;
    IF COALESCE(v_push, true) AND NOT COALESCE(_quiet, false) THEN
      INSERT INTO public.push_outbox (profile_id, title, body, url, type)
      VALUES (r.id, v_title, v_body, v_url, 'play_first_call');
    END IF;
    v_count := v_count + 1;
  END LOOP;
  RETURN v_count;
END;
$$;

REVOKE ALL ON FUNCTION public.announce_play_checkin(uuid, date, text, text, text, boolean, uuid[]) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.announce_play_checkin(uuid, date, text, text, text, boolean, uuid[]) TO service_role;