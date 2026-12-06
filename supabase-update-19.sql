-- Update 19: Kevin joins the club's practice players (always available, plays every Sunday tournament).
-- Starting points 1300. Run once in Supabase → SQL Editor.
insert into public.players (id, name, pin, icon, color, is_bot, bonus)
values ('kevin', 'Kevin', md5(random()::text || clock_timestamp()::text), '♝', '#c0392b', true, 1300)
on conflict (id) do update set is_bot = true, bonus = 1300;
update public.players set last_seen = now() where id = 'kevin';
-- sign him up for the tournaments that are open now (later ones happen automatically)
insert into public.tourney_players (tid, player)
select t.id, 'kevin' from public.tournaments t where t.status = 'open'
on conflict do nothing;
select id, name, is_bot, bonus from public.players where is_bot order by id;
