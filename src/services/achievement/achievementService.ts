import type { ISkill, IUserSkill, SkillLevel } from "@/types";
import type {
  AchievementRuleType,
  CategoryMasteryConfig,
  IAchievement,
  IAchievementWithStatus,
  IDbAchievementRule,
  IUserAchievement,
  LevelThresholdConfig,
  MultiCategoryConfig,
  RuleConfig,
  SkillCountConfig,
  SpecificSkillsConfig,
  TotalSkillsConfig,
} from "@/types/achievement";
import type { IXpGainResult } from "@/types/xp";
import { supabaseClient } from "@/services/supabase/supabaseClient";
import { recordAchievementXp, getAchievementXpValue } from "@/services/xp/xpService";

/**
 * Skill level hierarchy for comparison (higher index = higher proficiency)
 */
const SKILL_LEVEL_HIERARCHY: SkillLevel[] = [
  "notInterested",
  "interested",
  "beginner",
  "good",
  "expert",
];

/**
 * Check if a skill level meets or exceeds a minimum level
 */
function meetsMinLevel(skillLevel: SkillLevel, minLevel: SkillLevel): boolean {
  if (skillLevel === null || minLevel === null) return false;
  const skillIndex = SKILL_LEVEL_HIERARCHY.indexOf(skillLevel);
  const minIndex = SKILL_LEVEL_HIERARCHY.indexOf(minLevel);
  return skillIndex >= minIndex;
}

/**
 * Get all achievements from the database
 */
export async function getAchievements(): Promise<{
  data: IAchievement[];
  error: Error | null;
}> {
  const { data, error } = await supabaseClient
    .from("achievements")
    .select("id, title, description, icon")
    .order("id");

  if (error) {
    return { data: [], error };
  }

  return { data: data ?? [], error: null };
}

/**
 * Get all active achievement rules from the database
 */
export async function getAchievementRules(): Promise<{
  data: IDbAchievementRule[];
  error: Error | null;
}> {
  const { data, error } = await supabaseClient
    .from("achievement_rules")
    .select("id, achievement_id, rule_type, rule_config, priority, is_active")
    .eq("is_active", true)
    .order("priority", { ascending: true });

  if (error) {
    return { data: [], error };
  }

  const rules: IDbAchievementRule[] = (data ?? []).map((row) => ({
    id: row.id,
    achievementId: row.achievement_id,
    ruleType: row.rule_type as AchievementRuleType,
    ruleConfig: row.rule_config as unknown as RuleConfig,
    priority: row.priority,
    isActive: row.is_active,
  }));

  return { data: rules, error: null };
}

/**
 * Get a user's unlocked achievements
 */
export async function getUserAchievements(userId: string): Promise<{
  data: IUserAchievement[];
  error: Error | null;
}> {
  const { data, error } = await supabaseClient
    .from("user_achievements")
    .select("achievement_id, unlocked_at")
    .eq("user_id", userId);

  if (error) {
    return { data: [], error };
  }

  const achievements: IUserAchievement[] = (data ?? []).map((row) => ({
    achievementId: row.achievement_id,
    unlockedAt: row.unlocked_at,
  }));

  return { data: achievements, error: null };
}

/**
 * Award an achievement to a user and record XP
 */
export async function awardAchievement(
  userId: string,
  achievementId: string
): Promise<{ success: boolean; error: Error | null; xpResult?: IXpGainResult | null }> {
  const { error } = await supabaseClient.from("user_achievements").upsert(
    {
      user_id: userId,
      achievement_id: achievementId,
      unlocked_at: new Date().toISOString(),
    },
    { onConflict: "user_id,achievement_id" }
  );

  if (error) {
    return { success: false, error };
  }

  // Record XP gain for the achievement
  const xpValue = await getAchievementXpValue(achievementId);
  const xpResult = await recordAchievementXp(userId, achievementId, xpValue);

  return { success: true, error: null, xpResult };
}

/**
 * Award multiple achievements to a user in a batch and record XP
 */
export async function awardAchievements(
  userId: string,
  achievementIds: string[]
): Promise<{ success: boolean; error: Error | null; xpResults: IXpGainResult[] }> {
  if (achievementIds.length === 0) {
    return { success: true, error: null, xpResults: [] };
  }

  const records = achievementIds.map((achievementId) => ({
    user_id: userId,
    achievement_id: achievementId,
    unlocked_at: new Date().toISOString(),
  }));

  const { error } = await supabaseClient
    .from("user_achievements")
    .upsert(records, { onConflict: "user_id,achievement_id" });

  if (error) {
    return { success: false, error, xpResults: [] };
  }

  // Record XP for each achievement
  const xpResults: IXpGainResult[] = [];
  for (const achievementId of achievementIds) {
    const xpValue = await getAchievementXpValue(achievementId);
    const xpResult = await recordAchievementXp(userId, achievementId, xpValue);
    if (xpResult) {
      xpResults.push(xpResult);
    }
  }

  return { success: true, error: null, xpResults };
}

/**
 * Check a database-driven rule against user's skills
 */
function checkDbRule(
  rule: IDbAchievementRule,
  userSkills: IUserSkill[],
  allSkills: ISkill[]
): boolean {
  // Create a map of skillId to skill for category lookup
  const skillMap = new Map(allSkills.map((s) => [s.id, s]));

  // Create a map of user's skill levels
  const userSkillMap = new Map(userSkills.map((us) => [us.skillId, us.level]));

  const config = rule.ruleConfig;

  switch (rule.ruleType) {
    case "total_skills": {
      const cfg = config as TotalSkillsConfig;
      
      // Special case: require all skills
      if (cfg.requireAll) {
        const ratedSkillIds = new Set(
          userSkills.filter((us) => us.level !== null).map((us) => us.skillId)
        );
        const allSkillIds = new Set(allSkills.map((s) => s.id));
        return Array.from(allSkillIds).every((id) => ratedSkillIds.has(id));
      }
      
      // Count skills that have been rated (excluding specified level if any)
      const ratedSkills = userSkills.filter((us) => {
        if (us.level === null) return false;
        if (cfg.excludeLevel && us.level === cfg.excludeLevel) return false;
        return true;
      });
      return ratedSkills.length >= cfg.count;
    }

    case "skill_count": {
      const cfg = config as SkillCountConfig;
      // Count skills at or above the minimum level
      const qualifyingSkills = userSkills.filter((us) =>
        meetsMinLevel(us.level, cfg.minLevel)
      );
      return qualifyingSkills.length >= cfg.count;
    }

    case "level_threshold": {
      const cfg = config as LevelThresholdConfig;
      // Count skills at exactly the specified level
      const atLevel = userSkills.filter((us) => us.level === cfg.level);
      return atLevel.length >= cfg.count;
    }

    case "category_mastery": {
      const cfg = config as CategoryMasteryConfig;
      // Get skills in the specified category
      const categorySkills = allSkills.filter((s) => s.category === cfg.category);
      
      // Count user skills in this category that meet the minimum level
      const qualifyingSkills = categorySkills.filter((skill) => {
        const userLevel = userSkillMap.get(skill.id);
        return userLevel && meetsMinLevel(userLevel, cfg.minLevel);
      });

      if (cfg.minCount !== undefined) {
        return qualifyingSkills.length >= cfg.minCount;
      }
      
      // If no minCount, require all skills in category
      return qualifyingSkills.length === categorySkills.length;
    }

    case "specific_skills": {
      const cfg = config as SpecificSkillsConfig;
      
      // If requireFromEach with alternativeSkills, check that pattern
      if (cfg.requireFromEach && cfg.alternativeSkills) {
        // For each category in alternativeSkills, user must have at least one skill at minLevel
        return Object.values(cfg.alternativeSkills).every((skillIds) => {
          return skillIds.some((skillId) => {
            const userLevel = userSkillMap.get(skillId);
            // Use "good" as default minLevel for alternative skills
            return userLevel && meetsMinLevel(userLevel, "good");
          });
        });
      }
      
      // Standard check: all specified skills must meet their minimum levels
      return cfg.skills.every((skillReq) => {
        const userLevel = userSkillMap.get(skillReq.skillId);
        return userLevel && meetsMinLevel(userLevel, skillReq.minLevel);
      });
    }

    case "multi_category": {
      const cfg = config as MultiCategoryConfig;
      // Group user skills by category and check qualifying categories
      const categoriesWithQualifyingSkills = new Map<string, number>();

      for (const userSkill of userSkills) {
        if (!meetsMinLevel(userSkill.level, cfg.minLevel)) continue;

        const skill = skillMap.get(userSkill.skillId);
        if (!skill) continue;

        const currentCount = categoriesWithQualifyingSkills.get(skill.category) ?? 0;
        categoriesWithQualifyingSkills.set(skill.category, currentCount + 1);
      }

      // Count categories that meet the minimum skills per category
      const minPerCategory = cfg.minSkillsPerCategory ?? 1;
      const qualifyingCategories = Array.from(
        categoriesWithQualifyingSkills.entries()
      ).filter(([, count]) => count >= minPerCategory);

      return qualifyingCategories.length >= cfg.minCategories;
    }

    default:
      return false;
  }
}

/**
 * Check all achievements against user's skills using database rules
 * Returns newly earned achievement IDs
 */
export async function checkAchievements(
  userSkills: IUserSkill[],
  allSkills: ISkill[],
  alreadyUnlocked: Set<string>
): Promise<{ newlyEarned: string[]; error: Error | null }> {
  // Fetch rules from database
  const { data: rules, error } = await getAchievementRules();
  
  if (error) {
    return { newlyEarned: [], error };
  }

  const newlyEarned: string[] = [];
  const checkedAchievements = new Set<string>();

  for (const rule of rules) {
    // Skip if already unlocked or already checked this achievement
    if (alreadyUnlocked.has(rule.achievementId)) continue;
    if (checkedAchievements.has(rule.achievementId)) continue;

    // Check if the rule is satisfied
    if (checkDbRule(rule, userSkills, allSkills)) {
      newlyEarned.push(rule.achievementId);
      checkedAchievements.add(rule.achievementId);
    }
  }

  return { newlyEarned, error: null };
}

/**
 * Get achievements with their unlock status for a user
 */
export async function getAchievementsWithStatus(
  userId: string
): Promise<{ data: IAchievementWithStatus[]; error: Error | null }> {
  // Fetch all achievements and user's unlocked achievements in parallel
  const [achievementsResult, userAchievementsResult] = await Promise.all([
    getAchievements(),
    getUserAchievements(userId),
  ]);

  if (achievementsResult.error) {
    return { data: [], error: achievementsResult.error };
  }

  if (userAchievementsResult.error) {
    return { data: [], error: userAchievementsResult.error };
  }

  // Create a map of unlocked achievements
  const unlockedMap = new Map(
    userAchievementsResult.data.map((ua) => [ua.achievementId, ua.unlockedAt])
  );

  // Combine achievement definitions with unlock status
  const achievementsWithStatus: IAchievementWithStatus[] =
    achievementsResult.data.map((achievement) => {
      const unlockedAt = unlockedMap.get(achievement.id);
      return {
        ...achievement,
        unlocked: unlockedAt !== undefined,
        unlockedAt,
      };
    });

  return { data: achievementsWithStatus, error: null };
}

/**
 * Check and award any newly earned achievements for a user
 */
export async function syncAchievements(
  userId: string,
  userSkills: IUserSkill[],
  allSkills: ISkill[]
): Promise<{
  newAchievements: string[];
  xpResults: IXpGainResult[];
  error: Error | null;
}> {
  // Get currently unlocked achievements
  const { data: currentAchievements, error: fetchError } =
    await getUserAchievements(userId);

  if (fetchError) {
    return { newAchievements: [], xpResults: [], error: fetchError };
  }

  const alreadyUnlocked = new Set(currentAchievements.map((a) => a.achievementId));

  // Check which new achievements have been earned (now async with DB rules)
  const { newlyEarned, error: checkError } = await checkAchievements(
    userSkills,
    allSkills,
    alreadyUnlocked
  );

  if (checkError) {
    return { newAchievements: [], xpResults: [], error: checkError };
  }

  if (newlyEarned.length === 0) {
    return { newAchievements: [], xpResults: [], error: null };
  }

  // Award the new achievements (this now also records XP)
  const { error: awardError, xpResults } = await awardAchievements(userId, newlyEarned);

  if (awardError) {
    return { newAchievements: [], xpResults: [], error: awardError };
  }

  return { newAchievements: newlyEarned, xpResults, error: null };
}

/**
 * Get achievement by ID from the database
 */
export async function getAchievementById(
  id: string
): Promise<IAchievement | null> {
  const { data, error } = await supabaseClient
    .from("achievements")
    .select("id, title, description, icon")
    .eq("id", id)
    .single();

  if (error || !data) {
    return null;
  }

  return data;
}

/**
 * Cache for achievements to avoid repeated DB calls during sync
 */
let achievementsCache: Map<string, IAchievement> | null = null;
let cacheTimestamp = 0;
const CACHE_TTL = 60000; // 1 minute

/**
 * Get achievement by ID with caching (for toast notifications)
 */
export async function getAchievementByIdCached(
  id: string
): Promise<IAchievement | null> {
  const now = Date.now();
  
  // Refresh cache if expired or not initialized
  if (!achievementsCache || now - cacheTimestamp > CACHE_TTL) {
    const { data } = await getAchievements();
    achievementsCache = new Map(data.map((a) => [a.id, a]));
    cacheTimestamp = now;
  }

  return achievementsCache.get(id) ?? null;
}

/**
 * Clear the achievements cache (call after adding/modifying achievements)
 */
export function clearAchievementsCache(): void {
  achievementsCache = null;
  cacheTimestamp = 0;
}
