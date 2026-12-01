ALTER TABLE public.competitions ADD COLUMN IF NOT EXISTS in_app_signup boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.enforce_competition_capacity() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE cap int; n int; st timestamptz; h boolean; s boolean;
BEGIN
  SELECT capacity, starts_at, hosted, in_app_signup INTO cap, st, h, s FROM public.competitions WHERE id = NEW.competition_id FOR UPDATE;
  IF NOT (COALESCE(h, false) OR COALESCE(s, false)) THEN RAISE EXCEPTION 'Sign up with the organiser for this competition'; END IF;
  IF st < now() - interval '1 day' THEN RAISE EXCEPTION 'This competition has finished'; END IF;
  SELECT count(*) INTO n FROM public.competition_entries WHERE competition_id = NEW.competition_id;
  IF n >= cap THEN RAISE EXCEPTION 'This competition is full'; END IF;
  RETURN NEW;
END $$;

CREATE TABLE public.competition_invites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  competition_id uuid NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  inviter_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  invitee_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (competition_id, invitee_profile_id)
);
CREATE INDEX competition_invites_inviter_idx ON public.competition_invites(inviter_profile_id);
CREATE INDEX competition_invites_invitee_idx ON public.competition_invites(invitee_profile_id);
GRANT SELECT ON public.competition_invites TO authenticated;
GRANT ALL ON public.competition_invites TO service_role;
ALTER TABLE public.competition_invites ENABLE ROW LEVEL SECURITY;
CREATE POLICY "comp invites read own" ON public.competition_invites FOR SELECT TO authenticated
  USING (inviter_profile_id = public.my_profile_id() OR invitee_profile_id = public.my_profile_id());

CREATE OR REPLACE FUNCTION public.invite_to_competition(_competition uuid, _invitees uuid[]) RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE v_me uuid := public.my_profile_id(); c public.competitions; v_name text; v_id uuid; n int := 0;
BEGIN
  IF v_me IS NULL THEN RAISE EXCEPTION 'No profile'; END IF;
  IF _invitees IS NULL OR array_length(_invitees, 1) IS NULL THEN RETURN 0; END IF;
  IF array_length(_invitees, 1) > 40 THEN RAISE EXCEPTION 'Invite up to 40 players at a time'; END IF;
  SELECT * INTO c FROM public.competitions WHERE id = _competition;
  IF c.id IS NULL THEN RAISE EXCEPTION 'Competition not found'; END IF;
  IF NOT (c.hosted OR c.in_app_signup) THEN RAISE EXCEPTION 'This competition does not take sign-ups in the app'; END IF;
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
END $$;
REVOKE EXECUTE ON FUNCTION public.invite_to_competition(uuid, uuid[]) FROM anon, public;
GRANT EXECUTE ON FUNCTION public.invite_to_competition(uuid, uuid[]) TO authenticated;