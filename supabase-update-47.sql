-- Update 47 (29 Dec 2026): a buddy battle costs 50 coins from each player; the winner takes the 100-coin pot.
-- Coins = points - pet_spent (points are sent by the page, as for the shop). Paying adds to pet_spent,
-- the prize subtracts from it; leaderboard points never change.
-- Challenger pays when sending the challenge (refunded if it is declined or cancelled); the opponent pays on accepting.
alter table cc_arena add column if not exists stake int not null default 0;

drop function if exists cc_arena_start(text, text, text, boolean);
create or replace function cc_arena_start(p_name text, p_pin text, p_opp text, p_live boolean, p_points numeric default 0) returns bigint
language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); op text := lower(p_opp); sa jsonb; sb jsonb; nid bigint; spent int; old record;
begin
  if not cc_ok(p_name, p_pin) or me = op or not coalesce(p_live, false) then return null; end if;
  if not exists (select 1 from players where id = op and approved and not coalesce(hidden, false) and not coalesce(retired, false)
                 and last_seen > now() - interval '3 minutes' and not coalesce(is_bot, false)) then return null; end if;
  -- an earlier challenge of mine that was never answered: cancel it and give the coins back
  for old in select id, stake from cc_arena where a = me and status = 'invite' loop
    update cc_arena set status = 'cancelled', updated = now() where id = old.id;
    update players set pet_spent = pet_spent - old.stake where id = me;
  end loop;
  update cc_arena set status = 'cancelled', updated = now() where a = me and status = 'active' and mode = 'ai';
  select pet_spent into spent from players where id = me for update;
  if greatest(p_points, 0) - spent < 50 then return -2; end if;  -- not enough coins
  sa := cc_pet_stats(me); sb := cc_pet_stats(op);
  insert into cc_arena (a, b, mode, status, turn, hp_a, hp_b, sa, sb, stake)
  values (me, op, 'live', 'invite', me, (sa ->> 'hp')::int, (sb ->> 'hp')::int, sa, sb, 50)
  returning id into nid;
  update players set pet_spent = pet_spent + 50 where id = me;
  return nid;
end $$;

drop function if exists cc_arena_answer(text, text, bigint, boolean);
create or replace function cc_arena_answer(p_name text, p_pin text, p_id bigint, p_accept boolean, p_points numeric default 0) returns text
language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); r cc_arena; spent int;
begin
  if not cc_ok(p_name, p_pin) then return 'auth'; end if;
  select * into r from cc_arena where id = p_id and b = me and status = 'invite' for update;
  if not found or r.created < now() - interval '3 minutes' then return 'expired'; end if;
  if not p_accept then
    update cc_arena set status = 'declined', updated = now() where id = p_id;
    update players set pet_spent = pet_spent - r.stake where id = r.a;
    return 'declined';
  end if;
  select pet_spent into spent from players where id = me for update;
  if greatest(p_points, 0) - spent < r.stake then return 'coins'; end if;
  update players set pet_spent = pet_spent + r.stake where id = me;
  update cc_arena set status = 'active', updated = now(), sb = cc_pet_stats(me), hp_b = (cc_pet_stats(me) ->> 'hp')::int where id = p_id;
  return 'ok';
end $$;

create or replace function cc_arena_cancel(p_name text, p_pin text, p_id bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); r cc_arena; w text;
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  select * into r from cc_arena where id = p_id and me in (a, b) for update;
  if not found or r.status not in ('invite', 'active') then return false; end if;
  if r.status = 'active' then  -- giving up: the other player wins the pot
    w := case when me = r.a then r.b else r.a end;
    update cc_arena set status = 'done', winner = w, updated = now() where id = p_id;
    update players set pet_spent = pet_spent - 2 * r.stake where id = w;
  else
    update cc_arena set status = 'cancelled', updated = now() where id = p_id;
    update players set pet_spent = pet_spent - r.stake where id = r.a;
  end if;
  return true;
end $$;

-- the roll: same as before, plus the winner takes the pot
do $$ declare src text; begin
  src := pg_get_functiondef('public.cc_arena_roll(text,text,bigint)'::regprocedure);
  if position('2 * r.stake' in src) = 0 then
    src := replace(src, '  return entry;', '  if w is not null then update players set pet_spent = pet_spent - 2 * r.stake where id = w; end if;
  return entry;');
    execute src;
  end if;
end $$;

grant execute on function cc_arena_start(text, text, text, boolean, numeric) to anon, authenticated;
grant execute on function cc_arena_answer(text, text, bigint, boolean, numeric) to anon, authenticated;
notify pgrst, 'reload schema';
