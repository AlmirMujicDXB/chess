-- Update 43 (28 Dec 2026): each buddy can carry a national flag (two-letter country code, e.g. 'ae', 'ba'), free to choose.
alter table players add column if not exists pet_flag text check (pet_flag is null or pet_flag ~ '^[a-z]{2}$');
grant select (pet_flag) on players to anon, authenticated;
create or replace function cc_pet_flag(p_name text, p_pin text, p_flag text) returns boolean
language plpgsql security definer set search_path = public as $$
declare f text := nullif(lower(trim(coalesce(p_flag, ''))), '');
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  if f is not null and f !~ '^[a-z]{2}$' then return false; end if;
  update players set pet_flag = f where id = lower(p_name);
  return true;
end $$;
grant execute on function cc_pet_flag(text, text, text) to anon, authenticated;
do $$ declare src text; begin
  src := pg_get_functiondef('public.cc_coach(text)'::regprocedure);
  if position('pet_flag' in src) = 0 then
    src := replace(src, '''pet_lv'', pet_lv)', '''pet_lv'', pet_lv, ''pet_flag'', pet_flag)');
    execute src;
  end if;
end $$;
notify pgrst, 'reload schema';
