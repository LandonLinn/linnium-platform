import { cn } from "@linnium/ui";
import type { ReactNode } from "react";

/** One choice in a list. The whole card is the label of a real radio button. */
export function RadioCard({
  name,
  value,
  checked,
  disabled,
  onSelect,
  title,
  badge,
  detail,
  trailing,
}: {
  name: string;
  value: string;
  checked: boolean;
  disabled?: boolean;
  onSelect: () => void;
  title: ReactNode;
  badge?: ReactNode;
  detail: ReactNode;
  trailing?: ReactNode;
}) {
  return (
    <label
      className={cn(
        // The shadow thickens the border without moving anything.
        "flex items-center gap-3 rounded-lg border border-border-strong bg-surface-card px-3.5 py-3 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus lg:px-4",
        disabled ? "opacity-60" : "cursor-pointer hover:bg-surface-hover",
        checked && "border-navy shadow-[inset_0_0_0_1px_var(--color-navy)]",
      )}
    >
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        disabled={disabled}
        onChange={onSelect}
        className="size-4.5 shrink-0 appearance-none rounded-full border-[1.5px] border-border-strong bg-surface-card outline-none checked:border-6 checked:border-navy"
      />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex flex-wrap items-center gap-2 text-body font-medium text-text-primary">
          {title}
          {badge}
        </span>
        <span className="text-caption text-text-secondary lg:text-body-small">
          {detail}
        </span>
      </span>
      {trailing}
    </label>
  );
}
