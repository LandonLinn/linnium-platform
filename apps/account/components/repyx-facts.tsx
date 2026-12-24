"use client";

import type { Location, Products } from "@linnium/api-client/account";
import { Skeleton } from "@linnium/ui";
import { useBusiness } from "@/components/business-provider";
import type { Fact } from "@/components/section";
import { money } from "@/lib/format";
import { planCopy, planName } from "@/lib/plan-copy";
import { useLocations, useTeam } from "@/lib/queries";

export type Product = Products["products"][number];

/** "Northside Midtown", "Northside Decatur" to "Midtown and Decatur". */
function shortNames(locations: Location[]) {
  const names = locations
    .filter(({ status }) => status === "active")
    .map(({ name }) => name.split(" "));
  while (
    names.length > 1 &&
    names.every((words) => words.length > 1 && words[0] === names[0]![0])
  ) {
    for (const words of names) words.shift();
  }
  return new Intl.ListFormat("en-US").format(
    names.map((words) => words.join(" ")),
  );
}

/**
 * The four facts on the Repyx card. Roles that cannot see billing get their
 * own role and last visit in place of the plan and price (Figma 45:3625).
 */
export function useRepyxFacts({ subscription }: Product) {
  const { business, dates, canSee } = useBusiness();
  const team = useTeam().data;
  const locations = useLocations().data?.locations;
  const { access } = business;
  const waiting = <Skeleton className="my-1.5 w-15" />;

  const yourRole: Fact = {
    label: "Your role",
    value: access?.roleName ?? "No access",
    caption: `Set by ${business.name}`,
  };
  if (!subscription) {
    const opened = access?.lastOpenedAt;
    return {
      plan: yourRole,
      locations: {
        label: "Locations",
        value: business.locationCount,
        caption: locations && shortNames(locations),
      },
      access: {
        label: "Account role",
        value: business.roleName,
        caption: "Can’t see billing",
      },
      renews: {
        label: "Last opened",
        value: opened
          ? (dates.relativeDay(opened) ?? dates.date(opened))
          : "Not yet",
        caption: opened ? dates.time(opened) : "Open it to get started",
      },
    } satisfies Record<string, Fact>;
  }
  const withAccess = team?.members.filter((member) => member.access).length;
  return {
    plan: {
      label: "Plan",
      value: planName(subscription.planId),
      caption:
        subscription.interval === "month" ? "Billed monthly" : "Billed yearly",
    },
    locations: {
      label: "Locations",
      value: subscription.locationCount,
      caption: planCopy.locationPrice(subscription),
    },
    access: canSee("/team")
      ? {
          label: "People with access",
          value: team ? `${withAccess} of ${team.members.length}` : waiting,
          caption: planCopy.access,
        }
      : yourRole,
    renews: {
      label: subscription.endsAt ? "Ends" : "Renews",
      value: dates.date(subscription.endsAt ?? subscription.renewsAt),
      caption: subscription.endsAt
        ? "Won’t be charged again"
        : `${money(subscription.total)} a ${subscription.interval}`,
    },
  } satisfies Record<string, Fact>;
}
