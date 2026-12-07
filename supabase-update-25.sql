-- Update 25: small points for the Practice room (first drill, opening, ladder step, daily challenge, guesses, blindfold).
-- One row per child and key; the server caps each kind so practice can't be farmed.
create table if not exists public.extra_points (
  player text not null,
  key    text not null,
  pts    int  not null,
  at     timestamptz not null default now(),
  primary key (player, key)
);
alter table public.extra_points enable row level security;
drop policy if exists extra_points_read on public.extra_points;
create policy extra_points_read on public.extra_points for select using (true);
grant select on public.extra_points to anon, authenticated;

create or replace function public.cc_extra(p_name text, p_pin text, p_key text, p_pts int) returns int
language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); kind text := split_part(p_key, ':', 1); cap int; v int;
begin
  if not cc_ok(p_name, p_pin) or p_pts is null or p_pts <= 0 or length(p_key) > 80 then return 0; end if;
  cap := case kind when 'drill' then 20 when 'opening' then 20 when 'ladder' then 30 when 'daily' then 30
                   when 'guess' then 30 when 'blind' then 20 when 'mistake' then 10 else 0 end;
  if cap = 0 then return 0; end if;
  -- daily and blindfold keys must be for today (Dubai)
  if kind in ('daily', 'blind') and split_part(p_key, ':', 2) <> to_char(now() at time zone 'Asia/Dubai', 'YYYY-MM-DD') then return 0; end if;
  v := least(p_pts, cap);
  insert into extra_points (player, key, pts) values (me, p_key, v)
  on conflict (player, key) do update set pts = greatest(extra_points.pts, excluded.pts),
    at = case when excluded.pts > extra_points.pts then now() else extra_points.at end;
  return v;
end $$;
grant execute on function public.cc_extra(text, text, text, int) to anon, authenticated;
select 'ok' as update_25;
