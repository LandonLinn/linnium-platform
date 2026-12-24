"use client";

import { Switch as Radix } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "./cn";

/** On or off for settings that apply right away. Called Toggle in HQ. */
export function Switch({
  className,
  ...props
}: ComponentProps<typeof Radix.Root>) {
  return (
    <Radix.Root
      className={cn(
        "relative inline-flex h-switch-h w-switch-w shrink-0 items-center rounded-full bg-switch-off p-0.5 transition-colors duration-100 before:absolute before:-inset-1 disabled:pointer-events-none disabled:opacity-45 data-[state=checked]:bg-switch-on max-lg:before:-inset-3",
        className,
      )}
      {...props}
    >
      <Radix.Thumb className="size-switch-knob rounded-full bg-white transition-transform duration-100 data-[state=checked]:translate-x-switch-travel" />
    </Radix.Root>
  );
}
