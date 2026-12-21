CREATE OR REPLACE FUNCTION public.protect_profile_server_fields() RETURNS trigger
LANGUAGE plpgsql SECURITY INVOKER SET search_path = public AS $$
BEGIN
  -- Only direct writes by app users are restricted; administrator functions and the server keep full control.
  IF current_user NOT IN ('authenticated', 'anon') THEN RETURN NEW; END IF;
  IF TG_OP = 'INSERT' THEN
    NEW.is_seed := false;
    NEW.suspended_at := NULL;
    RETURN NEW;
  END IF;
  NEW.is_seed := OLD.is_seed;
  NEW.suspended_at := OLD.suspended_at;
  NEW.played_count := OLD.played_count;
  NEW.no_show_count := OLD.no_show_count;
  IF OLD.photo_moderation_status = 'rejected' AND NEW.photo_url IS NOT DISTINCT FROM OLD.photo_url THEN
    NEW.photo_moderation_status := OLD.photo_moderation_status;
    NEW.photo_moderation_reason := OLD.photo_moderation_reason;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.protect_profile_server_fields() FROM public, anon, authenticated;
DROP TRIGGER IF EXISTS aa_protect_profile_server_fields ON public.profiles;
CREATE TRIGGER aa_protect_profile_server_fields BEFORE INSERT OR UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.protect_profile_server_fields();