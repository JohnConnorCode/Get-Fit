create extension if not exists "pgcrypto";

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  mission text,
  identity_statement text,
  why_now text,
  stakes text,
  current_constraint text,
  goal_stack text[] default '{}',
  strengths text[] default '{}',
  weekly_focus text,
  start_weight numeric,
  goal_weight numeric,
  protein_target integer,
  calorie_target integer,
  step_target integer,
  floor_weigh_enabled boolean default true,
  floor_protein_enabled boolean default true,
  floor_calories_enabled boolean default true,
  floor_steps_enabled boolean default true,
  floor_protein_label text default 'Protein',
  floor_calories_label text default 'Bounds',
  floor_steps_label text default 'Walk',
  command_day_target integer default 3,
  weekly_point_target integer default 22,
  operating_mode text default 'cut',
  preferred_tone text default 'commander',
  father_mode_enabled boolean default true,
  personal_rules text[] default '{}',
  known_enemies text[] default '{}',
  safe_replacements text[] default '{}',
  personal_mantras text[] default '{}',
  if_then_plans text[] default '{}',
  failure_windows text[] default '{}',
  common_triggers text[] default '{}',
  best_rescues text[] default '{}',
  voice_phrases text[] default '{}',
  home_modules text[] default '{"daily_lens","next_action","floor","check_in","stats","coach_tools"}',
  home_layout_preset text default 'command',
  preferred_emergency_action text,
  reminders_enabled boolean default false,
  morning_reminder text default '07:00',
  midday_reminder text default '12:30',
  evening_reminder text default '20:30',
  created_at timestamp with time zone default now()
);

create table if not exists public.daily_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  log_date date not null,
  weight numeric,
  hit_protein boolean default false,
  hit_calories boolean default false,
  hit_steps boolean default false,
  steps integer,
  calories integer,
  protein integer,
  mood text,
  sleep_quality integer,
  pain_level integer,
  craving_intensity integer,
  primary_trigger text,
  notes text,
  threat text,
  countermeasure text,
  story text,
  win text,
  lesson text,
  tomorrow_plan text,
  salvaged_day boolean default false,
  created_at timestamp with time zone default now(),
  unique(user_id, log_date)
);

create table if not exists public.urge_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  urge_type text not null,
  intensity integer,
  trigger text,
  action_taken text,
  resolved boolean default false,
  created_at timestamp with time zone default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  category text,
  tone text,
  condition_key text,
  message text,
  created_at timestamp with time zone default now()
);

create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  achievement_key text,
  earned_at timestamp with time zone default now(),
  unique(user_id, achievement_key)
);

create table if not exists public.command_inputs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  content text not null,
  source text default 'manual',
  extracted_rule text,
  extracted_enemy text,
  extracted_safe_replacement text,
  extracted_mantra text,
  extracted_if_then text,
  created_at timestamp with time zone default now()
);

alter table public.profiles enable row level security;
alter table public.daily_logs enable row level security;
alter table public.urge_logs enable row level security;
alter table public.messages enable row level security;
alter table public.achievements enable row level security;
alter table public.command_inputs enable row level security;

drop policy if exists "profiles are self-owned" on public.profiles;
create policy "profiles are self-owned"
  on public.profiles for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

drop policy if exists "daily logs are self-owned" on public.daily_logs;
create policy "daily logs are self-owned"
  on public.daily_logs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "urge logs are self-owned" on public.urge_logs;
create policy "urge logs are self-owned"
  on public.urge_logs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "achievements are self-owned" on public.achievements;
create policy "achievements are self-owned"
  on public.achievements for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "command inputs are self-owned" on public.command_inputs;
create policy "command inputs are self-owned"
  on public.command_inputs for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "messages are readable" on public.messages;
create policy "messages are readable"
  on public.messages for select
  using (true);
