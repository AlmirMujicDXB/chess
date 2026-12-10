-- Update 32: weekly tournament schedule (Wed 19:00 · Fri 17:00 · Sat 10:00 · Sun 10:00, Dubai time).
-- Each tournament is created a week ahead; Mujo, Mak and Almir join every one (update 29).
-- Bots play at full strength in tournaments (no more 30% reduction).
create table if not exists tourney_schedule (dow int not null, at time not null, minutes int not null default 15, rounds int not null default 4, primary key (dow, at));
alter table tourney_schedule enable row level security;
drop policy if exists ts_read on tourney_schedule;
create policy ts_read on tourney_schedule for select using (true);
grant select on tourney_schedule to anon, authenticated;
insert into tourney_schedule (dow, at, minutes) values (0,'10:00',15),(6,'10:00',15),(5,'17:00',10),(3,'19:00',10) on conflict do nothing;

create or replace function cc_tourney_ensure() returns void language plpgsql security definer set search_path = public as $$
declare r tourney_schedule; d date := (now() at time zone 'Asia/Dubai')::date; s timestamptz;
begin
  for r in select * from tourney_schedule loop
    s := ((d + ((r.dow - extract(dow from d)::int + 7) % 7)) + r.at) at time zone 'Asia/Dubai';
    if s <= now() then s := s + interval '7 days'; end if;
    insert into tournaments (starts, minutes, rounds) values (s, r.minutes, r.rounds) on conflict (starts) do nothing;
  end loop;
end $$;

do $$ declare src text; begin
  src := pg_get_functiondef('public.cc_tourney_tick()'::regprocedure);
  src := replace(src, 'insert into tournaments (starts) values (s) on conflict (starts) do nothing;', 'perform cc_tourney_ensure();  -- every tournament in tourney_schedule, a week ahead');
  execute src;
  src := pg_get_functiondef('public.cc_after_game()'::regprocedure);
  src := replace(src, 'opp := case when new.tid is not null then round(cur.elo * 0.7) else cur.elo end;', 'opp := cur.elo;  -- bots play at full strength in tournaments too');
  execute src;
end $$;
