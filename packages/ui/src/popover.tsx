"use client";

import { DropdownMenu, Popover as Radix } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "./cn";

export const Popover = Radix.Root;
export const PopoverTrigger = Radix.Trigger;
export const PopoverClose = Radix.Close;

const surface =
  "z-60 max-w-[calc(100vw-16px)] animate-fade-in overflow-hidden border border-border bg-surface-card shadow-popover";

/**
 * Floating panel for top bar menus. Esc or a click outside closes it and focus
 * goes back to the trigger. Set the width with a class.
 */
export function PopoverContent({
  className,
  label,
  ...props
}: ComponentProps<typeof Radix.Content> & { label: string }) {
  return (
    <Radix.Portal>
      <Radix.Content
        aria-label={label}
        align="end"
        sideOffset={8}
        collisionPadding={8}
        className={cn(
          surface,
          "flex max-h-(--radix-popover-content-available-height) flex-col rounded-xl focus:outline-none",
          className,
        )}
        {...props}
      />
    </Radix.Portal>
  );
}

export const Menu = DropdownMenu.Root;
export const MenuTrigger = DropdownMenu.Trigger;

/** Short list of actions, such as the "..." menu on a table row. */
export function MenuContent({
  className,
  ...props
}: ComponentProps<typeof DropdownMenu.Content>) {
  return (
    <DropdownMenu.Portal>
      <DropdownMenu.Content
        align="end"
        sideOffset={4}
        collisionPadding={8}
        className={cn(surface, "min-w-50 rounded-md p-1", className)}
        {...props}
      />
    </DropdownMenu.Portal>
  );
}

export function MenuItem({
  className,
  tone = "default",
  ...props
}: ComponentProps<typeof DropdownMenu.Item> & { tone?: "default" | "danger" }) {
  return (
    <DropdownMenu.Item
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-sm px-2 py-1.5 text-body-small select-none data-disabled:pointer-events-none data-disabled:opacity-45 data-highlighted:bg-surface-hover data-highlighted:outline-none max-lg:min-h-11",
        tone === "danger" ? "text-error" : "text-text-primary",
        className,
      )}
      {...props}
    />
  );
}
