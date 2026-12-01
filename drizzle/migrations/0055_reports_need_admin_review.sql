CREATE OR REPLACE FUNCTION public.handle_report(_reported uuid, _reason text, _category text DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  v_me uuid;
  v_target_user uuid;
  v_existing uuid;
  v_distinct int;
BEGIN
  v_me := public.my_profile_id();
  IF v_me IS NULL THEN RAISE EXCEPTION 'not signed in'; END IF;
  IF v_me = _reported THEN RAISE EXCEPTION 'cannot report self'; END IF;

  SELECT user_id INTO v_target_user FROM public.profiles WHERE id = _reported;
  IF v_target_user IS NULL THEN RAISE EXCEPTION 'player not found'; END IF;

  SELECT id INTO v_existing FROM public.reports
   WHERE reporter_profile_id = v_me AND reported_profile_id = _reported
     AND category IS NOT DISTINCT FROM _category AND status = 'pending'
   LIMIT 1;

  IF v_existing IS NULL THEN
    INSERT INTO public.reports(reporter_profile_id, reported_profile_id, reported_user_id, reason, category, status)
    VALUES (v_me, _reported, v_target_user, _reason, _category, 'pending');
  END IF;

  SELECT count(DISTINCT reporter_profile_id) INTO v_distinct FROM public.reports
   WHERE reported_profile_id = _reported
     AND category IS NOT DISTINCT FROM _category AND status = 'pending';

  -- No automatic suspension or photo removal: an admin reviews every report.
  INSERT INTO public.blocks(blocker_profile_id, blocked_profile_id)
  VALUES (v_me, _reported) ON CONFLICT DO NOTHING;

  RETURN jsonb_build_object('ok', true, 'distinctCount', v_distinct);
END$$;
REVOKE ALL ON FUNCTION public.handle_report(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.handle_report(uuid, text, text) TO authenticated;