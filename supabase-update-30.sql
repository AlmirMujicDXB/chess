-- Update 30: new strength ranges for Mujo 400-600, Mak 600-800, Almir 800-1000 (start in the middle, never outside the range).
do $$ declare src text; begin
  src := pg_get_functiondef('public.cc_after_game()'::regprocedure);
  src := replace(src, 'when ''mujo'' then 800 when ''mak'' then 950 when ''almir'' then 1500', 'when ''mujo'' then 500 when ''mak'' then 700 when ''almir'' then 900');
  src := replace(src, 'when ''mujo'' then 600 when ''mak'' then 800 when ''almir'' then 1300', 'when ''mujo'' then 400 when ''mak'' then 600 when ''almir'' then 800');
  if position('least(case v_bot' in src) = 0 then
    src := replace(src, 'elo = greatest(fl,', 'elo = least(case v_bot when ''mujo'' then 600 when ''mak'' then 800 when ''almir'' then 1000 else 99999 end, greatest(fl,');
    src := replace(src, 'else -(case when cur.games < 10 then 100 else 50 end) end),', 'else -(case when cur.games < 10 then 100 else 50 end) end)),');
  end if;
  execute src;
end $$;
update bot_elo set elo = case bot when 'mujo' then 500 when 'mak' then 700 else 900 end, updated = now() where bot in ('mujo','mak','almir');
