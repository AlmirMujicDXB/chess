-- Update 37: new players wait for the coach. They can register, but cannot log in or be seen
-- until the coach presses Accept in the Coach's room (Decline removes the waiting registration).
alter table players add column if not exists approved boolean not null default true;
alter table players alter column approved set default false;
drop policy if exists "leaderboard is public" on players;
create policy "leaderboard is public" on players for select using (not hidden and not retired and approved);
create or replace function public.cc_ok(p_name text, p_pin text) returns boolean language sql stable security definer set search_path to 'public' as $$
  select exists (select 1 from players where id = lower(p_name) and pin = p_pin and approved);
$$;
do $$ declare src text; begin
  src := pg_get_functiondef('public.cc_login(text,text)'::regprocedure);
  if position('pending' in src) = 0 then
    src := replace(src, 'if r.pin <> p_pin then return json_build_object(''error'', ''pin''); end if;',
                        'if r.pin <> p_pin then return json_build_object(''error'', ''pin''); end if;
  if not r.approved then return json_build_object(''error'', ''pending''); end if;');
    execute src;
  end if;
  src := pg_get_functiondef('public.cc_seen(text,text)'::regprocedure);
  src := replace(src, 'where id = lower(p_name) and pin = p_pin for update;', 'where id = lower(p_name) and pin = p_pin and approved for update;');
  execute src;
  src := pg_get_functiondef('public.cc_visit(text,text)'::regprocedure);
  src := replace(src, 'where id = lower(p_name) and pin = p_pin;', 'where id = lower(p_name) and pin = p_pin and approved;');
  execute src;
  src := pg_get_functiondef('public.cc_coach(text)'::regprocedure);
  src := replace(src, 'from players where not hidden and not retired)', 'from players where not hidden and not retired and approved)');
  execute src;
end $$;
create or replace function cc_coach_ok(p_pass text) returns boolean language plpgsql security definer set search_path = public as $$
declare h text;
begin
  select pass_hash into h from coach_settings where id = 1;
  if h is null or extensions.crypt(coalesce(p_pass, ''), h) <> h then perform pg_sleep(1); return false; end if;
  return true;
end $$;
revoke execute on function cc_coach_ok(text) from public, anon, authenticated;
create or replace function cc_coach_pending(p_pass text) returns json language plpgsql security definer set search_path = public as $$
begin
  if not cc_coach_ok(p_pass) then return null; end if;
  return coalesce((select json_agg(json_build_object('id', id, 'name', name, 'phone', phone, 'icon', icon, 'color', color, 'created', created) order by created)
                   from players where not approved), '[]'::json);
end $$;
create or replace function cc_coach_approve(p_pass text, p_id text, p_accept boolean) returns text language plpgsql security definer set search_path = public as $$
begin
  if not cc_coach_ok(p_pass) then return 'auth'; end if;
  if not exists (select 1 from players where id = lower(p_id) and not approved) then return 'none'; end if;
  if p_accept then update players set approved = true, last_login = null where id = lower(p_id); return 'accepted'; end if;
  delete from players where id = lower(p_id) and not approved;
  return 'declined';
end $$;
grant execute on function cc_coach_pending(text), cc_coach_approve(text, text, boolean) to anon, authenticated;
