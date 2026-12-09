-- Update 31: Kevin, Ranjith and Eric removed from the club (9 Dec 2026).
-- Their past games stay in the database so the children keep the points and rating they earned;
-- the players themselves are hidden everywhere and can no longer play or join tournaments.
alter table players add column if not exists retired boolean not null default false;
drop policy if exists "leaderboard is public" on players;
create policy "leaderboard is public" on players for select using (not hidden and not retired);
update players set retired = true, is_bot = false where id in ('kevin','ranjith','eric');
delete from tourney_players where player in ('kevin','ranjith','eric') and tid in (select id from tournaments where status = 'open');
do $$ declare src text; begin
  src := pg_get_functiondef('public.cc_challenge(text,text,text,integer)'::regprocedure);
  if position('retired' in src) = 0 then
    src := replace(src, 'if cc_is_hidden(me) or cc_is_hidden(opp) then return null; end if;', 'if cc_is_hidden(me) or cc_is_hidden(opp) then return null; end if;
  if exists (select 1 from players where id = opp and retired) then return null; end if;');
    execute src;
  end if;
  src := pg_get_functiondef('public.cc_coach(text)'::regprocedure);
  if position('not retired' in src) = 0 then
    src := replace(src, 'from players where not hidden)', 'from players where not hidden and not retired)');
    execute src;
  end if;
end $$;
