ALTER TABLE public.competitions
  ADD COLUMN signup_closed_at timestamp with time zone;

COMMENT ON COLUMN public.competitions.signup_closed_at IS 'When set, new in-app sign-ups and invitations are closed; existing entries and chat remain available.';

CREATE OR REPLACE FUNCTION public.enforce_competition_capacity()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE cap int; n int; st timestamptz; h boolean; s boolean; closed timestamptz;
BEGIN
  SELECT capacity, starts_at, hosted, in_app_signup, signup_closed_at INTO cap, st, h, s, closed FROM public.competitions WHERE id = NEW.competition_id FOR UPDATE;
  IF NOT (COALESCE(h, false) OR COALESCE(s, false)) THEN RAISE EXCEPTION 'Sign up with the organiser for this competition'; END IF;
  IF closed IS NOT NULL THEN RAISE EXCEPTION 'Sign-ups are closed for this competition'; END IF;
  IF st < now() - interval '1 day' THEN RAISE EXCEPTION 'This competition has finished'; END IF;
  SELECT count(*) INTO n FROM public.competition_entries WHERE competition_id = NEW.competition_id;
  IF n >= cap THEN RAISE EXCEPTION 'This competition is full'; END IF;
  RETURN NEW;
END $function$;

CREATE OR REPLACE FUNCTION public.invite_to_competition(_competition uuid, _invitees uuid[])
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE v_me uuid := public.my_profile_id(); c public.competitions; v_name text; v_id uuid; n int := 0;
BEGIN
  IF v_me IS NULL THEN RAISE EXCEPTION 'No profile'; END IF;
  IF _invitees IS NULL OR array_length(_invitees, 1) IS NULL THEN RETURN 0; END IF;
  IF array_length(_invitees, 1) > 40 THEN RAISE EXCEPTION 'Invite up to 40 players at a time'; END IF;
  SELECT * INTO c FROM public.competitions WHERE id = _competition;
  IF c.id IS NULL THEN RAISE EXCEPTION 'Competition not found'; END IF;
  IF NOT (c.hosted OR c.in_app_signup) THEN RAISE EXCEPTION 'This competition does not take sign-ups in the app'; END IF;
  IF c.signup_closed_at IS NOT NULL THEN RAISE EXCEPTION 'Sign-ups are closed for this competition'; END IF;
  IF c.starts_at < now() THEN RAISE EXCEPTION 'This competition has already started'; END IF;
  IF c.creator_profile_id <> v_me AND NOT EXISTS (
    SELECT 1 FROM public.competition_entries e WHERE e.competition_id = c.id AND e.profile_id = v_me
  ) THEN RAISE EXCEPTION 'Only the organiser or signed-up players can invite'; END IF;
  SELECT first_name INTO v_name FROM public.profiles WHERE id = v_me;
  FOREACH v_id IN ARRAY _invitees LOOP
    CONTINUE WHEN v_id IS NULL OR v_id = v_me;
    CONTINUE WHEN NOT EXISTS (SELECT 1 FROM public.profiles p WHERE p.id = v_id AND p.suspended_at IS NULL);
    CONTINUE WHEN EXISTS (SELECT 1 FROM public.blocks b WHERE (b.blocker_profile_id = v_me AND b.blocked_profile_id = v_id) OR (b.blocker_profile_id = v_id AND b.blocked_profile_id = v_me));
    CONTINUE WHEN EXISTS (SELECT 1 FROM public.competition_entries e WHERE e.competition_id = c.id AND e.profile_id = v_id);
    INSERT INTO public.competition_invites (competition_id, inviter_profile_id, invitee_profile_id)
      VALUES (c.id, v_me, v_id) ON CONFLICT (competition_id, invitee_profile_id) DO NOTHING;
    IF FOUND THEN
      n := n + 1;
      PERFORM public.enqueue_notification(v_id, 'competition_invite', 'matches',
        COALESCE(v_name, 'A player') || ' invited you to ' || c.title,
        c.club_name,
        '/app/competitions/' || c.id::text);
    END IF;
  END LOOP;
  RETURN n;
END $function$;