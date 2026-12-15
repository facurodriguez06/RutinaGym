-- Idempotent migration for Multi-User Auth, Invite-Only Registration,
-- Google Play Store Account Cascade Deletion, Strict RLS, and Legacy Claim.
-- Target: Supabase PostgreSQL (public + auth schemas).

-- ============================================================================
-- 1. Shared Trigger Helpers
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at := now();
  RETURN NEW;
END;
$$;

-- Automatically keeps auth_user_id synchronized when user_id holds a valid
-- auth.users UUID. Runs as SECURITY DEFINER so authenticated clients inserting
-- rows via RLS do not need direct SELECT privileges on auth.users.
CREATE OR REPLACE FUNCTION public.sync_auth_user_id_from_user_id()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_user_id_text text;
  v_candidate_uuid uuid;
BEGIN
  v_user_id_text := NEW.user_id::text;

  IF v_user_id_text IS NOT NULL
     AND v_user_id_text ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
  THEN
    v_candidate_uuid := v_user_id_text::uuid;
    IF NEW.auth_user_id IS NOT NULL AND NEW.auth_user_id <> v_candidate_uuid THEN
      RAISE EXCEPTION 'auth_user_id must match user_id';
    END IF;
    IF EXISTS (SELECT 1 FROM auth.users u WHERE u.id = v_candidate_uuid) THEN
      NEW.auth_user_id := v_candidate_uuid;
    ELSE
      NEW.auth_user_id := NULL;
    END IF;
  ELSE
    NEW.auth_user_id := NULL;
  END IF;

  RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. public.profiles (Idempotent Create + Column/Constraint Backfill)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'user' CHECK (role IN ('user', 'admin')),
  training_mode text NOT NULL DEFAULT 'solo' CHECK (training_mode IN ('solo', 'duo')),
  theme_mode text NOT NULL DEFAULT 'dark' CHECK (theme_mode IN ('dark', 'light')),
  accent_color text NOT NULL DEFAULT '#10b981',
  weight_unit text NOT NULL DEFAULT 'kg' CHECK (weight_unit IN ('kg', 'lb')),
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Add missing columns if an earlier minimal public.profiles table existed
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS display_name text NOT NULL DEFAULT '';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role text NOT NULL DEFAULT 'user';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS training_mode text NOT NULL DEFAULT 'solo';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS theme_mode text NOT NULL DEFAULT 'dark';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS accent_color text NOT NULL DEFAULT '#10b981';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS weight_unit text NOT NULL DEFAULT 'kg';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Ensure defaults/constraints exist cleanly on pre-existing profiles tables
-- while keeping any legacy un-migrated rows intact via NOT VALID FK.
DO $$
BEGIN
  UPDATE public.profiles SET display_name = '' WHERE display_name IS NULL;
  UPDATE public.profiles SET role = 'user' WHERE role IS NULL;
  UPDATE public.profiles SET training_mode = 'solo' WHERE training_mode IS NULL;
  UPDATE public.profiles SET theme_mode = 'dark' WHERE theme_mode IS NULL;
  UPDATE public.profiles SET accent_color = '#10b981' WHERE accent_color IS NULL;
  UPDATE public.profiles SET weight_unit = 'kg' WHERE weight_unit IS NULL;
  UPDATE public.profiles SET status = 'active' WHERE status IS NULL;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass AND conname = 'profiles_role_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_role_check CHECK (role IN ('user', 'admin'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass AND conname = 'profiles_training_mode_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_training_mode_check CHECK (training_mode IN ('solo', 'duo'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass AND conname = 'profiles_theme_mode_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_theme_mode_check CHECK (theme_mode IN ('dark', 'light'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass AND conname = 'profiles_weight_unit_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_weight_unit_check CHECK (weight_unit IN ('kg', 'lb'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.profiles'::regclass AND conname = 'profiles_status_check'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_status_check CHECK (status IN ('active', 'suspended'));
  END IF;

  IF NOT EXISTS (
    SELECT 1
    FROM pg_constraint c
    JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
    WHERE c.conrelid = 'public.profiles'::regclass
      AND c.contype = 'f'
      AND c.confrelid = 'auth.users'::regclass
      AND a.attname = 'id'
  ) THEN
    ALTER TABLE public.profiles
      ADD CONSTRAINT profiles_id_auth_users_fkey
      FOREIGN KEY (id) REFERENCES auth.users(id) ON DELETE CASCADE NOT VALID;
  END IF;
END $$;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.protect_profile_privileged_columns()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF COALESCE(current_setting('role', true), '') <> 'service_role'
     AND (
       COALESCE(current_setting('role', true), '') IN ('authenticated', 'anon')
       OR session_user NOT IN ('postgres', 'supabase_admin')
     ) THEN
    IF TG_OP = 'INSERT' THEN
      NEW.role := 'user';
      NEW.status := 'active';
    ELSIF TG_OP = 'UPDATE' THEN
      IF NEW.role IS DISTINCT FROM OLD.role OR NEW.status IS DISTINCT FROM OLD.status THEN
        RAISE EXCEPTION 'Cannot modify privileged profile fields';
      END IF;
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_profiles_protect_privileged ON public.profiles;
CREATE TRIGGER trg_profiles_protect_privileged
  BEFORE INSERT OR UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.protect_profile_privileged_columns();

DO $$
BEGIN
  REVOKE UPDATE (role, status) ON public.profiles FROM authenticated, anon;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

-- ============================================================================
-- 3. public.invite_codes & Atomic RPCs (service_role only)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.invite_codes (
  code text PRIMARY KEY,
  label text NOT NULL DEFAULT '',
  created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  max_uses int NOT NULL DEFAULT 1 CHECK (max_uses > 0),
  uses_count int NOT NULL DEFAULT 0 CHECK (uses_count >= 0),
  expires_at timestamptz,
  revoked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.invite_codes ADD COLUMN IF NOT EXISTS label text NOT NULL DEFAULT '';
ALTER TABLE public.invite_codes ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.invite_codes ADD COLUMN IF NOT EXISTS max_uses int NOT NULL DEFAULT 1;
ALTER TABLE public.invite_codes ADD COLUMN IF NOT EXISTS uses_count int NOT NULL DEFAULT 0;
ALTER TABLE public.invite_codes ADD COLUMN IF NOT EXISTS expires_at timestamptz;
ALTER TABLE public.invite_codes ADD COLUMN IF NOT EXISTS revoked boolean NOT NULL DEFAULT false;
ALTER TABLE public.invite_codes ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_invite_codes_active_upper
  ON public.invite_codes (upper(code))
  WHERE revoked = false;

CREATE OR REPLACE FUNCTION public.consume_invite_code(p_code text)
RETURNS SETOF public.invite_codes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_code IS NULL OR length(trim(p_code)) = 0 THEN
    RETURN;
  END IF;

  RETURN QUERY
  UPDATE public.invite_codes
  SET uses_count = uses_count + 1
  WHERE upper(code) = upper(trim(p_code))
    AND revoked = false
    AND (expires_at IS NULL OR expires_at > now())
    AND uses_count < max_uses
  RETURNING *;
END;
$$;

CREATE OR REPLACE FUNCTION public.release_invite_code(p_code text)
RETURNS SETOF public.invite_codes
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF p_code IS NULL OR length(trim(p_code)) = 0 THEN
    RETURN;
  END IF;

  RETURN QUERY
  UPDATE public.invite_codes
  SET uses_count = GREATEST(0, uses_count - 1)
  WHERE upper(code) = upper(trim(p_code))
  RETURNING *;
END;
$$;

REVOKE ALL ON FUNCTION public.consume_invite_code(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.consume_invite_code(text) TO service_role;

REVOKE ALL ON FUNCTION public.release_invite_code(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.release_invite_code(text) TO service_role;

-- Admin check helper (SECURITY DEFINER avoids recursive RLS evaluation on profiles)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.profiles
    WHERE id = auth.uid()
      AND role = 'admin'
      AND status = 'active'
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated, service_role;

-- ============================================================================
-- 4. User-Owned Tables: Ensure Base Tables + auth_user_id ON DELETE CASCADE
-- ============================================================================
-- NOTE ON LEGACY DATA PRESERVATION:
-- Existing tables (especially nutrition_goals & nutrition_meals from
-- 20261212_nutrition_tables.sql, and legacy training tables) may store text keys
-- such as 'facu' / 'alma' or legacy pre-auth UUIDs in `user_id` before those
-- users register in `auth.users`.
-- To preserve legacy rows without breaking or deleting data before claim while
-- guaranteeing Google Play Store full-deletion compliance (`ON DELETE CASCADE`):
--   1. Every user-owned table receives `auth_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE`.
--   2. A BEFORE INSERT OR UPDATE trigger keeps `auth_user_id` synced whenever
--      `user_id` matches an `auth.users(id)` UUID.
--   3. Tables whose `user_id` column is already type `uuid` also receive a
--      `NOT VALID` `FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE`.
--   4. `claim_legacy_user_data(p_legacy_key, p_target_user_id)` transfers
--      legacy `'facu'` / `'alma'` / pre-auth rows non-destructively.

CREATE TABLE IF NOT EXISTS public.routines (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  name text NOT NULL DEFAULT '',
  is_base boolean NOT NULL DEFAULT false,
  is_active boolean NOT NULL DEFAULT false,
  source text NOT NULL DEFAULT 'base',
  data jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.training_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id text NOT NULL,
  date_key text NOT NULL,
  routine_id text,
  facu_trained boolean NOT NULL DEFAULT false,
  alma_trained boolean NOT NULL DEFAULT false,
  deleted boolean NOT NULL DEFAULT false,
  water jsonb,
  weights jsonb,
  completed_sets jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, date_key)
);

CREATE TABLE IF NOT EXISTS public.gamification (
  user_id text PRIMARY KEY,
  points integer NOT NULL DEFAULT 0,
  streak integer NOT NULL DEFAULT 0,
  freezes integer NOT NULL DEFAULT 0,
  frozen_days jsonb NOT NULL DEFAULT '[]'::jsonb,
  achievements jsonb NOT NULL DEFAULT '[]'::jsonb,
  last_reset bigint NOT NULL DEFAULT 0,
  last_rescue_prompt_date text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.water_state (
  user_id text PRIMARY KEY,
  current_water_ml integer NOT NULL DEFAULT 0,
  goal_ml integer NOT NULL DEFAULT 2500,
  last_updated_date text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.nutrition_goals (
  user_id text PRIMARY KEY,
  calories_goal integer NOT NULL DEFAULT 2200,
  protein_goal numeric NOT NULL DEFAULT 150,
  carbs_goal numeric NOT NULL DEFAULT 240,
  fat_goal numeric NOT NULL DEFAULT 70,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.nutrition_meals (
  id text PRIMARY KEY,
  user_id text NOT NULL,
  date_key text NOT NULL,
  meal_type text NOT NULL,
  meal_name text NOT NULL,
  items jsonb NOT NULL DEFAULT '[]'::jsonb,
  totals jsonb NOT NULL DEFAULT '{}'::jsonb,
  confidence text NOT NULL DEFAULT 'media',
  brief_note text NOT NULL DEFAULT '',
  user_note text NOT NULL DEFAULT '',
  deleted boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

DO $$
DECLARE
  v_table text;
  v_user_id_type text;
  v_fk_name text;
  v_uid_fk_name text;
  v_trg_name text;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'routines',
    'training_history',
    'gamification',
    'water_state',
    'nutrition_goals',
    'nutrition_meals'
  ]
  LOOP
    -- 1. Add auth_user_id column if missing
    EXECUTE format('ALTER TABLE public.%I ADD COLUMN IF NOT EXISTS auth_user_id uuid;', v_table);

    -- 2. Ensure ON DELETE CASCADE FK on auth_user_id -> auth.users(id)
    v_fk_name := v_table || '_auth_user_id_fkey';
    IF NOT EXISTS (
      SELECT 1
      FROM pg_constraint
      WHERE conrelid = format('public.%I', v_table)::regclass
        AND conname = v_fk_name
    ) THEN
      EXECUTE format(
        'ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE CASCADE;',
        v_table,
        v_fk_name
      );
    END IF;

    -- 3. Index auth_user_id for fast RLS and cascade lookups
    EXECUTE format(
      'CREATE INDEX IF NOT EXISTS %I ON public.%I (auth_user_id);',
      'idx_' || v_table || '_auth_user_id',
      v_table
    );

    -- 4. Backfill auth_user_id where user_id already holds an existing auth.users UUID
    EXECUTE format(
      'UPDATE public.%I tbl
       SET auth_user_id = tbl.user_id::uuid
       FROM auth.users u
       WHERE tbl.auth_user_id IS NULL
         AND tbl.user_id::text ~* ''^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$''
         AND u.id = tbl.user_id::uuid;',
      v_table
    );

    -- 5. If user_id is already type uuid, add a NOT VALID ON DELETE CASCADE FK on user_id too
    SELECT data_type
    INTO v_user_id_type
    FROM information_schema.columns
    WHERE table_schema = 'public'
      AND table_name = v_table
      AND column_name = 'user_id';

    IF v_user_id_type = 'uuid' THEN
      v_uid_fk_name := v_table || '_user_id_auth_users_fkey';
      IF NOT EXISTS (
        SELECT 1
        FROM pg_constraint c
        JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
        WHERE c.conrelid = format('public.%I', v_table)::regclass
          AND c.contype = 'f'
          AND c.confrelid = 'auth.users'::regclass
          AND a.attname = 'user_id'
      ) THEN
        EXECUTE format(
          'ALTER TABLE public.%I ADD CONSTRAINT %I FOREIGN KEY (user_id) REFERENCES auth.users(id) ON DELETE CASCADE NOT VALID;',
          v_table,
          v_uid_fk_name
        );
      END IF;
    END IF;

    -- 6. Attach automatic auth_user_id sync trigger
    v_trg_name := 'trg_' || v_table || '_sync_auth_user_id';
    EXECUTE format('DROP TRIGGER IF EXISTS %I ON public.%I;', v_trg_name, v_table);
    EXECUTE format(
      'CREATE TRIGGER %I BEFORE INSERT OR UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.sync_auth_user_id_from_user_id();',
      v_trg_name,
      v_table
    );
  END LOOP;
END $$;

-- ============================================================================
-- 5. Strict Row Level Security (RLS)
-- ============================================================================

-- Remove any prior permissive or legacy policies before applying strict policies
DO $$
DECLARE
  pol RECORD;
BEGIN
  FOR pol IN
    SELECT schemaname, tablename, policyname
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename IN (
        'profiles',
        'invite_codes',
        'routines',
        'routine_days',
        'routine_exercises',
        'training_history',
        'gamification',
        'water_state',
        'nutrition_goals',
        'nutrition_meals'
      )
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON %I.%I;', pol.policyname, pol.schemaname, pol.tablename);
  END LOOP;
END $$;

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invite_codes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.routines ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.training_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gamification ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.water_state ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nutrition_goals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.nutrition_meals ENABLE ROW LEVEL SECURITY;

-- 5a. profiles: strict self-access (auth.uid() = id)
DROP POLICY IF EXISTS profiles_select_own ON public.profiles;
CREATE POLICY profiles_select_own ON public.profiles
  FOR SELECT TO authenticated
  USING (auth.uid() = id);

DROP POLICY IF EXISTS profiles_insert_own ON public.profiles;
CREATE POLICY profiles_insert_own ON public.profiles
  FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS profiles_update_own ON public.profiles;
CREATE POLICY profiles_update_own ON public.profiles
  FOR UPDATE TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS profiles_delete_own ON public.profiles;
CREATE POLICY profiles_delete_own ON public.profiles
  FOR DELETE TO authenticated
  USING (auth.uid() = id);

-- 5b. invite_codes: admins (active profile with role='admin') or service_role only
DROP POLICY IF EXISTS invite_codes_select_admin ON public.invite_codes;
CREATE POLICY invite_codes_select_admin ON public.invite_codes
  FOR SELECT TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS invite_codes_insert_admin ON public.invite_codes;
CREATE POLICY invite_codes_insert_admin ON public.invite_codes
  FOR INSERT TO authenticated
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS invite_codes_update_admin ON public.invite_codes;
CREATE POLICY invite_codes_update_admin ON public.invite_codes
  FOR UPDATE TO authenticated
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

DROP POLICY IF EXISTS invite_codes_delete_admin ON public.invite_codes;
CREATE POLICY invite_codes_delete_admin ON public.invite_codes
  FOR DELETE TO authenticated
  USING (public.is_admin());

DROP POLICY IF EXISTS invite_codes_service_role_all ON public.invite_codes;
CREATE POLICY invite_codes_service_role_all ON public.invite_codes
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

-- 5c. User-owned tables: per-operation strict auth.uid() policies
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
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', v_table || '_select_own', v_table);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (auth.uid() = auth_user_id OR auth.uid()::text = user_id::text);',
      v_table || '_select_own',
      v_table
    );

    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', v_table || '_insert_own', v_table);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR INSERT TO authenticated WITH CHECK (auth.uid()::text = user_id::text AND (auth_user_id IS NULL OR auth_user_id = auth.uid()));',
      v_table || '_insert_own',
      v_table
    );

    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', v_table || '_update_own', v_table);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR UPDATE TO authenticated USING (auth.uid() = auth_user_id OR auth.uid()::text = user_id::text) WITH CHECK (auth.uid()::text = user_id::text AND (auth_user_id IS NULL OR auth_user_id = auth.uid()));',
      v_table || '_update_own',
      v_table
    );

    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', v_table || '_delete_own', v_table);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR DELETE TO authenticated USING (auth.uid() = auth_user_id OR auth.uid()::text = user_id::text);',
      v_table || '_delete_own',
      v_table
    );
  END LOOP;
END $$;

-- 5d. Optional normalized routine child tables (if present in DB)
DO $$
DECLARE
  v_fk RECORD;
BEGIN
  IF to_regclass('public.routine_days') IS NOT NULL THEN
    -- Ensure ON DELETE CASCADE on parent FKs so auth user deletion never fails on FK constraints
    FOR v_fk IN
      SELECT c.conname, a.attname, c.confrelid::regclass::text AS ref_table
      FROM pg_constraint c
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
      WHERE c.conrelid = 'public.routine_days'::regclass
        AND c.contype = 'f'
        AND c.confdeltype <> 'c'
        AND a.attname IN ('routine_id', 'auth_user_id')
    LOOP
      EXECUTE format('ALTER TABLE public.routine_days DROP CONSTRAINT IF EXISTS %I;', v_fk.conname);
      IF v_fk.attname = 'routine_id' THEN
        ALTER TABLE public.routine_days
          ADD CONSTRAINT routine_days_routine_id_fkey
          FOREIGN KEY (routine_id) REFERENCES public.routines(id) ON DELETE CASCADE NOT VALID;
      ELSIF v_fk.attname = 'auth_user_id' THEN
        ALTER TABLE public.routine_days
          ADD CONSTRAINT routine_days_auth_user_id_fkey
          FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE CASCADE NOT VALID;
      END IF;
    END LOOP;

    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'routine_days' AND column_name = 'routine_id'
    ) AND NOT EXISTS (
      SELECT 1
      FROM pg_constraint c
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
      WHERE c.conrelid = 'public.routine_days'::regclass
        AND c.contype = 'f'
        AND a.attname = 'routine_id'
    ) THEN
      ALTER TABLE public.routine_days
        ADD CONSTRAINT routine_days_routine_id_fkey
        FOREIGN KEY (routine_id) REFERENCES public.routines(id) ON DELETE CASCADE NOT VALID;
    END IF;

    ALTER TABLE public.routine_days ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS routine_days_select_own ON public.routine_days;
    CREATE POLICY routine_days_select_own ON public.routine_days
      FOR SELECT TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.routines r
        WHERE r.id = routine_id AND (auth.uid() = r.auth_user_id OR auth.uid()::text = r.user_id::text)
      ));

    DROP POLICY IF EXISTS routine_days_insert_own ON public.routine_days;
    CREATE POLICY routine_days_insert_own ON public.routine_days
      FOR INSERT TO authenticated
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.routines r
        WHERE r.id = routine_id AND (auth.uid() = r.auth_user_id OR auth.uid()::text = r.user_id::text)
      ));

    DROP POLICY IF EXISTS routine_days_update_own ON public.routine_days;
    CREATE POLICY routine_days_update_own ON public.routine_days
      FOR UPDATE TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.routines r
        WHERE r.id = routine_id AND (auth.uid() = r.auth_user_id OR auth.uid()::text = r.user_id::text)
      ))
      WITH CHECK (EXISTS (
        SELECT 1 FROM public.routines r
        WHERE r.id = routine_id AND (auth.uid() = r.auth_user_id OR auth.uid()::text = r.user_id::text)
      ));

    DROP POLICY IF EXISTS routine_days_delete_own ON public.routine_days;
    CREATE POLICY routine_days_delete_own ON public.routine_days
      FOR DELETE TO authenticated
      USING (EXISTS (
        SELECT 1 FROM public.routines r
        WHERE r.id = routine_id AND (auth.uid() = r.auth_user_id OR auth.uid()::text = r.user_id::text)
      ));
  END IF;

  IF to_regclass('public.routine_exercises') IS NOT NULL THEN
    -- Ensure ON DELETE CASCADE on parent FKs so auth user deletion never fails on FK constraints
    FOR v_fk IN
      SELECT c.conname, a.attname
      FROM pg_constraint c
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
      WHERE c.conrelid = 'public.routine_exercises'::regclass
        AND c.contype = 'f'
        AND c.confdeltype <> 'c'
        AND a.attname IN ('routine_day_id', 'routine_id', 'auth_user_id')
    LOOP
      EXECUTE format('ALTER TABLE public.routine_exercises DROP CONSTRAINT IF EXISTS %I;', v_fk.conname);
      IF v_fk.attname = 'routine_day_id' THEN
        ALTER TABLE public.routine_exercises
          ADD CONSTRAINT routine_exercises_routine_day_id_fkey
          FOREIGN KEY (routine_day_id) REFERENCES public.routine_days(id) ON DELETE CASCADE NOT VALID;
      ELSIF v_fk.attname = 'routine_id' THEN
        ALTER TABLE public.routine_exercises
          ADD CONSTRAINT routine_exercises_routine_id_fkey
          FOREIGN KEY (routine_id) REFERENCES public.routines(id) ON DELETE CASCADE NOT VALID;
      ELSIF v_fk.attname = 'auth_user_id' THEN
        ALTER TABLE public.routine_exercises
          ADD CONSTRAINT routine_exercises_auth_user_id_fkey
          FOREIGN KEY (auth_user_id) REFERENCES auth.users(id) ON DELETE CASCADE NOT VALID;
      END IF;
    END LOOP;

    IF EXISTS (
      SELECT 1 FROM information_schema.columns
      WHERE table_schema = 'public' AND table_name = 'routine_exercises' AND column_name = 'routine_day_id'
    ) AND NOT EXISTS (
      SELECT 1
      FROM pg_constraint c
      JOIN pg_attribute a ON a.attrelid = c.conrelid AND a.attnum = ANY(c.conkey)
      WHERE c.conrelid = 'public.routine_exercises'::regclass
        AND c.contype = 'f'
        AND a.attname = 'routine_day_id'
    ) THEN
      ALTER TABLE public.routine_exercises
        ADD CONSTRAINT routine_exercises_routine_day_id_fkey
        FOREIGN KEY (routine_day_id) REFERENCES public.routine_days(id) ON DELETE CASCADE NOT VALID;
    END IF;

    ALTER TABLE public.routine_exercises ENABLE ROW LEVEL SECURITY;

    DROP POLICY IF EXISTS routine_exercises_select_own ON public.routine_exercises;
    CREATE POLICY routine_exercises_select_own ON public.routine_exercises
      FOR SELECT TO authenticated
      USING (EXISTS (
        SELECT 1
        FROM public.routine_days d
        JOIN public.routines r ON r.id = d.routine_id
        WHERE d.id = routine_day_id AND (auth.uid() = r.auth_user_id OR auth.uid()::text = r.user_id::text)
      ));

    DROP POLICY IF EXISTS routine_exercises_insert_own ON public.routine_exercises;
    CREATE POLICY routine_exercises_insert_own ON public.routine_exercises
      FOR INSERT TO authenticated
      WITH CHECK (EXISTS (
        SELECT 1
        FROM public.routine_days d
        JOIN public.routines r ON r.id = d.routine_id
        WHERE d.id = routine_day_id AND (auth.uid() = r.auth_user_id OR auth.uid()::text = r.user_id::text)
      ));

    DROP POLICY IF EXISTS routine_exercises_update_own ON public.routine_exercises;
    CREATE POLICY routine_exercises_update_own ON public.routine_exercises
      FOR UPDATE TO authenticated
      USING (EXISTS (
        SELECT 1
        FROM public.routine_days d
        JOIN public.routines r ON r.id = d.routine_id
        WHERE d.id = routine_day_id AND (auth.uid() = r.auth_user_id OR auth.uid()::text = r.user_id::text)
      ))
      WITH CHECK (EXISTS (
        SELECT 1
        FROM public.routine_days d
        JOIN public.routines r ON r.id = d.routine_id
        WHERE d.id = routine_day_id AND (auth.uid() = r.auth_user_id OR auth.uid()::text = r.user_id::text)
      ));

    DROP POLICY IF EXISTS routine_exercises_delete_own ON public.routine_exercises;
    CREATE POLICY routine_exercises_delete_own ON public.routine_exercises
      FOR DELETE TO authenticated
      USING (EXISTS (
        SELECT 1
        FROM public.routine_days d
        JOIN public.routines r ON r.id = d.routine_id
        WHERE d.id = routine_day_id AND (auth.uid() = r.auth_user_id OR auth.uid()::text = r.user_id::text)
      ));
  END IF;
END $$;

-- ============================================================================
-- 6. Non-Destructive Legacy Claim Helper (service_role only)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.claim_legacy_user_data(
  p_legacy_key text,
  p_target_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_legacy text := trim(COALESCE(p_legacy_key, ''));
  v_col_type text;
  v_rows int := 0;
  v_routines int := 0;
  v_history int := 0;
  v_gamification int := 0;
  v_water int := 0;
  v_goals int := 0;
  v_meals int := 0;
  v_legacy_profile RECORD;
BEGIN
  IF v_legacy = '' THEN
    RAISE EXCEPTION 'p_legacy_key cannot be empty';
  END IF;

  IF p_target_user_id IS NULL OR NOT EXISTS (SELECT 1 FROM auth.users WHERE id = p_target_user_id) THEN
    RAISE EXCEPTION 'Target auth.users record % does not exist', p_target_user_id;
  END IF;

  IF v_legacy = p_target_user_id::text THEN
    RETURN jsonb_build_object(
      'legacy_key', v_legacy,
      'target_user_id', p_target_user_id,
      'status', 'noop_same_id'
    );
  END IF;

  -- Merge legacy profile metadata if a pre-auth profile row matches v_legacy
  IF v_legacy ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    SELECT * INTO v_legacy_profile FROM public.profiles WHERE id = v_legacy::uuid LIMIT 1;
    IF FOUND THEN
      INSERT INTO public.profiles (
        id, display_name, training_mode, theme_mode, accent_color, weight_unit, status
      )
      VALUES (
        p_target_user_id,
        COALESCE(v_legacy_profile.display_name, ''),
        COALESCE(v_legacy_profile.training_mode, 'solo'),
        COALESCE(v_legacy_profile.theme_mode, 'dark'),
        COALESCE(v_legacy_profile.accent_color, '#10b981'),
        COALESCE(v_legacy_profile.weight_unit, 'kg'),
        'active'
      )
      ON CONFLICT (id) DO UPDATE SET
        display_name = CASE WHEN public.profiles.display_name = '' THEN EXCLUDED.display_name ELSE public.profiles.display_name END,
        updated_at = now();
    END IF;
  END IF;

  -- routines
  SELECT data_type INTO v_col_type FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'routines' AND column_name = 'user_id';
  IF v_col_type = 'uuid' AND v_legacy ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    EXECUTE 'UPDATE public.routines SET user_id = $1, auth_user_id = $1 WHERE user_id = $2'
      USING p_target_user_id, v_legacy::uuid;
    GET DIAGNOSTICS v_routines = ROW_COUNT;
  ELSIF v_col_type <> 'uuid' THEN
    EXECUTE 'UPDATE public.routines SET user_id = $1::text, auth_user_id = $1 WHERE user_id::text = $2'
      USING p_target_user_id, v_legacy;
    GET DIAGNOSTICS v_routines = ROW_COUNT;
  END IF;

  -- training_history (skip date_keys already present for target user to avoid UNIQUE conflicts)
  SELECT data_type INTO v_col_type FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'training_history' AND column_name = 'user_id';
  IF v_col_type = 'uuid' AND v_legacy ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    EXECUTE 'UPDATE public.training_history th SET user_id = $1, auth_user_id = $1
             WHERE th.user_id = $2
               AND NOT EXISTS (
                 SELECT 1 FROM public.training_history ex
                 WHERE ex.user_id = $1 AND ex.date_key = th.date_key
               )'
      USING p_target_user_id, v_legacy::uuid;
    GET DIAGNOSTICS v_history = ROW_COUNT;
  ELSIF v_col_type <> 'uuid' THEN
    EXECUTE 'UPDATE public.training_history th SET user_id = $1::text, auth_user_id = $1
             WHERE th.user_id::text = $2
               AND NOT EXISTS (
                 SELECT 1 FROM public.training_history ex
                 WHERE ex.user_id::text = $1::text AND ex.date_key = th.date_key
               )'
      USING p_target_user_id, v_legacy;
    GET DIAGNOSTICS v_history = ROW_COUNT;
  END IF;

  -- gamification (single row per user_id)
  SELECT data_type INTO v_col_type FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'gamification' AND column_name = 'user_id';
  IF v_col_type = 'uuid' AND v_legacy ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    EXECUTE 'UPDATE public.gamification g SET user_id = $1, auth_user_id = $1
             WHERE g.user_id = $2
               AND NOT EXISTS (SELECT 1 FROM public.gamification ex WHERE ex.user_id = $1)'
      USING p_target_user_id, v_legacy::uuid;
    GET DIAGNOSTICS v_gamification = ROW_COUNT;
  ELSIF v_col_type <> 'uuid' THEN
    EXECUTE 'UPDATE public.gamification g SET user_id = $1::text, auth_user_id = $1
             WHERE g.user_id::text = $2
               AND NOT EXISTS (SELECT 1 FROM public.gamification ex WHERE ex.user_id::text = $1::text)'
      USING p_target_user_id, v_legacy;
    GET DIAGNOSTICS v_gamification = ROW_COUNT;
  END IF;

  -- water_state (single row per user_id)
  SELECT data_type INTO v_col_type FROM information_schema.columns
  WHERE table_schema = 'public' AND table_name = 'water_state' AND column_name = 'user_id';
  IF v_col_type = 'uuid' AND v_legacy ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' THEN
    EXECUTE 'UPDATE public.water_state w SET user_id = $1, auth_user_id = $1
             WHERE w.user_id = $2
               AND NOT EXISTS (SELECT 1 FROM public.water_state ex WHERE ex.user_id = $1)'
      USING p_target_user_id, v_legacy::uuid;
    GET DIAGNOSTICS v_water = ROW_COUNT;
  ELSIF v_col_type <> 'uuid' THEN
    EXECUTE 'UPDATE public.water_state w SET user_id = $1::text, auth_user_id = $1
             WHERE w.user_id::text = $2
               AND NOT EXISTS (SELECT 1 FROM public.water_state ex WHERE ex.user_id::text = $1::text)'
      USING p_target_user_id, v_legacy;
    GET DIAGNOSTICS v_water = ROW_COUNT;
  END IF;

  -- nutrition_goals (PK user_id text)
  UPDATE public.nutrition_goals ng
  SET user_id = p_target_user_id::text,
      auth_user_id = p_target_user_id
  WHERE ng.user_id::text = v_legacy
    AND NOT EXISTS (
      SELECT 1 FROM public.nutrition_goals ex
      WHERE ex.user_id::text = p_target_user_id::text
    );
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  v_goals := v_rows;

  -- nutrition_meals (PK id text)
  UPDATE public.nutrition_meals nm
  SET user_id = p_target_user_id::text,
      auth_user_id = p_target_user_id
  WHERE nm.user_id::text = v_legacy;
  GET DIAGNOSTICS v_rows = ROW_COUNT;
  v_meals := v_rows;

  RETURN jsonb_build_object(
    'legacy_key', v_legacy,
    'target_user_id', p_target_user_id,
    'routines', v_routines,
    'training_history', v_history,
    'gamification', v_gamification,
    'water_state', v_water,
    'nutrition_goals', v_goals,
    'nutrition_meals', v_meals
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_legacy_user_data(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_legacy_user_data(text, uuid) TO service_role;

-- ============================================================================
-- MIGRACIÓN NO DESTRUCTIVA FACU Y ALMA
-- ============================================================================
-- Ejecutar manualmente en Supabase SQL Editor DESPUÉS de que Facu y Alma se
-- registren con su código de invitación en la app (reemplazando los UUIDs):
--
-- BEGIN;
--   -- 1. Reclamar datos históricos de Facu ('facu' y su UUID legacy pre-auth)
--   SELECT public.claim_legacy_user_data('facu', '<UUID_AUTH_FACU>'::uuid);
--   SELECT public.claim_legacy_user_data('197ab9a4-e3e6-40d3-8b61-55b3da6c1085', '<UUID_AUTH_FACU>'::uuid);
--
--   -- 2. Reclamar datos históricos de Alma ('alma' y su UUID legacy pre-auth)
--   SELECT public.claim_legacy_user_data('alma', '<UUID_AUTH_ALMA>'::uuid);
--   SELECT public.claim_legacy_user_data('197ab9a4-e3e6-40d3-8b61-55b3da6c108a', '<UUID_AUTH_ALMA>'::uuid);
--
--   -- 3. Promover a Facu como administrador y activar modo duo si corresponde
--   UPDATE public.profiles
--   SET role = 'admin',
--       display_name = COALESCE(NULLIF(display_name, ''), 'Facu'),
--       training_mode = 'duo'
--   WHERE id = '<UUID_AUTH_FACU>'::uuid;
--
--   UPDATE public.profiles
--   SET display_name = COALESCE(NULLIF(display_name, ''), 'Alma'),
--       training_mode = 'duo'
--   WHERE id = '<UUID_AUTH_ALMA>'::uuid;
-- COMMIT;
