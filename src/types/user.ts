import type { SkillLevel } from "@/types/skill";
import type { IAchievementWithStatus } from "@/types/achievement";

export interface IUserSkill {
  skillId: string;
  level: SkillLevel;
}

export interface IUser {
  id: string;
  name: string;
  email: string;
  avatar?: string | null;
  role: "engineer" | "manager";
  title?: string | null;
  lastProject?: string | null;
  mostUsedTech?: string | null;
  skills: IUserSkill[];
  achievements?: IAchievementWithStatus[];
  joinedAt?: string | null;
  totalXp: number;
}
