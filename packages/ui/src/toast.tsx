"use client";

import { Check, History, TriangleAlert, X } from "lucide-react";
import { Toast as Radix } from "radix-ui";
import {
  createContext,
  useCallback,
  useContext,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { IconButton } from "./button";
import { cn } from "./cn";
import { toneBg, toneText } from "./tone";

export type ToastInput = {
  tone?: "success" | "error" | "info";
  title: string;
  detail?: ReactNode;
  action?: {
    label: string;
    /** Tells screen reader users another way to do this. */
    altText: string;
    onClick: () => void;
    /** Undo gets longer on screen. */
    undo?: boolean;
  };
};

const icons = { success: Check, error: TriangleAlert, info: History };
const MAX_TOASTS = 3;

const Context = createContext<((toast: ToastInput) => void) | null>(null);

/** Returns a function that shows a toast. */
export function useToast() {
  const show = useContext(Context);
  if (!show) throw new Error("useToast needs <ToastProvider> above it.");
  return show;
}

/**
 * Bottom right on desktop, above the tab bar on mobile. Success and info close
 * after 5 s (8 s with Undo). Errors stay until closed. Newest on top, 3 at most.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<(ToastInput & { id: number })[]>([]);
  const nextId = useRef(0);

  const show = useCallback((toast: ToastInput) => {
    const id = nextId.current++;
    setToasts((current) => [{ ...toast, id }, ...current].slice(0, MAX_TOASTS));
  }, []);

  const remove = (id: number) =>
    setToasts((current) => current.filter((toast) => toast.id !== id));

  return (
    <Context value={show}>
      <Radix.Provider swipeDirection="right">
        {children}
        {toasts.map(({ id, tone = "success", title, detail, action }) => {
          const Icon = icons[tone];
          return (
            <Radix.Root
              key={id}
              type={tone === "error" ? "foreground" : "background"}
              duration={
                tone === "error" ? Infinity : action?.undo ? 8000 : 5000
              }
              onOpenChange={(open) => !open && remove(id)}
              className="flex w-full animate-fade-in items-start gap-3 rounded-lg border border-border bg-surface-card py-3 pr-2.5 pl-3.5 shadow-popover"
            >
              <span
                className={cn(
                  "flex size-6 shrink-0 items-center justify-center rounded-full",
                  toneBg[tone],
                  toneText[tone],
                )}
              >
                <Icon aria-hidden className="size-4" />
              </span>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <Radix.Title className="text-body-small font-medium text-text-primary">
                  {title}
                </Radix.Title>
                {detail && (
                  <Radix.Description className="text-caption text-text-secondary">
                    {detail}
                  </Radix.Description>
                )}
              </div>
              {action && (
                <Radix.Action
                  altText={action.altText}
                  onClick={action.onClick}
                  className="mt-0.5 rounded-xs text-body-small font-medium text-navy hover:underline"
                >
                  {action.label}
                </Radix.Action>
              )}
              <Radix.Close asChild>
                <IconButton label="Close" className="size-6 max-lg:size-6">
                  <X aria-hidden />
                </IconButton>
              </Radix.Close>
            </Radix.Root>
          );
        })}
        <Radix.Viewport className="fixed right-4 bottom-24 z-70 flex w-95 max-w-[calc(100vw-32px)] flex-col gap-2.5 lg:right-6 lg:bottom-6" />
      </Radix.Provider>
    </Context>
  );
}
