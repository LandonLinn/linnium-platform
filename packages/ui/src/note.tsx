import { Check, History, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "./cn";

const tones = {
  neutral: { box: "bg-surface-subtle", icon: "text-text-secondary" },
  info: { box: "bg-info-bg", icon: "text-info" },
  success: { box: "bg-success-bg", icon: "text-success" },
};

/** Small note inside cards and dialogs: billing impact, reassurance, tips. */
export function Note({
  className,
  tone = "neutral",
  icon: Icon = tone === "success" ? Check : History,
  children,
}: {
  className?: string;
  tone?: keyof typeof tones;
  icon?: LucideIcon;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5 rounded-md px-3 py-2.5 text-caption text-text-primary",
        tones[tone].box,
        className,
      )}
    >
      <Icon aria-hidden className={cn("size-5 shrink-0", tones[tone].icon)} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
