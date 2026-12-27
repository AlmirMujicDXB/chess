-- Update 36: new players must register with a real name (letters only, at least 3 letters, not "AI", "Bot", "Test" ...).
create or replace function cc_real_name(p_name text) returns boolean language plpgsql immutable as $$
declare n text := btrim(regexp_replace(coalesce(p_name, ''), '\s+', ' ', 'g'));
        w text := btrim(regexp_replace(lower(n), '[.''-]+', ' ', 'g'));
begin
  if n !~ '^[[:alpha:]][[:alpha:] .''-]{1,19}$' then return false; end if;
  if length(regexp_replace(n, '[^[:alpha:]]', '', 'g')) < 3 then return false; end if;
  if regexp_replace(w, '\s+', ' ', 'g') = any (array['ai','a i','al','bot','robot','chatgpt','gpt','claude','gemini','copilot','computer','engine','stockfish','test','tester','admin','coach','player','guest','user','unknown','anonymous','nobody','someone','chess','kid','kids']) then return false; end if;
  if w ~ '(^| )(bot|robot|gpt|chatgpt)( |$)' then return false; end if;
  return true;
end $$;
do $$ declare src text; begin
  src := pg_get_functiondef('public.cc_register(text,text,text,text,text)'::regprocedure);
  if position('cc_real_name' in src) = 0 then
    src := replace(src, 'if ph !~ ''^05[0-9]{8}$'' then raise exception ''phone''; end if;', 'if ph !~ ''^05[0-9]{8}$'' then raise exception ''phone''; end if;
  if not cc_real_name(p_name) then raise exception ''realname''; end if;');
    execute src;
  end if;
end $$;
