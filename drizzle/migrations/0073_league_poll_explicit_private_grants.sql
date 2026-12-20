REVOKE ALL ON public.league_poll_votes FROM anon;
REVOKE INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER ON public.league_poll_votes FROM authenticated;
GRANT SELECT ON public.league_poll_votes TO authenticated;