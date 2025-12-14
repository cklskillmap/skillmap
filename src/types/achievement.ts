import type { ISkill, SkillLevel } from "./skill";

export interface IAchievement {
  id: string;
  title: string;
  description: string;
  icon: string;
}

export interface IUserAchievement {
  achievementId: string;
  unlockedAt: string;
}

export interface IAchievementWithStatus extends IAchievement {
  unlocked: boolean;
  unlockedAt?: string;
}

/**
 * Achievement rule types that determine how achievements are awarded
 */
export type AchievementRuleType =
  | "skill_count"           // Number of skills at a certain level
  | "category_mastery"      // All skills in a category at minimum level
  | "specific_skills"       // Specific skills at certain levels
  | "total_skills"          // Total number of skills rated
  | "level_threshold"       // Reach a certain number of skills at a level
  | "multi_category";       // Skills across multiple categories

/**
 * Database-driven achievement rule
 */
export interface IDbAchievementRule {
  id: string;
  achievementId: string;
  ruleType: AchievementRuleType;
  ruleConfig: RuleConfig;
  priority: number;
  isActive: boolean;
}

/**
 * Rule configuration types stored as JSONB in the database
 */
export interface SkillCountConfig {
  minLevel: SkillLevel;
  count: number;
}

export interface CategoryMasteryConfig {
  category: ISkill["category"];
  minLevel: SkillLevel;
  minCount?: number;
}

export interface SpecificSkillsConfig {
  skills: Array<{
    skillId: string;
    minLevel: SkillLevel;
  }>;
  alternativeSkills?: Record<string, string[]>;
  requireFromEach?: boolean;
}

export interface TotalSkillsConfig {
  count: number;
  excludeLevel?: SkillLevel | null;
  requireAll?: boolean;
}

export interface LevelThresholdConfig {
  level: SkillLevel;
  count: number;
}

export interface MultiCategoryConfig {
  minCategories: number;
  minLevel: SkillLevel;
  minSkillsPerCategory?: number;
}

export type RuleConfig =
  | SkillCountConfig
  | CategoryMasteryConfig
  | SpecificSkillsConfig
  | TotalSkillsConfig
  | LevelThresholdConfig
  | MultiCategoryConfig;

// Legacy types for backward compatibility (can be removed once fully migrated)
export interface BaseAchievementRule {
  achievementId: string;
}

export interface SkillCountRule extends BaseAchievementRule {
  type: "skill_count";
  minLevel: SkillLevel;
  count: number;
}

export interface CategoryMasteryRule extends BaseAchievementRule {
  type: "category_mastery";
  category: ISkill["category"];
  minLevel: SkillLevel;
  minCount?: number;
}

export interface SpecificSkillsRule extends BaseAchievementRule {
  type: "specific_skills";
  skills: Array<{
    skillId: string;
    minLevel: SkillLevel;
  }>;
}

export interface TotalSkillsRule extends BaseAchievementRule {
  type: "total_skills";
  count: number;
  excludeLevel?: SkillLevel;
}

export interface LevelThresholdRule extends BaseAchievementRule {
  type: "level_threshold";
  level: SkillLevel;
  count: number;
}

export interface MultiCategoryRule extends BaseAchievementRule {
  type: "multi_category";
  minCategories: number;
  minLevel: SkillLevel;
  minSkillsPerCategory?: number;
}

export type AchievementRule =
  | SkillCountRule
  | CategoryMasteryRule
  | SpecificSkillsRule
  | TotalSkillsRule
  | LevelThresholdRule
  | MultiCategoryRule;
