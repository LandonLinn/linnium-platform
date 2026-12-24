import type { ComponentProps } from "react";
import { cn } from "./cn";

/** Scrolls sideways inside its card, so the page itself never does. */
export function Table({ className, ...props }: ComponentProps<"table">) {
  return (
    <div className="overflow-x-auto">
      <table
        className={cn("w-full border-collapse text-left", className)}
        {...props}
      />
    </div>
  );
}

export function TableHeader({ className, ...props }: ComponentProps<"thead">) {
  return (
    <thead
      className={cn("border-b border-border bg-surface-subtle", className)}
      {...props}
    />
  );
}

export function TableHead({ className, ...props }: ComponentProps<"th">) {
  return (
    <th
      scope="col"
      className={cn(
        "px-3 py-2.5 text-label whitespace-nowrap text-text-secondary first:pl-5 last:pr-5",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Selected rows add a left bar, so selection is not color alone. To make the
 * whole row clickable, set `clickable` and put one <a> or <button> with the
 * class "row-target" in its first cell.
 */
export function TableRow({
  className,
  selected = false,
  clickable = false,
  ...props
}: ComponentProps<"tr"> & { selected?: boolean; clickable?: boolean }) {
  return (
    <tr
      data-selected={selected || undefined}
      className={cn(
        "border-b border-border last:border-b-0",
        clickable &&
          "relative hover:bg-surface-hover has-[.row-target:focus-visible]:outline-2 has-[.row-target:focus-visible]:-outline-offset-2 has-[.row-target:focus-visible]:outline-focus [&_.row-target]:outline-none [&_.row-target]:after:absolute [&_.row-target]:after:inset-0",
        selected &&
          "border-navy bg-surface-subtle shadow-[inset_3px_0_0_var(--color-navy)] last:border-b",
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: ComponentProps<"td">) {
  return (
    <td
      className={cn(
        "px-3 py-3 text-body-small text-text-primary first:pl-5 last:pr-5",
        className,
      )}
      {...props}
    />
  );
}
