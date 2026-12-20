CREATE TABLE public.league_poll_votes (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), voter_key text NOT NULL UNIQUE, profile_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE, choice text NOT NULL CHECK (choice IN ('fixed','individual','either','not_now')), source text NOT NULL CHECK (source IN ('app','web')), rate_key text NOT NULL, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX league_poll_profile_idx ON public.league_poll_votes(profile_id);
CREATE INDEX league_poll_rate_idx ON public.league_poll_votes(rate_key,updated_at);
GRANT SELECT ON public.league_poll_votes TO authenticated;
GRANT ALL ON public.league_poll_votes TO service_role;
ALTER TABLE public.league_poll_votes ENABLE ROW LEVEL SECURITY;
CREATE POLICY league_poll_admin_read ON public.league_poll_votes FOR SELECT TO authenticated USING ((select public.has_role((select auth.uid()),'admin')));
CREATE FUNCTION public.save_league_poll_vote(_key text,_profile uuid,_choice text,_source text,_rate text) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$ BEGIN
IF _key IS NULL OR length(_key)>100 OR _rate IS NULL OR length(_rate)>100 THEN RAISE EXCEPTION 'Invalid vote'; END IF;
PERFORM pg_advisory_xact_lock(hashtextextended(_rate,0));
IF (SELECT count(*) FROM public.league_poll_votes WHERE rate_key=_rate AND updated_at>now()-interval '1 hour')>=30 THEN RAISE EXCEPTION 'Please try again later'; END IF;
INSERT INTO public.league_poll_votes(voter_key,profile_id,choice,source,rate_key) VALUES(_key,_profile,_choice,_source,_rate) ON CONFLICT(voter_key) DO UPDATE SET choice=excluded.choice,source=excluded.source,rate_key=excluded.rate_key,updated_at=now();
END $$;
REVOKE ALL ON FUNCTION public.save_league_poll_vote(text,uuid,text,text,text) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_league_poll_vote(text,uuid,text,text,text) TO service_role;
CREATE FUNCTION public.league_poll_totals() RETURNS TABLE(choice text,source text,votes bigint) LANGUAGE sql STABLE SECURITY INVOKER SET search_path=public AS $$ SELECT choice,source,count(*) FROM public.league_poll_votes GROUP BY choice,source $$;
REVOKE ALL ON FUNCTION public.league_poll_totals() FROM public,anon;
GRANT EXECUTE ON FUNCTION public.league_poll_totals() TO authenticated,service_role;