alter table public.profiles
  add column if not exists home_layout_preset text default 'command';
