import type { ReactNode } from "react";

export type BadgeVariant = "default" | "sage" | "crisis" | "muted";

type BadgeProps = {
  variant?: BadgeVariant;
  className?: string;
  children: ReactNode;
};

export function Badge({ variant = "default", className = "", children }: BadgeProps) {
  const styles: Record<BadgeVariant, string> = {
    default: "bg-muted text-foreground",
    sage: "bg-accent text-accent-foreground",
    crisis: "bg-crisis/10 text-crisis",
    muted: "bg-muted text-muted-foreground",
  };

  return (
    <span className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-medium ${styles[variant]} ${className}`.trim()}>
      {children}
    </span>
  );
}
