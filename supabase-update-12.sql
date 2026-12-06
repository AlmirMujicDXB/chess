-- Update 12: time on the platform (for the Coach's room) + max 5 draw offers per player per game.
-- Run once in Supabase → SQL Editor.

-- 1) Seconds spent on the site per child per Dubai day.
--    Pages send a "still here" signal every 15–30 s while the site is on screen;
--    the gap since the previous signal is added (gaps over 75 s are not counted: the child was away).
create table if not exists public.activity (
  player  text not null,
  day     date not null,
  seconds int  not null default 0,
  primary key (player, day)
);
alter table public.activity enable row level security;
drop policy if exists activity_read on public.activity;
create policy activity_read on public.activity for select using (true);
grant select on public.activity to anon, authenticated;

create or replace function public.cc_seen(p_name text, p_pin text)
returns boolean language plpgsql security definer set search_path = public as $$
declare prev timestamptz; gap int;
begin
  select last_seen into prev from players where id = lower(p_name) and pin = p_pin for update;
  if not found then return false; end if;
  update players set last_seen = now() where id = lower(p_name);
  if prev is not null then
    gap := floor(extract(epoch from (now() - prev)))::int;
    if gap > 0 and gap <= 75 then
      insert into activity (player, day, seconds)
      values (lower(p_name), (now() at time zone 'Asia/Dubai')::date, gap)
      on conflict (player, day) do update set seconds = activity.seconds + excluded.seconds;
    end if;
  end if;
  return true;
end $$;
revoke all on function public.cc_seen(text, text) from public;
grant execute on function public.cc_seen(text, text) to anon, authenticated;

-- 2) Draw offers: each player may offer a draw at most 5 times in one game.
alter table public.games add column if not exists draw_offers_w int not null default 0;
alter table public.games add column if not exists draw_offers_b int not null default 0;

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
    if g.draw_offer is not null then return false; end if;
    if (me = g.white and g.draw_offers_w >= 5) or (me = g.black and g.draw_offers_b >= 5) then return false; end if;
    update games set draw_offer = me, updated = now(),
      draw_offers_w = g.draw_offers_w + (case when me = g.white then 1 else 0 end),
      draw_offers_b = g.draw_offers_b + (case when me = g.black then 1 else 0 end)
    where id = p_game;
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
revoke all on function public.cc_end(text, text, bigint, text) from public;
grant execute on function public.cc_end(text, text, bigint, text) to anon, authenticated;
