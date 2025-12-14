export type SkillLevel = "expert" | "good" | "beginner" | "interested" | "notInterested" | null;

export interface ITechnology {
  id: string;
  name: string;
  icon: string;
  category: "frontend" | "backend" | "mobile" | "cloud" | "database" | "tools" | "language";
  color: string;
}
