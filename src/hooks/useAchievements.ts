import { useCallback, useEffect, useRef } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { achievementService } from "@/services";
import type { IAchievementWithStatus, ISkill, IUserSkill } from "@/types";
import { useToast } from "@/hooks/useToast";

/**
 * Hook to fetch all achievements with their unlock status for a user
 */
export function useAchievements(userId?: string) {
  return useQuery<IAchievementWithStatus[]>({
    queryKey: ["achievements", userId],
    queryFn: async () => {
      if (!userId) throw new Error("Missing user id");
      const { data, error } = await achievementService.getAchievementsWithStatus(userId);
      if (error) throw error;
      return data;
    },
    enabled: Boolean(userId),
    staleTime: 60_000,
  });
}

/**
 * Hook to sync achievements based on current skills
 * This will check for newly earned achievements and award them
 */
export function useSyncAchievements(userId?: string) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: async ({
      userSkills,
      allSkills,
    }: {
      userSkills: IUserSkill[];
      allSkills: ISkill[];
    }) => {
      if (!userId) throw new Error("Missing user id");
      return achievementService.syncAchievements(userId, userSkills, allSkills);
    },
    onSuccess: async (result) => {
      if (!userId) return;

      // Invalidate achievements and XP queries to refresh the list
      queryClient.invalidateQueries({ queryKey: ["achievements", userId] });
      queryClient.invalidateQueries({ queryKey: ["user-profile", userId] });
      queryClient.invalidateQueries({ queryKey: ["user-xp", userId] });
      queryClient.invalidateQueries({ queryKey: ["xp-events", userId] });

      // Show toast notifications for newly earned achievements
      if (result.newAchievements.length > 0) {
        for (const achievementId of result.newAchievements) {
          const achievement = await achievementService.getAchievementByIdCached(achievementId);
          if (achievement) {
            toast({
              title: `🏆 Achievement Unlocked!`,
              description: `${achievement.icon} ${achievement.title}`,
            });
          }
        }
      }

      // Show level up notifications
      if (result.xpResults && result.xpResults.length > 0) {
        const levelUps = result.xpResults.filter((r) => r.leveledUp);
        for (const levelUp of levelUps) {
          toast({
            title: `🎉 Level Up!`,
            description: `You reached level ${levelUp.newLevel}!`,
          });
        }
      }
    },
    onError: (error) => {
      console.error("Failed to sync achievements:", error);
    },
  });
}

/**
 * Hook that automatically syncs achievements when user skills change
 */
export function useAutoSyncAchievements(
  userId: string | undefined,
  userSkills: IUserSkill[],
  allSkills: ISkill[]
) {
  const syncMutation = useSyncAchievements(userId);
  const previousSkillsRef = useRef<string>("");

  // Create a stable string representation of skills to detect changes
  const skillsKey = JSON.stringify(
    userSkills.map((s) => `${s.skillId}:${s.level}`).sort()
  );

  const syncAchievements = useCallback(() => {
    if (!userId || allSkills.length === 0) return;

    // Only sync if skills have actually changed
    if (previousSkillsRef.current === skillsKey) return;
    previousSkillsRef.current = skillsKey;

    // Debounce: only sync if there are actual skills
    if (userSkills.length === 0) return;

    syncMutation.mutate({ userSkills, allSkills });
  }, [userId, skillsKey, userSkills, allSkills, syncMutation]);

  useEffect(() => {
    syncAchievements();
  }, [syncAchievements]);

  return {
    isSyncing: syncMutation.isPending,
    lastSyncError: syncMutation.error,
  };
}
