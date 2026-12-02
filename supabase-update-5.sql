-- Update 5: remember when each student last signed in (for the Coach Platform). Run once in Supabase → SQL Editor.
alter table public.players add column if not exists last_login timestamptz;
update public.players set last_login = created where last_login is null;   -- until now: the sign-up time

create or replace function public.cc_register(p_name text, p_pin text, p_icon text, p_color text, p_phone text)
returns boolean language plpgsql security definer set search_path = public as $$
declare ph text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  if ph ~ '^9715[0-9]{8}$' then ph := '0' || substr(ph, 4); end if;
  if ph !~ '^05[0-9]{8}$' then raise exception 'phone'; end if;
  insert into players (id, name, pin, icon, color, phone, last_login)
  values (lower(p_name), p_name, p_pin, left(coalesce(p_icon, '♟'), 2), left(coalesce(p_color, '#1f6b45'), 9), ph, now());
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
  update players set last_login = now() where id = r.id;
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
      'mem', mem, 'coord', coord, 'game', game, 'created', created, 'updated', updated, 'last_seen', last_seen,
      'last_login', last_login)
    order by created) from players), '[]'::json);
end $$;
