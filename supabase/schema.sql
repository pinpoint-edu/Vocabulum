-- Vocabulum Full Production Supabase Schema
-- Project: https://yfgrhoshcsmelzbhmxhp.supabase.co
-- Run once in Supabase Dashboard -> SQL Editor

-- 1. Per-user synced profile & full app state
create table if not exists public.user_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  email text,
  first_name text default '',
  last_name text default '',
  username text default '',
  role text default 'student',
  school text default '',
  age_group text default 'High School',
  state_json jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.user_profiles enable row level security;

drop policy if exists "Users read own profile" on public.user_profiles;
create policy "Users read own profile" on public.user_profiles
  for select using (auth.uid() = user_id);

drop policy if exists "Users insert own profile" on public.user_profiles;
create policy "Users insert own profile" on public.user_profiles
  for insert with check (auth.uid() = user_id);

drop policy if exists "Users update own profile" on public.user_profiles;
create policy "Users update own profile" on public.user_profiles
  for update using (auth.uid() = user_id);

-- 2. Teacher classes with 6-character Join Codes (Realtime-enabled!)
create table if not exists public.classes (
  id text primary key,
  join_code text unique not null,
  teacher_id uuid references auth.users(id) on delete set null,
  name text not null,
  school text default '',
  color text not null default 'terracotta',
  sync_group text default '',
  books_json jsonb not null default '[]'::jsonb,
  custom_words_json jsonb not null default '[]'::jsonb,
  roster_json jsonb not null default '[]'::jsonb,
  sets_json jsonb not null default '[]'::jsonb,
  units_json jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.classes enable row level security;

drop policy if exists "Anyone can read classes by code" on public.classes;
create policy "Anyone can read classes by code" on public.classes
  for select using (true);

drop policy if exists "Teachers insert own classes" on public.classes;
create policy "Teachers insert own classes" on public.classes
  for insert with check (auth.uid() = teacher_id);

drop policy if exists "Teachers update own classes" on public.classes;
create policy "Teachers update own classes" on public.classes
  for update using (auth.uid() = teacher_id);

drop policy if exists "Teachers delete own classes" on public.classes;
create policy "Teachers delete own classes" on public.classes
  for delete using (auth.uid() = teacher_id);

create index if not exists idx_classes_join_code on public.classes (join_code);

-- 3. Student <-> Class Memberships
create table if not exists public.class_memberships (
  class_id text not null references public.classes(id) on delete cascade,
  student_id uuid not null references auth.users(id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (class_id, student_id)
);

alter table public.class_memberships enable row level security;

drop policy if exists "Students manage own memberships" on public.class_memberships;
create policy "Students manage own memberships" on public.class_memberships
  for all using (auth.uid() = student_id) with check (auth.uid() = student_id);

drop policy if exists "Teachers read memberships for own classes" on public.class_memberships;
create policy "Teachers read memberships for own classes" on public.class_memberships
  for select using (
    exists (select 1 from public.classes c where c.id = class_id and c.teacher_id = auth.uid())
  );

-- 4. Student Word Progress & Spaced Repetition (powers real Teacher Mastery Analytics!)
create table if not exists public.word_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  word_id text not null,
  word text not null,
  class_id text default '',
  attempts integer not null default 0,
  correct_count integer not null default 0,
  mastered boolean not null default false,
  interval_days integer not null default 1,
  next_review_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (user_id, word_id)
);

alter table public.word_progress enable row level security;

drop policy if exists "Users manage own word progress" on public.word_progress;
create policy "Users manage own word progress" on public.word_progress
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "Teachers view progress for own classes" on public.word_progress;
create policy "Teachers view progress for own classes" on public.word_progress
  for select using (
    exists (select 1 from public.classes c where c.id = word_progress.class_id and c.teacher_id = auth.uid())
  );

create index if not exists idx_word_progress_class on public.word_progress (class_id);

-- 5. Real Background Web Push Subscriptions (iOS Safari + Desktop PushManager)
create table if not exists public.push_subscriptions (
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null,
  subscription_json jsonb not null,
  reminders_json jsonb not null default '[]'::jsonb,
  timezone_offset_min integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, endpoint)
);

alter table public.push_subscriptions enable row level security;

drop policy if exists "Users manage own push subscriptions" on public.push_subscriptions;
create policy "Users manage own push subscriptions" on public.push_subscriptions
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- 6. Enable Supabase Realtime on classes & word_progress
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'classes'
  ) then
    alter publication supabase_realtime add table public.classes;
  end if;
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'word_progress'
  ) then
    alter publication supabase_realtime add table public.word_progress;
  end if;
end $$;

-- 7. Background Web Push Cron Schedule (runs send-reminders every minute so alerts arrive even when app/tab is closed!)
-- Enable pg_cron and pg_net in Supabase Dashboard -> Database -> Extensions first, then run:
--
-- create extension if not exists pg_cron;
-- create extension if not exists pg_net;
-- select cron.schedule(
--   'vocabulum-send-reminders',
--   '* * * * *',
--   $$
--   select net.http_post(
--     url := 'https://yfgrhoshcsmelzbhmxhp.supabase.co/functions/v1/send-reminders',
--     headers := '{"Content-Type": "application/json"}'::jsonb,
--     body := '{}'::jsonb
--   );
--   $$
-- );
