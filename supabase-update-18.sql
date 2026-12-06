-- Update 18: one game at a time, and tournament time is tournament only.
-- * A player who is in a game cannot be challenged and cannot start or accept another game.
-- * While a Sunday tournament is running, its players can only play their tournament games
--   (no friend challenges sent or accepted until the tournament is over).
-- Run once in Supabase → SQL Editor.

-- why a player cannot start a new game right now: 'tournament', 'playing' or null (free)
create or replace function public.cc_busy(p_id text) returns text
language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from tourney_players tp join tournaments t on t.id = tp.tid
                 where t.status = 'running' and tp.player = lower(p_id)) then 'tournament'
    when exists (select 1 from games where status = 'active' and lower(p_id) in (white, black)) then 'playing'
  end
$$;
grant execute on function public.cc_busy(text) to anon, authenticated;

create or replace function public.cc_challenge(p_name text, p_pin text, p_opp text, p_minutes int)
returns bigint language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); opp text := lower(p_opp); gid bigint; mins int; bot boolean;
begin
  if not cc_ok(p_name, p_pin) or me = opp then return null; end if;
  select is_bot into bot from players where id = opp;
  if not found then return null; end if;
  -- the same two players already have a game: give that one back
  select id into gid from games where status in ('invited', 'active')
    and ((white = me and black = opp) or (white = opp and black = me)) limit 1;
  if gid is not null then return gid; end if;
  -- one game at a time; tournament players only play their tournament games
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
end $$;

create or replace function public.cc_respond(p_name text, p_pin text, p_game bigint, p_answer text)
returns boolean language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); g games;
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  select * into g from games where id = p_game for update;
  if not found or g.status <> 'invited' or me not in (g.white, g.black) then return false; end if;
  if p_answer = 'cancel' and me = g.challenger then
    update games set status = 'cancelled', updated = now() where id = p_game;
  elsif p_answer = 'accept' and me <> g.challenger then
    if cc_busy(g.white) is not null or cc_busy(g.black) is not null then return false; end if;
    update games set status = 'active', updated = now(), turn_started = now(),
      white_ms = g.minutes * 60000, black_ms = g.minutes * 60000 where id = p_game;
    -- other open invitations of these two players are no longer valid
    update games set status = 'cancelled', updated = now()
    where status = 'invited' and id <> p_game and (white in (g.white, g.black) or black in (g.white, g.black));
  elsif p_answer = 'decline' and me <> g.challenger then
    update games set status = 'declined', updated = now() where id = p_game;
  else return false; end if;
  return true;
end $$;

-- when a tournament round starts, open friend invitations of its players are cancelled
create or replace function public.cc_tourney_cancel_invites() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if new.status = 'running' then
    update games g set status = 'cancelled', updated = now()
    where g.status = 'invited'
      and exists (select 1 from tourney_players tp where tp.tid = new.id and tp.player in (g.white, g.black));
  end if;
  return new;
end $$;
drop trigger if exists tourney_cancel_invites on public.tournaments;
create trigger tourney_cancel_invites after update of status on public.tournaments
for each row when (new.status = 'running' and old.status is distinct from 'running')
execute function public.cc_tourney_cancel_invites();

select 'ok' as update_18;
