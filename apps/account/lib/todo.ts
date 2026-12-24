"use client";

import { useToast } from "@linnium/ui";

/**
 * Marks a control whose dialog does not exist yet. It says so
 * when pressed. Every use must be gone before launch.
 */
export function useTodo() {
  const toast = useToast();
  return (what: string) => () =>
    toast({
      tone: "info",
      title: what,
      detail: "TODO: this is built in Phase 4.",
    });
}
