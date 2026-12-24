"use client";

import { useToast } from "@linnium/ui";

/**
 * Marks a control whose dialog, page or link does not exist yet. It says so
 * when pressed. Every use must be gone before launch.
 */
export function useTodo() {
  const toast = useToast();
  return (
      what: string,
      reason: "phase 4" | "needs a link" | "needs a design" = "phase 4",
    ) =>
    () =>
      toast({
        tone: "info",
        title: what,
        detail:
          reason === "phase 4"
            ? "TODO: this is built in Phase 4."
            : `TODO: this ${reason}.`,
      });
}
