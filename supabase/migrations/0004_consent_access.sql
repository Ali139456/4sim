-- 0004: consent records and the access log (PRD P01, G01, G02, G09, G11, AM03).
-- Run once in the Supabase SQL editor, after 0001-0003.
--
-- Adds two record kinds to app_records:
--   consent  one per person: agreed to use the platform, and research use yes/no.
--   access   who viewed, assessed, approved, exported or deleted a learner's data.
-- Content policies are narrowed to the content kinds so these new kinds get their own rules.

alter table public.app_records drop constraint if exists app_records_kind_check;
alter table public.app_records add constraint app_records_kind_check
  check (kind in ('scenario', 'agent', 'knowledge', 'run', 'consent', 'access'));

-- Content (simulations, characters, knowledge): readable by all signed-in users, writable by staff.
drop policy if exists "read content" on public.app_records;
create policy "read content" on public.app_records
  for select to authenticated
  using (kind in ('scenario', 'agent', 'knowledge'));

drop policy if exists "staff write content" on public.app_records;
create policy "staff write content" on public.app_records
  for all to authenticated
  using (kind in ('scenario', 'agent', 'knowledge') and public.my_role() in ('educator', 'admin'))
  with check (kind in ('scenario', 'agent', 'knowledge') and public.my_role() in ('educator', 'admin'));

-- Consent: each person reads and writes their own; staff and researchers may read all
-- (researchers need it to leave out people who did not agree to research use).
drop policy if exists "own consent" on public.app_records;
create policy "own consent" on public.app_records
  for all to authenticated
  using (kind = 'consent' and owner = auth.uid())
  with check (kind = 'consent' and owner = auth.uid());

drop policy if exists "read consents" on public.app_records;
create policy "read consents" on public.app_records
  for select to authenticated
  using (kind = 'consent' and public.my_role() in ('educator', 'researcher', 'admin'));

-- Access log: anyone signed in may add an entry in their own name; it can't be edited or deleted
-- (no update/delete policy). Staff read all; learners read entries about their own results.
drop policy if exists "add access entry" on public.app_records;
create policy "add access entry" on public.app_records
  for insert to authenticated
  with check (kind = 'access' and owner = auth.uid());

drop policy if exists "read access log" on public.app_records;
create policy "read access log" on public.app_records
  for select to authenticated
  using (
    kind = 'access' and (
      public.my_role() in ('educator', 'admin')
      or exists (
        select 1 from public.app_records r
        where r.kind = 'run' and r.id = app_records.data ->> 'runId' and r.owner = auth.uid()
      )
    )
  );

notify pgrst, 'reload schema';
