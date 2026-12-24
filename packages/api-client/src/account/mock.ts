import { accountRoles } from "@linnium/auth/roles";
import type { MockRoutes } from "../server";
import type { Me } from "./index";

/** Sample data from the Figma screens: Northside Fitness. */
export const accountMockRoutes: MockRoutes = {
  "GET /me": ({ session }): Me => ({
    id: session.userId,
    name: session.name,
    email: session.email,
    businesses: [
      {
        id: "northside",
        name: "Northside Fitness",
        role: accountRoles.find((role) => role === session.mockRole) ?? "owner",
        locationCount: 2,
      },
    ],
  }),
};
