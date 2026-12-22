CREATE OR REPLACE FUNCTION public.save_league_poll_vote(_key text, _profile uuid, _choice text, _source text, _rate text)
 RETURNS void
 LANGUAGE plpgsql
 SET search_path TO 'public'
AS $function$ BEGIN
IF _key IS NULL OR length(_key)>100 OR _rate IS NULL OR length(_rate)>100 THEN RAISE EXCEPTION 'Invalid vote'; END IF;
-- A vote without a player is accepted only from the public link.
IF _profile IS NULL AND NOT (_source = 'web' AND _key LIKE 'web:%') THEN RAISE EXCEPTION 'Invalid vote'; END IF;
INSERT INTO public.league_poll_votes(voter_key,profile_id,choice,source,rate_key) VALUES(_key,_profile,_choice,_source,_rate) ON CONFLICT(voter_key) DO NOTHING;
END $function$;