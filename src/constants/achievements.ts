/**
 * Achievement constants
 * 
 * Note: Achievement definitions and rules are now stored in the database.
 * This file only contains helper utilities for display purposes.
 * 
 * Database tables:
 * - achievements: stores achievement definitions (id, title, description, icon)
 * - achievement_rules: stores rule definitions (rule_type, rule_config as JSONB)
 * 
 * Rule types supported:
 * - total_skills: Count of rated skills (with optional requireAll flag)
 * - skill_count: Skills at or above a minimum level
 * - level_threshold: Skills at exactly a specific level
 * - category_mastery: Skills in a category meeting minimum level
 * - specific_skills: Specific skill combinations at minimum levels
 * - multi_category: Skills across multiple categories
 */

/**
 * Skill level labels for display
 */
export const SKILL_LEVEL_DISPLAY: Record<string, string> = {
  expert: "Expert",
  good: "Good",
  beginner: "Beginner",
  interested: "Interested",
  notInterested: "Not Interested",
};

/**
 * Category labels for display
 */
export const CATEGORY_DISPLAY: Record<string, string> = {
  frontend: "Frontend",
  backend: "Backend",
  mobile: "Mobile",
  cloud: "Cloud",
  database: "Database",
  tools: "Tools",
  language: "Languages",
};
