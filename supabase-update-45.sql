-- Update 45 (29 Dec 2026): Battle Arena. Buddies fight with Attack / Defence from the items they wear.
-- Each attack: attacker rolls 2 dice -> A = ATK x (sum); defender rolls 2 dice -> D = DEF x (sum);
-- damage = round(A * A / (A + D)) (always at least 1). All dice are rolled here on the server.

-- Strength of a buddy, from its equipped items (prices come from pet_shop, so nobody can fake them)
create or replace function cc_pet_stats(p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
  with p as (select * from players where id = lower(p_id)),
  it as (
    select s.slot, s.price from p, jsonb_each_text(coalesce(p.pet_equip, '{}'::jsonb)) e(slot, item)
    join pet_shop s on s.id = e.item and s.slot = e.slot
    where e.item = any (p.pet_items)
  )
  select jsonb_build_object(
    'atk', 12 + coalesce((select sum(case when slot = 'hand' then round(3 * ln(price / 50.0 + 1)) + 2
                                         when slot = 'aura' then round(1.5 * ln(price / 50.0 + 1)) + 1 else 0 end) from it), 0)::int,
    'def', 8 + coalesce((select sum(case when slot in ('head', 'eyes', 'neck', 'back') then round(2.4 * ln(price / 50.0 + 1)) + 2
                                        when slot = 'aura' then round(1.5 * ln(price / 50.0 + 1)) + 1 else 0 end) from it), 0)::int,
    'hp', 200 + 3 * coalesce((select pet_lv from p), 1),
    'name', (select name from p), 'char', (select pet_char from p), 'color', (select pet_color from p),
    'equip', (select pet_equip from p), 'lv', (select pet_lv from p), 'flag', (select pet_flag from p))
$$;
grant execute on function cc_pet_stats(text) to anon, authenticated;

create table if not exists cc_arena (
  id bigserial primary key,
  a text not null, b text not null,
  mode text not null default 'ai' check (mode in ('ai', 'live')),
  status text not null default 'active' check (status in ('invite', 'active', 'done', 'declined', 'cancelled')),
  turn text, hp_a int, hp_b int, sa jsonb, sb jsonb,
  log jsonb not null default '[]'::jsonb,
  winner text,
  created timestamptz not null default now(), updated timestamptz not null default now()
);
create index if not exists cc_arena_b on cc_arena (b, status);
create index if not exists cc_arena_a on cc_arena (a, status);
alter table cc_arena enable row level security;
drop policy if exists arena_read on cc_arena;
create policy arena_read on cc_arena for select using (true);
grant select on cc_arena to anon, authenticated;

-- start a battle: live = invite a player who is online; otherwise their buddy is controlled by the computer
create or replace function cc_arena_start(p_name text, p_pin text, p_opp text, p_live boolean) returns bigint
language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); op text := lower(p_opp); sa jsonb; sb jsonb; nid bigint;
begin
  if not cc_ok(p_name, p_pin) or me = op then return null; end if;
  if not exists (select 1 from players where id = op and approved and not coalesce(hidden, false) and not coalesce(retired, false)) then return null; end if;
  update cc_arena set status = 'cancelled', updated = now() where a = me and status in ('invite', 'active');
  sa := cc_pet_stats(me); sb := cc_pet_stats(op);
  insert into cc_arena (a, b, mode, status, turn, hp_a, hp_b, sa, sb)
  values (me, op, case when p_live then 'live' else 'ai' end, case when p_live then 'invite' else 'active' end, me,
          (sa ->> 'hp')::int, (sb ->> 'hp')::int, sa, sb)
  returning id into nid;
  return nid;
end $$;

create or replace function cc_arena_answer(p_name text, p_pin text, p_id bigint, p_accept boolean) returns boolean
language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name);
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  update cc_arena set status = case when p_accept then 'active' else 'declined' end, updated = now(),
    sb = cc_pet_stats(me), hp_b = (cc_pet_stats(me) ->> 'hp')::int
  where id = p_id and b = me and status = 'invite' and created > now() - interval '3 minutes';
  return found;
end $$;

create or replace function cc_arena_cancel(p_name text, p_pin text, p_id bigint) returns boolean
language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); r cc_arena;
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  select * into r from cc_arena where id = p_id and me in (a, b) for update;
  if not found or r.status not in ('invite', 'active') then return false; end if;
  if r.status = 'active' then  -- leaving a running battle counts as a loss
    update cc_arena set status = 'done', winner = case when me = r.a then r.b else r.a end, updated = now() where id = p_id;
  else
    update cc_arena set status = 'cancelled', updated = now() where id = p_id;
  end if;
  return true;
end $$;

-- one attack. The player whose turn it is attacks. The computer's turn (or a live opponent who has been away
-- for 40 seconds) is played by the server when the other player asks for it.
create or replace function cc_arena_roll(p_name text, p_pin text, p_id bigint) returns jsonb
language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); r cc_arena; atk_side text; att jsonb; dfn jsonb;
  d1 int; d2 int; e1 int; e2 int; av int; dv int; dmg int; ha int; hb int; w text; entry jsonb;
begin
  if not cc_ok(p_name, p_pin) then return null; end if;
  select * into r from cc_arena where id = p_id and me in (a, b) for update;
  if not found or r.status <> 'active' then return null; end if;
  if r.turn <> me and not (r.mode = 'ai' or r.updated < now() - interval '40 seconds') then return null; end if;
  if r.turn = r.a then atk_side := 'a'; att := r.sa; dfn := r.sb; else atk_side := 'b'; att := r.sb; dfn := r.sa; end if;
  d1 := 1 + floor(random() * 6); d2 := 1 + floor(random() * 6); e1 := 1 + floor(random() * 6); e2 := 1 + floor(random() * 6);
  av := (att ->> 'atk')::int * (d1 + d2); dv := (dfn ->> 'def')::int * (e1 + e2);
  dmg := greatest(1, round(av::numeric * av / greatest(1, av + dv)));
  ha := r.hp_a; hb := r.hp_b;
  if atk_side = 'a' then hb := greatest(0, hb - dmg); else ha := greatest(0, ha - dmg); end if;
  w := case when hb = 0 then r.a when ha = 0 then r.b end;
  entry := jsonb_build_object('n', jsonb_array_length(r.log) + 1, 'by', r.turn, 'd', jsonb_build_array(d1, d2), 'e', jsonb_build_array(e1, e2),
                              'A', av, 'D', dv, 'dmg', dmg, 'ha', ha, 'hb', hb);
  update cc_arena set log = log || entry, hp_a = ha, hp_b = hb, turn = case when r.turn = r.a then r.b else r.a end,
    status = case when w is null then 'active' else 'done' end, winner = w, updated = now()
  where id = p_id;
  return entry;
end $$;

grant execute on function cc_arena_start(text, text, text, boolean) to anon, authenticated;
grant execute on function cc_arena_answer(text, text, bigint, boolean) to anon, authenticated;
grant execute on function cc_arena_cancel(text, text, bigint) to anon, authenticated;
grant execute on function cc_arena_roll(text, text, bigint) to anon, authenticated;
notify pgrst, 'reload schema';

-- 29 Dec 2026: battles only against players who are online (seen in the last 3 minutes, not played by the computer)
-- and who accept the challenge. cc_arena_start refuses p_live = false.
do $$ declare src text; begin
  src := pg_get_functiondef('public.cc_arena_start(text,text,text,boolean)'::regprocedure);
  src := replace(src,
    'if not exists (select 1 from players where id = op and approved and not coalesce(hidden, false) and not coalesce(retired, false)) then return null; end if;',
    'if not coalesce(p_live, false) then return null; end if;
  if not exists (select 1 from players where id = op and approved and not coalesce(hidden, false) and not coalesce(retired, false)
                 and last_seen > now() - interval ''3 minutes'' and not coalesce(is_bot, false)) then return null; end if;');
  execute src;
end $$;
