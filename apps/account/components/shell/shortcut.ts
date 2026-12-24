const isMac = () =>
  typeof navigator !== "undefined" &&
  /mac|iphone|ipad/i.test(navigator.userAgent);

/** The search shortcut as this computer's keyboard shows it. */
export const shortcutLabel = () => (isMac() ? "⌘K" : "Ctrl K");
