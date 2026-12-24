"use client";

import { ToggleGroup } from "radix-ui";
import { cn } from "./cn";

/** A row of filter chips. Exactly one is always picked. */
export function ChipGroup<T extends string>({
  className,
  label,
  value,
  onValueChange,
  options,
}: {
  className?: string;
  /** Names the group for screen readers, such as "Filter invoices". */
  label: string;
  value: T;
  onValueChange: (value: T) => void;
  options: readonly { value: T; label: string }[];
}) {
  return (
    <ToggleGroup.Root
      type="single"
      aria-label={label}
      value={value}
      onValueChange={(next) => next && onValueChange(next as T)}
      className={cn("flex items-center gap-1.5", className)}
    >
      {options.map((option) => (
        <ToggleGroup.Item
          key={option.value}
          value={option.value}
          className="inline-flex shrink-0 items-center rounded-full border border-border-strong bg-surface-card px-3 py-1.5 text-body-small font-medium whitespace-nowrap text-text-primary hover:bg-surface-hover data-[state=on]:border-navy data-[state=on]:bg-navy data-[state=on]:text-text-on-dark max-lg:min-h-11"
        >
          {option.label}
        </ToggleGroup.Item>
      ))}
    </ToggleGroup.Root>
  );
}
