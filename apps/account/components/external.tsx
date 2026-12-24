import { cn } from "@linnium/ui";
import type { ComponentProps } from "react";

/** A link to another site. Opens a new tab and says so to screen readers. */
export function ExternalLink({
  className,
  children,
  ...props
}: ComponentProps<"a">) {
  return (
    <a
      target="_blank"
      rel="noopener noreferrer"
      className={cn(className)}
      {...props}
    >
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </a>
  );
}
