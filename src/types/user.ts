import type { SkillLevel } from "@/types/skill";

export interface IUserSkill {
  skillId: string;
  level: SkillLevel;
}

export interface IAchievement {
  id: string;
  title: string;
  description: string;
  icon: string;
  unlocked: boolean;
  unlockedAt?: string;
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
  achievements?: IAchievement[];
  joinedAt?: string | null;
}
