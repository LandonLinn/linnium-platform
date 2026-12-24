import type { Subscription } from "@linnium/api-client/account";
import { appConfig } from "@linnium/config/app-config";
import { plural, shortMoney } from "./format";

export const planName = (planId: string) =>
  appConfig.repyxPlans.find(({ id }) => id === planId)?.name ?? planId;

const each = (subscription: Subscription) =>
  `${shortMoney(subscription.pricePerLocation)} each`;

// TODO(copy): every line below replaces Figma copy written for the older plan
// lineup (included locations, unlimited staff). Landon to review.
export const planCopy = {
  /** Figma: "Included in plan" and "1 more included in Studio". */
  locationPrice: (subscription: Subscription) =>
    `${each(subscription)} a ${subscription.interval}`,
  /** Figma: "Unlimited seats". */
  access: "people on your team",
  /** Figma: "3 locations included". */
  subscriptionLocations: (subscription: Subscription) =>
    plural(subscription.locationCount, "location"),
  /** Figma: "3 locations, unlimited staff". */
  lineItem: (subscription: Subscription) =>
    `${plural(subscription.locationCount, "location")}, ${each(subscription)}`,
  /** Figma: "1 more location is included in your plan". */
  addLocation: (subscription: Subscription) =>
    `Each location adds ${shortMoney(subscription.pricePerLocation)} a ${subscription.interval}`,
  /** Figma: "Your Studio plan includes 3 locations in Repyx...". */
  addLocationLong: (subscription: Subscription) =>
    `Each location you use in Repyx adds ${shortMoney(subscription.pricePerLocation)} a ${subscription.interval} on the ${planName(subscription.planId)} plan.`,
  /**
   * Figma: "Your Studio plan includes unlimited staff seats, so ...". Blank
   * until Landon decides what staff cost.
   */
  teamBill: appConfig.staffPricing,
  /** Figma: "...and you choose what they can see. Studio includes unlimited staff." */
  teamEmpty:
    "Invite your managers, front desk and coaches. Each person gets their own sign-in, and you choose what they can see.",
};
