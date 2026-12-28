-- Update 38: Chess Buddy. Each player has a pet (name + colour) that grows with their points (pet.js).
alter table players add column if not exists pet_name text;
alter table players add column if not exists pet_color text;
grant select (pet_name, pet_color) on players to anon, authenticated;

create or replace function cc_pet_clean(p_pet text) returns text language sql immutable as $$
  select nullif(left(btrim(regexp_replace(regexp_replace(coalesce(p_pet, ''), '[^[:alpha:] ''-]', '', 'g'), '\s+', ' ', 'g')), 14), '')
$$;
create or replace function cc_pet_color(p_c text) returns text language sql immutable as $$
  select case when p_c in ('green','blue','purple','red','orange','pink','teal','gold') then p_c end
$$;

-- registration can include the buddy
drop function if exists public.cc_register(text, text, text, text, text);
create or replace function public.cc_register(p_name text, p_pin text, p_icon text, p_color text, p_phone text, p_pet text default null, p_pet_color text default null)
 returns boolean language plpgsql security definer set search_path to 'public' as $function$
declare ph text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  if ph ~ '^9715[0-9]{8}$' then ph := '0' || substr(ph, 4); end if;
  if ph !~ '^05[0-9]{8}$' then raise exception 'phone'; end if;
  if not cc_real_name(p_name) then raise exception 'realname'; end if;
  insert into players (id, name, pin, icon, color, phone, last_login, pet_name, pet_color)
  values (lower(p_name), p_name, p_pin, left(coalesce(p_icon, '♟'), 2), left(coalesce(p_color, '#1f6b45'), 9), ph, now(), cc_pet_clean(p_pet), cc_pet_color(p_pet_color));
  return true;
exception when unique_violation then
  return false;
end $function$;
grant execute on function public.cc_register(text, text, text, text, text, text, text) to anon, authenticated;

-- name or recolour the buddy later
create or replace function cc_pet(p_name text, p_pin text, p_pet text, p_color text) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  update players set pet_name = coalesce(cc_pet_clean(p_pet), pet_name), pet_color = coalesce(cc_pet_color(p_color), pet_color) where id = lower(p_name);
  return true;
end $$;
grant execute on function cc_pet(text, text, text, text) to anon, authenticated;
