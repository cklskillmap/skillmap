import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { userService } from "@/services";
import type { IUser, SkillLevel } from "@/types";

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

  return useMutation({
    mutationFn: ({ skillId, level }: { skillId: string; level: Exclude<SkillLevel, null> }) => {
      if (!userId) throw new Error("Missing user id");
      return userService.upsertUserSkill(userId, skillId, level);
    },
    onSuccess: (_data, _variables) => {
      if (!userId) return;
      queryClient.invalidateQueries({ queryKey: ["user-profile", userId] });
    },
  });
}
