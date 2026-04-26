alter table public.profiles
  add column if not exists failure_windows text[] default '{}',
  add column if not exists common_triggers text[] default '{}',
  add column if not exists best_rescues text[] default '{}',
  add column if not exists voice_phrases text[] default '{}';
