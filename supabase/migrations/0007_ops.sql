-- 0007: organisation quality records (PRD AM04, AS06, Q03, Q08, L06).
-- Run once in the Supabase SQL editor, after 0001-0006.
--
-- Adds one record kind:
--   ops  the site profile, assessor calibration sets, sampled AI evaluations, automatic
--        regression runs of the Test Bench, and translation accuracy samples.
--        Educators and admins read and write them; learners and researchers don't see them.

alter table public.app_records drop constraint if exists app_records_kind_check;
alter table public.app_records add constraint app_records_kind_check
  check (kind in ('scenario', 'agent', 'knowledge', 'run', 'consent', 'access', 'class', 'factor', 'competency', 'media', 'compliance', 'ops'));

drop policy if exists "staff manage ops" on public.app_records;
create policy "staff manage ops" on public.app_records
  for all to authenticated
  using (kind = 'ops' and public.my_role() in ('educator', 'admin'))
  with check (kind = 'ops' and public.my_role() in ('educator', 'admin'));

notify pgrst, 'reload schema';
