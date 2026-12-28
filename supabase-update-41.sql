-- Update 41: Donkey and Camel characters; Rides and Homes (shown only in the buddy room and on the buddy card).
create or replace function cc_pet_char(p text) returns text language sql immutable as $$
  select case when p in ('pawn','knight','bishop','rook','queen','king','cat','dog','dragon','cow','monkey','bunny','panda','fox','lion','tiger','bear','penguin','owl','frog','unicorn','koala','pig','chick','mouse','elephant','dino','robot','alien','ghost','donkey','camel') then p end
$$;
insert into pet_shop (id, slot, price, lvl) values
('skate','ride',500,1),('scooter','ride',1000,1),('bike','ride',3000,1),('moto','ride',7500,1),('car','ride',40000,1),('sports','ride',100000,1),('yacht','ride',250000,1),('heli','ride',1000000,1),('pjet','ride',5000000,1),('fjet','ride',10000000,1),
('tent','home',5000,1),('treehouse','home',25000,1),('flat','home',500000,1),('house','home',2000000,1),('hotel','home',5000000,1),('dpalace','home',6000000,1),('arab','home',8000000,1),('khalifa','home',10000000,1)
on conflict (id) do update set slot = excluded.slot, price = excluded.price, lvl = excluded.lvl;
