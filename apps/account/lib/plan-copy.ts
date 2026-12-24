import type { Subscription } from "@linnium/api-client/account";
import { appConfig, type RepyxPlan } from "@linnium/config/app-config";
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
  removeLocation: (subscription: Subscription) =>
    `This takes ${shortMoney(subscription.pricePerLocation)} a ${subscription.interval} off your next invoice`,
  /** Figma: "Uses 3 of 3 locations in your Studio plan". */
  locationsInUse: (subscription: Subscription) =>
    `${plural(subscription.locationCount, "location")} on your ${planName(subscription.planId)} plan now`,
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

export const intervalSuffix = { month: "/mo", year: "/yr" } as const;

/** Whole US cents for one location, before the backend's own math. */
export function listPrice(plan: RepyxPlan, interval: Subscription["interval"]) {
  const monthly = plan.pricePerLocation * 100;
  if (interval === "month") return monthly;
  const discount = appConfig.yearlyDiscountPercent ?? 0;
  return Math.round(monthly * 12 * (1 - discount / 100));
}

/** Figma: "Up to 3 locations, unlimited staff". */
export function planDetail(
  plan: RepyxPlan,
  interval: Subscription["interval"],
) {
  if (plan.maxLocations === 1) return "One location";
  const price = `${shortMoney(listPrice(plan, interval))} per location`;
  return plan.minLocations
    ? `${price}, ${plan.minLocations} or more locations`
    : price;
}

/** Figma only shows "Choose a reason". */
export const cancelReasons = [
  { value: "price", label: "It costs too much" },
  { value: "features", label: "It’s missing something we need" },
  { value: "switching", label: "We’re moving to another product" },
  { value: "closing", label: "The business is closing or pausing" },
  { value: "other", label: "Something else" },
];
