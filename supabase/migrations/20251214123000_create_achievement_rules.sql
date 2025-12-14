-- Create enum for achievement rule types
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'achievement_rule_type') THEN
    CREATE TYPE public.achievement_rule_type AS ENUM (
      'skill_count',
      'category_mastery',
      'specific_skills',
      'total_skills',
      'level_threshold',
      'multi_category'
    );
  END IF;
END
$$;

-- Achievement rules table - stores dynamic rule definitions
CREATE TABLE IF NOT EXISTS public.achievement_rules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  achievement_id text NOT NULL REFERENCES public.achievements (id) ON DELETE CASCADE,
  rule_type public.achievement_rule_type NOT NULL,
  rule_config jsonb NOT NULL DEFAULT '{}',
  priority integer NOT NULL DEFAULT 0,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT timezone('utc', now()),
  updated_at timestamptz NOT NULL DEFAULT timezone('utc', now())
);

-- Index for faster lookups by achievement
CREATE INDEX IF NOT EXISTS achievement_rules_achievement_id_idx ON public.achievement_rules (achievement_id);
CREATE INDEX IF NOT EXISTS achievement_rules_active_idx ON public.achievement_rules (is_active) WHERE is_active = true;

-- Trigger for updated_at
CREATE TRIGGER set_achievement_rules_updated_at
BEFORE UPDATE ON public.achievement_rules
FOR EACH ROW
EXECUTE FUNCTION public.set_updated_at();

-- Enable RLS
ALTER TABLE public.achievement_rules ENABLE ROW LEVEL SECURITY;

-- Rules are readable by all authenticated users (they define how achievements work)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public' AND tablename = 'achievement_rules' AND policyname = 'Achievement rules are viewable by all authenticated users'
  ) THEN
    CREATE POLICY "Achievement rules are viewable by all authenticated users" ON public.achievement_rules
      FOR SELECT
      USING (auth.role() = 'authenticated');
  END IF;
END
$$;

-- Seed achievement rules based on previously hardcoded constants
-- Rule configs are JSONB with type-specific parameters

-- Getting Started achievements - total_skills rules
INSERT INTO public.achievement_rules (achievement_id, rule_type, rule_config, priority) VALUES
  ('first_skill', 'total_skills', '{"count": 1, "excludeLevel": null}', 10),
  ('five_skills', 'total_skills', '{"count": 5, "excludeLevel": null}', 20),
  ('ten_skills', 'total_skills', '{"count": 10, "excludeLevel": null}', 30),
  ('twenty_skills', 'total_skills', '{"count": 20, "excludeLevel": null}', 40),
  ('all_skills', 'total_skills', '{"count": -1, "requireAll": true}', 100)
ON CONFLICT DO NOTHING;

-- Level-based achievements
INSERT INTO public.achievement_rules (achievement_id, rule_type, rule_config, priority) VALUES
  ('first_expert', 'level_threshold', '{"level": "expert", "count": 1}', 10),
  ('five_experts', 'level_threshold', '{"level": "expert", "count": 5}', 20),
  ('ten_experts', 'level_threshold', '{"level": "expert", "count": 10}', 30),
  ('first_good', 'skill_count', '{"minLevel": "good", "count": 1}', 10),
  ('five_good', 'skill_count', '{"minLevel": "good", "count": 5}', 20)
ON CONFLICT DO NOTHING;

-- Category mastery achievements
INSERT INTO public.achievement_rules (achievement_id, rule_type, rule_config, priority) VALUES
  ('frontend_master', 'category_mastery', '{"category": "frontend", "minLevel": "good", "minCount": 3}', 50),
  ('backend_master', 'category_mastery', '{"category": "backend", "minLevel": "good", "minCount": 3}', 50),
  ('mobile_master', 'category_mastery', '{"category": "mobile", "minLevel": "good", "minCount": 2}', 50),
  ('cloud_master', 'category_mastery', '{"category": "cloud", "minLevel": "good", "minCount": 3}', 50),
  ('database_master', 'category_mastery', '{"category": "database", "minLevel": "good", "minCount": 2}', 50),
  ('tools_master', 'category_mastery', '{"category": "tools", "minLevel": "good", "minCount": 2}', 50),
  ('language_master', 'category_mastery', '{"category": "language", "minLevel": "good", "minCount": 3}', 50)
ON CONFLICT DO NOTHING;

-- Specific skill combinations
INSERT INTO public.achievement_rules (achievement_id, rule_type, rule_config, priority) VALUES
  ('cloud_native', 'specific_skills', '{"skills": [{"skillId": "docker", "minLevel": "good"}, {"skillId": "kubernetes", "minLevel": "good"}]}', 60),
  ('react_ecosystem', 'specific_skills', '{"skills": [{"skillId": "react", "minLevel": "good"}, {"skillId": "reactnative", "minLevel": "good"}]}', 60),
  ('js_master', 'specific_skills', '{"skills": [{"skillId": "javascript", "minLevel": "good"}, {"skillId": "typescript", "minLevel": "good"}]}', 60),
  ('full_stack', 'specific_skills', '{"skills": [{"skillId": "react", "minLevel": "good"}, {"skillId": "nodejs", "minLevel": "good"}], "alternativeSkills": {"frontend": ["react", "vue", "angular", "nextjs", "svelte"], "backend": ["nodejs", "python", "java", "dotnet", "go"]}, "requireFromEach": true}', 70)
ON CONFLICT DO NOTHING;

-- Multi-category achievements
INSERT INTO public.achievement_rules (achievement_id, rule_type, rule_config, priority) VALUES
  ('versatile', 'multi_category', '{"minCategories": 3, "minLevel": "good", "minSkillsPerCategory": 1}', 80),
  ('jack_of_all', 'multi_category', '{"minCategories": 5, "minLevel": "good", "minSkillsPerCategory": 1}', 90),
  ('renaissance', 'multi_category', '{"minCategories": 7, "minLevel": "good", "minSkillsPerCategory": 1}', 100)
ON CONFLICT DO NOTHING;
