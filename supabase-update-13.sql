-- Update 13: Sunday tournament. Every Sunday at 3 pm (Dubai), Swiss system, 4 rounds, 15 minutes per player, up to 20 players.
-- Rounds run by themselves: any visitor's page calls cc_tourney_tick(), which starts the tournament on time,
-- ends a round when all its games are over (or when the round time is up), and pairs the next round.
-- Run once in Supabase → SQL Editor.

alter table public.games add column if not exists tid bigint;
alter table public.games add column if not exists round int;
create index if not exists games_tid on public.games (tid, round);

create table if not exists public.tournaments (
  id            bigint generated always as identity primary key,
  starts        timestamptz not null unique,
  rounds        int  not null default 4,
  minutes       int  not null default 15,
  max_players   int  not null default 20,
  status        text not null default 'open',   -- open, running, finished, cancelled
  round         int  not null default 0,
  round_started timestamptz,
  created       timestamptz not null default now()
);
create table if not exists public.tourney_players (
  tid       bigint not null references public.tournaments(id) on delete cascade,
  player    text   not null references public.players(id) on delete cascade,
  joined    timestamptz not null default now(),
  score     numeric not null default 0,      -- win 1, draw ½, bye 1
  tb        numeric not null default 0,      -- tie-break: sum of opponents' scores (Buchholz)
  byes      int not null default 0,
  whites    int not null default 0,
  blacks    int not null default 0,
  withdrawn boolean not null default false,  -- missed a game; can come back with "I'm back"
  place     int,
  primary key (tid, player)
);
alter table public.tournaments enable row level security;
alter table public.tourney_players enable row level security;
drop policy if exists t_read on public.tournaments;
create policy t_read on public.tournaments for select using (true);
drop policy if exists tp_read on public.tourney_players;
create policy tp_read on public.tourney_players for select using (true);
grant select on public.tournaments, public.tourney_players to anon, authenticated;

-- Next Sunday 15:00 Dubai time (today 15:00 if today is Sunday)
create or replace function public.cc_tourney_next() returns timestamptz
language sql stable set search_path = public as $$
  select ((d + (((7 - extract(dow from d)::int) % 7) * interval '1 day') + interval '15 hours') at time zone 'Asia/Dubai')
  from (select date_trunc('day', now() at time zone 'Asia/Dubai') as d) x
$$;

-- Scores, colours and tie-breaks from the finished games; players who did not show up are marked withdrawn
create or replace function public.cc_tourney_score(p_tid bigint) returns void
language plpgsql security definer set search_path = public as $$
declare r int;
begin
  select round into r from tournaments where id = p_tid;
  update tourney_players tp set
    score = tp.byes + coalesce((select sum(case when g.result = '1/2-1/2' then 0.5
                     when (g.result = '1-0' and g.white = tp.player) or (g.result = '0-1' and g.black = tp.player) then 1 else 0 end)
             from games g where g.tid = p_tid and g.status = 'finished' and tp.player in (g.white, g.black)), 0),
    whites = (select count(*) from games g where g.tid = p_tid and g.white = tp.player),
    blacks = (select count(*) from games g where g.tid = p_tid and g.black = tp.player)
  where tp.tid = p_tid;
  update tourney_players tp set tb = coalesce((select sum(o.score) from games g
      join tourney_players o on o.tid = p_tid and o.player = case when g.white = tp.player then g.black else g.white end
      where g.tid = p_tid and tp.player in (g.white, g.black)), 0)
  where tp.tid = p_tid;
  update tourney_players tp set withdrawn = true
  from games g
  where tp.tid = p_tid and g.tid = p_tid and g.round = r and g.reason = 'time'
    and ((g.white = tp.player and coalesce(array_length(g.moves, 1), 0) = 0)
      or (g.black = tp.player and coalesce(array_length(g.moves, 1), 0) = 1));
end $$;

create or replace function public.cc_tourney_finish(p_tid bigint) returns void
language plpgsql security definer set search_path = public as $$
begin
  perform cc_tourney_score(p_tid);
  update tourney_players tp set place = r.rk
  from (select player, row_number() over (order by score desc, tb desc, joined) as rk from tourney_players where tid = p_tid) r
  where tp.tid = p_tid and tp.player = r.player;
  update tournaments set status = 'finished' where id = p_tid;
end $$;

-- Finds pairings (in ranking order) where nobody meets an opponent twice; null if that is impossible
create or replace function public.cc_tourney_match(p_tid bigint, ids text[]) returns text[]
language plpgsql security definer set search_path = public as $$
declare a text; j int; n int; sub text[];
begin
  n := coalesce(array_length(ids, 1), 0);
  if n = 0 then return '{}'; end if;
  a := ids[1];
  for j in 2..n loop
    if not exists (select 1 from games where tid = p_tid and ((white = a and black = ids[j]) or (white = ids[j] and black = a))) then
      sub := cc_tourney_match(p_tid, ids[2:j-1] || ids[j+1:n]);
      if sub is not null then return array[a, ids[j]] || sub; end if;
    end if;
  end loop;
  return null;
end $$;

-- Swiss pairing: best score plays next best score they have not met yet; odd number = bye (+1) for the lowest player without one
create or replace function public.cc_tourney_pair(p_tid bigint) returns void
language plpgsql security definer set search_path = public as $$
declare t tournaments; ids text[]; pairs text[]; i int; a text; b text; bye text; w text; bl text; nr int;
begin
  select * into t from tournaments where id = p_tid;
  nr := t.round + 1;
  select array_agg(player order by score desc, tb desc, random()) into ids
  from tourney_players where tid = p_tid and not withdrawn;
  if ids is null or array_length(ids, 1) < 2 then perform cc_tourney_finish(p_tid); return; end if;
  if array_length(ids, 1) % 2 = 1 then
    for i in reverse array_length(ids, 1)..1 loop
      if not exists (select 1 from tourney_players where tid = p_tid and player = ids[i] and byes > 0) then bye := ids[i]; exit; end if;
    end loop;
    if bye is null then bye := ids[array_length(ids, 1)]; end if;
    update tourney_players set byes = byes + 1, score = score + 1 where tid = p_tid and player = bye;
    ids := array_remove(ids, bye);
  end if;
  pairs := cc_tourney_match(p_tid, ids);
  if pairs is null then  -- every option repeats a game: pair simply in ranking order
    pairs := ids;
  end if;
  for i in 1..(array_length(pairs, 1) / 2) loop
    a := pairs[2 * i - 1]; b := pairs[2 * i];
    if (select whites - blacks from tourney_players where tid = p_tid and player = a)
       <= (select whites - blacks from tourney_players where tid = p_tid and player = b) then w := a; bl := b; else w := b; bl := a; end if;
    insert into games (white, black, challenger, status, minutes, white_ms, black_ms, turn_started, tid, round)
    values (w, bl, w, 'active', t.minutes, t.minutes * 60000, t.minutes * 60000, now(), p_tid, nr);
  end loop;
  update tourney_players set whites = whites + (select count(*) from games g where g.tid = p_tid and g.round = nr and g.white = tourney_players.player),
                             blacks = blacks + (select count(*) from games g where g.tid = p_tid and g.round = nr and g.black = tourney_players.player)
  where tid = p_tid;
  update tournaments set round = nr, round_started = now() where id = p_tid;
end $$;

create or replace function public.cc_tourney_state() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'now', now(),
    'current', (select row_to_json(x) from (select * from tournaments where status in ('open', 'running') order by starts limit 1) x),
    'last', (select row_to_json(x) from (select * from tournaments where status = 'finished' order by starts desc limit 1) x))
$$;

-- Called by pages: keeps the weekly tournament moving on time
create or replace function public.cc_tourney_tick() returns json
language plpgsql security definer set search_path = public as $$
declare t tournaments; s timestamptz; n int; pending int;
begin
  s := cc_tourney_next();
  if now() > s and exists (select 1 from tournaments where starts = s and status in ('finished', 'cancelled')) then
    s := s + interval '7 days';
  end if;
  insert into tournaments (starts) values (s) on conflict (starts) do nothing;

  for t in select * from tournaments where status in ('open', 'running') and starts <= now() order by starts for update loop
    if t.status = 'open' then
      select count(*) into n from tourney_players where tid = t.id;
      if n < 2 then update tournaments set status = 'cancelled' where id = t.id; continue; end if;
      update tournaments set status = 'running', round = 0 where id = t.id;
      perform cc_tourney_pair(t.id);
    else
      select count(*) into pending from games where tid = t.id and round = t.round and status = 'active';
      if pending > 0 and now() >= t.round_started + make_interval(mins => t.minutes * 2 + 3) then
        -- round time is up: whoever is to move has run out of time
        update games set status = 'finished', reason = 'time', updated = now(), draw_offer = null,
          result = case when coalesce(array_length(moves, 1), 0) % 2 = 0 then '0-1' else '1-0' end
        where tid = t.id and round = t.round and status = 'active';
        pending := 0;
      end if;
      if pending = 0 then
        perform cc_tourney_score(t.id);
        if t.round >= t.rounds then perform cc_tourney_finish(t.id); else perform cc_tourney_pair(t.id); end if;
      end if;
    end if;
  end loop;
  return cc_tourney_state();
end $$;

-- Join / leave (before the start). During the tournament: "I'm back" after missing a game.
create or replace function public.cc_tourney_join(p_name text, p_pin text, p_join boolean) returns text
language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); t tournaments; n int;
begin
  if not cc_ok(p_name, p_pin) then return 'auth'; end if;
  perform cc_tourney_tick();
  select * into t from tournaments where status in ('open', 'running') order by starts limit 1;
  if not found then return 'none'; end if;
  if t.status = 'running' then
    if p_join and exists (select 1 from tourney_players where tid = t.id and player = me) then
      update tourney_players set withdrawn = false where tid = t.id and player = me;
      return 'back';
    end if;
    return 'started';
  end if;
  if not p_join then delete from tourney_players where tid = t.id and player = me; return 'left'; end if;
  select count(*) into n from tourney_players where tid = t.id;
  if n >= t.max_players then return 'full'; end if;
  insert into tourney_players (tid, player) values (t.id, me) on conflict do nothing;
  return 'joined';
end $$;

revoke all on function public.cc_tourney_score(bigint) from public, anon, authenticated;
revoke all on function public.cc_tourney_finish(bigint) from public, anon, authenticated;
revoke all on function public.cc_tourney_pair(bigint) from public, anon, authenticated;
revoke all on function public.cc_tourney_match(bigint, text[]) from public, anon, authenticated;
grant execute on function public.cc_tourney_tick() to anon, authenticated;
grant execute on function public.cc_tourney_state() to anon, authenticated;
grant execute on function public.cc_tourney_next() to anon, authenticated;
grant execute on function public.cc_tourney_join(text, text, boolean) to anon, authenticated;
