-- Harden the public schema for projects that use a server-side database connection
-- instead of exposing application tables through the Supabase Data API.
--
-- This migration intentionally does not add end-user RLS policies. The app reads
-- and writes these tables through the Express backend using a privileged database
-- connection, so enabling RLS and removing API-role grants is the least-risk fix.
--
-- Note: the current connection can adjust default privileges for objects owned by
-- postgres, but not for supabase_admin-owned objects created through the dashboard.
-- Future public objects created as supabase_admin still need separate hardening or
-- should be kept out of the exposed public schema entirely.

alter table public.activity_logs enable row level security;
alter table public.body_measurements enable row level security;
alter table public.custom_exercises enable row level security;
alter table public.exercise_logs enable row level security;
alter table public.meal_templates enable row level security;
alter table public.notification_settings enable row level security;
alter table public.nutrition_logs enable row level security;
alter table public.nutrition_plans enable row level security;
alter table public.trainer_clients enable row level security;
alter table public.user_goals enable row level security;
alter table public.users enable row level security;
alter table public.workout_days enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.workout_logs enable row level security;
alter table public.workout_plans enable row level security;

revoke all privileges on table public.activity_logs from anon, authenticated;
revoke all privileges on table public.body_measurements from anon, authenticated;
revoke all privileges on table public.custom_exercises from anon, authenticated;
revoke all privileges on table public.exercise_logs from anon, authenticated;
revoke all privileges on table public.meal_templates from anon, authenticated;
revoke all privileges on table public.notification_settings from anon, authenticated;
revoke all privileges on table public.nutrition_logs from anon, authenticated;
revoke all privileges on table public.nutrition_plans from anon, authenticated;
revoke all privileges on table public.trainer_clients from anon, authenticated;
revoke all privileges on table public.user_goals from anon, authenticated;
revoke all privileges on table public.users from anon, authenticated;
revoke all privileges on table public.workout_days from anon, authenticated;
revoke all privileges on table public.workout_exercises from anon, authenticated;
revoke all privileges on table public.workout_logs from anon, authenticated;
revoke all privileges on table public.workout_plans from anon, authenticated;

revoke all privileges on all sequences in schema public from anon, authenticated;

alter default privileges for role postgres in schema public
revoke all on tables from anon, authenticated;
alter default privileges for role postgres in schema public
revoke all on sequences from anon, authenticated;
alter default privileges for role postgres in schema public
revoke execute on functions from public, anon, authenticated;
