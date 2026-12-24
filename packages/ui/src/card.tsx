import type { ComponentProps, ReactNode } from "react";
import { Badge } from "./badge";
import { cn } from "./cn";

export function Card({ className, ...props }: ComponentProps<"section">) {
  return (
    <section
      className={cn(
        "overflow-hidden rounded-lg border border-border bg-surface-card",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Top of every card. A count for lists, a subtitle for settings, and one
 * action (a TextButton) on the right.
 */
export function CardHeader({
  className,
  title,
  titleId,
  count,
  subtitle,
  action,
}: {
  className?: string;
  title: ReactNode;
  /** Pass the same id to the card's aria-labelledby. */
  titleId?: string;
  count?: number;
  subtitle?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 border-b border-border px-5 py-3",
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <div className="flex items-center gap-2">
          <h2 id={titleId} className="text-card-title text-text-primary">
            {title}
          </h2>
          {count !== undefined && <Badge>{count}</Badge>}
        </div>
        {subtitle && (
          <p className="text-body-small text-text-secondary">{subtitle}</p>
        )}
      </div>
      {action}
    </div>
  );
}
