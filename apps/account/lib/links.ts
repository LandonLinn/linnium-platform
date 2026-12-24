import { siteUrl, urls } from "@linnium/config/urls";

// Null links have no page yet, so whatever points at them stays hidden. Fill
// one in to show it. Each is described in docs/open-items.md.
const notReady = {
  systemStatus: null as string | null,
  whatsNew: null as string | null,
  aboutRoles: null as string | null,
  /** Changing your own email, password, two-step and passkeys. */
  signInSettings: null as string | null,
  exportData: null as string | null,
};

export const links = {
  ...notReady,
  account: urls.account,
  repyx: urls.repyxApp,
  helpCenter: urls.help,
  privacy: siteUrl("/legal/privacy"),
  terms: siteUrl("/legal/terms"),
  support: siteUrl("/contact"),
  feedback: siteUrl("/feedback"),
};

/** "app.getrepyx.com" */
export const hostOf = (url: string) => url.replace(/^https?:\/\//, "");
