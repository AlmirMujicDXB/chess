-- Update 29: Mujo, Mak and Almir are always signed up for every tournament,
-- whether they are playing as themselves or as bots. They can switch between rounds, never mid-game.

create or replace function cc_presence(p_id text) returns void
language plpgsql security definer set search_path = public as $$
begin
  -- the real person is here: become themselves (never in the middle of a game)
  if p_id is not null then
    update players set real_seen = now() where id = lower(p_id) and away_bot;
    update players p set is_bot = false
      where p.id = lower(p_id) and p.away_bot and p.is_bot
        and not exists (select 1 from games g where g.status in ('active','invited') and p.id in (g.white, g.black));
  end if;
  -- away for 3 minutes: back to playing as a bot (never in the middle of a game; between tournament rounds is fine)
  update players p set is_bot = true, last_seen = now()
    where p.away_bot and not p.is_bot and (p.real_seen is null or p.real_seen < now() - interval '3 minutes')
      and not exists (select 1 from games g where g.status in ('active','invited') and p.id in (g.white, g.black));
end $$;

-- cc_tourney_tick: sign up bots AND "bot when away" accounts for every open tournament
do $$ declare src text; begin
  src := pg_get_functiondef('public.cc_tourney_tick()'::regprocedure);
  if position('where t2.status = ''open'' and p.is_bot' in src) > 0 then
    src := replace(src, 'where t2.status = ''open'' and p.is_bot', 'where t2.status = ''open'' and (p.is_bot or p.away_bot)');
    execute src;
  end if;
end $$;
