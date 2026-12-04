-- Signed-in users need table privileges; row level security still decides which rows.
-- (New Supabase projects no longer grant these by default.)
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.app_records to authenticated;
grant select on public.profiles to authenticated;

notify pgrst, 'reload schema';
