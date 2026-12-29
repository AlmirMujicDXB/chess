-- Update 48 (29 Dec 2026): 💎 Diamonds pay for buddy battles (replaces the 50-coin stake of update 47).
--   Earn: 💎 1 for every finished chess game you played (at least 2 moves; win, lose or draw).
--   Spend: 💎 1 to join a buddy battle (challenger when sending, opponent when accepting).
--   Battles never pay out. A declined or cancelled challenge gives the challenger's diamond back.
alter table players add column if not exists dia_spent int not null default 0;

create or replace function cc_diamonds(p_id text) returns int
language sql stable security definer set search_path = public as $$
  select (select count(*) from games g where g.status = 'finished' and coalesce(array_length(g.moves, 1), 0) >= 2
            and lower(p_id) in (g.white, g.black))::int
       - coalesce((select dia_spent from players where id = lower(p_id)), 0)
$$;
grant execute on function cc_diamonds(text) to anon, authenticated;

create or replace function cc_arena_start(p_name text, p_pin text, p_opp text, p_live boolean, p_points numeric default 0) returns bigint
language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); op text := lower(p_opp); sa jsonb; sb jsonb; nid bigint; old record;
begin
  if not cc_ok(p_name, p_pin) or me = op or not coalesce(p_live, false) then return null; end if;
  if not exists (select 1 from players where id = op and approved and not coalesce(hidden, false) and not coalesce(retired, false)
                 and last_seen > now() - interval '3 minutes' and not coalesce(is_bot, false)) then return null; end if;
  perform 1 from players where id = me for update;
  for old in select id, stake from cc_arena where a = me and status = 'invite' loop  -- unanswered earlier challenge: diamond back
    update cc_arena set status = 'cancelled', updated = now() where id = old.id;
    update players set dia_spent = dia_spent - old.stake where id = me;
  end loop;
  if cc_diamonds(me) < 1 then return -3; end if;  -- no diamond: play a chess game first
  sa := cc_pet_stats(me); sb := cc_pet_stats(op);
  insert into cc_arena (a, b, mode, status, turn, hp_a, hp_b, sa, sb, stake)
  values (me, op, 'live', 'invite', me, (sa ->> 'hp')::int, (sb ->> 'hp')::int, sa, sb, 1)
  returning id into nid;
  update players set dia_spent = dia_spent + 1 where id = me;
  return nid;
end $$;

create or replace function cc_arena_answer(p_name text, p_pin text, p_id bigint, p_accept boolean, p_points numeric default 0) returns text
language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); r cc_arena;
begin
  if not cc_ok(p_name, p_pin) then return 'auth'; end if;
  select * into r from cc_arena where id = p_id and b = me and status = 'invite' for update;
  if not found or r.created < now() - interval '3 minutes' then return 'expired'; end if;
  if not p_accept then
    update cc_arena set status = 'declined', updated = now() where id = p_id;
    update players set dia_spent = dia_spent - r.stake where id = r.a;
    return 'declined';
  end if;
  perform 1 from players where id = me for update;
  if cc_diamonds(me) < r.stake then return 'diamonds'; end if;
  update players set dia_spent = dia_spent + r.stake where id = me;
  update cc_arena set status = 'active', updated = now(), sb = cc_pet_stats(me), hp_b = (cc_pet_stats(me) ->> 'hp')::int where id = p_id;
  return 'ok';
end $$;

create or replace function cc_arena_cancel(p_name text, p_pin text, p_id bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); r cc_arena;
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  select * into r from cc_arena where id = p_id and me in (a, b) for update;
  if not found or r.status not in ('invite', 'active') then return false; end if;
  if r.status = 'active' then  -- giving up: the other player wins (no prize)
    update cc_arena set status = 'done', winner = case when me = r.a then r.b else r.a end, updated = now() where id = p_id;
  else                         -- challenge withdrawn before it started: diamond back
    update cc_arena set status = 'cancelled', updated = now() where id = p_id;
    update players set dia_spent = dia_spent - r.stake where id = r.a;
  end if;
  return true;
end $$;

-- battles pay nothing: remove the pot payout added in update 47
do $$ declare src text; begin
  src := pg_get_functiondef('public.cc_arena_roll(text,text,bigint)'::regprocedure);
  src := replace(src, '  if w is not null then update players set pet_spent = pet_spent - 2 * r.stake where id = w; end if;
', '');
  execute src;
end $$;
notify pgrst, 'reload schema';
