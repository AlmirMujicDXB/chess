-- Update 17: in a Sunday tournament two players never meet twice.
-- Before: when every pairing would repeat a game, the round was paired anyway (rematches).
-- Now: pairing tries (1) no rematch and no practice-player-vs-practice-player game,
-- then (2) no rematch at all (practice players then share the point as before).
-- If neither works, the tournament ends after the rounds already played, and its
-- "rounds" number is set to the rounds really played (e.g. 4 players → 3 rounds).
-- Run once in Supabase → SQL Editor (after supabase-update-15.sql).

-- Pairings in ranking order where nobody meets an opponent twice; p_nobots also forbids bot vs bot. Null if impossible.
create or replace function public.cc_tourney_match_x(p_tid bigint, ids text[], p_nobots boolean) returns text[]
language plpgsql security definer set search_path = public as $$
declare a text; j int; n int; sub text[]; abot boolean;
begin
  n := coalesce(array_length(ids, 1), 0);
  if n = 0 then return '{}'; end if;
  a := ids[1];
  select is_bot into abot from players where id = a;
  for j in 2..n loop
    if not (p_nobots and abot and exists (select 1 from players where id = ids[j] and is_bot))
       and not exists (select 1 from games where tid = p_tid and ((white = a and black = ids[j]) or (white = ids[j] and black = a))) then
      sub := cc_tourney_match_x(p_tid, ids[2:j-1] || ids[j+1:n], p_nobots);
      if sub is not null then return array[a, ids[j]] || sub; end if;
    end if;
  end loop;
  return null;
end $$;

-- the old name keeps working
create or replace function public.cc_tourney_match(p_tid bigint, ids text[]) returns text[]
language sql security definer set search_path = public as $$ select cc_tourney_match_x(p_tid, ids, true) $$;

create or replace function public.cc_tourney_pair(p_tid bigint) returns void
language plpgsql security definer set search_path = public as $$
declare t tournaments; ids text[]; pool text[]; pairs text[]; i int; a text; b text; bye text; w text; bl text; nr int; c text;
begin
  select * into t from tournaments where id = p_tid;
  nr := t.round + 1;
  select array_agg(player order by score desc, tb desc, random()) into ids
  from tourney_players where tid = p_tid and not withdrawn;
  if ids is null or array_length(ids, 1) < 2
     or not exists (select 1 from unnest(ids) x join players p on p.id = x where not p.is_bot) then
    if t.round > 0 then update tournaments set rounds = t.round where id = p_tid; end if;
    perform cc_tourney_finish(p_tid); return;
  end if;

  if array_length(ids, 1) % 2 = 0 then
    pairs := cc_tourney_match_x(p_tid, ids, true);
    if pairs is null then pairs := cc_tourney_match_x(p_tid, ids, false); end if;
  else
    -- odd number: try bye candidates (practice players first, then lowest-ranked without a bye)
    -- and keep the first one that leaves a pairing with no rematch
    for c in
      select x from (
        select u.x, u.ord, coalesce(p.is_bot, false) as bot, coalesce(tp.byes, 0) as byes
        from unnest(ids) with ordinality u(x, ord)
        join players p on p.id = u.x
        join tourney_players tp on tp.tid = p_tid and tp.player = u.x) q
      order by bot desc, (byes > 0), ord desc
    loop
      pool := array_remove(ids, c);
      pairs := cc_tourney_match_x(p_tid, pool, true);
      if pairs is null then pairs := cc_tourney_match_x(p_tid, pool, false); end if;
      if pairs is not null then bye := c; exit; end if;
    end loop;
  end if;

  if pairs is null then
    -- every possible round would repeat a game: the tournament is complete
    update tournaments set rounds = t.round where id = p_tid;
    perform cc_tourney_finish(p_tid);
    return;
  end if;

  if bye is not null then
    update tourney_players set byes = byes + 1, score = score + 1 where tid = p_tid and player = bye;
  end if;
  for i in 1..(array_length(pairs, 1) / 2) loop
    a := pairs[2 * i - 1]; b := pairs[2 * i];
    if (select whites - blacks from tourney_players where tid = p_tid and player = a)
       <= (select whites - blacks from tourney_players where tid = p_tid and player = b) then w := a; bl := b; else w := b; bl := a; end if;
    if exists (select 1 from players where id = w and is_bot) and exists (select 1 from players where id = bl and is_bot) then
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

revoke all on function public.cc_tourney_match_x(bigint, text[], boolean) from public, anon, authenticated;
revoke all on function public.cc_tourney_match(bigint, text[]) from public, anon, authenticated;
revoke all on function public.cc_tourney_pair(bigint) from public, anon, authenticated;

-- Check: pairs that met more than once in any tournament (should be empty from now on)
select g.tid, least(g.white, g.black) as p1, greatest(g.white, g.black) as p2, count(*) as games
from public.games g where g.tid is not null
group by 1, 2, 3 having count(*) > 1 order by 1 desc;
