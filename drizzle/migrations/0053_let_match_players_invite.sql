DROP POLICY IF EXISTS "View invites as host or invitee" ON public.match_event_invites;
CREATE POLICY "View invites as host player sender or invitee" ON public.match_event_invites
FOR SELECT TO authenticated
USING (
  invitee_profile_id = (select public.my_profile_id())
  OR inviter_profile_id = (select public.my_profile_id())
  OR EXISTS (
    SELECT 1 FROM public.match_events me
    WHERE me.id = match_event_invites.match_event_id
      AND me.host_profile_id = (select public.my_profile_id())
  )
  OR EXISTS (
    SELECT 1 FROM public.match_event_participants mep
    WHERE mep.match_event_id = match_event_invites.match_event_id
      AND mep.profile_id = (select public.my_profile_id())
  )
);

DROP POLICY IF EXISTS "Host inserts invites" ON public.match_event_invites;
CREATE POLICY "Host or joined player inserts invites" ON public.match_event_invites
FOR INSERT TO authenticated
WITH CHECK (
  inviter_profile_id = (select public.my_profile_id())
  AND (
    EXISTS (
      SELECT 1 FROM public.match_events me
      WHERE me.id = match_event_invites.match_event_id
        AND me.host_profile_id = (select public.my_profile_id())
    )
    OR EXISTS (
      SELECT 1 FROM public.match_event_participants mep
      WHERE mep.match_event_id = match_event_invites.match_event_id
        AND mep.profile_id = (select public.my_profile_id())
    )
  )
);

DROP POLICY IF EXISTS "Host deletes invites" ON public.match_event_invites;
CREATE POLICY "Host or invite sender deletes invites" ON public.match_event_invites
FOR DELETE TO authenticated
USING (
  inviter_profile_id = (select public.my_profile_id())
  OR EXISTS (
    SELECT 1 FROM public.match_events me
    WHERE me.id = match_event_invites.match_event_id
      AND me.host_profile_id = (select public.my_profile_id())
  )
);