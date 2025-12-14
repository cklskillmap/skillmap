-- XP System Migration
-- This migration adds support for a database-driven XP and leveling system

-- Create enum for XP source types
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'xp_source_type') THEN
    CREATE TYPE public.xp_source_type AS ENUM (
      'skill_rating',        -- XP earned from rating a skill
      'achievement_unlock',  -- XP earned from unlocking an achievement
      'daily_login',         -- XP earned from daily login streaks (future)
      'challenge_complete',  -- XP earned from completing challenges (future)
      'bonus'                -- Manual bonus XP (admin granted)
    );
  END IF;
END
$$;

-- Add xp_value column to achievements table
ALTER TABLE public.achievements 
ADD COLUMN IF NOT EXISTS xp_value integer NOT NULL DEFAULT 50;

-- Update existing achievements with appropriate XP values based on difficulty/rarity
UPDATE public.achievements SET xp_value = CASE
  -- Getting Started achievements (lower XP)
  WHEN id = 'first_skill' THEN 25
  WHEN id = 'five_skills' THEN 50
  WHEN id = 'ten_skills' THEN 75
  WHEN id = 'twenty_skills' THEN 100
  WHEN id = 'all_skills' THEN 500
  
  -- Level-based achievements (medium XP)
  WHEN id = 'first_expert' THEN 75
  WHEN id = 'five_experts' THEN 150
  WHEN id = 'ten_experts' THEN 300
  WHEN id = 'first_good' THEN 50
  WHEN id = 'five_good' THEN 100
  
  -- Category mastery achievements (higher XP)
  WHEN id = 'frontend_master' THEN 200
  WHEN id = 'backend_master' THEN 200
  WHEN id = 'mobile_master' THEN 150
  WHEN id = 'cloud_master' THEN 200
  WHEN id = 'database_master' THEN 150
  WHEN id = 'tools_master' THEN 150
  WHEN id = 'language_master' THEN 200
  
  -- Specific skill combinations (highest XP)
  WHEN id = 'full_stack' THEN 300
  WHEN id = 'cloud_native' THEN 250
  WHEN id = 'react_ecosystem' THEN 200
  WHEN id = 'js_master' THEN 200
  
  -- Multi-category achievements (highest XP)
  WHEN id = 'versatile' THEN 250
  WHEN id = 'jack_of_all' THEN 400
  WHEN id = 'renaissance' THEN 750
  
  ELSE 50  -- Default XP value
END;

-- XP configuration table for skill level XP values
CREATE TABLE IF NOT EXISTS public.xp_config (
  id text PRIMARY KEY,
  xp_value integer NOT NULL,
  description text,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- Seed XP values for each skill proficiency level
INSERT INTO public.xp_config (id, xp_value, description) VALUES
  ('skill_level_expert', 100, 'XP earned when setting a skill to expert level'),
  ('skill_level_good', 75, 'XP earned when setting a skill to good level'),
  ('skill_level_beginner', 50, 'XP earned when setting a skill to beginner level'),
  ('skill_level_interested', 25, 'XP earned when setting a skill to interested level'),
  ('skill_level_notInterested', 0, 'XP earned when setting a skill to not interested'),
  ('level_base_xp', 100, 'Base XP required for each level'),
  ('level_multiplier', 150, 'Percentage multiplier for XP required per level (150 = 1.5x)')
ON CONFLICT (id) DO UPDATE SET
  xp_value = excluded.xp_value,
  description = excluded.description;

-- XP events table - tracks all XP gain/loss events
CREATE TABLE IF NOT EXISTS public.xp_events (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  source_type public.xp_source_type NOT NULL,
  source_id text,  -- Reference to the source (skill_id, achievement_id, etc.)
  xp_amount integer NOT NULL,
  metadata jsonb DEFAULT '{}',  -- Additional context (previous level, new level, etc.)
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

CREATE INDEX IF NOT EXISTS xp_events_user_id_idx ON public.xp_events (user_id);
CREATE INDEX IF NOT EXISTS xp_events_source_type_idx ON public.xp_events (source_type);
CREATE INDEX IF NOT EXISTS xp_events_created_at_idx ON public.xp_events (created_at);
CREATE INDEX IF NOT EXISTS xp_events_user_source_idx ON public.xp_events (user_id, source_type, source_id);

-- Add total_xp column to users table for quick access (will be kept in sync)
ALTER TABLE public.users 
ADD COLUMN IF NOT EXISTS total_xp integer NOT NULL DEFAULT 0;

-- Create a function to calculate total XP for a user
CREATE OR REPLACE FUNCTION public.calculate_user_total_xp(p_user_id uuid)
RETURNS integer AS $$
DECLARE
  total integer;
BEGIN
  SELECT COALESCE(SUM(xp_amount), 0) INTO total
  FROM public.xp_events
  WHERE user_id = p_user_id;
  RETURN total;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to calculate level from XP
-- Uses a scaling formula: each level requires more XP than the previous
-- Level 1: 0-99 XP, Level 2: 100-249 XP, Level 3: 250-474 XP, etc.
CREATE OR REPLACE FUNCTION public.calculate_level_from_xp(p_xp integer)
RETURNS integer AS $$
DECLARE
  base_xp integer;
  multiplier numeric;
  level integer := 1;
  xp_for_next_level integer;
  accumulated_xp integer := 0;
BEGIN
  -- Get config values
  SELECT xp_value INTO base_xp FROM public.xp_config WHERE id = 'level_base_xp';
  SELECT xp_value INTO multiplier FROM public.xp_config WHERE id = 'level_multiplier';
  
  -- Default values if config not found
  base_xp := COALESCE(base_xp, 100);
  multiplier := COALESCE(multiplier, 150) / 100.0;  -- Convert percentage to decimal
  
  -- Calculate level based on accumulated XP thresholds
  LOOP
    xp_for_next_level := CEIL(base_xp * POWER(multiplier, level - 1));
    IF p_xp < accumulated_xp + xp_for_next_level THEN
      RETURN level;
    END IF;
    accumulated_xp := accumulated_xp + xp_for_next_level;
    level := level + 1;
    
    -- Safety cap at level 100
    IF level > 100 THEN
      RETURN 100;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create a function to get XP progress within current level
CREATE OR REPLACE FUNCTION public.get_level_progress(p_xp integer)
RETURNS TABLE(
  current_level integer,
  xp_in_current_level integer,
  xp_for_next_level integer,
  progress_percentage integer
) AS $$
DECLARE
  base_xp integer;
  multiplier numeric;
  level integer := 1;
  xp_for_level integer;
  accumulated_xp integer := 0;
  prev_accumulated integer := 0;
BEGIN
  -- Get config values
  SELECT xp_config.xp_value INTO base_xp FROM public.xp_config WHERE id = 'level_base_xp';
  SELECT xp_config.xp_value INTO multiplier FROM public.xp_config WHERE id = 'level_multiplier';
  
  base_xp := COALESCE(base_xp, 100);
  multiplier := COALESCE(multiplier, 150) / 100.0;
  
  -- Find current level and XP thresholds
  LOOP
    xp_for_level := CEIL(base_xp * POWER(multiplier, level - 1));
    
    IF p_xp < accumulated_xp + xp_for_level THEN
      current_level := level;
      xp_in_current_level := p_xp - prev_accumulated;
      xp_for_next_level := xp_for_level;
      progress_percentage := CASE 
        WHEN xp_for_level > 0 THEN LEAST(100, FLOOR((p_xp - prev_accumulated)::numeric / xp_for_level * 100))
        ELSE 0
      END;
      RETURN NEXT;
      RETURN;
    END IF;
    
    prev_accumulated := accumulated_xp;
    accumulated_xp := accumulated_xp + xp_for_level;
    level := level + 1;
    
    IF level > 100 THEN
      current_level := 100;
      xp_in_current_level := p_xp - prev_accumulated;
      xp_for_next_level := xp_for_level;
      progress_percentage := 100;
      RETURN NEXT;
      RETURN;
    END IF;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to update user's total_xp when XP events are added/removed
CREATE OR REPLACE FUNCTION public.update_user_total_xp()
RETURNS trigger AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    UPDATE public.users 
    SET total_xp = total_xp + NEW.xp_amount
    WHERE id = NEW.user_id;
    RETURN NEW;
  ELSIF TG_OP = 'DELETE' THEN
    UPDATE public.users 
    SET total_xp = total_xp - OLD.xp_amount
    WHERE id = OLD.user_id;
    RETURN OLD;
  ELSIF TG_OP = 'UPDATE' THEN
    UPDATE public.users 
    SET total_xp = total_xp - OLD.xp_amount + NEW.xp_amount
    WHERE id = NEW.user_id;
    RETURN NEW;
  END IF;
  RETURN NULL;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS update_user_total_xp_trigger ON public.xp_events;
CREATE TRIGGER update_user_total_xp_trigger
AFTER INSERT OR UPDATE OR DELETE ON public.xp_events
FOR EACH ROW
EXECUTE FUNCTION public.update_user_total_xp();

-- Enable RLS on new tables
ALTER TABLE public.xp_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.xp_config ENABLE ROW LEVEL SECURITY;

-- XP events policies
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'xp_events' AND policyname = 'Users can view their own XP events'
  ) THEN
    CREATE POLICY "Users can view their own XP events" ON public.xp_events
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'xp_events' AND policyname = 'Users can insert their own XP events'
  ) THEN
    CREATE POLICY "Users can insert their own XP events" ON public.xp_events
      FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;
END
$$;

-- XP config is read-only for all authenticated users
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'xp_config' AND policyname = 'XP config is viewable by all authenticated users'
  ) THEN
    CREATE POLICY "XP config is viewable by all authenticated users" ON public.xp_config
      FOR SELECT
      USING (auth.role() = 'authenticated');
  END IF;
END
$$;

-- Create a view for user XP summary (convenient for queries)
CREATE OR REPLACE VIEW public.user_xp_summary AS
SELECT 
  u.id as user_id,
  u.total_xp,
  public.calculate_level_from_xp(u.total_xp) as current_level,
  lp.xp_in_current_level,
  lp.xp_for_next_level,
  lp.progress_percentage
FROM public.users u
CROSS JOIN LATERAL public.get_level_progress(u.total_xp) lp;

-- Grant access to the view
GRANT SELECT ON public.user_xp_summary TO authenticated;
