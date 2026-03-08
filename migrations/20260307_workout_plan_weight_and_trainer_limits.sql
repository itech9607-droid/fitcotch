ALTER TABLE public.workout_exercises
ADD COLUMN IF NOT EXISTS weight_kg numeric(5,2);

CREATE INDEX IF NOT EXISTS idx_user_goals_user_id
ON public.user_goals (user_id);

CREATE INDEX IF NOT EXISTS idx_workout_logs_user_completed_at
ON public.workout_logs (user_id, completed_at DESC);

CREATE INDEX IF NOT EXISTS idx_nutrition_logs_user_log_date
ON public.nutrition_logs (user_id, log_date DESC);

CREATE INDEX IF NOT EXISTS idx_body_measurements_user_measurement_date
ON public.body_measurements (user_id, measurement_date DESC);

CREATE INDEX IF NOT EXISTS idx_activity_logs_user_log_date
ON public.activity_logs (user_id, log_date DESC);

CREATE INDEX IF NOT EXISTS idx_trainer_clients_trainer_status
ON public.trainer_clients (trainer_id, status);

CREATE INDEX IF NOT EXISTS idx_trainer_clients_client_status
ON public.trainer_clients (client_id, status);

CREATE INDEX IF NOT EXISTS idx_workout_plans_client_creator
ON public.workout_plans (client_id, creator_id);

CREATE INDEX IF NOT EXISTS idx_nutrition_plans_client_creator
ON public.nutrition_plans (client_id, creator_id);

CREATE OR REPLACE FUNCTION public.enforce_trainer_client_limit()
RETURNS trigger
LANGUAGE plpgsql
AS $$
DECLARE
  active_client_count integer;
BEGIN
  IF NEW.status <> 'active' THEN
    RETURN NEW;
  END IF;

  SELECT count(*)
  INTO active_client_count
  FROM public.trainer_clients tc
  WHERE tc.trainer_id = NEW.trainer_id
    AND tc.status = 'active'
    AND (TG_OP = 'INSERT' OR tc.id <> NEW.id);

  IF active_client_count >= 10 THEN
    RAISE EXCEPTION 'trainer client limit exceeded'
      USING ERRCODE = '23514';
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trainer_client_limit_trigger
ON public.trainer_clients;

CREATE TRIGGER trainer_client_limit_trigger
BEFORE INSERT OR UPDATE OF trainer_id, status
ON public.trainer_clients
FOR EACH ROW
EXECUTE FUNCTION public.enforce_trainer_client_limit();
