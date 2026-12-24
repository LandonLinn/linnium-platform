"use client";

import { useToast } from "@linnium/ui";

/** The "Save failed" toast from Figma 55:7811. */
export function useSaveFailed() {
  const toast = useToast();
  return (what: string, retry: () => void) =>
    toast({
      tone: "error",
      title: `Couldn’t save ${what}`,
      detail: "Nothing was changed. Check your connection and try again.",
      action: {
        label: "Retry",
        altText: `Try saving ${what} again`,
        onClick: retry,
      },
    });
}
