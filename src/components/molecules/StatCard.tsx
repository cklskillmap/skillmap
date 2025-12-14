import type { ReactNode } from "react";

interface StatCardProps {
  value: ReactNode;
  label: string;
  icon: ReactNode;
  toneClass: string;
  onClick?: () => void;
}

export function StatCard({ value, label, icon, toneClass, onClick }: StatCardProps) {
  const clickable = Boolean(onClick);

  return (
    <div
      className={`glass-card p-5 text-center ${clickable ? "hover-lift cursor-pointer" : ""}`}
      onClick={onClick}
      role={clickable ? "button" : undefined}
      tabIndex={clickable ? 0 : -1}
    >
      <div className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl ${toneClass}`}>
        {icon}
      </div>
      <p className="text-3xl font-bold text-foreground">{value}</p>
      <p className="mt-1 text-sm text-muted-foreground">{label}</p>
    </div>
  );
}
