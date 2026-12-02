-- Update 6: a log of when points were earned, for the Today / This week leaderboard. Run once in Supabase → SQL Editor.
create table if not exists public.events (
  id     bigint generated always as identity primary key,
  player text not null references public.players(id) on delete cascade,
  kind   text not null,            -- puzzle, lesson, memory, race
  ref    text,
  points int not null,
  at     timestamptz not null default now()
);
create index if not exists events_at on public.events (at);
alter table public.events enable row level security;
drop policy if exists "events are public" on public.events;
create policy "events are public" on public.events for select using (true);
revoke all on public.events from anon, authenticated;
grant select (player, kind, points, at) on public.events to anon, authenticated;

-- points earned before today's update: counted at each student's sign-up time
insert into public.events (player, kind, ref, points, at)
select p.id, 'puzzle', x::text, coalesce((p.pscores ->> x::text)::int, 10), p.created
from public.players p, unnest(p.solved) x
where not exists (select 1 from public.events e where e.player = p.id);
insert into public.events (player, kind, ref, points, at)
select p.id, 'lesson', x, 5, p.created from public.players p, unnest(p.learned) x
where not exists (select 1 from public.events e where e.player = p.id and e.kind = 'lesson');
insert into public.events (player, kind, ref, points, at)
select p.id, 'memory', null, p.mem * 10, p.created from public.players p
where p.mem > 0 and not exists (select 1 from public.events e where e.player = p.id and e.kind = 'memory');
insert into public.events (player, kind, ref, points, at)
select p.id, 'race', null, p.coord, p.created from public.players p
where p.coord > 0 and not exists (select 1 from public.events e where e.player = p.id and e.kind = 'race');

-- cc_push now also writes an event for everything new
create or replace function public.cc_push(p_name text, p_pin text, p_solved int[], p_mem int, p_coord int, p_game boolean,
  p_pscores jsonb default '{}'::jsonb, p_learned text[] default '{}')
returns boolean language plpgsql security definer set search_path = public as $$
declare clean jsonb; o players; nm int; nc int;
begin
  select * into o from players where id = lower(p_name) and pin = p_pin for update;
  if not found then return false; end if;
  select coalesce(jsonb_object_agg(key, least(10, greatest(0, (value #>> '{}')::int))), '{}'::jsonb) into clean
  from jsonb_each(case when jsonb_typeof(p_pscores) = 'object' then p_pscores else '{}'::jsonb end)
  where key ~ '^[0-9]{1,3}$' and jsonb_typeof(value) = 'number';
  insert into events (player, kind, ref, points)
  select o.id, 'puzzle', x::text, coalesce((o.pscores ->> x::text)::int, (clean ->> x::text)::int, 10)
  from (select distinct x from unnest(coalesce(p_solved, '{}')) x where x between 0 and 999 and not (x = any(o.solved))) t;
  insert into events (player, kind, ref, points)
  select o.id, 'lesson', x, 5
  from (select distinct x from unnest(coalesce(p_learned, '{}')) x where x ~ '^[btcm][0-9]{1,2}$' and not (x = any(o.learned))) t;
  nm := least(coalesce(p_mem, 0), 4); nc := least(coalesce(p_coord, 0), 200);
  if nm > o.mem then insert into events (player, kind, points) values (o.id, 'memory', (nm - o.mem) * 10); end if;
  if nc > o.coord then insert into events (player, kind, points) values (o.id, 'race', nc - o.coord); end if;
  update players set
    solved  = (select coalesce(array_agg(distinct x order by x), '{}')
               from unnest(players.solved || coalesce(p_solved, '{}')) as t(x) where x between 0 and 999),
    mem     = greatest(mem, nm),
    coord   = greatest(coord, nc),
    game    = coalesce(p_game, game),
    pscores = clean || pscores,
    learned = (select coalesce(array_agg(distinct x order by x), '{}')
               from unnest(players.learned || coalesce(p_learned, '{}')) as t(x) where x ~ '^[btcm][0-9]{1,2}$'),
    updated = now()
  where id = o.id;
  return true;
end $$;
