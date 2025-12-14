import type { ISkill } from "@/types";
import { supabaseClient } from "@/services/supabase/supabaseClient";

interface GetSkillsResult {
  data: ISkill[];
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
