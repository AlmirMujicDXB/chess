-- Update 3: points per puzzle (10, minus 2 per wrong move and 1 per hint). Run once in Supabase → SQL Editor.
-- pscores = { "<puzzle id>": points }. The first solve counts; later replays never change it.

alter table public.players add column if not exists pscores jsonb not null default '{}'::jsonb;
grant select (pscores) on public.players to anon, authenticated;

drop function if exists public.cc_push(text, text, int[], int, int, boolean);
create or replace function public.cc_push(p_name text, p_pin text, p_solved int[], p_mem int, p_coord int, p_game boolean, p_pscores jsonb default '{}'::jsonb)
returns boolean language plpgsql security definer set search_path = public as $$
declare clean jsonb;
begin
  -- keep only "id": 0..10 pairs for ids 0..999
  select coalesce(jsonb_object_agg(key, least(10, greatest(0, (value #>> '{}')::int))), '{}'::jsonb) into clean
  from jsonb_each(case when jsonb_typeof(p_pscores) = 'object' then p_pscores else '{}'::jsonb end)
  where key ~ '^[0-9]{1,3}$' and jsonb_typeof(value) = 'number';
  update players set
    solved  = (select coalesce(array_agg(distinct x order by x), '{}')
               from unnest(players.solved || coalesce(p_solved, '{}')) as t(x) where x between 0 and 999),
    mem     = greatest(mem, least(coalesce(p_mem, 0), 4)),
    coord   = greatest(coord, least(coalesce(p_coord, 0), 200)),
    game    = coalesce(p_game, game),
    pscores = clean || pscores,          -- a puzzle's first score stays
    updated = now()
  where id = lower(p_name) and pin = p_pin;
  return found;
end $$;
revoke all on function public.cc_push(text, text, int[], int, int, boolean, jsonb) from public;
grant execute on function public.cc_push(text, text, int[], int, int, boolean, jsonb) to anon, authenticated;

create or replace function public.cc_login(p_name text, p_pin text)
returns json language plpgsql security definer set search_path = public as $$
declare r players;
begin
  select * into r from players where id = lower(p_name);
  if not found then return json_build_object('error', 'notfound'); end if;
  if r.pin <> p_pin then return json_build_object('error', 'pin'); end if;
  return json_build_object('name', r.name, 'solved', r.solved, 'mem', r.mem, 'coord', r.coord, 'game', r.game, 'pscores', r.pscores);
end $$;

create or replace function public.cc_coach(p_pass text)
returns json language plpgsql security definer set search_path = public as $$
declare h text;
begin
  select pass_hash into h from coach_settings where id = 1;
  if h is null or extensions.crypt(coalesce(p_pass, ''), h) <> h then
    perform pg_sleep(1);
    return null;
  end if;
  return coalesce((select json_agg(json_build_object(
      'name', name, 'phone', phone, 'icon', icon, 'color', color, 'solved', solved, 'pscores', pscores, 'mem', mem,
      'coord', coord, 'game', game, 'created', created, 'updated', updated, 'last_seen', last_seen)
    order by created) from players), '[]'::json);
end $$;
