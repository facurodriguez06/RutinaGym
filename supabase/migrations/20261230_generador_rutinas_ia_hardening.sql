BEGIN;

-- Endurecimiento de seguridad de Fase 4:
-- Evita que un cliente autenticado actualice status='failed' directamente vía Data API
-- para evadir el límite diario de 10 generaciones/refinamientos cada 24 horas.
-- Solo el backend con service_role puede transicionar pending -> completed|failed.
REVOKE UPDATE ON TABLE public.ai_routine_generations FROM authenticated;
DROP POLICY IF EXISTS ai_routine_generations_update_owner ON public.ai_routine_generations;

-- Límite de tamaño de input_summary para impedir inserciones sobredimensionadas.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint
    WHERE conname = 'ai_routine_generations_input_summary_size_chk'
      AND conrelid = 'public.ai_routine_generations'::regclass
  ) THEN
    ALTER TABLE public.ai_routine_generations
      ADD CONSTRAINT ai_routine_generations_input_summary_size_chk
      CHECK (pg_column_size(input_summary) <= 2048);
  END IF;
END;
$$;

COMMIT;
