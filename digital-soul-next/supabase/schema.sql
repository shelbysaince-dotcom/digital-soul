-- Digital Soul Platform schema (Supabase Postgres)
-- Run in Supabase SQL editor (in the "public" schema).

-- Enable extension for UUID generation (if not already enabled).
create extension if not exists "pgcrypto";

-- =========================
-- user_profiles
-- =========================
create table if not exists public.user_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null,
  age integer not null check (age > 0),
  avatar_url text,
  quiz_answers jsonb not null default '{}'::jsonb,
  is_premium boolean not null default false,
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

-- =========================
-- personas (AI companion)
-- =========================
create table if not exists public.personas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,

  name text not null,
  age integer not null check (age > 0),
  gender text not null,
  persona_role text not null,
  description text not null,
  language text not null,
  avatar_url text,
  quiz_answers jsonb not null default '{}'::jsonb,

  created_at timestamptz not null default now()
);

-- =========================
-- messages (chat memory)
-- =========================
create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  persona_id uuid not null references public.personas(id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null,
  created_at timestamptz not null default now()
);

-- =========================
-- RLS Policies
-- =========================
alter table public.user_profiles enable row level security;
alter table public.personas enable row level security;
alter table public.messages enable row level security;

-- user_profiles: owner access only
create policy "user_profiles_select_own"
  on public.user_profiles for select
  using (id = auth.uid());

create policy "user_profiles_insert_own"
  on public.user_profiles for insert
  with check (id = auth.uid());

create policy "user_profiles_update_own"
  on public.user_profiles for update
  using (id = auth.uid())
  with check (id = auth.uid());

-- personas: owner access only
create policy "personas_select_own"
  on public.personas for select
  using (user_id = auth.uid());

create policy "personas_insert_own"
  on public.personas for insert
  with check (user_id = auth.uid());

create policy "personas_update_own"
  on public.personas for update
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create policy "personas_delete_own"
  on public.personas for delete
  using (user_id = auth.uid());

-- messages: owner access only
create policy "messages_select_own"
  on public.messages for select
  using (user_id = auth.uid());

create policy "messages_insert_own"
  on public.messages for insert
  with check (user_id = auth.uid());

create policy "messages_delete_own"
  on public.messages for delete
  using (user_id = auth.uid());

-- Note:
-- Storage bucket RLS/public settings depend on your bucket configuration.
-- This project uses `getPublicUrl` for simplicity, so the bucket should allow public read.

