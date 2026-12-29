-- Update 46 (29 Dec 2026): stronger buddy stats.
-- Every item gives power (v = ln(price/50 + 1)):
--   hand: Attack 4v+3 | head, eyes, neck, back: Defence 3v+2 | magic (aura): Attack 2v+2 and Defence 2v+2
--   places (bg): Energy 10v+10 | rides: Attack 1.5v+1 and Energy 8v+8 | homes: Defence 1.5v+1 and Energy 14v+15
-- Training Gym: buy levels 0-20 of Power (+4 Attack), Armour (+4 Defence) and Heart (+25 Life; shown as Life since 29 Dec) with coins.
--   Cost of the next level = 150 x (level+1)^1.6, rounded to 50. Coins spent go into pet_spent (points never go down).
-- Base: Attack 12, Defence 8, Energy 200 + 3 x buddy level.
alter table players add column if not exists pet_train jsonb not null default '{}'::jsonb;
grant select (pet_train) on players to anon, authenticated;

create or replace function cc_train_cost(p_level int) returns int language sql immutable as $$
  select (round(150 * power(p_level + 1, 1.6) / 50) * 50)::int
$$;

create or replace function cc_pet_stats(p_id text) returns jsonb
language sql stable security definer set search_path = public as $$
  with p as (select * from players where id = lower(p_id)),
  it as (
    select s.slot, ln(s.price / 50.0 + 1) v from p, jsonb_each_text(coalesce(p.pet_equip, '{}'::jsonb)) e(slot, item)
    join pet_shop s on s.id = e.item and s.slot = e.slot
    where e.item = any (p.pet_items)
  ),
  t as (select coalesce((pet_train ->> 'atk')::int, 0) ta, coalesce((pet_train ->> 'def')::int, 0) td, coalesce((pet_train ->> 'en')::int, 0) te from p)
  select jsonb_build_object(
    'atk', 12 + (select 4 * ta from t) + coalesce((select sum(case slot when 'hand' then round(4 * v) + 3 when 'aura' then round(2 * v) + 2
                                                                   when 'ride' then round(1.5 * v) + 1 else 0 end) from it), 0)::int,
    'def', 8 + (select 4 * td from t) + coalesce((select sum(case when slot in ('head', 'eyes', 'neck', 'back') then round(3 * v) + 2
                                                                  when slot = 'aura' then round(2 * v) + 2 when slot = 'home' then round(1.5 * v) + 1 else 0 end) from it), 0)::int,
    'hp', 200 + 3 * coalesce((select pet_lv from p), 1) + (select 25 * te from t)
          + coalesce((select sum(case slot when 'bg' then round(10 * v) + 10 when 'ride' then round(8 * v) + 8 when 'home' then round(14 * v) + 15 else 0 end) from it), 0)::int,
    'name', (select name from p), 'char', (select pet_char from p), 'color', (select pet_color from p),
    'equip', (select pet_equip from p), 'lv', (select pet_lv from p), 'flag', (select pet_flag from p))
$$;

-- buy one training level: p_stat is 'atk', 'def' or 'en'
create or replace function cc_pet_train(p_name text, p_pin text, p_stat text, p_points numeric) returns json
language plpgsql security definer set search_path = public as $$
declare me players; cur int; cost int;
begin
  if not cc_ok(p_name, p_pin) then return json_build_object('error', 'auth'); end if;
  if p_stat not in ('atk', 'def', 'en') then return json_build_object('error', 'stat'); end if;
  select * into me from players where id = lower(p_name) for update;
  cur := coalesce((me.pet_train ->> p_stat)::int, 0);
  if cur >= 20 then return json_build_object('error', 'max'); end if;
  cost := cc_train_cost(cur);
  if me.pet_spent + cost > greatest(p_points, 0) then return json_build_object('error', 'coins'); end if;
  update players set pet_train = coalesce(pet_train, '{}'::jsonb) || jsonb_build_object(p_stat, cur + 1), pet_spent = pet_spent + cost
  where id = me.id returning pet_spent, pet_train into me.pet_spent, me.pet_train;
  return json_build_object('ok', true, 'spent', me.pet_spent, 'train', me.pet_train);
end $$;
grant execute on function cc_pet_train(text, text, text, numeric) to anon, authenticated;
notify pgrst, 'reload schema';
-- roadbike valued as a 30,000-coin item for stats (still cannot be bought: level 9999)
update pet_shop set price = 30000 where id = 'roadbike' and lvl = 9999;
