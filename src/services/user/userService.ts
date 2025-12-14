import type { User } from "@supabase/supabase-js";

import type { IUser, IUserSkill, SkillLevel } from "@/types";
import type { IAchievementWithStatus } from "@/types/achievement";
import type { IXpGainResult } from "@/types/xp";
import { supabaseClient } from "@/services/supabase/supabaseClient";
import { recordSkillXp } from "@/services/xp/xpService";

interface UserProfileRecord {
  id: string;
  email: string;
  name: string;
  avatar: string | null;
  role: "engineer" | "manager";
  title: string | null;
  last_project: string | null;
  most_used_tech: string | null;
  joined_at: string | null;
  created_at: string;
  total_xp: number;
  user_skills: { skill_id: string; level: SkillLevel }[] | null;
  user_achievements: { achievement_id: string; unlocked_at: string }[] | null;
}

interface AchievementRecord {
  id: string;
  title: string;
  description: string;
  icon: string;
}

function normalizeUserSkill(skill: { skill_id: string; level: SkillLevel }): IUserSkill {
  return { skillId: skill.skill_id, level: skill.level };
}

export async function syncProfileFromAuth(user: User) {
  const nameFromMetadata = (user.user_metadata.full_name as string | undefined)
    ?? (user.user_metadata.name as string | undefined)
    ?? undefined;
  const avatarFromMetadata = (user.user_metadata.picture as string | undefined)
    ?? (user.user_metadata.avatar_url as string | undefined)
    ?? undefined;

  const payload = {
    id: user.id,
    email: user.email ?? "",
    name: nameFromMetadata ?? user.email ?? "Player",
    avatar: avatarFromMetadata,
    role: "engineer" as const,
  };

  // Only create a profile if it doesn't already exist. We avoid updating
  // an existing profile so we don't overwrite user-customized fields.
  const { data: existing, error: selectError } = await supabaseClient
    .from("users")
    .select("id")
    .eq("id", user.id)
    .limit(1);

  if (selectError) {
    throw selectError;
  }

  if (existing && (existing as any[]).length > 0) {
    return payload;
  }

  const { error } = await supabaseClient.from("users").insert(payload);
  if (error) {
    throw error;
  }

  return payload;
}

export async function getUserProfile(userId: string): Promise<IUser> {
  // Fetch user profile with skills and achievements
  const { data, error } = await supabaseClient
    .from("users")
    .select(
      `
        id,
        email,
        name,
        avatar,
        role,
        title,
        last_project,
        most_used_tech,
        joined_at,
        created_at,
        total_xp,
        user_skills ( skill_id, level ),
        user_achievements ( achievement_id, unlocked_at )
      `,
    )
    .eq("id", userId)
    .single();

  if (error || !data) {
    throw error ?? new Error("User not found");
  }

  const record = data as unknown as UserProfileRecord;
  const skills = (record.user_skills ?? []).map(normalizeUserSkill);

  // Fetch achievement details for user's unlocked achievements
  const unlockedAchievementIds = (record.user_achievements ?? []).map(
    (ua) => ua.achievement_id
  );
  
  let achievements: IAchievementWithStatus[] = [];
  
  // Fetch all achievements to build the complete list with status
  const { data: allAchievements } = await supabaseClient
    .from("achievements")
    .select("id, title, description, icon")
    .order("id");

  if (allAchievements) {
    const unlockedMap = new Map(
      (record.user_achievements ?? []).map((ua) => [ua.achievement_id, ua.unlocked_at])
    );

    achievements = (allAchievements as AchievementRecord[]).map((achievement) => {
      const unlockedAt = unlockedMap.get(achievement.id);
      return {
        id: achievement.id,
        title: achievement.title,
        description: achievement.description,
        icon: achievement.icon,
        unlocked: unlockedAt !== undefined,
        unlockedAt,
      };
    });
  }

  return {
    id: record.id,
    email: record.email,
    name: record.name,
    avatar: record.avatar,
    role: record.role,
    title: record.title,
    lastProject: record.last_project,
    mostUsedTech: record.most_used_tech,
    joinedAt: record.joined_at ?? record.created_at,
    totalXp: record.total_xp,
    skills,
    achievements,
  };
}

export async function upsertUserSkill(
  userId: string,
  skillId: string,
  level: Exclude<SkillLevel, null>
): Promise<{ xpResult?: IXpGainResult | null }> {
  // First, get the current skill level (if any) to calculate XP delta
  const { data: existingSkill } = await supabaseClient
    .from("user_skills")
    .select("level")
    .eq("user_id", userId)
    .eq("skill_id", skillId)
    .single();

  const previousLevel = existingSkill?.level as SkillLevel | undefined;

  // Upsert the skill level
  const { error } = await supabaseClient
    .from("user_skills")
    .upsert({ user_id: userId, skill_id: skillId, level }, { onConflict: "user_id,skill_id" });

  if (error) {
    throw error;
  }

  // Record XP for the skill level change
  const xpResult = await recordSkillXp(userId, skillId, level, previousLevel);

  return { xpResult };
}
