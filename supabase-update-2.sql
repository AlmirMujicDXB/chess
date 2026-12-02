-- Update 2: game clocks (5, 10 or 30 minutes), draw offers, and a private UAE mobile number at registration.
-- Run once in Supabase → SQL Editor, after supabase-setup.sql and supabase-games.sql.
-- The server keeps the time: each move subtracts the time since the last move from the mover's clock.

alter table public.games add column if not exists minutes int not null default 10;
alter table public.games add column if not exists white_ms int;
alter table public.games add column if not exists black_ms int;
alter table public.games add column if not exists turn_started timestamptz;
alter table public.games add column if not exists draw_offer text;     -- player id who offered a draw
alter table public.players add column if not exists phone text;        -- private: not readable from the website

-- server time, so every device shows the same clock
create or replace function public.cc_now() returns timestamptz language sql stable as $$ select now() $$;
grant execute on function public.cc_now() to anon, authenticated;

drop function if exists public.cc_challenge(text, text, text);
create or replace function public.cc_challenge(p_name text, p_pin text, p_opp text, p_minutes int)
returns bigint language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); opp text := lower(p_opp); gid bigint; mins int;
begin
  if not cc_ok(p_name, p_pin) or me = opp then return null; end if;
  if not exists (select 1 from players where id = opp) then return null; end if;
  mins := case when p_minutes in (5, 10, 30) then p_minutes else 10 end;
  select id into gid from games where status in ('invited', 'active')
    and ((white = me and black = opp) or (white = opp and black = me)) limit 1;
  if gid is not null then return gid; end if;
  if random() < 0.5 then
    insert into games (white, black, challenger, minutes) values (me, opp, me, mins) returning id into gid;
  else
    insert into games (white, black, challenger, minutes) values (opp, me, me, mins) returning id into gid;
  end if;
  return gid;
end $$;

create or replace function public.cc_respond(p_name text, p_pin text, p_game bigint, p_answer text)
returns boolean language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); g games;
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  select * into g from games where id = p_game;
  if not found or g.status <> 'invited' or me not in (g.white, g.black) then return false; end if;
  if p_answer = 'cancel' and me = g.challenger then
    update games set status = 'cancelled', updated = now() where id = p_game;
  elsif p_answer = 'accept' and me <> g.challenger then
    update games set status = 'active', updated = now(), turn_started = now(),
      white_ms = g.minutes * 60000, black_ms = g.minutes * 60000 where id = p_game;
  elsif p_answer = 'decline' and me <> g.challenger then
    update games set status = 'declined', updated = now() where id = p_game;
  else return false; end if;
  return true;
end $$;

create or replace function public.cc_move(p_name text, p_pin text, p_game bigint, p_ply int, p_move text, p_fen text, p_result text, p_reason text)
returns boolean language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); g games; n int; used int; left_ms int;
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  select * into g from games where id = p_game for update;
  if not found or g.status <> 'active' then return false; end if;
  n := coalesce(array_length(g.moves, 1), 0);
  if p_ply <> n then return false; end if;
  if (n % 2 = 0 and me <> g.white) or (n % 2 = 1 and me <> g.black) then return false; end if;
  if p_move !~ '^[a-h][1-8][a-h][1-8][qrbn]?$' or length(p_fen) > 100 then return false; end if;
  if g.white_ms is not null then
    used := (extract(epoch from (now() - g.turn_started)) * 1000)::int;
    left_ms := (case when n % 2 = 0 then g.white_ms else g.black_ms end) - used;
    if left_ms <= 0 then  -- too late: the mover lost on time
      update games set status = 'finished', reason = 'time', updated = now(),
        result = case when n % 2 = 0 then '0-1' else '1-0' end,
        white_ms = case when n % 2 = 0 then 0 else white_ms end,
        black_ms = case when n % 2 = 1 then 0 else black_ms end where id = p_game;
      return false;
    end if;
    update games set white_ms = case when n % 2 = 0 then left_ms else white_ms end,
      black_ms = case when n % 2 = 1 then left_ms else black_ms end, turn_started = now() where id = p_game;
  end if;
  update games set moves = moves || p_move, fen = p_fen, updated = now(), draw_offer = null,
    status = case when p_result in ('1-0', '0-1', '1/2-1/2') then 'finished' else 'active' end,
    result = case when p_result in ('1-0', '0-1', '1/2-1/2') then p_result end,
    reason = case when p_result in ('1-0', '0-1', '1/2-1/2') then left(p_reason, 20) end
  where id = p_game;
  return true;
end $$;

-- resign, claim the win when the opponent left, or end the game when the player to move ran out of time
create or replace function public.cc_end(p_name text, p_pin text, p_game bigint, p_how text)
returns boolean language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); g games; opp text; seen timestamptz; n int; left_ms int;
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  select * into g from games where id = p_game for update;
  if not found or g.status <> 'active' or me not in (g.white, g.black) then return false; end if;
  opp := case when me = g.white then g.black else g.white end;
  if p_how = 'resign' then
    update games set status = 'finished', reason = 'resigned', updated = now(),
      result = case when me = g.white then '0-1' else '1-0' end where id = p_game;
  elsif p_how = 'claim' then
    select last_seen into seen from players where id = opp;
    if seen is not null and seen > now() - interval '2 minutes' then return false; end if;
    update games set status = 'finished', reason = 'left', updated = now(),
      result = case when me = g.white then '1-0' else '0-1' end where id = p_game;
  elsif p_how = 'offer' then
    update games set draw_offer = me, updated = now() where id = p_game;
  elsif p_how = 'accept_draw' then
    if g.draw_offer is distinct from opp then return false; end if;
    update games set status = 'finished', result = '1/2-1/2', reason = 'agreed', draw_offer = null, updated = now() where id = p_game;
  elsif p_how = 'decline_draw' then
    if g.draw_offer is distinct from opp then return false; end if;
    update games set draw_offer = null, updated = now() where id = p_game;
  elsif p_how = 'time' then
    if g.white_ms is null then return false; end if;
    n := coalesce(array_length(g.moves, 1), 0);
    left_ms := (case when n % 2 = 0 then g.white_ms else g.black_ms end)
               - (extract(epoch from (now() - g.turn_started)) * 1000)::int;
    if left_ms > 0 then return false; end if;
    update games set status = 'finished', reason = 'time', updated = now(),
      result = case when n % 2 = 0 then '0-1' else '1-0' end,
      white_ms = case when n % 2 = 0 then 0 else white_ms end,
      black_ms = case when n % 2 = 1 then 0 else black_ms end where id = p_game;
  else return false; end if;
  return true;
end $$;

revoke all on function public.cc_challenge(text, text, text, int) from public;
grant execute on function public.cc_challenge(text, text, text, int) to anon, authenticated;

-- registration now needs a UAE mobile number (05X XXX XXXX), stored privately
drop function if exists public.cc_register(text, text, text, text);
create or replace function public.cc_register(p_name text, p_pin text, p_icon text, p_color text, p_phone text)
returns boolean language plpgsql security definer set search_path = public as $$
declare ph text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  if ph ~ '^9715[0-9]{8}$' then ph := '0' || substr(ph, 4); end if;
  if ph !~ '^05[0-9]{8}$' then raise exception 'phone'; end if;
  insert into players (id, name, pin, icon, color, phone)
  values (lower(p_name), p_name, p_pin, left(coalesce(p_icon, '♟'), 2), left(coalesce(p_color, '#1f6b45'), 9), ph);
  return true;
exception when unique_violation then
  return false;
end $$;
revoke all on function public.cc_register(text, text, text, text, text) from public;
grant execute on function public.cc_register(text, text, text, text, text) to anon, authenticated;
