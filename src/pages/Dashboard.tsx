import { useNavigate } from "react-router-dom";
import { Flame, Target, Trophy, Zap } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/atoms/ui/Avatar";
import { Badge } from "@/components/atoms/ui/Badge";
import { useAuth } from "@/hooks/useAuth";
import { useSkills, useUserProfile } from "@/hooks";

export default function Dashboard() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { skills: availableSkills, loading: skillsLoading, error: skillsError } = useSkills();
  const { data: profile, isLoading: profileLoading, error: profileError } = useUserProfile(user?.id);

  const profileName = profile?.name ?? (user?.user_metadata.full_name as string | undefined) ?? user?.email ?? "Player";
  const profileTitle = profile?.title ?? (profile?.role === "manager" ? "Manager" : "Engineer");
  const profileAvatar =
    profile?.avatar ?? (user?.user_metadata.picture as string | undefined) ?? (user?.user_metadata.avatar_url as string | undefined) ?? undefined;

  const userSkills = profile?.skills ?? [];
  const expertSkills = userSkills.filter((s) => s.level === "expert").length;
  const goodSkills = userSkills.filter((s) => s.level === "good").length;
  const totalMastered = expertSkills + goodSkills;
  const skillCount = availableSkills.length;
  const xpProgress = skillCount > 0 ? Math.min(100, Math.round((totalMastered / skillCount) * 100)) : 0;
  const level = Math.max(1, Math.floor(xpProgress / 10) + 1);
  
  const unlockedAchievements = (profile?.achievements ?? []).filter((a) => a.unlocked);

  if (profileLoading || skillsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <p className="text-muted-foreground">Loading your dashboard...</p>
      </div>
    );
  }

  if (profileError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="glass-card p-6 text-center">
          <p className="text-destructive">Unable to load your profile: {profileError.message}</p>
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="glass-card p-6 text-center">
          <p className="text-muted-foreground">No profile found. Please sign out and try again.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Player Card */}
      <div className="glass-card p-6 neon-border">
        <div className="flex items-center gap-6">
          <div className="relative">
            <Avatar className="h-20 w-20 border-2 border-primary/50 shadow-glow">
              <AvatarImage src={profileAvatar} alt={profileName} />
              <AvatarFallback>{profileName.charAt(0)}</AvatarFallback>
            </Avatar>
            <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-primary flex items-center justify-center text-sm font-bold shadow-glow">
              {level}
            </div>
          </div>
          
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-1">
              <h1 className="text-2xl font-bold">{profileName}</h1>
              <Badge variant="achievement" className="text-xs">
                <Trophy className="w-3 h-3 mr-1" />
                {profileTitle}
              </Badge>
            </div>
            
            {/* XP Bar */}
            <div className="mt-3">
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-muted-foreground flex items-center gap-1">
                  <Zap className="w-4 h-4 text-primary" />
                  Level {level}
                </span>
                <span className="text-primary font-medium">{xpProgress}% XP</span>
              </div>
              <div className="xp-bar h-3">
                <div className="xp-bar-fill" style={{ width: `${xpProgress}%` }} />
              </div>
              {skillsError && !skillsLoading && (
                <p className="text-xs text-destructive mt-2">Unable to load skills: {skillsError}</p>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Stats Row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="glass-card p-5 text-center hover-lift cursor-pointer" onClick={() => navigate('/skills')}>
          <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-primary/20 flex items-center justify-center">
            <Target className="w-6 h-6 text-primary" />
          </div>
          <p className="text-3xl font-bold gradient-text">{totalMastered}</p>
          <p className="text-sm text-muted-foreground mt-1">Skills Mastered</p>
        </div>

        <div className="glass-card p-5 text-center hover-lift cursor-pointer" onClick={() => navigate('/skills')}>
          <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-accent/20 flex items-center justify-center">
            <Flame className="w-6 h-6 text-accent" />
          </div>
          <p className="text-3xl font-bold text-accent">{expertSkills}</p>
          <p className="text-sm text-muted-foreground mt-1">Expert Level</p>
        </div>

        <div className="glass-card p-5 text-center hover-lift">
          <div className="w-12 h-12 mx-auto mb-3 rounded-xl bg-warning/20 flex items-center justify-center">
            <Trophy className="w-6 h-6 text-warning" />
          </div>
          <p className="text-3xl font-bold text-warning">{unlockedAchievements.length}</p>
          <p className="text-sm text-muted-foreground mt-1">Achievements</p>
        </div>
      </div>

      {/* Achievements */}
      <div>
        <h2 className="text-xl font-bold mb-4 flex items-center gap-2">
          <Trophy className="w-5 h-5 text-warning" />
          Achievements
        </h2>
        {profile.achievements && profile.achievements.length > 0 ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {profile.achievements.map((achievement, index) => (
              <div
                key={achievement.id}
                className={`achievement-card ${achievement.unlocked ? 'unlocked' : 'opacity-40'}`}
                style={{ animationDelay: `${index * 50}ms` }}
              >
                <div className={`text-3xl mb-2 ${achievement.unlocked ? 'animate-bounce-subtle' : 'grayscale'}`}>
                  {achievement.icon}
                </div>
                <p className="text-xs font-medium text-center leading-tight">{achievement.title}</p>
              </div>
            ))}
          </div>
        ) : (
          <div className="glass-card p-4 text-sm text-muted-foreground">No achievements yet. Keep leveling up!</div>
        )}
      </div>
    </div>
  );
}