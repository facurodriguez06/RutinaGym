BEGIN;

-- 1. Lock search_path on public.set_updated_at()
ALTER FUNCTION public.set_updated_at() SET search_path = '';

-- 2. Revoke RPC execution of SECURITY DEFINER trigger functions from client roles
REVOKE ALL ON FUNCTION public.protect_profile_privileged_columns() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.sync_auth_user_id_from_user_id() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.enforce_single_active_duo_link() FROM PUBLIC, anon, authenticated;

-- Keep is_admin() callable by authenticated (for admin RLS) while blocking anon
REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- Note: get_active_duo_partner_summary() and is_active_duo_partner(text, uuid)
-- remain intentionally executable by authenticated for Duo RLS and UI summary.

-- 3. Optimize 46 RLS policies from Phases 1-2 to wrap auth.uid() in (select auth.uid())
-- so Postgres evaluates auth.uid() once per statement instead of once per row.

-- profiles (4)
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = id);

DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

DROP POLICY IF EXISTS profiles_delete_own ON public.profiles;
CREATE POLICY profiles_delete_own ON public.profiles
  FOR DELETE TO authenticated
  USING ((select auth.uid()) = id);

-- duo_links (1)
DROP POLICY IF EXISTS duo_links_select_own ON public.duo_links;
CREATE POLICY duo_links_select_own ON public.duo_links
  FOR SELECT TO authenticated
  USING (((select auth.uid()) = user_a) OR ((select auth.uid()) = user_b));

-- duo_invites (1)
DROP POLICY IF EXISTS duo_invites_select_own ON public.duo_invites;
CREATE POLICY duo_invites_select_own ON public.duo_invites
  FOR SELECT TO authenticated
  USING ((select auth.uid()) = creator_user_id);

-- Core user-owned tables: routines, training_history, gamification, water_state, nutrition_goals, nutrition_meals (24)
DO $$
DECLARE
  v_table text;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'routines',
    'training_history',
    'gamification',
    'water_state',
    'nutrition_goals',
    'nutrition_meals'
  ] LOOP
    IF to_regclass(format('public.%I', v_table)) IS NOT NULL THEN
      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', v_table || '_select_own', v_table);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING ((((select auth.uid()) = auth_user_id) OR (((select auth.uid()))::text = user_id)))',
        v_table || '_select_own', v_table
      );

      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', v_table || '_insert_own', v_table);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (((((select auth.uid()))::text = user_id) AND ((auth_user_id IS NULL) OR (auth_user_id = (select auth.uid())))))',
        v_table || '_insert_own', v_table
      );

      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', v_table || '_update_own', v_table);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING ((((select auth.uid()) = auth_user_id) OR (((select auth.uid()))::text = user_id))) WITH CHECK (((((select auth.uid()))::text = user_id) AND ((auth_user_id IS NULL) OR (auth_user_id = (select auth.uid())))))',
        v_table || '_update_own', v_table
      );

      EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', v_table || '_delete_own', v_table);
      EXECUTE format(
        'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING ((((select auth.uid()) = auth_user_id) OR (((select auth.uid()))::text = user_id)))',
        v_table || '_delete_own', v_table
      );
    END IF;
  END LOOP;
END;
$$;

-- routine_days (4)
DO $$
BEGIN
  IF to_regclass('public.routine_days') IS NOT NULL THEN
    DROP POLICY IF EXISTS routine_days_select_own ON public.routine_days;
    CREATE POLICY routine_days_select_own ON public.routine_days
      FOR SELECT TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.routines r
        WHERE r.id = routine_days.routine_id
          AND (((select auth.uid()) = r.auth_user_id) OR (((select auth.uid()))::text = r.user_id))
      ));

    DROP POLICY IF EXISTS routine_days_insert_own ON public.routine_days;
    CREATE POLICY routine_days_insert_own ON public.routine_days
      FOR INSERT TO authenticated
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.routines r
        WHERE r.id = routine_days.routine_id
          AND (((select auth.uid()) = r.auth_user_id) OR (((select auth.uid()))::text = r.user_id))
      ));

    DROP POLICY IF EXISTS routine_days_update_own ON public.routine_days;
    CREATE POLICY routine_days_update_own ON public.routine_days
      FOR UPDATE TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.routines r
        WHERE r.id = routine_days.routine_id
          AND (((select auth.uid()) = r.auth_user_id) OR (((select auth.uid()))::text = r.user_id))
      ))
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.routines r
        WHERE r.id = routine_days.routine_id
          AND (((select auth.uid()) = r.auth_user_id) OR (((select auth.uid()))::text = r.user_id))
      ));

    DROP POLICY IF EXISTS routine_days_delete_own ON public.routine_days;
    CREATE POLICY routine_days_delete_own ON public.routine_days
      FOR DELETE TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.routines r
        WHERE r.id = routine_days.routine_id
          AND (((select auth.uid()) = r.auth_user_id) OR (((select auth.uid()))::text = r.user_id))
      ));
  END IF;
END;
$$;

-- routine_exercises (4)
DO $$
BEGIN
  IF to_regclass('public.routine_exercises') IS NOT NULL THEN
    DROP POLICY IF EXISTS routine_exercises_select_own ON public.routine_exercises;
    CREATE POLICY routine_exercises_select_own ON public.routine_exercises
      FOR SELECT TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.routine_days d
        JOIN public.routines r ON r.id = d.routine_id
        WHERE d.id = routine_exercises.routine_day_id
          AND (((select auth.uid()) = r.auth_user_id) OR (((select auth.uid()))::text = r.user_id))
      ));

    DROP POLICY IF EXISTS routine_exercises_insert_own ON public.routine_exercises;
    CREATE POLICY routine_exercises_insert_own ON public.routine_exercises
      FOR INSERT TO authenticated
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.routine_days d
        JOIN public.routines r ON r.id = d.routine_id
        WHERE d.id = routine_exercises.routine_day_id
          AND (((select auth.uid()) = r.auth_user_id) OR (((select auth.uid()))::text = r.user_id))
      ));

    DROP POLICY IF EXISTS routine_exercises_update_own ON public.routine_exercises;
    CREATE POLICY routine_exercises_update_own ON public.routine_exercises
      FOR UPDATE TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.routine_days d
        JOIN public.routines r ON r.id = d.routine_id
        WHERE d.id = routine_exercises.routine_day_id
          AND (((select auth.uid()) = r.auth_user_id) OR (((select auth.uid()))::text = r.user_id))
      ))
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.routine_days d
        JOIN public.routines r ON r.id = d.routine_id
        WHERE d.id = routine_exercises.routine_day_id
          AND (((select auth.uid()) = r.auth_user_id) OR (((select auth.uid()))::text = r.user_id))
      ));

    DROP POLICY IF EXISTS routine_exercises_delete_own ON public.routine_exercises;
    CREATE POLICY routine_exercises_delete_own ON public.routine_exercises
      FOR DELETE TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.routine_days d
        JOIN public.routines r ON r.id = d.routine_id
        WHERE d.id = routine_exercises.routine_day_id
          AND (((select auth.uid()) = r.auth_user_id) OR (((select auth.uid()))::text = r.user_id))
      ));
  END IF;
END;
$$;

-- ai_conversations (4, preserves existing TO public role)
DO $$
BEGIN
  IF to_regclass('public.ai_conversations') IS NOT NULL THEN
    DROP POLICY IF EXISTS ai_conversations_select_own ON public.ai_conversations;
    CREATE POLICY ai_conversations_select_own ON public.ai_conversations
      FOR SELECT TO public
      USING ((select auth.uid()) = user_id);

    DROP POLICY IF EXISTS ai_conversations_insert_own ON public.ai_conversations;
    CREATE POLICY ai_conversations_insert_own ON public.ai_conversations
      FOR INSERT TO public
      WITH CHECK ((select auth.uid()) = user_id);

    DROP POLICY IF EXISTS ai_conversations_update_own ON public.ai_conversations;
    CREATE POLICY ai_conversations_update_own ON public.ai_conversations
      FOR UPDATE TO public
      USING ((select auth.uid()) = user_id)
      WITH CHECK ((select auth.uid()) = user_id);

    DROP POLICY IF EXISTS ai_conversations_delete_own ON public.ai_conversations;
    CREATE POLICY ai_conversations_delete_own ON public.ai_conversations
      FOR DELETE TO public
      USING ((select auth.uid()) = user_id);
  END IF;
END;
$$;

-- ai_messages (4, preserves existing TO public role)
DO $$
BEGIN
  IF to_regclass('public.ai_messages') IS NOT NULL THEN
    DROP POLICY IF EXISTS ai_messages_select_own ON public.ai_messages;
    CREATE POLICY ai_messages_select_own ON public.ai_messages
      FOR SELECT TO public
      USING (EXISTS (
        SELECT 1 FROM public.ai_conversations c
        WHERE c.id = ai_messages.conversation_id
          AND c.user_id = (select auth.uid())
      ));

    DROP POLICY IF EXISTS ai_messages_insert_own ON public.ai_messages;
    CREATE POLICY ai_messages_insert_own ON public.ai_messages
      FOR INSERT TO public
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.ai_conversations c
        WHERE c.id = ai_messages.conversation_id
          AND c.user_id = (select auth.uid())
      ));

    DROP POLICY IF EXISTS ai_messages_update_own ON public.ai_messages;
    CREATE POLICY ai_messages_update_own ON public.ai_messages
      FOR UPDATE TO public
      USING (EXISTS (
        SELECT 1 FROM public.ai_conversations c
        WHERE c.id = ai_messages.conversation_id
          AND c.user_id = (select auth.uid())
      ))
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.ai_conversations c
        WHERE c.id = ai_messages.conversation_id
          AND c.user_id = (select auth.uid())
      ));

    DROP POLICY IF EXISTS ai_messages_delete_own ON public.ai_messages;
    CREATE POLICY ai_messages_delete_own ON public.ai_messages
      FOR DELETE TO public
      USING (EXISTS (
        SELECT 1 FROM public.ai_conversations c
        WHERE c.id = ai_messages.conversation_id
          AND c.user_id = (select auth.uid())
      ));
  END IF;
END;
$$;

-- 4. Covering indexes on the 4 unindexed foreign keys
CREATE INDEX IF NOT EXISTS idx_duo_invites_used_by ON public.duo_invites (used_by);
CREATE INDEX IF NOT EXISTS idx_invite_codes_created_by ON public.invite_codes (created_by);

DO $$
BEGIN
  IF to_regclass('public.routine_days') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_routine_days_routine_id ON public.routine_days (routine_id);
  END IF;
  IF to_regclass('public.routine_exercises') IS NOT NULL THEN
    CREATE INDEX IF NOT EXISTS idx_routine_exercises_routine_day_id ON public.routine_exercises (routine_day_id);
  END IF;
END;
$$;

COMMIT;
