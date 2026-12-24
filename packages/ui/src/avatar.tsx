import type { ComponentProps } from "react";
import { cn } from "./cn";

const sizes = {
  small: "size-6 text-initials",
  medium: "size-8 text-caption",
  large: "size-10 text-body leading-[1.4]",
};

export function initialsOf(name: string) {
  const words = name.trim().split(/\s+/);
  const last = words.length > 1 ? (words.at(-1)?.[0] ?? "") : "";
  return ((words[0]?.[0] ?? "") + last).toUpperCase();
}

/**
 * Initials in a circle. Hidden from screen readers because the name is always
 * written next to it. Pass `label` where the avatar stands alone.
 */
export function Avatar({
  className,
  name,
  label,
  size = "medium",
  ...props
}: Omit<ComponentProps<"span">, "children"> & {
  name: string;
  label?: string;
  size?: keyof typeof sizes;
}) {
  return (
    <span
      {...(label
        ? { role: "img", "aria-label": label }
        : { "aria-hidden": true })}
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full bg-zoe font-semibold text-navy",
        sizes[size],
        className,
      )}
      {...props}
    >
      {initialsOf(name)}
    </span>
  );
}
