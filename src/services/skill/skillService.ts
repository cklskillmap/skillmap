import type { ISkill } from "@/types";
import { supabaseClient } from "@/services/supabase/supabaseClient";

interface GetSkillsResult {
  data: ISkill[];
  error: Error | null;
}

interface CreateSkillInput {
  name: string;
  category: ISkill["category"];
  icon: string;
  color: string;
}

interface CreateSkillResult {
  data: ISkill | null;
  error: Error | null;
}

export async function getSkills(): Promise<GetSkillsResult> {
  const { data, error } = await supabaseClient
    .from("skills")
    .select("id, name, icon, category, color")
    .order("name", { ascending: true });

  if (error) {
    return { data: [], error };
  }

  return { data: data ?? [], error: null };
}

export async function createSkill(input: CreateSkillInput): Promise<CreateSkillResult> {
  const { data, error } = await supabaseClient
    .from("skills")
    .insert({
      name: input.name,
      category: input.category,
      icon: input.icon,
      color: input.color,
    })
    .select("id, name, icon, category, color")
    .single();

  if (error) {
    return { data: null, error };
  }

  return { data, error: null };
}
