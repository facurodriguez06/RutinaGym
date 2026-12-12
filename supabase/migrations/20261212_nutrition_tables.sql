-- Idempotent migration for AI Nutrition Scanner & Calorie Tracker tables.
-- Matches the access pattern of existing public tables (profiles, routines,
-- training_history, gamification, water_state), which are accessed both via
-- /api/state (service role) and directSupabaseFetch (anon client key).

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

CREATE INDEX IF NOT EXISTS idx_nutrition_meals_user_date
  ON public.nutrition_meals (user_id, date_key);

-- Disable RLS to match existing client-accessible tables without auth sessions.
ALTER TABLE public.nutrition_goals DISABLE ROW LEVEL SECURITY;
ALTER TABLE public.nutrition_meals DISABLE ROW LEVEL SECURITY;
