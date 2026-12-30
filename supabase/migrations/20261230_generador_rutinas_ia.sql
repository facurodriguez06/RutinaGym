BEGIN;

-- Registro de generaciones y refinamientos de rutinas con IA para cuota diaria
-- (10 solicitudes no fallidas en ventana móvil de 24 horas por usuario activo).
CREATE TABLE IF NOT EXISTS public.ai_routine_generations (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  mode text NOT NULL CHECK (mode IN ('generate', 'refine')),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  provider text CHECK (provider IS NULL OR provider IN ('gemini', 'openrouter')),
  input_summary jsonb NOT NULL DEFAULT '{}'::jsonb CHECK (pg_column_size(input_summary) <= 2048),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS ai_routine_generations_user_created_idx
  ON public.ai_routine_generations (user_id, created_at DESC);

ALTER TABLE public.ai_routine_generations ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ai_routine_generations FROM PUBLIC, anon, authenticated;
GRANT SELECT ON TABLE public.ai_routine_generations TO authenticated;
GRANT INSERT (id, user_id, mode, input_summary) ON TABLE public.ai_routine_generations TO authenticated;

-- Sin GRANT UPDATE ni DELETE para authenticated para impedir evadir la cuota diaria.
-- Solo el backend con service_role transiciona pending -> completed|failed.
-- Al eliminar la cuenta, las filas se borran en cascada vía ON DELETE CASCADE.

DROP POLICY IF EXISTS ai_routine_generations_select_owner ON public.ai_routine_generations;
CREATE POLICY ai_routine_generations_select_owner ON public.ai_routine_generations
  FOR SELECT TO authenticated
  USING (
    user_id = (SELECT auth.uid()) AND EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.id = ai_routine_generations.user_id AND p.status = 'active'
    )
  );

DROP POLICY IF EXISTS ai_routine_generations_insert_owner ON public.ai_routine_generations;
CREATE POLICY ai_routine_generations_insert_owner ON public.ai_routine_generations
  FOR INSERT TO authenticated
  WITH CHECK (
    user_id = (SELECT auth.uid()) AND EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.id = ai_routine_generations.user_id AND p.status = 'active'
    )
  );

DROP POLICY IF EXISTS ai_routine_generations_update_owner ON public.ai_routine_generations;

-- El bloqueo FOR NO KEY UPDATE sobre public.profiles serializa altas concurrentes del mismo titular.
CREATE OR REPLACE FUNCTION public.enforce_ai_routine_rate_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (SELECT auth.uid()) IS DISTINCT FROM NEW.user_id THEN
    RAISE EXCEPTION 'Generación de rutina fuera de alcance' USING ERRCODE = '42501';
  END IF;

  PERFORM 1 FROM public.profiles
    WHERE id = NEW.user_id AND status = 'active'
    FOR NO KEY UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cuenta inactiva' USING ERRCODE = '42501';
  END IF;

  IF (
    SELECT count(*) FROM public.ai_routine_generations
    WHERE user_id = NEW.user_id
      AND created_at > now() - interval '24 hours'
      AND status <> 'failed'
  ) >= 10 THEN
    RAISE EXCEPTION 'Límite diario de rutinas con IA alcanzado' USING ERRCODE = 'VAI01';
  END IF;

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_ai_routine_rate_limit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS enforce_ai_routine_rate_limit ON public.ai_routine_generations;
CREATE TRIGGER enforce_ai_routine_rate_limit
  BEFORE INSERT ON public.ai_routine_generations FOR EACH ROW
  EXECUTE FUNCTION public.enforce_ai_routine_rate_limit();

DROP TRIGGER IF EXISTS ai_routine_generations_updated_at ON public.ai_routine_generations;
CREATE TRIGGER ai_routine_generations_updated_at
  BEFORE UPDATE ON public.ai_routine_generations FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

COMMIT;
