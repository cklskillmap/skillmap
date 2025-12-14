import { Info, Trophy } from "lucide-react";

import type { IAchievementWithStatus } from "@/types/achievement";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/atoms/ui/Tooltip";

interface AchievementsSectionProps {
  achievements: IAchievementWithStatus[];
}

export function AchievementsSection({ achievements }: AchievementsSectionProps) {
  if (!achievements || achievements.length === 0) {
    return <div className="glass-card p-4 text-sm text-muted-foreground">No achievements yet. Keep leveling up!</div>;
  }

  return (
    <div>
      <h2 className="mb-4 flex items-center gap-2 text-xl font-bold">
        <Trophy className="h-5 w-5 text-warning" />
        Achievements
      </h2>
      <TooltipProvider delayDuration={100} skipDelayDuration={200}>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {achievements.map((achievement, index) => (
            <div
              key={achievement.id}
              className={`achievement-card group relative ${achievement.unlocked ? "unlocked" : "opacity-40"}`}
              style={{ animationDelay: `${index * 50}ms` }}
            >
              <Tooltip disableHoverableContent>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="pointer-events-auto absolute top-2 right-2 z-20 flex h-8 w-8 items-center justify-center rounded-full border border-border/60 bg-background/90 text-muted-foreground shadow-sm backdrop-blur transition hover:bg-background hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/70"
                    aria-label={`How to earn ${achievement.title}`}
                  >
                    <Info className="h-4 w-4 shrink-0" />
                  </button>
                </TooltipTrigger>
                <TooltipContent side="top" align="end" sideOffset={8} className="max-w-xs">
                  <p className="text-xs leading-snug">{achievement.description}</p>
                </TooltipContent>
              </Tooltip>

              <div className={`mb-2 text-3xl ${achievement.unlocked ? "animate-bounce-subtle" : "grayscale"}`}>
                {achievement.icon}
              </div>
              <p className="text-center text-xs font-medium leading-tight">{achievement.title}</p>
            </div>
          ))}
        </div>
      </TooltipProvider>
    </div>
  );
}
