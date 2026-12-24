import {
  Box,
  Building2,
  CreditCard,
  History,
  LayoutDashboard,
  MapPin,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { PagePath } from "@/lib/access";

export type NavItem = { href: PagePath; label: string; icon: LucideIcon };

const overview: NavItem = {
  href: "/",
  label: "Overview",
  icon: LayoutDashboard,
};
const products: NavItem = { href: "/products", label: "Products", icon: Box };
const billing: NavItem = {
  href: "/billing",
  label: "Billing",
  icon: CreditCard,
};
const team: NavItem = { href: "/team", label: "Team", icon: Users };
const security: NavItem = {
  href: "/security",
  label: "Security",
  icon: ShieldCheck,
};
const activity: NavItem = {
  href: "/activity",
  label: "Activity",
  icon: History,
};
const business: NavItem = {
  href: "/business",
  label: "Business details",
  icon: Building2,
};
const locations: NavItem = {
  href: "/locations",
  label: "Locations",
  icon: MapPin,
};

export const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Account",
    items: [overview, products, billing, team, security, activity],
  },
  { label: "Business", items: [business, locations] },
];

/** Leaves out what a role cannot use, and then any group left empty. */
export const visibleGroups = (
  groups: typeof navGroups,
  canSee: (page: PagePath) => boolean,
) =>
  groups.flatMap((group) => {
    const items = group.items.filter(({ href }) => canSee(href));
    return items.length ? [{ ...group, items }] : [];
  });

/**
 * The four mobile tabs, in this order of preference. Everything else is in
 * the More sheet.
 */
const tabOrder = [overview, billing, team, security, products, activity];
export function mobileNav(canSee: (page: PagePath) => boolean) {
  const tabs = tabOrder.filter(({ href }) => canSee(href)).slice(0, 4);
  return {
    tabs: pages.filter((page) => tabs.includes(page)),
    more: visibleGroups(
      navGroups.map(({ label, items }) => ({
        label,
        items: items.filter((item) => !tabs.includes(item)),
      })),
      canSee,
    ),
  };
}

export const pages = navGroups.flatMap(({ items }) => items);

export const isCurrent = (href: string, pathname: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);
