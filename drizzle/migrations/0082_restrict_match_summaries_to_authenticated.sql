revoke execute on function public.get_my_match_summaries() from public, anon;
grant execute on function public.get_my_match_summaries() to authenticated, service_role;
