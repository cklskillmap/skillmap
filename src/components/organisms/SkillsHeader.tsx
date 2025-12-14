import { Sparkles, Zap } from "lucide-react";

import { CreateSkillModal } from "@/components/molecules/CreateSkillModal";
import type { ISkill } from "@/types";

interface SkillsHeaderProps {
  masteredCount: number;
  totalSkills: number;
  isManager: boolean;
  onSkillCreated: (skill: ISkill) => void;
}

export function SkillsHeader({ masteredCount, totalSkills, isManager, onSkillCreated }: SkillsHeaderProps) {
  return (
    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold">
          <Sparkles className="h-6 w-6 text-primary" />
          Skills Matrix
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">Rate your proficiency to level up</p>
      </div>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-sm">
          <Zap className="h-4 w-4 text-primary" />
          <span className="text-muted-foreground">Progress:</span>
          <span className="font-bold gradient-text">{masteredCount}/{totalSkills}</span>
        </div>
        {isManager && <CreateSkillModal onSkillCreated={onSkillCreated} />}
      </div>
    </div>
  );
}
