-- Update 20: more than one tournament can be open at once (Sunday's + extra ones).
-- Join or leave a specific tournament. Run once in Supabase → SQL Editor.
create or replace function public.cc_tourney_join_t(p_name text, p_pin text, p_tid bigint, p_join boolean) returns text
language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); t tournaments; n int;
begin
  if not cc_ok(p_name, p_pin) then return 'auth'; end if;
  perform cc_tourney_tick();
  select * into t from tournaments where id = p_tid and status in ('open', 'running');
  if not found then return 'none'; end if;
  if t.status = 'running' then
    if p_join and exists (select 1 from tourney_players where tid = t.id and player = me) then
      update tourney_players set withdrawn = false where tid = t.id and player = me;
      return 'back';
    end if;
    return 'started';
  end if;
  if not p_join then delete from tourney_players where tid = t.id and player = me; return 'left'; end if;
  select count(*) into n from tourney_players where tid = t.id;
  if n >= t.max_players then return 'full'; end if;
  insert into tourney_players (tid, player) values (t.id, me) on conflict do nothing;
  return 'joined';
end $$;
grant execute on function public.cc_tourney_join_t(text, text, bigint, boolean) to anon, authenticated;
select 'ok' as update_20;
