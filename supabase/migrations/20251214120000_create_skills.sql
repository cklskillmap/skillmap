-- Create enum for skill categories and skills table
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'skill_category') THEN
    CREATE TYPE public.skill_category AS ENUM (
      'frontend',
      'backend',
      'mobile',
      'cloud',
      'database',
      'tools',
      'language'
    );
  END IF;
END
$$;

-- Base table for skills
create table if not exists public.skills (
  id text primary key,
  name text not null,
  icon text not null,
  category public.skill_category not null,
  color text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Keep names unique for easier querying
create unique index if not exists skills_name_key on public.skills (name);

-- Seed data for skills (mirrors previous mock values)
insert into public.skills (id, name, icon, category, color) values
  ('react', 'React', '⚛️', 'frontend', '#61DAFB'),
  ('vue', 'Vue.js', '💚', 'frontend', '#4FC08D'),
  ('angular', 'Angular', '🅰️', 'frontend', '#DD0031'),
  ('nextjs', 'Next.js', '▲', 'frontend', '#000000'),
  ('svelte', 'Svelte', '🔥', 'frontend', '#FF3E00'),
  ('tailwind', 'Tailwind CSS', '🎨', 'frontend', '#06B6D4'),
  ('nodejs', 'Node.js', '💚', 'backend', '#339933'),
  ('python', 'Python', '🐍', 'backend', '#3776AB'),
  ('java', 'Java', '☕', 'backend', '#007396'),
  ('dotnet', '.NET', '🔷', 'backend', '#512BD4'),
  ('go', 'Go', '🐹', 'backend', '#00ADD8'),
  ('rust', 'Rust', '🦀', 'backend', '#000000'),
  ('reactnative', 'React Native', '📱', 'mobile', '#61DAFB'),
  ('flutter', 'Flutter', '🦋', 'mobile', '#02569B'),
  ('swift', 'Swift', '🍎', 'mobile', '#FA7343'),
  ('kotlin', 'Kotlin', '🤖', 'mobile', '#7F52FF'),
  ('aws', 'AWS', '☁️', 'cloud', '#FF9900'),
  ('azure', 'Azure', '🔵', 'cloud', '#0078D4'),
  ('gcp', 'Google Cloud', '🌐', 'cloud', '#4285F4'),
  ('docker', 'Docker', '🐳', 'cloud', '#2496ED'),
  ('kubernetes', 'Kubernetes', '⚙️', 'cloud', '#326CE5'),
  ('postgresql', 'PostgreSQL', '🐘', 'database', '#4169E1'),
  ('mongodb', 'MongoDB', '🍃', 'database', '#47A248'),
  ('mysql', 'MySQL', '🐬', 'database', '#4479A1'),
  ('redis', 'Redis', '🔴', 'database', '#DC382D'),
  ('typescript', 'TypeScript', '📘', 'language', '#3178C6'),
  ('javascript', 'JavaScript', '💛', 'language', '#F7DF1E'),
  ('csharp', 'C#', '💜', 'language', '#239120'),
  ('cpp', 'C++', '⚡', 'language', '#00599C'),
  ('git', 'Git', '📚', 'tools', '#F05032'),
  ('graphql', 'GraphQL', '◼️', 'tools', '#E10098'),
  ('figma', 'Figma', '🎨', 'tools', '#F24E1E'),
  ('jira', 'Jira', '📋', 'tools', '#0052CC')
on conflict (id) do update set
  name = excluded.name,
  icon = excluded.icon,
  category = excluded.category,
  color = excluded.color,
  updated_at = now();
