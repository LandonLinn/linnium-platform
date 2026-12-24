import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { cn } from "./cn";

const button = cva(
  "inline-flex shrink-0 items-center justify-center gap-2 rounded-md whitespace-nowrap transition-colors duration-100 disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45 [&_svg]:shrink-0 max-lg:h-11",
  {
    variants: {
      variant: {
        primary:
          "bg-navy text-text-on-dark hover:bg-navy-hover active:bg-black",
        secondary:
          "border border-border-strong bg-surface-card text-text-primary hover:bg-surface-hover active:bg-surface-subtle",
        ghost:
          "text-text-primary hover:bg-surface-hover active:bg-surface-subtle",
        danger: "bg-error text-text-on-dark",
        /** Red words, no fill. For "Remove" at the bottom of a sheet. */
        "danger-ghost": "text-error hover:bg-error-bg",
      },
      size: {
        default: "h-10 px-4 text-button [&_svg]:size-4.5",
        small: "h-8 px-3 text-button-small [&_svg]:size-4",
      },
    },
    defaultVariants: { variant: "primary", size: "default" },
  },
);

export type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof button> & {
    /** Style the child element (usually a link) as a button. */
    asChild?: boolean;
  };

export function Button({
  className,
  variant,
  size,
  asChild,
  type,
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot.Root : "button";
  return (
    <Component
      type={asChild ? type : (type ?? "button")}
      className={cn(button({ variant, size }), className)}
      {...props}
    />
  );
}

/** A square button that holds only an icon. The label is read aloud. */
export function IconButton({
  className,
  label,
  asChild,
  ...props
}: Omit<ComponentProps<"button">, "aria-label"> & {
  label: string;
  /** For a link that looks like an icon button. */
  asChild?: boolean;
}) {
  const Component = asChild ? Slot.Root : "button";
  return (
    <Component
      type={asChild ? undefined : "button"}
      aria-label={label}
      className={cn(
        "relative inline-flex size-8 shrink-0 items-center justify-center rounded-md text-text-secondary transition-colors duration-100 hover:bg-surface-hover disabled:pointer-events-none disabled:opacity-45 max-lg:size-11 [&_svg]:size-5",
        className,
      )}
      {...props}
    />
  );
}

/** Small text action, such as "Edit" in a card header. */
export function TextButton({
  className,
  asChild,
  type,
  ...props
}: ComponentProps<"button"> & { asChild?: boolean }) {
  const Component = asChild ? Slot.Root : "button";
  return (
    <Component
      type={asChild ? type : (type ?? "button")}
      className={cn(
        "relative inline-flex shrink-0 items-center gap-0.5 rounded-xs text-body-small font-medium whitespace-nowrap text-navy hover:underline max-lg:before:absolute max-lg:before:-inset-x-2 max-lg:before:-inset-y-3 [&_svg]:size-5",
        className,
      )}
      {...props}
    />
  );
}
