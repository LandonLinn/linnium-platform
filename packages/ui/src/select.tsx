"use client";

import { Check, ChevronDown } from "lucide-react";
import { Select as Radix } from "radix-ui";
import type { ComponentProps, ReactNode } from "react";
import { cn } from "./cn";
import { fieldClass, useFieldProps } from "./field";

export type SelectOption = {
  value: string;
  label: string;
  disabled?: boolean;
};

/** Compact: inline in tables and filters. Field: full-width form select. */
export function Select({
  className,
  options,
  size = "field",
  placeholder,
  icon,
  label,
  id,
  ...props
}: ComponentProps<typeof Radix.Root> & {
  className?: string;
  options: SelectOption[];
  size?: "compact" | "field";
  placeholder?: string;
  icon?: ReactNode;
  /** Names the select when it is not inside a <Field>. */
  label?: string;
  id?: string;
}) {
  const field = useFieldProps({ id });
  return (
    <Radix.Root {...props}>
      <Radix.Trigger
        aria-label={label}
        {...field}
        className={cn(
          fieldClass,
          "flex items-center text-left data-placeholder:text-text-tertiary",
          size === "field"
            ? "gap-2 px-3 py-field-y"
            : "w-auto shrink-0 gap-1.5 rounded-sm py-1.5 pr-1.5 pl-2.5 text-body-small",
          className,
        )}
      >
        {icon}
        <span className={cn("truncate", size === "field" && "flex-1")}>
          <Radix.Value placeholder={placeholder} />
        </span>
        <Radix.Icon asChild>
          <ChevronDown
            aria-hidden
            className="size-5 shrink-0 text-text-secondary"
          />
        </Radix.Icon>
      </Radix.Trigger>
      <Radix.Portal>
        <Radix.Content
          position="popper"
          sideOffset={4}
          className="z-60 max-h-(--radix-select-content-available-height) min-w-(--radix-select-trigger-width) animate-fade-in overflow-hidden rounded-md border border-border bg-surface-card shadow-popover"
        >
          <Radix.Viewport className="p-1">
            {options.map((option) => (
              <Radix.Item
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-body-small text-text-primary select-none data-disabled:pointer-events-none data-disabled:opacity-45 data-highlighted:bg-surface-hover data-highlighted:outline-none max-lg:min-h-11"
              >
                <span className="flex-1">
                  <Radix.ItemText>{option.label}</Radix.ItemText>
                </span>
                <Radix.ItemIndicator>
                  <Check aria-hidden className="size-4 text-navy" />
                </Radix.ItemIndicator>
              </Radix.Item>
            ))}
          </Radix.Viewport>
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}
