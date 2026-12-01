CREATE OR REPLACE FUNCTION public.enforce_match_participant_rules()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  ev record; v_count int; v_gender text; v_extra int; v_cap int; v_has_invite boolean;
BEGIN
  IF auth.uid() IS NULL THEN RETURN NEW; END IF;
  SELECT status::text AS status, coalesce(extra_confirmed, 0) AS extra_confirmed,
         gender_rule::text AS gender_rule, host_profile_id,
         public.match_event_capacity(is_class, class_students) AS capacity
    INTO ev FROM public.match_events WHERE id = NEW.match_event_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Match not found'; END IF;
  IF ev.status IN ('cancelled', 'played') THEN RAISE EXCEPTION 'This match is no longer open'; END IF;
  IF EXISTS (SELECT 1 FROM public.match_event_participants
              WHERE match_event_id = NEW.match_event_id AND profile_id = NEW.profile_id) THEN
    RETURN NEW;
  END IF;
  -- The host always keeps their own seat, whatever gender rule they chose.
  IF NEW.profile_id IS DISTINCT FROM ev.host_profile_id THEN
    SELECT gender::text INTO v_gender FROM public.profiles WHERE id = NEW.profile_id;
    IF ev.gender_rule = 'men_only' AND v_gender IS NOT NULL AND v_gender <> 'man' THEN
      RAISE EXCEPTION 'This match is for men only';
    END IF;
    IF ev.gender_rule = 'women_only' AND v_gender IS NOT NULL AND v_gender <> 'woman' THEN
      RAISE EXCEPTION 'This match is for women only';
    END IF;
  END IF;
  SELECT count(*) INTO v_count FROM public.match_event_participants WHERE match_event_id = NEW.match_event_id;
  v_extra := ev.extra_confirmed; v_cap := ev.capacity;
  IF v_count >= v_cap THEN RAISE EXCEPTION 'This match is full'; END IF;
  IF v_count + v_extra >= v_cap THEN
    SELECT EXISTS (SELECT 1 FROM public.match_event_invites
       WHERE match_event_id = NEW.match_event_id AND invitee_profile_id = NEW.profile_id
         AND status::text IN ('pending', 'accepted')) INTO v_has_invite;
    IF v_extra > 0 AND (v_has_invite OR NEW.profile_id = ev.host_profile_id) THEN
      UPDATE public.match_events SET extra_confirmed = GREATEST(0, v_extra - 1) WHERE id = NEW.match_event_id;
    ELSE
      RAISE EXCEPTION 'This match is full';
    END IF;
  END IF;
  RETURN NEW;
END $function$;