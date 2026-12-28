-- Update 40: the buddy is every player's picture. pet_lv is the buddy level others see (kept up to date by the player's own homepage).
alter table players add column if not exists pet_lv int not null default 1;
grant select (pet_lv) on players to anon, authenticated;
create or replace function cc_pet_lv(p_name text, p_pin text, p_lv int) returns boolean
language plpgsql security definer set search_path = public as $$
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  update players set pet_lv = greatest(1, least(100, p_lv)) where id = lower(p_name);
  return true;
end $$;
grant execute on function cc_pet_lv(text, text, int) to anon, authenticated;
do $$ declare src text; begin
  src := pg_get_functiondef('public.cc_coach(text)'::regprocedure);
  if position('pet_char' in src) = 0 then
    src := replace(src, '''last_login'', last_login)', '''last_login'', last_login, ''pet_char'', pet_char, ''pet_color'', pet_color, ''pet_equip'', pet_equip, ''pet_lv'', pet_lv)');
    execute src;
  end if;
end $$;
