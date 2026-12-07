-- Update 23: new puzzle points per level, and daily puzzles (ids 10000+) are saved online.
-- Level 1 = 2, Level 2 = 5, Level 3 = 10, Level 4 = 20, Level 5 (Challenge) = 50, Level 6 (Super Hard) = 100.
-- Wrong moves and hints cost 0 / 1 / 2 / 5 / 10 / 20 (worked out on the puzzle page; the server only caps the score).
-- Daily puzzles (ids 10000 and up) belong to every level, so their cap is 100.
-- Points already earned are not changed. Run this once in Supabase → SQL Editor.
create or replace function public.cc_push(p_name text, p_pin text, p_solved int[], p_mem int, p_coord int, p_game boolean,
  p_pscores jsonb default '{}'::jsonb, p_learned text[] default '{}')
returns boolean language plpgsql security definer set search_path = public as $$
declare clean jsonb; o players; nm int; nc int;
begin
  select * into o from players where id = lower(p_name) and pin = p_pin for update;
  if not found then return false; end if;
  select coalesce(jsonb_object_agg(key, least(case when key::int >= 900 then 100 when key::int < 100 then 50 when key::int < 200 then 2 when key::int < 300 then 5 when key::int < 400 then 10 when key::int < 500 then 20 else 10 end, greatest(0, (value #>> '{}')::int))), '{}'::jsonb) into clean
  from jsonb_each(case when jsonb_typeof(p_pscores) = 'object' then p_pscores else '{}'::jsonb end)
  where key ~ '^[0-9]{1,6}$' and jsonb_typeof(value) = 'number';
  insert into events (player, kind, ref, points)
  select o.id, 'puzzle', x::text, coalesce((o.pscores ->> x::text)::int, (clean ->> x::text)::int, 10)
  from (select distinct x from unnest(coalesce(p_solved, '{}')) x where x between 0 and 999999 and not (x = any(o.solved))) t;
  insert into events (player, kind, ref, points)
  select o.id, 'lesson', x, case when x like 'g%' then 10 else 5 end
  from (select distinct x from unnest(coalesce(p_learned, '{}')) x where x ~ '^([btcm][0-9]{1,2}|g([1-9][0-9]?|100))$' and not (x = any(o.learned))) t;
  nm := least(coalesce(p_mem, 0), 4); nc := least(coalesce(p_coord, 0), 200);
  if nm > o.mem then insert into events (player, kind, points) values (o.id, 'memory', (nm - o.mem) * 10); end if;
  if nc > o.coord then insert into events (player, kind, points) values (o.id, 'race', (nc - o.coord) * 2); end if;
  update players set
    solved  = (select coalesce(array_agg(distinct x order by x), '{}')
               from unnest(players.solved || coalesce(p_solved, '{}')) as t(x) where x between 0 and 999999),
    mem     = greatest(mem, nm),
    coord   = greatest(coord, nc),
    game    = coalesce(p_game, game),
    pscores = clean || pscores,
    learned = (select coalesce(array_agg(distinct x order by x), '{}')
               from unnest(players.learned || coalesce(p_learned, '{}')) as t(x) where x ~ '^([btcm][0-9]{1,2}|g([1-9][0-9]?|100))$'),
    updated = now()
  where id = o.id;
  return true;
end $$;
