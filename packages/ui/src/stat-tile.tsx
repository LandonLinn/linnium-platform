import type { ReactNode } from "react";
import { cn } from "./cn";

const trends = {
  up: "font-medium text-success",
  down: "font-medium text-error",
  neutral: "text-text-tertiary",
};

export function StatTile({
  className,
  label,
  value,
  meta,
  trend = "neutral",
}: {
  className?: string;
  label: ReactNode;
  value: ReactNode;
  meta?: ReactNode;
  trend?: keyof typeof trends;
}) {
  return (
    <div
      className={cn(
        "flex min-w-0 flex-col gap-1.5 rounded-lg border border-border bg-surface-card px-5 py-4.5",
        className,
      )}
    >
      <p className="text-label text-text-tertiary">{label}</p>
      <p className="text-number-large text-text-primary">{value}</p>
      {meta && <p className={cn("text-body-small", trends[trend])}>{meta}</p>}
    </div>
  );
}
