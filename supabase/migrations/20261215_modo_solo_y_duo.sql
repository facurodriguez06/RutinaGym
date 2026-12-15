-- Idempotent migration for Solo / Dúo Training Mode, Onboarding,
-- Atomic Duo Invite Pairing, and Strict Partner RLS.
-- Prerequisite: supabase/migrations/20261214_multiusuario_auth_rls.sql
-- Target: Supabase PostgreSQL (public + auth schemas).

-- ============================================================================
-- 1. public.profiles: onboarding_completed & Privileged Column Verification
-- ============================================================================
-- Note: public.protect_profile_privileged_columns() (from 20261214) locks only
-- `role` and `status` so owning users can update `onboarding_completed` and
-- `training_mode` via `profiles_update_own`.

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS onboarding_completed boolean NOT NULL DEFAULT false;

DO $$
BEGIN
  UPDATE public.profiles
  SET onboarding_completed = false
  WHERE onboarding_completed IS NULL;

  ALTER TABLE public.profiles
    ALTER COLUMN onboarding_completed SET DEFAULT false;

  ALTER TABLE public.profiles
    ALTER COLUMN onboarding_completed SET NOT NULL;
END $$;

DO $$
BEGIN
  GRANT UPDATE (onboarding_completed, training_mode) ON public.profiles TO authenticated;
  REVOKE UPDATE (role, status) ON public.profiles FROM authenticated, anon;
EXCEPTION WHEN OTHERS THEN
  NULL;
END $$;

-- ============================================================================
-- 2. public.duo_links (One Active Link Per User, No Self-Linking)
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.duo_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_a uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  user_b uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'unlinked')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  unlinked_at timestamptz,
  CONSTRAINT duo_links_distinct_users_check CHECK (user_a <> user_b)
);

ALTER TABLE public.duo_links ADD COLUMN IF NOT EXISTS user_a uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.duo_links ADD COLUMN IF NOT EXISTS user_b uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.duo_links ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'active';
ALTER TABLE public.duo_links ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.duo_links ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.duo_links ADD COLUMN IF NOT EXISTS unlinked_at timestamptz;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.duo_links'::regclass AND conname = 'duo_links_status_check'
  ) THEN
    ALTER TABLE public.duo_links
      ADD CONSTRAINT duo_links_status_check CHECK (status IN ('active', 'unlinked'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conrelid = 'public.duo_links'::regclass AND conname = 'duo_links_distinct_users_check'
  ) THEN
    ALTER TABLE public.duo_links
      ADD CONSTRAINT duo_links_distinct_users_check CHECK (user_a <> user_b);
  END IF;
END $$;

-- Canonical pair partial unique index prevents duplicate active pairs regardless of order
CREATE UNIQUE INDEX IF NOT EXISTS idx_duo_links_active_canonical_pair
  ON public.duo_links (LEAST(user_a, user_b), GREATEST(user_a, user_b))
  WHERE status = 'active';

-- Slot indexes accelerate RLS checks and prevent same-column active duplicates
CREATE UNIQUE INDEX IF NOT EXISTS idx_duo_links_active_user_a
  ON public.duo_links (user_a)
  WHERE status = 'active';

CREATE UNIQUE INDEX IF NOT EXISTS idx_duo_links_active_user_b
  ON public.duo_links (user_b)
  WHERE status = 'active';

-- Enforces symmetric single-active-link invariant across (user_a, user_b)
-- including cross-column collisions such as (X, Y) vs (Z, X).
CREATE OR REPLACE FUNCTION public.enforce_single_active_duo_link()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_lock_a bigint;
  v_lock_b bigint;
  v_tmp bigint;
BEGIN
  IF NEW.user_a IS NULL OR NEW.user_b IS NULL THEN
    RAISE EXCEPTION 'user_a and user_b are required';
  END IF;

  IF NEW.user_a = NEW.user_b THEN
    RAISE EXCEPTION 'DUO_SELF_LINK: user_a and user_b must be different'
      USING ERRCODE = '23514';
  END IF;

  IF NEW.status = 'active' THEN
    -- Acquire advisory transaction locks in deterministic order to avoid deadlocks
    v_lock_a := hashtextextended(NEW.user_a::text, 0);
    v_lock_b := hashtextextended(NEW.user_b::text, 0);
    IF v_lock_a > v_lock_b THEN
      v_tmp := v_lock_a;
      v_lock_a := v_lock_b;
      v_lock_b := v_tmp;
    END IF;

    PERFORM pg_advisory_xact_lock(v_lock_a);
    IF v_lock_b <> v_lock_a THEN
      PERFORM pg_advisory_xact_lock(v_lock_b);
    END IF;

    IF EXISTS (
      SELECT 1
      FROM public.duo_links dl
      WHERE dl.status = 'active'
        AND dl.id IS DISTINCT FROM NEW.id
        AND (
          dl.user_a IN (NEW.user_a, NEW.user_b)
          OR dl.user_b IN (NEW.user_a, NEW.user_b)
        )
    ) THEN
      RAISE EXCEPTION 'DUO_ALREADY_LINKED: one or both users already have an active duo link'
        USING ERRCODE = '23505';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_duo_links_single_active ON public.duo_links;
CREATE TRIGGER trg_duo_links_single_active
  BEFORE INSERT OR UPDATE ON public.duo_links
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_single_active_duo_link();

DROP TRIGGER IF EXISTS trg_duo_links_updated_at ON public.duo_links;
CREATE TRIGGER trg_duo_links_updated_at
  BEFORE UPDATE ON public.duo_links
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. public.duo_invites
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.duo_invites (
  code text PRIMARY KEY,
  creator_user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  expires_at timestamptz NOT NULL,
  used_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  used_at timestamptz,
  revoked boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.duo_invites ADD COLUMN IF NOT EXISTS creator_user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
ALTER TABLE public.duo_invites ADD COLUMN IF NOT EXISTS expires_at timestamptz;
ALTER TABLE public.duo_invites ADD COLUMN IF NOT EXISTS used_by uuid REFERENCES auth.users(id) ON DELETE SET NULL;
ALTER TABLE public.duo_invites ADD COLUMN IF NOT EXISTS used_at timestamptz;
ALTER TABLE public.duo_invites ADD COLUMN IF NOT EXISTS revoked boolean NOT NULL DEFAULT false;
ALTER TABLE public.duo_invites ADD COLUMN IF NOT EXISTS created_at timestamptz NOT NULL DEFAULT now();

CREATE INDEX IF NOT EXISTS idx_duo_invites_upper_code
  ON public.duo_invites (upper(code));

CREATE INDEX IF NOT EXISTS idx_duo_invites_creator_active
  ON public.duo_invites (creator_user_id, expires_at DESC)
  WHERE revoked = false AND used_at IS NULL;

-- ============================================================================
-- 4. Atomic RPC: public.join_duo_with_code(p_code, p_joining_user_id)
-- ============================================================================

CREATE OR REPLACE FUNCTION public.join_duo_with_code(
  p_code text,
  p_joining_user_id uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_clean_code text := upper(trim(COALESCE(p_code, '')));
  v_invite public.duo_invites%ROWTYPE;
  v_link public.duo_links%ROWTYPE;
BEGIN
  IF p_joining_user_id IS NULL OR NOT EXISTS (
    SELECT 1 FROM auth.users u WHERE u.id = p_joining_user_id
  ) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'errorCode', 'DUO_USER_NOT_FOUND',
      'error', 'El usuario solicitante no existe.'
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = p_joining_user_id AND p.status = 'active'
  ) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'errorCode', 'ACCOUNT_SUSPENDED',
      'error', 'Una de las cuentas está suspendida.'
    );
  END IF;

  IF v_clean_code = '' THEN
    RETURN jsonb_build_object(
      'ok', false,
      'errorCode', 'DUO_INVITE_NOT_FOUND',
      'error', 'Código de invitación Dúo no encontrado.'
    );
  END IF;

  SELECT *
  INTO v_invite
  FROM public.duo_invites di
  WHERE upper(di.code) = v_clean_code
  LIMIT 1
  FOR UPDATE;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'ok', false,
      'errorCode', 'DUO_INVITE_NOT_FOUND',
      'error', 'Código de invitación Dúo no encontrado.'
    );
  END IF;

  IF v_invite.revoked THEN
    RETURN jsonb_build_object(
      'ok', false,
      'errorCode', 'DUO_INVITE_REVOKED',
      'error', 'Este código de invitación Dúo fue revocado.'
    );
  END IF;

  IF v_invite.used_by IS NOT NULL OR v_invite.used_at IS NOT NULL THEN
    RETURN jsonb_build_object(
      'ok', false,
      'errorCode', 'DUO_INVITE_USED',
      'error', 'Este código de invitación Dúo ya fue utilizado.'
    );
  END IF;

  IF v_invite.expires_at <= now() THEN
    RETURN jsonb_build_object(
      'ok', false,
      'errorCode', 'DUO_INVITE_EXPIRED',
      'error', 'Este código de invitación Dúo expiró.'
    );
  END IF;

  IF v_invite.creator_user_id = p_joining_user_id THEN
    RETURN jsonb_build_object(
      'ok', false,
      'errorCode', 'DUO_SELF_LINK',
      'error', 'No podés vincularte con tu propio código Dúo.'
    );
  END IF;

  IF NOT EXISTS (SELECT 1 FROM auth.users u WHERE u.id = v_invite.creator_user_id) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'errorCode', 'DUO_INVITE_NOT_FOUND',
      'error', 'La cuenta que generó este código ya no está disponible.'
    );
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM public.profiles p WHERE p.id = v_invite.creator_user_id AND p.status = 'active'
  ) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'errorCode', 'ACCOUNT_SUSPENDED',
      'error', 'Una de las cuentas está suspendida.'
    );
  END IF;

  IF EXISTS (
    SELECT 1
    FROM public.duo_links dl
    WHERE dl.status = 'active'
      AND (
        dl.user_a IN (v_invite.creator_user_id, p_joining_user_id)
        OR dl.user_b IN (v_invite.creator_user_id, p_joining_user_id)
      )
  ) THEN
    RETURN jsonb_build_object(
      'ok', false,
      'errorCode', 'DUO_ALREADY_LINKED',
      'error', 'Uno o ambos usuarios ya tienen un vínculo Dúo activo.'
    );
  END IF;

  BEGIN
    INSERT INTO public.duo_links (user_a, user_b, status)
    VALUES (v_invite.creator_user_id, p_joining_user_id, 'active')
    RETURNING * INTO v_link;
  EXCEPTION WHEN unique_violation THEN
    RETURN jsonb_build_object(
      'ok', false,
      'errorCode', 'DUO_ALREADY_LINKED',
      'error', 'Uno o ambos usuarios ya tienen un vínculo Dúo activo.'
    );
  END;

  UPDATE public.duo_invites
  SET used_by = p_joining_user_id,
      used_at = now()
  WHERE code = v_invite.code;

  INSERT INTO public.profiles (id, training_mode, onboarding_completed)
  VALUES
    (v_invite.creator_user_id, 'duo', true),
    (p_joining_user_id, 'duo', true)
  ON CONFLICT (id) DO UPDATE SET
    training_mode = 'duo',
    onboarding_completed = true,
    updated_at = now();

  RETURN jsonb_build_object(
    'ok', true,
    'link_id', v_link.id,
    'user_a', v_link.user_a,
    'user_b', v_link.user_b
  );
END;
$$;

REVOKE ALL ON FUNCTION public.join_duo_with_code(text, uuid) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.join_duo_with_code(text, uuid) TO service_role;

-- ============================================================================
-- 5. Safe Partner Public Summary & Strict RLS
-- ============================================================================

-- Returns ONLY non-privileged public summary fields for the authenticated
-- user's active Duo partner (never exposes role, status, email, or nutrition).
CREATE OR REPLACE FUNCTION public.get_active_duo_partner_summary()
RETURNS TABLE (
  id uuid,
  display_name text,
  accent_color text,
  weight_unit text,
  training_mode text
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT
    p.id,
    p.display_name,
    p.accent_color,
    p.weight_unit,
    p.training_mode
  FROM public.duo_links dl
  JOIN public.profiles p
    ON p.id = CASE
      WHEN dl.user_a = auth.uid() THEN dl.user_b
      ELSE dl.user_a
    END
  WHERE dl.status = 'active'
    AND auth.uid() IS NOT NULL
    AND (dl.user_a = auth.uid() OR dl.user_b = auth.uid())
    AND p.status = 'active'
  LIMIT 1;
$$;

REVOKE ALL ON FUNCTION public.get_active_duo_partner_summary() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_active_duo_partner_summary() TO authenticated, service_role;

-- Helper used by workout RLS SELECT policies to allow read-only access
-- exclusively for an actively linked Duo partner.
CREATE OR REPLACE FUNCTION public.is_active_duo_partner(
  p_owner_user_id text,
  p_owner_auth_user_id uuid
)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT auth.uid() IS NOT NULL
    AND EXISTS (
      SELECT 1
      FROM public.duo_links dl
      JOIN public.profiles p_self
        ON p_self.id = auth.uid()
       AND p_self.status = 'active'
      JOIN public.profiles p_partner
        ON p_partner.id = CASE
          WHEN dl.user_a = auth.uid() THEN dl.user_b
          ELSE dl.user_a
        END
       AND p_partner.status = 'active'
      WHERE dl.status = 'active'
        AND (
          (
            dl.user_a = auth.uid()
            AND (
              dl.user_b = p_owner_auth_user_id
              OR dl.user_b::text = p_owner_user_id
            )
          )
          OR
          (
            dl.user_b = auth.uid()
            AND (
              dl.user_a = p_owner_auth_user_id
              OR dl.user_a::text = p_owner_user_id
            )
          )
        )
    );
$$;

REVOKE ALL ON FUNCTION public.is_active_duo_partner(text, uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_active_duo_partner(text, uuid) TO authenticated, service_role;

-- 5a. duo_links RLS (SELECT own links; mutations via service_role / RPC only)
ALTER TABLE public.duo_links ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS duo_links_select_own ON public.duo_links;
CREATE POLICY duo_links_select_own ON public.duo_links
  FOR SELECT TO authenticated
  USING (auth.uid() = user_a OR auth.uid() = user_b);

DROP POLICY IF EXISTS duo_links_service_role_all ON public.duo_links;
CREATE POLICY duo_links_service_role_all ON public.duo_links
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

REVOKE INSERT, UPDATE, DELETE ON public.duo_links FROM authenticated, anon;

-- 5b. duo_invites RLS (SELECT own created invites; mutations via service_role only)
ALTER TABLE public.duo_invites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS duo_invites_select_own ON public.duo_invites;
CREATE POLICY duo_invites_select_own ON public.duo_invites
  FOR SELECT TO authenticated
  USING (auth.uid() = creator_user_id);

DROP POLICY IF EXISTS duo_invites_service_role_all ON public.duo_invites;
CREATE POLICY duo_invites_service_role_all ON public.duo_invites
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

REVOKE INSERT, UPDATE, DELETE ON public.duo_invites FROM authenticated, anon;

-- 5c. Active Duo partner read-only RLS on workout tables ONLY
-- (nutrition_goals and nutrition_meals remain strictly private to auth.uid()).
DO $$
DECLARE
  v_table text;
BEGIN
  FOREACH v_table IN ARRAY ARRAY[
    'routines',
    'training_history',
    'gamification',
    'water_state'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I;', v_table || '_select_duo_partner', v_table);
    EXECUTE format(
      'CREATE POLICY %I ON public.%I FOR SELECT TO authenticated USING (public.is_active_duo_partner(user_id::text, auth_user_id));',
      v_table || '_select_duo_partner',
      v_table
    );
  END LOOP;
END $$;

DO $$
BEGIN
  IF to_regclass('public.routine_days') IS NOT NULL THEN
    DROP POLICY IF EXISTS routine_days_select_duo_partner ON public.routine_days;
    CREATE POLICY routine_days_select_duo_partner ON public.routine_days
      FOR SELECT TO authenticated
      USING (EXISTS (
        SELECT 1
        FROM public.routines r
        WHERE r.id = routine_id
          AND public.is_active_duo_partner(r.user_id::text, r.auth_user_id)
      ));
  END IF;

  IF to_regclass('public.routine_exercises') IS NOT NULL THEN
    DROP POLICY IF EXISTS routine_exercises_select_duo_partner ON public.routine_exercises;
    CREATE POLICY routine_exercises_select_duo_partner ON public.routine_exercises
      FOR SELECT TO authenticated
      USING (EXISTS (
        SELECT 1
        FROM public.routine_days d
        JOIN public.routines r ON r.id = d.routine_id
        WHERE d.id = routine_day_id
          AND public.is_active_duo_partner(r.user_id::text, r.auth_user_id)
      ));
  END IF;
END $$;

-- ============================================================================
-- 6. VINCULACIÓN INICIAL DÚO FACU Y ALMA (EJECUCIÓN MANUAL)
-- ============================================================================
-- Ejecutar manualmente en Supabase SQL Editor DESPUÉS de aplicar esta migración
-- y verificar que Facu y Alma ya existan en auth.users.
-- Si sus UUIDs en auth.users coinciden con los legacy ('197ab9a4-e3e6-40d3-8b61-55b3da6c1085'
-- y '197ab9a4-e3e6-40d3-8b61-55b3da6c108a'), usalos tal cual; si difieren,
-- reemplazalos por los UUIDs reales de Authentication -> Users.
--
-- BEGIN;
--   INSERT INTO public.duo_links (user_a, user_b, status)
--   SELECT
--     '197ab9a4-e3e6-40d3-8b61-55b3da6c1085'::uuid,
--     '197ab9a4-e3e6-40d3-8b61-55b3da6c108a'::uuid,
--     'active'
--   WHERE NOT EXISTS (
--     SELECT 1
--     FROM public.duo_links dl
--     WHERE dl.status = 'active'
--       AND (
--         dl.user_a IN ('197ab9a4-e3e6-40d3-8b61-55b3da6c1085'::uuid, '197ab9a4-e3e6-40d3-8b61-55b3da6c108a'::uuid)
--         OR dl.user_b IN ('197ab9a4-e3e6-40d3-8b61-55b3da6c1085'::uuid, '197ab9a4-e3e6-40d3-8b61-55b3da6c108a'::uuid)
--       )
--   );
--
--   UPDATE public.profiles
--   SET training_mode = 'duo',
--       onboarding_completed = true,
--       display_name = COALESCE(NULLIF(display_name, ''), 'Facu'),
--       updated_at = now()
--   WHERE id = '197ab9a4-e3e6-40d3-8b61-55b3da6c1085'::uuid;
--
--   UPDATE public.profiles
--   SET training_mode = 'duo',
--       onboarding_completed = true,
--       display_name = COALESCE(NULLIF(display_name, ''), 'Alma'),
--       updated_at = now()
--   WHERE id = '197ab9a4-e3e6-40d3-8b61-55b3da6c108a'::uuid;
-- COMMIT;
