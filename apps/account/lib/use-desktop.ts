"use client";

import { useSyncExternalStore } from "react";

// Matches Tailwind's `lg`. Below it the mobile bars replace the sidebar.
const query = "(min-width: 64rem)";

function subscribe(onChange: () => void) {
  const media = window.matchMedia(query);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}

/** For parts that differ too much for classes, such as a table and a list. */
export function useDesktop() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => true,
  );
}
