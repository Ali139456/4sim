-- 0006: media library (PRD M10) and the privacy & compliance registers (PRD G09, G10).
-- Run once in the Supabase SQL editor, after 0001-0005.
--
-- Adds two record kinds:
--   media       a picture, video, audio clip or document with tags, rights and consent fields.
--               Educators and admins read and write it; learners and researchers don't see it
--               (simulations keep their own copy of the links they use).
--   compliance  records of processing, DPIA register entries and the breach log.
--               Admins read and write them; educators read them.

alter table public.app_records drop constraint if exists app_records_kind_check;
alter table public.app_records add constraint app_records_kind_check
  check (kind in ('scenario', 'agent', 'knowledge', 'run', 'consent', 'access', 'class', 'factor', 'competency', 'media', 'compliance'));

drop policy if exists "staff manage media" on public.app_records;
create policy "staff manage media" on public.app_records
  for all to authenticated
  using (kind = 'media' and public.my_role() in ('educator', 'admin'))
  with check (kind = 'media' and public.my_role() in ('educator', 'admin'));

drop policy if exists "staff read compliance" on public.app_records;
create policy "staff read compliance" on public.app_records
  for select to authenticated
  using (kind = 'compliance' and public.my_role() in ('educator', 'admin'));

drop policy if exists "admin manage compliance" on public.app_records;
create policy "admin manage compliance" on public.app_records
  for all to authenticated
  using (kind = 'compliance' and public.my_role() = 'admin')
  with check (kind = 'compliance' and public.my_role() = 'admin');

notify pgrst, 'reload schema';
