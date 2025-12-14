import { useCallback, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { SkillsFilters } from "@/components/molecules/SkillsFilters";
import { SkillsGrid } from "@/components/organisms/SkillsGrid";
import { SkillsHeader } from "@/components/organisms/SkillsHeader";
import { useAuth } from "@/hooks/useAuth";
import { useSkills, useUpsertUserSkill, useUserProfile, useSyncAchievements } from "@/hooks";
import type { ISkill, SkillLevel } from "@/types";

const categories = [
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend', label: 'Backend' },
  { id: 'mobile', label: 'Mobile' },
  { id: 'cloud', label: 'Cloud' },
  { id: 'database', label: 'Database' },
  { id: 'tools', label: 'Tools' },
  { id: 'language', label: 'Languages' },
];

export default function Skills() {
  const { skills: availableSkills, loading: skillsLoading, error: skillsError } = useSkills();
  const { user } = useAuth();
  const { data: profile, isLoading: profileLoading, error: profileError } = useUserProfile(user?.id);
  const upsertSkill = useUpsertUserSkill(user?.id);
  const syncAchievements = useSyncAchievements(user?.id);

  const [skillLevels, setSkillLevels] = useState<Record<string, SkillLevel>>({});
  const [localSkills, setLocalSkills] = useState<ISkill[]>([]);

  const isManager = profile?.role === "manager";

  const handleSkillCreated = useCallback((newSkill: ISkill) => {
    setLocalSkills((prev) => [...prev, newSkill]);
  }, []);

  useEffect(() => {
    if (!profile) return;
    const initial: Record<string, SkillLevel> = {};
    profile.skills.forEach((skill) => {
      initial[skill.skillId] = skill.level;
    });
    setSkillLevels(initial);
  }, [profile]);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const allSkills = useMemo(
    () => [...availableSkills, ...localSkills],
    [availableSkills, localSkills],
  );

  const handleSkillChange = (skillId: string, level: SkillLevel) => {
    if (!user?.id) return;

    const previousLevel = skillLevels[skillId] ?? null;
    setSkillLevels((prev) => ({ ...prev, [skillId]: level }));

    // Do not persist empty or null selections
    if (!level) return;

    upsertSkill.mutate(
      { skillId, level },
      {
        onSuccess: () => {
          // Build updated user skills list for achievement sync
          const updatedSkillLevels = { ...skillLevels, [skillId]: level };
          const userSkills = Object.entries(updatedSkillLevels)
            .filter(([, lvl]) => lvl !== null)
            .map(([id, lvl]) => ({ skillId: id, level: lvl }));
          
          // Sync achievements after skill update
          syncAchievements.mutate({ userSkills, allSkills });
        },
        onError: (err) => {
          setSkillLevels((prev) => ({ ...prev, [skillId]: previousLevel }));
          const message = err instanceof Error ? err.message : "Failed to save skill level";
          toast.error(message);
        },
      },
    );
  };

  const categoriesForFilter = useMemo(() => {
    const existingIds = new Set(categories.map((c) => c.id));
    const extraIds = Array.from(new Set(allSkills.map((s) => s.category))).filter((id) => !existingIds.has(id));
    const extraCategories = extraIds.map((id) => ({
      id,
      label: id
        .split("-")
        .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
        .join(" "),
    }));
    return [...categories, ...extraCategories];
  }, [allSkills, categories]);

  const filteredSkills = useMemo(
    () =>
      allSkills.filter((skill) => {
        const matchesCategory = !selectedCategory || skill.category === selectedCategory;
        const matchesSearch = skill.name.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesCategory && matchesSearch;
      }),
    [allSkills, selectedCategory, searchQuery],
  );

  const groupedSkills = useMemo(() => {
    const groups: Record<string, ISkill[]> = {};
    
    categoriesForFilter.forEach(cat => {
      const categorySkills = filteredSkills
        .filter(skill => skill.category === cat.id)
        .sort((a, b) => a.name.localeCompare(b.name));
      
      if (categorySkills.length > 0) {
        groups[cat.id] = categorySkills;
      }
    });
    
    return groups;
  }, [filteredSkills, categoriesForFilter]);

  const getSkillLevel = (skillId: string): SkillLevel => skillLevels[skillId] || null;

  const masteredCount = useMemo(
    () =>
      allSkills.reduce((count, skill) => {
        const level = skillLevels[skill.id];
        if (level === "expert" || level === "good") {
          return count + 1;
        }
        return count;
      }, 0),
    [allSkills, skillLevels],
  );

  const totalSkills = useMemo(
    () =>
      allSkills.reduce((count, skill) => {
        const level = skillLevels[skill.id];
        if (level && level !== "notInterested") {
          return count + 1;
        }
        return count;
      }, 0),
    [allSkills, skillLevels],
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <SkillsHeader
        masteredCount={masteredCount}
        totalSkills={totalSkills}
        isManager={isManager}
        onSkillCreated={handleSkillCreated}
      />

      <SkillsFilters
        categories={categoriesForFilter}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        searchQuery={searchQuery}
        onSearchQueryChange={setSearchQuery}
      />

      {/* Skills Grid */}
      {(skillsLoading || profileLoading) && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">Loading skills...</p>
        </div>
      )}

      {(skillsError || profileError) && !skillsLoading && !profileLoading && (
        <div className="text-center py-12">
          <p className="text-destructive">
            Unable to load skills: {skillsError ?? profileError?.message}
          </p>
        </div>
      )}

      {!skillsLoading && !profileLoading && !skillsError && !profileError && (
        <>
          <SkillsGrid
            categories={categoriesForFilter}
            groupedSkills={groupedSkills}
            getSkillLevel={getSkillLevel}
            onLevelChange={handleSkillChange}
          />

          {Object.keys(groupedSkills).length === 0 && (
            <div className="py-12 text-center">
              <p className="text-muted-foreground">No skills found</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
