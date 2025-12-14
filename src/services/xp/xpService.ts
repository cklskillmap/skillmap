import type { SkillLevel } from "@/types/skill";
import type {
  ILevel,
  ILevelProgress,
  IUserXpSummary,
  IXpConfig,
  IXpEvent,
  IXpGainResult,
  XpSourceType,
} from "@/types/xp";
import { DEFAULT_LEVELS, DEFAULT_XP_VALUES, SKILL_LEVEL_XP_CONFIG } from "@/types/xp";
import { supabaseClient } from "@/services/supabase/supabaseClient";

// Cache for XP config
let xpConfigCache: Map<string, number> | null = null;
let configCacheTimestamp = 0;
const CONFIG_CACHE_TTL = 300_000; // 5 minutes

// Cache for levels
let levelsCache: ILevel[] | null = null;
let levelsCacheTimestamp = 0;
const LEVELS_CACHE_TTL = 300_000; // 5 minutes

/**
 * Get all levels from database with caching
 */
export async function getLevels(): Promise<ILevel[]> {
  const now = Date.now();

  if (levelsCache && now - levelsCacheTimestamp < LEVELS_CACHE_TTL) {
    return levelsCache;
  }

  const { data, error } = await supabaseClient
    .from("levels")
    .select("level, min_xp, title")
    .order("level", { ascending: true });

  if (error || !data || data.length === 0) {
    console.warn("Failed to fetch levels, using defaults:", error);
    return DEFAULT_LEVELS;
  }

  levelsCache = data.map((row) => ({
    level: row.level,
    minXp: row.min_xp,
    title: row.title,
  }));
  levelsCacheTimestamp = now;

  return levelsCache;
}

/**
 * Clear the levels cache
 */
export function clearLevelsCache(): void {
  levelsCache = null;
  levelsCacheTimestamp = 0;
}

/**
 * Get XP configuration from database with caching
 */
export async function getXpConfig(): Promise<Map<string, number>> {
  const now = Date.now();

  if (xpConfigCache && now - configCacheTimestamp < CONFIG_CACHE_TTL) {
    return xpConfigCache;
  }

  const { data, error } = await supabaseClient
    .from("xp_config")
    .select("id, xp_value");

  if (error || !data) {
    // Return defaults if database query fails
    console.warn("Failed to fetch XP config, using defaults:", error);
    return new Map(Object.entries(DEFAULT_XP_VALUES));
  }

  xpConfigCache = new Map(data.map((row) => [row.id, row.xp_value]));
  configCacheTimestamp = now;

  return xpConfigCache;
}

/**
 * Clear the XP config cache
 */
export function clearXpConfigCache(): void {
  xpConfigCache = null;
  configCacheTimestamp = 0;
}

/**
 * Get XP value for a specific skill level
 */
export async function getXpForSkillLevel(
  level: Exclude<SkillLevel, null>
): Promise<number> {
  const config = await getXpConfig();
  const configKey = SKILL_LEVEL_XP_CONFIG[level];
  return config.get(configKey) ?? DEFAULT_XP_VALUES[configKey as keyof typeof DEFAULT_XP_VALUES] ?? 0;
}

/**
 * Calculate level from XP using levels array (client-side)
 */
export function calculateLevelFromXp(totalXp: number, levels: ILevel[] = DEFAULT_LEVELS): number {
  // Find the highest level where minXp <= totalXp
  for (let i = levels.length - 1; i >= 0; i--) {
    if (totalXp >= levels[i].minXp) {
      return levels[i].level;
    }
  }
  return 1;
}

/**
 * Get level progress details using levels array (client-side)
 */
export function getLevelProgress(totalXp: number, levels: ILevel[] = DEFAULT_LEVELS): ILevelProgress {
  // Find current level
  let currentLevelData: ILevel = levels[0];
  let nextLevelData: ILevel | null = null;

  for (let i = levels.length - 1; i >= 0; i--) {
    if (totalXp >= levels[i].minXp) {
      currentLevelData = levels[i];
      nextLevelData = levels[i + 1] ?? null;
      break;
    }
  }

  // Max level reached
  if (!nextLevelData) {
    return {
      currentLevel: currentLevelData.level,
      xpInCurrentLevel: totalXp - currentLevelData.minXp,
      xpForNextLevel: 0,
      progressPercentage: 100,
      totalXp,
    };
  }

  const xpInCurrentLevel = totalXp - currentLevelData.minXp;
  const xpNeededForNextLevel = nextLevelData.minXp - currentLevelData.minXp;
  const progressPercentage = Math.min(100, Math.floor((xpInCurrentLevel / xpNeededForNextLevel) * 100));

  return {
    currentLevel: currentLevelData.level,
    xpInCurrentLevel,
    xpForNextLevel: xpNeededForNextLevel,
    progressPercentage,
    totalXp,
  };
}

/**
 * Get level title for a given level
 */
export function getLevelTitle(level: number, levels: ILevel[] = DEFAULT_LEVELS): string | null {
  const levelData = levels.find((l) => l.level === level);
  return levelData?.title ?? null;
}

/**
 * Get user's XP summary from the database view
 */
export async function getUserXpSummary(userId: string): Promise<{
  data: IUserXpSummary | null;
  error: Error | null;
}> {
  const { data, error } = await supabaseClient
    .from("user_xp_summary")
    .select("user_id, total_xp, current_level, xp_in_current_level, xp_for_next_level, progress_percentage")
    .eq("user_id", userId)
    .single();

  if (error) {
    return { data: null, error };
  }

  if (!data || !data.user_id) {
    return { data: null, error: null };
  }

  return {
    data: {
      userId: data.user_id,
      totalXp: data.total_xp ?? 0,
      currentLevel: data.current_level ?? 1,
      xpInCurrentLevel: data.xp_in_current_level ?? 0,
      xpForNextLevel: data.xp_for_next_level ?? 100,
      progressPercentage: data.progress_percentage ?? 0,
    },
    error: null,
  };
}

/**
 * Get user's total XP directly from users table
 */
export async function getUserTotalXp(userId: string): Promise<{
  totalXp: number;
  error: Error | null;
}> {
  const { data, error } = await supabaseClient
    .from("users")
    .select("total_xp")
    .eq("id", userId)
    .single();

  if (error) {
    return { totalXp: 0, error };
  }

  return { totalXp: data?.total_xp ?? 0, error: null };
}

/**
 * Record an XP event and return the result
 */
export async function recordXpEvent(
  userId: string,
  sourceType: XpSourceType,
  xpAmount: number,
  sourceId?: string,
  metadata?: Record<string, unknown>
): Promise<{ success: boolean; error: Error | null }> {
  if (xpAmount === 0) {
    return { success: true, error: null };
  }

  const { error } = await supabaseClient.from("xp_events").insert({
    user_id: userId,
    source_type: sourceType,
    source_id: sourceId ?? null,
    xp_amount: xpAmount,
    metadata: (metadata ?? {}) as unknown as import("@/services/supabase/types").Json,
  });

  if (error) {
    return { success: false, error };
  }

  return { success: true, error: null };
}

/**
 * Record XP for a skill level change
 * Calculates the difference if the skill was previously rated
 */
export async function recordSkillXp(
  userId: string,
  skillId: string,
  newLevel: Exclude<SkillLevel, null>,
  previousLevel?: SkillLevel
): Promise<IXpGainResult | null> {
  const levels = await getLevels();
  
  // Get XP values for both levels
  const newXp = await getXpForSkillLevel(newLevel);
  const prevXp = previousLevel && previousLevel !== null
    ? await getXpForSkillLevel(previousLevel as Exclude<SkillLevel, null>)
    : 0;

  // Calculate the difference (can be negative if downgrading)
  const xpDelta = newXp - prevXp;

  // Get current user XP for level calculation
  const { totalXp: currentTotalXp } = await getUserTotalXp(userId);
  const previousLevelNum = calculateLevelFromXp(currentTotalXp, levels);

  // Record the XP event
  const { error } = await recordXpEvent(userId, "skill_rating", xpDelta, skillId, {
    previousLevel: previousLevel ?? null,
    newLevel,
    previousXp: prevXp,
    newXp,
  });

  if (error) {
    console.error("Failed to record skill XP:", error);
    return null;
  }

  const newTotalXp = currentTotalXp + xpDelta;
  const newLevelNum = calculateLevelFromXp(newTotalXp, levels);

  return {
    xpGained: xpDelta,
    newTotalXp,
    previousLevel: previousLevelNum,
    newLevel: newLevelNum,
    leveledUp: newLevelNum > previousLevelNum,
  };
}

/**
 * Record XP for an achievement unlock
 */
export async function recordAchievementXp(
  userId: string,
  achievementId: string,
  achievementXpValue: number
): Promise<IXpGainResult | null> {
  const levels = await getLevels();

  // Get current user XP for level calculation
  const { totalXp: currentTotalXp } = await getUserTotalXp(userId);
  const previousLevel = calculateLevelFromXp(currentTotalXp, levels);

  // Record the XP event
  const { error } = await recordXpEvent(
    userId,
    "achievement_unlock",
    achievementXpValue,
    achievementId,
    { achievementId }
  );

  if (error) {
    console.error("Failed to record achievement XP:", error);
    return null;
  }

  const newTotalXp = currentTotalXp + achievementXpValue;
  const newLevel = calculateLevelFromXp(newTotalXp, levels);

  return {
    xpGained: achievementXpValue,
    newTotalXp,
    previousLevel,
    newLevel,
    leveledUp: newLevel > previousLevel,
  };
}

/**
 * Get achievement XP value from database
 */
export async function getAchievementXpValue(achievementId: string): Promise<number> {
  const { data, error } = await supabaseClient
    .from("achievements")
    .select("xp_value")
    .eq("id", achievementId)
    .single();

  if (error || !data) {
    return DEFAULT_XP_VALUES.default_achievement_xp;
  }

  return data.xp_value;
}

/**
 * Get recent XP events for a user
 */
export async function getRecentXpEvents(
  userId: string,
  limit: number = 10
): Promise<{ data: IXpEvent[]; error: Error | null }> {
  const { data, error } = await supabaseClient
    .from("xp_events")
    .select("id, user_id, source_type, source_id, xp_amount, metadata, created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    return { data: [], error };
  }

  const events: IXpEvent[] = (data ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    sourceType: row.source_type as XpSourceType,
    sourceId: row.source_id,
    xpAmount: row.xp_amount,
    metadata: row.metadata as Record<string, unknown>,
    createdAt: row.created_at,
  }));

  return { data: events, error: null };
}

/**
 * Calculate XP breakdown by source type
 */
export async function getXpBreakdown(userId: string): Promise<{
  data: Record<XpSourceType, number>;
  error: Error | null;
}> {
  const { data, error } = await supabaseClient
    .from("xp_events")
    .select("source_type, xp_amount")
    .eq("user_id", userId);

  if (error) {
    return {
      data: {
        skill_rating: 0,
        achievement_unlock: 0,
        daily_login: 0,
        challenge_complete: 0,
        bonus: 0,
      },
      error,
    };
  }

  const breakdown: Record<XpSourceType, number> = {
    skill_rating: 0,
    achievement_unlock: 0,
    daily_login: 0,
    challenge_complete: 0,
    bonus: 0,
  };

  for (const row of data ?? []) {
    const sourceType = row.source_type as XpSourceType;
    breakdown[sourceType] = (breakdown[sourceType] ?? 0) + row.xp_amount;
  }

  return { data: breakdown, error: null };
}

/**
 * Recalculate and sync user's total XP (for maintenance/recovery)
 */
export async function recalculateUserXp(userId: string): Promise<{
  totalXp: number;
  error: Error | null;
}> {
  // Sum all XP events for the user
  const { data, error } = await supabaseClient
    .from("xp_events")
    .select("xp_amount")
    .eq("user_id", userId);

  if (error) {
    return { totalXp: 0, error };
  }

  const totalXp = (data ?? []).reduce((sum, row) => sum + row.xp_amount, 0);

  // Update the cached total in users table
  const { error: updateError } = await supabaseClient
    .from("users")
    .update({ total_xp: totalXp })
    .eq("id", userId);

  if (updateError) {
    return { totalXp, error: updateError };
  }

  return { totalXp, error: null };
}
