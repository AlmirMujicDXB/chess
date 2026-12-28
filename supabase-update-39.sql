-- Update 39: Chess Buddy shop. Pick one of 30 characters, buy items with coins, dress the buddy up.
-- Coins = points earned - coins spent (spending never lowers leaderboard points).
alter table players add column if not exists pet_char text;
alter table players add column if not exists pet_items text[] not null default '{}';
alter table players add column if not exists pet_equip jsonb not null default '{}';
alter table players add column if not exists pet_spent int not null default 0;
grant select (pet_char, pet_items, pet_equip, pet_spent) on players to anon, authenticated;

create table if not exists pet_shop (id text primary key, slot text not null, price int not null, lvl int not null default 1);
alter table pet_shop enable row level security;
drop policy if exists pet_shop_read on pet_shop;
create policy pet_shop_read on pet_shop for select using (true);
grant select on pet_shop to anon, authenticated;
insert into pet_shop (id, slot, price, lvl) values
('cap','head',150,1),
('party','head',200,1),
('flowers','head',300,1),
('beanie','head',300,1),
('phones','head',400,1),
('cowboy','head',600,2),
('pirate','head',800,2),
('chef','head',800,2),
('wizard','head',1200,2),
('viking','head',1500,3),
('helmet','head',2000,3),
('crown','head',3000,5),
('halo','head',5000,8),
('dcrown','head',10000,12),
('glasses','eyes',150,1),
('shades','eyes',300,1),
('hearts','eyes',500,1),
('eyepatch','eyes',600,2),
('stars','eyes',800,2),
('monocle','eyes',1000,3),
('visor','eyes',2500,4),
('bowtie','neck',100,1),
('scarf','neck',200,1),
('bandana','neck',250,1),
('medal','neck',1000,2),
('chain','neck',2000,3),
('backpack','back',300,1),
('cape','back',800,1),
('hero','back',1500,2),
('fairy','back',1500,2),
('angel','back',3000,5),
('jetpack','back',4000,6),
('dragonw','back',5000,7),
('rainbow','back',9000,10),
('lolly','hand',100,1),
('balloon','hand',250,1),
('icecream','hand',300,1),
('flag','hand',400,1),
('wsword','hand',600,1),
('wand','hand',800,2),
('knightfig','hand',1500,2),
('trophy','hand',2000,3),
('ssword','hand',2500,4),
('staff','hand',3500,5),
('gsword','hand',6000,8),
('sparkle','aura',500,1),
('hearts2','aura',800,1),
('notes','aura',800,1),
('snow','aura',1200,2),
('fire','aura',3000,5),
('orbit','aura',4000,6),
('thunder','aura',5000,7),
('raura','aura',8000,10),
('park','bg',300,1),
('beach','bg',600,1),
('dunes','bg',1200,2),
('sea','bg',2000,3),
('space','bg',1500,2),
('castle','bg',2500,4),
('volcano','bg',4000,6),
('palace','bg',10000,12)
on conflict (id) do update set slot = excluded.slot, price = excluded.price, lvl = excluded.lvl;

create or replace function cc_pet_char(p text) returns text language sql immutable as $$
  select case when p in ('pawn','knight','bishop','rook','queen','king','cat','dog','dragon','cow','monkey','bunny','panda','fox','lion','tiger','bear','penguin','owl','frog','unicorn','koala','pig','chick','mouse','elephant','dino','robot','alien','ghost') then p end
$$;

-- buy an item: the price comes from the shop table; the child must have the coins and the level
create or replace function cc_pet_buy(p_name text, p_pin text, p_item text, p_points int) returns json
language plpgsql security definer set search_path = public as $$
declare it pet_shop; me players;
begin
  if not cc_ok(p_name, p_pin) then return json_build_object('error', 'auth'); end if;
  select * into it from pet_shop where id = p_item;
  if not found then return json_build_object('error', 'item'); end if;
  select * into me from players where id = lower(p_name) for update;
  if p_item = any (me.pet_items) then return json_build_object('ok', true, 'spent', me.pet_spent, 'items', me.pet_items); end if;
  if floor(greatest(p_points, 0) / 1000) + 1 < it.lvl then return json_build_object('error', 'level'); end if;
  if me.pet_spent + it.price > greatest(p_points, 0) then return json_build_object('error', 'coins'); end if;
  update players set pet_items = array_append(pet_items, p_item), pet_spent = pet_spent + it.price where id = me.id
    returning pet_spent, pet_items into me.pet_spent, me.pet_items;
  return json_build_object('ok', true, 'spent', me.pet_spent, 'items', me.pet_items);
end $$;

-- save character, name, colour and outfit (only items the child owns can be worn)
create or replace function cc_pet_save(p_name text, p_pin text, p_char text, p_pet text, p_color text, p_equip jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare me players; eq jsonb := '{}'; k text; v text;
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  select * into me from players where id = lower(p_name);
  if jsonb_typeof(p_equip) = 'object' then
    for k, v in select key, value #>> '{}' from jsonb_each(p_equip) loop
      if v = any (me.pet_items) and exists (select 1 from pet_shop where id = v and slot = k) then eq := eq || jsonb_build_object(k, v); end if;
    end loop;
  end if;
  update players set pet_char = coalesce(cc_pet_char(p_char), pet_char), pet_name = coalesce(cc_pet_clean(p_pet), pet_name),
    pet_color = coalesce(cc_pet_color(p_color), pet_color), pet_equip = case when p_equip is null then pet_equip else eq end
  where id = me.id;
  return true;
end $$;
grant execute on function cc_pet_buy(text, text, text, int), cc_pet_save(text, text, text, text, text, jsonb) to anon, authenticated;

-- registration: the character is chosen too (p_pet_color now carries the character id)
create or replace function public.cc_register(p_name text, p_pin text, p_icon text, p_color text, p_phone text, p_pet text default null, p_pet_color text default null)
 returns boolean language plpgsql security definer set search_path to 'public' as $function$
declare ph text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  if ph ~ '^9715[0-9]{8}$' then ph := '0' || substr(ph, 4); end if;
  if ph !~ '^05[0-9]{8}$' then raise exception 'phone'; end if;
  if not cc_real_name(p_name) then raise exception 'realname'; end if;
  insert into players (id, name, pin, icon, color, phone, last_login, pet_name, pet_color, pet_char)
  values (lower(p_name), p_name, p_pin, left(coalesce(p_icon, '♟'), 2), left(coalesce(p_color, '#1f6b45'), 9), ph, now(), cc_pet_clean(p_pet), cc_pet_color(p_pet_color), cc_pet_char(p_pet_color));
  return true;
exception when unique_violation then
  return false;
end $function$;
notify pgrst, 'reload schema';
