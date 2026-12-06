-- Update 16: starting points for the practice players Ranjith and Eric (one-time, random 500–1000 each).
alter table public.players add column if not exists bonus int not null default 0;
grant select (bonus) on public.players to anon, authenticated;
update public.players set bonus = 500 + floor(random() * 501)::int where is_bot and bonus = 0;
select name, bonus from public.players where is_bot;
