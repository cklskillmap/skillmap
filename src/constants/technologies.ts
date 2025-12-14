import type { SkillLevel } from "@/types";

export const SKILL_LEVEL_LABELS: Record<Exclude<SkillLevel, null>, string> = {
  expert: "Expert",
  good: "Good",
  beginner: "Beginner",
  interested: "Interested",
  notInterested: "Not Interested",
};

export const SKILL_LEVEL_COLORS: Record<Exclude<SkillLevel, null>, Exclude<SkillLevel, null>> = {
  expert: "expert",
  good: "good",
  beginner: "beginner",
  interested: "interested",
  notInterested: "notInterested",
};
