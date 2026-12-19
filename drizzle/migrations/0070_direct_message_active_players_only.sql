CREATE OR REPLACE FUNCTION public.send_intro_message(_target_profile_id uuid, _body text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _me uuid; _a uuid; _b uuid; _match_id uuid;
BEGIN
  SELECT id INTO _me FROM public.profiles WHERE user_id = auth.uid() AND suspended_at IS NULL;
  IF _me IS NULL THEN RAISE EXCEPTION 'No profile'; END IF;
  IF _target_profile_id IS NULL OR _me = _target_profile_id THEN RAISE EXCEPTION 'Cannot message yourself'; END IF;
  IF _body IS NULL OR length(trim(_body)) = 0 THEN RAISE EXCEPTION 'Empty message'; END IF;
  IF length(_body) > 300 THEN RAISE EXCEPTION 'Message too long'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = _target_profile_id AND suspended_at IS NULL) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  IF EXISTS (SELECT 1 FROM public.blocks WHERE (blocker_profile_id = _target_profile_id AND blocked_profile_id = _me)
                                            OR (blocker_profile_id = _me AND blocked_profile_id = _target_profile_id)) THEN
    RAISE EXCEPTION 'Not allowed';
  END IF;
  _a := LEAST(_me, _target_profile_id);
  _b := GREATEST(_me, _target_profile_id);
  INSERT INTO public.matches (profile_a, profile_b, initiator_profile_id, accepted_at, last_message_at)
  VALUES (_a, _b, _me, now(), now())
  ON CONFLICT (profile_a, profile_b) DO UPDATE SET accepted_at = COALESCE(public.matches.accepted_at, now())
  RETURNING id INTO _match_id;
  INSERT INTO public.messages (match_id, sender_profile_id, body) VALUES (_match_id, _me, _body);
  RETURN _match_id;
END $$;
REVOKE ALL ON FUNCTION public.send_intro_message(uuid, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.send_intro_message(uuid, text) TO authenticated;