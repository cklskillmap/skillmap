import type { ISkill, SkillLevel } from "@/types";
import { SkillCard } from "@/components/molecules/SkillCard";

interface SkillsGridProps {
  categories: Array<{ id: string; label: string }>;
  groupedSkills: Record<string, ISkill[]>;
  getSkillLevel: (skillId: string) => SkillLevel;
  onLevelChange: (skillId: string, level: SkillLevel) => void;
}

export function SkillsGrid({ categories, groupedSkills, getSkillLevel, onLevelChange }: SkillsGridProps) {
  return (
    <div className="space-y-8">
      {categories
        .filter((cat) => groupedSkills[cat.id])
        .map((category) => (
          <div key={category.id}>
            <h2 className="mb-4 text-lg font-semibold text-foreground/90">{category.label}</h2>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {groupedSkills[category.id].map((skill, index) => (
                <SkillCard
                  key={skill.id}
                  skill={skill}
                  level={getSkillLevel(skill.id)}
                  onLevelChange={(level) => onLevelChange(skill.id, level)}
                  index={index}
                />
              ))}
            </div>
          </div>
        ))}
    </div>
  );
}
