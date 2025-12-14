import { Search } from "lucide-react";

import { Button } from "@/components/atoms/ui/Button";
import { Input } from "@/components/atoms/ui/Input";

interface SkillsFiltersProps {
  categories: Array<{ id: string; label: string }>;
  selectedCategory: string | null;
  onCategoryChange: (category: string | null) => void;
  searchQuery: string;
  onSearchQueryChange: (value: string) => void;
}

export function SkillsFilters({ categories, selectedCategory, onCategoryChange, searchQuery, onSearchQueryChange }: SkillsFiltersProps) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      <div className="relative flex-1 max-w-xs">
        <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
        <Input
          placeholder="Search..."
          value={searchQuery}
          onChange={(e) => onSearchQueryChange(e.target.value)}
          className="border-border/50 bg-secondary/50 pl-9"
        />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button
          variant={selectedCategory === null ? "default" : "ghost"}
          size="sm"
          onClick={() => onCategoryChange(null)}
          className={selectedCategory === null ? "shadow-glow" : ""}
        >
          All
        </Button>
        {categories.map((category) => (
          <Button
            key={category.id}
            variant={selectedCategory === category.id ? "default" : "ghost"}
            size="sm"
            onClick={() => onCategoryChange(category.id)}
            className={selectedCategory === category.id ? "shadow-glow" : ""}
          >
            {category.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
