"use client";

import { Check } from "lucide-react";
import { Checkbox as Radix } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "./cn";

/** Pair with a <label htmlFor> or pass aria-label. */
export function Checkbox({
  className,
  ...props
}: ComponentProps<typeof Radix.Root>) {
  return (
    <Radix.Root
      className={cn(
        "relative inline-flex size-check shrink-0 items-center justify-center rounded-xs border-[1.5px] border-field bg-surface-card text-text-on-dark before:absolute before:-inset-1 hover:border-text-secondary disabled:pointer-events-none disabled:opacity-45 data-[state=checked]:border-navy data-[state=checked]:bg-navy max-lg:before:-inset-3.5",
        className,
      )}
      {...props}
    >
      <Radix.Indicator>
        <Check aria-hidden strokeWidth={3} className="size-3.5" />
      </Radix.Indicator>
    </Radix.Root>
  );
}
