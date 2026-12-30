BEGIN;

-- Prevent zombie-JWT writes from creating auth_user_id = NULL orphan rows
-- after a user is deleted from auth.users.
-- NOTE: Existing legacy rows are NOT modified, and profiles_id_auth_users_fkey
-- is intentionally NOT validated because 23 legacy profiles predate auth.users.

CREATE OR REPLACE FUNCTION public.sync_auth_user_id_from_user_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  v_user_id_text text;
  v_candidate_uuid uuid;
  v_is_authenticated boolean;
BEGIN
  v_user_id_text := NEW.user_id::text;
  v_is_authenticated := COALESCE(current_setting('role', true), '') = 'authenticated';

  IF v_user_id_text IS NOT NULL
     AND v_user_id_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  THEN
    v_candidate_uuid := v_user_id_text::uuid;
    IF NEW.auth_user_id IS NOT NULL AND NEW.auth_user_id <> v_candidate_uuid THEN
      RAISE EXCEPTION 'auth_user_id must match user_id';
    END IF;
    IF EXISTS (SELECT 1 FROM auth.users u WHERE u.id = v_candidate_uuid) THEN
      NEW.auth_user_id := v_candidate_uuid;
    ELSIF v_is_authenticated THEN
      RAISE EXCEPTION 'Authenticated user no longer exists' USING ERRCODE = '42501';
    ELSE
      NEW.auth_user_id := NULL;
    END IF;
  ELSIF v_is_authenticated THEN
    RAISE EXCEPTION 'Authenticated user no longer exists' USING ERRCODE = '42501';
  ELSE
    NEW.auth_user_id := NULL;
  END IF;

  RETURN NEW;
END;
$function$;

REVOKE ALL ON FUNCTION public.sync_auth_user_id_from_user_id() FROM PUBLIC, anon, authenticated;

-- Tighten INSERT and UPDATE WITH CHECK policies on all 6 dual-column user tables
-- so authenticated writes must always resolve to auth_user_id = (select auth.uid()).
DO $$
DECLARE
  v_table text;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'gamification',
    'water_state',
    'routines',
    'training_history',
    'nutrition_goals',
    'nutrition_meals'
  ] LOOP
    IF to_regclass(format('public.%I', v_table)) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', v_table || '_insert_own', v_table);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (((((select auth.uid()))::text = user_id) AND (auth_user_id = (select auth.uid()))))',
        v_table || '_insert_own', v_table
      );

      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', v_table || '_update_own', v_table);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING ((((select auth.uid()) = auth_user_id) OR (((select auth.uid()))::text = user_id))) WITH CHECK (((((select auth.uid()))::text = user_id) AND (auth_user_id = (select auth.uid()))))',
        v_table || '_update_own', v_table
      );
    END IF;
  END LOOP;
END;
$$;

COMMIT;
