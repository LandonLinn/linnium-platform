"use client";

import { cn } from "@linnium/ui";
import type { LucideIcon } from "lucide-react";
import {
  cloneElement,
  isValidElement,
  type ComponentProps,
  type ReactElement,
  type ReactNode,
} from "react";

/** One line in a top bar menu or the More sheet: icon, words, trailing part. */
export function MenuRow({
  icon: Icon,
  tone = "default",
  size = "menu",
  current = false,
  trailing,
  asChild = false,
  className,
  children,
  ...props
}: ComponentProps<"button"> & {
  icon: LucideIcon;
  tone?: "default" | "danger";
  size?: "menu" | "sheet";
  current?: boolean;
  trailing?: ReactNode;
  /** The child is the link that becomes the row. */
  asChild?: boolean;
}) {
  const danger = tone === "danger";
  const rowClass = cn(
    "flex w-full items-center text-left font-medium field-focus hover:bg-surface-hover disabled:opacity-45",
    size === "menu"
      ? "min-h-9 gap-2.5 px-3.5 py-1.5 text-body-small max-lg:min-h-11"
      : "min-h-11.5 gap-3 px-4 text-body",
    danger ? "text-error" : "text-text-primary",
    current && "bg-surface-hover",
    className,
  );
  const content = (label: ReactNode) => (
    <>
      <Icon
        aria-hidden
        className={cn(
          "size-5 shrink-0",
          danger
            ? "text-error"
            : current
              ? "text-text-primary"
              : "text-text-secondary",
        )}
      />
      <span className="min-w-0 flex-1">{label}</span>
      {trailing}
    </>
  );

  if (asChild && isValidElement(children)) {
    const link = children as ReactElement<ComponentProps<"a">>;
    return cloneElement(
      link,
      {
        ...(props as ComponentProps<"a">),
        className: rowClass,
        "aria-current": current ? "page" : undefined,
      },
      content(link.props.children),
    );
  }
  return (
    <button type="button" className={rowClass} {...props}>
      {content(children)}
    </button>
  );
}
