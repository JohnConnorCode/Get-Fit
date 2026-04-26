alter table public.profiles
  add column if not exists floor_weigh_enabled boolean default true,
  add column if not exists floor_protein_enabled boolean default true,
  add column if not exists floor_calories_enabled boolean default true,
  add column if not exists floor_steps_enabled boolean default true,
  add column if not exists floor_protein_label text default 'Protein',
  add column if not exists floor_calories_label text default 'Bounds',
  add column if not exists floor_steps_label text default 'Walk',
  add column if not exists command_day_target integer default 3,
  add column if not exists weekly_point_target integer default 22;
