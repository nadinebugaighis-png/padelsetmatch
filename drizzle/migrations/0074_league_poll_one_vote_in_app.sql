ALTER TABLE public.profiles ADD COLUMN league_poll_closed_at timestamptz;
CREATE OR REPLACE FUNCTION public.save_league_poll_vote(_key text,_profile uuid,_choice text,_source text,_rate text) RETURNS void LANGUAGE plpgsql SECURITY INVOKER SET search_path=public AS $$ BEGIN
IF _profile IS NULL OR _key IS NULL OR length(_key)>100 OR _rate IS NULL OR length(_rate)>100 THEN RAISE EXCEPTION 'Invalid vote'; END IF;
INSERT INTO public.league_poll_votes(voter_key,profile_id,choice,source,rate_key) VALUES(_key,_profile,_choice,_source,_rate) ON CONFLICT(voter_key) DO NOTHING;
END $$;
REVOKE ALL ON FUNCTION public.save_league_poll_vote(text,uuid,text,text,text) FROM public,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.save_league_poll_vote(text,uuid,text,text,text) TO service_role;