-- Update 27: hidden accounts.
-- A hidden account can log in and use every page, but nobody else can see it:
-- not on the leaderboard, online lists, live games, tournaments, activity, or the Coach's room.
-- It cannot start games or join tournaments, because those would show it to other children.
-- The account itself is created by hand in the SQL editor (its PIN is never written here):
--   insert into players (id, name, pin, icon, color, hidden) values ('<id>', '<Name>', '<pin>', '♚', '#1f6b45', true);

alter table players add column if not exists hidden boolean not null default false;

create or replace function cc_is_hidden(p_id text) returns boolean
language sql stable security definer set search_path = public as
$$ select coalesce((select hidden from players where id = lower(p_id)), false) $$;

-- read rules: rows of hidden accounts are filtered out for everyone
drop policy if exists "leaderboard is public" on players;
create policy "leaderboard is public" on players for select using (not hidden);
drop policy if exists activity_read on activity;
create policy activity_read on activity for select using (not cc_is_hidden(player));
drop policy if exists "events are public" on events;
create policy "events are public" on events for select using (not cc_is_hidden(player));
drop policy if exists extra_points_read on extra_points;
create policy extra_points_read on extra_points for select using (not cc_is_hidden(player));
drop policy if exists tp_read on tourney_players;
create policy tp_read on tourney_players for select using (not cc_is_hidden(player));
drop policy if exists bot_elo_read on bot_elo;
create policy bot_elo_read on bot_elo for select using (not cc_is_hidden(player));
drop policy if exists "games are public" on games;
create policy "games are public" on games for select using (not cc_is_hidden(white) and not cc_is_hidden(black));

-- no games with or by a hidden account
create or replace function public.cc_challenge(p_name text, p_pin text, p_opp text, p_minutes integer)
 returns bigint language plpgsql security definer set search_path to 'public' as $function$
declare me text := lower(p_name); opp text := lower(p_opp); gid bigint; mins int; bot boolean;
begin
  if not cc_ok(p_name, p_pin) or me = opp then return null; end if;
  if cc_is_hidden(me) or cc_is_hidden(opp) then return null; end if;
  select is_bot into bot from players where id = opp;
  if not found then return null; end if;
  select id into gid from games where status in ('invited', 'active')
    and ((white = me and black = opp) or (white = opp and black = me)) limit 1;
  if gid is not null then return gid; end if;
  if cc_busy(me) is not null or cc_busy(opp) is not null then return null; end if;
  mins := case when p_minutes in (5, 10, 30) then p_minutes else 10 end;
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
end $function$;

-- no tournaments for a hidden account
create or replace function public.cc_tourney_join_t(p_name text, p_pin text, p_tid bigint, p_join boolean)
 returns text language plpgsql security definer set search_path to 'public' as $function$
declare me text := lower(p_name); t tournaments; n int;
begin
  if not cc_ok(p_name, p_pin) then return 'auth'; end if;
  if cc_is_hidden(me) then return 'none'; end if;
  perform cc_tourney_tick();
  select * into t from tournaments where id = p_tid and status in ('open', 'running');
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
end $function$;

create or replace function public.cc_tourney_join(p_name text, p_pin text, p_join boolean)
 returns text language plpgsql security definer set search_path to 'public' as $function$
declare me text := lower(p_name); t tournaments; n int;
begin
  if not cc_ok(p_name, p_pin) then return 'auth'; end if;
  if cc_is_hidden(me) then return 'none'; end if;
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
end $function$;

-- not in the Coach's room student list either
create or replace function public.cc_coach(p_pass text)
 returns json language plpgsql security definer set search_path to 'public' as $function$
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
    order by created) from players where not hidden), '[]'::json);
end $function$;
