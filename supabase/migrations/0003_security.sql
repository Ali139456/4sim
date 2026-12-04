-- 0003: lock down roles and records.
-- Run once in the Supabase SQL editor (project used by the app), after 0001 and 0002.
--
-- Fixes:
--   1. Sign-up can no longer pick a role: every new account starts as learner.
--      Only an admin can change someone's role.
--   2. Runs (learner results) are private: a learner sees only their own;
--      educators, researchers and admins can read them; only educators and admins
--      can approve, assess or delete them.
--   3. Content (simulations, characters, knowledge) stays readable by every
--      signed-in user and writable only by educators and admins.

-- The caller's role, read without tripping row level security on profiles.
create or replace function public.my_role() returns text
language sql stable security definer set search_path = public as $$
  select role from public.profiles where id = auth.uid()
$$;
revoke all on function public.my_role() from public;
grant execute on function public.my_role() to authenticated;

-- 1. New accounts are always learners, whatever the sign-up form sends.
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles (id, full_name, role)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', split_part(new.email, '@', 1)),
    'learner'
  );
  return new;
end $$;

-- Admins can see and change every profile; everyone else only reads their own.
drop policy if exists "admin read profiles" on public.profiles;
create policy "admin read profiles" on public.profiles
  for select to authenticated using (public.my_role() = 'admin');

drop policy if exists "admin update profiles" on public.profiles;
create policy "admin update profiles" on public.profiles
  for update to authenticated
  using (public.my_role() = 'admin')
  with check (public.my_role() = 'admin');

grant update (role, full_name) on public.profiles to authenticated;

-- 2 and 3. Replace the open read policy and the run policies.
drop policy if exists "read records" on public.app_records;
drop policy if exists "staff write content" on public.app_records;
drop policy if exists "own runs" on public.app_records;

create policy "read content" on public.app_records
  for select to authenticated
  using (kind <> 'run');

create policy "read runs" on public.app_records
  for select to authenticated
  using (kind = 'run' and (owner = auth.uid() or public.my_role() in ('educator', 'researcher', 'admin')));

create policy "staff write content" on public.app_records
  for all to authenticated
  using (kind <> 'run' and public.my_role() in ('educator', 'admin'))
  with check (kind <> 'run' and public.my_role() in ('educator', 'admin'));

-- Learners create and update only their own runs.
create policy "insert own runs" on public.app_records
  for insert to authenticated
  with check (kind = 'run' and owner = auth.uid());

create policy "update own runs" on public.app_records
  for update to authenticated
  using (kind = 'run' and owner = auth.uid())
  with check (kind = 'run' and owner = auth.uid());

-- Trainers approve, assess and delete any run (owner stays the learner).
create policy "staff manage runs" on public.app_records
  for update to authenticated
  using (kind = 'run' and public.my_role() in ('educator', 'admin'))
  with check (kind = 'run' and public.my_role() in ('educator', 'admin'));

create policy "staff delete runs" on public.app_records
  for delete to authenticated
  using (kind = 'run' and (owner = auth.uid() or public.my_role() in ('educator', 'admin')));

-- Nobody may hand a record to someone else.
create or replace function public.keep_owner() returns trigger language plpgsql as $$
begin
  if tg_op = 'UPDATE' then new.owner = old.owner; end if;
  return new;
end $$;
drop trigger if exists app_records_keep_owner on public.app_records;
create trigger app_records_keep_owner before update on public.app_records
for each row execute function public.keep_owner();

notify pgrst, 'reload schema';

-- Afterwards: check who already holds a staff role, and demote anyone who
-- picked it themselves at sign-up, for example:
--   select p.id, u.email, p.role from public.profiles p join auth.users u on u.id = p.id where p.role <> 'learner';
--   update public.profiles set role = 'learner' where id = '<user id>';
