CREATE OR REPLACE FUNCTION public.guard_match_invite_update()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE v_me uuid; v_host boolean;
BEGIN
  -- Server-side maintenance (no signed-in caller) is trusted.
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  v_me := public.my_profile_id();
  SELECT EXISTS (
    SELECT 1 FROM public.match_events me
    WHERE me.id = OLD.match_event_id AND me.host_profile_id = v_me
  ) INTO v_host;
  IF v_host THEN RETURN NEW; END IF;

  IF NEW.match_event_id IS DISTINCT FROM OLD.match_event_id
     OR NEW.inviter_profile_id IS DISTINCT FROM OLD.inviter_profile_id
     OR NEW.token IS DISTINCT FROM OLD.token
     OR (OLD.invitee_profile_id IS NOT NULL AND NEW.invitee_profile_id IS DISTINCT FROM OLD.invitee_profile_id) THEN
    RAISE EXCEPTION 'This invite cannot be changed';
  END IF;

  IF NEW.status IS DISTINCT FROM OLD.status
     AND NOT (OLD.status = 'pending' AND NEW.status IN ('accepted', 'declined')) THEN
    RAISE EXCEPTION 'This invite is no longer valid';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_match_invite_update() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS trg_guard_match_invite_update ON public.match_event_invites;
CREATE TRIGGER trg_guard_match_invite_update
BEFORE UPDATE ON public.match_event_invites
FOR EACH ROW EXECUTE FUNCTION public.guard_match_invite_update();

DROP POLICY IF EXISTS "Players read visible community photos" ON storage.objects;
CREATE POLICY "Players read own community photos" ON storage.objects
FOR SELECT TO authenticated
USING (bucket_id = 'connect-photos' AND (storage.foldername(name))[1] = (SELECT auth.uid())::text);