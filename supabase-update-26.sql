-- Update 26: Mujo, Mak and Almir (the coach's own accounts) play as practice players until the real person logs in.
alter table public.players add column if not exists auto_bot boolean not null default false;
update public.players set is_bot = true, auto_bot = true where id in ('mujo', 'mak', 'almir');
-- cc_login and cc_seen: when the real person logs in (or is active with their PIN), is_bot and auto_bot switch off.
-- (see the definitions run on 2026-12-07; same as before plus that one update)
create or replace function public.cc_after_game() returns trigger
language plpgsql security definer set search_path = public as $$
declare w players; b players; sw numeric; v_bot text; v_kid text; kid_won boolean; st int; fl int; cur bot_elo; opp int;
begin
  if new.status <> 'finished' or old.status = 'finished' or coalesce(array_length(new.moves, 1), 0) < 2
     or new.result not in ('1-0', '0-1', '1/2-1/2') then return new; end if;
  select * into w from players where id = new.white;
  select * into b from players where id = new.black;
  if w.id is null or b.id is null then return new; end if;
  sw := case new.result when '1-0' then 1 when '0-1' then 0 else 0.5 end;

  if coalesce(w.is_bot, false) and coalesce(b.is_bot, false) then return new; end if;

  if not coalesce(w.is_bot, false) and not coalesce(b.is_bot, false) then
    -- child vs child
    update players set rating = cc_rate(w.rating, b.rating, sw, w.rated_games), rated_games = rated_games + 1 where id = w.id;
    update players set rating = cc_rate(b.rating, w.rating, 1 - sw, b.rated_games), rated_games = rated_games + 1 where id = b.id;
    return new;
  end if;

  -- child vs practice player
  if coalesce(w.is_bot, false) then v_bot := w.id; v_kid := b.id; else v_bot := b.id; v_kid := w.id; end if;
  st := case v_bot when 'eric' then 900 when 'ranjith' then 1150 when 'kevin' then 1450 when 'mujo' then 800 when 'mak' then 950 when 'almir' then 1500 else 1000 end;
  fl := case v_bot when 'eric' then 800 when 'ranjith' then 1000 when 'kevin' then 1200 when 'mujo' then 600 when 'mak' then 800 when 'almir' then 1300 else 800 end;
  insert into bot_elo (bot, player, elo, games) values (v_bot, v_kid, st, 0) on conflict do nothing;
  select * into cur from bot_elo where bot_elo.bot = v_bot and bot_elo.player = v_kid for update;
  opp := case when new.tid is not null then round(cur.elo * 0.7) else cur.elo end;
  -- the child's rating
  update players set rating = cc_rate(rating, opp, case when v_kid = w.id then sw else 1 - sw end, rated_games),
                     rated_games = rated_games + 1 where id = v_kid;
  -- the practice player's level against this child
  kid_won := case when new.result = '1/2-1/2' then null else (new.result = '1-0') = (v_kid = w.id) end;
  update bot_elo set
    elo = greatest(fl, cur.elo + case when kid_won is null then 0
                                      when kid_won then (case when cur.games < 10 then 100 else 50 end)
                                      else -(case when cur.games < 10 then 100 else 50 end) end),
    games = cur.games + 1, updated = now()
  where bot_elo.bot = v_bot and bot_elo.player = v_kid;
  return new;
end $$;
