-- Update 21: practice players adapt to each child.
-- bot_elo holds Eric's, Ranjith's and Kevin's level against each child. After every finished game against a child:
-- child wins → +100, child loses → −100 (first 10 games together), ±50 after that. Draws change nothing.
-- Floors: Eric 800, Ranjith 1000, Kevin 1200. No ceiling. Starting levels: Eric 900, Ranjith 1150, Kevin 1450.
create table if not exists public.bot_elo (
  bot     text not null,
  player  text not null,
  elo     int  not null,
  games   int  not null default 0,
  updated timestamptz not null default now(),
  primary key (bot, player)
);
alter table public.bot_elo enable row level security;
drop policy if exists bot_elo_read on public.bot_elo;
create policy bot_elo_read on public.bot_elo for select using (true);
grant select on public.bot_elo to anon, authenticated;

create or replace function public.cc_bot_elo_after_game() returns trigger
language plpgsql security definer set search_path = public as $$
declare wb boolean; bb boolean; v_bot text; v_kid text; kid_won boolean; st int; fl int; cur bot_elo;
begin
  if new.status <> 'finished' or old.status = 'finished' or coalesce(array_length(new.moves, 1), 0) < 2 then return new; end if;
  select coalesce(is_bot, false) into wb from players where id = new.white;
  select coalesce(is_bot, false) into bb from players where id = new.black;
  if wb = bb then return new; end if;                         -- only bot vs child
  if wb then v_bot := new.white; v_kid := new.black; else v_bot := new.black; v_kid := new.white; end if;
  if new.result = '1/2-1/2' or new.result is null then kid_won := null;
  else kid_won := (new.result = '1-0') = (v_kid = new.white); end if;
  st := case v_bot when 'eric' then 900 when 'ranjith' then 1150 when 'kevin' then 1450 else 1000 end;
  fl := case v_bot when 'eric' then 800 when 'ranjith' then 1000 when 'kevin' then 1200 else 800 end;
  insert into bot_elo (bot, player, elo, games) values (v_bot, v_kid, st, 0) on conflict do nothing;
  select * into cur from bot_elo where bot_elo.bot = v_bot and bot_elo.player = v_kid for update;
  update bot_elo set
    elo = greatest(fl, cur.elo + case when kid_won is null then 0
                                      when kid_won then (case when cur.games < 10 then 100 else 50 end)
                                      else -(case when cur.games < 10 then 100 else 50 end) end),
    games = cur.games + 1, updated = now()
  where bot_elo.bot = v_bot and bot_elo.player = v_kid;
  return new;
end $$;
drop trigger if exists bot_elo_after_game on public.games;
create trigger bot_elo_after_game after update of status on public.games
for each row execute function public.cc_bot_elo_after_game();
select 'ok' as update_21;
