import { siteUrl, urls } from "@linnium/config/urls";

export const links = {
  repyx: urls.repyxApp,
  helpCenter: urls.help,
  privacy: siteUrl("/legal/privacy"),
  terms: siteUrl("/legal/terms"),
  support: siteUrl("/contact"),
  feedback: siteUrl("/feedback"),
};

/** "app.getrepyx.com" */
export const hostOf = (url: string) => url.replace(/^https?:\/\//, "");
