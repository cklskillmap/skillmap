import { useCallback, useEffect, useMemo, useState } from "react";
import { Search, Sparkles, Zap } from "lucide-react";
import { toast } from "sonner";

import { Badge } from "@/components/atoms/ui/Badge";
import { Button } from "@/components/atoms/ui/Button";
import { 
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/atoms/ui/Select";
import { Input } from "@/components/atoms/ui/Input";
import { CreateSkillModal } from "@/components/molecules/CreateSkillModal";
import { SKILL_LEVEL_COLORS, SKILL_LEVEL_LABELS } from "@/constants";
import { useAuth } from "@/hooks/useAuth";
import { useSkills, useUpsertUserSkill, useUserProfile } from "@/hooks";
import type { ISkill, SkillLevel } from "@/types";

const categories = [
  { id: 'frontend', label: 'Frontend' },
  { id: 'backend', label: 'Backend' },
  { id: 'mobile', label: 'Mobile' },
  { id: 'cloud', label: 'Cloud' },
  { id: 'database', label: 'Database' },
  { id: 'language', label: 'Languages' },
];

export default function Skills() {
  const { skills: availableSkills, loading: skillsLoading, error: skillsError } = useSkills();
  const { user } = useAuth();
  const { data: profile, isLoading: profileLoading, error: profileError } = useUserProfile(user?.id);
  const upsertSkill = useUpsertUserSkill(user?.id);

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
        onError: (err) => {
          setSkillLevels((prev) => ({ ...prev, [skillId]: previousLevel }));
          const message = err instanceof Error ? err.message : "Failed to save skill level";
          toast.error(message);
        },
      },
    );
  };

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
    
    categories.forEach(cat => {
      const categorySkills = filteredSkills
        .filter(skill => skill.category === cat.id)
        .sort((a, b) => a.name.localeCompare(b.name));
      
      if (categorySkills.length > 0) {
        groups[cat.id] = categorySkills;
      }
    });
    
    return groups;
  }, [filteredSkills]);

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
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-primary" />
            Skills Matrix
          </h1>
          <p className="text-muted-foreground text-sm mt-1">
            Rate your proficiency to level up
          </p>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-sm">
            <Zap className="w-4 h-4 text-primary" />
            <span className="text-muted-foreground">Progress:</span>
            <span className="font-bold gradient-text">{masteredCount}/{totalSkills}</span>
          </div>
          {isManager && (
            <CreateSkillModal onSkillCreated={handleSkillCreated} />
          )}
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 bg-secondary/50 border-border/50"
          />
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button
            variant={selectedCategory === null ? 'default' : 'ghost'}
            size="sm"
            onClick={() => setSelectedCategory(null)}
            className={selectedCategory === null ? 'shadow-glow' : ''}
          >
            All
          </Button>
          {categories.map(category => (
            <Button
              key={category.id}
              variant={selectedCategory === category.id ? 'default' : 'ghost'}
              size="sm"
              onClick={() => setSelectedCategory(category.id)}
              className={selectedCategory === category.id ? 'shadow-glow' : ''}
            >
              {category.label}
            </Button>
          ))}
        </div>
      </div>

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
          <div className="space-y-8">
            {categories
              .filter(cat => groupedSkills[cat.id])
              .map((category) => (
                <div key={category.id}>
                  <h2 className="text-lg font-semibold mb-4 text-foreground/90">
                    {category.label}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
                    {groupedSkills[category.id].map((skill, index) => (
                      <SkillCard
                        key={skill.id}
                        skill={skill}
                        level={getSkillLevel(skill.id)}
                        onLevelChange={(level) => handleSkillChange(skill.id, level)}
                        index={index}
                      />
                    ))}
                  </div>
                </div>
              ))}
          </div>

          {Object.keys(groupedSkills).length === 0 && (
            <div className="text-center py-12">
              <p className="text-muted-foreground">No skills found</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}

interface SkillCardProps {
  skill: ISkill;
  level: SkillLevel;
  onLevelChange: (level: SkillLevel) => void;
  index: number;
}

function SkillCard({ skill, level, onLevelChange, index }: SkillCardProps) {
  return (
    <div 
      className="skill-card glass-card p-4 group"
      style={{ animationDelay: `${index * 30}ms` }}
    >
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 rounded-lg bg-secondary/80 flex items-center justify-center text-xl group-hover:scale-110 transition-transform">
          {skill.icon}
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="font-medium text-sm truncate">{skill.name}</h3>
          {level && (
            <Badge 
              variant={SKILL_LEVEL_COLORS[level]}
              className="text-[10px] mt-1"
            >
              {SKILL_LEVEL_LABELS[level]}
            </Badge>
          )}
        </div>
      </div>

      <Select
        value={level || ''}
        onValueChange={(value) => onLevelChange(value as SkillLevel)}
      >
        <SelectTrigger className="w-full h-8 text-xs bg-secondary/50 border-border/50">
          <SelectValue placeholder="Select level" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="expert">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-gradient-to-r from-primary to-accent" />
              Expert
            </span>
          </SelectItem>
          <SelectItem value="good">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-cyan" />
              Good
            </span>
          </SelectItem>
          <SelectItem value="beginner">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-success" />
              Beginner
            </span>
          </SelectItem>
          <SelectItem value="interested">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-warning" />
              Interested
            </span>
          </SelectItem>
          <SelectItem value="notInterested">
            <span className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-muted-foreground" />
              Not Interested
            </span>
          </SelectItem>
        </SelectContent>
      </Select>
    </div>
  );
}