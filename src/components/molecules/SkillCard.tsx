import type { ISkill, SkillLevel } from "@/types";
import { Badge } from "@/components/atoms/ui/Badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/atoms/ui/Select";
import { SKILL_LEVEL_COLORS, SKILL_LEVEL_LABELS } from "@/constants";

interface SkillCardProps {
  skill: ISkill;
  level: SkillLevel;
  index: number;
  onLevelChange: (level: SkillLevel) => void;
}

export function SkillCard({ skill, level, index, onLevelChange }: SkillCardProps) {
  return (
    <div
      className="skill-card glass-card p-4 group"
      style={{ animationDelay: `${index * 30}ms` }}
    >
      <div className="mb-3 flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-secondary/80 text-xl transition-transform group-hover:scale-110">
          {skill.icon}
        </div>
        <div className="min-w-0 flex-1">
          <h3 className="truncate text-sm font-medium">{skill.name}</h3>
          {level && (
            <Badge variant={SKILL_LEVEL_COLORS[level]} className="mt-1 text-[10px]">
              {SKILL_LEVEL_LABELS[level]}
            </Badge>
          )}
        </div>
      </div>

      <Select value={level || ""} onValueChange={(value) => onLevelChange(value as SkillLevel)}>
        <SelectTrigger className="h-8 w-full border-border/50 bg-secondary/50 text-xs">
          <SelectValue placeholder="Select level" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="expert">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-gradient-to-r from-primary to-accent" />
              Expert
            </span>
          </SelectItem>
          <SelectItem value="good">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-cyan" />
              Good
            </span>
          </SelectItem>
          <SelectItem value="beginner">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-success" />
              Beginner
            </span>
          </SelectItem>
          <SelectItem value="interested">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-warning" />
              Interested
            </span>
          </SelectItem>
          <SelectItem value="notInterested">
            <span className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-muted-foreground" />
              Not Interested
            </span>
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}
