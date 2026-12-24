"use client";

import { X, type LucideIcon } from "lucide-react";
import { Dialog as Radix } from "radix-ui";
import { useRef, type ComponentProps, type ReactNode } from "react";
import { IconButton } from "./button";
import { cn } from "./cn";
import { toneBg, toneIcon, toneText } from "./tone";

export const Dialog = Radix.Root;
export const DialogTrigger = Radix.Trigger;
export const DialogClose = Radix.Close;
/** Only needed when a dialog has no DialogHeader. */
export const DialogTitle = Radix.Title;
export const DialogDescription = Radix.Description;

/**
 * Radix only returns focus to a DialogTrigger. This also covers dialogs opened
 * from code, by remembering what had focus when the dialog opened.
 */
function useReturnFocus() {
  const opener = useRef<Element | null>(null);
  return {
    onOpenAutoFocus: () => {
      opener.current = document.activeElement;
    },
    onCloseAutoFocus: (event: Event) => {
      const element = opener.current;
      if (
        element instanceof HTMLElement &&
        element !== document.body &&
        element.isConnected
      ) {
        event.preventDefault();
        element.focus();
      }
    },
  };
}

const scrim = "fixed inset-0 z-50 animate-fade-in bg-scrim";

const widths = {
  small: "md:w-120",
  confirm: "md:w-130",
  default: "md:w-140",
  medium: "md:w-150",
  large: "md:w-160",
};

/**
 * Centered on desktop. On phones, forms fill the screen and short confirms
 * open as a bottom sheet. Focus is trapped and goes back to the trigger.
 */
export function DialogContent({
  className,
  size = "default",
  mobile = "fullscreen",
  children,
  ...props
}: ComponentProps<typeof Radix.Content> & {
  size?: keyof typeof widths;
  mobile?: "fullscreen" | "sheet";
}) {
  const returnFocus = useReturnFocus();
  return (
    <Radix.Portal>
      <Radix.Overlay className={scrim} />
      <Radix.Content
        {...returnFocus}
        className={cn(
          "fixed z-50 flex flex-col overflow-hidden bg-surface-card focus:outline-none",
          mobile === "fullscreen"
            ? "max-md:inset-0 max-md:animate-fade-in"
            : "max-md:inset-x-0 max-md:bottom-0 max-md:max-h-[90dvh] max-md:animate-sheet-up max-md:rounded-t-2xl",
          "md:top-1/2 md:left-1/2 md:max-h-[calc(100dvh-64px)] md:max-w-[calc(100vw-64px)] md:-translate-x-1/2 md:-translate-y-1/2 md:animate-fade-in md:rounded-xl md:border md:border-border md:shadow-dialog",
          widths[size],
          className,
        )}
        {...props}
      >
        {mobile === "sheet" && <SheetHandle className="md:hidden" />}
        {children}
      </Radix.Content>
    </Radix.Portal>
  );
}

/**
 * Tile color matches the stakes: error for removing or closing, warning for
 * canceling, info or neutral otherwise. On a phone the tile sits above the
 * title and the sheet closes from its Cancel button.
 */
export function DialogHeader({
  title,
  description,
  leading,
  icon,
  mark,
  showClose = true,
}: {
  title: ReactNode;
  description?: ReactNode;
  leading?: "neutral" | "warning" | "error" | "info";
  icon?: LucideIcon;
  /** A brand mark in place of the status tile. */
  mark?: ReactNode;
  showClose?: boolean;
}) {
  const status = leading && leading !== "neutral" ? leading : undefined;
  const Icon = icon ?? toneIcon[status ?? "warning"];
  return (
    <div
      className={cn(
        "flex shrink-0 items-start gap-3.5 px-5 pt-5 pb-3",
        leading &&
          "max-md:flex-col max-md:items-stretch max-md:gap-3 max-md:px-4 max-md:pt-3",
      )}
    >
      {mark}
      {leading && (
        <span
          className={cn(
            "flex size-10 shrink-0 items-center justify-center rounded-full",
            status ? [toneBg[status], toneText[status]] : "text-navy",
          )}
        >
          <Icon aria-hidden className="size-5" />
        </span>
      )}
      <div className="flex min-w-0 flex-1 flex-col gap-1">
        <Radix.Title className="text-section-title text-text-primary">
          {title}
        </Radix.Title>
        {description && (
          <Radix.Description className="text-body-small text-text-secondary">
            {description}
          </Radix.Description>
        )}
      </div>
      {showClose && (
        <Radix.Close asChild>
          <IconButton label="Close" className={cn(leading && "max-md:hidden")}>
            <X aria-hidden />
          </IconButton>
        </Radix.Close>
      )}
    </div>
  );
}

export function DialogBody({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={cn(
        "flex min-h-0 flex-1 flex-col gap-3.5 overflow-y-auto px-5 pt-0.5 pb-5",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Buttons go in as children, Cancel first. In a dialog that takes something
 * away, Cancel is a secondary button and the action is a danger button.
 */
export function DialogFooter({
  className,
  hint,
  children,
}: {
  className?: string;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div
      className={cn(
        "flex shrink-0 items-center gap-2.5 border-t border-border bg-surface-subtle px-5 py-3 max-md:flex-col max-md:items-stretch",
        className,
      )}
    >
      {hint && (
        <p className="min-w-0 flex-1 text-caption text-text-tertiary">{hint}</p>
      )}
      <div className="flex gap-2.5 max-md:flex-col-reverse md:ml-auto">
        {children}
      </div>
    </div>
  );
}

function SheetHandle({ className }: { className?: string }) {
  return (
    <div
      aria-hidden
      className={cn("flex shrink-0 justify-center pt-2 pb-1.5", className)}
    >
      <div className="h-1 w-9 rounded-full bg-border-strong" />
    </div>
  );
}

/**
 * Bottom: rises over a phone screen. Right: slides over a list on desktop.
 * Use DialogHeader, DialogBody and DialogFooter inside.
 */
export function SheetContent({
  className,
  side = "bottom",
  children,
  ...props
}: ComponentProps<typeof Radix.Content> & { side?: "bottom" | "right" }) {
  const returnFocus = useReturnFocus();
  return (
    <Radix.Portal>
      <Radix.Overlay className={scrim} />
      <Radix.Content
        {...returnFocus}
        className={cn(
          "fixed z-50 flex flex-col overflow-hidden bg-surface-card focus:outline-none",
          side === "bottom"
            ? "inset-x-0 bottom-0 max-h-[90dvh] animate-sheet-up rounded-t-2xl"
            : "inset-y-0 right-0 w-full max-w-130 animate-sheet-side border-l border-border shadow-dialog",
          className,
        )}
        {...props}
      >
        {side === "bottom" && <SheetHandle />}
        {children}
      </Radix.Content>
    </Radix.Portal>
  );
}
