import type { SkillLevel } from "./skill";

/**
 * XP source types - matches the database enum
 */
export type XpSourceType =
  | "skill_rating"
  | "achievement_unlock"
  | "daily_login"
  | "challenge_complete"
  | "bonus";

/**
 * XP event record from the database
 */
export interface IXpEvent {
  id: string;
  userId: string;
  sourceType: XpSourceType;
  sourceId: string | null;
  xpAmount: number;
  metadata: Record<string, unknown>;
  createdAt: string;
}

/**
 * XP configuration record
 */
export interface IXpConfig {
  id: string;
  xpValue: number;
  description: string | null;
}

/**
 * User's XP summary with level information
 */
export interface IUserXpSummary {
  userId: string;
  totalXp: number;
  currentLevel: number;
  xpInCurrentLevel: number;
  xpForNextLevel: number;
  progressPercentage: number;
}

/**
 * Level progress details
 */
export interface ILevelProgress {
  currentLevel: number;
  xpInCurrentLevel: number;
  xpForNextLevel: number;
  progressPercentage: number;
  totalXp: number;
}

/**
 * XP gain result after recording an XP event
 */
export interface IXpGainResult {
  xpGained: number;
  newTotalXp: number;
  previousLevel: number;
  newLevel: number;
  leveledUp: boolean;
}

/**
 * Configuration for XP values per skill level
 */
export const SKILL_LEVEL_XP_CONFIG: Record<Exclude<SkillLevel, null>, string> = {
  expert: "skill_level_expert",
  good: "skill_level_good",
  beginner: "skill_level_beginner",
  interested: "skill_level_interested",
  notInterested: "skill_level_notInterested",
};

/**
 * Default XP values (fallback if database config is unavailable)
 */
export const DEFAULT_XP_VALUES = {
  skill_level_expert: 100,
  skill_level_good: 75,
  skill_level_beginner: 50,
  skill_level_interested: 25,
  skill_level_notInterested: 0,
  default_achievement_xp: 50,
} as const;

/**
 * Level definition from the database
 */
export interface ILevel {
  level: number;
  minXp: number;
  title: string | null;
}

/**
 * Default levels (fallback if database is unavailable)
 * Early levels are quick, later levels require more XP
 */
export const DEFAULT_LEVELS: ILevel[] = [
  { level: 1, minXp: 0, title: "Newcomer" },
  { level: 2, minXp: 50, title: "Beginner" },
  { level: 3, minXp: 125, title: "Apprentice" },
  { level: 4, minXp: 225, title: "Junior" },
  { level: 5, minXp: 375, title: "Developer" },
  { level: 6, minXp: 575, title: "Skilled" },
  { level: 7, minXp: 850, title: "Proficient" },
  { level: 8, minXp: 1200, title: "Advanced" },
  { level: 9, minXp: 1650, title: "Senior" },
  { level: 10, minXp: 2200, title: "Expert" },
  { level: 11, minXp: 2850, title: "Specialist" },
  { level: 12, minXp: 3600, title: "Master" },
  { level: 13, minXp: 4500, title: "Guru" },
  { level: 14, minXp: 5550, title: "Architect" },
  { level: 15, minXp: 6750, title: "Principal" },
  { level: 16, minXp: 8100, title: "Distinguished" },
  { level: 17, minXp: 9600, title: "Staff" },
  { level: 18, minXp: 11250, title: "Senior Staff" },
  { level: 19, minXp: 13050, title: "Principal Staff" },
  { level: 20, minXp: 15000, title: "Fellow" },
  { level: 21, minXp: 17250, title: "Senior Fellow" },
  { level: 22, minXp: 19750, title: "Distinguished Fellow" },
  { level: 23, minXp: 22500, title: "Technical Leader" },
  { level: 24, minXp: 25500, title: "Visionary" },
  { level: 25, minXp: 28750, title: "Legend" },
];

/**
 * XP event with source details for display
 */
export interface IXpEventWithDetails extends IXpEvent {
  sourceTitle?: string;
  sourceIcon?: string;
}

/**
 * XP leaderboard entry (for future social features)
 */
export interface ILeaderboardEntry {
  userId: string;
  userName: string;
  userAvatar?: string;
  totalXp: number;
  level: number;
  rank: number;
}
