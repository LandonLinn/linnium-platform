// Every external URL comes from the environment. Never hard-code a domain (C-13).
// Next.js inlines NEXT_PUBLIC_ values only when each name is written out in full.
export const urls = {
  site: process.env.NEXT_PUBLIC_SITE_URL ?? "",
  account: process.env.NEXT_PUBLIC_ACCOUNT_URL ?? "",
  internal: process.env.NEXT_PUBLIC_INTERNAL_URL ?? "",
  repyxApp: process.env.NEXT_PUBLIC_REPYX_APP_URL ?? "",
  help: process.env.NEXT_PUBLIC_HELP_URL ?? "",
} as const;

/** A page on linnium.com. */
export const siteUrl = (path: `/${string}`) => `${urls.site}${path}`;
