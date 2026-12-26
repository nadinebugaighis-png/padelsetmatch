# Database migrations

- profiles.founding_number is assigned by public.assign_founding_number() from public.profiles_founding_number_seq, a SECURITY DEFINER trigger. Never compute it with a SELECT on profiles: Row-Level Security hides most rows from a brand-new player, so the trigger repeats an already-used number and the profile insert fails on the unique key.
