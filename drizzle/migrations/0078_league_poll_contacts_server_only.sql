DROP POLICY IF EXISTS league_poll_contacts_admin_read ON public.league_poll_contacts;
REVOKE ALL ON public.league_poll_contacts FROM authenticated, anon;
COMMENT ON TABLE public.league_poll_contacts IS 'Server-only: no policies on purpose. Read through getLeaguePollContacts after an admin check.';