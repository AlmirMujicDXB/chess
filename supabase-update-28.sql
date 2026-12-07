-- Update 28: "bot when away" accounts (Mujo, Mak, Almir).
-- While the real person is on the site they are themselves; when they have been away for
-- 3 minutes they play as a bot again. The switch never happens in the middle of a game or a tournament.

alter table players add column if not exists away_bot boolean not null default false;
alter table players add column if not exists real_seen timestamptz;
update players set away_bot = true, auto_bot = false where id in ('mujo', 'mak', 'almir');

-- one place for the switching rules
create or replace function cc_presence(p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  -- the real person is here: become themselves (not mid-game)
  if p_id is not null then
    update players set real_seen = now() where id = lower(p_id) and away_bot;
    update players set is_bot = false
      where id = lower(p_id) and away_bot and is_bot and cc_busy(id) is null;
  end if;
  -- away for 3 minutes: back to playing as a bot (not mid-game)
  update players set is_bot = true, last_seen = now()
    where away_bot and not is_bot and (real_seen is null or real_seen < now() - interval '3 minutes')
      and cc_busy(id) is null;
end $$;

create or replace function cc_here(p_name text, p_pin text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not cc_ok(p_name, p_pin) then perform cc_presence(null); return false; end if;
  perform cc_presence(p_name);
  return true;
end $$;
grant execute on function cc_here(text, text) to anon, authenticated;

create or replace function public.cc_login(p_name text, p_pin text)
 returns json language plpgsql security definer set search_path to 'public' as $function$
declare r players;
begin
  select * into r from players where id = lower(p_name);
  if not found then return json_build_object('error', 'notfound'); end if;
  if r.pin <> p_pin then return json_build_object('error', 'pin'); end if;
  update players set last_login = now(), is_bot = case when auto_bot then false else is_bot end, auto_bot = false where id = r.id;
  perform cc_presence(r.id);
  return json_build_object('name', r.name, 'solved', r.solved, 'mem', r.mem, 'coord', r.coord, 'game', r.game,
    'pscores', r.pscores, 'learned', r.learned);
end $function$;

create or replace function public.cc_seen(p_name text, p_pin text)
 returns boolean language plpgsql security definer set search_path to 'public' as $function$
declare prev timestamptz; gap int;
begin
  select last_seen into prev from players where id = lower(p_name) and pin = p_pin for update;
  if not found then return false; end if;
  update players set last_seen = now(), is_bot = case when auto_bot then false else is_bot end, auto_bot = false where id = lower(p_name);
  perform cc_presence(p_name);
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
end $function$;

create or replace function public.cc_visit(p_name text, p_pin text)
 returns boolean language plpgsql security definer set search_path to 'public' as $function$
declare o players;
begin
  select * into o from players where id = lower(p_name) and pin = p_pin;
  if not found then return false; end if;
  update players set last_seen = now() where id = o.id;
  perform cc_presence(o.id);
  if not exists (select 1 from events where player = o.id and kind = 'visit' and at > now() - interval '30 minutes') then
    insert into events (player, kind, points) values (o.id, 'visit', 0);
  end if;
  return true;
end $function$;
