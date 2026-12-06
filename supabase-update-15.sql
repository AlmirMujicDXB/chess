-- Update 15: practice players Ranjith and Eric (computer opponents, beginner level 500–800).
-- They are always available, accept every challenge at once, and join every Sunday tournament.
-- Their moves are calculated on the child's own game page and checked here (it must be their turn in that game).
-- Run once in Supabase → SQL Editor.

alter table public.players add column if not exists is_bot boolean not null default false;
grant select (is_bot) on public.players to anon, authenticated;

-- the two practice players (they can never log in: their PIN is a random secret)
insert into public.players (id, name, pin, icon, color, is_bot)
values ('ranjith', 'Ranjith', md5(random()::text || clock_timestamp()::text), '♜', '#2f6fd6', true),
       ('eric',    'Eric',    md5(random()::text || clock_timestamp()::text), '♞', '#8e44ad', true)
on conflict (id) do nothing;

-- "still here" signal: also keeps the practice players shown as online
create or replace function public.cc_seen(p_name text, p_pin text)
returns boolean language plpgsql security definer set search_path = public as $$
declare prev timestamptz; gap int;
begin
  select last_seen into prev from players where id = lower(p_name) and pin = p_pin for update;
  if not found then return false; end if;
  update players set last_seen = now() where id = lower(p_name);
  update players set last_seen = now() where is_bot and (last_seen is null or last_seen < now() - interval '20 seconds');
  if prev is not null then
    gap := floor(extract(epoch from (now() - prev)))::int;
    if gap > 0 and gap <= 75 then
      insert into activity (player, day, seconds)
      values (lower(p_name), (now() at time zone 'Asia/Dubai')::date, gap)
      on conflict (player, day) do update set seconds = activity.seconds + excluded.seconds;
    end if;
  end if;
  return true;
end $$;

-- challenges to a practice player start straight away
create or replace function public.cc_challenge(p_name text, p_pin text, p_opp text, p_minutes int)
returns bigint language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); opp text := lower(p_opp); gid bigint; mins int; bot boolean;
begin
  if not cc_ok(p_name, p_pin) or me = opp then return null; end if;
  select is_bot into bot from players where id = opp;
  if not found then return null; end if;
  mins := case when p_minutes in (5, 10, 30) then p_minutes else 10 end;
  select id into gid from games where status in ('invited', 'active')
    and ((white = me and black = opp) or (white = opp and black = me)) limit 1;
  if gid is not null then return gid; end if;
  if random() < 0.5 then
    insert into games (white, black, challenger, minutes) values (me, opp, me, mins) returning id into gid;
  else
    insert into games (white, black, challenger, minutes) values (opp, me, me, mins) returning id into gid;
  end if;
  if bot then
    update games set status = 'active', updated = now(), turn_started = now(),
      white_ms = mins * 60000, black_ms = mins * 60000 where id = gid;
  end if;
  return gid;
end $$;

-- a practice player's move, sent by the child playing against it
create or replace function public.cc_bot_move(p_name text, p_pin text, p_game bigint, p_ply int, p_move text, p_fen text, p_result text, p_reason text)
returns boolean language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); g games; n int; used int; left_ms int; mover text;
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  select * into g from games where id = p_game for update;
  if not found or g.status <> 'active' or me not in (g.white, g.black) then return false; end if;
  n := coalesce(array_length(g.moves, 1), 0);
  if p_ply <> n then return false; end if;
  mover := case when n % 2 = 0 then g.white else g.black end;
  if mover = me or not exists (select 1 from players where id = mover and is_bot) then return false; end if;
  if p_move !~ '^[a-h][1-8][a-h][1-8][qrbn]?$' or length(p_fen) > 100 then return false; end if;
  if g.white_ms is not null then
    used := (extract(epoch from (now() - g.turn_started)) * 1000)::int;
    left_ms := (case when n % 2 = 0 then g.white_ms else g.black_ms end) - used;
    if left_ms < 1000 then left_ms := 1000; end if;
    update games set white_ms = case when n % 2 = 0 then left_ms else white_ms end,
      black_ms = case when n % 2 = 1 then left_ms else black_ms end, turn_started = now() where id = p_game;
  end if;
  update games set moves = moves || p_move, fen = p_fen, updated = now(), draw_offer = null,
    status = case when p_result in ('1-0', '0-1', '1/2-1/2') then 'finished' else 'active' end,
    result = case when p_result in ('1-0', '0-1', '1/2-1/2') then p_result end,
    reason = case when p_result in ('1-0', '0-1', '1/2-1/2') then left(p_reason, 20) end
  where id = p_game;
  return true;
end $$;
revoke all on function public.cc_bot_move(text, text, bigint, int, text, text, text, text) from public;
grant execute on function public.cc_bot_move(text, text, bigint, int, text, text, text, text) to anon, authenticated;

-- tournaments: never pair the two practice players together
create or replace function public.cc_tourney_match(p_tid bigint, ids text[]) returns text[]
language plpgsql security definer set search_path = public as $$
declare a text; j int; n int; sub text[]; abot boolean;
begin
  n := coalesce(array_length(ids, 1), 0);
  if n = 0 then return '{}'; end if;
  a := ids[1];
  select is_bot into abot from players where id = a;
  for j in 2..n loop
    if not (abot and exists (select 1 from players where id = ids[j] and is_bot))
       and not exists (select 1 from games where tid = p_tid and ((white = a and black = ids[j]) or (white = ids[j] and black = a))) then
      sub := cc_tourney_match(p_tid, ids[2:j-1] || ids[j+1:n]);
      if sub is not null then return array[a, ids[j]] || sub; end if;
    end if;
  end loop;
  return null;
end $$;

-- pairing: with an odd number of players a practice player sits out (so every child plays)
create or replace function public.cc_tourney_pair(p_tid bigint) returns void
language plpgsql security definer set search_path = public as $$
declare t tournaments; ids text[]; pairs text[]; i int; a text; b text; bye text; w text; bl text; nr int;
begin
  select * into t from tournaments where id = p_tid;
  nr := t.round + 1;
  select array_agg(player order by score desc, tb desc, random()) into ids
  from tourney_players where tid = p_tid and not withdrawn;
  if ids is null or array_length(ids, 1) < 2
     or not exists (select 1 from unnest(ids) x join players p on p.id = x where not p.is_bot) then
    perform cc_tourney_finish(p_tid); return;
  end if;
  if array_length(ids, 1) % 2 = 1 then
    select tp.player into bye from tourney_players tp join players p on p.id = tp.player
    where tp.tid = p_tid and not tp.withdrawn and p.is_bot order by tp.byes, tp.score limit 1;
    if bye is null then
      for i in reverse array_length(ids, 1)..1 loop
        if not exists (select 1 from tourney_players where tid = p_tid and player = ids[i] and byes > 0) then bye := ids[i]; exit; end if;
      end loop;
      if bye is null then bye := ids[array_length(ids, 1)]; end if;
    end if;
    update tourney_players set byes = byes + 1, score = score + 1 where tid = p_tid and player = bye;
    ids := array_remove(ids, bye);
  end if;
  pairs := cc_tourney_match(p_tid, ids);
  if pairs is null then pairs := ids; end if;
  for i in 1..(array_length(pairs, 1) / 2) loop
    a := pairs[2 * i - 1]; b := pairs[2 * i];
    if (select whites - blacks from tourney_players where tid = p_tid and player = a)
       <= (select whites - blacks from tourney_players where tid = p_tid and player = b) then w := a; bl := b; else w := b; bl := a; end if;
    if exists (select 1 from players where id = w and is_bot) and exists (select 1 from players where id = bl and is_bot) then
      -- only if nothing else is possible: the two practice players share the point
      insert into games (white, black, challenger, status, minutes, result, reason, tid, round)
      values (w, bl, w, 'finished', t.minutes, '1/2-1/2', 'draw', p_tid, nr);
    else
      insert into games (white, black, challenger, status, minutes, white_ms, black_ms, turn_started, tid, round)
      values (w, bl, w, 'active', t.minutes, t.minutes * 60000, t.minutes * 60000, now(), p_tid, nr);
    end if;
  end loop;
  update tourney_players set whites = whites + (select count(*) from games g where g.tid = p_tid and g.round = nr and g.white = tourney_players.player),
                             blacks = blacks + (select count(*) from games g where g.tid = p_tid and g.round = nr and g.black = tourney_players.player)
  where tid = p_tid;
  update tournaments set round = nr, round_started = now() where id = p_tid;
end $$;

-- scores: practice players are never marked as "missed a game"; a child who never came is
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
    and not exists (select 1 from players p where p.id = tp.player and p.is_bot)
    and ((g.white = tp.player and coalesce(array_length(g.moves, 1), 0) = 0)
      or (g.black = tp.player and (coalesce(array_length(g.moves, 1), 0) = 1
           or (coalesce(array_length(g.moves, 1), 0) = 0 and exists (select 1 from players p where p.id = g.white and p.is_bot)))));
end $$;

-- the tournament clock: practice players join every tournament; when a round's time is up,
-- the side to move loses on time, except a practice player (its moves need the child's page open)
create or replace function public.cc_tourney_tick() returns json
language plpgsql security definer set search_path = public as $$
declare t tournaments; s timestamptz; n int; pending int;
begin
  s := cc_tourney_next();
  if now() > s and exists (select 1 from tournaments where starts = s and status in ('finished', 'cancelled')) then
    s := s + interval '7 days';
  end if;
  insert into tournaments (starts) values (s) on conflict (starts) do nothing;
  insert into tourney_players (tid, player)
  select t2.id, p.id from tournaments t2 cross join players p where t2.status = 'open' and p.is_bot
  on conflict do nothing;

  for t in select * from tournaments where status in ('open', 'running') and starts <= now() order by starts for update loop
    if t.status = 'open' then
      select count(*) into n from tourney_players tp join players p on p.id = tp.player where tp.tid = t.id and not p.is_bot;
      if n < 1 then update tournaments set status = 'cancelled' where id = t.id; continue; end if;
      update tournaments set status = 'running', round = 0 where id = t.id;
      perform cc_tourney_pair(t.id);
    else
      select count(*) into pending from games where tid = t.id and round = t.round and status = 'active';
      if pending > 0 and now() >= t.round_started + make_interval(mins => t.minutes * 2 + 3) then
        update games g set status = 'finished', reason = 'time', updated = now(), draw_offer = null,
          result = case
            when coalesce(array_length(g.moves, 1), 0) % 2 = 0 and exists (select 1 from players p where p.id = g.white and p.is_bot) then '1-0'
            when coalesce(array_length(g.moves, 1), 0) % 2 = 1 and exists (select 1 from players p where p.id = g.black and p.is_bot) then '0-1'
            when coalesce(array_length(g.moves, 1), 0) % 2 = 0 then '0-1' else '1-0' end
        where g.tid = t.id and g.round = t.round and g.status = 'active';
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

-- practice players cannot be removed from a tournament by the join/leave button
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

-- sign them up for the tournaments that are already open (today's included)
insert into public.tourney_players (tid, player)
select t.id, p.id from public.tournaments t cross join public.players p where t.status = 'open' and p.is_bot
on conflict do nothing;

select id, name, is_bot from public.players where is_bot;
