-- =============================================================================
-- Phase 1: Initial Schema
-- Creates: seasons, profiles tables with RLS policies, trigger, and seed data
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Extension
-- ---------------------------------------------------------------------------
create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- 2. Seasons table (root — no season_id FK on this table)
-- ---------------------------------------------------------------------------
create table public.seasons (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  is_active   boolean not null default false,
  created_at  timestamptz not null default now(),
  archived_at timestamptz
);

alter table public.seasons enable row level security;

-- All authenticated users can read seasons
create policy "seasons_select_authenticated"
  on public.seasons
  for select
  to authenticated
  using (true);

-- Only coaches can insert seasons
create policy "seasons_insert_coach"
  on public.seasons
  for insert
  to authenticated
  with check (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'coach'
    )
  );

-- Only coaches can update seasons
create policy "seasons_update_coach"
  on public.seasons
  for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'coach'
    )
  );

-- Only coaches can delete seasons
create policy "seasons_delete_coach"
  on public.seasons
  for delete
  to authenticated
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'coach'
    )
  );

-- ---------------------------------------------------------------------------
-- 3. Role enum
-- ---------------------------------------------------------------------------
create type public.member_role as enum ('coach', 'captain', 'member');

-- ---------------------------------------------------------------------------
-- 4. Profiles table (extends auth.users 1:1)
-- ---------------------------------------------------------------------------
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null,
  role        public.member_role not null default 'member',
  season_id   uuid references public.seasons(id),
  created_at  timestamptz not null default now(),
  archived_at timestamptz
);

alter table public.profiles enable row level security;

-- All authenticated users can see non-archived profiles
create policy "profiles_select_authenticated"
  on public.profiles
  for select
  to authenticated
  using (archived_at is null);

-- Only service_role can insert profiles (coach uses admin client)
create policy "profiles_insert_service_role"
  on public.profiles
  for insert
  to service_role
  with check (true);

-- Only coaches can update profiles
create policy "profiles_update_coach"
  on public.profiles
  for update
  to authenticated
  using (
    exists (
      select 1 from public.profiles
      where id = auth.uid() and role = 'coach'
    )
  );

-- ---------------------------------------------------------------------------
-- 5. Trigger: auto-create profile row on auth user creation
--    Handles edge cases like the coach account created via Supabase dashboard
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data->>'full_name', ''),
    'member'
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 6. Seed: default active season so all subsequent data has a valid season_id FK
-- ---------------------------------------------------------------------------
insert into public.seasons (name, is_active)
values ('2025-2026', true);
