-- Make the default-deny posture explicit for Supabase Data API roles.
-- The application does not use PostgREST for these tables, so anon/authenticated
-- should not see or mutate application data in the public schema.

create policy deny_all_api_roles_on_activity_logs
on public.activity_logs
for all
to anon, authenticated
using (false)
with check (false);

create policy deny_all_api_roles_on_body_measurements
on public.body_measurements
for all
to anon, authenticated
using (false)
with check (false);

create policy deny_all_api_roles_on_custom_exercises
on public.custom_exercises
for all
to anon, authenticated
using (false)
with check (false);

create policy deny_all_api_roles_on_exercise_logs
on public.exercise_logs
for all
to anon, authenticated
using (false)
with check (false);

create policy deny_all_api_roles_on_meal_templates
on public.meal_templates
for all
to anon, authenticated
using (false)
with check (false);

create policy deny_all_api_roles_on_notification_settings
on public.notification_settings
for all
to anon, authenticated
using (false)
with check (false);

create policy deny_all_api_roles_on_nutrition_logs
on public.nutrition_logs
for all
to anon, authenticated
using (false)
with check (false);

create policy deny_all_api_roles_on_nutrition_plans
on public.nutrition_plans
for all
to anon, authenticated
using (false)
with check (false);

create policy deny_all_api_roles_on_trainer_clients
on public.trainer_clients
for all
to anon, authenticated
using (false)
with check (false);

create policy deny_all_api_roles_on_user_goals
on public.user_goals
for all
to anon, authenticated
using (false)
with check (false);

create policy deny_all_api_roles_on_users
on public.users
for all
to anon, authenticated
using (false)
with check (false);

create policy deny_all_api_roles_on_workout_days
on public.workout_days
for all
to anon, authenticated
using (false)
with check (false);

create policy deny_all_api_roles_on_workout_exercises
on public.workout_exercises
for all
to anon, authenticated
using (false)
with check (false);

create policy deny_all_api_roles_on_workout_logs
on public.workout_logs
for all
to anon, authenticated
using (false)
with check (false);

create policy deny_all_api_roles_on_workout_plans
on public.workout_plans
for all
to anon, authenticated
using (false)
with check (false);
