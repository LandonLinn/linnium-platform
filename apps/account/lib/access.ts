import type { Permission, Role } from "@linnium/api-client/account";

/** Any one of these opens the page (Figma 45:3625, 46:3779 and 46:4234). */
const pageNeeds = {
  "/": null,
  "/products": null,
  "/billing": ["billing.view"],
  "/team": ["team.invite", "team.roles"],
  "/security": null,
  "/activity": null,
  "/business": ["business.manage", "billing.manage"],
  "/locations": ["business.manage"],
} satisfies Record<string, Permission[] | null>;

export type PagePath = keyof typeof pageNeeds;

export function canSeePage(page: PagePath, mine: Permission[]) {
  const needs: Permission[] | null = pageNeeds[page];
  return !needs || needs.some((permission) => mine.includes(permission));
}

/** Nobody can hand out more access than they have. The backend checks too. */
export const canGiveRole = (role: Role, mine: Permission[]) =>
  role.id !== "owner" &&
  role.permissions.every((permission) => mine.includes(permission));
