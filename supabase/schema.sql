-- Vocabulum Supabase Schema (run once in Supabase SQL Editor)
-- Project: https://yfgrhoshcsmelzbhmxhp.supabase.co

-- 1. Per-user synced profile & state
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
create policy "Users read own profile"
  on public.user_profiles for select
  using (auth.uid() = user_id);

drop policy if exists "Users insert own profile" on public.user_profiles;
create policy "Users insert own profile"
  on public.user_profiles for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users update own profile" on public.user_profiles;
create policy "Users update own profile"
  on public.user_profiles for update
  using (auth.uid() = user_id);

-- 2. Teacher classes with shareable Join Codes
create table if not exists public.classes (
  id text primary key,
  join_code text unique not null,
  teacher_id uuid references auth.users(id) on delete set null,
  name text not null,
  school text default '',
  sync_group text default '',
  books_json jsonb not null default '[]'::jsonb,
  custom_words_json jsonb not null default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.classes enable row level security;

-- Any student with the join code can read a class's assigned books & words
drop policy if exists "Anyone can read classes by code" on public.classes;
create policy "Anyone can read classes by code"
  on public.classes for select
  using (true);

-- Authenticated teachers can create & update their own classes
drop policy if exists "Teachers insert own classes" on public.classes;
create policy "Teachers insert own classes"
  on public.classes for insert
  with check (auth.uid() = teacher_id);

drop policy if exists "Teachers update own classes" on public.classes;
create policy "Teachers update own classes"
  on public.classes for update
  using (auth.uid() = teacher_id);

drop policy if exists "Teachers delete own classes" on public.classes;
create policy "Teachers delete own classes"
  on public.classes for delete
  using (auth.uid() = teacher_id);

create index if not exists idx_classes_join_code on public.classes (join_code);
