-- Update 22: every child has a chess rating (Elo), starting at 1000.
-- After every finished game (2+ moves): rating changes by K × (result − expected), the standard Elo formula.
--   K = 40 for a child's first 10 rated games, 20 after that.
--   Opponent rating: the other child's rating, or the practice player's level against this child
--   (bot_elo; in tournament games 70% of it, because they play 30% weaker there).
-- This replaces update 21's trigger with one that updates both the child's rating and the practice player's level.
alter table public.players add column if not exists rating int not null default 1000;
alter table public.players add column if not exists rated_games int not null default 0;
grant select (rating, rated_games) on public.players to anon, authenticated;

create or replace function public.cc_rate(r int, opp int, score numeric, n int) returns int
language sql immutable as $$
  select round(r + (case when n < 10 then 40 else 20 end) * (score - 1 / (1 + power(10, (opp - r) / 400.0))))::int
$$;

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
  st := case v_bot when 'eric' then 900 when 'ranjith' then 1150 when 'kevin' then 1450 else 1000 end;
  fl := case v_bot when 'eric' then 800 when 'ranjith' then 1000 when 'kevin' then 1200 else 800 end;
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
drop trigger if exists bot_elo_after_game on public.games;
drop trigger if exists after_game on public.games;
create trigger after_game after update of status on public.games
for each row execute function public.cc_after_game();

-- One time: give every child a rating from the games already played (oldest first).
do $$
declare g games; w players; b players; sw numeric; opp int; v_kid text; v_bot text;
begin
  update players set rating = 1000, rated_games = 0;
  for g in select * from games where status = 'finished' and coalesce(array_length(moves, 1), 0) >= 2
           and result in ('1-0', '0-1', '1/2-1/2') order by updated loop
    select * into w from players where id = g.white;
    select * into b from players where id = g.black;
    continue when w.id is null or b.id is null or (coalesce(w.is_bot, false) and coalesce(b.is_bot, false));
    sw := case g.result when '1-0' then 1 when '0-1' then 0 else 0.5 end;
    if not coalesce(w.is_bot, false) and not coalesce(b.is_bot, false) then
      update players set rating = cc_rate(w.rating, b.rating, sw, w.rated_games), rated_games = rated_games + 1 where id = w.id;
      update players set rating = cc_rate(b.rating, w.rating, 1 - sw, b.rated_games), rated_games = rated_games + 1 where id = b.id;
    else
      if coalesce(w.is_bot, false) then v_bot := w.id; v_kid := b.id; else v_bot := b.id; v_kid := w.id; end if;
      -- earlier games: the practice players' starting level (the old engine was weaker, so this is generous to nobody)
      opp := case v_bot when 'eric' then 900 when 'ranjith' then 1150 when 'kevin' then 1450 else 1000 end;
      if g.tid is not null then opp := round(opp * 0.7); end if;
      update players set rating = cc_rate(rating, opp, case when v_kid = w.id then sw else 1 - sw end, rated_games),
                         rated_games = rated_games + 1 where id = v_kid;
    end if;
  end loop;
end $$;
select id, name, rating, rated_games from players where not coalesce(is_bot, false) order by rating desc;
