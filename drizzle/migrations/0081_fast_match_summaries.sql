create or replace function public.get_my_match_summaries()
returns table (
  match_id uuid,
  other_profile_id uuid,
  created_at timestamptz,
  last_message_at timestamptz,
  initiator_profile_id uuid,
  accepted_at timestamptz,
  last_message_body text,
  last_message_created_at timestamptz,
  last_message_sender_profile_id uuid,
  unread bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with me as (
    select public.my_profile_id() as id
  ),
  mine as (
    select
      m.id,
      m.profile_a,
      m.profile_b,
      m.created_at,
      m.last_message_at,
      m.initiator_profile_id,
      m.accepted_at,
      case when m.profile_a = me.id then m.profile_b else m.profile_a end as other_profile_id
    from public.matches m
    cross join me
    where me.id is not null
      and (m.profile_a = me.id or m.profile_b = me.id)
  ),
  latest as (
    select distinct on (msg.match_id)
      msg.match_id,
      msg.body,
      msg.created_at,
      msg.sender_profile_id
    from public.messages msg
    join mine on mine.id = msg.match_id
    order by msg.match_id, msg.created_at desc, msg.id
  ),
  unread_counts as (
    select msg.match_id, count(*) as unread
    from public.messages msg
    join mine on mine.id = msg.match_id
    cross join me
    left join public.match_reads r
      on r.match_id = msg.match_id
     and r.profile_id = me.id
    where msg.sender_profile_id <> me.id
      and msg.created_at > coalesce(r.last_read_at, '1970-01-01T00:00:00Z'::timestamptz)
    group by msg.match_id
  )
  select
    m.id as match_id,
    m.other_profile_id,
    m.created_at,
    m.last_message_at,
    m.initiator_profile_id,
    m.accepted_at,
    l.body as last_message_body,
    l.created_at as last_message_created_at,
    l.sender_profile_id as last_message_sender_profile_id,
    coalesce(u.unread, 0) as unread
  from mine m
  left join latest l on l.match_id = m.id
  left join unread_counts u on u.match_id = m.id
  order by m.last_message_at desc, m.id;
$$;

revoke execute on function public.get_my_match_summaries() from public;
grant execute on function public.get_my_match_summaries() to authenticated, service_role;
