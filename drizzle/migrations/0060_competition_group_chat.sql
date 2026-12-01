CREATE TABLE public.competition_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  competition_id uuid NOT NULL REFERENCES public.competitions(id) ON DELETE CASCADE,
  sender_profile_id uuid NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now(),
  edited_at timestamptz
);

CREATE INDEX competition_messages_thread_idx ON public.competition_messages (competition_id, created_at);

GRANT SELECT, INSERT, DELETE ON public.competition_messages TO authenticated;
GRANT UPDATE (body, edited_at) ON public.competition_messages TO authenticated;
GRANT ALL ON public.competition_messages TO service_role;

ALTER TABLE public.competition_messages ENABLE ROW LEVEL SECURITY;

CREATE OR REPLACE FUNCTION public.can_use_competition_chat(_comp uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.competitions c
    WHERE c.id = _comp
      AND (c.hosted OR c.in_app_signup)
      AND (
        c.creator_profile_id = public.my_profile_id()
        OR EXISTS (
          SELECT 1 FROM public.competition_entries e
          WHERE e.competition_id = c.id AND e.profile_id = public.my_profile_id()
        )
      )
  )
$$;
REVOKE EXECUTE ON FUNCTION public.can_use_competition_chat(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.can_use_competition_chat(uuid) TO authenticated, service_role;

CREATE POLICY "Competition participants read chat"
ON public.competition_messages FOR SELECT TO authenticated
USING (public.can_use_competition_chat(competition_id));

CREATE POLICY "Competition participants send chat"
ON public.competition_messages FOR INSERT TO authenticated
WITH CHECK (
  sender_profile_id = public.my_profile_id()
  AND public.can_use_competition_chat(competition_id)
);

CREATE POLICY "Senders edit own competition chat"
ON public.competition_messages FOR UPDATE TO authenticated
USING (
  sender_profile_id = public.my_profile_id()
  AND public.can_use_competition_chat(competition_id)
)
WITH CHECK (
  sender_profile_id = public.my_profile_id()
  AND public.can_use_competition_chat(competition_id)
);

CREATE POLICY "Senders and organisers delete competition chat"
ON public.competition_messages FOR DELETE TO authenticated
USING (
  public.can_use_competition_chat(competition_id)
  AND (
    sender_profile_id = public.my_profile_id()
    OR EXISTS (
      SELECT 1 FROM public.competitions c
      WHERE c.id = competition_messages.competition_id
        AND c.creator_profile_id = public.my_profile_id()
    )
  )
);

CREATE OR REPLACE FUNCTION public.notify_competition_chat_message()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_comp record;
  v_sender_name text;
  v_preview text;
  v_url text;
  r record;
BEGIN
  SELECT id, title, creator_profile_id INTO v_comp
  FROM public.competitions
  WHERE id = NEW.competition_id;
  IF v_comp.id IS NULL THEN RETURN NEW; END IF;

  SELECT first_name INTO v_sender_name FROM public.profiles WHERE id = NEW.sender_profile_id;
  v_preview := CASE WHEN char_length(NEW.body) > 80 THEN substring(NEW.body, 1, 77) || '…' ELSE NEW.body END;
  v_url := '/app/competitions/' || NEW.competition_id::text;

  FOR r IN
    SELECT DISTINCT x.profile_id FROM (
      SELECT e.profile_id FROM public.competition_entries e WHERE e.competition_id = NEW.competition_id
      UNION
      SELECT v_comp.creator_profile_id
    ) x
    WHERE x.profile_id IS NOT NULL
      AND x.profile_id IS DISTINCT FROM NEW.sender_profile_id
      AND NOT EXISTS (
        SELECT 1 FROM public.blocks b
        WHERE (b.blocker_profile_id = x.profile_id AND b.blocked_profile_id = NEW.sender_profile_id)
           OR (b.blocker_profile_id = NEW.sender_profile_id AND b.blocked_profile_id = x.profile_id)
      )
  LOOP
    IF NOT EXISTS (
      SELECT 1 FROM public.notifications n
      WHERE n.profile_id = r.profile_id
        AND n.type = 'competition_chat'
        AND n.url = v_url
        AND n.read_at IS NULL
        AND n.created_at > now() - interval '10 minutes'
    ) THEN
      PERFORM public.enqueue_notification(
        r.profile_id, 'competition_chat', 'messages',
        COALESCE(v_sender_name, 'A player') || ' · ' || v_comp.title,
        v_preview,
        v_url
      );
    END IF;
  END LOOP;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.notify_competition_chat_message() FROM PUBLIC, anon, authenticated;

CREATE TRIGGER competition_messages_notify
AFTER INSERT ON public.competition_messages
FOR EACH ROW EXECUTE FUNCTION public.notify_competition_chat_message();