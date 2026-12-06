-- Update 14: tournament times. Today (Sunday 6 Dec 2026) at 6:00 pm; from next week every Sunday at 10:00 am (Dubai).
-- Run once in Supabase → SQL Editor.

-- 1) Today's tournament moves to 6:00 pm Dubai time (players who already joined stay signed up)
update public.tournaments set starts = timestamptz '2026-12-06 18:00:00+04'
where status = 'open' and starts = timestamptz '2026-12-06 15:00:00+04';

-- 2) From now on: next Sunday 10:00 Dubai time
create or replace function public.cc_tourney_next() returns timestamptz
language sql stable set search_path = public as $$
  select ((d + (((7 - extract(dow from d)::int) % 7) * interval '1 day') + interval '10 hours') at time zone 'Asia/Dubai')
  from (select date_trunc('day', now() at time zone 'Asia/Dubai') as d) x
$$;

-- 3) Today's 10:00 slot is already over: mark it as skipped so the next one created is Sunday 13 Dec 10:00
insert into public.tournaments (starts, status) values (timestamptz '2026-12-06 10:00:00+04', 'cancelled')
on conflict (starts) do nothing;

select id, status, starts at time zone 'Asia/Dubai' as starts_dubai, (select count(*) from public.tourney_players p where p.tid = t.id) as players
from public.tournaments t order by starts;
