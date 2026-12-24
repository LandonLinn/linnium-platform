import type { ReactNode } from "react";
import { cn } from "./cn";

/**
 * Holds KeyValueRow items as a real description list. Set `--label-width` on it
 * when the labels need less room.
 */
export function KeyValueList({
  className,
  children,
}: {
  className?: string;
  children: ReactNode;
}) {
  return <dl className={className}>{children}</dl>;
}

/** Label and value. Side by side on desktop, stacked on mobile. */
export function KeyValueRow({
  className,
  label,
  children,
  action,
}: {
  className?: string;
  label: ReactNode;
  children: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-3 border-t border-border px-3.5 py-3 text-body-small first:border-t-0 lg:px-5",
        className,
      )}
    >
      <dt className="sr-only">{label}</dt>
      <dd className="flex min-w-0 flex-1 flex-col gap-0.5 lg:flex-row lg:gap-3">
        <span
          aria-hidden
          className="shrink-0 text-text-secondary max-lg:text-caption lg:w-(--label-width,--spacing(37.5))"
        >
          {label}
        </span>
        <span className="min-w-0 flex-1 break-words text-text-primary">
          {children}
        </span>
      </dd>
      {action && <dd className="shrink-0">{action}</dd>}
    </div>
  );
}
