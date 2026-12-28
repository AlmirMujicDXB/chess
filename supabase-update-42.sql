-- Update 42 (28 Dec 2026): Mujo plays at 400. Jenny becomes a "bot when away" account at 300:
-- she plays as a practice player when nobody has been logged in on her account for 3 minutes,
-- and is signed up for every tournament (cc_tourney_tick adds every away_bot player).
do $$ declare src text; begin
  src := pg_get_functiondef('public.cc_after_game()'::regprocedure);
  src := replace(src, 'when ''mujo'' then 500 when ''mak'' then 500 when ''almir'' then 500 else 1000 end', 'when ''mujo'' then 400 when ''mak'' then 500 when ''almir'' then 500 when ''jenny'' then 300 else 1000 end');
  src := replace(src, 'when ''mujo'' then 500 when ''mak'' then 500 when ''almir'' then 500 else 800 end', 'when ''mujo'' then 400 when ''mak'' then 500 when ''almir'' then 500 when ''jenny'' then 300 else 800 end');
  src := replace(src, 'when ''mujo'' then 500 when ''mak'' then 500 when ''almir'' then 500 else 99999 end', 'when ''mujo'' then 400 when ''mak'' then 500 when ''almir'' then 500 when ''jenny'' then 300 else 99999 end');
  execute src;
end $$;
update bot_elo set elo = 400, updated = now() where bot = 'mujo';
update bot_elo set elo = 300, updated = now() where bot = 'jenny';
update players set away_bot = true, auto_bot = false where id = 'jenny';

-- Mak removed from the club (same way as Kevin, Ranjith and Eric in update 31): hidden everywhere,
-- no longer plays or joins tournaments; his past games stay so the children keep their points and rating.
update players set retired = true, is_bot = false, away_bot = false where id = 'mak';
delete from tourney_players where player = 'mak' and tid in (select id from tournaments where status = 'open');
-- Jenny signed up for the tournaments that were already open.
insert into tourney_players (tid, player) select id, 'jenny' from tournaments where status = 'open' on conflict do nothing;
