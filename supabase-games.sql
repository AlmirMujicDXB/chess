-- Live games between students: run once in Supabase → SQL Editor (after supabase-setup.sql).
-- Everyone can read who is online and the games. All changes go through these functions,
-- which check the player's PIN. Online = the player's Play page pinged in the last 45 seconds.

alter table public.players add column if not exists last_seen timestamptz;
grant select (last_seen) on public.players to anon, authenticated;

create table if not exists public.games (
  id         bigint generated always as identity primary key,
  white      text not null references public.players(id) on delete cascade,
  black      text not null references public.players(id) on delete cascade,
  challenger text not null,
  status     text not null default 'invited',   -- invited, active, declined, cancelled, finished
  fen        text not null default 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
  moves      text[] not null default '{}',
  result     text,                               -- '1-0', '0-1', '1/2-1/2'
  reason     text,                               -- checkmate, stalemate, resigned, left, draw
  created    timestamptz not null default now(),
  updated    timestamptz not null default now()
);
alter table public.games enable row level security;
drop policy if exists "games are public" on public.games;
create policy "games are public" on public.games for select using (true);
revoke all on public.games from anon, authenticated;
grant select on public.games to anon, authenticated;
create index if not exists games_white on public.games (white);
create index if not exists games_black on public.games (black);

-- helper: true when name + PIN hash match a player
create or replace function public.cc_ok(p_name text, p_pin text)
returns boolean language sql security definer set search_path = public stable as $$
  select exists (select 1 from players where id = lower(p_name) and pin = p_pin);
$$;
revoke all on function public.cc_ok(text, text) from public, anon, authenticated;

create or replace function public.cc_seen(p_name text, p_pin text)
returns boolean language plpgsql security definer set search_path = public as $$
begin
  update players set last_seen = now() where id = lower(p_name) and pin = p_pin;
  return found;
end $$;

create or replace function public.cc_challenge(p_name text, p_pin text, p_opp text)
returns bigint language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); opp text := lower(p_opp); gid bigint;
begin
  if not cc_ok(p_name, p_pin) or me = opp then return null; end if;
  if not exists (select 1 from players where id = opp) then return null; end if;
  -- one open invite or game between the same two players at a time
  select id into gid from games where status in ('invited', 'active')
    and ((white = me and black = opp) or (white = opp and black = me)) limit 1;
  if gid is not null then return gid; end if;
  if random() < 0.5 then
    insert into games (white, black, challenger) values (me, opp, me) returning id into gid;
  else
    insert into games (white, black, challenger) values (opp, me, me) returning id into gid;
  end if;
  return gid;
end $$;

-- accept / decline (the invited player) or cancel (the challenger)
create or replace function public.cc_respond(p_name text, p_pin text, p_game bigint, p_answer text)
returns boolean language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); g games;
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  select * into g from games where id = p_game;
  if not found or g.status <> 'invited' or me not in (g.white, g.black) then return false; end if;
  if p_answer = 'cancel' and me = g.challenger then
    update games set status = 'cancelled', updated = now() where id = p_game;
  elsif p_answer in ('accept', 'decline') and me <> g.challenger then
    update games set status = case when p_answer = 'accept' then 'active' else 'declined' end, updated = now() where id = p_game;
  else return false; end if;
  return true;
end $$;

-- play a move: the browser checks it is legal and sends the new position
create or replace function public.cc_move(p_name text, p_pin text, p_game bigint, p_ply int, p_move text, p_fen text, p_result text, p_reason text)
returns boolean language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); g games; n int;
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  select * into g from games where id = p_game for update;
  if not found or g.status <> 'active' then return false; end if;
  n := coalesce(array_length(g.moves, 1), 0);
  if p_ply <> n then return false; end if;                                   -- someone already moved
  if (n % 2 = 0 and me <> g.white) or (n % 2 = 1 and me <> g.black) then return false; end if;
  if p_move !~ '^[a-h][1-8][a-h][1-8][qrbn]?$' or length(p_fen) > 100 then return false; end if;
  update games set moves = moves || p_move, fen = p_fen, updated = now(),
    status = case when p_result in ('1-0', '0-1', '1/2-1/2') then 'finished' else 'active' end,
    result = case when p_result in ('1-0', '0-1', '1/2-1/2') then p_result end,
    reason = case when p_result in ('1-0', '0-1', '1/2-1/2') then left(p_reason, 20) end
  where id = p_game;
  return true;
end $$;

-- resign, or claim the win when the opponent has left (not seen for 2 minutes)
create or replace function public.cc_end(p_name text, p_pin text, p_game bigint, p_how text)
returns boolean language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); g games; opp text; seen timestamptz;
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
  else return false; end if;
  return true;
end $$;

revoke all on function public.cc_seen(text, text) from public;
revoke all on function public.cc_challenge(text, text, text) from public;
revoke all on function public.cc_respond(text, text, bigint, text) from public;
revoke all on function public.cc_move(text, text, bigint, int, text, text, text, text) from public;
revoke all on function public.cc_end(text, text, bigint, text) from public;
grant execute on function public.cc_seen(text, text) to anon, authenticated;
grant execute on function public.cc_challenge(text, text, text) to anon, authenticated;
grant execute on function public.cc_respond(text, text, bigint, text) to anon, authenticated;
grant execute on function public.cc_move(text, text, bigint, int, text, text, text, text) to anon, authenticated;
grant execute on function public.cc_end(text, text, bigint, text) to anon, authenticated;
