-- 0005: classes and assignments (PRD E07-E09, L03), factor library and competency framework (PRD F01-F08).
-- Run once in the Supabase SQL editor, after 0001-0004.
--
-- Adds three record kinds:
--   class       a group of learners with simulations assigned to it, each with an optional due date.
--               Educators and admins manage classes; a learner reads only classes that list their
--               email address. Researchers don't see classes.
--   factor      an entry in the human/organisational factor library.
--   competency  a competency with level descriptors (the rubric used to judge open answers).
-- Factors and competencies are content: everyone signed in reads them, educators and admins edit them.

alter table public.app_records drop constraint if exists app_records_kind_check;
alter table public.app_records add constraint app_records_kind_check
  check (kind in ('scenario', 'agent', 'knowledge', 'run', 'consent', 'access', 'class', 'factor', 'competency'));

drop policy if exists "read content" on public.app_records;
create policy "read content" on public.app_records
  for select to authenticated
  using (kind in ('scenario', 'agent', 'knowledge', 'factor', 'competency'));

drop policy if exists "staff write content" on public.app_records;
create policy "staff write content" on public.app_records
  for all to authenticated
  using (kind in ('scenario', 'agent', 'knowledge', 'factor', 'competency') and public.my_role() in ('educator', 'admin'))
  with check (kind in ('scenario', 'agent', 'knowledge', 'factor', 'competency') and public.my_role() in ('educator', 'admin'));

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
