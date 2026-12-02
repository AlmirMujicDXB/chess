-- Update 7: count visits. Every time a logged-in student opens the site, one 'visit' is logged
-- (opening more pages within 30 minutes counts as the same visit). Run once in Supabase → SQL Editor.
create or replace function public.cc_visit(p_name text, p_pin text)
returns boolean language plpgsql security definer set search_path = public as $$
declare o players;
begin
  select * into o from players where id = lower(p_name) and pin = p_pin;
  if not found then return false; end if;
  update players set last_seen = now() where id = o.id;
  if not exists (select 1 from events where player = o.id and kind = 'visit' and at > now() - interval '30 minutes') then
    insert into events (player, kind, points) values (o.id, 'visit', 0);
  end if;
  return true;
end $$;
revoke all on function public.cc_visit(text, text) from public;
grant execute on function public.cc_visit(text, text) to anon, authenticated;
create index if not exists events_kind_at on public.events (kind, at);
