-- Update 44 (29 Dec 2026): "Coach Almir" buddy (camel with cycling helmet, sports glasses and moustache)
-- and an exclusive road racing bike. Only the coach's account (id 'almir') can use them.
-- The bike is in pet_shop only so it can be equipped; its price and level make it impossible to buy.
insert into pet_shop (id, slot, price, lvl) values ('roadbike', 'ride', 2000000000, 9999) on conflict (id) do nothing;
do $$ declare src text; begin
  src := pg_get_functiondef('public.cc_pet_save(text,text,text,text,text,jsonb)'::regprocedure);
  src := replace(src, 'pet_char = coalesce(cc_pet_char(p_char), pet_char)',
                      'pet_char = coalesce(case when p_char = ''coach'' and me.id = ''almir'' then ''coach'' else cc_pet_char(p_char) end, pet_char)');
  execute src;
end $$;
update players set pet_char = 'coach',
  pet_items = case when 'roadbike' = any (pet_items) then pet_items else array_append(pet_items, 'roadbike') end,
  pet_equip = jsonb_build_object('ride', 'roadbike')
where id = 'almir';

-- Mak is back in the club (29 Dec 2026): visible again, plays at 500 when away, joins every tournament.
update players set retired = false, away_bot = true where id = 'mak';
insert into tourney_players (tid, player) select id, 'mak' from tournaments where status = 'open' on conflict do nothing;
