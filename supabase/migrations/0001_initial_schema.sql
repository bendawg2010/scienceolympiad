-- =============================================================================
-- Phase 1: Initial Schema
-- =============================================================================

-- 1. Extension
create extension if not exists "pgcrypto";

-- 2. Seasons table (policies referencing profiles added AFTER profiles is created)
create table public.seasons (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  is_active   boolean not null default false,
  created_at  timestamptz not null default now(),
  archived_at timestamptz
);

alter table public.seasons enable row level security;

create policy "seasons_select_authenticated"
  on public.seasons for select to authenticated using (true);

-- 3. Role enum
create type public.member_role as enum ('coach', 'captain', 'member');

-- 4. Profiles table
create table public.profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  full_name   text not null,
  role        public.member_role not null default 'member',
  season_id   uuid references public.seasons(id),
  created_at  timestamptz not null default now(),
  archived_at timestamptz
);

alter table public.profiles enable row level security;

create policy "profiles_select_authenticated"
  on public.profiles for select to authenticated using (archived_at is null);

create policy "profiles_insert_service_role"
  on public.profiles for insert to service_role with check (true);

create policy "profiles_update_coach"
  on public.profiles for update to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'coach'));

-- 5. Seasons coach policies (now profiles exists)
create policy "seasons_insert_coach"
  on public.seasons for insert to authenticated
  with check (exists (select 1 from public.profiles where id = auth.uid() and role = 'coach'));

create policy "seasons_update_coach"
  on public.seasons for update to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'coach'));

create policy "seasons_delete_coach"
  on public.seasons for delete to authenticated
  using (exists (select 1 from public.profiles where id = auth.uid() and role = 'coach'));

-- 6. Trigger: auto-create profile on signup
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.profiles (id, full_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name', ''), 'member');
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- 7. Seed: default active season
insert into public.seasons (name, is_active) values ('2025-2026', true);
