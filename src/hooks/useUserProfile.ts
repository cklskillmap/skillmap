import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { userService } from "@/services";
import type { IUser, SkillLevel } from "@/types";
import { useToast } from "@/hooks/useToast";

export function useUserProfile(userId?: string) {
  return useQuery<IUser>({
    queryKey: ["user-profile", userId],
    queryFn: () => userService.getUserProfile(userId as string),
    enabled: Boolean(userId),
    staleTime: 60_000,
  });
}

export function useUpsertUserSkill(userId?: string) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  return useMutation({
    mutationFn: ({ skillId, level }: { skillId: string; level: Exclude<SkillLevel, null> }) => {
      if (!userId) throw new Error("Missing user id");
      return userService.upsertUserSkill(userId, skillId, level);
    },
    onSuccess: (result) => {
      if (!userId) return;

      // Invalidate related queries
      queryClient.invalidateQueries({ queryKey: ["user-profile", userId] });
      queryClient.invalidateQueries({ queryKey: ["user-xp", userId] });
      queryClient.invalidateQueries({ queryKey: ["xp-events", userId] });

      // Show XP gain notification
      if (result.xpResult && result.xpResult.xpGained !== 0) {
        const sign = result.xpResult.xpGained > 0 ? "+" : "";
        toast({
          title: `${sign}${result.xpResult.xpGained} XP`,
          description: result.xpResult.xpGained > 0 
            ? "Keep up the great work!" 
            : "Skill proficiency decreased",
        });

        // Show level up notification
        if (result.xpResult.leveledUp) {
          setTimeout(() => {
            toast({
              title: `🎉 Level Up!`,
              description: `You reached level ${result.xpResult!.newLevel}!`,
            });
          }, 500);
        }
      }
    },
  });
}
