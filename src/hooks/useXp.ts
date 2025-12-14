import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";

import { xpService } from "@/services";
import type { ILevel, ILevelProgress, IXpEvent } from "@/types/xp";
import { DEFAULT_LEVELS } from "@/types/xp";

/**
 * Hook to get all levels from the database
 */
export function useLevels() {
  return useQuery<ILevel[]>({
    queryKey: ["levels"],
    queryFn: async () => {
      return xpService.getLevels();
    },
    staleTime: 300_000, // 5 minutes - levels don't change often
  });
}

/**
 * Hook to get user's XP summary with level information
 */
export function useUserXp(userId?: string) {
  return useQuery({
    queryKey: ["user-xp", userId],
    queryFn: async () => {
      if (!userId) throw new Error("Missing user id");
      const { data, error } = await xpService.getUserXpSummary(userId);
      if (error) throw error;
      return data;
    },
    enabled: Boolean(userId),
    staleTime: 30_000, // 30 seconds
  });
}

/**
 * Hook to calculate level progress from total XP
 * Uses client-side calculation for immediate feedback
 */
export function useLevelProgress(totalXp: number, levels?: ILevel[]): ILevelProgress {
  return useMemo(() => {
    return xpService.getLevelProgress(totalXp, levels ?? DEFAULT_LEVELS);
  }, [totalXp, levels]);
}

/**
 * Hook to get level title for current level
 */
export function useLevelTitle(level: number, levels?: ILevel[]): string | null {
  return useMemo(() => {
    return xpService.getLevelTitle(level, levels ?? DEFAULT_LEVELS);
  }, [level, levels]);
}

/**
 * Hook to get recent XP events for a user
 */
export function useRecentXpEvents(userId?: string, limit: number = 10) {
  return useQuery<IXpEvent[]>({
    queryKey: ["xp-events", userId, limit],
    queryFn: async () => {
      if (!userId) throw new Error("Missing user id");
      const { data, error } = await xpService.getRecentXpEvents(userId, limit);
      if (error) throw error;
      return data;
    },
    enabled: Boolean(userId),
    staleTime: 30_000,
  });
}

/**
 * Hook to get XP breakdown by source type
 */
export function useXpBreakdown(userId?: string) {
  return useQuery({
    queryKey: ["xp-breakdown", userId],
    queryFn: async () => {
      if (!userId) throw new Error("Missing user id");
      const { data, error } = await xpService.getXpBreakdown(userId);
      if (error) throw error;
      return data;
    },
    enabled: Boolean(userId),
    staleTime: 60_000, // 1 minute
  });
}

/**
 * Hook to invalidate XP-related queries
 */
export function useInvalidateXp() {
  const queryClient = useQueryClient();

  return {
    invalidateUserXp: (userId: string) => {
      queryClient.invalidateQueries({ queryKey: ["user-xp", userId] });
      queryClient.invalidateQueries({ queryKey: ["xp-events", userId] });
      queryClient.invalidateQueries({ queryKey: ["xp-breakdown", userId] });
      queryClient.invalidateQueries({ queryKey: ["user-profile", userId] });
    },
    invalidateAll: () => {
      queryClient.invalidateQueries({ queryKey: ["user-xp"] });
      queryClient.invalidateQueries({ queryKey: ["xp-events"] });
      queryClient.invalidateQueries({ queryKey: ["xp-breakdown"] });
    },
  };
}

/**
 * Get XP config values
 */
export function useXpConfig() {
  return useQuery({
    queryKey: ["xp-config"],
    queryFn: async () => {
      const config = await xpService.getXpConfig();
      return Object.fromEntries(config);
    },
    staleTime: 300_000, // 5 minutes
  });
}
