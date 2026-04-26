alter table public.profiles
  add column if not exists operating_mode text default 'cut';
