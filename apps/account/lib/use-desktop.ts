"use client";

import { useSyncExternalStore } from "react";

function createHook(query: string) {
  function subscribe(onChange: () => void) {
    const media = window.matchMedia(query);
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }
  return () =>
    useSyncExternalStore(
      subscribe,
      () => window.matchMedia(query).matches,
      () => true,
    );
}

/**
 * For parts that differ too much for classes, such as a table and a list.
 * Matches Tailwind's `lg`. Below it the mobile bars replace the sidebar.
 */
export const useDesktop = createHook("(min-width: 64rem)");

/** Matches `md`. Below it dialogs fill the screen or open as sheets. */
export const useCenteredDialogs = createHook("(min-width: 48rem)");
