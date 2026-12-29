-- Update 49 (29 Dec 2026): diamonds reset. Everyone (and every new player) starts with 3 diamonds;
-- then +1 for every finished chess game from now on, -1 for every buddy battle.
-- Balance = 3 + finished games - dia_spent. Setting dia_spent = games played so far makes every balance exactly 3.
create or replace function cc_diamonds(p_id text) returns int
language sql stable security definer set search_path = public as $$
  select 3 + (select count(*) from games g where g.status = 'finished' and coalesce(array_length(g.moves, 1), 0) >= 2
                and lower(p_id) in (g.white, g.black))::int
         - coalesce((select dia_spent from players where id = lower(p_id)), 0)
$$;
update players p set dia_spent = (select count(*) from games g where g.status = 'finished' and coalesce(array_length(g.moves, 1), 0) >= 2
                                    and p.id in (g.white, g.black));
