CREATE POLICY "Conversation partners can see read times"
  ON public.match_reads FOR SELECT TO authenticated
  USING (EXISTS (
    SELECT 1 FROM public.matches m
    WHERE m.id = match_reads.match_id
      AND public.my_profile_id() IN (m.profile_a, m.profile_b)
  ));

CREATE TABLE public.match_event_reads (
  match_event_id uuid NOT NULL REFERENCES public.match_events(id) ON DELETE CASCADE,
  profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  last_read_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (match_event_id, profile_id)
);
CREATE INDEX match_event_reads_profile_id_idx ON public.match_event_reads (profile_id);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.match_event_reads TO authenticated;
GRANT ALL ON public.match_event_reads TO service_role;
ALTER TABLE public.match_event_reads ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.is_match_event_member(_event_id uuid)
RETURNS boolean
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.match_event_participants p
    WHERE p.match_event_id = _event_id AND p.profile_id = public.my_profile_id()
  ) OR EXISTS (
    SELECT 1 FROM public.match_events me
    WHERE me.id = _event_id AND me.host_profile_id = public.my_profile_id()
  );
$$;
REVOKE ALL ON FUNCTION public.is_match_event_member(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_match_event_member(uuid) TO authenticated, service_role;

CREATE POLICY "Match players can see who has read the chat"
  ON public.match_event_reads FOR SELECT TO authenticated
  USING (public.is_match_event_member(match_event_id));

CREATE POLICY "Players record their own chat reads"
  ON public.match_event_reads FOR INSERT TO authenticated
  WITH CHECK (profile_id = public.my_profile_id() AND public.is_match_event_member(match_event_id));

CREATE POLICY "Players update their own chat reads"
  ON public.match_event_reads FOR UPDATE TO authenticated
  USING (profile_id = public.my_profile_id())
  WITH CHECK (profile_id = public.my_profile_id() AND public.is_match_event_member(match_event_id));