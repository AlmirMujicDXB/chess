-- Update 34: player ratings follow the FIDE Rating Regulations (from 1 March 2024), art. 8.3.
--  Expected score from the rating difference; a difference above 400 counts as 400.
--  K = 40 for new players (under 30 games) and for juniors under 2300 (all club players are children),
--  K = 20 below 2400, K = 10 from 2400.
create or replace function public.cc_rate(r integer, opp integer, score numeric, n integer)
 returns integer language sql immutable as $$
  select round(r + (case when n < 30 or r < 2300 then 40 when r < 2400 then 20 else 10 end)
               * (score - 1 / (1 + power(10, greatest(-400, least(400, opp - r)) / 400.0))))::int
$$;
