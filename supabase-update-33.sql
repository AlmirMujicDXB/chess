-- Update 33: Mujo, Mak and Almir (bots while their owner is away) play at a fixed strength of 500.
do $$ declare src text; begin
  src := pg_get_functiondef('public.cc_after_game()'::regprocedure);
  src := replace(src, 'when ''mujo'' then 500 when ''mak'' then 700 when ''almir'' then 900', 'when ''mujo'' then 500 when ''mak'' then 500 when ''almir'' then 500');
  src := replace(src, 'when ''mujo'' then 400 when ''mak'' then 600 when ''almir'' then 800', 'when ''mujo'' then 500 when ''mak'' then 500 when ''almir'' then 500');
  src := replace(src, 'when ''mujo'' then 600 when ''mak'' then 800 when ''almir'' then 1000 else 99999', 'when ''mujo'' then 500 when ''mak'' then 500 when ''almir'' then 500 else 99999');
  execute src;
end $$;
update bot_elo set elo = 500, updated = now() where bot in ('mujo','mak','almir');
