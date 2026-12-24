import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

// Names our type styles so "text-body" and "text-text-primary" can sit together.
const twMerge = extendTailwindMerge({
  extend: {
    theme: {
      text: [
        "page-title",
        "section-title",
        "card-title",
        "body",
        "body-small",
        "caption",
        "number-large",
        "number",
        "label",
        "mono",
        "button",
        "button-small",
        "nav",
        "rail-label",
        "initials",
        "field",
        "site-display",
        "site-display-mobile",
        "site-heading",
        "site-lead",
        "site-input",
        "site-label",
        "site-button",
      ],
      shadow: ["tooltip", "popover", "dialog"],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
