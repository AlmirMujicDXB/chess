-- Update 24: game reviews (accuracy and biggest mistakes, worked out by Stockfish in the browser).
alter table public.games add column if not exists review jsonb;
grant select (review) on public.games to anon, authenticated;

-- A player of a finished game saves its review once (the first review stays).
create or replace function public.cc_save_review(p_name text, p_pin text, p_game bigint, p_review jsonb) returns boolean
language plpgsql security definer set search_path = public as $$
declare me text := lower(p_name); g games;
begin
  if not cc_ok(p_name, p_pin) then return false; end if;
  select * into g from games where id = p_game for update;
  if not found or g.status <> 'finished' or me not in (g.white, g.black) or g.review is not null then return false; end if;
  if jsonb_typeof(p_review -> 'acc') <> 'object' or length(p_review::text) > 20000 then return false; end if;
  update games set review = p_review where id = p_game;
  return true;
end $$;
grant execute on function public.cc_save_review(text, text, bigint, jsonb) to anon, authenticated;
