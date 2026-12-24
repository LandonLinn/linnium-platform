import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "./cn";
import { toneBg, toneIcon, toneText } from "./tone";

const borders = {
  warning: "border border-warning",
  error: "border border-error",
  info: "",
};

/**
 * Page-level alert. Side by side on desktop, stacked on mobile. Say what
 * happened, when, and the one action that fixes it.
 */
export function Alert({
  className,
  tone = "warning",
  title,
  children,
  icon,
  actions,
  live = false,
}: {
  className?: string;
  tone?: "warning" | "error" | "info";
  title: ReactNode;
  children?: ReactNode;
  icon?: LucideIcon;
  actions?: ReactNode;
  /** Set when the alert appears after the page loads, so it is announced. */
  live?: boolean;
}) {
  const Icon = icon ?? toneIcon[tone];
  return (
    <div
      role={live ? "alert" : undefined}
      className={cn(
        "flex flex-col gap-2.5 rounded-lg py-3.5 pr-3.5 pl-4 lg:flex-row lg:items-center lg:gap-3",
        toneBg[tone],
        borders[tone],
        className,
      )}
    >
      <div className="flex min-w-0 flex-1 items-start gap-2.5 lg:items-center lg:gap-3">
        <Icon aria-hidden className={cn("size-5 shrink-0", toneText[tone])} />
        <div className="flex min-w-0 flex-1 flex-col gap-0.5">
          <p className="text-body-small font-medium text-text-primary">
            {title}
          </p>
          {children && (
            <div className="text-caption text-text-secondary">{children}</div>
          )}
        </div>
      </div>
      {actions && (
        <div className="flex shrink-0 gap-2 max-lg:flex-row-reverse max-lg:*:flex-1">
          {actions}
        </div>
      )}
    </div>
  );
}
