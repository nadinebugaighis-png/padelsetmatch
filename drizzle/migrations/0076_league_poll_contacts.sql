CREATE TABLE public.league_poll_contacts (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  voter_key text NOT NULL UNIQUE CHECK (char_length(voter_key) <= 100),
  first_name text NOT NULL CHECK (char_length(first_name) BETWEEN 1 AND 60),
  whatsapp text NOT NULL CHECK (char_length(whatsapp) BETWEEN 7 AND 20),
  choice text CHECK (choice IN ('fixed','individual','either','not_now')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX league_poll_contacts_created_idx ON public.league_poll_contacts (created_at DESC);
GRANT SELECT ON public.league_poll_contacts TO authenticated;
GRANT ALL ON public.league_poll_contacts TO service_role;
ALTER TABLE public.league_poll_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY league_poll_contacts_admin_read ON public.league_poll_contacts FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));