import { Trophy, Zap } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/atoms/ui/Avatar";
import { Badge } from "@/components/atoms/ui/Badge";

interface PlayerCardProps {
  name: string;
  title: string;
  avatarUrl?: string;
  level: number;
  xpProgress: number;
  totalXp?: number;
  xpForNextLevel?: number;
  xpInCurrentLevel?: number;
  skillsError?: string | null;
}

export function PlayerCard({ 
  name, 
  title, 
  avatarUrl, 
  level, 
  xpProgress, 
  totalXp,
  xpForNextLevel,
  xpInCurrentLevel,
  skillsError 
}: PlayerCardProps) {
  const showDetailedXp = totalXp !== undefined && xpForNextLevel !== undefined && xpInCurrentLevel !== undefined;

  return (
    <div className="glass-card p-6 neon-border">
      <div className="flex items-center gap-6">
        <div className="relative">
          <Avatar className="h-20 w-20 border-2 border-primary/50 shadow-glow">
            <AvatarImage src={avatarUrl} alt={name} />
            <AvatarFallback>{name.charAt(0)}</AvatarFallback>
          </Avatar>
          <div className="absolute -bottom-2 -right-2 flex h-8 w-8 items-center justify-center rounded-full bg-primary text-sm font-bold shadow-glow">
            {level}
          </div>
        </div>

        <div className="flex-1">
          <div className="mb-1 flex items-center gap-3">
            <h1 className="text-2xl font-bold">{name}</h1>
            <Badge variant="achievement" className="text-xs">
              <Trophy className="mr-1 h-3 w-3" />
              {title}
            </Badge>
          </div>

          <div className="mt-3">
            <div className="mb-1 flex items-center justify-between text-sm">
              <span className="flex items-center gap-1 text-muted-foreground">
                <Zap className="h-4 w-4 text-primary" />
                Level {level}
              </span>
              {showDetailedXp ? (
                <span className="font-medium text-primary">
                  {xpInCurrentLevel} / {xpForNextLevel} XP
                </span>
              ) : (
                <span className="font-medium text-primary">{xpProgress}% XP</span>
              )}
            </div>
            <div className="xp-bar h-3">
              <div className="xp-bar-fill" style={{ width: `${xpProgress}%` }} />
            </div>
            {showDetailedXp && (
              <p className="mt-1 text-xs text-muted-foreground text-right">
                Total XP: {totalXp?.toLocaleString()}
              </p>
            )}
            {skillsError && (
              <p className="mt-2 text-xs text-destructive">Unable to load skills: {skillsError}</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
