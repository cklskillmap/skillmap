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
  avatar: string;
  title: string;
  lastProject: string;
  mostUsedTech: string;
  skills: IUserSkill[];
  achievements: IAchievement[];
  joinedAt: string;
}
