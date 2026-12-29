BEGIN;

-- La fase utiliza el JSONB routines.data existente. Los snapshots conservan
-- el nombre y la configuración aun cuando se elimina el ejercicio original.
ALTER TABLE public.training_history
  ADD COLUMN IF NOT EXISTS exercise_snapshots jsonb NOT NULL DEFAULT '{}'::jsonb;

ALTER TABLE public.routines
  ADD COLUMN IF NOT EXISTS deleted_at timestamptz;

-- Las escrituras de /api/state usan el JWT del usuario. Declarar los permisos
-- para que los upserts y la baja lógica funcionen con RLS sin grants por defecto.
GRANT SELECT ON TABLE public.profiles TO authenticated;
GRANT INSERT (id, display_name, training_mode, theme_mode, accent_color, weight_unit),
  UPDATE (id, display_name, training_mode, theme_mode, accent_color, weight_unit)
  ON TABLE public.profiles TO authenticated;

GRANT SELECT, INSERT, UPDATE ON TABLE
  public.routines, public.training_history, public.gamification,
  public.water_state, public.nutrition_goals, public.nutrition_meals
  TO authenticated;

-- Los guardados de clientes desactualizados no reactivan las rutinas eliminadas.
CREATE OR REPLACE FUNCTION public.keep_routine_deletion()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  IF OLD.deleted_at IS NOT NULL THEN
    RETURN OLD;
  END IF;
  IF NEW.deleted_at IS NOT NULL THEN
    NEW.is_active := false;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS routines_keep_deletion ON public.routines;
CREATE TRIGGER routines_keep_deletion
  BEFORE UPDATE ON public.routines FOR EACH ROW
  EXECUTE FUNCTION public.keep_routine_deletion();

CREATE TABLE IF NOT EXISTS public.custom_exercises (
  id text PRIMARY KEY CHECK (id ~ '^custom-[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$'),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  name text NOT NULL CHECK (
    char_length(name) <= 100 AND btrim(name) <> ''
    AND name !~* '[<>[:cntrl:]]|[[:alpha:]][[:alnum:]+.-]*://|(javascript|data|vbscript):|www\.'
  ),
  muscle_group text NOT NULL CHECK (muscle_group IN (
    'pierna_gluteo', 'pecho', 'espalda', 'hombros_trapecios', 'biceps_antebrazo', 'triceps', 'core', 'cardio'
  )),
  equipment text NOT NULL CHECK (equipment IN (
    'barra', 'mancuernas', 'maquina', 'polea', 'peso_corporal', 'kettlebell', 'bandas', 'otro'
  )),
  movement_pattern text CHECK (movement_pattern IN (
    'empuje', 'traccion', 'dominante_rodilla', 'dominante_cadera', 'aislamiento', 'core'
  )),
  notes text CHECK (
    char_length(notes) <= 500
    AND regexp_replace(notes, E'[\n\t]', '', 'g') !~* '[<>[:cntrl:]]|[[:alpha:]][[:alnum:]+.-]*://|(javascript|data|vbscript):|www\.'
  ),
  default_sets integer NOT NULL DEFAULT 3 CHECK (default_sets BETWEEN 1 AND 20),
  default_reps text NOT NULL DEFAULT '8-12' CHECK (
    CASE
      WHEN default_reps ~ '^([1-9][0-9]?|100)(-([1-9][0-9]?|100))?$'
      THEN split_part(default_reps, '-', 1)::integer <=
        COALESCE(NULLIF(split_part(default_reps, '-', 2), '')::integer, 100)
      ELSE false
    END
  ),
  default_rest_sec integer NOT NULL DEFAULT 90 CHECK (default_rest_sec BETWEEN 15 AND 600),
  archived boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS custom_exercises_user_id_idx ON public.custom_exercises (user_id);

ALTER TABLE public.custom_exercises ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.custom_exercises FROM PUBLIC, anon, authenticated;
GRANT SELECT, DELETE ON TABLE public.custom_exercises TO authenticated;
GRANT INSERT (id, user_id, name, muscle_group, equipment, movement_pattern, notes,
  default_sets, default_reps, default_rest_sec, archived) ON public.custom_exercises TO authenticated;
GRANT UPDATE (name, muscle_group, equipment, movement_pattern, notes, default_sets,
  default_reps, default_rest_sec, archived) ON public.custom_exercises TO authenticated;

DROP POLICY IF EXISTS custom_exercises_owner ON public.custom_exercises;
CREATE POLICY custom_exercises_owner ON public.custom_exercises
  FOR ALL TO authenticated
  USING (
    user_id = (SELECT auth.uid()) AND EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.id = custom_exercises.user_id AND p.status = 'active'
    )
  )
  WITH CHECK (
    user_id = (SELECT auth.uid()) AND EXISTS (
      SELECT 1 FROM public.profiles p WHERE p.id = custom_exercises.user_id AND p.status = 'active'
    )
  );

-- El bloqueo de la fila del perfil serializa las altas para el mismo dueño.
-- El conteo incluye los archivados. El borrado de la API libera ese cupo.
CREATE OR REPLACE FUNCTION public.enforce_custom_exercise_limit()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF (SELECT auth.uid()) IS DISTINCT FROM NEW.user_id THEN
    RAISE EXCEPTION 'Ejercicio personalizado fuera de alcance' USING ERRCODE = '42501';
  END IF;

  PERFORM 1 FROM public.profiles
    WHERE id = NEW.user_id AND status = 'active'
    FOR NO KEY UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cuenta inactiva' USING ERRCODE = '42501';
  END IF;

  IF (SELECT count(*) FROM public.custom_exercises WHERE user_id = NEW.user_id) >= 200 THEN
    RAISE EXCEPTION 'Límite de ejercicios personalizados' USING ERRCODE = 'VCR01';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.enforce_custom_exercise_limit() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS enforce_custom_exercise_limit ON public.custom_exercises;
CREATE TRIGGER enforce_custom_exercise_limit
  BEFORE INSERT ON public.custom_exercises FOR EACH ROW
  EXECUTE FUNCTION public.enforce_custom_exercise_limit();

DROP TRIGGER IF EXISTS custom_exercises_updated_at ON public.custom_exercises;
CREATE TRIGGER custom_exercises_updated_at
  BEFORE UPDATE ON public.custom_exercises FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

COMMIT;
