import { useNavigate } from "react-router-dom";
import { Flame, Target, Trophy, Zap } from "lucide-react";

import { AchievementsSection } from "@/components/organisms/AchievementsSection";
import { PlayerCard } from "@/components/organisms/PlayerCard";
import { StatCard } from "@/components/molecules/StatCard";
import { useAuth } from "@/hooks/useAuth";
import { useAutoSyncAchievements, useLevelProgress, useLevels, useLevelTitle, useSkills, useUserProfile } from "@/hooks";

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { skills: availableSkills, loading: skillsLoading, error: skillsError } = useSkills();
  const { data: profile, isLoading: profileLoading, error: profileError } = useUserProfile(user?.id);
  const { data: levels } = useLevels();

  const profileName = profile?.name ?? (user?.user_metadata.full_name as string | undefined) ?? user?.email ?? "Player";
  const profileAvatar =
    profile?.avatar ?? (user?.user_metadata.picture as string | undefined) ?? (user?.user_metadata.avatar_url as string | undefined) ?? undefined;

  const userSkills = profile?.skills ?? [];
  const expertSkills = userSkills.filter((s) => s.level === "expert").length;
  const goodSkills = userSkills.filter((s) => s.level === "good").length;
  const totalMastered = expertSkills + goodSkills;

  // Use database-driven XP and level calculation
  const totalXp = profile?.totalXp ?? 0;
  const levelProgress = useLevelProgress(totalXp, levels);
  const level = levelProgress.currentLevel;
  const xpProgress = levelProgress.progressPercentage;
  
  // Get the level title from the database (e.g., "Senior", "Expert", etc.)
  const levelTitle = useLevelTitle(level, levels);
  const profileTitle = profile?.title ?? levelTitle ?? (profile?.role === "manager" ? "Manager" : "Engineer");

  const unlockedAchievements = (profile?.achievements ?? []).filter((a) => a.unlocked);

  useAutoSyncAchievements(user?.id, userSkills, availableSkills);

  if (profileLoading || skillsLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <p className="text-muted-foreground">Loading your dashboard...</p>
      </div>
    );
  }

  if (profileError) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="glass-card p-6 text-center">
          <p className="text-destructive">Unable to load your profile: {profileError.message}</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-background">
        <div className="glass-card p-6 text-center">
          <p className="text-muted-foreground">No profile found. Please sign out and try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      <PlayerCard
        name={profileName}
        title={profileTitle}
        avatarUrl={profileAvatar}
        level={level}
        xpProgress={xpProgress}
        totalXp={totalXp}
        xpForNextLevel={levelProgress.xpForNextLevel}
        xpInCurrentLevel={levelProgress.xpInCurrentLevel}
        skillsError={skillsError}
      />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
        <StatCard
          value={<span className="gradient-text">{totalMastered}</span>}
          label="Skills Mastered"
          icon={<Target className="h-6 w-6 text-primary" />}
          toneClass="bg-primary/20"
          onClick={() => navigate('/skills')}
        />
        <StatCard
          value={<span className="text-accent">{expertSkills}</span>}
          label="Expert Level"
          icon={<Flame className="h-6 w-6 text-accent" />}
          toneClass="bg-accent/20"
          onClick={() => navigate('/skills')}
        />
        <StatCard
          value={<span className="text-warning">{unlockedAchievements.length}</span>}
          label="Achievements"
          icon={<Trophy className="h-6 w-6 text-warning" />}
          toneClass="bg-warning/20"
        />
        <StatCard
          value={<span className="text-primary">{totalXp.toLocaleString()}</span>}
          label="Total XP"
          icon={<Zap className="h-6 w-6 text-primary" />}
          toneClass="bg-primary/20"
        />
      </div>

      <AchievementsSection achievements={profile.achievements ?? []} />
    </div>
  );
}