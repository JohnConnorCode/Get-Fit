alter table public.profiles
  add column if not exists home_modules text[] default '{"daily_lens","next_action","floor","check_in","stats","coach_tools"}';
