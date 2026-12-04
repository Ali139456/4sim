-- 4SiM MVP schema
-- Run this in the Supabase SQL editor (or `supabase db push`).
-- MVP stores each object as one JSON document. Later phases split scenarios,
-- blocks, agents and runs into relational tables (see PRD section 4).

create table if not exists public.profiles (
  id uuid primary key references auth.users on delete cascade,
  full_name text,
  role text not null default 'learner' check (role in ('learner', 'educator', 'researcher', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.app_records (
  kind text not null check (kind in ('scenario', 'agent', 'knowledge', 'run')),
  id text not null,
  data jsonb not null,
  owner uuid default auth.uid() references auth.users on delete set null,
  updated_at timestamptz not null default now(),
  primary key (kind, id)
);

create index if not exists app_records_kind_idx on public.app_records (kind);

-- Keep updated_at fresh
create or replace function public.touch_updated_at() returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end $$;

drop trigger if exists app_records_touch on public.app_records;
create trigger app_records_touch before update on public.app_records
for each row execute function public.touch_updated_at();

-- Create a profile row for every new user (role comes from sign-up metadata)
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'role', 'learner')
  );
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
for each row execute function public.handle_new_user();

-- Row level security
alter table public.profiles enable row level security;
alter table public.app_records enable row level security;

create policy "read own profile" on public.profiles
  for select using (auth.uid() = id);

-- Everyone signed in can read shared content.
create policy "read records" on public.app_records
  for select to authenticated using (true);

-- Educators and admins manage scenarios, agents and knowledge.
create policy "staff write content" on public.app_records
  for all to authenticated
  using (
    kind <> 'run' and exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.role in ('educator', 'admin')
    )
  )
  with check (
    kind <> 'run' and exists (
      select 1 from public.profiles p where p.id = auth.uid() and p.role in ('educator', 'admin')
    )
  );

-- Anyone signed in can write their own runs.
create policy "own runs" on public.app_records
  for all to authenticated
  using (kind = 'run' and owner = auth.uid())
  with check (kind = 'run' and owner = auth.uid());
