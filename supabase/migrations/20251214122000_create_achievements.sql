-- Achievements table - stores achievement definitions
CREATE TABLE IF NOT EXISTS public.achievements (
  id text PRIMARY KEY,
  title text NOT NULL,
  description text NOT NULL,
  icon text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- User achievements junction table - tracks which achievements users have unlocked
CREATE TABLE IF NOT EXISTS public.user_achievements (
  user_id uuid NOT NULL REFERENCES public.users (id) ON DELETE CASCADE,
  achievement_id text NOT NULL REFERENCES public.achievements (id) ON DELETE CASCADE,
  unlocked_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  PRIMARY KEY (user_id, achievement_id)
);

CREATE INDEX IF NOT EXISTS user_achievements_achievement_id_idx ON public.user_achievements (achievement_id);
CREATE INDEX IF NOT EXISTS user_achievements_user_id_idx ON public.user_achievements (user_id);

-- Enable RLS
ALTER TABLE public.achievements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_achievements ENABLE ROW LEVEL SECURITY;

-- Achievements are readable by everyone (they're public definitions)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'achievements' AND policyname = 'Achievements are viewable by all authenticated users'
  ) THEN
    CREATE POLICY "Achievements are viewable by all authenticated users" ON public.achievements
      FOR SELECT
      USING (auth.role() = 'authenticated');
  END IF;
END
$$;

-- Users can only see and manage their own achievements
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_achievements' AND policyname = 'Users can view their own achievements'
  ) THEN
    CREATE POLICY "Users can view their own achievements" ON public.user_achievements
      FOR SELECT
      USING (auth.uid() = user_id);
  END IF;
END
$$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'user_achievements' AND policyname = 'Users can insert their own achievements'
  ) THEN
    CREATE POLICY "Users can insert their own achievements" ON public.user_achievements
      FOR INSERT
      WITH CHECK (auth.uid() = user_id);
  END IF;
END
$$;

-- Seed achievement definitions
INSERT INTO public.achievements (id, title, description, icon) VALUES
  -- Getting Started achievements
  ('first_skill', 'First Steps', 'Rate your first skill', '🎯'),
  ('five_skills', 'Getting Started', 'Rate 5 skills', '📚'),
  ('ten_skills', 'Skill Explorer', 'Rate 10 skills', '🔍'),
  ('twenty_skills', 'Skill Hunter', 'Rate 20 skills', '🏹'),
  ('all_skills', 'Completionist', 'Rate all available skills', '🏆'),
  
  -- Level-based achievements
  ('first_expert', 'Expert Unlocked', 'Reach expert level in any skill', '⭐'),
  ('five_experts', 'Master Craftsman', 'Reach expert level in 5 skills', '🌟'),
  ('ten_experts', 'Legendary Expert', 'Reach expert level in 10 skills', '💫'),
  ('first_good', 'Competent', 'Reach good level in any skill', '👍'),
  ('five_good', 'Well Rounded', 'Reach good level in 5 skills', '💪'),
  
  -- Category mastery achievements
  ('frontend_master', 'Frontend Master', 'Master 3+ frontend skills at good level or above', '🎨'),
  ('backend_master', 'Backend Master', 'Master 3+ backend skills at good level or above', '⚙️'),
  ('mobile_master', 'Mobile Master', 'Master 2+ mobile skills at good level or above', '📱'),
  ('cloud_master', 'Cloud Architect', 'Master 3+ cloud skills at good level or above', '☁️'),
  ('database_master', 'Data Guardian', 'Master 2+ database skills at good level or above', '🗄️'),
  ('tools_master', 'Tool Expert', 'Master 2+ tools at good level or above', '🔧'),
  ('language_master', 'Polyglot', 'Master 3+ programming languages at good level or above', '🗣️'),
  
  -- Specific skill combinations
  ('full_stack', 'Full Stack Developer', 'Master both frontend and backend skills', '🚀'),
  ('cloud_native', 'Cloud Native', 'Master Docker and Kubernetes', '🐳'),
  ('react_ecosystem', 'React Enthusiast', 'Master React and React Native', '⚛️'),
  ('js_master', 'JavaScript Ninja', 'Master JavaScript and TypeScript', '📜'),
  
  -- Multi-category achievements  
  ('versatile', 'Versatile Developer', 'Have skills in 3+ categories at good level or above', '🎭'),
  ('jack_of_all', 'Jack of All Trades', 'Have skills in 5+ categories at good level or above', '🃏'),
  ('renaissance', 'Renaissance Dev', 'Have skills in all categories at good level or above', '🎪')
ON CONFLICT (id) DO UPDATE SET
  title = excluded.title,
  description = excluded.description,
  icon = excluded.icon;
