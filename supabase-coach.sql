-- Coach platform: run once in Supabase → SQL Editor.
-- The coach password is checked inside the database, so it never appears in the website's code.
-- Only a bcrypt hash of it is stored, in a table the website cannot read.

create extension if not exists pgcrypto with schema extensions;

create table if not exists public.coach_settings (
  id int primary key default 1 check (id = 1),
  pass_hash text not null
);
alter table public.coach_settings enable row level security;
revoke all on public.coach_settings from anon, authenticated;

-- Set or change the password (run this line by itself in the SQL Editor, with your password;
-- don't save it in this file, because the repository is public):
--   insert into public.coach_settings (id, pass_hash) values (1, extensions.crypt('YOUR-PASSWORD', extensions.gen_salt('bf', 10)))
--   on conflict (id) do update set pass_hash = excluded.pass_hash;

-- Everything the coach page shows, including the private phone numbers. Wrong password = nothing.
create or replace function public.cc_coach(p_pass text)
returns json language plpgsql security definer set search_path = public as $$
declare h text;
begin
  select pass_hash into h from coach_settings where id = 1;
  if h is null or extensions.crypt(coalesce(p_pass, ''), h) <> h then
    perform pg_sleep(1);  -- slows down guessing
    return null;
  end if;
  return coalesce((select json_agg(json_build_object(
      'name', name, 'phone', phone, 'icon', icon, 'color', color, 'solved', solved, 'pscores', pscores, 'mem', mem,
      'coord', coord, 'game', game, 'created', created, 'updated', updated, 'last_seen', last_seen)
    order by created) from players), '[]'::json);
end $$;
revoke all on function public.cc_coach(text) from public;
grant execute on function public.cc_coach(text) to anon, authenticated;
