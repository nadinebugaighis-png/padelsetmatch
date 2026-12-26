-- New members could not save their profile: assign_founding_number() computed the next
-- member number with a SELECT on public.profiles, and Row-Level Security hides most rows
-- from a brand-new player, so it repeated an already-used number and the insert failed.
-- Take the number from a dedicated counter instead, so it no longer depends on what the
-- inserting player can see, and so two signups in the same second cannot collide.

create sequence if not exists public.profiles_founding_number_seq;

select setval(
  'public.profiles_founding_number_seq',
  (select coalesce(max(founding_number), 0) from public.profiles),
  true
);

create or replace function public.assign_founding_number()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.founding_number is not null then
    return new;
  end if;
  if new.is_seed then
    return new;
  end if;
  if new.user_id is null then
    return new;
  end if;
  if new.first_name is null or trim(new.first_name) = '' then
    return new;
  end if;

  new.founding_number = nextval('public.profiles_founding_number_seq');
  return new;
end
$$;

revoke execute on function public.assign_founding_number() from public;
grant execute on function public.assign_founding_number() to authenticated, service_role;