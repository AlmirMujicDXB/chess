-- Update 4: Learning Corner lessons (5 points each). Run once in Supabase → SQL Editor.
alter table public.players add column if not exists learned text[] not null default '{}';
grant select (learned) on public.players to anon, authenticated;

drop function if exists public.cc_push(text, text, int[], int, int, boolean, jsonb);
create or replace function public.cc_push(p_name text, p_pin text, p_solved int[], p_mem int, p_coord int, p_game boolean,
  p_pscores jsonb default '{}'::jsonb, p_learned text[] default '{}')
returns boolean language plpgsql security definer set search_path = public as $$
declare clean jsonb;
begin
  select coalesce(jsonb_object_agg(key, least(10, greatest(0, (value #>> '{}')::int))), '{}'::jsonb) into clean
  from jsonb_each(case when jsonb_typeof(p_pscores) = 'object' then p_pscores else '{}'::jsonb end)
  where key ~ '^[0-9]{1,3}$' and jsonb_typeof(value) = 'number';
  update players set
    solved  = (select coalesce(array_agg(distinct x order by x), '{}')
               from unnest(players.solved || coalesce(p_solved, '{}')) as t(x) where x between 0 and 999),
    mem     = greatest(mem, least(coalesce(p_mem, 0), 4)),
    coord   = greatest(coord, least(coalesce(p_coord, 0), 200)),
    game    = coalesce(p_game, game),
    pscores = clean || pscores,
    learned = (select coalesce(array_agg(distinct x order by x), '{}')
               from unnest(players.learned || coalesce(p_learned, '{}')) as t(x) where x ~ '^[btcm][0-9]{1,2}$'),
    updated = now()
  where id = lower(p_name) and pin = p_pin;
  return found;
end $$;
revoke all on function public.cc_push(text, text, int[], int, int, boolean, jsonb, text[]) from public;
grant execute on function public.cc_push(text, text, int[], int, int, boolean, jsonb, text[]) to anon, authenticated;

create or replace function public.cc_login(p_name text, p_pin text)
returns json language plpgsql security definer set search_path = public as $$
declare r players;
begin
  select * into r from players where id = lower(p_name);
  if not found then return json_build_object('error', 'notfound'); end if;
  if r.pin <> p_pin then return json_build_object('error', 'pin'); end if;
  return json_build_object('name', r.name, 'solved', r.solved, 'mem', r.mem, 'coord', r.coord, 'game', r.game,
    'pscores', r.pscores, 'learned', r.learned);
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
      'name', name, 'phone', phone, 'icon', icon, 'color', color, 'solved', solved, 'pscores', pscores, 'learned', learned,
      'mem', mem, 'coord', coord, 'game', game, 'created', created, 'updated', updated, 'last_seen', last_seen)
    order by created) from players), '[]'::json);
end $$;
