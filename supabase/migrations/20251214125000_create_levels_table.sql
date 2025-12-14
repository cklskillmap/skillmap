-- Levels table - defines XP thresholds for each level
-- This approach ensures levels never decrease when new content is added
CREATE TABLE IF NOT EXISTS public.levels (
  level integer PRIMARY KEY,
  min_xp integer NOT NULL,
  title text,  -- Optional fun title for the level
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- Enable RLS
ALTER TABLE public.levels ENABLE ROW LEVEL SECURITY;

-- Levels are readable by everyone (they're public definitions)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'levels' AND policyname = 'Levels are viewable by all authenticated users'
  ) THEN
    CREATE POLICY "Levels are viewable by all authenticated users" ON public.levels
      FOR SELECT
      USING (auth.role() = 'authenticated');
  END IF;
END
$$;

-- Prepopulate levels with a progression curve
-- Early levels are quick (motivation), later levels require more effort
-- Based on estimated total available XP from skills and achievements
INSERT INTO public.levels (level, min_xp, title) VALUES
  (1, 0, 'Newcomer'),
  (2, 50, 'Beginner'),
  (3, 125, 'Apprentice'),
  (4, 300, 'Developer'),
  (5, 575, 'Skilled'),
  (6, 850, 'Proficient'),
  (7, 1200, 'Advanced'),
  (8, 1650, 'Senior'),
  (9, 2200, 'Expert'),
  (10, 2850, 'Specialist'),
  (11, 3600, 'Master'),
  (12, 4500, 'Guru'),
  (13, 4950, 'Architect'),
  (14, 5125, 'Principal'),
  (15, 5400, 'Distinguished'),
  (16, 5800, 'Fellow'),
  (17, 6400, 'Senior Fellow'),
  (18, 6900, 'Distinguished Fellow'),
  (19, 7500, 'Technical Leader'),
  (20, 7800, 'Visionary'),
  (21, 8100, 'Legend')
ON CONFLICT (level) DO UPDATE SET
  min_xp = excluded.min_xp,
  title = excluded.title;

-- Update the level calculation function to use the levels table
CREATE OR REPLACE FUNCTION public.calculate_level_from_xp(p_xp integer)
RETURNS integer AS $$
DECLARE
  calculated_level integer;
BEGIN
  SELECT level INTO calculated_level
  FROM public.levels
  WHERE min_xp <= p_xp
  ORDER BY level DESC
  LIMIT 1;
  
  RETURN COALESCE(calculated_level, 1);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Update the level progress function to use the levels table
CREATE OR REPLACE FUNCTION public.get_level_progress(p_xp integer)
RETURNS TABLE(
  current_level integer,
  xp_in_current_level integer,
  xp_for_next_level integer,
  progress_percentage integer
) AS $$
DECLARE
  curr_level_row public.levels%ROWTYPE;
  next_level_row public.levels%ROWTYPE;
  xp_into_level integer;
  xp_needed integer;
BEGIN
  -- Get current level
  SELECT * INTO curr_level_row
  FROM public.levels
  WHERE min_xp <= p_xp
  ORDER BY level DESC
  LIMIT 1;
  
  -- Default to level 1 if no match
  IF curr_level_row IS NULL THEN
    curr_level_row.level := 1;
    curr_level_row.min_xp := 0;
  END IF;
  
  -- Get next level
  SELECT * INTO next_level_row
  FROM public.levels
  WHERE level = curr_level_row.level + 1;
  
  -- Calculate progress
  IF next_level_row IS NULL THEN
    -- Max level reached
    current_level := curr_level_row.level;
    xp_in_current_level := p_xp - curr_level_row.min_xp;
    xp_for_next_level := 0;
    progress_percentage := 100;
  ELSE
    current_level := curr_level_row.level;
    xp_into_level := p_xp - curr_level_row.min_xp;
    xp_needed := next_level_row.min_xp - curr_level_row.min_xp;
    xp_in_current_level := xp_into_level;
    xp_for_next_level := xp_needed;
    progress_percentage := CASE 
      WHEN xp_needed > 0 THEN LEAST(100, FLOOR(xp_into_level::numeric / xp_needed * 100))
      ELSE 100
    END;
  END IF;
  
  RETURN NEXT;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Recreate the view to use updated functions
DROP VIEW IF EXISTS public.user_xp_summary;
CREATE VIEW public.user_xp_summary AS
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

-- Remove the formula-based config entries (no longer needed)
DELETE FROM public.xp_config WHERE id IN ('level_base_xp', 'level_multiplier');
