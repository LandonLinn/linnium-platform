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

export type NavItem = { href: string; label: string; icon: LucideIcon };

const overview = { href: "/", label: "Overview", icon: LayoutDashboard };
const products = { href: "/products", label: "Products", icon: Box };
const billing = { href: "/billing", label: "Billing", icon: CreditCard };
const team = { href: "/team", label: "Team", icon: Users };
const security = { href: "/security", label: "Security", icon: ShieldCheck };
const activity = { href: "/activity", label: "Activity", icon: History };
const business = {
  href: "/business",
  label: "Business details",
  icon: Building2,
};
const locations = { href: "/locations", label: "Locations", icon: MapPin };

export const navGroups: { label: string; items: NavItem[] }[] = [
  {
    label: "Account",
    items: [overview, products, billing, team, security, activity],
  },
  { label: "Business", items: [business, locations] },
];

/** The mobile tab bar. Everything else is in the More sheet. */
export const tabs: NavItem[] = [overview, billing, team, security];
export const moreGroups: { label: string; items: NavItem[] }[] = [
  { label: "Account", items: [products, activity] },
  { label: "Business", items: [business, locations] },
];

export const pages = navGroups.flatMap(({ items }) => items);

export const isCurrent = (href: string, pathname: string) =>
  href === "/" ? pathname === "/" : pathname.startsWith(href);
