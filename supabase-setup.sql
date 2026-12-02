-- Chess Coaching competition: run once in Supabase → SQL Editor.
-- Everyone can read the leaderboard. Players can only be created or updated
-- through the functions below, and only with the right PIN. PINs are never readable.

create table if not exists public.players (
  id      text primary key,                 -- lower-case name, keeps names unique
  name    text not null check (char_length(name) between 2 and 20),
  pin     text not null,                    -- SHA-256 of name + PIN, made in the browser
  icon    text not null default '♟',
  color   text not null default '#1f6b45',
  solved  int[] not null default '{}',
  mem     int not null default 0,
  coord   int not null default 0,
  game    boolean not null default false,
  created timestamptz not null default now(),
  updated timestamptz not null default now()
);

alter table public.players enable row level security;
drop policy if exists "leaderboard is public" on public.players;
create policy "leaderboard is public" on public.players for select using (true);
revoke all on public.players from anon, authenticated;
grant select (id, name, icon, color, solved, mem, coord, game, updated) on public.players to anon, authenticated;

create or replace function public.cc_register(p_name text, p_pin text, p_icon text, p_color text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  insert into players (id, name, pin, icon, color)
  values (lower(p_name), p_name, p_pin, left(coalesce(p_icon, '♟'), 2), left(coalesce(p_color, '#1f6b45'), 9));
  return true;
exception when unique_violation then
  return false;
end $$;

create or replace function public.cc_login(p_name text, p_pin text)
returns json language plpgsql security definer set search_path = public as $$
declare r players;
begin
  select * into r from players where id = lower(p_name);
  if not found then return json_build_object('error', 'notfound'); end if;
  if r.pin <> p_pin then return json_build_object('error', 'pin'); end if;
  return json_build_object('name', r.name, 'solved', r.solved, 'mem', r.mem, 'coord', r.coord, 'game', r.game);
end $$;

create or replace function public.cc_push(p_name text, p_pin text, p_solved int[], p_mem int, p_coord int, p_game boolean)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update players set
    solved  = (select coalesce(array_agg(distinct x order by x), '{}')
               from unnest(players.solved || coalesce(p_solved, '{}')) as t(x) where x between 0 and 999),
    mem     = greatest(mem, least(coalesce(p_mem, 0), 4)),
    coord   = greatest(coord, least(coalesce(p_coord, 0), 200)),
    game    = coalesce(p_game, game),
    updated = now()
  where id = lower(p_name) and pin = p_pin;
  return found;
end $$;

revoke all on function public.cc_register(text, text, text, text) from public;
revoke all on function public.cc_login(text, text) from public;
revoke all on function public.cc_push(text, text, int[], int, int, boolean) from public;
grant execute on function public.cc_register(text, text, text, text) to anon, authenticated;
grant execute on function public.cc_login(text, text) to anon, authenticated;
grant execute on function public.cc_push(text, text, int[], int, int, boolean) to anon, authenticated;
