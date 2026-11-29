-- New Supabase projects no longer grant table privileges to the Data API roles automatically.
-- Signed-in users (authenticated) reach their own rows through RLS; service_role is for local
-- admin scripts. The anonymous role gets nothing.

grant usage on schema public to authenticated, service_role;

grant select, insert, update, delete
  on table public.categories, public.tasks, public.completions, public.daily_stats, public.user_settings
  to authenticated, service_role;
