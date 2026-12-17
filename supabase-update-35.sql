-- Update 35: Swiss pairing in the FIDE Dutch style.
-- Players are ranked by score, then rating; inside a score group the top half plays the bottom half
-- (1 v 1+m/2, 2 v 2+m/2 ...); a player who cannot be paired in their group floats down;
-- two players never meet twice (full backtracking).
create or replace function cc_tourney_match_d(p_tid bigint, ids text[], p_nobots boolean)
returns text[] language plpgsql as $$
declare a text; n int; sa numeric; m int; mid int; abot boolean; sub text[]; c record;
begin
  n := coalesce(array_length(ids, 1), 0);
  if n = 0 then return '{}'; end if;
  a := ids[1];
  select score into sa from tourney_players where tid = p_tid and player = a;
  select is_bot into abot from players where id = a;
  select count(*) into m from unnest(ids) x join tourney_players tp on tp.tid = p_tid and tp.player = x where tp.score = sa;
  mid := m / 2;
  for c in
    select u.x, u.ord from unnest(ids) with ordinality u(x, ord)
      join tourney_players tp on tp.tid = p_tid and tp.player = u.x
    where u.ord > 1
    order by abs(tp.score - sa),
             case when tp.score = sa then abs((u.ord - 1) - mid) * 2 + case when (u.ord - 1) >= mid then 0 else 1 end else 0 end,
             u.ord
  loop
    if not (p_nobots and abot and exists (select 1 from players where id = c.x and is_bot))
       and not exists (select 1 from games where tid = p_tid and ((white = a and black = c.x) or (white = c.x and black = a))) then
      sub := cc_tourney_match_d(p_tid, array_remove(ids[2:n], c.x), p_nobots);
      if sub is not null then return array[a, c.x] || sub; end if;
    end if;
  end loop;
  return null;
end $$;

do $$ declare src text; begin
  src := pg_get_functiondef('public.cc_tourney_pair(bigint)'::regprocedure);
  src := replace(src, 'select array_agg(player order by score desc, tb desc, random()) into ids
  from tourney_players where tid = p_tid and not withdrawn;',
  'select array_agg(tp.player order by tp.score desc, coalesce(p.rating, 1000) desc, tp.joined) into ids
  from tourney_players tp join players p on p.id = tp.player where tp.tid = p_tid and not tp.withdrawn;');
  src := replace(src, 'cc_tourney_match_x(', 'cc_tourney_match_d(');
  execute src;
end $$;
