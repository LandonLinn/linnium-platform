import type { ComponentProps } from "react";
import { cn } from "./cn";
import { toneBg, toneText, type StatusTone } from "./tone";

export type BadgeTone = StatusTone | "neutral" | "teal";

const tones = {
  success: cn(toneBg.success, toneText.success),
  warning: cn(toneBg.warning, toneText.warning),
  error: cn(toneBg.error, toneText.error),
  info: cn(toneBg.info, toneText.info),
  neutral: "bg-surface-subtle text-text-secondary",
  teal: "bg-zoe text-focus",
} satisfies Record<BadgeTone, string>;

/** Always holds a word, so status never relies on color alone. */
export function Badge({
  className,
  tone = "neutral",
  dot = tone !== "neutral",
  children,
  ...props
}: ComponentProps<"span"> & { tone?: BadgeTone; dot?: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1.5 rounded-full px-2 py-0.5 text-caption font-medium whitespace-nowrap",
        tones[tone],
        className,
      )}
      {...props}
    >
      {dot && <span aria-hidden className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  );
}
