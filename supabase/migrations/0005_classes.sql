-- 0005: classes and assignments (PRD E07-E09, L03).
-- Run once in the Supabase SQL editor, after 0001-0004.
--
-- Adds the record kind "class": a group of learners with simulations assigned to it,
-- each with an optional due date. Educators and admins manage classes; a learner can
-- read only the classes that list their email address. Researchers don't see classes.

alter table public.app_records drop constraint if exists app_records_kind_check;
alter table public.app_records add constraint app_records_kind_check
  check (kind in ('scenario', 'agent', 'knowledge', 'run', 'consent', 'access', 'class'));

drop policy if exists "staff manage classes" on public.app_records;
create policy "staff manage classes" on public.app_records
  for all to authenticated
  using (kind = 'class' and public.my_role() in ('educator', 'admin'))
  with check (kind = 'class' and public.my_role() in ('educator', 'admin'));

drop policy if exists "members read class" on public.app_records;
create policy "members read class" on public.app_records
  for select to authenticated
  using (
    kind = 'class' and exists (
      select 1 from jsonb_array_elements(coalesce(data -> 'members', '[]'::jsonb)) m
      where lower(m ->> 'email') = lower(auth.jwt() ->> 'email')
    )
  );

notify pgrst, 'reload schema';
